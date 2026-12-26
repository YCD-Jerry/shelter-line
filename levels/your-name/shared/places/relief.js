// Relief of a mountain country, worn by its own water: land that rises slowly, rain that runs down the steepest way, streams that
// cut the deeper the more of it they carry, slopes that slide when they get too steep. What is left has what real hills have and
// noise never has: one river, side valleys that join it, spurs between them that come down in steps, crests that wind.
// No Three.js: a grid of heights from a few numbers, the same every time.
export const rnd = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// soft hills between random numbers, 0..1, one a metre: scale x and y to taste
export const lattice = (seed) => { const q = rnd(seed), T = new Float32Array(4096).map(() => q()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = (p, r) => T[((p & 63) << 6) | (r & 63)]; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - g) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * g; }; };
// nu x nv heights, `cell` metres apart, from (u0, v0). base(u, v): the height where the land is held (river, plain, lake), or null
// lift(u, v): how fast it rises, about how high it would stand in the end
export function* relief({ u0, v0, nu, nv, cell, base, lift, seed = 1, steps = 70, cut = 1.0, steep = 0.78, round = 0.10 }) {
  const n = nu * nv, h = new Float32Array(n), held = new Uint8Array(n), U = new Float32Array(n), r = rnd(seed * 7919), rcv = new Int32Array(n), dist = new Float32Array(n), A = new Float32Array(n), K = new Float32Array(n);
  const jx = new Float32Array(n), jy = new Float32Array(n);
  for (let i = 0, k = 0; i < nu; i++) for (let j = 0; j < nv; j++, k++) { jx[k] = (r() - 0.5) * 0.72; jy[k] = (r() - 0.5) * 0.72; const u = u0 + (i + jx[k]) * cell, v = v0 + (j + jy[k]) * cell, b = base(u, v); U[k] = lift(u, v); K[k] = 0.75 + 0.5 * r(); if (b !== null) { held[k] = 1; h[k] = b; } else h[k] = r() * 1.5; }
  // (its eight neighbours, and how far off each one is: that never changes)
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], to = new Int32Array(n * 8).fill(-1), off = new Float64Array(n * 8); for (let i = 0, k = 0; i < nu; i++) for (let j = 0; j < nv; j++, k++) for (let e = 0; e < 8; e++) { const [a, b] = N8[e], p = i + a, q = j + b; if (p < 0 || q < 0 || p >= nu || q >= nv) continue; const m = to[k * 8 + e] = p * nv + q; off[k * 8 + e] = Math.hypot(a + jx[m] - jx[k], b + jy[m] - jy[k]) * cell; }
  const dt = 1 / steps, first = new Int32Array(n + 1), donors = new Int32Array(n), stack = new Int32Array(n), fill = new Int32Array(n);
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < n; k++) if (!held[k]) h[k] += U[k] * dt;
    first.fill(0);
    for (let k = 0; k < n; k++) { rcv[k] = k; dist[k] = 1; if (held[k]) continue; const y = h[k]; let best = 0; for (let e = k * 8; e < k * 8 + 8; e++) { const m = to[e]; if (m < 0) continue; const sl = (y - h[m]) / off[e]; if (sl > best) { best = sl; rcv[k] = m; dist[k] = off[e]; } } }
    for (let k = 0; k < n; k++) if (rcv[k] !== k) first[rcv[k] + 1]++; for (let k = 0; k < n; k++) { first[k + 1] += first[k]; fill[k] = first[k]; } for (let k = 0; k < n; k++) if (rcv[k] !== k) donors[fill[rcv[k]]++] = k;
    let top = 0; for (let k = 0; k < n; k++) if (rcv[k] === k) { stack[top++] = k; } for (let a = 0; a < top; a++) { const k = stack[a]; for (let d = first[k]; d < first[k + 1]; d++) stack[top++] = donors[d]; }
    A.fill(1); for (let a = top - 1; a >= 0; a--) { const k = stack[a]; if (rcv[k] !== k) A[rcv[k]] += A[k]; }
    for (let a = 0; a < top; a++) { const k = stack[a], m = rcv[k]; if (m === k || held[k]) continue; const f = cut * K[k] * dt * 60 * Math.sqrt(A[k]) / dist[k]; h[k] = (h[k] + f * h[m]) / (1 + f); const lim = h[m] + steep * dist[k]; if (h[k] > lim) h[k] += (lim - h[k]) * 0.7; }
    if (round) { for (let i = 1; i < nu - 1; i++) for (let j = 1; j < nv - 1; j++) { const k = i * nv + j; if (held[k]) continue; const m = (h[k - 1] + h[k + 1] + h[k - nv] + h[k + nv]) / 4; if (h[k] > m) h[k] += (m - h[k]) * round; } }
    if (s % 10 === 9) yield;
  }
  // from the uneven grid to an even one is not worth the trouble: a little smoothing hides that the points were moved
  return { h, A, nu, nv, u0, v0, cell, at: smoothAt(h, nu, nv, u0, v0, cell), water: smoothAt(A, nu, nv, u0, v0, cell) };
}
// between the points: a soft curve through them (B-spline), so that no facets show
export function smoothAt(h, nu, nv, u0, v0, cell) {
  const w = [0, 0, 0, 0], z = [0, 0, 0, 0], W = (t, o) => { const a = 1 - t; o[0] = a * a * a / 6; o[1] = (3 * t * t * t - 6 * t * t + 4) / 6; o[2] = (3 * a * a * a - 6 * a * a + 4) / 6; o[3] = t * t * t / 6; };
  return (u, v) => { let x = (u - u0) / cell, y = (v - v0) / cell; x = Math.min(nu - 1.001, Math.max(0, x)); y = Math.min(nv - 1.001, Math.max(0, y)); const i = Math.floor(x), j = Math.floor(y); W(x - i, w); W(y - j, z); let s = 0; for (let a = 0; a < 4; a++) { const p = Math.min(nu - 1, Math.max(0, i + a - 1)) * nv; for (let b = 0; b < 4; b++) s += w[a] * z[b] * h[p + Math.min(nv - 1, Math.max(0, j + b - 1))]; } return s; };
}

// ---------------------------------------------------------------- what one asks of a piece of land
// numbers on a grid, straight between them
export class Field {
  constructor(u0, v0, nu, nv, cell) { Object.assign(this, { u0, v0, nu, nv, cell }); this.a = new Float32Array(nu * nv); }
  fill(f) { const { a, nu, nv, u0, v0, cell } = this; for (let i = 0, k = 0; i < nu; i++) for (let j = 0; j < nv; j++, k++) a[k] = f(u0 + i * cell, v0 + j * cell, k); return this; }
  at(u, v) { const { a, nu, nv } = this; let x = (u - this.u0) / this.cell, y = (v - this.v0) / this.cell; x = x < 0 ? 0 : x > nu - 1.001 ? nu - 1.001 : x; y = y < 0 ? 0 : y > nv - 1.001 ? nv - 1.001 : y; const i = x | 0, j = y | 0, f = x - i, g = y - j, k = i * nv + j; return (a[k] * (1 - g) + a[k + 1] * g) * (1 - f) + (a[k + nv] * (1 - g) + a[k + nv + 1] * g) * f; }
  like() { return new Field(this.u0, this.v0, this.nu, this.nv, this.cell); }
}
// a river or a road: a soft curve through points, cut into steps of one length. near(u, v): how far off, how far along (metres), which side
export function course(P, step = 3) {
  const L = [], raw = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let t = 0; t < 1; t += 0.02) raw.push([0, 1].map(k => 0.5 * ((2 * b[k]) + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t))); } raw.push(P[P.length - 1].slice(0, 2));
  let s = 0, next = 0; for (let i = 0; i < raw.length - 1; i++) { const [a, b] = raw[i], [c, d] = raw[i + 1], l = Math.hypot(c - a, d - b); while (next <= s + l) { const f = l ? (next - s) / l : 0; L.push({ u: a + (c - a) * f, v: b + (d - b) * f, s: next }); next += step; } s += l; }
  L.forEach((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b.u - a.u, b.v - a.v) || 1; p.du = (b.u - a.u) / l; p.dv = (b.v - a.v) / l; }); L.forEach((p, i) => { const a = L[Math.max(0, i - 6)], b = L[Math.min(L.length - 1, i + 6)]; p.bend = (a.du * b.dv - a.dv * b.du); });      // (bend > 0: it turns toward +v)
  L.near = (u, v) => { let d = 1e18, k = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = (p.u - u) * (p.u - u) + (p.v - v) * (p.v - v); if (q < d) { d = q; k = i; } } const p = L[k], x = (v - p.v) * p.du - (u - p.u) * p.dv; return { d: Math.sqrt(d), s: p.s, x, p }; };      // (x: across, + on the +v side of one going along)
  L.at = (s) => L[Math.max(0, Math.min(L.length - 1, Math.round(s / step)))]; L.long = L[L.length - 1].s; L.step = step; return L;
}
// how much of the sun reaches each place (0..1), going up from `top` toward the sun (u, y, v; any length) over what stands in `F`
export function* sunOn(F, top, sun, soft = 0.09) {
  const l = Math.hypot(sun[0], sun[2]), a = sun[0] / l, b = sun[2] / l, e = sun[1] / l, S = F.like(); let hi = -1e9; for (const x of F.a) if (x > hi) hi = x;
  for (let i = 0, k = 0; i < F.nu; i++) { const u = F.u0 + i * F.cell; for (let j = 0; j < F.nv; j++, k++) { const v = F.v0 + j * F.cell, y = top.a[k]; let q = 1, d = F.cell * 1.2; while (y + d * e < hi && q > -1) { const g = (y + d * e - F.at(u + a * d, v + b * d)) / d; if (g < q) q = g; d += F.cell * 0.8 + d * 0.06; } S.a[k] = Math.max(0, Math.min(1, 0.5 + q / soft)); } if (i % 40 === 39) yield; }
  return S;
}
// how much sky each place sees, from how it lies among its neighbours: hollows little, crests all
export function skyOn(F, wide = 26, deep = 15) {
  const { nu, nv } = F, R = Math.max(1, Math.round(wide / F.cell)), T = new Float32Array(nu * nv), S = F.like(), n = 2 * R + 1;
  for (let i = 0; i < nu; i++) { let s = 0; for (let j = -R; j <= R; j++) s += F.a[i * nv + Math.max(0, Math.min(nv - 1, j))]; for (let j = 0; j < nv; j++) { T[i * nv + j] = s / n; s += F.a[i * nv + Math.min(nv - 1, j + R + 1)] - F.a[i * nv + Math.max(0, j - R)]; } }
  for (let j = 0; j < nv; j++) { let s = 0; for (let i = -R; i <= R; i++) s += T[Math.max(0, Math.min(nu - 1, i)) * nv + j]; for (let i = 0; i < nu; i++) { S.a[i * nv + j] = Math.max(0.18, Math.min(1, 0.66 + (F.a[i * nv + j] - s / n) / deep * 0.5)); s += T[Math.min(nu - 1, i + R + 1) * nv + j] - T[Math.max(0, i - R) * nv + j]; } }
  return S;
}
// which places are seen from any of the points [u, y, v] (all look along +u); what is never seen need not be there
export function* seenFrom(F, eyes, { spare = 3, half = 1.15, far = 900 } = {}) {
  const S = F.like(), { nu, nv, u0, v0, cell } = F, n = Math.ceil(half * 2 / (cell * 0.8 / far)); let c = 0;
  for (const [eu, ey, ev] of eyes) { for (let q = 0; q <= n; q++) { const a = -half + 2 * half * q / n, du = Math.cos(a), dv = Math.sin(a); let top = -1e9; for (let d = 4; d < far; d += Math.max(2.5, Math.min(cell, d * 0.03))) { const u = eu + du * d, v = ev + dv * d; if (u < u0) continue; if (u > u0 + (nu - 1) * cell || Math.abs(v) > Math.abs(v0)) break; const h = F.at(u, v), t = (h - ey) / d; if (t > top - spare / d) { const i = Math.round((u - u0) / cell), j = Math.round((v - v0) / cell); S.a[i * nv + j] = 1; } if (t > top) top = t; } } if (++c % 3 === 0) yield; }
  // (and what stands beside a place that is seen)
  const T = F.like(); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let m = 0; for (let a = -1; a < 2 && !m; a++) for (let b = -1; b < 2; b++) { const p = i + a, r = j + b; if (p >= 0 && r >= 0 && p < nu && r < nv && S.a[p * nv + r]) { m = 1; break; } } T.a[i * nv + j] = m; } return T;
}
