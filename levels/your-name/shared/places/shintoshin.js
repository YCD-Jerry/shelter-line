// The footbridge over the wide crossing in the west of Shinjuku, on a night when it snows: a low wall of pale blue concrete, flat cream bars, lamps with a bent neck
// that burn amber; the deck is wet and holds their light. Across the crossing stand the high ones, and go up into the snow until they are gone.
// Laid out from the real place (the bridge of the new city centre, Shintoshin Hodokyo): the houses and the roads under it are the government's survey, 1.9 times
// life size like everything one could touch here. Two liberties: the deck is as wide as the way needs it, and it goes on to the south past the real one's fork.
// Names on boards are places; there are no shops.
//
//   place('bridge', -1, [[-1, ...], [2, ...SNOWNIGHT]], (W) => shintoshin(W, -1, 28))      laid for just this stretch: the deck is as wide as the way swings there
//   Gives back { at(u, s), len, left(u), right(u), RY }: u metres along the deck from b0 (to the south), s metres to its right (to the west, where the towers are)
import * as THREE from 'three';
import { Kit, craft, mesh, once, held, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { corners, rng, PI } from './land.js';
import { frame, sign } from './tokyoparts.js';
import { sompo } from './landmarks.js';
import { crowd } from './folk.js';
import { motes } from './air.js';
import { way } from './way.js';
import { omekaido } from './omekaido.js';
import { Glows } from './rails.js';
import { damp, inTheWet } from './damp.js';
import { snowfall, airy, underSnow, drift } from './snow.js';
import { front, throws } from './lightshade.js';
import { roundHouse, stripeTower } from './westtowers.js';
import { real } from './realcity.js';
import quarter from './real/shintoshin.js';
import { light } from './lights.js';

const { min, max, abs, sin, cos, atan2, hypot, round } = Math, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
// M: a metre of the survey here; U0: where the real bridge's north end lies along the deck; TURN: how far the survey's own direction is turned from the deck's;
// AV: how deep the crossing lies under it, KERB: how high the pavements stand over the road
const M = 1.9, U0 = 33, TURN = 36 * PI / 180, AV = -9.2, KERB = 0.26;
// the deck: from FROM to TO; its left edge; its right edge as far as the fork, and after it. The arm that forks off: where its middle starts, which way it runs, half its width, how long it is
const FROM = -70, TO = 262, LEFT = -11.2, WIDE = 17.2, SLIM = 8.3, ARM = { u: 118, s: 12, du: 0.469, ds: 0.883, half: 5, long: 60 };
const CREAM = 0xe4dcc4, STEEL = 0xa3a69c, CONCRETE = 0xa6acaa, AMBER = 0xffb45a;

// late on a night in winter; the snow over the city throws its light back
const [CITY, FINISH] = light.cityNight;
export const SNOWNIGHT = [{ ...CITY, con: 1.06, sat: 0.94, exposure: 1.10, bloom: 0.8, sun: { ...CITY.sun, colour: 0xb6c2d0, k: 0.45, line: 3.6, x: 15, z: -30, y: 34 }, sky: 0x6e7b80, ground: 0x545450, hemi: 0.95, air: 0x626b6e, top: 0x3c4448, fog: [160, 900], film: { ...CITY.film, zen: 0x3c4448, mid: 0x4e575a, hor: 0x676f70, lit: 0x676f70, sh: 0x454d50, star: 0, cum: 0, high: 0, deck: 0 } }, { ...FINISH, shade: [0.90, 0.98, 1.07], rim: [0.75, 0.86, 0.95], rimK: 0.7, lift: 0.14, cloud: 0, pool: 0, moon: 0 }];

// ---------------------------------------------------------------- the deck: a grey coat with sand in it, thirty years of feet; steel combs where two spans meet. Wet, and along both walls slush that nobody treads on
// q: metres along the deck and across it; e: how far it is to the nearest wall
const COAT = `{ vec2 w0 = vGp.xz - dkO.xy, q = vec2(dot(w0, dkO.zw), dot(w0, vec2(-dkO.w, dkO.z))); float n = gN(p * 0.35) * 0.5 + gN(p * 1.4) * 0.3 + gN(p * 5.0) * 0.2; c *= 0.86 + 0.26 * n; c *= 1.0 + 0.16 * (gN(p * 13.0) - 0.5) * fine; c *= 1.0 - 0.20 * smoothstep(0.55, 0.8, gN(q * vec2(0.2, 0.8) + 30.0));
  float j = abs(mod(q.x + 13.0, 26.0) - 13.0), comb = step(0.5, fract(q.y / 0.34)) * 0.16; c = mix(c, vec3(0.42, 0.44, 0.47), smoothstep(0.46, 0.42, j)); c = mix(c, vec3(0.05), smoothstep(0.05, 0.02, abs(j - 0.02 - comb))); c *= 1.0 - 0.5 * gLine(abs(q.y - 4.0), 0.05); rough = 0.75;
  float m = max(dkS.x, dkS.y + 1.0), right = q.x < dkS.w ? dkS.y : dkS.z, e = min(q.y - dkS.x, right - q.y); float lies = smoothstep(1.50, 1.00, e + (gN(p * 0.55) - 0.5) * 1.5 + (gN(p * 2.4) - 0.5) * 0.7 + (gN(p * 7.0) - 0.5) * 0.35) * smoothstep(0.22, 0.42, gN(q * vec2(0.13, 0.5) + 7.0)); vec3 snow = vec3(0.74, 0.79, 0.88) * (0.86 + 0.24 * gN(p * 3.1)); c = mix(c, snow, lies * 0.94); rough = mix(rough, 0.98, lies); }`;

// ---------------------------------------------------------------- flat things from an outline
// rings: [[[u, s], ...] the edge, holes...]
function sheet(at, y, rings, mat, name) {
  const V = rings.map((r) => r.map(([u, s]) => new THREE.Vector2(u, s))), T = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)), P = [], I = []; for (const [u, s] of rings.flat()) { const q = at(u, s); P.push(q.x, y, q.z); }
  for (const [a, b, c] of T) { const f = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) > 0; I.push(a, f ? b : c, f ? c : b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return o;
}
// a box along the ground from a to b, in the frame's own axes (put it down at 0, 0)
const bar = (k, a, b, w, h, y, col, kind = FLAT, grow = 0) => { const du = b[0] - a[0], ds = b[1] - a[1]; k.add(plain(w, h, 1), col, kind, -(a[1] + b[1]) / 2, y, (a[0] + b[0]) / 2, { ry: atan2(-ds, du), sz: hypot(du, ds) + grow }); };

// ---------------------------------------------------------------- the lamp: a cream post that bends its neck over the deck
// the lamps: how high the light hangs, how far it reaches in over the deck, how far outside the rail the pole stands (it is bolted to the girder, so it cuts neither)
const HEAD = 8.7, OUT = 2.7, POLE = 0.62;
const gooseneck = () => once('bridge gooseneck', () => {
  const k = new Kit(5), c = CREAM, pts = [[0, 0, 0], [0, 3.4, 0], [0, 6.4, 0], [0, 7.7, 0.22], [0, 8.55, 0.95], [0, 8.82, OUT - 0.4]].map((p) => new THREE.Vector3(...p)); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.105, 8), c, METAL); k.add(new THREE.CylinderGeometry(0.17, 0.2, 3.4, 10), c, METAL, 0, 0, 0); for (const y of [-0.35, -1.45]) k.add(plain(0.34, 0.16, 0.44), c, METAL, 0, y, 0.2);
  k.add(new THREE.SphereGeometry(1, 14, 8), c, METAL, 0, HEAD + 0.10, OUT + 0.3, { sx: 0.26, sy: 0.15, sz: 0.78 }); const o = new THREE.Group(), b = craft(k.geo(0)); const glass = mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), 0, HEAD + 0.02, OUT + 0.4, false); glass.scale.set(0.2, 0.12, 0.56); o.add(b, glass); o.name = 'lamp on the bridge'; return o; });

export function* shintoshin(W, B0, B1, { seed = 17, path = true } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 2.6, least: 6 }), { at, put, len, RY, left, right } = F, C = cos(TURN), S = sin(TURN), o0 = at(0, 0);
  // the survey's own directions on this deck, and the plots, which are measured along the bridge
  const old = { at: (a, b) => at(U0 + a * C - b * S, a * S + b * C), RY: RY - TURN }, plot = (L) => { const q = []; for (let i = 0; i < L.length; i += 2) q.push([U0 + L[i] / 2 * M, L[i + 1] / 2 * M]); return q; };
  // ---- what lies under it: the big road, its lamps and its cars, the houses along it
  const heart = at(U0 + 60, 90), night = (o, more) => airy(o, { x: heart.x, z: heart.z, y: AV, lamp: 0xffd2a0, ...more }), glow = new Glows(W, 540), low = new Glows(W, 100), wet = held({ value: 0.9 }), under = (u, s, m) => u > FROM - m && u < TO + m && s > LEFT - m && s < (u < ARM.u + 6 ? WIDE : SLIM) + m || (() => { const a = (u - ARM.u) * ARM.du + (s - ARM.s) * ARM.ds, b = (u - ARM.u) * ARM.ds - (s - ARM.s) * ARM.du; return a > 0 && a < ARM.long + m && abs(b) < ARM.half + m; })(), street = yield* omekaido(W, F, { y: AV, glow, low, plot, dress: night, under }); yield;
  // ---- the houses. Three of them are made by hand; the striped tower stands farther back than it does, or the way on would run into it
  const gone = new Set([57, 69, 70, 73, 74, 86, 89, 93, 94, 95, 97, 99]), city = real(W, quarter, old, { k: M, y: AV, but: ['SOMPO美術館', '損保ジャパン本社ビル'], keep: (b) => { if (gone.has(b.i)) return false; const u = U0 + b.u * M * C - b.s * M * S, s = b.u * M * S + b.s * M * C; return !(u < 140 && u > -120 && s > -75 && s < 44) && !street.near(u, s); }, lit: 0.34, on: 0.52, air: 0.8, tone: 0.36, paint: { 78: 0xb9b2a4, 79: 0xc9c3b4, 80: 0xa39a8c, 82: 0xb4ada0, 83: 0x9c8f80, 84: 0xcfc8b8, 87: 0xb5aea0, 88: 0xa8a49c, 90: 0xb0a89c, 91: 0xbdb5a5, 92: 0x9d9a94 }, seed: 4, name: 'west of Shinjuku' }); night(city.group); yield;
  const big = night(sompo({ lit: 0.45, air: 0 }).clone(), { tone: 0.36 }); big.scale.setScalar(M); put(big, U0 + 127, 229, AV, 1.07); yield;
  const bent = night(underSnow(roundHouse(), 0.95), { tone: 0.72 }), high = night(underSnow(stripeTower(), 0.95), { tone: 0.68 }); put(bent, U0 + bent.userData.at[0], bent.userData.at[1], AV, 0); put(high, U0 + high.userData.at[0] + 60, high.userData.at[1] + 30, AV, 0); yield;
  // ---- the bridge: the deck, its walls and bars, the girders, what it stands on, its lamps
  const { u: au, s: as, du, ds, half, long } = ARM, side = (e, t) => [au + e * half * ds + t * du, as - e * half * du + t * ds], tA = (SLIM - side(1, 0)[1]) / ds, tB = (WIDE - side(-1, 0)[1]) / ds, A0 = side(1, tA), B0_ = side(-1, tB), A1 = side(1, long), B1_ = side(-1, long);
  const outline = [[FROM, LEFT], [TO, LEFT], [TO, SLIM], A0, A1, B1_, B0_, [FROM, WIDE]], dkO = { value: new THREE.Vector4(o0.x, o0.z, sin(RY), cos(RY)) }, dkS = { value: new THREE.Vector4(LEFT, WIDE, SLIM, A0[0]) };
  const deck = sheet(at, 0, [outline], damp(groundMat(COAT, { colour: 0x6d727c, name: 'wet deck', uniforms: { dkO, dkS }, tools: 'uniform vec4 dkO; uniform vec4 dkS;' }), wet, { slush: true }), 'deck'); W.add(deck); if (path) way(W, B0 - 1.2, B1 + 2.4, { kind: 'city', y: 0.03, glow: 0.24 });      // (it goes on along the deck where the next place begins, or it would end in the middle of it for the last three beats)
  const rails = [], slats = [], k = new Kit(4), fence = (a, b, H, e) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 0.36), nx = -(b[1] - a[1]) / l * e, ns = (b[0] - a[0]) / l * e, off = (p, d) => [p[0] + nx * d, p[1] + ns * d]; const foot = H > 2 ? 0.74 : 0.5; front(k, () => { bar(k, off(a, 0.1), off(b, 0.1), 0.5, foot, foot / 2, CONCRETE, FLAT, 0.3); bar(k, off(a, 0.16), off(b, 0.16), 0.3, 0.12, foot + 0.08, CREAM, METAL, 0.1); bar(k, off(a, 0.16), off(b, 0.16), 0.40, 0.15, H, CREAM, METAL, 0.2); });
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = off([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0.16), q = at(...p); slats.push([q.x, foot, q.z, RY + atan2(-(b[1] - a[1]), b[0] - a[0]), 1, H - foot]); } front(k, () => bar(k, off(a, 0.0), off(b, 0.0), 0.42, 2.1, -1.06, STEEL, METAL, 0.2)); bar(k, off(a, 0.14), off(b, 0.14), 0.80, 0.14, -2.1, STEEL, METAL, 0.2); bar(k, off(a, 0.24), off(b, 0.24), 0.12, 0.16, -0.10, STEEL, METAL, 0.2);
    // (snow along the top of the rail, and on the girder's foot where nobody comes)
    for (const [d, y, w, h, worn, step] of [[0.16, H + 0.07, 0.40, 0.19, 0.22, 0.6], [0.40, -2.03, 0.32, 0.22, 0.05, 1.2]]) { const p = off(a, d), q = off(b, d); k.add(drift([[-p[1], y, p[0]], [-q[1], y, q[0]]], { w, h, worn, step, seed: slats.length % 97 + d * 10 }), 0xf2f6ff, FLAT, 0, 0, 0, { v: 0 }); }
    // (the girder's ribs; where two lengths of it meet a plate with its bolts)
    const ry = atan2(-(b[1] - a[1]), b[0] - a[0]), piece = (d, o, w, h, y, col, len) => { const q = off([a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l], o); k.add(plain(w, h, len), col, METAL, -q[1], y, q[0], { ry }); }; for (let d = 1.3; d < l; d += 2.6) piece(d, 0.30, 0.20, 1.8, -1.10, STEEL, 0.07);
    for (let d = 13; d < l; d += 26) { piece(d, 0.24, 0.07, 1.5, -1.06, 0x959a92, 1.5); if (H < 2) for (const e of [-1, 1]) for (const x of [0.24, 0.52]) for (let j = 0; j < 6; j++) piece(d + e * x, 0.29, 0.06, 0.09, -1.62 + j * 0.23, 0x868b84, 0.09); } };
  fence([FROM, LEFT], [TO, LEFT], 1.45, -1); fence([FROM, WIDE], B0_, 2.4, 1); fence(B0_, B1_, 2.4, 1); fence(A0, A1, 2.4, -1); fence(A0, [TO, SLIM], 2.4, 1); fence([TO, LEFT], [TO, SLIM], 2.4, -1); fence(A1, B1_, 2.4, 1);
  { const o = throws(underSnow(craft(k.geo(0)), 1), k.shade); o.name = 'rails'; put(o, 0, 0); const slat = craft((() => { const q = new Kit(1); q.add(plain(0.05, 1, 0.17), CREAM, METAL, 0, 0.5, 0); return q.geo(0); })()), im = new THREE.InstancedMesh(slat.geometry, slat.material, slats.length), X = new THREE.Matrix4(); slats.forEach(([x, y, z, ry, , h], i) => im.setMatrixAt(i, X.makeRotationY(ry).scale(new THREE.Vector3(1, h, 1)).setPosition(x, y, z))); im.name = 'bars of the rail'; im.castShadow = false; W.add(im); rails.push(o, im); } yield;
  // ---- boards: the road's name for those who drive under it, and the bridge's own
  for (const [text, u, w, h, y, bg, fg, power] of [['青梅街道', 84, 9.4, 1.7, -1.0, '#1c4fa0', '#ffffff', 0.55], ['新都心歩道橋', 57, 5.4, 0.72, -1.0, '#e9e6da', '#3a4348', 0.25]]) { const m = mesh(new THREE.PlaneGeometry(w, h), sign(text, 1024, round(1024 * h / w), bg, fg, power), 0, 0, 0, false); m.name = text; put(m, u, LEFT - 0.46, y, PI / 2); }
  const lamps = [], stand = (u, s, ry) => lamps.push([u, s, ry]); for (let u = -44; u < 112; u += 24) stand(u, WIDE + POLE, PI / 2); for (let u = 136; u < TO; u += 24) stand(u, SLIM + POLE, PI / 2); for (const t of [16, 38, 58]) { const [u, s] = side(-1, t); stand(u - POLE * ds, s + POLE * du, atan2(du, ds)); }
  const posts = W.many(underSnow(gooseneck().clone(), 1), lamps.map(([u, s, ry]) => { const q = at(u, s); return [q.x, 0, q.z, RY + ry]; }), { shadow: false }), lit = lamps.map(([u, s, ry]) => { const q = at(u + cos(ry) * (OUT + 0.4), s - sin(ry) * (OUT + 0.4)), l = W.lamp(q.x, q.z, { colour: AMBER, reach: 11, k: 2.4, on: true }), a = glow.next(), b = glow.next(); a(q.x, HEAD, q.z, 1.6, 0xffdca0, 2.2); b(q.x, HEAD, q.z, 9, 0xff9a3c, 0.55); return { u, s, l, a, b, x: q.x, z: q.z }; }); yield;
  // ---- who is about (they stand in the wet deck too). Halfway along the two pass each other (ch4/level/two.js): nobody else comes near them there.
  // A moment later a couple comes out of the arm, under one red umbrella
  const about = []; { const P = [], one = (l, u, s, ry, walk, near = 1.4) => { const q = at(u, s); if (l.some((f) => hypot(f[0] - q.x, f[1] - q.z) < near)) return; l.push([q.x, q.z, RY + ry, walk, 0.86]); }; { const q = at(au + du * 13, as + ds * 13); P.push([q.x, q.z, RY + atan2(ds, -du), 1, 0, { who: 'coatM', pose: 'walk', how: 'share', umbrella: 'red', a: 0x46506a, trim: 0xa8643c, kits: ['scarf'], with: { who: 'coatF', a: 0xd9cfba, lacks: ['mask', 'ears'] } }]); } for (let i = 0; i < 160 && P.length < 16; i++) { const u = r() * (len + 90) - 45; if (abs(u - len / 2) < 25) continue; const s = (u < 112 ? WIDE : SLIM) - 1.4 - r() * 1.6, q = at(u, s); if (W.gap(q.x, q.z) >= 2.6) one(P, u, s, r() < 0.5 ? 0 : PI, 0.8, 8); } about.push(...crowd(W, P, { seed, wear: 'winter', umbrellas: 0.8 }) || []); } yield;
  { const [bu, bs] = bent.userData.at; for (const [x, y, z, size, colour, power] of bent.userData.lamps) { const q = at(U0 + bu + z, bs - x); glow.next()(q.x, AV + y, q.z, size, colour, power); } }
  inTheWet(W, [...rails, ...posts, ...about, glow.mesh, city.group, big, bent, high, ...street.list], B0 - 0.9, B1);
  snowfall(W, { n: 5200, size: 0.17, dim: 0.72 }); const air = motes(W, { colour: 0xffffff, seed: 2, size: 0.10, op: 0.9, drift: [0.7, -1.3, 0.3], n: 0, add: false });
  // a tap: a little snow flies up. Nothing on the ground lights up, and the lamps burn on as they are
  for (const q of corners(B0 + 0.3, B1)) { const p = q.ahead(2); W.onTap(q.beat, () => air.burst(p.x, 0.3, p.z, 18)); }
  yield; return { at, len, left, right, RY };
}
