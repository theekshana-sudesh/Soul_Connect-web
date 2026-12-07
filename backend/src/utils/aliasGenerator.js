// Generates friendly, stigma-free anonymous aliases for peer support posts/comments.
// Examples: "Calm Otter", "Gentle Heron", "Warm Cedar"

const ADJECTIVES = [
  'Calm',
  'Gentle',
  'Warm',
  'Quiet',
  'Kind',
  'Steady',
  'Peaceful',
  'Bright',
  'Soft',
  'Hopeful',
];

const NOUNS = [
  'Otter',
  'Heron',
  'Cedar',
  'Willow',
  'Finch',
  'River',
  'Breeze',
  'Lantern',
  'Fern',
  'Lotus',
];

function generateAlias() {
  const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const number = Math.floor(10 + Math.random() * 90);
  return `${adjective} ${noun} ${number}`;
}

module.exports = { generateAlias };
