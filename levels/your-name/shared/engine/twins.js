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
// To see the level without twins: window.__twinsOff = true.
import * as THREE from 'three';
import { LOOKCFG } from './look.js';

const FAMILY = new WeakMap(), NONE = [];
const LINES = 1440, HAND = 1000;                      // the picture is taken to be so many dots high (at least), on a computer and in the hand
const LEAST = 60, MUCH = 5000, WORTH = 0.7;          // triangles a shape has; of all its places together; a twin has at most this part of the one before it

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
// a small table of whole numbers in threes -> a number
class Table {
  constructor(n) { let s = 64; while (s < n * 2) s *= 2; this.m = s - 1; this.k = new Int32Array(s * 3); this.v = new Int32Array(s).fill(-1); }
  at(a, b, c) { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = (h ^ (h >>> 15)) & this.m; const K = this.k; while (this.v[h] >= 0 && (K[h * 3] !== a || K[h * 3 + 1] !== b || K[h * 3 + 2] !== c)) h = (h + 1) & this.m; K[h * 3] = a; K[h * 3 + 1] = b; K[h * 3 + 2] = c; return h; }
}

// what is learnt of a shape once, for all its twins: its triangles by size, and the pieces it is made of
function study(g, from = 0, to = Infinity) {
  const P = g.attributes.position.array, n = g.attributes.position.count, I0 = g.index ? g.index.array : null, m = Math.min(to, I0 ? I0.length : n), T = Math.floor((m - from) / 3), I = new Uint32Array(T * 3); for (let i = 0; i < T * 3; i++) I[i] = I0 ? I0[from + i] : from + i;
  // corners that stand in the same place belong together, whatever else they are
  const same = new Table(n), at = new Int32Array(n).fill(-1), up = new Int32Array(n); let u = 0; const Q = 4096;
  for (let i = 0; i < I.length; i++) { const v = I[i]; if (at[v] >= 0) continue; const h = same.at(Math.round(P[v * 3] * Q), Math.round(P[v * 3 + 1] * Q), Math.round(P[v * 3 + 2] * Q)); if (same.v[h] < 0) { same.v[h] = u; up[u] = u; u++; } at[v] = same.v[h]; }
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const area = new Float64Array(T), N = new Float32Array(T * 3);
  for (let t = 0; t < T; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[t * 3] = x; N[t * 3 + 1] = y; N[t * 3 + 2] = z; area[t] = Math.hypot(x, y, z);
    const p = root(at[I[t * 3]]), q = root(at[I[t * 3 + 1]]), r = root(at[I[t * 3 + 2]]); if (p !== q) up[p] = q; const w = root(q); if (w !== r) up[r] = w; }
  const by = new Map(); for (let t = 0; t < T; t++) { if (!(area[t] > 0)) continue; const r = root(at[I[t * 3]]); let L = by.get(r); if (!L) by.set(r, L = []); L.push(t); }
  const pieces = [...by.values()].map(L => measure(P, I, L));
  // the makers' own numbers (which part of a picture, how it sways): what they mean is not known here, so only like goes to like
  const own = []; for (const k in g.attributes) { const a = g.attributes[k]; if (k === 'position' || k === 'normal' || k === 'color' || k === 'uv' || a.isInstancedBufferAttribute) continue; let lo = Infinity, hi = -Infinity; for (let i = 0; i < I.length; i += 7) for (let q = 0; q < a.itemSize; q++) { const v = a.getComponent(I[i], q); if (v < lo) lo = v; if (v > hi) hi = v; } own.push([a, a.itemSize, (hi - lo) * 0.08 + 1e-6]); }
  return { g, P, I, T, N, area, pieces, own };
}
// a piece's own axes (the long way, the wide way, the thin way) and how far it goes along each
function measure(P, I, L) {
  const S = new Set(); for (const t of L) for (let k = 0; k < 3; k++) S.add(I[t * 3 + k]); const V = [...S], n = V.length, c = [0, 0, 0]; for (const v of V) for (let k = 0; k < 3; k++) c[k] += P[v * 3 + k] / n;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0; for (const v of V) { const x = P[v * 3] - c[0], y = P[v * 3 + 1] - c[1], z = P[v * 3 + 2] - c[2]; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  const M = [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let s = 0; s < 12; s++) { let p = 0, q = 1; if (Math.abs(M[0][2]) > Math.abs(M[p][q])) q = 2; if (Math.abs(M[1][2]) > Math.abs(M[p][q])) { p = 1; q = 2; } if (Math.abs(M[p][q]) < 1e-12) break; const f = 0.5 * Math.atan2(2 * M[p][q], M[q][q] - M[p][p]), co = Math.cos(f), si = Math.sin(f);
    for (let k = 0; k < 3; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = co * a - si * b; M[k][q] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = co * a - si * b; M[q][k] = si * a + co * b; } for (let k = 0; k < 3; k++) { const a = E[k][p], b = E[k][q]; E[k][p] = co * a - si * b; E[k][q] = si * a + co * b; } }
  const A = [0, 1, 2].map(k => { const e = [E[0][k], E[1][k], E[2][k]]; let lo = 1e9, hi = -1e9; for (const v of V) { const t = (P[v * 3] - c[0]) * e[0] + (P[v * 3 + 1] - c[1]) * e[1] + (P[v * 3 + 2] - c[2]) * e[2]; if (t < lo) lo = t; if (t > hi) hi = t; } return { e, lo, hi, w: hi - lo }; }).sort((a, b) => b.w - a.w);
  return { L, V, c, A };
}

// ---------------------------------------------------------------- a twin with everything smaller than c drawn together
const NEW = () => ({ pos: [], src: [], idx: [], area: 0 });
class Twin {
  constructor(S) { this.S = S; this.out = NEW(); const a = S.g.attributes; this.like = [[a.uv, 2, 0.06], [a.color, 3, 0.16], ...S.own].filter(q => q[0]); this.nor = a.normal; }
  // a triangle of corners a, b, d instead of the shape's own triangle t; not if it has been turned over
  tri(o, a, b, d, t) {
    if (a === b || b === d || a === d) return false; const p = o.pos, N = this.S.N, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[d * 3] - ax, vy = p[d * 3 + 1] - ay, vz = p[d * 3 + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * N[t * 3] + y * N[t * 3 + 1] + z * N[t * 3 + 2] <= 0) return false; o.idx.push(a, b, d); o.area += Math.hypot(x, y, z); return true;
  }
  // may corner v be drawn as corner w is? (the same way it faces, colour, picture)
  same(v, w) { const n = this.nor; if (n && n.getX(w) * n.getX(v) + n.getY(w) * n.getY(v) + n.getZ(w) * n.getZ(v) < 0.7) return false; for (const [a, k, d] of this.like) { let s = 0; for (let q = 0; q < k; q++) { const e = a.getComponent(w, q) - a.getComponent(v, q); s += e * e; } if (s > d * d) return false; } return true; }
  // these triangles, large ones first, their corners in cells of c
  cells(L, c, o = NEW()) {
    const { P, I, area } = this.S, C = new Table(L.length * 3), at = [], done = new Set(), H = [0, 0, 0], V = [0, 0, 0]; L = [...L].sort((x, y) => area[y] - area[x]);
    const corner = (h, v) => { let e = C.v[h]; if (e < 0) { e = C.v[h] = at.length; at.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2], []]); } const q = at[e]; for (const w of q[3]) if (o.src[w] === v || this.same(v, o.src[w])) return w; const w = o.src.length; o.src.push(v); o.pos.push(q[0], q[1], q[2]); q[3].push(w); return w; };
    for (const t of L) { for (let k = 0; k < 3; k++) { const v = V[k] = I[t * 3 + k]; H[k] = C.at(Math.floor(P[v * 3] / c + 0.29), Math.floor(P[v * 3 + 1] / c + 0.34), Math.floor(P[v * 3 + 2] / c + 0.39)); } if (H[0] === H[1] || H[1] === H[2] || H[0] === H[2]) continue; let [x, y, z] = H; while (x > y || x > z) [x, y, z] = [y, z, x]; const k = x + ',' + y + ',' + z; if (done.has(k)) continue; done.add(k); this.tri(o, corner(H[0], V[0]), corner(H[1], V[1]), corner(H[2], V[2]), t); }
    return o;
  }
  // a thin piece: a ribbon along its length in m steps, or (0) a crumb. k times as broad as it is
  ribbon(q, m, k = 1) {
    const { P, I } = this.S, o = NEW(), [a, b, d] = q.A, thick = d.w > b.w * 0.3, along = (v, e) => (P[v * 3] - q.c[0]) * e[0] + (P[v * 3 + 1] - q.c[1]) * e[1] + (P[v * 3 + 2] - q.c[2]) * e[2], cell = new Map(), key = new Map(), had = new Set(); if (q.L.length <= Math.max(2, m * 2)) return this.plain(q, k);
    // the middle of the piece at each step along it, so that a bent blade is divided along its own middle; then, of the corners on either side of it, those that stand nearest to the step
    const M = Array.from({ length: m + 1 }, () => [0, 0, 0]), step = (v) => m ? Math.round((along(v, a.e) - a.lo) / a.w * m) : 0; for (const v of q.V) { const s = M[step(v)]; s[0]++; s[1] += along(v, b.e); s[2] += along(v, d.e); }
    for (const v of q.V) { const t = along(v, a.e), s = step(v), f = m ? Math.abs((t - a.lo) / a.w * m - s) : 0, side = (along(v, b.e) > M[s][1] / M[s][0] ? 1 : 0) + (m ? 0 : (t > 0 ? 2 : 0) + (thick && along(v, d.e) > M[s][2] / M[s][0] ? 4 : 0)), h = s * 8 + side, e = cell.get(h), x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; key.set(v, h); if (!e) cell.set(h, { f, n: 1, v, x, y, z }); else if (f < e.f - 0.06) Object.assign(e, { f, n: 1, v, x, y, z }); else if (f < e.f + 0.06) { e.n++; e.x += x; e.y += y; e.z += z; } }
    for (const [h, e] of cell) { const s = M[h >> 3], x = e.x / e.n, y = e.y / e.n, z = e.z / e.n, w = ((x - q.c[0]) * b.e[0] + (y - q.c[1]) * b.e[1] + (z - q.c[2]) * b.e[2] - s[1] / s[0]) * (k - 1); e.o = o.src.length; o.src.push(e.v); o.pos.push(x + b.e[0] * w, y + b.e[1] * w, z + b.e[2] * w); }
    for (const t of q.L) { let x = cell.get(key.get(I[t * 3])).o, y = cell.get(key.get(I[t * 3 + 1])).o, z = cell.get(key.get(I[t * 3 + 2])).o; while (x > y || x > z) [x, y, z] = [y, z, x]; const h = `${x},${y},${z}`; if (!had.has(h) && this.tri(o, x, y, z, t)) had.add(h); } return o;
  }
  // a piece as it is, only k times as broad
  plain(q, k = 1) { const { P, I } = this.S, o = NEW(), to = new Map(), b = q.A[1].e; for (const t of q.L) { const T = [0, 1, 2].map(i => { const v = I[t * 3 + i]; let w = to.get(v); if (w === undefined) { const y = ((P[v * 3] - q.c[0]) * b[0] + (P[v * 3 + 1] - q.c[1]) * b[1] + (P[v * 3 + 2] - q.c[2]) * b[2]) * (k - 1); to.set(v, w = o.src.length); o.src.push(v); o.pos.push(P[v * 3] + b[0] * y, P[v * 3 + 1] + b[1] * y, P[v * 3 + 2] + b[2] * y); } return w; }); o.idx.push(...T); o.area += this.S.area[t] * k; } return o; }
  add(o) { const A = this.out, n = A.src.length; for (const v of o.src) A.src.push(v); for (const x of o.pos) A.pos.push(x); for (const i of o.idx) A.idx.push(i + n); A.area += o.area; }
}
// piece by piece; none may lose much of what can be seen of it
function merge(S, c) {
  const T = new Twin(S); let slim = 0;
  for (const q of S.pieces) {
    const [a, b] = q.A, all = q.all ?? (q.all = q.L.reduce((s, t) => s + S.area[t], 0));
    if (b.w > c * 1.3) { let o = null; for (const k of [1, 0.7, 0.5]) { o = T.cells(q.L, c * k); if (o.area > all * 0.75) break; if (a.w > b.w * 2 && b.w < c * 3) { o = null; break; } o = k === 0.5 ? T.plain(q) : null; } if (o) { T.add(o); continue; } }
    // of many blades much thinner than a dot, one in two or four, and as much broader. A round stem as a flat ribbon would look too thin
    const few = S.pieces.length > 9 && b.w > 0 ? Math.max(1, Math.min(4, 2 ** Math.floor(Math.log2(c / (1.5 * b.w))))) : 1; if (few > 1 && (slim++ * 0.618034 % 1) * few >= 1) continue;
    let m = Math.min(6, Math.round(a.w / (c * 2.6))), o = T.ribbon(q, m); while (o.area < all * 0.45 && m < 3 && (m + 1) * 2 < q.L.length) { const p = T.ribbon(q, m + 1); if (p.area < o.area * 1.2) break; o = p; m++; }      // (pointed at both ends: its breadth is in the middle)
    const k = Math.min(2, Math.max(1, all / Math.max(1e-9, o.area))) * (few > 1 ? few * 0.95 : 1); if (!(o.area > 0)) o = T.plain(q, few); else if (k > 1.05) o = T.ribbon(q, m, k); T.add(o);
  }
  return T.out;
}
// a crown: its heaps drawn together, one in `few` of its flowers (or sprigs), larger
function crown(g, S, c, few, grow) {
  const K = g.userData.crown, P = g.attributes.position.array, I = g.index.array, M = NEW(), { pos, src, idx } = M, n = (K.all - K.mass) / K.unit;
  new Twin(S).cells(S.pieces.flatMap(q => q.L), c, M);
  for (let i = 0; i < n / Math.min(few, 4); i += Math.max(1, few / 4)) { const f = K.mass + Math.floor(i) * K.unit; if (f + K.unit > I.length) break; const to = new Map(); let x = 0, y = 0, z = 0; for (let k = 0; k < K.unit; k++) to.set(I[f + k], 0); for (const v of to.keys()) { x += P[v * 3] / to.size; y += P[v * 3 + 1] / to.size; z += P[v * 3 + 2] / to.size; }
    for (const v of to.keys()) { to.set(v, src.length); src.push(v); pos.push(x + (P[v * 3] - x) * grow, y + (P[v * 3 + 1] - y) * grow, z + (P[v * 3 + 2] - z) * grow); } for (let k = 0; k < K.unit; k++) idx.push(to.get(I[f + k])); }
  return M;
}

function family(g) {
  const T = (g.index ? g.index.count : g.attributes.position.count) / 3, R = g.boundingSphere.radius, out = [], K = g.userData.crown, keep = (M, e) => { const tri = M.idx.length / 3, was = out.length ? out[out.length - 1].tri : K ? (K.mass + (K.all - K.mass) / 2) / 3 : T; if (tri < 2 || tri > was * WORTH) return false; out.push({ g: put(g, M.pos, M.src, M.idx), e, tri }); return true; };
  if (K) { const S = study(g, 0, K.mass), A = Math.min(6, R); keep(crown(g, S, A * 0.08, 2, 1.2), 0.03); keep(crown(g, S, A * 0.11, 4, 1.55), 0.055); keep(crown(g, S, A * 0.15, 8, 2.1), 0.11); return out; }      // (round heaps: what drawing them together takes off them is far less than a cell)
  // (a corner goes to where the first in its cell stood: on the whole no further than half a cell)
  const S = study(g); for (let c = 0.02; c < R * 0.4 && out.length < 5; c *= Math.SQRT2) { if (out.length && out[out.length - 1].tri < 14) break; keep(merge(S, c), c * 0.6); } return out;
}

// The twins of everything under root that is drawn often enough. It takes its time (yields), so that the page can go on
export function* makeTwins(root) {
  const use = new Map(), t0 = performance.now(); let done = 0, made = 0;
  root.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || !g || !g.attributes.position || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || Array.isArray(o.material) || !o.material.isMeshStandardMaterial && !o.material.isMeshBasicMaterial) return; if (g.attributes.position.isInterleavedBufferAttribute || !(g.attributes.position.array instanceof Float32Array)) return; if (o.material.transparent || o.material.alphaTest > 0 && !g.userData.crown || o.userData.whole || !o.onBeforeRender.crown && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    const T = (g.index ? g.index.count : g.attributes.position.count) / 3; if (T < LEAST || g.drawRange.count !== Infinity) return; let u = use.get(g); if (!u) use.set(g, u = { T, n: 0 }); u.n += o.isInstancedMesh ? o.instanceMatrix.count : 1; });
  for (const [g, u] of use) { if (u.n * u.T < MUCH || FAMILY.has(g)) continue; if (g.boundingSphere === null) g.computeBoundingSphere(); if (!(g.boundingSphere.radius < 40)) continue; const F = family(g); if (F.length) FAMILY.set(g, F); made += F.length; done += u.T; if (done > 9000) { done = 0; yield; } }
  if (window.__twinLog) console.log(`twins: ${made} of ${use.size} shapes in ${Math.round(performance.now() - t0)} ms`);
}
