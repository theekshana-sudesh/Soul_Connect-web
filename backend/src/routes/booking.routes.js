// Booking, Availability Slot, and Counsellor Triage routes.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { decryptText } = require('../utils/crypto');
const { logAudit } = require('../utils/auditLogger');
const {
  BookingError,
  bookSlot,
  rescheduleAppointment,
  updateAppointmentStatus,
} = require('../services/bookingService');

const router = express.Router();

const createSlotSchema = z.object({
  startTime: z.string().datetime({ message: 'Valid ISO startTime is required' }),
  endTime: z.string().datetime({ message: 'Valid ISO endTime is required' }),
});

const createAppointmentSchema = z.object({
  slotId: z.number().int().positive(),
  reason: z.string().trim().max(500).optional().nullable(),
});

const statusSchema = z.object({
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED']),
});

const rescheduleSchema = z.object({
  newSlotId: z.number().int().positive(),
});

const escalationStatusSchema = z.object({
  status: z.enum(['ACKNOWLEDGED', 'RESOLVED']),
});

// GET /api/counsellors - List active counsellors with their upcoming free availability slots
router.get('/counsellors', requireAuth, async (req, res) => {
  try {
    const now = new Date();
    const counsellors = await prisma.user.findMany({
      where: { role: 'counsellor', isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        counsellorProfile: true,
        availabilitySlots: {
          where: {
            isBooked: false,
            startTime: { gt: now },
          },
          orderBy: { startTime: 'asc' },
          take: 40,
        },
      },
      orderBy: { name: 'asc' },
    });

    return res.json({ counsellors });
  } catch (error) {
    console.error('List counsellors error:', error);
    return res.status(500).json({ error: 'Unable to load counsellors.' });
  }
});

// GET /api/slots/me - Counsellor views own upcoming slots
router.get('/slots/me', requireAuth, requireRole('counsellor'), async (req, res) => {
  try {
    const slots = await prisma.availabilitySlot.findMany({
      where: { counsellorId: req.user.id },
      orderBy: { startTime: 'asc' },
      include: {
        appointment: {
          select: { id: true, status: true },
        },
      },
    });
    return res.json({ slots });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load your availability slots.' });
  }
});

// POST /api/slots - Counsellor adds an availability slot
router.post('/slots', requireAuth, requireRole('counsellor'), validateBody(createSlotSchema), async (req, res) => {
  try {
    const start = new Date(req.body.startTime);
    const end = new Date(req.body.endTime);

    if (end <= start) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }
    if (start <= new Date()) {
      return res.status(400).json({ error: 'Availability slot must be in the future.' });
    }

    const slot = await prisma.availabilitySlot.create({
      data: {
        counsellorId: req.user.id,
        startTime: start,
        endTime: end,
      },
    });

    return res.status(201).json({ slot });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'You already have a slot starting at that time.' });
    }
    console.error('Create slot error:', error);
    return res.status(500).json({ error: 'Unable to create availability slot.' });
  }
});

// DELETE /api/slots/:id - Counsellor removes an unbooked slot
router.delete('/slots/:id', requireAuth, requireRole('counsellor'), async (req, res) => {
  try {
    const slotId = Number(req.params.id);
    const slot = await prisma.availabilitySlot.findUnique({ where: { id: slotId } });

    if (!slot || slot.counsellorId !== req.user.id) {
      return res.status(404).json({ error: 'Slot not found.' });
    }
    if (slot.isBooked) {
      return res.status(409).json({ error: 'Cannot delete a booked slot. Cancel the appointment instead.' });
    }

    await prisma.availabilitySlot.delete({ where: { id: slotId } });
    return res.json({ message: 'Availability slot removed.' });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to delete slot.' });
  }
});

// POST /api/appointments - Student books a free slot (transactional + encrypted reason)
router.post('/appointments', requireAuth, requireRole('student'), validateBody(createAppointmentSchema), async (req, res) => {
  try {
    const appointment = await bookSlot({
      studentId: req.user.id,
      slotId: req.body.slotId,
      reason: req.body.reason,
    });

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'APPOINTMENT_BOOKED',
      targetType: 'Appointment',
      targetId: appointment.id,
    });

    return res.status(201).json({
      appointment: {
        ...appointment,
        reason: decryptText(appointment.encryptedReason),
        encryptedReason: undefined,
      },
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'This time slot has already been booked.' });
    }
    console.error('Book appointment error:', error);
    return res.status(500).json({ error: 'Unable to complete booking.' });
  }
});

// GET /api/appointments/me - Student "My Appointments" or Counsellor Schedule
router.get('/appointments/me', requireAuth, requireRole('student', 'counsellor'), async (req, res) => {
  try {
    const whereClause =
      req.user.role === 'student'
        ? { studentId: req.user.id }
        : { counsellorId: req.user.id };

    const rows = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        slot: true,
        counsellor: {
          select: { id: true, name: true, counsellorProfile: true },
        },
        student: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { slot: { startTime: 'asc' } },
    });

    const appointments = rows.map((row) => ({
      id: row.id,
      status: row.status,
      slotId: row.slotId,
      slot: row.slot,
      counsellor: row.counsellor,
      student: row.student,
      reason: decryptText(row.encryptedReason),
      createdAt: row.createdAt,
    }));

    if (req.user.role === 'counsellor' && appointments.length > 0) {
      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'COUNSELLOR_VIEWED_APPOINTMENTS',
        targetType: 'Appointment',
        details: `Loaded ${appointments.length} appointment(s) with decrypted booking notes`,
      });
    }

    const now = new Date();
    const nextReminder = appointments.find(
      (a) =>
        ['REQUESTED', 'CONFIRMED'].includes(a.status) &&
        new Date(a.slot.startTime) > now
    ) || null;

    return res.json({ appointments, nextReminder });
  } catch (error) {
    console.error('Get appointments error:', error);
    return res.status(500).json({ error: 'Unable to load appointments.' });
  }
});

// PATCH /api/appointments/:id/status - Confirm / Complete / Cancel
router.patch(
  '/appointments/:id/status',
  requireAuth,
  requireRole('student', 'counsellor'),
  validateBody(statusSchema),
  async (req, res) => {
    try {
      const appointmentId = Number(req.params.id);
      const updated = await updateAppointmentStatus({
        appointmentId,
        actorId: req.user.id,
        actorRole: req.user.role,
        nextStatus: req.body.status,
      });

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: `APPOINTMENT_${req.body.status}`,
        targetType: 'Appointment',
        targetId: updated.id,
      });

      return res.json({ appointment: updated });
    } catch (error) {
      if (error instanceof BookingError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error('Update status error:', error);
      return res.status(500).json({ error: 'Unable to update appointment status.' });
    }
  }
);

// PATCH /api/appointments/:id/reschedule - Student reschedules to a new free slot
router.patch(
  '/appointments/:id/reschedule',
  requireAuth,
  requireRole('student'),
  validateBody(rescheduleSchema),
  async (req, res) => {
    try {
      const appointmentId = Number(req.params.id);
      const updated = await rescheduleAppointment({
        appointmentId,
        studentId: req.user.id,
        newSlotId: req.body.newSlotId,
      });

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'APPOINTMENT_RESCHEDULED',
        targetType: 'Appointment',
        targetId: updated.id,
      });

      return res.json({ appointment: updated });
    } catch (error) {
      if (error instanceof BookingError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error('Reschedule error:', error);
      return res.status(500).json({ error: 'Unable to reschedule appointment.' });
    }
  }
);

// GET /api/counsellor/triage - Strictly shows ONLY consented student assessment summaries + active escalations
router.get('/counsellor/triage', requireAuth, requireRole('counsellor'), async (req, res) => {
  try {
    // 1. Active escalations for human crisis follow-up
    const escalations = await prisma.escalation.findMany({
      where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
      include: {
        student: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Load students who have an assessment, along with their LATEST consent record
    const studentsWithAssessments = await prisma.user.findMany({
      where: {
        role: 'student',
        assessments: { some: {} },
      },
      select: {
        id: true,
        name: true,
        email: true,
        consents: {
          orderBy: { id: 'desc' },
          take: 1,
        },
        assessments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            type: true,
            totalScore: true,
            indicativeBand: true,
            item9Score: true,
            createdAt: true,
          },
        },
      },
    });

    // Privacy rule: ONLY include students whose latest consent is active AND shareAssessmentsWithCounsellor === true
    const consentedTriage = studentsWithAssessments
      .filter((s) => {
        const latestConsent = s.consents[0];
        return (
          latestConsent &&
          !latestConsent.withdrawnAt &&
          latestConsent.shareAssessmentsWithCounsellor === true
        );
      })
      .map((s) => ({
        studentId: s.id,
        studentName: s.name,
        studentEmail: s.email,
        latestAssessment: s.assessments[0],
        consentAcceptedAt: s.consents[0].acceptedTermsAt,
      }));

    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'COUNSELLOR_VIEWED_TRIAGE',
      targetType: 'TriageList',
      details: `Viewed ${consentedTriage.length} consented student summary(ies) and ${escalations.length} escalation(s)`,
    });

    return res.json({
      escalations,
      consentedTriage,
    });
  } catch (error) {
    console.error('Counsellor triage error:', error);
    return res.status(500).json({ error: 'Unable to load triage list.' });
  }
});

// PATCH /api/escalations/:id - Counsellor/Moderator/Admin acknowledges or resolves an escalation
router.patch(
  '/escalations/:id',
  requireAuth,
  requireRole('counsellor', 'moderator', 'admin'),
  validateBody(escalationStatusSchema),
  async (req, res) => {
    try {
      const escalationId = Number(req.params.id);
      const updated = await prisma.escalation.update({
        where: { id: escalationId },
        data: {
          status: req.body.status,
          handledById: req.user.id,
        },
      });

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: `ESCALATION_${req.body.status}`,
        targetType: 'Escalation',
        targetId: updated.id,
      });

      return res.json({ escalation: updated });
    } catch (error) {
      if (error.code === 'P2025') {
        return res.status(404).json({ error: 'Escalation not found.' });
      }
      return res.status(500).json({ error: 'Unable to update escalation.' });
    }
  }
);

module.exports = router;
