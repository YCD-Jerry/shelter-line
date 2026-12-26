// The road: the route is all corners, a road is not. This is the smooth band the whole route runs in: seen along the
// diagonal it always goes forward (u), and swings from side to side (v), so its two edges are simply v against u. The
// notches between close corners are filled, long straight legs are followed, no bend is tighter than a cart could take.
// The road lies there (places/way.js), and what is put down keeps off it (world.js gap). No Three.js.
import { P, START, END, posAt } from './path.js';

const S2 = Math.SQRT1_2, H = 0.5, HALF = 1.95, BEND = 7, FROM = START - 24, TO = END + 14;
const uv = (x, z) => [(x + z) * S2, (z - x) * S2];
const [U0] = uv(posAt(FROM).x, posAt(FROM).z), N = Math.ceil((uv(posAt(TO).x, posAt(TO).z)[0] - U0) / H) + 1;
const mid = new Float32Array(N), [LO, HI] = (() => {
  // the route, sampled: v at every step of u
  { const Q = [[...uv(posAt(FROM).x, posAt(FROM).z)], ...P.filter(p => p.beat > FROM && p.beat < TO).map(p => uv(p.x, p.z)), [...uv(posAt(TO).x, posAt(TO).z)]]; let j = 0;
    for (let i = 0; i < N; i++) { const u = U0 + i * H; while (j < Q.length - 2 && Q[j + 1][0] < u) j++; const a = Q[j], b = Q[j + 1], t = Math.max(0, Math.min(1, (u - a[0]) / Math.max(1e-6, b[0] - a[0]))); mid[i] = a[1] + (b[1] - a[1]) * t; } }
  const arc = (R, far = R) => { const n = Math.floor(far / H), a = []; for (let i = -n; i <= n; i++) a.push([i, Math.sqrt(Math.max(0, R * R - i * i * H * H))]); return a; };
  const roll = (f, A, s) => f.map((_, i) => { let m = s > 0 ? -1e9 : 1e9; for (const [d, y] of A) { const k = i + d; if (k < 0 || k >= N) continue; m = s > 0 ? Math.max(m, f[k] + y) : Math.min(m, f[k] - y); } return m; });
  const soft = (f, n) => f.map((_, i) => { let v = 0, w = 0; for (let d = -n; d <= n; d++) { const k = Math.max(0, Math.min(N - 1, i + d)), c = n + 1 - Math.abs(d); v += f[k] * c; w += c; } return v / w; });
  const upper = (f) => { const wide = roll(f, arc(HALF), 1), shut = roll(roll(wide, arc(BEND), 1), arc(BEND), -1), least = roll(f, arc(1.5), 1); return soft(shut, 4).map((v, i) => Math.max(v, least[i])); };
  const hi = upper(mid), lo = upper(mid.map(v => -v)).map(v => -v); return [lo, hi];
})();
const at = (F, i) => { const k = Math.max(0, Math.min(N - 1.001, i)), a = Math.floor(k); return F[a] + (F[a + 1] - F[a]) * (k - a); };
// how far (x, z) is outside the road's edge; inside it is negative. (near enough: an edge never runs steeper than the route)
export function offRoad(x, z) {
  const [u, v] = uv(x, z), i = (u - U0) / H; if (i < 0 || i > N - 1) return 1e3; let best = -1e9, d = 1e18;
  if (v <= at(HI, i) && v >= at(LO, i)) { for (const [F, s] of [[HI, 1], [LO, -1]]) best = Math.max(best, s * (v - at(F, i)) * 0.8); return best; }
  for (let k = -12; k <= 12; k++) { const j = i + k; if (j < 0 || j > N - 1) continue; const a = at(LO, j), b = at(HI, j), dv = v > b ? v - b : v < a ? a - v : 0, q = dv * dv + k * k * H * H; if (q < d) d = q; } return Math.sqrt(d);
}
// its cross-sections from beat b0 to b1: [{ u, lo, hi }], every half metre
export function sections(b0, b1) {
  const p = posAt(b0), q = posAt(b1), a = uv(p.x, p.z)[0], b = uv(q.x, q.z)[0], L = [], n = Math.max(1, Math.ceil((b - a) / H)); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, k = (u - U0) / H; L.push({ u, lo: at(LO, k), hi: at(HI, k) }); } return L;
}
export const toXZ = (u, v) => [(u - v) * S2, (u + v) * S2];
