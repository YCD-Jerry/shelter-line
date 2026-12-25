// The scribble in the margin of her exercise book (lesson.js): while the line runs over the page, every tap draws one more stroke of it, in lead. Two rows of hills, the lake
// before them, the gate of the shrine, and over it the comet everybody talks of this autumn, with its two tails. It is drawn so that it stands upright for whoever comes along
// the way: what looks like a picture held up is drawn out over the flat paper, five times as long as it is wide (as arrows are on a road). Then the page turns, and the gate is there.
//   scribble(W, { to, uv: [u, s], put, L, ink })     to: the beat on which the page falls; the last stroke is the last tap before the six blows. uv: a corner of the page
import * as THREE from 'three';
import { held, tween, rng } from 'models/core.js';
import { groundMat } from 'engine/ground.js';

// a picture that stands across the way at U metres from the first corner, X metres to the right, Y up, as it looks from C (metres from the first corner, metres up)
const U = 66.5, C = [41.7, 7.4], flat = ([X, Y]) => { const t = C[1] / (C[1] - Y); return [C[0] + (U - C[0]) * t, X * t]; };
const G = 8.35;                                                        // the middle of the gate
const arc = (a, b, bend, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + bend * 4 * t * (1 - t)]; }), hills = (list) => list.slice(1).flatMap((q, i) => arc(list[i], q, 0.10 + 0.05 * (i % 3), 7).slice(i ? 1 : 0));
// one entry for each tap: the strokes it draws, [points, how thick]
const STROKES = [
  [[hills([[5.1, 1.75], [5.7, 2.15], [6.35, 1.95], [6.9, 2.3]]), 0.05], [hills([[10.0, 2.25], [10.9, 2.75], [11.8, 2.35], [13.0, 3.0], [14.3, 2.45], [15.4, 2.8], [16.8, 2.3]]), 0.05]],
  [[hills([[10.1, 1.75], [11.2, 2.05], [12.4, 1.7], [13.6, 1.95], [15.0, 1.6], [16.6, 1.75]]), 0.055], [hills([[5.0, 1.45], [5.9, 1.6], [6.8, 1.45]]), 0.055]],
  [[arc([10.1, 1.32], [16.2, 1.30], 0.03), 0.045], [arc([10.7, 1.05], [12.6, 1.07], 0.02), 0.035], [arc([13.2, 1.12], [14.8, 1.10], 0.02), 0.035], [arc([11.8, 0.84], [14.0, 0.82], 0.02), 0.035]],
  [[[[G - 1.32, 0.50], [G - 1.12, 3.22]], 0.075], [[[G - 1.02, 0.50], [G - 0.86, 3.22]], 0.06], [[[G - 1.42, 0.50], [G - 0.92, 0.48]], 0.05]],
  [[[[G + 1.32, 0.50], [G + 1.12, 3.22]], 0.075], [[[G + 1.02, 0.50], [G + 0.86, 3.22]], 0.06], [[[G + 0.92, 0.48], [G + 1.42, 0.50]], 0.05]],
  [[[[G - 1.72, 2.72], [G + 1.74, 2.74]], 0.06], [[[G + 1.74, 2.46], [G - 1.72, 2.44]], 0.06], [[[G - 1.72, 2.72], [G - 1.72, 2.44]], 0.05], [[[G + 1.74, 2.74], [G + 1.74, 2.46]], 0.05]],
  [[arc([G - 2.2, 3.44], [G + 2.2, 3.46], -0.20), 0.075], [arc([G + 2.42, 3.82], [G - 2.42, 3.80], -0.21), 0.09], [[[G - 2.42, 3.80], [G - 2.2, 3.44]], 0.06], [[[G + 2.42, 3.82], [G + 2.2, 3.46]], 0.06]],
  [[arc([G - 0.98, 2.16], [G + 0.98, 2.16], -0.26), 0.09], ...[-0.55, 0, 0.55].map((x) => { const y = 2.16 - 0.26 * (1 - (x / 0.98) ** 2) - 0.03, a = G + x; return [[[a, y], [a + 0.13, y - 0.13], [a - 0.02, y - 0.17], [a + 0.12, y - 0.32], [a, y - 0.36]], 0.035]; })],
  [[[[G - 1.75, 0.34], [G + 1.75, 0.34]], 0.05], [[[G - 2.0, 0.17], [G + 2.0, 0.17]], 0.05], [[[G - 2.3, 0.0], [G + 2.3, 0.0]], 0.05]],
  [[5.35, 3.55], [6.1, 4.25], [12.4, 3.55], [14.6, 3.75], [11.4, 4.35], [5.0, 4.45]].flatMap(([x, y], i) => { const k = 0.10 + 0.04 * (i % 3); return [[[[x - k, y], [x + k, y]], 0.03], [[[x, y - k * 0.8], [x, y + k * 0.8]], 0.03]]; }),
  [[Array.from({ length: 13 }, (_, i) => [9.1 + 0.13 * Math.cos(i * 0.62), 4.12 + 0.09 * Math.sin(i * 0.62)]), 0.06], [arc([9.22, 4.16], [16.6, 4.66], 0.05, 18), 0.055], [arc([9.2, 4.10], [16.2, 4.50], 0.04, 18), 0.045]],
  [[arc([9.22, 4.06], [15.0, 4.16], 0.045, 18), 0.04], [arc([9.18, 4.02], [13.4, 3.98], 0.035, 14), 0.035]],
];

export function scribble(W, { to, uv: [u0, s0], put, L, ink }) {
  const n = STROKES.length, r = rng(23), P = [], A = [], I = [], taps = Array.from({ length: n }, (_, i) => to - 2.5 - (n - 1 - i) * 0.5);
  STROKES.forEach((list, tap) => { const len = list.map(([q]) => q.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0)), all = len.reduce((a, b) => a + b, 0); let done = 0;
    list.forEach(([q, w], k) => { // (a hand is never quite straight: a long line gets a few points more, each a hair off)
      const pts = q.length > 2 ? q : arc(q[0], q[1], 0, 6), wob = pts.map((_, i) => [0.022 * (r() - 0.5), 0.022 * (r() - 0.5)]); let l = 0;
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; if (i) l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); const o = P.length / 3, h = w * 1.15;
        for (const e of [-1, 1]) { const [u, s] = flat([p[0] + wob[i][0] - dy / m * h * e, p[1] + wob[i][1] + dx / m * h * e]); P.push(s - s0, 0, -(u - u0)); A.push(tap, (done + l) / all, e, (done + l) * 9 + k * 3.7); }
        if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); }); done += len[k]; }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aInk', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  const st = held({ uDrawn: { value: new Float32Array(n) } }), m = groundMat(`{ float on = uDrawn[int(vInk.x + 0.5)], e = 1.0 - abs(vInk.z), w = fwidth(vInk.z), tooth = gN(p * vec2(7.0, 7.0)) * 0.6 + gN(p * 17.0) * 0.4, press = 0.80 + 0.35 * gN(vec2(vInk.w * 0.8, vInk.x * 5.0)); if (vInk.y > on || on <= 0.0) discard;
      diffuseColor.a = smoothstep(0.0, 0.25 + w, e + 0.15 * (tooth - 0.5)) * mix(0.80, smoothstep(0.10, 0.62, tooth + 0.42 * press), fine) * press * 0.92; rough = 0.7; }`, { colour: 0x353a48, name: 'lead on paper', tools: `varying vec4 vInk; uniform float uDrawn[${n}];`, uniforms: st }), was = m.onBeforeCompile;
  m.onBeforeCompile = function (s, q) { was.call(this, s, q); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInk; varying vec4 vInk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vInk = aInk;'); }; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
  const o = new THREE.Mesh(g, ink(m)); o.name = 'a scribble in the margin'; o.castShadow = false; o.receiveShadow = true; o.renderOrder = 0.08; put(o, u0, s0, 0.02);
  taps.forEach((b, i) => W.onTap(b, () => { const V = st.uDrawn.value, v = V[i]; if (v >= 1) return; tween(0.30, (k) => { V[i] = Math.max(v, 1 - (1 - k) ** 2); }); })); return o;
}
