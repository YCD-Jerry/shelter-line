// Center-gai, the shopping street that begins behind the great crossing of Shibuya, after the real one: no cars, no kerb, bricks from wall to wall; over its mouth a gate of
// two bent tubes with the name of the street running down them and a cloth hung between; lamps in pairs under white hoods, each on a post with the name on it once more; shop
// beside shop with its goods out on the bricks, signs hanging out over one another; and at the end, where the street forks, a house of stone with its corner cut off and a
// window like a fan. Everything is 1.9 times its real size, like all that one could touch (size.js). The name of the street is real, every shop is made up.
//
//   const C = centergai(F, { from, to, left, right, up, night })      F: the frame of a street { at, put, RY }
//       from: where the two houses at its mouth begin;  to: where it forks;  left, right: how far from the middle its shops stand (metres, both more than 0)
//   C.houses                 { k, w, d, H, u, s, ry, y, name }: for the shade, which has to be known before the ground is laid. C.ends: [u, u], how far they reach on the left and on the right
//                            (on the left a lane opens behind the first of them, a low one: through it and over that roof the sun comes down into the street)
//   yield* C.street(W, { skin, lay, colour, wet, seen, many, drinks })       the bricks, the gate, the lamps, the people (many: 1, full).  skin: skinMat(sm, { own: STREET }); drinks: machines(W) of streetside.js
// The shops themselves: shopfronts.js.
import * as THREE from 'three';
import { cyl, ball, once, rng, mesh } from 'models/core.js';
import { PI, TAU, lerp } from './land.js';
import { otherDist } from '../engine/two.js';
import { crowd } from './folk.js';
import { Skin, WIDE, TALL, BANNER, PLATE, PLAIN, TILE, PANEL, WINDOW, CAFE, SHOP, RIB, LOUVRE, PICTURE } from './cityskin.js';
import { tenants, wall, roof, framed, hanging, machine, pipe, rail, FH, G0 } from './blocks.js';
import { bicycle } from './kerbside.js';
import { openShop, burger, nobori, shine, turned, SIGN, CAPSULES, SHOES, VINTAGE, CHEMIST, BURGERS, CLAWS, FRUIT, FACES } from './shopfronts.js';

const LANE = 10, { floor, round, max, min, abs, sin, cos, hypot } = Math, WHITE = 0xe6e9e4, STEEL = 0xb6beb9, BLACK = 0x23262a, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// a bar from one point to another, in the frame k draws in
const bar = (k, a, b, r, col, o = {}) => { const d = b.clone().sub(a), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.divideScalar(l)), 'YXZ'); return k.add(cyl(1, 1, 1, 8), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, col, { sx: r, sy: l, sz: r, rx: e.x, ry: e.y, rz: e.z, ...o }); };

// ---------------------------------------------------------------- the gate. Looks toward +z; its two posts stand at -w / 2 and w / 2
const SHAFT = 8.9, RISE = 1.2, BEND = 5.2, OVER = 1.66, THICK = 0.68;      // metres; OVER: how far round the tube bends, in radians (95 degrees)
class Bow extends THREE.Curve { getPoint(t, to = V(0, 0)) { const l = t * (RISE + BEND * OVER), a = max(0, l - RISE) / BEND; return to.set(BEND * (1 - cos(a)), min(l, RISE) + BEND * sin(a), 0); } }
function gate(w, night) {
  const k = new Skin(), G = 0xb2beb4, bow = once('bow of the gate', () => new THREE.TubeGeometry(new Bow(), 28, THICK, 18)), y0 = SHAFT + 0.55, tip = new Bow().getPoint(1); k.dirt = 0.9; k.on(0, 0);
  for (const e of [-1, 1]) { const x = e * w / 2, ry = e > 0 ? PI : 0, X = (dx) => x - e * dx;
    k.add(cyl(0.74, 0.80, 0.62, 18), x, 0.31, 0, 0x8b918c); k.add(cyl(0.52, 0.52, SHAFT, 18), x, SHAFT / 2, 0, WHITE); for (const [r0, h, y] of [[0.80, 0.30, SHAFT - 0.1], [0.98, 0.26, SHAFT + 0.18], [0.80, 0.34, SHAFT + 0.46]]) k.add(cyl(r0, r0 * 0.96, h, 20), x, y, 0, G); k.add(bow, x, y0, 0, G, { ry });
    // its end is open: rings, darker and darker
    [[THICK * 1.04, 0.10, G], [THICK * 0.92, 0.14, 0x4a514c], [THICK * 0.72, 0.17, 0x8f9992], [THICK * 0.52, 0.20, 0x2a2e2c]].forEach(([r0, h, c]) => k.add(cyl(r0, r0, h, 20), X(tip.x), y0 + tip.y, 0, c, { ry, rz: -OVER }));
    // the name, from the tip down to the post, on a plate that follows the bend; in front and behind
    const [t, u0, v0, u1, v1] = SIGN.down, n = 22, m = 6, a0 = 0.16, a1 = OVER - 0.12, W = 0.50, R = THICK + 0.04, K = [PICTURE, 0, t, 0.05 + 0.5 * night], white = new THREE.Color(0xffffff);
    for (const f of [1, -1]) for (let j = 0; j < n; j++) for (let h = 0; h < m; h++) { const P = [[j, h], [j, h + 1], [j + 1, h + 1], [j + 1, h]].map(([i, q]) => { const a = lerp(a0, a1, i / n), c = (q / m * 2 - 1) * W; return [X(BEND * (1 - cos(a))) + f * c * cos(a), y0 + RISE + BEND * sin(a) + f * c * e * sin(a), f * Math.sqrt(R * R - c * c), lerp(u0, u1, q / m), lerp(v0, v1, i / n)]; }); k.q(P.map((p) => p.slice(0, 3)), [0, 0, f], white, 1, K, P.map((p) => p.slice(3))); }
    // round the post: what greets one, a band of green, a speaker, a plate of the ward's
    k.add(cyl(0.72, 0.72, 2.3, 20, true), x, 5.7, 0, 0xffffff, { pic: [SIGN.wrap, 0.05 + 0.4 * night], ry: e * 0.9 + 1.55 }); for (const y of [4.5, 6.9]) k.add(cyl(0.76, 0.76, 0.12, 20), x, y, 0, STEEL); k.add(cyl(0.54, 0.54, 0.9, 18), x, 3.9, 0, 0x1f7a4d); k.box(X(0.75), 7.45, -0.4, 0.62, 1.0, 0.8, BLACK); k.box(X(0.02), 2.2, 0.53, 0.42, 1.1, 0.04, 0x5a6068);
    bar(k, V(X(tip.x - 0.5), y0 + tip.y - 0.45), V(X(tip.x + (w / 2 - tip.x - 5.8) * 0.96), 13.35), 0.025, 0x5a6068); bar(k, V(X(0.5), 9.3), V(X(w / 2 - 5.75), 10.75), 0.025, 0x5a6068); }
  return k;
}
// the cloth between them, a little full of wind: its middle at 0, its upper edge at y 0
function hung(night) { const k = new Skin(), [t, u0, v0, u1, v1] = SIGN.cloth, w = 11.5, h = 2.64, n = 30, K = [PICTURE, 0, t, 0.06 + 0.4 * night], C = new THREE.Color(0xffffff), z = (u, v) => (0.14 * sin(u * 9.4 + 0.6) + 0.07 * sin(u * 23 + v * 3)) * (0.35 + 0.65 * v) + 0.10 * v, at = (u, v) => [(u - 0.5) * w, -h * v - 0.16 * sin(u * PI) * (1 - v * 0.4), z(u, v)];
  for (const f of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, b]) => [a / n, b / 3]), s = (z((i + 1) / n, (j + 0.5) / 3) - z(i / n, (j + 0.5) / 3)) * n / w, l = hypot(1, s), L = f > 0 ? q : q.slice().reverse(); k.q(L.map(([a, b]) => { const p = at(a, b); p[2] += f * 0.012; return p; }), [-s / l * f, 0, f / l], C, 1, K, L.map(([a, b]) => [lerp(u0, u1, a), lerp(v1, v0, b)])); }
  return k; }

// ---------------------------------------------------------------- the lamp of this street. Looks toward +z and -z; i: which two flags hang on it
function lampPost(i, night) {
  const k = new Skin(), flat = (r, h, x, y, z, col, o) => k.add(cyl(r, r, h, 20), x, y, z, col, { rx: PI / 2, ...o }); k.dirt = 0.6; k.on(0, 0);
  k.add(cyl(0.33, 0.35, 0.7, 14), 0, 0.35, 0, 0x8b918c); k.add(cyl(0.26, 0.26, 8.2, 14), 0, 4.1, 0, WHITE); k.add(cyl(0.17, 0.17, 3.2, 12), 0, 9.7, 0, STEEL); k.add(cyl(0.275, 0.275, 1.1, 14), 0, 4.1, 0, 0x1f7a4d); k.box(0, 2.1, 0.26, 0.3, 0.9, 0.03, 0x5a6068);
  k.add(cyl(0.60, 0.60, 1.9, 18, true), 0, 5.9, 0, 0xffffff, { pic: [SIGN.wrap, 0.05 + 0.5 * night], ry: i * 1.4 }); for (const y of [4.9, 6.9]) k.add(cyl(0.64, 0.64, 0.12, 18), 0, y, 0, STEEL); k.box(0, 7.9, -0.35, 0.62, 0.95, 0.7, BLACK);
  // the name on a long round plate
  for (const x of [-1.72, 1.72]) { flat(0.60, 0.34, x, 9.55, 0, BLACK); flat(0.49, 0.42, x, 9.55, 0, 0xffffff, night ? shine(0.62) : {}); } k.box(0, 8.95, -0.17, 3.44, 1.2, 0.34, BLACK); const [t, u0, v0, u1, v1] = SIGN.street, name = [t, lerp(u0, u1, 0.025), lerp(v0, v1, 0.04), lerp(u0, u1, 0.975), lerp(v0, v1, 0.96)]; for (const ry of [0, PI]) { k.on(ry, 0.215); k.pic(0, 9.06, 0, 3.9, 0.98, name, 0.06 + 0.6 * night); } k.on(0, 0);
  // two globes of glass under white hoods
  k.box(0, 10.75, -0.07, 2.0, 0.14, 0.14, STEEL); for (const x of [-0.98, 0.98]) { k.add(cyl(0.07, 0.07, 0.6, 8), x, 11.0, 0, STEEL); k.add(ball(16), x, 11.62, 0, 0xffffff, { s: 0.70, ...shine(night ? 1.5 : 0.10, night ? 1 : 0) }); k.add(once('hood of a globe', () => new THREE.SphereGeometry(1, 18, 7, 0, TAU, 0, PI * 0.52)), x, 11.66, 0, 0xd5d9d4, { s: 0.77 }); }
  // two flags, one to each side
  for (const [e, j] of [[-1, i], [1, i + 1]]) { for (const y of [4.55, 7.65]) k.box(e * 0.95, y, -0.04, 1.6, 0.07, 0.07, STEEL); for (const ry of [0, PI]) { k.on(ry, 0.02); k.pic((ry ? -1 : 1) * e * 1.02, 4.66, 0, 1.45, 2.95, SIGN.flag(j), 0.05 + 0.3 * night); } k.on(0, 0); }
  return k;
}

// ---------------------------------------------------------------- the houses. Each looks toward +z, its middle at 0. e: the side one comes from (-1 on the left of the street, 1 on its right); back comes { k, w, d, H, name }
// a low one: two floors, and the sun comes over it into the street
function burgers(e, night) {
  const k = new Skin(), w = 14, d = 14, r = rng(3), y1 = G0, H = G0 + 6.4, red = 0xc92f28, b = (w - 1) / 4; k.seed = 3; openShop(k.on(0, d / 2), w, r, { sort: BURGERS, from: e, night });
  k.on(0, d / 2 - 0.35); k.box(0, y1, 0, w, 0.9, 0.75, red, PANEL); for (let i = 0; i < 4; i++) k.pane((i - 1.5) * b, y1 + 0.9, 0, b - 0.14, 3.7, CAFE); for (let i = 0; i <= 4; i++) k.box((i - 2) * b, y1 + 0.9, 0, 0.14, 3.7, 0.3, 0xf4efe4); for (const s of [-1, 1]) k.box(s * (w / 2 - 0.25), y1, 0, 0.5, H - y1, 0.5, 0xf1e6d0, PANEL); k.box(0, y1 + 4.6, 0, w, 1.8, 0.8, red, PANEL); k.box(0, y1 + 4.6, 0, w + 0.04, 0.22, 0.86, 0xffcf3a);
  blank(k, w, d, H, 0xe9dcc4); k.on(0, 0); roof(k, w, d, H, r, { tank: false }); k.on(0, 0); k.box(0, H, d / 2 - 4.8, 3.4, 1.3, 3.4, red, PANEL, { back: true }); burger(k, 0, H + 1.3, d / 2 - 3.1, 2.5); return { k, w, d, H, name: 'the low house' };
}
const blank = (k, w, d, H, col, skin = TILE) => { for (const [ry, o, l] of [[PI / 2, w / 2, d], [-PI / 2, w / 2, d], [PI, d / 2, w]]) { k.on(ry, o); k.box(0, 0, -0.42, l, H, 0.42, col, skin); pipe(k, l / 2 - 0.9, 0, H); if (ry !== PI) for (let y = G0 + 1; y < H - 3; y += FH) machine(k, -l * 0.2, y, 0); } };
// the side wall that whoever comes down the street sees over a lower house or past a gap: one great picture on it
const flank = (k, e, w, d, piece, night) => { k.on(e * PI / 2, w / 2); framed(k, -e * 1.2, G0 + 7.4, 0.05, 7.4, 12.95, piece, { deep: 0.45, power: 0.12 + 0.6 * night }); pipe(k, e * (d / 2 - 1.0), 0, G0 + FH * 4); pipe(k, e * (d / 2 - 1.5), 2.5, G0 + FH * 4, 0x8d9296, 0.14); for (const y of [G0 + 0.4, G0 + 3.6]) for (const a of [-1, 1.2]) machine(k, a, y, 0); [0, 3, 5].forEach((j, i) => k.pic(e * (d / 2 - 5.6 - i * 1.7), 1.4, 0.03, 1.56, 2.73, TALL(j), 0.04 + 0.2 * night)); k.box(-e * (d / 2 - 2.2), 0, 0, 1.6, 4.0, 0.08, 0x4d6272); k.box(-e * (d / 2 - 2.2), 4.0, 0, 2.2, 0.14, 0.9, 0x5f6569); };
// what most of them are: a narrow house full of tenants over an open shop, one or two signs hanging out. signs: [[across from the near edge, y, wide, high, piece], ...]
// sheer: a front without balconies, for whoever hangs something great on it; side: the picture on the wall that one comes toward
const house = (e, night, { sort, seed, w, d = 15, n, kind = 'piers', col, signs = [], name, dress = null, sheer = false, side = null, ...more }) => {
  const k = new Skin(), r = rng(seed * 31 + 5); let H = G0 + n * FH; if (sheer) { k.seed = seed; k.on(0, d / 2 - 0.42); wall(k, w, G0, n, r, { kind, col, junk: 0 }); blank(k, w, d, H, col); k.on(0, 0); roof(k, w, d, H, r); } else H = tenants(k, { w, d, n, seed, kind, col, side: 0, foot: false, pw: 0.18 + 0.62 * night, bare: !!side, ...more });
  if (side) flank(k, e, w, d, side, night); openShop(k.on(0, d / 2), w, r, { sort, from: e, night }); k.on(0, d / 2); dress?.(k, w, H); k.on(0, d / 2); for (const [a, y, wide, h, piece] of signs) hanging(k, e * (w / 2 - a), y, 0, wide, h, [piece], { power: 0.12 + 0.75 * night }); return { k, w, d, H, name: name || 'house' }; };
// a frame of red steel before a front of glass
const lattice = (k, w, H) => { const RED = 0xd4503f, m = 6, c = w / m, y1 = H - 0.1, step = FH / 2; for (let i = 0; i <= m; i++) k.box(i * c - w / 2 + (i ? i === m ? -0.13 : 0 : 0.13), G0, 0.45, 0.26, y1 - G0, 0.26, RED); for (let y = G0 + step; y < y1; y += step) k.box(0, y - 0.09, 0.5, w, 0.18, 0.2, RED); for (let y = G0, j = 0; y < y1 - 1; y += FH, j++) for (let i = (j * 2 + 1) % 3; i < m; i += 3) { const x = (i + 0.5) * c - w / 2; bar(k, V(x - c / 2, y, 0.58), V(x + c / 2, y + FH, 0.58), 0.09, RED); } for (let y = G0 + FH; y < y1; y += FH * 2) for (const x of [-w / 2 + 1, 0, w / 2 - 1]) k.box(x, y, -0.05, 0.14, 0.14, 0.6, 0x8b949a); };
// red, a screen on it, under that the board with its name
const karaoke = (n) => (k, w) => { framed(k, 0, G0 + 0.9, 0, 11.9, 6.69, null, { led: 6, lamps: false, deep: 0.55 }); framed(k, 0, G0 + 8.6, 0, 12.6, 5.12, SIGN.sing, { power: 0.12 + 0.7 * n, deep: 0.45 }); for (let y = G0 + 15.4, i = 0; y < G0 + 7 * FH - 3; y += FH, i++) k.pic((i % 2 ? 1 : -1) * w * 0.2, y + 0.9, 0.05, 6.2, 1.55, PLATE(i * 7 + 3), 0.2 + 0.6 * n); };
// noodles: a small house of dark wood, slats before its windows, a cloth over the door, two red lanterns
function noodles(e, night) {
  const k = new Skin(), w = 8, d = 13, n = 3, H = G0 + n * FH, r = rng(7), DARK = 0x3a2c26, WOOD = 0x6b4a36; k.seed = 7; k.on(0, d / 2 - 0.42); for (let f = 0; f < n; f++) { const y = G0 + f * FH; k.box(0, y, 0, w, 1.2, 0.42, DARK, RIB); k.pane(0, y + 1.2, 0.05, w - 1, 2.9); k.box(0, y + 4.1, 0, w, 1.1, 0.42, DARK, RIB); for (const s of [-1, 1]) k.box(s * (w / 2 - 0.25), y + 1.2, 0, 0.5, 2.9, 0.42, DARK); for (let x = -w / 2 + 0.6; x < w / 2 - 0.4; x += 0.42) k.box(x, y + 0.9, 0.42, 0.12, 3.5, 0.12, WOOD); }
  // the door front: paper behind slats, lit from inside; the way in under the cloth
  const door = -e * 1.5; k.on(0, d / 2); k.box(0, 5.4, -1.4, w, G0 - 5.4, 1.55, DARK, RIB); for (const s of [-1, 1]) k.box(s * (w / 2 - 0.3), 0, -1.4, 0.6, 5.4, 1.4, WOOD); k.box(e * 2.0, 0, -1.4, 3.2, 1.0, 0.9, 0x55504a, TILE); const { own: [K, u, v] } = shine(0.32 + 0.5 * night, 1), C = new THREE.Color(0xffffff); k.q([[e * 2 - 1.6, 1, -1.1], [e * 2 + 1.6, 1, -1.1], [e * 2 + 1.6, 5.4, -1.1], [e * 2 - 1.6, 5.4, -1.1]], [0, 0, 1], C, 1, K, [[u, v], [u, v], [u, v], [u, v]]); for (let x = -1.6; x <= 1.61; x += 0.32) k.box(e * 2 + x, 1, -1.08, 0.08, 4.4, 0.1, WOOD); for (const y of [2.4, 3.8]) k.box(e * 2, y, -1.08, 3.2, 0.08, 0.12, WOOD); k.pane(door, 0.05, -1.3, 3.0, 5.3, SHOP);
  for (let i = 0; i < 4; i++) k.box(door - 1.17 + i * 0.78, 3.6, 0.12, 0.74, 1.5, 0.04, 0x24335a); k.box(door, 5.05, 0.1, 3.4, 0.09, 0.09, WOOD); for (const s of [-1, 1]) { k.add(ball(12), door + s * 2.0, 4.2, 0.5, 0xd8322a, { sx: 0.42, sy: 0.62, sz: 0.42 }); for (const y of [3.6, 4.78]) k.add(cyl(0.2, 0.2, 0.1, 12), door + s * 2.0, y, 0.5, BLACK); }
  blank(k, w, d, H, 0x4a3c36, PLAIN); k.on(0, 0); roof(k, w, d, H, r, { tank: false, hut: false }); k.on(0, d / 2); hanging(k, e * (w / 2 - 0.4), G0 + 7.6, 0, 3.5, 7.0, [SIGN.clinic], { power: 0.12 + 0.75 * night }); hanging(k, e * (w / 2 - 0.4), G0 + 0.4, 0, 2.3, 2.97, [SIGN.udon], { power: 0.12 + 0.5 * night, frame: BLACK }); return { k, w, d, H, name: 'noodles' };
}
// the one in the fork: stone, its corner cut off, a window like a fan at the top of the cut, over that a picture as wide as a tram is long. The cut is on its +x side
function fork(night) {
  const k = new Skin(), w = 26, d = 24, n = 4, C = 8, H = G0 + n * FH, STONE = 0xd2c4b0, TRIM = 0xb5a690, r = rng(21); k.seed = 21; k.dirt = 0.75;
  const bays = (a0, l, m) => { const c = l / m; for (let i = 0; i < m; i++) { const a = a0 + (i + 0.5) * c; for (let f = 0; f < n; f++) { const y = G0 + f * FH; k.box(a, y, -0.55, c + 0.02, 1.3, 0.55, STONE, PANEL); k.pane(a, y + 1.3, -0.45, c - 1.0, 3.1); k.box(a, y + 4.4, -0.55, c + 0.02, 0.8, 0.55, STONE, PANEL); for (const s of [-1, 1]) k.box(a + s * (c / 2 - 0.25), y + 1.3, -0.55, 0.52, 3.1, 0.55, STONE, PANEL); k.box(a, y + 1.3, -0.45, 0.1, 3.1, 0.16, 0x5d666c); k.box(a, y + 1.16, 0, c - 0.7, 0.16, 0.18, TRIM); } } k.box(a0 + l / 2, H - 0.2, -0.55, l + 0.3, 1.3, 0.95, TRIM, PANEL, { back: true }); k.box(a0 + l / 2, G0 + FH - 0.15, 0, l, 0.3, 0.22, TRIM); };
  const cut = C * Math.SQRT2, edge = () => k.on(PI / 4, 0, w / 2 - C / 2, d / 2 - C / 2); k.on(0, d / 2); bays(-w / 2, w - C, 4); k.on(PI / 2, w / 2); bays(-d / 2 + C, d - C, 4); edge(); bays(-cut / 2, cut, 3); openShop(edge(), cut, r, { sort: FACES, from: 1, night, deep: 3.6, out: 0 });
  k.on(0, d / 2, -C / 2, 0); for (const [ry, l, x, z] of [[0, w - C, -C / 2, 0], [PI / 2, d - C, 0, -C / 2]]) { k.on(ry, ry ? w / 2 : d / 2, x, z); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * l / 4; k.pane(a, 0.5, -0.8, l / 4 - 0.7, G0 - 2.3, SHOP); k.box(a, 0, -0.8, l / 4, 0.5, 0.6, 0x6a6258); } for (let i = 0; i <= 4; i++) k.box((i - 2) * l / 4, 0, -0.8, 0.7, G0 - 1.8, 0.8, STONE, PANEL); k.box(0, G0 - 1.8, -0.8, l, 1.8, 0.95, STONE, PANEL); }
  // the fan
  edge(); const R = 4.3, y = H - R - 0.9; k.add(once('half a disc', () => new THREE.CircleGeometry(R, 30, 0, PI).translate(R, 0, 0)), -R, y, 0.14, 0xffffff, { K: [WINDOW, 40, R * 2, R] }); k.add(once('ring of the fan', () => new THREE.TorusGeometry(R + 0.2, 0.36, 8, 34, PI)), 0, y, 0.12, TRIM); k.add(once('small ring of the fan', () => new THREE.TorusGeometry(R * 0.42, 0.10, 6, 20, PI)), 0, y, 0.2, 0x5d666c); for (let i = 1; i < 9; i++) { const a = i * PI / 9; bar(k, V(cos(a) * R * 0.42, y + sin(a) * R * 0.42, 0.2), V(cos(a) * R, y + sin(a) * R, 0.2), 0.08, 0x5d666c); } k.box(0, y - 0.45, 0, R * 2 + 1.4, 0.45, 0.5, TRIM);
  blankBack(k, w, d, H, STONE); k.on(0, 0); k.box(0, H - 0.1, -d / 2 + 0.6, w - 2, 0.15, d - 8, 0x8f938f); k.box(-5, H, -9, 8, 5, 8, 0xc7c0b2, TILE, { back: true });
  k.on(PI / 4, -2.6, w / 2 - C / 2, d / 2 - C / 2); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 3; k.box(a, H, -1.0, 0.28, 13.6, 0.28, 0x59626a, PLAIN, { back: true }); bar(k, V(a, H, -4.4), V(a, H + 10, -0.9), 0.1, 0x59626a); } for (const f of [3.4, 8, 12.8]) k.box(0, H + f, -1.05, 17.6, 0.18, 0.18, 0x59626a, PLAIN, { back: true }); framed(k, 0, H + 3.4, -0.7, 17.6, 9.9, WIDE(1), { power: 0.12 + 0.6 * night }); return { k, w, d, H, name: 'the house in the fork' };
}
const blankBack = (k, w, d, H, col) => { k.on(-PI / 2, w / 2); k.box(0, 0, -0.42, d, H, 0.42, col, PANEL); k.on(PI, d / 2); k.box(0, 0, -0.42, w, H, 0.42, col, PANEL); };

// ---------------------------------------------------------------- the bricks: laid crosswise in the middle, lengthwise and darker beside the shops, between them on each side a line of pale stone; now and then a red band from line to line
// O: the spot from which the street is measured, D: which way it runs, l, r: where the lines of stone are, metres to the right of it
const BRICKS = (O, D, l, r) => `{ vec2 q0 = p - vec2(${(O.x + 500).toFixed(3)}, ${(O.z + 500).toFixed(3)}), q = vec2(dot(q0, vec2(${(-D.z).toFixed(6)}, ${D.x.toFixed(6)})), dot(q0, vec2(${D.x.toFixed(6)}, ${D.z.toFixed(6)}))); float side_ = max(step(q.x, ${l.toFixed(2)}), step(${r.toFixed(2)}, q.x)), red_ = step(0.915, fract(q.y / 12.6)) * (1.0 - side_);
  vec2 b = (side_ > 0.5 ? q.yx : q.xy) / vec2(0.50, 0.25); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 id = floor(b), f = fract(b), e = min(f, 1.0 - f) * vec2(0.50, 0.25); float h = gH(id); vec3 clay = h < 0.30 ? vec3(1.06, 0.92, 0.86) : h < 0.74 ? vec3(0.98, 0.95, 0.92) : vec3(0.86, 0.82, 0.83), mean = vec3(0.97, 0.91, 0.88);
  clay = mix(mean, clay, 0.30 + 0.70 * fine) * mix(vec3(1.0), vec3(0.86, 0.64, 0.58), red_) * mix(1.0, 0.83, side_); c *= clay * (0.90 + 0.18 * gN(p * 0.55)) * (1.0 + 0.16 * (gN(p * 13.0) - 0.5) * fine); c *= 1.0 - 0.30 * gLine(min(e.x, e.y), 0.018) * fine;
  float d_ = min(abs(q.x - ${l.toFixed(2)}), abs(q.x - ${r.toFixed(2)})), on = 1.0 - smoothstep(0.27, 0.30, d_), j = fract(q.y / 2.1) * 2.1; vec3 stone = vec3(0.70, 0.67, 0.65) * (0.90 + 0.16 * gN(p * 2.1)) * (1.0 - 0.4 * gLine(min(j, 2.1 - j), 0.05) * fine); c = mix(c, stone, on); c *= 1.0 - 0.45 * gLine(abs(d_ - 0.30), 0.05) * fine;
  vec2 g = p * 1.7, gi = floor(g); float gum = 1.0 - smoothstep(0.05, 0.08, length(fract(g) - 0.25 - 0.5 * vec2(gH(gi), gH(gi + 5.0)))); c *= 1.0 - 0.36 * gum * step(0.74, gH(gi + 11.0)) * fine; c *= 1.0 - 0.22 * smoothstep(0.58, 0.82, gN(p * 0.33 + 23.0)); rough = 0.8; }`;

// ================================================================ the street
export function centergai(F, { from, to, left, right, up = () => 0, night = 0, seed = 5 }) {
  const { at, put, RY } = F, houses = [], stand = (b, u, s, ry) => { houses.push({ ...b, u, s, ry, y: up(u, s) }); };
  // on the left from behind the corner house on, on the right from behind the house of glass; the one in the fork stands out into the street
  const LEFT = [() => burgers(-1, night), () => house(-1, night, { sort: CHEMIST, seed: 12, w: 11, n: 4, kind: 'ribbon', col: 0xf3e6b4, side: TALL(6), signs: [[0.6, G0 + 0.5, 3.0, 7.97, SIGN.chemist]] }), () => house(-1, night, { sort: SHOES, seed: 9, w: 17, d: 16, n: 4, kind: 'curtain', col: 0xe3dfd8, sheer: true, dress: lattice, signs: [[0.6, G0 + 1.6, 2.3, 11.5, SIGN.shoes]] }),
    () => house(-1, night, { sort: VINTAGE, seed: 15, w: 10.5, n: 3, kind: 'grid', col: 0x9a5a44, signs: [[0.6, G0 + 0.6, 2.4, 9.6, BANNER(5)]], dress: (k) => k.pic(0, G0 + FH - 0.5, 0.05, 8.2, 1.68, SIGN.bazaar, 0.14 + 0.5 * night) }), () => house(-1, night, { sort: CLAWS, seed: 20, w: 15, n: 4, kind: 'piers', col: 0x4a4684, signs: [[0.6, G0 + 0.6, 2.7, 10.8, BANNER(6)], [6, G0 + 9, 2.7, 7.1, SIGN.hundred]] })];
  const RIGHT = [() => house(1, night, { sort: CAPSULES, seed: 13, w: 14.5, d: 16, n: 7, kind: 'ribbon', col: 0x9c1a24, sheer: true, dress: karaoke(night), signs: [[0.7, G0 + 2.2, 3.3, 14.66, SIGN.singDown]] }), () => noodles(1, night), () => house(1, night, { sort: FRUIT, seed: 18, w: 14, n: 5, kind: 'ribbon', col: 0xf1ede2, dress: (k) => k.pic(-2, G0 + 0.5, 0.45, 8.6, 2.25, SIGN.fruit, 0.14 + 0.6 * night), signs: [[0.6, G0 + 0.9, 2.7, 10.8, SIGN.floors]] })];
  const ends = [from + 20.5, from + 29.4]; for (const [i, f] of LEFT.entries()) { if (ends[0] > to + 8) break; const b = f(); stand(b, ends[0] + b.w / 2, -(left + b.d / 2), -PI / 2); ends[0] += b.w + (i ? 0.3 : LANE); } const lane = from + 34.5 + LANE / 2;
  { const b = house(-1, night, { sort: VINTAGE, seed: 6, w: LANE + 6, n: 2, kind: 'grid', col: 0xc9b9a2, signs: [[3.6, G0 + 0.4, 2.2, 8.8, BANNER(3)]] }); stand(b, lane, -(left + 32 + b.d / 2), -PI / 2); }      // (it closes the lane)
  let corner = max(ends[1] + 14.8, to - 14); for (const [i, f] of RIGHT.entries()) { const w = [14.5, 8, 14][i]; if (ends[1] + w > corner) break; const b = f(); stand(b, ends[1] + b.w / 2, right + b.d / 2, PI / 2); ends[1] += b.w + 0.3; } if (corner < ends[1]) corner = ends[1]; { const b = fork(night); stand(b, corner + b.w / 2, 6.5 + b.d / 2, PI / 2); ends[1] = corner + b.w + 0.3; }

  // ---- what lies and stands between them
  const street = function* (W, { skin, lay, colour, wet, seen = [], many = 1, who = {}, drinks = null }) {
    const r = rng(seed), O = at(0, 0), D = { x: at(1, 0).x - O.x, z: at(1, 0).z - O.z }, l0 = -left + 2.9, r0 = right - 2.9, u0 = from - 4, u1 = to + 76, H = 0.012, free = (u, s, room, o) => { const q = at(u, s); return W.gap(q.x, q.z) >= room && (!o || W.clear(q.x, q.z, { y: up(u, s), ry: RY, ...o })) ? q : null; };
    const bricks = lay(BRICKS(O, D, l0, r0), { colour, wet, name: `bricks of the street ${from} ${to} ${left} ${right}` }); bricks.polygonOffset = true; bricks.polygonOffsetFactor = bricks.polygonOffsetUnits = -1;
    { const g = new THREE.PlaneGeometry(left + right + 12, u1 - u0, 14, 76).rotateX(-PI / 2), p = g.attributes.position, mu = (u0 + u1) / 2, ms = (right - left) / 2; for (let i = 0; i < p.count; i++) p.setY(i, up(p.getZ(i) + mu, ms - p.getX(i))); g.computeVertexNormals(); const o = mesh(g, bricks, 0, 0, 0, false); o.receiveShadow = true; o.name = 'bricks of the street'; put(o, mu, ms, H); const l = mesh(new THREE.PlaneGeometry(28, LANE + 0.6).rotateX(-PI / 2), bricks, 0, 0, 0, false); l.receiveShadow = true; l.name = 'bricks of the lane'; put(l, lane, -left - 6 - 14, H); [0x2f6f8f, 0xd8d8d4, 0x9a2f2a, 0x2a2e34, 0x5f8f4a].forEach((c, i) => put(bicycle(c).clone(), lane - LANE / 2 + 1.95, -left - 3.2 - i * 1.15, H, 0.14 - i * 0.06)); if (drinks) { const o = drinks(); o.scale.setScalar(0.92); put(o, lane + LANE / 2 - 0.75, -left - 2.9, H, PI, { solid: true }); seen.push(o); } }
    { const k = new Skin(); k.dirt = 0.6; k.on(PI, 0); k.box(0, 0, -0.3, left + right, 0.035, 0.6, 0xc9c5be); const o = k.mesh('sill of the street', skin); o.castShadow = false; put(o, u0 + 0.3, (right - left) / 2); } yield;
    // the gate, a step inside the two corners
    const G = from + 1.4, pl = -left + 1.05, pr = right - 1.9, gm = (pl + pr) / 2, arch = gate(pr - pl, night).mesh('the gate', skin); put(arch, G, gm, H, PI, { solid: true }); arch.userData.hangs = 'on its posts'; const cloth = hung(night).mesh('the cloth over the street', skin); cloth.position.set(0, 13.3, 0.1); arch.add(cloth); W.each((b, dt, t) => { cloth.rotation.x = 0.05 + 0.045 * sin(t * 1.1) + 0.02 * sin(t * 2.7 + 1); }); seen.push(arch); yield;
    // lamps on both sides, by turns
    const posts = [0, 1, 2, 3].map((i) => lampPost(i, night).geo()), lights = []; for (let u = G + 11, i = 0; u < to + 40; u += 15.5, i++) for (const e of [-1, 1]) { const s = e < 0 ? -left + 2.4 : right - 2.4; for (const d of [0, 2, -2, 4, -4, 6]) { const v = u + d + (e > 0 ? 6 : 0), q = free(v, s, 2.2, { hw: 0.5, H: 12.4 }); if (!q || lights.some((p) => hypot(p[0] - q.x, p[1] - q.z) < 8)) continue; const o = mesh(posts[(i + (e > 0 ? 2 : 0)) % 4], skin); o.name = 'lamp of the street'; put(o, v, s, up(v, s) + H, 0, { solid: [1, 1] }); lights.push([q.x, q.z]); if (hypot(v - G, s) < 70) seen.push(o); if (night) W.lamp(q.x, q.z, { colour: 0xffe2bc, reach: 12, k: 1.3, on: true }); break; } } yield;
    // the people: as many as there is room for, over the whole width where no line goes; two of three go the way we go; some stand before the shops
    const L = [], stay = [], crowdIn = (list, u, s, ry, walks) => { const q = free(u, s, 2.1, { hw: 0.6, H: 3.6 }); if (!q || [...L, ...stay].some((p) => hypot(p[0] - q.x, p[1] - q.z) < 1.25) || lights.some((p) => hypot(p[0] - q.x, p[1] - q.z) < 1.3)) return; list.push([q.x, q.z, RY + ry, walks, 0, undefined, up(u, s) + H]); };
    for (let i = 0; i < 400 && stay.length < 26 * many; i++) { const e = r() < 0.5 ? -1 : 1, u = lerp(from + (e < 0 ? 1 : 28), to - 14, r()); crowdIn(stay, u, e < 0 ? -left + 2.5 + r() * 0.5 : right - 2.5 - r() * 0.5, (e < 0 ? -PI / 2 : PI / 2) + (r() - 0.5) * 0.8, 0); }
    for (const [a, b, n] of [[from + 1, from + 42, 80], [from + 42, to + 22, 215]]) for (let i = 0, had = L.length; i < n * 14 && L.length - had < n * many; i++) { const u = lerp(a, b, r()), s = lerp(-left + 2.6, right - 2.6, r()); crowdIn(L, u, s, (r() < 0.66 ? 0 : PI) + (r() - 0.5) * 0.14, 0.85); }      // (thickest where nobody comes near the lens any more: there each of them costs little)
    crowd(W, L, { seed: seed + 1, y: H, wear: night ? 'office' : 'town', pairs: 0.4, ...who }); crowd(W, stay, { seed: seed + 2, y: H, wear: 'town', do: ['stand', 'talk', 'phone', 'point'], ...who });
    return { gate: G, lights, people: L.length + stay.length };
  };
  return { houses, ends, street };
}
