// The paint of the passers-by (folk.js). Everything that is drawn on them, seams, pockets, folds, faces, lies on one sheet that is
// painted while the level loads; the card cuts its soft marks sharp again, so a line stays a line however near the camera is.
// The light is the one all drawn people of this level have (ink.js): two tones with a hard edge between them.
//
//   CELL.shirt               where a drawing lies on the sheet: [left, bottom, width, height]
//   paint(R)                 the materials for people on the skeleton R (folkrig.js): { skin, edge, depth, film }      film: the clear plastic of an umbrella, laid over the picture
//   VERT                     its head says what the card wants to know of each person
import * as THREE from 'three';
import { once, rng } from 'models/core.js';
import { SKY } from '../engine/skies.js';
import { LOOK } from '../engine/look.js';
import { SKIN, EDGE } from './ink.js';
import { secAt, START, END } from '../engine/path.js';
import { WIDE, J } from './folkrig.js';

const W = 1024, H = 1536, { PI, sin, cos, abs, max, min, round, floor } = Math;
// ---------------------------------------------------------------- where everything lies: x, y from the top left corner, width, height
const AT = {}; ['tee', 'shirt', 'knit', 'blouse', 'hoodie', 'suit', 'blazer', 'coat', 'trench', 'cardi', 'robe', 'robelow', 'polo', 'tight', 'chef', 'apron'].forEach((k, i) => { AT[k] = [i % 4 * 256, floor4(i) * 192, 256, 192]; });
function floor4(i) { return Math.floor(i / 4); }
Object.assign(AT, { sleeve: [0, 768, 64, 192], shirtsleeve: [64, 768, 64, 192], knitsleeve: [128, 768, 64, 192], coatsleeve: [192, 768, 64, 192], slacks: [256, 768, 128, 192], jeans: [384, 768, 128, 192], skirt: [512, 768, 256, 192], pleat: [768, 768, 256, 192] });
Object.assign(AT, { belt: [0, 960, 128, 64], ear: [128, 960, 64, 64], neck: [192, 960, 64, 64], lapel: [256, 960, 64, 64], loafer: [320, 960, 128, 64], sneaker: [448, 960, 128, 64], sock: [576, 960, 64, 64], bag: [640, 960, 128, 64], pack: [768, 960, 128, 64], obi: [896, 960, 128, 64] });
export const EYES = 8, EYE = [128, 104], MOUTHS = 8;           // a row of eyes for each state: open, looking down, shut, smiling
export const CELL = Object.fromEntries(Object.entries(AT).map(([k, [x, y, w, h]]) => [k, [(x + 1) / W, (y + h - 1) / H, (w - 2) / W, -(h - 2) / H]]));

// ---------------------------------------------------------------- the pencil. Three layers in red, green and blue: shade (folds), ink (lines), the second colour.
// Marks are soft: half way up is their edge, and it takes R dots from nothing to full
const R = 4.5;
class Pencil {
  constructor(g, [x, y, w, h]) { Object.assign(this, { g, x, y, w, h }); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'lighten'; g.lineCap = 'round'; g.lineJoin = 'round'; }
  done() { this.g.restore(); }
  p([a, b]) { return [this.x + a * this.w, this.y + (1 - b) * this.h]; }
  col(ch, v) { const c = round(max(0, min(1, v)) * 255); this.g.strokeStyle = this.g.fillStyle = ch === 0 ? `rgb(${c},0,0)` : ch === 1 ? `rgb(0,${c},0)` : `rgb(0,0,${c})`; }
  path(P, close) { const g = this.g, Q = P.map(q => this.p(q)); g.beginPath(); g.moveTo(...Q[0]); if (Q.length === 2) g.lineTo(...Q[1]); else for (let i = 0; i < Q.length - (close ? 0 : 1); i++) { const n = Q.length, a = Q[close ? (i - 1 + n) % n : max(0, i - 1)], b = Q[i % n], c = Q[(i + 1) % n], d = Q[close ? (i + 2) % n : min(n - 1, i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } }
  // a line w dots thick
  line(P, w = 2, ch = 1, k = 1) { this.path(P); for (let i = 0; i <= 7; i++) { const v = i / 7, q = w + R * (1 - 2 * v); if (q <= 0) break; this.g.lineWidth = q; this.col(ch, v * k); this.g.stroke(); } }
  // straight from corner to corner
  poly(P, w = 2, ch = 1, k = 1) { for (let i = 0; i < P.length - 1; i++) this.line([P[i], P[i + 1]], w, ch, k); }
  area(P, ch = 0, k = 1) { this.path(P, true); for (let i = 0; i <= 4; i++) { this.g.lineWidth = R * (1 - i / 4) + 0.01; this.col(ch, i / 8 * k); this.g.stroke(); } this.col(ch, k); this.g.fill(); }
  // a fold: pointed at both ends, w dots wide at its thickest (at `fat` of its length)
  fold(P, w = 7, fat = 0.4, ch = 0, k = 1) { const n = 14, at = (t) => { const s = t * (P.length - 1), i = min(P.length - 2, Math.floor(s)), f = s - i, q = (j) => P[max(0, min(P.length - 1, j))], c = (a) => 0.5 * (2 * q(i)[a] + (q(i + 1)[a] - q(i - 1)[a]) * f + (2 * q(i - 1)[a] - 5 * q(i)[a] + 4 * q(i + 1)[a] - q(i + 2)[a]) * f * f + (3 * q(i)[a] - q(i - 1)[a] - 3 * q(i + 1)[a] + q(i + 2)[a]) * f ** 3); return [c(0), c(1)]; }, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, a = at(t), b = at(min(1, t + 0.03)), c = at(max(0, t - 0.03)), dx = (b[0] - c[0]) * this.w, dy = (b[1] - c[1]) * this.h, l = Math.hypot(dx, dy) || 1, r = w / 2 * (t < fat ? sin(t / fat * PI / 2) : cos((t - fat) / (1 - fat) * PI / 2)); A.push([a[0] - dy / l * r / this.w, a[1] + dx / l * r / this.h]); B.push([a[0] + dy / l * r / this.w, a[1] - dx / l * r / this.h]); } this.area([...A, ...B.reverse()], ch, k); }
  both(f) { f((x) => x); f((x) => 1 - x); }
  dot(q, r, ch = 1, k = 1) { const [x, y] = this.p(q), g = this.g; for (let i = 0; i <= 7; i++) { const v = i / 7, s = r + R / 2 * (1 - 2 * v); if (s <= 0) break; this.col(ch, v * k); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } }
  oval([a, b], rx, ry, ch = 1, k = 1, turn = 0) { const [x, y] = this.p([a, b]), g = this.g; for (let i = 0; i <= 7; i++) { const v = i / 7, s = R / 2 * (1 - 2 * v); if (rx + s <= 0 || ry + s <= 0) break; this.col(ch, v * k); g.beginPath(); g.ellipse(x, y, rx + s, ry + s, turn, 0, 7); g.fill(); } }
}

// ---------------------------------------------------------------- the drawings. On a torso the middle of the front is at 0.5, its sides at 0.25 and 0.75; up is up
const chest = (p, k = 1) => { p.both(m => { p.fold([[m(0.262), 0.735], [m(0.325), 0.675], [m(0.405), 0.655]], 5 * k, 0.15); p.fold([[m(0.255), 0.66], [m(0.310), 0.575], [m(0.360), 0.460]], 4.5 * k, 0.2); }); };
const waist = (p, k = 1) => { p.fold([[0.262, 0.375], [0.340, 0.300], [0.455, 0.310]], 6 * k, 0.2); p.fold([[0.742, 0.325], [0.660, 0.235], [0.570, 0.245]], 6 * k, 0.2); p.fold([[0.256, 0.235], [0.325, 0.165], [0.420, 0.160]], 5 * k, 0.2); p.fold([[0.735, 0.465], [0.675, 0.395], [0.610, 0.395]], 4.5 * k, 0.2); };
const back = (p, k = 1) => { for (const s of [0, 1]) { const m = (x) => s ? 1 - x : x; p.fold([[m(0.20), 0.70], [m(0.13), 0.60], [m(0.085), 0.47]], 8 * k, 0.3); p.fold([[m(0.215), 0.33], [m(0.13), 0.27], [m(0.04), 0.29]], 8 * k, 0.35); } };
// a jacket from behind, as the camera mostly sees it: the seam down its middle (not quite at the edge of the cell, or nobody sees it), the slit below it (that of a coat is longer), what pulls from under the arms
const rear = (p, slit = 1) => { p.poly([[0.009, 0.92], [0.009, 0.0]], 2.2); p.fold([[0.012, -0.04], [0.011, 0.13 * slit], [0.004, 0.25 * slit]], 6.5, 0.1); p.fold([[0.236, 0.690], [0.185, 0.645], [0.125, 0.640]], 6, 0.12); p.fold([[0.764, 0.675], [0.815, 0.620], [0.880, 0.610]], 6, 0.12); p.fold([[0.232, 0.600], [0.195, 0.565], [0.160, 0.565]], 4.5, 0.12); p.fold([[0.768, 0.585], [0.805, 0.545], [0.840, 0.540]], 4.5, 0.12); };
const buttons = (p, y0, y1, n, x = 0.5, r = 1.6) => { for (let i = 0; i < n; i++) p.dot([x, y0 + (y1 - y0) * i / (n - 1)], r); };
const bend = (p, k = 1) => { p.fold([[0.51, 0.468], [0.37, 0.516], [0.20, 0.524]], 4.2 * k, 0.16); p.fold([[0.49, 0.552], [0.39, 0.580], [0.30, 0.574]], 3.0 * k, 0.2); p.line([[0.66, 0.520], [0.78, 0.488], [0.92, 0.500]], 0.9, 1, 0.8); p.fold([[0.32, 0.97], [0.24, 0.85], [0.18, 0.66]], 4.4 * k, 0.15); p.fold([[0.72, 0.95], [0.80, 0.83], [0.83, 0.66]], 4.2 * k, 0.15); };        // (a sleeve: 0.25 its front, v = 0 the shoulder)
const DRAW = {
  tee: (p) => { chest(p); waist(p); back(p); p.line([[0, 0.045], [1, 0.045]], 1.2); p.line([[0, 0.955], [0.25, 0.965], [0.5, 0.945], [0.75, 0.965], [1, 0.955]], 1.4); },
  shirt: (p) => { chest(p, 0.9); waist(p, 1.1); back(p); p.poly([[0.512, 0], [0.512, 1]], 1.3); buttons(p, 0.06, 0.90, 6); p.poly([[0.425, 0.735], [0.345, 0.735], [0.345, 0.585], [0.385, 0.560], [0.425, 0.585], [0.425, 0.735]], 1.3); p.line([[0, 0.80], [0.12, 0.79], [0.24, 0.82]], 1.2); p.line([[1, 0.80], [0.88, 0.79], [0.76, 0.82]], 1.2); },
  knit: (p) => { chest(p, 1.2); waist(p, 1.3); back(p, 1.2); p.line([[0, 0.085], [1, 0.085]], 1.6); for (let i = 0; i < 64; i++) p.poly([[i / 64, 0], [i / 64, 0.075]], 0.7, 1, 0.62); p.line([[0, 0.925], [0.25, 0.945], [0.5, 0.905], [0.75, 0.945], [1, 0.925]], 1.5); },
  blouse: (p) => { p.both(m => { p.fold([[m(0.418), 0.985], [m(0.402), 0.82], [m(0.418), 0.62]], 4.5, 0.12); p.fold([[m(0.345), 0.965], [m(0.338), 0.82], [m(0.362), 0.68]], 4, 0.12); p.fold([[m(0.262), 0.70], [m(0.325), 0.615], [m(0.405), 0.590]], 5, 0.15); p.fold([[m(0.335), 0.0], [m(0.352), 0.16], [m(0.342), 0.34]], 6, 0.12); p.fold([[m(0.432), 0.0], [m(0.424), 0.13], [m(0.436), 0.27]], 5, 0.12); p.fold([[m(0.268), 0.0], [m(0.280), 0.17], [m(0.258), 0.38]], 6, 0.12); }); back(p); p.poly([[0.512, 0], [0.512, 1]], 1.2); buttons(p, 0.1, 0.92, 7, 0.5, 1.3); },
  hoodie: (p) => { chest(p, 1.3); waist(p, 1.2); back(p, 1.3); p.line([[0, 0.090], [1, 0.090]], 1.8); for (let i = 0; i < 56; i++) p.poly([[i / 56, 0], [i / 56, 0.080]], 0.8, 1, 0.65); p.poly([[0.405, 0.095], [0.385, 0.240], [0.430, 0.385], [0.570, 0.385], [0.615, 0.240], [0.595, 0.095]], 1.6); p.line([[0.470, 0.93], [0.467, 0.80], [0.472, 0.700]], 2.6, 2); p.line([[0.530, 0.93], [0.533, 0.82], [0.528, 0.725]], 2.6, 2); },
  suit: (p) => { p.both(m => { p.fold([[m(0.285), 0.71], [m(0.330), 0.66], [m(0.375), 0.64]], 6, 0.25); p.line([[m(0.325), 0.63], [m(0.340), 0.42], [m(0.345), 0.26]], 1.2); p.poly([[m(0.285), 0.225], [m(0.400), 0.205], [m(0.400), 0.165], [m(0.285), 0.185], [m(0.285), 0.225]], 1.4); p.line([[m(0.215), 0.70], [m(0.165), 0.55], [m(0.150), 0.30], [m(0.150), 0.0]], 1.2); p.fold([[m(0.265), 0.44], [m(0.330), 0.385], [m(0.420), 0.400]], 7, 0.3); }); p.poly([[0.405, 0.655], [0.335, 0.668]], 1.8); p.fold([[0.20, 0.38], [0.11, 0.335], [0.02, 0.35]], 7); p.fold([[0.80, 0.35], [0.89, 0.30], [0.98, 0.32]], 7); p.dot([0.492, 0.415], 2.2); p.dot([0.494, 0.290], 2.2); rear(p); },
  blazer: (p) => { DRAW.suit(p); { const X = 0.368, Y = 0.700, S = [[-1, 1], [-0.5, 0.92], [0, 1.08], [0.5, 0.92], [1, 1], [0.98, 0.1], [0.72, -0.55], [0, -1.15], [-0.72, -0.55], [-0.98, 0.1]].map(([x, y]) => [X + x * 0.027, Y + y * 0.044]); p.area(S, 2); p.line([...S, S[0]], 1.0, 1, 0.9); p.line([[X - 0.020, Y + 0.012], [X, Y - 0.006], [X + 0.020, Y + 0.012]], 1.6); } },
  coat: (p) => { p.both(m => { p.fold([[m(0.285), 0.80], [m(0.330), 0.765], [m(0.385), 0.755]], 6, 0.25); p.poly([[m(0.300), 0.455], [m(0.385), 0.425], [m(0.385), 0.395], [m(0.300), 0.425], [m(0.300), 0.455]], 1.5); p.fold([[m(0.270), 0.62], [m(0.335), 0.575], [m(0.425), 0.590]], 8, 0.3); }); for (const [x, h, w] of [[0.330, 0.36, 9], [0.262, 0.45, 8], [0.136, 0.36, 10], [0.196, 0.24, 6], [0.676, 0.29, 8], [0.734, 0.48, 9], [0.858, 0.43, 8], [0.800, 0.26, 7]]) p.fold([[x - 0.004, -0.12], [x + 0.004, h * 0.42], [x - 0.008, h]], w, 0.24); rear(p, 1.6); p.both(m => { p.poly([[m(0), 0.590], [m(0.098), 0.590], [m(0.098), 0.545], [m(0), 0.545]], 1.6); p.dot([m(0.086), 0.567], 2.2); }); buttons(p, 0.40, 0.70, 3, 0.488, 2.6); },
  trench: (p) => { DRAW.coat(p); buttons(p, 0.45, 0.76, 4, 0.555, 2.6); p.line([[0, 0.555], [1, 0.555]], 1.4); p.line([[0, 0.605], [1, 0.605]], 1.4); p.poly([[0.455, 0.545], [0.455, 0.615], [0.505, 0.615], [0.505, 0.545], [0.455, 0.545]], 2.2); p.line([[0.27, 0.90], [0.36, 0.80], [0.47, 0.78]], 1.4); },
  cardi: (p) => { chest(p, 1.1); waist(p, 1.2); back(p, 1.1); p.line([[0, 0.075], [1, 0.075]], 1.5); buttons(p, 0.07, 0.60, 5, 0.478, 2.4); p.poly([[0.300, 0.33], [0.390, 0.32], [0.390, 0.12]], 1.4); p.poly([[0.700, 0.33], [0.610, 0.32], [0.610, 0.12]], 1.4); },
  // a yukata above and below its sash: the left side lies over the right one, its edge runs straight down
  robe: (p) => { p.both(m => { p.fold([[m(0.285), 0.62], [m(0.335), 0.575], [m(0.40), 0.560]], 7, 0.3); p.fold([[m(0.275), 0.34], [m(0.320), 0.22], [m(0.315), 0.08]], 9, 0.15); p.fold([[m(0.360), 0.30], [m(0.385), 0.18], [m(0.375), 0.05]], 7, 0.15); p.fold([[m(0.185), 0.45], [m(0.155), 0.28], [m(0.165), 0.08]], 9, 0.15); p.fold([[m(0.09), 0.40], [m(0.075), 0.25], [m(0.08), 0.08]], 7, 0.15); }); p.poly([[0.009, 1], [0.009, 0]], 1.9); },
  robelow: (p) => { p.line([[0.545, 1.0], [0.560, 0.60], [0.575, 0.0]], 2.0); p.fold([[0.533, -0.12], [0.522, 0.26], [0.495, 0.72]], 11, 0.2); p.fold([[0.592, -0.12], [0.600, 0.19], [0.625, 0.55]], 9, 0.22); p.both(m => { p.fold([[m(0.252), -0.12], [m(0.262), 0.25], [m(0.245), 0.66]], 10, 0.2); p.fold([[m(0.330), 0.98], [m(0.320), 0.84], [m(0.300), 0.72]], 8, 0.15); p.fold([[m(0.132), -0.12], [m(0.142), 0.20], [m(0.125), 0.55]], 10, 0.22); p.fold([[m(0.20), 0.98], [m(0.195), 0.85], [m(0.21), 0.74]], 7, 0.15); }); p.poly([[0.009, 1], [0.009, 0]], 1.9); p.line([[0, 0.022], [1, 0.022]], 1.2); },
  polo: (p) => { chest(p); waist(p); back(p); p.poly([[0.488, 0.94], [0.488, 0.72], [0.512, 0.72], [0.512, 0.94]], 1.3); buttons(p, 0.77, 0.90, 3, 0.5, 1.4); p.line([[0, 0.05], [1, 0.05]], 1.2); },
  // a narrow skirt: darts at the waist, seams at the sides and down the back, where it is slit; it is drawn tight over the lap, and falls in a little between the thighs
  tight: (p) => { p.both(m => { p.line([[m(0.392), 1.0], [m(0.386), 0.86]], 1.1); p.line([[m(0.105), 1.0], [m(0.112), 0.84]], 1.1); p.line([[m(0.25), 0.0], [m(0.25), 1.0]], 0.9, 1, 0.7); p.fold([[m(0.270), 0.680], [m(0.330), 0.630], [m(0.425), 0.620]], 3.0, 0.14); p.fold([[m(0.236), 0.600], [m(0.170), 0.540], [m(0.080), 0.535]], 3.2, 0.14); }); p.fold([[0.500, -0.08], [0.497, 0.24], [0.503, 0.52]], 6, 0.16); p.fold([[0.300, -0.08], [0.306, 0.16], [0.298, 0.34]], 4, 0.16); p.fold([[0.700, -0.08], [0.694, 0.14], [0.702, 0.30]], 4, 0.16); p.poly([[0.009, 1], [0.009, 0]], 1.9); p.fold([[0.012, 0.0], [0.010, 0.12], [0.004, 0.27]], 7, 0.08); p.line([[0, 0.045], [1, 0.045]], 1.2); },
  // two rows of buttons, the front laid over to one side; an apron (all of it, from edge to edge) with its folds and a pocket
  chef: (p) => { chest(p, 1.1); waist(p, 1.1); back(p, 1.1); p.line([[0.530, 0.985], [0.590, 0.900], [0.606, 0.760], [0.604, 0.0]], 1.8); for (const x of [0.438, 0.562]) buttons(p, 0.330, 0.850, 5, x, 2.3); p.line([[0, 0.045], [1, 0.045]], 1.2); p.line([[0, 0.80], [0.12, 0.79], [0.24, 0.82]], 1.2); p.line([[1, 0.80], [0.88, 0.79], [0.76, 0.82]], 1.2); },
  apron: (p) => { p.both(m => { p.fold([[m(0.455), -0.10], [m(0.445), 0.30], [m(0.462), 0.66]], 6, 0.18); p.fold([[m(0.335), -0.10], [m(0.350), 0.26], [m(0.375), 0.60]], 7, 0.18); p.fold([[m(0.200), -0.10], [m(0.225), 0.34], [m(0.270), 0.80]], 7, 0.18); p.fold([[m(0.080), -0.10], [m(0.105), 0.30], [m(0.150), 0.72]], 6, 0.18); }); p.poly([[0.545, 0.700], [0.545, 0.520], [0.560, 0.505], [0.655, 0.505], [0.670, 0.520], [0.670, 0.700], [0.545, 0.700]], 1.4); p.line([[0.545, 0.672], [0.670, 0.672]], 1.1); p.line([[0, 0.030], [1, 0.030]], 1.1); },
  // sleeves lie upside down on their cell: 0 is the shoulder
  sleeve: (p) => bend(p, 0.9), knitsleeve: (p) => { bend(p, 1.2); p.line([[0, 0.915], [1, 0.915]], 1.6); for (let i = 0; i < 16; i++) p.poly([[i / 16, 0.925], [i / 16, 1]], 0.8, 1, 0.62); },
  shirtsleeve: (p) => { bend(p); p.line([[0, 0.905], [1, 0.905]], 1.5); p.dot([0.75, 0.95], 1.6); }, coatsleeve: (p) => { bend(p, 1.1); p.line([[0, 0.86], [1, 0.86]], 1.4); buttons(p, 0.90, 0.97, 3, 0.72, 1.5); },
  // a leg: 0 the front, 0.25 its outer side, 0.5 the back, further the inner side; up is up
  slacks: (p) => { p.poly([[0.0, 0], [0.0, 0.72]], 1.6); p.line([[0.015, 0], [0.015, 0.74]], 1.4); p.line([[0.25, 0], [0.25, 0.97]], 1.2); p.poly([[0.105, 0.985], [0.215, 0.845]], 1.7); p.fold([[0.0, 0.815], [0.055, 0.785], [0.130, 0.790]], 3.4, 0.10); p.fold([[0.46, 0.450], [0.37, 0.425], [0.27, 0.446]], 4, 0.3); p.line([[0.0, 0.080], [0.09, 0.058], [0.17, 0.076]], 0.9, 1, 0.8); p.fold([[0.48, 0.125], [0.37, 0.095], [0.27, 0.110]], 3.6, 0.15); p.poly([[0.355, 0.86], [0.445, 0.86]], 1.7); },
  jeans: (p) => { p.line([[0.25, 0], [0.25, 0.97]], 1.6); p.line([[0.265, 0], [0.265, 0.97]], 0.9); p.line([[0.085, 0.965], [0.115, 0.885], [0.215, 0.865]], 1.8); p.poly([[0.335, 0.905], [0.335, 0.790], [0.395, 0.765], [0.455, 0.790], [0.455, 0.905], [0.335, 0.905]], 1.7); p.fold([[0.0, 0.812], [0.060, 0.780], [0.140, 0.788]], 3.6, 0.10); p.line([[0.0, 0.762], [0.045, 0.732], [0.095, 0.726]], 0.9, 1, 0.85); p.fold([[0.47, 0.455], [0.37, 0.428], [0.26, 0.450]], 4.8, 0.3); p.fold([[0.46, 0.405], [0.37, 0.384], [0.28, 0.402]], 4.2, 0.3); for (const [y, w] of [[0.135, 3.4], [0.078, 3.8]]) { p.line([[0.0, y + 0.014], [0.08, y - 0.008], [0.17, y + 0.010]], 1.0, 1, 0.9); p.fold([[0.49, y + 0.022], [0.38, y], [0.27, y + 0.014]], w, 0.12); } p.line([[0, 0.022], [0.55, 0.022]], 1.6); },
  // (folds run out through the hem and come out of the band, no two of them alike; none ends in a round foot above the hem)
  skirt: (p) => { const r = rng(41); for (let i = 0; i < 14; i++) { const x = (i + 0.25 + 0.5 * r()) / 14, big = r(), h = 0.28 + 0.26 * r() + 0.34 * big; p.fold([[x + (r() - 0.5) * 0.02, -0.12], [x, h * 0.45], [x + (r() - 0.5) * 0.014, h]], 5 + 8 * big, 0.10); } for (let i = 0; i < 11; i++) { const x = (i + 0.2 + 0.6 * r()) / 11, l = 0.10 + 0.17 * r(); p.fold([[x, 1.05], [x + 0.003, 1 - l * 0.5], [x - 0.002, 1 - l]], 3.2 + 1.8 * r(), 0.10); } p.line([[0, 0.03], [1, 0.03]], 1.1); },
  pleat: (p) => { for (let i = 0; i < 24; i++) { const x = i / 24; p.poly([[x, 0], [x, 0.93]], 1.2); p.fold([[x + 0.012, -0.12], [x + 0.011, 0.36], [x + 0.005, 0.88]], 6, 0.1); } },
  belt: (p) => { p.poly([[0.488, 0], [0.488, 1]], 1.4); for (const x of [0.32, 0.68, 0.12, 0.88]) { p.poly([[x, 0], [x, 1]], 1.2); p.poly([[x + 0.02, 0], [x + 0.02, 1]], 1.2); } },
  ear: (p) => { p.fold([[0.30, 0.20], [0.24, 0.55], [0.44, 0.82], [0.70, 0.76]], 7, 0.5); p.fold([[0.52, 0.28], [0.42, 0.45], [0.55, 0.62]], 9, 0.4); },
  neck: () => {}, lapel: (p) => { p.poly([[0.5, 0], [0.5, 0.0]], 0); },
  loafer: (p) => { p.line([[0.40, 0], [0.40, 0.55], [0.44, 1]], 1.7); p.line([[0.52, 0], [0.54, 0.5], [0.52, 1]], 1.4); p.fold([[0.62, 0.7], [0.66, 0.4], [0.64, 0.1]], 5); },
  sneaker: (p) => { p.line([[0.74, 1], [0.70, 0.55], [0.74, 0.0]], 1.8); for (const x of [0.36, 0.43, 0.50, 0.57, 0.64]) p.line([[x, 0], [x - 0.01, 0.30]], 2.6, 2); p.line([[0.30, 0.95], [0.40, 0.42], [0.66, 0.34]], 1.5); p.area([[0.16, 0.95], [0.30, 0.55], [0.36, 0.60], [0.24, 0.98]], 2); p.line([[0.12, 1], [0.14, 0.45], [0.22, 0.0]], 1.5); },
  sock: (p) => { p.line([[0, 0.90], [1, 0.90]], 1.6); },
  bag: (p) => { for (const x of [0, 0.5]) { p.line([[x + 0.045, 0.66], [x + 0.045, 0.50], [x + 0.070, 0.462], [x + 0.25, 0.455], [x + 0.430, 0.462], [x + 0.455, 0.50], [x + 0.455, 0.66]], 1.7); p.poly([[x + 0.25, 0.485], [x + 0.25, 0.430]], 2.4, 2); } },
  pack: (p) => { p.line([[0.085, 0.45], [0.088, 0.55], [0.130, 0.605], [0.25, 0.615], [0.370, 0.605], [0.412, 0.55], [0.415, 0.45]], 1.5); p.poly([[0.09, 0.08], [0.09, 0.44], [0.41, 0.44], [0.41, 0.08], [0.09, 0.08]], 1.7); p.line([[0.09, 0.36], [0.41, 0.36]], 1.3); p.poly([[0.230, 0.385], [0.270, 0.385]], 1.6, 2); },
  obi: (p) => { p.line([[0, 0.50], [1, 0.50]], 3.4, 2); p.line([[0, 0.40], [1, 0.40]], 1.2); p.line([[0, 0.60], [1, 0.60]], 1.2); p.fold([[0.46, 0.92], [0.40, 0.78], [0.30, 0.74]], 6); p.fold([[0.55, 0.10], [0.62, 0.22], [0.72, 0.24]], 6); },
};
// ---- eyes, brows and mouths. An eye's cell is 52 by 42 mm, its middle at (0.46, 0.44), the nose to the left. 0 red: shade, green: ink, blue: iris; red and blue together: the white
const eye = (p, k, state) => {
  const [w, up, low, tilt, iris, lash, brow, bh, bend_, heavy] = [[24.0, 10.6, 5.0, 1.2, 8.2, 3.6, 2.4, 20.0, 3.0, 0], [24.5, 8.6, 4.4, 2.6, 7.4, 3.4, 2.2, 18.0, 2.6, 0], [23.0, 9.6, 5.2, -0.8, 8.2, 3.2, 2.4, 19.6, 3.4, 0.4], [22.5, 6.4, 3.4, 0.6, 6.2, 3.0, 3.6, 14.6, 1.6, 0], [22.0, 7.2, 3.8, -0.4, 6.4, 2.9, 3.9, 15.8, 2.2, 0.5], [22.5, 6.0, 3.4, 1.4, 6.0, 3.3, 3.4, 13.4, 1.0, 0.8], [24.0, 12.6, 6.6, 0.2, 9.8, 3.6, 2.3, 21.4, 3.0, 0], [21.0, 5.2, 2.8, -1.4, 5.4, 2.4, 2.2, 16.0, 2.6, 1]][k], cx = 0.46, cy = 0.40, X = (x) => cx + x / 52, Y = (y) => cy + y / 42.25, px = 128 / 52;
  const sq = state === 1 ? 0.46 : 1, U = (t) => [X(-w * 0.47 + w * t), Y(-1.2 + tilt * t + (up + 1.2) * sq * pow_(sin(PI * min(1, t * 1.02 + 0.02)), 0.72) * (1 - 0.12 * t))], L = (t) => [X(-w * 0.45 + w * 0.94 * t), Y(-1.4 + tilt * t - low * pow_(sin(PI * t), 0.8) * (0.7 + 0.5 * t))], T = [0, 0.12, 0.28, 0.45, 0.62, 0.80, 0.93, 1];
  if (state < 2) { const A = [...T.map(U), ...T.slice(1, -1).reverse().map(L)]; p.area(A, 0, 1); p.area(A, 2, 0.0); { const g = p.g; g.save(); p.path(A, true); g.clip(); const [ix, iy] = p.p([X(0.4), Y(state ? -1.6 : (up - low) * 0.28)]); p.col(2, 1); g.beginPath(); g.ellipse(ix, iy, iris * 0.86 * px / 1.12, iris * 1.16 * px / 1.12, 0, 0, 7); g.fill(); g.restore(); }
    p.fold(T.map(U).map(([x, y]) => [x, y + 0.2 / 42]), lash * px, 0.62, 1); p.fold([U(0.80), U(0.94), [X(w * 0.60), Y(tilt + (k < 3 || k === 6 ? 1.6 : -0.6))]], lash * px * 0.8, 0.4, 1); p.line([L(0.34), L(0.62), L(0.90)], 0.8 * px * 0.6, 1, 0.75); p.line([[X(-w * 0.36), Y(up * sq + 2.1)], [X(0), Y(up * sq + 3.6)], [X(w * 0.44), Y(up * sq + 1.8 + tilt)]], 0.7 * px * (heavy ? 1.2 : 0.8), 1, 0.72); }
  else { const s = state === 3 ? 1 : -1, C = [0, 0.25, 0.5, 0.75, 1].map(t => [X(-w * 0.47 + w * t), Y(-1.4 + tilt * t * 0.6 + s * (state === 3 ? 4.4 : 2.0) * sin(PI * t))]); p.fold(C, lash * px * 0.92, 0.6, 1); if (state === 2) p.line([[X(w * 0.45), Y(-1.2 + tilt)], [X(w * 0.58), Y(-0.6 + tilt)]], 1.6, 1); }
  { const y = bh * (state === 1 ? 0.96 : state === 3 ? 1.05 : 1); p.fold([[X(-w * 0.52), Y(y - (k === 3 || k === 5 ? 1.8 : 0.4))], [X(-w * 0.05), Y(y + bend_)], [X(w * 0.42), Y(y + bend_ * 0.7 + tilt * 0.5)], [X(w * 0.74), Y(y - bend_ * 0.7)]], brow * px * 1.15, 0.35, 1); }
  if (heavy) p.line([[X(-w * 0.40), Y(-low - 3.0)], [X(0), Y(-low - 4.6)], [X(w * 0.36), Y(-low - 3.4)]], 0.6 * px * heavy, 1, 0.66); if (k === 7) { p.line([[X(w * 0.62), Y(1)], [X(w * 0.85), Y(3)]], 1, 1, 0.7); p.line([[X(w * 0.62), Y(-1)], [X(w * 0.87), Y(-1.6)]], 1, 1, 0.7); }
};
const pow_ = (a, b) => Math.pow(max(0, a), b);
// a mouth's cell is 52 by 26 mm, its middle at (0.5, 0.5)
const MOUTH = [
  (p) => { p.fold([[0.355, 0.51], [0.44, 0.475], [0.5, 0.49], [0.56, 0.475], [0.645, 0.51]], 3.6, 0.5, 1); p.line([[0.455, 0.335], [0.545, 0.335]], 1.3, 1, 0.62); },
  (p) => { p.fold([[0.375, 0.545], [0.44, 0.485], [0.5, 0.47], [0.56, 0.485], [0.625, 0.545]], 3.6, 0.5, 1); p.line([[0.46, 0.33], [0.54, 0.33]], 1.2, 1, 0.6); },
  (p) => { p.fold([[0.40, 0.49], [0.5, 0.51], [0.60, 0.49]], 3.4, 0.5, 1); },
  (p) => { p.fold([[0.36, 0.47], [0.5, 0.505], [0.64, 0.47]], 4.0, 0.5, 1); p.line([[0.44, 0.31], [0.56, 0.31]], 1.5, 1, 0.68); },
  (p) => { p.area([[0.385, 0.57], [0.5, 0.545], [0.615, 0.57], [0.575, 0.40], [0.5, 0.355], [0.425, 0.40]], 2); p.fold([[0.36, 0.58], [0.5, 0.55], [0.64, 0.58]], 3.4, 0.5, 1); p.fold([[0.41, 0.44], [0.5, 0.345], [0.59, 0.44]], 2.6, 0.5, 1); },             // laughing, or talking
  (p) => { p.area([[0.455, 0.545], [0.5, 0.555], [0.545, 0.545], [0.54, 0.44], [0.5, 0.415], [0.46, 0.44]], 2); p.fold([[0.44, 0.55], [0.5, 0.565], [0.56, 0.55]], 2.8, 0.5, 1); p.fold([[0.45, 0.45], [0.5, 0.405], [0.55, 0.45]], 2.2, 0.5, 1); },
  (p) => { p.fold([[0.36, 0.50], [0.45, 0.48], [0.55, 0.485], [0.64, 0.46]], 3.6, 0.5, 1); p.line([[0.33, 0.58], [0.315, 0.44]], 1.1, 1, 0.6); p.line([[0.67, 0.58], [0.685, 0.44]], 1.1, 1, 0.6); },
  (p) => { p.fold([[0.42, 0.52], [0.5, 0.475], [0.58, 0.52]], 3.4, 0.5, 1); },
];
export const sheet = () => once('folk sheet', () => {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: false }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  for (const [k, r] of Object.entries(AT)) { const down = /sleeve/.test(k), p = new Pencil(g, r); if (down) { const q = p.p.bind(p); p.p = ([a, b]) => q([a, b]); } if (DRAW[k]) DRAW[k](p); p.done(); }
  for (let s = 0; s < 4; s++) for (let i = 0; i < EYES; i++) { const p = new Pencil(g, [i * EYE[0], 1024 + s * EYE[1], EYE[0], EYE[1]]); eye(p, i, s); p.done(); } for (let i = 0; i < MOUTHS; i++) { const p = new Pencil(g, [i * 128, 1440, 128, 64]); MOUTH[i](p); p.done(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.name = 'folk sheet'; return t; });

// ---------------------------------------------------------------- the card's side
// Of each person:  iA cloth (rgb), pattern (10 more: on the second cloth; 32 x more: he is changing, see FADE)      iB second cloth (rgb), metres a second (0: stays)      iH hair (rgb), his own number 0..1
//                  iK face + 16 x skin + 128 x gaze (0 ahead, 1 down, 2 smiling, 3 asleep) + 512 x the colour of his umbrella (HUES) + 8192 x how much snow lies on it (0..3), leather + 8 x how many hundredths he is smaller than the bones he is drawn on, kits as bits, how much he looks about (+ 2 or 4: at whom beside him)
//                  iM first row of his movement, how many rows (below 0: as many again behind them, for the way back) + 256 x (64 + how many times 2 cm he goes beside the one whose way it is), rounds a second (or, below 0, rounds a metre), the colour of ties and ribbons as 0xrrggbb (0: the second cloth's)
const JH = [J.head, ...J.back.flat(), ...J.tail, ...J.lock.flat()], J0 = min(...JH.slice(1)), J1 = max(...JH.slice(1));
export const LANE = { L: 10.4, R: 0.34 };
// the bends in it: a row of N for each who walks (folklanes.js): how far to the side, how much higher, turned by how much, and how long his stretch is. Which row is told with the row of his movement: iM.x = that + 4096 (this + 1)
// Behind the bends lie MORE places, for whoever changes what he does at one moment of the song (folkup.js; all 0: he goes on as he is):
//   [the second it begins, how long it takes (below 0: he turns in one piece, with whoever he holds), by how much he turns (100 more: the phone he has comes out of his
//   sleeve only then), round what point beside him], [first row of what he does from then on, how many rows, rounds a second, 0], [the same of the steps he turns
//   with: first row, how many, rounds in all, how much of them one sees]
export const N = 48, MORE = 3, BENDS = { value: new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType) }; BENDS.value.needsUpdate = true;
// their time: the second of the song, so that they walk as fast as people do in a slow song and in a quick one (the sky's own clock runs 1.4 a beat: world.js).
// Where a day flies past in a few beats (W.rush) they hurry with it, as in a film that runs too fast, but HURRY times as fast at most: at the pace of the clouds, forty times,
// each was somewhere else in every picture, and what one saw was a flicker (Jerry, the end of chapter 2). LAG: by how much they are behind the sky then; folk.js sets it for each picture
const HURRY = 3, HASTE = new WeakMap(), above = (W, b) => secAt(b + (W.haste ? W.haste(b) : 0) / 1.4);
export const LAG = { value: 0 }, NOW = { get value() { return secAt((SKY.wind.value - 240) / 1.4) - LAG.value; } };
// the same clock at beat b (asked for the first time when the whole level stands): it runs ahead of the song wherever they had to hurry, and stays ahead
export const clockAt = (W, b) => {
  let T = HASTE.get(W.root); if (!T) { T = [0]; for (let i = 0; i < (END - START) * 8; i++) { const a = START + i / 8, z = a + 1 / 8; T.push(T[i] + min(HURRY - 1, ((W.haste ? W.haste(z) - W.haste(a) : 0) / 1.4) * 8) * (secAt(z) - secAt(a))); } HASTE.set(W.root, T); }
  const u = max(0, min(T.length - 1.001, (b - START) * 8)), i = floor(u); return secAt(b) + T[i] + (T[i + 1] - T[i]) * (u - i); };
export const behind = (W, b) => above(W, b) - clockAt(W, b);
// Who is changing: over to a finer or a plainer shape, or because he comes or goes (folk.js). For FADE seconds both shapes are there, each with the dots that the other has not, more and more of the
// new one; so nobody is seen to change. It is told with the pattern of his cloth, 32 x changing(how, since), since on TICK's clock, which begins anew every ROUND seconds.
//   how   0 the new shape  1 the old one      2 only the line round him comes  3 it goes      4 he comes himself  5 he goes, with his shadow
export const FADE = 0.35, TICK = { value: 0 }, ROUND = 125, changing = (how, since) => 1 + how + 8 * floor((((since % ROUND) + ROUND) % ROUND) * 32);
// how far the tip of long hair goes in a gust of 1 (metres), and how much of that a hem and the bag of a sleeve do.  What hangs is the last of the joints: skirts, hair, a tail, locks, sleeves, a scarf
export const HANG0 = J.skirt[0][0], AIR = { reach: 0.06, hem: 0.50, bag: 0.50 };
const BLOW = { fkAT: LOOK.uLkT, fkAK: LOOK.uLkWindK, fkAD: LOOK.uLkWind };
export const VERT = `attribute vec4 aBone, aWgt, aA, aT, iA, iB, iH, iK, iM; uniform highp sampler2D fkT, fkP; uniform vec3 fkC; uniform float fkW, fkAT, fkAK; uniform vec2 fkAD; varying float vFkG; vec4 fk0, fk1, fk2, fkA, fkB, fkD; float fkHid, fkL, fkU, fkK, fkH;
  // how much of him is there. 2: all of him; else he is changing: from 0 to 1 as he comes, from 0 to -1 as he goes (line: this is the line round him; shade: this is his shadow)
  float fkGone(bool line, bool shade) { int c = int(iA.w) / 32 - 1; if (c < 0) return 2.0; int k = c & 7; if (shade ? k < 4 : !line && (k == 2 || k == 3)) return 2.0; float f = clamp(mod(fkW - float(c >> 3) / 32.0, ${ROUND}.0) / ${FADE.toFixed(2)}, 0.0, 1.0); return (k & 1) == 0 ? f : -f - 0.0001; }
  // what becomes of him at one moment: how far he is with it (fkU), and how much of him already is (fkK: his head is there first, his feet last)
  void fkThen() { int k = int(iM.x / 4096.0) - 1; fkA = k < 0 ? vec4(0.0) : texelFetch(fkP, ivec2(${N}, k), 0); fkU = fkK = 0.0; if (fkA.x <= 0.0 || skT <= fkA.x) return;
    fkU = min(1.0, (skT - fkA.x) / abs(fkA.y)); fkB = texelFetch(fkP, ivec2(${N + 1}, k), 0); fkD = texelFetch(fkP, ivec2(${N + 2}, k), 0); fkH = fkA.y < 0.0 ? 0.5 : clamp(position.y / 1.6, 0.0, 1.0); fkK = smoothstep(0.32 - 0.26 * fkH, 0.98 - 0.24 * fkH, fkU); }
  // (whoever walks comes to a stop by then: the seconds his way has taken him)
  float fkTime() { return fkU <= 0.0 ? skT : fkA.x + abs(fkA.y) * (fkU - 0.5 * fkU * fkU); }
  float fkSpin() { return fkU <= 0.0 ? 0.0 : (fkA.z > 50.0 ? fkA.z - 100.0 : fkA.z) * (fkA.y < 0.0 ? smoothstep(0.08, 1.0, fkU) : smoothstep(0.24 - 0.18 * fkH, 1.0 - 0.18 * fkH, fkU)); }
  // up and down a stretch of his own, two lanes with a small half circle at either end: across, along, where he looks, how far he has come
  vec4 fkWay() { if (iB.w <= 0.0) return vec4(0.0); const float R = ${LANE.R.toFixed(2)}, C = 3.14159265 * R; int k = int(iM.x / 4096.0) - 1; float L = fkL = k < 0 ? ${LANE.L.toFixed(2)} : texelFetch(fkP, ivec2(0, k), 0).w, s = fkTime() * iB.w + iH.w * 97.0, d = mod(s, 2.0 * (L + C));
    if (d < L) return vec4(R, d - L * 0.5, 0.0, s); if (d < L + C) { float a = (d - L) / R; return vec4(R * cos(a), L * 0.5 + R * sin(a), -a, s); } d -= L + C; if (d < L) return vec4(-R, L * 0.5 - d, 3.14159265, s); float a = (d - L) / R; return vec4(-R * cos(a), -L * 0.5 - R * sin(a), 3.14159265 - a, s); }
  // so much of the moment between these two rows. (Of two who hold hands the rows for the way back lie n further on; while he turns round he goes over from one to the other)
  void fkRows(int ra, int rb, float f, float k) { for (int i = 0; i < 4; i++) { float w = aWgt[i] * k; if (w <= 0.0) continue; int c = int(aBone[i] + 0.5) * 3; fk0 += w * mix(texelFetch(fkT, ivec2(c, ra), 0), texelFetch(fkT, ivec2(c, rb), 0), f); fk1 += w * mix(texelFetch(fkT, ivec2(c + 1, ra), 0), texelFetch(fkT, ivec2(c + 1, rb), 0), f); fk2 += w * mix(texelFetch(fkT, ivec2(c + 2, ra), 0), texelFetch(fkT, ivec2(c + 2, rb), 0), f); } }
  void fkRow(float r0, float n, float q, float w) { float f = fract(q) * n, a = floor(f); fkRows(int(r0 + a + 0.5), int(r0 + (a + 1.5 > n ? 0.0 : a + 1.0) + 0.5), f - a, w); }
  void fkPose() { fkThen(); int k = int(aA.y + 0.5) & 31; fkHid = k > 0 && ((int(iK.z) >> (k - 1)) & 1) == 0 || k == 7 && fkA.z > 50.0 && fkU < 0.42 ? 1.0 : 0.0; fk0 = fk1 = fk2 = vec4(0.0); if (fkHid > 0.5) return;
    float n = mod(abs(iM.y), 256.0), q = iM.z > 0.0 ? skT * iM.z + iH.w * 7.3 : (fkTime() * iB.w + iH.w * 97.0) * -iM.z + iH.w * 3.1, w = 1.0, f = fract(q) * n, a = floor(f), back = iM.y < 0.0 ? 0.5 - 0.5 * cos(fkWay().z) : 0.0; f -= a; float r0 = mod(iM.x, 4096.0); int ra = int(r0 + a + 0.5), rb = int(r0 + (a + 1.5 > n ? 0.0 : a + 1.0) + 0.5);
    if (fkU > 0.0) { float c = fkD.w * sin(3.14159265 * fkU); if (fkK > 0.002) fkRow(fkB.x, fkB.y, skT * fkB.z + iH.w * 7.3, fkK * (1.0 - c)); if (c > 0.002) fkRow(fkD.x, fkD.y, fkU * fkD.z, c); w = (1.0 - fkK) * (1.0 - c); if (w < 0.002) return; }
    if (back < 0.998) fkRows(ra, rb, f, back > 0.002 ? w - w * back : w); if (back > 0.002) fkRows(ra + int(n), rb + int(n), f, back < 0.998 ? w * back : w); }
  // everybody holds his head his own way, and looks about a little. Who has somebody beside him turns to him now and then (iK.w: 2 more: he is on the side of +x, 4 more: on the other)
  float fkLook() { float h = 0.0; for (int i = 0; i < 4; i++) { float b = aBone[i]; if (abs(b - ${J.head}.0) < 0.5 || (b > ${J0 - 0.5} && b < ${J1 + 0.5})) h += aWgt[i]; } float p = iH.w * 57.0, much = iK.w, to = 0.0; if (much > 1.5) { to = much > 3.5 ? -1.0 : 1.0; much -= 3.0 - to; to *= (0.10 + 0.52 * smoothstep(-0.30, 0.45, sin(skT * 0.83 + p * 2.3))) * cos(fkWay().z) * (1.0 - fkK); } much = mix(much, 0.30, fkK); return h * to + h * much * (0.55 * sin(p * 3.7) + 0.45 * smoothstep(-0.35, 0.35, sin(skT * 0.43 + p)) * sin(floor(skT * 0.43 / 6.2831853 + p) * 2.4 + p) + 0.25 * sin(skT * 0.29 + p * 1.7)); }
  void fkTurn(inout vec3 n, bool at) { float y = fkLook(); if (y != 0.0) { float c = cos(y), s = sin(y); vec2 o = vec2(0.0, at ? -0.012 : 0.0); n.xz -= o; n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s) + o; } }
  vec3 fkBend(float z) { int k = int(iM.x / 4096.0) - 1; if (k < 0) return vec3(0.0); float u = clamp(z / fkL + 0.5, 0.0, 1.0) * ${N - 1}.0, a = min(floor(u), ${N - 2}.0); return mix(texelFetch(fkP, ivec2(int(a), k), 0), texelFetch(fkP, ivec2(int(a) + 1, k), 0), u - a).xyz; }
  void fkGo(inout vec3 p) { float y = fkSpin(); if (y != 0.0) { float c = cos(y), s = sin(y), o = fkA.w, x = p.x - o; p.x = o + x * c + p.z * s; p.z = p.z * c - x * s; } if (iB.w <= 0.0) return; vec4 w = fkWay(); vec3 b = fkBend(w.y); float c = cos(w.z + b.z), s = sin(w.z + b.z), e = floor(abs(iM.y) / 256.0); p = vec3(p.x * c + p.z * s + w.x + b.x, p.y + b.y, p.z * c - p.x * s + w.y); if (e > 0.5) { e = (e - 64.0) * 0.02; p.xz += e * vec2(cos(b.z) - 1.0, -sin(b.z)); } }
  void fkGoN(inout vec3 n) { float a = fkSpin(); if (iB.w > 0.0) { vec4 w = fkWay(); a += w.z + fkBend(w.y).z; } if (a != 0.0) { float c = cos(a), s = sin(a); n = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); } }
  // the wind, the same that goes through grass and crowns, with the same gusts (engine/look.js). What hangs on him goes with it, the further down the more: hair, a skirt, a wide sleeve, a scarf's end.
  // It lifts them off him and never presses them into him. Where there is none (a room, a still night) a quarter of it is left: nobody keeps his head quite still
  void fkBlow(inout vec3 p) { float h = 0.0; for (int i = 0; i < 4; i++) { float b = floor(aBone[i] - ${HANG0}.0 + 0.5); if (b >= 0.0) h += aWgt[i] * (b < 36.0 ? (0.10 + 0.45 * mod(b, 3.0)) * (b < 24.0 ? ${AIR.hem.toFixed(2)} : 1.0) : (0.25 + 0.55 * mod(b, 2.0)) * (b > 39.5 && b < 43.5 ? ${AIR.bag.toFixed(2)} : 1.0)); } if (h < 0.02) return;
    mat4 m = modelMatrix * instanceMatrix; vec3 a = normalize(vec3(fkAD.x, 0.0, fkAD.y) * mat3(m)), c = normalize(vec3(position.x, 0.0, position.z + 0.011)), o = vec3(dot(fk0.xyz, c), dot(fk1.xyz, c), dot(fk2.xyz, c)); fkGoN(o);
    float f = dot(m[3].xz, vec2(0.37, 0.61)) + iH.w * 4.0 + position.x * 5.0, t = fkAT - 0.35 * h, g = 0.5 * sin(t * 1.9 + f * 3.1) + 0.22 * sin(t * 3.4 + f * 5.3) + 0.7 * max(sin(dot(m[3].xz, fkAD) * 0.2244 - t * 2.468), 0.0) + 0.2;
    a *= ${AIR.reach.toFixed(3)} * h * g * (0.25 + 0.75 * fkAK); p += a - o * min(0.0, dot(a, o)) * 0.9; }`;
// how high they are, in metres (LIFE and a little of everybody's own come on top), and how many dots high the picture is (folk.js keeps it). By that the line round somebody comes in slowly as he gets
// bigger, from nothing to its full width: so one does not see it when he goes over from a shape without a line to one that has it
export const TALL = { F: 1.58, M: 1.73, K: 1.15 }, SCREEN = { value: 1080 };
const COMES = (size) => ` { float px_ = projectionMatrix[1][1] * 0.5 * fkN * ${TALL[size].toFixed(2)} * length(instanceMatrix[1].xyz) / max(0.5, -(viewMatrix * modelMatrix * instanceMatrix * vec4(transformed, 1.0)).z); objectNormal *= smoothstep(125.0, 185.0, px_); }`;
const NORMAL = ` fkPose(); fkTurn(objectNormal, false); objectNormal = vec3(dot(fk0.xyz, objectNormal), dot(fk1.xyz, objectNormal), dot(fk2.xyz, objectNormal)); fkGoN(objectNormal);`;
// (hair under a cap gives way to it, toward the middle of the head, fkC: KIT.cap is number 9, bit 8)
const PLACE = ` { vec3 q = position; if (aA.y > 31.5 && ((int(iK.z) >> 8) & 1) == 1) q += (fkC - q) * floor(aA.y / 32.0) * 0.026; fkTurn(q, true); transformed = fkHid > 0.5 ? vec3(0.0, -0.5, 0.0) : vec3(dot(fk0, vec4(q, 1.0)), dot(fk1, vec4(q, 1.0)), dot(fk2, vec4(q, 1.0))) * (1.0 - floor(iK.y / 8.0 + 0.01) * 0.01); fkGo(transformed); if (fkHid < 0.5) fkBlow(transformed); }`;
// the colours of a person's parts: [in the light, in the shade]
const srgb = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const TONES = [[0xffe2d0, 0xe4aa96], [0xfddac2, 0xdca088], [0xf4caaa, 0xcc8e74], [0xe2b08a, 0xb27c62]], LEATHER = [[0x6b4a3c, 0x3a3034], [0x2e2c33, 0x2e2c33], [0xb98a5c, 0x8a5a40], [0xe9e3d8, 0xe9e3d8], [0x3c4a66, 0x2b3042], [0x9c3c3c, 0x5a2a30], [0x6d7a5a, 0x3a3034], [0xd9b9b0, 0x6e4a58]];             // [bag, shoes: none the colour of skin, or somebody goes barefoot]
// umbrellas (folkrain.js): mostly black, navy, grey and clear plastic, now and then something with a colour. LINED_: these have a pale line round their edge
export const HUES = { black: 0x25272f, navy: 0x27355a, grey: 0x565b69, steel: 0x7d8ba3, clear: 0xdfe9f2, red: 0x8c2d38, beige: 0xcbb694, green: 0x2f5348, ivory: 0xe8e2d6, rose: 0xb7838f, sky: 0x86a9c9, plum: 0x54395a };
const CLEAR = Object.keys(HUES).indexOf('clear'), PIPED = ['navy', 'red', 'rose', 'plum'].map(k => Object.keys(HUES).indexOf(k));
const COLOURS = `const vec3 HUE[${Object.keys(HUES).length}] = vec3[${Object.keys(HUES).length}](${Object.values(HUES).map(srgb).join(', ')});
  vec3 fkShade(vec3 c) { float l = dot(c, vec3(0.3, 0.55, 0.15)); return c * mix(vec3(0.50, 0.50, 0.57), vec3(0.68, 0.70, 0.775), smoothstep(0.02, 0.60, l)); }
  vec3 fkTrim() { if (iM.w < 0.5) return iB.rgb; float c = iM.w; return pow(vec3(floor(c / 65536.0), floor(mod(c, 65536.0) / 256.0), mod(c, 256.0)) / 255.0, vec3(2.2)); }
  void fkColours(out vec3 lit, out vec3 own, out vec3 two) { int s = int(aA.x + 0.5), l = int(mod(iK.y + 0.5, 8.0)), t = int(mod(floor(iK.x / 16.0), 8.0)); two = vec3(0.86, 0.87, 0.90); lit = vec3(0.5);
    if (s > 19) { int c = int(mod(floor(iK.x / 512.0), 16.0)); bool clear = c == ${CLEAR}; lit = s == 21 ? (clear ? vec3(0.66, 0.70, 0.75) : vec3(0.075, 0.078, 0.092)) : s == 23 ? (clear ? vec3(0.80, 0.83, 0.87) : c == 0 ? vec3(0.055, 0.050, 0.055) : vec3(0.25, 0.135, 0.070)) : HUE[c]; own = fkShade(lit); two = ${PIPED.map(k => `c == ${k}`).join(' || ')} ? lit * 0.35 + 0.42 : lit; return; }
    if (s == 0 || s == 12) { ${TONES.map((q, i) => `${i ? 'else ' : ''}if (t == ${i}) { lit = ${srgb(q[0])}; own = ${srgb(q[1])}; }`).join(' ')} two = vec3(0.40, 0.10, 0.09); return; }
    if (s == 1) { lit = iA.rgb; two = iB.rgb; } else if (s == 2) { lit = iB.rgb; two = iA.rgb; } else if (s == 3) { lit = iH.rgb; own = lit * vec3(0.50, 0.50, 0.56) + vec3(0.004, 0.005, 0.009); return; } else if (s == 4) { lit = vec3(0.90, 0.915, 0.94); two = iB.rgb; } else if (s == 19) lit = vec3(0.90, 0.915, 0.94); else if (s == 5) lit = vec3(0.045, 0.043, 0.055); else if (s == 11) { lit = vec3(0.84, 0.83, 0.81); two = iB.rgb; } else if (s == 9) lit = vec3(0.022, 0.024, 0.032); else if (s == 10) lit = vec3(0.62, 0.63, 0.66); else if (s == 13) lit = vec3(0.62, 0.46, 0.27); else if (s == 14) lit = vec3(0.80, 0.81, 0.84); else if (s == 15) lit = fkTrim(); else if (s == 16) lit = vec3(0.24, 0.020, 0.045); else if (s == 17) lit = vec3(0.78, 0.86, 0.90); else if (s == 18) lit = vec3(0.110, 0.052, 0.026);
    else if (s == 6 || s == 8) { ${LEATHER.map((q, i) => `${i ? 'else ' : ''}if (l == ${i}) lit = ${srgb(q[0])};`).join(' ')} two = vec3(0.72, 0.62, 0.36); } else if (s == 7) { ${LEATHER.map((q, i) => `${i ? 'else ' : ''}if (l == ${i}) lit = ${srgb(q[1])};`).join(' ')} }
    own = fkShade(lit); }`;
const PASS = ` { vec3 l, o, t; fkColours(l, o, t); vL = l; vO = o; v2 = t; vS = vec4(aA.x, aA.z / 255.0 * 2.0 - 1.0, position.y, aA.x > 19.5 ? floor(iK.x / 8192.0) : mod(iA.w, 32.0)); vF = vec4(mod(iK.x, 16.0), fkU > 0.4 ? 0.0 : mod(floor(iK.x / 128.0), 4.0), iH.w, transformed.y); vT = aT; vFkG = fkGone(false, false); }`;
// (which dots are his: by a noise in which one sees no pattern, another one sixty times a second, or he would seem to walk behind a net. That of his shadow stays as it is)
const SOME = (still) => `#include <clipping_planes_fragment>
  if (vFkG < 1.5) { float n_ = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy)${still ? '' : ' + 5.588238 * mod(floor(fkW * 60.0), 64.0)'}, vec2(0.06711056, 0.00583715)))); if (vFkG < 0.0 ? n_ < -vFkG : n_ >= vFkG) discard; }`;
const some = (s, still = false) => { s.uniforms.fkW = TICK; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFkG; uniform float fkW;').replace('#include <clipping_planes_fragment>', SOME(still)); };
const DECL = `\nvarying vec3 vColor; varying vec3 vL, vO, v2; varying vec4 vS, vF, vT;`;
// ---- what a dot of them looks like
const LOOKS = `
  uniform sampler2D fkS;
  vec3 fkCut(vec2 u, vec2 dx, vec2 dy) { vec2 z = vec2(${W}.0, ${H}.0); float d = max(length(dx * z), length(dy * z)), k = clamp(d * 0.17, 0.07, 0.5); return smoothstep(0.5 - k, 0.5 + k, textureGrad(fkS, u, dx, dy).rgb) * (1.0 - 0.6 * smoothstep(3.0, 9.0, d)); }
  // (eyes and mouths. The smaller a face is drawn, the less of a lash is left in any one dot: from far off the least trace of ink counts, or he looks at one without eyes)
  vec3 fkFar(vec2 u, vec2 dx, vec2 dy) { vec2 z = vec2(${W}.0, ${H}.0); float d = max(length(dx * z), length(dy * z)), f = smoothstep(9.0, 24.0, d), k = mix(clamp(d * 0.17, 0.07, 0.30), 0.17, f), m = mix(mix(0.5, 0.20, smoothstep(2.0, 9.0, d)), 0.11, f); return smoothstep(m - k * 0.6, m + k, textureGrad(fkS, u, dx, dy).rgb); }
  // patterns woven or printed on the cloth: p in metres
  float fkPrint(float id, vec2 p, out float gold) { gold = 0.0; float e = length(fwidth(p)) * 0.8, k = 0.0;
    #define EDG(d, w) (1.0 - smoothstep((w) - e, (w) + e, d))
    if (id < 1.5) k = 0.55 * EDG(abs(fract(p.x / 0.036) - 0.5) * 0.036, 0.0034);
    else if (id < 2.5 || (id > 3.5 && id < 4.5)) { float s = id < 2.5 ? 0.088 : 0.175; vec2 g = p / s; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 q = floor(g), h = fract(sin(vec2(dot(q, vec2(12.7, 31.1)), dot(q, vec2(26.9, 18.3)))) * 437.5); vec2 d = (fract(g) - 0.5 - (h - 0.5) * 0.34) * s; float r = length(d), a = atan(d.y, d.x) + h.x * 6.0, R = s * (0.25 + 0.13 * h.y) * (0.62 + 0.38 * abs(cos(a * 2.5))); k = EDG(r, R); gold = EDG(r, R * 0.24); if (id > 3.0) k *= 1.0 - 0.4 * EDG(abs(r - R * 0.62), 0.0035); }
    else if (id < 3.5) { vec2 g = vec2(p.x + p.y, p.x - p.y) / 0.085; vec2 d = abs(fract(g) - 0.5) * 0.085; k = 0.7 * max(EDG(0.0425 - max(d.x, d.y), 0.0040), EDG(length(d), 0.0080)); }
    else if (id < 5.5) { vec2 d = abs(fract(p / 0.082) - 0.5) * 2.0; k = 0.34 * smoothstep(0.5 - e * 20.0, 0.5 + e * 20.0, d.x) + 0.34 * smoothstep(0.5 - e * 20.0, 0.5 + e * 20.0, d.y); }
    else if (id < 6.5) k = 0.9 * EDG(abs(fract(p.y / 0.062) - 0.5) * 0.062, 0.0125);
    else { vec2 g = p / 0.050; g.x += 0.5 * mod(floor(g.y), 2.0); k = 0.85 * EDG(length(fract(g) - 0.5) * 0.050, 0.0080); }
    return k * (1.0 - smoothstep(0.016, 0.05, e) * 0.7); }
  vec3 fkMark = vec3(0.0), fkMore = vec3(0.0); float fkHair = 0.0, fkVeil = 1.0;
  float fkDot(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float fkWool(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fkDot(i), fkDot(i + vec2(1.0, 0.0)), f.x), mix(fkDot(i + vec2(0.0, 1.0)), fkDot(i + vec2(1.0)), f.x), f.y); }
  float fkLine(float d, float w, float e) { return clamp((w - d) / e + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / e); }
  // snow on the roof of an umbrella: a cap round the middle that has begun to slide, on one side further than on the other, and single flakes below it. p, v: where, 1 is the edge; a: round it, 0..8
  float fkSnow(vec2 p, float v, float a, float much, out float under) {
    float i = floor(a * 2.0), f = fract(a * 2.0), s = floor(vF.z * 61.0 + 0.5);        // (s: his own number, the same at every dot)
    f = f * f * (3.0 - 2.0 * f); float c = much * (0.10 + 0.19 * mix(fkDot(vec2(mod(i, 16.0), s)), fkDot(vec2(mod(i + 1.0, 16.0), s)), f)) + 0.09 * (fkWool(p * 13.0 + s) - 0.5) + 0.05 * (fkWool(p * 31.0 + s) - 0.5), w = fwidth(v) * 0.7 + 0.004;
    under = (1.0 - smoothstep(c, c + 0.05, v)); vec2 g = p * 15.0 + s, n = floor(g); float h = fkDot(n), r = 0.10 + 0.24 * h * h, e = length(fwidth(g)) * 0.6 + 0.01, many = much * (0.17 - 0.10 * v); vec2 d = fract(g) - 0.5 - (vec2(fkDot(n + 5.0), fkDot(n + 9.0)) - 0.5) * 0.5;
    return max(1.0 - smoothstep(c - w, c + w, v), mix((1.0 - smoothstep(r - e, r + e, length(d))) * step(fkDot(n + 13.0), many), many * 0.14, smoothstep(0.4, 1.0, e))) * step(0.5, much); }
  // the roof of an umbrella, vT.z round it (eight pieces), vT.w from its middle to its edge: the seam or the rib between two pieces, the hem, and what lies on it.
  // Of a clear one fkVeil says how much one sees of it: next to nothing where one looks straight through, more where it stands on edge
  void fkRoof(bool film, float facing, inout vec3 own, inout vec3 lit) {
    float v = vT.w, a = vT.z * 8.0, d = abs(fract(a + 0.5) - 0.5) * 0.40 * v, e = fwidth(d) + 1e-5, ev = fwidth(v) * 0.5 + 1e-5, rib = fkLine(d, film ? 0.0030 : 0.0022, e), hem = fkLine(abs(v - 0.975) * 0.5, film ? 0.0040 : 0.0026, ev), t = a * 0.785398, under = 0.0; vec2 p = vec2(cos(t), sin(t)) * v; bool above = gl_FrontFacing;
    float snow = above || film ? fkSnow(p, v, a, vS.w, under) : 0.0;
    if (film) { fkVeil = 0.13 + 0.30 * pow(1.0 - facing, 2.0) + 0.05 * v; float k = max(rib * 0.85, hem * 0.75); fkVeil = max(mix(fkVeil, 1.0, k), snow * 0.96); own = mix(own, vec3(0.62, 0.68, 0.76), k); lit = mix(lit, vec3(0.92, 0.95, 1.0), k); }
    else { float k = above ? max(max(rib * 0.34, hem * 0.26), under * step(0.5, vS.w) * 0.22) : 0.0; own *= 1.0 - k; lit *= 1.0 - k; float b = fkLine(abs(v - 0.915) * 0.5, 0.0045, ev); own = mix(own, v2 * 0.72, b); lit = mix(lit, v2, b); if (!above) { own = mix(own, vec3(0.30, 0.31, 0.35), rib); } }
    own = mix(own, vec3(0.60, 0.67, 0.83) * (above ? 1.0 : 0.80), snow); lit = mix(lit, vec3(0.93, 0.95, 1.0), snow); }`;
// how far a dot faces the light, before the edge between the tones is drawn
const BIAS = ` { int s_ = int(vS.x + 0.5); d_ += vS.y * (vS.y < 0.0 ? 1.6 : 0.5); vec2 dx_ = dFdx(vT.xy), dy_ = dFdy(vT.xy);
    if (s_ == 3) { float z_ = abs(fract(vT.x * 1.5 + vT.w * 7.0) - 0.5) * 2.0, h_ = vT.z + 0.055 * (z_ - 0.5) + 0.03 * sin(vT.w * 40.0), t_ = fwidth(h_) + 0.004; fkHair = smoothstep(0.690 - t_, 0.690 + t_, h_) * (1.0 - smoothstep(0.740 - t_, 0.740 + t_, h_ - 0.02 * z_)) * step(0.02, vT.x); d_ += 0.10 * (z_ - 0.5); }
    else if (s_ != 12) { fkMark = fkCut(vT.xy, dx_, dy_); d_ -= fkMark.r * 0.9; } }`;
const FACES = [[0, 0, 32.5, 78], [1, 0, 32, 78.5], [2, 1, 33, 77.5], [0, 7, 31.5, 78], [3, 3, 32, 79], [4, 0, 32.5, 78.5], [5, 6, 32, 79], [4, 2, 31.5, 79], [6, 1, 33, 70], [6, 7, 32, 71], [7, 6, 32, 78], [1, 2, 32.5, 78]];         // eyes, mouth, how far apart and how high (mm)
const COLOUR = ` { int s_ = int(vS.x + 0.5); own_ = vO; lit_ = vL;
    if (s_ == 12) { vec2 f = vec2((vT.x - 0.5) * 0.24, vT.y * 0.24 - 0.03), dx = dFdx(f), dy = dFdy(f); int k = int(vF.x + 0.5); vec4 a = ${FACES.map((q, i) => `${i < FACES.length - 1 ? `k == ${i} ? ` : ''}vec4(${q.map(v => v.toFixed(1)).join(', ')})`).join(' : ')}; a.zw *= 0.001;
      float shut = step(0.965, fract(skT * (0.17 + 0.07 * vF.z) + vF.z * 9.0)), row = vF.y > 2.5 ? 2.0 : vF.y > 1.5 ? 3.0 : shut > 0.5 ? 2.0 : vF.y > 0.5 ? 1.0 : 0.0; vec3 ink = mix(vec3(0.055, 0.032, 0.036), own_ * 0.25, 0.35);
      if (vT.z > 0.62) { vec2 e = vec2(abs(f.x) - a.z, f.y - a.w), z = vec2(1.0 / 0.052, 1.0 / 0.04225), u = vec2(0.46, 0.40) + e * z; float sd = f.x < 0.0 ? -1.0 : 1.0;
        if (u.x > 0.01 && u.x < 0.99 && u.y > 0.01 && u.y < 0.99) { vec2 c = vec2(a.x * 128.0 + u.x * 128.0, 1024.0 + row * 104.0 + (1.0 - u.y) * 104.0) / vec2(${W}.0, ${H}.0), s = z * vec2(128.0, -104.0) / vec2(${W}.0, ${H}.0); vec3 m = fkFar(c, vec2(dx.x * sd, dx.y) * s, vec2(dy.x * sd, dy.y) * s);
          vec3 iris = vec3(0.075, 0.048, 0.042); iris = mix(iris, vec3(0.20, 0.13, 0.11), smoothstep(0.003, -0.005, e.y)); vec3 wt = vec3(0.86, 0.87, 0.90); own_ = mix(own_, wt * 0.72, m.r); lit_ = mix(lit_, wt, m.r); own_ = mix(own_, iris, m.b); lit_ = mix(lit_, iris, m.b);
          float g = 1.0 - smoothstep(0.0011, 0.0019, length(e - vec2(-0.0012 * sd, 0.0026 - 0.002 * row))); g *= m.b; own_ = mix(own_, vec3(0.9), g); lit_ = mix(lit_, vec3(1.0), g); vec3 bk = u.y > 0.70 ? mix(ink, vColor, 0.5) : ink; own_ = mix(own_, bk, m.g); lit_ = mix(lit_, bk, m.g); }
        vec2 v = vec2(f.x / 0.062 + 0.5, (f.y - 0.0225) / 0.031 + 0.5); if (v.x > 0.01 && v.x < 0.99 && v.y > 0.02 && v.y < 0.98) { vec2 c = vec2(a.y * 128.0 + v.x * 128.0, 1440.0 + (1.0 - v.y) * 64.0) / vec2(${W}.0, ${H}.0), s = vec2(128.0 / 0.062, -64.0 / 0.031) / vec2(${W}.0, ${H}.0); vec3 m = fkFar(c, dx * s, dy * s); vec3 lip = vec3(0.30, 0.10, 0.09); own_ = mix(own_, vec3(0.34, 0.09, 0.08), m.b); lit_ = mix(lit_, vec3(0.42, 0.12, 0.10), m.b); own_ = mix(own_, mix(own_, lip, 0.85), m.g); lit_ = mix(lit_, mix(lit_, lip, 0.80), m.g); }
        // the tip of the nose, and a little blood in the cheeks
        float n = 1.0 - smoothstep(0.0009, 0.0021, length((f - vec2(0.0022, 0.0395)) * vec2(0.42, 1.0))); own_ = mix(own_, own_ * 0.62, n * 0.8); lit_ = mix(lit_, own_, n * 0.9); float b = exp(-dot(vec2(abs(f.x) - 0.041, f.y - 0.052) * vec2(1.0, 1.5), vec2(abs(f.x) - 0.041, f.y - 0.052) * vec2(1.0, 1.5)) / 0.00022); lit_ = mix(lit_, lit_ * vec3(1.0, 0.86, 0.84), 0.55 * b); own_ = mix(own_, own_ * vec3(1.0, 0.88, 0.88), 0.5 * b); }
    } else if (s_ == 3) { vec3 h_ = mix(vL, vec3(dot(vL, vec3(0.3, 0.55, 0.15))) * vec3(0.96, 1.0, 1.10), 0.30), g = mix(h_, vec3(0.80, 0.86, 1.0), 0.06) * 1.35 + 0.010; lit_ = mix(h_ * 1.12, g, fkHair); own_ = mix(vO, h_ * 1.02 + 0.006, fkHair * 0.7); }
    else { float gold = 0.0; if (vS.w > 0.5 && s_ == (vS.w > 9.5 ? 2 : 1)) { float k = fkPrint(mod(floor(vS.w + 0.5), 10.0), vT.zw * 2.0, gold); vec3 c2 = v2; lit_ = mix(lit_, c2, k); own_ = mix(own_, c2 * 0.62, k); lit_ = mix(lit_, vec3(0.86, 0.58, 0.18), gold); own_ = mix(own_, vec3(0.50, 0.34, 0.16), gold); }
      own_ = mix(own_, v2 * vec3(0.62, 0.65, 0.72), fkMark.b); lit_ = mix(lit_, v2, fkMark.b);
      if (s_ == 20 || s_ == 22) { fkRoof(s_ == 22, abs(dot(n_, normalize(vViewPosition))), own_, lit_);
        #ifndef FK_FILM      // (in a picture of it in water every other dot is enough)
          if (s_ == 22 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > fkVeil + 0.25) discard;
        #endif
      } }
    // at night dark hair and cloth go navy and not black, and all skins come nearer to each other. Under a low sun (warm_) whoever comes out of it toward us has a face still, and not a dark red one, and his
    // black coat is a violet one with folds
    float dim_ = 1.0 - smoothstep(0.10, 0.45, dot(all_, vec3(0.3, 0.55, 0.15))); if (dim_ > 0.0) { if (s_ == 0 || s_ == 12) { vec3 k_ = vO; own_ += (mix(vec3(0.70, 0.38, 0.33), vec3(0.93, 0.70, 0.56), warm_) - k_) * mix(0.70, 0.95, warm_) * dim_ * clamp(own_ / k_, 0.0, 1.0); k_ = vL; lit_ += (vec3(0.95, 0.70, 0.58) - k_) * 0.65 * dim_ * clamp(lit_ / k_, 0.0, 1.0); }
      else { float k_ = dim_ * (s_ == 3 ? 1.0 : 0.6); own_ += k_ * mix(vec3(0.042, 0.048, 0.052), vec3(0.105, 0.120, 0.135), warm_) * (1.0 - smoothstep(0.0, mix(0.16, 0.26, warm_), own_)); lit_ += k_ * vec3(0.050, 0.058, 0.064) * (1.0 - smoothstep(0.0, 0.20, lit_)); } }
    // by day a black suit in the shade is a deep blue in which its folds can still be seen, and black hair not a hole
    if (s_ != 0 && s_ != 12) { float k_ = (1.0 - dim_) * (s_ == 3 ? 0.55 : 1.0); own_ += k_ * vec3(0.025, 0.029, 0.043) * (1.0 - smoothstep(0.0, 0.13, own_)); lit_ += k_ * vec3(0.014, 0.016, 0.022) * (1.0 - smoothstep(0.0, 0.13, lit_)); }
    // what is in the shade is a little lighter toward the sky, and darker near the ground
    own_ *= s_ > 19 ? 1.06 : 0.90 + 0.16 * smoothstep(0.1, 1.45, vS.z);
    // whoever stands in the shade of a house or a tree has no edge of sun on him, only the sky's quiet light from above
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      { DirectionalLightShadow q_ = directionalLightShadows[0]; float sun_ = getShadow(directionalShadowMap[0], q_.shadowMapSize, q_.shadowIntensity, q_.shadowBias, q_.shadowRadius, vDirectionalShadowCoord[0]), up_ = dot(n_, vec3(-0.42, 0.70, 0.578)) + (d_ - dot(n_, l_)) * 0.6, e_ = fwidth(up_) * 0.8 + 0.004;
      #ifdef LK_WINDOWS      // (in a carriage, under its roof: the sun reaches him by the windows only. Rooms, where windows light everything, stay as they are: windows.js)
        if (max(uLkWinG.x, uLkWinG.y) > 1.5) sun_ *= mix(1.0, smoothstep(0.3, 0.7, texture2D(uLkWinT, (vLkW.xz - uLkSunD * vLkW.y - uLkWinO.xy) / uLkWinO.z + 0.5).r), texture2D(uLkWinT, (vLkW.xz - uLkWinO.xy) / uLkWinO.z + 0.5).g * step(vLkW.y, uLkWinH));
      #endif
      up_ = smoothstep(0.42 - e_, 0.42 + e_, up_); own_ = mix(mix(own_, lit_, (s_ == 0 || s_ == 12 ? 0.42 : 0.28) + 0.48 * up_) * (1.0 + 0.10 * up_), own_, sun_); on_ *= sun_; }
    #endif
    // Seams, pockets and folds are drawn last, on the colour the cloth has in this light. (Drawn first they were washed out by all that lifts dark cloth: whoever stood in the shade in a dark suit was one flat piece.)
    // The darker the cloth, the deeper its folds have to be to be seen
    if (s_ != 3 && s_ != 12) { vec3 ln_ = own_ * 0.42; lit_ = mix(lit_, ln_, fkMark.g * 0.82); own_ = mix(own_, ln_, fkMark.g * 0.8); own_ *= 1.0 - mix(0.32, 0.13, smoothstep(0.02, 0.20, dot(own_, vec3(0.3, 0.55, 0.15)))) * fkMark.r; }
    // the warm light of lanterns and stalls (lamps.js), with an edge of its own toward where it comes from
    #ifdef LK_LAMPS
      if (uLkLampO.w > 0.0) { vec2 u_ = (vLkW.xz - uLkLampO.xy) / uLkLampO.z + 0.5, e_ = smoothstep(0.0, 0.04, u_) * smoothstep(0.0, 0.04, 1.0 - u_); float s_ = 1.1 / uLkLampO.z; const vec3 W_ = vec3(0.3, 0.55, 0.15);
        vec3 a_ = min(texture2D(uLkLampT, u_).rgb, vec3(LK_LAMPMAX)) * (e_.x * e_.y * (1.0 - 0.9 * smoothstep(2.5, 9.5, vLkW.y))); vec2 g_ = vec2(dot(texture2D(uLkLampT, u_ + vec2(s_, 0.0)).rgb - texture2D(uLkLampT, u_ - vec2(s_, 0.0)).rgb, W_), dot(texture2D(uLkLampT, u_ + vec2(0.0, s_)).rgb - texture2D(uLkLampT, u_ - vec2(0.0, s_)).rgb, W_)); float k_ = length(g_);
        vec3 t_ = normalize((viewMatrix * vec4(g_.x, 0.45 * k_ + 0.0001, g_.y, 0.0)).xyz); float f_ = dot(n_, t_) + (d_ - dot(n_, l_)) * 0.8, w2_ = fwidth(f_) * 0.8 + 0.004; f_ = smoothstep(0.24 - w2_, 0.24 + w2_, f_); fkMore = mix(own_ * 0.34, lit_ * 0.92, f_) * a_; }
    #endif
    // the screen of a telephone shines by itself, which one sees as soon as it is dark: a page, or, when it is held up, the picture of a night sky with something bright in it
    if (s_ == 19 && dim_ > 0.0) { vec2 q_ = vec2(vT.z * 0.47 - 0.17, vT.w - 0.40), u_ = vec2(0.32, 0.947); float t_ = dot(q_, u_), r_ = (q_.x * u_.y - q_.y * u_.x) / (0.030 + 0.16 * max(t_, 0.0)), up_ = smoothstep(1.26, 1.40, vF.w);
      vec3 sky_ = mix(vec3(0.08, 0.20, 0.62), vec3(0.17, 0.42, 0.98), vT.w) + vec3(0.95, 0.90, 0.70) * exp(-r_ * r_) * smoothstep(-0.05, 0.01, t_); fkMore = mix(vec3(0.62, 0.74, 0.92), sky_, up_) * 1.7 * dim_; own_ *= 1.0 - 0.8 * dim_; lit_ *= 1.0 - 0.8 * dim_; }
  }`;
// (what is nearer to him than this, toward the sun, does not count: he himself, his bag, his neighbour)
const SELF = 1.5, SHADE = `#include <shadowmap_vertex>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    { mat4 m_ = directionalShadowMatrix[0]; vDirectionalShadowCoord[0].z -= ${SELF.toFixed(1)} * length(vec3(m_[0].z, m_[1].z, m_[2].z)); }
  #endif`;

const quiet = (s) => { s.vertexShader = s.vertexShader.replace('attribute vec3 aLit; attribute vec2 aSway;', 'const vec3 aLit = vec3(1.0); const vec2 aSway = vec2(0.0);').replace('attribute vec2 aSway;', 'const vec2 aSway = vec2(0.0);'); };
const wrap = (m, more = '') => { if (m.userData.folk) return m; m.userData.folk = true; m.vertexColors = false; const old = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { old.call(this, s, r); s.uniforms.skT = NOW; quiet(s); some(s); s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', SHADE); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', more + '#include <opaque_fragment>'); }; return m; };
export const paint = (R) => once('folk paint ' + R.size, () => {
  const u = { ...BLOW, fkT: { value: R.tex }, fkP: BENDS, fkS: { value: sheet() }, fkC: { value: new THREE.Vector3(...R.P[4]).add(new THREE.Vector3(0, 0.095, -0.012).multiplyScalar(R.S.head)) } }, key = ' folk ' + R.size, skin = wrap(SKIN(key, { program: ' folk', uniforms: u, head: VERT + COLOURS + DECL, normal: NORMAL, begin: PLACE, vertex: ' vColor = iH.rgb;' + PASS, decl: DECL + '\nuniform float skT;' + LOOKS, front: 0.42, bias: BIAS, colour: COLOUR }), 'outgoingLight += fkMore;\n');
  const edge = wrap(EDGE(key, { program: ' folk', uniforms: { ...BLOW, fkT: u.fkT, fkP: BENDS, fkC: u.fkC, fkN: SCREEN }, head: VERT + COLOURS + '\nvarying vec3 vColor; uniform float fkN;', normal: NORMAL + ' objectNormal *= aA.w / 100.0;', begin: PLACE + COMES(R.size), vertex: ' { vec3 l, o, t; fkColours(l, o, t); int s = int(aA.x + 0.5); vColor = s == 0 || s == 12 ? o * vec3(0.34, 0.26, 0.28) : o * 0.22 + vec3(0.006, 0.005, 0.009); vFkG = fkGone(true, false); }' })); { const f = edge.onBeforeCompile; edge.onBeforeCompile = function (s, r) { f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vColor;'); }; }
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (s) => { s.uniforms.skT = NOW; s.uniforms.fkT = u.fkT; s.uniforms.fkP = BENDS; s.uniforms.fkC = u.fkC; Object.assign(s.uniforms, BLOW); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float skT;' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n fkPose(); vFkG = fkGone(false, true);' + PLACE); some(s, true); }; depth.customProgramCacheKey = () => 'folk depth';
  const film = wrap(SKIN(key + ' film', { program: ' folk film', uniforms: u, head: VERT + COLOURS + DECL, normal: NORMAL, begin: PLACE, vertex: ' vColor = iH.rgb;' + PASS, decl: '\n#define FK_FILM' + DECL + '\nuniform float skT;' + LOOKS, front: 0.42, bias: BIAS, colour: COLOUR }), 'outgoingLight += fkMore; diffuseColor.a = fkVeil;\n');
  // (both of its sides are drawn at once: they are never seen one behind the other but near the edge)
  film.transparent = true; film.depthWrite = false; film.forceSinglePass = true;
  return { skin, edge, depth, film };
});
