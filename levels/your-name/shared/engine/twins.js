// Lighter twins. The head of a flower is a few hundred triangles, a bush in bloom some thousands; ninety metres off the one
// is six dots high and the other sixty, and nothing of all that can be seen. So a shape that is drawn often gets twins once
// the level stands: the same shape, with everything smaller than so many centimetres drawn together. Which one is drawn
// is a matter of dots, not of metres: a twin is taken from where what it leaves out is smaller than one dot (batch.js and
// cull.js ask level() for every thing in every picture). A phone, whose dots are half as large to the eye, goes over nearer.
// The makers need not know. How a twin is made:
//  - large triangles first. Each corner falls into a cell of a grid; the first corner in a cell is where the cell's corner
//    stays, so walls and edges keep their place and small things go to them. A triangle with two corners in one cell is gone;
//  - what is thinner than a cell (a blade of grass, a stem, a twig, a petal) would vanish that way. Such a piece is drawn as
//    a plain ribbon along its own length instead, as broad as before; a crumb becomes a crumb of eight corners. Of many
//    blades much thinner than a cell one in two or four is drawn, and broader. No piece may lose more than a quarter of its
//    faces: rather it stays as it is;
//  - a crown of leaves (plants.js) keeps its heaps, drawn together, and one flower or sprig in two, four or eight, larger.
// A twin that does not save much is not kept. userData.whole = true on a thing: it is always drawn in full.
// A shape may bring its own, lighter and lighter: geometry.userData.twins = [{ g, e: metres of what it leaves out }, ...].
// To see the level without twins: window.__twinsOff = true.
import * as THREE from 'three';
import { LOOKCFG } from './look.js';

const FAMILY = new WeakMap(), NONE = [];
const LINES = 1440, HAND = 1000;                      // the picture is taken to be so many dots high (at least), on a computer and in the hand
const LEAST = 60, MUCH = 5000, WORTH = 0.65, FINE = 0.4;          // triangles a shape has; of all its places together; a twin has at most this part of the one before it; no cell is larger (metres: what it leaves out is one dot 300 m off, few things are seen from there)

// the twins of a shape, lighter and lighter: [{ g, e: metres of what it leaves out, tri }]
export const twins = (g) => FAMILY.get(g) || NONE;
// how many dots a metre is, one metre off
export const dots = (cam, lines = 0) => (LOOKCFG.phone || LOOKCFG.low ? HAND : Math.max(LINES, lines)) / 2 * cam.projectionMatrix.elements[5];
// which twin (0: the shape itself) is right at d metres, for a thing drawn k times its size. was: the one drawn now; it goes back a little later than it came, so nothing flickers at the border
export function level(L, d, k, dot, was = 0) { if (window.__twinsOff) return 0; let i = 0; while (i < L.length && L[i].e * k * dot * (i < was ? 0.94 : 1) < d) i++; return i; }

// ---------------------------------------------------------------- the numbers of a shape
const data = (a) => a.isInterleavedBufferAttribute ? a.data : a, wide = (a) => a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize;
// a new shape: corner i of it is corner src[i] of g, but stands at pos
function put(g, pos, src, idx) {
  const h = new THREE.BufferGeometry(), n = src.length; h.name = g.name;
  for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) continue; if (k === 'position') { h.setAttribute(k, new THREE.BufferAttribute(new Float32Array(pos), 3)); continue; }
    const D = data(a), s = wide(a), A = D.array, B = new A.constructor(n * s); for (let i = 0; i < n; i++) for (let q = 0, f = src[i] * s; q < s; q++) B[i * s + q] = A[f + q];
    if (a.isInterleavedBufferAttribute) { const N = new THREE.InterleavedBuffer(B, s); if (D.isFloat16BufferAttribute) N.isFloat16BufferAttribute = true; h.setAttribute(k, new THREE.InterleavedBufferAttribute(N, a.itemSize, a.offset, a.normalized)); } else h.setAttribute(k, new THREE.BufferAttribute(B, s, a.normalized)); }
  h.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; return h;
}
// Whole numbers in threes -> a number (put it into v[slot]). One table does for all: begin() empties it at no cost. All that
// is worked out here is worked out some hundred thousand times while a level loads, so nothing is made anew that can be kept
class Table {
  constructor() { this.now = 0; this.grow(4096); }
  grow(s) { this.m = s - 1; this.k = new Int32Array(s * 3); this.v = new Int32Array(s); this.t = new Int32Array(s); this.now = 0; }
  begin(n) { if (this.m < n * 2) { let s = this.m + 1; while (s < n * 2) s *= 2; this.grow(s); } this.now++; }
  at(a, b, c) { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = (h ^ (h >>> 15)) & this.m; const K = this.k, t = this.t, now = this.now; while (t[h] === now) { const i = h * 3; if (K[i] === a && K[i + 1] === b && K[i + 2] === c) return h; h = (h + 1) & this.m; } const i = h * 3; K[i] = a; K[i + 1] = b; K[i + 2] = c; t[h] = now; this.v[h] = -1; return h; }
}
const CELL = new Table(), DONE = new Table(), H = new Int32Array(3), W = new Int32Array(3); let MARK = new Int32Array(4096), KEY = new Uint8Array(4096), mark = 0;      // (MARK, KEY: a number for each corner of a shape)
const SLOT = Array.from({ length: 56 }, () => ({ on: 0, f: 0, n: 0, v: 0, x: 0, y: 0, z: 0, o: 0 })), HAD = new Int32Array(56 ** 3); let slot = 0;                       // (ribbon: at most 7 steps of 8 corners)

// what is learnt of a shape once, for all its twins: its triangles by size, and the pieces it is made of
function study(g, from = 0, to = Infinity) {
  const P = g.attributes.position.array, n = g.attributes.position.count, I0 = g.index ? g.index.array : null, m = Math.min(to, I0 ? I0.length : n), T = Math.floor((m - from) / 3), I = new Uint32Array(T * 3); for (let i = 0; i < T * 3; i++) I[i] = I0 ? I0[from + i] : from + i;
  if (MARK.length < n) { MARK = new Int32Array(n * 2); KEY = new Uint8Array(n * 2); mark = 0; }
  // corners that stand in the same place belong together, whatever else they are
  const at = new Int32Array(n).fill(-1), up = new Int32Array(n), Q = 4096; let u = 0; CELL.begin(n);
  for (let i = 0; i < I.length; i++) { const v = I[i]; if (at[v] >= 0) continue; const h = CELL.at(Math.round(P[v * 3] * Q), Math.round(P[v * 3 + 1] * Q), Math.round(P[v * 3 + 2] * Q)); if (CELL.v[h] < 0) { CELL.v[h] = u; up[u] = u; u++; } at[v] = CELL.v[h]; }
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const area = new Float64Array(T), N = new Float32Array(T * 3), edge = new Float32Array(T);      // (edge: a triangle's shortest side)
  for (let t = 0; t < T; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], wx = ux - vx, wy = uy - vy, wz = uz - vz; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[t * 3] = x; N[t * 3 + 1] = y; N[t * 3 + 2] = z; area[t] = Math.sqrt(x * x + y * y + z * z);
    edge[t] = Math.sqrt(Math.min(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz));
    const p = root(at[I[t * 3]]), q = root(at[I[t * 3 + 1]]), r = root(at[I[t * 3 + 2]]); if (p !== q) up[p] = q; const w = root(q); if (w !== r) up[r] = w; }
  const by = new Map(); for (let t = 0; t < T; t++) { if (!(area[t] > 0)) continue; const r = root(at[I[t * 3]]); let L = by.get(r); if (!L) by.set(r, L = []); L.push(t); }
  const S = { g, P, I, T, N, area, edge, pieces: null, like: null, out: null }; S.pieces = [...by.values()].map(L => measure(S, L)); return S;
}
// Which corners may be drawn as one: those that face the same way and have the same colour and place in the picture. The
// makers' own numbers (how it sways, which part it is): what they mean is not known here, so only like goes to like. Each
// is written so that a difference of 1 is as much as may be
function likes(S) {
  const g = S.g, n = g.attributes.position.count, L = [], put = (a, k, d) => { const A = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) A[i * k + q] = a.getComponent(i, q) / d; L.push({ A, k }); };
  for (const k in g.attributes) { const a = g.attributes[k]; if (k === 'position' || k === 'normal' || a.isInstancedBufferAttribute) continue; if (k === 'uv') put(a, 2, 0.06); else if (k === 'color') put(a, 3, 0.16); else { let lo = Infinity, hi = -Infinity; for (let i = 0; i < S.I.length; i += 7) for (let q = 0; q < a.itemSize; q++) { const v = a.getComponent(S.I[i], q); if (v < lo) lo = v; if (v > hi) hi = v; } put(a, a.itemSize, (hi - lo) * 0.08 + 1e-6); } }
  const a = g.attributes.normal; let N = null; if (a) { N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { N[i * 3] = a.getX(i); N[i * 3 + 1] = a.getY(i); N[i * 3 + 2] = a.getZ(i); } } return { N, L };
}
// a piece's own axes (the long way, the wide way, the thin way), how far it goes along each, and where along them its corners stand
function measure({ P, I, area }, L) {
  const V = []; mark++; for (const t of L) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (MARK[v] !== mark) { MARK[v] = mark; V.push(v); } } let cx = 0, cy = 0, cz = 0, all = 0; const n = V.length; for (const v of V) { cx += P[v * 3]; cy += P[v * 3 + 1]; cz += P[v * 3 + 2]; } cx /= n; cy /= n; cz /= n; for (const t of L) all += area[t];
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0; for (const v of V) { const x = P[v * 3] - cx, y = P[v * 3 + 1] - cy, z = P[v * 3 + 2] - cz; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const M = [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let s = 0; s < 12; s++) { let p = 0, q = 1; if (Math.abs(M[0][2]) > Math.abs(M[p][q])) q = 2; if (Math.abs(M[1][2]) > Math.abs(M[p][q])) { p = 1; q = 2; } if (Math.abs(M[p][q]) < 1e-12) break; const f = 0.5 * Math.atan2(2 * M[p][q], M[q][q] - M[p][p]), co = Math.cos(f), si = Math.sin(f);
    for (let k = 0; k < 3; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = co * a - si * b; M[k][q] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = co * a - si * b; M[q][k] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = E[k][p], b = E[k][q]; E[k][p] = co * a - si * b; E[k][q] = si * a + co * b; } }
  const A = [0, 1, 2].map(k => { const ex = E[0][k], ey = E[1][k], ez = E[2][k], at = new Float32Array(n); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const v = V[i] * 3, t = at[i] = (P[v] - cx) * ex + (P[v + 1] - cy) * ey + (P[v + 2] - cz) * ez; if (t < lo) lo = t; if (t > hi) hi = t; } return { e: [ex, ey, ez], at, lo, hi, w: hi - lo }; }).sort((a, b) => b.w - a.w);
  return { L, V, c: [cx, cy, cz], A, all, big: null };
}

// ---------------------------------------------------------------- a twin with everything smaller than c drawn together
// Everything is written straight into one list; what does not come out well is taken back (to)
class Twin {
  constructor(S) { this.S = S; this.pos = []; this.src = []; this.idx = []; this.near = []; this.next = []; this.head = []; }
  to(n, m) { this.src.length = n; this.pos.length = n * 3; this.idx.length = m; }
  // a triangle of corners a, b, d instead of the shape's own triangle t; not if it has been turned over. How large it is
  tri(a, b, d, t) {
    if (a === b || b === d || a === d) return 0; const p = this.pos, N = this.S.N, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[d * 3] - ax, vy = p[d * 3 + 1] - ay, vz = p[d * 3 + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * N[t * 3] + y * N[t * 3 + 1] + z * N[t * 3 + 2] <= 0) return 0; this.idx.push(a, b, d); return Math.sqrt(x * x + y * y + z * z);
  }
  // may corner v be drawn as corner w is?
  same(v, w) {
    const { N, L } = this.S.like || (this.S.like = likes(this.S)); if (N && N[w * 3] * N[v * 3] + N[w * 3 + 1] * N[v * 3 + 1] + N[w * 3 + 2] * N[v * 3 + 2] < 0.7) return false;
    for (let i = 0; i < L.length; i++) { const { A, k } = L[i]; let s = 0; for (let q = 0; q < k; q++) { const e = A[w * k + q] - A[v * k + q]; s += e * e; } if (s > 1) return false; } return true;
  }
  // corner v in cell e: the first corner in a cell is where the cell's corner stays
  corner(e, v) {
    const { pos, src, head, next, near } = this, P = this.S.P; if (head[e] === undefined) { head[e] = -1; near[e] = v; } for (let i = head[e]; i >= 0; i = next[i]) if (src[i] === v || this.same(v, src[i])) return i;
    const w = src.length, f = near[e] * 3; src.push(v); pos.push(P[f], P[f + 1], P[f + 2]); next[w] = head[e]; head[e] = w; return w;
  }
  // these triangles, large ones first, their corners in cells of c
  cells(L, c) {
    const { P, I } = this.S, o = 1 / c; let sum = 0, u = 0; this.head.length = 0; CELL.begin(L.length * 3); DONE.begin(L.length);
    for (let i = 0; i < L.length; i++) {
      const t = L[i]; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k] * 3, h = CELL.at(Math.floor(P[v] * o + 0.29), Math.floor(P[v + 1] * o + 0.34), Math.floor(P[v + 2] * o + 0.39)); if (CELL.v[h] < 0) CELL.v[h] = u++; H[k] = CELL.v[h]; }
      let x = H[0], y = H[1], z = H[2]; if (x === y || y === z || x === z) continue; while (x > y || x > z) { const s = x; x = y; y = z; z = s; } const h = DONE.at(x, y, z); if (DONE.v[h] >= 0) continue; DONE.v[h] = 1;
      W[0] = this.corner(H[0], I[t * 3]); W[1] = this.corner(H[1], I[t * 3 + 1]); W[2] = this.corner(H[2], I[t * 3 + 2]); sum += this.tri(W[0], W[1], W[2], t);
    }
    return sum;
  }
  // a thin piece: a ribbon along its length in m steps, or (0) a crumb. k times as broad as it is
  ribbon(q, m, k = 1) {
    if (q.L.length <= Math.max(2, m * 2)) return this.plain(q, k);
    const { P, I } = this.S, { V, c } = q, [a, b, d] = q.A, thick = d.w > b.w * 0.3, M = [], { pos, src } = this, n = V.length, first = src.length; let sum = 0; slot++;
    // the middle of the piece at each step along it, so that a bent blade is divided along its own middle; then, of the corners on either side of it, those that stand nearest to the step
    for (let i = 0; i <= m; i++) M.push([0, 0, 0]); const step = (i) => m ? Math.round((a.at[i] - a.lo) / a.w * m) : 0; for (let i = 0; i < n; i++) { const s = M[step(i)]; s[0]++; s[1] += b.at[i]; s[2] += d.at[i]; }
    for (let i = 0; i < n; i++) {
      const t = a.at[i], s = step(i), f = m ? Math.abs((t - a.lo) / a.w * m - s) : 0, h = s * 8 + (b.at[i] > M[s][1] / M[s][0] ? 1 : 0) + (m ? 0 : (t > 0 ? 2 : 0) + (thick && d.at[i] > M[s][2] / M[s][0] ? 4 : 0)), e = SLOT[h], v = V[i], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; KEY[v] = h;
      if (e.on !== slot || f < e.f - 0.06) { e.on = slot; e.f = f; e.n = 1; e.v = v; e.x = x; e.y = y; e.z = z; } else if (f < e.f + 0.06) { e.n++; e.x += x; e.y += y; e.z += z; }
    }
    for (let h = 0; h < (m + 1) * 8; h++) { const e = SLOT[h]; if (e.on !== slot) continue; const s = M[h >> 3], x = e.x / e.n, y = e.y / e.n, z = e.z / e.n, w = ((x - c[0]) * b.e[0] + (y - c[1]) * b.e[1] + (z - c[2]) * b.e[2] - s[1] / s[0]) * (k - 1); e.o = src.length; src.push(e.v); pos.push(x + b.e[0] * w, y + b.e[1] * w, z + b.e[2] * w); }
    for (const t of q.L) { let x = SLOT[KEY[I[t * 3]]].o, y = SLOT[KEY[I[t * 3 + 1]]].o, z = SLOT[KEY[I[t * 3 + 2]]].o; if (x === y || y === z || x === z) continue; while (x > y || x > z) { const s = x; x = y; y = z; z = s; } const h = ((x - first) * 56 + y - first) * 56 + z - first; if (HAD[h] === slot) continue; const A = this.tri(x, y, z, t); if (A > 0) { HAD[h] = slot; sum += A; } }
    return sum;
  }
  // a piece as it is, only k times as broad
  plain(q, k = 1) { const { P, I } = this.S, { pos, src, idx } = this, b = q.A[1], n = src.length; mark++; for (let i = 0; i < q.V.length; i++) { const v = q.V[i], y = b.at[i] * (k - 1); MARK[v] = n + i; src.push(v); pos.push(P[v * 3] + b.e[0] * y, P[v * 3 + 1] + b.e[1] * y, P[v * 3 + 2] + b.e[2] * y); } for (const t of q.L) idx.push(MARK[I[t * 3]], MARK[I[t * 3 + 1]], MARK[I[t * 3 + 2]]); mark = Math.max(mark, src.length); return q.all * k; }
}
const thin = (q, c) => q.A[1].w <= c * 1.3, skip = (S, q, c) => S.pieces.length > 9 && q.A[1].w > 0 ? Math.max(1, Math.min(4, 2 ** Math.floor(Math.log2(c / (1.5 * q.A[1].w))))) : 1;
// how many triangles there will be, roughly: most of those with a side shorter than a cell go
function guess(S, c) { let n = 0; for (const q of S.pieces) if (thin(q, c)) n += Math.min(q.L.length, 2 * Math.min(6, Math.round(q.A[0].w / (c * 2.6))) + 2) / skip(S, q, c); else for (const t of q.L) if (S.edge[t] > c * 0.8) n++; return n; }
// piece by piece; none may lose much of what can be seen of it
function merge(S, c) {
  const T = new Twin(S); let slim = 0;
  for (const q of S.pieces) {
    const [a, b] = q.A, all = q.all, n = T.src.length, m0 = T.idx.length;
    if (!thin(q, c)) {
      if (!q.big) q.big = q.L.slice().sort((x, y) => S.area[y] - S.area[x]); let ok = false;
      for (const k of [1, 0.6]) { T.to(n, m0); ok = T.cells(q.big, c * k) > all * 0.75; if (ok || a.w > b.w * 2 && b.w < c * 3) break; } if (ok) continue; T.to(n, m0); if (!(a.w > b.w * 2 && b.w < c * 3)) { T.plain(q); continue; }
    }
    // of many blades much thinner than a dot, one in two or four, and as much broader. A round stem as a flat ribbon would look too thin
    const few = skip(S, q, c); if (few > 1 && (slim++ * 0.618034 % 1) * few >= 1) continue;
    let m = Math.min(6, Math.round(a.w / (c * 2.6))), o = T.ribbon(q, m); while (o < all * 0.45 && m < 3 && (m + 1) * 2 < q.L.length) { T.to(n, m0); const p = T.ribbon(q, m + 1); if (p < o * 1.2) { T.to(n, m0); T.ribbon(q, m); break; } o = p; m++; }      // (pointed at both ends: its breadth is in the middle)
    const k = Math.min(2, Math.max(1, all / Math.max(1e-9, o))) * (few > 1 ? few * 0.95 : 1); if (!(o > 0)) { T.to(n, m0); T.plain(q, few); } else if (k > 1.05) { T.to(n, m0); T.ribbon(q, m, k); }
  }
  return T;
}
// a crown: its heaps drawn together, one in `few` of its flowers (or sprigs), larger
function crown(g, S, c, few, grow) {
  const K = g.userData.crown, P = g.attributes.position.array, I = g.index.array, M = new Twin(S), { pos, src, idx } = M, n = (K.all - K.mass) / K.unit;
  M.cells(S.big ||= S.pieces.flatMap(q => q.L).sort((x, y) => S.area[y] - S.area[x]), c);
  for (let i = 0; i < n / Math.min(few, 4); i += Math.max(1, few / 4)) { const f = K.mass + Math.floor(i) * K.unit; if (f + K.unit > I.length) break; const to = new Map(); let x = 0, y = 0, z = 0; for (let k = 0; k < K.unit; k++) to.set(I[f + k], 0); for (const v of to.keys()) { x += P[v * 3] / to.size; y += P[v * 3 + 1] / to.size; z += P[v * 3 + 2] / to.size; }
    for (const v of to.keys()) { to.set(v, src.length); src.push(v); pos.push(x + (P[v * 3] - x) * grow, y + (P[v * 3 + 1] - y) * grow, z + (P[v * 3 + 2] - z) * grow); } for (let k = 0; k < K.unit; k++) idx.push(to.get(I[f + k])); }
  return M;
}

function family(g) {
  const T = (g.index ? g.index.count : g.attributes.position.count) / 3, R = g.boundingSphere.radius, out = [], K = g.userData.crown, keep = (M, e) => { const tri = M.idx.length / 3, was = out.length ? out[out.length - 1].tri : K ? (K.mass + (K.all - K.mass) / 2) / 3 : T; if (tri < 2 || tri > was * WORTH) return false; out.push({ g: put(g, M.pos, M.src, M.idx), e, tri }); return true; };
  if (K) { const S = study(g, 0, K.mass), A = Math.min(6, R); keep(crown(g, S, A * 0.08, 2, 1.2), 0.03); keep(crown(g, S, A * 0.11, 4, 1.55), 0.055); keep(crown(g, S, A * 0.15, 8, 2.1), 0.11); return out; }      // (round heaps: what drawing them together takes off them is far less than a cell)
  // (a corner goes to where the first in its cell stood: on the whole no further than half a cell)
  const S = study(g); for (let c = 0.02; c < R * 0.4 && c < FINE && out.length < 4; c *= 1.6) { const was = out.length ? out[out.length - 1].tri : T; if (was < 14) break; if (guess(S, c) < was * WORTH * 1.25) keep(merge(S, c), c * 0.6); } return out;
}

const alike = (g, h) => { const a = g.attributes, b = h.attributes, K = Object.keys(a); return g.index === h.index && K.length === Object.keys(b).length && K.every(k => a[k] === b[k]); };
// The twins of everything under root that is drawn often enough. It takes its time (yields), so that the page can go on
export function* makeTwins(root) {
  const use = new Map(), kept = new Map(), t0 = performance.now(); let done = 0, made = 0;
  root.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || !g || !g.attributes.position || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || Array.isArray(o.material) || !o.material.isMeshStandardMaterial && !o.material.isMeshBasicMaterial) return; if (g.attributes.position.isInterleavedBufferAttribute || !(g.attributes.position.array instanceof Float32Array)) return; if (o.material.transparent || o.material.alphaTest > 0 && !g.userData.crown || o.userData.whole || !o.onBeforeRender.crown && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    const T = (g.index ? g.index.count : g.attributes.position.count) / 3; if (T < LEAST || g.drawRange.count !== Infinity) return; let u = use.get(g); if (!u) use.set(g, u = { T, n: 0 }); u.n += o.isInstancedMesh ? o.instanceMatrix.count : 1; });
  for (const [g, u] of use) { if (g.userData.twins) FAMILY.set(g, g.userData.twins); if (u.n * u.T < MUCH || FAMILY.has(g)) continue; if (g.boundingSphere === null) g.computeBoundingSphere(); if (!(g.boundingSphere.radius < (u.n < 4 ? 15 : 40))) continue; const P = g.attributes.position, L = kept.get(P) || [], like = g.userData.crown ? null : L.find(h => alike(g, h)); if (like) { if (FAMILY.has(like)) FAMILY.set(g, FAMILY.get(like)); continue; }      // (the same numbers as another shape's, pack.js: the same twins)
    const F = family(g); if (F.length) FAMILY.set(g, F); if (!g.userData.crown) kept.set(P, [...L, g]); made += F.length; done += u.T; if (done > 9000) { done = 0; yield; } }
  if (window.__twinLog) console.log(`twins: ${made} of ${use.size} shapes in ${Math.round(performance.now() - t0)} ms`);
}
