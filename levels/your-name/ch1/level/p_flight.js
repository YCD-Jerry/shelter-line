// One flight, no cut: from the roof of his house in Tokyo out through the gate in its railing, through between the twin towers, over green ridges, over the
// round lake, down to the old house on the hill where she is. The way hangs in the air and goes on as always; what flies is the
// land: it stands in one group that slides toward us, slowly first, then fast, and comes to rest at the house.
import * as THREE from 'three';
import { Kit, craft, mesh, box, tube, once, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { water } from 'engine/skies.js';
import { sheet, corners, ring, midline, posAt, wave, rng, smooth, lerp, PI, TAU, S2 } from 'places/land.js';
import { farTree, farFir } from 'places/far.js';
import { homestead } from 'places/homes.js';
import { mitsuha } from 'places/duo.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { cityFlown } from './p_city.js';
import { rooftop } from 'places/rooftop.js';
import { land, loc, uv, height, trod, CITY, END, LOW, YARD, LAKE, LR, KV } from './p_land.js';
import { sow } from 'models/meadow.js';
import { highlands } from 'places/highlands.js';
import { horizon } from 'places/horizon.js';
import { stand } from 'places/stand.js';

// a bicycle leaned at the railing: two wheels, a blue frame, a basket
export const bicycle = () => once('bicycle', () => { const k = new Kit(3), B = 0x2f6f9c, D = 0x23272e, R = 0.34, w = [[-0.55, R], [0.55, R]]; for (const [x, y] of w) { k.add(new THREE.TorusGeometry(R, 0.022, 6, 28), D, FLAT, x, y, 0); for (let i = 0; i < 9; i++) k.add(box(0.008, R * 2, 0.008, 0.001), 0xc8ced4, METAL, x, y, 0, { rz: i / 9 * PI }); k.add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8).rotateX(PI / 2), D, METAL, x, y, 0); }
  for (const p of [[[-0.55, R, 0], [-0.10, 0.30, 0], [0.36, 0.78, 0], [-0.22, 0.80, 0], [-0.55, R, 0]], [[-0.10, 0.30, 0], [-0.25, 0.92, 0]], [[0.55, R, 0], [0.40, 0.80, 0], [0.36, 0.98, 0]]]) for (let i = 1; i < p.length; i++) k.add(tube([p[i - 1], p[i]], 0.02, 2, 7), B, METAL); k.add(tube([[0.20, 1.0, -0.26], [0.36, 1.0, -0.2], [0.40, 1.0, 0], [0.36, 1.0, 0.2], [0.20, 1.0, 0.26]], 0.016, 14, 6), 0xd0d6dc, METAL); k.add(box(0.26, 0.07, 0.15, 0.03), D, FLAT, -0.27, 0.95, 0); k.add(box(0.30, 0.22, 0.28, 0.02), 0x6a7480, METAL, 0.62, 0.86, 0); const o = craft(k.geo(0)); o.name = 'bicycle'; return o; });

// a smooth way through points [beat, metres], never back
const through = (P) => { const n = P.length, h = (i) => P[i + 1][0] - P[i][0], k = (i) => (P[i + 1][1] - P[i][1]) / h(i), M = P.map((_, i) => i && i < n - 1 ? 2 / (1 / k(i - 1) + 1 / k(i)) : 0); return (b) => { if (b <= P[0][0]) return P[0][1]; if (b >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (b > P[i + 1][0]) i++; const t = (b - P[i][0]) / h(i), u = 1 - t; return P[i][1] * (1 + 2 * t) * u * u + P[i + 1][1] * t * t * (3 - 2 * t) + h(i) * (M[i] * t * u * u - M[i + 1] * t * t * u); }; };

// who(W): puts him who stays behind on the roof
export function* flight(W, B0, B1, { who = null } = {}) {
  const L = midline(B0, B1, { w: 5 }), OUT = 133.4, GO = 133.0, ARR = 143.1, m0 = L.mid(B0), r = rng(77);
  const D = [S2, S2], N = [-S2, S2];
  // a world whose add and many put into a group that moves
  const riding = (g) => new Proxy(W, { get: (o, k) => k === 'add' ? (q, x = 0, z = 0, { y = 0, ry = 0 } = {}) => { W.add(q, x, z, { y, ry }); g.add(q); return q; } : k === 'many' ? (...a) => { const l = W.many(...a); for (const q of l) g.add(q); return l; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
  const G = new THREE.Group(); G.name = 'the land'; W.add(G, 0, 0); const LAND = riding(G);
  // how far it has flown at beat b, and how high the land lies under the way then
  const glide = through([[GO, 0], [134.5, 70], [135.3, 230], [136.0, 500], [136.7, 830], [137.5, 1180], [138.3, 1460], [139.1, 1660], [139.9, 1800], [140.7, 1866], [141.6, 1887], [ARR, END]]);
  W.each((b) => { const c = Math.max(B0 - 6, Math.min(b, B1 + 4)), m = L.mid(c), a = (m.x - m0.x) * D[0] + (m.z - m0.z) * D[1], v = (m.x - m0.x) * N[0] + (m.z - m0.z) * N[1], s = glide(c), q = loc(a - s, v * smooth((c - OUT) / 5)); G.position.set(m0.x + q[0], 0, m0.z + q[1]); G.visible = b > B0 - 5 && b < B1 + 3; });
  // ---- the roof of the house he lives in: sheets hang there to dry, the railing has a gate where the way goes out over the town; a bicycle leans beside it.
  // Once the line has left it, the house goes back with the town it stands in
  const HOME = new THREE.Group(), AT = riding(HOME), gone = through([[134.2, 0], [134.6, 14], [135.1, 120], [135.7, 380]]); HOME.name = 'his house'; W.add(HOME, 0, 0); W.each((b) => { const s = gone(b); HOME.position.set(-D[0] * s, 0, -D[1] * s); HOME.visible = b > B0 - 5 && b < 135.7; });
  if (who) who(AT); const roof = yield* rooftop(AT, B0, OUT, { half: 12, wet: 0, lit: 0, seed: 5, hut: 0, wash: -1, flats: { gate: [-0.95, 5.85] }, colour: 0x9ec2b3, after: 4.25, name: 'his roof' }); { const p = roof.at(17.3, -4.2), o = bicycle().clone(); o.scale.setScalar(1.52); AT.add(o, p.x, p.z, { ry: PI / 4 + 0.06 }); } for (const c of corners(B0, OUT)) W.onTap(c.beat, roof.gust);
  way(W, B0 - 1, B1 + 2, { kind: 'light', line: 0xffffff, glow: 0.7, half: 0.85 }); yield;
  // ---- Tokyo as it really lies, from Tokyo Tower to the city hall, and in between the city hall's two towers
  const PAST = yield* cityFlown(LAND, G, { loc, low: LOW, end: CITY - 10 }); yield;
  // ---- the land (p_land.js): what lies behind us is not drawn any more
  const hl = yield* highlands(W, { from: CITY, to: 1300, low: LOW, sun: [-10.9, 18.5, -30], join: { h: height, long: 30, lake: { u: LAKE, v: KV, r: LR + 16, y: LOW + 8.5 } }, air: { clear: 110, reach: 430, most: 0.84 } }); LAND.add(hl.group, 0, 0, { ry: -PI / 4 }); PAST.push([1340, [hl.group]]);
  W.each((b) => { hl.air.hlAir.value.y = lerp(430, 860, smooth((b - 133.8) / 1.6)); });       // (seen from the roof they are the palest thing of all; in the air we have them close by)
  yield* land(LAND, { goes: (l, u) => PAST.push([u, l]), hills: hl }); W.each((b) => { const s = glide(b); G.visible = b > B0 - 5 && b < B1 + 1; for (const [u, l] of PAST) for (const q of l) q.visible = u > s - 40; });
  // she, at the end of it, as he stood at its beginning: near us, turned round
  { const c = 142.5, m = L.mid(c), a = (m.x - m0.x) * D[0] + (m.z - m0.z) * D[1], v = (m.x - m0.x) * N[0] + (m.z - m0.z) * N[1], q = loc(a - glide(c), v * smooth((c - OUT) / 5)), here = new Proxy(LAND, { get: (o, k) => k === 'add' ? (p, x, z, t) => o.add(p, x - m0.x - q[0], z - m0.z - q[1], t) : typeof o[k] === 'function' ? o[k].bind(o) : o[k] });
    const she = stand(here, mitsuha({ look: 'uniform', pose: 'turn' }), { b: c, x: 0.24, head: 0.24, foot: 1.0, face: 'here', y: YARD }); W.each((b) => { she.visible = b > 141; }); yield;
    // the yard's grass, on both sides of the trodden earth
    const X = m0.x + q[0], Z = m0.z + q[1], from = loc(END + 14, 12), S = 46, lot = new Proxy(W, { get: (o, k) => k === 'add' ? (p) => { LAND.add(p, -X, -Z, { y: YARD }); return p; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k] }), A = new THREE.Color(0.17, 0.37, 0.07), B = new THREE.Color(0.32, 0.50, 0.11);
    const lawn = sow(lot, { x0: X + from[0] - S, z0: Z + from[1] - S, w: 2 * S, d: 2 * S, S: 1.5, reach: 120, seed: 21, name: 'the yard grass', kinds: ['turf', 'low'], flowers: { himejoon: 0.18, clover: 0.2 }, tone: (x, z, c) => c.copy(A).lerp(B, wave(x, z, 0.21, 3)), keep: (x, z) => { const [u, v] = uv(x - X, z - Z), e = trod(u, v); return u < END - 13 || u > END + 48 || v > 68 || e < 0.6 ? 0 : e < 4 ? 1 : 2; } }); W.each((b) => { for (const o of lawn) o.visible = b > 139 && b < 145; }); } yield;
  horizon(W, L.mid(140).x, L.mid(140).z, 12, 134.6, B1); yield;
  // ---- the answers: rings on the way, bright strokes of wind that shoot past
  const air = motes(W, { colour: 0xffffff, seed: 2, size: 0.10, op: 0.9, drift: [-2.4, 0.1, -2.4], n: 150 }); for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 6.5, colour: 0xffffff, power: 0.8 }), p = q.ahead(3); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.6, p.z, 18); }); }
  yield;
}
