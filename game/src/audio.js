// Synthesised rink sounds: granite clicks, brush swishes, a soft chime when
// an end is scored. No audio files, nothing fetched.
let ctx = null, master = null, muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}
export function unlockAudio() { ensure(); }
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain, type = 'bandpass') {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

export const sfx = {
  release: () => noise(0.35, 900, 0.10, 'lowpass'),
  click: (force = 120) => { tone(1150 + Math.min(900, force * 3), 0.09, 'triangle', 0.20); noise(0.05, 3200, 0.12); },
  sweep: () => noise(0.16, 2100, 0.055),
  board: () => tone(140, 0.18, 'sine', 0.18, 82),
  score: (good) => { tone(good ? 659 : 392, 0.22, 'sine', 0.16); setTimeout(() => tone(good ? 880 : 330, 0.3, 'sine', 0.16), 130); },
  ui: () => tone(720, 0.07, 'triangle', 0.10),
};
