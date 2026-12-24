// Paints ../ranges.webp and ../ranges_n.webp, the mountains at the horizon (horizon.js): three ranges worn by water, the nearest wooded,
// the last of bare rock with old snow in its gullies, seen from one point above the plain. Kept is no light and no air, only what
// they fall on:  ranges = snow, rock, how much sky it sees, cover     ranges_n = its slope (right, up, toward us), how far off it is
//   node ranges.mjs        (a minute; needs python3 with Pillow for the last step; `only=0..2` makes one range, `tag=` keeps a trial apart)
import { relief, skyOn, Field, rnd } from '../../relief.js'; import fs from 'fs'; import { spawn, execFileSync } from 'child_process';
const A = Object.fromEntries(process.argv.slice(2).map(s => s.split('=')).map(([k, v]) => [k, isNaN(+v) ? v : +v])), g = (k, d) => A[k] ?? d;
const run = (q) => { let r; do r = q.next(); while (!r.done); return r.value; }, sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const HALF = 0.875, EYE = 300, Q = g('q', 1);      // half the width of the picture (radians), the eye above the plain, how fine
const lat = (() => { const q = rnd(99), T = new Float32Array(65536).map(() => q()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = (p, q) => T[((p & 255) << 8) | (q & 255)]; return lerp(lerp(a(i, j), a(i + 1, j), f), lerp(a(i, j + 1), a(i + 1, j + 1), f), h); }; })(), fbm = (x, y, n = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * lat(x + i * 17.3, y + i * 9.1); t += a; a *= 0.5; x *= 2.03; y *= 2.03; } return s / t; }, rid = (x, y) => 1 - Math.abs(2 * lat(x, y) - 1);
// d0..d1: from where to where it lies (metres), cell, top: height of the highest, peaks: metres from one great peak to the next
const RANGES = [
  { d0: 3600, d1: 6400, cell: 11 / Q, up: 900, top: 470, steep: 0.72, cut: 0.62, seed: 11, peak: 1500, wood: 1 },
  { d0: 7600, d1: 12200, cell: 20 / Q, up: 2100, top: 1250, steep: 0.80, cut: 0.55, seed: 23, peak: 2600, wood: 1 },
  { d0: 14500, d1: 21500, cell: 32 / Q, up: g('up', 6500), top: 3150, steep: g('steep', 1.05), cut: g('cut3', 1.3), seed: g('seed', 7), peak: g('peak', 4200), wood: 0, spur: g('spur', 1.1) } ];
const T0 = Date.now(), ONLY = g('only', -1); 
const grow = (R, n) => { const mid = (R.d0 + R.d1) / 2, L = HALF * 2 * mid * 1.02, deep = R.d1 - R.d0, C = R.cell, nu = Math.round(deep / C) + 1, nv = Math.round(L / C) + 1, k = n * 31.7;
  const crest = (v) => { const p = v / R.peak, a = rid(p + k, 3.1) , b = rid(p * 2.7 + k, 8.4), c = lat(p * 0.45 + k, 1.7); return 0.36 + 0.62 * a * (0.45 + 0.9 * c) + 0.20 * b; };
  const M = run(relief({ u0: 0, v0: -L / 2, nu, nv, cell: C, seed: R.seed, steps: g('steps', 70), cut: R.cut * C / 8, steep: R.steep, round: g('round', 0.03),
    base: (u, v) => u < deep * (0.03 + 0.10 * fbm(v / R.peak * 2.2 + k, 5.5)) ? 0 : u > deep * 0.975 ? R.top * 0.12 : null,
    lift: (u, v) => { const x = u / deep, line = 0.66 + 0.14 * (fbm(v / R.peak * 0.8 + k, 2.2, 2) - 0.5) * 2, w = x < line ? sm(x / line) : 1 - 0.8 * sm((x - line) / (1 - line)); return R.up * crest(v) * (0.10 + 0.90 * w) * (0.80 + 0.40 * fbm(u / R.peak * 3, v / R.peak * 3 + k)) * (1 + (R.spur || 0) * (rid(v / R.peak * 2.1 + 0.9 * fbm(u / R.peak * 0.9, v / R.peak * 0.6 + k, 2) + k, u / R.peak * 0.25) - 0.55) * (1 - 0.6 * sm((x - 0.4) / 0.4))); } }));
  let mx = 0; for (const x of M.h) mx = Math.max(mx, x); const K = R.top / mx; for (let i = 0; i < M.h.length; i++) M.h[i] *= K; const F = new Field(0, -L / 2, nu, nv, C); F.a.set(M.h); console.log(n, nu, nv, 'highest', mx.toFixed(0), 'scaled', K.toFixed(2), 'ms', Date.now() - T0);
  const S1 = skyOn(F, R.peak * 0.12, R.top * 0.10), S2 = skyOn(F, R.peak * 0.035, R.top * 0.032); const G = new Field(0, -L / 2, nu, nv, C); for (let i = 0; i < G.a.length; i++) G.a[i] = Math.log2(M.A[i]); return { F, G }; };
const TMP = process.env.TMP_RANGES || '/tmp/ranges'; fs.mkdirSync(TMP, { recursive: true }); const file = (n) => `${TMP}/r${n}${n === 2 && A.tag ? '_' + A.tag : ''}.bin`; if (ONLY >= 0) { const { F, G } = grow(RANGES[ONLY], ONLY); fs.writeFileSync(file(ONLY), Buffer.concat([Buffer.from(F.a.buffer), Buffer.from(G.a.buffer)])); process.exit(0); }
if (ONLY === -1) await Promise.all([0, 1, 2].map(n => new Promise((ok) => spawn(process.execPath, [process.argv[1], ...process.argv.slice(2), `only=${n}`], { stdio: 'inherit' }).on('exit', ok))));
const made = RANGES.map((R, n) => { const mid = (R.d0 + R.d1) / 2, L = HALF * 2 * mid * 1.02, deep = R.d1 - R.d0, C = R.cell, nu = Math.round(deep / C) + 1, nv = Math.round(L / C) + 1, F = new Field(0, -L / 2, nu, nv, C), G = F.like(), b = fs.readFileSync(file(n)), f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); F.a.set(f.subarray(0, nu * nv)); G.a.set(f.subarray(nu * nv));
  const S1 = skyOn(F, R.peak * 0.12, R.top * 0.10), S2 = skyOn(F, R.peak * 0.035, R.top * 0.032); return { R, F, G, S1, S2, mid, deep, n }; });
// ---- the picture, twice as fine as it is kept
const W = 2048 * 2, PR = W / (HALF * 2), LOW = g('lo', -0.075), HIGH = g('hi', 0.175), H = Math.round((HIGH - LOW) * PR / 2) * 2, N = W * H, RGBA = new Float32Array(N * 8);      // nx, ny, nz, sky, rock, snow, far, cover
for (let x = 0; x < W; x++) { const a = (x + 0.5) / PR - HALF; let top = -1;      // (rows counted from the bottom)
  for (const { R, F, G, S1, S2, mid, deep, n } of made) { const at = (u, v) => F.at(u, v), v = a * mid, st = R.cell * 0.35; let ph = null; for (let u = 0; u < deep - R.cell * 2; u += st) { const fine = (uu, vv) => at(uu, vv) + (R.wood ? 7 * (lat(uu / 9, vv / 9) - 0.5) + 14 * (fbm(uu / 60, vv / 60, 2) - 0.5) : R.top * 0.016 * (rid(uu / 120 + 0.3 * lat(uu / 300, vv / 300), vv / 70) - 0.5) + R.top * 0.012 * (fbm(uu / 50, vv / 50, 3) - 0.5)) * sm(at(uu, vv) / (R.top * 0.06)); const h = fine(u, v), d = R.d0 + u, el = Math.atan((h - EYE) / d), row = Math.floor((el - LOW) * PR); if (row <= top) continue;
      const e = R.cell * 0.9, du = (fine(u + e, v) - fine(u - e, v)) / (2 * e), dv = (fine(u, v + e) - fine(u, v - e)) / (2 * e), l = Math.hypot(du, 1, dv), t = h / R.top, sl = Math.hypot(du, dv), hol = 1 - S2.at(u, v), sky = Math.min(S1.at(u, v), 1) * 0.6 + 0.4 * S2.at(u, v), nz = fbm(u / (R.peak * 0.05), v / (R.peak * 0.05));
      const rock = R.wood ? 0 : sm((t - 0.40 + 0.26 * (nz - 0.5) + 0.10 * (sl - 0.7)) / 0.16), wet = R.wood ? 0 : G.at(u, v), gs = R.wood ? 0 : Math.hypot(at(u + e * 2, v) - at(u - e * 2, v), at(u, v + e * 2) - at(u, v - e * 2)) / (4 * e), snow = R.wood ? 0 : sm((t - 0.30 + 0.20 * (nz - 0.5)) / 0.12) * Math.max(sm((wet - 1.7 + 1.6 * (nz - 0.5) + 2.4 * (t - 0.6)) / 1.5) * sm((hol - 0.30) / 0.10), 0.9 * sm((t - 0.58 + 0.34 * (nz - 0.5)) / 0.14) * sm((0.98 - gs) / 0.26));
      for (let y = Math.max(0, top + 1); y <= Math.min(H - 1, row); y++) { const q = ((H - 1 - y) * W + x) * 8; RGBA[q] = -dv / l; RGBA[q + 1] = 1 / l; RGBA[q + 2] = -(-du) / l; RGBA[q + 3] = sky; RGBA[q + 4] = rock; RGBA[q + 5] = snow; RGBA[q + 6] = n / 2 * 0.8 + 0.2 * u / deep * 0.5 + 0.0; RGBA[q + 7] = 1; } top = row; } } }
console.log('drawn', Date.now() - T0, W, H); const tg = A.tag ? '_' + A.tag : ''; fs.writeFileSync(`${TMP}/o${tg}.bin`, Buffer.from(RGBA.buffer)); fs.writeFileSync(`${TMP}/o.json`, JSON.stringify({ W, H, LOW, HIGH, HALF }));
// half as large, each point the mean of what is there; above the crest its colours go on, so that no dark seam shows
if (A.keep !== 0) execFileSync('python3', ['-c', `
import numpy as np, sys
from PIL import Image
W, H = ${W}, ${H}; a = np.fromfile('${TMP}/o${tg}.bin', dtype=np.float32).reshape(H, W, 8); c = a[..., 7:8]; b = (a * np.concatenate([np.repeat(c, 7, 2), np.ones_like(c)], 2)).reshape(H // 2, 2, W // 2, 2, 8).mean((1, 3)); cov = b[..., 7:8]; q = b[..., :7] / np.maximum(cov, 1e-4)
for y in range(H // 2 - 2, -1, -1): e = cov[y] < 0.004; q[y] = np.where(e, q[y + 1], q[y])
u8 = lambda x: (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
Image.fromarray(u8(np.dstack([q[..., 5], q[..., 4], q[..., 3], cov[..., 0]])), 'RGBA').save(sys.argv[1] + 'ranges.webp', quality=88, method=6, exact=True)
Image.fromarray(u8(np.dstack([q[..., 0] * 0.5 + 0.5, q[..., 1], q[..., 2] * 0.5 + 0.5, q[..., 6]])), 'RGBA').save(sys.argv[1] + 'ranges_n.webp', quality=90, method=6, exact=True)
print('kept', W // 2, H // 2)`, new URL('../', import.meta.url).pathname], { stdio: 'inherit' });
