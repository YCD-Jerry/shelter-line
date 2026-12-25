// Where the passers-by walk (folk.js). Whoever puts people into a street says where they are and which way they go; nobody can see to
// it that nineteen metres of pavement are free before each of them. So, once, when the whole level stands, everybody's stretch is looked over:
// what is as high as a body and in his way, how high the ground is, how near the line's own way comes, and who else is there at
// that very moment. He gets a way of his own through all that, with a bend here and there, as people go round a lamp post or each
// other. Where nineteen metres are not free he goes up and down a shorter stretch; where there is no way for him at all he stands, and whoever stands inside a bench or a tree takes a step aside.
//   lanes(S, does)     S: the stage of folk.js { W, crowds };  does: { stay(p) makes p one who stands, part(p) lets him and those beside him go each by himself, more: so many rows
//                      besides }. Each gets p.way, his row on BENDS; what comes back: { T: all the rows, next: the first that is free }
//   BENDS              the ways as a picture for the card: a row for each walker, N places along his stretch: [to the side, up, turned by, how long the stretch is], in his own metres
//   bend(p, z, out)    the same for whoever reckons here: out.x and out.y at z along his stretch
import * as THREE from 'three';
import { posAt, secAt, START, END } from '../engine/path.js';
import { LANE, BENDS, N, MORE } from './folkpaint.js';

const { abs, sin, cos, min, max, floor, ceil, hypot, atan2, sqrt } = Math;
const CELL = 0.2, SIDE = 3.2, STEP = 0.2, K = 2 * Math.round(SIDE / STEP) + 1, TILE = 8;      // (the looking is done on squares of 0.2 m; he may go so far to either side)
const FOOT = 0.45, HEAD = 2.6;                           // what is between these heights is in the way; below it is ground, or a kerb he steps on; above it hang straps and leaves
const BODY = 0.52, EASY = 0.95, PEER = 1.1, LINE = 2.6;              // half as wide as he is; how much room he likes, from things, from others; how far he stays from the line's way
const SHORT = 6, TOLD = 3.5;                              // the shortest stretch one walks up and down, in his own metres; and one who was told to walk
const SOFT = /^people|^person|flower|grass|verge|petal|glow|beam|haze|mist|smoke|dust/i;

const WIDE = N + MORE, long = (p) => p.long ?? LANE.L;
export const shortest = (p) => p.told ? TOLD : SHORT;
export function bend(p, z, o) {
  const T = BENDS.value.image.data, u = max(0, min(1, z / long(p) + 0.5)) * (N - 1), a = min(N - 2, floor(u)), f = u - a, i = (p.way * WIDE + a) * 4;
  o.x = T[i] + (T[i + 4] - T[i]) * f; o.y = T[i + 1] + (T[i + 5] - T[i + 1]) * f; o.z = T[i + 2] + (T[i + 6] - T[i + 2]) * f; return o;
}

// ---------------------------------------------------------------- the ground and what stands on it, seen from above
class Ground {
  constructor(x0, z0, x1, z1, lo, hi) {
    this.x0 = x0; this.z0 = z0; this.nx = ceil((x1 - x0) / CELL) + 1; this.nz = ceil((z1 - z0) / CELL) + 1; this.lo = lo; this.hi = hi; const n = this.nx * this.nz;
    this.floor = new Float32Array(n).fill(-1e9); this.hard = new Uint8Array(n); this.room = new Float32Array(n).fill(9);
    this.tx = ceil(this.nx / TILE) + 1; this.tz = ceil(this.nz / TILE) + 1; this.near = new Uint8Array(this.tx * this.tz);
  }
  at(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  // this piece matters: somebody may walk here
  open(x, z, r) { const t = CELL * TILE, i0 = max(0, floor((x - r - this.x0) / t)), i1 = min(this.tx - 1, floor((x + r - this.x0) / t)), j1 = min(this.tz - 1, floor((z + r - this.z0) / t)); for (let j = max(0, floor((z - r - this.z0) / t)); j <= j1; j++) for (let i = i0; i <= i1; i++) this.near[j * this.tx + i] = 1; }
  matters(x0, z0, x1, z1) { const t = CELL * TILE, i0 = max(0, floor((x0 - this.x0) / t)), i1 = min(this.tx - 1, floor((x1 - this.x0) / t)), j0 = max(0, floor((z0 - this.z0) / t)), j1 = min(this.tz - 1, floor((z1 - this.z0) / t)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (this.near[j * this.tx + i]) return true; return false; }
  mark(x, z) { const k = this.at(x, z); if (k >= 0) this.hard[k] = 1; }
  // the triangles of one shape, standing where the matrix e puts it. hard: can it be in the way, or is it only something to walk on (water, glass)
  shape(g, e, hard) {
    const p = g.attributes.position, ix = g.index && g.index.array, n = ix ? ix.length : p.count, v = V = V.length < p.count * 3 ? new Float32Array(p.count * 3) : V, plain = !p.isInterleavedBufferAttribute && p.itemSize === 3 && !p.normalized, a = plain ? p.array : null;
    for (let i = 0, k = 0; i < p.count; i++, k += 3) { const x = plain ? a[k] : p.getX(i), y = plain ? a[k + 1] : p.getY(i), z = plain ? a[k + 2] : p.getZ(i); v[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    const from = g.drawRange.start || 0, to = min(n, from + g.drawRange.count), low = this.lo - 0.9, top = this.hi + HEAD, foot = this.hi + FOOT, knee = this.lo + FOOT;
    for (let t = from; t + 2 < to; t += 3) {
      const A = (ix ? ix[t] : t) * 3, B = (ix ? ix[t + 1] : t + 1) * 3, C = (ix ? ix[t + 2] : t + 2) * 3, ay = v[A + 1], by = v[B + 1], cy = v[C + 1], y0 = min(ay, by, cy), y1 = max(ay, by, cy); if (y1 < low || y0 > top) continue;
      const ax = v[A], az = v[A + 2], bx = v[B], bz = v[B + 2], cx = v[C], cz = v[C + 2], x0 = min(ax, bx, cx), x1 = max(ax, bx, cx), z0 = min(az, bz, cz), z1 = max(az, bz, cz); if (!this.matters(x0, z0, x1, z1)) continue;
      if (y0 < foot) { const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (abs(ny) > 0.6 * hypot(nx, ny, nz)) this.flat(ax, ay, az, bx, bz, cx, cz, nx / ny, nz / ny, z0, z1, foot); }
      if (hard && y1 > knee) { if (x1 - x0 < 0.25 && z1 - z0 < 0.25) { if (y0 < top) { this.mark(ax, az); this.mark(bx, bz); this.mark(cx, cz); } } else this.wall([ax, ay, az, bx, by, bz, cx, cy, cz], knee, top); }
    }
  }
  flat(ax, ay, az, bx, bz, cx, cz, gx, gz, z0, z1, most) {
    const j1 = min(this.nz - 1, floor((z1 - this.z0) / CELL - 0.5)); for (let j = max(0, ceil((z0 - this.z0) / CELL - 0.5)); j <= j1; j++) { const z = this.z0 + (j + 0.5) * CELL; let l = 1e9, r = -1e9;
      for (let k = 0; k < 3; k++) { const px = k === 0 ? ax : k === 1 ? bx : cx, pz = k === 0 ? az : k === 1 ? bz : cz, qx = k === 0 ? bx : k === 1 ? cx : ax, qz = k === 0 ? bz : k === 1 ? cz : az; if ((pz > z) === (qz > z)) continue; const x = px + (qx - px) * (z - pz) / (qz - pz); if (x < l) l = x; if (x > r) r = x; }
      const i1 = min(this.nx - 1, floor((r - this.x0) / CELL - 0.5)); for (let i = max(0, ceil((l - this.x0) / CELL - 0.5)), o = j * this.nx; i <= i1; i++) { const y = ay - gx * (this.x0 + (i + 0.5) * CELL - ax) - gz * (z - az); if (y <= most && y > this.floor[o + i]) this.floor[o + i] = y; } }
  }
  // what of it lies between the heights a and b, as it covers the ground
  wall(P, a, b) {
    for (const [h, s] of [[a, 1], [b, -1]]) { const Q = []; for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, d = (P[i + 1] - h) * s, e = (P[k + 1] - h) * s; if (d >= 0) Q.push(P[i], P[i + 1], P[i + 2]); if ((d >= 0) !== (e >= 0)) { const t = d / (d - e); Q.push(P[i] + (P[k] - P[i]) * t, h, P[i + 2] + (P[k + 2] - P[i + 2]) * t); } } P = Q; if (P.length < 6) return; }
    let z0 = 1e9, z1 = -1e9; for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, dx = P[k] - P[i], dz = P[k + 2] - P[i + 2], m = min(900, ceil(max(abs(dx), abs(dz)) / 0.15)); for (let q = 0; q <= m; q++) this.mark(P[i] + dx * q / (m || 1), P[i + 2] + dz * q / (m || 1)); z0 = min(z0, P[i + 2]); z1 = max(z1, P[i + 2]); }
    const j1 = min(this.nz - 1, floor((z1 - this.z0) / CELL - 0.5)); for (let j = max(0, ceil((z0 - this.z0) / CELL - 0.5)); j <= j1; j++) { const z = this.z0 + (j + 0.5) * CELL; let l = 1e9, r = -1e9;
      for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, pz = P[i + 2], qz = P[k + 2]; if ((pz > z) === (qz > z)) continue; const x = P[i] + (P[k] - P[i]) * (z - pz) / (qz - pz); if (x < l) l = x; if (x > r) r = x; }
      const i1 = min(this.nx - 1, floor((r - this.x0) / CELL - 0.5)); for (let i = max(0, ceil((l - this.x0) / CELL - 0.5)), o = j * this.nx; i <= i1; i++) this.hard[o + i] = 1; }
  }
  // how far it is from each square to the next hard thing, in metres, as far as a metre
  measure() {
    const { nx, nz, tx, hard: h, room } = this; for (let j = 0; j < this.tz; j++) for (let i = 0; i < tx; i++) { if (!this.near[j * tx + i]) continue; const z1 = min(nz, (j + 1) * TILE), x1 = min(nx, (i + 1) * TILE); for (let z = j * TILE; z < z1; z++) for (let x = i * TILE; x < x1; x++) { const k = z * nx + x; if (!h[k]) continue; if (x && z && x < nx - 1 && z < nz - 1 && h[k - 1] && h[k + 1] && h[k - nx] && h[k + nx]) room[k] = 0; else this.press(x, z); } }
  }
  press(x, z) { const { nx, nz, room } = this; for (let i = 0; i < ROUND_IT.length; i += 3) { const a = x + ROUND_IT[i], b = z + ROUND_IT[i + 1]; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const k = b * nx + a; if (ROUND_IT[i + 2] < room[k]) room[k] = ROUND_IT[i + 2]; } }
  // somebody stands here (or between here and there two are talking)
  post(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.press(i + a, j + b); }
}
const ROUND_IT = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const d = hypot(i, j) * CELL; if (d <= 1.01) ROUND_IT.push(i, j, d); }
let V = new Float32Array(0);

// ---------------------------------------------------------------- when and where
// the second at which the line comes by a place (its way smoothed over three beats to either side)
let WAY = null; export const comesBy = (x, z) => { WAY ||= Array.from({ length: ceil((END - START) * 2) + 1 }, (_, i) => { const b = START + i / 2, q = [0, 0, secAt(b)]; for (let k = -3; k <= 3; k++) { const p = posAt(b + k); q[0] += p.x / 7; q[1] += p.z / 7; } return q; }); let d = 1e9, t = 0; for (const q of WAY) { const e = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (e < d) { d = e; t = q[2]; } } return t; };
// while one can see him he goes the way he was turned, and is about where he was put: he turns round before or after. (p.off: metres of his own he is ahead of the others)
const middle = (p, x, z) => comesBy(x, z) - 2 - p.off / p.go;
const round = (p) => 2 * (long(p) + Math.PI * LANE.R);
export const phase = (p, x, z) => { const L = long(p), all = round(p), k = (L / 2 - middle(p, x, z) * p.go) / all; p.ph = (k - floor(k) + p.lap) * all / 97; };
// (who comes to a stop, folkup.js: he slows down for D seconds from T on)
export const halted = ({ T, D }, t) => { const u = min(1, (t - T) / D); return u <= 0 ? t : T + D * (u - u * u / 2); };
// which way his feet point at the second t, beside the way he was turned: 0, or PI on his way back, and between them where he turns round
export function heading(p, t) { const L = long(p), C = Math.PI * LANE.R; let d = ((p.then ? halted(p.then, t) : t) * p.go + p.ph * 97) % (2 * (L + C)); if (d < 0) d += 2 * (L + C); const e = d >= L + C ? 1 : 0; if (e) d -= L + C; const on = d < L; if (on) { if (p.way >= 0) bend(p, (e ? -1 : 1) * (d - L / 2), be); else be.z = 0; } return { on, back: !!e, a: e * Math.PI + (on ? be.z : -(d - L) / LANE.R) }; }
// where he is at the second t, seen from the point he was put at (the card does the same sum: folkpaint.js fkWay)
const at = { x: 0, z: 0 }, be = { x: 0, y: 0 };
export function where(p, t, o) {
  if (p.then) t = halted(p.then, t);
  const L = long(p), { R } = LANE, C = Math.PI * R; let d = (t * p.go + p.ph * 97) % (2 * (L + C)), e = 1, x, z; if (d < 0) d += 2 * (L + C); if (d >= L + C) { d -= L + C; e = -1; } if (d < L) { x = e * R; z = e * (d - L / 2); } else { const a = (d - L) / R; x = e * R * cos(a); z = e * (L / 2 + R * sin(a)); }
  o.y = 0; if (p.way >= 0) { bend(p, z, be); x += be.x; o.y = be.y * p.s; } const s = p.s * p.wide, c = cos(p.ry), n = sin(p.ry); o.x = p.x + s * (c * x + n * z); o.z = p.z + s * (c * z - n * x); return o;
}

// ---------------------------------------------------------------- everybody's way through it
const COST = new Float32Array(N * K), UP = new Float32Array(N * K), FROM = new Int8Array(N * K), SAYS = new Uint8Array(N * K), MID = (K - 1) / 2;
const soft3 = (a, n, times, ends = true) => { for (let q = 0; q < times; q++) { let l = a[0]; for (let i = ends ? 0 : 1; i < n - (ends ? 0 : 1); i++) { const c = a[i], r = a[min(n - 1, i + 1)]; a[i] = (l + 2 * c + r) / 4; l = c; } } };

export function lanes(S, does) {
  const { W } = S, by = new Map(); let n = 0;
  for (const C of S.crowds) for (const p of C.P) if ((p.mates || (p.holds ? [p.holds] : [])).some(q => q.gone !== p.gone)) does.part(p);           // (somebody took one of the two away)
  for (const C of S.crowds) { const o = C.all[0], e = (o.updateWorldMatrix(true, false), o.matrixWorld.elements); if (abs(e[0] - 1) + abs(e[5] - 1) + abs(e[10] - 1) > 1e-4) continue;      // (a crowd that is carried about, turned: left as it is)
    const k = o.userData.place ?? -1, fixed = W.solids.bodies.some(b => C.all.includes(b.o)); if (!by.has(k)) by.set(k, []); for (const p of C.P) if (!p.gone && !p.rides) { by.get(k).push({ p, x: p.x + e[12], y: p.y + e[13], z: p.z + e[14], ox: e[12], oy: e[13], oz: e[14], fixed }); if (p.go > 0) n++; } }
  n = max(1, n + (does.more || 0)); const T = new Float32Array(n * WIDE * 4), tex = new THREE.DataTexture(T, WIDE, n, THREE.RGBAFormat, THREE.FloatType); tex.name = 'folk ways'; tex.needsUpdate = true; BENDS.value.dispose(); BENDS.value = tex; const st = { next: 0, T, ...does };
  for (const [k, L] of by) { L.sort((a, b) => a.y - b.y); for (let i = 0, j = 0; i < L.length; i = j) { for (j = i + 1; j < L.length && L[j].y - L[j - 1].y < 0.6; j++); storey(W, k, L.slice(i, j), st); } }
  return st;
}

function storey(W, place, L, st) {
  const go = L.filter(w => w.p.go > 0 && !w.p.with), still = L.filter(w => !(w.p.go > 0)), loose = still.filter(w => !w.fixed && w.p.free); if (!go.length && !loose.length) return;
  // what they walk on, and what is in their way
  const reach = (w) => (LANE.L / 2 + LANE.R) * w.p.s + 6, B = [1e9, 1e9, -1e9, -1e9], add = (x, z, r) => { B[0] = min(B[0], x - r); B[1] = min(B[1], z - r); B[2] = max(B[2], x + r); B[3] = max(B[3], z + r); };
  const along = (w, f) => { const h = reach(w), c = cos(w.p.ry), s = sin(w.p.ry); for (let d = -h; d <= h; d += 1.6) f(w.x + s * d, w.z + c * d, SIDE + 1.6); }; for (const w of go) along(w, add); for (const w of loose) add(w.x, w.z, 2.2);
  const G = new Ground(B[0], B[1], B[2], B[3], L[0].y, L[L.length - 1].y); for (const w of go) along(w, (x, z, r) => G.open(x, z, r)); for (const w of loose) G.open(w.x, w.z, 2.2);
  const who = []; for (const o of W.root.children) if ((o.userData.place ?? -1) === place) things(o, G, who); G.measure(); const line = lineOf(W, G);
  // whoever stands in something takes a step aside; whoever was put on the pavement's height and stands in the road comes down to it
  for (const w of loose) { if (G.room[G.at(w.x, w.z)] < 0.35) { if (w.p.holds) st.part(w.p); step(G, line, L, w); } const up = G.floor[G.at(w.x, w.z)] - w.y; if (abs(up) > 0.03 && abs(up) < 0.45) w.p.y += up; }
  for (const w of still) { G.post(w.x, w.z); const m = w.p.talks; if (m) for (let i = 1; i < 4; i++) G.post(w.x + (m.x - w.p.x) * i / 4, w.z + (m.z - w.p.z) * i / 4); } for (const q of who) G.post(q[0], q[1]);
  // the nearest to the line choose first
  for (const w of go) w.near = W.gap(w.x, w.z); go.sort((a, b) => a.near - b.near); const done = [];
  for (const w of go) { const { p } = w; let best = null;
    const well = (off, L) => { const r = through(G, line, w, w.x + sin(p.ry) * off, w.z + cos(p.ry) * off, done, L); r.long = L; r.cost += abs(off) * 0.3 + LANE.L - L; if (!best || r.bad < best.bad || (r.bad === best.bad && r.cost < best.cost)) best = r; return best.bad === 0 && best.cost < 40; };
    if (![0, 2.5, -2.5, 5, -5].some(off => well(off, LANE.L))) for (const [off, L] of stretches(G, line, w)) if (well(off, L)) break;
    if (best.bad > 2 && !(p.own && p.own.pose === 'walk')) {
      if (p.mates) { const all = [p, ...p.mates]; st.part(p); for (const q of all) if (!q.gone) go.push({ ...w, p: q, x: q.x + w.ox, z: q.z + w.oz }); continue; }           // (no room for two: they come to it later, each by himself)
      p.go = 0; st.stay(p); if (G.room[G.at(w.x, w.z)] < 0.5) step(G, line, L, w); done.push(w); G.post(w.x, w.z); continue; }
    p.x = best.x - w.ox; p.z = best.z - w.oz; w.x = best.x; w.z = best.z; p.way = st.next++; p.long = best.long; st.T.set(best.row, p.way * WIDE * 4); phase(p, w.x, w.z); goes(w); done.push(w);
    for (const q of p.mates || []) { const d = q.side * p.s * p.wide; Object.assign(q, { x: p.x + d * cos(p.ry), z: p.z - d * sin(p.ry), way: p.way, long: p.long, ph: p.ph + q.later * round(p) / 97 }); const e = { ...w, p: q, x: q.x + w.ox, z: q.z + w.oz }; goes(e); done.push(e); } }
  globalThis.__ways?.push({ W, G, go, still, place, line });            // (for tools/ways.cjs, which draws the plan)
}
// where he is, second by second (four times a second), while the line comes by
const TICK = 0.25, TICKS = 44; function goes(w) { const t0 = w.t0 = comesBy(w.x, w.z) - 8, T = w.T = new Float32Array(TICKS * 2); for (let i = 0; i < TICKS; i++) { where(w.p, t0 + i * TICK, at); T[i * 2] = at.x + w.ox; T[i * 2 + 1] = at.z + w.oz; } }
// what stands at this place (who: people by themselves)
const M4 = new THREE.Matrix4(), seen = (m) => [].concat(m).some(t => t && t.visible !== false && t.colorWrite !== false && t.blending !== THREE.AdditiveBlending), solid = (m) => [].concat(m).some(t => t && t.depthWrite && !(t.transparent && t.opacity < 0.3));
function things(o, G, who) {
  if (!o.visible || o.userData.soft) return; if (o.name === 'person') { const e = o.matrixWorld.elements; if (abs(e[13] - G.lo) < 1) who.push([e[12], e[14]]); return; } if (SOFT.test(o.name)) return;
  if (o.isMesh && !o.isSkinnedMesh && !o.isBatchedMesh && seen(o.material) && o.geometry.attributes.position) { const g = o.geometry, hard = solid(o.material); if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere;
    const one = (m) => { const e = m.elements, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14], q = r * sqrt(max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[4] ** 2 + e[5] ** 2 + e[6] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2)); if (y + q < G.lo - 0.9 || y - q > G.hi + HEAD || q < 0.05 || !G.matters(x - q, z - q, x + q, z + q)) return; G.shape(g, e, hard); };
    if (r >= 0) { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) one(M4.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld)); else one(o.matrixWorld); } }
  for (const q of o.children) things(q, G, who);
}
// how far the line's way is: looked up on squares of 0.8 m where it is near, of 3.2 m where it is not
function lineOf(W, G) {
  const grid = (c) => { const nx = ceil(G.nx * CELL / c) + 1, D = new Float32Array(nx * (ceil(G.nz * CELL / c) + 1)).fill(-9); return (x, z) => { const i = floor((x - G.x0) / c), j = floor((z - G.z0) / c), k = j * nx + i; return D[k] > -9 ? D[k] : D[k] = max(-8, W.gap(G.x0 + (i + 0.5) * c, G.z0 + (j + 0.5) * c)); }; }, far = grid(CELL * 16), near = grid(CELL * 4);
  return (x, z) => { if (G.at(x, z) < 0) return 0; const d = far(x, z); return d > LINE + 2.4 ? d : near(x, z); };
}
// a step aside, to the nearest free spot: out of what he stands in, but not through anything else (he does not leave a train by its wall)
function step(G, line, L, w) {
  const own = min(2, line(w.x, w.z)), at0 = G.at(w.x, w.z), f0 = G.floor[at0], blocked = (x, z, n) => { let out = !G.hard[at0]; for (let i = 1; i <= n; i++) { const h = G.hard[G.at(w.x + (x - w.x) * i / n, w.z + (z - w.z) * i / n)]; if (h && out) return true; if (!h) out = true; } return false; };
  for (let r = 0.2; r <= 1.8; r += 0.2) for (let a = 0; a < 16; a++) { const x = w.x + r * cos(a * 0.3927), z = w.z + r * sin(a * 0.3927), k = G.at(x, z); if (k < 0 || G.room[k] < 0.6 || line(x, z) < own || (f0 > -1e8 && abs(G.floor[k] - f0) > 0.12) || L.some(q => q !== w && q.p !== w.p && hypot(q.x - x, q.z - z) < 1.0) || blocked(x, z, ceil(r * 10))) continue; w.p.x += x - w.x; w.p.z += z - w.z; w.x = x; w.z = z; w.aside = true; return true; } return false;
}

// the pieces of his way that are free of walls and holes and of the line, as far as he can go round things within two steps: [their middle in metres
// along it, their length in his own], the one he stands in first
function stretches(G, line, w) {
  const { p } = w, s = p.s * p.wide, c = cos(p.ry), n = sin(p.ry), D = 0.4, m = ceil((LANE.L * s / 2 + 5) / D), ends = 2 * LANE.R * s + 0.4, least = shortest(p) * s, out = [];
  const free = (l) => { for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const X = LANE.R * s + a, x = w.x + c * X + n * l, z = w.z - n * X + c * l, k = G.at(x, z); if (k >= 0 && G.room[k] >= BODY && G.floor[k] > -1e8 && line(x, z) >= LINE) return true; } return false; };
  for (let i = -m; i <= m; i++) { if (!free(i * D)) continue; let j = i; while (j < m && free((j + 1) * D)) j++; const a = i * D, b = j * D, far = max(0, a, -b); i = j; if (b - a - ends < least || far > 4) continue; const L = min(LANE.L * s, b - a - ends), h = (L + ends) / 2; out.push([max(a + h, min(b - h, 0)), L / s, far]); }
  return out.sort((a, b) => a[2] - b[2]).slice(0, 2);
}

// the best way through for one who was put at (x, z), or for him and those beside him: from the far end of his stretch to the near one, at each step the
// cheapest of the places he can have come from
const BACK = Math.round(2 * LANE.R * 1.8 / STEP), ROOM = new Float32Array(K + BACK), GROUND = new Float32Array(K), NEAR = new Float32Array(K);
function through(G, line, w, x, z, done, L) {
  const { p } = w, s = p.s * p.wide, c = cos(p.ry), n = sin(p.ry), cb = comesBy(x, z), tm = cb - 2 - p.off / p.go, beside = p.mates ? [0, ...p.mates.map(q => q.side * s)] : [0], lane = LANE.R * s, dz = L * s / (N - 1);
  const { x0, z0, nx, nz, room, floor: ground } = G, k0 = G.at(x + c * lane, z - n * lane), known = k0 >= 0 && ground[k0] > -1e8, f0 = known ? ground[k0] : w.y, sunk = f0 - w.y, close = line(x, z) < LINE + SIDE + L * s / 2 + 3;
  // who else is there when he is: across and along from the middle of his way
  const near = done.filter(q => q.T && abs(q.x - x) < 24 && abs(q.z - z) < 24), others = []; let bad = 0, free = known;
  for (let k = 0; k < N; k++) {
    const own = (k / (N - 1) - 0.5) * L, l = own * s, t = tm + own / p.go, by = others[k] = []; for (const q of near) { const u = (t - q.t0) / TICK, i = floor(u) * 2, f = u - floor(u); if (i < 0 || i + 3 >= TICKS * 2) continue; const T = q.T, X = T[i] + (T[i + 2] - T[i]) * f - x, Z = T[i + 1] + (T[i + 3] - T[i + 1]) * f - z, b = n * X + c * Z - l; if (b > -PEER && b < PEER) { const a = c * X - n * Z - lane; if (a > -SIDE - 2.5 && a < SIDE + 2.5) { by.push(a, b); if (free) for (const e of beside) if (hypot(a - e, b) < PEER) free = false; } } }
    if (free) for (const a of beside) { const X = lane + a, wx = x + c * X + n * l, wz = z - n * X + c * l, q = G.at(wx, wz), Y = a - lane, h = G.at(x + c * Y + n * l, z - n * Y + c * l); if (q < 0 || room[q] < EASY || abs(ground[q] - f0) > 0.04 || (close && line(wx, wz) < LINE) || (h >= 0 && room[h] < BODY)) free = false; }
  }
  if (free) return { x, z, cost: 0, bad: 0, row: Float32Array.from({ length: N * 4 }, (_, i) => i % 4 === 3 ? L : i % 4 === 1 && abs(sunk) >= 0.025 ? sunk / p.s : 0) };           // (nothing at all in his way: straight on)
  for (let k = 0; k < N; k++) {
    const l = (k / (N - 1) - 0.5) * L * s, m = tm + l / s / p.go < cb - 5 ? 0.5 : 1, by = others[k], o = k * K; ROOM.fill(9); GROUND.fill(9); NEAR.fill(99);
    for (const a of beside) for (let j = -BACK; j < K; j++) { const X = lane + a + (j - MID) * STEP, wx = x + n * l + c * X, wz = z + c * l - n * X, ix = (wx - x0) / CELL | 0, iz = (wz - z0) / CELL | 0; if (ix >= nx || iz >= nz || wx < x0 || wz < z0) { ROOM[j + BACK] = 0; continue; } const q = iz * nx + ix; if (room[q] < ROOM[j + BACK]) ROOM[j + BACK] = room[q]; if (j >= 0) { if (ground[q] < GROUND[j]) GROUND[j] = ground[q]; if (close) NEAR[j] = min(NEAR[j], line(wx, wz)); } }
    for (let j = 0; j < K; j++) {
      const i = o + j, d = (j - MID) * STEP, r = ROOM[j + BACK], f = GROUND[j], g = NEAR[j]; let e = 0.012 * d * d, says = 0, up = 0;
      if (r < BODY) { e += m * (8 + 24 * (BODY - r)) + (r < 0.3 ? 40 : 0); says = r < 0.3 ? 5 : r < 0.42 ? 1 : 0; } else if (r < EASY) e += m * 2 * (EASY - r) / (EASY - BODY);
      if (known) { if (f < -1e8) { e += 40; says = 5; } else { up = f - w.y; const h = abs(f - f0); if (h > 0.04) e += min(5, 9 * h); } }
      if (g < LINE) { e += 10 + 10 * (LINE - g); if (g < LINE - 0.4) says = 5; } if (ROOM[j] < BODY) e += 0.5 * m;                            // (ROOM[j]: beside him, where he comes back later)
      for (let u = 0; u < by.length; u += 2) for (const a of beside) { const v = hypot(by[u] - d - a, by[u + 1]); if (v < PEER) { e += 14 * (PEER - v); if (v < 0.7) says = max(says, 1); } }
      UP[i] = up; SAYS[i] = says; if (!k) { COST[i] = e; continue; }
      let best = COST[i - K] + 8 * abs(UP[i - K] - up), from = 0; if (j) { const q = COST[i - K - 1] + 0.45 + 8 * abs(UP[i - K - 1] - up); if (q < best) { best = q; from = -1; } } if (j < K - 1) { const q = COST[i - K + 1] + 0.45 + 8 * abs(UP[i - K + 1] - up); if (q < best) { best = q; from = 1; } } COST[i] = best + e; FROM[i] = from;
    }
  }
  let j = 0; for (let i = 1; i < K; i++) if (COST[(N - 1) * K + i] < COST[(N - 1) * K + j]) j = i; const cost = COST[(N - 1) * K + j], X = new Float32Array(N), Y = new Float32Array(N), row = new Float32Array(N * 4);
  for (let k = N - 1; k >= 0; k--) { const i = k * K + j; X[k] = (j - MID) * STEP; Y[k] = abs(UP[i]) < 0.7 ? UP[i] : 0; if (k > 1 && k < N - 2) bad += SAYS[i]; j += k ? FROM[i] : 0; }
  soft3(X, N, 7); soft3(Y, N, 2); if (Y.every(v => abs(v) < 0.025)) Y.fill(0);
  for (let k = 0; k < N; k++) { row[k * 4] = X[k] / s; row[k * 4 + 1] = Y[k] / p.s; row[k * 4 + 2] = k && k < N - 1 ? atan2(X[k + 1] - X[k - 1], 2 * dz) : 0; row[k * 4 + 3] = L; } return { x, z, cost, bad, row };
}
