// Privacy Consent routes.
// Students must review and accept plain-language consent before taking self-assessments,
// and may withdraw consent at any time in Settings.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const consentSchema = z.object({
  shareAssessmentsWithCounsellor: z.boolean().default(false),
});

// GET /api/consent - Returns the user's latest consent record
router.get('/', requireAuth, async (req, res) => {
  const consent = await prisma.consent.findFirst({
    where: { userId: req.user.id },
    orderBy: { id: 'desc' },
  });

  return res.json({ consent });
});

// POST /api/consent - Accept consent (or re-enable after withdrawal)
router.post('/', requireAuth, validateBody(consentSchema), async (req, res) => {
  const { shareAssessmentsWithCounsellor } = req.body;

  const consent = await prisma.consent.create({
    data: {
      userId: req.user.id,
      shareAssessmentsWithCounsellor,
      acceptedTermsAt: new Date(),
      withdrawnAt: null,
    },
  });

  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'CONSENT_ACCEPTED',
    targetType: 'Consent',
    targetId: consent.id,
    details: `shareAssessmentsWithCounsellor=${shareAssessmentsWithCounsellor}`,
  });

  return res.status(201).json({ consent });
});

// PATCH /api/consent/withdraw - Withdraw consent and stop counsellor triage sharing immediately
router.patch('/withdraw', requireAuth, async (req, res) => {
  const latest = await prisma.consent.findFirst({
    where: { userId: req.user.id },
    orderBy: { id: 'desc' },
  });

  if (!latest || latest.withdrawnAt) {
    return res.status(400).json({ error: 'No active consent to withdraw.' });
  }

  const updated = await prisma.consent.update({
    where: { id: latest.id },
    data: {
      shareAssessmentsWithCounsellor: false,
      withdrawnAt: new Date(),
    },
  });

  await logAudit({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'CONSENT_WITHDRAWN',
    targetType: 'Consent',
    targetId: updated.id,
  });

  return res.json({
    consent: updated,
    message: 'Your consent has been withdrawn and counsellor sharing is turned off.',
  });
});

module.exports = router;
