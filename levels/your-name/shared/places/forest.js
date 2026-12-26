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

import { sugi, conifers, farConifer } from './conifers.js';
import { farBroad } from 'models/broad.js';
import { water, shafts } from '../engine/skies.js';
import { reflects } from '../engine/mirror.js';
import { ranges } from './far.js';
import { motes } from './air.js';
import { way } from './way.js';

// old cedars, tall and bare a long way up; their crowns are above the lens
const OLD = [{ seed: 1, height: 27, bole: 0.46, girth: 0.62, wide: 2.9 }, { seed: 2, height: 25, bole: 0.50, girth: 0.52, wide: 2.6 }, { seed: 3, height: 29, bole: 0.44, girth: 0.74, wide: 3.1 }];

// past the glade the hill goes on, some eighty metres off and more: the wood along its crest, cedars behind and round crowns at its edge; out on the
// spur over the lake a few trees by themselves, and silver grass between them. All of it pictures of trees
function* beyond(W, { L, H, from, to, put, seed, silver, tone }) {
  const r = rng(seed), F = new Map(), LOW = 3.4, tree = (key, x, z, k) => { put.push([x, z]); (F.get(key) || F.set(key, []).get(key)).push([x, H(x, z) - (/^garden/.test(key) ? 0.34 * LOW * k : 0.25), z, r() * TAU, k]); }, near = (x, z, d) => put.some(p => Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d);
  const edge = (b) => 15 + 9 * wave(b * 5, 3, 0.16, 5);      // (how far up from the way the wood begins)
  for (let i = 0; i < 5200; i++) { const b = lerp(from, to, r()), s = 12 + 50 * r(), q = L.bank(b, -s), e = s - edge(b); if (e < 0) continue; const deep = smooth((e - 2) / 6), conifer = r() < 0.10 + 0.82 * deep, k = lerp(1.2, 0.86, (b - from) / (to - from)); if (near(q.x, q.z, conifer ? 3.3 : 4.6)) continue; if (conifer) tree('sugi' + i % 2, q.x, q.z, k * (0.82 + 0.36 * r())); else tree((r() < 0.62 ? 'oak' : 'keyaki') + i % 2, q.x, q.z, k * (0.66 + 0.4 * r())); if (i % 900 === 899) yield; }
  // the seam of the wood: low growth before its trunks
  for (let i = 0; i < 700; i++) { const b = lerp(from, to, r()), s = edge(b) - 3.5 + 5 * r(), q = L.bank(b, -s); if (!near(q.x, q.z, 2.2)) tree('garden', q.x, q.z, 0.55 + 0.5 * r()); }
  // out on the spur: small groups, one of them a pine that leans over the water
  for (const [b, s, n, kind] of [[0.34, 15, 4, 'oak'], [0.52, 25, 3, 'keyaki'], [0.80, 12, 3, 'oak'], [0.88, 33, 1, 'matsu'], [0.70, 36, 1, 'keyaki']]) for (let i = 0, m = 0; i < 60 && m < n; i++) { const q = L.bank(lerp(from, to, b) + 1.4 * (r() - 0.5), s + 11 * (r() - 0.5)); if (near(q.x, q.z, 3.8)) continue; tree(kind + i % 2, q.x, q.z, 0.62 + 0.42 * r()); m++; }
  for (let i = 0; i < 260; i++) { const b = lerp(from, to, r()), q = L.bank(b, 8 + 34 * r()); if (wave(q.x, q.z, 0.10, 6) > 0.60 && !near(q.x, q.z, 2.4)) tree('garden', q.x, q.z, 0.40 + 0.45 * r()); } yield;
  const KIND = { sugi: (k) => farConifer('sugi', k, 17, { close: 0.55 }), oak: (k) => farBroad('oak', 9.5, { which: k, hue: 0.24 }), keyaki: (k) => farBroad('keyaki', 11, { which: k, hue: 0.30 }), garden: () => farBroad('garden', LOW, { hue: 0.25 }), matsu: (k) => farConifer('matsu', k, 11) };
  for (const [key, l] of F) W.many(KIND[key.replace(/\d/, '')](+key.slice(-1) || 0), l, { shadow: false }).forEach(m => { m.name = 'the hill beyond, ' + key; }); yield;
  // the open slope between them, seen from sixty metres and more: silver grass in broad patches
  const at = [L.mid(from), L.mid((from + to) / 2), L.mid(to)], x0 = Math.min(...at.map(p => p.x)) - 46, z0 = Math.min(...at.map(p => p.z)) - 46, x1 = Math.max(...at.map(p => p.x)) + 46, z1 = Math.max(...at.map(p => p.z)) + 46;
  grass(W, { x0, z0, w: x1 - x0, d: z1 - z0, S: 2.3, reach: 200, size: 1.9, season: 'autumn', flowers: {}, kinds: ['low', 'tall'], tone, h: H, name: 'the open hill', keep: (x, z) => { const q = L.loc(x, z); if (q.b < from - 3 || W.gap(x, z) < 3 || (q.r < 0 ? -q.r > edge(q.b) + 3 : q.r > 44) || near(x, z, 1.6)) return 0; return silver(x, z) > 0.50 ? 2 : 1; } }); yield;
}

export function* forest(world, b0, b1, { seed = 3, town = true, clear = null } = {}) {
  const { W, B0, B1, midline, corners, t, u } = own(world, b0, b1, 0), r = rng(seed * 13), L = midline(B0, B1, { w: 5 }), MID = L.mid((B0 + B1) / 2), len = (B1 - B0) * 5.82;
  const open = (b) => smooth((wave(b * 4, 9, 0.16, 2) - 0.42) * 5);        // where the wood opens to the right
  const G = clear && clear.map(b => u(b)), glade = (b, s) => { if (!G || b < G[0] - 1 || b > G[1] + 14) return false; const k = smooth((b - G[0] + 1) / 3); return s < 0 ? -s < 6 + 9 * k : s < 6 + 60 * k; };   // (wide enough that nothing stands before a camera that looks up along the way)
  const land = (q, x, z) => { const u = Math.abs(q.r), n = wave(x, z, 0.09, 3), m = wave(x, z, 0.23, 5); return q.r < 0 ? (0.42 * Math.max(0, Math.min(u, 52) - 6) * (0.8 + 0.5 * n)) * (1 - smooth((u - 56) / 60)) - 34 * smooth((u - 66) / 60) + 0.9 * (m - 0.5) * smooth((u - 6) / 5) : -0.34 * Math.max(0, u - 7) * (0.8 + 0.4 * n) - 16 * smooth((u - 34) / 50) + 0.9 * (m - 0.5) * smooth((u - 6) / 5); };
  const S = len * 0.72 + 300, x0 = MID.x - S / 2, z0 = MID.z - S / 2, brim = (x, z) => smooth((Math.min(x - x0, x0 + S - x, z - z0, z0 + S - z) - 4) / 60);      // (the ground goes down into the dark before it ends: no cut edge)
  // (past the two ends of the way there is no left and right by distance: the slope just goes on straight, or it would break off along a line)
  const ends = [[L.mid(B0 - 13), -1], [L.mid(B1 + 13), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  const H = (x, z) => { const q = side(x, z), f = q.d < 28 ? smooth((W.gap(x, z) - 3) / 8) : 1; return f && f * Math.max(-34, lerp(-36, land(q, x, z), q.d < 28 ? 1 : brim(x, z))); };
  // (needles lie where cedars stand; out on the open hill there is grass, and paler patches of it where the silver grass grows)
  const past = (b) => G ? smooth((b - G[0] + 1) / 3) : 0, bare = (q) => past(q.b) * (q.r < 0 ? smooth((17 + 14 * smooth((q.b - G[1] - 6) / 5) + q.r) / 5) : 1), silver = (x, z) => wave(x, z, 0.115, 2);
  const MOSS = new THREE.Color(0x5c7a48), DARK = new THREE.Color(0x3a5644), NEEDLE = new THREE.Color(0x7a6248), PALE = new THREE.Color(0x8fa088), tone = (x, z, c) => { const q = L.loc(x, z), o = bare(q); return c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)).lerp(NEEDLE, 0.85 * (1 - o) * smooth((wave(x, z, 0.12, 8) - 0.5) * 5) + 0.3 * smooth((6 - q.d) / 4)).lerp(PALE, 0.5 * o * smooth((q.b - (G ? G[1] : 0) - 3) / 4) * smooth((silver(x, z) - 0.52) * 7)); };
  sheet(W, { x0, z0, w: S, d: S, step: 2.2, h: H, tone, mat: swardMat(CRAG), name: 'forest floor' }); yield;
  way(world, b0 - 1, b1 + (G ? 9 : 1), { kind: 'earth', glow: 0.2 });      // (from the glade one sees where it goes on)

  // ---- the trees. Near ones by the trunk, none where it would stand before the way; behind them the wood closes
  const T = [[], [], []], C = [[], []], put = []; for (let i = 0; i < 2600 * Math.max(1, len / 120); i++) { const b = B0 - 5 + r() * (B1 - B0 + 12), s = (r() < 0.55 ? -1 : 1) * (6.4 + 46 * r() ** 1.5), q = L.bank(b, s); if (glade(b, s) || s > 0 && r() < open(b) * smooth((s - 5) / 4) || W.gap(q.x, q.z) < 3.4) continue; const near = Math.abs(s) < 26; if (put.some(p => Math.abs(p[0] - q.x) < 5 && Math.abs(p[1] - q.z) < 5 && Math.hypot(p[0] - q.x, p[1] - q.z) < (near ? 5 : 3.6))) continue; const y = H(q.x, q.z), k = 0.8 + r() * 0.5; if (near && !W.clear(q.x, q.z, { hw: 0.9 * k, H: 24 * k, y })) continue; put.push([q.x, q.z]); if (near) T[i % 3].push([q.x, y, q.z, r() * TAU, k]); else C[i % 2].push([q.x, y - 0.4, q.z, r() * TAU, 1.0 + r() * 0.6]); if (i % 400 === 399) yield; }
  T.forEach((l, k) => conifers(W, sugi(OLD[k]), l)); C.forEach((l, k) => W.many(farConifer('sugi', k, 22, { bare: true }), l, { shadow: false })); yield;
  if (G) yield* beyond(W, { L, H, from: G[1] + 5, to: B1 + 13.6, put, seed: seed * 13 + 7, silver, tone });
  // under them: ferns and long grass at the edge of the light, bushes
  const half = len * 0.36 + 34;
  // (thin turf in the shade; where the wood stands open, autumn grass and susuki in the moonlight)
  grass(W, { x0: MID.x - half, z0: MID.z - half, w: half * 2, d: half * 2, S: 1.6, reach: 50, season: 'autumn', flowers: { nokongiku: 0.09, himejoon: 0.04 }, tone: (x, z, c) => tone(x, z, c).lerp(MOSS, 0.55), h: H, keep: (x, z) => { const q = L.loc(x, z); if (q.d > 24 || q.b < B0 - 3 || q.b > B1 + 3 || W.gap(x, z) < 1.8) return 0; const n = wave(x, z, 0.23, 2), out = glade(q.b, q.r) || q.r > 5 && open(q.b) > 0.4; return out ? (n > 0.56 ? 3 : n > 0.3 ? 2 : 1) : n < 0.36 ? 0 : n < 0.66 ? 1 : 2; } }); yield;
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
