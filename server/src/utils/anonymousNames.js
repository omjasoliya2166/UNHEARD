const ADJECTIVES = [
  'Quiet', 'Warm', 'Gentle', 'Misty', 'Calm', 'Silver', 'Amber', 'Soft',
  'Distant', 'Velvet', 'Hollow', 'Still', 'Autumn', 'Cedar', 'Linen', 'Dusk',
  'Lucid', 'Steady', 'Candid', 'Kindred', 'Silent', 'Wandering', 'Humble', 'Bright',
];

const NOUNS = [
  'Sparrow', 'Harbor', 'Lantern', 'Willow', 'River', 'Compass', 'Meadow', 'Echo',
  'Pebble', 'Pine', 'Horizon', 'Finch', 'Breeze', 'Canyon', 'Ember', 'Birch',
  'Cloud', 'Brook', 'Thistle', 'Drift', 'Acorn', 'Reed', 'Summit', 'Moon',
];

export function generateAnonymousName() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${adj} ${noun} ${num}`;
}
