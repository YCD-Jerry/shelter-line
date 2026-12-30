// The last picture of the song, late in the evening. Left of the line his street after the rain, right of it her garden: two houses,
// one lit window in each. One comet goes over both. Over his house it is whole, and he never sees it otherwise; past the middle, where
// it is her sky, it comes apart (Jerry, 26 Dec: it splits for one of the two only, for they do not live in the same time).
//   yield* lastsky(W, b0, b1)
// Everything stands where it stands: once the last tap is over the camera halts before the two houses (level.js `still`), and the
// line runs on between them, away from us. (They went along with the camera before, and poles and walls passed through their rooms.)
import * as THREE from 'three';
import { Kit, glow, craft, box, lathe, rod, mesh, once, canvasTex, rng, held, clamp, WOOD, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { Faces, wall, slope, skirt, ridge, band, wallMat, roofMat, homestead, PLAIN } from 'places/homes.js';
import { groundMat } from 'engine/ground.js';
import { SKY } from 'engine/skies.js';
import { mitsuha, taki } from 'places/duo.js';
import { corners, ring, smooth, grass, wave, PI } from 'places/land.js';
import { motes } from 'places/air.js';
import { hedge } from 'places/hedge.js';
import { matsu, farConifer } from 'places/conifers.js';
import { oldLantern, dryWall } from 'places/drystone.js';
import { makeUtilityPole, makeHouse, makeVendingMachine } from 'models/street.js';
import { farBroad } from 'models/broad.js';
import { posAt } from 'engine/path.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { way } from 'places/way.js';
import { stage } from './stage.js';
import { comet } from 'places/comet.js';
import { damp, inTheWet } from 'places/damp.js';
import { HALT, LENS } from './level.js';

// where the houses stand in the picture of the halted camera: across it, how many metres into it, how far turned to the lane
const WIDE = [[0.17, 32, 0.46], [0.85, 33, -0.46]], TALL = [[-0.02, 44, 0.62], [1.04, 46, -0.62]], LAMPS = [50, 70, 92, 118], LIGHTS = [45, 58, 73, 90, 110];
// the comet's way over both skies: where its head stands at first and at the end, and where the piece has come to by then: radians right of the gap between the houses, and up. It is whole as long as it is over his house; past the middle it comes apart
const SPLIT = 420.5, PATHS = { wide: [[-0.62, 0.36], [0.13, 0.60], [0.23, 0.33]], tall: [[-0.34, 0.50], [0.06, 0.80], [0.12, 0.52]] };
const BIG = 1.8, frame = (a, e) => `vec2 d = p - 500.0 - vec2(${a[0].toFixed(2)}, ${a[1].toFixed(2)}); vec2 e = vec2(${e[0].toFixed(5)}, ${e[1].toFixed(5)}); float u = dot(d, e), s = dot(d, vec2(-e.y, e.x));`;
// ---- the lane: asphalt as far as the middle, from there on raked gravel with grass at its edge
const GLOW = ['16.0', '-7.0', '15.0', '9.0'];      // where it falls, in metres along the lane from the last tap and across it: his, hers
const LANE = (a, e, lamps) => `{ ${frame(a, e)} float g = gN(p * 5.0) * 0.5 + gN(p * 19.0) * 0.5; vec3 road = vec3(0.30, 0.33, 0.42) * (0.82 + 0.30 * g) * (0.9 + 0.2 * gN(p * 0.25)); float white = smoothstep(0.13, 0.09, abs(s + 7.4)) * step(0.25, gN(p * 3.0) + 0.1); road = mix(road, vec3(0.80, 0.82, 0.86), white * 0.8); float patch_ = step(0.80, gN(floor(vec2(u * 0.14, s * 0.22)) + 3.0)); road *= 1.0 - 0.16 * patch_;
  float rake = sin(s * 9.0 + 0.8 * sin(u * 0.35)); vec3 sand = vec3(0.46, 0.47, 0.50) * (0.86 + 0.10 * rake * fine + 0.20 * (gN(p * 23.0) - 0.5)); float turf = smoothstep(6.0, 6.7, s + 1.2 * (gN(p * 0.9) - 0.5)); sand = mix(sand, vec3(0.20, 0.32, 0.22) * (0.7 + 0.7 * gN(p * 7.0)), turf);
  c = s < 0.0 ? road : sand; float kerb = smoothstep(0.24, 0.20, abs(s)); c = mix(c, vec3(0.60, 0.62, 0.66) * (0.9 + 0.2 * step(0.04, abs(fract(u / 1.8) - 0.5) - 0.0)), kerb); rough = s < 0.0 ? 0.62 : 0.95;
  { vec2 a = (vec2(u, s) - vec2(${GLOW[0]}, ${GLOW[1]})) / vec2(9.0, 7.5), b = (vec2(u, s) - vec2(${GLOW[2]}, ${GLOW[3]})) / vec2(10.0, 11.0); float w = exp(-dot(a, a)) * 0.35 + exp(-dot(b, b)) * 0.7; c = mix(c, c * vec3(2.1, 1.18, 0.46), min(1.0, w)) * (1.0 + 1.5 * w);
  w = 0.0; float g2 = 0.0; ${lamps.map(([q, side]) => `{ vec2 a = (vec2(u, s) - vec2(${q.toFixed(1)}, ${side < 0 ? '-6.6' : '7.6'})) / vec2(${side < 0 ? '7.0, 5.5' : '5.0, 4.2'}); ${side < 0 ? 'w' : 'g2'} += exp(-dot(a, a)); }`).join(' ')} c *= 1.0 + w * vec3(1.5, 1.35, 1.0) + g2 * vec3(2.2, 1.1, 0.35); } }`;      // (the light of the windows, where it falls on the ground)

// ---- the lit panes. One picture each: his curtains, her paper doors
const PANES = {
  his: () => canvasTex(512, 512, (g, w) => { const l = g.createLinearGradient(0, 0, 0, w); l.addColorStop(0, '#fff3b8'); l.addColorStop(0.5, '#ffe28a'); l.addColorStop(1, '#e8b45a'); g.fillStyle = l; g.fillRect(0, 0, w, w); for (let i = 0; i < 22; i++) { const x = i * w / 22, q = g.createLinearGradient(x, 0, x + w / 22, 0); q.addColorStop(0, 'rgba(150,96,30,.42)'); q.addColorStop(0.45, 'rgba(255,246,200,.35)'); q.addColorStop(1, 'rgba(150,96,30,.30)'); g.fillStyle = q; g.fillRect(x, 0, w / 22 + 1, w); } g.fillStyle = 'rgba(110,64,20,.35)'; g.fillRect(0, 0, w, 16); g.fillStyle = '#28303a'; for (const x of [0, w / 2 - 9, w - 14]) g.fillRect(x, 0, 18, w); g.fillRect(0, 0, w, 12); g.fillRect(0, w - 14, w, 14); }),
  hers: () => canvasTex(1024, 512, (g, w, h) => { for (let b = 0; b < 4; b++) { const x = b * 256, q = g.createRadialGradient(x + 128 + (1.5 - b) * 40, 210, 20, x + 128, 230, 330); q.addColorStop(0, '#fff0c4'); q.addColorStop(0.5, '#ffd48c'); q.addColorStop(1, '#d08a48'); g.fillStyle = q; g.fillRect(x, 0, 256, 512); g.fillStyle = 'rgba(92,52,24,.88)'; for (let i = 1; i < 5; i++) g.fillRect(x + i * 51 - 2, 0, 5, 420); for (let j = 1; j < 7; j++) g.fillRect(x, j * 60, 256, 5); g.fillStyle = '#4a2c1a'; g.fillRect(x, 420, 256, 92); g.fillStyle = '#6a4226'; g.fillRect(x + 16, 434, 224, 64); g.fillStyle = '#3a2216'; g.fillRect(x, 0, 14, 512); g.fillRect(x + 242, 0, 14, 512); g.fillRect(x, 0, 256, 12); } }),
};
const paneMat = (who, k, mood = '') => once('lastsky pane ' + who + mood, () => { const t = once('lastsky light ' + who, PANES[who]); return new THREE.MeshStandardMaterial({ color: 0x30261c, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: 0.7 }); });
const PATCH = [...PLAIN, ...PLAIN];      // (no pattern: a plain spot in the picture of the walls)
const parts = (F, R, tint) => { const o = new THREE.Group(); for (const [f, m, n] of [[F, wallMat(), 'walls'], [R, roofMat('tile'), 'roof']]) { const q = mesh(f.geo(), m, 0, 0, 0, true); q.name = n; q.receiveShadow = true; o.add(q); } return o; };

// his: grey rendering, a panel of dark tiles, a roof of blue glazed ones with a dish on it; upstairs a glass door with the curtain drawn
// and a narrow balcony. In metres, front to +z
function his() {
  const o = new THREE.Group(), F = new Faces(), R = new Faces(), W = 10.4, D = 7.6, X = W / 2, Z = D / 2, H = 5.75, G = 0x9aa3b2, T = 0x46557a, DK = 0x3a4252, up = 3.0, LOW = 0xb09c86;
  for (const q of [[-X, Z, X, Z], [X, Z, X, -Z], [X, -Z, -X, -Z], [-X, -Z, -X, Z]]) { wall(F, ...q, -1, 0.42, 'stone', 0x8f949c); wall(F, ...q, 0.42, up - 0.1, 'plaster', LOW, { hi: 0.78 }); wall(F, ...q, up - 0.1, H, 'laps', 0xd6d8da, { hi: 0.72 }); }
  // the tiled strip on the right, tile by tile
  for (let i = 0; i < 9; i++) for (let j = 0; j < 38; j++) F.box(2.62 + (i + (j % 2 && i < 8 ? 0.5 : 0)) * 0.285, 0.1 + j * 0.145, Z + 0.02, 0.270, 0.130, 0.05, [0x8a6858, 0x82604f, 0x906e5e, 0x866454][(i * 7 + j * 3) % 4], { back: false, under: true });
  F.box(2.48, -1, Z + 0.03, 0.07, H + 1, 0.12, 0x6a7384); F.box(0, up - 0.24, Z + 0.02, W + 0.1, 0.16, 0.14, 0x78818f, { under: true });
  // the balcony: slab, bars, rail; the door behind it; a blind box over it
  const bx = -0.9, bw = 5.4, bd = 1.35; F.box(bx, up - 0.2, Z + bd / 2, bw, 0.2, bd, 0x858e9c, { under: true, lo: 0.6 }); for (let i = 0; i <= 30; i++) F.box(bx - bw / 2 + 0.05 + i * (bw - 0.1) / 30, up, Z + bd - 0.06, 0.035, 0.96, 0.035, 0x59626f, { top: false }); F.box(bx, up + 0.95, Z + bd - 0.06, bw, 0.07, 0.09, 0x8d96a4, { under: true }); F.box(bx, up + 0.08, Z + bd - 0.06, bw, 0.05, 0.05, 0x59626f); for (const s of [-1, 1]) { F.box(bx + s * (bw / 2 - 0.03), up + 0.95, Z + bd / 2, 0.07, 0.07, bd, 0x8d96a4, { under: true }); for (let i = 0; i < 7; i++) F.box(bx + s * (bw / 2 - 0.03), up, Z + 0.1 + i * 0.18, 0.035, 0.96, 0.035, 0x59626f, { top: false }); }
  F.box(bx, up + 2.2, Z + 0.12, 3.5, 0.34, 0.26, 0x5a6472, { under: true }); for (const s of [-1, 1]) F.box(bx + s * 1.72, up, Z + 0.05, 0.12, 2.24, 0.14, 0x3a4350);
  const glass = (x, y, w, h, n) => { F.box(x, y - 0.07, Z + 0.10, w + 0.24, 0.07, 0.2, 0xb8bec6, { under: true }); F.box(x, y, Z + 0.05, w + 0.12, h + 0.06, 0.10, 0xc4cad2, { under: true }); for (let i = 0; i < n; i++) { const c = x - w / 2 + (i + 0.5) * w / n; F.box(c, y + 0.05, Z + 0.09, w / n - 0.07, h - 0.05, 0.05, i % 2 ? 0x33476a : 0x3b5078); F.box(c - w / n * 0.2, y + 0.05, Z + 0.093, w / n * 0.16, h - 0.05, 0.05, 0x5f7aa4); } };
  glass(-4.2, up + 1.02, 0.86, 0.92, 2); F.box(-2.9, up + 0.02, Z + 0.62, 0.82, 0.62, 0.34, 0xb4bcc6); F.box(-2.98, up + 0.10, Z + 0.80, 0.46, 0.46, 0.02, 0x5a626e);      // a small window, the machine that cools the room
  for (const x of [-X + 0.12, X - 0.12]) F.box(x, -1, Z + 0.10, 0.10, H + 1, 0.10, 0x6e7684); glass(-3.3, 0.95, 1.9, 1.2, 2); for (let i = 0; i <= 9; i++) F.box(-4.3 + i * 2.0 / 9, 0.86, Z + 0.26, 0.03, 1.4, 0.03, 0x8d96a4, { top: false }); for (const y of [0.9, 2.18]) F.box(-3.3, y, Z + 0.26, 2.1, 0.04, 0.05, 0x8d96a4, { under: true });
  // the front door under its little roof, a step before it, the letter box, the meter
  F.box(0.95, -0.02, Z + 0.10, 1.5, 2.42, 0.16, 0x8c6a4a, { under: true }); F.box(0.62, 0.06, Z + 0.15, 0.78, 2.22, 0.12, 0x5e4330); for (let i = 0; i < 4; i++) F.box(0.62, 0.34 + i * 0.5, Z + 0.17, 0.60, 0.03, 0.12, 0x3c2a1e); F.box(0.93, 1.0, Z + 0.24, 0.045, 0.42, 0.05, 0xd8dce0);
  F.box(0.95, -0.35, Z + 0.75, 2.3, 0.33, 1.4, 0x9ea2a8, { lo: 0.7 }); F.box(0.95, 2.50, Z + 0.62, 2.3, 0.14, 1.24, 0x59626f, { under: true, lo: 0.7 }); F.box(2.05, 0.95, Z + 0.10, 0.30, 0.42, 0.18, 0xc4483c, { under: true }); F.box(-1.65, 1.35, Z + 0.09, 0.34, 0.5, 0.18, 0xc9cdd2, { under: true }); F.box(-1.65, 1.5, Z + 0.19, 0.2, 0.2, 0.02, 0x39424e);
  // the roof
  const p = 0.56, ov = 0.75, e = H - 0.02, ry = e + (Z + ov) * p; slope(R, F, { x0: -X - 0.55, x1: X + 0.55, ridge: [ry, 0], eave: [e, Z + ov], col: T, sag: 0.03, under: 0x4a505c }); slope(R, F, { x0: -X - 0.55, x1: X + 0.55, ridge: [ry, 0], eave: [e, -Z - ov], col: T, sag: 0.03, fine: false }); ridge(R, -X - 0.6, X + 0.6, ry - 0.05, 0, T); F.box(0, e - 0.16, Z + ov + 0.05, W + 1.1, 0.15, 0.14, 0x7a8494, { under: true });      // (the gutter)
  for (const s of [-1, 1]) { const b = band('plaster', 6), P = s > 0 ? [[X, H, Z], [X, H, -Z], [X, ry - 0.2, 0]] : [[-X, H, -Z], [-X, H, Z], [-X, ry - 0.2, 0]]; F.tri(...P, G, [[b[0], b[1]], [b[2], b[1]], [(b[0] + b[2]) / 2, b[3]]]); }
  o.add(parts(F, R)); const w = mesh(new THREE.PlaneGeometry(3.3, 2.2), paneMat('his', 1.15), bx, up + 1.1, Z + 0.07, false); w.name = 'his window'; o.add(w);
  { const d = mesh(new THREE.PlaneGeometry(0.42, 2.1), paneMat('his', 1.15), 1.40, 1.17, Z + 0.19, false); d.name = 'his front door'; o.add(d); }
  const k = new Kit(3); { const Y = up + 1.98, z = Z + 1.0; rod(k, [-3.3, Y, z], [-1.95, Y, z], 0.018, 0xc8ced6, METAL); for (const x of [-3.3, -1.95]) rod(k, [x, up + 0.9, z], [x, Y, z], 0.018, 0x9aa2ac, METAL); [[-3.02, 0.44, 0.62, 0xf2f3f2], [-2.52, 0.38, 0.72, 0x7fa6cc], [-2.12, 0.26, 0.5, 0xe8c9b4]].forEach(([x, w, h, c], i) => k.add(box(w, h, 0.03, 0.01), c, FLAT, x, Y - h / 2 - 0.03, z, { rx: 0.05 * (i - 1) })); }      // (his washing)
  [[2.35, 0.26, 0.42, 0x8a5a3c], [2.75, 0.2, 0.3, 0xa9adb4], [3.1, 0.23, 0.36, 0x6f4a34], [-0.55, 0.2, 0.32, 0x8a5a3c]].forEach(([x, r, h, c], i) => { k.add(lathe([[0, 0], [r * 0.72, 0], [r, h], [r * 1.08, h], [r * 0.9, h - 0.03], [0, h - 0.05]], 14), c, FLAT, x, 0, Z + 0.5); for (let j = 0; j < 9; j++) { const a = j * 2.4 + i, e = r * (0.35 + 0.11 * j); k.add(new THREE.SphereGeometry(0.13, 7, 5), [0x4f7a4a, 0x5e8a50, 0x46704a][j % 3], FLAT, x + Math.cos(a) * e * 0.8, h + 0.14 + 0.05 * (j % 4) + 0.03 * j, Z + 0.5 + Math.sin(a) * e * 0.8, { sx: 1.2, sy: 0.8, sz: 1.2, ry: a }); } });
  const dy = e + (ov + 1.5) * p + 0.1, dz = Z - 1.5; rod(k, [-1.6, dy - 0.1, dz], [-1.6, dy + 1.0, dz], 0.035, 0x9aa2ac, METAL); k.at(-1.6, dy + 1.05, dz + 0.1, { ry: 0.7, rx: 1.0 }, () => { k.add(lathe([[0, 0], [0.3, 0.03], [0.5, 0.11], [0.58, 0.17], [0.56, 0.18], [0.3, 0.05], [0, 0.02]], 28), 0xdfe4ea, GLAZE); rod(k, [0, 0.0, 0.5], [0, 0.55, 0.1], 0.02, 0xb0b8c0, METAL); k.add(box(0.12, 0.12, 0.2, 0.02), 0x8a929c, GLAZE, 0, 0.55, 0.08); });
  rod(k, [3.4, ry - 0.3, 0], [3.4, ry + 2.6, 0], 0.03, 0x8a929c, METAL); for (let i = 0; i < 7; i++) rod(k, [3.4 - 0.62 + i * 0.03, ry + 1.5 + i * 0.16, 0], [3.4 + 0.62 - i * 0.03, ry + 1.5 + i * 0.16, 0], 0.014, 0x9aa2ac, METAL); o.add(craft(k.geo(0.02)));
  o.userData = { at: [bx + 1.0, up, Z + 0.78] }; return o;
}
// hers: the gable to the front over a hipped skirt, rafters under the deep eaves, all of the upper floor paper doors with the light behind
// them, a gallery with a wooden rail along it
function hers() {
  const o = new THREE.Group(), F = new Faces(), R = new Faces(), W = 11.8, D = 9, X = W / 2, Z = D / 2, up = 3.0, H = 5.7, WD = 0x6a4836, DW = 0x4c3428, CR = 0xd8ccb4, T = 0x5a6680;
  for (const q of [[-X, Z, X, Z], [X, Z, X, -Z], [X, -Z, -X, -Z], [-X, -Z, -X, Z]]) { wall(F, ...q, -1, 0.3, 'stone', 0x9a9690); wall(F, ...q, 0.3, up - 0.3, 'boards', WD, { hi: 0.6 }); wall(F, ...q, up - 0.3, H + 0.3, 'plaster', CR, { hi: 0.55 }); }
  wall(F, -X + 0.6, Z + 0.06, -0.4, Z + 0.06, 0.5, 2.3, 'lattice', 0xcab8a0); for (let i = 0; i <= 6; i++) { const x = -X + i * W / 6; F.box(x, -0.2, Z + 0.05, 0.17, H + 0.4, 0.17, DW); }
  // the gallery
  const gd = 1.25; F.box(0, up - 0.16, Z + gd / 2, W + 0.3, 0.16, gd, 0x8a6446, { under: true, lo: 0.6 }); F.box(0, up - 0.34, Z + gd - 0.1, W + 0.3, 0.2, 0.12, DW, { under: true }); for (let i = 0; i <= 12; i++) { const x = -X + i * W / 12, z = Z + gd - 0.09; if (i % 2 === 0) { F.box(x, up - 0.1, z, 0.12, 1.12, 0.12, WD); F.box(x, up + 1.0, z, 0.18, 0.06, 0.18, WD, { under: true }); if (i % 4 === 0) F.box(x, -0.4, z, 0.16, up + 0.2, 0.16, DW); } } for (const y of [0.88, 0.62, 0.12]) F.box(0, up + y, Z + gd - 0.09, W + 0.2, y > 0.8 ? 0.09 : 0.06, y > 0.8 ? 0.11 : 0.06, WD, { under: true });
  for (let i = 0; i < 12; i++) { const x = -X + (i + 0.5) * W / 12, z = Z + gd - 0.09, h = 0.46, w = W / 12 * 0.42; for (const s of [-1, 1]) { const a = [x - s * w, up + 0.16], b = [x + s * w, up + 0.62], n = 0.03; F.quad([a[0], a[1] - n, z + 0.02 * s], [b[0], b[1] - n, z + 0.02 * s], [b[0], b[1] + n, z + 0.02 * s], [a[0], a[1] + n, z + 0.02 * s], WD); F.quad([b[0], b[1] - n, z + 0.02 * s], [a[0], a[1] - n, z + 0.02 * s], [a[0], a[1] + n, z + 0.02 * s], [b[0], b[1] + n, z + 0.02 * s], WD); } }
  F.box(0, up + 2.12, Z + 0.10, W, 0.16, 0.2, DW, { under: true });
  // the room beside the entrance is lit too, softly, behind its bars; and the entrance has its step and its two jars
  for (let i = 0; i <= 26; i++) F.box(-X + 0.7 + i * 0.19, 0.5, Z + 0.12, 0.05, 1.86, 0.05, DW, { top: false }); for (const y of [0.46, 1.36, 2.34]) F.box(-X + 0.7 + 2.47, y, Z + 0.13, 5.1, 0.09, 0.09, DW, { under: true }); F.box(2.95, -0.35, Z + 0.75, 3.4, 0.35, 1.0, 0x8d9096, { lo: 0.7 });
  // the roof: a skirt all round, the gable on it, its ridge toward us
  const y0 = H + 0.05, w0 = W + 3.4, d0 = D + 3.6, y1 = y0 + 1.75, w1 = W - 3.0, d1 = D - 0.4, ry = y1 + w1 / 2 * 0.66; skirt(R, F, { w0, d0, y0, w1, d1, y1, col: T, cap: T, under: 0x5c4030 });
  { const M = new THREE.Matrix4().makeRotationY(-PI / 2); R.M = F.M = M; for (const s of [1, -1]) slope(R, F, { x0: -d1 / 2 - 0.35, x1: d1 / 2 + 0.75, ridge: [ry, 0], eave: [y1 - 0.12, s * (w1 / 2 + 0.25)], col: T, sag: 0.22, under: 0x5c4030 }); ridge(R, -d1 / 2 - 0.4, d1 / 2 + 0.85, ry - 0.05, 0, T, { h: 0.24, w: 0.2 }); R.M = F.M = null; }
  { const z = d1 / 2, y = y1 - 0.1, b = band('plaster', 6), t = ry - 0.35; F.tri([-w1 / 2, y, z], [w1 / 2, y, z], [0, t, z], CR, [[b[0], b[1]], [b[2], b[1]], [(b[0] + b[2]) / 2, b[3]]]); F.box(0, y + 0.1, z + 0.09, 0.22, t - y - 0.4, 0.16, DW); for (const q of [0.18, 0.44, 0.68]) F.box(0, y + (t - y) * q, z + 0.08, w1 * (1 - q) * 0.86, 0.17, 0.14, DW, { under: true }); for (const s of [-1, 1]) for (const q of [0.24, 0.5]) F.box(s * w1 * q * 0.62, y + 0.1, z + 0.07, 0.15, (t - y) * (1 - q * 1.25) * 0.8, 0.1, DW);
    // the boards along the edges of the gable, and the carved piece that hangs under its point
    for (const s of [-1, 1]) { const N = 8, Q = (i, e) => { const k = i / N, x = s * (w1 / 2 + 0.35) * k, yy = ry - 0.12 - (ry - y1 + 0.05) * k - 0.22 * 4 * k * (1 - k) * (0.55 + 0.45 * k); return [x, yy - e, d1 / 2 + 0.74]; }; for (let i = 0; i < N; i++) s > 0 ? F.quad(Q(i, 0.36), Q(i + 1, 0.36), Q(i + 1, 0.04), Q(i, 0.04), 0x5c4032) : F.quad(Q(i + 1, 0.36), Q(i, 0.36), Q(i, 0.04), Q(i + 1, 0.04), 0x5c4032); } }
  { const q = w0 / 2 - 0.12, n = Math.round(w0 / 0.42); for (let i = 0; i <= n; i++) { const x = -q + i * 2 * q / n, z1 = d0 / 2 - 0.1, z0 = Z, a = 0.05, ya = y0 - 0.20, yb = y0 + (d0 / 2 - Z) * 0.44 - 0.2; F.quad([x - a, ya - 0.11, z1], [x + a, ya - 0.11, z1], [x + a, ya, z1], [x - a, ya, z1], 0x8a6a4e); F.quad([x - a, yb - 0.11, z0], [x + a, yb - 0.11, z0], [x + a, ya - 0.11, z1], [x - a, ya - 0.11, z1], 0x7a5a42); for (const s of [-1, 1]) { const c = [[x + s * a, ya - 0.11, z1], [x + s * a, yb - 0.11, z0], [x + s * a, yb, z0], [x + s * a, ya, z1]]; F.quad(...(s > 0 ? c : [c[1], c[0], c[3], c[2]]), 0x6a4c38); } } }
  o.add(parts(F, R)); for (let i = 0; i < 6; i++) { const g = new THREE.PlaneGeometry(W / 6 - 0.18, 2.06), u = g.attributes.uv, a = (i % 2) * 0.5; for (let j = 0; j < 4; j++) u.setX(j, a + u.getX(j) * 0.5); const w = mesh(g, paneMat('hers', 1.05), -X + (i + 0.5) * W / 6, up + 1.06, Z + 0.05, false); w.name = 'her paper doors'; o.add(w); }
  for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(1.62, 1.8), u = g.attributes.uv; for (let j = 0; j < 4; j++) { u.setX(j, (i % 2) * 0.5 + u.getX(j) * 0.5); u.setY(j, 0.2 + u.getY(j) * 0.8); } const w = mesh(g, i === 1 ? paneMat('hers', 0.62, 'low') : paneMat('hers', 0.34, 'dim'), -X + 1.55 + i * 1.64, 1.42, Z + 0.085, false); w.name = 'her room below'; o.add(w); }
  const k = new Kit(3); k.add(lathe([[0, -0.75], [0.10, -0.62], [0.26, -0.42], [0.30, -0.22], [0.16, -0.04], [0, 0]], 12), 0x9a7860, WOOD, 0, ry - 0.62, d1 / 2 + 0.80, { sz: 0.6 }); o.add(craft(k.geo(0.02)));
  o.userData = { at: [-1.35, up, Z + 0.72] }; return o;
}

// ---- how far the two of them live from each other: behind him the towers, behind her the hills. Painted, both on their half
const FAR = {
  // (three depths of it, the farther the more of the haze it takes; towards its ends it sinks to roofs and is gone before the hills begin)
  city: () => canvasTex(2048, 512, (g, w, h) => { const r = rng(12), low = (x) => smooth(Math.min(x, w - x) / 330); g.clearRect(0, 0, w, h);
    const T = (x, top, a, far, mid, near, lit) => { const k = low(x + a / 2); top = h - (h - top) * (0.10 + 0.90 * k); const l = g.createLinearGradient(0, top, 0, h); l.addColorStop(0, near); l.addColorStop(1, mid); g.fillStyle = l; g.fillRect(x, top, a, h - top); g.fillStyle = far; g.fillRect(x + a * 0.70, top, a * 0.30, h - top);      // (one side of it stands in the light of the town)
      if (!lit) return; const warm = r() < 0.6; for (let y = top + 7, floor = 0; y < h - 5; y += 5, floor++) { const full = r() < 0.16; for (let q = x + 3; q < x + a - 4; q += 4) { if (Math.abs(q - x - a * 0.70) < 2.5 || r() > (full ? 0.86 : lit)) continue; g.globalAlpha = 0.45 + 0.55 * r(); g.fillStyle = (r() < 0.8) === warm ? '#ffdca0' : '#d4e6ff'; g.fillRect(q, y, 2.2, 2.6); } } g.globalAlpha = 1; };
    for (let i = 0; i < 90; i++) { const a = 26 + r() * 54; T(r() * (w - a), 250 + r() * 170, a, '#7a5c96', '#8a6090', '#5d4f8a', 0.05); }
    for (const [x, t, a] of [[150, 130, 70], [262, 190, 56], [420, 84, 46], [474, 96, 46], [640, 210, 84], [820, 160, 62], [905, 236, 50], [990, 240, 72], [1090, 190, 44], [1180, 120, 66], [1330, 200, 58], [1420, 236, 46], [1480, 150, 72], [1590, 70, 50], [1660, 176, 58], [1750, 120, 44], [1812, 40, 52], [1880, 130, 46], [1936, 210, 40]]) { T(x, t, a, '#4b4380', '#5a4680', '#322f62', 0.20); if (a > 60) T(x + a * 0.2, t - 12, a * 0.45, '#4b4380', '#463e78', '#322f62', 0); }
    for (let i = 0; i < 110; i++) { const a = 18 + r() * 52; T(r() * (w - a), 330 + r() * 120, a, '#37336a', '#3c3468', ['#2b2a56', '#25244c', '#302c5c'][i % 3], 0.24); } for (let i = 0; i < 90; i++) { const a = 26 + r() * 60; T(r() * (w - a), 436 + r() * 44, a, '#25244c', '#24224a', '#1d1d40', 0.30); }
    for (const [x, t] of [[185, 128], [444, 82], [1213, 118], [851, 158], [1615, 68], [1838, 38], [1903, 130]]) { const y = h - (h - t) * (0.10 + 0.90 * low(x)), q = g.createRadialGradient(x, y, 0, x, y, 9); q.addColorStop(0, 'rgba(255,130,120,1)'); q.addColorStop(0.3, 'rgba(255,60,60,.8)'); q.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = q; g.fillRect(x - 9, y - 9, 18, 18); }
    { const l = g.createLinearGradient(0, h * 0.72, 0, h); l.addColorStop(0, 'rgba(206,120,150,0)'); l.addColorStop(1, 'rgba(206,120,150,.38)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = l; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } }),
  // (at its ends the range runs out into the plain: there it meets the town)
  hills: () => canvasTex(2048, 512, (g, w, h) => { const r = rng(5); g.clearRect(0, 0, w, h); for (const [y, a, f, p, c, tree] of [[190, 90, 0.0032, 1, '#2c3f66', 0], [270, 70, 0.0046, 4, '#22335a', 3], [370, 50, 0.0062, 2, '#182748', 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) { const low = 1 - smooth(Math.min(x, w - x) / 620), e = y + (h + 40 - y) * low * low - a * (0.6 * Math.sin(x * f + p) + 0.4 * Math.sin(x * f * 2.7 + p * 3)) - tree * (0.4 + r()) * (Math.floor(x / 4) % 2 ? 1.6 : 0.2); g.lineTo(x, e); } g.lineTo(w, h); g.fill(); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,214,140,.9)'; g.fillRect(640 + r() * 760, 430 + r() * 50, 5, 4); } }),
};
const CLIPV = '#include <clipping_planes_pars_vertex>', CLIPF = '#include <clipping_planes_pars_fragment>';
// what differs between the two skies, on one sheet far behind everything and laid over the sky of the hour with its comet (places/comet.js):
// over his town a warm haze that drowns the small stars, over her hills the clear dark with all of them. No edge between the two: the comet goes across both
const ON = '411.0, 421.0';      // (the beats in which they come out)
const heaven = (uB, uIn) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uB, uIn, t: SKY.t },
  vertexShader: `${CLIPV}\nvarying vec2 q; void main() { q = position.xy / 330.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}`,
  fragmentShader: `${CLIPF}\nvarying vec2 q; uniform float uB, uIn, t;
  float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fb(vec2 p) { return n(p) * 0.5 + n(p * 2.1 + 7.0) * 0.27 + n(p * 4.3 + 3.0) * 0.15 + n(p * 9.0) * 0.08; }
  // one layer of stars: a cell holds one, it comes at a beat of its own. Few are bright, only those have a glow, and it ends before
  // the cell does. What belongs to a star is asked of its cell, never of the single dot
  vec3 stars(vec2 off, float cell, float much, float first, float last, float big) {
    vec2 g = (q + off) * cell, i = floor(g), f = fract(g) - 0.5; float a = h(i + 0.5); if (a > much) return vec3(0.0);
    float b = h(i + 17.3), c = h(i + 41.7), m = h(i + 71.0); m *= m; m *= m; vec2 o = (vec2(b, c) - 0.5) * 0.64 * (1.0 - 0.6 * m); float s = max(big * (0.60 + 1.2 * m) * cell, fwidth(g.y) * 0.66), l = length(f - o), r = l / s, e = 0.5 - max(abs(o.x), abs(o.y)), w = max(0.0, 1.0 - l * l / (e * e));
    float k = uB - mix(first, last, h(i + 93.0)), on = smoothstep(0.0, 0.35, k) * (1.0 + 2.2 * exp(-max(k, 0.0) * 1.6)); return mix(vec3(0.72, 0.85, 1.0), vec3(1.0, 0.82, 0.62), smoothstep(0.45, 0.95, h(i + 11.3))) * (on * w * w * (exp(-1.4 * r * r) + 0.06 * m * exp(-0.45 * r)) * (0.20 + 1.6 * m) * (0.82 + 0.18 * sin(t * (1.0 + 2.4 * b) + 40.0 * c))); }
  void main() {\n#include <clipping_planes_fragment>\n
    float up = q.y, his = smoothstep(0.20, -0.45, q.x);
    float c = fb(vec2(q.x * 1.6 + t * 0.004, up * 7.0) + 2.4 * n(q * 1.7)); c = smoothstep(0.46, 0.74, c) * smoothstep(0.02, 0.16, up) * smoothstep(0.75, 0.25, up);      // (thin streaks of cloud over the town, lit from below)
    vec3 haze = vec3(0.50, 0.20, 0.36) * exp(-max(up, 0.0) * 6.0) + vec3(0.10, 0.07, 0.20) * exp(-max(up, 0.0) * 2.2) + vec3(0.30, 0.16, 0.34) * c * 0.55; float a = his * (0.55 * exp(-max(up, 0.0) * 5.0) + 0.35 * c);
    vec3 S = stars(vec2(0.0), 17.0, 0.30, ${ON}, 0.0026) * 1.3 + (stars(vec2(3.1), 41.0, 0.24, ${ON}, 0.0017) + stars(vec2(7.7), 96.0, 0.16, ${ON}, 0.0011) * 0.8) * (1.0 - 0.88 * his); S *= smoothstep(0.02, 0.25, up) * smoothstep(3.7, 1.9, abs(q.x)) * (1.0 - his * c * 0.8);      // (fewer towards the ends of the sheet: while the camera comes round one looks past its right end)
    gl_FragColor = vec4((haze * his + S) * uIn, a * uIn); }` });

export function* lastsky(W, b0, b1) {
  // the lane runs with the last leg of the way, which is straight: from the last tap to the end nobody has to do anything any more
  const last = corners(b0, b1).pop().beat, A = posAt(last + 0.01), B = posAt(b1), len = Math.hypot(B.x - A.x, B.z - A.z), E = [(B.x - A.x) / len, (B.z - A.z) / len], RY = Math.atan2(E[0], E[1]), per = len / (b1 - last);
  const at = (b, s) => ({ x: A.x + E[0] * (b - last) * per - E[1] * s, z: A.z + E[1] * (b - last) * per + E[0] * s }), deep = (d) => HALT + (d - LENS) / per, out = (d) => (deep(d) - last) * per, put = (o, b, s, { ry = 0, y = 0, solid = true } = {}) => { const q = at(b, s); return W.add(o, q.x, q.z, { ry: RY + ry, y, solid }); }, m = at((b0 + b1) / 2, 0);
  const wet = held({ value: 1 }), top = mesh(new THREE.PlaneGeometry(460, 460).rotateX(-PI / 2), damp(groundMat(LANE([A.x, A.z], E, [...LAMPS.map((d) => [out(d), -1]), ...LIGHTS.map((d) => [out(d), 1])]), { colour: 0xffffff, name: 'lane of two' }), wet, { slush: true }), 0, -0.02, 0, false); top.receiveShadow = true; top.name = 'lane'; W.add(top, m.x, m.z); way(W, b0 - 0.5, b1 + 1, { kind: 'light', tint: 0x7ab4ff, inlay: false }); yield;
  // ---- the walls of the lane. They stand still, we go by: blocks and a grating on his side, a hedge over old stones on hers
  const f0 = last - 0.6, N = Math.round((deep(16.6) - f0) * per / 7.2), SL = -9.6, SR = 9.8; { const g = once('lastsky blocks', () => { const k = new Kit(4); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) k.add(box(0.385 * 2, 0.36, 0.3, 0.02), [0x9aa2ae, 0x8d95a2, 0xa4acb6][(i * 5 + j * 3) % 3], FLAT, -3.2 + i * 0.8 + (j % 2 ? 0.4 : 0) - 0.2, 0.19 + j * 0.37, 0); k.add(box(7.19, 1.84, 0.27, 0.01), 0x5c6472, FLAT, 0, 0.94, 0); k.add(box(7.3, 0.14, 0.42, 0.03), 0xb0b6be, FLAT, 0, 1.92, 0); return k.geo(0.03); }); for (let i = 0; i < N; i++) { const o = craft(g); o.name = 'block wall'; put(o, f0 + (i + 0.5) * 7.2 / per, SL, { ry: -PI / 2 }); }
    for (let i = 0; i < 6; i++) { const o = craft(g); o.name = 'block wall'; put(o, f0 + 0.1 / per, SL - 3.7 - i * 7.2); } const k = new Kit(6); k.add(box(0.95, 2.2, 0.95, 0.04), 0x949cab, FLAT, 0, 1.1, 0); k.add(box(1.15, 0.16, 1.15, 0.04), 0xb0b6be, FLAT, 0, 2.26, 0); const o = craft(k.geo(0.03)); o.name = 'gate post'; put(o, f0 + 0.1 / per, SL); } yield;      // (at its near end it turns the corner, round the plots behind it)
  { const f1 = f0 - 26 / per, P = []; for (let b = f1, z = deep(18.6); b <= z + 1e-6; b += (z - f1) / 6) { const q = at(b, SR + 1.9); P.push([q.x, q.z]); } const w = dryWall({ L: 8.4, h: 1.1, t: 1.2, size: 0.8, moss: 0.5, grass: 1.2, seed: 5 }); for (let i = 0, n = Math.round((deep(19.2) - f1) * per / 8.2); i < n; i++) put(i ? w.clone() : w, f1 + (i + 0.5) * 8.2 / per, SR, { ry: i % 2 ? PI / 2 : -PI / 2 }); const h = hedge(P.map(([x, z]) => [x - m.x, z - m.z]), { h: 2.3, w: 2.2, seed: 7 }); W.add(h, m.x, m.z); } yield;
  const lit = [];
  // what one goes past: poles with their lamps on his side, stone lanterns with a flame on hers
  put(makeUtilityPole({ seed: 1 }), deep(4), SL + 1.0, { ry: -PI / 2 }).scale.multiplyScalar(1.7); for (const [d, i] of [[-4, 0], [12.5, 1]]) { const l = put(oldLantern({ height: 3.6, moss: 0.5, light: 1, seed: 2 + i }), deep(d), SR - 1.6); l.name = 'lantern'; }
  // and on past the houses, down to where the two halves of the picture meet: lamp after lamp on his side, flame after flame on hers
  { const on = (d, s, ry, k) => { const q = at(deep(d), s); return [q.x, 0, q.z, RY + ry, k]; }; W.many(makeUtilityPole({ seed: 1 }), LAMPS.map((d) => on(d, SL + 1.0, -PI / 2, 1.7)), { shadow: false }); W.many(oldLantern({ height: 3.6, moss: 0.5, light: 1, seed: 2 }), LIGHTS.map((d) => on(d, SR - 1.6, 0, 1)), { shadow: false });
    for (const d of [4, ...LAMPS]) { const q = at(deep(d), SL + 1.0 + 2.3), g = glow(0xffe2b0, 3.2, 0.8); g.name = 'lamp light'; lit.push(g); W.add(g, q.x, q.z, { y: 9.9, solid: false }); } } yield;

  // ---- what lies round them, so that neither house stands on an empty field: behind his wall roof after roof of the same small houses,
  // behind her hedge the grass of a garden, then fields as far as the wood, with a farm here and there
  { const r = rng(31), on = (u, s) => { const q = at(last + u / per, s); return [q.x, 0, q.z]; }, T = [[], [], [], []], V = [[], []], C1 = [], C2 = [], B1 = [];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) { const s = -27 - i * 13.5 + (r() - 0.5) * 2.4, u = 12 + row * 17 + (r() - 0.5) * 2; if (row > 0 && row < 3 && i < 1) continue; T[(i * 3 + row * 5 + (r() < 0.3 ? 1 : 0)) % 4].push([...on(u, s), RY + PI + (r() < 0.25 ? PI / 2 : 0), 1.5 + 0.22 * r()]); }
    T.forEach((L, i) => W.many(makeHouse({ seed: 2 + i, floors: 1 + (i > 0), far: i > 1 }), L, { shadow: false })); yield;
    for (const [i, u, s, ry] of [[0, 52, 52, 0.5], [1, 66, 74, -0.3], [0, 84, 40, 0.2], [1, 40, 96, 0.8]]) V[i].push([...on(u, s), RY + PI + ry, 1]); V.forEach((L, i) => W.many(homestead({ kind: i ? 'low' : 'long', seed: 3 + i, plain: true }), L, { shadow: false })); yield;
    for (let i = 0; i < 46; i++) { const a = i / 45; (i % 2 ? C1 : C2).push([...on(104 - 74 * a * a + r() * 10, 26 + 104 * a + r() * 8), r() * 6, 0.8 + 0.5 * r()]); } for (let i = 0; i < 26; i++) (i % 2 ? C1 : C2).push([...on(112 + r() * 46, 15 + i * 1.7 + r() * 3), r() * 6, 0.55 + 0.45 * r()]); for (let i = 0; i < 9; i++) B1.push([...on(30 + r() * 44, 30 + i * 9 + r() * 5), r() * 6, 0.8 + 0.4 * r()]);
    W.many(farConifer('sugi', 0, 20), C1, { shadow: false }); W.many(farConifer('sugi', 1, 20), C2, { shadow: false }); W.many(farBroad('oak'), B1, { shadow: false }); yield;
    // and along the lane itself, past the two houses: on his side front after front of a street in Tokyo, a machine with drinks at the corner; on hers a clipped hedge, a farmhouse with its lamps lit, old trees
    { const H = [[], [], []], q = (d, s_, ry, k) => { const c = at(deep(d), s_); return [c.x, 0, c.z, RY + ry, k]; }; for (let i = 0, d = 57; d < 232; i++) { const k = 1.36 + 0.3 * r(); H[(i * 2 + (r() < 0.4 ? 1 : 0)) % 3].push(q(d, -12.4 - 3.1 * k, -PI / 2 + (r() - 0.5) * 0.03, k)); d += 8.8 * k + 1.2 + 2 * r(); }
      H.forEach((L, i) => { const o = makeHouse({ seed: 5 + i, floors: 2 }), m = once('lastsky neighbours ' + i, () => new THREE.MeshStandardMaterial({ color: 0x4a4640, emissive: i === 1 ? 0xffb868 : 0xffd090, emissiveIntensity: [1.1, 0.35, 0.9][i], roughness: 0.4 })); o.traverse((q) => { if (q.isMesh && q.material.name !== 'x' && q.material.emissiveMap) q.material = m; }); W.many(o, L, { shadow: false }); }); for (const [d, i] of [[46.5, 0], [48.6, 1]]) put(makeVendingMachine({ seed: 1 + i, light: true }), deep(d), -10.9, { ry: -PI / 2 }).scale.multiplyScalar(1.75);
      const P = []; for (let d = 40; d <= 172; d += 12) { const c = at(deep(d), 13.4); P.push([c.x - m.x, c.z - m.z]); } W.add(hedge(P, { h: 2.0, w: 2.0, seed: 9 }), m.x, m.z); const F = homestead({ kind: 'long', seed: 6, plain: true }); F.name = 'the neighbours'; put(F, deep(118), 24, { ry: PI - 0.35 });
      W.many(farBroad('oak'), [[78, 21, 0.9], [96, 17.5, 0.7], [150, 18, 0.9], [168, 26, 1.1]].map(([d, s_, k]) => q(d, s_, d, k)), { shadow: false }); } yield;
    const L = (x, z) => { const dx = x - A.x, dz = z - A.z; return [dx * E[0] + dz * E[1], dz * E[0] - dx * E[1]]; }, c = at(deep(8), 24); grass(W, { x0: c.x - 42, z0: c.z - 42, w: 84, d: 84, kinds: ['turf', 'low', 'tall'], season: 'autumn', flowers: { cosmos: 0.3, nokongiku: 0.3 }, name: 'her garden', tone: (x, z, q) => q.setRGB(0.17, 0.19, 0.03).multiplyScalar(0.75 + 0.5 * wave(x, z, 0.4, 3)), keep: (x, z) => { const [u, s] = L(x, z); if (s > 6.9 && s < 8.6) return 1; if (s < 13.6 || u > 60) return 0; return wave(x, z, 0.22, 5) > 0.52 ? 3 : 2; } }); } yield;

  // ---- the two houses, laid out as the halted camera sees them
  const G = stage(W, { mid: HALT + 0.4, from: b0, to: b1, goes: 0 }), X = {}, set = (o, k) => { o.traverse((q) => { q.frustumCulled = false; }); G.S.add(o); X[k] = o; return o; };
  const H1 = set(his(), 'his'); yield; const H2 = set(hers(), 'hers'); yield; for (const o of [H1, H2]) { o.scale.setScalar(BIG); o.userData.entire = true; } H1.name = 'his house'; H2.name = 'her house';      // (as the city goes they come as whole houses, or a piece of roof hangs in the sky)
  // the two of them, before their lit windows. They have come out, and each looks up on the same tap
  for (const [H, make, turn] of [[H1, taki, 0.35], [H2, mitsuha, -0.35]]) { const [x, y, z] = H.userData.at, two = ['stand', 'up'].map((pose) => { const o = make({ pose }); o.position.set(x, y, z); o.rotation.y = turn; o.traverse((q) => { q.frustumCulled = false; }); H.add(o); return o; }); const look = SPLIT + 0.6; W.each((b) => { const on = b > b0 - 0.4 && b < b1 + 8; two[0].visible = on && b < look; two[1].visible = on && b >= look; }); } yield;
  const pine = set(matsu({ seed: 4, height: 9, kind: 'black', lean: 0.5, wide: 5 }), 'pine');
  G.on((tall) => { const spot = (o, sx, d, ry, y = 0) => { const [x, z] = G.at(sx, d, tall); o.position.set(x, y, z); o.rotation.y = PI + ry; };
    if (tall) { spot(H1, ...TALL[0]); spot(H2, ...TALL[1]); spot(pine, 1.75, 23, 0); } else { spot(H1, ...WIDE[0]); spot(H2, ...WIDE[1]); spot(pine, 1.36, 19, 0); } });
  // the far things and both skies
  const uB = { value: 0 }, uIn = { value: 0 }, sky = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2000), heaven(uB, uIn)); sky.position.set(0, 0, 330); sky.rotation.y = PI; sky.renderOrder = -2; sky.name = 'two skies'; set(sky, 'sky');
  const far = Object.entries(FAR).map(([k, f], i) => { const g = new THREE.PlaneGeometry(840, 105), t = f(); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.position.set(i ? -420 : 420, 38, 300 + i); o.rotation.y = PI; o.renderOrder = -1; o.name = 'far ' + k; return set(o, k); }); yield;
  const f_ = {}; W.each((b) => { uB.value = b; uIn.value = smooth((b - b0 + 0.2) / 1.6); for (const o of far) o.material.opacity = uIn.value; sky.visible = b > b0 - 0.4;
    // (the cut between the two skies, and between the town and the hills, always stands behind the gap between the houses, also while the camera still comes round)
    const tall = G.tall, q = G.k(tall), p = poseAt(focusAt(b, tall, f_), 0, b, tall).p, dx = p[0] - G.S.position.x, dz = p[2] - G.S.position.z, x = dx * Math.cos(q.a) - dz * Math.sin(q.a), z = dx * Math.sin(q.a) + dz * Math.cos(q.a), [gx, gz] = G.at(tall ? 0.52 : 0.5, 28, tall), cut = (d) => x + (gx - x) * (d - z) / (gz - z); sky.position.x = cut(330); far.forEach((o, i) => { o.position.x = cut(300 + i) + (i ? -420 : 420); }); });

  comet(W, { come: b0 - 1, split: SPLIT, size: 1.7, dir: [-0.93, 0.44] });
  // where it stands, counted from the gap between the two houses (g), radians to the right and up; the piece leaves it over her side and comes down toward her hills
  const st = held({ on: false }), gap = new THREE.Vector3(); W.each((b) => {
    if (b < b0 - 1.4 || b > b1 + 3) { if (st.on) { st.on = false; SKY.cPiece.value.w = 0; SKY.train.value.set(0, 0); } return; } st.on = true;
    const p = poseAt(focusAt(b, G.tall, f_), 0, b, G.tall).p; sky.getWorldPosition(gap); const g = Math.atan2(gap.z - p[2], gap.x - p[0]), u = 1 - (1 - clamp((b - b0 + 1) / 17)) ** 1.7, [a, z, to] = G.tall ? PATHS.tall : PATHS.wide, x = a[0] + (z[0] - a[0]) * u, y = a[1] + (z[1] - a[1]) * u, T = b - SPLIT, v = clamp(T / 11);
    SKY.cDir.value.set(-1.58, 0.30 + 0.42 * u); SKY.cHead.value.set(g + x, y); SKY.cPiece.value.set(g + x + 0.02 + (to[0] - x - 0.02) * v ** 0.8, y - 0.01 + (to[1] - y) * v ** 1.25, 1 + 0.7 * v, T > 0 ? 1 : 0); SKY.train.value.set(Math.max(0, T), T > 0 ? 1 : 0); });
  inTheWet(W, [H1, H2, pine, ...lit], b0 - 0.4, b1 + 3, { y: -0.02, wet });
  const air = motes(W, { colour: 0xd8e6ff, seed: 6, size: 0.09 }); for (const q of corners(b0 + 0.3, b1)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0x9cc8ff, power: 0.5 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 8); }); }
  return { at, RY };
}
