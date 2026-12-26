// High-rises for whoever stands at their feet and puts the head back. What one sees from down there is relief: the fins, sills and
// edges of the floors cover more and more of the glass the higher one looks. So all of it is really there, in the city's skin
// (cityskin.js), and behind every pane is a room whose lamps go out with those of its neighbours. (Those a few hundred metres off: skyline.js.)
//
//   const k = new Skin(), T = highrise(k, { w: 36, d: 40, n: 40, kind: 'fins' })       looks toward +z, its middle at 0
//   put(k.mesh('a tower', skinMat(sun, { night, on })), u, s, 0, ry)
//     kind     fins    ribs from the foot to the top, dark (the one with the bronze ribs)     frames  a deep grid, two panes to a field
//              bands   long windows between pale bands     glass   all glass, thin posts      stone   granite with square windows
//     n        floors; fh how high one is; g how high the hall at the foot
//     col, trim, tint, edge    wall, ledges, glass, and the narrow bevel at every corner, which takes the first sun
//     steps    [[floor, how much narrower, how much less deep], ...] where it draws in
//     back     true: its back has windows too
//     ends     { kind, ... }: its two narrow sides are made otherwise; shaft: [w, how far out, how high, colour] a smooth pier in the middle of each of them
//     low, post    what covers the floors, and the smooth strips beside the corners, if they are not of the wall's colour (col)
//     plants   [f, ...] the floors for machines (else one half way up and the last); comb: true, the uprights run on past the roof and end in the open
//     share    how many windows go to one room (else half a floor belongs together); eyes: true, a window on every floor in the slanting corners
//   T = { H, w, d, lamps: [[x, y, z], ...] }        H: the edge of its roof; lamps: where the red ones for aeroplanes sit
//   k.on(...); facade(k, { kind, w, n, fh, g })     one such wall alone, for a house of another plan: on the side k was last told, its foot g metres up
import { Skin, PLAIN, PANEL, LOUVRE, OFFICE } from './cityskin.js';
import { rng } from 'models/core.js';

const { PI, SQRT2, round, max, min, floor } = Math;
// bay: how wide a field, panes: to a field; pier: how wide and how far out the upright between two, sill: how high and how far out what covers the
// floor, head: what hangs from the floor above; ledge: a line along every floor's edge; deep: how far the glass lies behind the front
const KIND = {
  fins:   { bay: 1.75, panes: 1, pier: [0.44, 0.92], sill: [1.45, 0.20], head: 0, ledge: 0.34, deep: 0.92, corner: 2.3, col: 0x6e625c, trim: 0x4c4542, tint: 0xd9c4ac, edge: 0x8c7d74, skin: PLAIN },
  frames: { bay: 3.60, panes: 2, pier: [0.86, 0.74], sill: [1.30, 0.62], head: 0.42, ledge: 0.10, deep: 0.74, corner: 1.9, col: 0xb7a896, trim: 0xa3937f, tint: 0xe6d3bb, edge: 0xcdbfab, skin: PANEL },
  bands:  { bay: 1.90, panes: 1, pier: [0.10, 0.16], sill: [1.80, 0.56], head: 0.30, ledge: 0.16, deep: 0.56, corner: 1.6, col: 0xcfd4d6, trim: 0xe6e9ea, tint: 0xdfeaf2, edge: 0xe8ebec, skin: PANEL },
  glass:  { bay: 1.60, panes: 1, pier: [0.09, 0.30], sill: [0.92, 0.05], head: 0, ledge: 0.10, deep: 0.30, corner: 0.7, col: 0x34424e, trim: 0x93a2ac, tint: 0xcfe2ee, edge: 0xaebbc3, skin: PLAIN },
  stone:  { bay: 3.10, panes: 1, pier: [1.20, 0.60], sill: [1.34, 0.56], head: 0.62, ledge: 0.06, deep: 0.60, corner: 2.2, col: 0x9d9298, trim: 0x897e84, tint: 0xd8dce4, edge: 0xb6abb0, skin: PANEL },
};

// one wall of it, l wide, floors f0 to f1. rooms(f, x): which room lies behind x (0..1 along the wall) on floor f
function sheer(k, K, l, y0, fh, f0, f1, rooms, slats, up = 0) {
  const C = K.corner, w = l - 2 * C, n = max(1, round(w / K.bay)), cw = w / n, [pw, po] = K.pier, [sh, so] = K.sill, H = (f1 - f0) * fh, y = (f) => y0 + (f - f0) * fh, pane = (cw - pw) / K.panes;
  for (let i = 1; i < n; i++) k.box(i * cw - w / 2, y0, 0, pw, H + up, po, K.col, K.skin, { ao: 0.30 });          // (the first and the last one are inside the strips beside the corners)
  for (const e of [-1, 1]) k.box(e * (l / 2 - (C + K.cut) / 2 - 0.01), y0, 0, C - K.cut + pw, H + up, K.deep, K.post ?? K.col, PANEL, { ao: 0.30 });
  for (let f = f0; f < f1; f++) {
    if (slats(f)) { k.box(0, y(f), 0, w, fh, so * 0.7, K.trim, LOUVRE, { ao: 0 }); continue; }                 // a floor for machines
    k.box(0, y(f), 0, w, sh, so, K.low ?? K.col, K.skin, { ao: 0.10 }); if (K.ledge) k.box(0, y(f) + sh - 0.08, 0, w, 0.16, so + K.ledge * 0.6, K.trim, PLAIN, { ao: 0 }); if (K.head) k.box(0, y(f) + fh - K.head, 0, w, K.head, so * 0.9, K.col, K.skin, { ao: 0 });
    for (let i = 0; i < n * K.panes; i++) { const x = -w / 2 + floor(i / K.panes) * cw + pw / 2 + (i % K.panes + 0.5) * pane; k.pane(x, y(f) + sh, 0, pane, fh - sh - K.head, OFFICE, rooms(f, x / l + 0.5), K.tint); }
    if (K.panes > 1) for (let i = 0; i < n; i++) k.box((i + 0.5) * cw - w / 2, y(f) + sh, 0, 0.10, fh - sh - K.head, 0.16, K.trim, PLAIN, { ao: 0 }); }
}

export function facade(k, { kind = 'fins', w = 40, n = 10, fh = 4.8, g = 0, seed = 1, share = 4, plants = [], ...own } = {}) { const K = { cut: 0, ...KIND[kind], ...own }, first = 1 + seed * 311 % 2000, m = max(1, round(w / K.bay / share)); k.seed = seed * 3.7 % 90; sheer(k, K, w, g, fh, 0, n, (f, x) => first + f * 80 + min(m - 1, floor(x * m)), (f) => plants.includes(f)); }

export function highrise(k, { w = 36, d = 36, n = 40, kind = 'fins', seed = 1, fh = 4.8, g = 14, steps = [], back = false, crown = 6.5, hall = true, ends = null, shaft = null, share = 0, eyes = false, plants = null, comb = false, ...own } = {}) {
  const K = { ...KIND[kind], ...own }, E = ends ? { ...KIND[ends.kind || kind], ...ends, corner: K.corner } : K, of = (j) => j === 1 || j === 2 ? E : K, r = rng(seed * 71 + 5), sides = [[0, 'd', 'w'], [PI / 2, 'w', 'd'], [-PI / 2, 'w', 'd'], [PI, 'd', 'w']], lamps = []; K.cut = E.cut = own.cut ?? min(K.corner * 0.72, 1.5); k.seed = seed * 3.7 % 90; k.dirt = 0.4;
  // who sits where: a floor is let in two halves, some have two or three floors; the rooms at a corner go round it
  const R = []; let id = 1 + seed * 173 % 3000; for (let f = 0; f < n; f++) R.push(f && r() < 0.34 ? R[f - 1] : { a: id++, b: r() < 0.3 ? id - 1 : id++, c: r() < 0.4 ? id - 1 : id++, e: id++, x: 0.25 + r() * 0.5 });
  const own_ = 1 + seed * 311 % 2000, many = (j) => { const l = j === 1 || j === 2 ? d : w, m = max(1, round(l / of(j).bay / share)); return (f, x) => own_ + f * 80 + j * 20 + min(m - 1, floor(x * m)); };
  const room = share ? [0, 1, 2, 3].map(many) : [(f, x) => x < R[f].x ? R[f].a : R[f].b, (f, x) => x < R[f].x ? R[f].b : R[f].c, (f, x) => x < R[f].x ? R[f].e : R[f].a, (f, x) => x < R[f].x ? R[f].c : R[f].e], plant = floor(n * (0.36 + r() * 0.12)), slats = plants ? (f) => plants.includes(f) : (f) => f === plant || f === n - 1;
  const at = [[0, 1, 1], ...steps, [n]]; let W = w, D = d;
  for (let i = 0; i < at.length - 1; i++) { const [f0, kw, kd] = at[i], f1 = at[i + 1][0], y0 = g + f0 * fh, H = (f1 - f0) * fh; W = w * kw; D = d * kd;
    sides.forEach(([ry, o, l], j) => { const Q = of(j), out = (o === 'w' ? W : D) / 2, L = l === 'w' ? W : D; k.on(ry, out - Q.deep); if (j === 3 && !back) k.box(0, y0, 0, L - 2 * K.cut, H, Q.deep, Q.col, PANEL); else sheer(k, Q, L, y0, fh, f0, f1, room[j], slats, comb && f1 === n ? crown : 0); });
    for (const [ry, ex, ez] of [[PI / 4, 1, 1], [-PI / 4, -1, 1], [PI * 0.75, 1, -1], [-PI * 0.75, -1, -1]]) { k.on(ry, 0, ex * (W / 2 - K.cut / 2), ez * (D / 2 - K.cut / 2)); k.box(0, y0, -0.3, K.cut * SQRT2, H, 0.3, K.edge, PANEL, { ao: 0.12, dirt: 0.2 }); if (eyes) for (let f = f0; f < f1; f++) if (!slats(f)) { k.pane(0, y0 + (f - f0) * fh + fh * 0.36, 0.02, K.cut * SQRT2 - 0.5, fh * 0.50, OFFICE, own_ + 4000 + f, K.tint); for (let i = k.N.length - 12; i < k.N.length; i += 3) { k.N[i] = 0; k.N[i + 2] = ez; } } }      // (this glass hangs parallel to the broad sides and mirrors what they do)
    k.on(0, 0); k.box(0, y0 + H, -D / 2 + 0.2, W - 0.4, 0.3, D - 0.4, 0x84888a, PLAIN); if (i < at.length - 2) for (const [ry, o, l] of sides) { k.on(ry, (o === 'w' ? W : D) / 2 - 0.5); k.box(0, y0 + H, 0, l === 'w' ? W - 1 : D - 1, 1.5, 0.4, K.edge, PLAIN, { back: true }); } }
  if (shaft) for (const ry of [PI / 2, -PI / 2]) { const [a, out, h, c = K.edge] = shaft; k.on(ry, w / 2 - 0.4); k.box(0, 0, 0, a, h, out + 0.4, c, PANEL, { ao: 0.10, dirt: 0.25 }); }
  // the top: a screen of slats before the machines, a smaller house for the lifts, a rail, red lamps at the corners
  const H = g + n * fh; for (const [ry, o, l] of sides) { if (comb) { k.on(ry, (o === 'w' ? W : D) / 2 - K.deep - 0.8); k.box(0, H, 0, (l === 'w' ? W : D) - 2 * K.cut, crown * 0.72, 0.6, K.low ?? K.trim, LOUVRE, { back: true, ao: 0 }); continue; } k.on(ry, (o === 'w' ? W : D) / 2 - 0.9); const L = l === 'w' ? W : D; k.box(0, H, 0, L - 1.2, crown, 0.6, K.trim, LOUVRE, { back: true, ao: 0 }); k.box(0, H + crown, -0.1, L - 1.0, 0.5, 0.9, K.edge, PLAIN, { back: true, ao: 0 }); for (let i = 0, m = round(L / 5); i <= m; i++) k.box((i / m - 0.5) * (L - 1.6), H, 0.55, 0.32, crown, 0.35, K.col, PLAIN, { ao: 0 }); }
  k.on(0, 0); k.box(-W * 0.08, H, -D * 0.22, W * 0.44, crown + 5, D * 0.44, K.col, PANEL, { back: true }); k.box(W * 0.24, H, -D * 0.16, W * 0.14, crown + 2.4, D * 0.3, 0xb6babb, LOUVRE, { back: true }); k.box(-W * 0.2, H + crown + 5, 0, 0.3, 11, 0.3, 0xd8d4d0, PLAIN, { back: true });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lamps.push([x * (W / 2 - 0.6), H + crown + 1, z * (D / 2 - 0.6)]); if (steps.length) for (const [x, z] of [[-1, 1], [1, 1]]) lamps.push([x * (w / 2 - 0.6), g + steps[0][0] * fh + 2, z * (d / 2 - 0.6)]);
  // the hall at its foot: glass well behind a row of columns, always lit; a flat roof over the doors
  if (hall) for (const [ry, o, l] of sides) { const out = (o === 'w' ? w : d) / 2, L = l === 'w' ? w : d, m = max(2, round(L / 7.2)), cw = L / m; k.on(ry, out); for (let i = 0; i <= m; i++) k.box(min(L / 2 - 0.7, max(-L / 2 + 0.7, (i - m / 2) * cw)), 0, -1.5, 1.3, g, 1.4, K.edge, PANEL); const q = l === 'd' ? 0.03 : 0; k.box(0, g - 1.4 + q, -4.2, L - 2 * q, 1.4 - q, 4.2 - q, K.col, PANEL, { ao: 0 });
    for (let i = 0; i < m; i++) for (const j of [0, 1]) k.pane((i - m / 2 + 0.25 + j * 0.5) * cw, 0.7, -4.2, cw / 2 - 0.12, g - 2.6, OFFICE, 0, K.tint); k.box(0, 0, -4.3, L, 0.7, 0.5, 0x6f6b6c, PANEL); k.box(0, g * 0.56, -4.3, L, 0.22, 0.35, K.trim, PLAIN); if (!ry) { k.box(0, 5.2, -4.0, 13, 0.5, 7.4, K.trim, PLAIN); k.box(0, 5.7, 2.4, 12.6, 0.12, 0.9, K.edge, PLAIN); } }
  k.dirt = 1; return { H: H + crown, w, d, lamps };
}
