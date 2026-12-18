// Tiny WebAudio synth: card snaps, strikes, shatters and the win fanfare.
// No audio files, nothing to load; silent until the first user gesture.
let ctx = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw() { tone(520, 0.09, 'triangle', 0.06, 780); },
  select() { tone(740, 0.07, 'triangle', 0.07, 990); },
  guard() { tone(330, 0.14, 'square', 0.05, 262); },
  play() { tone(220, 0.12, 'triangle', 0.14, 440); tone(880, 0.08, 'sine', 0.05, null, 0.05); },
  spell() { tone(660, 0.25, 'sawtooth', 0.05, 1320); },
  hit() { tone(140, 0.16, 'square', 0.1, 60); },
  shatter() { tone(1200, 0.2, 'triangle', 0.08, 300); tone(1800, 0.14, 'sine', 0.05, 500, 0.04); },
  hurt() { tone(196, 0.22, 'sawtooth', 0.09, 98); },
  turn() { tone(392, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, null, 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.16)); },
};
