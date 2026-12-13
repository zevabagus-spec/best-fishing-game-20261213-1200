// Lantern Tide — every tuning number, spot, bait, rod and time-of-day in one place.
// The playfield is a fixed 1280x720 logical scene (a pier in cross-section: sky
// above, water below the surface line); the renderer scales it to the window,
// so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720, surfaceY: 318, pierX: 268, pierY: 352 };
export const STEP = 1 / 60;

/** Coins that fill the day's creel and win the day (free fishing continues after). */
export const DAY_GOAL = 500;

/** Seconds of real time in each phase of the day; the sky and the fish follow it. */
export const PHASE_SECONDS = 50;

/**
 * The four times of day. Sky colours are [top, horizon]; `light` tints the
 * water; `orb` is where the sun or moon sits. Species list the phases they
 * bite in, so the clock is a real choice, not decoration.
 */
export const PHASES = [
  { id: 'dawn', name: 'Dawn', sky: ['#2e4a7a', '#f6b17a'], water: ['#2f7d9b', '#123c55'], light: 0.82, orb: 'sun', orbY: 252 },
  { id: 'noon', name: 'Noon', sky: ['#3f9fd8', '#cdeef7'], water: ['#35a7c9', '#155e7d'], light: 1.0, orb: 'sun', orbY: 92 },
  { id: 'dusk', name: 'Dusk', sky: ['#3a2f63', '#f28c5a'], water: ['#2b6f92', '#102f4d'], light: 0.74, orb: 'sun', orbY: 272 },
  { id: 'night', name: 'Night', sky: ['#0b1230', '#27355e'], water: ['#1d4e6e', '#081f36'], light: 0.52, orb: 'moon', orbY: 104 },
];

/**
 * Three spots along the pier. Casting farther reaches deeper, richer water
 * but the fish fight harder and kelp can snag a careless line. `cast` is the
 * bobber's landing range in logical pixels from the pier edge.
 */
export const SPOTS = [
  { id: 'shallows', name: 'Pier Shallows', key: '1', cast: [430, 640], depth: [372, 520], snag: 0, fight: 0.8,
    blurb: 'Calm water by the piles. Small, honest fish.' },
  { id: 'kelp', name: 'Kelp Bed', key: '2', cast: [640, 900], depth: [420, 620], snag: 0.16, fight: 1.0,
    blurb: 'Green halls. Rich fish, and roots that grab.' },
  { id: 'deep', name: 'Deep Channel', key: '3', cast: [900, 1180], depth: [480, 668], snag: 0.05, fight: 1.25,
    blurb: 'Cold and dark. The big ones cruise here.' },
];

/** Baits: each is eaten by the fish it suits; the wrong bait still works, slower. */
export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 2, blurb: 'Perch and minnows cannot resist.' },
  { id: 'worm', name: 'Glow Worm', price: 6, blurb: 'Shines for night feeders and eels.' },
  { id: 'lure', name: 'Silver Lure', price: 9, blurb: 'Flashes at mackerel and hunters.' },
];

/** Rods: a better rod casts farther and forgives a heavier hand on the reel. */
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, reach: 0.82, forgive: 0.85, blurb: 'Grandfather\'s. Honest, if short.' },
  { id: 'carbon', name: 'Carbon Rod', price: 120, reach: 1.0, forgive: 1.05, blurb: 'Reaches the channel with ease.' },
  { id: 'lanternwood', name: 'Lanternwood Rod', price: 320, reach: 1.12, forgive: 1.3, blurb: 'Bends like a promise, never breaks.' },
];

export const TUNING = {
  castChargeSeconds: 1.15,     // hold to charge; the meter sweeps and comes back
  biteWindow: 0.85,            // seconds to strike on a true bite
  nibbleScare: 0.55,           // striking at a nibble scares the fish this often
  reelPull: 46,                // pixels of line won per second of good reeling
  fishRun: 34,                 // pixels the fish wins back while you rest
  tensionRise: 0.55,           // tension per second while holding the reel
  tensionSurge: 1.15,          // extra tension while the fish surges
  tensionFall: 0.85,           // tension shed per second while resting
  snapGrace: 0.7,              // seconds pinned at full tension before the line snaps
  slackGrace: 2.6,             // seconds of slack before the fish shakes free
  startCoins: 40,
  startBait: { crumb: 8, worm: 3, lure: 2 },
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lantern-tide.best-day';
