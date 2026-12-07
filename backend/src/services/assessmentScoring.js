// Pure, testable Self-Assessment Scoring & Mood Trend Calculation service.
// IMPORTANT SAFETY RULE: Never diagnose. All labels are supportive, indicative bands only.

const FREQUENCY_OPTIONS = [
  { value: 0, label: 'Not at all', hint: '0 days in the past two weeks' },
  { value: 1, label: 'Several days', hint: 'A few days over the past two weeks' },
  { value: 2, label: 'More than half the days', hint: '7 or more days in the past two weeks' },
  { value: 3, label: 'Nearly every day', hint: 'Almost daily in the past two weeks' },
];

// Public-domain PHQ-9 items (phrased clearly for student self-reflection)
const PHQ9_QUESTIONS = [
  'Little interest or pleasure in doing things',
  'Feeling down, low, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you have let yourself down',
  'Trouble concentrating on things, such as reading or studying',
  'Moving or speaking so slowly that other people noticed — or being restless and fidgety',
  'Thoughts that you would be better off dead, or of hurting yourself in some way',
];

// Public-domain GAD-7 items
const GAD7_QUESTIONS = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
];

function scoreAssessment(type, answers) {
  if (type !== 'PHQ9' && type !== 'GAD7') {
    throw new Error('Assessment type must be PHQ9 or GAD7');
  }

  const expectedLength = type === 'PHQ9' ? 9 : 7;
  if (!Array.isArray(answers) || answers.length !== expectedLength) {
    throw new Error(`${type} requires exactly ${expectedLength} answers`);
  }

  for (const val of answers) {
    if (!Number.isInteger(val) || val < 0 || val > 3) {
      throw new Error('Each answer must be an integer between 0 and 3');
    }
  }

  const totalScore = answers.reduce((sum, val) => sum + val, 0);
  const item9Score = type === 'PHQ9' ? answers[8] : null;

  let indicativeBand = '';
  let bandLevel = 'low'; // 'low' | 'mild' | 'moderate' | 'high' | 'severe'
  let supportMessage = '';

  if (type === 'PHQ9') {
    if (totalScore <= 4) {
      indicativeBand = 'Minimal mood distress indicators';
      bandLevel = 'low';
      supportMessage = 'Your responses suggest low current strain. Keep up small daily habits that support your rest and connection.';
    } else if (totalScore <= 9) {
      indicativeBand = 'Mild mood distress indicators';
      bandLevel = 'mild';
      supportMessage = 'You may be carrying some gentle fatigue or low mood lately. Exploring self-help routines or chatting with a peer can help.';
    } else if (totalScore <= 14) {
      indicativeBand = 'Moderate mood distress indicators';
      bandLevel = 'moderate';
      supportMessage = 'Things seem heavier right now. Consider booking a confidential session with a campus counsellor to talk things through.';
    } else if (totalScore <= 19) {
      indicativeBand = 'Moderately high mood distress indicators';
      bandLevel = 'high';
      supportMessage = 'You are carrying significant emotional weight. Reaching out to a campus counsellor this week is strongly encouraged.';
    } else {
      indicativeBand = 'High mood distress indicators';
      bandLevel = 'severe';
      supportMessage = 'Your responses suggest intense distress right now. Please connect with a campus counsellor or helpline right away—you do not have to carry this alone.';
    }
  } else {
    // GAD-7 bands
    if (totalScore <= 4) {
      indicativeBand = 'Minimal stress indicators';
      bandLevel = 'low';
      supportMessage = 'Your stress and worry levels look steady right now. Continue pacing your study and rest.';
    } else if (totalScore <= 9) {
      indicativeBand = 'Mild stress indicators';
      bandLevel = 'mild';
      supportMessage = 'Exam or deadline pressure may be showing up. Short breathing breaks and sleep routines can make a real difference.';
    } else if (totalScore <= 14) {
      indicativeBand = 'Moderate stress indicators';
      bandLevel = 'moderate';
      supportMessage = 'Worry appears to be sticking around most days. Booking a confidential chat with a counsellor can help lighten the load.';
    } else {
      indicativeBand = 'High stress indicators';
      bandLevel = 'severe';
      supportMessage = 'Your responses show very high stress and worry right now. Please reach out to a campus counsellor or a 24/7 helpline for support.';
    }
  }

  // ESCALATION RULE:
  // Trigger human escalation if PHQ-9 item 9 > 0 OR score falls in the highest band.
  const isHighestBand = bandLevel === 'severe';
  const hasSelfHarmIndicator = type === 'PHQ9' && item9Score > 0;
  const shouldEscalate = hasSelfHarmIndicator || isHighestBand;

  let escalationReason = null;
  if (hasSelfHarmIndicator && isHighestBand) {
    escalationReason = `PHQ-9 item 9 (${item9Score}) > 0 and highest indicative band (${totalScore}/27)`;
  } else if (hasSelfHarmIndicator) {
    escalationReason = `PHQ-9 self-harm reflection item 9 scored ${item9Score} (> 0)`;
  } else if (isHighestBand) {
    escalationReason = `${type} score (${totalScore}) is in the highest indicative band`;
  }

  return {
    type,
    totalScore,
    maxScore: type === 'PHQ9' ? 27 : 21,
    indicativeBand,
    bandLevel,
    supportMessage,
    item9Score,
    shouldEscalate,
    escalationReason,
  };
}

function calculateMoodTrend(entries, days = 7) {
  const validDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 7;
  const now = new Date();
  const cutoff = new Date(now.getTime() - validDays * 24 * 60 * 60 * 1000);

  const filtered = (entries || [])
    .filter((entry) => new Date(entry.createdAt) >= cutoff)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  if (filtered.length === 0) {
    return {
      days: validDays,
      entryCount: 0,
      averageMood: null,
      direction: 'insufficient_data',
      summaryText: 'No mood check-ins logged in this period yet.',
      dailySeries: [],
    };
  }

  const total = filtered.reduce((sum, entry) => sum + entry.moodScore, 0);
  const averageMood = Number((total / filtered.length).toFixed(1));

  // Group entries by YYYY-MM-DD so Recharts receives clean daily averages
  const byDay = new Map();
  for (const entry of filtered) {
    const dayKey = new Date(entry.createdAt).toISOString().slice(0, 10);
    if (!byDay.has(dayKey)) {
      byDay.set(dayKey, []);
    }
    byDay.get(dayKey).push(entry.moodScore);
  }

  const dailySeries = Array.from(byDay.entries()).map(([date, scores]) => {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return {
      date,
      label: date.slice(5), // MM-DD
      moodScore: Number(avg.toFixed(1)),
      checkIns: scores.length,
    };
  });

  let direction = 'steady';
  let summaryText = 'Your mood has stayed fairly steady across this window.';

  if (filtered.length < 2) {
    direction = 'insufficient_data';
    summaryText = 'Log a few more check-ins to see how your mood shifts over time.';
  } else {
    const mid = Math.floor(filtered.length / 2);
    const firstHalf = filtered.slice(0, mid);
    const secondHalf = filtered.slice(mid);
    const firstAvg = firstHalf.reduce((s, e) => s + e.moodScore, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, e) => s + e.moodScore, 0) / secondHalf.length;
    const diff = secondAvg - firstAvg;

    if (diff >= 0.35) {
      direction = 'improving';
      summaryText = 'Gentle upward trend in your recent check-ins.';
    } else if (diff <= -0.35) {
      direction = 'dipping';
      summaryText = 'Your recent check-ins look a bit lower—be extra kind to yourself and consider reaching out.';
    }
  }

  return {
    days: validDays,
    entryCount: filtered.length,
    averageMood,
    direction,
    summaryText,
    dailySeries,
  };
}

function buildRecommendedGuidance({ latestAssessment = null, averageMood = null }) {
  const recommendations = [];

  if (latestAssessment?.bandLevel === 'high' || latestAssessment?.bandLevel === 'severe' || latestAssessment?.item9Score > 0) {
    recommendations.push({
      title: 'Speak with a Campus Counsellor',
      category: 'SUPPORT',
      description: 'Book a confidential 1-on-1 slot or open the Crisis Support Panel for immediate Sri Lankan helplines (1926 / 1333).',
      actionPath: '/appointments',
    });
  }

  if (
    latestAssessment?.bandLevel === 'moderate' ||
    latestAssessment?.bandLevel === 'mild' ||
    (averageMood !== null && averageMood <= 3.2)
  ) {
    recommendations.push({
      title: '4-4-6 Calming Breath Exercise',
      category: 'EXERCISE',
      description: 'Slow breathing reduces nervous-system tension in under 3 minutes during exam stress.',
      actionPath: '/resources',
    });
    recommendations.push({
      title: 'Peer Support Community',
      category: 'COMMUNITY',
      description: 'Read or share anonymously with fellow students navigating similar semester pressure.',
      actionPath: '/community',
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: 'Daily Sleep & Study Pacing Guide',
      category: 'ARTICLE',
      description: 'Protect your energy with balanced study blocks, hydration, and consistent sleep habits.',
      actionPath: '/resources',
    });
  }

  return recommendations;
}

module.exports = {
  FREQUENCY_OPTIONS,
  PHQ9_QUESTIONS,
  GAD7_QUESTIONS,
  scoreAssessment,
  calculateMoodTrend,
  buildRecommendedGuidance,
};
