// A tune made on the spot, so that the level can be played before anybody has chosen the song: the song itself is not in
// here and is not given away (chart.json, note). It keeps the song's own uneven beat (path.js secAt) and nothing else of
// it: soft held chords, a bass, a light beat where the level is full, and a pluck on every tap.
import { TAPS, START, END, SPB, secAt } from '../engine/path.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CHORDS = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], TUNE = [74, 78, 81, 78, 76, 74, 73, 74, 78, 81, 86, 85, 81, 78, 81, 76];
const FULL = [[32, 60, 0.6], [72, 136, 1], [140, 156, 1], [160, 180, 0.8]], full = (b) => (FULL.find(([a, e]) => b >= a && b < e) || [0, 0, 0])[2];
export async function render() {
  const rate = 32000, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil((secAt(END) + 4) * rate), rate), at = secAt;
  const out = C.createDynamicsCompressor(), bus = C.createGain(); bus.gain.value = 0.8; bus.connect(out).connect(C.destination);
  const wet = C.createGain(), d = C.createDelay(1), fb = C.createGain(), lp = C.createBiquadFilter(); d.delayTime.value = SPB * 0.75; fb.gain.value = 0.38; lp.frequency.value = 2600; wet.connect(d).connect(lp).connect(fb).connect(d); lp.connect(bus);
  const tone = (type, f, t, len, v, a, to, cut) => { if (t < 0) return; const o = C.createOscillator(), g = C.createGain(), q = C.createBiquadFilter(); o.type = type; o.frequency.value = f; q.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(q).connect(g); to.forEach(x => g.connect(x)); o.start(t); o.stop(t + len + 0.05); };
  const noise = C.createBuffer(1, rate * 0.2, rate), N = noise.getChannelData(0); let s = 7; for (let i = 0; i < N.length; i++) { s = (s * 16807) % 2147483647; N[i] = s / 1073741823 - 1; }
  for (let b = START; b < END; b += 4) { const c = CHORDS[(((b - START) / 4) % 4 + 4) % 4], k = full(b + 1); c.forEach((m) => { tone('triangle', hz(m), at(b), SPB * 4.6, 0.05 + 0.03 * k, 0.4, [bus], 800 + 900 * k); tone('sawtooth', hz(m) * 1.003, at(b), SPB * 4.6, 0.014, 0.8, [bus, wet], 700 + 700 * k); }); tone('sine', hz(c[0] - 12), at(b), SPB * 3.6, 0.18, 0.03, [bus], 400); }
  for (let b = 32; b < END; b++) { const k = full(b), t = at(b); if (!k) continue;
    if (b % 2 === 0) { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); g.gain.setValueAtTime(0.36 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.3); }
    const n = C.createBufferSource(), g = C.createGain(), h = C.createBiquadFilter(), u = at(b + 0.5); n.buffer = noise; h.type = 'highpass'; h.frequency.value = 7000; g.gain.setValueAtTime(0.05 * k, u); g.gain.exponentialRampToValueAtTime(0.001, u + 0.07); n.connect(h).connect(g).connect(bus); n.start(u); }
  TAPS.forEach((b, i) => { const f = hz(TUNE[i % TUNE.length]); tone('triangle', f, at(b), 1.1, 0.2, 0.004, [bus, wet], 5200); tone('sine', f * 2, at(b), 0.5, 0.06, 0.003, [bus, wet], 9000); });
  return C.startRendering();
}
