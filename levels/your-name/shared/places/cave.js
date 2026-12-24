// Inside the rock: a cleft with walls close on both sides, black overhead. Stones along the way light up one by one just
// before the line gets there, so that one sees a few steps and no more.
//
//   yield* cave(W, b0, b1, { seed, bottles })     for the light cave (lights.js); bottles: the beat beside which the two offering bottles stand
//   Its two ends are open: put door(W, { kind: 'stone', ... }) there (door.js)
import * as THREE from 'three';
import { mesh, once, held, tween, ease, Kit, craft, lathe, tube, GLAZE, CLOTH } from 'models/core.js';
import { makeCrystals } from 'models/crystals.js';
import { crackGeo, cliffGeo, rockFinish } from 'models/rocks.js';
import { own, sheet, ring, wave, rng, smooth, PI, TAU } from './land.js';
import { groundMat } from '../engine/ground.js';
import { motes } from './air.js';
import { way } from './way.js';

const FLOOR = `{ float n = gN(p * 0.6) * 0.5 + gN(p * 2.4) * 0.5, a = abs(gN(p * 0.45 + 9.0) - 0.5) * 2.0; c *= 0.70 + 0.5 * n + 0.12 * gN(p * 9.0) * fine; c *= 1.0 - 0.4 * gLine(a, 0.06) * fine; rough = mix(0.95, 0.35, smoothstep(0.55, 0.75, gN(p * 0.25 + 30.0)) * smoothstep(0.02, 0.06, c.r)); }`;
const rock = () => once('caverock', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0x86828a, vertexColors: true, roughness: 0.9 }), { dust: 0x4a5a5c, dustK: 0, crack: 0x14161c, bump: 1.4, size: 4 }));
// what a shrine offers: a white flask, a red cord round its neck
export function bottle() {
  const k = new Kit(2); k.add(lathe([[0, 0], [0.42, 0], [0.45, 0.06], [0.37, 0.20], [0.46, 0.55], [0.64, 1.02], [0.76, 1.45], [0.74, 1.72], [0.56, 1.95], [0.30, 2.10], [0.19, 2.26], [0.17, 2.56], [0.25, 2.68], [0.2, 2.68], [0.12, 2.55]], 30), 0xf4efe6, GLAZE);
  for (const y of [2.32, 2.40]) k.add(new THREE.TorusGeometry(0.215, 0.055, 7, 22).rotateX(PI / 2), 0xd8301e, CLOTH, 0, y, 0); k.add(tube([[0.16, 2.34, 0.14], [0.45, 2.12, 0.42], [0.72, 1.6, 0.6], [0.62, 0.8, 0.8], [0.8, 0.12, 1.2]], 0.045, 18, 6), 0xd8301e, CLOTH);
  const o = craft(k.geo(0.12, 0.5)); o.name = 'offering bottle'; return o;
}
export function* cave(world, b0, b1, { seed = 1, bottles = null } = {}) {
  const { W, B0, B1, u, midline, corners } = own(world, b0, b1, 0), r = rng(seed * 31), L = midline(B0, B1, { w: 4 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82, S = len * 0.72 + 70;
  const G = new THREE.Color(0x5a565c), G2 = new THREE.Color(0x44424c); sheet(W, { x0: MID.x - S / 2, z0: MID.z - S / 2, w: S, d: S, step: 1.6, h: (x, z) => { const f = smooth((W.gap(x, z) - 2.4) / 4); return f && f * (0.9 * wave(x, z, 0.3, 2) + 5 * smooth((L.off(x, z) - 9) / 9)); }, tone: (x, z, c) => c.copy(G).lerp(G2, wave(x, z, 0.2, 3)).multiplyScalar(1 - 0.985 * smooth((L.off(x, z) - 11) / 5)), mat: groundMat(FLOOR, { name: 'cave floor' }), name: 'cave floor' }); yield;
  way(world, b0 - 1, b1 + 1, { kind: 'stone', tint: 0xb8b6c0, glow: 0.24 });
  // the walls: tall cleft rock, edge to edge, further out where they would stand before the camera
  const V = [0, 1, 2].map(k => once('cavewall' + k, () => { const g = cliffGeo(8.5, 12 + 2 * k, 4, 40 + k * 3, 1), p = g.attributes.position, c = g.attributes.color; if (c) for (let i = 0; i < p.count; i++) { const f = 0.015 + 0.985 * (1 - smooth((p.getY(i) - 3.5) / 6)); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } return g; })); let i = 0; for (let b = B0 - 3; b < B1 + 4; b += 1.05) for (const s of [-1, 1]) for (const d of [8.4, 10.5, 13, 16]) { const q = L.bank(b, s * (d + r() * 0.8)), k = i++ % 3, ry = q.ry + PI / 2 + (r() - 0.5) * 0.3, H = 15; if (W.gap(q.x, q.z) < 5.2 || !W.clear(q.x, q.z, { hw: 4.2, hd: 2.6, H, ry })) continue; W.add(mesh(V[k], rock()), q.x, q.z, { ry, y: -0.4 }).name = 'cave wall'; break; } yield;
  { const l = [[], [], []]; for (let j = 0; j < 90 * Math.max(1, len / 60); j++) { const q = L.bank(B0 - 2 + r() * (B1 - B0 + 4), (r() < 0.5 ? -1 : 1) * (4.6 + r() * 5)), k = 0.25 + 0.8 * r() ** 2; if (W.gap(q.x, q.z) < 2.2 + k) continue; l[j % 3].push([q.x, 0.25 * k, q.z, r() * TAU, k]); } l.forEach((a, k) => { const o = mesh(once('cavestone' + k, () => crackGeo(210 + k * 5, 14, 11)), rock()); o.name = 'stone'; for (const m of W.many(o, a)) m.userData.hard = { name: 'stone' }; }); } yield;
  // crystals in the feet of the walls, dark until the line is near; the light goes along with it, two beats ahead
  const air = motes(W, { colour: 0x9fd4ff, seed: 3, size: 0.07, n: 120, op: 0.5, drift: [0.05, 0.08, 0.02] });
  for (let b = B0 + 0.4, j = 0; b < B1; b += 1.5, j++) { const q = L.bank(b, (j % 2 ? 1 : -1) * 5.6), c = makeCrystals({ seed: 1 + j % 4, scale: 0.62 }), at = W.group([[c, 0, 0, r() * 6]], 0, 0, 0, { spot: q, room: 0.4, reach: 2.4, maybe: true }), l = W.lamp(at ? at.x : q.x, at ? at.z : q.z, { colour: j % 3 ? 0x8fc4ff : 0xffcf9a, reach: 10, on: false }); W.at(b - 1.8, () => l.light(0.5)); }
  if (bottles !== null) { const b = u(bottles), at = W.group([[bottle(), -0.95, 0, 0.5], [bottle(), 0.95, 0.2, 2.2]], 0, 0, 0, { spot: L.bank(b, 4.6), ry: L.bank(b, 0).ry - PI / 2, room: 0.4, reach: 3, maybe: true }); if (at) { const l = W.lamp(at.x, at.z, { colour: 0xffd9a0, reach: 9, on: false }); W.at(b - 2, () => l.light(0.8)); } }
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0x9fd0ff, power: 0.5 }), p = q.ahead(2.4); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 14); }); }
  yield; return { L };
}
