// What the night places of this chapter are built on: land along the way that falls to the round lake on the right, hills over
// the water, the town by it, and the sky with the comet in all of it.
//   const C = yield* country(W, b0, b1, { prof, tone, lake, wood, lights })      gives { L, H, r, MID, seen }
//     seen: what the lake mirrors (the land, its woods, the hills behind); C.seen.push(...roofs(W, ...)) puts houses and their lights in it
//     prof(r, b, n, m)    how high the land is r metres to the right of the way (left: negative), n and m soft noise 0..1
//     tone(r, b, c, y, x, z)   its colour, on top of the grass
//     at       { round, side, warm }: this stretch lies on the shore of the one Itomori (itomori.js), `round` degrees round its lake (-90: the lane,
//              0: the bluff, 90: the far shore, 180: where it comes down), `side` 1 with the water on the right. Beyond some fifty metres
//              everything is the town's own land then: hills, woods, houses, the round water. C.hit: where the piece comes down
//              or { s, r, up, bear }: anywhere else on that map, `up` the height there of the way, `bear` 0 along the lane, 90 down to the lake
//     firm     the land falls away only from where the paving ends (it needs `rim`): else a road on a bank hangs in the air at its bends
//     lake     how high the water lies          wood: [[kind, from r, to r, how many, height], ...]  painted trees
import * as THREE from 'three';
import { mesh, once, held, glow, Kit, craft, box, PAINT } from 'models/core.js';
import { midline, sheet, tiles, grass, rng, smooth, clamp, lerp, wave, CRAG, PI, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { beatNear, posAt, yAt } from 'engine/path.js';
import { focusAt, heroPose, poseAt } from 'engine/camera.js';
import { paintedTree } from 'places/woods.js';
import { water } from 'engine/skies.js';
import { MAP } from 'places/itomori.js';
import { spot, vale, NEAR, WOODS } from 'places/vale.js';
import { reflects } from 'engine/mirror.js';
import { ranges } from 'places/far.js';
import { groundAt } from 'places/folklanes.js';
import { sight } from 'places/folkroad.js';
import * as M from 'models/plants.js';

export const MOSS = new THREE.Color(0x4c6b44), DARK = new THREE.Color(0x2f4c3e), STONE = new THREE.Color(0x7d8086), EARTH = new THREE.Color(0x6d6257);
// the camera can stand further back than World.clear() looks (a side view from up in the wood): no tree there either, nor right before it
const EYES = new Map(); export const eyes = (b, tall) => { const k = b + (tall ? 'p' : 'w'); let c = EYES.get(k); if (!c) EYES.set(k, c = heroPose(poseAt(focusAt(b, tall), yAt(b), b, tall), b, tall)); return c; };
// does something R wide at (x, z) stand between the camera and (tx, tz), at any beat from b0 to b1?
export const inFront = (x, z, R, { x: tx, z: tz }, b0, b1) => { for (const tall of [false, true]) for (let b = b0; b <= b1; b += 0.5) { const { p } = eyes(b, tall), dx = tx - p[0], dz = tz - p[2], n = Math.hypot(dx, dz) || 1, f = ((x - p[0]) * dx + (z - p[2]) * dz) / n; if (f > 0 && f < n && Math.abs((x - p[0]) * dz - (z - p[2]) * dx) / n < R) return true; } return false; };
export const seesPast = (x, z, R, reach = 24, since = 4) => { const bn = Math.floor(beatNear(x, z)); for (const tall of [false, true]) for (let b = bn + since; b <= bn + 26; b += 0.5) { const { p, t } = eyes(b, tall), dx = t[0] - p[0], dz = t[2] - p[2], n = Math.hypot(dx, dz) || 1, f = ((x - p[0]) * dx + (z - p[2]) * dz) / n, a = Math.abs((x - p[0]) * dz - (z - p[2]) * dx) / n; if (f > -R && f < reach && a < R + 1.2 + Math.max(0, f) * 0.62) return false; } return true; };
export function* country(W, b0, b1, { prof, tone = null, lake = -20, wood = [], seed = 5, step = 2.2, hills = 1, w = 5, lawn = [6, 20], rim = null, green = null, far = 160, deep = 0x0c2030, close = 5, to = b1 + 1, bare = false, firm = false, at = null } = {}) {
  const L = midline(b0, b1, { w }), r = rng(seed * 31), MID = L.mid((b0 + b1) / 2), len = (b1 - b0) * 5.81, S = len * 0.72 + far * 2, x0 = MID.x - S / 2, z0 = MID.z - S / 2;
  // (past the two ends there is no left and right by distance: the land goes on straight, or it would break off along a line)
  const ends = [[L.mid(b0 - 17), -1], [L.mid(b1 + 17), 1]], side = (x, z) => { const q = L.loc(x, z); for (const [m, s] of ends) if (((x - m.x) * m.dx + (z - m.z) * m.dz) * s > 0 && q.d > 1) return { ...q, r: (z - m.z) * m.dx - (x - m.x) * m.dz }; return q; };
  const brim = (x, z) => smooth((Math.min(x - x0, x0 + S - x, z - z0, z0 + S - z) - 2) / 26);
  // on the real shore: the road is a rigid piece beside the round water, and from some thirty metres on its own bank goes over into the land there
  let F = null; const past = (x, z) => { for (const [m, s] of ends) { const a = ((x - m.x) * m.dx + (z - m.z) * m.dz) * s; if (a > 0) return a; } return 0; }, off = (x, z) => { const q = side(x, z); return Math.hypot(Math.min(Math.abs(q.r), q.d ?? 1e9), past(x, z)); };
  if (at) { const f = (at.round ?? 0) * PI / 180, R = MAP.lake.R + (at.out ?? 4), a = L.mid(b0), e = L.mid(b1), way = Math.atan2(e.z - a.z, e.x - a.x); F = yield* spot((a.x + e.x) / 2, (a.z + e.z) / 2, at.bear != null ? { s: at.s, r: at.r, up: at.up, way, bear: at.bear * PI / 180, off } : { s: MAP.lake.s + Math.cos(f) * R, r: MAP.lake.r + Math.sin(f) * R, up: MAP.lake.y - lake, way, bear: f + at.side * PI / 2, off }); yield; }
  const H = (x, z) => { const q = side(x, z), f = bare ? 1 : q.d < 30 ? smooth(firm ? (offRoad(x, z) - rim[q.r < 0 ? 0 : 1] - 0.4) / close : (W.gap(x, z) - 2.4) / close) : 1; if (!f) return 0; const own = prof(q.r, q.b, wave(x, z, 0.09, 3), wave(x, z, 0.031, 6)); if (F) { const d = off(x, z), k = smooth((d - 30) / 24); return f * (k ? lerp(own, F.h(x, z), k) : own); } return f * lerp(lake - 6, own, q.d < 30 ? 1 : brim(x, z)); };
  const col = (x, z, c, y) => { const q = side(x, z); c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)); if (tone) tone(q.r, q.b, c, y ?? 0, x, z); return c; };
  let seen;
  if (F) {
    const h = len / 2 * 0.76 + NEAR + 22; seen = []; yield* tiles(W, { x0: MID.x - h, z0: MID.z - h, w: h * 2, d: h * 2, step: step * 0.8, h: H, tone: col, mat: swardMat(CRAG), name: 'the land', keep: (x, z, R = 0) => off(x, z) < NEAR + R }); yield;
    yield* vale(W, F, { h: H, night: true, warm: at.warm, span: [b0, b1], deep, thin: 0.12, ...at.vale }); wood = wood.filter(q => Math.abs(q[1]) < WOODS).map(([k, a, b, n, ...o]) => [k, a, Math.sign(b) * Math.min(Math.abs(b), WOODS + 2), n, ...o]); yield;
  } else {
    seen = [sheet(W, { x0, z0, w: S, d: S, step: Math.max(step, S / 210), h: H, tone: col, mat: swardMat(CRAG), name: 'the land' })]; yield;
  if (lake > -90) { const wat = water(S + 420, S + 420, { deep, clear: 0.12, ripple: 0.026, windy: 0.07, mirror: 0.94, name: 'the lake' }); W.add(wat, MID.x, MID.z, { y: lake }); reflects(W, seen, b0, to, lake); }
  if (hills) for (const o of ranges(W, MID.x, MID.z, lake, b0, [[S / 2 + 150, 34 * hills, 0.75, 2 + seed], [S / 2 + 200, 56 * hills, 0.5, 5 + seed]], to)) { o.rotation.y = PI * 0.75; seen.push(o); }      // (the two ends of their ring don't meet: that spot goes behind us) yield;
  }
  for (const [kind, a, b, n, h, k = 1, make] of wood) { const l = [], put = [];
    for (let i = 0; i < n * 3 && l.length < n; i++) { const q = L.bank(b0 - 12 + r() * (b1 - b0 + 26), lerp(a, b, r())), y = H(q.x, q.z), s = 0.8 + r() * 0.5; if (y < lake + 0.4 || L.off(q.x, q.z) < Math.min(Math.abs(a), Math.abs(b)) - 0.5 || W.gap(q.x, q.z) < 3 || put.some(p => Math.abs(p[0] - q.x) + Math.abs(p[1] - q.z) < 3.6 * k) || Math.abs(L.loc(q.x, q.z).r) < 60 && !W.clear(q.x, q.z, { hw: h * (Math.abs(a) < 30 ? 0.36 : 0.2), H: h * s, y }) || Math.abs(L.loc(q.x, q.z).r) < 60 && !seesPast(q.x, q.z, h * s * 0.36)) continue; put.push([q.x, q.z]); l.push([q.x, y - 0.3, q.z, 0, s]); if (i % 250 === 249) yield; }
    seen.push(...(make ? make(W, l) : W.many(paintedTree(kind, seed + Math.round(h), h), l, { shadow: false }))); yield; }      // (make(W, places): trees of another kind on the places of these)
  // the bank beside the road: turf first, then autumn grass, and susuki further out (lawn: from, to, how many metres the tall ones go on, from how far one sees them, and how far one tuft stands from the next: 1.2 where one looks down on it; rim: how wide the
  // paving is past the way, left and right: the grass begins right there, however the road bends, not `from` metres off its middle; green(r, x, z): where it may grow at all)
  if (lawn) { const [near, to2, more = 9, sight = 56, apart = 1.7] = lawn, half = len * 0.36 + 34 + Math.max(0, more - 9) * 0.7, out = (x, z, r) => rim ? offRoad(x, z) - rim[r < 0 ? 0 : 1] - 0.3 : Math.abs(r) - near;
    grass(W, { x0: MID.x - half, z0: MID.z - half, w: half * 2, d: half * 2, S: apart, reach: sight, season: 'autumn', tone: (x, z, c) => col(x, z, c), h: H, flowers: { nokongiku: 0.18, himejoon: 0.14, kikyo: 0.06 }, keep: (x, z) => { const q = L.loc(x, z), a = Math.abs(q.r), e = out(x, z, q.r); if (e < 0 || green && !green(q.r, x, z) || W.gap(x, z) < 2 || a > to2 + more || q.b < b0 - 3 || q.b > b1 + 5 || H(x, z) < lake + 0.4) return 0; const n = wave(x, z, 0.23, 2); return e < 0.8 || n < 0.38 ? 1 : more && n > 0.60 && a > near + 2 ? 3 : 2; } }); yield; }
  // where the piece comes down, as high as the hills behind that place reach from here: over them it is always seen
  let hit = null; if (F) { const c = F.rigid(MAP.second.s, MAP.second.r); let y = 0; for (const b of [b0, (b0 + b1) / 2, b1]) { const m = L.mid(b), D = Math.hypot(c.x - m.x, c.z - m.z), a = Math.atan2(c.z - m.z, c.x - m.x); for (let d = 90; d < 1700; d += 14) for (const t of [-0.2, -0.1, 0, 0.1, 0.2]) y = Math.max(y, (F.h(m.x + Math.cos(a + t) * d, m.z + Math.sin(a + t) * d) + 24) / d * D * (b === b1 ? 0.7 : 0.85)); } hit = [c.x, y, c.z]; }
  return { L, H, r, MID, side, S, seen, F, hit };
}

// low trees on a slope the shared woods had to leave (they would stand before the camera): x, z from .. to, one every `gap` metres
export const thicket = (W, H, [x0, x1, z0, z1], gap = 6, h = 5, keep = () => true) => { const r = rng(246), l = [[], []]; let i = 0; for (let x = x0; x < x1; x += gap) for (let z = z0; z < z1; z += gap) { const X = x + (r() - 0.5) * gap, Z = z + (r() - 0.5) * gap, s = 0.75 + 0.6 * r(), t = r() * TAU; if (keep(X, Z)) l[i++ % 2].push([X, H(X, Z) - 0.4, Z, t, s]); } return l.flatMap((q, k) => W.many(paintedTree('broad', 4 + k, h), q, { shadow: false })); };

// the houses of the town seen from above: tiled roofs, a warm window or two. list: [x, y, z, turn, scale]. `out`: the beat its lights go. Gives back its meshes
export function roofs(W, list, { lit = true, out = 1e9, glow: g = 1 } = {}) {
  const o = once('smallhouse', () => { const k = new Kit(77); k.add(box(7, 3.2, 5, 0.05), 0x8f8a80, PAINT, 0, 1.6, 0); for (const s of [-1, 1]) k.add(box(8, 0.24, 3.7, 0.05), 0x3c4654, PAINT, 0, 4.1, s * 1.55, { rx: s * 0.52 }); k.add(box(8.1, 0.3, 0.4, 0.05), 0x2f3844, PAINT, 0, 5.02, 0); return craft(k.geo(0.1)); });
  const all = W.many(o, list, { shadow: false }); if (!lit) return all;
  const r = rng(list.length), T = [], n = new THREE.Object3D(), geo = once('smallwindow', () => new THREE.BoxGeometry(1.5, 1.0, 0.1)), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9 * g, 1.2 * g, 0.55 * g), fog: false }), full = m.color.clone(); held(m.color);
  for (const [x, y, z, t, s = 1] of list) for (const [a, b, u] of [[-1.8, 2.56, 0], [1.7, 2.56, 0], [-1.8, -2.56, 0], [1.7, -2.56, 0], [3.56, 0, 1], [-3.56, 0, 1]]) { if (r() < 0.35) continue; const c = Math.cos(t), q = Math.sin(t); n.position.set(x + (a * c + b * q) * s, y + 1.75 * s, z + (-a * q + b * c) * s); n.rotation.set(0, t + u * PI / 2, 0); n.scale.setScalar(s); n.updateMatrix(); T.push(n.matrix.clone()); }
  const im = new THREE.InstancedMesh(geo, m, T.length); T.forEach((q, i) => im.setMatrixAt(i, q)); im.name = 'windows of the town'; im.userData.hangs = 'in the walls'; im.computeBoundingSphere(); all.push(W.add(im));
  if (out < 1e8) W.each((b) => { const u = b - out; m.color.copy(full).multiplyScalar(u < 0.06 ? 1 : u < 0.2 ? 0.3 : u < 0.32 ? 0.8 : 0.02); }); return all;
}

// what one can run into, though it is one of many: the line stops at it. It stays where it was put
export const hard = (W, ...all) => { for (const o of all.flat()) W.solids.add(o, W.cur, { fix: true }); return all[0]; };
// people are drawn by a shader that moves them, so what one runs into is a post for each: [[x, z], ...]. It is never seen
export function posts(W, list, name = 'people', r = 0.42) { const o = W.many(mesh(once('personpost', () => new THREE.CylinderGeometry(1, 1, 2, 8).translate(0, 1, 0)), new THREE.MeshBasicMaterial(), 0, 0, 0, false), list.map(([x, z]) => [x, 0, z, 0, r]), { shadow: false }); for (const m of [o].flat()) { m.name = name; hard(W, m); m.material = once('unseen', () => new THREE.MeshBasicMaterial({ visible: false })); } }
// where rows on both sides may stand: from r0 metres on outwards, the first place that leaves the way free
export const beside = (W, L, b, s, r0, room = 2, max = 16) => { for (let a = r0; a < max; a += 0.25) { const q = L.bank(b, s * a); if (W.gap(q.x, q.z) > room) return { ...q, r: a }; } return null; };
// The path of somebody who runs or rides beside the way: as near as can be to `want(b)` metres (its sign says which side), off the way by
// `room`, and with `wide` metres to everything solid that stands there by now (poles, stalls, the rail), bending round it in good time.
// Gives r(b), in its `tight` by how much it comes too near to something all the same, and in its `cost` how bad it is altogether. Call it when the place is furnished.
// fine: for one who runs in between lamp posts: looked at twice as closely, from his knees to his head, and up to the middle of the road; with H, the height of the ground, he does not go down the side of a hill;
// with when(b), the beat at which he comes by there, he keeps out of the player's sight of the next corners;  upTo: further out than this he had better not go (there the road ends)
export function clearPath(W, L, b0, b1, { want, room = 1.9, wide = 0.8, fine = false, H = null, when = null, upTo = 99 }) {
  const G = new Map(), key = (x, z) => Math.floor(x) * 65536 + Math.floor(z), st = fine ? 0.1 : 0.2, dr = 0.2, n = Math.ceil((b1 - b0) / st), s = Math.sign(want((b0 + b1) / 2)), [m, a0, most, bend, wish, soft] = fine ? [56, 0.4, 1, 1, 0.025, 3] : [32, 1.6, 2, 0.5, 0.05, 2];
  const add = (P) => { for (let i = 0; i < P.length; i += 2) { const k = key(P[i], P[i + 1]), l = G.get(k); if (l) l.push(P[i], P[i + 1]); else G.set(k, [P[i], P[i + 1]]); } }, had = new Set(), pl = W.places.indexOf(W.cur);
  for (const q of W.solids.bodies) if (q.pts && q.place === W.cur) { add(q.pts); had.add(q.o); } for (const o of W.root.children) if (o.userData.place === pl && !had.has(o) && /rail|lantern|lamp|pole|stall|house|shop|steps/i.test(o.name) && !/lights/.test(o.name)) add(W.solids.cut(o, 0)); for (const o of W.root.children) if (o.userData.place === pl && o.name === 'stall') for (const y of [1.2, 1.9, 2.6]) add(W.solids.cut(o, y));      // (the line never gets to these, they do)
  const low = (x, z) => { let d = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = G.get(key(x + i, z + j)); if (l) for (let k = 0; k < l.length; k += 2) d = Math.min(d, Math.hypot(l[k] - x, l[k + 1] - z)); } return d; };
  // (fine: from the knees to the head, not only as high as the line; a roof over a shop front or a lantern on its pole is higher)
  const high = fine ? groundAt(W, Array.from({ length: Math.ceil((b1 - b0) * 2) + 1 }, (_, i) => { const q = L.bank(b0 + i / 2, s * 4.4); return [q.x, q.z, 5.6]; })) : null, far = high ? (x, z) => Math.min(low(x, z), high(x, z)) : low;
  const look = when && sight(W);
  let cost = new Float32Array(m), back = []; for (let i = 0; i <= n; i++) { const b = b0 + i * st, w = Math.abs(want(b)), way = posAt(b), level = H ? H(way.x, way.z) : 0, t = when ? when(b) : 0, sees = look ? 2 * look.matters(b - t) : 0, next = new Float32Array(m), from = new Int16Array(m); for (let j = 0; j < m; j++) { const a = a0 + j * dr, q = L.bank(b, s * a), g = W.gap(q.x, q.z), o = far(q.x, q.z), here = wish * (a - w) ** 2 + (fine ? 8 * Math.max(0, room - g) + 60 * Math.max(0, room - 0.9 - g) + 600 * Math.max(0, 0.69 * wide - o) : 60 * Math.max(0, room - g)) + 90 * Math.max(0, wide - o) + 14 * Math.max(0, a + 0.35 - upTo) + (H ? 30 * Math.max(0, Math.abs(H(q.x, q.z) - level) - 0.6) : 0) + (sees ? sees * look.hides(t, q.x, q.z) : 0); let c = 1e9, k = j; for (let d = -most; d <= most; d++) { const o = j + d; if (o < 0 || o >= m) continue; const v = cost[o] + bend * d * d; if (v < c) { c = v; k = o; } } next[j] = c + here; from[j] = k; } cost = next; back.push(from); }
  const least = Math.min(...cost); let j = cost.indexOf(least); const R = new Float32Array(n + 1); for (let i = n; i >= 0; i--) { R[i] = a0 + j * dr; j = back[i][j]; }
  const S = R.map((_, i) => { let v = 0; for (let d = -soft; d <= soft; d++) v += R[clamp(i + d, 0, n)]; return v / (2 * soft + 1); }), f = (b) => { const t = clamp((b - b0) / st, 0, n - 1e-3), i = Math.floor(t); return s * lerp(S[i], S[i + 1], t - i); };
  f.tight = Math.max(...Array.from(S, (a, i) => { const q = L.bank(b0 + i * st, s * a); return wide - far(q.x, q.z); })); f.cost = least; return f;
}
// no tree grows through a house, a string of lanterns or a pole, nor over the way: those that do go. trees, things: names
export function thin(W, { trees = /tree|far wood/, things = /house|town hall|lantern|pole|stall|torii/i, crown = 4.2 } = {}) {
  const box = new THREE.Box3(), size = new THREE.Vector3(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Vector3(), T = [], S = [], WIRE = [], i0 = W.places.indexOf(W.cur); W.root.updateMatrixWorld(true);
  for (const o of W.root.children) { if (o.userData.place !== i0) continue; if (o.isInstancedMesh) { if (trees.test(o.name)) T.push(o); continue; } if (o.name === 'wires') { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) WIRE.push(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone()); continue; } if (!things.test(o.name)) continue;
    const keep = o.matrixWorld.clone(); inv.copy(keep).invert(); box.makeEmpty(); o.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.union(g.boundingBox.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld))); }); if (!box.isEmpty() && box.getSize(size).x < 40) S.push({ inv: inv.clone(), box: box.clone(), k: o.scale.x }); }
  let n = 0; for (const o of T) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); p.setFromMatrixPosition(M).add(o.position); if (p.y < -50) continue; const R = crown * M.getMaxScaleOnAxis(); let bad = Math.abs(p.y) < 6 && W.gap(p.x, p.z) < R + 1; for (const t of S) { if (bad) break; q.copy(p).applyMatrix4(t.inv); q.y = clamp(q.y + 3 / t.k, t.box.min.y, t.box.max.y); bad = t.box.distanceToPoint(q) * t.k < R; } bad = bad || WIRE.some(w => w.y < p.y + 3.4 * R && Math.hypot(w.x - p.x, w.z - p.z) < R); if (!bad) continue; n++; p.sub(o.position).y -= 90; M.setPosition(p); o.setMatrixAt(i, M); }
  return n;
}
// what one looks at from behind here and there (the top of the wall, the far end of a hill) has two sides
export const both = (W, names = /stone wall|hills|the land/) => { const i = W.places.indexOf(W.cur); for (const o of W.root.children) if (o.userData.place === i) o.traverse(m => { if (m.isMesh && names.test(m.name || o.name)) for (const t of [m.material].flat()) t.side = THREE.DoubleSide; }); };
export { THREE, mesh, once, held, glow, clamp, lerp, smooth, wave, rng, PI, TAU };
import { sections, toXZ, offRoad } from 'engine/road.js';
// a line that keeps `off` metres from the edge of the road, on its right (s 1) or its left (-1), a point every `every` metres: [x, z, turn]
export function edge(b0, b1, s, off, every = 1.5) {
  const L = sections(b0, b1).map(q => toXZ(q.u, s > 0 ? q.hi + off : q.lo - off)), out = [], n = 4; let left = 0;
  const S = L.map((_, i) => { let x = 0, z = 0, w = 0; for (let d = -n; d <= n; d++) { const p = L[clamp(i + d, 0, L.length - 1)]; x += p[0]; z += p[1]; w++; } return [x / w, z / w]; });
  for (let i = 1; i < S.length; i++) { const [a, b] = S[i - 1], [x, z] = S[i], l = Math.hypot(x - a, z - b); while (left <= l) { const t = left / Math.max(l, 1e-6); out.push([a + (x - a) * t, b + (z - b) * t, Math.atan2(x - a, z - b)]); left += every; } left -= l; }
  return out;
}
// the guard rail along such a line (places/guardrail.js), s as it was for edge(). Answers where its posts stand: [[x, y, z, turn, 1], ...]
import { guardrail } from 'places/guardrail.js';
export function railing(W, pts, s = 1) {
  const G = guardrail([pts], { side: s }); W.add(G.ribbon, G.x, G.z); hard(W, G.ribbon); W.many(G.posts, G.at); return G.at;
}
// a country road under the way: smooth edges, worn, grass eating into it. Dry, it is the old asphalt of the village lane (places/lane.js)
import { groundMat } from 'engine/ground.js';
import { ASPHALT, wetMat } from 'places/city.js';
import { strip } from 'places/lane.js';
import { damp } from 'places/damp.js';
// the shower is over: water stands in the hollows of the road, and the sky with the comet lies in it (places/damp.js)
export const DEW = { size: 0.32, clear: 0.6, more: 0.02, dry: 0.6, sky: 0.75 };
export function* tarmac(W, b0, b1, { out = 0.35, colour = 0x59606c, y = 0.012, name = 'the road', paint = ASPHALT, wet = 0, dew = null } = {}) {
  const S = sections(b0, b1), P = [], I = [], N = [], sides = (q, m = 0) => { const e = 0.35 * (wave(q.u, 0, 0.5, 3) - 0.5) + m; return [q.lo - out - e, q.hi + out + e]; };
  if (!wet && paint === ASPHALT) { const o = strip(S.map(q => { const [l, h] = sides(q, 0.25); return [...toXZ(q.u, l), ...toXZ(q.u, h), l, h]; }), colour, dew); o.name = name; W.add(o, 0, 0, { y }); yield; return o; }
  S.forEach((q, i) => { for (const v of sides(q)) { const [x, z] = toXZ(q.u, v); P.push(x, 0, z); N.push(0, 1, 0); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = wet ? wetMat(paint, { colour, wet, name: 'tarmac' }) : dew ? damp(groundMat(paint, { colour, name: 'tarmac' }), { value: dew.wet ?? 1 }, { mirror: false, ...dew }) : groundMat(paint, { colour, name: 'tarmac' }); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1; const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o, 0, 0, { y }); yield; return o;
}
