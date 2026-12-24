// The footbridge by the station: a long steel deck straight across the picture, high over a wide avenue that runs away from
// us between plane trees to the towers. Twice in the story: at dusk, he stands on it alone; years later, in the snow, two
// umbrellas pass each other on it. The way is the deck, its rails are the edge.
//
//   const F = yield* footbridge(W, b0, b1, { time: 'dusk' })     dusk: light.bridgeDusk     snow: light.bridgeSnow     with shot('bridge')
//     avenue    how far along the stretch the avenue passes under, 0..1 (0.5)
//   Gives back { at(u, s), len, left(u), right(u) }: u metres along the deck from b0, s metres to its right (away from the camera)
import * as THREE from 'three';
import { Kit, craft, mesh, box, once, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { corners, ring, rng, K, PI, TAU, lerp } from './land.js';
import { taxi, bus, frame, grove } from './tokyoparts.js';
import { ASPHALT, PAVING, towers, stripes } from './city.js';
import { crowd } from './folk.js';
import { motes } from './air.js';
import { way } from './way.js';

const { min, max, abs, sin, cos } = Math, LOW = -13;                       // how far down the avenue is
const SNOW = `{ float n = gN(p * 0.35) * 0.5 + gN(p * 1.3) * 0.3 + gN(p * 5.0) * 0.2, h = smoothstep(0.30, 0.46, n); c = mix(c * 0.8, mix(vec3(0.62, 0.70, 0.86), vec3(0.93, 0.95, 0.99), n + 0.25), h); rough = 0.85; }`;

// the blue board that hangs on the girder: two ways and their names, white on blue
const board = () => once('waysign', () => canvasTex(512, 256, (g) => { g.fillStyle = '#1b4f9c'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#eef3f8'; g.lineWidth = 7; g.strokeRect(9, 9, 494, 238); g.lineWidth = 20; g.beginPath(); g.moveTo(256, 214); g.lineTo(256, 66); g.moveTo(256, 150); g.lineTo(150, 150); g.moveTo(256, 150); g.lineTo(362, 150); g.stroke();
  g.fillStyle = '#eef3f8'; for (const [x, y, a] of [[256, 36, 0], [128, 150, -PI / 2], [384, 150, PI / 2]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -6); g.lineTo(24, 34); g.lineTo(-24, 34); g.fill(); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px "Noto Sans CJK JP", "Hiragino Sans", sans-serif'; g.fillText('四谷', 66, 110); g.fillText('新宿', 446, 110); g.fillText('青山', 340, 40); g.font = '600 22px sans-serif'; g.fillText('Yotsuya', 66, 200); g.fillText('Shinjuku', 440, 200); }));

export function* footbridge(W, B0, B1, { time = 'dusk', avenue = 0.5, seed = 17 } = {}) {
  const snow = time === 'snow', r = rng(seed), { at, put, len, RY, left, right } = frame(W, B0, B1, { room: 2.6, least: 6 }), A = -130, Z = len + 130, MID = (A + Z) / 2, LONG = Z - A, U0 = len * avenue;
  let NEAR = 0, FAR = 0; for (let u = -60; u < len + 60; u += 3) { NEAR = max(NEAR, left(u)); FAR = max(FAR, right(u)); } NEAR += 3.5; const WIDE = NEAR + FAR, SC = (FAR - NEAR) / 2;
  // ---- the deck: tiles, a kerb on both sides, and under it the two girders, painted dark, ribbed, a pipe along the near one
  const deck = mesh(new THREE.PlaneGeometry(WIDE, LONG).rotateX(-PI / 2), groundMat(PAVING + (snow ? SNOW : ''), { colour: snow ? 0xa8acb8 : 0xcfc0bc, name: 'bridge deck ' + time }), 0, 0, 0, false); deck.receiveShadow = true; deck.name = 'deck'; put(deck, MID, SC); way(W, B0, B1, { kind: 'city', y: 0.03 });
  const steel = snow ? 0x7189a4 : 0x6f86a8, pale = snow ? 0xdfe6ee : 0x9fb0c0, SEG = 26, n = Math.ceil(LONG / SEG);
  { const k = new Kit(3); for (const e of [-1, 1]) { const x = e * (WIDE / 2 + 0.35); k.add(box(0.7, 2.7, SEG, 0.02), steel, METAL, x, -1.25, 0); k.add(box(1.0, 0.24, SEG, 0.02), pale, METAL, x, 0.18, 0); k.add(box(1.1, 0.2, SEG, 0.02), steel, METAL, x, -2.6, 0); for (let i = 0; i < 10; i++) k.add(box(0.16, 2.4, 0.16, 0.01), steel, METAL, x + e * 0.42, -1.25, -SEG / 2 + 1.3 + i * 2.6);
      if (snow) k.add(box(1.0, 0.22, SEG, 0.1), 0xf4f7fc, FLAT, x, 0.38, 0); }
    k.add(box(WIDE, 0.6, SEG, 0.02), steel, METAL, 0, -0.75, 0); k.add(new THREE.CylinderGeometry(0.22, 0.22, SEG, 10).rotateX(PI / 2), 0xb8a890, METAL, WIDE / 2 + 1.0, -2.0, 0);
    const o = craft(k.geo(0)); o.name = 'girders'; const L = []; for (let i = 0; i < n; i++) { const q = at(A + (i + 0.5) * SEG, SC); L.push([q.x, 0, q.z, RY]); } W.many(o, L); }
  // the rails: thin uprights close together, a flat bar on top
  { const k = new Kit(4), S = 13; for (const e of [-1, 1]) { const x = e * (WIDE / 2 + 0.2), H = e > 0 ? 1.15 : 2.3; k.add(box(0.2, 0.14, S, 0.02), pale, METAL, x, H, 0); k.add(box(0.1, 0.1, S, 0.01), pale, METAL, x, 0.32, 0); for (let i = 0; i < 16; i++) k.add(box(0.05, H - 0.32, 0.05, 0.005), pale, METAL, x, (H + 0.32) / 2, -S / 2 + 0.4 + i * 0.81); for (const z of [-S / 2 + 0.1, 0]) k.add(box(0.18, H, 0.18, 0.01), pale, METAL, x, H / 2, z); if (snow) k.add(box(0.3, 0.12, S, 0.05), 0xf7f9fd, FLAT, x, H + 0.12, 0); }
    const o = craft(k.geo(0)); o.name = 'rails'; const L = []; for (let u = A; u < Z; u += S) { const q = at(u + S / 2, SC); L.push([q.x, 0, q.z, RY]); } for (const m of W.many(o, L)) m.userData.hard = { name: 'the rail', y: 1 }; } yield;
  // (piers, and the board on the near girder)
  { const k = new Kit(5); for (const e of [-1, 1]) k.add(box(1.5, -LOW - 2.6, 1.9, 0.1), pale, METAL, e * WIDE * 0.32, (LOW - 2.6) / 2, 0); k.add(box(WIDE + 1.4, 1.1, 1.7, 0.06), steel, METAL, 0, -3.1, 0); const o = craft(k.geo(0)); o.name = 'pier'; const L = []; for (let u = U0 - 23; u > A; u -= 46) L.push(u); for (let u = U0 + 23; u < Z; u += 46) L.push(u); W.many(o, L.map((u) => { const q = at(u, SC); return [q.x, 0, q.z, RY]; })); }
  for (const u of [U0 - 16, U0 + 62, U0 - 74]) { const t = board(), o = mesh(new THREE.PlaneGeometry(9.6, 4.8).rotateY(PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }), 0, 0, 0, false); o.name = 'the blue board'; put(o, u, -(NEAR + 1.4), -2.2); } yield;
  // ---- down below: the avenue away from us, the trees along it, streets of low houses, the railway's cutting
  const g0 = mesh(new THREE.PlaneGeometry(900, 760).rotateX(-PI / 2), groundMat(PAVING + (snow ? SNOW : ''), { colour: snow ? 0x9aa0ae : 0x7f7a80, name: 'below ' + time }), 0, 0, 0, false); g0.name = 'ground'; put(g0, U0, 260, LOW - 0.05);
  const road = (w, l, u, s, ry = 0) => { const o = mesh(new THREE.PlaneGeometry(w, l).rotateX(-PI / 2), groundMat(ASPHALT, { colour: snow ? 0x6c7482 : 0x5f6070, name: 'avenue ' + time }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'avenue'; put(o, u, s, LOW, ry); }; road(30, 700, U0, 220, PI / 2); road(16, 760, U0, 62);
  { const S = [], bar = (u, s, w, d, t = 0) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY + t]); }; for (let s = -110; s < 420; s += 9) { bar(U0, s, 5, 0.5); for (const e of [-7.2, 7.2]) bar(U0 + e, s, 4.4, 0.24); } for (const e of [-14, 14]) bar(U0 + e, 150, 520, 0.26); for (const e of [-1, 1]) for (let i = -8; i <= 8; i++) bar(U0 + i * 1.7, 62 + e * 14, 6, 0.85); W.add(stripes(S), 0, 0, { y: LOW + 0.03 }); }
  { const P = [], T = (u, s, k) => { const q = at(u, s); P.push([q.x, LOW, q.z, r() * TAU, k]); }; for (let s = 24; s < 330; s += 12) for (const e of [-1, 1]) if (abs(s - 62) > 13) { T(U0 + e * (19 + r()), s + r() * 3, 1.15 + r() * 0.3); }
    for (let i = 0; i < 150; i++) { const u = U0 + (r() < 0.5 ? -1 : 1) * (32 + r() * 190), s = 22 + r() ** 1.4 * 150; if (abs(s - 62) < 12 || (sin(u * 0.05) + sin(s * 0.06 + 2) < -0.1)) continue; T(u, s, 1.0 + r() * 0.7); } if (snow) { const k = new Kit(7), bare = (a) => { const x = cos(a), z = sin(a); k.add(new THREE.ConeGeometry(0.12, 4.6, 5), 0x5c5560, FLAT, x * 1.0, 5.0, z * 1.0, { rx: z * 0.5, rz: -x * 0.5 }); k.add(new THREE.ConeGeometry(0.1, 0.8, 4), 0xeef3fb, FLAT, x * 1.0, 6.3, z * 1.0); }; k.add(new THREE.CylinderGeometry(0.14, 0.34, 5, 7), 0x5c5560, FLAT, 0, 2.5, 0); for (let i = 0; i < 11; i++) bare(i * 2.4); k.add(new THREE.ConeGeometry(0.12, 4, 5), 0x5c5560, FLAT, 0, 6, 0); const o = craft(k.geo(0)); o.name = 'bare trees'; W.many(o, P); } else grove(W, P); } yield;
  // ---- the towers: a gap in the middle where the sky comes down to the road, two broad ones either side of it, smaller ones between
  const N = [], far = (u, s, w, d, h) => { const q = at(U0 + u, s); N.push([q.x, q.z, w, d, h, RY, LOW]); };
  for (let i = 0; i < 70; i++) { const u = (r() < 0.5 ? -1 : 1) * (40 + r() * 250), s = 175 + r() * 190; far(u, s, 13 + r() * 13, 12 + r() * 10, 15 + r() * (abs(u) < 90 ? 20 : 34)); } for (let i = 0; i < 26; i++) far((r() < 0.5 ? -1 : 1) * (26 + r() * 60), 330 + r() * 60, 14 + r() * 9, 14, 20 + r() * 26); for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const u = e * (44 + i * 17 + r() * 6); if (r() < 0.75) far(u, 84 + r() * 14, 11 + r() * 6, 11, 9 + r() * 9); }
  for (const [u, s, w, d, h] of [[-62, 230, 24, 24, 74], [-92, 262, 20, 22, 56], [54, 240, 28, 24, 66], [86, 250, 24, 24, 84], [124, 270, 34, 22, 52], [-150, 250, 26, 24, 64], [180, 260, 24, 24, 70], [-215, 240, 30, 22, 58], [240, 250, 26, 26, 62]]) far(u, s, w, d, h);
  towers(W, N, { lit: snow ? 0.10 : 0.34, seed, tone: snow ? 1 : 0.62, shadow: false, name: 'towers beyond' });
  // (the stepped one with its spire: far off to the left of the gap by day in the snow, at dusk a shadow)
  { const own = [], u = U0 - 24, s = 372, col = (w, y, h, i) => { const q = at(u, s); own.push([q.x, LOW + y, q.z, w, h, w, RY, i % 2 ? 0xe6dfd2 : 0xf1ebdf, i * 7 + 3, i ? 1 : 0]); }; [[25, 0, 58], [21.5, 58, 13], [18, 71, 11], [14.5, 82, 9], [11, 91, 8], [7.5, 99, 7], [4.4, 106, 6]].forEach(([w, y, h], i) => col(w, y, h, i)); towers(W, [], { list: own, lit: snow ? 0.06 : 0.3, seed: 3, tone: snow ? 1 : 0.62, shadow: false, name: 'the one with the spire' }); put(mesh(new THREE.CylinderGeometry(0.12, 1.0, 26, 8), new THREE.MeshStandardMaterial({ color: snow ? 0xe8ebee : 0x8a90aa }), 0, 0, 0, false), u, s, LOW + 125); } yield;
  // ---- cars on the avenue: they go, and their lights are on
  { const kinds = [[0xf2b81e, 0xd8452e], [0x20262e, 0xe8ebee], [0xe8ebee, 0x2a62a8], [0x2f7a4e, 0xf2d24a]], L = []; for (let i = 0; i < 12; i++) { const o = i % 6 === 5 ? bus(0xf0f2f2, 0x2f8a62).clone() : taxi(...kinds[i % 4]).clone(), dir = i % 2 ? 1 : -1, lane = dir * (i % 4 < 2 ? 3.6 : 10.8), v = 13 + (i % 3) * 2, from = i * 37 + r() * 12; o.userData.hangs = 'on the avenue below'; put(o, U0 + lane, 0, LOW + 0.02, dir > 0 ? -PI / 2 : PI / 2); L.push([o, lane, dir, v, from]); }
    W.each((b) => { for (const [o, lane, dir, v, from] of L) { const d = (((b - B0) / K) * v * 0.62 + from) % 440 - 90, q = at(U0 + lane, dir > 0 ? d : 260 - d); o.position.x = q.x; o.position.z = q.z; } }); }
  // a few people on the deck, at the rails, seldom two together
  { const F = []; for (let i = 0; i < 60 && F.length < 11; i++) { const u = r() * (len + 90) - 45, s = FAR - 1.1 - r() * 1.5, q = at(u, s); if (W.gap(q.x, q.z) < 2.6 || F.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 9)) continue; F.push([q.x, q.z, RY + (r() < 0.5 ? 0 : PI), 0.8, 0.86]); } crowd(W, F, { seed, wear: snow ? 'winter' : 'office' }); }
  const air = motes(W, snow ? { colour: 0xffffff, seed: 2, size: 0.17, op: 0.95, drift: [0.7, -1.3, 0.3], n: 420, add: false } : { colour: 0xffc890, seed: 2, size: 0.07, op: 0.5, drift: [0.3, 0.05, 0.1] });
  for (const q of corners(B0 + 0.3 * K, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: snow ? 0xffffff : 0xffc8a0, power: 0.7, y: 0.05 }), p = q.ahead(2); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.3, p.z, snow ? 22 : 8); }); }
  yield; return { at, len, left, right, RY };
}
