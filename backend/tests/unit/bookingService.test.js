// Unit tests for double-booking prevention and appointment status transitions.

require('dotenv').config();
const {
  BookingError,
  assertValidTransition,
  bookSlot,
} = require('../../src/services/bookingService');

describe('bookingService unit tests', () => {
  test('prevents double-booking when atomic updateMany returns count 0', async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const mockTx = {
      availabilitySlot: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          counsellorId: 2,
          startTime: futureDate,
          isBooked: false,
        }),
        updateMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 1 }) // First student wins
          .mockResolvedValueOnce({ count: 0 }), // Second concurrent student loses
      },
      appointment: {
        create: jest.fn().mockResolvedValue({ id: 99, slotId: 10, status: 'REQUESTED' }),
      },
    };

    const mockDb = {
      $transaction: jest.fn((cb) => cb(mockTx)),
    };

    // First student books successfully
    const first = await bookSlot({ studentId: 1, slotId: 10, reason: 'Exam stress' }, mockDb);
    expect(first.id).toBe(99);

    // Second student attempting the exact same slot receives 409 Conflict
    await expect(
      bookSlot({ studentId: 2, slotId: 10, reason: 'Also want this slot' }, mockDb)
    ).rejects.toMatchObject({
      status: 409,
    });
  });

  test('enforces valid appointment status flow by role', () => {
    // Valid counsellor flow: REQUESTED -> CONFIRMED -> COMPLETED
    expect(() => assertValidTransition('REQUESTED', 'CONFIRMED', 'counsellor')).not.toThrow();
    expect(() => assertValidTransition('CONFIRMED', 'COMPLETED', 'counsellor')).not.toThrow();

    // Student cannot confirm or complete appointments
    expect(() => assertValidTransition('REQUESTED', 'CONFIRMED', 'student')).toThrow(BookingError);
    expect(() => assertValidTransition('REQUESTED', 'CANCELLED', 'student')).not.toThrow();

    // Cancelled appointment cannot be re-confirmed
    expect(() => assertValidTransition('CANCELLED', 'CONFIRMED', 'counsellor')).toThrow(BookingError);
  });
});
