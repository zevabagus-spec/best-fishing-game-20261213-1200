// A tiny seeded random source (mulberry32). A seed always deals the same
// water, so screenshot scenes are reproducible and a shared seed is a shared day.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

/** Read ?seed= from the page address; the same seed always builds the same day. */
export function seedFromUrl() {
  try {
    const raw = new URLSearchParams(location.search).get('seed');
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) ? Math.floor(value) : 20261213;
  } catch {
    return 20261213;
  }
}
