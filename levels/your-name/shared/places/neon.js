// Names of shops as they stand on the roofs of a Japanese city: each letter a box of painted tin, bent along its strokes, with a pale tube
// before it. Capitals of one thin line, drawn here stroke by stroke, so any made-up name can be written with them.
//
//   const o = neon('SORANE 2', { h: 6.2, face: 0xd8e8ff, side: 0x2b58b4 })      feet at 0, middle at x = 0, back at z = 0; read from +z
//     frame   the colour of the scaffold behind it (none without it)      glow   0 by day; 1 lit, as after dark
import * as THREE from 'three';
import { Kit, craft, mesh, once, METAL, PAINT } from 'models/core.js';

const arc = (x, y, rx, ry, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
// [how wide, its strokes], a height of 1
const L = {
  A: [0.84, [[0, 0], [0.42, 1], [0.84, 0]], [[0.15, 0.34], [0.69, 0.34]]],
  E: [0.56, [[0.56, 1], [0, 1], [0, 0], [0.56, 0]], [[0, 0.52], [0.48, 0.52]]],
  I: [0.0, [[0, 0], [0, 1]]],
  L: [0.54, [[0, 1], [0, 0], [0.54, 0]]],
  M: [0.94, [[0, 0], [0.1, 1], [0.47, 0.18], [0.84, 1], [0.94, 0]]],
  N: [0.72, [[0, 0], [0, 1], [0.72, 0], [0.72, 1]]],
  O: [0.98, arc(0.49, 0.5, 0.49, 0.5, 0, 2, 20)],
  R: [0.62, [[0, 0], [0, 1], [0.3, 1], ...arc(0.3, 0.74, 0.27, 0.26, 0.5, -0.5, 8), [0, 0.48]], [[0.26, 0.48], [0.62, 0]]],
  S: [0.60, [...arc(0.31, 0.75, 0.27, 0.25, 0.12, 1.0, 7), ...arc(0.31, 0.75, 0.27, 0.25, 1.0, 1.42, 3), ...arc(0.29, 0.26, 0.31, 0.26, 0.42, 0, 4), ...arc(0.29, 0.26, 0.31, 0.26, 0, -0.9, 8)]],
  2: [0.62, [...arc(0.3, 0.71, 0.29, 0.29, 0.94, -0.12, 9), [0, 0], [0.62, 0]]],
  ' ': [0.36],
};
const bar = () => once('neon bar', () => new THREE.BoxGeometry(1, 1, 1));
export function neon(text, { h = 6, face = 0xd8e8ff, side = 0x2b58b4, gap = 0.26, frame = null, legs = 0.9, glow = 0, name = text } = {}) {
  const k = new Kit(3), q = new Kit(4), T = [...text], W = T.reduce((w, c) => w + (L[c][0] + gap) * h, -gap * h), lie = (kit, A, B, t, d, z, c, sort) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); kit.add(bar(), c, sort, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z, { sx: l + t * 0.92, sy: t, sz: d, rz: Math.atan2(dy, dx), v: 0 }); };
  let x = -W / 2; for (const c of T) { const [w, ...S] = L[c]; for (const s of S) for (let i = 1; i < s.length; i++) { const A = [x + s[i - 1][0] * h, s[i - 1][1] * h], B = [x + s[i][0] * h, s[i][1] * h]; lie(k, A, B, h * 0.125, 0.62, 0.31, side, METAL); lie(q, A, B, h * 0.062, 0.10, 0.68, face, PAINT); } x += (w + gap) * h; }
  if (frame !== null) { const n = Math.max(2, Math.round(W / (h * 0.7))); for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * W; k.add(bar(), frame, METAL, a, (h - legs) / 2, -0.25, { sx: 0.13, sy: h + legs, sz: 0.13 }); k.add(bar(), frame, METAL, a, h * 0.2, -1.0, { sx: 0.11, sy: h * 1.02, sz: 0.11, rx: 0.5 }); } for (const y of [0.06, 0.5, 0.94]) k.add(bar(), frame, METAL, 0, y * h, -0.12, { sx: W + 0.4, sy: 0.12, sz: 0.12 }); }
  const g = new THREE.Group(), a = craft(k.geo(0)), b = glow ? mesh(q.geo(0), new THREE.MeshBasicMaterial({ color: new THREE.Color(face).multiplyScalar(glow * 1.8) }), 0, 0, 0, false) : craft(q.geo(0)); a.name = b.name = g.name = name; g.add(a, b); g.userData.width = W; return g;
}
