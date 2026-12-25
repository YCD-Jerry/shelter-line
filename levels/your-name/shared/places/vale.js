// The one Itomori (itomori.js) set down round any stretch of any chapter's way. The land is a rigid piece: the same lake, the same
// tongue of land, the same hills every time, laid along the middle of that stretch; only its lane follows the way in its bends.
//
//   const F = yield* frame(O, L, where);     where: the metre s of the lane that lies at B0      F.map(x, z) -> [s, r, q]
//   F.at(s, r) -> { x, z, ry }               F.beat(s) -> beside which beat                       F.h(x, z) the height
//   const V = yield* vale(W, F, { h, night, clear })       hills, woods, far hamlets, the bare bluff, the water. Everything further than NEAR
//                                            metres from the way; what is nearer the place builds itself, with real trees and houses
import * as THREE from 'three';
import { Kit, mesh, clamp, lerp, smooth, PAINT } from 'models/core.js';
import { survey, ground, shore, homes, grows, bluff, bank, MAP } from './itomori.js';
import { Field, skyOn, rnd } from './relief.js';
import { Wood, country, aired, inThisAir, CEDAR, BROAD } from './grove.js';
import { skin, matOf, inAir } from './highlands.js';
import { homestead, paneMat } from './homes.js';
import { water } from '../engine/skies.js';
import { reflects } from '../engine/mirror.js';

export const NEAR = 58, WOODS = 36, STEP = 5.82, HIGH = 36;
const KEEP = [['long', 1], ['long', 2], ['low', 2], ['long', 4], ['low', 5], ['long', 8], ['iron', 3]].map(([kind, seed]) => ({ kind, seed, plain: true }));      // the houses of the far hamlets
const SLATE = [0x747a8a, 0x626678, 0x8a766c, 0x6a7282, 0x808086], ELSEWHERE = 330;      // (their roofs, each a little darker or browner; further from the way than ELSEWHERE a house is five boxes)
const { hypot, atan2, PI, sin, cos, min, max, abs } = Math;

export function* frame(O, L, where, gone = false) {
  yield* survey(); homes(); yield; const { B0, B1 } = O, bm = (B0 + B1) / 2, p = L.mid(bm), a = L.mid(B0), e = L.mid(B1), l = hypot(e.x - a.x, e.z - a.z) || 1, fx = (e.x - a.x) / l, fz = (e.z - a.z) / l, sc = where + (bm - B0) * STEP, beat = (s) => B0 + (s - where) / STEP;
  const rigid = (s, r) => ({ x: p.x + (s - sc) * fx - r * fz, z: p.z + (s - sc) * fz + r * fx, ry: atan2(fx, fz) });
  // (near the way the lane's own bends count, further off the land keeps its shape)
  // (beyond the two ends of the lane it goes straight on: what lies ahead of the end is measured along and across. Its distance alone, taken for how far to the side it is, would be a hill on the left and a cut on the right of one line)
  const map = (x, z) => { const dx = x - p.x, dz = z - p.z, q = L.loc(x, z); let s = sc + dx * fx + dz * fz, r = -dx * fz + dz * fx; const w = 1 - smooth((q.d - 42) / 34); if (w > 0) { let on = 0, side = q.r; if (q.b < B0 - 13 || q.b > B1 + 13) { const m = L.mid(q.b); on = (x - m.x) * m.dx + (z - m.z) * m.dz; side = (z - m.z) * m.dx - (x - m.x) * m.dz; }
    s = lerp(s, where + (q.b - B0) * STEP + on, w); r = lerp(r, side, w); } return [s, r, q]; };
  const at = (s, r) => { const b = beat(s); return abs(r) < 66 && b > B0 - 12 && b < B1 + 12 ? L.bank(b, r) : rigid(s, r); };
  return { where, gone, B0, B1, t: O.t, L, beat, rigid, map, at, on: (s) => beat(s) > B0 - 3 && beat(s) < B1 + 5, yaw: atan2(-fz, fx), origin: rigid(0, 0), h: (x, z) => { const [s, r] = map(x, z); return ground(s, r, gone); } };
}

// The same land, looked at from somewhere else than the lane: the point (s, r) of the map, `up` metres high there, lies at (x, z) at
// height 0, and one who goes on along `way` (radians, from +x to +z) goes along `bear` on the map (0: +s, PI / 2: +r). off(x, z): how
// far from the way; within some sixty metres of it the place makes its own ground
export function* spot(x, z, { s: s0, r: r0, up = null, way = PI / 4, bear = PI / 2, off = () => 1e9, gone = false }) {
  yield* survey(); homes(); yield; const a = way - bear, fx = cos(a), fz = sin(a), y0 = up ?? ground(s0, r0, gone), rigid = (s, r) => ({ x: x + (s - s0) * fx - (r - r0) * fz, z: z + (s - s0) * fz + (r - r0) * fx, ry: atan2(fx, fz) }), map = (X, Z) => { const dx = X - x, dz = Z - z; return [s0 + dx * fx + dz * fz, r0 - dx * fz + dz * fx, { d: off(X, Z), r: 0, b: -1e9 }]; };
  return { gone, y0, B0: 0, B1: 0, L: { off }, beat: () => -1e9, rigid, map, at: rigid, on: () => false, yaw: atan2(-fz, fx), origin: rigid(0, 0), h: (X, Z) => { const [s, r] = map(X, Z); return ground(s, r, gone) - y0; } };
}

// ---- once for all chapters: where every tree stands and what the open ground is like (before, and after)
const c1 = new THREE.Color(), col = (l) => l.map(c => new THREE.Color(c)), CED = col([0x2b6446, 0x2f6d48, 0x386f45, 0x295c4b, 0x3f7848]), BRO = col([0x4a8a3a, 0x5f9c3e, 0x538d45, 0x6ba048, 0x3f7f42, 0x7ea552, 0x4c9152, 0x629243]), FLOOR = new THREE.Color(0x35582f), DUFF = new THREE.Color(0x2a4430), GRASS = new THREE.Color(0x7a9e48), RICE = col([0x9fc94e, 0x8dbf4a, 0xb2d05a, 0xc9c45c]), EARTH = new THREE.Color(0x8d7458), SAND = new THREE.Color(0xa8a088);
const S0 = -1190, S1 = 950, R0 = -620, R1 = 1560, CELL = 10, NS = (S1 - S0) / CELL + 1, NR = (R1 - R0) / CELL + 1, KEPT = {};
function* land(gone) {
  if (KEPT[gone]) return KEPT[gone]; const Y = new Field(S0, R0, NS, NR, CELL), K = Y.like(), D = Y.like();
  for (let i = 0, k = 0; i < NS; i++) { for (let j = 0; j < NR; j++, k++) { const s = S0 + i * CELL, r = R0 + j * CELL; Y.a[k] = ground(s, r, gone); K.a[k] = grows(s, r, gone); D.a[k] = shore(s, r, gone); } if (i % 24 === 23) yield; }
  const sky = skyOn(Y, 40, 22), T = [], q = rnd(9); yield;
  for (const [step, kind] of [[11.5, 1], [8.4, 2]]) for (let s = S0 + 5, n = 0; s < S1 - 5; s += step) { for (let r = R0 + 5; r < R1 - 5; r += step) { const x = s + (q() - 0.5) * step * 0.8, z = r + (q() - 0.5) * step * 0.8, a = q(), b = q(), e = q(); if (grows(x, z, gone) !== kind) continue; const back = z < -330 || z > 1300 || abs(x) > 780 && !gone; if (back && a < 0.35) continue; T.push([x, z, ground(x, z, gone), kind, (kind === 2 ? 27 : 17.5) * (0.74 + 0.5 * b) * (back ? 1.2 : 1), e]); } if (++n % 24 === 0) yield; }
  return KEPT[gone] = { Y, K, D, sky, T };
}
// span: [from, to], the beats at which the lake is seen, for a frame that has no way of its own (spot)
// h(x, z): the ground as the place draws it near the way. night: windows are lit. lamps(material): told of the light in the far windows
export function* vale(W, F, { h = F.h, night = false, warm = false, clear = 170, lamps = null, deep = 0x1d5a86, thin = 0.3, air = {}, wat = {}, span = null, open = null } = {}) {
  const { gone, L, y0 = 0 } = F, D = yield* land(gone), A = country(W, { floor: MAP.lake.y - y0, deep: 40, clear, reach: 1150, most: 0.72, shade: night ? 0 : 0.4, ...air }), G = new THREE.Group(); G.name = 'Itomori';
  // the group's own x is s, its own z is r: laid down once, turned as the lane lies
  const inWay = (s, r) => { const p = F.rigid(s, r); return [p.x, p.z, L.off(p.x, p.z)]; };
  // ---- the ground
  { const fm = matOf(A, 'field'), P = 38, off = new Float32Array(NS * NR), HY = new Float32Array(NS * NR); for (let i = 0, k = 0; i < NS; i++) { for (let j = 0; j < NR; j++, k++) { const s = S0 + i * CELL, r = R0 + j * CELL; const [x, z, d] = y0 || abs(r) < 330 ? inWay(s, r) : [0, 0, 999]; off[k] = d; HY[k] = d < 110 ? h(x, z) + y0 - (d < NEAR + 4 ? 1.4 : 0) : D.Y.a[k]; if (D.D.a[k] < 17 && bluff(s, r) > 0.3) HY[k] = MAP.lake.y - 2; } if (i % 40 === 39) yield; }
    for (let a = 0; a < NS - 1; a += P) for (let e = 0; e < NR - 1; e += P) { const n = min(P, NS - 1 - a), m = min(P, NR - 1 - e); let some = false; const live = (i, j) => { const k = (a + i) * NR + e + j; return !(max(D.D.a[k], D.D.a[k + 1], D.D.a[k + NR], D.D.a[k + NR + 1]) < -4 || max(off[k], off[k + NR + 1]) < 40); }; for (let i = 0; i < n && !some; i++) for (let j = 0; j < m; j++) if (live(i, j)) { some = true; break; } if (!some) continue;
      const o = skin(n + 1, m + 1, (i, j) => { const k = (a + i) * NR + e + j, s = S0 + (a + i) * CELL, r = R0 + (e + j) * CELL, w = D.K.a[k], d = D.D.a[k]; c1.copy(w === 3 ? RICE[(Math.floor(s / 40) * 7 + Math.floor(r / 26) * 3 & 1023) % 4] : w === 2 ? DUFF : w === 1 ? FLOOR : GRASS); if (gone && w === 0 && hypot(s - MAP.second.s, r - MAP.second.r) < MAP.second.R + 90) c1.lerp(EARTH, 0.45); if (d < 7) c1.lerp(SAND, 0.75); return [s, HY[k], r, c1, 1, D.sky.a[k], w === 3 ? 0.8 : 0.5, 0]; }, fm, live); o.name = 'hills'; G.add(o); } yield; }
  // ---- the bluff: a steep bank of rock with ledges in it, boulders at its foot, and trees wherever one can hold on
  const steep = []; { const B = bank(), N = B.length, M = 13, P = [], C = [], I = [], q = rnd(616), hum = (x, k, o) => 0.5 + 0.5 * sin(x * k + o + 1.7 * sin(x * k * 0.43 + o)); let run = 0; const R = B.map((p, i) => i ? run += hypot(p[0] - B[i - 1][0], p[1] - B[i - 1][1]) : 0);
    const at = (i, t) => { const [s, r, ns, nr, k] = B[i], u = R[i], g = 1 - abs(2 * hum(u, 0.19, 0) - 1), x = lerp(-3, 9 + 13 * hum(u, 0.047, 2) + 4 * hum(u, 0.31, 5), k) - 27 * Math.pow(t, 1.15) - 5 * g * sin(t * PI) + 1.6 * sin(t * 21 + u * 0.13), top = ground(s - ns * 20, r - nr * 20, gone), y = clamp(t + 0.055 * sin(t * 19 + 2.4 * hum(u, 0.08, 1)) * min(1, 6 * t * (1 - t)), 0, 1); return [s + ns * x, lerp(MAP.lake.y - 1.8, lerp(MAP.lake.y + 1, top + 0.4, k), y), r + nr * x]; };
    const GREEN = [0x5f8a3e, 0x4c7838, 0x7a9c4a].map(c => new THREE.Color(c)), ROCK = [0x9c8f80, 0x857a72, 0xb3a48f, 0x94826e].map(c => new THREE.Color(c)); for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) { const t = min(1, j / (M - 1)), v = at(i, t), o = B[i]; if (j === M) { v[0] -= o[2] * 14; v[1] -= 0.8; v[2] -= o[3] * 14; } else { v[0] += (q() - 0.5) * 2.4; v[2] += (q() - 0.5) * 2.4; } P.push(...v);
      const w = 0.55 * hum(R[i], 0.07, 3) + 0.45 * hum(R[i] + j * 9, 0.23, 1), leafy = clamp((w + 0.55 * t - 0.62) * 3.2) * (j > 1 ? 1 : 0); c1.copy(ROCK[Math.floor(q() * 4)]).lerp(GREEN[Math.floor(q() * 3)], leafy); if (j < 2) c1.multiplyScalar(0.62); C.push(c1.r, c1.g, c1.b); }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const e = i * (M + 1) + j; I.push(e, e + M + 1, e + 1, e + 1, e + M + 1, e + M + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals();
    const o = mesh(f, aired(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), A), 0, 0, 0, false); o.name = 'the bluff'; G.add(o);
    for (let i = 2; i < N - 2; i++) for (let n = 0; n < 5; n++) { const t = 0.16 + 0.84 * Math.sqrt(q()), e = q(); if (hum(R[i], 0.07, 3) * 0.6 + e * 0.6 < 0.42) continue; const v = at(i, t); steep.push([v[0] - B[i][2] * 0.8, v[1] - 0.8, v[2] - B[i][3] * 0.8, q() < 0.3 ? 2 : 1, 7 + 7 * q(), e, B[i][2], B[i][3]]); } yield; }
  // ---- the woods
  { const wood = new Wood(110, HIGH), Y = D.Y; let n = 0; for (const [s, r, yt, kind, H0, e] of D.T) { let y = yt, H = H0; if (y0 || abs(r) < 330) { const [x, z, d] = inWay(s, r); if (d < WOODS || open && d < 260 && open(x, z)) continue; if (d < 120) { y = h(x, z) + y0; if (!W.clear(x, z, { hw: 5, H, y: y - y0 })) continue; } } const nx = -(Y.at(s + 8, r) - Y.at(s - 8, r)) / 16, nz = -(Y.at(s, r + 8) - Y.at(s, r - 8)) / 16, l = hypot(nx, 1, nz), v = 0.86 + 0.26 * ((e * 7.3) % 1); c1.copy(kind === 2 ? CED[Math.floor(e * 5)] : BRO[Math.floor(((sin(s * 0.021 + r * 0.013) * 0.5 + 0.5) * 5 + e * 3)) % 8]).multiplyScalar(v); wood.add(kind === 2 ? CEDAR + Math.floor(e * 37 % 4) : BROAD + Math.floor(e * 41 % 5), s, y - 0.4, r, min(H, HIGH - 0.5), c1, { nx: nx / l, nz: nz / l, sun: 1, sky: min(1, D.sky.at(s, r) + 0.12), turn: e * 13 % 1, seed: e * 29 % 1 }); if (++n % 4000 === 0) yield; }
    for (const [s, y, r, kind, H, e, ns, nr] of steep) { c1.copy(kind === 2 ? CED[Math.floor(e * 5)] : BRO[Math.floor(e * 8)]).multiplyScalar(0.86 + 0.26 * ((e * 7.3) % 1)); wood.add(kind === 2 ? CEDAR + Math.floor(e * 37 % 4) : BROAD + Math.floor(e * 41 % 5), s, y, r, H * (kind === 2 ? 1.5 : 1), c1, { nx: ns * 0.6, nz: nr * 0.6, sun: 1, sky: 1, turn: e * 13 % 1, seed: e * 29 % 1 }); } 
    // round every house its garden: a hedge toward the lake, a few trees at its back and sides, never before its door
    const g = rnd(23); for (const o of homes(gone)) { const p = Array.from({ length: 15 }, () => [g(), g(), g()]), a = F.at(o.s, o.r); if (y0 && L.off(a.x, a.z) < NEAR + 8 || L.off(a.x, a.z) < NEAR + 8 || L.off(a.x, a.z) > ELSEWHERE) continue; const c = cos(o.ry), s = sin(o.ry); p.forEach(([e, f, v], j) => { const front = j > 9, u = j < 4 ? (j < 2 ? -1 : 1) * (9 + 3 * f) : front ? (j % 2 ? 1 : -1) * (4.5 + 6 * e) : (e - 0.5) * 18, z = j < 4 ? (e - 0.6) * 12 : front ? 9.5 + 2.5 * f : -8.8 - 4 * f, S = o.s + c * z - s * u, R = o.r + s * z + c * u; if (shore(S, R, gone) < 5 || homes(gone).some(q => q !== o && abs(q.s - S) + abs(q.r - R) < 9.5)) return; c1.copy(BRO[Math.floor(e * 8)]).multiplyScalar(0.8 + 0.3 * v); wood.add(BROAD + Math.floor(v * 5), S, ground(S, R, gone) - 0.5, R, front ? 1.9 + 1.1 * v : 3 + 5.5 * v * v, c1, { nx: 0, nz: 0, sun: 1, sky: 1, turn: f, seed: e }); }); }
    G.add(wood.group(A, { name: 'woods' })); yield; }
  // ---- the hamlets round the lake: the town's own houses (homes.js), seven of them many times over, on footings of stone; here and there a storehouse stands beside one. Those with somebody at home are drawn with other panes
  { const foot = new Kit(7), sets = KEEP.map(() => [[], []]), sheds = [], m = new THREE.Matrix4(), e = new THREE.Object3D(), P = [], I = []; let i = 0;
    const box5 = (o, i) => { const two = i % 5 < 3, w = 10.5 + i % 3, d = 9 + i % 2, H = two ? 7.4 : 4.8, R = [0x4c5866, 0x5a6470, 0x6a4a40, 0x4a5866, 0x66564a][i * 7 % 5], C = [0xeae3d4, 0xf1ece0, 0xa98a6c, 0xd9cdb8][i % 4], c = cos(o.ry), s = sin(o.ry); foot.at(o.s, o.y, o.r, { ry: -o.ry + PI / 2 }, () => { foot.add(new THREE.BoxGeometry(w, H + 3, d), C, PAINT, 0, H / 2 - 1.5, 0); foot.add(new THREE.BoxGeometry(w * 1.01, 3.4, d * 1.01), 0x5d4636, PAINT, 0, 1.7, 0); for (const s of [-1, 1]) foot.add(new THREE.BoxGeometry(w + 2.6, 0.4, d * 0.5 + 2.6), R, PAINT, 0, H + 1.0, s * (d * 0.25 + 0.5), { rx: s * 0.5 }); });
      if (warm && i % 4) for (const [u, v, ww] of [[-2.6, 2.4, 2.4], [2.2, 2.4, 3.0], [1.6, 5.8, 2.2]]) { if (v > 5 && !two) continue; const b = P.length / 3; for (const [e, f] of [[-1, -0.8], [1, -0.8], [1, 0.8], [-1, 0.8]]) { const q = u + e * ww / 2, z = d / 2 + 0.16; P.push(o.s + c * z - s * q, o.y + v + f, o.r + s * z + c * q); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } };
    for (const o of homes(gone)) { i++; const a = F.at(o.s, o.r); if (abs(o.r) < 66 && F.beat(o.s) > F.B0 - 9 && F.beat(o.s) < F.B1 + 11 || y0 && L.off(a.x, a.z) < NEAR - 12) continue;
      if (L.off(a.x, a.z) > ELSEWHERE) { box5(o, i); continue; }
      const n = i * 5 % KEEP.length, ry = -o.ry + PI / 2, set = (list, ds, dr, t, k = 1) => { e.position.set(o.s + ds, o.y, o.r + dr); e.rotation.set(0, t, 0); e.scale.setScalar(k); e.updateMatrix(); list.push(m.copy(e.matrix).clone()); };
      set(sets[n][warm && i % 4 ? 1 : 0], 0, 0, ry, 0.96 + 0.03 * (i % 4)); foot.at(o.s, o.y, o.r, { ry }, () => foot.add(new THREE.BoxGeometry(14.2, 3.4, 11.4), 0x8d8880, PAINT, 0, -1.72, 0));
      if (i % 3 === 0) { const c = cos(o.ry), s = sin(o.ry), u = i % 2 ? 11.6 : -11.6, y = ground(o.s - s * u, o.r + c * u, gone); if (abs(y - o.y) < 1.6 && shore(o.s - s * u, o.r + c * u, gone) > 8) { set(sheds, -s * u, c * u, ry + (i % 2 ? PI / 2 : 0), 0.92); sheds[sheds.length - 1].elements[13] = y; } } }
    const many = (kind, list, glow) => { if (!list.length) return; for (const q of homestead(kind).children) { const lit = glow && q.name === 'house panes', roof = q.name === 'house roof', o = new THREE.InstancedMesh(q.geometry, lit ? glow : q.material, list.length); list.forEach((t, j) => { o.setMatrixAt(j, t); if (roof) o.setColorAt(j, c1.set(SLATE[(j * 3 + list.length) % SLATE.length])); if (lit) o.setColorAt(j, c1.setScalar([1, 0.5, 0.8, 0.36, 1, 0.66, 0.9][j * 3 % 7])); }); o.name = lit ? 'far windows' : 'hamlets'; o.castShadow = o.receiveShadow = false; o.computeBoundingSphere(); G.add(o); inThisAir(o, A); } };
    let glow = null; if (warm) { const q = paneMat(); glow = q.clone(); glow.emissive = new THREE.Color(0xffb866); glow.emissiveIntensity = night ? 1.5 : 1.1;
      glow.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; glow.customProgramCacheKey = () => 'far panes'; }      // (not every house is as bright as the next)
    KEEP.forEach((k, j) => { many(k, sets[j][0], null); many(k, sets[j][1], glow); }); many({ kind: 'store', seed: 2, plain: true }, sheds, null);
    const o = inAir(foot.geo(0), A); o.name = 'hamlets'; G.add(o);
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: night ? 0.95 : 0.8, side: THREE.DoubleSide, depthWrite: false }); m.fog = false; const w = mesh(g, m, 0, 0, 0, false); w.name = 'far windows'; G.add(w); if (lamps) lamps(m); }
    if (glow && lamps) lamps(inThisAir(new THREE.Mesh(undefined, glow), A).material); yield; }      // (the copy the houses wear)
  W.add(G, F.origin.x, F.origin.z, { y: -y0, ry: F.yaw });
  // ---- the water, one round or two
  const pools = (gone ? [MAP.lake, MAP.second] : [MAP.lake]).map((K, i) => { const o = water(K.R * 2 + 60, K.R * 2 + 60, { deep, clear: thin, ripple: 0.030, mirror: 0.92, name: i ? 'second lake' : 'round lake', ...wat }), p = F.rigid(K.s, K.r); W.add(o, p.x, p.z, { y: MAP.lake.y - y0 - i * 0.06, ry: F.yaw }); return o; });
  const [a, b] = span ?? [F.t(F.B0), F.t(F.B1)]; reflects(W, [G], a, b, MAP.lake.y - y0);      // (its hills, woods, hamlets and their lights stand in it upside down)
  return { group: G, air: A, lake: pools[0], second: pools[1], trees: D.T.length };
}
