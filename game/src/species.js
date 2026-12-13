// The eight fish of Lantern Tide — original species, each with its own water,
// hours, appetite and temper. A fish is only ever offered where and when it
// lives, so reading the spot, the clock and the bait is the real skill.
//
// weight: [min, max] kilograms. value: coins per kilogram. strength: how hard
// it fights on the reel. shape/pattern/colours drive the drawing in render.js,
// so each species looks like itself at a glance.

export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', weight: [0.08, 0.3], value: 26, strength: 0.35, rarity: 1.0,
    spots: ['shallows', 'kelp'], phases: ['dawn', 'noon', 'dusk'], bait: 'crumb',
    shape: 'slim', pattern: 'plain', body: '#cfe8ef', belly: '#f4fbfd', fin: '#8fc3d4', mark: '#7fb6c9' },
  { id: 'perch', name: 'Ember Perch', weight: [0.3, 1.1], value: 34, strength: 0.55, rarity: 0.95,
    spots: ['shallows', 'kelp'], phases: ['dawn', 'dusk'], bait: 'crumb',
    shape: 'round', pattern: 'stripes', body: '#e8873a', belly: '#f7c873', fin: '#c45f22', mark: '#8f3d14' },
  { id: 'snapper', name: 'Coral Snapper', weight: [0.6, 2.0], value: 44, strength: 0.75, rarity: 0.8,
    spots: ['shallows', 'kelp'], phases: ['noon'], bait: 'crumb',
    shape: 'round', pattern: 'spots', body: '#e56b7f', belly: '#f6b8c1', fin: '#b83a52', mark: '#fff0f2' },
  { id: 'cod', name: 'Kelp Cod', weight: [1.0, 3.4], value: 40, strength: 0.95, rarity: 0.85,
    spots: ['kelp', 'deep'], phases: ['dawn', 'noon', 'dusk'], bait: 'worm',
    shape: 'stout', pattern: 'spots', body: '#5d7d4a', belly: '#c9d6a8', fin: '#3f5a30', mark: '#2e4423' },
  { id: 'mackerel', name: 'Moon Mackerel', weight: [0.7, 2.4], value: 58, strength: 1.05, rarity: 0.8,
    spots: ['kelp', 'deep'], phases: ['dusk', 'night'], bait: 'lure',
    shape: 'slim', pattern: 'stripes', body: '#3d6fb8', belly: '#dfeaf6', fin: '#274e86', mark: '#16283f' },
  { id: 'eel', name: 'Lantern Eel', weight: [0.9, 2.8], value: 72, strength: 1.1, rarity: 0.55,
    spots: ['kelp', 'deep'], phases: ['night'], bait: 'worm',
    shape: 'eel', pattern: 'glow', body: '#2e5f5a', belly: '#7fb8a4', fin: '#1d403c', mark: '#ffe9a3' },
  { id: 'angler', name: 'Abyss Angler', weight: [2.2, 6.5], value: 84, strength: 1.45, rarity: 0.4,
    spots: ['deep'], phases: ['dusk', 'night'], bait: 'lure',
    shape: 'stout', pattern: 'glow', body: '#4a3a63', belly: '#8a7aa8', fin: '#322549', mark: '#ffd76e' },
  { id: 'koi', name: 'Golden Koi', weight: [1.4, 4.2], value: 150, strength: 1.2, rarity: 0.16,
    spots: ['shallows', 'kelp', 'deep'], phases: ['dawn', 'noon', 'dusk', 'night'], bait: 'crumb',
    shape: 'round', pattern: 'spots', body: '#f2b53a', belly: '#ffe3a1', fin: '#d98e1c', mark: '#fff7e0' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

/**
 * Choose which fish takes an interest in the bait: only species that live in
 * this spot and feed at this hour, weighted by rarity, with the right bait
 * trebling a species' interest. Returns null when nothing here is feeding.
 */
export function pickSpecies(random, spotId, phaseId, baitId) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && s.phases.includes(phaseId));
  if (pool.length === 0) return null;
  let total = 0;
  const weights = pool.map((s) => {
    const w = s.rarity * (s.bait === baitId ? 3 : 1);
    total += w;
    return w;
  });
  let roll = random.next() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** Roll one fish of a species: its weight, its price, and how long it draws. */
export function rollFish(random, species) {
  const t = Math.pow(random.next(), 1.35); // big ones are rarer than small ones
  const weight = species.weight[0] + t * (species.weight[1] - species.weight[0]);
  return {
    species,
    weight: Math.round(weight * 100) / 100,
    value: Math.max(1, Math.round(weight * species.value)),
    length: 34 + weight * 26,
    trophy: t > 0.9,
  };
}
