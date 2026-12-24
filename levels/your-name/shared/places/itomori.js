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
  lake: { s: 0, r: 340, R: 275, y: -24 },                 // (across: 305 real metres, thirty houses; seen from the lane it fills the picture from side to side)
  second: { s: -66, r: 170, R: 132 },                      // (where it came down: the shore, the station, half of the old lake's bank; the school stays, on its edge)
  lane: { from: -430, to: 430, wide: 13 },
  shrine: { s: -92, r: -8.6 },                             // (the foot of its steps; the great gate stands over the lane 6 m before)
  school: { s: -34, r: 34 }, bank: { s: -6, r: 27 },
  hall: { s: 66, r: -17.4 },                               // (the town hall, up eight steps)
  home: { s: -168, r: -30 },                               // (her house, above the lane)
  station: { s: 118, r: 47 },
  bluff: { from: -0.36, to: 0.62, top: 21, deep: 92 },    // (angles round the lake's middle, 0: along +s, positive: away from the lane) 
  valley: [[6, 600], [34, 700], [-22, 820], [30, 960], [-10, 1120], [70, 1320]],      // (the river that feeds the lake; the road to the world goes along it)
  peaks: [[620, -190, 330, 330], [-560, 720, 250, 300], [430, 930, 270, 260], [-300, 1180, 260, 300], [330, 1330, 250, 300], [-520, -330, 210, 330], [60, -480, 190, 300], [820, 480, 240, 330], [-880, 260, 240, 300]],      // s, r, how high, how wide. The first is the mountain with the hollow in its head
};
const K = MAP.lake, K2 = MAP.second, BL = MAP.bluff;
const edge = (s, r) => 7 * (wave(s, r, 0.021, 1) - 0.5) + 2.4 * (wave(s, r, 0.09, 4) - 0.5);
export const shore = (s, r, gone = false) => { const d = hypot(s - K.s, r - K.r) - K.R + edge(s, r); return gone ? min(d, hypot(s - K2.s, r - K2.r) - K2.R + 0.7 * edge(s + 40, r)) : d; };
export const angle = (s, r) => atan2(r - K.r, s - K.s);
// how much of the bluff is there, 0..1, at this angle
export const bluff = (a) => smooth((a - BL.from) / 0.10) * smooth((BL.to - a) / 0.16);
// from the wall on the hill's side down to the water: the lane, and four terraces under it
export const terrace = (r) => { if (r < 0) { const u = -r; return u < 8.4 ? 0 : 2.3 * smooth((u - 9.2) / 0.5) + 0.24 * max(0, u - 17); } return r < 7.6 ? 0 : -4 * smooth((r - 7.6) / 3.8) - 4 * smooth((r - 22) / 3) - 4.5 * smooth((r - 36) / 3.5) - 5 * smooth((r - 50) / 4) - 5 * smooth((r - 61) / 5); };

const CELL = 12, S0 = -960, R0 = -640, NS = 161, NR = 172; let made = null;
const river = course(MAP.valley, 4), floor = (q) => -19 + 0.022 * max(0, q.s - 30), half = (q) => 62 - 26 * smooth(q.s / 420);
// a generator: a second's work, done once
export function* survey() {
  if (made) return made; const lane = (s, r) => r > -20 && r < 66 && abs(s) < 470;
  made = yield* relief({ u0: S0, v0: R0, nu: NS, nv: NR, cell: CELL, seed: 11, steps: 60, cut: 0.42, steep: 0.62,
    base: (s, r) => { const d = shore(s, r), a = angle(s, r); if (d < 0) return K.y - 3; if (lane(s, r)) return terrace(r); if (d < 16) return K.y + 1.6; if (d < BL.deep && bluff(a) > 0.5) return BL.top + 5 * wave(s, r, 0.03, 2);
      if (r > K.r) { const q = river.near(s, r); if (q.d < half(q)) return floor(q); }
      if (s < -230 && d < 74 && r > 210 && r < 470) return K.y + 6 + d * 0.09; return d < 34 ? K.y + 2 + d * 0.12 : null; },
    lift: (s, r) => { const d = shore(s, r); let h = 58 * smooth(d / 170) + 34 * smooth((d - 200) / 400); for (const [a, b, H, w] of MAP.peaks) { const k = hypot(s - a, r - b) / w; h += (H - 60) * Math.exp(-k * k * 1.3); } if (r < 0) h = max(h, 96 * smooth(-r / 200)); return h * (0.8 + 0.4 * wave(s, r, 0.012, 3)); } });
  return made;
}
export function ground(s, r, gone = false) {
  if (!made) throw new Error('itomori: survey() first'); const d = shore(s, r), a = angle(s, r), w = 3 * (wave(s, r, 0.07, 3) - 0.5); let y = made.at(s, r) + w * smooth((d - 20) / 30) * smooth((abs(r) - 40) / 40);
  // the lane's own bank, exactly as drawn above; the wild land takes over where it ends
  const e = max(max(-20 - r, r - 60), abs(s) - 440); if (e < 34) y = lerp(terrace(r), y, smooth(e / 34));
  // the bluff: washed down in gullies, its foot in the water
  const b = bluff(a); if (b > 0 && d < BL.deep) { const g = 1 - abs(2 * wave(a * 210, 3, 0.42, 2) - 1), t = clamp((d - 1.5 * g) / (10 + 4 * g)); y = lerp(y, lerp(K.y - 1, max(y, BL.top - 1), Math.pow(t, 0.8)), b); }
  if (gone) { const d2 = hypot(s - K2.s, r - K2.r) - K2.R + 0.7 * edge(s + 40, r); if (d2 < 26) y = lerp(min(y, K.y + 1 + max(0, d2) * 1.0), y, smooth(d2 / 26)) + 3.0 * Math.exp(-(((d2 - 14) / 7) ** 2)); if (d2 < 0) y = K.y - min(9, -d2 * 0.35); }
  if (d < 0) y = min(y, K.y - 0.6 - min(8, -d * 0.35)); else if (!b) y = max(y, K.y + min(1.2, d * 0.3)); return y;
}
