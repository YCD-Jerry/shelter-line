// The crater by day, after a dozen beats of nothing but white: a green bowl under a great sky. The way comes in through a gap
// in the rim, jumps a brook, and goes to the rock with the tree. Bright: the sky and the water that holds it. Quiet: the
// walls of the bowl. One accent: the worn red line that somebody drew here before.
import * as THREE from 'three';
import { way } from 'places/way.js';
import { swardMat } from 'places/sward.js';
import { mesh, tween, Kit, craft } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeBoulder } from 'models/rocks.js';
import { CRAG, midline, corners, sheet, grass, ring, wave, rng, clamp, smooth, lerp, posAt, PI, TAU } from 'places/land.js';
import { paintedTree } from 'places/woods.js';
import { farTree, farFir } from 'places/far.js';
import { water, cloudSea, shafts } from 'engine/skies.js';
import { shintai } from 'places/shintai.js';
import { mirrored } from 'engine/two.js';
import { trail } from 'places/trail.js';
import { motes } from 'places/air.js';

const B0 = 72, B1 = 88;
export function* crater(W) {
  const r = rng(72), L = midline(B0, B1, { w: 4 }), HOP = posAt(77), C = { x: 397, z: 296 };
  // the brook runs across under the jump and widens into still water on both sides; round the rock lies a whole pond: the tree stands in the middle of water, and the way goes over to it on a strip of grass
  const brook = (x, z) => { const u = (x - HOP.x) * Math.SQRT1_2 - (z - HOP.z) * Math.SQRT1_2, v = (x - HOP.x + z - HOP.z) * Math.SQRT1_2 + 2.2 * Math.sin(u * 0.09) + 1.1 * Math.sin(u * 0.23 + 1), w = 1.6 + 7 * smooth((Math.abs(u) - 10) / 22) * (0.7 + 0.3 * Math.sin(u * 0.13)); return Math.abs(v) - w; };
  const pool = (x, z) => Math.min(brook(x, z), Math.abs(Math.hypot(x - C.x, z - C.z) - 17.5) - 9.5 - 4 * wave(x, z, 0.1, 2));
  const Hq = (x, z) => { const q = L.loc(x, z), d = Math.hypot(x - C.x, z - C.z) + 9 * (wave(x, z, 0.045, 3) - 0.5), gap = q.b < 81 ? smooth((q.d - 12 - 5 * wave(x, z, 0.2, 1)) / 40) : 1, wall = (0.30 * smooth((d - 56) / 30) + 0.42 * smooth((d - 72) / 26) + 0.28 * smooth((d - 91) / 7)) * 36 * gap * (0.9 + 0.2 * wave(x, z, 0.06, 1)), back = -50 * smooth((d - 104) / 40) * gap, rough = smooth((d - 68) / 16) * (1 - smooth((d - 118) / 20)) * gap * (3.4 * (Math.abs(wave(x, z, 0.115, 5) - 0.5) * 2 - 0.35) + 2.2 * (wave(x, z, 0.33, 2) - 0.5));
    const p = pool(x, z), roll = q.d > 7 ? 1.3 * (wave(x, z, 0.13, 7) - 0.4) * smooth((q.d - 7) / 12) : 0; return wall + back + rough + roll * clamp(p / 5) - 0.9 * (1 - smooth((p + 0.9) / 1.8)); };
  const d2 = (x, z) => Math.hypot(x - C.x, z - C.z) + 9 * (wave(x, z, 0.045, 3) - 0.5) - 400 * (L.loc(x, z).b < 78 && L.loc(x, z).d < 30 ? 1 : 0);        // (how far out on the wall: the last step up to the rim is bare rock all the way round)
  const GREEN = new THREE.Color(0x6faa3c), SUN = new THREE.Color(0xa6c24e), BLUE = new THREE.Color(0x3f8a5c), ROCK = new THREE.Color(0x8d8f8c), MUD = new THREE.Color(0x7c7a50), PATH = new THREE.Color(0xb6cc62);
  const tone = (x, z, c) => { const q = L.off(x, z), h = Hq(x, z), sl = Math.abs(Hq(x + 3, z) - h) + Math.abs(Hq(x, z + 3) - h), p = pool(x, z); c.copy(GREEN).lerp(BLUE, smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * 0.8).lerp(SUN, smooth((wave(x, z, 0.09, 0.6) - 0.5) * 4)).lerp(PATH, 0.7 * smooth((4.4 - q + 2 * (wave(x, z, 0.5, 2) - 0.5)) / 2)); return c.lerp(ROCK, 0.9 * smooth((d2(x, z) - 88 + 3 * wave(x, z, 0.21, 4)) / 3) * (1 - smooth((d2(x, z) - 97.5) / 2))).lerp(ROCK, 0.75 * smooth((sl - 4.6 + 2.6 * (wave(x, z, 0.17, 8) - 0.5)) / 1.8)).lerp(MUD, 0.8 * (1 - smooth((p + 0.2) / 1.1))); };
  const S = 330, x0 = C.x - 185, z0 = C.z - 185; sheet(W, { x0, z0, w: S, d: S, step: 1.7, h: Hq, tone, mat: swardMat(CRAG), name: 'crater floor' });
  way(W, B0 - 2, B1 + 3, { kind: 'earth' }); yield;
  const wat = water(210, 210, { deep: 0x2a6a80, clear: 0.35, ripple: 0.03, name: 'brook' }); W.add(wat, C.x - 30, C.z - 30, { y: -0.34 });
  // over the pond the way goes on flat stones, laid under every step of the line
  { const k = new Kit(8), q = rng(88), c = posAt(86); let n = 0; for (let b = 78; b < 90; b += 0.27) { const p = posAt(b), x = p.x + (q() - 0.5) * 0.3, z = p.z + (q() - 0.5) * 0.3; if (pool(x, z) > 0.9) continue; const R = 0.95 + q() * 0.35; n++; k.add(new THREE.CylinderGeometry(R, R * 1.12, 0.75, 9), [0xb4b2aa, 0xa3a29c, 0xc2beb2, 0x94988e][Math.floor(q() * 4)], 0, x - c.x, -0.42 + q() * 0.04, z - c.z, { ry: q() * 6 }); } if (n) { const o = craft(k.geo(0.2, 0.5)); o.name = 'stones over the pond'; W.add(o, c.x, c.z); } }
  const cs = cloudSea(760, { step: 7, high: 12 }); W.add(cs, C.x, C.z, { y: -21 }); W.each((b) => { cs.visible = b > B0 - 2 && b < B1 + 2; }); yield;

  // the walls of the bowl: crags where they are steep, thickets in the folds between, single trees along the edge
  { const K = [[], [], []], T = [[], [], []]; for (let i = 0; i < 4200; i++) { const a = r() * TAU, d = 67 + r() * 46, x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d, q = L.loc(x, z); if (q.d < 30 || x + z < HOP.x + HOP.z + 10) continue; const y = Hq(x, z), sl = Math.hypot(Hq(x + 2, z) - y, Hq(x, z + 2) - y) / 2; if (sl > 0.62 && wave(x, z, 0.09, 3) > 0.6 && r() < 0.3) i < 1500 && K[i % 3].push([x, y - 1.2, z, r() * TAU, 0.5 + 1.3 * r() ** 2]); else if (wave(x, z, 0.07, 9) > 0.62 && d < 86) T[i % 3].push([x, y - 0.5, z, r() * TAU, 0.36 + r() * 0.4]); }
    K.forEach((l, i) => W.many(makeBoulder({ size: 3.4, lies: 'moss', seed: 2 + i }), l, { shadow: false })); T.forEach((l, i) => W.many(i < 2 ? paintedTree('broad', i + 1, 9) : paintedTree('cedar', 1, 10), l, { shadow: false })); } yield;
  const rock = shintai({ seed: 1 }); W.add(rock, C.x, C.z, { y: 0 }); yield;
  const trailDist = trail(W, mirrored(75, 73.2, 87), { colour: 0xe0543e, overgrown: 0.42, op: 0.9 });

  // ---- grass, long away from the way; flowers in drifts of one colour
  const src = [1, 2, 3].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 18 }).children[0]);
  grass(W, src, { x0: C.x - 130, z0: C.z - 130, w: 190, d: 190, tone, h: Hq, kinds: [[1.5, 0.7], [1.5, 1.7], [1.5, 2.3]], keep: (x, z) => { const q = L.loc(x, z); if (q.b < 69 || pool(x, z) < 1.2 || q.d > 27) return 0; return q.d < 4.6 ? 1 : 2 + (wave(x, z, 0.2, 9) > 0.55 ? 1 : 0); }, bright: 2.7 }); yield;
  const beds = []; for (const [b, s, n, w] of [[73.4, 9, 26, 3.4], [75, -8.5, 30, 3.6], [79.6, 9.5, 34, 4], [81.2, -9, 30, 3.6], [84.4, 10, 30, 3.8], [85.6, -9.5, 24, 3.2]]) for (let i = 0; i < n; i++) { const a = i * 2.4, R = w * Math.sqrt(i / n), c = L.bank(b, s), x = c.x + Math.cos(a) * R * 1.5, z = c.z + Math.sin(a) * R; if (W.gap(x, z) > 1.8 && pool(x, z) > 1.4) beds.push([x, Hq(x, z), z, a, 1.2 + r() * 0.5]); }
  W.many(M.makeFlowers({ kind: 'daisy', seed: 3, count: 4, open: true }), beds, { shadow: false }); yield;
  for (const [b, s, z] of [[72.6, -12, 2.2], [73.2, 12.5, 2.6], [76, 13, 1.4], [78.4, -11, 1.8], [80, 13.5, 1.2], [82.6, -12, 2], [84, 14, 1.5], [86.4, -11.5, 1.3]]) for (let i = 0; i < 3; i++) { const q = L.bank(b + (r() - 0.5) * 0.9, s + (r() - 0.5) * 4), k = i ? z * 0.4 : z, y = Hq(q.x, q.z); if (W.gap(q.x, q.z) > 1.4 + k && W.clear(q.x, q.z, { hw: k, H: k * 1.6, y })) W.add(makeBoulder({ size: k, lies: 'moss', seed: 1 + Math.floor(r() * 5) }), q.x, q.z, { y: y - 0.2 * k, ry: r() * TAU, solid: true }); }
  const reed = []; for (let i = 0; i < 260; i++) { const q = L.bank(72 + r() * 17, (r() - 0.5) * 50), p = pool(q.x, q.z); if (p > -0.4 && p < 0.7 && W.gap(q.x, q.z) > 2.4 && W.clear(q.x, q.z, { hw: 0.7, H: 1.6 })) reed.push([q.x, Hq(q.x, q.z) - 0.05, q.z, r() * TAU, 0.9 + r() * 0.5]); } W.many(M.makeReeds({ seed: 2 }), reed); yield;

  // ---- what answers a tap: a bed past the corner opens, the wind takes seeds from it
  const air = motes(W, { colour: 0xffffff, seed: 7, size: 0.1, op: 0.8, drift: [0.8, 0.1, -0.4] });
  for (const q of corners(B0 + 0.5, B1 + 0.5)) { const bed = []; for (let j = 0; j < 7; j++) { const a = j * 2.4, R = 0.62 * Math.sqrt(j), p = q.ahead(2.7 + Math.sin(a) * R, Math.cos(a) * R * 1.4); if (W.gap(p.x, p.z) < 1.0 || pool(p.x, p.z) < 0.6) continue; const o = M.makeFlowers({ kind: q.beat < 79 ? 'daisy' : 'cosmos', seed: 1 + j % 7, count: 5, scale: 1.35 }); o.traverse(m => { m.castShadow = false; }); W.add(o, p.x, p.z, { y: Hq(p.x, p.z), ry: a }); bed.push([o, R]); }
    const p = q.ahead(2.6), o = ring(W, q.x, q.z, { R: 6, colour: 0xfff6c8, power: 0.4 }); W.onTap(q.beat, () => { o.go(); for (const [f, R] of bed) tween(0.01, () => f.userData.react('tap', 1), R * 0.12); air.burst(p.x, 0.7, p.z, 20); }); }
  const splash = ring(W, HOP.x, HOP.z, { R: 5, y: -0.28, colour: 0xffffff, power: 0.9 }); W.at(77, () => splash.go());
}
