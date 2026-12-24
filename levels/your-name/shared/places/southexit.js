// The south exit of Shinjuku station, after photographs of the real one: a long pale wall with green lines on the edge of a great road,
// a hall in it as wide as thirty people, a tall gabled window at either end, green letters on the roof that say where one is, a store
// behind it, a white bridge over the road further on; the road with its red lane, a kerb of granite with a rail on it. It has just
// stopped raining: the pavement is a mirror.
//
//   yield* southExit(W, b0, b1, { hall, wet, seed })      with light.exit; the camera looks along the front (shots.js: low, turned a little toward it)
//     hall   metres along from b0 to the middle of the gates (43)
//     wet    0..1 (0.8)
//   Gives back { at(u, s), len, RY, X, face }: u metres along from b0, s to the right; X: the hall's middle; face: whoever runs beside the line keeps 2.6 m this side of it
// Every tap opens the next gate, and water jumps up under the line.
//
// The front is drawn at the size of the people before it (everything near the line is about twice life size); what stands round it is the real
// quarter, each house where and as high as it is (real/south.js, from the government's survey). All names of shops are made up.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, once, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { broad, broads } from 'models/broad.js';
import { corners, rng, K, PI, lerp } from './land.js';
import { frame, manholes, arrow } from './tokyoparts.js';
import { crowd } from './folk.js';
import { motes } from './air.js';
import { way } from './way.js';
import { stripes } from './city.js';
import { Skin, skinMat, sunMap, PLAIN, TILE, PANEL, SHOP, OFFICE, WIDE, TALL } from './cityskin.js';
import { framed, rail, roof } from './blocks.js';
import { sunOf, ground, ROAD, SLABS, worn, paint, parked } from './streetside.js';
import { stoplight, graniteKerb, lampPost, bicycle } from './kerbside.js';
import { letters } from './letters.js';
import { gateRow, backWall, wayBoard, flash } from './gates.js';
import { real } from './realcity.js';
import south from './real/south.js';
import { damp } from './damp.js';
import { reflects } from '../engine/mirror.js';
import { neon } from './neon.js';
import { LIFE } from './size.js';

const { min, max, abs, hypot, sin, cos, sqrt, floor, round } = Math, FONT = '"Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const PALE = 0xdce1d6, CREAM = 0xe4ddcd, LINE = 0x5c9a7c, DEEP = 0x2c6a50, BRONZE = 0x5f564c, SLOT = 0x352d27, GRANITE = 0xbfa39b, STONE = 0xcab594, WHITE = 0xeceeea, BAR = 0xdfe5de, STEEL = 0xa9a898;
const plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));

// ---------------------------------------------------------------- the front. Along it one counts from the middle of the hall, more is further ahead; it is read from right to left
const run = (p, q) => [-(p + q) / 2, q - p], each = (p, q, step, f) => { const n = max(1, round((q - p) / step)), d = (q - p) / n; for (let i = 0; i < n; i++) f(-(p + (i + 0.5) * d), d, i); };
function longWall(k, p, q) {
  const [a, w] = run(p, q); k.box(a, 7.35, -0.9, w, 0.85, 0.80, BRONZE); k.box(a, 8.2, -0.9, w, 0.45, 1.02, DEEP, PLAIN, { ao: 0 }); k.box(a, 8.65, -0.9, w, 0.85, 0.92, CREAM, PANEL); k.box(a, 9.5, -0.9, w, 0.4, 0.98, LINE, PLAIN, { ao: 0 }); k.box(a, 9.9, -0.9, w, 5.1, 0.9, PALE, PANEL);
  // under the edge of the roof a slot that lies in the dark, short posts in it; above it the last panels, a green edge, a white rail
  k.box(a, 15.0, -1.9, w, 1.5, 0.5, SLOT, PLAIN, { ao: 0.4 }); each(p, q, 2.9, (x, d) => k.box(x + d / 2, 15.0, -1.4, 0.5, 1.5, 1.3, PALE)); k.box(a, 16.5, -0.9, w, 1.75, 0.98, PALE, PANEL); k.box(a, 18.25, -0.9, w, 0.45, 1.25, LINE, PLAIN, { ao: 0 }); k.box(a, 18.7, -0.9, w, 0.16, 1.4, WHITE); rail(k, a, 18.86, -0.6, w, 1.5, WHITE, 1.45);
  each(p, q, 5.8, (x, d) => k.box(x + d / 2, 9.9, 0, 0.16, 4.0, 0.10, DEEP));      // (the joints between its panels, green, and shorter than they are)
}
// lamps on white arms, bent down over whatever is to be read there
const arms = (k, p, q, step) => each(p, q, step, (x) => { k.box(x, 18.3, 0.3, 0.12, 0.12, 2.5, WHITE); k.box(x, 16.7, 0.05, 0.10, 0.10, 1.2, WHITE); k.box(x, 17.75, 2.4, 0.95, 0.36, 0.55, WHITE); });
function awning(k, a, y, w, c) {
  const C = new THREE.Color(c), Q = [PLAIN, k.seed, 0.25, 0], x0 = a - w / 2, x1 = a + w / 2, O = 1.75, D = 0.95, n = hypot(O, D), uv = [[x0, 0], [x1, 0], [x1, 2], [x0, 2]];
  k.q([[x0, y - D, O], [x1, y - D, O], [x1, y, 0], [x0, y, 0]], [0, O / n, D / n], C, [1, 1, 0.92, 0.92], Q, uv); k.q([[x0, y - 0.06, 0], [x1, y - 0.06, 0], [x1, y - D - 0.02, O], [x0, y - D - 0.02, O]], [0, -O / n, -D / n], C, 0.42, Q, uv);
  k.q([[x0, y - D - 0.6, O], [x1, y - D - 0.6, O], [x1, y - D, O], [x0, y - D, O]], [0, 0, 1], C, 1, Q, uv); for (const [x, e] of [[x0, -1], [x1, 1]]) k.q(e < 0 ? [[x, y - D - 0.6, O], [x, y - D, O], [x, y, 0], [x, y, 0]] : [[x, y - D - 0.6, O], [x, y, 0], [x, y - D, O], [x, y - D, O]], [e, 0, 0], C, 0.8, Q, uv);
}
// shops: glass between piers, a foot of rose granite, a blind over each; hems: where the blinds' names go
function shops(k, r, p, q, cloth, hems) {
  each(p, q, 6.4, (a, d, i) => { k.box(a + d / 2 - 0.45, 0, -0.9, 0.9, 7.35, 0.9, CREAM, PANEL); k.box(a - 0.45, 0, -0.9, d - 0.9, 0.95, 0.78, GRANITE, TILE); k.box(a - 0.45, 0.95, -0.9, d - 0.9, 0.09, 0.84, WHITE); const g = d - 0.98, m = a - 0.45; k.pane(m - g / 4, 1.04, -0.5, g / 2 - 0.05, 5.3, SHOP); k.pane(m + g / 4, 1.04, -0.5, g / 2 - 0.05, 5.3, SHOP); k.box(m, 1.04, -0.5, 0.12, 5.3, 0.14, WHITE); k.box(m, 5.1, -0.5, g, 0.10, 0.14, WHITE); k.box(m, 6.34, -0.9, d - 0.9, 1.01, 0.6, CREAM, PLAIN);
    if (i % 3 === 1) k.pic(m + g / 4, 1.5, -0.42, 1.9, 3.3, TALL(i + 2), 0.12); if (i % 4 === 2) k.pic(m - g / 4, 1.25, -0.42, 2.2, 3.85, TALL(i * 3 + 1), 0.12); awning(k, a, 7.3, d - 0.25, cloth); hems.push([a, 6.05, 1.77, d - 0.25]); });
}
// a bay that stands out of the wall and higher than it: a gabled window in a green frame, an arch drawn in its glass
function gable(k, f, r, m, { wide = 18, out = 1.5, top = 28.6, door = true } = {}) {
  const a = -m, h = wide / 2, w = 6.4, y0 = 10.3, y1 = 19.4, y2 = 25.0, t = 2.4, back = -2.6, set = -0.85, over = (x) => abs(x) <= t ? y2 : y2 - (abs(x) - t) / (w - t) * (y2 - y1), half = (y) => y <= y1 ? w : t + (y2 - y) / (y2 - y1) * (w - t); k.on(0, out); const C = new THREE.Color(PALE), Q = [PANEL, k.seed, 0.5, 0];
  for (const e of [-1, 1]) { const x = a + e * (h + w) / 2; k.box(x, 0, back, h - w, top, -back, PALE, PANEL); k.box(x + e * 0.55, 1.1, 0, 0.5, top - 1.9, 0.22, WHITE, PLAIN, { ao: 0 }); k.box(x, 0, 0, h - w + 0.1, 1.1, 0.12, GRANITE, TILE);
    const P = e > 0 ? [[a + w, y1, 0], [a + w, y2, 0], [a + t, y2, 0], [a + t, y2, 0]] : [[a - w, y1, 0], [a - t, y2, 0], [a - w, y2, 0], [a - w, y2, 0]]; k.q(P, [0, 0, 1], C, 1, Q, P.map(([x, y]) => [x, y])); }
  k.box(a, y2, back, w * 2, top - y2, -back, PALE, PANEL); k.box(a, 8.65, back, w * 2, y0 - 8.65, -back, PALE, PANEL); k.box(a, 8.2, back, wide + 0.1, 0.45, 0.12 - back, DEEP, PLAIN, { ao: 0 }); k.box(a, 7.35, back, w * 2, 0.85, -0.1 - back, BRONZE); k.box(a, top, back - 0.2, wide + 0.5, 0.55, 0.45 - back, LINE, PLAIN, { ao: 0 }); k.box(a, top + 0.55, back - 0.2, wide + 0.7, 0.2, 0.6 - back, WHITE);
  // the glass, pane by pane
  { const n = 10, cw = w * 2 / n, rh = 2.2, one = new THREE.Color(0xe4ece6); for (let j = 0; y0 + j * rh < y2 - 0.1; j++) for (let i = 0; i < n; i++) { const x0 = -w + i * cw, x1 = x0 + cw, b = y0 + j * rh, L = min(b + rh, over(x0)), R = min(b + rh, over(x1)); if (max(L, R) < b + 0.15) continue; const l = max(0, L - b), q = max(0, R - b); k.seed = (k.seed * 16807 + 11) % 9973 * 0.37 % 97 + 1; k.q([[a + x0, b, set], [a + x1, b, set], [a + x1, b + q, set], [a + x0, b + l, set]], [0, 0, 1], one, 1, [OFFICE, 3 + floor(j / 2) + (floor(r() * 60) + 0.3) / 64, cw, rh], [[0, 0], [cw, 0], [cw, q], [0, l]]); }
    for (let i = 1; i < n; i++) { const x = -w + i * cw; k.box(a + x, y0, set, i === n / 2 ? 0.26 : 0.12, over(x) - y0, 0.2, BAR); } for (let y = y0 + rh; y < y2 - 0.3; y += rh) k.box(a, y, set, half(y) * 2, 0.12, 0.18, BAR); }
  { const Y = 16.6, z = out + set + 0.24; for (const [R, th] of [[5.6, 0.17], [3.5, 0.13]]) { const P = [[-R, y0, 0]]; for (let i = 0; i <= 16; i++) { const g = PI - i / 16 * PI; P.push([cos(g) * R, Y + sin(g) * R, 0]); } P.push([R, y0, 0]); for (let i = 1; i < P.length; i++) rod(f, [a + P[i - 1][0], P[i - 1][1], z], [a + P[i][0], P[i][1], z], th, BAR); }
    const T = 0.52, D = 1.15, zf = out - 0.32; for (const e of [-1, 1]) { f.add(plain(T, y1 - y0, D), DEEP, FLAT, a + e * (w + T * 0.3), (y0 + y1) / 2, zf); const L = hypot(w - t, y2 - y1), g = Math.atan2(y2 - y1, w - t); f.add(box(L + 0.5, T, D, 0.02), DEEP, FLAT, a + e * (w + t) / 2 + e * 0.13, (y1 + y2) / 2 + 0.1, zf, { rz: -e * g }); } f.add(box(t * 2 + 0.4, T, D, 0.02), DEEP, FLAT, a, y2 + 0.16, zf); f.add(plain(w * 2 + T * 1.6, T, D + 0.2), DEEP, FLAT, a, y0 - 0.1, zf); }
  // its foot: doors into the store, light behind them
  if (door) {
    k.box(a, 0, back, w * 2, 7.35, 0.5, 0x6b5f52); for (const e of [-1, 1]) { const x = a + e * (w - 1.75); k.box(x, 0, set - 0.5, 3.5, 7.35, 0.7, STONE, PANEL); k.box(x, 0, set - 0.4, 3.5, 0.95, 0.75, GRANITE, TILE); framed(k, x, 1.45, set + 0.2, 2.7, 4.7, TALL(e > 0 ? 3 : 6), { deep: 0.14, power: 0.34, lamps: false, frame: 0x3a3d3c }); }
    const g = w * 2 - 7; for (let i = 0; i < 3; i++) { const x = a + (i - 1) * g / 3; k.pane(x, 0.08, set - 0.35, g / 3 - 0.12, 5.4, SHOP); for (const e of [-1, 1]) k.box(x + e * g / 6, 0, set - 0.35, 0.13, 5.5, 0.18, 0x4b504e); k.box(x + (i === 1 ? 0 : (1 - i) * g / 6 * 0.72), 1.7, set - 0.2, 0.08, 1.5, 0.16, 0xd9dcd8); } k.box(a, 5.4, set - 0.5, g, 1.95, 0.55, 0x26303c); k.box(a, 5.35, set - 0.4, g + 0.6, 0.16, 2.0, 0xe8ebe8);
  } else { for (let i = 0; i < 4; i++) { const x = a + (i - 1.5) * w / 2; k.pane(x, 1.1, set, w / 2 - 0.16, 6.2, SHOP); } k.box(a, 0, back, w * 2, 1.1, -0.4 - back, GRANITE, TILE); }
  k.on(0, 0);
}
// the hall: how wide its mouth is, HALF to either side, how deep
const HALF = 21, HIGH = 7.35, DEEP_ = 17.5, GATES = -8;
const nameBoard = () => once('south exit board', () => canvasTex(1536, 148, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#2f9a4e'); l.addColorStop(1, '#24823f'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#f7fff2'; g.fillRect(0, h - 9, w, 5); g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 88px ${FONT}`; g.fillText('新宿駅', 56, h * 0.48); g.fillText('南口', 780, h * 0.48); g.font = '600 40px sans-serif'; g.fillText('Shinjuku Station', 356, h * 0.52); g.fillText('South Exit', 984, h * 0.52); g.fillStyle = '#f4d23a'; g.fillRect(1250, 26, 230, 92); g.fillStyle = '#1d2422'; g.font = `700 58px ${FONT}`; g.fillText('出口', 1306, h * 0.49); }));
const times = (i) => once('departures' + i, () => canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#0c0f10'; g.fillRect(0, 0, w, h); g.font = `700 40px ${FONT}`; g.textBaseline = 'middle'; [['中央線', '東京', '12:04'], ['山手線', '渋谷', '12:06'], ['埼京線', '池袋', '12:09'], ['総武線', '千葉', '12:07'], ['中央線', '高尾', '12:11'], ['山手線', '品川', '12:10']].slice(i * 2, i * 2 + 2).forEach(([a, b, c], j) => { const y = 46 + j * 66; g.fillStyle = '#ffa63a'; g.fillText(a, 18, y); g.fillStyle = '#7ff0a0'; g.fillText(b, 214, y); g.fillStyle = '#ffd98a'; g.fillText(c, 374, y); }); g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); }));
function hallOf(k, f) {
  const hall = new THREE.Group(), W2 = HALF * 2; hall.name = 'the hall';
  for (const x of [-21.4, -12.8, -4.3, 4.3, 12.8, 21.4]) { k.box(x, 0, -2.3, 1.8, HIGH, 1.9, STONE, PANEL, { back: true }); k.box(x, 0, -2.4, 1.94, 0.6, 2.1, 0x8a7a66, TILE, { back: true }); if (abs(x) < 20) { k.pic(x, 2.2, -0.37, 1.35, 2.36, TALL(floor(x + 30)), 0.25); } }
  f.add(plain(W2, 0.3, DEEP_), 0x4d463f, FLAT, 0, HIGH + 0.1, -DEEP_ / 2 - 0.6); for (const e of [-1, 1]) f.add(plain(0.5, HIGH, DEEP_), 0xb7a88f, FLAT, e * (HALF + 0.2), HIGH / 2, -DEEP_ / 2 - 0.4);
  { const b = mesh(new THREE.PlaneGeometry(W2, HIGH), flash(backWall('south exit', ['#7a6852', '#a8937a']), 0.72), 0, HIGH / 2, -DEEP_, false); b.name = 'back wall'; hall.add(b); }
  { const q = new Kit(1); for (let z = -3.6; z > -DEEP_ + 1; z -= 3.3) for (let x = -HALF + 2.6; x < HALF - 1; x += 4.2) q.add(plain(1.5, 0.06, 0.62), 0xffffff, FLAT, x, HIGH - 0.08, z); const o = mesh(q.geo(0), once('hall lamps', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.55, 1.2) })), 0, 0, 0, false); o.name = 'lamps in the ceiling'; hall.add(o); }
  // what hangs from its ceiling: the name over its mouth, the way to the trains, when they leave
  { const o = mesh(new THREE.BoxGeometry(17.4, 1.68, 0.3), [0, 0, 0, 0, 1, 0].map((i) => i ? flash(nameBoard(), 0.72) : once('board edge', () => new THREE.MeshStandardMaterial({ color: 0x1f6a36, roughness: 0.6 }))), 0, 6.3, -0.2); o.name = 'the name of the exit'; hall.add(o); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 9.6, o = mesh(new THREE.PlaneGeometry(6.9, 1.3), flash(wayBoard(i), 0.8), x, 5.85, GATES + 2.4, false); o.name = 'which way'; o.userData.hangs = 'from the ceiling'; hall.add(o); f.add(plain(7.1, 1.5, 0.22), 0x2a2f30, METAL, x, 5.85, GATES + 2.27); for (const e of [-1, 1]) f.add(plain(0.1, 0.8, 0.1), 0x8d9492, METAL, x + e * 2.6, HIGH - 0.4, GATES + 2.27); }
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 11.2, o = mesh(new THREE.PlaneGeometry(5.0, 1.56), flash(times(i), 1.25), x, 5.6, GATES - 2.3, false); o.name = 'when they leave'; o.userData.hangs = 'from the ceiling'; hall.add(o); f.add(plain(5.3, 1.8, 0.3), 0x23282a, METAL, x, 5.6, GATES - 2.48); }
  return hall;
}

// ---------------------------------------------------------------- the store behind it: pale plates, hardly a window, a fin that swings out toward the street, its name high up on the side one sees
const STORE = { w: 54, d: 62, H: 63 };
function store(k, r) {
  const { w, d, H } = STORE, C = 0xc3ccd2, J = 0x98a4ad; k.seed = 11; k.dirt = 0.35;
  for (const [ry, o, l] of [[0, d / 2, w], [PI / 2, w / 2, d], [-PI / 2, w / 2, d], [PI, d / 2, w]]) { k.on(ry, o); k.box(0, 0, -1, l, H, 1, C, PLAIN, { ao: 0.06 }); if (ry === PI || ry < 0) continue; for (let y = 9; y < H; y += 4.5) k.box(0, y, 0, l, 0.13, 0.05, J); for (let i = 0, n = round(l / 5.2); i <= n; i++) k.box(-l / 2 + i * l / n, 0, 0, 0.13, H, 0.05, J); }
  k.on(PI / 2, w / 2); for (const [a, y, n] of [[2, 46, 5], [9, 41.5, 4], [-14, 28, 6]]) for (let i = 0; i < n; i++) k.pane(a + i * 1.75, y + 0.5, 0.06, 1.6, 2.6, OFFICE, 9); k.box(-6, 34, 0, 9, 0.5, 0.1, 0x31383d); k.box(23, 20, 0, 0.3, H - 24, 0.5, J);
  { const n = 16, y0 = 15, a = -d / 2, C2 = new THREE.Color(0xeef0ec), Q = [PLAIN, 3, 0.2, 0], e = (y) => 5.4 * sqrt(max(0, 1 - ((y - y0) / (H + 2 - y0)) ** 2)); for (let i = 0; i < n; i++) { const p = y0 + i / n * (H + 1.4 - y0), q = y0 + (i + 1) / n * (H + 1.4 - y0), u = a - e(p), v = a - e(q), uv = [[0, p], [1, p], [1, q], [0, q]], l = hypot(q - p, v - u); k.q([[u, p, 0.7], [a + 0.6, p, 0.7], [a + 0.6, q, 0.7], [v, q, 0.7]], [0, 0, 1], C2, 1, Q, uv); k.q([[u, p, -1.2], [u, p, 0.7], [v, q, 0.7], [v, q, -1.2]], [-(q - p) / l, (v - u) / l, 0], C2, 1, Q, uv); } }
  k.on(0, d / 2); for (const x of [-w * 0.36, w * 0.36]) for (let y = 16; y < H - 6; y += 4.5) k.pane(x, y + 0.6, 0.06, 2.4, 3.2, OFFICE, 20 + y); k.box(w * 0.1, 17.6, 0, 9.6, 30.8, 0.3, 0xf4f2ea, PLAIN, { ao: 0 }); for (let i = 0; i < 8; i++) { const x = -w / 2 + 3.4 + i * 6.8; k.pane(x, 0.9, 0.05, 6.2, 6.2, SHOP); k.box(x - 3.4, 0, 0, 0.5, 8.4, 0.6, CREAM, PANEL); } k.box(0, 7.4, 0, w, 1.1, 0.7, CREAM); k.on(0, 0); roof(k, w, d, H, r, {});
  const cloth = mesh(new THREE.PlaneGeometry(9, 30), new THREE.MeshStandardMaterial({ map: once('spring banner', () => canvasTex(384, 1280, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#f6a43a'); l.addColorStop(1, '#ee7f3c'); g.fillStyle = l; g.fillRect(0, 0, W, H); const q = rng(5); for (let i = 0; i < 40; i++) { const x = q() * W, y = q() * H, a = q() * 6.3, z = 10 + q() * 20; g.fillStyle = q() < 0.5 ? 'rgba(255,240,214,.55)' : 'rgba(255,214,170,.5)'; g.beginPath(); g.ellipse(x, y, z, z * 0.62, a, 0, 7); g.fill(); } g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 168px ${FONT}`; [...'春のはじまり'].forEach((c, i) => g.fillText(c, W * 0.62, 150 + i * 178)); g.font = `700 74px ${FONT}`; [...'全館セール'].forEach((c, i) => g.fillText(c, W * 0.2, 170 + i * 92)); g.font = `700 64px ${FONT}`; g.fillText('4月5日まで', W / 2, H - 70); })), roughness: 0.85 })); cloth.name = 'spring banner'; cloth.position.set(w * 0.1, 33, d / 2 + 0.34);
  const n = neon('MIORI', { h: 6.4, face: 0xf2fbf4, side: 0x2f8a64 }); n.position.set(w / 2 + 0.2, 46, 4); n.rotation.y = PI / 2; return [n, cloth];
}

// ---------------------------------------------------------------- in the street
// the bridge of white trusses over the road, L metres long
function truss(L) {
  const k = new Kit(5), n = round(L / 4), d = L / n, H = 3.5, B = 4.2; for (const e of [-1, 1]) { const z = e * B / 2; for (const y of [0, H]) k.add(plain(L, 0.44, 0.40), WHITE, METAL, 0, y, z); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * d; k.add(plain(0.26, H, 0.26), WHITE, METAL, x, H / 2, z); if (i < n) rod(k, [x, i % 2 ? 0.1 : H - 0.1, z], [x + d, i % 2 ? H - 0.1 : 0.1, z], 0.12, WHITE); } k.add(plain(L, 0.9, 0.12), 0xd4dbd8, METAL, 0, 0.75, z - e * 0.2); } k.add(plain(L, 0.5, B), 0xb9c0be, METAL, 0, -0.32, 0); for (let i = 0; i <= n; i += 2) k.add(plain(0.24, 0.24, B), WHITE, METAL, -L / 2 + i * d, H, 0);
  for (const x of [-L / 2 + 2.5, 0, L / 2 - 2.5]) { k.add(new THREE.CylinderGeometry(0.62, 0.70, 9, 16), 0xc5cac6, FLAT, x, -5.0, 0); k.add(plain(1.6, 0.9, B + 0.6), 0xc5cac6, FLAT, x, -0.9, 0); } const o = craft(k.geo(0)); o.name = 'the white bridge'; return o;
}

// ================================================================ the place
export function* southExit(W, B0, B1, { hall: X = 43, wet = 0.8, seed = 31 } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 3, least: 7 }), { at, put, len, RY, left, right } = F, sun = sunOf(W, B0 + 0.1);
  let NEAR = 0, FAR = 0; for (let u = -70; u < len + 70; u += 3) { NEAR = max(NEAR, left(u)); FAR = max(FAR, right(u)); }
  // WALL: the front; FACE: where one may run beside the line; KERB: where the pavement ends; the road is ROADW wide
  const WALL = FAR + 12, FACE = FAR + 4.5, KERB = -(NEAR + 3.5), ROADW = 41, LOW = -0.16, A = -120, Z = len + 150, OVER = [-4, 12] /* the crossing, from the hall's middle */;
  // ---- the quarter as it is, but for the station itself and what stands on it
  const city = real(W, south, { at: (u, s) => at(28 + u, WALL - 28 + s) }, { k: 1.6, but: [43, 46], keep: (b) => !(b.s > 6 && b.u < 60) && !(b.s > -34 && b.s < 6 && b.u < 160), lit: 0.03, air: 0.55, shops: true, name: 'the quarter at the south exit' }); yield;
  const near = city.list.filter((b) => b.h > 8 && abs(b.u) < 170 && b.s < 20 && b.s > -130).map(({ x, z, w, d, ry, h }) => ({ x, z, w, d, ry, h })), turned = RY + PI / 2, blk = (u, s, w, d, h) => ({ ...at(u, s), w, d, ry: turned, h });
  const c0 = at(60, 0), sm = sunMap([...near, blk(X - 38, WALL + 12, 160, 23, 19), blk(X - 34, WALL + 10, 18, 23, 29), blk(X + 49, WALL + 10, 16, 23, 29), blk(X + 58 + STORE.w / 2, WALL + 3 + STORE.d / 2, STORE.w, STORE.d, STORE.H)], sun, { x0: c0.x - 210, z0: c0.z - 210, size: 420, n: 768 }), cut = { value: 0 }, skin = skinMat(sm, { night: 0, cut, name: 'south exit' }), seen = []; yield;
  // ---- the front
  const front = new THREE.Group(), k = new Skin(), f = new Kit(7), hems = []; front.name = 'the south exit'; k.dirt = 0.5;
  for (const [p, q] of [[-118, -43], [-25, 41]]) longWall(k, p, q); yield; shops(k, r, -118, -43, 0x1d9dbd, hems); shops(k, r, HALF + 1.4, 41, 0x1d9dbd, hems); k.box(23.2, 0, -2.3, 3.6, HIGH, 2.3, CREAM, PANEL); gable(k, f, r, -34); gable(k, f, r, 49, { wide: 16, out: 1.2, door: false }); yield;
  for (const [u, n] of [[-14.6, 0], [0.4, 5], [14.8, 3]]) framed(k, -u, 9.35, 0.05, 9.8, 5.5, WIDE(n), { deep: 0.4, power: 0.10, lamps: false, led: u === 0.4 ? 2 : null, frame: 0x59605c }); arms(k, -24, 40, 7.2); arms(k, -116, -44, 9); const hall = hallOf(k, f), gates = gateRow(hall, { n: 15, z: GATES, body: 0xb3bcb8, top: 0x4fa468 }); yield;
  { const o = k.mesh('the front of the station', skin); o.receiveShadow = true; front.add(o, craft(f.geo(0)), hall); }
  { const o = letters('新宿駅', { h: 7.2, d: 0.8, face: 0x23a048, side: 0x126a30, gap: 0.26, frame: 0xd6dad4, legs: 1.3, name: 'the name on the roof' }); o.position.set(-3, 20.2, -1.5); front.add(o); const s = neon('SORANE 2', { h: 6.2, face: 0xd8e8ff, side: 0x2b58b4, frame: 0xc4c9c6 }); s.position.set(62, 20.0, -1.2); front.add(s); const over = neon('SORANE 2', { h: 0.95, face: 0xffffff, side: 0xcfe0ff }); over.scale.z = 0.3; over.position.set(34, 5.9, 0.72); front.add(over);
    const b = mesh(new THREE.BoxGeometry(13.6, 3.7, 0.5), [0, 0, 0, 0, 1, 0].map((i) => i ? flash(once('blue store board', () => canvasTex(768, 208, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#2f6fc4'); l.addColorStop(1, '#1f57a6'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f8ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 118px "Poiret One", Futura, "Century Gothic", sans-serif'; g.fillText('SORANE 2', w / 2, h * 0.54, w * 0.86); })), 0.25) : once('blue edge', () => new THREE.MeshStandardMaterial({ color: 0x1b4a8e, roughness: 0.6 }))), -49, 31.6, 0.2); b.name = 'the store\'s name'; front.add(b); }
  { const t = once('blind hem', () => canvasTex(512, 48, (g, w, h) => { g.fillStyle = '#1d9dbd'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3fbff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 30px Futura, "Century Gothic", sans-serif'; g.fillText('S O R A N E   2', w / 2, h * 0.54); })), o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.58), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), hems.length), M = new THREE.Matrix4(); hems.forEach(([x, y, z, w], i) => o.setMatrixAt(i, M.makeScale(w, 1, 1).setPosition(x, y, z + 0.01))); o.name = 'names on the blinds'; o.receiveShadow = true; o.computeBoundingSphere(); front.add(o); }
  put(front, X, WALL, 0, PI / 2); seen.push(front); yield;
  { const q = new Skin(), n = store(q, r), g = new THREE.Group(); g.add(q.mesh('the store', skin), ...n); g.name = 'the store behind the station'; put(g, X + 58 + STORE.w / 2, WALL + 3 + STORE.d / 2, 0, PI / 2); seen.push(g); } yield;
  // ---- the ground
  const water = { value: wet }, less = { value: wet * 0.55 }; const lay = ground({ sm }), slab = (u0, u1, s0, s1, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(s1 - s0, u1 - u0).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, (u0 + u1) / 2, (s0 + s1) / 2, y); }, stone = damp(lay(SLABS, { colour: 0xd6d2ca, name: 'south exit slabs' }), water);
  slab(A - 60, Z + 220, KERB + 0.3, WALL, 0, stone, 'pavement'); slab(X - HALF, X + HALF, WALL, WALL + DEEP_, 0.004, damp(lay(SLABS, { colour: 0xd0c4ac, name: 'hall floor' }), less), 'floor of the hall'); slab(A - 60, Z + 500, KERB - ROADW - 60, KERB + 0.3, LOW, damp(lay(ROAD, { colour: 0x99968f, name: 'south exit road' }), water), 'road'); slab(A - 60, Z + 100, KERB - ROADW - 30, KERB - ROADW, 0.02, stone, 'the other pavement');
  { const red = damp(lay(ROAD, { colour: 0xa85a4c, name: 'red lane' }), water); red.polygonOffset = true; red.polygonOffsetFactor = -1; for (const e of [0, 1]) for (const [p, q] of [[A, X + OVER[0] - 3], [X + OVER[1] + 3, Z]]) slab(p, q, e ? KERB - ROADW + 0.5 : KERB - 5.2, e ? KERB - ROADW + 5.2 : KERB - 0.5, LOW + 0.012, red, 'red lane'); } way(W, B0, B1, { kind: 'city', y: 0.03 }); yield;
  const lane = (i) => KERB - 5.2 - i * 5, MID = KERB - ROADW / 2; { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }, [a, b] = OVER.map((v) => X + v); for (let s = KERB - 1.2; s > KERB - ROADW + 0.8; s -= 1.95) bar((a + b) / 2, s, 0.98, b - a); for (const [u, e] of [[a - 3.2, -1], [b + 3.2, 1]]) bar(u, e > 0 ? (KERB + MID) / 2 : (KERB - ROADW + MID) / 2, ROADW / 2 - 1.6, 0.85); for (const [p, q] of [[A, a - 3], [b + 3, Z + 200]]) { for (const s of [lane(0), KERB - ROADW + 5.2]) bar((p + q) / 2, s, 0.22, q - p); for (const s of [lane(1), lane(2), KERB - ROADW + 10.2, KERB - ROADW + 15.2]) for (let u = p; u < q; u += 10) bar(u, s, 0.22, 5.2); }
    for (const [u0, e] of [[b + 13, -1], [a - 13, 1], [b + 52, -1]]) for (let i = 0; i < 3; i++) arrow(S, at, RY, u0, e < 0 ? lane(i) - 2.5 : KERB - ROADW + 7.7 + i * 5, e > 0); const o = paint(S, worn(sm)); W.add(o, 0, 0, { y: LOW + 0.024 }); }
  { const Y = [], bar = (u, s, w, d) => { const q = at(u, s); Y.push([q.x, q.z, w, d, RY]); }; for (let u = A; u < Z; u += 1.05) bar(u, WALL - 5.4, 0.92, 0.95); for (let s = WALL - 6.4; s > KERB + 2.6; s -= 1.05) if (W.gap(at(X + 4, s).x, at(X + 4, s).z) > 2.6) bar(X + 4, s, 0.95, 0.92); W.add(stripes(Y, { colour: 0xe0ae2c, name: 'the yellow line one follows' }), 0, 0, { y: 0.022 }); W.add(manholes((u, s) => at(u, MID + s), RY, r, -20, len + 60, () => 14), 0, 0, { y: LOW + 0.02 }); } yield;
  // ---- the kerb and its rail, open where one crosses; the island between the two halves of the road; the lamps; the lights
  { const L = [], M = []; for (let u = A; u < Z + 60; u += 6) if (abs(u - X - 4) > 11.2) { for (const s of [KERB, KERB - ROADW]) { const q = at(u, s); L.push([q.x, s === KERB ? 0 : 0.02, q.z, RY]); } } W.many(graniteKerb(), L).forEach((m) => { m.name = 'granite kerb with a rail'; seen.push(m); }); for (let u = A; u < Z + 60; u += 6) if (abs(u - X - 4) > 11.2) { const q = at(u, MID); M.push([q.x, LOW, q.z, RY]); }
    const i = new Kit(4); i.add(box(1.5, 0.5, 5.98, 0.04), 0xa7a39b, FLAT, 0, 0.25, 0); for (const z of [-2, 0, 2]) i.add(box(0.12, 0.16, 0.12, 0.02), 0xf0a020, GLAZE, 0, 0.58, z); const o = craft(i.geo(0)); o.name = 'the island'; W.many(o, M); const P = []; for (const u of [X - 52, X - 14, X + 24, X + 62, X + 100]) for (const [s, t] of [[KERB + 0.95, -PI / 2], [KERB - ROADW - 0.95, PI / 2]]) { const q = at(u, s); if (W.clear(q.x, q.z, { hw: 0.4, H: 21 })) P.push([q.x, 0, q.z, RY + t]); } W.many(lampPost(), P).forEach((m) => seen.push(m)); }
  // (the cars have red: one looks at those that come toward us, one at those that go our way; where the first would stand before the lens it stands on the island)
  { const u = X + OVER[0] - 4.5, near = [KERB + 1.5, MID].find((s) => W.clear(at(u, s).x, at(u, s).z, { hw: 0.5, H: 13 })) ?? MID; for (const [v, s, t] of [[u, near, 0], [X + OVER[1] + 4.5, KERB - ROADW - 1.2, PI]]) { const o = stoplight({ arm: 9, go: 2, walk: [PI / 2] }); seen.push(put(v === u ? o : o.clone(), v, s, 0, t)); } } { const o = truss(ROADW + WALL - KERB + 12); put(o, X + 92, (WALL + KERB - ROADW) / 2 - 3, 9.2); seen.push(o); } yield;
  // ---- further on the road goes down between young zelkovas
  { const L = []; for (let u = X + 104; u < Z + 90; u += 15) for (const s of [KERB + 2.4, KERB - ROADW - 2.4, ...(u > X + 62 + STORE.w ? [WALL - 8] : [])]) { const q = at(u + r() * 2.5, s); L.push([q.x, 0, q.z, r() * 6.3, LIFE * (0.86 + r() * 0.24)]); } broads(W, broad({ kind: 'keyaki', seed: 5, height: 9.5, wide: 3.6, hue: 0.36, rich: 0.8 }), L, { hard: false }); } yield;
  // ---- cars that wait for those who cross; bicycles by the rail
  { const stop = parked(W, { at, RY }, skin, { up: () => LOW, seen }), [a, b] = OVER.map((v) => X + v); let i = 0; for (let j = 0; j < 4; j++) for (let n = 0; n < 5; n++) { const s = j ? lane(j - 1) - 2.5 : KERB - 2.8, g = n * 11.5 + r() * 2.4; if (r() < 0.8) stop(b + 9.4 + g, s, PI, floor(r() * 8)); const s2 = KERB - ROADW + 2.8 + j * 4.9; if (j < 3 && r() < 0.72) stop(a - 9.4 - g, s2, 0, floor(r() * 8)); i++; } stop(b + 72, lane(1) - 2.5, PI, 0, true); stop(a - 74, KERB - ROADW + 7.7, 0, 1, true); }
  { const L = [[], [], [], []]; for (const [p, q] of [[X - 40, X - 17], [X + 22, X + 48]]) for (let u = p; u < q; u += 1.18 + r() * 0.25) { if (r() < 0.16) { u += 1.5 + r() * 3; continue; } const w = at(u, KERB + 2.0 + r() * 0.25); if (W.gap(w.x, w.z) > 2.6 && W.clear(w.x, w.z, { hw: 0.9, H: 2 })) L[floor(r() * 4)].push([w.x, 0, w.z, RY - PI / 2 + 0.35 + (r() - 0.5) * 0.2]); } [0x4a5a74, 0xd2d6d8, 0xb0483e, 0x4f8272].forEach((c, i) => L[i].length && W.many(bicycle(c), L[i]).forEach((m) => { m.name = 'bicycles by the rail'; })); } yield;
  // ---- people: out of the hall, along the front, over the road. The strip where somebody runs beside the line stays free
  { const L = [], who = (u, s, t, go, y = 0) => { const q = at(u, s); if (s < FACE - 0.8 && s > KERB || W.gap(q.x, q.z) < 2.4 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6 }) || L.some((v) => hypot(v[0] - q.x, v[1] - q.z) < 1.25)) return; L.push([q.x, q.z, RY + t, go, 0, undefined, y]); };
    for (let i = 0; i < 90 && L.length < 40; i++) who(X + (r() + r() - 1) * HALF * 0.9, WALL - 0.5 - r() * (WALL - FACE - 0.6), PI / 2 + PI * (r() < 0.75 ? 1 : 0) + (r() - 0.5) * 0.7 + PI, r() < 0.8 ? 1 : 0); for (let i = 0; i < 14; i++) who(X + (r() - 0.5) * HALF * 1.6, WALL + 2.6 + r() * 3.2, r() < 0.6 ? PI + PI / 2 + PI : PI / 2 + PI, 0); const n0 = L.length; for (let i = 0; i < 90 && L.length < n0 + 34; i++) who(-18 + r() * (len + 130), WALL - 1.6 - r() * (WALL - FACE - 1), r() < 0.5 ? 0 : PI, r() < 0.88 ? 1 : 0);
    const n1 = L.length; for (let i = 0; i < 80 && L.length < n1 + 26; i++) who(X + lerp(OVER[0] + 1, OVER[1] - 1, r()), KERB - 2 - r() * (ROADW - 4), r() < 0.5 ? PI / 2 : -PI / 2, 1, LOW); for (let i = 0; i < 10; i++) who(X + lerp(OVER[0] - 6, OVER[1] + 6, r()), KERB - ROADW - 2 - r() * 4, PI / 2, 0, 0.02); const all = crowd(W, L, { seed, wear: 'office' }); if (all) for (const o of [].concat(all)) if (o?.isObject3D) seen.push(o); } yield;
  // the screen over the gates goes on to its next picture with every bar
  W.each((b) => { const t = (b - B0) / 4, n = floor(t); cut.value = n - 1 + min(1, (t - n) * 9); }); reflects(W, seen, B0 - 1, B1 + 1); for (const u of [X - 14, X, X + 14]) { const q = at(u, WALL - 1.5); W.lamp(q.x, q.z, { colour: 0xffe2b0, reach: 13, k: 0.7, on: true }); }
  const drops = motes(W, { colour: 0xe4f0ff, seed: 2, size: 0.085, op: 0.8, drift: [0.15, -0.5, 0.1], spread: 2.4, up: 2.6 }); let n = 0; for (const q of corners(B0 + 0.3 * K, B1)) { const i = n++ * 4 + 2, p = q.ahead(0.6); W.onTap(q.beat, () => { gates.open(i); drops.burst(p.x, 0.12, p.z, 14); }); }
  return { at, len, X, face: FACE, RY };
}
