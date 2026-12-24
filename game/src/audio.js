// audio.js — generated WebAudio: steppe wind, migration bells, herd calls
let ctx = null, master = null, windGain = null;
export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 480; filt.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    src.connect(filt).connect(windGain).connect(master); src.start();
  } catch { ctx = null; }
}
function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
export function setWind(level) { if (windGain) windGain.gain.value = 0.03 + level * 0.1; }
export function playBell(step = 0) {
  const base = 392 * Math.pow(2, step / 12);
  tone(base, 2.4, "sine", 0.32); tone(base * 2.76, 1.4, "sine", 0.12);
  tone(base * 5.4, 0.7, "sine", 0.05); tone(base / 2, 2.8, "triangle", 0.14);
}
export function playGather() { tone(880, 0.25, "triangle", 0.14, 1320); tone(1560, 0.3, "sine", 0.08, null, 0.07); }
export function playCall() { tone(520, 0.35, "triangle", 0.16, 780); tone(780, 0.4, "triangle", 0.13, 1040, 0.16); }
export function playHurt() { tone(180, 0.3, "sawtooth", 0.1, 90); }
export function playCart() { tone(140, 0.18, "triangle", 0.1, 110); }
export function playWin() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => { tone(f, 1.1, "triangle", 0.16, null, i * 0.17); tone(f * 2, 0.8, "sine", 0.06, null, i * 0.17); }); }
export function playWaypoint() { tone(660, 0.16, "triangle", 0.1, 990); }
export function playStep() { tone(90 + Math.random() * 40, 0.07, "triangle", 0.035); }
