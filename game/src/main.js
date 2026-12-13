// Lantern Tide — boot, the fixed-step loop, and wiring input to the rules.
// Everything else lives in its own file: config, species, world, render,
// input, audio, shots. No build step, no network, no dependencies.

import { FIELD, STEP } from './config.js';
import { makeRandom, seedFromUrl } from './random.js';
import { createWorld, MODE } from './world.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const random = makeRandom(seedFromUrl());
const world = createWorld(random);
world.paused = false;

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot, world, random);

function announce() {
  const s = world.state;
  status.textContent = `${world.phase().name} at ${world.spot().name}. `
    + `${s.totalCaught} fish caught, ${s.coins} coins, creel worth ${world.creelValue()}. ${s.message}`;
}

function press(point) {
  const s = world.state;
  if (s.overlay === 'shop') {
    if (point) {
      // Clickable shop rows mirror the number keys.
      if (point.y > 196 && point.y < 238) world.sellCreel();
      else if (point.y >= 236 && point.y < 298) world.buyBait(0);
      else if (point.y >= 298 && point.y < 360) world.buyBait(1);
      else if (point.y >= 360 && point.y < 422) world.buyBait(2);
      else if (point.y >= 452 && point.y < 510) world.buyRod();
    }
    announce();
    return;
  }
  if (s.overlay) { s.overlay = null; return; }
  if (point && s.mode === MODE.AIM && point.y > 596 && point.x < 444) {
    // Clicking a spot tab chooses that spot instead of casting.
    const index = Math.floor((point.x - 28) / 138);
    if (index >= 0 && index <= 2 && point.y < 648) { world.chooseSpot(index); announce(); return; }
  }
  if (s.mode === MODE.TITLE) world.startDay();
  else if (s.mode === MODE.CAUGHT) world.keepFishing();
  else if (s.mode === MODE.AIM) world.beginCharge();
  else if (s.mode === MODE.WAITING || s.mode === MODE.BITE) world.strike();
  announce();
}

function release() {
  if (world.state.mode === MODE.AIM) world.releaseCast();
  announce();
}

function key(name) {
  const s = world.state;
  if (name === 'm') { setMuted(!isMuted()); world.say(isMuted() ? 'Sound off.' : 'Sound on.'); }
  else if (name === 'p') world.paused = !world.paused;
  else if (name === 'b') s.overlay = s.overlay === 'shop' ? null : 'shop';
  else if (name === 'l') s.overlay = s.overlay === 'log' ? null : 'log';
  else if (name === 'escape') s.overlay = null;
  else if (s.overlay === 'shop' && name === 's') world.sellCreel();
  else if (s.overlay === 'shop' && ['4', '5', '6'].includes(name)) world.buyBait(Number(name) - 4);
  else if (s.overlay === 'shop' && name === 'r') world.buyRod();
  else if (['1', '2', '3'].includes(name)) world.chooseSpot(Number(name) - 1);
  else if (name === 'q') world.cycleBait();
  announce();
}

const input = createInput(canvas, { press, release, key });

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    if (!world.paused) world.update(STEP, input);
    accumulator -= STEP;
  }
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  draw(ctx, world);
}
requestAnimationFrame(frame);
announce();
