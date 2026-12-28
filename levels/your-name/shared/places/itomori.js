// The one Itomori. Lake, hills, lane, gate, school: everything that is a fixed place in the town has its position here and nowhere
// else, for all four chapters. A chapter chooses where on the lane it stands, the hour and the weather, never the land. No Three.js.
//
//   s   metres along the lane (the way one walks to school is +s), 0: beside the middle of the lake
//   r   metres to the right of it, downhill, to the water. The lane is level, y = 0. All in the world's metres: LIFE (size.js) to one real one
//   ground(s, r)   how high the land is, the water left out     shore(s, r)   metres to the water's edge, negative in the lake
//   gone: true     three years later: the second round water has broken into the first
import { relief, course } from './relief.js';
import { LIFE } from './size.js';

const { hypot, min, max, abs, sin, cos, atan2, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const wave = (x, z, k, s = 0) => 0.5 + 0.25 * sin(x * k + s + sin(z * k * 0.7 + s) * 1.7) + 0.25 * sin(z * k * 1.23 - s * 2 + sin(x * k * 0.6) * 1.9);

export const MAP = {
  life: LIFE,
  lake: { s: 0, r: 425, R: 360, y: -24 },                 // (across: 400 real metres; seen from the lane it fills the picture from side to side)
  second: { s: -462, r: 100, R: 420 },                    // (where it came down: the shrine, her house, half the lane. LARGER than the old lake, and broken into it: two rounds joined, like a gourd. The school stays, on its edge)
  lane: { from: -1110, to: 430, wide: 13 },
  shrine: { s: -92, r: -8.6 },                             // (the foot of its steps; the great gate stands over the lane 6 m before)
  school: { s: -34, r: 34 }, bank: { s: -6, r: 27 },
  hall: { s: 66, r: -17.4 },                               // (the town hall, up eight steps)
  home: { s: -168, r: -30 },                               // (her house, above the lane)
  station: { s: 118, r: 47 },
  bluff: { from: [430, 400], to: [196, 330], wide: 58, top: 15 },      // (a tongue of land that reaches into the lake, its bare side toward the school)
  valley: [[-30, 770], [34, 850], [-22, 960], [30, 1090], [-10, 1240], [70, 1460]],      // (the river that feeds the lake; the road to the world goes along it)
  peaks: [[640, -240, 340, 330], [-620, 860, 250, 300], [520, 1090, 260, 260], [-330, 1360, 270, 300], [350, 1500, 260, 300], [-560, -360, 210, 330], [60, -500, 170, 300], [900, 520, 230, 300], [-900, 320, 230, 300]],      // s, r, how high, how wide. The first is the mountain with the hollow in its head
};
const K = MAP.lake, K2 = MAP.second, BL = MAP.bluff;
const edge = (s, r) => 7 * (wave(s, r, 0.021, 1) - 0.5) + 2.4 * (wave(s, r, 0.09, 4) - 0.5);
// (d: metres to the middle of the tongue, less its width)
const tongue = (s, r) => { const [a, b] = BL.from, [c, e] = BL.to, x = c - a, z = e - b, t = clamp(((s - a) * x + (r - b) * z) / (x * x + z * z)); return hypot(s - a - x * t, r - b - z * t) - BL.wide * (0.78 + 0.5 * wave(s, r, 0.017, 8)); };
// (the same place is asked about again and again, one question after the other)
const last = { s: NaN, r: NaN, t: 0, d: 0 }, know = (s, r) => { if (s !== last.s || r !== last.r) { last.s = s; last.r = r; last.t = tongue(s, r); last.d = max(hypot(s - K.s, r - K.r) - K.R + edge(s, r), -last.t); } return last; };
export const shore = (s, r, gone = false) => { const { d } = know(s, r); return gone ? min(d, hypot(s - K2.s, r - K2.r) - K2.R + 0.7 * edge(s + 40, r)) : d; };
// how much of the bare bluff is here, 0..1
export const bluff = (s, r) => s >= 388 ? 0 : smooth((10 - know(s, r).t) / 14) * smooth((388 - s) / 40);
// from the wall on the hill's side down to the water: the lane, and four terraces under it
export const terrace = (r) => { if (r < 0) { const u = -r; return u < 8.4 ? 0 : 2.3 * smooth((u - 9.2) / 0.5) + 0.24 * max(0, u - 17); } return r < 7.6 ? 0 : -4 * smooth((r - 7.6) / 3.8) - 4 * smooth((r - 22) / 3) - 4.5 * smooth((r - 36) / 3.5) - 5 * smooth((r - 50) / 4) - 5 * smooth((r - 61) / 5); };

const CELL = 12, S0 = -1200, R0 = -640, NS = 181, NR = 192; let made = null;
const river = course(MAP.valley, 4), floor = (q) => -19 + 0.022 * max(0, q.s - 30), half = (q) => 62 - 26 * smooth(q.s / 420);
// a generator: a second's work, done once
export function* survey() {
  if (made) return made; const lane = (s, r) => r > -20 && r < 66 && s > MAP.lane.from - 30 && s < MAP.lane.to + 40;
  made = yield* relief({ u0: S0, v0: R0, nu: NS, nv: NR, cell: CELL, seed: 11, steps: 60, cut: 0.42, steep: 0.62,
    base: (s, r) => { const d = shore(s, r); if (d < 0) return K.y - 3; if (lane(s, r)) return terrace(r); if (d < 16) return K.y + 1.6; if (bluff(s, r) > 0.5) return BL.top + 7 * wave(s, r, 0.03, 2) + 0.10 * max(0, s - 196);
      if (r > K.r) { const q = river.near(s, r); if (q.d < half(q)) return floor(q); }
      if (s < -300 && d < 74 && r > 270 && r < 590) return K.y + 6 + d * 0.09; return d < 34 ? K.y + 2 + d * 0.12 : null; },
    lift: (s, r) => { const d = shore(s, r); let h = 40 * smooth(d / 190) + 46 * smooth((d - 190) / 420); for (const [a, b, H, w] of MAP.peaks) { const k = hypot(s - a, r - b) / w; h += (H - 60) * Math.exp(-k * k * 1.3); } if (r < 0) h = max(h, 88 * smooth(-r / 220)); return h * (0.8 + 0.4 * wave(s, r, 0.012, 3)); } });
  return made;
}
export function ground(s, r, gone = false) {
  if (!made) throw new Error('itomori: survey() first'); const d = shore(s, r), w = 3 * (wave(s, r, 0.07, 3) - 0.5); let y = made.at(s, r) + w * smooth((d - 20) / 30) * smooth((abs(r) - 40) / 40);
  // the lane's own bank, exactly as drawn above; the wild land takes over where it ends
  const e = max(-20 - r, r - 60, MAP.lane.from - 10 - s, s - MAP.lane.to - 10); if (e < 34) y = lerp(terrace(r), y, smooth(e / 34));
  // the bluff: washed down in gullies, its foot in the water
  const b = bluff(s, r); if (b > 0 && d < 40) { const g = 1 - abs(2 * wave(s + r * 0.4, 3, 0.21, 2) - 1), t = clamp((d - 1.5 * g) / (10 + 4 * g)); y = lerp(y, lerp(K.y - 1, max(y, BL.top - 1), Math.pow(t, 0.8)), b); }
  if (gone) { const d2 = hypot(s - K2.s, r - K2.r) - K2.R + 0.7 * edge(s + 40, r); if (d2 < 170) y = lerp(min(y, K.y + 1 + 0.34 * max(0, d2) + 5 * smooth(d2 / 9) * wave(s, r, 0.05, 6)), y, smooth((d2 - 20) / 150)) + 2.4 * Math.exp(-(((d2 - 14) / 7) ** 2)); if (d2 < 0) y = K.y - min(9, -d2 * 0.35); }
  if (d < 0) y = min(y, K.y - 0.6 - min(8, -d * 0.35)); else if (!b) { const e = gone ? shore(s, r, true) : d; if (e > 0) y = max(y, K.y + min(1.2, e * 0.3)); } return y;
}
// ---- what stands on it. Lists, always the same: whoever draws the town takes its houses and its woods from here
const rnd = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// rows along the lane: r, a house every so many metres, which side it looks to (+1: at the water)
const ROWS = [[-15.5, 15, 1], [-31, 21, 1], [17, 13, -1], [31, 16, 1], [44, 17, 1], [57, 21, 1]];
// hamlets further off: s, r, how many, how wide
const HAMLETS = [[352, 352, 14, 44], [430, 420, 14, 50], [-402, 400, 24, 62], [-404, 520, 12, 48], [20, 838, 26, 60], [120, 815, 12, 36], [-90, 828, 12, 40], [10, 960, 14, 44], [330, 104, 14, 46], [-330, 112, 14, 46]];
let HOMES = null, near = null;
// the edge of the second water on the near side of the lane, r metres to its right
export const brink = (r = 0) => K2.s - Math.sqrt(K2.R ** 2 - (r - K2.r) ** 2);
export const flat = (s, r) => abs(ground(s + 7, r) - ground(s - 7, r)) + abs(ground(s, r + 7) - ground(s, r - 7));      // how much it falls over the size of a house
// every house: { s, r, y, ry (0: its front looks along +s, turning toward +r), row }
export function homes(gone = false) {
  if (!HOMES) { const q = rnd(77), L = [], P = MAP, far = (s, r, d) => L.every(h => hypot(h.s - s, h.r - r) > d), put = (s, r, ry, row, d) => { if (shore(s, r) < 9 || !far(s, r, d) || hypot(s - P.school.s, r - P.school.r) < 42 || r < 0 && (abs(s - P.shrine.s) < 11 || abs(s - P.hall.s) < 20) || abs(s - P.station.s) < 40 && abs(r - P.station.r) < 13) return; L.push({ s, r, y: ground(s, r), ry, row }); };
    ROWS.forEach(([r, step, face], i) => { for (let s = -415 + q() * step; s < 415; s += step * (0.95 + q() * 0.5 + (q() < (abs(s) > 230 ? 0.55 : 0.2) ? 1.3 : 0))) put(s, r + (q() - 0.5) * 2.4, face * PI / 2 + (q() - 0.5) * 0.16, i, 13.2); });
    HAMLETS.forEach(([s, r, n, w], i) => { for (let k = 0, got = 0; k < n * 14 && got < n; k++) { const a = q() * 2 * PI, d = Math.sqrt(q()) * w, x = s + cos(a) * d * 1.3, z = r + sin(a) * d, m = L.length; if (shore(x, z) < 12 || flat(x, z) > 7) continue; put(x, z, atan2(K.r - z, K.s - x) + (q() - 0.5) * 0.5, 10 + i, 17); if (L.length > m) got++; } }); HOMES = L; near = new Map(); for (const h of L) { const k = Math.round(h.s / 20) * 4096 + Math.round(h.r / 20); near.set(k, [...(near.get(k) || []), h]); } }
  return gone ? HOMES.filter(h => hypot(h.s - K2.s, h.r - K2.r) > K2.R + 170 && shore(h.s, h.r, true) > 20) : HOMES;
}
const home = (s, r) => { let d = 99; const a = Math.round(s / 20), b = Math.round(r / 20); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const h of near.get((a + i) * 4096 + b + j) || []) d = min(d, hypot(h.s - s, h.r - r)); return d; };
const lat = new Float32Array(4096), lr = rnd(41); for (let i = 0; i < 4096; i++) lat[i] = lr();
const patch = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (p, q) => lat[((p & 63) << 6) | (q & 63)]; return lerp(lerp(a(i, j), a(i + 1, j), f), lerp(a(i, j + 1), a(i + 1, j + 1), f), g); };
// what grows there: 0 nothing, 1 broad crowns, 2 cedars, 3 rice and gardens. No hill of Itomori is bald
export function grows(s, r, gone = false) {
  homes(); const d = shore(s, r, gone); if (d < 3) return 0; if (gone && hypot(s - K2.s, r - K2.r) < K2.R + 30 + 70 * patch(s * 0.02 + 5, r * 0.02)) return 0; const along = s > MAP.lane.from && s < MAP.lane.to; if (along && r > -9 && r < 9) return 0; if (home(s, r) < 9.5) return 0;
  if (hypot(s - MAP.school.s, r - MAP.school.r) < 30 || r < 0 && r > -32 && (abs(s - MAP.shrine.s) < 5 || abs(s - MAP.hall.s) < 14)) return 0;
  if (d < 15 && bluff(s, r) > 0.4) return 0; const n = patch(s * 0.011, r * 0.011) * 0.7 + patch(s * 0.03 + 9, r * 0.03) * 0.3, m = wave(s, r, 0.055, 9);
  // (no field on a slope that falls more than a third of a metre in a metre: there are trees. Else the side of a hill stands bare in the middle of its wood)
  const field = () => r < 66 || hypot(ground(s + 7, r, gone) - ground(s - 7, r, gone), ground(s, r + 7, gone) - ground(s, r - 7, gone)) < 14 * 0.36 ? 3 : 1;
  if (along && s > -440 && r > -40 && r < 66 || home(s, r) < 22) return m > 0.62 ? 1 : m < 0.24 ? 2 : m < 0.44 ? field() : 1;
  if (r > K.r && river.near(s, r).d < half(river.near(s, r)) - 6 && n < 0.62) return field(); return n > 0.54 ? 2 : 1;
}
// the waterline of the tongue of land from one side of its root round to the other: [s, r, ns, nr (toward the water), how high 0..1]
export function bank() {
  const [a, b] = BL.from, [c, e] = BL.to, l = hypot(c - a, e - b), ux = (c - a) / l, uz = (e - b) / l, L = [], out = (s, r, x, z) => { let d = 12; while (d < BL.wide * 2 && -tongue(s + x * d, r + z * d) > 0) d += 1; L.push([s + x * d, r + z * d, x, z]); };
  for (let t = 0.06; t < 1; t += 0.018) out(a + ux * l * t, b + uz * l * t, uz, -ux); for (let i = 0; i <= 40; i++) { const q = PI / 2 - PI * i / 40, f = cos(q), g = sin(q); out(c, e, ux * f + uz * g, uz * f - ux * g); } for (let t = 0.982; t > 0.06; t -= 0.018) out(a + ux * l * t, b + uz * l * t, -uz, ux);
  const M = L.map((p, i) => { const q = [0, 0, 0, 0]; for (let j = -2; j <= 2; j++) { const o = L[min(L.length - 1, max(0, i + j))]; for (let k = 0; k < 4; k++) q[k] += o[k] / 5; } return [...q, smooth(min(i, L.length - 1 - i) / 7)]; }); return M.filter(([s, r]) => hypot(s - K.s, r - K.r) < K.R - 2);
}
