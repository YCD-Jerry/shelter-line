// The one Itomori (itomori.js) set down round any stretch of any chapter's way. The land is a rigid piece: the same lake, the same
// tongue of land, the same hills every time, laid along the middle of that stretch; only its lane follows the way in its bends.
//
//   const F = yield* frame(O, L, where);     where: the metre s of the lane that lies at B0      F.map(x, z) -> [s, r, q]
//   F.at(s, r) -> { x, z, ry }               F.beat(s) -> beside which beat                       F.h(x, z) the height
//   const V = yield* vale(W, F, { h, night, clear })       hills, woods, far hamlets, the bare bluff, the water. Everything further than NEAR
//                                            metres from the way; what is nearer the place builds itself, with real trees and houses
import * as THREE from 'three';
import { Kit, once, mesh, canvasTex, clamp, lerp, smooth, PAINT } from 'models/core.js';
import { survey, ground, shore, homes, grows, bluff, bank, MAP } from './itomori.js';
import { Field, skyOn, rnd } from './relief.js';
import { Wood, country, aired, CEDAR, BROAD } from './grove.js';
import { skin, matOf, inAir } from './highlands.js';
import { water } from '../engine/skies.js';
import { reflects } from '../engine/mirror.js';

export const NEAR = 58, WOODS = 36, STEP = 5.82, HIGH = 36;
const { hypot, atan2, PI, sin, cos, min, max, abs } = Math;

export function* frame(O, L, where, gone = false) {
  yield* survey(); homes(); yield; const { B0, B1 } = O, bm = (B0 + B1) / 2, p = L.mid(bm), a = L.mid(B0), e = L.mid(B1), l = hypot(e.x - a.x, e.z - a.z) || 1, fx = (e.x - a.x) / l, fz = (e.z - a.z) / l, sc = where + (bm - B0) * STEP, beat = (s) => B0 + (s - where) / STEP;
  const rigid = (s, r) => ({ x: p.x + (s - sc) * fx - r * fz, z: p.z + (s - sc) * fz + r * fx, ry: atan2(fx, fz) });
  // (near the way the lane's own bends count, further off the land keeps its shape)
  const map = (x, z) => { const dx = x - p.x, dz = z - p.z, q = L.loc(x, z); let s = sc + dx * fx + dz * fz, r = -dx * fz + dz * fx; const w = 1 - smooth((q.d - 42) / 34); if (w > 0) { s = lerp(s, where + (q.b - B0) * STEP, w); r = lerp(r, q.r, w); } return [s, r, q]; };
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
const bluffTex = () => once('vale bluff', () => canvasTex(1024, 256, (c, W, HH) => { const r = rnd(515), T = ['#e0b083', '#d39d6c', '#ecc496', '#f0d2a8', '#b98468', '#f8e2c4', '#c99676']; c.fillStyle = '#deae80'; c.fillRect(0, 0, W, HH);
  for (let i = 0; i < 1500; i++) { const x = r() * W, y = Math.pow(r(), 1.3) * HH * 0.9, l = 24 + r() * 120, w = 2 + r() * (i < 300 ? 26 : 8), k = (r() - 0.35) * 0.5; c.globalAlpha = i < 300 ? 0.5 : 0.35 + r() * 0.4; c.fillStyle = T[Math.floor(r() * T.length)]; for (const o of [-W, 0, W]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o + w, y + l * 0.5, x + o + l * k + w * 0.4, y + l); c.quadraticCurveTo(x + o - w * 0.3, y + l * 0.6, x + o, y); c.fill(); } }
  c.globalAlpha = 1; const g = c.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, 'rgba(250,226,190,.55)'); g.addColorStop(0.16, 'rgba(250,226,190,0)'); g.addColorStop(0.7, 'rgba(90,60,70,0)'); g.addColorStop(1, 'rgba(90,60,70,.4)'); c.fillStyle = g; c.fillRect(0, 0, W, HH);
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * r() * 46, q = 5 + r() * 16; c.fillStyle = ['#4f7a3c', '#6d9848', '#3f6638'][i % 3]; c.globalAlpha = 0.85; for (const o of [-W, 0, W]) { c.beginPath(); c.ellipse(x + o, y, q, q * 0.7, 0, 0, PI * 2); c.fill(); } } c.globalAlpha = 1; }));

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
  // ---- the bluff: gullies washed into it, its foot in the water, turf over its head
  { const B = bank(), N = B.length, M = 7, P = [], U = [], I = []; let run = 0; B.forEach(([s, r, ns, nr, k], i) => { if (i) run += hypot(s - B[i - 1][0], r - B[i - 1][1]); const g = 1 - abs(2 * (0.5 + 0.5 * sin(run * 0.31 + 2 * sin(run * 0.07))) - 1); for (let j = 0; j <= M; j++) { const t = min(1, j / (M - 1)), over = j === M, x = over ? -20 : 2 - (1 + 9 * Math.pow(t, 0.75) + 2.6 * g * sin(t * PI * 0.85)), Yt = ground(s - ns * 20, r - nr * 20, gone); P.push(s + ns * x, over ? Yt - 0.6 : lerp(MAP.lake.y - 1.5, lerp(MAP.lake.y + 1, Yt + 0.4, k), Math.pow(t, 1.15)), r + nr * x); U.push(run / 34, over ? 0.94 : 1 - (1 - t) * 0.98); } });
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const q = i * (M + 1) + j; I.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const tx = bluffTex(); tx.wrapS = THREE.RepeatWrapping;
    const o = mesh(g, aired(new THREE.MeshStandardMaterial({ map: tx, color: 0xc6a07c, roughness: 1, side: THREE.DoubleSide, emissive: 0xc6a07c, emissiveMap: tx, emissiveIntensity: night ? 0.01 : 0.09 }), A), 0, 0, 0, false); o.name = 'the bluff'; G.add(o); yield; }
  // ---- the woods
  { const wood = new Wood(110, HIGH), Y = D.Y; let n = 0; for (const [s, r, yt, kind, H0, e] of D.T) { let y = yt, H = H0; if (y0 || abs(r) < 330) { const [x, z, d] = inWay(s, r); if (d < WOODS || open && d < 260 && open(x, z)) continue; if (d < 120) { y = h(x, z) + y0; if (!W.clear(x, z, { hw: 5, H, y: y - y0 })) continue; } } const nx = -(Y.at(s + 8, r) - Y.at(s - 8, r)) / 16, nz = -(Y.at(s, r + 8) - Y.at(s, r - 8)) / 16, l = hypot(nx, 1, nz), v = 0.86 + 0.26 * ((e * 7.3) % 1); c1.copy(kind === 2 ? CED[Math.floor(e * 5)] : BRO[Math.floor(((sin(s * 0.021 + r * 0.013) * 0.5 + 0.5) * 5 + e * 3)) % 8]).multiplyScalar(v); wood.add(kind === 2 ? CEDAR + Math.floor(e * 37 % 4) : BROAD + Math.floor(e * 41 % 5), s, y - 0.4, r, min(H, HIGH - 0.5), c1, { nx: nx / l, nz: nz / l, sun: 1, sky: min(1, D.sky.at(s, r) + 0.12), turn: e * 13 % 1, seed: e * 29 % 1 }); if (++n % 4000 === 0) yield; } G.add(wood.group(A, { name: 'woods' })); yield; }
  // ---- the hamlets round the lake: white and brown walls under wide roofs
  { const k = new Kit(7), P = [], I = []; let i = 0; for (const o of homes(gone)) { i++; const a = F.at(o.s, o.r); if (abs(o.r) < 66 && F.beat(o.s) > F.B0 - 9 && F.beat(o.s) < F.B1 + 11 || y0 && L.off(a.x, a.z) < NEAR - 12) continue; const two = i % 5 < 3, w = 10.5 + i % 3, d = 9 + i % 2, H = two ? 9.4 : 5.6, R = [0x4c5866, 0x5a6470, 0x8a4c3e, 0x3f6f8c, 0x66564a][i * 7 % 5], C = [0xeae3d4, 0xf1ece0, 0xa98a6c, 0xd9cdb8][i % 4], y = o.y;
      k.at(o.s, y, o.r, { ry: -o.ry + PI / 2 }, () => { k.add(new THREE.BoxGeometry(w, H + 3, d), C, PAINT, 0, H / 2 - 1.5, 0); k.add(new THREE.BoxGeometry(w * 1.01, 1.7, d * 1.01), 0x5d4636, PAINT, 0, 0.85, 0); if (two) for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(w + 2.2, 0.3, 2.6), R, PAINT, 0, 4.9, s * (d / 2 + 0.8), { rx: s * 0.42 }); for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(w + 2.6, 0.4, d * 0.5 + 2.6), R, PAINT, 0, H + 1.0, s * (d * 0.25 + 0.5), { rx: s * 0.5 }); k.add(new THREE.BoxGeometry(w + 2.8, 0.6, 0.8), 0x8b9298, PAINT, 0, H + 2.4, 0); });
      if (warm && i % 4) { const c = cos(o.ry), s = sin(o.ry); for (const [u, v, ww] of [[-2.6, 2.6, 2.4], [2.2, 2.6, 3.0], [1.6, 7.2, 2.2]]) { if (v > 5 && !two) continue; const b = P.length / 3; for (const [e, f] of [[-1, -0.9], [1, -0.9], [1, 0.9], [-1, 0.9]]) { const q = u + e * ww / 2, z = d / 2 + 0.12; P.push(o.s + c * z - s * q, y + v + f, o.r + s * z + c * q); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } } }
    const o = inAir(k.geo(0), A); o.name = 'hamlets'; G.add(o); if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: night ? 0.95 : 0.8, side: THREE.DoubleSide, depthWrite: false }); m.fog = false; const w = mesh(g, m, 0, 0, 0, false); w.name = 'far windows'; G.add(w); if (lamps) lamps(m); } yield; }
  W.add(G, F.origin.x, F.origin.z, { y: -y0, ry: F.yaw });
  // ---- the water, one round or two
  const pools = (gone ? [MAP.lake, MAP.second] : [MAP.lake]).map((K, i) => { const o = water(K.R * 2 + 60, K.R * 2 + 60, { deep, clear: thin, ripple: 0.030, mirror: 0.92, name: i ? 'second lake' : 'round lake', ...wat }), p = F.rigid(K.s, K.r); W.add(o, p.x, p.z, { y: MAP.lake.y - y0 - i * 0.06, ry: F.yaw }); return o; });
  const [a, b] = span ?? [F.t(F.B0), F.t(F.B1)]; reflects(W, [G], a, b, MAP.lake.y - y0);      // (its hills, woods, hamlets and their lights stand in it upside down)
  return { group: G, air: A, lake: pools[0], second: pools[1], trees: D.T.length };
}
