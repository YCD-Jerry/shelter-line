// The first winter in Tokyo: the street along the old moat, in the snow. On the right a low stone wall, dark still water, and on the
// far bank the orange train that goes by all day; one row of houses on the left. Bare cherry trees along the wall, white on
// top. Wide and quiet: he has come back to an ordinary morning, and something is missing from it.
import * as THREE from 'three';
import { Kit, craft, box, mesh, rng, METAL, PAINT as FLAT } from 'models/core.js';
import { makeBareTree, makeFir } from 'models/plants.js';
import { makeStreetLamp, makeVendingMachine } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { midline, corners, ring, PI, TAU } from 'places/land.js';
import { wetMat, ASPHALT, PAVING, towers, train, stripes, birds, umbrella } from 'places/city.js';
import { shop, gable, SHOPS } from 'places/shops.js';
import { crowd } from 'places/folk.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { groundMat } from 'engine/ground.js';
import { band, bar } from './band.js';
import { car } from './bridge.js';

const EDGE = 10.6, WATER = -5.2, SIDE = 11.6;
// the walls of the moat: big fitted stones, no two alike, snow in the joints that lie flat
const STONES = '{ vec2 q = vec2(p.x / 2.1, p.y / 1.25); q.x += 0.5 * mod(floor(q.y), 2.0) + 0.3 * gN(p * 0.6); vec2 f = fract(q), e = min(f, 1.0 - f) * vec2(2.1, 1.25); float id = gH(floor(q)); c *= 0.72 + 0.46 * id; c *= 0.86 + 0.2 * gN(p * 2.3); c = mix(c * 0.42, c, smoothstep(0.03, 0.16, min(e.x, e.y))); rough = 0.95; }';
export const SNOW = (edge, white = 0.09) => `{ float n = gN(p * 0.42) * 0.55 + gN(p * 1.7) * 0.3 + gN(p * 6.0) * 0.15; if (n < ${edge.toFixed(2)}) discard; c = mix(vec3(0.66, 0.75, 0.90), vec3(0.96, 0.98, 1.0), smoothstep(${edge.toFixed(2)}, ${(edge + white).toFixed(2)}, n)); rough = 0.88; }`;

// a bare tree with snow lying on everything that faces up
function whiteTree(seed, height) {
  const g = makeBareTree({ seed, height }); g.traverse(o => { if (!o.isMesh) return; const G = o.geometry = o.geometry.clone(), N = G.attributes.normal, n = N.count, C = new Float32Array(n * 3), W = G.attributes.color; for (let i = 0; i < n; i++) { const w = N.getY(i) > 0.12 ? 1 : 0; for (let k = 0; k < 3; k++) C[i * 3 + k] = w ? [6, 8, 10][k] : W ? W.getComponent(i, k) : 1; } G.setAttribute('color', new THREE.BufferAttribute(C, 3)); }); return g;
}

export function* moat(W, B0, B1, { seed = 14 } = {}) {
  const L = midline(B0, B1, { w: 3, more: 40 }), r = rng(seed), a = B0 - 7, e = B1 + 9, f = (b, q) => L.bank(b, q);
  // ---- the road, a pavement on both sides, the low wall
  band(W, L, a, e + 26, [[-60, 0], [EDGE, 0]], wetMat(ASPHALT, { colour: 0x5c667c, wet: 0.5, name: 'moat road' }), { name: 'street' }); way(W, B0 - 4, B1 + 6, { kind: 'city', y: 0.04 }); yield;
  const slab = wetMat(PAVING, { colour: 0xa4a8b4, wet: 0.3, name: 'moat paving' }), stone = groundMat(STONES, { colour: 0xc6cad6, name: 'moat stone' }), cap = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, roughness: 0.9 }); stone.side = THREE.DoubleSide;
  band(W, L, a, e + 26, [[-60, 0.2], [-8.9, 0.2], [-8.6, 0.16], [-8.6, 0]], slab, { name: 'pavement' }); band(W, L, a, e + 26, [[8.3, 0], [8.3, 0.16], [8.6, 0.2], [EDGE, 0.2]], slab, { name: 'pavement' });
  const grey = new THREE.MeshStandardMaterial({ color: 0x8f97a8, roughness: 0.95 }); band(W, L, a, e + 26, bar(EDGE + 0.35, 0.62, 0.7, 0.9), grey, { name: 'moat wall', solid: true, shadow: true }); band(W, L, a, e + 26, [[EDGE - 0.04, 1.06], [EDGE + 0.1, 1.24], [EDGE + 0.6, 1.24], [EDGE + 0.74, 1.06]], cap, { name: 'snow on the wall' }); yield;
  { const S = []; for (let b = a; b < e; b += 0.6) for (const q of [-7.9, 7.6]) { const m = f(b, q); S.push([m.x, m.z, 0.16, 2.4, m.ry]); } W.add(stripes(S, { op: 0.7, name: 'kerb line' }), 0, 0, { y: 0.02 }); }
  const lie = groundMat(SNOW(0.46), { colour: 0xffffff, name: 'moat snow' }), deep = groundMat(SNOW(0.20, 0.3), { colour: 0xffffff, name: 'deep snow' }); for (const m of [lie, deep]) m.side = THREE.DoubleSide;
  band(W, L, a, e + 26, [[-13, 0.23], [-8.7, 0.23], [-8.5, 0.03], [-5.6, 0.03]], lie, { name: 'snow' }); band(W, L, a, e + 26, [[5.4, 0.03], [8.2, 0.03], [8.5, 0.23], [EDGE, 0.23]], lie, { name: 'snow' });
  // ---- the moat: our wall goes down into it, the water, the far wall, and the white bank over that
  band(W, L, a - 2, e + 30, [[EDGE + 0.7, 0.9], [EDGE + 3.2, WATER]], stone, { name: 'moat side' });
  const c = L.mid((B0 + B1) / 2), water = mesh(new THREE.PlaneGeometry(700, 700).rotateX(-PI / 2), wetMat('{ float n = gN(vec2(p.x * 0.9, p.y * 0.35)); c *= 0.9 + 0.2 * n; rough = 0.06; }', { colour: 0x2c4a5c, wet: 1.0, name: 'moat water' }), 0, 0, 0, false); water.name = 'the moat'; W.add(water, c.x, c.z, { y: WATER });
  band(W, L, a - 2, e + 30, [[50, WATER], [52.4, -1.6]], stone, { name: 'moat side' }); band(W, L, a - 2, e + 30, [[52.3, -1.6], [60, 2.6], [61, 3.0], [72, 3.0], [260, 3.0]], deep, { name: 'far bank' }); band(W, L, a - 2, e + 30, [[52.2, -1.72], [60, 2.48], [72, 2.88], [260, 2.88]], new THREE.MeshStandardMaterial({ color: 0x6f7462, roughness: 1 }), { name: 'far bank' }); yield;
  // the railway along it: masts and the orange train, one after the other, each carriage round the bend by itself
  const rail = new THREE.MeshStandardMaterial({ color: 0x7c8698, roughness: 0.5, metalness: 0.4 }); for (const t of [63.6, 67.6]) for (const s of [-0.7, 0.7]) band(W, L, a, e + 30, [[t + s - 0.12, 3.25], [t + s + 0.12, 3.25]], rail, { name: 'rail' });
  { const k = new Kit(3); for (const s of [-1, 1]) k.add(box(0.4, 8.4, 0.4, 0.03), 0x7f8a9c, METAL, s * 4.6, 4.2, 0); k.add(box(9.6, 0.4, 0.3, 0.03), 0x7f8a9c, METAL, 0, 8, 0); const g = new THREE.Group(), P = []; g.add(craft(k.geo(0))); g.name = 'masts'; for (let b = a; b < e + 30; b += 4) { const m = f(b, 65.6); P.push([m.x, 3, m.z, m.ry]); } W.many(g, P, { shadow: false }); }
  const TR = [[63.6, 1, B0 + 8, 12, 6], [67.6, -1, B0 + 15, 14, 6], [63.6, 1, B0 + 24, 12, 6]].map(([q, s, at, v, n]) => ({ q, s, at, v, cars: Array.from({ length: n }, (_, i) => { const g = train({ cars: 1, band: 0xf0842c }); g.children[g.children.length - 1].visible = !i; g.name = 'train'; g.scale.setScalar(1.35); g.traverse(o => { o.castShadow = false; }); return W.add(g, c.x, c.z, { y: 3.2 }); }) }));
  const run = (b) => { for (const T of TR) T.cars.forEach((g, i) => { const u = T.at + 6 + (T.s * (b - T.at) * T.v - T.s * i * 17 * 1.35) / 6.06; g.visible = u > a && u < e + 28 && Math.abs(b - T.at) < 18; if (!g.visible) return; const m = f(u, T.q); g.position.x = m.x; g.position.z = m.z; g.rotation.y = m.ry + (T.s < 0 ? PI : 0); }); }; run(B0); W.each((b) => { if (b > B0 - 6 && b < B1 + 3) run(b); }); yield;
  // ---- over there: firs and bare trees on the bank, low houses, the city behind, and far off that tower
  { const F = [[], []], B = [[], []]; for (let b = a; b < e + 30; b += 0.55) { const q = f(b + r() * 0.4, 73 + r() * 12), g = r() < 0.38 ? F : B; g[r() < 0.5 ? 0 : 1].push([q.x, 2.8, q.z, r() * TAU, 1.0 + r() * 0.7]); } F.forEach((l, i) => W.many(makeFir({ seed: i + 1, far: true }), l, { shadow: false })); B.forEach((l, i) => W.many(whiteTree(i + 5, 8), l, { shadow: false })); }
  const T = []; for (const [q0, n, lo, hi, w0] of [[92, 30, 7, 18, 12], [124, 26, 14, 34, 14], [176, 26, 20, 60, 17]]) for (let i = 0; i < n; i++) { const b = a - 4 + (e + 60 - a) * (i + r() * 0.6) / n, m = f(Math.min(b, e + 28), q0 + r() * 20), d = Math.max(0, b - e - 28) * 6.06, w = w0 + r() * 8; T.push([m.x + Math.SQRT1_2 * d, m.z + Math.SQRT1_2 * d, w, w * (0.8 + r() * 0.5), lo + (hi - lo) * r() ** 1.7, m.ry, 2.6]); }
  for (let i = 0; i < 44; i++) { const m = f(e, (r() - 0.36) * 250), d = 84 + r() * 240, w = 9 + r() * 12; T.push([m.x + Math.SQRT1_2 * d, m.z + Math.SQRT1_2 * d, w, w, 6 + r() * 22, m.ry]); } towers(W, T, { lit: 0.03, seed, name: 'towers', shadow: false });
  { const m = f(e, 84), d = 190, S = [[20, 0, 54], [16, 54, 15], [12, 69, 11], [8, 80, 9], [4, 89, 6]], x = m.x + Math.SQRT1_2 * d, z = m.z + Math.SQRT1_2 * d; towers(W, [], { list: S.map(([w, y, h], i) => [x, y, z, w, h, w, m.ry, i % 2 ? 0xe9e4da : 0xf3efe6, i * 7 + 3, i === 0 ? 0 : 1]), seed: 2, name: 'the one tower', shadow: false }); const k = new Kit(3); k.add(new THREE.CylinderGeometry(0.14, 0.6, 30, 8), 0xe8ebee, METAL, 0, 110, 0); const o = craft(k.geo(0)); o.castShadow = false; W.add(o, x, z, { ry: m.ry }); } yield;
  // ---- the houses on the left, and more of them behind
  const spots = Array.from({ length: SHOPS }, () => []), ends = []; let k = seed, open = true; for (let b = a - 1; b < e + 5;) { const v = (k = (k * 5 + 3) % 97) % SHOPS, [w, , d] = shop(v).userData.size, step = (w + 0.15) / 6.06, q = f(b + step / 2, -SIDE - 1.6 - d / 2); b += step; if (!W.clear(q.x, q.z, { hw: w / 2, hd: d / 2, H: 14, ry: q.ry - PI / 2 })) { open = true; continue; } const at = [q.x, 0.2, q.z, q.ry - PI / 2]; spots[v].push(at); if (open) ends.push([v, at]); open = false; }
  for (let v = 0; v < SHOPS; v++) W.many(shop(v), spots[v]); for (const [v, at] of ends) W.many(gable(v, -1), [at]);
  { const R = []; for (let i = 0; i < 22; i++) { const m = f(a + (e + 16 - a) * i / 22, -34 - r() * 26), w = 11 + r() * 8; R.push([m.x, m.z, w, w, 16 + r() * 26, m.ry]); } towers(W, R, { lit: 0.03, seed: seed + 1, name: 'towers', shadow: false }); } yield;
  // on the near side nothing may stand tall: a clipped hedge with snow on it, and behind it cars that nobody has moved since last night
  band(W, L, a, e + 20, [[-11.6, 0.2], [-11.5, 1.0], [-11.2, 1.12], [-10.6, 1.12], [-10.3, 1.0], [-10.2, 0.2]], new THREE.MeshStandardMaterial({ color: 0x4c6a4e, roughness: 1 }), { name: 'hedge', shadow: true }); band(W, L, a, e + 20, [[-11.55, 0.98], [-11.3, 1.3], [-10.9, 1.38], [-10.5, 1.3], [-10.25, 0.98]], cap, { name: 'snow on the hedge' });
  { const geo = car(), top = new Kit(2); top.add(box(1.66, 0.2, 2.1, 0.09), 0xf4f8ff, FLAT, 0, 1.74, -0.25); top.add(box(1.7, 0.14, 1.1, 0.06), 0xf4f8ff, FLAT, 0, 1.14, 1.5); const col = [0x4a6ea8, 0xc8503c, 0xe6e8ec, 0x3c4654, 0x8fb0a0], sets = col.map(() => []); for (let b = a, i = 0; b < e + 10; b += 0.9, i++) { if (r() < 0.35) continue; const m = f(b, -18.6); sets[i % 5].push([m.x, 0.02, m.z, m.ry + PI / 2 + (r() - 0.5) * 0.06, 1.05]); } col.forEach((c0, i) => { const g = new THREE.Group(), m = craft(geo); m.material = m.material.clone(); m.material.color.set(c0); g.add(m, craft(top.geo(0))); g.name = 'cars under snow'; W.many(g, sets[i]); }); }
  // ---- along the wall: the white trees, lamps, a bench under snow; people with umbrellas, most of them going the other way
  const kinds = [whiteTree(1, 8.4), whiteTree(2, 9), whiteTree(3, 7.8)], at = [[], [], []]; let n = 0; for (let b = B0 - 3; b < B1 + 8; b += 2.1) { const q = f(b, 9.6); if (W.gap(q.x, q.z) < 2.4 || !W.clear(q.x, q.z, { hw: 1.5, H: 8.4, low: 3 })) continue; at[n++ % 3].push([q.x, 0.2, q.z, r() * TAU, 0.95 + r() * 0.2]); } kinds.forEach((g, i) => W.many(g, at[i]));
  const spot = (b, q, o, turn, solid = [0.6, 0.6]) => { const m = f(b, q); if (W.gap(m.x, m.z) < 1.8 || !W.clear(m.x, m.z, { hw: 0.6, H: 4 })) return null; W.add(o, m.x, m.z, { ry: m.ry + turn, y: 0.2, solid }); return m; };
  for (let b = B0 + 1, i = 0; b < B1 + 5; b += 5.4, i++) { spot(b, 9.5, makeBench({ seed: i + 1 }), -PI / 2, true); spot(b + 1.2, -9.6, makeStreetLamp({ light: false }), 0); if (i % 2) spot(b + 3.4, -11.4, makeVendingMachine({ variant: i, seed: i }), PI / 2, true); }
  const F = [], U = [[], [], [], []]; for (let b = B0 + 1, i = 0; b < B1 + 7; b += 1.3 + r(), i++) { const q = i % 3 === 0 ? 9.2 : -9.8 - r(), m = f(b, q); if (W.gap(m.x, m.z) < 2 || !W.clear(m.x, m.z, { hw: 1.2, H: 3.9 })) continue; F.push([m.x, m.z, m.ry + (r() < 0.6 ? PI : 0), 0, 0.86]); U[i % 4].push([m.x + 0.3, 0.84, m.z + 0.2, r() * TAU, 0.86]); } crowd(W, F, { seed, y: 0.2, wear: 'winter' }); [0xd8574a, 0xe9edf2, 0xe0a83c, 0x4a78b8].forEach((col, i) => { if (!U[i].length) return; const u = umbrella({ colour: col, seed: i + 1 }); u.children[0].scale.set(1, 1, 1); u.rotation.z = 0; W.many(u, U[i]); }); yield;
  // ---- it snows. A tap: a ring in it, a puff of flakes, and now and then the birds go up off the wall
  motes(W, { colour: 0xffffff, seed: 9, size: 0.15, op: 0.95, drift: [1.1, -1.6, 0.4], n: 420, store: 1, add: false }); const air = motes(W, { colour: 0xffffff, seed: 3, size: 0.11, op: 0.85, n: 20, up: 2.4, add: false });
  corners(B0 + 0.4, B1).forEach((q, i) => { if (q.beat < 3.3) return; const o = ring(W, q.x, q.z, { R: 7, colour: 0xe8f2ff, power: 0.7, y: 0.06 }), p = q.ahead(3.2), fly = i % 4 === 2 && birds(W, p.x, p.z, { seed: i + 1, n: 8 }); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.2, q.z, 16); fly?.go?.(); }); });
}
