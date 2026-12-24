// One flight, no cut: from his balcony in Tokyo out over the railing, through between the twin towers, over green ridges, over the
// round lake, down to the old house on the hill where she is. The way hangs in the air and goes on as always; what flies is the
// land: it stands in one group that slides toward us, slowly first, then fast, and comes to rest at the house.
import * as THREE from 'three';
import { Kit, craft, mesh, box, tube, once, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { water } from 'engine/skies.js';
import { sheet, corners, ring, midline, posAt, wave, rng, smooth, lerp, PI, TAU, S2 } from 'places/land.js';
import { towers } from 'places/city.js';
import { farTree, farFir, ranges } from 'places/far.js';
import { homestead } from 'places/homes.js';
import { mitsuha } from 'places/duo.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { cityBelow, crisp } from './p_city.js';
import { steppedRoof, balcony } from './p_roof.js';
import { land, loc, CITY, END, LOW, YARD } from './p_land.js';
import { stand } from 'places/stand.js';

const TWIN = 330;        // metres along the flight
// a bicycle leaned at the railing: two wheels, a blue frame, a basket
export const bicycle = () => once('bicycle', () => { const k = new Kit(3), B = 0x2f6f9c, D = 0x23272e, R = 0.34, w = [[-0.55, R], [0.55, R]]; for (const [x, y] of w) { k.add(new THREE.TorusGeometry(R, 0.022, 6, 28), D, FLAT, x, y, 0); for (let i = 0; i < 9; i++) k.add(box(0.008, R * 2, 0.008, 0.001), 0xc8ced4, METAL, x, y, 0, { rz: i / 9 * PI }); k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8).rotateX(PI / 2), D, METAL, x, y, 0); }
  for (const p of [[[-0.55, R, 0], [-0.10, 0.30, 0], [0.36, 0.78, 0], [-0.22, 0.80, 0], [-0.55, R, 0]], [[-0.10, 0.30, 0], [-0.25, 0.92, 0]], [[0.55, R, 0], [0.40, 0.80, 0], [0.36, 0.98, 0]]]) for (let i = 1; i < p.length; i++) k.add(tube([p[i - 1], p[i]], 0.02, 2, 7), B, METAL); k.add(tube([[0.20, 1.0, -0.26], [0.36, 1.0, -0.2], [0.40, 1.0, 0], [0.36, 1.0, 0.2], [0.20, 1.0, 0.26]], 0.016, 14, 6), 0xd0d6dc, METAL); k.add(box(0.26, 0.07, 0.15, 0.03), D, FLAT, -0.27, 0.95, 0); k.add(box(0.30, 0.22, 0.28, 0.02), 0x6a7480, METAL, 0.62, 0.86, 0); const o = craft(k.geo(0)); o.name = 'bicycle'; return o; });

// a smooth way through points [beat, metres], never back
const through = (P) => { const n = P.length, h = (i) => P[i + 1][0] - P[i][0], k = (i) => (P[i + 1][1] - P[i][1]) / h(i), M = P.map((_, i) => i && i < n - 1 ? 2 / (1 / k(i - 1) + 1 / k(i)) : 0); return (b) => { if (b <= P[0][0]) return P[0][1]; if (b >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (b > P[i + 1][0]) i++; const t = (b - P[i][0]) / h(i), u = 1 - t; return P[i][1] * (1 + 2 * t) * u * u + P[i + 1][1] * t * t * (3 - 2 * t) + h(i) * (M[i] * t * u * u - M[i + 1] * t * t * u); }; };

export function* flight(W, B0, B1) {
  const L = midline(B0, B1, { w: 5 }), OUT = 133.4, GO = 133.0, ARR = 143.1, m0 = L.mid(B0), r = rng(77);
  const D = [S2, S2], N = [-S2, S2];
  // the land's own group; add and many put into it instead of into the world
  const G = new THREE.Group(); G.name = 'the land'; W.add(G, 0, 0); const LAND = new Proxy(W, { get: (o, k) => k === 'add' ? (q, x = 0, z = 0, { y = 0, ry = 0 } = {}) => { W.add(q, x, z, { y, ry }); G.add(q); return q; } : k === 'many' ? (...a) => { const l = W.many(...a); for (const q of l) G.add(q); return l; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
  // how far it has flown at beat b, and how high the land lies under the way then
  const glide = through([[GO, 0], [134.6, 110], [135.9, 300], [136.7, 470], [137.3, 640], [138.2, 960], [139.0, 1240], [139.8, 1440], [140.7, 1640], [141.4, 1800], [142.0, 1872], [142.5, 1887], [ARR, END]]);
  W.each((b) => { const c = Math.max(B0 - 6, Math.min(b, B1 + 4)), m = L.mid(c), a = (m.x - m0.x) * D[0] + (m.z - m0.z) * D[1], v = (m.x - m0.x) * N[0] + (m.z - m0.z) * N[1], s = glide(c), q = loc(a - s, v * smooth((c - OUT) / 5)); G.position.set(m0.x + q[0], 0, m0.z + q[1]); G.visible = b > B0 - 5 && b < B1 + 3; });
  // ---- the balcony: his roof by day, a railing of brown iron, a bicycle, pots
  const out = (x, z) => W.gap(x, z) < 2.3; yield* balcony(W, B0 - 1, OUT, { open: out }); { const p = W.side(132.2, 4.4, -6.2), o = bicycle().clone(); o.scale.setScalar(2.1); W.add(o, p.x, p.z, { ry: -0.6 }); }
  way(W, B0 - 1, B1 + 2, { kind: 'light', line: 0xffffff, glow: 0.7, half: 0.85 }); yield;
  // ---- Tokyo, and in it the two towers on one foot
  yield* cityBelow(LAND, { x: 0, z: 0 }, { yaw: PI / 4, down: -LOW, seed: 14, wide: 620, spread: 1.15, near: 50, clusters: [[-0.36, 400, 8], [0.38, 420, 9], [-0.62, 380, 6], [0.7, 380, 6]], iron: [0.52, 330], hole: (x, z) => { const u = x * D[0] + z * D[1], v = x * N[0] + z * N[1]; return u > CITY - 40 || (Math.abs(u - TWIN) < 46 && Math.abs(v) < 70); } });
  { const own = [], put = (u, v, y, w, h, d, i) => { const [x, z] = loc(u, v); own.push([x, LOW + y, z, w, h, d, PI / 4, i % 2 ? 0x8f9db4 : 0xa8b4c8, i * 5 + 3, i ? 1 : 0]); }; put(TWIN, 0, 0, 92, 56, 40, 1); for (const s of [-1, 1]) { put(TWIN, s * 29, 56, 32, 62, 34, 2); for (const e of [-1, 1]) for (const f of [-1, 1]) put(TWIN + f * 8, s * 29 + e * 8.5, 118, 11, 13, 11, 3); put(TWIN, s * 29, 118, 14, 9, 14, 4); }
    const im = crisp(towers(LAND, [], { list: own, lit: 0.04, seed: 4, shadow: false, name: 'the two towers' }), 0.3); im.name = 'the two towers'; } yield;
  // ---- the land (p_land.js): what lies behind us is not drawn any more
  const PAST = []; yield* land(LAND, { goes: (l, u) => PAST.push([u, l]) }); W.each((b) => { const s = glide(b); for (const [u, l] of PAST) for (const q of l) q.visible = u > s - 40; });
  // she, at the end of it, as he stood at its beginning: near us, turned round
  { const c = 142.5, m = L.mid(c), a = (m.x - m0.x) * D[0] + (m.z - m0.z) * D[1], v = (m.x - m0.x) * N[0] + (m.z - m0.z) * N[1], q = loc(a - glide(c), v * smooth((c - OUT) / 5)), here = new Proxy(LAND, { get: (o, k) => k === 'add' ? (p, x, z, t) => o.add(p, x - m0.x - q[0], z - m0.z - q[1], t) : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
    const she = stand(here, mitsuha({ look: 'uniform', pose: 'turn' }), { b: c, x: 0.24, head: 0.24, foot: 1.0, face: 'here', y: YARD }); W.each((b) => { she.visible = b > 141; }); } yield;
  ranges(W, L.mid(140).x, L.mid(140).z, -50, 134.6, [[1250, 120, 0.42, 2], [1400, 180, 0.28, 5], [1550, 240, 0.18, 9]], B1); yield;
  // ---- the answers: rings on the way, bright strokes of wind that shoot past
  const air = motes(W, { colour: 0xffffff, seed: 2, size: 0.10, op: 0.9, drift: [-2.4, 0.1, -2.4], n: 150 }); for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 6.5, colour: 0xffffff, power: 0.8 }), p = q.ahead(3); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.6, p.z, 18); }); }
  yield;
}
