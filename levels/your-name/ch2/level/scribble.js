// The scribble in the margin of her exercise book (lesson.js): while the line runs over the page, every tap draws one more stroke of it, in lead. The comet everybody
// talks of this autumn, with its two tails; two rows of hills, the lake before them; the gate of the shrine. It is drawn so that it stands upright for whoever comes along
// the way: what looks like a picture held up is drawn out over the flat paper, five times as long as it is wide (as arrows are on a road). Then the page turns, and the gate is there.
//   scribble(W, { to, uv: [u, s], put, L, ink })     to: the beat on which the page falls; the last stroke is the last tap before the six blows. uv: a corner of the page
import * as THREE from 'three';
import { held, tween, rng } from 'models/core.js';
import { groundMat } from 'engine/ground.js';

// a picture that stands across the way, X metres to the right, Y up, a hand's breadth from the road (LEFT); where it is drawn on the paper depends on whose eye it is for.
// eye: how far along the way the camera is on the middle one of these taps, and how high; off: how far before it the picture stands; k: its size
const EYE = { wide: { eye: 41.5, high: 7.4, off: 21, k: 1.10, left: 5.4 }, tall: { eye: 40.7, high: 11.4, off: 40, k: 0.95, left: 5.8 } }, LEFT = 5;
const G = 8.35;                                                        // the middle of the gate
const arc = (a, b, bend, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + bend * 4 * t * (1 - t)]; }), hills = (list) => list.slice(1).flatMap((q, i) => arc(list[i], q, 0.10 + 0.05 * (i % 3), 7).slice(i ? 1 : 0));
// one entry for each tap: the strokes it draws, [points, how thick]; from the top of the picture, which lies farthest off, down to what the line is just passing
const STROKES = [
  [[Array.from({ length: 17 }, (_, i) => [11.0 + (0.17 - 0.008 * i) * Math.cos(i * 0.62), 3.10 + (0.13 - 0.006 * i) * Math.sin(i * 0.62)]), 0.055], [arc([11.14, 3.18], [14.4, 3.92], 0.07, 20), 0.05]],
  [[arc([11.17, 3.12], [14.3, 3.58], 0.05, 20), 0.04], [arc([11.12, 3.02], [13.5, 3.22], 0.03, 16), 0.034], [arc([12.0, 3.46], [13.8, 3.86], 0.03, 12), 0.03]],
  [[5.35, 3.45], [6.1, 4.15], [10.9, 4.0], [12.4, 4.0], [5.0, 4.05], [8.4, 4.2]].flatMap(([x, y], i) => { const k = 0.10 + 0.04 * (i % 3); return [[[[x - k, y], [x + k, y]], 0.035], [[[x, y - k * 0.8], [x, y + k * 0.8]], 0.035]]; }),
  [[hills([[5.1, 1.75], [5.7, 2.15], [6.35, 1.95], [6.9, 2.3]]), 0.05], [hills([[10.0, 2.15], [10.8, 2.58], [11.7, 2.22], [12.8, 2.72], [14.3, 2.25]]), 0.05]],
  [[hills([[10.1, 1.72], [11.2, 2.0], [12.4, 1.66], [13.4, 1.88], [14.3, 1.62]]), 0.055], [hills([[5.0, 1.45], [5.9, 1.6], [6.8, 1.45]]), 0.055]],
  [[arc([10.1, 1.32], [14.2, 1.30], 0.03), 0.05], [arc([10.7, 1.05], [12.4, 1.07], 0.02), 0.04], [arc([12.9, 1.12], [14.0, 1.10], 0.02), 0.04], [arc([11.6, 0.84], [13.2, 0.82], 0.02), 0.04]],
  [[[[G - 1.32, 0.50], [G - 1.12, 3.22]], 0.075], [[[G - 1.02, 0.50], [G - 0.86, 3.22]], 0.06], [[[G - 1.42, 0.50], [G - 0.92, 0.48]], 0.05]],
  [[[[G + 1.32, 0.50], [G + 1.12, 3.22]], 0.075], [[[G + 1.02, 0.50], [G + 0.86, 3.22]], 0.06], [[[G + 0.92, 0.48], [G + 1.42, 0.50]], 0.05]],
  [[[[G - 1.72, 2.72], [G + 1.74, 2.74]], 0.06], [[[G + 1.74, 2.46], [G - 1.72, 2.44]], 0.06], [[[G - 1.72, 2.72], [G - 1.72, 2.44]], 0.05], [[[G + 1.74, 2.74], [G + 1.74, 2.46]], 0.05]],
  [[arc([G - 2.2, 3.44], [G + 2.2, 3.46], -0.20), 0.075], [arc([G + 2.42, 3.82], [G - 2.42, 3.80], -0.21), 0.09], [[[G - 2.42, 3.80], [G - 2.2, 3.44]], 0.06], [[[G + 2.42, 3.82], [G + 2.2, 3.46]], 0.06]],
  [[arc([G - 0.98, 2.16], [G + 0.98, 2.16], -0.26), 0.09], ...[-0.55, 0, 0.55].map((x) => { const y = 2.16 - 0.26 * (1 - (x / 0.98) ** 2) - 0.03, a = G + x; return [[[a, y], [a + 0.13, y - 0.13], [a - 0.02, y - 0.17], [a + 0.12, y - 0.32], [a, y - 0.36]], 0.035]; })],
  [[[[G - 1.75, 0.34], [G + 1.75, 0.34]], 0.05], [[[G - 2.0, 0.17], [G + 2.0, 0.17]], 0.05], [[[G - 2.3, 0.0], [G + 2.3, 0.0]], 0.05]],
];

export function scribble(W, { to, uv: [u0, s0], put, L, ink }) {
  const n = STROKES.length, r = rng(23), A = [], F = [], I = [], taps = Array.from({ length: n }, (_, i) => to - 2.5 - (n - 1 - i) * 0.5);
  STROKES.forEach((list, tap) => { const len = list.map(([q]) => q.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0)), all = len.reduce((a, b) => a + b, 0); let done = 0;
    list.forEach(([q, w], k) => { // (a hand is never quite straight: a long line gets a few points more, each a hair off)
      const pts = q.length > 2 ? q : arc(q[0], q[1], 0, 6), wob = pts.map((_, i) => [0.022 * (r() - 0.5), 0.022 * (r() - 0.5)]); let l = 0;
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; if (i) l += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); const o = F.length / 2, h = w * 1.05;
        for (const e of [-1, 1]) { F.push(p[0] + wob[i][0] - dy / m * h * e, p[1] + wob[i][1] + dx / m * h * e); A.push(tap, (done + l) / all, e, (done + l) * 9 + k * 3.7); }
        if (i) I.push(o - 2, o - 1, o, o - 1, o + 1, o); }); done += len[k]; }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(F.length * 1.5), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from({ length: F.length * 1.5 }, (_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aInk', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(15, 0, -28), 60);
  const st = held({ uDrawn: { value: new Float32Array(n) } }), eye = { uEye: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector2() } }, m = groundMat(`{ float on = uDrawn[int(vInk.x + 0.5)], e = 1.0 - abs(vInk.z), w = fwidth(vInk.z), tooth = gN(vAt * 15.0) * 0.6 + gN(vAt * 37.0) * 0.4, press = 0.84 + 0.30 * gN(vec2(vInk.w * 0.8, vInk.x * 5.0)); if (vInk.y > on || on <= 0.0) discard;
      diffuseColor.a = smoothstep(0.0, 0.25 + w, e + 0.15 * (tooth - 0.5)) * mix(1.0, smoothstep(0.0, 0.62, tooth + 0.42 * press), 0.26 * fine) * press * 0.90; rough = 0.7; }`, { colour: 0x353a48, name: 'lead on paper', tools: `varying vec4 vInk; varying vec2 vAt; uniform float uDrawn[${n}];`, uniforms: { ...st, ...eye } }), was = m.onBeforeCompile;
  m.onBeforeCompile = function (s, q) { was.call(this, s, q); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInk; attribute vec2 aAt; varying vec4 vInk; varying vec2 vAt; uniform vec4 uEye; uniform vec2 uSize;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vInk = aInk; vAt = aAt; { vec2 q = vec2(uSize.x + (aAt.x - ${LEFT}.0) * uSize.y, aAt.y * uSize.y); float t = uEye.y / (uEye.y - q.y); transformed = vec3(q.x * t - uEye.w, 0.0, -(uEye.x + uEye.z * t)); }`); }; m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
  W.before((_, cam) => { const { eye: u, high, off, k, left } = EYE[cam.aspect < 1 ? 'tall' : 'wide']; eye.uEye.value.set(u - u0, high, off, s0); eye.uSize.value.set(left, k); });
  const o = new THREE.Mesh(g, ink(m)); o.name = 'a scribble in the margin'; o.castShadow = false; o.receiveShadow = true; o.renderOrder = 0.08; put(o, u0, s0, 0.02);
  taps.forEach((b, i) => W.onTap(b, () => { const V = st.uDrawn.value, v = V[i]; if (v >= 1) return; tween(0.30, (k) => { V[i] = Math.max(v, 1 - (1 - k) ** 2); }); })); return o;
}
