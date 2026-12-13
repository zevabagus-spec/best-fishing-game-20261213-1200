// Drawing Lantern Tide: a pier in cross-section. Sky and the day's light
// above the surface line, the living water below it, and an interface that
// stays on the edges so the water keeps the middle of the frame.

import { BAITS, DAY_GOAL, FIELD, FONT, FONT_UI, PHASES, RODS, SPOTS } from './config.js';
import { MODE } from './world.js';
import { SPECIES } from './species.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColour(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp(a >> 16, b >> 16, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,24,38,${alpha})`;
  ctx.strokeStyle = 'rgba(255,214,140,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}
function text(ctx, value, x, y, size, colour, align = 'left', font = FONT_UI, weight = 600) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/**
 * Draw one fish of a species, nose toward +x, `length` pixels long, tail
 * beating with `wiggle`. Shape, pattern and colours come from species.js, so
 * a perch reads as a perch and an eel as an eel even shrunk in a screenshot.
 */
export function drawFish(ctx, species, x, y, length, dir, wiggle, alpha = 1) {
  const h = length * (species.shape === 'round' ? 0.52 : species.shape === 'stout' ? 0.46 : species.shape === 'eel' ? 0.2 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const tailSwing = Math.sin(wiggle) * h * 0.32;
  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.38, 0);
  ctx.lineTo(-length * 0.62, -h * 0.52 + tailSwing);
  ctx.lineTo(-length * 0.56, tailSwing * 0.4);
  ctx.lineTo(-length * 0.62, h * 0.52 + tailSwing);
  ctx.closePath();
  ctx.fill();
  // Body: a tapered curve, belly lighter than the back.
  const body = new Path2D();
  body.moveTo(length * 0.5, 0);
  body.quadraticCurveTo(length * 0.18, -h * 0.62, -length * 0.42, -h * 0.1);
  body.quadraticCurveTo(-length * 0.46, 0, -length * 0.42, h * 0.12);
  body.quadraticCurveTo(length * 0.14, h * 0.6, length * 0.5, 0);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  if (species.pattern === 'stripes') {
    ctx.fillStyle = species.mark;
    ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 4; i += 1) {
      const sx = length * (0.26 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(sx, -h * 0.6);
      ctx.quadraticCurveTo(sx - length * 0.06, 0, sx, h * 0.6);
      ctx.lineTo(sx - length * 0.07, h * 0.6);
      ctx.quadraticCurveTo(sx - length * 0.13, 0, sx - length * 0.07, -h * 0.6);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.mark;
    ctx.globalAlpha = alpha * 0.8;
    const spots = [[0.24, -0.16], [0.05, 0.1], [-0.12, -0.2], [-0.26, 0.05], [0.14, 0.22], [-0.02, -0.3]];
    for (const [px, py] of spots) {
      ctx.beginPath();
      ctx.arc(length * px, h * py, Math.max(2, length * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  } else if (species.pattern === 'glow') {
    for (let i = 0; i < 5; i += 1) {
      const gx = length * (0.3 - i * 0.16);
      const glow = ctx.createRadialGradient(gx, h * 0.08, 0, gx, h * 0.08, length * 0.09);
      glow.addColorStop(0, species.mark);
      glow.addColorStop(1, 'rgba(255,231,160,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, h * 0.08, length * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(length * 0.1, -h * 0.4);
  ctx.quadraticCurveTo(-length * 0.06, -h * 0.66, -length * 0.28, -h * 0.28);
  ctx.quadraticCurveTo(-length * 0.04, -h * 0.32, length * 0.1, -h * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(length * 0.16, h * 0.2, length * 0.13, h * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(10,20,30,0.35)';
  ctx.lineWidth = Math.max(1, length * 0.016);
  ctx.beginPath();
  ctx.arc(length * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10181f';
  ctx.beginPath();
  ctx.arc(length * 0.38, -h * 0.12, Math.max(1.6, length * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(length * 0.395, -h * 0.16, Math.max(0.7, length * 0.013), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,30,0.5)';
  ctx.beginPath();
  ctx.arc(length * 0.47, h * 0.05, length * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, world) {
  const s = world.state;
  const phase = world.phase();
  const next = PHASES[(s.phaseIndex + 1) % PHASES.length];
  const t = Math.max(0, (s.phaseTime - 42) / 8); // the last seconds blend into the next light
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.surfaceY);
  grad.addColorStop(0, mixColour(phase.sky[0], next.sky[0], t));
  grad.addColorStop(1, mixColour(phase.sky[1], next.sky[1], t));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.surfaceY);
  // Stars fade in at night and dusk.
  const starAlpha = phase.id === 'night' ? 0.9 : phase.id === 'dusk' ? 0.35 : 0;
  if (starAlpha > 0) {
    ctx.fillStyle = `rgba(255,255,240,${starAlpha})`;
    for (let i = 0; i < 90; i += 1) {
      const sx = (i * 173) % FIELD.width;
      const sy = (i * 97) % 210;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // Sun or moon with a halo.
  const orbX = 1050;
  const orbY = lerp(phase.orbY, next.orbY, t);
  const halo = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 130);
  halo.addColorStop(0, phase.orb === 'moon' ? 'rgba(230,238,255,0.5)' : 'rgba(255,214,140,0.65)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(orbX - 140, orbY - 140, 280, 280);
  ctx.fillStyle = phase.orb === 'moon' ? '#eef2fb' : '#ffd98c';
  ctx.beginPath();
  ctx.arc(orbX, orbY, phase.orb === 'moon' ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (phase.orb === 'moon') {
    ctx.fillStyle = mixColour(phase.sky[0], next.sky[0], t);
    ctx.beginPath();
    ctx.arc(orbX + 13, orbY - 7, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far headland and a small lighthouse, silhouetted.
  ctx.fillStyle = 'rgba(24,38,58,0.75)';
  ctx.beginPath();
  ctx.moveTo(760, FIELD.surfaceY);
  ctx.quadraticCurveTo(960, 238, 1120, 282);
  ctx.quadraticCurveTo(1210, 300, FIELD.width, 306);
  ctx.lineTo(FIELD.width, FIELD.surfaceY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(1146, 214, 17, 66);
  ctx.fillStyle = '#c4503f';
  ctx.fillRect(1146, 232, 17, 11);
  ctx.fillRect(1146, 254, 17, 11);
  ctx.fillStyle = '#2c3444';
  ctx.beginPath();
  ctx.moveTo(1142, 214); ctx.lineTo(1154, 198); ctx.lineTo(1167, 214); ctx.closePath(); ctx.fill();
  if (phase.id === 'night' || phase.id === 'dusk') {
    const beam = ctx.createLinearGradient(1154, 208, 860, 262);
    beam.addColorStop(0, 'rgba(255,236,170,0.5)');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(1154, 204); ctx.lineTo(850, 238); ctx.lineTo(850, 292); ctx.lineTo(1154, 214);
    ctx.closePath(); ctx.fill();
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 331 + s.time * (6 + i * 2)) % 1450) - 90;
    const cy = 52 + i * 34;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds at dawn and dusk.
  if (phase.id === 'dawn' || phase.id === 'dusk') {
    ctx.strokeStyle = 'rgba(30,40,60,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const bx = 420 + i * 64 + Math.sin(s.time * 0.7 + i) * 12;
      const by = 110 + i * 22 + Math.cos(s.time * 1.3 + i * 2) * 5;
      const flap = Math.sin(s.time * 6 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function drawWater(ctx, world) {
  const s = world.state;
  const phase = world.phase();
  const grad = ctx.createLinearGradient(0, FIELD.surfaceY, 0, FIELD.height);
  grad.addColorStop(0, phase.water[0]);
  grad.addColorStop(1, phase.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, FIELD.surfaceY, FIELD.width, FIELD.height - FIELD.surfaceY);
  // Light shafts slanting down from the surface.
  ctx.save();
  ctx.globalAlpha = 0.1 * phase.light + 0.03;
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 6; i += 1) {
    const x = 380 + i * 160 + Math.sin(s.time * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.surfaceY);
    ctx.lineTo(x + 54, FIELD.surfaceY);
    ctx.lineTo(x - 30, FIELD.height);
    ctx.lineTo(x - 110, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Sandy floor, rocks, shells.
  ctx.fillStyle = mixColour('#8a7a52', '#3d4a52', 1 - phase.light);
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  ctx.lineTo(0, 692);
  for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, 688 + Math.sin(x * 0.02) * 7);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(52,64,74,0.9)';
  for (const [rx, rw] of [[420, 90], [700, 130], [980, 100], [1180, 80]]) {
    ctx.beginPath();
    ctx.ellipse(rx, 694, rw / 2, 20, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Kelp forest in the middle spot, swaying.
  for (let i = 0; i < 9; i += 1) {
    const baseX = 660 + i * 34;
    const height = 150 + (i % 4) * 42;
    ctx.strokeStyle = i % 2 ? 'rgba(46,110,66,0.85)' : 'rgba(64,138,80,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(baseX, 700);
    for (let seg = 1; seg <= 4; seg += 1) {
      const yy = 700 - (height / 4) * seg;
      const xx = baseX + Math.sin(s.time * 0.9 + i + seg * 0.8) * 9 * seg * 0.4;
      ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(84,160,96,0.8)';
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const ly = 700 - height * (0.35 + leaf * 0.28);
      const lx = baseX + Math.sin(s.time * 0.9 + i + leaf) * 12;
      ctx.beginPath();
      ctx.ellipse(lx + (leaf % 2 ? 13 : -13), ly, 15, 5, leaf % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Coral fans in the shallows.
  ctx.strokeStyle = 'rgba(232,120,130,0.8)';
  ctx.lineWidth = 4;
  for (const cx of [470, 560]) {
    for (let branch = -2; branch <= 2; branch += 1) {
      ctx.beginPath();
      ctx.moveTo(cx, 700);
      ctx.quadraticCurveTo(cx + branch * 12, 664, cx + branch * 22, 638 + Math.abs(branch) * 8);
      ctx.stroke();
    }
  }
  // Ambient swimmers.
  for (const swimmer of s.swimmers) {
    drawFish(ctx, swimmer.species, swimmer.x, swimmer.y + Math.sin(swimmer.phase) * 6,
      64 * swimmer.scale, swimmer.dir, swimmer.phase * 2.4, 0.55);
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(230,248,255,0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 26; i += 1) {
    const bx = 360 + ((i * 211) % 880);
    const by = 700 - ((s.time * (16 + (i % 5) * 6) + i * 53) % 360);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(s.time * 2 + i) * 4, by, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSurface(ctx, world) {
  const s = world.state;
  ctx.strokeStyle = 'rgba(240,252,255,0.85)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 14) {
    const y = FIELD.surfaceY + Math.sin(x * 0.03 + s.time * 2.2) * 2.6 + Math.sin(x * 0.011 - s.time * 1.3) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 34; i += 1) {
    const gx = 880 + ((i * 137 + Math.floor(s.time * 3) * 29) % 340);
    const gy = FIELD.surfaceY + 8 + (i % 6) * 11;
    ctx.fillRect(gx, gy, 12 + (i % 4) * 7, 2);
  }
  for (const ripple of s.ripples) {
    ctx.strokeStyle = `rgba(240,252,255,${0.75 * ripple.life})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r * 1.7, ripple.r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPier(ctx, world) {
  const s = world.state;
  const phase = world.phase();
  // Piles down into the water.
  ctx.fillStyle = '#4c3826';
  for (const px of [36, 128, 220]) ctx.fillRect(px, FIELD.pierY, 22, 348);
  ctx.fillStyle = 'rgba(30,44,52,0.55)';
  for (const px of [36, 128, 220]) ctx.fillRect(px, FIELD.surfaceY + 26, 22, 322);
  // Planks.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 ? '#7a5a38' : '#86653f';
    ctx.fillRect(0, FIELD.pierY + i * 2, FIELD.pierX + 26, 3);
  }
  ctx.fillStyle = '#6d4f30';
  ctx.fillRect(0, FIELD.pierY, FIELD.pierX + 26, 16);
  ctx.strokeStyle = 'rgba(40,26,14,0.6)';
  ctx.lineWidth = 2;
  for (let x = 8; x < FIELD.pierX + 20; x += 42) {
    ctx.beginPath(); ctx.moveTo(x, FIELD.pierY); ctx.lineTo(x, FIELD.pierY + 16); ctx.stroke();
  }
  // A crate, a bucket, a coiled rope.
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(28, FIELD.pierY - 44, 52, 44);
  ctx.strokeStyle = '#5d4526';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, FIELD.pierY - 44, 52, 44);
  ctx.beginPath(); ctx.moveTo(28, FIELD.pierY - 44); ctx.lineTo(80, FIELD.pierY); ctx.moveTo(80, FIELD.pierY - 44); ctx.lineTo(28, FIELD.pierY); ctx.stroke();
  ctx.fillStyle = '#9db4bd';
  ctx.beginPath();
  ctx.moveTo(96, FIELD.pierY - 34); ctx.lineTo(132, FIELD.pierY - 34); ctx.lineTo(127, FIELD.pierY); ctx.lineTo(101, FIELD.pierY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b083';
  ctx.lineWidth = 4;
  for (let r = 16; r > 4; r -= 5) {
    ctx.beginPath();
    ctx.ellipse(178, FIELD.pierY - 3, r + 8, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lantern posts: lit at dusk and night, their glow on the planks.
  for (const lx of [52, 158]) {
    ctx.fillStyle = '#3d2c1c';
    ctx.fillRect(lx, FIELD.pierY - 118, 7, 118);
    const lit = phase.id === 'dusk' || phase.id === 'night' || phase.id === 'dawn';
    if (lit) {
      const glow = ctx.createRadialGradient(lx + 3, FIELD.pierY - 128, 2, lx + 3, FIELD.pierY - 128, 96);
      glow.addColorStop(0, 'rgba(255,205,110,0.75)');
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 96, FIELD.pierY - 224, 200, 200);
    }
    ctx.fillStyle = lit ? '#ffd98c' : '#b9c4c9';
    ctx.fillRect(lx - 6, FIELD.pierY - 140, 19, 24);
    ctx.strokeStyle = '#3d2c1c';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(lx - 6, FIELD.pierY - 140, 19, 24);
    ctx.beginPath();
    ctx.moveTo(lx - 9, FIELD.pierY - 140); ctx.lineTo(lx + 3, FIELD.pierY - 152); ctx.lineTo(lx + 16, FIELD.pierY - 140);
    ctx.stroke();
  }
  drawFisher(ctx, world);
}

function rodTip(world) {
  const s = world.state;
  const bend = s.mode === MODE.REELING ? s.tension * 46 : s.charging ? s.power * 22 : 6;
  return { x: FIELD.pierX + 104 - bend * 0.5, y: FIELD.pierY - 148 + bend, bend };
}

function drawFisher(ctx, world) {
  const s = world.state;
  const baseX = FIELD.pierX - 44;
  const baseY = FIELD.pierY;
  const lean = s.mode === MODE.REELING ? -s.tension * 10 : s.charging ? -s.power * 8 : Math.sin(s.time * 1.4) * 1.6;
  ctx.save();
  ctx.translate(baseX, baseY);
  // Legs and boots.
  ctx.strokeStyle = '#37424e';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -62); ctx.lineTo(16, -4); ctx.stroke();
  ctx.fillStyle = '#22282e';
  ctx.fillRect(-24, -8, 24, 8);
  ctx.fillRect(8, -8, 26, 8);
  // Coat.
  ctx.fillStyle = '#c4503f';
  ctx.beginPath();
  ctx.moveTo(-17 + lean, -128);
  ctx.quadraticCurveTo(4 + lean, -138, 20 + lean, -124);
  ctx.lineTo(15, -56);
  ctx.quadraticCurveTo(0, -48, -15, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a83f30';
  ctx.fillRect(-15 + lean * 0.4, -92, 32, 7);
  // Head, beard, sou'wester hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3 + lean, -146, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(8 + lean, -134, 10, 12, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(6 + lean, -148, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10181f';
  ctx.beginPath(); ctx.arc(13 + lean, -150, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9b949';
  ctx.beginPath(); ctx.ellipse(2 + lean, -158, 24, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1 + lean, -164, 14, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Arms to the rod handle.
  const tip = rodTip(world);
  const handX = 44 + lean;
  const handY = -104;
  ctx.strokeStyle = '#c4503f';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(12 + lean, -120); ctx.quadraticCurveTo(30 + lean, -106, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8 + lean, -116); ctx.quadraticCurveTo(24 + lean, -96, handX - 12, handY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  // The rod itself, bending with the fight.
  ctx.strokeStyle = world.state.rodIndex === 2 ? '#8a5a2e' : '#5d4526';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(handX - 20, handY + 14);
  ctx.quadraticCurveTo(handX + 62, handY - 44, tip.x - baseX, tip.y - baseY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 2.6;
  for (const t of [0.45, 0.72, 0.92]) {
    const gx = lerp(handX - 20, tip.x - baseX, t);
    const gy = lerp(handY + 14, tip.y - baseY, t) - Math.sin(t * Math.PI) * 16;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawLineAndFish(ctx, world) {
  const s = world.state;
  const tip = rodTip(world);
  const active = [MODE.CASTING, MODE.WAITING, MODE.BITE, MODE.REELING].includes(s.mode);
  if (!active) return;
  const endX = s.mode === MODE.REELING ? s.fishX : s.bobber.x;
  const endY = s.mode === MODE.REELING ? s.fishY - 6 : s.bobber.y;
  const tension = s.mode === MODE.REELING ? s.tension : 0.25;
  const sag = lerp(56, 4, tension);
  ctx.strokeStyle = s.mode === MODE.REELING && s.tension > 0.85 ? '#ff9d8a' : 'rgba(245,250,255,0.92)';
  ctx.lineWidth = s.mode === MODE.REELING && s.tension > 0.85 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx.stroke();
  if (s.mode === MODE.REELING && s.hooked) {
    const fish = s.hooked;
    const thrash = Math.sin(s.time * (s.surge > 0 ? 16 : 8)) * 0.16;
    ctx.save();
    ctx.translate(s.fishX, s.fishY);
    ctx.rotate(thrash - 0.12);
    ctx.translate(-s.fishX, -s.fishY);
    drawFish(ctx, fish.species, s.fishX, s.fishY, Math.max(74, fish.length * 1.35), -1, s.time * 13);
    ctx.restore();
    if (s.surge > 0) text(ctx, 'SURGE — rest the reel!', s.fishX, s.fishY - 64, 21, '#ffd76e', 'center', FONT_UI, 800);
  } else if (s.mode === MODE.WAITING || s.mode === MODE.BITE) {
    // The interested fish circling under the bobber, and the hook below.
    if (s.interested) {
      const circling = s.mode === MODE.BITE;
      const fx = s.bobber.x + Math.sin(s.time * (circling ? 5 : 1.6)) * (circling ? 16 : 58);
      const fy = FIELD.surfaceY + (circling ? 52 : 86) + Math.cos(s.time * 2.2) * 8;
      drawFish(ctx, s.interested.species, fx, fy, Math.max(64, s.interested.length * 1.2),
        Math.cos(s.time * (circling ? 5 : 1.6)) > 0 ? 1 : -1, s.time * 9, 0.92);
    }
    ctx.strokeStyle = 'rgba(245,250,255,0.75)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(s.bobber.x, s.bobber.y);
    ctx.lineTo(s.hook.x, s.hook.y);
    ctx.stroke();
    ctx.strokeStyle = '#dfe9ee';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(s.hook.x, s.hook.y, 6, Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = world.bait().id === 'worm' ? '#ffe9a3' : world.bait().id === 'lure' ? '#e8f2f8' : '#e8d9b0';
    ctx.beginPath();
    ctx.ellipse(s.hook.x, s.hook.y - 4, 7, 4.4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bobber.
  if (s.mode !== MODE.REELING) {
    ctx.save();
    ctx.translate(s.bobber.x, s.bobber.y);
    ctx.rotate(Math.sin(s.time * 3) * 0.14);
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8433a';
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, -20, 3.2, 12);
    ctx.fillStyle = '#ffd76e';
    ctx.beginPath(); ctx.arc(0, -21, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (s.mode === MODE.BITE) {
      text(ctx, '!', s.bobber.x, s.bobber.y - 52, 44, '#ffd76e', 'center', FONT, 800);
    } else if (s.nibbling > 0) {
      text(ctx, 'nibble…', s.bobber.x, s.bobber.y - 40, 17, 'rgba(240,250,255,0.9)', 'center', FONT_UI, 700);
    }
  }
  for (const p of s.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.min(1, p.life * 1.8);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function meter(ctx, x, y, w, value, zones, label) {
  panel(ctx, x - 12, y - 30, w + 24, 58, 0.78);
  text(ctx, label, x, y - 16, 14, '#ffe3a1', 'left', FONT_UI, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 14, 7); ctx.fill();
  for (const [from, to, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(x + w * from, y, w * (to - from), 14, 7);
    ctx.fill();
  }
  const needleX = x + w * Math.max(0, Math.min(1, value));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y - 5); ctx.lineTo(needleX - 6, y - 14); ctx.lineTo(needleX + 6, y - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(needleX - 1.6, y - 4, 3.2, 22);
}

function drawHud(ctx, world) {
  const s = world.state;
  // Top bar: the day at a glance, kept off the water.
  panel(ctx, 14, 12, 1252, 54, 0.72);
  text(ctx, 'LANTERN TIDE', 30, 39, 24, '#ffe3a1', 'left', FONT, 800);
  const phase = world.phase();
  text(ctx, `${phase.name} · ${world.spot().name}`, 252, 39, 18, '#eaf6fb');
  // Day progress pips.
  PHASES.forEach((p, i) => {
    ctx.fillStyle = i === s.phaseIndex ? '#ffd76e' : 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.arc(520 + i * 22, 39, i === s.phaseIndex ? 7 : 5, 0, Math.PI * 2); ctx.fill();
  });
  text(ctx, `Coins ${s.coins}`, 640, 39, 19, '#ffd76e');
  text(ctx, `Creel ${s.creel.length} fish · ${world.creelValue()} coins`, 790, 39, 18, '#eaf6fb');
  text(ctx, `Day ${s.dayEarned}/${DAY_GOAL}`, 1080, 39, 18, s.won ? '#9fe8a8' : '#eaf6fb');
  // Creel progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(1080, 54, 160, 6, 3); ctx.fill();
  ctx.fillStyle = '#9fe8a8';
  ctx.beginPath(); ctx.roundRect(1080, 54, 160 * Math.min(1, s.dayEarned / DAY_GOAL), 6, 3); ctx.fill();
  if (s.overlay) return; // the shop/log panel owns the rest of the frame

  // Spot tabs and gear, bottom-left over the pier.
  panel(ctx, 14, 596, 430, 110, 0.72);
  SPOTS.forEach((spot, i) => {
    const x = 28 + i * 138;
    ctx.fillStyle = i === s.spotIndex ? 'rgba(255,214,140,0.9)' : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x, 608, 128, 34, 9); ctx.fill();
    text(ctx, `${spot.key} ${spot.name}`, x + 64, 625, 14.5, i === s.spotIndex ? '#24313d' : '#eaf6fb', 'center', FONT_UI, 800);
  });
  text(ctx, `${world.rod().name} · Bait: ${world.bait().name} ×${s.bait[world.bait().id]} (Q)`, 28, 662, 16, '#eaf6fb');
  text(ctx, 'B shop & sell · L log · M mute · P pause', 28, 688, 14.5, 'rgba(234,246,251,0.75)');

  // The day's log, bottom-right: what the day was worth so far.
  panel(ctx, 902, 560, 364, 146, 0.72);
  text(ctx, `Catch log — ${s.totalCaught} caught`, 920, 582, 16, '#ffe3a1', 'left', FONT_UI, 800);
  if (s.log.length === 0) {
    text(ctx, 'Nothing yet. The water is patient.', 920, 612, 15, 'rgba(234,246,251,0.8)');
  } else {
    s.log.slice(0, 4).forEach((fish, i) => {
      const y = 610 + i * 24;
      drawFish(ctx, fish.species, 946, y, 42, 1, s.time * 6 + i, 1);
      text(ctx, `${fish.species.name}  ${fish.weight.toFixed(2)} kg`, 976, y, 15, '#eaf6fb');
      text(ctx, `${fish.value}c`, 1248, y, 15, '#ffd76e', 'right');
    });
  }

  // Context prompt and meters, centre-bottom.
  if (s.mode === MODE.AIM && !s.overlay) {
    if (s.charging) {
      meter(ctx, 470, 668, 340, s.power, [[0.55, 0.85, 'rgba(120,220,140,0.75)'], [0.85, 1, 'rgba(240,120,90,0.8)']],
        'CAST POWER — release in the green');
    } else {
      panel(ctx, 420, 652, 440, 46, 0.72);
      text(ctx, 'Hold SPACE / mouse — charge the cast', 640, 675, 18, '#ffffff', 'center', FONT_UI, 800);
    }
  } else if (s.mode === MODE.WAITING) {
    panel(ctx, 430, 652, 420, 46, 0.72);
    text(ctx, 'Wait for the plunge… nibbles lie', 640, 675, 18, '#ffffff', 'center', FONT_UI, 800);
  } else if (s.mode === MODE.BITE) {
    panel(ctx, 470, 652, 340, 46, 0.85);
    text(ctx, 'STRIKE! SPACE or click', 640, 675, 21, '#ffd76e', 'center', FONT_UI, 800);
  } else if (s.mode === MODE.REELING && s.hooked) {
    meter(ctx, 488, 668, 304, s.tension,
      [[0, 0.14, 'rgba(140,190,240,0.8)'], [0.14, 0.78, 'rgba(120,220,140,0.75)'], [0.78, 1, 'rgba(240,90,70,0.85)']],
      `LINE TENSION — hold to reel, rest on surges`);
  }
  if (s.messageTime > 0 && s.message && s.mode !== MODE.TITLE) {
    ctx.globalAlpha = Math.min(1, s.messageTime);
    panel(ctx, 290, 76, 700, 40, 0.66);
    text(ctx, s.message, 640, 96, 16.5, '#ffffff', 'center', FONT_UI, 700);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(8,18,32,0.42)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 340, 118, 600, 452, 0.88);
  text(ctx, 'LANTERN TIDE', 640, 182, 58, '#ffe3a1', 'center', FONT, 800);
  text(ctx, 'One pier, one day, a creel to fill', 640, 226, 20, '#eaf6fb', 'center', FONT, 600);
  const lines = [
    'Cast into three spots as dawn, noon, dusk and night',
    'change which fish are feeding. Read the bobber:',
    'nibbles lie — strike only when it plunges.',
    'Then duel the fish on line tension: hold to reel,',
    'rest while it surges, or the line will snap.',
    '',
    `Sell your catch, buy bait and a finer rod, and earn`,
    `${DAY_GOAL} coins before the lanterns burn down.`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 278 + i * 27, 18, '#d8ecf4', 'center', FONT_UI, 600));
  const pulse = 0.75 + Math.sin(s.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to cast off', 640, 524, 22, '#ffd76e', 'center', FONT_UI, 800);
  ctx.globalAlpha = 1;
}

function drawCaught(ctx, world) {
  const s = world.state;
  const fish = s.lastCatch;
  if (!fish) return;
  ctx.fillStyle = 'rgba(8,18,32,0.38)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 390, 150, 500, 400, 0.92);
  text(ctx, fish.isNew ? 'NEW SPECIES!' : fish.trophy ? 'A TROPHY!' : 'CAUGHT!', 640, 196, 34, '#ffd76e', 'center', FONT, 800);
  drawFish(ctx, fish.species, 640, 292, 300, 1, s.time * 7);
  text(ctx, fish.species.name, 640, 378, 32, '#ffffff', 'center', FONT, 800);
  text(ctx, `${fish.weight.toFixed(2)} kg · worth ${fish.value} coins`, 640, 418, 20, '#ffe3a1', 'center');
  text(ctx, `Creel: ${s.creel.length} fish (${world.creelValue()} coins) · caught today: ${s.totalCaught}`, 640, 452, 17, '#d8ecf4', 'center');
  text(ctx, 'SPACE / click — cast again · B — sell & shop', 640, 508, 17, '#9fe8a8', 'center', FONT_UI, 800);
}

function drawShop(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(8,18,32,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 300, 96, 680, 528, 0.94);
  text(ctx, 'The Pier Shop', 640, 140, 36, '#ffe3a1', 'center', FONT, 800);
  text(ctx, `Coins ${s.coins} · creel ${s.creel.length} fish worth ${world.creelValue()} · day earned ${s.dayEarned}/${DAY_GOAL}`,
    640, 178, 18, '#eaf6fb', 'center');
  text(ctx, 'S — sell the whole creel', 640, 216, 20, '#9fe8a8', 'center', FONT_UI, 800);
  BAITS.forEach((item, i) => {
    const y = 262 + i * 62;
    panel(ctx, 350, y - 26, 580, 52, 0.6);
    text(ctx, `${i + 4}  ${item.name} ×5 — ${item.price} coins`, 372, y - 8, 18, '#ffffff');
    text(ctx, `${item.blurb}  (you hold ${s.bait[item.id]})`, 372, y + 14, 14.5, 'rgba(216,236,244,0.85)');
  });
  const next = RODS[s.rodIndex + 1];
  panel(ctx, 350, 452, 580, 58, 0.6);
  if (next) {
    text(ctx, `R  ${next.name} — ${next.price} coins`, 372, 472, 18, '#ffffff');
    text(ctx, next.blurb, 372, 494, 14.5, 'rgba(216,236,244,0.85)');
  } else {
    text(ctx, `${world.rod().name} — the finest rod on the pier`, 372, 481, 18, '#ffffff');
  }
  text(ctx, 'B or ESC — back to the water', 640, 556, 17, '#ffd76e', 'center', FONT_UI, 800);
  text(ctx, 'Click a row to buy it, too.', 640, 586, 14.5, 'rgba(216,236,244,0.8)', 'center');
}

function drawLog(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(8,18,32,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 280, 84, 720, 552, 0.94);
  text(ctx, 'The Day\'s Log', 640, 128, 36, '#ffe3a1', 'center', FONT, 800);
  text(ctx, `${s.totalCaught} fish caught · ${s.dayEarned} of ${DAY_GOAL} coins earned · ${Object.keys(s.speciesSeen).length} of ${SPECIES.length} species`,
    640, 166, 18, '#eaf6fb', 'center');
  SPECIES.forEach((species, i) => {
    const y = 214 + i * 46;
    const seen = s.speciesSeen[species.id];
    drawFish(ctx, species, 386, y, 76, 1, s.time * 5 + i, seen ? 1 : 0.22);
    text(ctx, seen ? species.name : '??? — not yet caught', 448, y - 8, 18, seen ? '#ffffff' : 'rgba(216,236,244,0.6)');
    text(ctx, seen ? `caught ×${seen.count} · best ${seen.best.toFixed(2)} kg`
      : `feeds at ${species.phases.join(', ')} · loves ${BAITS.find((b) => b.id === species.bait).name}`,
      448, y + 14, 14.5, 'rgba(216,236,244,0.85)');
  });
  text(ctx, 'L or ESC — back to the water', 640, 600, 17, '#ffd76e', 'center', FONT_UI, 800);
}

export function draw(ctx, world) {
  const s = world.state;
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  drawSky(ctx, world);
  drawWater(ctx, world);
  drawPier(ctx, world);
  drawLineAndFish(ctx, world);
  drawSurface(ctx, world);
  ctx.restore();
  if (s.mode === MODE.TITLE) drawTitle(ctx, world);
  else drawHud(ctx, world);
  if (s.mode === MODE.CAUGHT) drawCaught(ctx, world);
  if (s.overlay === 'shop') drawShop(ctx, world);
  if (s.overlay === 'log') drawLog(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(8,18,32,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED — P to resume', 640, 360, 34, '#ffffff', 'center', FONT, 800);
  }
}
