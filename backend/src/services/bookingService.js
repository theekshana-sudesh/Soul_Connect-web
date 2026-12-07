// Transactional appointment booking service.
// Prevents double-booking via BOTH PostgreSQL row-level conditional update inside $transaction
// AND the @unique constraint on appointments.slot_id.

const prisma = require('../config/prisma');
const { encryptText } = require('../utils/crypto');

class BookingError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function assertValidTransition(currentStatus, nextStatus, actorRole) {
  if (actorRole === 'student') {
    if (nextStatus !== 'CANCELLED') {
      throw new BookingError(403, 'Students can only cancel their appointments.');
    }
    if (!['REQUESTED', 'CONFIRMED'].includes(currentStatus)) {
      throw new BookingError(400, `Cannot cancel an appointment that is already ${currentStatus}.`);
    }
    return;
  }

  if (actorRole === 'counsellor') {
    const allowedMap = {
      REQUESTED: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
    };
    const allowedNext = allowedMap[currentStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new BookingError(
        400,
        `Invalid status transition from ${currentStatus} to ${nextStatus}.`
      );
    }
    return;
  }

  throw new BookingError(403, 'Role not permitted to modify appointment status.');
}

async function bookSlot({ studentId, slotId, reason }, db = prisma) {
  const encryptedReason = encryptText(reason);

  return db.$transaction(async (tx) => {
    const slot = await tx.availabilitySlot.findUnique({
      where: { id: slotId },
    });

    if (!slot) {
      throw new BookingError(404, 'Selected availability slot does not exist.');
    }

    if (new Date(slot.startTime) <= new Date()) {
      throw new BookingError(400, 'Cannot book a time slot in the past.');
    }

    // Atomic conditional update: only one concurrent transaction can flip isBooked from false -> true
    const claimed = await tx.availabilitySlot.updateMany({
      where: { id: slotId, isBooked: false },
      data: { isBooked: true },
    });

    if (claimed.count === 0) {
      throw new BookingError(
        409,
        'This time slot was just booked by someone else. Please choose another free slot.'
      );
    }

    const appointment = await tx.appointment.create({
      data: {
        studentId,
        counsellorId: slot.counsellorId,
        slotId,
        status: 'REQUESTED',
        encryptedReason,
      },
      include: {
        slot: true,
        counsellor: {
          select: { id: true, name: true, email: true, counsellorProfile: true },
        },
      },
    });

    return appointment;
  });
}

async function rescheduleAppointment({ appointmentId, studentId, newSlotId }, db = prisma) {
  return db.$transaction(async (tx) => {
    const existing = await tx.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existing) {
      throw new BookingError(404, 'Appointment not found.');
    }

    if (existing.studentId !== studentId) {
      throw new BookingError(403, 'You can only reschedule your own appointments.');
    }

    if (!['REQUESTED', 'CONFIRMED'].includes(existing.status)) {
      throw new BookingError(400, 'Only active appointments can be rescheduled.');
    }

    if (existing.slotId === newSlotId) {
      throw new BookingError(400, 'Please pick a different time slot.');
    }

    const newSlot = await tx.availabilitySlot.findUnique({
      where: { id: newSlotId },
    });

    if (!newSlot) {
      throw new BookingError(404, 'Selected new time slot does not exist.');
    }

    if (new Date(newSlot.startTime) <= new Date()) {
      throw new BookingError(400, 'Cannot reschedule to a past time slot.');
    }

    // Atomically claim the new slot before releasing the old one
    const claimed = await tx.availabilitySlot.updateMany({
      where: { id: newSlotId, isBooked: false },
      data: { isBooked: true },
    });

    if (claimed.count === 0) {
      throw new BookingError(409, 'Selected new slot is already booked.');
    }

    await tx.availabilitySlot.update({
      where: { id: existing.slotId },
      data: { isBooked: false },
    });

    const updated = await tx.appointment.update({
      where: { id: appointmentId },
      data: {
        slotId: newSlotId,
        counsellorId: newSlot.counsellorId,
        status: 'REQUESTED',
      },
      include: {
        slot: true,
        counsellor: {
          select: { id: true, name: true, email: true, counsellorProfile: true },
        },
      },
    });

    return updated;
  });
}

async function updateAppointmentStatus({ appointmentId, actorId, actorRole, nextStatus }, db = prisma) {
  return db.$transaction(async (tx) => {
    const existing = await tx.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existing) {
      throw new BookingError(404, 'Appointment not found.');
    }

    if (actorRole === 'student' && existing.studentId !== actorId) {
      throw new BookingError(403, 'You can only update your own appointments.');
    }

    if (actorRole === 'counsellor' && existing.counsellorId !== actorId) {
      throw new BookingError(403, 'You can only update appointments assigned to you.');
    }

    assertValidTransition(existing.status, nextStatus, actorRole);

    if (nextStatus === 'CANCELLED') {
      await tx.availabilitySlot.update({
        where: { id: existing.slotId },
        data: { isBooked: false },
      });
    }

    const updated = await tx.appointment.update({
      where: { id: appointmentId },
      data: { status: nextStatus },
      include: {
        slot: true,
        counsellor: { select: { id: true, name: true } },
        student: { select: { id: true, name: true } },
      },
    });

    return updated;
  });
}

module.exports = {
  BookingError,
  assertValidTransition,
  bookSlot,
  rescheduleAppointment,
  updateAppointmentStatus,
};
