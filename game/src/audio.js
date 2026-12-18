// MOONFERRY TILT — procedural WebAudio. No files, no network.
let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.14, type = 'sine', gain = 0.12, delay = 0) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(); const g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  play: () => { tone(520, 0.1, 'triangle'); tone(780, 0.12, 'triangle', 0.1, 0.06); },
  heavy: () => { tone(140, 0.28, 'sawtooth', 0.1); tone(90, 0.34, 'sine', 0.16, 0.03); },
  win: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, i * 0.09)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, i * 0.11)),
  draft: () => [880, 1175].forEach((f, i) => tone(f, 0.18, 'sine', 0.1, i * 0.08)),
  click: () => tone(700, 0.06, 'square', 0.05),
  denied: () => tone(180, 0.16, 'square', 0.07),
};
