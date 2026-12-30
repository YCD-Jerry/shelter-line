// Another spring. The walk above the old moat: a low wall to lean on, and beyond it nothing in the way: a band of cherry trees
// in full flower as wide as the picture, the orange train running through them along the water, and over it the towers of Shinjuku, blue and clear.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rng, METAL, PAINT as FLAT } from 'models/core.js';
import { makePlanter } from 'models/plants.js';
import { cherry, cherries, cherryBough, farCherry } from 'models/cherry.js';
import { shadeOnly } from 'models/leaves.js';
import { farConifer } from 'places/conifers.js';
import { makeBench } from 'models/play.js';
import { makeStreetLamp } from 'models/street.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { water } from 'engine/skies.js';
import { corners, ring, K, PI, TAU, lerp } from 'places/land.js';
import { frame } from 'places/tokyoparts.js';
import { PAVING, towers, train, stripes } from 'places/city.js';
import { crowd, onBench } from 'places/folk.js';
import { PETALS, strewn, flurry } from 'places/petals.js';
import { overhead, shadeBefore } from 'places/overhead.js';
import { way } from 'places/way.js';
import { realtown } from 'places/realtown.js';
import { HOUSES } from 'places/maps/gyoen.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { yAt } from 'engine/path.js';

// petals on the stones: heaped along the foot of the wall, thinner towards us, and blown into long streaks aslant over the walk. o: how far a place is from the wall
const WIND = [-0.354, -0.935], FALLEN = (at, wall) => { const o = at(0, wall), q = at(0, 0), f = (x) => x.toFixed(4), dx = (o.x - q.x) / wall, dz = (o.z - q.z) / wall; return `{ float o = max(0.0, dot(vec2(${f(o.x)}, ${f(o.z)}) + 500.0 - p, vec2(${f(dx)}, ${f(dz)})) + 1.1 * (ptN(p * 0.5) - 0.5) + 0.5 * (ptN(p * 1.7) - 0.5)), s = ptStreak(p, vec2(${f(WIND[0])}, ${f(WIND[1])}));
  float much = 1.5 * exp(-o * 0.50) + s * (0.34 + 0.60 * exp(-o * 0.10)) + 0.05; vec4 pt = petals(p, much); c = mix(c, pt.rgb, pt.a); rough = mix(rough, 1.0, pt.a); }`; };

// far along the walk, where no shadow is drawn any more, the shade of the trees is painted: the same flecks of sun, thinner with the distance
const DAPPLE = (at, len) => { const q = at(0, 0), o = at(1, 0), f = (x) => x.toFixed(4); return `{ float u = dot(p - 500.0 - vec2(${f(q.x)}, ${f(q.z)}), vec2(${f(o.x - q.x)}, ${f(o.z - q.z)})), k = smoothstep(${f(len + 2)}, ${f(len + 26)}, u), h = smoothstep(0.62, 0.40, gN(p * 0.35) * 0.6 + gN(p * 1.3) * 0.4); c *= mix(vec3(1.0), vec3(0.50, 0.45, 0.66), k * (0.25 + 0.65 * h)); }`; };

export function* blossom(W, B0, B1, { seed = 19 } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 3, least: 7 }), { at, put, len, RY, left, right } = F; let FAR = 0, NEAR = 0; for (let u = -60; u < len + 60; u += 3) { FAR = Math.max(FAR, right(u)); NEAR = Math.max(NEAR, left(u)); }
  const WALL = FAR + 3, A = -130, Z = len + 190, MID = (A + Z) / 2, LONG = Z - A, LOW = -5.2;
  const flat = (s0, s1, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(s1 - s0, LONG).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, MID, (s0 + s1) / 2, y); }; flat(-70, WALL, 0, groundMat(PAVING + 'c *= vec3(0.96, 0.88, 0.86);' + FALLEN(at, WALL) + DAPPLE(at, len), { colour: 0xe0cfbc, tools: PETALS, name: 'the walk under the trees' }), 'the walk'); way(W, B0, B1, { kind: 'city', y: 0.03, tint: 0xffd76a, glow: 0.26 });
  { const k = new Kit(3), S = 9; k.add(box(0.8, 1.5, S, 0.03), 0xf2e8da, FLAT, 0, 0.75, 0); k.add(box(1.15, 0.24, S, 0.05), 0xfff8ec, FLAT, 0, 1.6, 0); k.add(box(0.9, 1.7, 0.7, 0.04), 0xe2d6c6, FLAT, 0, 0.85, S / 2 - 0.35); k.add(box(1.0, 5.4, S, 0.05), 0x9f998e, FLAT, -0.2, -2.7, 0); const o = craft(k.geo(0)), L = []; o.name = 'the wall one leans on'; for (let u = A; u < Z; u += S) { const q = at(u, WALL); L.push([q.x, 0, q.z, RY]); } for (const m of W.many(o, L)) m.userData.hard = { name: 'the wall', y: 1 }; } yield;
  // below: grass with the trees on it, the water, the far bank with the line of the orange train, more trees
  const W0 = WALL + 30, W1 = W0 + 20, bank = groundMat(PAINT.grass, { colour: 0x86ab5c }); flat(WALL, W0, LOW, bank, 'the near bank'); flat(W1, 420, LOW + 1.2, bank, 'the far bank'); { const w = water(20, LONG, { deep: 0x2f6a78, clear: 0.4, ripple: 0.05, name: 'old moat' }); put(w, MID, (W0 + W1) / 2, LOW - 0.6); }
  { const G = [], bar = (s, w) => { const q = at(MID, s); G.push([q.x, q.z, w, LONG, RY]); }, bed = flat(W1 + 5, W1 + 19, LOW + 1.26, groundMat('{ c *= 0.72 + 0.5 * gN(p * 2.6); rough = 1.0; }', { colour: 0xa09284, name: 'the line\'s bed' }), 'bed'); for (const s of [W1 + 9, W1 + 15]) for (const e of [-0.9, 0.9]) bar(s + e, 0.2); W.add(stripes(G, { colour: 0xe8ecee, op: 1, name: 'rails' }), 0, 0, { y: LOW + 1.36 });
    for (const [s, e, band, v, from] of [[W1 + 9, 1, 0xf0862e, 13, 4], [W1 + 15, -1, 0xf5cf3a, 11, 9]]) { const o = train({ cars: 7, band }), h = o.userData.length * 1.4; o.scale.setScalar(1.4); o.userData.hangs = 'on its rails'; put(o, 0, s, LOW + 1.35, e > 0 ? 0 : PI); W.each((b) => { const d = (((b - B0) / K + from) * v * 0.62) % 420 - 100, u = e > 0 ? d + h * 0.6 : len + 110 - d, q = at(u, s); o.position.x = q.x; o.position.z = q.z; }); } } yield;
  { const P = [[], [], []], G = [], T = (l, u, s, y, k) => { const q = at(u, s); l.push([q.x, y, q.z, r() * TAU, k]); }; for (let i = 0; i < 150; i++) { const u = lerp(-60, Z - 20, (i + r()) / 150 * 7 % 1), far = r() < 0.55, s = far ? W1 + 25 + r() ** 1.3 * 30 : WALL + 5.5 + r() * 21, y = far ? LOW + 1.2 : LOW, l = r() < 0.95 || !far ? P[i % 3] : G; T(l, u, s, y, (far ? 1.9 : 1.25) + r() * 0.5); } const over = (t) => t[4] > 1.85, size = (l, k) => l.map(([x, y, z, ry, s]) => [x, y, z, ry, s * k]);      // (those over the water are far off: a picture each)
    P.forEach((l, i) => { cherries(W, cherry({ seed: [1, 5, 9][i] }), size(l.filter((t) => !over(t)), 0.80), { hard: false }); W.many(farCherry(i), size(l.filter(over), 0.80), { shadow: false }); });
    for (const k of [0, 1]) W.many(farConifer('matsu', k, 9, { colour: 0x2c4a34 }), G.filter((_, i) => i % 2 === k), { shadow: false }); } yield;
  // old trees right behind the wall, their boughs out over the walk, the grass under them white with petals; between them it stays open to the city
  { flat(WALL + 0.4, WALL + 7, 0.35, groundMat(PAINT.grass + strewn('0.55 + 0.6 * ptStreak(p, vec2(0.7, 0.714))'), { colour: 0x86ab5c, tools: PETALS, name: 'the strip behind the wall' }), 'the strip behind the wall'); const P = [], GAPS = [13, 14, 25]; for (let u = -52, i = 0; u < Z - 40; u += GAPS[i % 3], i++) { const q = at(u + r() * 2.4, WALL + 3.0 + r() * 1.4); const t = [q.x, 0.3, q.z, r() * TAU, 2.0 + r() * 0.36]; if (u > len * 0.9 || u < -20) P.push(t); }      // (none where one looks across: there the still has only the blossom below and the towers over it)
    for (const j of [0, 1]) cherries(W, cherry({ seed: 2 + j, near: 21 }), P.filter((_, i) => i % 2 === j), { hard: false, apart: true }); } yield;
  // on our side stands a row of them as well, at the camera's back: no picture shows the trees. What one sees is their shade on the stones, full of flecks of
  // sun, and their boughs, which hang into it from above (overhead.js). A wide screen and an upright one look from different places, so each has its own
  shadeBefore(W, B0, B1, { trees: [1, 5].map((seed) => shadeOnly(cherry({ seed }))), every: { wide: 1.7, tall: 1.9 }, seed });
  overhead(W, B0, B1, { make: (i) => cherryBough({ seed: 1 + i % 4, soft: true, reach: 1.9, droop: 0.34, hue: 0.04, sun: 0.85, until: 5 }), scale: 1, every: { wide: 4.4, tall: 5 }, deep: [2.5, 3.2], low: { wide: [0.60, 0.84], tall: [0.60, 0.82] }, side: { wide: [0.4, 0.9], tall: [0.1, 0.8] }, ahead: 0.5, until: 5, seed: 3 });      // (quite near ones, out of focus)
  overhead(W, B0, B1, { make: (i) => cherryBough({ seed: 1 + i % 6, reach: 3.6 + 0.4 * (i % 3), droop: 0.24, hue: 0.05, rich: 0.72 }), every: { wide: 1.35, tall: 1.5 }, deep: { wide: [6.6, 8.4], tall: [7.6, 9.2] }, low: { wide: [0.34, 0.58], tall: [0.42, 0.66] }, side: { wide: [0.1, 0.8], tall: [0, 0.8] }, seed: 20 }); yield;
  // for the last beats the camera looks along the walk instead of across it: there our side has its trees too, and the boughs of both sides meet over the way
  { const P = [], U = len * 0.66 + 6, S = -NEAR - 5.4; for (let u = U, i = 0; u < Z - 60; u += 11.5, i++) { const q = at(u, S - (i % 2) * 1.3); if (W.clear(q.x, q.z, { hw: 1.2, H: 12 })) P.push([q.x, 0, q.z, i * 2.4, 1.95 + r() * 0.3]); } if (P.length) cherries(W, cherry({ seed: 5, near: 21 }), P, { hard: false, apart: true });
    // under them a lawn with its rim of stone; behind it a hedge and more trees, and at the far end the rows close
    const L0 = -60, L1 = Z, lawn = mesh(new THREE.PlaneGeometry(90, L1 - L0).rotateX(-PI / 2), groundMat(PAINT.grass + strewn('0.42 + 0.55 * ptStreak(p, vec2(0.7, 0.714))'), { colour: 0x7fa355, tools: PETALS, name: 'the lawn on our side' }), 0, 0, 0, false); lawn.receiveShadow = true; lawn.name = 'the lawn on our side'; put(lawn, (L0 + L1) / 2, S + 2.6 - 45, 0.05);
    const rim = mesh(new THREE.BoxGeometry(0.4, 0.26, L1 - L0), new THREE.MeshStandardMaterial({ color: 0xcfc6ba, roughness: 0.9 }), 0, 0, 0, false); rim.receiveShadow = true; rim.name = 'rim of the lawn'; put(rim, (L0 + L1) / 2, S + 2.6, 0.08);
    const Q = [[], [], []]; for (let u = U - 4, i = 0; u < Z; u += 9, i++) for (const [e, k] of [[-15, 1.7], [-27, 1.9]]) { const q = at(u + r() * 5, S + e - r() * 4); Q[(i + (e < -20 ? 1 : 0)) % 3].push([q.x, 0, q.z, r() * TAU, k + r() * 0.3]); } for (let i = 0; i < 16; i++) { const q = at(Z - 58 + r() * 26, -46 + i * 4.6 + r() * 2); Q[i % 3].push([q.x, 0, q.z, r() * TAU, 1.9 + r() * 0.4]); } Q.forEach((l, i) => W.many(farCherry(i), l, { shadow: false })); } yield;
  // the city over it: low roofs first, then the towers of Shinjuku as they really stand (realtown.js)
  { const T = [], far = (u, s, w, h) => { const q = at(u, s); T.push([q.x, q.z, w, w * 0.9, h - LOW, RY, LOW]); }; for (let u = A - 40; u < Z + 60; u += 13) far(u + r() * 5, W1 + 64 + r() * 10, 11 + r() * 8, 5 + r() * 7); for (let i = 0; i < 90; i++) far(A - 80 + r() * (LONG + 200), W1 + 84 + r() * 40, 13 + r() * 9, 7 + r() * 9); towers(W, T, { lit: 0.02, seed, shadow: false, name: 'the city over the trees' }); }
  { const mb = (B0 + B1) / 2, P = poseAt(focusAt(mb, false), yAt(mb), mb, false).p, o = at(0, 0), q = at(0, 1); const T = realtown(W, HOUSES, { eye: { x: P[0], y: P[1], z: P[2] }, up: 6, bearing: 283, ahead: [q.x - o.x, q.z - o.z], lit: 0.02, air: 0.42, seed }), Y = 1.85; T.group.scale.y = Y; T.group.position.y = P[1] * (1 - Y);      // (seen as through the film's long lens: the towers stand high over the blossom; their glass is teal, as in the still)
    T.group.traverse((m) => { if (!m.isMesh) return; const was = m.material.onBeforeCompile, k = m.material.customProgramCacheKey(); m.material.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.3, 0.6, 0.1)) * vec3(0.52, 0.94, 1.16), 0.72) * 0.86;\n#include <opaque_fragment>'); }; m.material.customProgramCacheKey = () => k + '|teal'; }); } yield;
  // on the walk: lamps, benches, boxes with flowers, few people
  const free = (u, s, o) => { const q = at(u, s); return W.gap(q.x, q.z) > 2.6 && W.clear(q.x, q.z, o) ? q : null; }, benches = []; for (let u = -30, i = 0; u < len + 80; u += 24, i++) { if (free(u, -NEAR - 1.2, { hw: 0.5, H: 6 })) put(makeStreetLamp({}), u, -NEAR - 1.2, 0, -PI / 2, { solid: true }); if (free(u + 11, WALL - 2.2, { hw: 1.6, hd: 0.8, H: 2 })) benches[i] = put(makeBench({ seed: i }), u + 11, WALL - 1.9, -0.045, PI / 2, { solid: true }); }          // (its feet are let into the stones: so it is as high as one sits)
  { const L = []; for (let i = 0; i < 60 && L.length < 13; i++) { const u = -30 + r() * (len + 90), s = r() < 0.6 ? WALL - 1.5 : -NEAR - 1 - r() * 3, q = free(u, s, { hw: 0.6, H: 3.4 }); if (q && !L.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 5)) L.push([q.x, q.z, s > 0 ? RY - PI / 2 + (r() - 0.5) : RY + (r() < 0.5 ? 0 : PI), s > 0 ? 0 : 0.8, 0.86]); } crowd(W, L, { seed, wear: 'town' }); }
  // and on the benches: two old people who look up into the blossom, somebody with a book, two friends; between them one stays free
  { const SITS = { 1: [[-0.75, { who: 'oldM', pose: 'bask' }], [0.75, { who: 'oldF', pose: 'bask' }]], 2: [[-0.6, { who: 'casualF', pose: 'read', a: 0xf4eee4, b: 0x53617c }]], 4: [[-0.75, { who: 'blouseF', pose: 'tells', a: 0xe6ecf6, b: 0x3c4660 }], [0.75, { who: 'casualF', pose: 'harksR', a: 0x8fb09c, b: 0x5e5460 }]] };          // (nobody in yellow: that is the way's own colour)
    crowd(W, Object.entries(SITS).flatMap(([i, l]) => benches[i] ? l.map(([e, own]) => onBench(benches[i], e, own)) : []), { seed: seed + 1, wear: 'town' }); }
  // petals in the air, aslant from the trees towards us; at every corner the line whirls some up, the next tree lets go a shower, and for a while all of them fly faster
  const air = flurry(W, { n: 900, wind: [WIND[0] * 1.5, WIND[1] * 1.5], seed: 6 }); for (const q of corners(B0 + 0.3, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffe4ec, power: 0.7, y: 0.05 }), p = q.ahead(1.6), t = at((q.x + q.z - at(0, 0).x - at(0, 0).z) * Math.SQRT1_2 + 5, WALL - 2.5); W.onTap(q.beat, () => { o.go(); air.gust(1); air.burst(p.x, 0.3, p.z, { wide: 1.3, up: 2.4 }); air.burst(t.x, 5.4, t.z, { wide: 3.6, up: -0.75, last: 4.2 }); }); }
  return { at, len, WALL, RY };
}
