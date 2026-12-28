// Floors one can look into: behind the pane is a real room with its lamps on and real people in it, not a picture of one. Two of them: a café whose guests sit along the window
// and look down into the street, and a bookshop. For the few houses that stand next to the line or fill the middle of a picture; everywhere else the panes of
// cityskin.js (CAFE, SHOP) do.
// A room is drawn into the house's own Skin, bay by bay, so it goes round a corner as the house does and costs no draw of its own. Only the glass is a mesh by itself.
//
//   const g = new Skin(), seats = [];                 g: the glass.  seats: who is in there, { x, z, ry, y, pose } in the house's own frame
//   cafe(k, g, seats, a, c, inner, { y, top, o, deep, lit, r })      one bay of it, c wide at the wall, its middle at a.  inner(o): how wide the bay is o metres out (a corner narrows toward the inside)
//     y, top    its floor and its ceiling          o     where the glass hangs, deep: where the wall at the back stands (both less than 0: behind the front)
//     lit       how bright it is in there          r     its own numbers: who sits where          busy: how many of the stools are taken (0.7; 0: none)          door: in this bay is the way in, no counter
//   books(k, g, seats, a, c, inner, { y, top, o, deep, lit, r, i, door })      the same for the bookshop; i: which bay (each shows other books), door: the way in
//     plate     what is written across the doors (the shop at Shibuya; null: nothing)          poster: which one hangs in this window (0: a book that comes out in August, 1: a red umbrella; null: none)
//   back(k, 'cafe' | 'books', a, y, o, w, h, lit)     the wall at the back, w wide: as often as it goes, never stretched by more than a tenth
//   end(k, a, y, o, deep, h, e, lit)                  where the room stops: a plain wall across it at a, which looks along the front (e: 1 or -1). Without it one looks out through the side of the house
//   guests(W, [{ seats, x, z, ry, y }, ...], { seed, wear })         the people, once the houses stand: every house with where it stands and how it is turned
// Materials: skinMat(sm, { own: [..., ..., ROOMS] }) for the house, skinMat(sm, { sheer: true }) for the glass (no shadow, not into the mirror of a wet road).
// How high a guest sits: the feet on a rail 0.35 over the floor, so stool and counter are a bar's, and one sees all of them from the street. The figures of folk.js fit on their own.
import * as THREE from 'three';
import { ball, cyl, rng } from 'models/core.js';
import { picture, PICTURE, GLASS } from './cityskin.js';
import { crowd } from './folk.js';

export const ROOMS = typeof window === 'undefined' ? null : await picture('mihara');
const { floor, round, max, min, sin, cos, atan2 } = Math, PI = Math.PI, ONE = new THREE.Color(0xffffff);
// ---------------------------------------------------------------- where every piece lies in the picture (tex/src/mihara.cjs draws it, 1024 x 448)
const piece = (x, y, w, h) => [5, (x + 1) / 1024, 1 - (y + h - 1) / 448, (x + w - 1) / 1024, 1 - (y + 1) / 448];
const WALL = { books: piece(0, 0, 512, 192), cafe: piece(512, 0, 512, 192) }, COVER = (n) => piece(n % 12 * 64, 200, 64, 88), POSTER = (n) => piece(768 + n % 2 * 128, 200, 128, 184), KIND = (n) => piece(n % 8 * 96, 296, 92, 36), PILES = piece(0, 340, 256, 64), PLANKS = piece(256, 340, 256, 64), DOOR = piece(512, 340, 256, 64);
// its colours
const WHITE = 0, WARM = 1, CREAM = 2, PINE = 3, OAK = 4, WALNUT = 5, DARK = 6, GREEN = 7, PAPER = 8, SILVER = 9, GREY = 10, BLACK = 11, RED = 12, HONEY = 13;
const spot = (c) => [(c * 32 + 16) / 1024, 1 - 428 / 448], K = (p) => [PICTURE, 0, 5, p], lamp = (c, p) => ({ own: [K(p), ...spot(c)] });

// ---------------------------------------------------------------- how it is drawn: things of one colour that shine a little, as everything does in a lit room
const quad = (k, pts, n, c, p, t = 1) => k.q(pts, n, ONE, t, K(p), pts.map(() => spot(c)));
// a level piece, w0 wide at o0 (outside), w1 at o1 (inside)
const level = (k, a, y, o0, w0, o1, w1, c, p, { up = true, t = up ? 1 : 0.7, pic = null } = {}) => { const A = [[a - w0 / 2, y, o0], [a + w0 / 2, y, o0], [a + w1 / 2, y, o1], [a - w1 / 2, y, o1]]; if (!up) A.reverse(); if (pic) k.q(A, [0, up ? 1 : -1, 0], ONE, t, K(p), [[pic[1], pic[2]], [pic[3], pic[2]], [pic[3], pic[4]], [pic[1], pic[4]]]); else quad(k, A, [0, up ? 1 : -1, 0], c, p, t); };
// a block, its foot at y, its back at o
const block = (k, a, y, o, w, h, d, c, p, t = 1) => { const x0 = a - w / 2, x1 = a + w / 2, y1 = y + h, o1 = o + d; quad(k, [[x0, y, o1], [x1, y, o1], [x1, y1, o1], [x0, y1, o1]], [0, 0, 1], c, p, 0.88 * t); quad(k, [[x1, y, o1], [x1, y, o], [x1, y1, o], [x1, y1, o1]], [1, 0, 0], c, p, 0.70 * t); quad(k, [[x0, y, o], [x0, y, o1], [x0, y1, o1], [x0, y1, o]], [-1, 0, 0], c, p, 0.70 * t); quad(k, [[x0, y1, o1], [x1, y1, o1], [x1, y1, o], [x0, y1, o]], [0, 1, 0], c, p, t); if (y > 0.1) quad(k, [[x0, y, o], [x1, y, o], [x1, y, o1], [x0, y, o1]], [0, -1, 0], c, p, 0.45 * t); };
// where a spot of the frame k draws in lies in the house, and which way out is
const seat = (k, a, o, y, more) => ({ x: k.x + k.c * a + k.s * (o + k.o), z: k.z - k.s * a + k.c * (o + k.o), y, ry: atan2(k.s, k.c), ...more });
export function back(k, kind, a, y, o, w, h, lit) { const [t, u0, v0, u1, v1] = WALL[kind], l = h * 512 / 192, n = max(1, round(w / l * 2) / 2), one = w / n; for (let x = 0; x < n - 0.01; x++) { const f = min(1, n - x); k.pic(a - w / 2 + (x + f / 2) * one, y, o, f * one, h, [t, u0, v0, u0 + (u1 - u0) * f, v1], lit); } }

export const end = (k, a, y, o, deep, h, e, lit) => { const A = [[a, y, o], [a, y, deep], [a, y + h, deep], [a, y + h, o]]; if (e < 0) A.reverse(); quad(k, A, [e, 0, 0], CREAM, 0.55 * lit, 0.86); };

// ---------------------------------------------------------------- the café
const RAIL = 0.63, STOOL = 0.756, BAR = 1.26;      // (0.35, 0.42 and 0.70 of a real metre: how high the feet rest, and the seat and the counter over them)
const SAID = ['chin', 'sip', 'attend', 'chat', 'hear', 'chinR', 'write', 'sip', 'glee', 'hear', 'attend', 'chin'];
export function cafe(k, g, seats, a, c, inner, { y, top, o = -0.5, deep = -6, lit, r, busy = 0.7, door = false }) {
  const edge = o - 0.95, feet = edge - 0.09, sit = edge - 0.42, h = y + RAIL + BAR, w = inner(feet), n = max(1, floor(w / 1.1));
  if (!door) g.pane(a, y + 0.2, o, c, top - y - 0.2, GLASS); level(k, a, y, o, c, deep, inner(deep), 0, 0.6 * lit, { pic: PLANKS }); level(k, a, top, o, c, deep, inner(deep), CREAM, 0.62 * lit, { up: false, t: 1 });
  if (door) { // the way in: a leaf of dark wood, its upper two thirds glass, a long handle of brass; over it a light; a mat; one lamp hangs behind it
    const l = min(c - 0.24, 2.0), H = min(3.9, top - y - 0.4), P = 0.55 * lit; for (const e of [-1, 1]) { block(k, a + e * (l / 2 - 0.11), y, o - 0.07, 0.22, H, 0.10, WALNUT, P); const m = (c - l) / 2; if (m > 0.02) block(k, a + e * (c - m) / 2, y, o - 0.12, m, H, 0.20, DARK, 0.4 * lit); }
    for (const [h0, h1] of [[0, 1.05], [H - 0.24, H]]) block(k, a, y + h0, o - 0.06, l - 0.44, h1 - h0, 0.08, WALNUT, P); block(k, a, y + 0.22, o + 0.02, l - 0.76, 0.62, 0.02, OAK, P); block(k, a, y + H, o - 0.12, c, 0.14, 0.20, DARK, 0.4 * lit); g.pane(a, y + 1.05, o - 0.02, l - 0.44, H - 1.29, GLASS); g.pane(a, y + H + 0.14, o - 0.02, c, top - y - H - 0.14, GLASS);
    k.add(cyl(0.035, 0.035, 0.85, 8), a + l / 2 - 0.13, y + 1.85, o + 0.13, 0xffffff, lamp(HONEY, 0.7 * lit)); for (const e of [-1, 1]) block(k, a + l / 2 - 0.13, y + 1.85 + e * 0.34 - 0.02, o + 0.02, 0.04, 0.04, 0.11, HONEY, 0.5 * lit); block(k, a - l * 0.1, y + 2.62, o + 0.01, 0.62, 0.30, 0.02, PAPER, 0.8 * lit); block(k, a - l * 0.1, y + 2.73, o + 0.02, 0.44, 0.07, 0.02, RED, 0.6 * lit); level(k, a, y + 0.012, o - 0.35, l * 0.9, o - 1.7, l * 0.9, GREEN, 0.35 * lit);
    k.add(ball(12), a, top - 0.95, o - 1.5, 0xffffff, { s: 0.24, ...lamp(WARM, 0.9 + 1.5 * lit) }); block(k, a, top - 0.72, o - 1.51, 0.03, 0.72, 0.03, BLACK, 0.1); return; }
  // over the counter the ceiling comes down a little, and from there the lamps hang; behind that, lamps let into it
  level(k, a, top - 0.36, o, c, o - 1.7, inner(o - 1.7), OAK, 0.6 * lit, { up: false, t: 0.9 }); quad(k, [[a + inner(o - 1.7) / 2, top - 0.36, o - 1.7], [a - inner(o - 1.7) / 2, top - 0.36, o - 1.7], [a - inner(o - 1.7) / 2, top, o - 1.7], [a + inner(o - 1.7) / 2, top, o - 1.7]], [0, 0, -1], OAK, 0.5 * lit); for (const q of [-2.9, -4.4]) if (inner(q) > 1) level(k, a, top - 0.02, q + 0.16, min(1.2, inner(q) * 0.5), q - 0.16, min(1.2, inner(q) * 0.5), WHITE, 0.7 + 1.3 * lit, { up: false, t: 1 });
  for (let i = 0, m = max(1, round(c / 2.1)); i < m; i++) { const x = a + ((i + 0.5) / m - 0.5) * inner(o - 0.62); block(k, x, top - 0.92, o - 0.63, 0.03, 0.56, 0.03, BLACK, 0.1); k.add(cyl(0.05, 0.09, 0.12, 8), x, top - 0.90, o - 0.62, 0xffffff, lamp(HONEY, 0.4 * lit)); k.add(ball(12), x, top - 1.09, o - 0.62, 0xffffff, { s: 0.18, ...lamp(WARM, 0.9 + 1.5 * lit) }); }
  // the counter, open below, a rail for the feet; its front is a plank
  level(k, a, h, o - 0.10, inner(o - 0.1), edge, w, PINE, 0.75 * lit); level(k, a, h - 0.10, o - 0.10, inner(o - 0.1), edge, w, WALNUT, 0.35 * lit, { up: false }); { const q = inner(o - 0.1) / 2; quad(k, [[a - q, h - 0.1, o - 0.1], [a + q, h - 0.1, o - 0.1], [a + q, h, o - 0.1], [a - q, h, o - 0.1]], [0, 0, 1], OAK, 0.6 * lit); } block(k, a, y + RAIL - 0.07, feet - 0.02, w, 0.06, 0.06, BLACK, 0.12 * lit); block(k, a - w / 2, y, o - 0.7, 0.10, h - y - 0.1, 0.42, DARK, 0.35 * lit);
  let last = null; for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) / n - 0.5) * w * 0.98, here = r() < busy, said = SAID[floor(r() * SAID.length)], turn = r() - 0.5;
    k.add(cyl(0.32, 0.30, 0.09, 14), x, y + RAIL + STOOL - 0.045, sit, 0xffffff, lamp(i % 2 ? OAK : PINE, 0.55 * lit)); k.add(cyl(0.045, 0.045, RAIL + STOOL - 0.08, 6), x, y + (RAIL + STOOL) / 2, sit, 0xffffff, lamp(BLACK, 0.15 * lit)); k.add(cyl(0.30, 0.34, 0.05, 14), x, y + 0.025, sit, 0xffffff, lamp(BLACK, 0.15 * lit));
    if (!here) { last = null; if (r() < 0.4) mug(k, x + 0.2, h, o - 0.5, lit); continue; }
    const pose = last === 'chat' ? 'glee' : said, ry = (pose === 'chat' ? 0.30 : last === 'chat' ? -0.34 : turn * 0.16); last = pose; const s = seat(k, x, feet, y + RAIL, { pose }); s.ry += ry; seats.push(s);
    // what lies before them (cups they drink from they bring themselves)
    if (pose === 'attend') { block(k, x, h, o - 0.72, 0.62, 0.03, 0.42, SILVER, 0.5 * lit); k.q([[x - 0.31, h + 0.03, o - 0.33], [x + 0.31, h + 0.03, o - 0.33], [x + 0.31, h + 0.44, o - 0.20], [x - 0.31, h + 0.44, o - 0.20]], [0, -0.3, 0.95], ONE, 0.9, K(0.5 * lit), [0, 1, 2, 3].map(() => spot(SILVER))); k.add(ball(6), x, h + 0.24, o - 0.262, 0xffffff, { sx: 0.05, sy: 0.05, sz: 0.012, ...lamp(PAPER, 0.8 * lit) }); mug(k, x + 0.46, h, o - 0.55, lit); }
    else if (pose === 'write') { block(k, x - 0.05, h, o - 0.70, 0.62, 0.03, 0.42, PAPER, 0.75 * lit); mug(k, x + 0.46, h, o - 0.42, lit); } else if (/^chin/.test(pose)) { mug(k, x + (pose === 'chin' ? -0.24 : 0.24), h, o - 0.50, lit); if (r() < 0.6) { block(k, x + 0.30, h, o - 0.78, 0.36, 0.10, 0.50, [RED, GREEN, HONEY][floor(r() * 3)], 0.5 * lit); } }
    else if (r() < 0.5) { k.add(cyl(0.20, 0.16, 0.03, 14), x - 0.34, h + 0.015, o - 0.42, 0xffffff, lamp(PAPER, 0.8 * lit)); k.add(ball(8), x - 0.34, h + 0.06, o - 0.42, 0xffffff, { sx: 0.11, sy: 0.06, sz: 0.09, ...lamp(HONEY, 0.6 * lit) }); }
  }
}
const mug = (k, x, y, o, lit) => { k.add(cyl(0.17, 0.13, 0.025, 12), x, y + 0.012, o, 0xffffff, lamp(PAPER, 0.7 * lit)); k.add(cyl(0.085, 0.065, 0.13, 10), x, y + 0.09, o, 0xffffff, lamp(PAPER, 0.85 * lit)); };

// ---------------------------------------------------------------- the bookshop
const STANDS = ['phone', 'back', 'easy', 'phone', 'bag', 'hands', 'phone'];
export function books(k, g, seats, a, c, inner, { y = 0.07, top, o = -1.2, deep = -6, lit, r, i = 0, door = false, busy = 0.5, plate = DOOR, poster = i % 3 === 1 ? floor(i / 3) : null }) {
  const w = inner(o - 0.5), P = lit; g.pane(a, door ? y : y + 0.43, o, c, top - y - (door ? 0 : 0.43), GLASS); level(k, a, y, o + 0.1, c, deep, inner(deep), PINE, 0.42 * P); level(k, a, top, o, c, deep, inner(deep), PAPER, 0.62 * P, { up: false, t: 1 });
  for (const q of [-2.5, -3.9, -5.2]) if (inner(q) > 0.8) level(k, a, top - 0.02, q + 0.12, inner(q) * 0.72, q - 0.12, inner(q) * 0.72, WHITE, 0.8 + 1.2 * lit, { up: false, t: 1 });
  if (door) { // two leaves of glass that slide, a strip across them that says what is behind, a mat
    for (const e of [-1, 0, 1]) block(k, a + e * (c / 2 - 0.05), y, o - 0.06, 0.09, top - y - 1.0, 0.12, SILVER, 0.35 * P); block(k, a, top - 1.05, o - 0.08, c, 0.12, 0.16, SILVER, 0.35 * P); if (plate) k.pic(a, y + 2.0, o - 0.03, min(c - 0.3, 2.0), 0.5, plate, 0.55 * P); level(k, a, y + 0.012, o - 0.3, c * 0.86, o - 1.9, c * 0.86, GREEN, 0.3 * P); }
  else { // in the window: a step in two heights, and on it what is new, its cover to the street; here and there a poster as tall as whoever looks at it
    const n = max(1, floor(w / 0.76)); block(k, a, y, o - 1.0, w, 0.95, 0.80, OAK, 0.45 * P); block(k, a, y + 0.95, o - 1.0, inner(o - 0.8), 0.42, 0.36, OAK, 0.45 * P);
    for (let j = 0; j < n; j++) { const x = a + ((j + 0.5) / n - 0.5) * w * 0.98; for (const [h, z, q] of [[0.95, o - 0.48, 0], [1.37, o - 0.80, 5]]) { if (r() < 0.12) continue; const m = i * 3 + j * 2 + q, b = 0.54, t = 0.75; block(k, x, y + h, z - 0.07, b, t, 0.06, PAPER, 0.4 * P); k.pic(x, y + h, z, b, t, COVER(m), 0.62 * P); } }
    if (poster !== null) k.pic(a, y + 2.15, o - 0.08, 1.75, 2.52, POSTER(poster), 0.5 * P); }
  // further in: a table with piles on it, over it a board that says what one finds there
  if (inner(-3.9) > 1.6) { const l = inner(-3.9) * 0.62; block(k, a, y, -4.4, l, 1.32, 1.0, PINE, 0.5 * P); k.pic(a, y + 0.08, -3.39, l - 0.1, 1.15, PILES, 0.55 * P); for (let x = -l / 2 + 0.24; x < l / 2 - 0.1; x += 0.46) for (const z of [-4.12, -3.68]) { const h = 0.12 + r() * 0.42; block(k, a + x, y + 1.32, z - 0.27, 0.38, h, 0.5, [RED, HONEY, PAPER, GREEN, 14, PAPER][floor(r() * 6)], 0.5 * P); level(k, a + x, y + 1.325 + h, z + 0.22, 0.36, z - 0.26, 0.36, 0, 0.6 * P, { pic: COVER(floor(r() * 12)) }); }
    const b = min(2.0, inner(-3) * 0.8); for (const e of [-1, 1]) block(k, a + e * b * 0.4, top - 0.75, -3.02, 0.025, 0.75, 0.025, BLACK, 0.1); k.pic(a, top - 0.75 - b * 0.39, -3.0, b, b * 0.39, KIND(i + 1), 0.6 * P); }
  // who is in there: they stand between the shelves and the tables, a book in their hands or their back to us
  if (r() < busy) { const near = r() < 0.4, x = a + (r() - 0.5) * inner(near ? -2.75 : -5.2) * 0.5, s = seat(k, x, near ? -2.75 : -5.25, y, { pose: STANDS[floor(r() * STANDS.length)] }); s.ry += near ? (r() < 0.5 ? PI : (r() - 0.5) * 1.6) : PI + (r() - 0.5) * 0.7; if (inner(-5.25) > 1.2 || near) seats.push(s); }
}

// ---------------------------------------------------------------- the people, once the houses stand
export function guests(W, houses, { seed = 21, wear = 'town', ...more } = {}) {
  const L = []; for (const { seats, x, z, ry, y = 0 } of houses) for (const { x: a, z: b, y: h, ry: t, ...own } of seats) L.push([x + cos(ry) * a + sin(ry) * b, z - sin(ry) * a + cos(ry) * b, ry + t, 0, 1, own, y + h]); return crowd(W, L, { seed, wear, pairs: 0, ...more });
}
