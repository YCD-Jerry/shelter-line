// What a real street of Tokyo stands on, and what stands along it, for every place in the city: tar, two kinds of paving and worn
// paint; houses in a row, each of its own making; cars that wait or are parked; the sun of the place.
//
//   sunOf(W)                                       the sun of the place being built (its first key in the level): for sunMap
//   eyeAt(W, x, z)                                 how near the camera ever comes: keep trees 18 m off
//   ROAD, BRICK, SLABS                             paints for lay(...)
//   const lay = ground({ sm, wet })                lay(ROAD, { colour, name }): dry it takes the houses' shade, wet it mirrors (wet 0..1)
//   paint(list, worn(sm))                          stripes and lines on the road; list: [x, z, width, length, turn]; worn(sm, pools.lit(k)): with the lamps' light on them (crossroads.js)
//   house(i, { big, night })                       house number i of a row: { k, w, d, H }, k a Skin
//   row(from, to, place, { count, big, night, flush })    houses side by side from `from` to `to`; place(d, half depth) => [u, s, turn]. The last one reaches a little over `to`; flush: it ends there (at a corner: or it stands on the side road), and the row begins that much earlier
//   zelkovas(W, list, { seed, leaves })            street trees, list: [x, y, z, turn, scale]; back come the meshes
//   const drinks = machines(W, lit)                drinks(): two machines side by side that sell them; lit { value } 0..1: the light in their windows, after dark
//   parked(W, F, skin, { up, seen, night, route })  => stand(u, s, turn, i, big): a car, or nothing where the route needs the room. night: 0..1, lights in the bus; route: [its number, where it goes]
import * as THREE from 'three';
import { mesh, once, canvasTex } from 'models/core.js';
import { broad } from 'models/broad.js';
import { likeness } from 'models/leaves.js';
import { groundMat } from '../engine/ground.js';
import { damp } from './damp.js';
import { cityBus } from './citybus.js';
import { Skin, shaded, WIDE, TALL } from './cityskin.js';
import { tenants, FH, G0 } from './blocks.js';
import { car, lorry, vending, SELLS } from './streetkit.js';
import { LIT } from './crossroads.js';

export const sunOf = (W, b = -1e9) => { const K = W.cur.keys, k = K.filter((q) => q[0] <= b).pop() || K[0]; return k[1].sun; };
// how near the camera ever comes to (x, z), wide or upright; ask W.clear about the spot first. For crowns, which are soft and large: a leaf 5 m from the lens fills the picture
export const eyeAt = (W, x, z) => { let d = 1e9; for (const c of W.cams?.values() || []) d = Math.min(d, Math.hypot(c.p[0] - x, c.p[2] - z)); return d; };
export const ground = ({ sm, wet = 0, dry = 0 }) => (p, o) => { const m = groundMat(p, { colour: o.colour, name: o.name }), g = sm ? shaded(m, sm) : m; return wet > 0.05 ? damp(g, { value: o.wet ?? wet }, { dry }) : g; };

// ---------------------------------------------------------------- the ground: tar of three ages, sewn up where somebody dug, cracked, polished by wheels
export const ROAD = `{ float g1 = gN(p * 6.0), g2 = gN(p * 17.0), g3 = gN(p * 41.0), big = gN(p * 0.09) * 0.6 + gN(p * 0.31 + 4.0) * 0.4; c *= 0.84 + 0.22 * big; c *= 1.0 + (0.07 * (g1 - 0.5) + 0.12 * (g2 - 0.5) + 0.22 * (g3 - 0.5)) * fine;
  vec2 q = vec2(dot(p, vec2(0.7071)), dot(p, vec2(-0.7071, 0.7071))) / vec2(19.0, 11.0), id = floor(q), f = fract(q); float h = gH(id), k = gH(id + 31.0); vec2 lo = vec2(0.12 + 0.3 * h, 0.15 + 0.3 * k), hi = lo + vec2(0.25 + 0.4 * k, 0.16 + 0.3 * h), a = (f - lo) * vec2(19.0, 11.0), b = (hi - f) * vec2(19.0, 11.0); float in_ = min(min(a.x, b.x), min(a.y, b.y)), on = step(0.55, gH(id + 7.0)); c *= 1.0 - on * smoothstep(-0.02, 0.05, in_) * (k > 0.4 ? 0.13 : -0.07); c *= 1.0 - 0.26 * on * gLine(abs(in_ + 0.05 * (gN(p * 3.0) - 0.5)), 0.09) * (0.4 + 0.6 * fine);
  float cr = abs(gN(p * 0.30 + 0.5 * gN(p * 1.3)) - 0.5) * 2.0; c *= 1.0 - 0.28 * gLine(cr, 0.007) * smoothstep(0.52, 0.66, gN(p * 0.07 + 12.0)) * fine; float oil = smoothstep(0.62, 0.86, gN(p * 0.30 + 40.0) * 0.7 + gN(p * 1.4) * 0.3); c *= 1.0 - 0.16 * oil; rough = 0.84 - 0.20 * oil; }`;
// small bricks in three clays, laid crosswise, with darker rows, mended here and there; gum, and wet marks along the wall
export const BRICK = `{ vec2 q0 = vec2(dot(p, vec2(0.7071)), dot(p, vec2(-0.7071, 0.7071))), q = q0 / vec2(1.05, 0.52); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q), e = min(f, 1.0 - f) * vec2(1.05, 0.52); float h = gH(id); vec3 clay = h < 0.34 ? vec3(0.98, 0.80, 0.70) : h < 0.70 ? vec3(0.92, 0.88, 0.84) : vec3(0.80, 0.74, 0.74); clay = mix(clay, vec3(0.60, 0.52, 0.52), step(0.5, step(mod(floor(q0.x / 4.2), 1.0), 0.0) * step(0.875, fract(q0.x / 8.4))));
  c *= mix(vec3(0.89, 0.81, 0.76), clay, 0.35 + 0.65 * fine) * (0.90 + 0.18 * gN(p * 0.6)) * (1.0 + 0.16 * (gN(p * 13.0) - 0.5) * fine); c *= 1.0 - 0.34 * gLine(min(e.x, e.y), 0.035) * fine; vec2 g = p * 1.7, gi = floor(g); float gum = 1.0 - smoothstep(0.05, 0.08, length(fract(g) - 0.25 - 0.5 * vec2(gH(gi), gH(gi + 5.0)))); c *= 1.0 - 0.42 * gum * step(0.72, gH(gi + 11.0)) * fine; c *= 1.0 - 0.26 * smoothstep(0.58, 0.82, gN(p * 0.33 + 23.0)); rough = 0.8; }`;
// white paint on it, driven thin: the tar shows through where the wheels go, in crumbs
export const worn = (sun, lit = null) => { const m = shaded(groundMat(`{ float w = gN(p * 2.3) * 0.45 + gN(p * 7.7) * 0.35 + gN(p * 23.0) * 0.20 * fine; float lane = smoothstep(0.35, 0.7, gN(p * 0.17 + 5.0)); c *= 0.90 + 0.13 * gN(p * 1.1); wearA = 0.93 * (1.0 - 0.75 * (1.0 - smoothstep(0.14 + 0.15 * lane, 0.34 + 0.15 * lane, w))); }` + (lit ? LIT : ''), { colour: 0xf2f1ea, name: 'wornpaint' + (lit ? ' lit' : ''), ...lit }), sun), was = m.onBeforeCompile; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('void main() {', 'float wearA = 1.0;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a *= wearA;\n#include <opaque_fragment>'); }; return m; };
export const paint = (list, m) => { const P = [], I = []; for (const [x, z, w, d, t = 0] of list) { const b = P.length / 3, c = Math.cos(t), s = Math.sin(t); for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) P.push(x + c * u + s * v, 0, z - s * u + c * v); I.push(b, b + 2, b + 1, b, b + 3, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'road paint'; return o; };

// figures painted on the road, for one who comes along it: figures('30', (x, z) => at(u + z, s + x), worn(sm)): x to the right, z ahead, 5 m long, their middle at 0
const RUN = (cx, cz, rx, rz, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; }), FIGURE = { 3: [[...RUN(0, 1.18, 0.86, 1.06, 2.5, -1.35, 14), [-0.28, 0.12]], [[-0.28, 0.12], ...RUN(0, -1.12, 0.98, 1.20, 1.35, -2.5, 16)]], 0: [RUN(0, 0, 0.92, 2.28, 0, 2 * Math.PI, 30)] };
export const figures = (text, at, m, { wide = 0.44 } = {}) => { const P = [], I = []; [...text].forEach((c, j) => { const x0 = (j - (text.length - 1) / 2) * 2.75; for (const L of FIGURE[c]) { const b = P.length / 3, n = L.length - 1, shut = Math.hypot(L[0][0] - L[n][0], L[0][1] - L[n][1]) < 1e-3; L.forEach(([x, z], i) => { const p = L[i ? i - 1 : shut ? n - 1 : 0], q = L[i < n ? i + 1 : shut ? 1 : n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l; for (const e of [-0.5, 0.5]) { const w = at(x0 + x + nx * wide * e, z + nz * wide * e * 1.25); P.push(w.x, 0, w.z); } if (i) { const k = b + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'road paint'; return o; };

// large pale slabs, a dark joint, a row of small ones now and then
export const SLABS = `{ vec2 q0 = vec2(dot(p, vec2(0.7071)), dot(p, vec2(-0.7071, 0.7071))), q = q0 / vec2(2.4, 1.2); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q), e = min(f, 1.0 - f) * vec2(2.4, 1.2); float h = gH(id); c *= (0.86 + 0.18 * h) * (0.90 + 0.18 * gN(p * 0.5)) * (1.0 + 0.12 * (gN(p * 15.0) - 0.5) * fine); c *= mix(vec3(1.0), vec3(0.78, 0.74, 0.76), step(0.86, fract(q0.y / 9.6))); c *= 1.0 - 0.36 * gLine(min(e.x, e.y), 0.035) * fine; vec2 g = p * 1.7, gi = floor(g); float gum = 1.0 - smoothstep(0.05, 0.08, length(fract(g) - 0.25 - 0.5 * vec2(gH(gi), gH(gi + 5.0)))); c *= 1.0 - 0.35 * gum * step(0.76, gH(gi + 11.0)) * fine; c *= 1.0 - 0.24 * smoothstep(0.58, 0.82, gN(p * 0.33 + 23.0)); rough = 0.8; }`;

// ---------------------------------------------------------------- houses in a row
const KIND = ['piers', 'grid', 'ribbon', 'curtain', 'grid', 'piers'], WALL = [0xd8cdb8, 0x9a5f48, 0xc9cfd2, 0x8f9ca4, 0xe6dfd0, 0x6f6660, 0xb9a98e, 0xdadedf];
const plan = (i, { big = false, tall = 0 } = {}) => ({ w: [12.5, 15, 11, 17, 13.5, 14, 12, 16][i % 8], d: 14 + i % 3, n: (big ? 6 + i % 4 : 4 + (i * 5) % 5) + tall });
export function house(i, { night = 0, snug, ...o } = {}) {
  const k = new Skin(), { w, d, n } = plan(i, o);
  return { k, w, d, H: tenants(k, { w, d, n, snug, seed: i + 2, kind: KIND[i % 6], col: WALL[i % 8], side: i % 2 ? 1 : -1, board: i % 3, cloth: i % 3 === 1 ? [0xb8322a, 0x23507e, 0x2d7a50][i % 9 % 3] : null, top: i % 3 === 0 ? { w: w - 1.5, h: (w - 1.5) * 0.5625, pic: WIDE(i), legs: 2 } : null, cover: i % 4 === 2 ? [[0, G0 + FH * 1.2, w * 0.62, w * 0.62 * 1.75 * 0.8, TALL(i)]] : null, pw: 0.18 + 0.62 * night }) };
}
export function* row(from, to, place, { count, flush = false, ...o }) {
  const N = [], L = []; let d = from; while (d < to) { const i = count.n++, q = plan(i, o); N.push({ ...q, i, from: d, high: G0 + q.n * FH }); d += q.w + 0.3; } const back = flush ? d - 0.3 - to : 0;
  for (const [j, q] of N.entries()) {      // (they stand wall to wall: each is told how high its two neighbours are. Is the next one toward its +x or its -x?)
    const x = q.from - back + q.w / 2, [u, s, ry] = place(x, q.d / 2), [u1, s1] = place(x + 1, q.d / 2), on = Math.sin(ry) * (u - u1) + Math.cos(ry) * (s - s1) > 0, two = [N[j + 1]?.high || 0, N[j - 1]?.high || 0]; L.push({ ...house(q.i, { ...o, snug: on ? two : two.reverse() }), u, s, ry }); yield; }
  return L;
}

// ---------------------------------------------------------------- trees and machines on the pavement
// one that is nearer to the camera than so many metres shows every leaf, the others are heaps of leaves (cull.js asks for each tree by itself)
export function zelkovas(W, list, { seed, leaves, height = 7.6, near = 15 }) { const t = broad({ kind: 'keyaki', seed, height, from: 0.46, bole: 0.28, wide: 0.45 * height, odd: 0.35, near, ...likeness(leaves) }); t.name = 'tree'; return W.many(t, list); }
// the window of such a machine from inside: white light, under every row of bottles its buttons, blue for cold and red for hot
const WINDOW = () => once('drinks window', () => canvasTex(256, 264, (g) => { const f = g.createLinearGradient(0, 0, 0, 264); f.addColorStop(0, '#ffffff'); f.addColorStop(1, '#cfe2f6'); g.fillStyle = f; g.fillRect(0, 0, 256, 264); for (const [j, v] of [0.677, 0.363, 0.049].entries()) { const y = 264 * (1 - v); g.fillStyle = '#b9c4cf'; g.fillRect(0, y - 9, 256, 15); for (let i = 0; i < 7; i++) { const x = 256 * (0.16 + i * 0.23) / 1.7; g.fillStyle = (i + j * 3) % 7 < 2 ? '#e0443a' : '#2f7fd6'; g.fillRect(x - 13, y - 7, 26, 8); g.fillStyle = '#7dffb0'; g.fillRect(x - 3, y + 2, 6, 4); } } }));
export function machines(W, lit = null) {
  if (!lit) return () => vending().clone(); const m = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.4, emissive: 0xffffff, emissiveMap: WINDOW() }), pane = new THREE.PlaneGeometry(1.7, 1.75); W.each(() => { m.emissiveIntensity = 1.05 * lit.value; });
  return () => { const o = vending().clone(); for (const x of [-1.1, 1.1]) { const w = mesh(pane, m, x * SELLS, 2.75 * SELLS, 0.735 * SELLS, false); w.scale.setScalar(SELLS); w.name = 'lit window'; o.add(w); } return o; };
}

// ---------------------------------------------------------------- cars
export function parked(W, { at, RY }, skin, { up = () => 0, seen = [], only = null, night = 0, route = ['宿75', '新宿駅西口'] } = {}) {
  const fleet = [() => car('taxi', 0x1c2340), () => car('car', 0xe9ebea), () => car('taxi', 0xf0b41c, { mark: 0xd8382a }), () => car('van', 0xf1f2f0), () => car('car', 0x20242a), () => car('taxi', 0x1c2340), () => car('car', 0x8d1f28), () => car('van', 0x9fb3bd)], bigs = [() => cityBus({ band: 0xc8403a, night, no: route[0], to: route[1], ad: 'ナナホシ 24h' }), () => lorry(skin, 0xf2f2ee, WIDE(0)), () => lorry(skin, 0x2a5a9c, WIDE(7))];
  return (u, s, ry, i, big) => { const q = at(u, s), hd = big ? 9.6 : 4.7, c = Math.cos(RY + ry), n = Math.sin(RY + ry); if ([-1, -0.5, 0, 0.5, 1].some((e) => W.gap(q.x + n * hd * e, q.z + c * hd * e) < 3.9) || !W.clear(q.x, q.z, { hw: 2, hd, H: big ? 6.2 : 3.8, ry: RY + ry })) return null; const o = (big ? bigs[i % 3] : fleet[(only ? only[i % only.length] : i) % 8])().clone(); W.add(o, q.x, q.z, { ry: RY + ry, solid: true, y: up(u, s) }); seen.push(o); return o; };
}
