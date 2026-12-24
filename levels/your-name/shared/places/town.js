// Her town by the round lake, at any hour. One lane between a stone wall and a rail, roofs below it, the lake beyond them with
// a bare break in the rock on its far shore, wooded hills round it. The same gate, the same mirror on the bend, the same
// round water every time: who has seen it once must know it again at once.
//
//   yield* town(W, b0, b1, { time: 'morning' })   morning  children on their way down to school
//                                                 dusk     the first windows lit, red spider lilies along the lane
//                                                 festival lanterns and stalls, everybody out     night   nobody out, windows lit
//     lake    beat beside which the middle of the lake lies (without it: a little past the middle)
//     seed    other houses       OUT, K, RL, L ... come back: comet.js drown(W, b0, b1, { hit, town }) needs them
import * as THREE from 'three';
import { swardMat } from './sward.js';
import { tween, ease, held, mesh, Kit, craft, box, tube, once, glow, METAL, WOOD, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeHouse, makeUtilityPole, makeCornerMirror, makeVendingMachine } from 'models/street.js';
import { makeTorii } from 'models/japan.js';
import { makeStoneLantern } from 'models/shrine.js';
import { makeLanternString, makeStall, makeLanternPole, makeParasol } from 'models/market.js';
import { makeBench } from 'models/play.js';
import { own, yielding, tiles, CRAG, ring, rng, sheet, grass, wave, smooth, lerp, PI, TAU } from './land.js';
import { water } from '../engine/skies.js';
import { wires } from './city.js';
import { motes } from './air.js';
import { crowd } from './people.js';
import { mirrorShows } from './touches.js';
import { focusAt, poseAt } from '../engine/camera.js';
import { farTree, farFir } from './far.js';
import { paintedTree } from './woods.js';
import { way } from './way.js';

// a house with somebody at home: warm light in its windows and in the glass of its lamp
export const HOMES = new Set();
const lit = (o) => o.traverse(m => { if (m.isMesh && m.material.emissiveMap) m.material = once('litglass' + m.material.uuid, () => { const q = m.material.clone(); q.emissive = new THREE.Color(0xffb866); q.emissiveIntensity = 1.5; HOMES.add(q); return q; }); });
export function* lakeside(O, { night, warm = night, seed = 16, gone = false, at = null }) {
  const { W, midline, B0, B1, t } = O, n16 = Math.max(1, (B1 - B0) / 18), r = rng(seed), L = yielding(midline(B0, B1, { w: 4 }), O.posAt, B0, B1), RL = 66 * Math.min(1.7, n16), KB = at === null ? (B0 + B1) / 2 + 6 * Math.min(1, n16) : O.u(at), K = L.bank(KB, 38 + RL), K2 = L.bank(KB - RL * 0.21, 27 + RL * 0.62), round = (x, z) => Math.hypot(x - K.x, z - K.z) - RL - 3 * (wave(x, z, 0.09, 1) - 0.5), lake = gone ? (x, z) => Math.min(round(x, z), Math.hypot(x - K2.x, z - K2.z) - RL * 0.62 - 2 * (wave(x, z, 0.12, 5) - 0.5)) : round, CL = L.mid((B0 + B1) / 2);
  // ---- the land: a road cut into a hillside. Left of it a wall and the hill, right of it terraces down to the water
  const H = (x, z) => { const q = L.loc(x, z), d = lake(x, z), n = wave(x, z, 0.07, 3), m = wave(x, z, 0.03, 6); let y; if (q.r < 0) { const u = -q.r; y = u < 8.4 ? 0 : 2.3 * smooth((u - 9.2) / 0.5) + 0.2 * Math.max(0, Math.min(u, 60) - 17) * (0.7 + 0.6 * n) + 9 * smooth((u - 42) / 60) * m; } else { const u = q.r; y = u < 7.6 ? 0 : -2.8 * smooth((u - 7.6) / 1.6) - 3.4 * smooth((u - 21) / 3) - 3.6 * smooth((u - 35) / 4); }
    const rim = Math.max(0, -d) , back = smooth((Math.hypot(x - K.x, z - K.z) - RL - 14) / 70), side = q.r < 40 && q.d < 60 && q.b > B0 - 6 && q.b < B1 + 6 ? 0 : 1; if (d < 14 && q.d > 8) y = lerp(-11.4, y, smooth(d / 14)); if (q.r > 0) y = Math.max(y, lerp(-11, (night ? 13 : 24) * (0.45 + m), back * smooth((q.r - 60) / 50))); if (d < 0) y = -11.4 - Math.min(5, rim * 0.4); y += cliff(x, z, d); return y; };
  // over the water, where the hills come down to it, an old break in the rock: a bare face in beds, woods on its head
  const cliff = (x, z, d) => { const a = Math.cos(Math.atan2(z - K.z, x - K.x) - Math.atan2(K.z - CL.z, K.x - CL.x) - 0.35); return d < 3 ? 0 : 17 * smooth((a - 0.72) / 0.16) * smooth((d - 4) / 5 - 0.5 * (wave(x, z, 0.12, 8) - 0.5)) * (1 - smooth((d - 34) / 40)); };
  // the lane has soft edges: grass grows in from both sides (verge > 0), more here, less there
  const verge = (x, z, q) => (gone ? 1.6 : 0) + Math.max(-5.7 - q.r, q.r - 5.0) + 1.5 * (wave(x, z, 0.16, 7) - 0.5) + 0.5 * (wave(x, z, 0.7, 2) - 0.5);
  const ROAD = new THREE.Color(night ? 0x4e525c : 0x74777e), GR = new THREE.Color(night ? 0x5a7a44 : 0x6f9c44), GD = new THREE.Color(night ? 0x3c6442 : 0x3f7a44), SUN = new THREE.Color(night ? 0x788a4c : 0xa8b850), WALL = new THREE.Color(night ? 0x8c887e : 0xa7a298), SHORE = new THREE.Color(0x9a9a86);
  const tone = (x, z, c, y) => { const q = L.loc(x, z), n = wave(x, z, 0.13, 4); c.copy(GD).lerp(GR, smooth((n - 0.3) * 2.4)).lerp(SUN, smooth((wave(x, z, 0.21, 1) - 0.62) * 5)); if (q.r > -9 && q.r < 7.7) { const e = verge(x, z, q); if (e < 0) c.copy(ROAD); else c.lerp(ROAD, 0.85 * (1 - smooth(e / 0.5))); } else if (q.r <= -8.9 && q.r > -9.9) c.copy(WALL); else if (q.r > 7.7 && q.r < 9.4) c.copy(WALL).lerp(GD, 0.4); const d = lake(x, z); if (Math.abs(d) < 3) c.lerp(SHORE, 0.7); return c; };
  const c0 = CL, w0 = 78 + 41 * (n16 - 1) * 2.2, S = 420 + (w0 - 78) * 2 + (RL - 66) * 2, x0 = c0.x - 150 - (w0 - 78), z0 = c0.z - 130 - (w0 - 78);
  // near the way a fine sheet, further out a coarse one
  const near = (x, z, R = 0) => { const q = L.loc(x, z), e = Math.max(0, B0 - 8 - q.b, q.b - B1 - 8) * 5.82; return Math.max(q.d, e) < 56 + R && Math.abs(x - c0.x) < w0 - 6 + R && Math.abs(z - c0.z - 4) < w0 - 10 + R; };
  yield* tiles(W, { x0: c0.x - w0, z0: c0.z - w0 + 4, w: w0 * 2, d: w0 * 2, step: 1.15, h: H, tone, mat: swardMat('', true), name: 'hillside', keep: near });
  const HILLS = sheet(W, { x0, z0, w: S, d: S, step: n16 > 2 ? 7.5 : 5, h: (x, z) => H(x, z) - (near(x, z, -4) ? 1.2 : 0.05), tone, mat: swardMat(CRAG), name: 'hills' });
  way(W.raw, t(B0), t(B1), { kind: 'asphalt', glow: night ? 0.16 : 0 }); yield;
  const wat = water(RL * 2 + (gone ? 230 : 170), RL * 2 + (gone ? 230 : 170), { deep: night ? 0x0a1a44 : 0x1d5a86, clear: night ? 0.12 : 0.3, ripple: 0.028, name: 'round lake' }); W.add(wat, K.x, K.z, { y: -10.6 }); yield;
  // ---- woods on the hill and round the lake
  const far = [1, 2].map(k => farTree(k)), fir = [1, 2].map(k => farFir(k)), off = [1, 2].map(k => paintedTree('broad', k, 10)).concat([1, 2].map(k => paintedTree('cedar', k, 11))), T = [[], [], [], []];
  for (let i = 0; i < 6200 * (S / 420) ** 2; i++) { const x = x0 + r() * S, z = z0 + r() * S, q = L.loc(x, z), d = lake(x, z), y = H(x, z); if (i > 1500 && L.off(x, z) < 60 || wave(x, z, 0.035, 5) < 0.36 || d < 8 || d < 13 && cliff(x, z, d) > 1 || q.r > -24 && q.r < 40 && q.b > B0 - 12 && q.b < B1 + 12) continue; if (q.r > 0 && y < -8 && r() < 0.75) continue; const k = 0.95 + r() * 0.6; if (q.d < 70 && !W.clear(x, z, { hw: 3, H: 9 * k, y })) continue; T[r() < 0.6 ? Math.floor(r() * 2) : 2 + Math.floor(r() * 2)].push([x, y - 0.3, z, r() * TAU, k]); if (i % 300 === 299) yield; }
  { const r3 = rng(33); for (let i = 0; i < 2600 * (S / 420) ** 2; i++) { const x = x0 + r3() * S, z = z0 + r3() * S, w = wave(x, z, 0.035, 5), q = L.loc(x, z); if (w >= 0.36 || L.off(x, z) < 60 || lake(x, z) < 8 || r3() > 0.05 + 0.55 * smooth((w - 0.16) / 0.2) * smooth((wave(x, z, 0.12, 2) - 0.3) * 4)) continue; const y = H(x, z); if (q.r > 0 && y < -8) continue; T[r3() < 0.7 ? 0 : 3].push([x, y - 0.3, z, 0, 0.6 + r3() * 0.6]); } }        // (the clearings: thin at the edge, one tree by itself further in)
  const FAR = [], close = (t) => L.off(t[0], t[2]) < 52; W.many(M.makeTree({ seed: 2, height: 7.6, style: 'round', far: true }), night ? [] : [...T[0], ...T[1]].filter(close).slice(0, 40)); const beyond = (t) => L.off(t[0], t[2]) > 56; far.concat(fir).forEach((o, i) => { FAR.push(...W.many(o, T[i].filter(t => !beyond(t) && (night || i > 1 || !close(t))), { shadow: false }), ...W.many(off[i], T[i].filter(beyond), { shadow: false })); });
  yield;
  // ---- the wall on the left: courses of stone; the rail on the right
  const wallK = [], rail = new Kit(4), rp = []; for (let b = B0 - 5; b < B1 + 5; b += 0.34) { if (gone && wave(b * 9, 7, 0.17, 2) < 0.62) continue; const q = L.bank(b, 7.1), u = L.bank(b + 0.34, 7.1); rp.push([q.x, 0, q.z, q.ry, 1]); for (const y of [0.62, 1.0]) { const l = Math.hypot(u.x - q.x, u.z - q.z); rail.add(box(0.09, 0.2, l + 0.05, 0.02), 0xf2f4f6, METAL, (q.x + u.x) / 2 - c0.x, y, (q.z + u.z) / 2 - c0.z, { ry: Math.atan2(u.x - q.x, u.z - q.z) }); } }
  const rg = craft(rail.geo(0)); rg.name = 'road rail'; W.add(rg, c0.x, c0.z); const pk = new Kit(5); pk.add(box(0.14, 1.2, 0.14, 0.02), 0xe4e8ec, METAL, 0, 0.6, 0); const po = craft(pk.geo(0.2)); po.name = 'road rail'; W.many(po, rp);
  const st = new Kit(6), R2 = rng(9); for (let b = B0 - 5; b < B1 + 5; b += 0.3) for (let j = 0; j < 4; j++) { const q = L.bank(b + (j % 2) * 0.15, -8.55 - j * 0.09), k = 0.85 + R2() * 0.25; if (gone && j > 4.6 * wave(b * 9, 3, 0.21, 4) - 0.6 + R2()) continue; st.add(box(0.7, 0.62, 1.62 * k, 0.09), night ? 0x928e86 : [0xb4aea2, 0xa39d92, 0xc0b9aa][Math.floor(R2() * 3)], FLAT, q.x - c0.x, 0.3 + j * 0.6, q.z - c0.z, { ry: q.ry }); } const sw = craft(st.geo(0.25, 0.6)); sw.name = 'stone wall'; W.add(sw, c0.x, c0.z); yield;
  const GB = 7.2;
  // ---- the houses: on the wall, on the terraces below (their roofs are what one looks down on), some more round the bay
  const homes = []; if (!gone) { for (const [s, step, y0] of [[-15.5, 2.3], [-30, 3.1], [15, 2.0], [28.5, 2.4], [42, 3]]) for (let b = B0 - 6 + r(); b < B1 + 8; b += step * (0.85 + r() * 0.35)) { const q = L.bank(b, s + (r() - 0.5) * 2.5), y = H(q.x, q.z); if (lake(q.x, q.z) < 9 || Math.abs(b - (B0 + GB + 0.4)) < 2.1 && s < 0) continue; homes.push([q.x, q.z, y, q.ry + (s < 0 ? -PI / 2 : PI / 2) + (r() - 0.5) * 0.2, s]); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * 0.1, x = K.x + Math.cos(a) * (RL + 14 + r() * 10), z = K.z + Math.sin(a) * (RL + 14 + r() * 10), q = L.loc(x, z); if (q.d < 50) continue; homes.push([x, z, H(x, z), Math.atan2(K.x - x, K.z - z), 99]); } }
  const lamps = []; homes.forEach(([x, z, y, ry, s], i) => { const f = s === 99 ? 1 : 1 + (i % 3 > 0), HH = f === 1 ? 6 : 9; if (s !== 99 && !W.clear(x, z, { hw: 4.6, hd: 4, H: HH, y, ry })) { if (s < 0) return; if (!W.clear(x, z, { hw: 4.6, hd: 4, H: 6, y, ry })) return; } const o = makeHouse({ seed: 1 + i % 7, style: i % 6, floors: s < 0 ? f : 1, light: warm }); if (warm && i % 4 !== 1) lit(o); if (Math.abs(s) > 20) o.traverse(m => { m.castShadow = false; }); W.add(o, x, z, { y: y - 0.1, ry }); if (night) lamps.push([x + Math.sin(ry) * 4.4, y + 2, z + Math.cos(ry) * 4.4]); }); yield;
  // ---- the gate and the steps up to the shrine; the gate stands over the way
  const G = L.bank(B0 + GB, -1.3), gate = makeTorii({ seed: 1, width: 8.0, height: 5.9 }); gate.scale.setScalar(2.25); if (!gone) W.add(gate, G.x, G.z, { ry: G.ry });       // (high enough for the camera to go through with the line)
  gate.userData.hangs = 'on its posts';
  const SB = B0 + GB + 0.4, s0 = L.bank(SB, -8.6), sk = new Kit(8); for (let i = 0; i < 20; i++) sk.add(box(5.2, 0.34, 0.8, 0.03), night ? 0x9a968c : (i % 2 ? 0xbab4a8 : 0xaaa498), FLAT, 0, 0.17 + i * 0.34, i * 0.72); for (const s of [-1, 1]) sk.add(tube([[s * 2.9, 0.2, 0], [s * 2.9, 1.5, 0.1], [s * 2.9, 8.3, 14.4]], 0.09, 20, 6), 0xd8402c, METAL); const steps = craft(sk.geo(0.1)); steps.name = 'stone steps'; W.add(steps, s0.x, s0.z, { ry: s0.ry + PI / 2 }); const t2 = L.bank(SB, -24.5), g2 = makeTorii({ seed: 2, width: 5, height: 4.8 }); if (!gone) W.add(g2, t2.x, t2.z, { y: Math.max(H(t2.x, t2.z), 6.6) - 0.1, ry: t2.ry + PI / 2 }); for (const s of gone ? [] : [-1, 1]) { const q = L.bank(SB + s * 0.72, -9.9); if (W.gap(q.x, q.z) > 2.4) { const l = makeStoneLantern({ light: night }); W.add(l, q.x, q.z, { ry: q.ry + PI / 2, solid: true }); if (night) W.lamp(q.x, q.z, { colour: 0xffb060, reach: 6, on: true }); } } yield;
  // poles stand on the wall, never near where the camera flies; their wires are dark against the sky
  const pts = [], cams = []; for (let b = B0 - 2; b < B1 + 2; b += 0.5) { const f = poseAt(focusAt(t(b), false), 0, t(b), false); cams.push([f.p[0], f.p[2]]); } for (let b = B0 - 6; !gone && b < B1 + 12; b += 3.1) { const e = L.bank(b, -11.6); if (cams.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < 9)) { if (pts.at(-1)) pts.push(null); continue; } W.add(makeUtilityPole({ seed: 1 }), e.x, e.z, { y: 2.3, ry: e.ry }); pts.push([e.x, 10.4, e.z]); }
  const runs = [[]]; for (const p of pts) p ? runs.at(-1).push(p) : runs.push([]); if (!gone) W.add(wires(runs.flatMap(R => [R, R.map(p => [p[0], p[1] - 0.6, p[2]]), R.map(p => [p[0], p[1] - 1.1, p[2]])]), { sag: 0.8, w: 0.022, colour: night ? 0x10183a : 0x2a3448 }));
  // (the only cafe in the village: a vending machine, a bench, a paper parasol)
  if (!night && !gone) W.group([[makeVendingMachine({ variant: 0 }), -2.3, 0.2, 0], [makeBench({}), 1.3, 0.5, 0], [makeParasol({}), 4.0, 0.7, 0.3]], 0, 0, 0, { spot: L.bank(B0 + 12.6, 7.0), ry: L.bank(B0 + 12.6, 7.0).ry + PI / 2, room: 0.6, reach: 3, maybe: true });
  if (!gone) for (const [b, s, o] of [[B0 + 2.6, -7.2, makeVendingMachine({ variant: 0 })], [B0 + 10.4, 6.2, night ? makeCornerMirror({}) : mirrorShows(makeCornerMirror({}))]]) W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2), room: 0.8, reach: 2, maybe: true }); yield;
  
  { // grass on the slopes and along the lane, flowers at its edge, crowns that lean into the picture
    const src = [1, 2].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 16 }).children[0]), G = { x0: c0.x - w0 + 4, z0: c0.z - w0 + 8, w: w0 * 2 - 8, d: w0 * 2 - 8, tone, h: H, bright: night ? 1.7 : 2.6 };
    grass(W, src, { ...G, kinds: [[1.5, 1.5], [1.5, 2.2]], keep: (x, z) => { const q = L.loc(x, z); return q.b > B0 - 3 && q.b < B1 + 3 && (q.r < -10 && q.r > -24 || q.r > 10.4 && q.r < 20) ? 1 + (wave(x, z, 0.2, 2) > 0.55 ? 1 : 0) : 0; } }); yield;
    grass(W, src, { ...G, S: 1.7, kinds: [[0.72, 1.15], [0.72, 1.7]], name: 'verge', keep: (x, z) => { const q = L.loc(x, z); return q.b > B0 - 2 && q.b < B1 + 2 && q.r > -8.6 && q.r < 7.4 && verge(x, z, q) > 0.75 && W.gap(x, z) > 1.7 ? 1 + (wave(x, z, 0.3, 5) > 0.5 ? 1 : 0) : 0; } }); yield;
    const A = []; for (let b = B0 - 1; b < B1 + 6; b += 1.3) for (const s of [-12.4, 10.2]) { const q = L.bank(b + r() * 0.8, s - r() * 1.5 * Math.sign(-s)), k = 0.85 + r() * 0.4, y = H(q.x, q.z); if (Math.abs(b - B0 - GB - 0.4) < 1.6 && s < 0 || !W.clear(q.x, q.z, { hw: 3.4 * k, H: 7.6 * k, y }) || W.gap(q.x, q.z) < 2) continue; if (A.some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 9)) continue; A.push([q.x, y - 0.1, q.z, r() * TAU, k]); } for (const k of [0, 1]) W.many(M.makeTree({ seed: 2 + k, height: 7.6, style: 'round', far: true }), A.filter((_, i) => i % 2 === k));
    const D = [[], [], []]; for (let b = B0 - 0.4; b < B1 + 2; b += 0.55) for (const s of [-1, 1]) { if (r() < (n16 > 2 ? 0.68 : 0.45)) continue; const q = L.bank(b, s < 0 ? -7.4 - r() * 0.9 : 6.3 + r() * 0.7); if (W.gap(q.x, q.z) > 1.2) D[Math.floor(b / 3) % 3].push([q.x, 0, q.z, r() * TAU, 1.0 + r() * 0.5]); } D.forEach((l, i) => W.many(M.makeFlowers({ kind: (gone ? ['bell', 'daisy', 'bell'] : warm && !night ? ['spider', 'spider', 'daisy'] : ['cosmos', 'daisy', 'bell'])[i], seed: 2, count: 4, open: true }), l, { shadow: false })); } yield;
  return { r, L, H, verge, tone, K, K2, lake, wat, lamps, RL, c0 };
}

const STEPS = 16;
// The same slope, the same bend, three years after: not one house. A second round water has broken into the first, the wall and
// the rail are left in pieces, the railway runs out over the bank and stops in the air. `seed` as for the town() before it
//   yield* gone(W, b0, b1, { seed })     for the light mist, morning or afterglow. A camera that goes up shows the two circles
export function* gone(world, b0, b1, { seed = 16, lake: at = null } = {}) {
  const O = own(world, b0, b1, STEPS), { W, B0, B1, corners } = O, T = yield* lakeside(O, { night: false, seed, gone: true, at }), { L, H, K2, lake } = T;
  // the railway: it came along the second terrace; where the new water begins the ground went from under it
  { const k = new Kit(12), c = L.bank(B0, 14), N = 46, A = B0 - 5, B = L.loc(K2.x, K2.z).b - T.RL * 0.62 / 5.82 * 0.62, at = (u, s) => { const over = Math.max(0, u - 0.86) / 0.14, q = L.bank(A + (B - A) * u, 13.6 + s), p = L.bank(A + (B - A) * Math.min(u, 0.86), 13.6 + s); return [q.x - c.x, H(p.x, p.z) + 0.42 - 2.6 * over * over + (s > 0 ? 0.9 : -0.3) * over * over * over, q.z - c.z]; };
    for (const s of [-0.95, 0.95]) k.add(tube(Array.from({ length: N }, (_, i) => at(i / (N - 1), s)), 0.1, N * 2, 6), 0x8a5a42, METAL); for (let i = 0; i < N * 2; i++) { const u = i / N / 2; if (u > 0.9 && i % 2) continue; const a = at(u, -1.5), b = at(u, 1.5), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2]; k.add(box(3.2, 0.2, 0.5, 0.03), i % 3 ? 0x6e5646 : 0x5a463a, WOOD, ...m, { ry: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }); } const o = craft(k.geo(0.2)); o.name = 'broken railway'; o.userData.hangs = 'on what is left of the bank'; W.add(o, c.x, c.z); } yield;
  // silver grass has taken the terraces where the houses stood
  { const r = rng(seed + 9), P = [[], [], []]; for (let i = 0; i < 520 * (B1 - B0) / 18; i++) { const q = L.bank(B0 - 3 + r() * (B1 - B0 + 7), r() < 0.3 ? -11 - r() * 12 : 9.6 + r() * 26); if (wave(q.x, q.z, 0.15, 3) < 0.42 || lake(q.x, q.z) < 2) continue; const y = H(q.x, q.z), k = 0.8 + r() * 0.5; if (!W.clear(q.x, q.z, { hw: 0.6, H: 2 * k, y })) continue; P[i % 3].push([q.x, y - 0.05, q.z, r() * TAU, k]); } P.forEach((l, i) => W.many(M.makeSilverGrass({ seed: 1 + i }), l, { shadow: false })); } yield;
  const air = motes(W, { colour: 0xe8f0ff, seed: 5, size: 0.08, drift: [0.6, 0.1, -0.3] }); for (const q of corners(B0, B1 + 0.5)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xdce8ff, power: 0.35 }), p = q.ahead(3); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 10); }); }
  return T;
}
export function* town(world, b0, b1, { time = 'morning', seed = 16, lake = null } = {}) {
  const O = own(world, b0, b1, STEPS), { W, B0, B1, corners, every } = O, night = time === 'festival' || time === 'night', T = yield* lakeside(O, { night, warm: time !== 'morning', seed, at: lake }), { L, H } = T, OUT = [];
  if (time === 'festival') {
  // ---- the festival: strings of lanterns over the way, stalls along the wall, poles with lanterns by the rail
  const LAMP = { colour: 0xff9a4c, k: 1 }, OUT = []; for (let b = B0 - 2; b < B1 + 1; b += 2.4) for (const s of [-8.9, 8.6]) { const q = L.bank(b, s), o = makeLanternString({ length: 12, height: 5.2, count: 7, poles: true, light: true, seed: 1 + Math.floor(b) % 4 }); if (!W.clear(q.x, q.z, { hw: 6, hd: 0.5, H: 5.4, ry: q.ry + PI / 2, low: 3.4 })) continue; o.userData.hangs = 'between its poles'; OUT.push([b, ...o.userData.lit]); W.add(o, q.x, q.z, { ry: q.ry + PI / 2, y: s > 0 ? -0.9 : 0 }); for (const d of [-0.7, 0.4]) { const p = L.bank(b + d, s * 0.8); OUT.push([b + d, W.lamp(p.x, p.z, { ...LAMP, reach: 7, k: 0.8, on: true })]); } } yield;
  every([[1.6, 'fruit'], [4.6, 'skewer'], [10.6, 'tea'], [13.4, 'buns'], [16.6, 'soup']].map(([u, k]) => [B0 + u, k]), 18, 0).forEach(([b, kind], i) => { const at = W.group([[makeStall({ kind, light: true, cloth: i % 5, seed: i + 1 }), 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, -6.8), ry: L.bank(b, 0).ry - PI / 2, room: 0.8, reach: 2.5, maybe: true }); if (at) OUT.push([b, W.lamp(at.x, at.z, { ...LAMP, reach: 6, on: true })]); }); for (let b = B0 - 0.4; b < B1 - 1; b += 1.7) { const q = L.bank(b, 5.9); if (W.gap(q.x, q.z) < 1) continue; const l = makeLanternPole({ light: true, seed: 1 }), at = W.group([[l, 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.7, reach: 1, maybe: true }); if (at) OUT.push([b, ...l.userData.lit], [b, W.lamp(at.x, at.z, { ...LAMP, reach: 5, on: true })]); } yield;
  const F = [], rf = rng(seed + 5); for (let b = B0 - 1; b < B1 + 2; b += 0.42) { const s = rf() < 0.5 ? -6.0 - rf() * 1.1 : 5.6 + rf() * 1.2, q = L.bank(b, s); if (W.gap(q.x, q.z) > 2.7) F.push([q.x, q.z, q.ry + (rf() < 0.6 ? PI / 2 * -Math.sign(s) : rf() < 0.5 ? 0 : PI) + rf() * 0.4, rf() < 0.4 ? 0.6 : 0, 0.78 + rf() * 0.1]); } crowd(W, F, { seed: 9, coats: [0xf0e8f4, 0x3a4a8c, 0xc84a5c, 0xe8a04c, 0x5c4a86, 0x7ab0c8] }); yield;
  const air = motes(W, { colour: 0xffb46c, seed: 5, size: 0.12, n: 160, drift: [0.2, 0.5, 0.1] });
  // a tap: a lantern by the corner lights up, sparks go up from it
  corners(B0 + 0.4, B1).forEach((q, i) => { const p = q.ahead(2.6), l = makeLanternPole({ seed: i + 1 }), at = W.group([[l, 0, 0, i]], 0, 0, 0, { spot: p, room: 0.8, reach: 1.6, maybe: true }), o = ring(W, q.x, q.z, { R: 6, colour: 0xffb070, power: 0.8 }), g = glow(0xff9a4c, 5, 0); g.material.opacity = 0; let lm = null; if (at) { OUT.push([q.beat, ...l.userData.lit], [q.beat, g.material]); W.add(g, at.x, at.z, { y: 2.4 }); lm = W.lamp(at.x, at.z, { ...LAMP, reach: 7 }); OUT.push([q.beat, lm]); } W.onTap(q.beat, () => { o.go(); air.burst(p.x, 1.6, p.z, 16); if (at) { if (l.userData.react) l.userData.react('tap', 1); lm.light(0.35); tween(0.5, t => { g.material.opacity = 0.75 * ease.out(t); }); } }); });
  } else {
    // children on their way down to school; at dusk they come home
    if (time !== 'night') crowd(W, every([[3.6, -6.0], [3.8, -5.2], [5.8, 6.4], [11.3, -6.0], [11.5, -5.1], [14.6, 5.4]].map(([u, s]) => [B0 + u, s]), 18, 0).map(([b, s], i) => { const q = L.bank(b, s); return [q.x, q.z, q.ry + (time === 'dusk' ? PI : 0), i % 6 === 2 ? 0 : 0.7, i % 2 ? 0.8 : 0.86]; }).filter(q => W.gap(q[0], q[1]) > 2.7), { seed: 6, coats: [0xf6f4f0, 0x33405e, 0xf6f4f0, 0x33405e] }); yield;
    // a tap: flowers in the corner open, light goes up from the grass
    const air = motes(W, { colour: time === 'night' ? 0xb8ff9c : 0xfff6d0, seed: 3, size: time === 'night' ? 0.13 : 0.09 }), kinds = time === 'dusk' ? ['spider', 'spider', 'cosmos'] : ['cosmos', 'bell', 'daisy'];
    corners(B0 + 0.5, B1 + 0.5).forEach((q, i) => { const bed = []; for (let j = 0; j < 6; j++) { const a = j * 2.4, R = 0.55 * Math.sqrt(j), p = q.ahead(3.0 + Math.sin(a) * R, Math.cos(a) * R * 1.3); if (W.gap(p.x, p.z) < 1.4) continue; const o = M.makeFlowers({ kind: kinds[i % 3], seed: 1 + j, count: 5, scale: 1.3 }); o.traverse(m => { m.castShadow = false; }); W.add(o, p.x, p.z, { y: H(p.x, p.z), ry: a }); bed.push([o, R]); } const o = ring(W, q.x, q.z, { R: 5.5, colour: night ? 0x9fc8ff : 0xfff2c8, power: 0.45 }), p = q.ahead(3.0); W.onTap(q.beat, () => { o.go(); for (const [f, R] of bed) tween(0.01, () => f.userData.react('tap', 1), R * 0.12); air.burst(p.x, 0.5, p.z, 12); }); });
  }
  yield; return { ...T, OUT: OUT.map(([b, ...q]) => [O.t(b), ...q]) };
}
