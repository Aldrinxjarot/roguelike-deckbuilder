// Tiny synthesized sound: no audio files, everything is oscillators + noise.
let ctx = null;
let muted = false;
let ambientNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted) stopAmbient();
}

export function isMuted() { return muted; }

function ensureCtx() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.07, 760); },
  hit() { noiseBurst(0.12, 0.16); tone(150, 0.14, 'square', 0.06, 70); },
  heavyHit() { noiseBurst(0.22, 0.22); tone(90, 0.28, 'square', 0.1, 45); },
  block() { tone(240, 0.12, 'sine', 0.12, 180); tone(480, 0.08, 'triangle', 0.05); },
  hurt() { tone(300, 0.18, 'sawtooth', 0.07, 140); },
  coin() { tone(1180, 0.08, 'square', 0.045); tone(1560, 0.14, 'square', 0.045, null, 0.07); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.1); },
  power() { tone(392, 0.2, 'triangle', 0.09); tone(587, 0.2, 'triangle', 0.09, null, 0.09); tone(880, 0.3, 'triangle', 0.09, null, 0.18); },
  death() { tone(420, 0.5, 'sawtooth', 0.07, 60); noiseBurst(0.35, 0.1); },
  turn() { tone(660, 0.07, 'triangle', 0.05); },
  reward() { [659, 880, 1108].forEach((f, i) => tone(f, 0.16, 'triangle', 0.07, null, i * 0.09)); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, null, i * 0.18)); },
};

export function startAmbient() {
  const ac = ensureCtx();
  if (!ac || ambientNodes) return;
  const gain = ac.createGain();
  gain.gain.value = 0.028;
  const oscA = ac.createOscillator();
  const oscB = ac.createOscillator();
  oscA.type = 'sine'; oscA.frequency.value = 110;
  oscB.type = 'sine'; oscB.frequency.value = 164.8;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain); oscB.connect(gain);
  gain.connect(ac.destination);
  oscA.start(); oscB.start(); lfo.start();
  ambientNodes = { gain, oscA, oscB, lfo };
}

export function stopAmbient() {
  if (!ambientNodes) return;
  try {
    ambientNodes.oscA.stop(); ambientNodes.oscB.stop(); ambientNodes.lfo.stop();
    ambientNodes.gain.disconnect();
  } catch { /* already stopped */ }
  ambientNodes = null;
}
