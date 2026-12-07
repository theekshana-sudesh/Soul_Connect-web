// Integration tests proving two students cannot book the same slot,
// encrypted booking notes, reschedule/cancel flow, and consented-only counsellor triage.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

describe('Counsellor Booking & Consented Triage integration', () => {
  const suffix = Date.now();
  const counsellorEmail = `test-counsellor-${suffix}@soulconnect.test`;
  const student1Email = `test-s1-${suffix}@soulconnect.test`;
  const student2Email = `test-s2-${suffix}@soulconnect.test`;

  let counsellorId;
  let counsellorToken;
  let student1Id;
  let student1Token;
  let student2Id;
  let student2Token;
  let slot1Id;
  let slot2Id;

  beforeAll(async () => {
    const hash = await bcrypt.hash('Password123!', 10);

    const counsellor = await prisma.user.create({
      data: {
        name: 'Dr. Test Counsellor',
        email: counsellorEmail,
        passwordHash: hash,
        role: 'counsellor',
      },
    });
    counsellorId = counsellor.id;
    counsellorToken = jwt.sign(
      { userId: counsellor.id, role: 'counsellor' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const s1 = await request(app).post('/api/auth/register').send({
      name: 'Student One',
      email: student1Email,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    student1Id = s1.body.user.id;
    student1Token = s1.body.token;

    const s2 = await request(app).post('/api/auth/register').send({
      name: 'Student Two',
      email: student2Email,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    student2Id = s2.body.user.id;
    student2Token = s2.body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [counsellorEmail, student1Email, student2Email] } },
    });
    await prisma.$disconnect();
  });

  test('counsellor creates availability slots and two students cannot book the same slot', async () => {
    const start1 = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const end1 = new Date(start1.getTime() + 45 * 60 * 1000);
    const start2 = new Date(Date.now() + 72 * 60 * 60 * 1000);
    const end2 = new Date(start2.getTime() + 45 * 60 * 1000);

    const slotRes1 = await request(app)
      .post('/api/slots')
      .set('Authorization', `Bearer ${counsellorToken}`)
      .send({ startTime: start1.toISOString(), endTime: end1.toISOString() });
    expect(slotRes1.status).toBe(201);
    slot1Id = slotRes1.body.slot.id;

    const slotRes2 = await request(app)
      .post('/api/slots')
      .set('Authorization', `Bearer ${counsellorToken}`)
      .send({ startTime: start2.toISOString(), endTime: end2.toISOString() });
    expect(slotRes2.status).toBe(201);
    slot2Id = slotRes2.body.slot.id;

    // Concurrent booking race: Student 1 and Student 2 try to book slot1Id simultaneously
    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${student1Token}`)
        .send({ slotId: slot1Id, reason: 'Sensitive booking note for counsellor' }),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${student2Token}`)
        .send({ slotId: slot1Id, reason: 'Second student attempt' }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const createdCount = await prisma.appointment.count({ where: { slotId: slot1Id } });
    expect(createdCount).toBe(1);

    // Verify encrypted reason in DB
    const appt = await prisma.appointment.findUnique({ where: { slotId: slot1Id } });
    expect(appt.encryptedReason).toBeTruthy();
    expect(appt.encryptedReason).not.toContain('Sensitive');

    // Whoever won can reschedule or cancel
    const winnerToken = resA.status === 201 ? student1Token : student2Token;
    const apptId = resA.status === 201 ? resA.body.appointment.id : resB.body.appointment.id;

    const reschedRes = await request(app)
      .patch(`/api/appointments/${apptId}/reschedule`)
      .set('Authorization', `Bearer ${winnerToken}`)
      .send({ newSlotId: slot2Id });
    expect(reschedRes.status).toBe(200);
    expect(reschedRes.body.appointment.slotId).toBe(slot2Id);

    const oldSlot = await prisma.availabilitySlot.findUnique({ where: { id: slot1Id } });
    expect(oldSlot.isBooked).toBe(false);
  });

  test('counsellor triage shows ONLY students who consented to share assessments', async () => {
    // Student 1 consents WITH sharing ON and submits assessment
    await request(app)
      .post('/api/consent')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ shareAssessmentsWithCounsellor: true });
    await request(app)
      .post('/api/assessments')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ type: 'GAD7', answers: [1, 1, 1, 1, 1, 0, 0] });

    // Student 2 consents WITH sharing OFF and submits assessment
    await request(app)
      .post('/api/consent')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ shareAssessmentsWithCounsellor: false });
    await request(app)
      .post('/api/assessments')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ type: 'GAD7', answers: [1, 1, 1, 1, 1, 1, 0] });

    const triageRes = await request(app)
      .get('/api/counsellor/triage')
      .set('Authorization', `Bearer ${counsellorToken}`);

    expect(triageRes.status).toBe(200);
    const triagedIds = triageRes.body.consentedTriage.map((t) => t.studentId);
    expect(triagedIds).toContain(student1Id);
    expect(triagedIds).not.toContain(student2Id);
  });
});
