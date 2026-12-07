// Mood tracking routes: daily 1-5 mood check-ins with AES-256 encrypted optional notes
// and 7 / 30 / 90-day trend calculations.

const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { validateBody } = require('../middleware/validate');
const { encryptText, decryptText } = require('../utils/crypto');
const { calculateMoodTrend } = require('../services/assessmentScoring');

const router = express.Router();

const createMoodSchema = z.object({
  moodScore: z.number().int().min(1, 'Mood score must be between 1 and 5').max(5),
  note: z.string().trim().max(500, 'Note must be 500 characters or fewer').optional().nullable(),
});

// POST /api/moods - Log a daily mood check-in
router.post('/', requireAuth, requireRole('student'), validateBody(createMoodSchema), async (req, res) => {
  try {
    const { moodScore, note } = req.body;
    const encryptedNote = encryptText(note);

    const entry = await prisma.moodEntry.create({
      data: {
        userId: req.user.id,
        moodScore,
        encryptedNote,
      },
    });

    return res.status(201).json({
      entry: {
        id: entry.id,
        moodScore: entry.moodScore,
        note: decryptText(entry.encryptedNote),
        createdAt: entry.createdAt,
      },
    });
  } catch (error) {
    console.error('Create mood error:', error);
    return res.status(500).json({ error: 'Unable to save mood check-in.' });
  }
});

// GET /api/moods?days=7|30|90 - Get own mood entries and trend series
router.get('/', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const requestedDays = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
    const cutoff = new Date(Date.now() - requestedDays * 24 * 60 * 60 * 1000);

    const rows = await prisma.moodEntry.findMany({
      where: {
        userId: req.user.id,
        createdAt: { gte: cutoff },
      },
      orderBy: { createdAt: 'desc' },
    });

    const entries = rows.map((row) => ({
      id: row.id,
      moodScore: row.moodScore,
      note: decryptText(row.encryptedNote),
      createdAt: row.createdAt,
    }));

    const trend = calculateMoodTrend(entries, requestedDays);

    return res.json({
      days: requestedDays,
      entries,
      trend,
    });
  } catch (error) {
    console.error('Get moods error:', error);
    return res.status(500).json({ error: 'Unable to load mood trends.' });
  }
});

module.exports = router;
