// Tiny WebAudio parlour: gavel knocks, coin chimes, echo bells. No assets.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.08, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* silence is also elegant */ }
}

export const sfx = {
  card: () => tone(620, 0.09, "triangle", 0.05),
  hit: () => { tone(140, 0.16, "square", 0.07); tone(90, 0.2, "sine", 0.1); },
  block: () => tone(320, 0.12, "triangle", 0.06),
  gavel: () => { tone(180, 0.07, "square", 0.12); tone(150, 0.09, "square", 0.12, 0.11); },
  coin: () => { tone(1180, 0.1, "sine", 0.06); tone(1560, 0.14, "sine", 0.05, 0.07); },
  echo: () => { tone(880, 0.25, "sine", 0.06); tone(880, 0.25, "sine", 0.035, 0.16); tone(880, 0.3, "sine", 0.02, 0.32); },
  forget: () => tone(520, 0.35, "sine", 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.07, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.07, i * 0.16)),
};
