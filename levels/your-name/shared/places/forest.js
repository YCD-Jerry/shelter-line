// The road down the mountain at night: tall cedars, trodden earth between them, moonlight that comes through in beams. On
// the right the wood opens now and then, and far down lie the lake and the lights of the town: there she has to go. Quiet:
// the trunks. Bright: the way, and stone lanterns that light up one after another as she passes.
//
//   yield* forest(W, b0, b1, { seed, town, clear: [from, to] })     for the light festival or hush (lights.js); town: false leaves out the lights below;
//   clear: beats in which the wood stands back into a glade, open ahead to the sky and on the right down to the town
import * as THREE from 'three';
import { mesh, once, tween, held, glow } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeStoneLantern } from 'models/shrine.js';
import { own, CRAG, sheet, grass, ring, wave, rng, clamp, lerp, smooth, PI, TAU } from './land.js';
import { swardMat } from './sward.js';
import { paintedTree } from './woods.js';
import { water, shafts } from '../engine/skies.js';
import { reflects } from '../engine/mirror.js';
import { ranges } from './far.js';
import { motes } from './air.js';
import { way } from './way.js';

// a cedar as one meets it: a trunk like a column, bark in long strips, feet of roots; its crown is up in the dark
const trunk = (k) => { const H = 25, R = 0.62 + 0.12 * k, g = new THREE.CylinderGeometry(1, 1, H, 30, 18, true).translate(0, H / 2 - 0.4, 0), p = g.attributes.position, c = new THREE.Color(), col = [], r = rng(k * 9), ph = r() * 6;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), foot = Math.exp(-Math.max(0, y + 0.4) / 1.1), strip = 0.55 * Math.sin(a * 9 + 1.4 * Math.sin(y * 0.42 + ph)) + 0.45 * Math.sin(a * 21 + 2.2 * Math.sin(y * 0.8 + ph * 2)), q = R * (1 - 0.38 * y / H) * (1 - 0.93 * smooth((y - 9) / 15.5)) * (1 + 0.03 * strip + foot * (0.55 + 0.55 * Math.cos(a * 5 + ph))); p.setX(i, Math.cos(a) * q); p.setZ(i, Math.sin(a) * q); c.set(0x8a6650).lerp(new THREE.Color(0x5a4034), 0.5 - 0.5 * strip).lerp(new THREE.Color(0x55684a), 0.7 * smooth((1.6 - y) / 2)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = mesh(g, once('cedarbark', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))); o.name = 'cedar trunk'; return o; };

// and the crown: boughs that hang, tier over tier, from a third of the way up
const crown = (k) => { const T = M.pineTreeGeo(20 + k, { H: 15, R: 3.3 + 0.4 * k }), o = mesh(T.leaves, M.leafMat([0x4c7a50, 0x3d6a48, 0x5d8a58, 0x34583f], 'needle', { wind: [0.03, 16] }), 0, 11.2, 0); o.castShadow = false; o.name = 'cedar crown'; const g = new THREE.Group(); g.add(o); return g; };

export function* forest(world, b0, b1, { seed = 3, town = true, clear = null } = {}) {
  const { W, B0, B1, midline, corners, t, u } = own(world, b0, b1, 0), r = rng(seed * 13), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  const open = (b) => smooth((wave(b * 4, 9, 0.16, 2) - 0.42) * 5);        // where the wood opens to the right
  const G = clear && clear.map(b => u(b)), glade = (b, s) => { if (!G || b < G[0] - 1 || b > G[1] + 14) return false; const k = smooth((b - G[0] + 1) / 3); return s < 0 ? -s < 6 + 9 * k : s < 6 + 60 * k; };   // (wide enough that nothing stands before a camera that looks up along the way)
  const land = (q, x, z) => { const u = Math.abs(q.r), n = wave(x, z, 0.09, 3), m = wave(x, z, 0.23, 5); return q.r < 0 ? (0.42 * Math.max(0, Math.min(u, 52) - 6) * (0.8 + 0.5 * n)) * (1 - smooth((u - 56) / 60)) - 34 * smooth((u - 66) / 60) + 0.9 * (m - 0.5) * smooth((u - 6) / 5) : -0.34 * Math.max(0, u - 7) * (0.8 + 0.4 * n) - 16 * smooth((u - 34) / 50) + 0.9 * (m - 0.5) * smooth((u - 6) / 5); };
  const S = len * 0.72 + 300, x0 = MID.x - S / 2, z0 = MID.z - S / 2, brim = (x, z) => smooth((Math.min(x - x0, x0 + S - x, z - z0, z0 + S - z) - 4) / 60);      // (the ground goes down into the dark before it ends: no cut edge)
  // (past the two ends of the way there is no left and right by distance: the slope just goes on straight, or it would break off along a line)
  const ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  const H = (x, z) => { const q = side(x, z), f = q.d < 28 ? smooth((W.gap(x, z) - 3) / 8) : 1; return f && f * Math.max(-34, lerp(-36, land(q, x, z), q.d < 28 ? 1 : brim(x, z))); };
  const MOSS = new THREE.Color(0x5c7a48), DARK = new THREE.Color(0x3a5644), NEEDLE = new THREE.Color(0x7a6248), tone = (x, z, c) => { const q = L.loc(x, z); return c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)).lerp(NEEDLE, 0.85 * smooth((wave(x, z, 0.12, 8) - 0.5) * 5) + 0.3 * smooth((6 - q.d) / 4)); };
  sheet(W, { x0, z0, w: S, d: S, step: 2.2, h: H, tone, mat: swardMat(CRAG), name: 'forest floor' }); yield;
  way(world, b0 - 1, b1 + 1, { kind: 'earth', glow: 0.2 });

  // ---- the trees. Near ones by the trunk, none where it would stand before the way; behind them the wood closes
  const T = [[], [], []], C = [[], []], put = []; for (let i = 0; i < 2600 * Math.max(1, len / 120); i++) { const b = B0 - 5 + r() * (B1 - B0 + 12), s = (r() < 0.55 ? -1 : 1) * (6.4 + 46 * r() ** 1.5), q = L.bank(b, s); if (glade(b, s) || s > 0 && r() < open(b) * smooth((s - 5) / 4) || W.gap(q.x, q.z) < 3.4) continue; const near = Math.abs(s) < 26; if (put.some(p => Math.abs(p[0] - q.x) < 5 && Math.abs(p[1] - q.z) < 5 && Math.hypot(p[0] - q.x, p[1] - q.z) < (near ? 5 : 3.6))) continue; const y = H(q.x, q.z), k = 0.8 + r() * 0.5; if (near && !W.clear(q.x, q.z, { hw: 0.9 * k, H: 24 * k, y })) continue; put.push([q.x, q.z]); if (near) T[i % 3].push([q.x, y, q.z, r() * TAU, k]); else C[i % 2].push([q.x, y - 0.4, q.z, r() * TAU, 1.0 + r() * 0.6]); if (i % 400 === 399) yield; }
  T.forEach((l, k) => { for (const m of W.many(trunk(k), l)) m.userData.hard = { name: 'cedar' }; W.many(crown(k), l); }); C.forEach((l, k) => W.many(paintedTree('cedar', k + 1, 15), l, { shadow: false })); yield;
  // under them: ferns and long grass at the edge of the light, bushes
  const src = [1, 2].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 8 : 14 }).children[0]), half = len * 0.36 + 34;
  grass(W, src, { x0: MID.x - half, z0: MID.z - half, w: half * 2, d: half * 2, S: 2.5, tone, h: H, kinds: [[1.3, 1.1], [1.3, 2.0]], bright: 1.9, keep: (x, z) => { const q = L.loc(x, z); if (q.d > 22 || q.b < B0 - 3 || q.b > B1 + 3 || W.gap(x, z) < 2.2) return 0; const n = wave(x, z, 0.23, 2); return n < 0.4 ? 0 : n < 0.62 ? 1 : 2; } }); yield;
  { const l = []; for (let i = 0; i < 46 * Math.max(1, len / 120); i++) { const q = L.bank(B0 - 3 + r() * (B1 - B0 + 6), (r() < 0.5 ? -1 : 1) * (6 + r() * 12)), k = 0.6 + r() * 0.7; if (W.gap(q.x, q.z) > 2.4 + k && W.clear(q.x, q.z, { hw: k, H: 1.8 * k, y: H(q.x, q.z) })) l.push([q.x, H(q.x, q.z) - 0.05, q.z, r() * TAU, k]); } const dim = new THREE.Color(0.42, 0.5, 0.5); for (const m of W.many(M.makeBush({ seed: 3 }), l, { shadow: false })) for (let i = 0; i < m.count; i++) m.setColorAt(i, dim); } yield;

  // ---- far down on the right: the lake, and the town along it, every window a point of light
  if (town) { const wat = water(2600, 2600, { deep: 0x0c2030, clear: 0.12, ripple: 0.026, windy: 0.04, mirror: 0.94, name: 'lake below' }); W.add(wat, MID.x, MID.z, { y: -33.5 });      // (as far as the hills over there: no edge of it is seen from up here)
    reflects(W, ranges(W, MID.x, MID.z, -34.5, B0, [[560, 54, 0.8, 3], [640, 84, 0.55, 6]], B1), b0, b1, -33.5);
    const n = Math.round(260 * Math.max(1, len / 120)), im = new THREE.InstancedMesh(once('farwindow', () => new THREE.BoxGeometry(0.9, 0.7, 0.9)), once('farwindowm', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.1, 0.55) })), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const q = L.bank(B0 - 8 + r() * (B1 - B0 + 24), 62 + 40 * r() ** 1.3 + 7 * Math.sin(i)); im.setMatrixAt(i, m.makeTranslation(q.x, Math.max(-32.6, H(q.x, q.z)) + 1.2 + r() * 2.2, q.z)); } im.name = 'lights of the town'; im.computeBoundingSphere(); W.add(im); }
  // moonlight in beams between the trunks
  { const l = []; for (let b = B0 + 1; b < B1; b += 3.4) { const q = L.bank(b + r() * 1.5, -9 + r() * 14); const w = 2.2 + r() * 1.6; if (!G || b < G[0] - 7) l.push([q.x, q.z, w, 17]); } W.add(shafts(l, { colour: 0xbcd0ff, op: 0.13, lean: [0.4, 0.3] }), 0, 0); } yield;

  // ---- lanterns of stone beside the way: each lights when she is near; a tap sends fireflies up
  const air = motes(W, { colour: 0xc8ff9a, seed: 6, size: 0.12, n: 150, op: 0.8, drift: [0.15, 0.12, 0.05] });
  for (let b = B0 + 1.6, i = 0; b < B1; b += 3.1, i++) { const q = [0, 0.5, -0.5, 1, -1].map(d => L.bank(b + d, i % 2 ? 6.2 : -6.4)).find(p => put.every(t => Math.hypot(t[0] - p.x, t[1] - p.z) > 2.6)) || L.bank(b, i % 2 ? 6.2 : -6.4), at = W.group([[makeStoneLantern({ light: true, seed: 1 + i % 3 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.7, reach: 2.5, maybe: true, y: H }); if (!at) continue; const g = glow(0xffb060, 4.5, 0), l = W.lamp(at.x, at.z, { colour: 0xffb060, reach: 9, on: false }); g.material.opacity = 0; W.add(g, at.x, at.z, { y: H(at.x, at.z) + 2.1 }); W.at(b - 2.2, () => { l.light(0.6); tween(0.6, k => { g.material.opacity = 0.7 * k; }); }); }
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xbfe0ff, power: 0.4 }), p = q.ahead(2.8); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.6, p.z, 14); }); }
  yield; return { L, H };
}
