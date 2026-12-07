// Authentication routes: register, login, logout, and current-user profile (/api/auth/me).
// Public registration always creates a 'student' role to prevent privilege escalation.

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { generateAlias } = require('../utils/aliasGenerator');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(100),
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(100),
  acceptedDisclaimer: z
    .boolean()
    .refine((val) => val === true, 'Please acknowledge that SoulConnect does not replace professional care.'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function getLatestConsent(userId) {
  return prisma.consent.findFirst({
    where: { userId },
    orderBy: { id: 'desc' },
  });
}

// POST /api/auth/register
router.post('/register', validateBody(registerSchema), async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Public signup always assigns the 'student' role
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'student',
        anonymousAlias: generateAlias(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        anonymousAlias: true,
        createdAt: true,
      },
    });

    const token = signToken(user);

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetType: 'User',
      targetId: user.id,
    });

    return res.status(201).json({
      token,
      user,
      consent: null,
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

// POST /api/auth/login
router.post('/login', validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    const consent = await getLatestConsent(user.id);

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      targetType: 'User',
      targetId: user.id,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        anonymousAlias: user.anonymousAlias,
        createdAt: user.createdAt,
      },
      consent,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, async (req, res) => {
  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'USER_LOGOUT',
    targetType: 'User',
    targetId: req.user.id,
  });

  return res.json({ message: 'Signed out safely.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const consent = await getLatestConsent(req.user.id);
  return res.json({
    user: req.user,
    consent,
  });
});

module.exports = router;
