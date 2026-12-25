// Umbrellas for the passers-by (folk.js: crowd(W, list, { umbrellas: 0.8 })): the thing itself, its colours, and who of a crowd has one.
//
// Eight ribs, the cloth stretched flat from one to the next and cut in a little between their tips, a thin shaft, a crook. It is built
// round the left hand, along the thumb, and goes with that hand; how it is held is told in folkrig.js (under). Its parts:
//   KIT.umbrella    shaft, tip, crook and, close by, the stretchers
//   KIT.canopy      the cloth
//   KIT.film        in place of the cloth a sheet of clear plastic: drawn by itself, after all that is behind it (folkpaint.js: veil)
//
//   umbrella(b)     adds them to a figure (folkwear.js);  roof(b, kit): the plain one of somebody far off
//   ROOF[size]      [from the middle to the tip of a rib, how deep the roof is, how high its middle lies above the fist], in metres of the body that holds it
//   CLEAR           which of its colours (HUES in folkpaint.js) is the clear plastic
//   shelter(P, share, { seed, snow })     who of a crowd gets one, which, and how he holds it: p.roof = { hue, snow, hold, r }
//                   (`umbrella` in one's own words: false, or one of HUES by its name)
import { MOVES, V3 } from './folkrig.js';
import { KIT, SLOT, loft, only, palm, ribbon } from './folkbody.js';
import { HUES } from './folkpaint.js';

const { add, sub, mix } = V3, { PI, sin, cos, asin, floor, hypot } = Math, TAU = PI * 2;
export const ROOF = { F: [0.485, 0.195, 0.700], M: [0.545, 0.215, 0.760], K: [0.360, 0.150, 0.500] };
const NAMES = Object.keys(HUES), at_ = (n) => NAMES.indexOf(n); export const CLEAR = at_('clear');
const TURN = { F: ['clear', 'navy', 'red', 'clear', 'steel', 'black', 'clear', 'beige', 'navy', 'clear', 'rose', 'grey', 'clear', 'plum'], M: ['black', 'clear', 'navy', 'black', 'clear', 'grey', 'black', 'clear', 'green', 'navy', 'clear'] };
const HOLD = { F: 'ABACBACA', M: 'ACABAACA' };

// the frame of it in his left hand: up along the shaft, and a place r from the shaft, at the angle a, y above the middle of the fist
const frame = (b) => { const { a, at, X, Y, Z } = palm(b, 'L'), c = at(0.60, -0.028, 0), out = X, side = Y.map(v => -v); return { bones: only([a.hand, 1]), up: Z, out, side, on: (r, t, y) => add(add(add(c, Z, y), out, cos(t) * r), side, sin(t) * r) }; };
// a rib is bent like a bow, steeper the further out: how far out and how high, v 0 (the middle) .. 1 (its tip)
const bow = ([R, D, T]) => { const q = (R * R + D * D) / (2 * D), t1 = asin(R / q); return (v) => [q * sin(v * t1), T - q * (1 - cos(v * t1))]; };
// one of the eight pieces between two ribs: flat from rib to rib, drawn in a little toward its edge
// (it does not run to a point in the middle, where the line round it would come out in dots: the foot of the tip lies over that)
const piece = ({ on, up }, M, i) => { const rib = bow(M), A = i * TAU / 8, B = A + TAU / 8, C = A + TAU / 16; return (u, v) => { const [r, y] = rib(0.020 + 0.980 * v), p = mix(on(r, A, y), on(r, B, y), u), s = 4 * u * (1 - u), o = on(0, 0, y), c = on(1, C, y); return add(add(p, sub(c, o), -0.050 * M[0] * s * v * v), up, -0.010 * s * sin(PI * v)); }; };

export function umbrella(b) {
  const F = frame(b), { on, up, out, side, bones } = F, M = ROOF[b.size], T = M[2], k = b.k, rib = bow(M);
  for (let i = 0; i < 8; i++) { const f = piece(F, M, i), extra = (u, v) => [0.001, 0.001, (i + u) / 8, v];
    b.sheet(f, b.n(4, 2, 1), b.n([0, 0.14, 0.32, 0.52, 0.70, 0.86, 1], [0, 0.36, 0.70, 1], [0, 0.58, 1]), { slot: SLOT.cloth, kit: KIT.canopy, bones, out: up, extra, rim: b.lod < 2 ? 0.010 : 0, lw: 75 });
    b.sheet(f, b.n(4, 3, 1), b.n([0, 0.14, 0.32, 0.52, 0.70, 0.86, 1], [0, 0.28, 0.54, 0.78, 1], [0, 0.58, 1]), { slot: SLOT.film, kit: KIT.film, bones, out: up, extra, line: false }); }
  const o = { kit: KIT.umbrella, bones, lw: 45 }, ring = ([y, r]) => [on(0, 0, y), out.map(v => v * r), side.map(v => v * r), 2], rod = (rows, n, m, slot, more) => b.sheet(loft(rows.map(ring)), n, m, { ...o, slot, ...more });
  rod([[0.045, 0.0052 * k], [T * 0.5, 0.0050 * k], [T - 0.004, 0.0050 * k]], b.n(6, 4, 3), b.n(2, 1, 1), SLOT.rod);
  if (b.lod === 2) return;
  // its tip, and the crook: straight in the fist, then round and up again before it
  rod([[T - 0.004, 0.0135 * k], [T + 0.006, 0.0095 * k], [T + 0.052, 0.0040 * k], [T + 0.054, 0.0004]], b.n(6, 4), b.n(6, 3), SLOT.rod);
  const q = 0.031 * k, y0 = -0.052 * k, way = [[0, 0.066 * k], [0, 0.020 * k], [0, y0]]; for (let i = 1; i <= 6; i++) { const t = i * PI / 6; way.push([q * (1 - cos(t)), y0 - q * sin(t)]); } way.push([2 * q, y0 + 0.016 * k]);
  b.sheet(ribbon(way.map(([x, y]) => on(x, 0, y)), (t) => [0.0108 * k * (t > 0.985 || t < 0.015 ? 0.55 : 1), 0.0108 * k * (t > 0.985 || t < 0.015 ? 0.55 : 1)], () => side, b.n(20, 9), 2), b.n(7, 4), b.n(20, 9), { ...o, slot: SLOT.crook, lw: 60 });
  // close by one sees from below, or through the plastic, what holds it open
  if (!b.lod) { const y = T - 0.30 * k; rod([[y - 0.030, 0.0085], [y, 0.0095], [y + 0.004, 0.0055]], 6, 2, SLOT.rod, { line: false }); const [r, h] = rib(0.52); for (let i = 0; i < 8; i++) { const t = i * TAU / 8; b.sheet(ribbon([on(0.006, t, y), on(r, t, h - 0.004)], () => [0.0019, 0.0019], () => up, 1, 2), 3, 1, { ...o, slot: SLOT.rod, line: false }); } }
}
// far off: eight triangles
export function roof(b, kit, slot = SLOT.cloth) { const { on, up, bones } = frame(b), [R, D, T] = ROOF[b.size]; b.sheet((u, v) => on(R * v * 0.97, u * TAU, T - D * v), 8, 1, { slot, kit, bones, out: up, line: false, extra: (u, v) => [0.001, 0.001, u, v] }); }

// Who has one: so many of those who have a hand free for it, evenly down the list; whoever of two holds it for both (p.roof === true: folkpairs.js), and friends who walk side by side, in any case.
// Colours and ways of holding it go round in turn, not by chance. (Not: who runs, sits, serves, carries somebody or has him by the hand; children; and who would stand with his in another's)
const NEVER = /^(waiter|cook|teacher|kid)/, reach = (p) => p.roof.r * p.s;
export function shelter(P, share, { seed = 1, snow = 0 } = {}) {
  let load = (seed * 0.37) % 1, n = seed; const seen = {};
  for (const p of P) {
    const M = MOVES[p.move], o = p.own?.umbrella, two = p.roof === 'share', may = two || !NEVER.test(p.who) && !p.hurry && !M.air && M.sit === undefined && !M.exact && !M.way && !/^(strap|lantern)/.test(p.move) && !p.bears && !p.rides && !p.hand, must = p.roof; p.roof = null; if (!may || o === false) continue;
    // (two who stand there and talk have one each)
    if (!must && !o && !(share > 0.4 && (p.talks || P.some(q => q.talks === p)))) { load += share; if (load < 1) continue; load -= 1; }
    const { size } = p, L = TURN[size], i = seen[size] = (seen[size] ?? floor(seed * 5.3)) + 1; n++; p.roof = { hue: o && NAMES.includes(o) ? at_(o) : at_(L[i % L.length]), snow: snow ? 1 + (n * 7 + floor(p.ph * 5)) % 3 : 0, hold: two ? 'share' : p.talks || p.pose === 'talk' ? 'B' : /^old/.test(p.who) ? 'A' : /phone|call|text|photo/.test(p.move) ? 'AB'[n % 2] : HOLD[size][(n * 3 + i) % 8], r: ROOF[size][0] };
    if (!p.go && !must && P.some(q => q !== p && q.roof && !q.go && q.talks !== p && p.talks !== q && hypot(q.x - p.x, q.z - p.z) < reach(p) + reach(q))) p.roof = null;
  }
}
