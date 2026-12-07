// Integration tests for registration, login, /api/auth/me, and consent lifecycle.

require('dotenv').config();
const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

describe('Auth & Consent API integration', () => {
  const testEmail = `test-auth-${Date.now()}@soulconnect.test`;
  let authToken = '';

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  test('POST /api/auth/register creates a student account and returns JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Student',
      email: testEmail,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.consent).toBeNull();
    authToken = res.body.token;
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Student Duplicate',
      email: testEmail,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });

    expect(res.status).toBe(409);
  });

  test('POST /api/auth/login rejects wrong password and accepts valid credentials', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'Password123!',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.token).toBeTruthy();
  });

  test('GET /api/auth/me requires Bearer token and returns user profile', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(testEmail);
  });

  test('POST /api/consent and PATCH /api/consent/withdraw manage student consent', async () => {
    const acceptRes = await request(app)
      .post('/api/consent')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ shareAssessmentsWithCounsellor: true });

    expect(acceptRes.status).toBe(201);
    expect(acceptRes.body.consent.shareAssessmentsWithCounsellor).toBe(true);
    expect(acceptRes.body.consent.withdrawnAt).toBeNull();

    const withdrawRes = await request(app)
      .patch('/api/consent/withdraw')
      .set('Authorization', `Bearer ${authToken}`);

    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.consent.shareAssessmentsWithCounsellor).toBe(false);
    expect(withdrawRes.body.consent.withdrawnAt).toBeTruthy();
  });
});
