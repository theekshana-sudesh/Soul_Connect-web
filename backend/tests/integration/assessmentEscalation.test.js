// Integration tests for encrypted mood check-ins, consent enforcement, and assessment escalation creation.

require('dotenv').config();
const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

describe('Mood & Assessment Escalation integration', () => {
  const testEmail = `test-assess-${Date.now()}@soulconnect.test`;
  let token = '';
  let userId = null;

  beforeAll(async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Assessment Test Student',
      email: testEmail,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    token = reg.body.token;
    userId = reg.body.user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  test('blocks assessment submission before consent is accepted (403)', async () => {
    const res = await request(app)
      .post('/api/assessments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'PHQ9',
        answers: [0, 0, 0, 0, 0, 0, 0, 0, 0],
      });

    expect(res.status).toBe(403);
  });

  test('encrypts mood notes in PostgreSQL and returns decrypted note to owner', async () => {
    const plainNote = 'Private exam stress note';
    const postRes = await request(app)
      .post('/api/moods')
      .set('Authorization', `Bearer ${token}`)
      .send({ moodScore: 2, note: plainNote });

    expect(postRes.status).toBe(201);
    expect(postRes.body.entry.note).toBe(plainNote);

    const dbRow = await prisma.moodEntry.findUnique({
      where: { id: postRes.body.entry.id },
    });
    expect(dbRow.encryptedNote).not.toBe(plainNote);
    expect(dbRow.encryptedNote.split(':')).toHaveLength(3);

    const getRes = await request(app)
      .get('/api/moods?days=7')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.entries[0].note).toBe(plainNote);
    expect(getRes.body.trend.entryCount).toBe(1);
  });

  test('creates an escalation record when PHQ-9 item 9 > 0', async () => {
    await request(app)
      .post('/api/consent')
      .set('Authorization', `Bearer ${token}`)
      .send({ shareAssessmentsWithCounsellor: true });

    const res = await request(app)
      .post('/api/assessments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'PHQ9',
        answers: [1, 1, 1, 0, 0, 0, 0, 0, 2],
      });

    expect(res.status).toBe(201);
    expect(res.body.escalated).toBe(true);
    expect(res.body.escalation).toBeTruthy();
    expect(res.body.escalation.sourceType).toBe('ASSESSMENT');

    const dbEscalation = await prisma.escalation.findFirst({
      where: { studentId: userId, sourceId: res.body.assessment.id },
    });
    expect(dbEscalation).toBeTruthy();
    expect(dbEscalation.status).toBe('OPEN');
  });
});
