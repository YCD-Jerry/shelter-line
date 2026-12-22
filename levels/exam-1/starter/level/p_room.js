// An old house in the mountains, very early. She wakes with a cord half braided; it runs from the stand along the way she
// goes. Every tap slides a pair of paper doors apart and lets the morning in. Bright: paper and the light on the mats.
// Quiet: the dark beams. One accent: the red cord.
import * as THREE from 'three';
import { tween, ease, held, mesh, glowTex, canvasTex, once, Kit, craft, box, WOOD } from 'models/core.js';
import { makeLowTable, makeFloorCushion, makePaperLamp } from 'models/japan.js';
import { makeChest, makeBooks, makeBlanket, makeBox } from 'models/room.js';
import { makePotFlower } from 'models/room.js';
import * as M from 'models/plants.js';
import { groundMat } from '../engine/ground.js';
import { midline, corners, ring, rng, wave, posAt, clamp, smooth, lerp, PI, TAU } from './land.js';
import { TATAMI, doors, wallLeaves, braidStand, futon, dresser } from './house.js';
import { ribbon } from './cord.js';
import { water, SKY } from './sky.js';
import { motes } from './air.js';

const B0 = -4, B1 = 16;
export function* room(W) {
  const r = rng(4), L = midline(B0, B1, { w: 4 }), c = posAt(6);
  const floor = mesh(new THREE.PlaneGeometry(150, 150).rotateX(-PI / 2), groundMat(TATAMI, { colour: 0xc6b684, name: 'mats' }), 0, 0, 0, false); floor.name = 'floor'; W.add(floor, c.x, c.z); yield;
  // ---- the answers: a pair of doors straight ahead of every corner; they part, the sun lies through them on the mats
  const shaft = once('doorlight', () => canvasTex(64, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.filter = 'blur(3px)'; g.fillRect(7, 0, w - 14, h); }));
  const air = motes(W, { colour: 0xffe6b8, seed: 2, size: 0.07, n: 200, op: 0.9, drift: [0.06, 0.05, 0.05], up: 1.6 });
  for (const q of corners(3.5, 15.9)) {
    let at = null, D = null; for (const [w, h, f] of [[7.2, 5, 4], [5.6, 4.2, 3.6], [4.4, 3.4, 3.2]]) { const p = q.ahead(f); D = doors({ width: w, height: h }); at = W.group([[D, 0, 0, 0]], 0, 0, 0, { spot: p, ry: q.ry, room: 0.5, reach: 0.5, maybe: true }); if (at) { D.userData.w = w; break; } }
    const o = ring(W, q.x, q.z, { R: 5, colour: 0xffe2ac, power: 0.3 }); if (!at) { const f = makePotFlower({ seed: Math.floor(q.beat), scale: 1.2 }), p = q.ahead(2.6); W.group([[f, 0, 0, q.ry]], 0, 0, 0, { spot: p, room: 0.4, reach: 1.5, maybe: true }); W.onTap(q.beat, () => { o.go(); f.userData.react('tap', 1); }); continue; }
    const m = new THREE.MeshBasicMaterial({ map: shaft, color: 0xffdca0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), g = new THREE.PlaneGeometry(D.userData.w * 0.5, 7).rotateX(-PI / 2).translate(0, 0.04, 3.6), l = mesh(g, m, 0, 0, 0, false); l.name = 'light on the mats'; const sc = held({ k: 0 }); W.add(l, at.x, at.z, { ry: q.ry }); l.scale.set(0.1, 1, 1);
    W.onTap(q.beat, () => { D.userData.react(); o.go(); air.burst(at.x, 0.8, at.z, 14); tween(0.7, t => { sc.k = ease.out(t); m.opacity = 0.62 * sc.k; l.scale.x = 0.1 + 0.9 * sc.k; }); });
  } yield;
  // ---- the stand, and the cord that runs from it along the way
  const s0 = posAt(-3.2), st = braidStand({ seed: 1 }); st.scale.setScalar(1.35); W.add(st, s0.x + 3.5, s0.z + 5.0, { solid: true }); for (const b of [0, 1, 2, 3]) W.at(b, () => st.userData.react()); const pts = []; for (let b = -3; b <= 17; b += 0.5) { const q = L.bank(b, 3.4 + 1.5 * Math.sin(b * 0.8) + 0.5 * Math.sin(b * 2.1)); let x = q.x, z = q.z; for (let k = 0; k < 14 && W.gap(x, z) < 1.1; k++) { x -= 0.3; z += 0.3; } pts.push([x, 0.14, z]); } pts[0] = [s0.x + 4.5, 0.24, s0.z + 5.6]; W.add(ribbon(pts, { width: 0.13, sway: 0, tight: 0.8 }), 0, 0); yield;
  // ---- sets, where somebody lives: a bed just left, a table with cushions, a dresser, books and boxes on the floor
  const set = (list, b, f, s, ry, o = {}) => W.group(list, b, f, s, { ry, room: 0.9, reach: 5, ...o }), lk = (s) => (s < 0 ? 1 : -1) * 0; const LEFT = PI * 0.25, RIGHT = -PI * 0.75;
  set([[futon({ seed: 1 }), 0, 0], [makePaperLamp({ light: true }), 2.7, -2.2], [makeBooks({ seed: 3, count: 3 }), 2.6, 0.2, 0.5]], 0.5, 1, -8, PI * 0.35); set([[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 1 }), 0, 2.6], [makeFloorCushion({ seed: 2 }), 2.7, 0.2, 1.5], [makeFloorCushion({ seed: 3, count: 2 }), -2.9, -0.6, 0.4]], 4.6, 2, 8.5, 0.3); set([[dresser({}), 0, 0], [makeFloorCushion({ seed: 4 }), 0, 2.2], [makeBox({ seed: 2 }), 2.4, 0.4, 0.3]], 5.4, 2, -8.5, -PI * 0.3 + PI * 0.55); set([[makeChest({ seed: 2 }), 0, 0], [makePaperLamp({ light: true }), 3, 0.2], [makeBlanket({}), -3, 0.6, 0.3]], 8.8, 3, 8, -PI * 0.75); set([[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 5 }), 0.2, 2.5, 0.2], [makeBooks({ seed: 7, count: 4 }), 2.8, 0.6, 0.4]], 11, 3, -9, 0.9); set([[makePaperLamp({ light: true }), 0, 0], [makeBooks({ seed: 5, count: 5 }), 1.9, 0.5, 0.7], [makeBox({ seed: 6 }), -1.9, 0.6, 0.2]], 13.6, 2, 7.6, -PI * 0.75); yield;
  for (let i = 0; i < 16; i++) { const b = -2 + i * 1.15, s = (i % 2 ? 1 : -1) * (4.4 + r() * 5), k = i % 4, o = k === 0 ? makeFloorCushion({ seed: i }) : k === 1 ? makeBooks({ seed: i + 20, count: 1 + i % 3 }) : k === 2 ? makePotFlower({ seed: i, open: i % 3 === 0 }) : makeBox({ seed: i }); W.group([[o, 0, 0, r() * TAU]], b, r() * 3, s, { reach: 2.5, room: 0.9, maybe: true }); } yield;
  // ---- the house: paper walls on the left, dark posts and beams, the veranda open on the right to the garden and the lake
  for (let b = B0 - 5; b < B1 + 4; b += 1.62) { const q = L.bank(b, -15.5), o = wallLeaves(4, 7); o.traverse(m => { m.castShadow = false; }); if (W.clear(q.x, q.z, { hw: 4, hd: 0.4, H: 7.4, ry: q.ry - PI / 2 })) W.add(o, q.x, q.z, { ry: q.ry - PI / 2 }); } yield;
  const E = 13.6, P = [], I = [], V = []; const pk = new Kit(3); pk.add(box(0.5, 7.6, 0.5, 0.05), 0x6a4a34, WOOD, 0, 3.8, 0); const pg = craft(pk.geo(0.15)); pg.name = 'house post'; const PP = [], bm = new Kit(5), c0 = L.mid(6); for (let b = B0 - 5; b < B1 + 4; b += 1.7) { const q = L.bank(b, E), u = L.bank(b + 1.7, E), len = Math.hypot(u.x - q.x, u.z - q.z), a = Math.atan2(u.x - q.x, u.z - q.z); if (W.clear(q.x, q.z, { hw: 0.4, H: 7.6 })) PP.push([q.x, 0, q.z, q.ry, 1]); bm.add(box(0.5, 0.3, len + 0.3, 0.03), 0x7a5438, WOOD, (q.x + u.x) / 2 - c0.x, 0.02, (q.z + u.z) / 2 - c0.z, { ry: a }); for (let j = 0; j < 5; j++) { const v = L.bank(b, E + 0.7 + j * 0.62), w = L.bank(b + 1.7, E + 0.7 + j * 0.62); bm.add(box(0.58, 0.22, Math.hypot(w.x - v.x, w.z - v.z) + 0.04, 0.02), [0x9a7048, 0x8f673f, 0xa67a50][(j + Math.floor(b)) % 3 < 0 ? 0 : (j + Math.floor(Math.abs(b))) % 3], WOOD, (v.x + w.x) / 2 - c0.x, -0.04, (v.z + w.z) / 2 - c0.z, { ry: a }); } } W.many(pg, PP); const vb = craft(bm.geo(0)); vb.name = 'veranda'; W.add(vb, c0.x, c0.z); yield;
  // the garden: moss, stones, a pine; and below it the lake with the sky in it
  const gq = (b, s) => L.bank(b, s), gp = [], gi = [], n = 40; for (let i = 0; i <= n; i++) { const b = B0 - 8 + i * (B1 - B0 + 16) / n; [17.2, 22, 30, 42].forEach((s, j) => { const q = gq(b, s); gp.push(q.x, [-0.55, -0.4, -0.9, -7][j], q.z); }); if (i < n) for (let j = 0; j < 3; j++) { const a = i * 4 + j; gi.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals(); const garden = mesh(gg, groundMat('{ c *= 0.7 + 0.5 * gN(p * 1.4) * 0.6 + 0.35 * gN(p * 5.0); c = mix(c, c * vec3(1.35, 1.2, 0.8), smoothstep(0.5, 0.7, gN(p * 0.3))); }', { colour: 0x5f8a46, name: 'moss' }), 0, 0, 0, false); garden.name = 'garden'; W.add(garden, 0, 0); const K = gq(6, 150), lk2 = water(420, 420, { deep: 0x2a5a80, clear: 0.2, ripple: 0.02, name: 'lake below' }); W.add(lk2, K.x, K.z, { y: -7.4 });
  const T = [1, 2].map(k => M.makeTree({ seed: k, height: 7, style: 'round' })), tt = [[], []]; for (let i = 0; i < 26; i++) { const b = -8 + i * 1.2, q = gq(b, 24 + r() * 12), k = 0.7 + r() * 0.6; if (W.clear(q.x, q.z, { hw: 3, H: 8 * k, y: -1 })) tt[i % 2].push([q.x, -1.2, q.z, r() * TAU, k]); } T.forEach((o, i) => W.many(o, tt[i])); yield;
}
