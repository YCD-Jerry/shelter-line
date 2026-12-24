// The sounds of a place in a quiet passage: wind, rain, a telephone that rings, water in a cave. Made on the spot, while it plays, and
// led by the beat of the PICTURE: a passage that waits for the player's hand (acts.js) keeps its sounds waiting too.
//   level/music.js:  export const ambient = { air: [...], hits: [...], room: [[beat, 0..1], ...], gain: 1 }
//     air    [filter, Hz, Q, [[beat, how loud], ...], pan, sway]      noise through one filter; between two beats its loudness goes over evenly.
//            filter: 'lowpass' 'bandpass' 'highpass'; sway: so many times a second the filter wanders up and down (wind: 0.1 .. 0.3)
//     hits   [beat, what, how loud, pan, Hz, seconds]                 what: one of HITS below
//     room   how much of the hits comes back from walls of stone
// Loudness: 0.1 is a strong wind, 0.02 a bird near by, 0.005 something far off. main.js calls ambient(b) once a frame, null: silence.
import { rng } from '../models/core.js';
const { min, max, abs, exp } = Math;
const HITS = {
  // wood on wood, a cup set down, a step (low)
  knock: (S, t, v, f = 700, len = 0.09) => { const o = S.osc('triangle', f, t, len); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + len); S.env(o, t, v, 0.002, len); },
  // one drop into water: it goes up
  drip: (S, t, v, f = 900, len = 0.11) => { const o = S.osc('sine', f, t, len); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + len * 0.7); S.env(o, t, v, 0.003, len); },
  // two or three notes
  bird: (S, t, v, f = 3000) => { for (let k = 0; k < 3; k++) { const a = t + k * 0.16, o = S.osc('sine', f * (1 + 0.05 * k), a, 0.13); o.frequency.exponentialRampToValueAtTime(f * 1.18, a + 0.08); S.env(o, a, v, 0.02, 0.11); } },
  // a telephone calling, as one hears it in Japan (400 Hz that flutters 16 times a second); `tone`: the line is dead
  ring: (S, t, v, f = 400, len = 1) => { const o = S.osc('sine', f, t, len), a = S.osc('sine', 16, t, len), g = S.C.createGain(), d = S.C.createGain(); g.gain.value = 0.6; d.gain.value = 0.4; a.connect(d).connect(g.gain); o.connect(g); S.hold(g, t, v, len); },
  tone: (S, t, v, f = 400, len = 0.5) => { S.hold(S.osc('sine', f, t, len), t, v, len); },
  // a heart: two soft beats
  heart: (S, t, v, f = 58) => { for (const [d, k] of [[0, 1], [0.26, 0.65]]) { const o = S.osc('sine', f, t + d, 0.2); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + d + 0.18); S.env(o, t + d, v * k, 0.015, 0.2); } },
  // noise that swells and goes: a paper door that slides (1800), a breath (700), something that goes by overhead (300)
  rush: (S, t, v, f = 1800, len = 0.6) => { const n = S.noise(t, len), b = S.C.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 0.8; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 1.35, t + len * 0.5); b.frequency.linearRampToValueAtTime(f * 0.8, t + len); n.connect(b); S.env(b, t, v, len * 0.45, len); },
  // wheels over the joint of two rails
  rail: (S, t, v, f = 95) => { for (const d of [0, 0.14]) { const o = S.osc('triangle', f, t + d, 0.12); S.env(o, t + d, v, 0.004, 0.12); const n = S.noise(t + d, 0.06), b = S.C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; n.connect(b); S.env(b, t + d, v * 0.35, 0.003, 0.06); } },
  // small bells on a braided cord
  bell: (S, t, v, f = 2300, len = 1.6) => { for (const [k, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) S.env(S.osc('sine', f * k, t, len), t, v * a, 0.002, len / k ** 0.5); },
};
// how loud a line of [beat, value] is at beat b
export const lineAt = (E, b) => { if (b <= E[0][0]) return E[0][1]; for (let i = 1; i < E.length; i++) if (b < E[i][0]) { const [a, u] = E[i - 1], [c, v] = E[i]; return u + (v - u) * (b - a) / (c - a); } return E[E.length - 1][1]; };

export class Ambient {
  constructor({ air = [], hits = [], room = [[0, 0]], gain = 1 }) { this.air = air; this.hits = [...hits].sort((a, b) => a[0] - b[0]); this.roomy = room; this.loud = gain; this.on = null; this.last = null; }
  start(C) {
    const r = rng(11), S = this.on = { C, out: C.createGain(), dry: C.createGain(), wet: C.createGain(), all: [] }; S.out.gain.value = 0; S.out.connect(C.destination); S.dry.connect(S.out);
    const buf = S.buf = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), N = buf.getChannelData(0); for (let i = 0; i < N.length; i++) N[i] = r() * 2 - 1;
    // the cave: noise that dies away, darker and darker
    const ir = C.createBuffer(2, C.sampleRate * 2.4 | 0, C.sampleRate); for (let c = 0; c < 2; c++) { const D = ir.getChannelData(c); let y = 0; for (let i = 0; i < D.length; i++) { const s = i / C.sampleRate; y += (r() * 2 - 1 - y) * (0.5 * exp(-s * 2) + 0.05); D[i] = y * exp(-s * 2.6); } }
    const cv = C.createConvolver(); cv.buffer = ir; S.wet.gain.value = 0; S.wet.connect(cv).connect(S.out);
    S.osc = (type, f, t, len) => { const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + len + 0.05); return o; };
    S.noise = (t, len) => { const n = C.createBufferSource(); n.buffer = buf; n.start(t, r() * 3); n.stop(t + len + 0.05); return n; };
    S.to = (node) => { const p = C.createStereoPanner(); p.pan.value = S.pan || 0; node.connect(p); p.connect(S.dry); p.connect(S.wet); };
    S.env = (node, t, v, up, len) => { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + max(up + 0.01, len)); node.connect(g); S.to(g); };
    S.hold = (node, t, v, len) => { const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setValueAtTime(v, t + len - 0.02); g.gain.linearRampToValueAtTime(0, t + len); node.connect(g); S.to(g); };
    S.air = this.air.map(([type, f, q, , pan = 0, sway = 0]) => {
      const n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner(); n.buffer = buf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; p.pan.value = pan; g.gain.value = 0;
      if (sway) { const o = C.createOscillator(), a = C.createGain(); o.frequency.value = sway; a.gain.value = f * 0.35; o.connect(a).connect(b.frequency); o.start(); S.all.push(o); } n.connect(b).connect(g).connect(p).connect(S.out); n.start(0, r() * 3); S.all.push(n); return { g: g.gain, v: 0 };
    });
  }
  // once a frame: the picture is at beat b (null: nothing is to be heard)
  at(C, vol, b) {
    if (b === null || !C || C.state !== 'running') { this.stop(); return; } const t = C.currentTime; if (!this.on) { this.start(C); this.last = b; this.vol = -1; } const S = this.on;
    if (this.vol !== vol) { this.vol = vol; S.out.gain.setTargetAtTime(vol * this.loud, t, 0.25); }
    this.air.forEach((a, i) => { const L = S.air[i], v = lineAt(a[3], b); if (abs(v - L.v) > 0.0004 + 0.02 * L.v || !v && L.v) { L.v = v; L.g.setTargetAtTime(v, t, 0.08); } }); S.wet.gain.setTargetAtTime(lineAt(this.roomy, b), t, 0.2);
    if (b > this.last && b - this.last < 1) for (const [at, what, v, pan = 0, f, len] of this.hits) { if (at > b) break; if (at > this.last) { S.pan = pan; HITS[what](S, t + 0.01, v, f, len); } } this.last = b;
  }
  stop() { const S = this.on; if (!S) return; this.on = null; const t = S.C.currentTime; S.out.gain.cancelScheduledValues(t); S.out.gain.setTargetAtTime(0, t, 0.08); for (const n of S.all) n.stop(t + 0.5); setTimeout(() => S.out.disconnect(), 700); }
}
