// Integration tests for Resource Library (search, save, helpful), Admin CRUD,
// user role/active management, anonymised overview, and audit_logs.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

describe('Resource Library & Admin Governance integration', () => {
  const suffix = Date.now();
  const adminEmail = `test-admin-${suffix}@soulconnect.test`;
  const studentEmail = `test-res-stu-${suffix}@soulconnect.test`;

  let adminToken;
  let studentToken;
  let studentId;
  let createdResourceId;

  beforeAll(async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    const admin = await prisma.user.create({
      data: {
        name: 'System Admin Test',
        email: adminEmail,
        passwordHash: hash,
        role: 'admin',
      },
    });
    adminToken = jwt.sign({ userId: admin.id, role: 'admin' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    const s = await request(app).post('/api/auth/register').send({
      name: 'Resource Test Student',
      email: studentEmail,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    studentToken = s.body.token;
    studentId = s.body.user.id;

    // Log a private mood note to verify admin overview never leaks it
    await request(app)
      .post('/api/moods')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ moodScore: 3, note: 'SECRET_MOOD_NOTE_SHOULD_NOT_APPEAR_IN_ADMIN' });
  });

  afterAll(async () => {
    if (createdResourceId) {
      await prisma.resource.deleteMany({ where: { id: createdResourceId } });
    }
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, studentEmail] } } });
    await prisma.$disconnect();
  });

  test('student is blocked (403) from Admin routes while Admin can CRUD resources', async () => {
    const forbidden = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized',
        category: 'ARTICLE',
        summary: 'Blocked',
        content: 'Blocked',
      });
    expect(forbidden.status).toBe(403);

    const createRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: `4-4-6 Calming Breath ${suffix}`,
        category: 'EXERCISE',
        tags: ['breathing', 'exam stress'],
        summary: 'Gentle breathing exercise for exam nerves.',
        content: 'Breathe in 4 seconds, hold 4 seconds, breathe out 6 seconds.',
      });
    expect(createRes.status).toBe(201);
    createdResourceId = createRes.body.resource.id;
  });

  test('student can search/filter resources, save favourites, and rate helpful once', async () => {
    const searchRes = await request(app)
      .get(`/api/resources?q=${suffix}&category=EXERCISE`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.resources.some((r) => r.id === createdResourceId)).toBe(true);

    const saveRes = await request(app)
      .post(`/api/resources/${createdResourceId}/save`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.isSaved).toBe(true);

    const help1 = await request(app)
      .post(`/api/resources/${createdResourceId}/helpful`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(help1.status).toBe(200);
    expect(help1.body.helpfulCount).toBe(1);

    // Second helpful click from same student must not double-count
    const help2 = await request(app)
      .post(`/api/resources/${createdResourceId}/helpful`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(help2.status).toBe(200);
    expect(help2.body.helpfulCount).toBe(1);
    expect(help2.body.alreadyMarked).toBe(true);
  });

  test('admin overview returns anonymised aggregates only, updates user, and logs audit trail', async () => {
    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.anonymised).toBe(true);
    expect(JSON.stringify(overviewRes.body)).not.toContain('SECRET_MOOD_NOTE_SHOULD_NOT_APPEAR_IN_ADMIN');
    expect(JSON.stringify(overviewRes.body)).not.toContain(studentEmail);

    const patchUser = await request(app)
      .patch(`/api/admin/users/${studentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(patchUser.status).toBe(200);
    expect(patchUser.body.user.isActive).toBe(false);

    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.logs.some((l) => l.action === 'ADMIN_UPDATED_USER')).toBe(true);
  });
});
