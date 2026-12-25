// A little square, left open in a row of houses: an old zelkova with a bench round its foot, seats before a hedge, hoops that keep the
// bicycles out. In a narrow street the sun that comes in over such a gap is often all the sun the road gets: leave it where the light should fall.
//
//   const crowns = crownsOf(W, F, [[u, s, size], ...])       which of these trees may stand there (none before the way or the lens): ask first, their
//                                                            shade belongs into the street's sunMap: leaves: crowns.map((c) => c.shade)
//   yield* littleSquare(W, F, { from, to, front, depth: 18, lay, crowns })
//       F: the street's frame (tokyoparts.js)      from, to: along the street      front: where its open side is, metres left of the middle (positive)
//       lay: the street's ground (streetside.js ground), so that the houses' shade lies on it too
//       rest: which way those on the bench look, and what they do: [[angle, own], ...], own as in folk.js; [] nobody
// Twice life size like the people (size.js).
import * as THREE from 'three';
import { Kit, craft, mesh, box, cyl, lathe, once, WOOD, PAINT as FLAT } from 'models/core.js';
import { makeBench } from 'models/play.js';
import { broad } from 'models/broad.js';
import { likeness, plantOut } from 'models/leaves.js';
import { BRICK } from './streetside.js';
import { hedge } from './hedge.js';
import { hoop, parkClock, drinkingTap } from './pocketpark.js';
import { crowd } from './folk.js';
import { PI, TAU } from './land.js';

const { sin, cos } = Math, STONE = 0xc2bdb0, HIGH = 13, WIDE = 6.0, GREENS = [[0x6d9440, 0x55803a], [0x7a9c42, 0x5f873a], [0x668f3e, 0x4f7a38]];

export const crownsOf = (W, { at }, list, { y = 0.24 } = {}) => list.map(([u, s, k = 1], i) => { const q = at(u, s); return { x: q.x, z: q.z, u, s, k, i, shade: [q.x, q.z, WIDE * k * 0.76, HIGH * k * 0.68] }; }).filter(({ x, z, k }) => W.clear(x, z, { hw: WIDE * k * 0.86, H: HIGH * k, low: HIGH * k * 0.36, y }) && W.clear(x, z, { hw: 0.6, H: HIGH * k * 0.4, y }));

// a bench that runs round a trunk: slats on iron feet, and within it the stone rim of the bed. Whoever sits on it has his feet 2.62 m from its middle
export const ringBench = () => once('bench round a tree', () => { const k = new Kit(31), n = 22, h = 0.80; k.add(lathe([[1.62, 0], [1.62, 0.46], [1.34, 0.50], [1.30, 0.40], [1.30, 0]], 36), STONE, FLAT); k.add(cyl(1.32, 1.32, 0.06, 30), 0x4c3d2e, FLAT, 0, 0.38, 0);
  for (const [r, w] of [[1.92, 0.20], [2.16, 0.20], [2.40, 0.20]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; k.add(box(TAU * r / n - 0.012, 0.07, w, 0.012), 0xa8743f, WOOD, sin(a) * r, h, cos(a) * r, { ry: a, v: 0.22 }); }
  for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * TAU; k.add(box(0.07, h - 0.05, 0.60, 0.015), 0x37423f, FLAT, sin(a) * 2.15, (h - 0.05) / 2, cos(a) * 2.15, { ry: a }); } const o = craft(k.geo(0.2)); o.name = 'bench round a tree'; return o; });

export function* littleSquare(W, F, { from, to, front, depth = 18, y = 0.24, lay, crowns = [], rest = [[2.55, { who: 'oldM', pose: 'read' }], [-2.15, { who: 'casualF', pose: 'sit' }]], seed = 5 } = {}) {
  const { at, put, RY } = F, mid = (from + to) / 2, l = to - from;
  // ---- the ground: bricks in a frame of stone, open toward the street
  const floor = mesh(new THREE.PlaneGeometry(depth, l).rotateX(-PI / 2), lay(BRICK, { colour: 0xc09a80, name: 'square brick' }), 0, 0, 0, false); floor.name = 'square'; put(floor, mid, -(front + depth / 2), y + 0.012);
  { const k = new Kit(6), bar = (w, d, u, out, h) => k.add(box(w, h, d, 0.03), STONE, FLAT, out, h / 2, u); bar(0.5, l, mid, front + 0.25, 0.03); for (const u of [from + 0.15, to - 0.15]) bar(depth, 0.3, u, front + depth / 2, 0.2); const o = craft(k.geo(0)); o.name = 'rim of the square'; o.castShadow = false; put(o, 0, 0, y); } yield;      // (put at 0, 0 a thing's z runs along the street, its x to the left)
  // ---- the trees, a bench round the first
  crowns.forEach(({ x, z, k, i }) => { const t = broad({ kind: 'keyaki', seed: seed + i * 3, height: HIGH * k, from: 0.36, bole: 0.26, wide: WIDE * k, odd: 0.32, near: 30, bark: 0x9cb2c4, ...likeness(GREENS[i % 3]) }); t.name = 'zelkova'; plantOut(W, t, [[x, y, z, i * 2.1 + 0.6, 1]], { apart: true, stem: 0.55 }); const b = ringBench().clone(); b.scale.setScalar(k > 0.85 ? 1 : 0.72); W.add(b, x, z, { y, solid: [2.4, 2.4] }); }); yield;
  // ---- seats before the hedge; hoops along the open side, a clock, a tap to drink from
  { const s1 = -(front + depth - 1.1), line = [[from + 1.0, -(front + 3.2)], [from + 1.0, s1], [to - 1.0, s1], [to - 1.0, -(front + 3.2)]].map(([u, s]) => { const q = at(u, s); return [q.x, q.z]; }), o = hedge(line, { h: 1.9, w: 1.3, seed: 8, thick: 7, step: 0.9 }); W.add(o, 0, 0, { y }); }
  for (const u of [from + l * 0.30, from + l * 0.70]) { const q = at(u, -(front + depth - 2.6)); if (W.gap(q.x, q.z) > 3) put(makeBench({ seed: 2 }), u, -(front + depth - 2.6), y, PI / 2, { solid: true }); }
  for (let u = from + 2.0; u < to - 1; u += 3.1) if (Math.abs(u - mid) > 2.2) { const q = at(u, -(front + 0.4)); if (W.gap(q.x, q.z) > 2.4 && W.clear(q.x, q.z, { hw: 0.9, H: 1.5, y })) put(hoop().clone(), u, -(front + 0.4), y, PI / 2); }
  for (const [u, s] of [[from + 2.4, -(front + 2.2)], [to - 2.4, -(front + 2.2)], [from + 2.4, -(front + depth - 4)], [to - 2.4, -(front + depth - 4)]]) { const q = at(u, s); if (!W.clear(q.x, q.z, { hw: 0.9, H: 9, y }) || crowns.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < WIDE * c.k + 1.2)) continue; put(parkClock(), u, s, y, PI / 2 + 0.3); break; }      // (a clock one can read, not one among the leaves)
  put(drinkingTap().clone(), from + 3.4, -(front + 5.0), y, 0.5, { solid: [1, 1] }); yield;
  // ---- those who rest here
  if (crowns[0] && rest.length) crowd(W, rest.map(([a, own]) => [crowns[0].x + sin(a + RY) * 2.62, crowns[0].z + cos(a + RY) * 2.62, a + RY, 0, 1, own, y]), { seed, y, wear: 'town', fine: 20 });
}
