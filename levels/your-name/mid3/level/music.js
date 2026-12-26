// No music. The wind on the edge of the crater, cloth, a lark; then the city in the evening: cars, a train, four feet, then two, then none.
import { CHART } from 'engine/chart.js';
import { T } from './plan.js';
const END = CHART.end_beat;
export async function render(offset) {
  const rate = 44100, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil((offset + END + 4) * rate), rate), out = C.createGain(); out.gain.value = 4; out.connect(C.destination);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, buf = C.createBuffer(1, rate * 4, rate), N = buf.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = r() * 2 - 1;
  // noise through a filter; env: [seconds after t, loudness], straight between them
  const noise = (t, len, type, f, q, env, pan = 0) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, offset + t); for (const [a, v] of env) g.gain.linearRampToValueAtTime(v, offset + t + a); n.connect(b).connect(g).connect(p).connect(out); n.start(offset + t, r() * 3); n.stop(offset + t + len + 0.1); };
  // the wind up there: it comes and goes, and drops when he looks into his hand
  noise(0, T.city + 1, 'lowpass', 380, 0.5, [[0.8, 0.05], [2.6, 0.09], [4.4, 0.05], [6.8, 0.08], [T.open, 0.030], [T.open + 2.4, 0.028], [T.sky + 0.8, 0.10], [T.city + 0.8, 0]], -0.2);
  noise(0, T.city + 1, 'bandpass', 1500, 0.6, [[1, 0.006], [2.7, 0.016], [4.4, 0.006], [6.8, 0.012], [T.open, 0.003], [T.sky, 0.010], [T.city + 0.6, 0]], 0.3);
  // his jacket on the stones as he sits up; the sleeve
  for (const [t, v] of [[T.up + 0.5, 0.035], [T.up + 1.1, 0.045], [T.up + 1.9, 0.028], [T.hand + 0.5, 0.020]]) noise(t, 0.5, 'bandpass', 2300, 0.7, [[0.08, v], [0.2, v * 0.4], [0.45, 0]], 0.05);
  // a lark, far off
  for (let i = 0; i < 26; i++) { const t = 1.2 + i * 0.13 + (i > 12 ? 2.9 : 0), f = 2700 + 900 * r(), o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner(), a = offset + t; p.pan.value = 0.6; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * (1.1 + 0.25 * r()), a + 0.07); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.0045, a + 0.02); g.gain.linearRampToValueAtTime(0, a + 0.10); o.connect(g).connect(p).connect(out); o.start(a); o.stop(a + 0.15); }
  // the city: the cars under the bridge, some of them near
  const c0 = T.city - 0.2, L = END + 1.5 - c0; noise(c0, L, 'lowpass', 260, 0.4, [[1.2, 0.10], [L - 6, 0.075], [L - 1.6, 0.05], [L, 0]]); noise(c0, L, 'bandpass', 900, 0.4, [[1.2, 0.014], [L - 6, 0.010], [L, 0]]);
  for (const [t, p] of [[15.2, -0.5], [19.1, 0.6], [24.6, -0.7], [30.2, 0.5]]) noise(t, 2.6, 'bandpass', 620, 0.6, [[1.1, 0.030], [2.5, 0]], p);
  // a train goes by below, while she says goodbye and he does not know what to say
  noise(20.6, 6.4, 'lowpass', 520, 0.6, [[2.2, 0.06], [4.0, 0.05], [6.2, 0]], 0.45); for (let i = 0; i < 11; i++) for (const d of [0, 0.13]) noise(21.4 + i * 0.44 + d, 0.09, 'bandpass', 330, 2, [[0.006, 0.06 * Math.sin(Math.PI * (i + 1) / 12)], [0.08, 0]], 0.45);
  // steps: hers have heels. Both, then hers alone going away
  const step = (t, v, heel, pan) => { noise(t, 0.09, 'bandpass', heel ? 1700 : 420, heel ? 3 : 1.4, [[0.004, v], [0.08, 0]], pan); if (heel) noise(t + 0.05, 0.05, 'bandpass', 900, 2, [[0.004, v * 0.4], [0.045, 0]], pan); };
  for (let t = T.city + 0.4; t < T.stop + 0.5; t += 0.625) { step(t, 0.10, false, 0.15); step(t + 0.09, 0.07, true, -0.1); } step(T.turn + 0.4, 0.05, true, -0.2); step(T.turn + 0.9, 0.05, true, -0.2);
  for (let t = T.go + 0.7, i = 0; t < T.look + 1; t += 0.60, i++) step(t, 0.07 * Math.exp(-i * 0.24), true, -0.25 - 0.03 * i);
  return C.startRendering();
}
