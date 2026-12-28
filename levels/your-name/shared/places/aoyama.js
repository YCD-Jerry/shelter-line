// South of the footbridge at Shinanomachi: how the bridge ends, and what one sees from it down the avenue (Gaien-higashi-dori). The stairs
// go on down to the pavement, a lift beside them; the avenue runs away between the woods of the palace on the left and those of the outer
// garden on the right; the two equal towers of Aoyama-itchome stand over the trees, Midtown behind them, the round one on the hill of Roppongi;
// and where the street ends, Tokyo Tower with its lights on.
//
//   yield* bridgeEnd(W, F, { end, near, far, T, ground, dress })                     the rail across the deck at `end`, stairs, lift
//   yield* aoyama(W, F, { from, end, near, y0, lay, T, dress, glow, lane })          everything beyond, as far as the horizon
//     street [s, u]: left of s the bridge's side street goes on as far as u; there the wood begins with its wall
//     F      the bridge's own measures: at(u, s), put(o, u, s, y, ry), RY           T   dusk or snow (footbridge.js TIMES)
//
// The towers are the real ones from the government's survey (real/aoyama.js), at the angles at which they stand to the bridge. The liberties:
// from there Tokyo Tower stands twenty degrees further left, behind the houses. Here it stands where the same avenue shows it a mile further
// on, from the crossing at Roppongi: straight ahead, at the end of the street, and a third larger. One low broad house is left out before it.
import * as THREE from 'three';
import { Kit, craft, mesh, once, rng, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { real } from './realcity.js';
import { towers } from './skyline.js';
import { tokyoTower, moriTower } from './landmarks.js';
import { dimmed } from './farwest.js';
import { Wood, BROAD, country } from './grove.js';
import { Glows } from './rails.js';
import { paint, worn } from './streetside.js';
import { sign } from './tokyoparts.js';
import piece from './real/aoyama.js';

const { sin, cos, max, min, abs, hypot, floor, PI } = Math, RAD = PI / 180, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const smooth = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the end of the bridge
// the two leaves of its door, a window in each, light behind them
const doors = (night) => once('lift doors' + night, () => { const t = canvasTex(128, 132, (g) => { g.fillStyle = '#6f757c'; g.fillRect(0, 0, 128, 132); for (const x of [0, 65]) { g.fillStyle = '#858c93'; g.fillRect(x + 3, 6, 57, 126); g.fillStyle = '#ffe7bd'; g.fillRect(x + 17, 22, 29, 66); } g.fillStyle = '#23272b'; g.fillRect(62, 0, 3, 132); }); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05 + 0.4 * night, roughness: 0.6 }); });
// (in the bridge's own measures x is metres to the left of the way, z metres along it)
export function* bridgeEnd(W, F, { end, near, far, T, ground = -8, dress = (o) => o }) {
  const c = T.pale, mid = (near - far) / 2, half = 3.9, k = new Kit(9), pipe = (l, r, x, y, z) => k.add(new THREE.CylinderGeometry(r, r, l, 8).rotateZ(PI / 2), c, METAL, x, y, z);
  // the rail across, open in the middle
  for (const [a, b] of [[-far, mid - half], [mid + half, near]]) { const l = b - a, x = (a + b) / 2, n = max(2, Math.round(l / 3.2)); k.add(plain(l, 0.34, 0.36), T.snow ? 0xb2b4b8 : 0xaaa3a6, FLAT, x, 0.17, end); pipe(l, 0.095, x, 2.3, end); pipe(l, 0.05, x, 0.56, end); pipe(l, 0.05, x, 1.96, end);
    for (let i = 0; i <= n; i++) k.add(plain(0.15, 2.1, 0.15), c, METAL, a + 0.1 + i * (l - 0.2) / n, 1.25, end); for (let i = 0, m = Math.round(l / 0.42); i < m; i++) k.add(plain(0.04, 1.4, 0.04), c, METAL, a + (i + 0.5) * l / m, 1.26, end); }
  // the stairs: twenty-four steps, a rail on each side and one in the middle
  const n = 24, run = 0.72, H = -ground, l = n * run, a = Math.atan2(H, l), dl = hypot(H, l); for (let i = 0; i < n; i++) k.add(plain(half * 2, 0.12, run + 0.06), i ? 0x7c7f88 : 0xc9a43a, METAL, mid, -(i + 0.5) * H / n, end + (i + 0.5) * run);
  for (const e of [-1, 0, 1]) { if (e) k.add(plain(0.18, 0.9, dl), 0xffffff, FLAT, mid + e * (half + 0.1), -H / 2 - 0.2, end + l / 2, { rx: a }); for (const h of e ? [2.2, 1.2] : [1.7]) k.add(plain(0.1, 0.1, dl), c, METAL, mid + e * half, -H / 2 + h, end + l / 2, { rx: a }); for (let i = 0; i <= 12; i++) k.add(plain(0.07, 2.1, 0.07), c, METAL, mid + e * half, -H * i / 12 + 1.1, end + l * i / 12); }
  k.add(plain(half * 2 + 1, 0.4, 3), 0x8b8d94, FLAT, mid, -0.3, end - 1.2); k.add(plain(1, H, 1), 0xb3afae, FLAT, mid - half + 0.6, -H / 2 - 0.4, end + 0.4); k.add(plain(1, H, 1), 0xb3afae, FLAT, mid + half - 0.6, -H / 2 - 0.4, end + 0.4);
  // the lift: a shaft of steel and glass beside the deck, light in its cabin
  const x = near + 2.7, z = end - 9, top = 5.8, h = top - ground; for (const i of [-1, 1]) for (const j of [-1, 1]) k.add(plain(0.3, h, 0.3), c, METAL, x + i * 1.95, (top + ground) / 2, z + j * 1.95); for (let y = ground + 0.2; y < top; y += 3.45) for (const [w, d, i, j] of [[4.2, 0.24, 0, -1.95], [4.2, 0.24, 0, 1.95], [0.24, 4.2, -1.95, 0], [0.24, 4.2, 1.95, 0]]) k.add(plain(w, 0.2, d), c, METAL, x + i, y, z + j);
  k.add(plain(3.7, h - 0.3, 3.7), T.night > 0.4 ? 0x46586a : 0x8fa7b4, GLAZE, x, (top + ground) / 2, z); k.add(plain(5.0, 0.35, 5.0), 0xd8dad8, FLAT, x, top + 0.1, z); k.add(plain(4.4, 0.3, 4.4), 0xb7b9ba, FLAT, x, top + 0.42, z);
  const o = craft(k.geo(0)); o.name = 'the end of the bridge'; F.put(dress(o), 0, 0, 0);
  const g = new THREE.Group(); g.add(mesh(new THREE.PlaneGeometry(2.9, 3.0), doors(T.night), 0, 1.75, 0, false), mesh(new THREE.PlaneGeometry(2.0, 0.62), sign('エレベーター', 256, 92, '#1f4f9a', '#f2f5f8', 0.1 + 0.6 * T.night), 0, 4.2, 0, false)); g.name = 'the door of the lift'; F.put(g, z - 1.98 - 0.02, -x, 0, PI);
  yield;
}

// ---------------------------------------------------------------- the avenue and what stands at its end
// where they stand as seen from the bridge: [model, degrees to the right of the avenue, how far off here, a metre is this large, turned by, how much the air takes of it, its lights, its walls]
const FAR = [[tokyoTower, 0.7, 540, 0.240, 0.5, 0.14, 1.15, 1], [moriTower, 6.7, 515, 0.250, 0.3, 0.42, 0.40, 0.62]];

export function* aoyama(W, F, { from = 0, side = -4, end, until, y0 = -7.76, ground = -8, kerb = [36, 48, 60], edge = 66, street = [-8, end + 36], mats, sm = null, T, dress = (o) => o, seed = 41 }) {
  const { at, RY } = F, { night, snow } = T, r = rng(seed), far = until + 430, flat = (u0, u1, s0, s1, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(s1 - s0, u1 - u0).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = u0 < until; o.name = name; return F.put(o, (u0 + u1) / 2, (s0 + s1) / 2, y); }, [K0, MID, K1] = kerb;
  // ---- the ground: the avenue goes on, a pavement on each side of it, earth under the trees
  flat(until - 0.5, far, K0, K1, ground, mats.road, 'the avenue goes on'); flat(until - 0.5, far, K0 - 6, K0, y0, mats.slabs, 'pavement'); flat(until - 0.5, far, K1, edge, y0, mats.slabs, 'pavement'); flat(end + 36, far, street[0], K0 - 6, y0 + 0.02, mats.earth, 'under the trees of the palace'); flat(street[1], far, -330, street[0], y0 + 0.02, mats.earth, 'under the trees of the palace'); flat(until + 60, far, edge, 360, y0, mats.earth, 'the garden goes on');
  // the wall round the palace's wood: rough stone, a lighter course on top, a hedge of iron over it
  { const k = new Kit(3), run = (u0, u1, s0, s1) => { const l = max(u1 - u0, s1 - s0), along = u1 - u0 > s1 - s0, c = [-(s0 + s1) / 2, (u0 + u1) / 2], part = (w, h, y, col, m) => k.add(plain(along ? w : l, h, along ? l : w), col, m, c[0], y, c[1]); part(0.9, 2.5, 1.25, 0x857f80, FLAT); part(1.15, 0.28, 2.6, 0xb4aca8, FLAT); for (const y of [3.1, 4.3]) part(0.09, 0.09, y, 0x2d3440, METAL); for (let i = 0, n = floor(l / 1.7); i < n; i++) { const t = (i + 0.5) / n; k.add(plain(0.08, 1.9, 0.08), 0x2d3440, METAL, -(s0 + (s1 - s0) * t), 3.6, u0 + (u1 - u0) * t); } };
    run(street[1], street[1], -132, street[0]); run(end + 36, end + 230, K0 - 6.4, K0 - 6.4); run(end + 36, street[1], street[0], street[0]); run(end + 36, end + 36, street[0], K0 - 6.4); const o = craft(k.geo(0)); o.name = 'the wall round the wood'; o.castShadow = false; F.put(dress(o), 0, 0, y0); }
  { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }; for (const s of [K0 + 0.8, K1 - 0.8]) bar((end + 20 + far) / 2, s, 0.24, far - end - 20); for (let u = end + 24; u < end + 330; u += 11) for (const s of [(K0 + MID) / 2 + 0.2, (MID + K1) / 2 - 0.2]) bar(u, s, 0.26, 5.4); for (const e of [-0.24, 0.24]) bar((end + 40 + far) / 2, MID + e, 0.16, far - end - 40);
    W.add(paint(S, snow ? new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.8, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) : worn(sm)), 0, 0, { y: ground + 0.024 }); } yield;
  // ---- the towers. (all of them at the angle at which they stand to the bridge; the further ones drawn smaller and nearer, or the air would take them)
  const HERE = [], from_ = at(from, side), LIT = min(0.62, 0.1 + 0.7 * night), glow = new Glows(W, 170), put = (o, deg, d, y, ry) => { const a = deg * RAD, q = at(from + cos(a) * d, side + sin(a) * d); return W.add(o, q.x, q.z, { y, ry: RY + ry }); };
  const TWIN = { 125: 0xb79c88, 126: 0xb79c88, 132: 0x9fb2c0, 137: 0xc6ced4, 130: 0xd0c8bc, 174: 0xb9c2c8, 135: 0xc9b9a6, 128: 0xc9c2b6 }, red = (l, k) => { if (night > 0.3) for (const b of l) if (b.h > 60 * k) for (const e of [-1, 1]) { const f = glow.next(); f(b.x + e * b.w * 0.34 * cos(b.ry), b.top + 0.6, b.z - e * b.w * 0.34 * sin(b.ry), 2.5, 0xff2a1e, 0.8); } };
  { const o = { x: from_.x, z: from_.z, ry: RY }, A = real(W, piece, o, { k: 0.40, y: ground + 5, keep: (b) => b.u > 760 && b.u < 1200 && abs(b.s) < 420 && b.h > 11 && b.i !== 128, paint: TWIN, lit: LIT, air: snow ? 0.62 : 0.34, snow, tone: T.tone, name: 'Aoyama-itchome' }); red(A.list, 0.40); HERE.push(...A.list); yield;
    const B = real(W, piece, o, { k: 0.28, y: ground + 5, keep: (b) => b.u >= 1200, paint: TWIN, lit: LIT, air: snow ? 0.74 : 0.5, snow, tone: T.tone, name: 'Roppongi' }); red(B.list, 0.28); HERE.push(...B.list); } yield;
  for (const [make, deg, d, k, t, air, on, tone] of FAR) { const o = dimmed(make({ lit: night * on, air: snow ? 0.7 : air }), snow ? 1 : tone, 'south ' + d); o.scale.setScalar(k); put(o, deg, d, ground + 5, PI + t); }
  if (night > 0.3) { const [, deg, d, k] = FAR[0], a = deg * RAD, q = at(from + cos(a) * (d - 16), side + sin(a) * (d - 16)); for (const [y, size, p] of [[60, 26, 0.34], [150, 20, 0.42], [225, 13, 0.30]]) glow.next()(q.x, ground + 5 + y * k, q.z, size, 0xff7426, p * night); } yield;       // (its lights shine into the evening air round it)
  // ---- houses between them, low, so that the edge of the sky is never bare
  { const N = []; for (let i = 0; i < 260 && N.length < 74; i++) { const a = (-44 + 80 * r()) * RAD, d = 430 + 170 * r(), q = at(from + cos(a) * d, side + sin(a) * d), w = 15 + r() * 14, e = 13 + r() * 10, h = 13 + r() ** 2 * 22, ry = RY + PI + (r() - 0.5) * 0.7; if (HERE.some((b) => hypot(b.x - q.x, b.z - q.z) < 0.56 * (max(w, e) + max(b.w, b.d)))) continue; HERE.push({ x: q.x, z: q.z, w, d: e }); N.push([q.x, q.z, w, e, h, ry, ground]); } towers(W, N, { lit: LIT, seed: seed + 3, tone: T.tone, shadow: false, name: 'houses towards Aoyama', ground, air: snow ? 0.8 : 0.6, snow }); } yield;
  // ---- the trees: along both kerbs, one like the other; behind them the woods, on the left those of the palace, on the right the garden's
  { const air = country(W, { clear: 60, reach: snow ? 700 : 460, most: 0.6, floor: ground - 12, mist: 0 }), wood = new Wood(90, 24), GREEN = snow ? [0x8f9f94, 0x7f9188, 0x9ba596, 0x74867c, 0xa3aa9c] : [0x7c9a5c, 0x6a8e60, 0x90a45c, 0x5f8a66, 0xa3a860], any = () => GREEN[floor(r() * 5)], P = [], stand = (u, s, h, o = {}) => { const q = at(u, s); wood.add(BROAD + floor(r() * 5), q.x, y0 - 0.4, q.z, h, any(), { turn: r(), seed: r(), ...o }); };
    for (let u = end + 44; u < end + 330; u += 12.5) { stand(u + r() * 2, K0 - 2.6, 10.5 + r() * 2.2, { sun: 0.85 }); if (u > until - 70) stand(u + r() * 2, K1 + 2.6, 10.5 + r() * 2.2, { sun: 0.85 }); }
    // (thinner and lower before the end of the street, or they would stand before what is there)
    for (let i = 0; i < 620 && P.length < 330; i++) { const u = end + 46 + 330 * r() ** 0.8, s = r() < 0.72 ? -230 + 256 * r() : edge + 8 + 190 * r(), k = smooth((abs(s - 4) - 12) / 60); if (s > 0 && u < until - 40 && s > edge || s < street[0] + 4 && u < street[1] + 5 || s < K0 && u < end + 41 || P.some((q) => hypot(q[0] - u, q[1] - s) < 5.2)) continue; P.push([u, s]); stand(u, s, (8 + 3 * r()) + (4.5 + 3 * r()) * k, { sun: 0.45 + 0.5 * r(), sky: 0.7 + 0.3 * r() }); }
    W.add(wood.group(air, { name: 'the woods along the avenue' }), 0, 0); } yield;
  // ---- the lights of the cars, a river of them, to where one can no longer tell them apart
  if (night > 0.3) { const Q = []; for (let i = 0; i < 40; i++) Q.push({ e: i % 2, s: i % 2 ? MID + 3.2 + 6 * (i >> 1 & 1) : MID - 3.2 - 6 * (i >> 1 & 1), at: r(), v: 9 + 5 * r(), f: glow.next(), g: glow.next() }); const a = until - 90, l = end + 340 - a;
    W.each((b, dt, t) => { for (const q of Q) { const k = (q.at + t * q.v / l) % 1, u = q.e ? a + l * (1 - k) : a + l * k, on = night * smooth(k * 9) * smooth((1 - k) * 9), p = at(u, q.s - 0.75), o = at(u, q.s + 0.75), c = q.e ? 0xffefd2 : 0xff2a18, z = q.e ? 2.6 : 1.9; q.f(p.x, ground + 1.4, p.z, z, c, (q.e ? 1.5 : 1.1) * on); q.g(o.x, ground + 1.4, o.z, z, c, (q.e ? 1.5 : 1.1) * on); } }); }
  yield;
}
