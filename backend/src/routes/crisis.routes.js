// Crisis support routes.
// Lets a signed-in student send an immediate "Alert campus support" escalation to human counsellors.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const alertSchema = z.object({
  note: z.string().trim().max(300).optional(),
});

// POST /api/crisis/alert
router.post('/alert', requireAuth, requireRole('student'), validateBody(alertSchema), async (req, res) => {
  const reason = req.body.note
    ? `Student triggered campus support alert: ${req.body.note}`
    : 'Student clicked Alert campus support from Crisis Panel';

  const escalation = await prisma.escalation.create({
    data: {
      studentId: req.user.id,
      sourceType: 'MANUAL_CRISIS',
      reason,
      status: 'OPEN',
    },
  });

  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'CRISIS_ALERT_CREATED',
    targetType: 'Escalation',
    targetId: escalation.id,
  });

  return res.status(201).json({
    escalation,
    message: 'Campus support has been alerted. Please also reach out to a helpline if you need immediate voice support.',
  });
});

module.exports = router;
