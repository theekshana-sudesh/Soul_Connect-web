// Integration tests for peer support anonymity, moderation queue, reactions, comments,
// reporting, and crisis-keyword auto-escalation.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

describe('Peer Support & Moderation integration', () => {
  const suffix = Date.now();
  const s1Email = `test-peer1-${suffix}@soulconnect.test`;
  const s2Email = `test-peer2-${suffix}@soulconnect.test`;
  const modEmail = `test-mod-${suffix}@soulconnect.test`;

  let s1Token;
  let s1Name = 'Real Secret Student One';
  let s1Id;
  let s2Token;
  let modToken;
  let postId;

  beforeAll(async () => {
    const s1 = await request(app).post('/api/auth/register').send({
      name: s1Name,
      email: s1Email,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    s1Token = s1.body.token;
    s1Id = s1.body.user.id;

    const s2 = await request(app).post('/api/auth/register').send({
      name: 'Student Two Viewer',
      email: s2Email,
      password: 'Password123!',
      acceptedDisclaimer: true,
    });
    s2Token = s2.body.token;

    const hash = await bcrypt.hash('Password123!', 10);
    const mod = await prisma.user.create({
      data: {
        name: 'Peer Moderator',
        email: modEmail,
        passwordHash: hash,
        role: 'moderator',
      },
    });
    modToken = jwt.sign({ userId: mod.id, role: 'moderator' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [s1Email, s2Email, modEmail] } },
    });
    await prisma.$disconnect();
  });

  test('anonymous post starts PENDING, hides real identity, and appears after moderator approval', async () => {
    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${s1Token}`)
      .send({
        title: 'Exam stress',
        body: 'Feeling nervous about finals week, taking short walks to breathe.',
        isAnonymous: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.post.status).toBe('PENDING');
    expect(createRes.body.post.authorId).toBeUndefined();
    expect(createRes.body.post.displayAlias).not.toBe(s1Name);
    postId = createRes.body.post.id;

    // Student 2 must NOT see pending post
    const beforeFeed = await request(app)
      .get('/api/posts')
      .set('Authorization', `Bearer ${s2Token}`);
    expect(beforeFeed.body.posts.some((p) => p.id === postId)).toBe(false);

    // Student cannot access moderation queue
    const forbiddenQueue = await request(app)
      .get('/api/moderation/queue')
      .set('Authorization', `Bearer ${s1Token}`);
    expect(forbiddenQueue.status).toBe(403);

    // Moderator sees post in queue and approves it
    const queueRes = await request(app)
      .get('/api/moderation/queue')
      .set('Authorization', `Bearer ${modToken}`);
    expect(queueRes.status).toBe(200);
    expect(queueRes.body.queue.some((p) => p.id === postId)).toBe(true);

    const approveRes = await request(app)
      .patch(`/api/moderation/posts/${postId}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ action: 'APPROVE', reason: 'Kind and supportive reflection' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.post.status).toBe('APPROVED');

    // Student 2 sees approved post WITHOUT real author identity
    const afterFeed = await request(app)
      .get('/api/posts')
      .set('Authorization', `Bearer ${s2Token}`);
    const visiblePost = afterFeed.body.posts.find((p) => p.id === postId);
    expect(visiblePost).toBeTruthy();
    expect(visiblePost.authorId).toBeUndefined();
    expect(JSON.stringify(visiblePost)).not.toContain(s1Name);
    expect(JSON.stringify(visiblePost)).not.toContain(s1Email);
  });

  test('student can react, comment anonymously, and report a post', async () => {
    const reactRes = await request(app)
      .post(`/api/posts/${postId}/react`)
      .set('Authorization', `Bearer ${s2Token}`);
    expect(reactRes.status).toBe(200);
    expect(reactRes.body.reacted).toBe(true);
    expect(reactRes.body.supportCount).toBe(1);

    const commentRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({ body: 'You have got this! Take breaks.', isAnonymous: true });
    expect(commentRes.status).toBe(201);
    expect(commentRes.body.comment.authorId).toBeUndefined();

    const reportRes = await request(app)
      .post(`/api/posts/${postId}/report`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({ reason: 'Checking report moderation queue flow' });
    expect(reportRes.status).toBe(201);

    const queueRes = await request(app)
      .get('/api/moderation/queue')
      .set('Authorization', `Bearer ${modToken}`);
    const reported = queueRes.body.queue.find((p) => p.id === postId);
    expect(reported).toBeTruthy();
    expect(reported.reports.length).toBeGreaterThan(0);
  });

  test('crisis keywords auto-flag post as ESCALATED and create an escalation record', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${s1Token}`)
      .send({
        title: 'General',
        body: 'Everything feels too heavy and I feel like I want to die tonight.',
        isAnonymous: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.autoEscalated).toBe(true);
    expect(res.body.post.status).toBe('ESCALATED');

    const esc = await prisma.escalation.findFirst({
      where: { studentId: s1Id, sourceType: 'POST', sourceId: res.body.post.id },
    });
    expect(esc).toBeTruthy();
    expect(esc.status).toBe('OPEN');
  });
});
