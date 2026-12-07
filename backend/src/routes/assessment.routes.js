// Self-assessment routes: PHQ-9 and GAD-7 questionnaires, indicative-band scoring,
// resource recommendations, and automatic escalation on high risk.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { logAudit } = require('../utils/auditLogger');
const {
  FREQUENCY_OPTIONS,
  PHQ9_QUESTIONS,
  GAD7_QUESTIONS,
  scoreAssessment,
  buildRecommendedGuidance,
} = require('../services/assessmentScoring');

const router = express.Router();

const submitAssessmentSchema = z
  .object({
    type: z.enum(['PHQ9', 'GAD7']),
    answers: z.array(z.number().int().min(0).max(3)),
  })
  .superRefine((data, ctx) => {
    const expected = data.type === 'PHQ9' ? 9 : 7;
    if (data.answers.length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${data.type} requires exactly ${expected} answers.`,
        path: ['answers'],
      });
    }
  });

// GET /api/assessments/questions - Public-domain PHQ-9 & GAD-7 questions
router.get('/questions', requireAuth, (req, res) => {
  return res.json({
    frequencyOptions: FREQUENCY_OPTIONS,
    questionnaires: {
      PHQ9: {
        type: 'PHQ9',
        title: 'Mood & Energy Reflection (PHQ-9)',
        subtitle: 'Over the last 2 weeks, how often have you been bothered by any of the following?',
        questions: PHQ9_QUESTIONS,
      },
      GAD7: {
        type: 'GAD7',
        title: 'Stress & Worry Reflection (GAD-7)',
        subtitle: 'Over the last 2 weeks, how often have you been bothered by the following?',
        questions: GAD7_QUESTIONS,
      },
    },
  });
});

// POST /api/assessments - Submit answers (requires active consent)
router.post('/', requireAuth, requireRole('student'), validateBody(submitAssessmentSchema), async (req, res) => {
  try {
    // Safety rule: require active plain-language consent before saving any assessment
    const latestConsent = await prisma.consent.findFirst({
      where: { userId: req.user.id },
      orderBy: { id: 'desc' },
    });

    if (!latestConsent || latestConsent.withdrawnAt) {
      return res.status(403).json({
        error: 'Active privacy consent is required before completing a self-assessment.',
      });
    }

    const { type, answers } = req.body;
    const scoring = scoreAssessment(type, answers);

    const result = await prisma.$transaction(async (tx) => {
      const assessment = await tx.assessment.create({
        data: {
          userId: req.user.id,
          type,
          answers,
          totalScore: scoring.totalScore,
          indicativeBand: scoring.indicativeBand,
          item9Score: scoring.item9Score,
        },
      });

      let escalation = null;
      if (scoring.shouldEscalate) {
        escalation = await tx.escalation.create({
          data: {
            studentId: req.user.id,
            sourceType: 'ASSESSMENT',
            sourceId: assessment.id,
            reason: scoring.escalationReason,
            status: 'OPEN',
          },
        });
      }

      return { assessment, escalation };
    });

    if (result.escalation) {
      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'ASSESSMENT_ESCALATED',
        targetType: 'Escalation',
        targetId: result.escalation.id,
        details: scoring.escalationReason,
      });
    }

    const dbResources = await prisma.resource.findMany({
      where: { isPublished: true },
      orderBy: { helpfulCount: 'desc' },
      take: 3,
    });

    const guidance = buildRecommendedGuidance({ latestAssessment: scoring });

    return res.status(201).json({
      assessment: result.assessment,
      scoring,
      escalated: Boolean(result.escalation),
      escalation: result.escalation,
      guidance,
      resources: dbResources,
    });
  } catch (error) {
    console.error('Submit assessment error:', error);
    return res.status(500).json({ error: 'Unable to process self-assessment.' });
  }
});

// GET /api/assessments/me - Student's past assessments + recommendations
router.get('/me', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const assessments = await prisma.assessment.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const recentMoods = await prisma.moodEntry.findMany({
      where: {
        userId: req.user.id,
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
    });

    const avgMood =
      recentMoods.length > 0
        ? recentMoods.reduce((sum, m) => sum + m.moodScore, 0) / recentMoods.length
        : null;

    let latestScoring = null;
    if (assessments.length > 0) {
      const latest = assessments[0];
      latestScoring = scoreAssessment(latest.type, latest.answers);
    }

    const guidance = buildRecommendedGuidance({
      latestAssessment: latestScoring,
      averageMood: avgMood,
    });

    const resources = await prisma.resource.findMany({
      where: { isPublished: true },
      orderBy: { helpfulCount: 'desc' },
      take: 3,
    });

    return res.json({
      assessments,
      latestScoring,
      guidance,
      resources,
    });
  } catch (error) {
    console.error('Get assessments error:', error);
    return res.status(500).json({ error: 'Unable to load assessment history.' });
  }
});

module.exports = router;
