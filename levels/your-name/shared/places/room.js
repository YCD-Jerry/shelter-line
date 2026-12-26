// Her room, in an old house in the mountains, early in the morning. A long hall of mats, cut open like a doll's house: on the
// left painted doors toward the house, on the right paper doors toward the garden, all of them shut when she wakes. Every tap
// slides the pair she comes to apart, and lets the morning in; through them one sees the garden, and the round lake far below.
//
//   yield* room(W, b0, b1, { stand, cord })     for the light room or waking (lights.js). Everything on the far side stays shut
//     stand   beat beside which the braiding stand is, a cord running from it along the way (false: none)
import * as THREE from 'three';
import { mesh, tween, ease, held, once, canvasTex, Kit, craft, box, WOOD, PAINT as FLAT } from 'models/core.js';
import { makeLowTable, makeFloorCushion, makePaperLamp } from 'models/japan.js';
import { makeChest, makeBooks, makePotFlower } from 'models/room.js';
import { makeStoneLantern } from 'models/shrine.js';
import * as M from 'models/plants.js';
import { groundMat, PAINT } from '../engine/ground.js';
import { water, shafts } from '../engine/skies.js';
import { reflects } from '../engine/mirror.js';
import { own, sheet, ring, wave, rng, smooth, PI, TAU, S2 } from './land.js';
import { TATAMI, doors, wallLeaves, paintedWall, braidStand, futon, dresser, foldingScreen, robeRack } from './house.js';
import { ribbon } from './cord.js';
import { swardMat } from './sward.js';
import { paintedTree } from './woods.js';
import { motes } from './air.js';
import { way } from './way.js';

const turned = (s) => `{ vec2 pw = p; vec2 p = vec2(pw.x + pw.y, pw.y - pw.x) * 0.70711; ${s} }`;        // the same floor, laid along the hall
const LEFT = -9.2, RIGHT = 8.4, HIGH = 5.2, TOP = 7.9, DARK = 0x6b4a34;
const shine = () => once('matlight', () => canvasTex(64, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.filter = 'blur(3px)'; g.fillRect(7, 0, w - 14, h); }));

export function* room(world, b0, b1, { stand = b0 + 1, seed = 1 } = {}) {
  const { W, B0, B1, u, midline, corners } = own(world, b0, b1, 0), r = rng(seed * 17), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82, E0 = B0 - 4, E1 = B1 + 1.2, face = (b) => L.bank(b, 0).ry;
  // ---- the floor: mats, a veranda of worn boards along the garden
  const strip = (s0, s1, y, mat, name) => { const V = [], I = [], n = Math.ceil((E1 - E0) * 2); for (let i = 0; i <= n; i++) { const b = E0 + (E1 - E0) * i / n; for (const s of [s0, s1]) { const q = L.bank(b, s); V.push(q.x, y, q.z); } if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(I.reverse()); g.computeVertexNormals(); } const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); return o; };
  strip(LEFT - 0.1, RIGHT + 0.1, 0, groundMat(turned(TATAMI), { colour: 0xd9cc9c, name: 'mats' }), 'floor');
  { const c = L.bank(B0, RIGHT), k = new Kit(5); for (let b = E0, i = 0; b < E1; b += 0.5, i++) for (let j = 0; j < 4; j++) { const q = L.bank(b + 0.25, RIGHT + 0.5 + j * 0.62); k.add(box(0.58, 0.2, 3.0, 0.02), [0xa87a4e, 0x9a6d43, 0xb58658][(i + j) % 3], WOOD, q.x - c.x, -0.08, q.z - c.z, { ry: q.ry }); } const o = craft(k.geo(0.05)); o.name = 'veranda'; W.add(o, c.x, c.z); } yield;
  way(world, b0 - 1, b1 + 1, { kind: 'boards', tint: 0x9c6a44, glow: 0.24 });

  // ---- the two walls, in bays of 4.7 m. Over the doors clay and timber; behind the painted doors the house goes on
  const BAY = 4.75, N = Math.ceil((E1 - E0) * 5.82 / BAY), over = (lit) => { const k = new Kit(9), h = TOP - HIGH - 0.4; k.add(box(BAY, h, 0.2, 0.01), lit ? 0xfff0cc : 0xf0dfbc, FLAT, 0, HIGH + 0.4 + h / 2, 0); for (const [y, t] of [[HIGH + 0.3, 0.42], [TOP, 0.44]]) k.add(box(BAY + 0.1, t, 0.44, 0.03), DARK, WOOD, 0, y, 0); for (let i = 0; i < 4; i++) k.add(box(i ? 0.16 : 0.44, i ? h : TOP, i ? 0.3 : 0.5, 0.03), DARK, WOOD, -BAY / 2 + i * BAY / 4, i ? HIGH + 0.4 + h / 2 : TOP / 2, 0); if (lit) k.add(box(BAY, 0.07, 0.3, 0), DARK, WOOD, 0, HIGH + 1.5, 0); const o = craft(k.geo(0.1)); o.name = 'house wall'; o.userData.hangs = 'on the posts'; return o; };
  const A = [], C = [], pairs = []; for (let i = 0; i < N; i++) { const b = E0 + (i + 0.5) * BAY / 5.82, ql = L.bank(b, LEFT), qr = L.bank(b, RIGHT), rl = ql.ry - PI / 2, rr = qr.ry + PI / 2;
    if (W.gap(ql.x, ql.z) > 2.6 && W.clear(ql.x, ql.z, { hw: BAY / 2, hd: 0.4, H: TOP, ry: rl })) { A.push([ql.x, 0, ql.z, rl, 1]); const o = i % 3 === 1 ? paintedWall({ n: 4, height: HIGH, seed: 1 + i % 3 }) : wallLeaves(4, HIGH); o.scale.x = BAY / 7.6; W.add(o, ql.x, ql.z, { ry: rl }); }
    if (W.gap(qr.x, qr.z) > 2.6 && W.clear(qr.x, qr.z, { hw: BAY / 2, hd: 0.4, H: TOP, ry: rr })) { C.push([qr.x, 0, qr.z, rr, 1]); const o = doors({ width: BAY - 0.4, height: HIGH }); W.add(o, qr.x, qr.z, { ry: rr }); pairs.push({ b, o, x: qr.x, z: qr.z, ry: rr }); }
    if (i % 6 === 5) yield; }
  W.many(over(false), A); W.many(over(true), C);
  // (beyond the painted doors the next room and its boards: the house does not end at the wall)
  strip(LEFT - 8.5, LEFT - 0.1, -0.03, groundMat(turned(TATAMI), { colour: 0xb9ad84, name: 'mats' }), 'next room'); strip(LEFT - 10.5, LEFT - 8.5, -0.01, groundMat(turned(PAINT.planks), { colour: 0x9a6d43, name: 'boards' }), 'corridor'); yield;

  // ---- the garden, a slope of trees, the round lake far down, the hills behind it
  const S = len + 560, X0 = MID.x - S / 2 - 60, Z0 = MID.z - S / 2 + 60, edge = (x, z) => Math.min(x - X0, z - Z0, X0 + S - x, Z0 + S - z);      // the ground sinks before its edge, so that no cut is seen
  const K = L.bank((B0 + B1) / 2 + 5, 150), FAR = L.mid(E1),
    // metres to the right of the hall; past its end the two sides run into each other instead of meeting in a cliff
    side = (x, z) => { const d = L.loc(x, z).r, s = smooth(((x - FAR.x + z - FAR.z) * S2) / 40), l = (z - FAR.z - x + FAR.x) * S2; return d + (d < 0 ? Math.max(d, Math.min(0, l)) - d : Math.min(d, Math.max(0, l)) - d) * s; },
    H = (x, z) => { const d = side(x, z), n = wave(x, z, 0.09, 3), low = 34 * smooth((80 - edge(x, z)) / 80); if (d < 0) return -1.2 - low + 9 * smooth((-d - 24) / 40) * (0.6 + 0.8 * wave(x, z, 0.03, 6)); return -0.7 + 0.9 * (n - 0.45) * smooth((d - 13) / 6) - 13 * smooth((d - 24) / 30) - 7 * smooth((94 - Math.hypot(x - K.x, z - K.z)) / 14) + 46 * smooth((d - 235) / 90) * (0.4 + wave(x, z, 0.02, 4)) - low; };
  const M1 = new THREE.Color(0x7fa24c), M2 = new THREE.Color(0x4f7d42), FOR = new THREE.Color(0x4a7448), tone = (x, z, c) => { const d = L.loc(x, z).r; c.copy(M1).lerp(M2, smooth(wave(x, z, 0.21, 4) * 1.6 - 0.5)); return d > 30 || d < -24 ? c.lerp(FOR, 0.7) : c; };
  const SEEN = []; { SEEN.push(sheet(W, { x0: X0, z0: Z0, w: S, d: S, step: 5, h: (x, z) => H(x, z) - (L.loc(x, z).r > -23 && L.loc(x, z).r < 13 ? 1.2 : 0), tone, mat: swardMat(), name: 'garden' })); const w = water(200, 200, { deep: 0x1f5a78, clear: 0.34, ripple: 0.030, mirror: 0.92, name: 'lake below' }); W.add(w, K.x, K.z, { y: -17.6 }); reflects(W, SEEN, b0, b1, -17.6); } yield;
  { const T = [[], [], []]; for (let i = 0; i < 620; i++) { const right = r() < 0.6, s = right ? 27 + 34 * r() : -26 - 50 * r(), q = L.bank(E0 - 8 + r() * (E1 - E0 + 34), s), y = H(q.x, q.z), k = 0.8 + r() * 0.6; if (!W.clear(q.x, q.z, { hw: 3, H: 9 * k, y })) continue; T[i % 3].push([q.x, y - 0.4, q.z, r() * TAU, k]); } for (let i = 0; i < 240; i++) { const q = L.bank(E0 - 10 + r() * (E1 - E0 + 60), 250 + r() * 60), a = r() * TAU, k = 2 + r(); if (edge(q.x, q.z) > 8) T[i % 3].push([q.x, H(q.x, q.z) - 1, q.z, a, k]); } [paintedTree('broad', 1, 9), paintedTree('cedar', 1, 10), paintedTree('broad', 2, 9)].forEach((o, i) => SEEN.push(...W.many(o, T[i], { shadow: false }))); } yield;
  { const az = [], bu = []; for (let i = 0; i < 70; i++) { const q = L.bank(E0 + r() * (E1 - E0 + 3), 13 + 11 * r()), p = [q.x, H(q.x, q.z) - 0.05, q.z, r() * TAU, 0.8 + r() * 0.6]; if (W.clear(q.x, q.z, { hw: 1, H: 2, y: p[1] })) (wave(q.x, q.z, 0.16, 7) > 0.52 ? az : bu).push(p); } W.many(M.makeAzalea({ seed: 1 }), az); W.many(M.makeBush({ seed: 3 }), bu); for (let b = E0 + 2; b < E1; b += 5.5) { const q = L.bank(b, 14.5), y = H(q.x, q.z); if (W.clear(q.x, q.z, { hw: 1, H: 3.4, y })) W.add(makeStoneLantern({ seed: 1 }), q.x, q.z, { y, ry: q.ry }).scale.setScalar(1.25); } } yield;

  // ---- a tap: the pair of doors beside the next bend slides apart and the morning falls in on the mats
  const air = motes(W, { colour: 0xffe6b8, seed: 2, size: 0.07, n: 220, op: 0.9, drift: [0.06, 0.05, -0.05] }), free = new Set(pairs);
  for (const q of corners(B0, B1 + 0.5)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0xffe2ac, power: 0.3 }), d = [...free].map(p => [Math.abs(p.b - q.b - 1.3), p]).sort((a, b) => a[0] - b[0])[0]; let hit = null;
    if (d && d[0] < 1.2) { const p = d[1]; free.delete(p); const m = new THREE.MeshBasicMaterial({ map: shine(), color: 0xffdc9c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), g = new THREE.PlaneGeometry(2.6, 11).rotateX(-PI / 2).translate(0, 0.05, 5.6), l = mesh(g, m, 0, 0, 0, false), st = held({ k: 0 }); l.name = 'light on the mats'; W.add(l, p.x, p.z, { ry: p.ry + (Math.cos(p.ry) * (q.x - p.x) + Math.sin(p.ry) * (q.z - p.z) < 0 ? PI : 0) }); hit = () => { p.o.userData.react(); tween(0.8, t => { st.k = ease.out(t); m.opacity = 0.6 * st.k; l.scale.x = 0.1 + 0.9 * st.k; }); air.burst(p.x, 0.8, p.z, 14); }; }
    W.onTap(q.beat, () => { o.go(); if (hit) hit(); }); } yield;

  // ---- where somebody lives: a bed just left, a low table with cushions, a dresser, screens, books in piles
  const set = (list, b, s, ry) => { if (b < B1 + 0.5) W.group(list, 0, 0, 0, { spot: L.bank(b, s), ry: face(b) + ry, room: 0.7, reach: 5, maybe: true }); };
  for (let b = B0; b < B1; b += 15) { if (b === B0) set([[futon({ seed: 1 }), 0, 0], [makePaperLamp({ light: true }), 2.7, -1.6], [makeBooks({ seed: 3, count: 3 }), 2.4, 0.6, 0.5]], b + 1.6, -6.3, PI / 2); set([[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 1 }), 0, 2.2], [makeFloorCushion({ seed: 2 }), 2.4, 0.2, 1.5]], b + 4.2, 5.8, 0); set([[dresser({}), 0, 0], [makeFloorCushion({ seed: 4 }), 0, 1.9]], b + 5.2, -7.2, -PI / 2); set([[foldingScreen({ n: 4, seed: 1 }), 0, 0]], b + 7.6, -7.2, -PI / 2 + 0.3); set([[makeChest({ seed: 2 }), 0, 0], [makePaperLamp({ light: true }), 2.6, 0.2]], b + 10, -7.4, -PI / 2); set([[robeRack({ seed: 1 }), 0, 0]], b + 9, 6.4, PI / 2); set([[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 5 }), 0.2, 2.2, 0.2], [makeBooks({ seed: 7, count: 4 }), 2.5, 0.6, 0.4]], b + 13, -7, -PI / 2); yield; }
  for (let b = B0 + 0.8, i = 0; b < B1; b += 2.1, i++) { const o = i % 3 === 0 ? makeFloorCushion({ seed: i }) : i % 3 === 1 ? makeBooks({ seed: i + 20, count: 1 + i % 3 }) : makePotFlower({ seed: i, open: true }); W.group([[o, 0, 0, r() * 6]], 0, 0, 0, { spot: L.bank(b, (i % 2 ? 1 : -1) * (4.8 + r() * 1.6)), reach: 1.8, room: 0.8, maybe: true }); }
  if (stand !== false) { const b = u(stand), st = braidStand({ seed: 1 }), at = W.group([[st, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, -5.4), ry: face(b), room: 0.8, reach: 3, maybe: true }); st.scale.setScalar(1.35); if (at) { for (let i = 0; i < 4; i++) W.at(b + i, () => st.userData.react()); const pts = [[at.x, 0.4, at.z]]; for (let q = b + 0.6; q < Math.min(B1, b + 14); q += 0.5) { const p = L.bank(q, -4.6 + 0.8 * Math.sin(q * 1.3)); pts.push([p.x, 0.14, p.z]); } W.add(ribbon(pts, { width: 0.1, sway: 0, tight: 0.8 })); } }
  { const l = []; for (let b = B0; b < B1; b += 5) { const q = L.bank(b, 3); l.push([q.x, q.z, 4.5, 12]); } W.add(shafts(l, { colour: 0xffe2b0, op: 0.12, lean: [0.25, 1.1] })); }
  yield; return { L, H, pairs };
}
