// Her town by the round lake, at any hour. One lane between a stone wall and a rail, roofs below it, the lake beyond them, wooded
// hills round it. Where everything is, is written in itomori.js, once for all four chapters: who has seen it once must know it again.
//
//   yield* town(W, b0, b1, { time: 'morning' })   morning  children on their way down to school
//                                                 dusk     the first windows lit, red spider lilies along the lane
//                                                 festival lanterns and stalls, everybody out     night   nobody out, windows lit
//     where   the metre of the lane that lies at b0 (MAP in itomori.js): -140 without it, the great gate a little ahead, the school after it
//     lake    or the beat beside which the middle of the lake lies      hall, spire: or the beat beside which the town hall, the school lies
//     out     the beat at which the power is cut: a flash behind the hill, then every lamp and window is dark (what a tap lights after it stays lit); 'already': dark from the start
//     spare   (s, r) => true where the town is to leave room for something else (itomori.js metres): no rail, no tree, no bed there (cafelogs.js)
//     people  false: lanterns and stalls stand there and nobody is out
//     up      { at: [176, 178], way }: between these beats those who are out at the festival stop and look up at the sky (folk.js)
//     meadow  the slope over the wall as nobody mows it: a trodden path winds through high grass, single trees throw their shadows over it, and the lane ends in a wood
//     bank    grass on the steep bank under the rail too, for a camera that looks up from the lake's side
//     evening (beat) => 0..1: how far the lamps in the houses are lit, for a day that goes by in one passage (chapter 2)
//     torii   false: without the great gate over the lane, where it would stand just behind b0: the camera would come in through its beams
//     entire  true: the front of a change of place cuts no house open: each comes and goes as a whole, so that no roof hangs in the air
//     seed    other people and flowers       OUT, K, RL, L, F ... come back
import * as THREE from 'three';
import { swardMat } from './sward.js';
import { tween, ease, held, mesh, Kit, craft, box, tube, once, glow, canvasTex, METAL, WOOD, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { posy, fits, clearing } from 'models/meadow.js';
import { LIFE } from './size.js';
import { makeUtilityPole, makeCornerMirror, makeVendingMachine } from 'models/street.js';
import { makeTorii } from 'models/japan.js';
import { makeStoneLantern } from 'models/shrine.js';
import { makeLanternString, makeStall, makeLanternPole, makeParasol } from 'models/market.js';
import { makeBench } from 'models/play.js';
import { own, yielding, tiles, CRAG, ring, rng, sheet, grass, wave, smooth, lerp, PI, TAU } from './land.js';
import { wires } from './city.js';
import { motes } from './air.js';
import { crowd } from './folk.js';
import { mirrorShows } from './touches.js';
import { focusAt, poseAt } from '../engine/camera.js';
import { paintedTree } from './woods.js';
import { inThisAir } from './grove.js';
import { sugi, conifers } from './conifers.js';
import { way } from './way.js';
import { hall as townHall } from './hall.js';
import { homestead } from './homes.js';
import { frame, vale, WOODS, STEP } from './vale.js';
import { brink, MAP, ground, shore, grows, homes as HOMES_AT } from './itomori.js';
import { clockTower } from './spire.js';
import { rubble } from './rubble.js';

// a house with somebody at home: warm light in its windows and in the glass of its lamp
export const HOMES = new Set();
const lit = (o) => o.traverse(m => { if (m.isMesh && m.material.emissiveMap) m.material = once('litglass' + m.material.uuid, () => { const q = m.material.clone(); q.emissive = new THREE.Color(0xffb866); q.emissiveIntensity = 1.5; HOMES.add(q); return q; }); });
// a house on the town's power: all of its glass and its lamp in materials of this town's own, POWER holds them with how bright they were
const wired = (o, POWER) => o.traverse(m => { if (!m.isMesh || !(m.material.emissiveIntensity > 0) || !m.material.emissive.getHex()) return; let p = POWER.get(m.material); if (!p) { const q = m.material.clone(); p = { q, e: q.emissiveIntensity, c: q.color.clone() }; POWER.set(m.material, p); } m.material = p.q; });
const SIZE = { long: [12.1, 10.6, 11.1], low: [13.3, 6.9, 10.7], iron: [13.3, 6.2, 9.6], store: [7.5, 8.7, 9.3] };
const UNLIT = new THREE.Color(0x2a3654);
// The land is itomori.js, the same for all chapters; here is what stands within some sixty metres of the way.
//   where   the metre of the lane that lies at b0 (itomori.js MAP: great gate -98, shrine -92, school -34, middle of the lake 0, town hall 66).
//           at, hall, spire: instead, the beat beside which the lake's middle, the hall, the school lies
export function* lakeside(O, { night, power = null, warm = night, seed = 16, gone = false, at = null, hall: HB = null, spire = null, where = null, spare = null, meadow = false, bank = false, evening = null, torii = true, entire = false }) {
  const { W, midline, B0, B1, t } = O, n16 = Math.max(1, (B1 - B0) / 18), r = rng(seed), L = yielding(midline(B0, B1, { w: 4 }), O.posAt, B0, B1), WH = where ?? (at !== null ? -(O.u(at) - B0) * STEP : HB !== null ? MAP.hall.s - (O.u(HB) - B0) * STEP : spire ? MAP.school.s - (O.u(spire) - B0) * STEP : -140);
  const F = yield* frame(O, L, WH, gone), site = (s, a = 1.5, b = 3) => { const q = F.beat(s); return q > B0 - a && q < B1 + b ? q : null; }, HU = gone ? 1e9 : site(MAP.hall.s) ?? 1e9, SB = gone || !torii ? 1e9 : site(MAP.shrine.s - 3.6, 4, 0) ?? 1e9, GATE = gone || !torii ? null : site(MAP.shrine.s - 8.6, 4, 0), SP = gone ? -1e9 : F.beat(MAP.school.s), RL = MAP.lake.R, K = F.rigid(MAP.lake.s, MAP.lake.r), K2 = F.rigid(MAP.second.s, MAP.second.r), LOW = MAP.lake.y;
  // the land, cut for the steps of the shrine and of the town hall and for the school's yard
  const lakeAt = (x, z) => { const [s, r] = F.map(x, z); return shore(s, r, gone); }, H = (x, z) => { const [s, rr, q] = F.map(x, z); let y = ground(s, rr, gone); if (q.d > 60) return y; const u = -q.r;
    if (u > 0) { if (u < 14.5 && Math.abs(q.b - HU) < 0.6) y = Math.min(y, Math.max(-0.1, (u - 8.6) * 0.48 - 0.45)); else if (u < 30 && Math.abs(q.b - HU) < 1.5) y = Math.min(y, 2.2); if (u > 8.6) y = lerp(y, Math.min(6.6, (u - 8.6) * 0.472) - 0.2, 1 - smooth((Math.abs(q.b - SB) * 5.82 - 3) / 3.4)); }
    else y = lerp(y, -8, smooth((3.9 - Math.abs(q.b - SP)) / 0.5) * smooth((q.r - 19) / 3) * (1 - smooth((q.r - 46) / 6))); return y; }, lake = lakeAt, CL = L.mid((B0 + B1) / 2);
  // the lane has soft edges: grass grows in from both sides (verge > 0), more here, less there
  const verge = (x, z, q) => (gone ? 1.6 : 0) + Math.max(-5.7 - q.r, q.r - 5.0) + 1.5 * (wave(x, z, 0.16, 7) - 0.5) + 0.5 * (wave(x, z, 0.7, 2) - 0.5) - (q.r < -4 ? 4 * smooth((0.70 - Math.abs(q.b - SB)) / 0.16) : 0);       // (bare before the steps of the shrine)
  const ROAD = new THREE.Color(night ? 0x4e525c : 0x74777e), GR = new THREE.Color(night ? 0x5a7a44 : 0x6f9c44), GD = new THREE.Color(night ? 0x3c6442 : 0x3f7a44), SUN = new THREE.Color(night ? 0x788a4c : 0xa8b850), WALL = new THREE.Color(night ? 0x8c887e : 0xa7a298), SHORE = new THREE.Color(0x9a9a86);
  // (metres from the middle of the trodden path)
  const trail = (q) => Math.abs(q.r + 14.6 + 2.7 * Math.sin(q.b * 0.62 + 0.8) + 0.8 * Math.sin(q.b * 1.7)) * 0.9, EARTH = new THREE.Color(night ? 0x5c5848 : 0xa8966c);
  const tone = (x, z, c, y) => { const q = L.loc(x, z), n = wave(x, z, 0.13, 4); c.copy(GD).lerp(GR, smooth((n - 0.3) * 2.4)).lerp(SUN, smooth((wave(x, z, 0.21, 1) - 0.62) * 5)); if (q.r > -9 && q.r < 7.7) { const e = verge(x, z, q); if (e < 0) c.copy(ROAD); else c.lerp(ROAD, 0.85 * (1 - smooth(e / 0.5))); } else if (q.r <= -8.9 && q.r > -9.9) c.copy(WALL); else if (q.r > 7.7 && q.r < 9.4) c.copy(WALL).lerp(GD, 0.4); else if (meadow && q.r < -10 && q.r > -28 && Math.abs(q.b - SB) > 0.7) c.lerp(EARTH, 0.8 * (1 - smooth((trail(q) - 0.5) / 0.9))); const d = lake(x, z); if (Math.abs(d) < 3) c.lerp(SHORE, 0.7); return c; };
  const FAR_LIT = [], c0 = CL, w0 = 78 + 41 * (n16 - 1) * 2.2;
  // near the way a fine sheet, further out a coarse one
  const near = (x, z, R = 0) => { const q = L.loc(x, z), e = Math.max(0, B0 - 8 - q.b, q.b - B1 - 8) * 5.82; return Math.max(q.d, e) < 56 + R && Math.abs(x - c0.x) < w0 - 6 + R && Math.abs(z - c0.z - 4) < w0 - 10 + R; };
  const land = yield* tiles(W, { x0: c0.x - w0, z0: c0.z - w0 + 4, w: w0 * 2, d: w0 * 2, step: 1.15, h: H, tone, mat: swardMat('', true), name: 'hillside', keep: near });
  way(W.raw, t(B0) - 1.2, t(B1), { kind: 'asphalt', glow: night ? 0.16 : 0 }); yield;      // (it lies there before the line comes: the change of place runs a beat ahead of it)
  const V = yield* vale(W, F, { h: H, night, warm, deep: night ? 0x0a1a44 : 0x1d5a86, thin: night ? 0.12 : 0.3, lamps: (m) => { if (power) FAR_LIT.push(m); } }), wat = V.lake; yield;
  // ---- woods near the way: real trees. Everything further off is vale()'s
  const woods = [];      // (planted further down, where it is known where walls stand)
  { const T = [[], [], [], [], [], [], [], []], r3 = rng(33); for (let i = 0; i < 700 * n16; i++) { const q = L.bank(B0 - 9 + r3() * (B1 - B0 + 19), (r3() * 2 - 1) * 42), m = F.map(q.x, q.z), g = grows(m[0], m[1], gone), k = 0.8 + r3() * 0.5, pick = r3(), d = L.off(q.x, q.z), cedar = g === 2; if (g !== 1 && g !== 2 || d < 14 || d > WOODS + 1 || spare?.(m[0], m[1])) continue; const y = H(q.x, q.z), near = cedar ? 4.4 : 7, l = T[cedar ? (d < 38 ? 6 : 2) + Math.floor(pick * 2) : Math.floor(pick * 2) + (d > 24 ? 4 : 0)]; if (T.some(t => t.some(o => Math.hypot(o[0] - q.x, o[2] - q.z) < near)) || !W.clear(q.x, q.z, { hw: cedar ? 2.6 : 4.4, H: (cedar ? 16 : 10) * k, y })) continue; l.push([q.x, y - 0.3, q.z, cedar ? 0 : r3() * TAU, k * (cedar ? 1.1 : 1.3)]); if (i % 200 === 199) yield; }
    // (past 24 metres the broad ones are the plainest kind: a third of the triangles, and nobody sees it)
    const round = (seed, far) => M.makeTree({ seed, height: 7.6, style: 'round', far }), cedars = [1, 2].map(k => inThisAir(paintedTree('cedar', k, 15), V.air));
    [round(2, true), round(3, true), ...cedars, round(2, 2), round(3, 2)].forEach((o, i) => woods.push([T[i], i === 2 || i === 3 ? 1.6 : 3, l => W.many(o, l, { shadow: false })]));
    [2, 5].forEach((seed, i) => woods.push([T[6 + i], 2, l => conifers(W, inThisAir(sugi({ seed, height: 15, bole: 0.05, wide: 2.5 - 0.3 * i, rich: 1.7 }), V.air), l, { hard: false })])); }
  yield;
  // ---- the wall on the left: courses of stone; the rail on the right
  const wallK = [], rail = new Kit(4), rp = []; for (let b = B0 - 5; b < B1 + 5; b += 0.34) { if (gone && wave(b * 9, 7, 0.17, 2) < 0.62 || spare?.(WH + (b - B0) * STEP, 7.1)) continue; const q = L.bank(b, 7.1), u = L.bank(b + 0.34, 7.1); rp.push([q.x, 0, q.z, q.ry, 1]); for (const y of [0.62, 1.0]) { const l = Math.hypot(u.x - q.x, u.z - q.z); rail.add(box(0.09, 0.2, l + 0.05, 0.02), 0xf2f4f6, METAL, (q.x + u.x) / 2 - c0.x, y, (q.z + u.z) / 2 - c0.z, { ry: Math.atan2(u.x - q.x, u.z - q.z) }); } }
  const rg = craft(rail.geo(0)); rg.name = 'road rail'; W.add(rg, c0.x, c0.z); const pk = new Kit(5); pk.add(box(0.14, 1.2, 0.14, 0.02), 0xe4e8ec, METAL, 0, 0.6, 0); const po = craft(pk.geo(0.2)); po.name = 'road rail'; W.many(po, rp);
  rubble(W, (b) => L.bank(b, -8.4), B0 - 5, B1 + 5, { h: 2.36, night, skip: (b) => Math.abs(b - HU) < 0.72 || !gone && Math.abs(b - SB) < 0.52, keep: gone ? (b, y) => 1.9 * wave(b * 9, 3, 0.21, 4) - y / 2.4 * 0.7 : null }); yield;
  // ---- the houses: which one stands where is written in itomori.js, so that a house one has passed is there again the next time
  let tower = null; const list = []; HOMES_AT(gone).forEach((h, i) => { if (Math.abs(h.r) > 66 || F.beat(h.s) < B0 - 9 || F.beat(h.s) > B1 + 11) return; const b = F.beat(h.s), q = L.bank(b, h.r); if (Math.abs(b - SB) < 2.1 && h.r < 0) return; list.push([q.x, q.z, H(q.x, q.z), q.ry - h.ry, h, i]); });
  // which house stands where: along the lane the long ones with two floors, below it low ones (one looks over them at the water)
  const lamps = [], ROW = { '-15.5': ['long', 'low', 'long', 'store', 'long', 'long', 'iron'], '-30': ['low', 'long', 'iron', 'store', 'long'], 17: ['low', 'low', 'store', 'low', 'iron'], 31: ['low', 'store', 'low', 'iron', 'long'], 44: ['low', 'iron', 'long', 'store'], 57: ['low', 'long', 'iron', 'low', 'store'] }, KEYS = ['-15.5', '-30', '17', '31', '44', '57'], last = {};
  const DARK = new Map(); if (evening) W.each((b) => { const k = 1.5 * evening(t(b)); for (const q of DARK.values()) q.emissiveIntensity = k; });
  const settle = (o, x, z, y, ry, sure = false) => { if (warm && (count++ % 4 !== 1 || sure)) lit(o); if (power) wired(o, power); if (evening && (count++ % 4 !== 1 || sure)) o.traverse(m => { if (!m.isMesh || !m.material.emissiveMap) return; let q = DARK.get(m.material); if (!q) { q = m.material.clone(); q.emissive = new THREE.Color(0xffb866); q.emissiveIntensity = 0; DARK.set(m.material, q); } m.material = q; }); if (entire) o.userData.entire = true; W.add(o, x, z, { y: y - 0.05, ry }); if (night) lamps.push([x + Math.sin(ry) * 6, y + 2.6, z + Math.cos(ry) * 6]); }; let count = 0; const BUILT = [], inHouse = (x, z, y, m) => BUILT.some(([a, b, c, q, hw, hd, top]) => y < top + m && Math.abs(c * (x - a) - q * (z - b)) < hw + m && Math.abs(q * (x - a) + c * (z - b)) < hd + m);
  // (where the lane bends, places that are far apart on the map come near: nothing is built into the wings of the clock tower)
  const SC = F.at(MAP.school.s, MAP.school.r - 1), sa = SC.ry + PI / 2 + 0.12, inTower = (x, z, m, hw = 15.2, hd = 6.2) => { const c = Math.cos(sa), q = Math.sin(sa), X = x - SC.x, Z = z - SC.z; return SP > -1e8 && Math.abs(c * X - q * Z) < hw + m && Math.abs(q * X + c * Z) < hd + m; };
  list.sort((a, b) => a[4].s - b[4].s).forEach(([x, z, y, ry, h, i]) => { const s = h.r, key = KEYS[h.row] ?? '57', L0 = ROW[key], n = i % 97; for (const kind of [L0[n % L0.length], s < 0 ? 'low' : 'iron', 'store']) { const [w, ht, d] = SIZE[kind], p = last[key]; if (inTower(x, z, Math.max(w, d) / 2) || p && Math.hypot(p[0] - x, p[1] - z) < (p[2] + w) / 2 + 0.4 || s > 0 && s < 20 && ht > 7 || !W.clear(x, z, { hw: w / 2, hd: d / 2, H: ht, y, ry })) continue; last[key] = [x, z, w]; BUILT.push([x, z, Math.cos(ry), Math.sin(ry), w / 2, d / 2, y + ht]); const o = homestead({ kind, seed: 1 + n % 5, plain: Math.abs(s) > 40 }); if (Math.abs(s) > 20) o.traverse(m => { m.castShadow = false; }); settle(o, x, z, y, ry); break; } }); yield;
  if (SP > -1e8) {  const q = F.at(MAP.school.s, MAP.school.r - 1), o = clockTower({}), y = H(q.x, q.z); settle(o, q.x, q.z, y, q.ry + PI / 2 + 0.12, true); tower = o; const v = F.at(MAP.bank.s, MAP.bank.r), k = homestead({ kind: 'bank', seed: 1 }); if (lake(v.x, v.z) > 8 && !inTower(v.x, v.z, 7)) settle(k, v.x, v.z, H(v.x, v.z), v.ry + PI / 2 + 0.3); } yield;
  // between the houses and the water, and round the tower, stand the cedars somebody planted long ago, taller than any roof
  if (SP > B0 - 8 && SP < B1 + 12) { const r4 = rng(71), had2 = [], put = [[], [], [], []], kinds = [sugi({ seed: 2, height: 15, bole: 0.05, wide: 2.5, rich: 1.7 }), sugi({ seed: 5, height: 15, bole: 0.08, wide: 2.2, rich: 1.7 }), paintedTree('broad', 1, 9), paintedTree('broad', 2, 9)].map(o => inThisAir(o, V.air)), TW = L.bank(SP, 33), BK = L.bank(SP + 4.7, 26); for (let i = 0; i < 700; i++) { const b = SP - 7 + r4() * 26, q = L.bank(b, 21 + r4() * 46), d = lake(q.x, q.z), cedar = r4() < 0.36, k = 0.8 + r4() * 0.55, near = Math.hypot(q.x - TW.x, q.z - TW.z), y = H(q.x, q.z), m = wave(q.x, q.z, 0.09, 4); if (d < 2.5 || spare?.(...F.map(q.x, q.z)) || d > 16 && m < 0.6 || b > SP + 3.6 && b < SP + 14 && r4() < (cedar ? 0.6 : 0.88) || near < 19 || inTower(q.x, q.z, 3 * k, 20.3, 7.2) || Math.hypot(q.x - BK.x, q.z - BK.z) < 9 || list.some(h => Math.hypot(h[0] - q.x, h[1] - q.z) < 8.5) || had2.some(t => Math.hypot(t[0] - q.x, t[1] - q.z) < (cedar ? 3.4 : 4.4))) continue; if (!W.clear(q.x, q.z, { hw: 4, H: 15 * k, y })) continue; had2.push([q.x, q.z]); put[(cedar ? 0 : 2) + i % 2].push([q.x, y - 0.3, q.z, 0, k]); }
    kinds.forEach((o, i) => i < 2 ? conifers(W, o, put[i], { hard: false }) : W.many(o, put[i], { shadow: false })); } yield;
  // ---- the gate and the steps up to the shrine; the gate stands over the way
  const G = L.bank(GATE ?? 0, -0.7), gate = makeTorii({ seed: 1, width: 8.0, height: 5.9 }); gate.scale.set(2.25, 2.4, 2.25); if (GATE !== null) W.add(gate, G.x, G.z, { ry: G.ry });       // (high enough for the camera to go through with the line)
  gate.userData.hangs = 'on its posts';
  // Where the camera stands as high as its beams they would fly through the lens or lie across the way: on such a stretch, for that shape of screen, there is no gate (tools/lens.cjs)
  const BARS = GATE === null ? [] : [false, true].map((tall) => { const c = Math.cos(G.ry), s = Math.sin(G.ry), own = (x, z) => [(x - G.x) * c - (z - G.z) * s, (x - G.x) * s + (z - G.z) * c];
    for (let b = B0 - 0.8; b < B1 + 1; b += 0.06) { const { p } = poseAt(focusAt(t(b), tall), 0, t(b), tall), [x0, z0] = own(p[0], p[2]);
      for (let d = 0; d < 1.7; d += 0.4) { const q = O.posAt(b + d), [x1, z1] = own(q.x, q.z), k = z0 / (z0 - z1); if (z0 * z1 < 0 && Math.abs(x0 + (x1 - x0) * k) < 12 && Math.abs(p[1] * (1 - k) - 13.3) < 2.4) return true; } } return false; });
  if (BARS.some(Boolean)) W.each(() => { gate.visible = !BARS[+(innerHeight > innerWidth)]; });
  if (SB < 1e8) { const s0 = L.bank(SB, -8.6), sk = new Kit(8); for (let i = 0; i < 20; i++) sk.add(box(5.2, 0.34, 0.8, 0.03), night ? 0x9a968c : (i % 2 ? 0xbab4a8 : 0xaaa498), FLAT, 0, 0.17 + i * 0.34, i * 0.72); for (const s of [-1, 1]) sk.add(tube([[s * 2.9, 0.2, 0], [s * 2.9, 1.5, 0.1], [s * 2.9, 8.3, 14.4]], 0.09, 20, 6), 0xd8402c, METAL); const steps = craft(sk.geo(0.1)); steps.name = 'stone steps'; W.add(steps, s0.x, s0.z, { ry: s0.ry + PI / 2 }); const t2 = L.bank(SB, -24.5), g2 = makeTorii({ seed: 2, width: 5, height: 4.8 }); if (!gone) W.add(g2, t2.x, t2.z, { y: Math.max(H(t2.x, t2.z), 6.6) - 0.1, ry: t2.ry + PI / 2 }); for (const s of gone ? [] : [-1, 1]) { const q = L.bank(SB + s * 0.63, -9.9); if (W.gap(q.x, q.z) > 2.4) { const l = makeStoneLantern({ light: night }); W.add(l, q.x, q.z, { ry: q.ry + PI / 2, solid: true }); if (night) W.lamp(q.x, q.z, { colour: 0xffb060, reach: 6, on: true }); } } } yield;
  let office = null; if (HU < 1e8) { const a = L.bank(HU, -8.3), h = L.bank(HU, -17.4), Y = 2.42, k = new Kit(14); for (let i = 0; i < 8; i++) k.add(box(9.4, 0.32, 0.86, 0.03), i % 2 ? 0xb9b4a9 : 0xaca79c, FLAT, 0, 0.14 + i * 0.3, i * 0.62); k.add(box(21, 0.3, 12, 0.03), 0xa8a398, FLAT, 0, Y - 0.17, 10.6); for (const s of [-1, 1]) { k.add(box(0.7, 2.7, 5.2, 0.06), 0xa39d92, FLAT, s * 5.0, 1.32, 2.5); k.add(tube([[s * 4.3, 1.0, 0.1], [s * 4.3, 3.4, 4.6]], 0.06, 4, 6), 0xdfe4ea, METAL); } const o = craft(k.geo(0.1)); o.name = 'steps of the town hall'; W.add(o, a.x, a.z, { ry: a.ry + PI / 2 }); office = townHall({}); W.add(office, h.x, h.z, { y: Y, ry: h.ry - PI / 2 }); const f = L.bank(HU, -10.5), lm = W.lamp(f.x, f.z, { colour: 0xffc884, reach: 13, k: 1.6 }), go = office.userData.open; office.userData.open = (secs) => { go(secs); lm.light(secs || 0.7); }; } yield;
  // poles stand on the wall, never near where the camera flies; their wires are dark against the sky
  const pts = [], cams = []; for (let b = B0 - 2; b < B1 + 2; b += 0.5) { const f = poseAt(focusAt(t(b), false), 0, t(b), false); cams.push([f.p[0], f.p[2]]); } for (let b = B0 - 6; !gone && b < B1 + 12; b += 3.1) { const e = [-11.6, -10.8, -10.1, -9.6].map(r => L.bank(b, r)).find(q => !inHouse(q.x, q.z, 2.3, 0.5)); if (!e || cams.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < 9)) { if (pts.at(-1)) pts.push(null); continue; }
    const a = pts.at(-1); if (a) for (let i = 1; i < 20; i++) { const t = i / 20; if (inHouse(a[0] + (e.x - a[0]) * t, a[2] + (e.z - a[2]) * t, 9.3 - 3.2 * t * (1 - t), 0.3)) { pts.push(null); break; } }      // (no wire goes through a roof: there it ends)
    W.add(makeUtilityPole({ seed: 1 }), e.x, e.z, { y: 2.3, ry: e.ry }); pts.push([e.x, 10.4, e.z]); }
  const runs = [[]]; for (const p of pts) p ? runs.at(-1).push(p) : runs.push([]); if (!gone) W.add(wires(runs.flatMap(R => [R, R.map(p => [p[0], p[1] - 0.6, p[2]]), R.map(p => [p[0], p[1] - 1.1, p[2]])]), { sag: 0.8, w: 0.022, colour: night ? 0x10183a : 0x2a3448 }));
  // (the only cafe in the village: a vending machine, a bench, a paper parasol)
  if (!night && !gone) W.group([[makeVendingMachine({ variant: 0 }), -2.3, 0.2, 0], [makeBench({}), 1.3, 0.5, 0], [makeParasol({}), 4.0, 0.7, 0.3]], 0, 0, 0, { spot: L.bank(B0 + 12.6, 5.6), ry: L.bank(B0 + 12.6, 5.6).ry + PI / 2, room: 0.6, reach: 3, maybe: true });
  if (!gone) for (const [b, s, o] of [[B0 + 2.6, -7.2, makeVendingMachine({ variant: 0 })], [B0 + 10.4, 6.2, night ? makeCornerMirror({}) : mirrorShows(makeCornerMirror({}))]]) if (!spare?.(WH + (b - B0) * STEP, s)) W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: L.bank(b, s), ry: L.bank(b, s).ry + (s < 0 ? -PI / 2 : PI / 2), room: 0.8, reach: 2, maybe: true }); yield;
  
  const yard = (q) => q.r < -7.6 && q.r > -29 && Math.abs(q.b - HU) < (q.r > -13.6 ? 0.92 : 1.5) || q.r < -5.5 && q.r > -24 && Math.abs(q.b - SB) < 0.60;        // (paved, and the steps of the shrine)
  // a crown keeps off walls, roofs and poles. A tree by the lane that would stand in a house, or lean into one, moves along into the gap between two houses (step), stays smaller there, or is left out; one in the wood behind is only smaller or left out
  const crowns = [], HC = HU < 1e8 && L.bank(HU, -22), inBox = (x, z, a, hw, hd) => Math.abs(Math.cos(a) * x - Math.sin(a) * z) < hw && Math.abs(Math.sin(a) * x + Math.cos(a) * z) < hd;
  const walls = (x, z, y, m) => inHouse(x, z, y, m) || inTower(x, z, m, 20.3, 7.2) || HU < 1e8 && inBox(x - HC.x, z - HC.z, HC.ry - PI / 2, 9.8 + m, 4.8 + m) || pts.some(p => p && Math.hypot(p[0] - x, p[2] - z) < m * 0.8);
  const offWalls = (trees, wide = 2.6, step = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.4, -1.4]) => trees.flatMap(([x, y, z, turn, k]) => { const at = L.loc(x, z), up = y - H(x, z);
    for (const g of [1, 0.82, 0.68]) for (const e of step) { const b = at.b + e, q = e ? L.bank(b, at.r) : { x, z }, ground = H(q.x, q.z), s = k * g; if (walls(q.x, q.z, ground, wide * s)) continue;
      if (e && (yard({ b, r: at.r }) || at.r < 0 && (Math.abs(b - SB) < 1.6 || Math.abs(b - HU) < 2.2) || spare?.(...F.map(q.x, q.z)) || crowns.some(o => (o[0] !== x || o[1] !== z) && Math.hypot(o[0] - q.x, o[1] - q.z) < 6.5) || W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 3.4 * s, H: 7.6 * s, y: ground }))) continue;
      crowns.push([q.x, q.z]); return [[q.x, ground + up, q.z, turn, s]]; }
    return []; });
  for (const [trees, wide, plant] of woods) { const l = offWalls(trees, wide, [0]); if (l.length) plant(l); } yield;
  { // the slopes: grass that is cut twice a year, with what blooms in it at the end of September; low turf along the lane; flowers at its edge, crowns that lean into the picture
    // (right behind the wall a tuft stands as high as the ground a step further in: on the slope that is hidden in the wall it would lean out over the lane)
    const top = (x, z) => { const q = L.loc(x, z), d = q.r + 10.4; if (d <= 0 || q.r > -9.2) return H(x, z); const a = L.bank(q.b, -8), c = L.bank(q.b, -9); return H(x + (c.x - a.x) * d, z + (c.z - a.z) * d); };
    const G = { x0: c0.x - w0 + 4, z0: c0.z - w0 + 8, w: w0 * 2 - 8, d: w0 * 2 - 8, tone, h: top, season: 'autumn' }, wild = (x, z) => wave(x, z, 0.2, 2);
    grass(W, { ...G, S: 1.7, reach: 64, flowers: { cosmos: 0.10, nokongiku: 0.20, himejoon: 0.16, ...(night ? { kikyo: 0.10 } : { waremoko: 0.14, kikyo: 0.05 }) }, keep: (x, z) => { const q = L.loc(x, z); if (meadow && q.r < -10) { const d = trail(q); if (d < 0.75) return 0; if (d < 2.2 && !yard(q) && q.b > B0 - 3 && q.b < B1 + 3 && !inHouse(x, z, H(x, z), 0.2)) return wild(x, z) > 0.3 ? 3 : 2; } return !yard(q) && q.b > B0 - 3 && q.b < B1 + 3 && (q.r < -10 && q.r > -28 || q.r > (bank ? 8.1 : 10.4) && q.r < 20) && !inHouse(x, z, H(x, z), 0.2) ? (q.r > 0 && inHouse(x, z, H(x, z), 6) ? 1.5 : q.r < -11.4 && wild(x, z) > (meadow ? 0.44 : 0.66) ? 3 : meadow || wild(x, z) > 0.40 ? 2 : 1) : 0; } }); yield;      // (no flowers before a house down there: from the lane they would lie on its roof)
    grass(W, { ...G, S: 1.15, kinds: ['turf', ['low', 0.85]], flowers: null, name: 'verge', keep: (x, z) => { const q = L.loc(x, z); return !yard(q) && q.b > B0 - 2 && q.b < B1 + 2 && (q.r > -8.6 && q.r < 7.4 && verge(x, z, q) > 0.35 && W.gap(x, z) > 1.5 || q.r < -9.8 && q.r > -11.6 && !inHouse(x, z, H(x, z), 0.2)) ? 1 + (wave(x, z, 0.3, 5) > 0.55 ? 1 : 0) : 0; } }); yield;      // (and a dense row right behind the wall, where the ground comes up to its top)
    const A = []; for (let b = B0 - 1; b < B1 + 6; b += 1.3) for (const s of [-12.4, 10.2]) { const q = L.bank(b + r() * 0.8, s - r() * 1.5 * Math.sign(-s)), k = 0.85 + r() * 0.4, y = H(q.x, q.z); if (spare?.(...F.map(q.x, q.z)) || (Math.abs(b - SB) < 1.6 || Math.abs(b - HU) < 2.2) && s < 0 || !W.clear(q.x, q.z, { hw: 3.4 * k, H: 7.6 * k, y }) || W.gap(q.x, q.z) < 2) continue; if (A.some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 9) || s > 0 && b > SP - 7 && b < SP + 11) continue; A.push([q.x, y - 0.1, q.z, r() * TAU, k]); } crowns.push(...A.map(t => [t[0], t[2]])); for (const k of [0, 1]) W.many(M.makeTree({ seed: 2 + k, height: 7.6, style: 'round', far: true }), offWalls(A.filter((_, i) => i % 2 === k)));
    if (meadow) { const T = [], r5 = rng(seed + 31); for (let i = 0; i < 60 && T.length < 5 * n16; i++) { const q = L.bank(B0 + r5() * (B1 - B0 + 3), -13 - r5() * 11), k = 0.7 + r5() * 0.45, y = H(q.x, q.z); if (yard(L.loc(q.x, q.z)) || trail(L.loc(q.x, q.z)) < 1.4 || inHouse(q.x, q.z, y, 3) || [...A, ...T].some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 8) || !W.clear(q.x, q.z, { hw: 3.4 * k, H: 7.6 * k, y })) continue; T.push([q.x, y - 0.1, q.z, r5() * TAU, k]); }
      // (and where the lane ends, the wood closes it)
      for (let i = 0; i < 16; i++) { const q = L.bank(B1 + 10.5 + (i % 4) * 1.1 + r5() * 0.5, -15 + i * 2 + r5() * 1.4), y = H(q.x, q.z); if (lake(q.x, q.z) > 3 && !inHouse(q.x, q.z, y, 3)) T.push([q.x, y - 0.3, q.z, r5() * TAU, 1.0 + r5() * 0.5]); }
      crowns.push(...T.map(t => [t[0], t[2]])); for (const k of [0, 1]) W.many(M.makeTree({ seed: 4 + k, height: 7.6, style: 'round', far: true }), offWalls(T.filter((_, i) => i % 2 === k))); }
    const D = [[], [], []], SOW = gone ? ['kikyo', 'himejoon', 'kikyo'] : warm && !night ? ['higanbana', 'higanbana', 'nokongiku'] : ['cosmos', 'himejoon', 'kikyo']; for (let b = B0 - 0.4; b < B1 + 2; b += 0.55) for (const s of [-1, 1]) { if (r() < (n16 > 2 ? 0.68 : 0.45)) continue; const q = L.bank(b, s < 0 ? -7.4 - r() * 0.9 : 6.3 + r() * 0.7); if (W.gap(q.x, q.z) > 1.2 && !spare?.(...F.map(q.x, q.z))) { const i = Math.floor(b / 3) % 3, t = r() * TAU, k = 0.72 + r() * 0.36, m = yard({ b, r: s * 7 - 0.7 }) || s > 0 && inHouse(q.x, q.z, H(q.x, q.z), 6) ? 0 : k * fits(W, SOW[i], q.x, q.z, H(q.x, q.z), k); if (m) D[i].push([q.x, 0, q.z, t, m]); } } D.forEach((l, i) => W.many(posy(SOW[i], { seed: 2 + i, room: 1.5 }), l.map(([x, y, z, t, k]) => [x, H(x, z), z, t, k]), { shadow: false })); } yield;
  return { SB, GATE, r, L, H, verge, tone, K, K2, lake, wat, lamps, RL, c0, hall: office, spire: tower, FAR_LIT, F, inHouse, hills: V.group, land };
}

const STEPS = 16;
// The same slope, the same bend, three years after: not one house. A second round water has broken into the first, the wall and
// the rail are left in pieces, the railway runs out over the bank and stops in the air. `seed` as for the town() before it
//   yield* gone(W, b0, b1, { seed })     for the light mist, morning or afterglow. A camera that goes up shows the two circles
export function* gone(world, b0, b1, { seed = 16, where = null } = {}) {
  const O = own(world, b0, b1, STEPS), { W, B0, B1, corners } = O, T = yield* lakeside(O, { night: false, seed, gone: true, where: where ?? brink() - 12 - (B1 - B0) * STEP }), { L, H, K2, lake } = T;
  // the railway: it came along the second terrace; where the new water begins the ground went from under it
  { const k = new Kit(12), c = L.bank(B0, 14), N = 46, A = B0 - 5, B = T.F.beat(brink(13.6) + 6), at = (u, s) => { const over = Math.max(0, u - 0.86) / 0.14, q = L.bank(A + (B - A) * u, 13.6 + s), p = L.bank(A + (B - A) * Math.min(u, 0.86), 13.6 + s); return [q.x - c.x, H(p.x, p.z) + 0.42 - 2.6 * over * over + (s > 0 ? 0.9 : -0.3) * over * over * over, q.z - c.z]; };
    for (const s of [-0.95, 0.95]) k.add(tube(Array.from({ length: N }, (_, i) => at(i / (N - 1), s)), 0.1, N * 2, 6), 0x8a5a42, METAL); for (let i = 0; i < N * 2; i++) { const u = i / N / 2; if (u > 0.9 && i % 2) continue; const a = at(u, -1.5), b = at(u, 1.5), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2]; k.add(box(3.2, 0.2, 0.5, 0.03), i % 3 ? 0x6e5646 : 0x5a463a, WOOD, ...m, { ry: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }); } const o = craft(k.geo(0.2)); o.name = 'broken railway'; o.userData.hangs = 'on what is left of the bank'; W.add(o, c.x, c.z); } yield;
  // silver grass has taken the terraces where the houses stood
  { const r = rng(seed + 9), P = [[], [], []]; for (let i = 0; i < 520 * (B1 - B0) / 18; i++) { const q = L.bank(B0 - 3 + r() * (B1 - B0 + 7), r() < 0.3 ? -11 - r() * 12 : 9.6 + r() * 26); if (wave(q.x, q.z, 0.15, 3) < 0.42 || lake(q.x, q.z) < 2) continue; const y = H(q.x, q.z), k = 0.8 + r() * 0.5; if (!W.clear(q.x, q.z, { hw: 0.6, H: 2 * k, y })) continue; P[i % 3].push([q.x, y - 0.05, q.z, r() * TAU, k]); } P.forEach((l, i) => W.many(M.makeSilverGrass({ seed: 1 + i }), l, { shadow: false })); } yield;
  const air = motes(W, { colour: 0xe8f0ff, seed: 5, size: 0.08, drift: [0.6, 0.1, -0.3] }); for (const q of corners(B0, B1 + 0.5)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0xdce8ff, power: 0.35 }), p = q.ahead(3); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 10); }); }
  return T;
}
export function* town(world, b0, b1, { time = 'morning', seed = 16, lake = null, out = null, hall = null, spire = null, where = null, people = true, up = null, spare = null, meadow = false, bank = false, evening = null, torii = true, entire = false } = {}) {
  const O = own(world, b0, b1, STEPS), { W, B0, B1, corners, every } = O, night = time === 'festival' || time === 'night', POWER = out === null ? null : new Map(), T = yield* lakeside(O, { night, power: POWER, warm: time !== 'morning', seed, at: lake, hall, spire, where, spare, meadow, bank, evening, torii, entire }), { L, H } = T, OUT = [], CUT = out === null ? 1e9 : out === 'already' ? -1e6 : O.u(out), HT = T.hall ? T.F.beat(MAP.hall.s) : 1e9;
  if (time === 'festival') {
  // ---- the festival: strings of lanterns over the way, stalls along the wall, poles with lanterns by the rail
  const LAMP = { colour: 0xff9a4c, k: 1 }, STALLS = [], GP = T.GATE === null ? [] : [-9.7, 8.3].map(r => L.bank(T.GATE, r)), steps = (q) => q.r < -7.8 && Math.abs(q.b - T.SB) * 5.82 < 3.2;
  // (a stall stands before the wall, not in it; a string of lanterns goes past the stalls and the steps, not through them)
  every([[1.6, 'fruit'], [4.6, 'skewer'], [10.6, 'tea'], [13.4, 'buns'], [16.6, 'soup']].map(([u, k]) => [B0 + u, k]), 18, 0).forEach(([b, kind], i) => { const o = makeStall({ kind, light: true, cloth: i % 5, seed: i + 1 }); let at = null;
    for (const d of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8, 1, -1]) for (const s of [-6.6, -6.3, -6.0, -5.7, -5.4]) { if (at) break; const spot = L.bank(b + d, s), ry = L.bank(b + d, 0).ry - PI / 2, c = Math.cos(ry), q = Math.sin(ry); if ([-2.4, 0, 2.4].some(x => { const l = L.loc(spot.x + c * x - q * 1.35, spot.z - q * x - c * 1.35); return l.r < -7.85 || steps(l); })) continue; at = W.group([[o, 0, 0, 0]], 0, 0, 0, { spot, ry, room: 0.8, reach: 0, maybe: true }); }
    if (at) { STALLS.push(at); OUT.push([b, W.lamp(at.x, at.z, { ...LAMP, reach: 6, on: true })]); } });
  const free = (q) => { const x = Math.sin(q.ry), z = Math.cos(q.ry); for (let i = -6; i <= 6; i += 0.5) { const X = q.x + x * i, Z = q.z + z * i; if (STALLS.some(p => Math.hypot(p.x - X, p.z - Z) < 2.7) || GP.some(p => Math.hypot(p.x - X, p.z - Z) < 1.3) || steps(L.loc(X, Z))) return false; } return true; };
  for (let b = B0 - 2; b < B1 + 1; b += 2.4) for (const s of [-8.9, 8.6]) { if (s < 0 && Math.abs(b - HT) < 1.7) continue; const q = L.bank(b, s), o = makeLanternString({ length: 12, height: 5.2, count: 7, poles: true, light: true, seed: 1 + Math.floor(b) % 4 }); if (!W.clear(q.x, q.z, { hw: 6, hd: 0.5, H: 5.4, ry: q.ry + PI / 2, low: 3.4 })) continue; if (!free(q)) continue; o.userData.hangs = 'between its poles'; OUT.push([b, ...o.userData.lit]); W.add(o, q.x, q.z, { ry: q.ry + PI / 2, y: s > 0 ? -0.9 : 0 }); for (const d of [-0.7, 0.4]) { const p = L.bank(b + d, s * 0.8); OUT.push([b + d, W.lamp(p.x, p.z, { ...LAMP, reach: 7, k: 0.8, on: true })]); } } yield;
  for (let b = B0 - 0.4; b < B1 - 1; b += 1.7) { const q = L.bank(b, 5.8); if (W.gap(q.x, q.z) < 1) continue; const l = makeLanternPole({ light: true, seed: 1 }), at = W.group([[l, 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.7, reach: 0.5, maybe: true }); if (at) OUT.push([b, ...l.userData.lit], [b, W.lamp(at.x, at.z, { ...LAMP, reach: 5, on: true })]); } yield;
  const F = [], rf = rng(seed + 5); for (let b = B0 - 1; b < B1 + 2; b += 0.42) { const s = rf() < 0.5 ? -6.0 - rf() * 1.1 : 5.6 + rf() * 1.2, q = L.bank(b, s); if (W.gap(q.x, q.z) > 2.7 && !(s < 0 && Math.abs(b - HT) < 1)) F.push([q.x, q.z, q.ry + (rf() < 0.6 ? PI / 2 * -Math.sign(s) : rf() < 0.5 ? 0 : PI) + rf() * 0.4, rf() < 0.4 ? 0.6 : 0, 0.78 + rf() * 0.1]); } if (people) crowd(W, F, { seed: 9, wear: 'festival', up }); yield;
  const air = motes(W, { colour: 0xffb46c, seed: 5, size: 0.12, n: 160, drift: [0.2, 0.5, 0.1] });
  // a tap: a lantern by the corner lights up, sparks go up from it
  corners(B0 + 0.4, B1).forEach((q, i) => { const p = q.ahead(2.6), l = makeLanternPole({ seed: i + 1 }), at = W.group([[l, 0, 0, i]], 0, 0, 0, { spot: p, room: 0.8, reach: 1.6, maybe: true }), o = ring(W, q.x, q.z, { R: 6, colour: 0xffb070, power: 0.8 }), g = glow(0xff9a4c, 5, 0); g.material.opacity = 0; if (at) { if (q.beat < CUT) OUT.push([q.beat, ...l.userData.lit], [q.beat, g.material]); W.add(g, at.x, at.z, { y: 2.4 }); } W.onTap(q.beat, () => { o.go(); air.burst(p.x, 1.6, p.z, 16); if (at) { if (l.userData.react) l.userData.react('tap', 1); tween(0.5, t => { g.material.opacity = 0.75 * ease.out(t); }); } }); });
  } else {
    // children on their way down to school; at dusk they come home
    if (time !== 'night' && people) crowd(W, every([[3.6, -6.0], [3.8, -5.2], [5.8, 6.4], [11.3, -6.0], [11.5, -5.1], [14.6, 5.4]].map(([u, s]) => [B0 + u, s]), 18, 0).map(([b, s], i) => { const q = L.bank(b, s); return [q.x, q.z, q.ry + (time === 'dusk' ? PI : 0), i % 6 === 2 ? 0 : 0.7, i % 2 ? 0.8 : 0.86]; }).filter(q => W.gap(q[0], q[1]) > 2.7), { seed: 6, wear: 'school' }); yield;
    // a tap: flowers in the corner open, light goes up from the grass
    const air = motes(W, { colour: time === 'night' ? 0xb8ff9c : 0xfff6d0, seed: 3, size: time === 'night' ? 0.13 : 0.09 }), kinds = time === 'dusk' ? ['higanbana', 'higanbana', 'nokongiku'] : ['cosmos', 'kikyo', 'himejoon'];
    corners(B0 + 0.5, B1 + 0.5).forEach((q, i) => { const bed = [], q0 = q.ahead(3.0), l0 = L.loc(q0.x, q0.z), v0 = l0.r < 0 && l0.r > -7.6 ? L.bank(l0.b, -7.7) : l0.r >= 0 && l0.r < 6.6 ? L.bank(l0.b, 6.6) : q0;      // (on the grass beside the lane: nothing grows out of asphalt)
      const p0 = l0.r > 0 && T.inHouse(v0.x, v0.z, H(v0.x, v0.z), 7);      // (low ones before a roof: seen from above the tall ones would lie on it)
      for (const j of [0, 1, 2]) { const a = j * 2.4 + i, R = j ? 1.0 : 0, p = { x: v0.x + Math.sin(a) * R, z: v0.z + Math.cos(a) * R * 1.3 }; const f0 = kinds[(i + (j === 2)) % 3], f = p0 && time !== 'dusk' ? 'kikyo' : f0, k = fits(W, f, p.x, p.z, H(p.x, p.z)); if (!k || W.gap(p.x, p.z) < 1.8 || spare?.(...T.F.map(p.x, p.z))) continue; const o = posy(f, { seed: 1 + j, room: 1.3, closed: 0.5, size: LIFE * k }); W.add(o, p.x, p.z, { y: H(p.x, p.z), ry: a }); bed.push(o); }
      W.late.push(() => clearing(W, bed)); const o = ring(W, q.x, q.z, { R: 5.5, colour: night ? 0x9fc8ff : 0xfff2c8, power: 0.45 }), p = q.ahead(3.0); W.onTap(q.beat, () => { o.go(); bed.forEach((f, j) => tween(0.01, () => f.userData.react(), j * 0.12)); air.burst(p.x, 0.5, p.z, 12); }); });
  }
  for (const m of T.FAR_LIT) OUT.push([B0, m]);
  // ---- the power goes: a white flash and sparks where the substation stands, on the hill ahead, two dips, and then nothing is lit
  // but the sky, and what somebody lights by hand
  const power = (k) => { for (const p of POWER.values()) { p.q.emissiveIntensity = p.e * k; p.q.color.copy(p.c); if (k < 1) p.q.color.multiply(UNLIT); } };      // (without light behind it the curtain is as blue as the night)
  if (CUT < -1e5) W.each((b) => { if (b < B0 - 6 || b > B1 + 8) return; power(0); for (const [, o, n] of OUT) if (n) o.value = 0; else if (o.st) o.st.k = 0; else o.opacity = 0; });
  else if (CUT < 1e8) { const q = L.bank(CUT + 5.5, -34), y = H(q.x, q.z) + 5, fl = glow(0xcfe4ff, 90, 1), em = glow(0xff7a3c, 34, 1), sp = motes(W, { colour: 0xffc070, seed: 21, size: 0.22, n: 90, drift: [0.3, 1.2, 0] }); for (const g of [fl, em]) { g.material.opacity = 0; g.material.fog = false; g.name = 'the substation'; W.add(g, q.x, q.z, { y }); }
    W.at(CUT, () => { sp.burst(q.x, y, q.z, 60); tween(1.6, t => { fl.material.opacity = (t < 0.12 ? t / 0.12 : (1 - t) ** 2.2) * (t > 0.2 && t < 0.28 ? 0.3 : 1); }); });
    W.each((b, dt, s) => { const u = b - CUT; em.visible = u > 0 && b < B1 + 6; em.material.opacity = 0.55 * smooth(u / 0.4) * (0.85 + 0.1 * Math.sin(s * 9) + 0.05 * Math.sin(s * 23)); if (b < B0 - 6 || b > B1 + 8) return; const k = u < 0.06 ? 1 : u < 0.3 ? 0.35 : 0;
      power(k); if (u < 0.06) return; for (const [, o, n] of OUT) if (n) o.value = Math.min(o.value, n * k); else if (o.st) o.st.k = Math.min(o.st.k, k); else o.opacity = Math.min(o.opacity, 0.75 * k); }); }
  yield; return { ...T, OUT: OUT.map(([b, ...q]) => [O.t(b), ...q]) };
}
