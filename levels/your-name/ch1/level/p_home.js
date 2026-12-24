// Her home: an old house in the mountains above a round lake. One long floor of mats under a roof of dark beams, room after
// room: on the left painted doors toward the house, on the right paper doors toward a veranda, the garden, and the lake far
// below. It opens the chapter (she wakes, the cord half braided) and closes it (one more day of hers goes by along the same
// floor, until evening, until she stands before a door that is shut).
//   yield* home(W, b0, b1, { stand, look, rooms, seed })
//     stand   [beat, side] of the braiding stand; a cord runs from it along the way
//     look    [from, to]: beats between which the doors toward the lake slide open by themselves as she comes, and no tree is in the way
//     rooms   beats at which a lintel crosses the floor: one room ends there and the next begins
// Bright: the paper doors, the mats in the sun. Quiet: beams, posts. One accent: the cord.
import * as THREE from 'three';
import { mesh, tween, ease, held, once, canvasTex, Kit, craft, box, WOOD, PAINT as FLAT } from 'models/core.js';
import { makeLowTable, makeFloorCushion, makePaperLamp } from 'models/japan.js';
import { makeChest, makeBooks, makePotFlower } from 'models/room.js';
import { makeStoneLantern } from 'models/shrine.js';
import * as M from 'models/plants.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { water, shafts } from 'engine/skies.js';
import { reflects } from 'engine/mirror.js';
import { START, yAt, lineAt } from 'engine/path.js';
import { focusAt, poseAt, heroPose } from 'engine/camera.js';
import { midline, corners, sheet, wave, rng, smooth, posAt, PI, TAU, S2 } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { TATAMI, doors, wallLeaves, paintedWall, futon, dresser, foldingScreen, robeRack } from 'places/house.js';
import { ribbon } from 'places/cord.js';
import { swardMat } from 'places/sward.js';
import { paintedTree } from 'places/woods.js';
import { way } from 'places/way.js';
import { stand as marudai } from './m_stand.js';
import { schoolBag, uniform, comb } from './m_things.js';

const LEFT = -9, RIGHT = 8.2, HIGH = 5.2, TOP = 9.4, DARK = 0x5f412d, OLD = 0x7a563b, CLAY = 0xf0dfbc, LIT = 0xfff3d6;
const laid = (s, k = 1) => `{ vec2 pw = p; vec2 p = vec2(pw.x + pw.y, pw.y - pw.x) * ${(0.70711 * k).toFixed(4)}; ${s} }`;        // the same floor, laid along the hall
const shine = () => once('matlight', () => canvasTex(64, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.filter = 'blur(3px)'; g.fillRect(7, 0, w - 14, h); }));

export function* home(W, b0, b1, { stand = null, look = null, rooms = [], seed = 1, bed = null, slant = true, plain = false } = {}) {
  const r = rng(seed * 17), L = midline(b0, b1, { w: 4 }), E0 = b0 - 5, E1 = b1 + 1.4, MID = L.mid((b0 + b1) / 2), lay = slant ? laid : (s, k = 1) => `{ vec2 p = p * ${k.toFixed(3)}; ${s} }`;
  // steps of so many metres along the middle of the floor
  const steps = (d) => { const S = []; let b = E0, q = L.mid(b), go = 0; for (let t = E0; t < E1; t += 0.02) { const p = L.mid(t); go += Math.hypot(p.x - q.x, p.z - q.z); q = p; if (go >= d) { S.push([(b + t) / 2, b, t]); b = t; go = 0; } } return S; };
  const strip = (s0, s1, y, mat, name) => { const V = [], I = [], n = Math.ceil((E1 - E0) * 2); for (let i = 0; i <= n; i++) { const b = E0 + (E1 - E0) * i / n; for (const s of [s0, s1]) { const q = L.bank(b, s); V.push(q.x, y, q.z); } if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); if ((g.attributes.normal.getY(0) < 0) === (y < 5)) { g.setIndex(I.reverse()); g.computeVertexNormals(); } const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); return o; };
  // ---- the floor: mats, a veranda of worn boards along the garden, the next rooms beyond the painted doors
  strip(LEFT - 0.1, RIGHT + 0.1, 0, groundMat(lay(TATAMI, 1.3), { colour: 0xd2c594, name: 'mats' }), 'floor'); strip(LEFT - 9, LEFT - 0.1, -0.03, groundMat(lay(TATAMI, 1.3), { colour: 0xb0a47c, name: 'mats' }), 'next room');
  { const c = L.bank(b0, RIGHT), k = new Kit(5), S = steps(3); S.forEach(([b], i) => { for (let j = 0; j < 5; j++) { const q = L.bank(b, RIGHT + 0.5 + j * 0.62); k.add(box(0.58, 0.2, 3.06, 0.02), [0xa87a4e, 0x9a6d43, 0xb58658][(i + j) % 3], WOOD, q.x - c.x, -0.08, q.z - c.z, { ry: q.ry }); } const q = L.bank(b, RIGHT + 3.2); if (i % 2) k.add(box(0.26, 1.2, 0.26, 0.02), DARK, WOOD, q.x - c.x, -0.75, q.z - c.z, { ry: q.ry }); }); const o = craft(k.geo(0.05)); o.name = 'veranda'; W.add(o, c.x, c.z); } yield;
  way(W, b0 - 0.5, b1 + 1, { kind: 'boards', tint: 0x9c6a44, glow: 0.24 });

  // a bay of wall stays out only where the camera would stand in it, or where it would come between the camera and the way
  // (world.js clear also keeps walls out from in front of the camera: right for a street, wrong for a house one is inside of)
  const EYES = []; for (const tall of [false, true]) for (let b = Math.max(START, b0 - 1); b <= b1 + 1; b += 0.4) { const c = heroPose(poseAt(focusAt(b, tall), yAt(b), b, tall), b, tall); EYES.push([b, c.p, [0, 1.5, 3].map(a => lineAt(b + a))]); }
  const roomy = (x, z, hw, ry, b) => { const co = Math.cos(ry), si = Math.sin(ry), to = (X, Z) => { const dx = X - x, dz = Z - z; return [co * dx - si * dz, si * dx + co * dz]; }; for (const [t, p, ends] of EYES) { if (Math.abs(t - b) > 9) continue; const [cx, cz] = to(p[0], p[2]); if (Math.abs(cx) < hw + 1.2 && Math.abs(cz) < 1.2) return false; for (const e of ends) { const [ex, ez] = to(e.x, e.z); if (cz * ez < 0) { const k = cz / (cz - ez), u = cx + (ex - cx) * k; if (Math.abs(u) < hw + 0.6) return false; } } } return true; };

  // ---- the walls in bays: doors below, over them a row of small paper windows (toward the garden) or clay, timber round all of it
  const BAY = 4.7, over = (lit) => { const k = new Kit(9), y0 = HIGH + 0.45, h = TOP - y0; k.add(box(BAY, h, 0.2, 0.01), CLAY, FLAT, 0, y0 + h / 2, 0); for (const [y, t] of [[y0 - 0.02, 0.4], [y0 + 2.15, 0.22], [TOP - 0.2, 0.46]]) k.add(box(BAY + 0.1, t, 0.42, 0.03), DARK, WOOD, 0, y, 0); k.add(box(0.42, TOP, 0.46, 0.03), DARK, WOOD, -BAY / 2, TOP / 2, 0); k.add(box(0.2, h, 0.32, 0.02), DARK, WOOD, 0, y0 + h / 2, 0);
    const o = craft(k.geo(0.1, 1)); if (lit) { const q = new Kit(2), l = new Kit(3); for (const s of [-1, 1]) { q.add(box(1.86, 1.6, 0.26, 0), LIT, FLAT, s * BAY / 4, y0 + 1.12, 0); for (let i = 1; i < 6; i++) l.add(box(0.05, 1.6, 0.34, 0), OLD, WOOD, s * BAY / 4 - 0.93 + i * 0.31, y0 + 1.12, 0); for (const y of [0.8, 1.45]) l.add(box(1.86, 0.05, 0.34, 0), OLD, WOOD, s * BAY / 4, y0 + y, 0); } o.add(mesh(q.geo(0), once('transom', () => new THREE.MeshStandardMaterial({ color: 0xfff6e4, emissive: 0xffe2b8, emissiveIntensity: 0.62, roughness: 0.95 })), 0, 0, 0, false), craft(l.geo(0.1))); } o.name = 'house wall'; o.userData.hangs = 'on the posts'; return o; };
  const VIEW = [], A = [], C = [], pairs = [], out = [], SB = steps(BAY); for (let i = 0; i < SB.length; i++) { const b = SB[i][0];
    for (const right of [false, true]) { const q = L.bank(b, right ? RIGHT : LEFT), ry = q.ry + (right ? PI / 2 : -PI / 2); if (W.gap(q.x, q.z) < 2.3 || !roomy(q.x, q.z, BAY / 2, ry, b)) { out.push((right ? 'R' : 'L') + b.toFixed(1)); continue; }
      if (right && look && b > look[0] + 3 && b < look[1] + 1.5) { VIEW.push([q.x, 0, q.z, ry, 1]); continue; } (right ? C : A).push([q.x, 0, q.z, ry, 1]); const o = right ? doors({ width: BAY - 0.4, height: HIGH }) : i % 3 === 1 ? paintedWall({ n: 4, height: HIGH, seed: 1 + (i / 3 | 0) % 3 }) : wallLeaves(4, HIGH); if (!right) o.scale.x = BAY / 7.6; W.add(o, q.x, q.z, { ry }); if (right) pairs.push({ b, o, x: q.x, z: q.z, ry }); }
    if (i % 6 === 5) yield; }
  if (new URLSearchParams(location.search).has('why') && out.length) console.log('no wall at', out.join(' '));
  W.many(over(false), A); W.many(over(true), C);
  if (VIEW.length) { const k = new Kit(8); k.add(box(0.42, TOP, 0.46, 0.03), DARK, WOOD, -BAY / 2, TOP / 2, 0); k.add(box(BAY + 0.1, 0.5, 0.46, 0.03), DARK, WOOD, 0, TOP - 0.2, 0); k.add(box(BAY + 0.1, 0.08, 0.5, 0.01), OLD, WOOD, 0, 0.03, 0); const o = craft(k.geo(0.1)); o.name = 'house post'; W.many(o, VIEW); } yield;      // (all the doors of these bays are put away: nothing between her and the lake)

  // ---- the roof: boards, beams across and along; between two rooms a lintel with openwork over it. It throws no shadow: the
  // light in here comes in low, from the garden
  { const up = strip(LEFT - 0.6, RIGHT + 3.4, TOP + 0.3, (() => { const m = groundMat(lay(PAINT.planks), { colour: 0x8a6748, name: 'ceiling' }); m.side = THREE.DoubleSide; return m; })(), 'ceiling'); up.userData.hangs = 'on the walls'; up.receiveShadow = false; const OVER = [up];
    const w = RIGHT - LEFT, mid = (LEFT + RIGHT) / 2, put = (k, name, at) => { const q = craft(k.geo(0.12)); q.name = name; q.userData.hangs = 'on the walls'; OVER.push(...[W.many(q, at, { shadow: false })].flat().filter(Boolean)); }, S = steps(BAY / 2), at = (b, y) => { const q = L.bank(b, mid); return [q.x, y, q.z, q.ry, 1]; };
    { const k = new Kit(3); k.add(box(w, 0.5, 0.42, 0.03), DARK, WOOD, 0, 0, 0); put(k, 'beam', S.filter((_, i) => i % 2).map(([b]) => at(b, TOP - 0.2))); } { const k = new Kit(4); k.add(box(w + 4, 0.24, 0.2, 0.02), OLD, WOOD, 1.4, 0, 0); put(k, 'rafter', S.filter((_, i) => i % 2 === 0).map(([b]) => at(b, TOP + 0.1))); }
    { const k = new Kit(5); for (const s of [-0.28, 0.02, 0.32]) k.add(box(0.34, 0.38, BAY + 0.05, 0.03), DARK, WOOD, s * w, 0, 0); put(k, 'long beam', S.filter((_, i) => i % 2).map(([b]) => at(b, TOP - 0.62))); }
    if (rooms.length) { const k = new Kit(6), y0 = TOP - 2.1; k.add(box(w, 0.36, 0.48, 0.03), DARK, WOOD, 0, y0, 0); for (let i = 0; i <= 6; i++) k.add(box(0.2, 1.6, 0.3, 0.02), DARK, WOOD, -w / 2 + w * i / 6, TOP - 1.2, 0); for (let i = 0; i < 6; i++) for (let j = 1; j < 9; j++) k.add(box(0.055, 1.5, 0.09, 0), OLD, WOOD, -w / 2 + w * (i + j / 9) / 6, TOP - 1.2, 0); for (const y of [0.85, 1.2, 1.55]) k.add(box(w, 0.05, 0.11, 0), OLD, WOOD, 0, TOP - y, 0); for (const s of [-1, 1]) k.add(box(0.5, TOP, 0.56, 0.03), DARK, WOOD, s * (w / 2 - 0.1), TOP / 2, 0); put(k, 'lintel', rooms.map(b => at(b, 0))); }
    // seen from above, on the way in, the house has no lid
    W.each((b) => { if (b < b0 - 2 || b > b1 + 2) return; const tall = innerHeight > innerWidth, y = poseAt(focusAt(b, tall), yAt(b), b, tall).p[1] - yAt(b), on = y < TOP - 0.6; for (const o of OVER) o.visible = on; }); } yield;

  // ---- the garden, a slope of trees, the round lake far down, the hills behind it
  const span = Math.hypot(L.mid(E1).x - L.mid(E0).x, L.mid(E1).z - L.mid(E0).z), S = span + 560, X0 = MID.x - S / 2 - 60, Z0 = MID.z - S / 2 + 60, edge = (x, z) => Math.min(x - X0, z - Z0, X0 + S - x, Z0 + S - z);      // the ground sinks before its edge, so that no cut is seen
  const K = L.bank(look ? (look[0] + look[1]) / 2 + 6 : (b0 + b1) / 2 + 5, 150), FAR = L.mid(E1), FD = L.mid(E1),
    side = (x, z) => { const d = L.loc(x, z).r, s = smooth(((x - FAR.x) * FD.dx + (z - FAR.z) * FD.dz) / 40), l = (z - FAR.z) * FD.dx - (x - FAR.x) * FD.dz; return d + (d < 0 ? Math.max(d, Math.min(0, l)) - d : Math.min(d, Math.max(0, l)) - d) * s; },
    H = (x, z) => { const d = side(x, z), n = wave(x, z, 0.09, 3), low = 34 * smooth((80 - edge(x, z)) / 80); if (d < 0) return -1.2 - low + 9 * smooth((-d - 24) / 40) * (0.6 + 0.8 * wave(x, z, 0.03, 6)); return -0.7 + 0.9 * (n - 0.45) * smooth((d - 13) / 6) - 13 * smooth((d - 24) / 30) - 7 * smooth((94 - Math.hypot(x - K.x, z - K.z)) / 14) + 46 * smooth((d - 235) / 90) * (0.4 + wave(x, z, 0.02, 4)) - low; };
  const M1 = new THREE.Color(0x7fa24c), M2 = new THREE.Color(0x4f7d42), FOR = new THREE.Color(0x4a7448), tone = (x, z, c) => { const d = L.loc(x, z).r; c.copy(M1).lerp(M2, smooth(wave(x, z, 0.21, 4) * 1.6 - 0.5)); return d > 30 || d < -24 ? c.lerp(FOR, 0.7) : c; };
  const SEEN = [sheet(W, { x0: X0, z0: Z0, w: S, d: S, step: 5, h: (x, z) => H(x, z) - (L.loc(x, z).r > -23 && L.loc(x, z).r < 13 ? 1.2 : 0), tone, mat: swardMat(), name: 'garden' })], lake = water(200, 200, { deep: 0x1f5a78, clear: 0.34, ripple: 0.030, mirror: 0.92, name: 'lake below' }); W.add(lake, K.x, K.z, { y: -17.6 }); reflects(W, SEEN, b0, b1, -17.6); yield;
  { const T = [[], [], []], seen = (b, s) => look && s > 0 && b > look[0] - 1.5 && b < look[1] + 9; for (let i = 0; i < 620; i++) { const right = r() < 0.6, s = right ? 27 + 34 * r() : -26 - 50 * r(), b = E0 - 8 + r() * (E1 - E0 + 34), q = L.bank(b, s), y = H(q.x, q.z), k = 0.8 + r() * 0.6, a = r() * TAU; if (seen(b, s) || !W.clear(q.x, q.z, { hw: 3, H: 9 * k, y })) continue; T[i % 3].push([q.x, y - 0.4, q.z, a, k]); } for (let i = 0; i < 240; i++) { const q = L.bank(E0 - 10 + r() * (E1 - E0 + 60), 250 + r() * 60), a = r() * TAU, k = 2 + r(); if (edge(q.x, q.z) > 8) T[i % 3].push([q.x, H(q.x, q.z) - 1, q.z, a, k]); } [paintedTree('broad', 1, 9), paintedTree('cedar', 1, 10), paintedTree('broad', 2, 9)].forEach((o, i) => SEEN.push(...W.many(o, T[i], { shadow: false }))); } yield;
  { const az = [], bu = []; for (let i = 0; i < 46; i++) { const q = L.bank(E0 + r() * (E1 - E0 + 3), 13 + 11 * r()), p = [q.x, H(q.x, q.z) - 0.05, q.z, r() * TAU, 0.8 + r() * 0.6]; if (i % 5 < 3 && W.clear(q.x, q.z, { hw: 1, H: 2, y: p[1] })) (wave(q.x, q.z, 0.16, 7) > 0.52 ? az : bu).push(p); } W.many(M.makeAzalea({ seed: 1 }), az); W.many(M.makeBush({ seed: 3 }), bu); steps(27).forEach(([b]) => { const q = L.bank(b, 14.5), y = H(q.x, q.z); if (W.clear(q.x, q.z, { hw: 1, H: 3.4, y })) W.add(makeStoneLantern({ seed: 1 }), q.x, q.z, { y, ry: q.ry }).scale.setScalar(1.25); }); } yield;

  // past the end of the floor the garden goes on: azaleas along the edge, then trees, the lake between them
  { const az = [], bu = [], T = [[], []]; for (let i = 0; i < 28; i++) { const u = (r() - 0.5) * 60, q = L.bank(E1 + 1 + r() * 2.2 + Math.abs(u) * 0.02, u), p = [q.x, H(q.x, q.z) - 0.05, q.z, r() * TAU, 0.9 + r() * 0.8]; if (W.gap(q.x, q.z) > 3) (r() < 0.45 ? az : bu).push(p); } for (let i = 0; i < 90; i++) { const u = (r() < 0.6 ? -1 : 1) * (7 + 60 * r()), q = L.bank(E1 + 4.5 + r() * 10, u); if (W.gap(q.x, q.z) > 5) T[i % 2].push([q.x, H(q.x, q.z) - 0.4, q.z, r() * TAU, 0.8 + r() * 0.7]); } W.many(M.makeAzalea({ seed: 2 }), az); W.many(M.makeBush({ seed: 5 }), bu); W.many(paintedTree('broad', 3, 9), T[0], { shadow: false }); W.many(paintedTree('cedar', 1, 10), T[1], { shadow: false }); } yield;

  // ---- a tap: the pair of doors beside the next bend slides apart and the light falls in on the mats
  const free = new Set(pairs);
  const part = (p, q, k = 0.6) => { const m = new THREE.MeshBasicMaterial({ map: shine(), color: 0xffdc9c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), g = new THREE.PlaneGeometry(2.6, 11).rotateX(-PI / 2).translate(0, 0.05, 5.6), l = mesh(g, m, 0, 0, 0, false), st = held({ k: 0 }); l.name = 'light on the mats'; W.add(l, p.x, p.z, { ry: p.ry + (Math.cos(p.ry) * (q.x - p.x) + Math.sin(p.ry) * (q.z - p.z) < 0 ? PI : 0) }); return () => { p.o.userData.react(); tween(0.8, t => { st.k = ease.out(t); m.opacity = k * st.k; l.scale.x = 0.1 + 0.9 * st.k; }); }; };
  if (look) for (const p of pairs) if (p.b > look[0] - 0.5 && p.b < look[1] + 0.5) { free.delete(p); W.at(Math.max(b0 + 0.5, p.b - 2.6), part(p, posAt(p.b), 0.35)); }
  const lit = stretch(W, b0, b1 + 0.5, { colour: 0xfff0c8, power: 0.7 });
  for (const q of corners(b0, b1 + 0.5)) { const d = [...free].map(p => [Math.abs(p.b - q.beat - 1.3), p]).sort((a, b) => a[0] - b[0])[0]; let hit = null; if (d && d[0] < 1.2) { free.delete(d[1]); hit = part(d[1], q); } W.onTap(q.beat, () => { lit.go(q); if (hit) hit(); }); } yield;

  // ---- where somebody lives: things along both walls, close together, the middle free
  const face = (b) => L.bank(b, 0).ry, set = (list, b, s, ry) => W.group(list, 0, 0, 0, { spot: L.bank(b, s), ry: face(b) + ry, room: 0.6, reach: 4, maybe: true }), IN = -PI / 2;
  if (bed) set([[futon({ seed: 1 }), 0, 0], [makePaperLamp({ light: true }), 2.7, -1.6], [makeBooks({ seed: 3, count: 3 }), 2.4, 0.6, 0.5]], bed[0], bed[1], PI / 2);
  const RIGHTS = [plain ? () => [[makeFloorCushion({ seed: 5 }), 0, 0]] : () => 'uniform', () => [[comb(), 0, 0], [makeFloorCushion({ seed: 6 }), 0, 1.7]], () => [[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 1 }), 0, 2.2], [makeFloorCushion({ seed: 2 }), 2.4, 0.2, 1.5]], () => [[robeRack({ seed: 1 }), 0, 0]], () => [[makePotFlower({ seed: 3, open: true }), 0, 0], [makeFloorCushion({ seed: 3 }), 1.9, 1.2]], () => [[makePaperLamp({ light: true }), 0, 0], [makeBooks({ seed: 9, count: 3 }), 1.5, 0.4, 0.4]]],
    LEFTS = [() => [[dresser({}), 0, 0], [makeFloorCushion({ seed: 4 }), 0, 1.9]], () => [[foldingScreen({ n: 4, seed: 1 }), 0, 0], [makePaperLamp({ light: true }), 2.4, 1.2]], () => [[makeChest({ seed: 2 }), 0, 0], [makePaperLamp({ light: true }), 2.6, 0.2], [makeBooks({ seed: 4, count: 4 }), -2.9, 0.6, 0.3]], () => [[makeLowTable({}), 0, 0], [makeFloorCushion({ seed: 5 }), 0.2, 2.2, 0.2], [makeBooks({ seed: 7, count: 4 }), 2.5, 0.6, 0.4]], () => [[robeRack({ seed: 2 }), 0, 0], [makeChest({ seed: 4 }), 4.6, 0.4]]];
  // her uniform on its hanger and her bag, close before the doors but clear of them
  const dress = (b) => { for (const [o, db, s, t] of [[uniform(), 0, RIGHT - 1.4, 0], [schoolBag(), -0.46, RIGHT - 1.7, -0.4]]) { const q = L.bank(b + db, s); if (W.gap(q.x, q.z) > 2.2) W.add(o, q.x, q.z, { ry: face(b) + PI / 2 + t, solid: true }); } };
  steps(11).forEach(([b], i) => { if (b < b0 - 2 || b > b1 + 0.5) return; if (!look || b < look[0] - 0.5 || b > look[1] + 2) set(LEFTS[(i + seed) % LEFTS.length](), b, LEFT + 1.6, IN); if (b > b0 - 0.4 && (!look || b < look[0] || b > look[1])) { const l = RIGHTS[(i + seed) % RIGHTS.length](); if (l === 'uniform') dress(b + 0.8); else set(l, b + 0.8, RIGHT - 2, PI / 2); } }); yield;
  if (stand) { const [b, s] = stand, st = marudai(), q = L.bank(b, s); st.scale.setScalar(1.35); W.add(st, q.x, q.z, { ry: q.ry, solid: true }); for (let i = 0; i < 4; i++) W.at(Math.ceil(b) + 2 + i, () => st.userData.react());
    const sg = Math.sign(s), pts = [[0, 0], [-0.3, 1.1], [-0.9, 2.3], [-0.6, 3.6], [-0.1, 3.4], [0.05, 2.0], [0.35, 1.4], [0.6, 2.0]].map(([u, v], i) => { const p = L.bank(b + u * 0.9, s - sg * v * 0.5); return [p.x, i ? 0.1 : 0.3, p.z]; }); for (let t = b + 1; t < Math.min(b1, b + 15); t += 0.45) { const p = L.bank(t, sg * (5 + 0.9 * Math.sin(t * 1.3))); pts.push([p.x, 0.13, p.z]); } W.add(ribbon(pts, { width: 0.075, sway: 0, tight: 0.8 })); }
  { const l = []; for (let b = b0; b < b1; b += 5) { const q = L.bank(b, 3); l.push([q.x, q.z, 4.5, 12]); } W.add(shafts(l, { colour: 0xffe2b0, op: 0.12, lean: [0.25, 1.1] })); }
  yield; return { L, H, pairs, K, lake };
}
