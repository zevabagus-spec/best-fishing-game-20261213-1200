// Every sound is synthesised with WebAudio — no audio files, no network.
// The context wakes on the first input, as browsers require; M mutes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx === null) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = false; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx || null;
}

function tone(freq, seconds, type, gain, slideTo) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noise(seconds, gain, filterFreq) {
  const ac = ensure();
  if (!ac || muted) return;
  const frames = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ac.destination);
  source.start();
}

export const sound = {
  cast: () => noise(0.35, 0.12, 1800),
  plip: () => { tone(520, 0.16, 'sine', 0.16, 180); noise(0.12, 0.06, 900); },
  nibble: () => tone(880, 0.07, 'sine', 0.05),
  bite: () => { tone(1180, 0.14, 'triangle', 0.2); tone(1560, 0.2, 'triangle', 0.16); },
  hook: () => tone(300, 0.18, 'triangle', 0.18, 620),
  reelClick: () => tone(1900, 0.03, 'square', 0.025),
  surge: () => noise(0.4, 0.1, 700),
  splash: () => noise(0.5, 0.2, 1100),
  caught: () => { tone(523, 0.16, 'triangle', 0.16); tone(659, 0.16, 'triangle', 0.16); tone(784, 0.3, 'triangle', 0.18); },
  snap: () => { noise(0.15, 0.22, 3200); tone(1400, 0.2, 'sawtooth', 0.06, 300); },
  escape: () => tone(600, 0.35, 'sine', 0.1, 220),
  coin: () => { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.16, 'square', 0.07); },
  buy: () => tone(740, 0.12, 'triangle', 0.12, 990),
  denied: () => tone(190, 0.18, 'square', 0.08),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.16), i * 130)); },
};
