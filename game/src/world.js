// The rules of Lantern Tide: casting, reading a bite, and the tension duel.
// Rendering and input live elsewhere; this file only moves the world forward
// one fixed step at a time, so a seeded day always plays out the same way.
//
// Phases of one cast: aim -> casting -> waiting (nibbles, then a true bite)
// -> bite (strike!) -> reeling (hold and rest against the fish) -> caught.
// Overlays (shop, log) and the title sit on top without stopping the water.

import { BAITS, DAY_GOAL, FIELD, PHASES, PHASE_SECONDS, RODS, SPOTS, TUNING } from './config.js';
import { pickSpecies, rollFish, SPECIES } from './species.js';
import { sound } from './audio.js';

export const MODE = {
  TITLE: 'title', AIM: 'aim', CASTING: 'casting', WAITING: 'waiting',
  BITE: 'bite', REELING: 'reeling', CAUGHT: 'caught',
};

export function createWorld(random) {
  const state = {
    mode: MODE.TITLE,
    overlay: null,               // 'shop' | 'log' | null
    time: 0,
    phaseIndex: 2,               // the day opens at dusk, lanterns lit
    phaseTime: 0,
    spotIndex: 1,                // Kelp Bed
    baitIndex: 0,
    rodIndex: 0,
    coins: TUNING.startCoins,
    bait: { ...TUNING.startBait },
    creel: [],                   // fish caught, not yet sold
    log: [],                     // every catch, newest first
    speciesSeen: {},             // id -> { count, best }
    totalCaught: 0,
    dayEarned: 0,
    won: false,
    message: '',
    messageTime: 0,
    power: 0,                    // cast charge 0..1
    charging: false,
    chargeDir: 1,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, dip: 0 },
    hook: { x: 0, y: 0 },
    castX: 0,
    waitTime: 0,
    nibbleAt: 0,
    biteAt: 0,
    nibbling: 0,
    interested: null,            // the fish circling the bait
    hooked: null,                // the fish on the line
    fishX: 0, fishY: 0, fishDir: 1,
    tension: 0, slack: 0, snapTimer: 0,
    surge: 0, surgeAt: 0,        // the fish's telegraphed runs
    distance: 0,                 // pixels of line still out
    lastCatch: null,
    particles: [],
    ripples: [],
    swimmers: [],
    shake: 0,
  };

  // Ambient fish that cruise the cross-section so the water is never empty.
  for (let i = 0; i < 11; i += 1) {
    state.swimmers.push({
      species: SPECIES[i % SPECIES.length],
      x: random.range(340, 1240),
      y: random.range(380, 650),
      dir: random.chance(0.5) ? 1 : -1,
      speed: random.range(14, 38),
      phase: random.range(0, Math.PI * 2),
      scale: random.range(0.55, 1.05),
    });
  }

  const spot = () => SPOTS[state.spotIndex];
  const phase = () => PHASES[state.phaseIndex];
  const rod = () => RODS[state.rodIndex];
  const bait = () => BAITS[state.baitIndex];
  const creelValue = () => state.creel.reduce((sum, f) => sum + f.value, 0);

  function say(text) { state.message = text; state.messageTime = 3.2; }

  function splash(x, y, count, colour) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-70, 70), vy: random.range(-190, -40),
        life: random.range(0.35, 0.8), size: random.range(1.6, 3.6), colour,
      });
    }
    state.ripples.push({ x, y: FIELD.surfaceY + 2, r: 6, life: 1 });
  }

  function startDay() {
    state.mode = MODE.AIM;
    say('Hold SPACE or the mouse to charge your cast, release to throw.');
  }

  function chooseSpot(index) {
    if (state.mode !== MODE.AIM) return;
    state.spotIndex = Math.max(0, Math.min(SPOTS.length - 1, index));
    say(`${spot().name} — ${spot().blurb}`);
  }

  function cycleBait() {
    if (state.mode !== MODE.AIM) return;
    for (let step = 1; step <= BAITS.length; step += 1) {
      const next = (state.baitIndex + step) % BAITS.length;
      if (state.bait[BAITS[next].id] > 0) { state.baitIndex = next; break; }
    }
    say(`Bait: ${bait().name} (${state.bait[bait().id]} left). ${bait().blurb}`);
  }

  function beginCharge() {
    if (state.mode !== MODE.AIM || state.overlay) return;
    if (state.bait[bait().id] <= 0) {
      say(`No ${bait().name} left — press B for the shop, or Q to change bait.`);
      sound.denied();
      return;
    }
    state.charging = true;
    state.power = 0;
    state.chargeDir = 1;
  }

  function releaseCast() {
    if (!state.charging) return;
    state.charging = false;
    const [lo, hi] = spot().cast;
    const reach = lo + (hi - lo) * Math.min(1, state.power * rod().reach + 0.12);
    state.castX = Math.min(FIELD.width - 40, reach);
    state.bait[bait().id] -= 1;
    state.mode = MODE.CASTING;
    state.bobber = { x: FIELD.pierX + 96, y: FIELD.pierY - 128, vx: 0, vy: 0, dip: 0 };
    const flight = 0.85;
    state.bobber.vx = (state.castX - state.bobber.x) / flight;
    state.bobber.vy = (FIELD.surfaceY - state.bobber.y) / flight - 0.5 * 620 * flight;
    sound.cast();
  }

  function landBobber() {
    state.bobber.y = FIELD.surfaceY;
    state.mode = MODE.WAITING;
    state.waitTime = 0;
    state.nibbling = 0;
    const species = pickSpecies(random, spot().id, phase().id, bait().id);
    state.interested = species ? rollFish(random, species) : null;
    // A hungry fish comes sooner; the right bait sooner still.
    const appetite = species && species.bait === bait().id ? 0.55 : 1;
    state.biteAt = random.range(2.6, 6.5) * appetite;
    state.nibbleAt = random.range(0.9, 1.8);
    splash(state.bobber.x, FIELD.surfaceY, 14, '#dff4fb');
    sound.plip();
    say(species ? 'The bobber settles. Watch it — nibbles lie, a plunge does not.' : 'Nothing feeds here at this hour. Try another spot or wait for the light to change.');
  }

  function strike() {
    if (state.mode === MODE.WAITING) {
      // Striking at a nibble: sometimes you spook it, sometimes it was nothing.
      if (state.nibbling > 0 && random.chance(TUNING.nibbleScare)) {
        state.interested = null;
        state.biteAt = state.waitTime + random.range(3, 6);
        state.nibbling = 0;
        say('You struck at a nibble and spooked it. Wait for the plunge.');
        sound.escape();
      } else {
        say('Too soon — that was only a nibble.');
      }
      return;
    }
    if (state.mode !== MODE.BITE || !state.interested) return;
    state.hooked = state.interested;
    state.interested = null;
    state.mode = MODE.REELING;
    state.fishX = state.bobber.x + random.range(-30, 30);
    state.fishY = random.range(spot().depth[0], spot().depth[1]);
    state.fishDir = 1;
    state.distance = Math.max(60, state.fishX - (FIELD.pierX + 30));
    state.tension = 0.35;
    state.slack = 0;
    state.snapTimer = 0;
    state.surge = 0;
    state.surgeAt = random.range(1.2, 2.4);
    splash(state.bobber.x, FIELD.surfaceY, 26, '#ffffff');
    sound.hook();
    say(`Hooked a ${state.hooked.species.name}! Hold to reel, rest when it surges.`);
  }

  function loseFish(reason) {
    state.hooked = null;
    state.mode = MODE.AIM;
    state.tension = 0;
    say(reason);
  }

  function landFish() {
    const fish = state.hooked;
    state.hooked = null;
    state.creel.push(fish);
    state.log.unshift(fish);
    state.totalCaught += 1;
    const seen = state.speciesSeen[fish.species.id] || { count: 0, best: 0 };
    fish.isNew = seen.count === 0;
    seen.count += 1;
    seen.best = Math.max(seen.best, fish.weight);
    state.speciesSeen[fish.species.id] = seen;
    state.lastCatch = fish;
    state.mode = MODE.CAUGHT;
    splash(FIELD.pierX + 60, FIELD.surfaceY, 40, '#ffffff');
    sound.splash();
    sound.caught();
  }

  function keepFishing() {
    if (state.mode !== MODE.CAUGHT) return;
    state.mode = MODE.AIM;
    say('Cast again, or press B to sell the creel and restock.');
  }

  function sellCreel() {
    const value = creelValue();
    if (value <= 0) { say('The creel is empty.'); return; }
    state.coins += value;
    state.dayEarned += value;
    state.creel = [];
    sound.coin();
    say(`Sold the creel for ${value} coins. The day has earned ${state.dayEarned} of ${DAY_GOAL}.`);
    if (!state.won && state.dayEarned >= DAY_GOAL) {
      state.won = true;
      sound.win();
      say(`The creel is full — ${state.dayEarned} coins! The lanterns are lit for you. Fish on, if you like.`);
    }
  }

  function buyBait(index) {
    const item = BAITS[index];
    if (state.coins < item.price) { sound.denied(); say(`Not enough coins for ${item.name}.`); return; }
    state.coins -= item.price;
    state.bait[item.id] += 5;
    sound.buy();
    say(`Bought 5 ${item.name}.`);
  }

  function buyRod() {
    const next = RODS[state.rodIndex + 1];
    if (!next) { say('You already hold the finest rod on the pier.'); return; }
    if (state.coins < next.price) { sound.denied(); say(`The ${next.name} costs ${next.price} coins.`); return; }
    state.coins -= next.price;
    state.rodIndex += 1;
    sound.buy();
    say(`The ${next.name} is yours. ${next.blurb}`);
  }

  function updateReeling(dt, holding) {
    const fish = state.hooked;
    const strength = fish.species.strength * spot().fight * (0.75 + fish.weight * 0.12);
    state.surgeAt -= dt;
    if (state.surgeAt <= 0 && state.surge <= 0) {
      state.surge = random.range(0.7, 1.3);
      state.surgeAt = random.range(1.6, 3.2) / strength;
      sound.surge();
    }
    if (state.surge > 0) state.surge -= dt;
    const surging = state.surge > 0;

    if (holding) {
      state.tension += dt * (TUNING.tensionRise + (surging ? TUNING.tensionSurge * strength : 0)) / rod().forgive;
      const gain = TUNING.reelPull * (surging ? 0.25 : 1) * (state.tension > 0.92 ? 0.4 : 1);
      state.distance -= gain * dt;
      state.slack = Math.max(0, state.slack - dt * 2);
      if (random.chance(dt * 14)) sound.reelClick();
    } else {
      state.tension -= dt * TUNING.tensionFall;
      state.distance += TUNING.fishRun * strength * (surging ? 1.7 : 1) * dt;
      if (state.tension < 0.12) state.slack += dt; else state.slack = Math.max(0, state.slack - dt);
    }
    state.tension = Math.max(0, Math.min(1, state.tension));
    state.shake = surging ? 3 : state.tension > 0.85 ? 2 : 0;

    // The fish runs where the line lets it: out when it surges, in as you win.
    const targetX = FIELD.pierX + 40 + state.distance;
    state.fishX += (targetX - state.fishX) * Math.min(1, dt * 3);
    state.fishY += Math.sin(state.time * 2.1) * 26 * dt + (surging ? 34 * dt : -8 * dt);
    state.fishY = Math.max(FIELD.surfaceY + 26, Math.min(668, state.fishY));
    state.bobber.x = state.fishX;
    state.bobber.y = FIELD.surfaceY + state.tension * 10;
    if (state.fishY < FIELD.surfaceY + 60 && random.chance(dt * 8)) {
      splash(state.fishX, FIELD.surfaceY, 8, '#ffffff');
    }

    if (state.tension >= 1) {
      state.snapTimer += dt;
      if (state.snapTimer > TUNING.snapGrace) {
        sound.snap();
        loseFish('The line sang, then snapped. Rest the reel when it surges.');
        return;
      }
    } else state.snapTimer = Math.max(0, state.snapTimer - dt * 2);

    if (state.slack > TUNING.slackGrace) {
      sound.escape();
      loseFish('Too much slack — the fish shook the hook free.');
      return;
    }
    if (spot().snag > 0 && surging && state.tension > 0.9 && random.chance(spot().snag * dt)) {
      sound.snap();
      loseFish('The line caught in the kelp roots and parted.');
      return;
    }
    if (state.distance <= 24) landFish();
  }

  function update(dt, input) {
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    state.phaseTime += dt;
    if (state.phaseTime >= PHASE_SECONDS) {
      state.phaseTime = 0;
      state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
      say(`${phase().name} settles over the water. Different fish wake now.`);
    }
    for (const swimmer of state.swimmers) {
      swimmer.x += swimmer.dir * swimmer.speed * dt;
      swimmer.phase += dt * 3;
      if (swimmer.x > 1260) swimmer.dir = -1;
      if (swimmer.x < 330) swimmer.dir = 1;
    }
    state.particles = state.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
    state.ripples = state.ripples.filter((r) => (r.life -= dt * 0.7) > 0);
    for (const r of state.ripples) r.r += 46 * dt;
    state.shake = Math.max(0, state.shake - dt * 8);

    if (state.overlay || state.mode === MODE.TITLE || state.mode === MODE.CAUGHT) return;

    if (state.charging) {
      state.power += state.chargeDir * dt / TUNING.castChargeSeconds;
      if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
      if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
    }

    if (state.mode === MODE.CASTING) {
      state.bobber.x += state.bobber.vx * dt;
      state.bobber.y += state.bobber.vy * dt;
      state.bobber.vy += 620 * dt;
      if (state.bobber.y >= FIELD.surfaceY) landBobber();
    } else if (state.mode === MODE.WAITING) {
      state.waitTime += dt;
      state.bobber.y = FIELD.surfaceY + Math.sin(state.time * 2.4) * 2.5 + state.bobber.dip;
      state.bobber.dip = Math.max(0, state.bobber.dip - dt * 26);
      if (state.interested && state.waitTime >= state.nibbleAt && state.waitTime < state.biteAt - 0.4) {
        state.nibbleAt = state.waitTime + random.range(0.8, 1.7);
        state.nibbling = 0.45;
        state.bobber.dip = 7;
        state.ripples.push({ x: state.bobber.x, y: FIELD.surfaceY + 2, r: 4, life: 0.8 });
        sound.nibble();
      }
      if (state.nibbling > 0) state.nibbling -= dt;
      if (state.interested && state.waitTime >= state.biteAt) {
        state.mode = MODE.BITE;
        state.waitTime = 0;
        state.bobber.dip = 16;
        splash(state.bobber.x, FIELD.surfaceY, 18, '#ffffff');
        sound.bite();
        say('It plunges — strike now! (SPACE or click)');
      }
    } else if (state.mode === MODE.BITE) {
      state.waitTime += dt;
      state.bobber.y = FIELD.surfaceY + 13 + Math.sin(state.time * 14) * 3;
      if (state.waitTime > TUNING.biteWindow) {
        state.interested = null;
        state.mode = MODE.AIM;
        sound.escape();
        say('Too late — it felt the hook and was gone.');
      }
    } else if (state.mode === MODE.REELING) {
      updateReeling(dt, input.holding);
    }
    state.hook.x = state.bobber.x;
    state.hook.y = state.mode === MODE.REELING ? state.fishY : FIELD.surfaceY + 54 + Math.sin(state.time * 1.8) * 5;
  }

  return {
    state, spot, phase, rod, bait, creelValue,
    startDay, chooseSpot, cycleBait, beginCharge, releaseCast, strike,
    keepFishing, sellCreel, buyBait, buyRod, update, say, splash,
  };
}
