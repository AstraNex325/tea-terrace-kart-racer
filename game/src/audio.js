// Tiny WebAudio sound: countdown beeps, item chimes, boost whoosh and a
// thunder rumble when the front floods the bridge. No audio files, starts
// only after the first user gesture.
let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export const sfx = {
  count() { tone(440, 0.16, 'square', 0.05); },
  go() { tone(880, 0.4, 'square', 0.07); },
  item() { tone(660, 0.12, 'triangle', 0.09); setTimeout(() => tone(990, 0.16, 'triangle', 0.09), 90); },
  boost() { tone(300, 0.45, 'sawtooth', 0.05, 900); },
  bump() { tone(120, 0.18, 'square', 0.09, 70); },
  thunder() { tone(64, 1.1, 'sawtooth', 0.1, 40); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.09), i * 140)); },
};
