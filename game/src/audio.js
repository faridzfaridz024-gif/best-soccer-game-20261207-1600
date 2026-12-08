// Senja Cup — tiny WebAudio sounds: kick, whistle and crowd cheer. All guarded.
let ctx = null;

export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
}

function tone(freq0, freq1, dur, type, gain) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq0, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch (e) { /* silent */ }
}

function noise(dur, gain, freq) {
  if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  } catch (e) { /* silent */ }
}

export const sfx = {
  kick() { tone(160, 60, 0.12, 'sine', 0.5); noise(0.06, 0.25, 900); },
  pass() { tone(300, 180, 0.08, 'sine', 0.25); },
  whistle(times) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => tone(2200, 2100, 0.28, 'square', 0.12), i * 380);
    }
  },
  cheer() { noise(1.4, 0.5, 700); noise(1.1, 0.35, 1400); },
};
