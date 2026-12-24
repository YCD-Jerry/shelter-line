// The shrine by night: she dances on a floor of dark boards, one lamp on her, gold where it falls. Square posts carry a roof
// that is only felt; a rope with white paper hangs between them; behind, a curtain with a plain round mark, and trees.
import * as THREE from 'three';
import { Kit, craft, mesh, box, tube, once, held, canvasTex, tween, WOOD, CLOTH, PAINT as FLAT } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { corners, midline, posAt, rng, PI, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { frame } from 'places/tokyoparts.js';
import { paintedTree } from 'places/woods.js';
import { way } from 'places/way.js';

const BOARDS = '{ float B = 1.1, s = (p.x + p.y) * 0.7071, d = (p.y - p.x) * 0.7071, row = floor(d / B), id = gH(vec2(row, 2.0)), f = fract(d / B) * B, g = gN(vec2(s * 0.6 + id * 30.0, d * 14.0)) * 0.6 + gN(vec2(s * 1.6, d * 36.0)) * 0.4; c *= mix(0.78, 1.16, id) * (0.80 + 0.36 * g); c *= 1.0 - 0.65 * gLine(min(f, B - f), 0.03); rough = 0.38; }';
const curtain = () => once('shrinecurtain', () => canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#2b2450'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d2e6'; for (let i = 0; i < 4; i++) { const x = 128 + i * 256; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * 34, 128 + Math.sin(a) * 34, 24, 0, 7); g.fill(); } g.beginPath(); g.fillStyle = '#2b2450'; g.arc(x, 128, 14, 0, 7); g.fill(); g.fillStyle = '#d8d2e6'; } }));
export function* miko(W, B0, B1) {
  const F = frame(W, B0, B1, { room: 3.0, least: 7 }), { at, put, len, left, right } = F, r = rng(12); let WL = 0, WR = 0; for (let u = -20; u < len + 30; u += 3) { WL = Math.max(WL, left(u)); WR = Math.max(WR, right(u)); } WL += 2; WR += 6;
  const mid = len / 2 + 6, LONG = len + 60, WIDE = WL + WR, SC = (WR - WL) / 2;
  const floor = mesh(new THREE.PlaneGeometry(WIDE, LONG).rotateX(-PI / 2), groundMat(BOARDS, { colour: 0x7a5638, name: 'dance floor' }), 0, 0, 0, false); floor.receiveShadow = true; floor.name = 'dance floor'; put(floor, mid, SC); { const o = mesh(new THREE.PlaneGeometry(500, 500).rotateX(-PI / 2), groundMat(PAINT.soil || PAINT.sand, { colour: 0x1c221e, name: 'yard' }), 0, 0, 0, false); o.name = 'yard'; put(o, mid, 0, -1.3); }
  way(W, B0, B1 + 1, { kind: 'boards', tint: 0x8a6242, line: 0xffd898, glow: 0.16 }); yield;
  // posts with a rail between them, along both edges and across the end
  { const k = new Kit(3), H = 9.5; k.add(box(0.62, H, 0.62, 0.05), 0x8a5a34, WOOD, 0, H / 2, 0); k.add(box(0.8, 0.5, 0.8, 0.04), 0xd8b060, FLAT, 0, 0.25, 0); k.add(box(0.9, 0.5, 0.9, 0.04), 0x6a4426, WOOD, 0, H - 0.6, 0); const post = craft(k.geo(0)), P = [], E = mid + LONG / 2; for (let u = mid - LONG / 2; u <= E; u += 8.5) for (const s of [-WL, WR]) P.push([u, s]); for (let s = -WL + WIDE / 4; s < WR - 1; s += WIDE / 4) P.push([E, s]); post.name = 'post'; for (const o of W.many(post, P.map(([u, s]) => { const q = at(u, s); return [q.x, 0, q.z, F.RY]; }))) o.userData.hard = { name: 'a post', y: 1 };
    const q = new Kit(5), S = 8.5; q.add(box(0.24, 0.24, S, 0.02), 0x8a5a34, WOOD, 0, 1.9, 0); q.add(box(0.16, 0.16, S, 0.02), 0x8a5a34, WOOD, 0, 1.0, 0); for (let i = 0; i < 7; i++) q.add(box(0.14, 1.9, 0.14, 0.01), 0x7a4e2c, WOOD, 0, 0.95, (i - 3) * 1.2); q.add(box(0.6, 0.7, S, 0.03), 0x6a4426, WOOD, 0, 8.9, 0); const rail = craft(q.geo(0)); rail.name = 'rail'; const R = []; for (let u = mid - LONG / 2 + S / 2; u < E; u += S) for (const s of [-WL, WR]) { const p = at(u, s); R.push([p.x, 0, p.z, F.RY]); } for (const o of W.many(rail, R)) o.userData.hard = { name: 'the rail', y: 1 };
    // the rope over them, white paper in zigzags hanging from it, and the lanterns
    const z = new Kit(7); for (let i = 0; i < 4; i++) z.add(box(0.34, 0.42, 0.02, 0.002), 0xfffaf0, FLAT, (i % 2 ? 0.12 : -0.05), -0.2 - i * 0.36, 0, { ry: 0.2 }); const paper = craft(z.geo(0)); paper.name = 'paper'; const Z = []; for (let u = mid - LONG / 2 + 2; u < E; u += 2.8) for (const s of [-WL, WR]) { const p = at(u, s); Z.push([p.x, 7.7, p.z, F.RY + PI / 2]); } W.many(paper, Z, { shadow: false }); for (const s of [-WL, WR]) { const a = at(mid - LONG / 2, s), b = at(E, s), T = []; for (let i = 0; i <= 40; i++) { const t = i / 40; T.push([a.x + (b.x - a.x) * t, 7.9 - 0.35 * Math.abs(Math.sin(t * PI * LONG / 8.5)), a.z + (b.z - a.z) * t]); } const o = craft(new Kit(9).add ? (() => { const y = new Kit(9); y.add(tube(T, 0.14, 120, 6), 0xe8d8a8, CLOTH); return y.geo(0); })() : null); o.name = 'rope'; W.add(o); } } yield;
  // the curtain at the far end with the mark on it, a gold screen before it
  { const o = mesh(new THREE.PlaneGeometry(WIDE, 4.2), new THREE.MeshStandardMaterial({ map: curtain(), roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, false); o.name = 'curtain'; put(o, mid + LONG / 2 - 0.4, SC, 6.6, PI); }
  { const lamp = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb860, emissiveIntensity: 1.5, roughness: 0.8 }), L = [], EYES = [false, true].flatMap(t => Array.from({ length: 30 }, (_, i) => poseAt(focusAt(B0 - 0.9 + i * 0.25, t), 0, B0 - 0.9 + i * 0.25, t).p)), g = mesh(new THREE.SphereGeometry(0.62, 16, 12).scale(1, 1.3, 1), lamp, 0, 0, 0, false); g.name = 'paper lamp'; for (let u = mid - LONG / 2 + 4.2; u < mid + LONG / 2; u += 8.5) for (const s of [-WL + 0.1, WR - 0.1]) { const p = at(u, s); if (EYES.some(q => Math.hypot(q[0] - p.x, q[1] - 6, q[2] - p.z) < 3)) continue; L.push([p.x, 6.0, p.z]); if (W.lamp && L.length % 2) W.lamp(p.x, p.z, { colour: 0xffb060, R: 9, k: 0.7 }); } W.many(g, L, { shadow: false }); } yield;
  { const T = [[], []]; for (let i = 0; i < 90; i++) { const u = -30 + r() * 150, s = (r() < 0.5 ? -1 : 1) * (Math.max(WL, WR) + 9 + r() * 40), p = at(u, s); T[i % 2].push([p.x, -1.4, p.z, r() * TAU, 0.9 + r() * 0.5]); } for (let i = 0; i < 40; i++) { const p = at(len + 48 + r() * 40, (r() - 0.5) * 80); T[i % 2].push([p.x, -1.4, p.z, r() * TAU, 1 + r() * 0.5]); } T.forEach((l, i) => W.many(paintedTree('cedar', i + 1, 15), l, { shadow: false })); }
  const lit = stretch(W, B0, B1, { colour: 0xfff0c0, power: 0.85 });
  for (const q of corners(B0, B1)) { W.onTap(q.beat, () => lit.go(q)); }
  yield; return F;
}
