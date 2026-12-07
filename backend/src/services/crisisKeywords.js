// Simple, transparent crisis-keyword check for peer support posts.
// Any matched phrase auto-flags the post as ESCALATED for urgent human review.

const CRISIS_KEYWORDS = [
  'suicide',
  'kill myself',
  'end my life',
  'want to die',
  'better off dead',
  'hurt myself',
  'self-harm',
  'self harm',
  'no reason to live',
  'ending it all',
];

function detectCrisisKeywords(text) {
  if (!text) return { flagged: false, matchedKeyword: null };
  const normalized = String(text).toLowerCase();

  for (const keyword of CRISIS_KEYWORDS) {
    if (normalized.includes(keyword)) {
      return { flagged: true, matchedKeyword: keyword };
    }
  }

  return { flagged: false, matchedKeyword: null };
}

module.exports = { CRISIS_KEYWORDS, detectCrisisKeywords };
