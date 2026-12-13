// Screenshot scenes behind ?shot=cover|bite|catch|shop. Each one stages a
// real moment of the game — the same state, rules and drawing a player gets —
// so the frame is what playing actually looks like, and a seed repeats it.

import { MODE } from './world.js';
import { rollFish, speciesById } from './species.js';

function giveCatch(world, random, speciesId, weight) {
  const species = speciesById(speciesId);
  const fish = rollFish(random, species);
  fish.weight = weight;
  fish.value = Math.max(1, Math.round(weight * species.value));
  fish.length = 34 + weight * 26;
  world.state.creel.push(fish);
  world.state.log.unshift(fish);
  world.state.totalCaught += 1;
  const seen = world.state.speciesSeen[speciesId] || { count: 0, best: 0 };
  seen.count += 1;
  seen.best = Math.max(seen.best, weight);
  world.state.speciesSeen[speciesId] = seen;
  return fish;
}

/** A day already well fished, so every frame shows a counted catch and a log. */
function stockTheDay(world, random) {
  const s = world.state;
  s.coins = 186;
  s.dayEarned = 264;
  s.rodIndex = 1;
  s.bait = { crumb: 11, worm: 6, lure: 4 };
  giveCatch(world, random, 'perch', 0.84);
  giveCatch(world, random, 'cod', 2.31);
  giveCatch(world, random, 'mackerel', 1.67);
  giveCatch(world, random, 'snapper', 1.22);
}

export function stageShot(name, world, random) {
  const s = world.state;
  stockTheDay(world, random);
  s.messageTime = 0;

  if (name === 'bite') {
    // Dawn in the shallows: the bobber plunges, the perch is on the hook.
    s.phaseIndex = 0;
    s.spotIndex = 0;
    s.mode = MODE.BITE;
    s.bobber = { x: 640, y: 331, vx: 0, vy: 0, dip: 16 };
    s.hook = { x: 640, y: 384 };
    s.interested = rollFish(random, speciesById('perch'));
    s.interested.weight = 0.92;
    s.interested.length = 58;
    world.say('It plunges — strike now! (SPACE or click)');
    return;
  }
  if (name === 'catch') {
    // The catch card: a golden koi, counted into the creel.
    s.phaseIndex = 1;
    s.spotIndex = 1;
    const fish = giveCatch(world, random, 'koi', 3.08);
    fish.isNew = true;
    fish.trophy = true;
    s.lastCatch = fish;
    s.mode = MODE.CAUGHT;
    return;
  }
  if (name === 'shop') {
    // Night at the pier shop: gear, bait, and what the day was worth.
    s.phaseIndex = 3;
    s.spotIndex = 2;
    s.mode = MODE.AIM;
    s.overlay = 'shop';
    return;
  }
  // Cover: dusk in the kelp, mid-duel with a moon mackerel near the surface —
  // water, line, fish on the end of it, tension meter, log and coins in frame.
  s.phaseIndex = 2;
  s.spotIndex = 1;
  s.mode = MODE.REELING;
  const fish = rollFish(random, speciesById('mackerel'));
  fish.weight = 2.14;
  fish.value = 124;
  fish.length = 90;
  s.hooked = fish;
  s.fishX = 742;
  s.fishY = 392;
  s.distance = 444;
  s.tension = 0.58;
  s.surge = 0;
  s.bobber = { x: 742, y: 324, vx: 0, vy: 0, dip: 0 };
  world.splash(742, 318, 22, '#ffffff');
  world.say('Hooked a Moon Mackerel! Hold to reel, rest when it surges.');
}
