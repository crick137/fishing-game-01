// Sunset Pier — small seeded random number generator (mulberry32) so the
// screenshot scenes are deterministic and the game still feels alive.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return Math.floor(lo + next() * (hi - lo + 1)); },
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    // Weighted pick over SPECIES-style entries with a `rarity` field.
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.rarity;
      let roll = next() * total;
      for (const e of entries) { roll -= e.rarity; if (roll <= 0) return e; }
      return entries[entries.length - 1];
    },
  };
}
