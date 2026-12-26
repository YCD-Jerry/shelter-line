// Hours that go by with the taps (../../SCRIPT.md, 时间的拍法): at every tap the sun, the shade, the clouds and the windows jump on a little
// and come softly to rest. It is a function of the beat alone, so a tap that is missed doesn't stop the day.
//
//   const C = ticks(from, to, { hours: [[0, light, finish], [0.5, ...], [1, ...]] })     hours: what the light is at k, 0..1
//   place('home', b, C.keys, build)      C.k(beat) -> how much of the time is gone      W.rush(b => 500 * C.k(b))   the clouds
import { corners } from 'places/land.js';

const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, lerp = (a, b, f) => a + (b - a) * f;
const COLOURS = new Set(['colour', 'sky', 'ground', 'air', 'top', 'zen', 'mid', 'hor', 'lit', 'sh', 'sunC', 'leakC', 'far', 'foot']);
// (an hour that says nothing of the far hills gives them the sky's own colours: see SKY.far)
const hills = (L) => L.film ? { ...L, film: { ...L.film, far: L.film.far ?? L.film.mid, foot: L.film.foot ?? L.film.hor } } : L;
const hue = (a, b, f) => [16, 8, 0].reduce((v, s) => v | Math.round(lerp(a >> s & 255, b >> s & 255, f)) << s, 0);
const blend = (a, b, f, key = '') => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], f)) : a && typeof a === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, a[k] === undefined ? b[k] : b[k] === undefined ? a[k] : k === 'air' && a[k] < 1 && b[k] < 1 ? lerp(a[k], b[k], f) : blend(a[k], b[k], f, k)])) : typeof a === 'number' ? COLOURS.has(key) ? hue(a, b, f) : lerp(a, b, f) : f < 0.5 ? a : b;

export function ticks(from, to, { hours, soft = 0.42 } = {}) {
  hours = hours.map(([k, L, F]) => [k, hills(L), F]);
  // as many steps as there are taps, all of one size; where nothing is tapped for more than a beat the day goes on by itself
  const T = corners(from, to).map(q => q.beat), L = []; let was = from; for (const b of [...T, to]) { for (let t = was + 1; b - t > 0.6; t += 1) L.push(t); if (b < to) L.push(b); was = b; } L.sort((a, b) => a - b);
  const n = L.length, S = L.map((b, i) => [b, Math.min(soft, ((L[i + 1] ?? b + 1) - b) * 0.92)]);
  const k = (b) => { let v = 0; for (const [t, w] of S) { if (b <= t) break; v += smooth((b - t) / w); } return v / n; };
  const at = (v) => { let i = 0; while (i < hours.length - 2 && hours[i + 1][0] <= v) i++; const [a, L0, F0] = hours[i], [c, L1, F1] = hours[i + 1], f = smooth((v - a) / (c - a)); return [blend(L0, L1, f), blend(F0, F1, f)]; };
  const keys = [[from, ...at(0)]]; S.forEach(([t, w], i) => { if (t > from + 0.01) keys.push([t, ...at(i / n)]); keys.push([t + w, ...at((i + 1) / n)]); });
  return { k, keys, n };
}
