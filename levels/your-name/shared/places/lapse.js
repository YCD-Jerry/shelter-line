// Hours that go by in seconds, as in a picture taken over a whole day and shown in a few breaths (Jerry, 26 Dec): nothing halts
// and nothing jumps. The sun is on its way in every frame, the colour of the light with it, and the clouds race over the sky.
// All of it is a function of the beat alone, so a tap that is missed doesn't stop the day.
//
//   const C = lapse(from, to, hours, { path, soft, wind })
//     hours    [[k, light, finish], ...], k 0..1: what the light is then (lights.js). Few are enough: the rest is worked out between them. An hour may leave out its finish: then that runs on from the one before to the one after
//     path     (k) => [az, el]: where the sun of the sky stands, in degrees round the world (0 = +x, 90 = +z) and over the horizon. Left out: the hours' own suns
//     soft     over how much of the time the hours run into each other
//     wind     [ahead, how far the clouds have come in the end]: 1000 is about 20 degrees for the great heaps, 35 for those over us
//   place('home', b, C.keys, (W) => { W.rush(C.wind); ... })      C.k(beat) -> how much of the time is gone
import { clamp, lerp } from './land.js';

const COLOURS = new Set(['colour', 'sky', 'ground', 'air', 'top', 'zen', 'mid', 'hor', 'lit', 'sh', 'sunC', 'leakC', 'far', 'foot', 'fleeceC']), RAD = Math.PI / 180, EVERY = 0.25;
// (an hour that says nothing of the far hills gives them the sky's own colours: see SKY.far)
const hills = (L) => L.film ? { ...L, film: { ...L.film, far: L.film.far ?? L.film.mid, foot: L.film.foot ?? L.film.hor } } : L;
const hue = (a, b, f) => [16, 8, 0].reduce((v, s) => v | Math.round(lerp(a >> s & 255, b >> s & 255, f)) << s, 0);
const blend = (a, b, f, key = '') => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], f)) : a && typeof a === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, a[k] === undefined ? b[k] : b[k] === undefined ? a[k] : k === 'air' && a[k] < 1 && b[k] < 1 ? lerp(a[k], b[k], f) : blend(a[k], b[k], f, k)])) : typeof a === 'number' ? COLOURS.has(key) ? hue(a, b, f) : lerp(a, b, f) : f < 0.5 ? a : b;

export function lapse(from, to, hours, { path = null, soft = 0.08, wind = 3000 } = {}) {
  hours = hours.map(([k, L, F]) => [k, hills(L), F]);
  const k = (b) => clamp((b - from) / (to - from)), n = Math.ceil((to - from) / EVERY), of = [, hours, hours.filter(h => h[2])], part = (v, j) => { const H = of[j]; let i = 0; while (i < H.length - 2 && H[i + 1][0] <= v) i++; const a = H[i], b = H[i + 1]; return blend(a[j], b[j], clamp((v - a[0]) / (b[0] - a[0]))); };
  // (straight from one hour to the next, and then the mean of what lies round it: so no hour is a halt)
  const at = (v, j) => { let m = part(clamp(v - soft / 2), j); [-0.25, 0, 0.25, 0.5].forEach((s, i) => { m = blend(m, part(clamp(v + s * soft), j), 1 / (i + 2)); }); return m; };
  const keys = Array.from({ length: n + 1 }, (_, i) => { const v = i / n, L = at(v, 1); L.even = true; L.film = { ...L.film, even: true }; if (path) { const [az, el] = path(v); L.film.sunE = Math.sin(el * RAD); L.film.sunX = Math.cos(az * RAD) * 40; L.film.sunZ = Math.sin(az * RAD) * 40; } return [lerp(from, to, v), L, { ...at(v, 2), even: true }]; });
  return { k, keys, wind: (b) => wind * k(b) };
}
