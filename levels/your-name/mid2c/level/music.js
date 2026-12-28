// What one hears at twilight: no music. Dry leaves and her steps in the wood, the wide wind on the rim; when they stand before each
// other it dies down, and there is hardly anything left while he writes. Then the pen on the stones, and the wind again.
import { CHART } from 'engine/chart.js';
const END = CHART.end_beat;
export async function render(offset) {
  const rate = 44100, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil((offset + END + 14) * rate), rate), out = C.createGain(); out.gain.value = 0.9; out.connect(C.destination);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, buf = C.createBuffer(1, rate * 5, rate), N = buf.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = r() * 2 - 1;
  // a stretch of noise through one filter; env: [[beat, how loud], ...]
  const air = (type, f, q, env, pan = 0, sway = 0) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; g.gain.setValueAtTime(0, 0); for (const [t, v] of env) g.gain.linearRampToValueAtTime(v, Math.max(0.01, offset + t)); if (sway) { const o = C.createOscillator(), a = C.createGain(); o.frequency.value = sway; a.gain.value = f * 0.35; o.connect(a).connect(b.frequency); o.start(0); } n.connect(b).connect(g).connect(p).connect(out); n.start(0, r() * 4); };
  air('lowpass', 380, 0.4, [[0, 0], [1, 0.04], [7.8, 0.045], [8.4, 0.12], [18, 0.12], [26, 0.15], [28.4, 0.08], [33, 0.05], [37, 0.035], [46, 0.02], [54.4, 0.012], [54.7, 0.004], [56.6, 0.03], [58, 0.10], [68, 0]], 0, 0.13);
  air('bandpass', 4300, 0.9, [[0, 0], [1, 0.016], [7.8, 0.018], [8.3, 0.002], [54, 0.001], [68, 0]], 0.3, 0.21);
  const knock = (t, f, v, pan = 0, len = 0.09) => { const o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner(), a = offset + t; p.pan.value = pan; o.type = 'triangle'; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * 0.7, a + len); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, a + len); o.connect(g).connect(p).connect(out); o.start(a); o.stop(a + len + 0.02); };
  // steps: on earth, then on stone; the two of them, one from either side
  for (let t = 0.3; t < 7.9; t += 1 / 3) knock(t, 92 + 14 * r(), 0.05, 0.05, 0.10);
  for (let t = 18.9; t < 26.9; t += 1 / 3) { const k = (t - 18.9) / 8; knock(t, 150 + 30 * r(), 0.035, -0.7 + 1.0 * k, 0.05); knock(t + 0.15, 180 + 30 * r(), 0.015 + 0.02 * k, 0.7 - 1.0 * k, 0.05); }
  for (let t = 34.1; t < 36.5; t += 0.5) knock(t, 180 + 30 * r(), 0.03, -0.3, 0.05);
  knock(55.80, 1250, 0.07, 0.1, 0.05); knock(56.05, 1080, 0.045, 0.12, 0.05); knock(56.22, 1150, 0.02, 0.14, 0.04);          // the pen
  return C.startRendering();
}
