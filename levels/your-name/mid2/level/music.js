// What one hears on the mountain: no music. Wind in dry leaves, a fall far off, among the cedars it grows still, in the room only
// wood that knocks on wood, water under trees, and up on the rim the wide wind.
import { CHART } from 'engine/chart.js';
const END = CHART.end_beat;
export async function render(offset) {
  const rate = 44100, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil((offset + END + 14) * rate), rate), out = C.createGain(); out.gain.value = 0.9; out.connect(C.destination);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, buf = C.createBuffer(1, rate * 5, rate), N = buf.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = r() * 2 - 1;
  // a stretch of noise through one filter; env: [[beat, how loud], ...]
  const air = (type, f, q, env, pan = 0, sway = 0) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; g.gain.setValueAtTime(0, 0); for (const [t, v] of env) g.gain.linearRampToValueAtTime(v, Math.max(0.01, offset + t)); if (sway) { const o = C.createOscillator(), a = C.createGain(); o.frequency.value = sway; a.gain.value = f * 0.35; o.connect(a).connect(b.frequency); o.start(0); } n.connect(b).connect(g).connect(p).connect(out); n.start(0, r() * 4); };
  air('lowpass', 380, 0.4, [[0, 0], [2, 0.06], [9, 0.045], [11, 0.02], [20, 0.018], [21, 0.03], [29, 0.008], [32, 0.014], [40.6, 0.02], [41.6, 0.10], [48, 0.12], [52, 0.10], [54.8, 0.07], [55.1, 0.010], [68, 0]], 0, 0.13);
  air('bandpass', 4300, 0.9, [[0, 0], [2, 0.010], [6, 0.020], [10, 0.012], [11, 0.004], [20, 0.004], [21, 0.001], [32, 0.002], [33, 0.007], [40, 0.006], [42, 0.002], [54.8, 0.002], [55, 0], [68, 0]], 0.3, 0.21);
  air('bandpass', 950, 0.5, [[0, 0], [2.4, 0.012], [9.6, 0.014], [10.6, 0]], -0.25);                                      // the fall
  air('bandpass', 1500, 1.4, [[0, 0], [32.2, 0], [33.4, 0.012], [40, 0.012], [41.4, 0], [60, 0]], 0.4, 0.5);               // water under trees
  const knock = (t, f, v, pan = 0, len = 0.09) => { const o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner(), a = offset + t; p.pan.value = pan; o.type = 'triangle'; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * 0.7, a + len); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, a + len); o.connect(g).connect(p).connect(out); o.start(a); o.stop(a + len + 0.02); };
  for (let t = 20.8; t < 32; t += 1.1) { const v = t > 29 ? 0.07 : 0.025; knock(t, 720, v, -0.2); knock(t + 0.12, 610, v * 0.7, 0.15); knock(t + 0.55, 680, v * 0.6, 0); }          // the little weights of the stand
  const bird = (t, f, v, pan) => { for (let k = 0; k < 3; k++) { const o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner(), a = offset + t + k * 0.16; p.pan.value = pan; o.frequency.setValueAtTime(f * (1 + 0.05 * k), a); o.frequency.exponentialRampToValueAtTime(f * 1.18, a + 0.08); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.11); o.connect(g).connect(p).connect(out); o.start(a); o.stop(a + 0.13); } };
  for (const [t, f, v, p] of [[3.4, 3100, 0.012, 0.6], [7.8, 2800, 0.010, -0.7], [13.2, 2500, 0.016, 0.5], [17.4, 2650, 0.012, -0.4], [34.6, 3000, 0.008, 0.8]]) bird(t, f, v, p);
  return C.startRendering();
}
