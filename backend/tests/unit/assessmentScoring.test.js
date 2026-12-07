// Unit tests for assessment scoring, mood trend calculation, and AES-256-GCM encryption.

require('dotenv').config();
const {
  scoreAssessment,
  calculateMoodTrend,
} = require('../../src/services/assessmentScoring');
const { encryptText, decryptText } = require('../../src/utils/crypto');

describe('assessmentScoring service', () => {
  test('scores PHQ-9 minimal band without escalating or diagnosing', () => {
    const result = scoreAssessment('PHQ9', [0, 1, 0, 1, 0, 0, 0, 0, 0]);
    expect(result.totalScore).toBe(2);
    expect(result.indicativeBand).toBe('Minimal mood distress indicators');
    expect(result.indicativeBand.toLowerCase()).not.toContain('depression');
    expect(result.shouldEscalate).toBe(false);
  });

  test('escalates PHQ-9 immediately when item 9 > 0 even if total score is low', () => {
    const result = scoreAssessment('PHQ9', [0, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(result.totalScore).toBe(1);
    expect(result.item9Score).toBe(1);
    expect(result.shouldEscalate).toBe(true);
    expect(result.escalationReason).toContain('item 9');
  });

  test('escalates PHQ-9 when total score reaches highest band (>= 20)', () => {
    const result = scoreAssessment('PHQ9', [3, 3, 3, 3, 2, 2, 2, 2, 0]);
    expect(result.totalScore).toBe(20);
    expect(result.bandLevel).toBe('severe');
    expect(result.shouldEscalate).toBe(true);
  });

  test('scores GAD-7 moderate vs highest band accurately', () => {
    const mod = scoreAssessment('GAD7', [2, 2, 2, 1, 1, 1, 1]);
    expect(mod.totalScore).toBe(10);
    expect(mod.indicativeBand).toBe('Moderate stress indicators');
    expect(mod.shouldEscalate).toBe(false);

    const high = scoreAssessment('GAD7', [3, 3, 2, 2, 2, 2, 2]);
    expect(high.totalScore).toBe(16);
    expect(high.bandLevel).toBe('severe');
    expect(high.shouldEscalate).toBe(true);
  });

  test('rejects invalid answer arrays', () => {
    expect(() => scoreAssessment('PHQ9', [1, 2])).toThrow();
    expect(() => scoreAssessment('GAD7', [0, 0, 0, 0, 0, 0, 4])).toThrow();
  });
});

describe('calculateMoodTrend helper', () => {
  test('returns insufficient_data for empty entries', () => {
    const trend = calculateMoodTrend([], 7);
    expect(trend.entryCount).toBe(0);
    expect(trend.averageMood).toBeNull();
    expect(trend.direction).toBe('insufficient_data');
    expect(trend.dailySeries).toEqual([]);
  });

  test('filters entries by days window and detects improving trend', () => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const entries = [
      { moodScore: 1, createdAt: new Date(now - 20 * dayMs).toISOString() }, // Outside 7d window
      { moodScore: 2, createdAt: new Date(now - 5 * dayMs).toISOString() },
      { moodScore: 2, createdAt: new Date(now - 4 * dayMs).toISOString() },
      { moodScore: 4, createdAt: new Date(now - 2 * dayMs).toISOString() },
      { moodScore: 5, createdAt: new Date(now - 1 * dayMs).toISOString() },
    ];

    const trend7 = calculateMoodTrend(entries, 7);
    expect(trend7.entryCount).toBe(4);
    expect(trend7.averageMood).toBe(3.3);
    expect(trend7.direction).toBe('improving');
    expect(trend7.dailySeries).toHaveLength(4);

    const trend30 = calculateMoodTrend(entries, 30);
    expect(trend30.entryCount).toBe(5);
  });
});

describe('AES-256-GCM encryption utility', () => {
  test('encrypts and decrypts text with unique random IVs', () => {
    const secretNote = 'Feeling anxious before tomorrow morning viva.';
    const cipher1 = encryptText(secretNote);
    const cipher2 = encryptText(secretNote);

    expect(cipher1).not.toBe(secretNote);
    expect(cipher1).not.toBe(cipher2); // Random IV guarantees different ciphertext
    expect(decryptText(cipher1)).toBe(secretNote);
    expect(decryptText(cipher2)).toBe(secretNote);
  });
});
