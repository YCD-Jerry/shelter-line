// Inside the crater: a green bowl under a great sky, water winding through it, and in the middle a split rock with an old
// tree on it. The way comes in through a gap in the wall, goes over the water on flat stones, and ends in front of the rock.
//
//   yield* crater(W, b0, b1, { time: 'noon' })    noon: clear    rain: everything near and blue-green, the tree upside down in the water    dusk    autumn: the woods on the walls red and yellow, the grass gone to straw, silver grass by the water (with light.gold)
//     brook   how many steps in the water first crosses the way (5)      mouth  the beat at which the line stands before the dark way in under the rock: put door(W, { at: mouth, kind: 'stone' }) there, and the tree rises right behind it (true: only that the way ends at the rock)
//   pond: how far the still water round the rock reaches (metres, 27; 48 holds the whole tree upside down)     lush: 1 all the grass, 0.6 less of it further off
//   moor: true    the brook goes on as a river that winds beside the way to the tree's pond, on the other side small pools lie in the grass, sedge on every shore (marsh.js)
//   Gives back { C, pool(x, z), H(x, z) }: where the rock is, how far from the water, how high the ground
import * as THREE from 'three';
import { swardMat } from './sward.js';
import { mesh, tween, Kit, craft } from 'models/core.js';
import * as M from 'models/plants.js';
import { posy } from 'models/meadow.js';
import { makeBoulder } from 'models/rocks.js';
import { CRAG, own, sheet, grass, ring, wave, rng, clamp, smooth, lerp, PI, TAU } from './land.js';
import { paintedTree } from './woods.js';
import { farTree, farFir } from './far.js';
import { water } from '../engine/skies.js';
import { cloudSea, cloudLand } from '../engine/cloudsea.js';
import { shintai } from './shintai.js';
import { reflects } from '../engine/mirror.js';
import { way } from './way.js';
import { marsh } from './marsh.js';
import { motes, rain } from './air.js';

export function* crater(world, b0, b1, { time = 'noon', brook: over = 5, mouth = false, pond = 27, lush = 1, moor = false } = {}) {
  const { W, midline, corners, posAt, B0, B1, t, every } = own(world, b0, b1, 72), wet = time === 'rain', fall = time === 'autumn', HOUR = wet ? 'rain' : fall ? 'autumn' : 'summer';
  const r = rng(72), L = midline(B0, B1, { w: 4 }), HOP = posAt(B0 + over), GATE = typeof mouth === 'number' ? posAt(B0 + (mouth - b0) * (B1 - B0) / (b1 - b0)) : null, ON = GATE && posAt(B0 + (mouth - b0) * (B1 - B0) / (b1 - b0) - 0.05).x < GATE.x - 0.01, C = GATE ? { x: GATE.x + (ON ? 9.2 : 1), z: GATE.z + (ON ? 1 : 9.2) } : L.bank(B1 + 1.7, 2), F = Math.max(1, (B1 - B0) / 15), m0 = L.mid((B0 + B1) / 2 + 3);        // (F: a longer stay, a wider bowl)
  const far = (x, z) => (Math.hypot(x - m0.x, z - m0.z) + 9 * (wave(x, z, 0.045, 3) - 0.5)) / F + 8;
  // the brook runs across under the jump and widens into still water on both sides; round the rock lies a whole pond: the tree stands in the middle of water, and the way goes over to it on a strip of grass
  const brook = (x, z) => { const u = (x - HOP.x) * Math.SQRT1_2 - (z - HOP.z) * Math.SQRT1_2, v = (x - HOP.x + z - HOP.z) * Math.SQRT1_2 + 2.2 * Math.sin(u * 0.09) + 1.1 * Math.sin(u * 0.23 + 1), w = 1.6 + 7 * smooth((Math.abs(u) - 10) / 22) * (0.7 + 0.3 * Math.sin(u * 0.13)); return Math.abs(v) - w; };
  const pool = (x, z) => Math.min(brook(x, z), Math.max(Math.abs(Math.hypot(x - C.x, z - C.z) - (8 + pond) / 2) - (pond - 8) / 2 - 4 * wave(x, z, 0.1, 2), GATE ? 8.5 - Math.hypot(x - GATE.x, z - GATE.z) : -99));
  // (laid out between the crossing and the rock: metres along, metres to the right. Everything that grows by chance still asks `pool`, so that nothing else in the bowl moves)
  const MO = moor && (() => { const l = Math.hypot(C.x - HOP.x, C.z - HOP.z), ex = (C.x - HOP.x) / l, ez = (C.z - HOP.z) / l, k = l / 162, at = ([u, v, ...q]) => [HOP.x + ex * u * k - ez * v, HOP.z + ez * u * k + ex * v, ...q];
    return marsh({ x0: m0.x - 150, z0: m0.z - 150, size: 300, seed: 3, rock: [C.x, C.z, 17], also: (x, z) => { const s = smooth((Math.hypot(x - HOP.x, z - HOP.z) - 14) / 22), w = 9 * s * Math.sin((x - z) * 0.043 + 0.6); return pool(x + w, z + w); },
      river: [[2, -30, 7], [14, -46, 5], [34, -48, 4.2], [50, -36, 3.8], [64, -24, 4.6], [80, -24, 5.0], [94, -37, 4.2], [110, -44, 4.0], [126, -36, 4.4], [139, -23, 4.6], [150, -14, 5.5]].map(at),
      pools: [[70, 38, 5, 0.4], [84, 48, 3.4, 1.2], [92, 33, 4.4, 0.9], [106, 44, 5.6, 0.7], [100, 58, 3.0, 2.0], [118, 34, 3.2, 1.4], [122, 52, 4.2, 0.2], [58, 52, 3.6, 0.9]].map(at) }); })(), lake = MO ? MO.d : pool;
  const Hq = (x, z) => { const q = L.loc(x, z), d = far(x, z), gap = q.b < B0 + 7 ? smooth((q.d - 12 - 5 * wave(x, z, 0.2, 1)) / 40) : 1, wall = (0.30 * smooth((d - 56) / 30) + 0.42 * smooth((d - 72) / 26) + 0.28 * smooth((d - 91) / 7)) * 36 * gap * (0.9 + 0.2 * wave(x, z, 0.06, 1)), back = -50 * smooth((d - 104) / 40) * gap, rough = smooth((d - 68) / 16) * (1 - smooth((d - 118) / 20)) * gap * (3.4 * (Math.abs(wave(x, z, 0.115, 5) - 0.5) * 2 - 0.35) + 2.2 * (wave(x, z, 0.33, 2) - 0.5));
    const p = lake(x, z), roll = q.d > 7 ? 1.3 * (wave(x, z, 0.13, 7) - 0.4) * smooth((q.d - 7) / 12) : 0, steep = -0.9 * (1 - smooth((p + 0.9) / 1.8)); return wall + back + rough + roll * clamp(p / 5) + (MO ? lerp(steep, MO.bed(p), smooth((q.d - 6) / 6)) : steep); };
  const d2 = (x, z) => { const q = L.loc(x, z); return far(x, z) - 400 * (q.b < B0 + 6 && q.d < 30 ? 1 : 0); };        // (how far out on the wall: the last step up to the rim is bare rock all the way round)
  const GREEN = new THREE.Color(fall ? 0x9a9a3e : 0x6faa3c), SUN = new THREE.Color(fall ? 0xd0a848 : 0xa6c24e), BLUE = new THREE.Color(fall ? 0xa8682f : 0x3f8a5c), ROCK = new THREE.Color(0x927c69), MUD = new THREE.Color(0x7c7a50), PEAT = new THREE.Color(fall ? 0x6a5a2c : 0x4e5a30), WET = new THREE.Color(0x3f7a56);
  const tone = (x, z, c) => { const h = Hq(x, z), sl = Math.abs(Hq(x + 3, z) - h) + Math.abs(Hq(x, z + 3) - h), p = lake(x, z); c.copy(GREEN).lerp(BLUE, smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * 0.8).lerp(SUN, smooth((wave(x, z, 0.09, 0.6) - 0.5) * 4)); if (wet) c.lerp(WET, 0.35); return c.lerp(ROCK, 0.9 * smooth((d2(x, z) - 82 + 3 * wave(x, z, 0.21, 4)) / 3) * (1 - smooth((d2(x, z) - 97.5) / 2))).lerp(ROCK, 0.75 * smooth((sl - 4.6 + 2.6 * (wave(x, z, 0.17, 8) - 0.5)) / 1.8)).lerp(MO ? PEAT : MUD, 0.8 * (1 - smooth((p + 0.2) / (MO ? 2.6 : 1.1)))); };
  const S = 330 * (0.35 + 0.65 * F), x0 = m0.x - S / 2, z0 = m0.z - S / 2, bowl = sheet(W, { x0, z0, w: S, d: S, step: 1.7 * Math.sqrt(F), h: Hq, tone, mat: swardMat(CRAG), name: 'crater floor' }); yield;
  const wat = water(210 * F, 210 * F, { deep: wet ? 0x3a6a6c : MO ? 0x1c4246 : 0x2a6a80, clear: MO ? 0.52 : 0.35, ripple: MO ? 0.014 : 0.03, rain: wet ? 1 : 0, name: 'brook', mirror: 0.85, shore: MO ? { ...MO.shore, bank: 1, colour: fall ? 0x5a4520 : 0x3c4a1c, pads: 1 } : null }); W.add(wat, m0.x, m0.z, { y: -0.34 });
  // over water the way goes on flat stones, else it is trodden earth
  { let a = B0, on = false; for (let b = B0; b <= B1 + 0.01; b += 0.1) { const p = posAt(b), w = pool(p.x, p.z) < 1.4; if (w !== on || b > B1 - 0.05) { if (b - a > 0.05) way(world, a === B0 ? b0 : t(a), t(b), on ? { kind: 'stones', tint: fall ? 0xfff0d2 : undefined, glow: fall ? 0.22 : 0 } : { kind: 'earth', line: fall ? 0xffe9bf : undefined, glow: fall ? 0.14 : undefined }); a = b; on = w; } } }
  const low = -21 - 26 * (F - 1), cs = cloudSea({ high: 12, clip: true, land: cloudLand(m0.x, m0.z, S, Hq, low) }); W.add(cs, m0.x, m0.z, { y: low }); W.each((b) => { cs.visible = b > B0 - 2 && b < (fall ? B0 + 2 : B1 + 2); }); yield;

  // the walls of the bowl: crags where they are steep, thickets in the folds between, single trees along the edge
  { const K = [[], [], []], T = [[], [], []]; for (let i = 0; i < 4200; i++) { const a = r() * TAU, d = (59 + r() * 46) * F, x = m0.x + Math.cos(a) * d, z = m0.z + Math.sin(a) * d, q = L.loc(x, z); if (q.d < 30 || q.b < B0 + 4 && q.d < 60) continue; const y = Hq(x, z), sl = Math.hypot(Hq(x + 2, z) - y, Hq(x, z + 2) - y) / 2; if (sl > 0.62 && wave(x, z, 0.09, 3) > 0.6 && r() < 0.3) i < 1500 && K[i % 3].push([x, y - 1.2, z, r() * TAU, 0.5 + 1.3 * r() ** 2]); else if (wave(x, z, 0.07, 9) > 0.62 && d < 78 * F) T[i % 3].push([x, y - 0.5, z, r() * TAU, 0.36 + r() * 0.4]); }
    K.forEach((l, i) => W.many(makeBoulder({ size: 3.4, lies: 'moss', seed: 2 + i }), l, { shadow: false })); T.forEach((l, i) => W.many(i < 2 ? paintedTree(fall ? 'maple' : 'broad', i + 1, 9) : paintedTree('cedar', 1, 10), l, { shadow: false })); } yield;
  // (in the water a net four times as wide does for the walls: a sixteenth of the triangles)
  const walls = sheet(W, { x0, z0, w: S, d: S, step: 6.8 * Math.sqrt(F), h: Hq, tone, mat: swardMat(CRAG), name: 'crater walls in the water' }); walls.visible = false; walls.userData.double = true; walls.receiveShadow = false;
  const rock = shintai({ seed: 1, mouth, hour: HOUR }), double = shintai({ hour: HOUR, light: true }); W.add(rock, C.x, C.z, { y: 0 }); W.add(double, C.x, C.z, { y: 0 }); double.visible = false; double.userData.double = true; double.name = 'the tree in the water'; double.traverse(m => { m.castShadow = false; }); reflects(world, [double, walls], b0, b1, -0.34); yield;      // (the wall behind it stands in the water too: else the pond shows a bright sky that is not over it)

  // ---- grass, long away from the way; flowers in drifts of one colour
  const src = [1, 2, 3].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 18 }).children[0]);
  grass(W, src, { x0: m0.x - 95 * F, z0: m0.z - 95 * F, w: 190 * F, d: 190 * F, tone, h: Hq, kinds: [[1.5, 0.7], [1.5, 1.7], [1.5, 2.3]], keep: (x, z) => { const q = L.loc(x, z); if (W.gap(x, z) < 1.8 || q.b < B0 - 3 || lake(x, z) < 1.2 || q.d > 27 || (lush < 1 && q.d > 4.6 && (Math.abs(Math.sin(x * 12.99 + z * 78.23) * 437.5) % 1) > lush)) return 0; return q.d < 4.6 ? 1 : 2 + (wave(x, z, 0.2, 9) > 0.55 ? 1 : 0); }, bright: 2.2 }); yield;
  const beds = []; for (const [b, s, n, w] of every([[1.4, 9, 26, 3.4], [3, -8.5, 30, 3.6], [7.6, 9.5, 34, 4], [9.2, -9, 30, 3.6], [12.4, 10, 30, 3.8], [13.6, -9.5, 24, 3.2]].map(([u, ...q]) => [B0 + u, ...q]), 15, 0)) for (let i = 0; i < n; i++) { const a = i * 2.4, R = w * Math.sqrt(i / n), c = L.bank(b, s), x = c.x + Math.cos(a) * R * 1.5, z = c.z + Math.sin(a) * R; if (W.gap(x, z) > 1.8 && pool(x, z) > 1.4) { const k = 1.2 + r() * 0.5; if ((lush >= 1 || i * 0.618 % 1 < lush) && lake(x, z) > 1) beds.push([x, Hq(x, z), z, a, k]); } }
  yield; const lain = [];
  for (const [b, s, z] of every([[0.6, -12, 2.2], [1.2, 12.5, 2.6], [4, 13, 1.4], [6.4, -11, 1.8], [8, 13.5, 1.2], [10.6, -12, 2], [12, 14, 1.5], [14.4, -11.5, 1.3]].map(([u, ...q]) => [B0 + u, ...q]), 15, 0)) for (let i = 0; i < 3; i++) { const q = L.bank(b + (r() - 0.5) * 0.9, s + (r() - 0.5) * 4), k = i ? z * 0.4 : z, y = Hq(q.x, q.z); if (W.gap(q.x, q.z) > 1.4 + k && W.clear(q.x, q.z, { hw: k, H: k * 1.6, y })) lain.push([q.x, q.z, k]) && W.add(makeBoulder({ size: k, lies: 'moss', seed: 1 + Math.floor(r() * 5) }), q.x, q.z, { y: y - 0.2 * k, ry: r() * TAU, solid: true }); }
  { const free = beds.filter(([x, , z]) => lain.every(([a, c, k]) => Math.hypot(x - a, z - c) > k * 0.95 + 0.4)); (fall ? ['cosmos', 'nokongiku'] : ['himejoon', 'nadeshiko']).forEach((f, i) => { const l = free.filter((_, j) => (j % 4 === 3 ? 1 : 0) === i).map(([x, y, z, t, k]) => [x, y - 0.04, z, t, k * 0.72]); if (l.length) W.many(posy(f, { seed: 2 + i, room: 1.5 }), l, { shadow: false }); }); }      // (no flower grows out of a boulder)
  if (MO) MO.sedge(W, { h: Hq, keep: (x, z) => W.gap(x, z) > 2.2 && Math.hypot(x - C.x, z - C.z) > 12, autumn: fall, much: W.low ? 0.6 : 1 });
  // (silver grass in groups where the river bends, stones lying in the shallows)
  if (MO) { const lie = [[], []], q = rng(77), free = (x, z) => W.gap(x, z) > 9 && Math.hypot(x - C.x, z - C.z) > 16 && L.loc(x, z).d < 62, S = MO.spots(W.low ? 9 : 14, { apart: 15, keep: free });
    grass(W, { x0: m0.x - 100, z0: m0.z - 100, w: 200, d: 200, S: 1.1, tone: fall ? (x, z, c) => c.setHex(0xcf9c48) : tone, h: Hq, season: fall ? 'autumn' : 'summer', flowers: {}, silk: [1, 0.84, 0.60], reach: 110, name: 'silver grass on the shore', keep: (x, z) => lake(x, z) > -0.15 && S.some(([u, v, n]) => Math.hypot(u - x, v - z) < 1.7 + 0.5 * (n % 4)) ? 3 : 0 });
    for (const [x, z, n] of MO.spots(W.low ? 10 : 16, { apart: 9, keep: free, from: -1.6, to: -0.1 })) for (let i = 0; i < 3; i++) { const a = q() * TAU, k = i ? 0.14 + 0.2 * q() : 0.40 + 0.5 * q() ** 2; lie[n % 2].push([x + Math.cos(a) * i * 0.8, -0.34 - k * 0.45, z + Math.sin(a) * i * 0.8, a, k]); }
    lie.forEach((l, i) => { if (l.length) W.many(makeBoulder({ size: 1, lies: 'moss', seed: 2 + i }), l, { shadow: false }); }); }
  const reed = []; for (let i = 0; i < (MO ? 0 : 260 * F); i++) { const q = L.bank(B0 + r() * (B1 - B0 + 1), (r() - 0.5) * 50), p = pool(q.x, q.z); if (p > -0.4 && p < 0.7 && W.gap(q.x, q.z) > 2.4 && W.clear(q.x, q.z, { hw: 0.7, H: 1.6 })) reed.push([q.x, Hq(q.x, q.z) - 0.05, q.z, r() * TAU, 0.9 + r() * 0.5]); } if (reed.length) W.many(fall ? M.makeSilverGrass({ seed: 2 }) : M.makeReeds({ seed: 2 }), reed); yield;

  // ---- what answers a tap: a bed past the corner opens, the wind takes seeds from it
  const air = motes(W, { colour: 0xffffff, seed: 7, size: 0.1, op: 0.8, drift: [0.8, 0.1, -0.4] }); if (wet) rain(W);
  for (const q of corners(B0 + 0.5, B1 + 0.5)) { const bed = []; for (let j = 0; j < (lush < 1 ? 2 : 3); j++) { const a = j * 2.4, R = 1.1 * Math.sqrt(j), p = q.ahead(3.0 + Math.sin(a) * R, Math.cos(a) * R * 1.4); if (W.gap(p.x, p.z) < 1.4 || pool(p.x, p.z) < 0.6) continue; const o = posy(q.beat < (B0 + B1) / 2 ? (fall ? 'nokongiku' : 'himejoon') : 'cosmos', { seed: 1 + j, closed: 0.45 }); W.add(o, p.x, p.z, { y: Hq(p.x, p.z) - 0.04, ry: a }); bed.push([o, R]); }
    const p = q.ahead(2.6), o = ring(W, q.x, q.z, { R: 6, colour: 0xfff6c8, power: 0.4 }); W.onTap(q.beat, () => { o.go(); for (const [f, R] of bed) tween(0.01, () => f.userData.react(), R * 0.12); air.burst(p.x, 0.7, p.z, 20); }); }
  const splash = ring(W, HOP.x, HOP.z, { R: 5, y: -0.28, colour: 0xffffff, power: 0.9 }); W.at(B0 + over, () => splash.go()); yield;
  return { C, pool, H: Hq, L, rock };
}
