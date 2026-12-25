// What stands on the edge of the old moat at Yotsuya, for whoever looks up from the platforms down in it: the oval church of brown brick with its slits
// of coloured glass, the bell tower beside it, three blades of concrete that end in a needle with a cross, the white houses of the university behind them,
// the towers along the road to the castle. Everything else is the real quarter from the government's survey (real/yotsuya.js, realcity.js).
//
//   yield* moat(W, L, { right: 70 })        L: the platform's own measures (station.js: lay): at(u, s), RY
//     right    how far off the front of the church stands, metres to the right of the middle      ground   how high the ground is up there (12)
//     lit      how many windows have a light on      air   how much haze lies before the far ones
// A metre is 1.9 here, like the people and the trains. One liberty: the platform lies deeper than ours, and from it one sees more sky; so the houses are a
// third lower than they are, and those of the university stand a little further off. No name is written on anything.
import * as THREE from 'three';
import { Kit, craft, mesh, once, rng, METAL, PAINT as FLAT } from 'models/core.js';
import { Skin, skinMat, sunMap, PLAIN, TILE, PANEL } from './cityskin.js';
import { highrise } from './highrise.js';
import { farConifer } from './conifers.js';
import { sunOf } from './streetside.js';
import { real } from './realcity.js';
import quarter from './real/yotsuya.js';

const { sin, cos, hypot, atan2, PI } = Math, K = 1.9, U0 = -26, S0 = 33;       // a metre here; which metre of the survey lies beside the first beat; where in it the church's front is
const BRICK = 0xb58d6a, BRONZE = 0x35302b, STEEL = 0xe3e8ea, CONCRETE = 0xc9cbc8, WHITE = 0xdddad3;

// the church: an oval wall without windows, twelve pairs of steel strips with coloured glass between them, a dark rim, a ring of glass, a flat dome. x: away from the street (-) or toward it, z: along it
function church(k, f, a, b, H) {
  const n = 48, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 * PI; return [b * sin(t), a * cos(t)]; }), ring = (r, y, h, d, c, kind, o = 0) => { for (let i = 0; i < n; i++) { const [p, q] = [P[i], P[i + 1]].map(([x, z]) => [x * r, z * r]); k.on(atan2((p[0] + q[0]) / (b * b), (p[1] + q[1]) / (a * a)), o, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); k.box(0, y, 0, hypot(q[0] - p[0], q[1] - p[1]) + 0.12, h, d, c, kind, { ao: 0.12 }); } };
  k.dirt = 0.5; ring(1, 0, H, 0.6, BRICK, TILE); ring(1, H - 0.1, 1.0, 1.6, BRONZE, PLAIN, 0.55); ring(1, H - 1.3, 0.35, 0.3, 0x8f6f54, PLAIN, 0.12); ring(0.86, H + 0.7, 1.3, 0.5, 0x46423c, PLAIN); ring(0.88, H + 2.0, 0.4, 1.2, BRONZE, PLAIN, 0.4);
  for (let i = 2; i < n; i += 4) { const [p, q] = [P[i], P[i + 1]]; k.on(atan2((p[0] + q[0]) / (b * b), (p[1] + q[1]) / (a * a)), 0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); k.box(0, 2, 0.06, 1.5, H - 4.4, 0.10, 0x2b2f38, PLAIN, { ao: 0 }); for (const e of [-1, 1]) k.box(e * 0.78, 2, 0.30, 0.34, H - 4.2, 0.36, STEEL, PLAIN, { ao: 0 }); k.box(0, H - 2.4, 0.2, 2.3, 0.6, 0.5, BRONZE, PLAIN, { ao: 0 }); for (let y = 4; y < H - 4; y += 3.2) k.box(0, y, 0.12, 1.2, 1.7, 0.06, [0x35557e, 0x7a4b78, 0x4a7a68, 0x9a7a3a][(i / 4 + y | 0) % 4], PLAIN, { ao: 0 }); }
  k.dirt = 1; const dome = new THREE.LatheGeometry([[0.885, H + 2.3], [0.78, H + 3.1], [0.60, H + 3.9], [0.35, H + 4.5], [0.12, H + 4.8], [0, H + 4.8]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 48).scale(b, 1, a); dome.computeVertexNormals(); f.add(dome, 0x5b6a60, FLAT);
}
// the bell tower: panels of concrete that stand round a stair, each cut off aslant, one of them drawn out into a needle; small triangles let the sound out
const spire = () => once('the needle of the bell tower', () => {
  const k = new Kit(3), slab = (pts, d, ry, x, z, c = CONCRETE) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); k.add(g, c, FLAT, x, 0, z, { ry }); };
  slab([[-2.1, 0], [2.1, 0], [2.1, 27], [-2.1, 21.5]], 0.45, 0, 0, 1.55); slab([[-2.0, 0], [2.0, 0], [2.0, 24], [-2.0, 28.5]], 0.45, PI / 2 + 0.35, 1.95, -0.3, 0xbfc2c0); slab([[-2.0, 0], [2.0, 0], [2.0, 22], [-2.0, 26]], 0.45, -PI / 2 - 0.35, -1.95, -0.3, 0xb7bbba); slab([[-1.0, 0], [1.0, 0], [1.0, 27], [0.35, 43], [0.16, 43], [-1.0, 28]], 0.42, 0.18, 1.6, 0.7, 0xd4d6d3);
  for (const [ry, x, z, c] of [[0, 0, 1.55, 0], [PI / 2 + 0.35, 1.95, -0.3, 1], [-PI / 2 - 0.35, -1.95, -0.3, 1]]) for (let i = 0; i < 4; i++) for (const e of [-0.75, 0.75]) { const t = new THREE.Shape([[-0.42, 0], [0.42, 0], [e > 0 ? 0.42 : -0.42, 1.1]].map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(t, { depth: 0.5, bevelEnabled: false }).translate(e, 13.2 + i * 1.75, -0.25); k.add(g, 0x31363a, FLAT, x, 0, z, { ry }); }
  const bar = (w, h, d, y) => k.add(new THREE.BoxGeometry(w, h, d), 0xeceeed, METAL, 1.86, y, 0.66); bar(0.13, 3.6, 0.13, 44.6); bar(1.25, 0.13, 0.13, 45.3); const o = craft(k.geo(0)); o.scale.setScalar(K * 0.60); const g = new THREE.Group(); g.add(o); g.name = 'the bell tower'; return g;
});

export function* moat(W, L, { right = 70, ground = 12, lit = 0.02, air = 0.4, seed = 5 } = {}) {
  const r = rng(seed), at = (u, s) => L.at((u - U0) * K, right + (s - S0) * K), sun = sunOf(W, W.cur.from + 0.1), put = (o, u, s, ry = 0, y = ground) => { const q = at(u, s); return W.add(o, q.x, q.z, { ry: L.RY + ry, y, solid: false }); };
  // the quarter, but for the station's own houses and those made here. The far side of the moat too: its tower stands over the whole of Yotsuya
  const C = real(W, quarter, { at: (u, s) => at(u / K, s / K) }, { k: K, y: ground, but: [90, 69, 70, 71, 89, 91, 109, 113, 62, 63, 64, 65, 80, 82, 83, 84, 85, 86, 87, 88, 92, 95, 67, 68], keep: (b) => b.s > 20 || b.s < -100, high: 0.66, paint: { 93: 0xc9b29a, 94: 0xbd9c86, 134: 0xd5cfc4, 137: 0x8f9ca6, 143: 0xcfc6b8, 140: 0xb9aa98, 98: 0xd8c8a8, 96: 0xc8ae8c, 108: 0xcac4b8, 112: 0xd6d0c4, 107: 0xb78d72, 164: 0xa9b3ba, 182: 0x9fb0bd }, lit, air, shadow: false, name: 'the quarter over the moat' }); yield;
  const c = at(20, 90), B = [[-34, 172, 20, 62, 50], [2, 158, 34, 28, 42]].map(([u, s, w, d, h]) => ({ ...at(u, s), w: w * K, d: d * K, ry: L.RY, h: h * K + ground })), skin = skinMat(sunMap(B, sun, { x0: c.x - 240, z0: c.z - 240, size: 480, n: 512 }), { night: 0, name: 'over the moat' });
  { const k = new Skin(), f = new Kit(6), g = new THREE.Group(); church(k, f, 22 * K, 19.6 * K, 12 * K); g.name = 'the church of brick'; g.add(k.mesh('the oval wall', skin), craft(f.geo(0))); put(g, 41.6, 54.7); put(spire(), 13, 74, PI / 2 - 0.35); } yield;
  // the two white houses of the university: a grid of small windows; under the roof of the higher one a row of tall black panes, under that of the other a row of slots
  { const k = new Skin(), T = highrise(k, { w: 62 * K, d: 20 * K, n: 11, kind: 'stone', fh: 3.6 * K, g: 5 * K, bay: 5.0, pier: [2.5, 0.34], sill: [3.7, 0.34], head: 1.0, deep: 0.34, ledge: 0, corner: 3.4, col: WHITE, trim: 0xd9d6cf, tint: 0x66788a, edge: 0xecebe6, plants: [], seed: 3, share: 1, crown: 1 }); for (const [ry, o, w] of [[0, T.d / 2, T.w], [PI / 2, T.w / 2, T.d], [-PI / 2, T.w / 2, T.d]]) { k.on(ry, o); k.box(0, T.H - 0.6, 0.1, w, 11.6, 1.2, WHITE, PANEL, { ao: 0.1 }); const n = Math.round(w / 8.4); for (let i = 0; i < n; i++) k.box((i - (n - 1) / 2) * (w - 4) / n, T.H + 0.7, 0.16, (w - 4) / n - 2.2, 8.8, 0.08, 0x191d24, PLAIN, { ao: 0 }); } const o = k.mesh('the white house', skin); put(o, -34, 172, PI / 2); } yield;
  { const k = new Skin(), T = highrise(k, { w: 28 * K, d: 34 * K, n: 10, kind: 'stone', fh: 3.7 * K, g: 4 * K, bay: 5.6, pier: [3.1, 0.3], sill: [4.3, 0.3], head: 0.9, deep: 0.3, ledge: 0, corner: 9.0, col: 0xd8d5ce, trim: 0xcac7c0, tint: 0x61727f, edge: 0xe8e6e1, plants: [], seed: 8, share: 1, crown: 1 }); k.on(0, T.d / 2); k.box(0, T.H - 0.6, 0.1, T.w, 6.4, 1.2, 0xd8d5ce, PANEL, { ao: 0.1 }); for (let i = 0; i < 13; i++) k.box((i - 6) * 3.1, T.H + 1.6, 0.16, 1.1, 3.0, 0.08, 0x3a4048, PLAIN, { ao: 0 }); put(k.mesh('the narrow white house', skin), 2, 158, PI / 2); const q = new Skin(); highrise(q, { w: 50 * K, d: 26 * K, n: 3, kind: 'bands', fh: 3.8 * K, g: 4 * K, col: 0xcfccc4, trim: 0xdedbd3, tint: 0xb8c4ce, edge: 0xe6e3dc, plants: [], seed: 9, crown: 1 }); put(q.mesh('the low house by the church', skin), 2, 104, PI / 2); } yield;
  // along the edge: black pines, and beside the church two tall dark conifers
  { const T = [[], []], D = [[], []], y = ground - 0.3; for (let u = -70; u < 210; u += 7 + r() * 9) { const s = 21 + r() * 7, q = at(u, s); T[r() < 0.5 ? 0 : 1].push([q.x, y, q.z, 0, 0.7 + r() * 0.45]); } for (const [u, s, k] of [[14, 33, 0.72], [10, 38, 0.6], [69, 36, 0.76], [74, 33, 0.6], [-30, 26, 0.6]]) { const q = at(u, s); D[u % 2 ? 1 : 0].push([q.x, y, q.z, 0, k]); } T.forEach((l, i) => W.many(farConifer('matsu', i, 13, { colour: 0x3a6334 }), l, { shadow: false })); D.forEach((l, i) => W.many(farConifer('sugi', i, 30, { close: 0.35, colour: 0x2f5c3e }), l, { shadow: false })); }
  return C;
}
