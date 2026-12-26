// Houses of a big Japanese city, put together with the city's skin (cityskin.js), at the size of the people in the street: a floor
// is 5.2 m high, as everything here is twice life size. Each looks toward +z, its middle at 0. What they are made of is what one
// sees when one looks up in a real street: piers and glass set back, machines on brackets, pipes, balconies with a ladder, a stair
// down the side, a stack of tenants' plates, frames with pictures on the wall and on the roof, tanks, fans, rails.
//
//   const k = new Skin();  tenants(k, { w, d, n, ... })  ·  office(k, {...})  ·  store(k, {...})  ·  roof(k, {...})  ·  k.mesh('name', skinMat(sun))
import { Skin, PLAIN, TILE, PANEL, WINDOW, SHOP, LOUVRE, WIDE, TALL, BANNER, PLATE, BOARD } from './cityskin.js';
import { rng } from 'models/core.js';

export const FH = 5.2, G0 = 7.2;
const PI = Math.PI, IRON = 0x4a5058, STEEL = 0xaeb6bc, WHITE = 0xe9ebe9;
// the four sides of a block: [turn, how far its wall is from the middle, how wide it is]
// (where two walls meet at a corner, and where the shops meet the walls above and beside them, one stands back by IN: two faces in
// one plane flicker; tools/fight.cjs finds them. In front of each corner stands another one: the front before the flanks, the flanks before the back's ends,
// the back a little behind the flanks' ends. The fourth number is how wide the wall would be without that: by it the windows are counted)
export const IN = 0.03, setBack = (w, d) => [[PI / 2, w / 2 - IN, d - 2 * IN, d], [-PI / 2, w / 2 - IN, d - 2 * IN, d], [PI, d / 2, w - 4 * IN, w]];
const sides = (w, d) => [[0, d / 2, w, w], ...setBack(w, d)];

// ---------------------------------------------------------------- small things on a wall
export function machine(k, a, y, o, s = 1) { k.box(a, y - 0.12 * s, o, 1.9 * s, 0.1, 0.9 * s, IRON, PLAIN); k.box(a, y, o + 0.08, 1.7 * s, 1.25 * s, 0.7 * s, 0xdcdedb, PLAIN); k.box(a - 0.25 * s, y + 0.16 * s, o + 0.08 + 0.7 * s, 1.0 * s, 0.95 * s, 0.03, 0x5a6066, LOUVRE); k.box(a + 0.6 * s, y - 1.2 * s, o, 0.1, 1.3 * s, 0.1, 0xd8d6cc, PLAIN); }
export const pipe = (k, a, y0, y1, c = 0xb9b8b0, r = 0.2) => { k.box(a, y0, 0, r, y1 - y0, r + 0.12, c, PLAIN); for (let y = y0 + 2; y < y1; y += 4.2) k.box(a, y, 0, r + 0.14, 0.12, r + 0.18, IRON, PLAIN); };
export const rail = (k, a, y, o, w, h = 1.7, c = 0x8b939a, step = 0.42) => { k.box(a, y + h, o, w, 0.09, 0.09, c); k.box(a, y + 0.14, o, w, 0.07, 0.07, c); for (let i = 0, n = Math.max(1, Math.round(w / step)); i <= n; i++) k.box(a - w / 2 + i * w / n, y, o + 0.01, 0.055, h, 0.055, c); };
// a picture in its frame, off the wall on brackets, lamps on arms over it
export function framed(k, a, y, o, w, h, pic, { deep = 0.5, power = 0.12, lamps = true, led = null, frame = 0x2b2f35 } = {}) { k.box(a, y - 0.22, o, w + 0.44, h + 0.44, deep, frame, PLAIN, { ao: 0 }); if (led === null) k.pic(a, y, o + deep + 0.02, w, h, pic, power); else k.led(a, y, o + deep + 0.02, w, h, led); if (lamps) for (let i = 0, n = Math.max(1, Math.round(w / 4.5)); i < n; i++) { const x = a + ((i + 0.5) / n - 0.5) * w; k.box(x, y + h + 0.3, o + deep, 0.08, 0.08, 1.3, IRON); k.box(x, y + h + 0.16, o + deep + 1.1, 0.6, 0.2, 0.34, 0xd8dcde); } }
// a sign that hangs out over the pavement: both its faces look along the wall. wide: how far out it goes
export function hanging(k, a, y, o, wide, h, pics, { power = 0.16, thick = 0.5, frame = 0xd9dcdc } = {}) {
  const { c, s, o: O, x, z } = k, ry = Math.atan2(s, c), n = pics.length; k.box(a, y - 0.14, o + 0.5, thick, h + 0.28, wide + 0.2, frame, PLAIN, { ao: 0 }); for (const f of [0.2, 0.8]) k.box(a, y + h * f, o, 0.16, 0.16, 0.6, IRON);
  const X = x + c * a + s * (O + o + 0.6 + wide / 2), Z = z - s * a + c * (O + o + 0.6 + wide / 2); for (const e of [1, -1]) { k.on(ry + e * PI / 2, thick / 2 + 0.02, X, Z); pics.forEach((p, i) => k.pic(0, y + h * (n - 1 - i) / n + 0.03, 0, wide, h / n - 0.06, p, power)); } k.on(ry, O, x, z); }
// an iron stair down a side wall, one flight a floor, with its landings
export function stair(k, a, y0, floors, { w = 5.4, out = 2.1, c = 0x868d92 } = {}) {
  for (let f = 0; f < floors; f++) { const y = y0 + f * FH, e = f % 2 ? 1 : -1, n = 12; for (const g of [0, 1]) { const x = a + e * w * 0.5 * (g ? -1 : 1); if (!g) { k.box(x, y - 0.16, 0, 1.7, 0.16, out, c); rail(k, x, y, out - 0.1, 1.7, 1.7, c, 0.5); } }
    k.box(a + e * w * 0.5, y, 0.02, 1.3, 3.6, 0.08, 0x6d7880, PLAIN); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.box(a + e * (0.5 - t) * (w - 1.7), y + t * FH - 0.1, 0.25, (w - 1.7) / n + 0.05, 0.1, out - 0.4, c); k.box(a + e * (0.5 - t) * (w - 1.7), y + t * FH + 1.5, out - 0.12, (w - 1.7) / n + 0.05, 0.42, 0.06, c); } }
  for (const e of [-1, 1]) k.box(a + e * (w / 2 + 0.8), 0, out - 0.2, 0.2, y0 + floors * FH, 0.2, c); }

// ---------------------------------------------------------------- the foot of a house: shops, lit, their boards, what they put out
export function foot(k, w, r, { h = G0, board = 0, shut = 0, wall = 0x8c8a86, deep = 1.5, cloth = null } = {}) {
  const O = k.o, e = w / 2 - 0.35 + IN; k.box(-e, 0, -deep, 0.7, h, deep + IN, wall, TILE); k.box(e, 0, -deep, 0.7, h, deep + IN, wall, TILE); k.box(0, h - 1.75, -deep, w + 4 * IN, 1.75, deep + 2 * IN, 0x3a3e44, PLAIN); k.box(0, h - 1.6, 0, w - 0.5, 1.45, 0.28, 0xd8dbdc, PLAIN, { ao: 0 });
  const bw = Math.min(w - 0.7, 11.2), n = Math.max(1, Math.round((w - 1.4) / 5)), cw = (w - 1.4) / n; k.pic(w > 14 ? -(w - 0.7 - bw) / 2 : 0, h - 1.55, 0.3, bw, 1.35, BOARD(board), 0.3); if (w > 14) for (let x = -w / 2 + bw + 2.6, i = 0; x < w / 2 - 1.6; x += 4.4, i++) k.pic(x, h - 1.45, 0.3, 4.1, 1.05, PLATE(board * 5 + i * 7 + 3), 0.25);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.7 + (i + 0.5) * cw; if (r() < shut) { k.box(x, 0, -deep + 0.2, cw - 0.2, h - 1.75, 0.1, 0x9aa3a6, LOUVRE); continue; } k.box(x, 0, -deep, cw, 0.5, 0.3, 0x55585c, PLAIN); k.pane(x, 0.5, -deep + 0.1, cw - 0.16, h - 2.25, SHOP); k.box(x - cw / 2, 0, -deep, 0.16, h - 1.7, 0.34, 0xc9ced1); k.box(x, h * 0.52, -deep + 0.1, cw, 0.1, 0.12, 0xc9ced1); if (r() < 0.6) k.pic(x + (r() - 0.5) * (cw - 2), 0.9, -deep + 0.22, 1.5, 2.6, TALL(Math.floor(r() * 8)), 0.1); }
  if (cloth) { const m = Math.round(w / 1.1); for (let i = 0; i < m; i++) { const x = (i + 0.5 - m / 2) * (w - 0.6) / m, c = i % 2 ? cloth : 0xf1eee6; for (let j = 0; j < 4; j++) k.box(x, h - 2.0 - j * 0.24, 0.1 + j * 0.42, (w - 0.6) / m, 0.12, 0.5, c); k.box(x, h - 3.2, 1.72, (w - 0.6) / m, 0.5, 0.05, c); } }
  k.o = O; }

// ---------------------------------------------------------------- bodies
// one wall with windows. kind: piers (glass between piers), ribbon (long glass between bands), grid (small windows in a tiled wall), curtain (all glass, thin posts)
export function wall(k, w, y0, floors, r, { kind = 'grid', col = 0xcfc8ba, trim = 0xe6e4de, skin = TILE, bay = 3.4, plain = 0, junk = 0.25, fh = FH } = {}) {
  const n = Math.max(1, Math.round(w / bay)), cw = w / n, H = floors * fh, D = 0.42;
  if (kind === 'curtain') { for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { k.pane((i + 0.5) * cw - w / 2, y0 + f * fh + 0.62, 0, cw, fh - 0.62); } for (let f = 0; f <= floors; f++) { k.box(0, y0 + f * fh, 0, w, 0.62, 0.10, col, PANEL); k.box(0, y0 + f * fh + 0.60, 0, w, 0.09, 0.30, trim); } for (let i = 0; i <= n; i++) k.box(i * cw - w / 2, y0, 0, 0.13, H, 0.36, trim); return; }
  if (kind === 'ribbon') { for (let f = 0; f < floors; f++) { const y = y0 + f * fh; k.box(0, y, 0, w - 0.04, 1.7, D, col, skin); k.box(0, y + 1.7, 0, w + 0.04, 0.12, D + 0.12, trim); for (let i = 0; i < n; i++) { k.pane((i + 0.5) * cw - w / 2, y + 1.7, 0, cw - 0.1, fh - 2.2); k.box(i * cw - w / 2, y + 1.7, 0, 0.12, fh - 2.2, 0.16, 0x6b747b); } k.box(0, y + fh - 0.5, 0, w - 0.04, 0.5, D, col, skin); } k.box(-w / 2 + 0.3, y0, 0, 0.6, H, D + 0.1, col, skin); k.box(w / 2 - 0.3, y0, 0, 0.6, H, D + 0.1, col, skin); return; }
  const pw = kind === 'piers' ? 0.7 : cw * 0.36, sill = kind === 'piers' ? 1.0 : 1.5, head = kind === 'piers' ? 0.55 : 0.9; for (let i = 0; i <= n; i++) k.box(i * cw - w / 2 + (i ? i === n ? -pw / 4 : 0 : pw / 4), y0, 0, i && i < n ? pw : pw / 2, H, D, col, skin);
  for (let f = 0; f < floors; f++) { const y = y0 + f * fh; k.box(0, y, 0, w - 0.04, sill, D - 0.03, col, skin); k.box(0, y + fh - head, 0, w - 0.04, head, D - 0.03, col, skin);
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * cw - w / 2, gw = cw - pw, h = fh - sill - head; if (r() < plain) { k.box(x, y + sill, 0, gw, h, D - 0.08, col, skin); continue; } k.pane(x, y + sill, 0, gw, h); k.box(x, y + sill, 0, 0.1, h, 0.14, 0x737c83); k.box(x, y + sill + h * 0.72, 0, gw, 0.09, 0.12, 0x737c83); k.box(x, y + sill - 0.1, D - 0.05, gw + 0.3, 0.12, 0.24, trim); if (r() < junk) machine(k, x + (r() - 0.5) * (gw - 1.8), y + 0.08, D, 0.95); } } }
// the machines, tanks, rails and pictures on a roof, H high. board: { w, h, pic | led, z, legs }
export function roof(k, w, d, H, r, { board = null, tank = true, hut = true, sun = null } = {}) {
  for (const [ry, o, l] of sides(w, d)) { k.on(ry, o - 0.35); k.box(0, H, 0, l, 1.1, 0.35, 0xd5d3cc, PANEL, { back: true }); k.box(0, H + 1.1, -0.06, l + 0.1, 0.14, 0.5, 0xb7bcbe, PLAIN, { back: true }); } k.on(0, -d / 2); k.box(0, H - 0.1, 0.3, w - 0.6, 0.15, d - 0.6, 0x8f938f, PLAIN);
  if (hut) { const x = (r() - 0.5) * w * 0.3; k.box(x, H, d * 0.18, w * 0.34, 5.2, d * 0.34, 0xc7c4bb, TILE, { back: true }); k.box(x, H + 5.2, d * 0.18 - 0.2, w * 0.34 + 0.4, 0.3, d * 0.34 + 0.4, 0xdad8d2, PLAIN, { back: true }); k.box(x + w * 0.1, H + 0.1, d * 0.52, 1.4, 3.4, 0.08, 0x7a868c); }
  if (tank) { const x = w * 0.3, z = d * 0.25; for (const a of [-1.4, 1.4]) for (const b of [0.2, 2.8]) k.box(x + a, H, z + b, 0.22, 2.4, 0.22, IRON, PLAIN, { back: true }); k.box(x, H + 2.4, z - 0.2, 3.6, 3.2, 3.6, 0xd9d6c6, PANEL, { back: true }); k.box(x, H + 5.6, z - 0.3, 3.8, 0.16, 3.8, 0xc4c2b4, PLAIN, { back: true }); }
  for (let i = 0; i < 4; i++) { const x = -w * 0.36 + i * 2.7, z = d * 0.62; if (x > w * 0.4) break; k.box(x, H + 0.4, z, 2.2, 2.6, 1.8, 0xd3d6d4, PLAIN, { back: true }); k.box(x, H + 0.8, z + 1.8, 1.8, 1.7, 0.03, 0x596066, LOUVRE); }
  if (board) { const { w: bw, h: bh, pic, led = null, legs = 3, z = d - 1.2, x = 0 } = board; for (let i = 0; i < Math.round(bw / 3); i++) { const a = x - bw / 2 + (i + 0.5) * bw / Math.round(bw / 3); k.box(a, H, z - 0.9, 0.24, legs + bh, 0.24, IRON, PLAIN, { back: true }); k.box(a, H + legs * 0.5, z - 2.6, 0.16, legs * 0.5 + bh * 0.6, 0.16, IRON, PLAIN, { back: true }); for (const f of [0.1, 0.5, 0.9]) k.box(a, H + legs + bh * f - 0.4, z - 2.5, 0.12, 0.12, 1.7, IRON); } for (const f of [0.02, 0.35, 0.7]) k.box(x, H + legs + bh * f, z - 1.0, bw, 0.16, 0.16, IRON, PLAIN, { back: true }); framed(k, x, H + legs, z - 0.6, bw, bh, pic, { led, power: 0.12 }); k.box(x, H + legs - 0.6, z, bw + 0.6, 0.1, 1.2, IRON, PLAIN); } }

// a narrow house full of tenants: every floor another shop, their names in a stack at its edge. snug: how high the neighbours are that stand wall to wall with it, toward +x and toward -x (0: none)
const NOTHING = { box() {}, pane() {} };
// what `snug` is for a house of a row: place(x, depth to its middle) gives its [u, s, ry]; so high are the next one and the one before. Does the row go on toward its +x or its -x?
export function beside(place, x, d, next = 0, last = 0) { const [u, s, ry] = place(x, d / 2), [u1, s1] = place(x + 1, d / 2); return Math.sin(ry) * (u - u1) + Math.cos(ry) * (s - s1) > 0 ? [next, last] : [last, next]; }
export function tenants(k, { w = 13, d = 15, n = 7, seed = 1, kind = 'piers', col = 0xcfc8ba, side = 1, board = 0, top = null, cloth = null, cover = null, foot: ft = true, pw = 0.2, bare = false, snug = [0, 0] } = {}) {
  const r = rng(seed * 97 + 3), H = G0 + n * FH; k.seed = seed; k.on(0, d / 2 - 0.42); if (ft) foot(k.on(0, d / 2), w, r, { board, wall: 0x77736c, cloth, shut: 0.12 }); k.on(0, d / 2 - 0.42); wall(k, w, G0, n, r, { kind, col, junk: 0.2, plain: 0.06 });
  // the flanks and the back: few windows, much wall, everything that has to go somewhere
  if (!bare) for (const [ry, o, l, all] of setBack(w, d)) { const by = ry === PI ? 0 : snug[ry > 0 ? 0 : 1], how = { kind: 'grid', col, bay: 4.6 * l / all, plain: 0.55, junk: 0.55, skin: ry === PI ? PLAIN : TILE }; k.on(ry, o - 0.42);
    // a neighbour, so high, stands against this wall: no window looks into it and no stair hangs in its rooms. What the wall would have been is drawn into nothing, for the dice
    if (by) { wall(NOTHING, l, G0, n, r, how); const f = Math.min(n, Math.ceil((by - G0) / FH)), y = G0 + f * FH; k.box(0, 0, 0, l, y, 0.42, col, TILE); if (f < n) { wall(k, l, y, n - f, rng(seed * 13 + 5), { ...how, junk: 0.3 }); k.on(ry, o); pipe(k, l / 2 - 0.8, y, H); } continue; }
    wall(k, l, G0, n, r, how); k.on(ry, o); k.box(0, 0, -0.42, l, G0, 0.42, 0x8a8781, TILE); pipe(k, l / 2 - 0.8, 0, H); pipe(k, l / 2 - 1.3, 3, H - 4, 0x8d9296, 0.14); if (ry !== PI && l > 12) stair(k, -l / 2 + 4.6, G0, n - 1);
    if (ry !== PI) { k.box(-l / 2 + 2.6, 0, 0, 3.6, 4.6, 0.10, 0x9aa3a6, LOUVRE); k.box(-l / 2 + 2.6, 4.6, 0, 4.0, 0.5, 0.42, 0x5f6569, PLAIN); k.box(-l / 2 + 5.6, 0, 0, 1.5, 3.9, 0.08, 0x4d6272, PLAIN); for (let i = 0; i < 3; i++) k.pic(-l / 2 + 7.6 + i * 1.62, 1.5, 0.03, 1.5, 2.62, TALL(seed + i * 3), 0.02); k.pic(l / 2 - 4.2, G0 - 2.0, 0.12, 5.6, 1.4, PLATE(seed * 7 + 2), pw); if (seed % 3 !== 1 && n > 4) framed(k, l / 2 - 5.4, G0 + FH + 0.6, 0.05, 5.6, 9.8, TALL(seed + 2), { lamps: true }); } } else for (const [ry, o, l] of setBack(w, d)) { const y0 = bare === true ? 0 : bare; k.on(ry, o - 0.42); k.box(0, y0, 0, l, H - y0, 0.42, col, TILE); }      // (bare: plain walls; a number: they begin so high up, below them stands something else)
  k.on(0, d / 2); // names: a stack over the pavement, plates on the glass, a balcony
  if (side) hanging(k, side * (w / 2 - 0.5), G0 + 0.6, 0, 2.7, Math.min(n - 1, 6) * 3.1, Array.from({ length: Math.min(n - 1, 6) * 2 }, (_, i) => PLATE(seed * 5 + i * 7)), { power: pw });
  for (let f = 0; f < n; f++) { const y = G0 + f * FH, q = r(); if (q < 0.4) k.pic(-side * w * 0.14, y + 1.15, -0.3, Math.min(6.4, w * 0.5), 1.6, PLATE(seed * 3 + f * 5), pw); else if (q < 0.62) { k.box(0, y - 0.1, 0, w - 0.9, 0.22, 1.7, 0xbdb9b0, PLAIN); rail(k, 0, y + 0.1, 1.6, w - 0.9); machine(k, -w * 0.22, y + 0.25, 0.3); machine(k, -w * 0.22 + 2.1, y + 0.25, 0.3); } else if (q < 0.74) k.pic(w * 0.1 * -side, y + 1.4, -0.3, 1.9, 3.1, TALL(seed + f), pw); }
  if (cover) for (const [a, y, cw, ch, p, o] of cover) framed(k, a, y, 0.05, cw, ch, p, o); k.on(0, 0); roof(k, w, d, H, r, { board: top }); return H; }
// a wide one of offices or a store
export function office(k, { w = 26, d = 20, n = 8, seed = 1, kind = 'curtain', col = 0x9fb0ba, trim = 0xd4dade, skin = PANEL, bay = 2.6, board = 0, top = null, g = G0, foot: ft = true } = {}) {
  const r = rng(seed * 131 + 7), H = g + n * FH; k.seed = seed; if (ft) foot(k.on(0, d / 2), w, r, { h: g, board, wall: 0xa8a49b, shut: 0 }); for (const [ry, o, l, all] of sides(w, d)) { k.on(ry, o - 0.42); wall(k, l, g, n, r, { kind: ry === PI ? 'grid' : kind, col, trim, skin, bay: bay * l / all, junk: ry === PI ? 0.4 : 0, plain: ry === PI ? 0.4 : 0 }); if (ry) { k.on(ry, o); k.box(0, 0, -0.42, l, g, 0.42, 0xa8a49b, PANEL); } } k.on(0, 0); roof(k, w, d, H, r, { board: top }); return H; }
