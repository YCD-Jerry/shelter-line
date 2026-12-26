// Tokyo from high up, by day: a sea of small roofs to the horizon, parks between, towers in clusters, the red and white one
// among them. Three times: before sunrise and as the sun comes; under beams of light; and at the start of the flight.
//
//   yield* cityBelow(W, O, { yaw, down, seed, tone, lit, hole })     O: { x, z } where one looks from; yaw: the middle of the picture; hole(x, z): keep free
import { corners, lerp, smooth, midline, PI } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { way } from 'places/way.js';
import { rooftop } from 'places/rooftop.js';
import { metropolis, tokyo, flightMap } from 'places/metropolis.js';

// what one looks out over, by the outlook's number (seed): 6 from the top of a tower in the west of Shinjuku, toward the sun; 9 from a roof in Hiroo, under the beams
const YAW = 0.836, VIEW = { 6: () => tokyo({ from: [0.2, -0.35], look: 112, yaw: YAW, but: ['tocho', 'mitsui', 'sompo'] }), 9: () => tokyo({ from: [2.4, -4.3], look: 52, yaw: YAW }) };
// (the round trees only close by: with the clouds and the next place the whole picture has to stay under a million triangles)
const SEEN = (x, z, tree) => { const d = Math.hypot(x, z); return tree ? (d < 110 ? -1 : d < 250 ? 0 : 1) : d < 430 ? 0 : d < 980 ? 1 : d < 1900 ? 2 : 3; };
export function* cityBelow(W, O, { down = 74, seed = 6, tone = 1, lit = 0.05, ...o } = {}) { return yield* metropolis(W, O, (VIEW[seed] || VIEW[6])(), { yaw: YAW, low: -down, seed, tone, lit: lit * 0.5, lod: SEEN, ...o }); }
// the same town for the flight (p_flight.js): from the foot of Tokyo Tower to the hills, along the line u of p_land.js. Gives back what has to go once it lies behind us: [u, things]
export function* cityFlown(W, G, { loc, low, end = 690, seed = 14 }) {
  const uv = (x, z) => [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2], at = loc(end / 2 - 20, 0), H = 660, map = flightMap({ loc, end });
  const c = yield* metropolis(W, { x: 0, z: 0 }, map, { low, k: 0.5, bend: 0, yaw: PI / 4, seed, lit: 0, air: 2.0, cast: 0.45, gain: 1.35, name: 'Tokyo below', reach: 1300,
    field: { x0: at[0] - H, z0: at[1] - H, size: 2 * H, n: 1024 }, shade: { x: at[0], z: at[1], half: 520 }, plate: [[-90, -1100], [end + 80, -1100], [end + 80, 1100], [-90, 1100]].map(q => loc(...q)),
    sight: (x, z) => { const [u, v] = uv(x, z); return u > -40 && u < end && Math.abs(v) < 260 + u * 1.15 && Math.abs(v) < 900; },
    lod: (x, z, near) => { const [u, v] = uv(x, z), a = Math.abs(v); return near && a < 60 ? -1 : a < 130 ? 0 : a < 290 ? 1 : a < 540 ? 2 : 3; }, slice: (x, z) => { const [u, v] = uv(x, z); return Math.max(0, Math.floor(u / 85)) * 2 + (v > 0 ? 1 : 0); } });
  W.each(() => c.shift.value.set(G.position.x, G.position.z)); return c.parts.map(([i, o]) => [((i >> 1) + 1) * 85, [o]]);
}
// ---- the roof high over it, where one stands to see the sun come: a real one, with all that stands on a tall house's roof
// (places/rooftop.js). At daybreak it is wet from the night's rain, the lamps still burn and crows sit on the rail; at noon it is dry, and
// somebody's washing hangs in the wind: every tap is a gust in it
const EARLY = { wet: 0.85, lit: (b) => 1 - 0.85 * smooth((b - 76.6) / 1.6), seed: 2, hut: 1, crows: 7 }, NOON = { wet: 0, lit: 0, seed: 5, hut: 1, wash: true };
export function* deck(W, B0, B1, { ringC = 0xffd0a0 } = {}) {
  const R = yield* rooftop(W, B0, B1, B0 < 90 ? EARLY : NOON); way(W, B0 - 1.2, B1 + 1, { kind: 'asphalt', glow: 0.25, half: 0.7, edge: 0x2c3a52 });
  const S = stretch(W, B0, B1, { colour: ringC, power: 0.7 }); corners(B0, B1).forEach((c, i) => W.onTap(c.beat, () => { S.go(c); R.gust(); if (i === 2) R.fly(); }));
  yield; return R;
}
export const lookout = (b0, b1) => { const L = midline(b0, b1, { w: 4 }); return L.mid(lerp(b0, b1, 0.4)); };
