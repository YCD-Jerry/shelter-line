// What one hears in the room: no music. Air, a few birds and insects outside, chalk on the board, a chair, and paper.
import { CHART } from 'engine/chart.js';
const END = CHART.end_beat;
export async function render(offset) {
  const rate = 44100, C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil((offset + END + 4) * rate), rate), out = C.createGain(); out.gain.value = 0.9; out.connect(C.destination);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, buf = C.createBuffer(1, rate * 4, rate), N = buf.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = r() * 2 - 1;
  const noise = (t, len, type, f, q, env, pan = 0, loop = false) => { const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; g.gain.setValueAtTime(0, 0); for (const [a, v] of env) g.gain.linearRampToValueAtTime(v, offset + t + a); n.connect(b).connect(g).connect(p).connect(out); n.start(Math.max(0, offset + t), r() * 3); n.stop(offset + t + len); return b; };
  // the room and the wind outside; it swells when it turns the page
  noise(0, END + 3, 'lowpass', 420, 0.4, [[0.01, 0], [1.6, 0.030], [12, 0.034], [19.4, 0.05], [20.4, 0.10], [22.4, 0.036], [26.4, 0.06], [27.6, 0.12], [30, 0.0]]);
  noise(0, END + 3, 'bandpass', 5200, 3.5, [[0.01, 0], [2, 0.0035], [20, 0.004], [28, 0.003], [30, 0]], -0.6);
  // insects of late summer, far away: a tone that shivers
  for (const [f, p, v] of [[4180, -0.7, 0.0024], [3920, -0.4, 0.0018]]) { const o = C.createOscillator(), g = C.createGain(), a = C.createOscillator(), d = C.createGain(), e = C.createGain(), q = C.createStereoPanner(); o.frequency.value = f; a.type = 'triangle'; a.frequency.value = 21 + p * 3; d.gain.value = 0.5; g.gain.value = 0.5; a.connect(d).connect(g.gain); e.gain.setValueAtTime(0, 0); for (const [t, k] of [[1, 0.2], [5, 1], [8, 0.3], [13, 1], [17, 0.5], [24, 0.9], [29.5, 0]]) e.gain.linearRampToValueAtTime(v * k, offset + t); q.pan.value = p; o.connect(g).connect(e).connect(q).connect(out); o.start(0); a.start(0); }
  // two birds
  for (const [t, f] of [[4.6, 2900], [5.0, 3150], [11.9, 2700], [12.2, 3000], [12.5, 2850], [23.8, 2900]]) { const o = C.createOscillator(), g = C.createGain(), q = C.createStereoPanner(), a = offset + t; q.pan.value = -0.8; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f * 1.24, a + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.9, a + 0.16); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.011, a + 0.03); g.gain.exponentialRampToValueAtTime(0.0002, a + 0.2); o.connect(g).connect(q).connect(out); o.start(a); o.stop(a + 0.22); }
  // chalk: strokes in groups, a short tap and a drawn-out scrape; she stops at 12
  for (const t0 of [1.5, 3.1, 4.4, 6.2, 7.5, 9.3, 10.6]) { let t = t0; const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const len = 0.07 + r() * 0.14; noise(t, 0.03, 'bandpass', 1500 + r() * 500, 2.5, [[0.002, 0.16], [0.02, 0]], 0.15); noise(t + 0.01, len, 'bandpass', 3300 + r() * 900, 1.6, [[0.01, 0.022], [len, 0]], 0.15); t += len + 0.09 + r() * 0.09; } }
  // a chair, far back
  noise(14.7, 0.5, 'bandpass', 520, 5, [[0.03, 0.05], [0.2, 0.02], [0.45, 0]], 0.6);
  // paper: one page over, then the big one
  const page = (t, v, len) => { noise(t, len, 'bandpass', 2600, 0.7, [[0.05, v * 0.4], [len * 0.45, v], [len * 0.6, v * 0.5], [len, 0]], 0.1); noise(t + len * 0.72, 0.16, 'bandpass', 900, 0.8, [[0.01, v * 0.8], [0.14, 0]]); }; page(20.15, 0.10, 0.9); page(27.0, 0.16, 1.7);
  return C.startRendering();
}
