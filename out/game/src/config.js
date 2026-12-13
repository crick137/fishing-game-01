// Sunset Pier — configuration: species, shop, day and world constants.
// All values are game design, written for this entry.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 312; // y of the water surface
export const PIER_Y = 292; // y of the pier deck
export const DAY_LENGTH = 180; // seconds in one fishing day

// Fish species: name, colours, weight range (kg), value per kg ($), fight
// (how hard it pulls), rarity weight for spawning, and preferred depth band.
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', body: '#7fb069', belly: '#e9f5db', fin: '#4e7a3a',
    minKg: 0.2, maxKg: 0.6, perKg: 6, fight: 0.5, rarity: 30, depth: [0.15, 0.45] },
  { id: 'perch', name: 'Yellow Perch', body: '#e9c46a', belly: '#fefae0', fin: '#d97b29',
    minKg: 0.3, maxKg: 0.9, perKg: 8, fight: 0.7, rarity: 26, depth: [0.2, 0.55] },
  { id: 'crappie', name: 'Crappie', body: '#b8c0cc', belly: '#f1f5f9', fin: '#64748b',
    minKg: 0.4, maxKg: 1.1, perKg: 10, fight: 0.8, rarity: 20, depth: [0.3, 0.6] },
  { id: 'bass', name: 'Largemouth Bass', body: '#588157', belly: '#dde5b6', fin: '#3a5a40',
    minKg: 0.8, maxKg: 2.4, perKg: 14, fight: 1.2, rarity: 14, depth: [0.35, 0.7] },
  { id: 'catfish', name: 'Channel Catfish', body: '#6c757d', belly: '#dee2e6', fin: '#495057',
    minKg: 1.5, maxKg: 4.5, perKg: 12, fight: 1.6, rarity: 8, depth: [0.55, 0.9] },
  { id: 'koi', name: 'Golden Koi', body: '#f4a261', belly: '#ffe8c2', fin: '#e76f51',
    minKg: 1.0, maxKg: 2.0, perKg: 40, fight: 1.4, rarity: 2, depth: [0.25, 0.6] },
];

// Shop items: id, name, blurb, cost, max level, and what each level does.
export const SHOP_ITEMS = [
  { id: 'bait', name: 'Juicy Worms', blurb: 'Fish bite sooner and from further away.',
    cost: 15, max: 3, apply: (s) => { s.shop.bait += 1; } },
  { id: 'line', name: 'Braided Line', blurb: 'Stronger line: much harder to snap.',
    cost: 30, max: 3, apply: (s) => { s.shop.line += 1; } },
  { id: 'reel', name: 'Fast Reel', blurb: 'Reel in faster with every crank.',
    cost: 40, max: 3, apply: (s) => { s.shop.reel += 1; } },
  { id: 'sonar', name: 'Pocket Sonar', blurb: 'See every fish under the water.',
    cost: 25, max: 1, apply: (s) => { s.shop.sonar = true; } },
  { id: 'lure', name: 'Golden Lure', blurb: 'Rare fish can no longer resist.',
    cost: 60, max: 2, apply: (s) => { s.shop.lure += 1; } },
];

export function money(n) { return '$' + n.toFixed(0); }

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function lerp(a, b, t) { return a + (b - a) * t; }
