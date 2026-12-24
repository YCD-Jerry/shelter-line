// Another spring. The walk above the old moat: a low wall to lean on, and beyond it nothing in the way: a band of cherry trees
// in full flower as wide as the picture, the orange train running through them along the water, and over it the towers of Shinjuku, blue and clear.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rng, METAL, PAINT as FLAT } from 'models/core.js';
import { makePlanter } from 'models/plants.js';
import { cherry, cherries, farCherry } from 'models/cherry.js';
import { broad, broads, farBroad } from 'models/broad.js';
import { makeBench } from 'models/play.js';
import { makeStreetLamp } from 'models/street.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { water } from 'engine/skies.js';
import { corners, ring, K, PI, TAU, lerp } from 'places/land.js';
import { frame } from 'places/tokyoparts.js';
import { PAVING, towers, train, stripes } from 'places/city.js';
import { crowd } from 'places/folk.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { realtown } from 'places/realtown.js';
import { HOUSES } from 'places/maps/gyoen.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { yAt } from 'engine/path.js';

// petals on the stones: thick along the foot of the wall, thinner towards us, blown into drifts; near by one sees each of them
const FALLEN = (at, wall) => { const o = at(0, wall), q = at(0, 0), f = (x) => x.toFixed(4), dx = (o.x - q.x) / wall, dz = (o.z - q.z) / wall; return `{ float off = dot(vec2(${f(o.x)}, ${f(o.z)}) + 500.0 - p, vec2(${f(dx)}, ${f(dz)})), near = exp(-max(off, 0.0) * 0.42), blown = gN(p * 0.16 + 5.0) * 0.6 + gN(p * 0.62) * 0.4;
  float thick = clamp(near * 1.1 + smoothstep(0.46, 0.8, blown) * 0.62, 0.0, 1.0); vec2 k = p * 7.0, i = floor(k), t = fract(k) - 0.5 - (vec2(gH(i + 2.0), gH(i + 5.0)) - 0.5) * 0.6; float a = gH(i + 8.0) * 6.28; t = vec2(dot(t, vec2(cos(a), sin(a))), dot(t, vec2(-sin(a), cos(a))) * 1.7);
  float one = step(1.0 - thick, gH(i)) * smoothstep(0.42, 0.3, length(t)), all = mix(thick * 0.62, one, fine); c = mix(c, vec3(1.0, 0.56, 0.68) * (0.9 + 0.2 * gH(i + 3.0)), all * 0.94); }`; };

export function* blossom(W, B0, B1, { seed = 19 } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 3, least: 7 }), { at, put, len, RY, left, right } = F; let FAR = 0, NEAR = 0; for (let u = -60; u < len + 60; u += 3) { FAR = Math.max(FAR, right(u)); NEAR = Math.max(NEAR, left(u)); }
  const WALL = FAR + 3, A = -130, Z = len + 190, MID = (A + Z) / 2, LONG = Z - A, LOW = -5.2;
  const flat = (s0, s1, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(s1 - s0, LONG).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, MID, (s0 + s1) / 2, y); }; flat(-70, WALL, 0, groundMat(PAVING + FALLEN(at, WALL), { colour: 0xeee4d6, name: 'the walk under the trees' }), 'the walk'); way(W, B0, B1, { kind: 'city', y: 0.03 });
  { const k = new Kit(3), S = 9; k.add(box(0.8, 1.5, S, 0.03), 0xc9c4bb, FLAT, 0, 0.75, 0); k.add(box(1.15, 0.24, S, 0.05), 0xded9d0, FLAT, 0, 1.6, 0); k.add(box(0.9, 1.7, 0.7, 0.04), 0xb8b2a8, FLAT, 0, 0.85, S / 2 - 0.35); k.add(box(1.0, 5.4, S, 0.05), 0x9f998e, FLAT, -0.2, -2.7, 0); const o = craft(k.geo(0)), L = []; o.name = 'the wall one leans on'; for (let u = A; u < Z; u += S) { const q = at(u, WALL); L.push([q.x, 0, q.z, RY]); } for (const m of W.many(o, L)) m.userData.hard = { name: 'the wall', y: 1 }; } yield;
  // below: grass with the trees on it, the water, the far bank with the line of the orange train, more trees
  const W0 = WALL + 30, W1 = W0 + 20, bank = groundMat(PAINT.grass, { colour: 0x86ab5c }); flat(WALL, W0, LOW, bank, 'the near bank'); flat(W1, 420, LOW + 1.2, bank, 'the far bank'); { const w = water(20, LONG, { deep: 0x2f6a78, clear: 0.4, ripple: 0.05, name: 'old moat' }); put(w, MID, (W0 + W1) / 2, LOW - 0.6); }
  { const G = [], bar = (s, w) => { const q = at(MID, s); G.push([q.x, q.z, w, LONG, RY]); }, bed = flat(W1 + 5, W1 + 19, LOW + 1.26, groundMat('{ c *= 0.72 + 0.5 * gN(p * 2.6); rough = 1.0; }', { colour: 0xa09284, name: 'the line\'s bed' }), 'bed'); for (const s of [W1 + 9, W1 + 15]) for (const e of [-0.9, 0.9]) bar(s + e, 0.2); W.add(stripes(G, { colour: 0xe8ecee, op: 1, name: 'rails' }), 0, 0, { y: LOW + 1.36 });
    for (const [s, e, band, v, from] of [[W1 + 9, 1, 0xf0862e, 13, 4], [W1 + 15, -1, 0xf5cf3a, 11, 9]]) { const o = train({ cars: 7, band }), h = o.userData.length * 1.4; o.scale.setScalar(1.4); o.userData.hangs = 'on its rails'; put(o, 0, s, LOW + 1.35, e > 0 ? 0 : PI); W.each((b) => { const d = (((b - B0) / K + from) * v * 0.62) % 420 - 100, u = e > 0 ? d + h * 0.6 : len + 110 - d, q = at(u, s); o.position.x = q.x; o.position.z = q.z; }); } } yield;
  { const P = [[], [], []], G = [], T = (l, u, s, y, k) => { const q = at(u, s); l.push([q.x, y, q.z, r() * TAU, k]); }; for (let i = 0; i < 150; i++) { const u = lerp(-60, Z - 20, (i + r()) / 150 * 7 % 1), far = r() < 0.55, s = far ? W1 + 25 + r() ** 1.3 * 30 : WALL + 5.5 + r() * 21, y = far ? LOW + 1.2 : LOW, l = r() < 0.86 ? P[i % 3] : G; T(l, u, s, y, (far ? 1.9 : 1.25) + r() * 0.5); } const over = (t) => t[4] > 1.85, size = (l, k) => l.map(([x, y, z, ry, s]) => [x, y, z, ry, s * k]);      // (those over the water are far off: a picture each)
    P.forEach((l, i) => { cherries(W, cherry({ seed: [1, 5, 9][i] }), size(l.filter((t) => !over(t)), 0.80), { hard: false }); W.many(farCherry(i), size(l.filter(over), 0.80), { shadow: false }); });
    broads(W, broad({ kind: 'oak', seed: 2, hue: 0.25 }), size(G.filter((t) => !over(t)), 0.74), { hard: false }); W.many(farBroad('oak', undefined, { hue: 0.25 }), size(G.filter(over), 0.74), { shadow: false }); } yield;
  // old trees right behind the wall, their boughs out over the walk; between them it stays open to the city
  { const strip = flat(WALL + 0.4, WALL + 6, 0.35, bank, 'the strip behind the wall'); strip.receiveShadow = true; const P = []; for (let u = -52, i = 0; u < Z - 40; u += i % 2 ? 27 : 13, i++) { const q = at(u + r() * 3, WALL + 2.4 + r() * 1.2); P.push([q.x, 0.3, q.z, r() * TAU, 1.5 + r() * 0.35]); } for (const j of [0, 1]) cherries(W, cherry({ seed: 2 + j }), P.filter((_, i) => i % 2 === j).map(([x, y, z, ry, k]) => [x, y, z, ry, k * 0.86]), { hard: false }); } yield;
  // the city over it: low roofs first, then the towers of Shinjuku as they really stand (realtown.js)
  { const T = [], far = (u, s, w, h) => { const q = at(u, s); T.push([q.x, q.z, w, w * 0.9, h - LOW, RY, LOW]); }; for (let u = A - 40; u < Z + 60; u += 13) far(u + r() * 5, W1 + 64 + r() * 10, 11 + r() * 8, 5 + r() * 7); for (let i = 0; i < 90; i++) far(A - 80 + r() * (LONG + 200), W1 + 84 + r() * 40, 13 + r() * 9, 7 + r() * 9); towers(W, T, { lit: 0.02, seed, shadow: false, name: 'the city over the trees' }); }
  { const mb = (B0 + B1) / 2, P = poseAt(focusAt(mb, false), yAt(mb), mb, false).p, o = at(0, 0), q = at(0, 1); realtown(W, HOUSES, { eye: { x: P[0], y: P[1], z: P[2] }, up: 24, bearing: 283, ahead: [q.x - o.x, q.z - o.z], lit: 0.02, air: 0.6, seed }); } yield;
  // on the walk: lamps, benches, boxes with flowers, few people
  const free = (u, s, o) => { const q = at(u, s); return W.gap(q.x, q.z) > 2.6 && W.clear(q.x, q.z, o) ? q : null; }; for (let u = -30, i = 0; u < len + 80; u += 24, i++) { if (free(u, -NEAR - 1.2, { hw: 0.5, H: 6 })) put(makeStreetLamp({}), u, -NEAR - 1.2, 0, -PI / 2, { solid: true }); if (free(u + 11, WALL - 2.2, { hw: 1.6, hd: 0.8, H: 2 })) put(makeBench({ seed: i }), u + 11, WALL - 1.9, 0, PI / 2, { solid: true }); }
  { const L = []; for (let i = 0; i < 60 && L.length < 13; i++) { const u = -30 + r() * (len + 90), s = r() < 0.6 ? WALL - 1.5 : -NEAR - 1 - r() * 3, q = free(u, s, { hw: 0.6, H: 3.4 }); if (q && !L.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 5)) L.push([q.x, q.z, s > 0 ? RY - PI / 2 + (r() - 0.5) : RY + (r() < 0.5 ? 0 : PI), s > 0 ? 0 : 0.8, 0.86]); } crowd(W, L, { seed, wear: 'town' }); }
  const petals = motes(W, { colour: 0xffd0dc, seed: 6, size: 0.17, op: 0.95, drift: [-1.1, -0.7, 0.8], n: 420, store: 200, add: false }); for (const q of corners(B0 + 0.3, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffe4ec, power: 0.7, y: 0.05 }), p = q.ahead(2); W.onTap(q.beat, () => { o.go(); petals.burst(p.x, 0.5, p.z, 26); }); }
  return { at, len, WALL, RY };
}
