// The road round the lake, by night: grey asphalt with a white line along each edge, a steel guard rail on the side of the water
// with an orange light on every post, on the other side a tall wall of concrete that holds the hill up, or the wooded hill itself;
// over the water the town, all its windows, or none of them.
//   const C = yield* lakeroad(W, b0, b1, { lake: 1, wall: true, town: 1e9, seed })      gives what country() gives
//     lake   which side the water is on: 1 right, -1 left     wall   true: concrete, false: the slope with its trees
//     town   the beat its lights go out (-1e9: dark already)  worn   [from, to]: beats in which the asphalt is cracked open
//     more   [before, after]: so many beats further the road goes on at either end, for a camera that sees past them
//     lane   she runs along there: so many metres to the side of the water nobody stands in her way
//     folk   [from, to, way]: people stand along the road and look up toward `way` (radians from +x to +z), some of them hold up a phone
import { THREE, country, edge, railing, beside, hard, posts, roofs, STONE, once, held, mesh, rng, smooth, clamp, lerp, wave, PI, TAU, tarmac, seesPast, clearPath, thicket, MOSS, DARK } from './vista.js';
import { corners, CRAG } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';
import { wires } from 'places/city.js';
import { verge } from 'places/verge.js';
import { homes, MAP } from 'places/itomori.js';
import { NEAR } from 'places/vale.js';
import { reflects } from 'engine/mirror.js';
import { makeUtilityPole, makeCornerMirror } from 'models/street.js';
import { rockFinish } from 'models/rocks.js';
import { makeBush } from 'models/plants.js';
import { paintedTree } from 'places/woods.js';

export function* lakeroad(W, b0, b1, { lake: s = 1, wall = true, town = 1e9, folk = null, lane = 0, seed = 6, wet = 0, more = [4, 7], colour = 0x59606c, at = null } = {}) {
  const LAKE = -9, FACE = 14.6, A = b0 - more[0], B = b1 + more[1];
  // the land: level under the road, down to the water at once, wooded hills on the far shore; on the near side up behind the wall
  const prof = (r, b, n, m) => { r *= s; if (r < 0) { const u = -r; return wall ? (u < FACE + 3.2 ? 0 : (6.4 + 1.6 * m) * smooth((u - FACE - 3.2) / 2.4) + 0.5 * Math.max(0, Math.min(u, 84) - FACE - 5) * (0.7 + 0.6 * n)) : (u < 19 ? 0 : 0.62 * Math.min(u - 19, 60) * smooth((u - 19) / 6) * (0.7 + 0.6 * n)); }
    return r < QUAY - 0.2 ? 0 : -14 * smooth((r - QUAY + 0.2) / 3) - 2 * smooth((r - 22) / 20) + 17.5 * smooth((r - 118 - 10 * n) / 18) + 44 * smooth((r - 150) / 62) * (0.35 + m); };
  // (where the camera stands high above the road, no dark tree top comes up before it)
  const open = (h) => (W, l) => W.many(paintedTree('cedar', seed + h, h), l.filter(([x, , z]) => seesPast(x, z, 5, 60, -16)), { shadow: false });
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, at: at && { side: s, warm: town > -1e8, ...(wall ? {} : { vale: { open: (x, z) => !seesPast(x, z, 5, 60, -16) } }), ...at }, far: 200, step: 1.9, lawn: wall ? null : [6.5, 15, 45, 96], rim: [4.2, 4.2], green: (r) => r * s < QUAY - 1.6, close: 3,
    tone: (r, b, c, y) => { if (Math.abs(r) < 9) c.lerp(STONE, 0.4); if (y < LAKE + 1.4) c.lerp(STONE, 0.6); },
    wood: [...(wall ? [['cedar', -s * (FACE + 6), -s * 34, 90, 12], ['cedar', -s * 30, -s * 70, 200, 14]] : [['cedar', -s * 15, -s * 30, 70, 13, 1, open(13)], ['broad', -s * 13, -s * 24, 34, 7], ['cedar', -s * 28, -s * 66, 230, 15, 1, open(15)]]), ['cedar', s * 156, s * 246, 900, 11, 0.9], ['cedar', s * 205, s * 251, 800, 7, 0.5]] }), { L, H, r } = C; if (at && !wall) C.seen.push(...thicket(W, H, [796, 900, 836, 922], 5.5, 6, (x, z) => L.off(x, z) > 40 && !seesPast(x, z, 5, 60, -16)));
  way(W, A + 1.5, B - 1, { kind: 'asphalt', glow: 0.16 }); yield* tarmac(W, A, B, { out: 4.0, wet, colour }); yield;
  for (const e of [1, -1]) line(W, edge(A, B, e, 3.35, 1.2));
  let RAIL = [];
  // the rail: two ribs of white steel, an orange light on every other post
  { const E = edge(A, B, s, 4.4, 2.0); RAIL = E; railing(W, E, { heights: [0.62, 0.84], tall: 0.15, thick: 0.09, post: 0.98, colour: 0xe4eaf2 }); const m = new THREE.Matrix4(), on = E.filter((_, i) => i % 2 === 0), im = new THREE.InstancedMesh(once('raillight', () => new THREE.BoxGeometry(0.13, 0.13, 0.13)), once('raillightm', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.95, 0.22) })), on.length); on.forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, 1.05, z))); im.name = 'lights on the rail'; im.userData.hangs = 'on the posts'; im.computeBoundingSphere(); W.add(im); } yield;
  { const a = Math.max(A - 2, b0 - 19), e = Math.min(B + 6, b1 + 19); quay(W, L, a, e, s, LAKE); if (wall) { concrete(W, L, a, e, -s, FACE); shelf(W, L, H, a, e, -s, FACE); } } yield;
  // poles and wires on the side of the hill, a mirror on the bend
  { const run = []; for (let b = b0 + 1; b < B; b += 7) { const q = L.bank(b, -s * (FACE - 2.4)), at = W.group([[makeUtilityPole({ seed: 1 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.9, reach: 1.6, maybe: true }); if (at) run.push([at.x, 8.2, at.z]); } const w = []; for (let i = 1; i < run.length; i++) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) W.add(wires(w)); } yield;
  // what grows between the road and the wall, and over the wall
  if (wall) yield* verge(W, { L, H, b0: Math.max(A - 2, b0 - 19), b1: Math.min(B + 6, b1 + 19), side: -s, from: 4.2, bank: QUAY - 1.6, wall: { at: FACE, lean: 0.32, top: crown }, seed });
  // over the water: the town
  if (!at) { const l = [], q2 = rng(seed + 40), len = b1 - b0; for (let i = 0; i < 26 * len && l.length < 6.5 * len; i++) { const b = lerp(b0 - 10, b1 + 26, q2()), q = L.bank(b, s * (118 + 52 * q2() ** 1.35)), y = H(q.x, q.z); if (y < LAKE + 1 || y > LAKE + 34 || l.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 6.4)) continue; l.push([q.x, y - 0.4, q.z, q.ry + PI / 2 * Math.floor(q2() * 4) + 0.3 * (q2() - 0.5), 0.95 + 0.4 * q2()]); }
    if (l.length) C.seen.push(...roofs(W, l, { lit: town > -1e8, out: town, glow: 1.7 }));
    // further up, one sees only their windows: single lights in the trees, thicker toward the water
    if (town > -1e8) { const im = new THREE.InstancedMesh(once('farlight', () => new THREE.BoxGeometry(0.8, 0.6, 0.8)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.4, 0.7), fog: false }), 620), m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < 620; i++) { const q = L.bank(lerp(b0 - 4, b1 + 34, q2()), s * (116 + 74 * q2() ** 1.5 + 8 * Math.sin(i))), y = Math.max(LAKE + 1, H(q.x, q.z)); im.setMatrixAt(i, m.makeTranslation(q.x, y + 2 + 9 * q2() * smooth((y - LAKE - 6) / 12), q.z)); im.setColorAt(i, c.set([0xffffff, 0xffd8a0, 0xc8e8ff][i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2])); } im.name = 'windows on the far shore'; im.userData.hangs = 'in the houses'; im.computeBoundingSphere(); C.seen.push(W.add(im)); W.each((b) => { im.visible = b < town; }); } } yield;
  if (at && wall) evening(W, C.F, b0, b1);
  // people who have come out to look at it: along the rail and on the other side, in twos and threes, never in the way
  const off = (x, z) => { let d = 9; for (let i = 1; i < RAIL.length; i++) { const [a, b] = RAIL[i - 1], [c, e] = RAIL[i], l = Math.max(1e-6, (c - a) ** 2 + (e - b) ** 2), t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / l); d = Math.min(d, Math.hypot(a + (c - a) * t - x, b + (e - b) * t - z)); } return d; };      // (nobody stands in the rail, and nobody behind it: `inside`)
  const inside = (x, z) => { const q = L.loc(x, z); if (q.r * s < 0) return true; let d = 1e9, k = 0; RAIL.forEach(([a, b], i) => { const e = Math.hypot(a - x, b - z); if (e < d) { d = e; k = i; } }); return L.loc(RAIL[k][0], RAIL[k][1]).r * s > q.r * s; };
  // (and nobody where she will run: lane, so many metres to the side of the water)
  const run = lane && clearPath(W, L, b0, b1 + 4, { want: () => s * lane, wide: 0.76 }), path = []; if (run) for (let b = b0; b < b1 + 4; b += 0.1) path.push(L.bank(b, run(b))); const past = (x, z) => path.every(q => Math.hypot(q.x - x, q.z - z) > 1.7);
  if (folk) { const list = []; for (let b = folk[0]; b < folk[1]; b += 0.75) { const e = r() < 0.62 ? s : -s, q = beside(W, L, b, e, 6.0, 2.45, 10.4); if (!q || wave(b * 9, 3, 0.3, 4) < 0.42) continue; const n = 1 + Math.floor(r() * 2.6); for (let i = 0; i < n; i++) { const a = q.r + 0.5 * r(), p = [0, 0.3, -0.3, 0.6, -0.6, 0.9].map(d => L.bank(b + 0.21 * i, e * (a + d))).find(p => off(p.x, p.z) > 0.7 && inside(p.x, p.z) && past(p.x, p.z) && W.gap(p.x, p.z) > 2.5); if (p && W.gap(p.x, p.z) > 2.2 && W.clear(p.x, p.z, { hw: 0.7, H: 3.1 })) list.push([p.x, p.z, p.ry + 0.7 * (r() - 0.5) + (r() < 0.2 ? PI * r() : 0), 0, (r() < 0.2 ? 0.58 : 0.8) + 0.1 * r()]); } }
    crowd(W, list, { seed: 5, wear: 'festival', fine: 30, do: ['photo', 'sky', 'photo', 'point', 'sky', 'sky', 'photo'], up: { way: folk[2] } }); posts(W, list); } yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 90, op: 0.5, drift: [0.1, 0.06, 0.1] });
  for (const q of corners(b0, b1)) { const p = q.ahead(2.6); W.onTap(q.beat, () => air.burst(p.x, 0.5, p.z, 10)); }
  yield; return C;
}

// a white line along the edge of the road
function line(W, pts, w = 0.17) { const P = [], I = [], N = []; pts.forEach(([x, z, t], i) => { const c = Math.cos(t) * w / 2, q = Math.sin(t) * w / 2; P.push(x - c, 0, z + q, x + c, 0, z - q); N.push(0, 1, 0, 0, 1, 0); if (i) { const a = i * 2; I.push(a - 2, a, a - 1, a - 1, a, a + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = once('roadline', () => new THREE.MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), o = mesh(g, m, 0, 0, 0, false); o.name = 'white line'; W.add(o, 0, 0, { y: 0.02 }); }

// how high the wall is beside beat b
const crown = (b) => 7.4 + 1.1 * wave(b * 5.82, 0, 0.05, 3);
// behind its top the hill begins, smoothly: a strip of turf from the wall's edge back to where the slope is gentle (the land's own mesh is too coarse
// for the steep part: from above its edge was a row of teeth)
function shelf(W, L, H, b0, b1, s, u0) {
  const P = [], C = [], I = [], c = new THREE.Color(), st = 0.15, n = Math.ceil((b1 - b0) / st), row = 5;
  for (let i = 0; i <= n; i++) { const b = b0 + i * st, y0 = crown(b) - 0.03, u1 = u0 + 0.32 * y0, e = L.bank(b, s * (u0 + 8.6)), y1 = H(e.x, e.z) - 0.05;
    for (let j = 0; j <= row; j++) { const t = j / row, q = L.bank(b, s * lerp(u1, u0 + 8.6, t)), y = Math.max(lerp(y0, y1, t * t), H(q.x, q.z) + (j < row ? 0.12 : -0.05)); P.push(q.x, j ? y : y0, q.z); c.copy(DARK).lerp(MOSS, smooth((wave(q.x, q.z, 0.17, 4) - 0.35) * 3)); C.push(c.r, c.g, c.b); }
    if (i) for (let j = 0; j < row; j++) { const a = (i - 1) * (row + 1) + j, d = i * (row + 1) + j; if (s < 0) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, swardMat(CRAG), 0, 0, 0, false); o.receiveShadow = true; o.name = 'turf over the wall'; W.add(o);
}
// the bank on the side of the water: a wall of cut stone in courses, a coping on top, dark where the water comes up to it. Its top lies QUAY metres from the middle
const QUAY = 11.6;
function quay(W, L, b0, b1, s, lake) {
  const P = [], C = [], I = [], c = new THREE.Color(), GREY = new THREE.Color(0x717880), PALE = new THREE.Color(0x959a9c), WET = new THREE.Color(0x2c363e), MOSS = new THREE.Color(0x46593f), st = 0.055, n = Math.ceil((b1 - b0) / st), COURSE = 1.15, STONE = 1.9;
  // across: the coping's inner edge, its two upper edges, and then down the face, two rows at every joint
  const row = [[-1.35, 0.0, 1], [-1.3, 0.2, 1], [-0.02, 0.2, 1], [0, 0.17, 1], [0, -0.12, 0.8]]; for (let y = 0.12; y < -lake + 1.4; y += COURSE) { row.push([0, -y - 0.03, 0.42], [0, -y - 0.10, 1], [0, -y - COURSE + 0.05, 1]); }
  const w = row.length;
  for (let i = 0; i <= n; i++) { const b = b0 + i * st, m = b * 5.82;
    for (const [d, y, k] of row) { const at = Math.floor((-y - 0.12) / COURSE), o = m / STONE + (at % 2 ? 0.5 : 0), id = Math.floor(o), f = o - id, up = y >= -0.12, joint = up ? 0 : 1 - smooth(Math.min(f, 1 - f) / 0.09), q = L.bank(b, s * (QUAY + d + (up ? 0 : 0.30 * -y - 0.08 * joint - (k < 0.5 ? 0.08 : 0))));
      P.push(q.x, y, q.z); c.copy(GREY).lerp(PALE, up ? 0.8 : 0.7 * wave(id * 5.1, at * 3.7, 1, 4)).multiplyScalar(k * (1 - 0.5 * joint)); if (!up) c.lerp(WET, 0.85 * smooth((lake + 1.5 - y + 0.5 * wave(m, 0, 0.4, 2)) / 0.9)).lerp(MOSS, 0.6 * smooth((wave(m, y * 1.4, 0.5, 5) - 0.52) * 5)); C.push(c.r, c.g, c.b); }
    if (i) for (let j = 0; j < w - 1; j++) { const a = (i - 1) * w + j, e = i * w + j; if (s > 0) I.push(a, e, a + 1, a + 1, e, e + 1); else I.push(a, a + 1, e, a + 1, e + 1, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { dust: 0x6a7276, dustK: 0.1, crack: 0x23282e, size: 7, bump: 0.3, low: 0.8 }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'the quay wall'; W.add(o);
}

// the wall: slabs poured side by side, leaning back, a joint between two of them, holes for the water with dark streaks below, moss on top
function concrete(W, L, b0, b1, s, u0) {
  // (its columns lie where something is to be seen on a slab: the joint, the two holes; its rows likewise)
  const P = [], C = [], I = [], c = new THREE.Color(), GREY = new THREE.Color(0x7d848c), PALE = new THREE.Color(0x9aa0a2), WET = new THREE.Color(0x3f4850), MOSS = new THREE.Color(0x4c6246), SLAB = 3.4, ACROSS = [0, 0.018, 0.045, 0.15, 0.255, 0.3, 0.345, 0.44, 0.58, 0.675, 0.72, 0.765, 0.87, 0.955, 0.982], UP = [0, 0.07, 0.14, 0.3, 0.46, 0.6, 0.645, 0.67, 0.8, 0.88, 0.945, 0.955, 1], row = UP.length - 1, n = Math.ceil((b1 - b0) * 5.82 / SLAB) * ACROSS.length, k0 = Math.ceil(b0 * 5.82 / SLAB);
  for (let i = 0; i <= n; i++) { const k = k0 + Math.floor(i / ACROSS.length), f = ACROSS[i % ACROSS.length], m = (k + f) * SLAB, b = m / 5.82, top = crown(b), joint = 1 - smooth(Math.min(f, 1 - f) / 0.045), shade = 0.86 + 0.24 * wave(k * 7.3, 2, 1, 4);
    for (let j = 0; j <= row; j++) { const t = UP[j], y = -0.3 + t * (top + 0.3), cap = t > 0.95 ? 0.22 : 0, q = L.bank(b, s * (u0 + 0.32 * y - cap)); P.push(q.x, y, q.z);
      const hole = Math.min(Math.abs(f - 0.3), Math.abs(f - 0.72)), drip = smooth((0.045 - hole) / 0.04) * smooth((0.66 - t) / 0.03), run = smooth((wave(m, 0, 2.3, 5) - 0.52) * 6) * smooth((t - 0.25) / 0.6);
      c.copy(GREY).lerp(PALE, 0.5 * wave(m, y * 2, 0.35, 1)).multiplyScalar(shade); c.lerp(WET, clamp(0.75 * drip + 0.6 * run + 0.35 * smooth((0.14 - t) / 0.14))).lerp(MOSS, clamp(0.85 * smooth((t - 0.88 + 0.12 * wave(m, 1, 0.8, 2)) / 0.08))).multiplyScalar(1 - 0.6 * joint); C.push(c.r, c.g, c.b); }
    if (i) for (let j = 0; j < row; j++) { const a = (i - 1) * (row + 1) + j, d = i * (row + 1) + j; if (s < 0) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { dust: 0x6a7276, dustK: 0.12, crack: 0x23282e, size: 9, bump: 0.35, low: 0.8, joints: 0 }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'the concrete wall'; W.add(o);
  const l = [], r = rng(29); for (let b = b0; b < b1; b += 0.3) { if (wave(b * 6, 2, 0.4, 3) < 0.42) continue; const q = L.bank(b, s * (u0 + 3.2 + 1.0 * r())), k = 0.6 + 0.7 * r(); if (seesPast(q.x, q.z, 1.6 * k)) l.push([q.x, crown(b) - 0.6 + 0.3 * r(), q.z, r() * TAU, k]); } W.many(makeBush({ seed: 3 }), l, { shadow: false });
}

// the village on the other side is at home: light in its windows, on all four sides of every house, and it stands in the water too
// (the houses are vale.js's; it lights one side of them, as they are seen from the lane)
function evening(W, F, b0, b1) {
  const P = [], C = [], I = [], r = rng(77), c = new THREE.Color(), HUE = [0xffb050, 0xffc878, 0xffa040, 0xffe0b0]; let i = 0;
  for (const o of homes(false)) { i++; const two = i % 5 < 3, w = 10.5 + i % 3, d = 9 + i % 2, co = Math.cos(o.ry), si = Math.sin(o.ry), p = F.at(o.s, o.r), y0 = o.y - F.y0; if (F.L.off(p.x, p.z) < NEAR - 12 || r() < 0.12) continue;
    for (const [far, across, n] of [[d / 2, 0, 3], [-d / 2, 0, 3], [w / 2, 1, 2], [-w / 2, 1, 2]]) for (let k = 0; k < n; k++) for (const v of two ? [2.5, 7.1] : [2.5]) { if (r() < 0.42) continue; const u = (k - (n - 1) / 2) * 3.3, h = 0.75 + 0.2 * r(), b = P.length / 3; c.set(HUE[Math.floor(r() * 4)]).multiplyScalar(1.5 + 1.1 * r());
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = u + e * 1.15, z = far + Math.sign(far) * 0.16, a = across ? z : q, t = across ? q : z, S = o.s + co * t - si * a, R = o.r + si * t + co * a, g = F.at(S, R); P.push(g.x, y0 + v + f * h, g.z); C.push(c.r, c.g, c.b); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const o = mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), 0, 0, 0, false); o.name = 'windows over the water'; o.userData.hangs = 'in the houses'; W.add(o); reflects(W, [o], b0, b1, MAP.lake.y - F.y0);
}
