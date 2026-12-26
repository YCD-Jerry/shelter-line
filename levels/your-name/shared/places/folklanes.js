// Where the passers-by walk (folk.js). Whoever puts people into a street says where they are and which way they go; nobody can see to
// it that nineteen metres of pavement are free before each of them. So, once, when the whole level stands, everybody's stretch is looked over:
// what is as high as a body and in his way, how high the ground is, how near the line's own way comes, and who else is there at
// that very moment. He gets a way of his own through all that, with a bend here and there, as people go round a lamp post or each
// other. Where nineteen metres are not free he goes up and down a shorter stretch; where there is no way for him at all he stands, and whoever stands inside a bench or a tree takes a step aside.
// Beside a pavement nobody is on the road: whoever walks along the street keeps to the pavement, bends with it where the street bends, and leaves it only straight over a street that crosses his way;
// whoever would stand on the road steps up on the pavement, or is not there. (Jerry, 2026-12-25: "有人物在路上走了，但已经在护栏外头了".) The pavement is the height the higher ones were put at.
// A street without pavements (crowd(..., { street })) is for those on foot from wall to wall, and may climb: it is reckoned as if it were level, and in the end each gets back what the street climbs under him.
//   lanes(S, does)     S: the stage of folk.js { W, crowds };  does: { stay(p) makes p one who stands, part(p) lets him and those beside him go each by himself, fold(p) takes his umbrella away, more: so many rows
//                      besides }. Each gets p.way, his row on BENDS; what comes back: { T: all the rows, next: the first that is free }
//   BENDS              the ways as a picture for the card: a row for each walker, N places along his stretch: [to the side, up, turned by, how long the stretch is], in his own metres
//   bend(p, z, out)    the same for whoever reckons here: out.x and out.y at z along his stretch
import * as THREE from 'three';
import { posAt, secAt, yAt, START, END } from '../engine/path.js';
import { focusAt, heroPose, leadPose, poseAt } from '../engine/camera.js';
import { LANE, BENDS, N, MORE, clockAt } from './folkpaint.js';

const { abs, sin, cos, min, max, floor, ceil, hypot, atan2, sqrt } = Math;
const CELL = 0.2, SIDE = 3.2, STEP = 0.2, K = 2 * Math.round(SIDE / STEP) + 1, TILE = 8;      // (the looking is done on squares of 0.2 m; he may go so far to either side)
const FOOT = 0.45, HEAD = 2.6, HAT = 3.25;                // what is between the first two is in the way; below it is ground, or a kerb he steps on; above it hang straps and leaves, and up to the last a grown-up has them in his face
const WIDTH = 0.3, BODY = 0.52, EASY = 0.95, PEER = 1.1, LINE = 2.6;              // half as wide as he is; how much room he likes, from things, from others; how far he stays from the line's way
const KERB = 0.13, ACROSS = 7, UPTO = 4.6;                  // so much lower is no longer the pavement; so far to the side one still sees it from the road; so far one who stands on the road steps to get up on it
const SHORT = 6, TOLD = 3.5;                              // the shortest stretch one walks up and down, in his own metres; and one who was told to walk
export const STROLL = 5;                                  // so near to the line people in a street without pavements walk, or are not there
// what one walks through without harm, by its name; and what is named so and stands in the way all the same (a barrow of flowers, the posts of the round beam)
const SOFT = /^people|^person|flower|grass|verge|petal|glow|beam|haze|mist|smoke|dust/i, HARD = /barrow|cart|stall|for sale|^pot|round beam|posts/i, soft = (name) => SOFT.test(name) && !HARD.test(name);

// With umbrellas up (folkrain.js) one is wider: how near the middles of two may come to each other, if one of them at least has one (0: neither has, and the numbers above count). Two who share one: it is over both.
// UNDER: he keeps so far from what is as high as his umbrella, a post or a wall; ROOFS: up to there
const roof = (p) => { if (p.roof) return p.roof.r * p.s * (p.roof.hold === 'share' ? 0.9 : 1); const q = p.with || p.holds || p.mates?.[0]; return q?.roof?.hold === 'share' ? q.roof.r * q.s * 0.65 : 0; };
const touch = (p, q) => { const a = roof(p), b = roof(q); return a && b ? a + b + 0.06 : a || b ? a + b + 0.36 : 0; }, UNDER = 0.65, ROOFS = 3.5;

const WIDE = N + MORE; export const long = (p) => p.long ?? LANE.L;
export const shortest = (p) => p.told ? TOLD : SHORT;
export function bend(p, z, o) {
  const T = BENDS.value.image.data, u = max(0, min(1, z / long(p) + 0.5)) * (N - 1), a = min(N - 2, floor(u)), f = u - a, i = (p.way * WIDE + a) * 4;
  o.x = T[i] + (T[i + 4] - T[i]) * f; o.y = T[i + 1] + (T[i + 5] - T[i + 1]) * f; o.z = T[i + 2] + (T[i + 6] - T[i + 2]) * f; return o;
}

// ---------------------------------------------------------------- the ground and what stands on it, seen from above
class Ground {
  constructor(x0, z0, x1, z1, lo, hi, hill = null) {
    this.hill = hill; this.x0 = x0; this.z0 = z0; this.nx = ceil((x1 - x0) / CELL) + 1; this.nz = ceil((z1 - z0) / CELL) + 1; this.lo = lo; this.hi = this.top = hi; const n = this.nx * this.nz;
    this.floor = new Float32Array(n).fill(-1e9); this.hard = new Uint8Array(n); this.over = new Uint8Array(n); this.trod = new Uint8Array(n); this.room = new Float32Array(n).fill(9);
    this.tx = ceil(this.nx / TILE) + 1; this.tz = ceil(this.nz / TILE) + 1; this.near = new Uint8Array(this.tx * this.tz);
  }
  at(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  // this piece matters: somebody may walk here
  open(x, z, r) { const t = CELL * TILE, i0 = max(0, floor((x - r - this.x0) / t)), i1 = min(this.tx - 1, floor((x + r - this.x0) / t)), j1 = min(this.tz - 1, floor((z + r - this.z0) / t)); for (let j = max(0, floor((z - r - this.z0) / t)); j <= j1; j++) for (let i = i0; i <= i1; i++) this.near[j * this.tx + i] = 1; }
  matters(x0, z0, x1, z1) { const t = CELL * TILE, i0 = max(0, floor((x0 - this.x0) / t)), i1 = min(this.tx - 1, floor((x1 - this.x0) / t)), j0 = max(0, floor((z0 - this.z0) / t)), j1 = min(this.tz - 1, floor((z1 - this.z0) / t)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (this.near[j * this.tx + i]) return true; return false; }
  mark(x, z, to = this.hard, v = 1) { const k = this.at(x, z); if (k >= 0 && to[k] < v) to[k] = v; }
  // the triangles of one shape, standing where the matrix e puts it. hard: can it be in the way, or is it only something to walk on (water, glass)
  // (a tree is drawn more finely when it is near, leaves.js: the finest counts.  hill: it stands where the street climbs)
  shape(g, e, hard, leaves, hill) {
    const p = g.attributes.position, ix = g.index && g.index.array, n = ix ? ix.length : p.count, v = V = V.length < p.count * 3 ? new Float32Array(p.count * 3) : V, plain = !p.isInterleavedBufferAttribute && p.itemSize === 3 && !p.normalized, a = plain ? p.array : null;
    for (let i = 0, k = 0; i < p.count; i++, k += 3) { const x = plain ? a[k] : p.getX(i), y = plain ? a[k + 1] : p.getY(i), z = plain ? a[k + 2] : p.getZ(i); v[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    if (hill) for (let k = 0; k < p.count * 3; k += 3) v[k + 1] -= hill(v[k], v[k + 2]);
    const [from, long] = g.userData.levels?.[0] || [g.drawRange.start || 0, g.drawRange.count], to = min(n, from + long), low = this.lo - 0.9, top = this.hi + HEAD, hat = this.hi + (this.rain ? ROOFS : HAT), foot = this.hi + FOOT, knee = this.lo + FOOT;
    for (let t = from; t + 2 < to; t += 3) {
      const A = (ix ? ix[t] : t) * 3, B = (ix ? ix[t + 1] : t + 1) * 3, C = (ix ? ix[t + 2] : t + 2) * 3, ay = v[A + 1], by = v[B + 1], cy = v[C + 1], y0 = min(ay, by, cy), y1 = max(ay, by, cy); if (y1 < low || y0 > (hard ? hat : top)) continue;
      const ax = v[A], az = v[A + 2], bx = v[B], bz = v[B + 2], cx = v[C], cz = v[C + 2], x0 = min(ax, bx, cx), x1 = max(ax, bx, cx), z0 = min(az, bz, cz), z1 = max(az, bz, cz); if (!this.matters(x0, z0, x1, z1)) continue;
      if (y0 < foot) { const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; if (abs(ny) > 0.6 * hypot(nx, ny, nz)) this.flat(ax, ay, az, bx, bz, cx, cz, nx / ny, nz / ny, z0, z1, foot); }
      if (!hard) continue; const small = x1 - x0 < 0.25 && z1 - z0 < 0.25;
      if (y1 > knee && y0 < top) { if (small) { this.mark(ax, az); this.mark(bx, bz); this.mark(cx, cz); } else this.wall([ax, ay, az, bx, by, bz, cx, cy, cz], knee, top); }
      if (y1 > top) { const v = leaves ? 2 : 1; if (small) { this.mark(ax, az, this.over, v); this.mark(bx, bz, this.over, v); this.mark(cx, cz, this.over, v); } else this.wall([ax, ay, az, bx, by, bz, cx, cy, cz], top, hat, this.over, v); }
    }
  }
  flat(ax, ay, az, bx, bz, cx, cz, gx, gz, z0, z1, most) {
    const j1 = min(this.nz - 1, floor((z1 - this.z0) / CELL - 0.5)); for (let j = max(0, ceil((z0 - this.z0) / CELL - 0.5)); j <= j1; j++) { const z = this.z0 + (j + 0.5) * CELL; let l = 1e9, r = -1e9;
      for (let k = 0; k < 3; k++) { const px = k === 0 ? ax : k === 1 ? bx : cx, pz = k === 0 ? az : k === 1 ? bz : cz, qx = k === 0 ? bx : k === 1 ? cx : ax, qz = k === 0 ? bz : k === 1 ? cz : az; if ((pz > z) === (qz > z)) continue; const x = px + (qx - px) * (z - pz) / (qz - pz); if (x < l) l = x; if (x > r) r = x; }
      const i1 = min(this.nx - 1, floor((r - this.x0) / CELL - 0.5)); for (let i = max(0, ceil((l - this.x0) / CELL - 0.5)), o = j * this.nx; i <= i1; i++) { const y = ay - gx * (this.x0 + (i + 0.5) * CELL - ax) - gz * (z - az); if (y <= most && y > this.floor[o + i]) this.floor[o + i] = y; } }
  }
  // what of it lies between the heights a and b, as it covers the ground
  wall(P, a, b, to = this.hard, v = 1) {
    for (const [h, s] of [[a, 1], [b, -1]]) { const Q = []; for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, d = (P[i + 1] - h) * s, e = (P[k + 1] - h) * s; if (d >= 0) Q.push(P[i], P[i + 1], P[i + 2]); if ((d >= 0) !== (e >= 0)) { const t = d / (d - e); Q.push(P[i] + (P[k] - P[i]) * t, h, P[i + 2] + (P[k + 2] - P[i + 2]) * t); } } P = Q; if (P.length < 6) return; }
    let z0 = 1e9, z1 = -1e9; for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, dx = P[k] - P[i], dz = P[k + 2] - P[i + 2], m = min(900, ceil(max(abs(dx), abs(dz)) / 0.15)); for (let q = 0; q <= m; q++) this.mark(P[i] + dx * q / (m || 1), P[i + 2] + dz * q / (m || 1), to, v); z0 = min(z0, P[i + 2]); z1 = max(z1, P[i + 2]); }
    const j1 = min(this.nz - 1, floor((z1 - this.z0) / CELL - 0.5)); for (let j = max(0, ceil((z0 - this.z0) / CELL - 0.5)); j <= j1; j++) { const z = this.z0 + (j + 0.5) * CELL; let l = 1e9, r = -1e9;
      for (let i = 0, n = P.length; i < n; i += 3) { const k = (i + 3) % n, pz = P[i + 2], qz = P[k + 2]; if ((pz > z) === (qz > z)) continue; const x = P[i] + (P[k] - P[i]) * (z - pz) / (qz - pz); if (x < l) l = x; if (x > r) r = x; }
      const i1 = min(this.nx - 1, floor((r - this.x0) / CELL - 0.5)); for (let i = max(0, ceil((l - this.x0) / CELL - 0.5)), o = j * this.nx; i <= i1; i++) if (to[o + i] < v) to[o + i] = v; }
  }
  // how far it is from each square to the next hard thing, in metres, as far as a metre
  measure() {
    const { nx, nz, tx, hard: h, room } = this; for (let j = 0; j < this.tz; j++) for (let i = 0; i < tx; i++) { if (!this.near[j * tx + i]) continue; const z1 = min(nz, (j + 1) * TILE), x1 = min(nx, (i + 1) * TILE); for (let z = j * TILE; z < z1; z++) for (let x = i * TILE; x < x1; x++) { const k = z * nx + x; if (!h[k]) continue; if (x && z && x < nx - 1 && z < nz - 1 && h[k - 1] && h[k + 1] && h[k - nx] && h[k + nx]) room[k] = 0; else this.press(x, z); } }
  }
  // a head is wider than one square: what hangs there is as good as over the squares beside it
  spread() { const { nx, nz, over: o } = this, was = o.slice(); for (let k = nx; k < was.length - nx; k++) if (was[k]) for (const i of [k - 1, k + 1, k - nx, k + nx]) if (o[i] < was[k]) o[i] = was[k]; }
  // an umbrella is wider still: where he cannot stand with one (called only where somebody has one)
  canopy() { const { nx, nz, over: o } = this, w = this.wide = o.slice(), n = ceil(UNDER / CELL), R = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (hypot(i, j) * CELL <= UNDER) R.push(j * nx + i); for (let z = n; z < nz - n; z++) for (let x = n; x < nx - n; x++) { const k = z * nx + x, v = o[k]; if (v) for (const d of R) if (w[k + d] < v) w[k + d] = v; } }
  // has he something in his face here, or in his umbrella (2: leaves)
  hangs(p, k) { return k < 0 ? 0 : p.roof ? this.wide[k] : p.tall > HEAD ? this.over[k] : 0; }
  press(x, z) { const { nx, nz, room } = this; for (let i = 0; i < ROUND_IT.length; i += 3) { const a = x + ROUND_IT[i], b = z + ROUND_IT[i + 1]; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const k = b * nx + a; const d = max(0, ROUND_IT[i + 2] - WIDTH); if (d < room[k]) room[k] = d; } }
  // the pavement (as high as `top`), and what lies a kerb lower: the road, a ditch, the bank of a lake
  paved(x, z) { const k = this.at(x, z); return k >= 0 && abs(this.floor[k] - this.top) < 0.07; }
  below(k) { const f = this.floor[k]; return f < this.top - KERB && f > this.top - 0.5; }
  // from one spot to the next one beside it: is there something hard (or two hard squares, corner to corner, between which one would slip through a rail)
  stop(x, z, X, Z) { const i = floor((X - this.x0) / CELL), j = floor((Z - this.z0) / CELL), a = floor((x - this.x0) / CELL), b = floor((z - this.z0) / CELL), { hard: h, nx } = this; return h[j * nx + i] || (a !== i && b !== j && h[j * nx + a] && h[b * nx + i]); }
  // do a rail or a wall part the two spots
  parts(x, z, X, Z) { const n = ceil(hypot(X - x, Z - z) / 0.1); for (let i = 1; i <= n; i++) if (this.stop(x + (X - x) * (i - 1) / n, z + (Z - z) * (i - 1) / n, x + (X - x) * i / n, z + (Z - z) * i / n)) return true; return false; }
  // is a pavement to be seen to the left or right of here, across the direction (c, n)
  sees(x, z, c, n) { for (let d = 0; d <= ACROSS; d += 0.6) if (this.paved(x + c * d, z - n * d) || this.paved(x - c * d, z + n * d)) return true; return false; }
  // somebody walks here while one can see it: nobody is to stand there
  tread(T) { const r = 3; for (let q = 0; q < T.length; q += 2) { const i = floor((T[q] - this.x0) / CELL), j = floor((T[q + 1] - this.z0) / CELL); for (let b = max(0, j - r); b <= min(this.nz - 1, j + r); b++) for (let a = max(0, i - r); a <= min(this.nx - 1, i + r); a++) if ((a - i) ** 2 + (b - j) ** 2 <= r * r + 1) this.trod[b * this.nx + a] = 1; } }
  // somebody stands here (or between here and there two are talking): he is WIDTH wide to either side
  post(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.press(i + a, j + b); }
}
const ROUND_IT = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const d = hypot(i, j) * CELL; if (d <= 1.01) ROUND_IT.push(i, j, d); }
let V = new Float32Array(0);

// ---------------------------------------------------------------- when and where
// the second at which the line comes by a place (its way smoothed over three beats to either side), by the clock the passers-by go by
let WAY = null, CLOCK = secAt; export const comesBy = (x, z) => { WAY ||= Array.from({ length: ceil((END - START) * 2) + 1 }, (_, i) => { const b = START + i / 2, q = [0, 0, CLOCK(b)]; for (let k = -3; k <= 3; k++) { const p = posAt(b + k); q[0] += p.x / 7; q[1] += p.z / 7; } return q; }); let d = 1e9, t = 0; for (const q of WAY) { const e = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (e < d) { d = e; t = q[2]; } } return t; };
// while one can see him he goes the way he was turned, and is about where he was put: he turns round before or after. (p.off: metres of his own he is ahead of the others; p.seen: from when to when
// the spot is in the picture. Where that is long before or after the line comes by, as with a camera that stands aside, he comes by it earlier or later, so that he does not turn round in sight)
const middle = (p, x, z, L = long(p)) => { const m = comesBy(x, z) - 2 - p.off / p.go; if (!p.seen) return m; const [a, b] = p.seen, h = L / 2 / p.go; return b - a > 2 * h ? (a + b) / 2 : a < m - h ? a + h : b > m + h ? b - h : m; };
const round = (p) => 2 * (long(p) + Math.PI * LANE.R);
export const phase = (p, x, z) => { const L = long(p), all = round(p), k = (L / 2 - middle(p, x, z) * p.go) / all; p.ph = (k - floor(k) + p.lap) * all / 97; };
// (who comes to a stop, folkup.js: he slows down for D seconds from T on)
export const halted = ({ T, D }, t) => { const u = min(1, (t - T) / D); return u <= 0 ? t : T + D * (u - u * u / 2); };
// Where the camera is while a place is there, twice a beat, on a wide screen and on an upright phone: [{ b: the beat, t: the second, d: until the next, eyes: [two of them] }, ...]
export const eyesAt = (b) => [false, true].map((tall) => {
  const { p, t, fov } = leadPose(heroPose(poseAt(focusAt(b, tall), yAt(b), b, tall), b, tall), b, tall), f = [t[0] - p[0], t[1] - p[1], t[2] - p[2]], l = hypot(...f) || 1, [x, y, z] = f.map(v => v / l), n = hypot(x, z) || 1e-6, h = Math.tan(fov * Math.PI / 360);
  return { p: [...p], f: [x, y, z], r: [-z / n, x / n], u: [-x * y / n, n, -z * y / n], w: h * (tall ? 0.6 : 2.2), h }; });
export function sights(W, place) {
  const P = W.places || [], from = max(START, (P[place]?.from ?? START) - 1.6), to = min(END, (P[place + 1]?.from ?? END) + 1.2), out = [];
  for (let b = from; b <= to; b += 0.5) out.push({ b, t: CLOCK(b), d: CLOCK(b + 0.5) - CLOCK(b), eyes: eyesAt(b) });
  return out;
}
// is this point in the picture of e, or no farther than m metres outside of it?
const FARTHEST = 80; export const inIt = (e, x, y, z, m) => { const a = x - e.p[0], b = y - e.p[1], c = z - e.p[2], d = a * e.f[0] + b * e.f[1] + c * e.f[2]; return d > 0 && d < FARTHEST && abs(a * e.r[0] + c * e.r[1]) < d * e.w + m && abs(a * e.u[0] + b * e.u[1] + c * e.u[2]) < d * e.h + m; };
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

// Up a kerb one goes with the foot that comes first: he is as high as the pavement as soon as that foot is on it, two places before the middle of his body, and down again only when both feet are past it. (Evened out like the
// steps of a stair, for which it is right, half a shoe was in the kerb for a pace.) Y: how high the ground is at each place of his way; a, z: and beyond its two ends, where he turns round
const kerbs = (Y, a, z) => { const n = Y.length, O = Y.slice(), y = (k) => k < 0 ? a : k >= n ? z : O[k], level = (k, d) => abs(y(k) - y(k + d)) < 0.04 && abs(y(k) - y(k + 2 * d)) < 0.04; for (let k = -1; k < n; k++) { const h = y(k + 1) - y(k); if (abs(h) > 0.05 && abs(h) < FOOT && level(k, -1) && level(k + 1, 1)) for (const q of h > 0 ? [k, k - 1] : [k + 1, k + 2]) if (q >= 0 && q < n) Y[q] = max(y(k), y(k + 1)); } };

export function lanes(S, does) {
  const { W } = S, by = new Map(); let n = 0; CLOCK = (b) => clockAt(W, b); WAY = null;
  for (const C of S.crowds) for (const p of C.P) if ((p.mates || (p.holds ? [p.holds] : [])).some(q => q.gone !== p.gone)) does.part(p);           // (somebody took one of the two away)
  for (const C of S.crowds) { const o = C.all[0], e = (o.updateWorldMatrix(true, false), o.matrixWorld.elements); if (abs(e[0] - 1) + abs(e[5] - 1) + abs(e[10] - 1) > 1e-4) continue;      // (a crowd that is carried about, turned: left as it is)
    const k = o.userData.place ?? -1, fixed = W.solids.bodies.some(b => C.all.includes(b.o)); if (!by.has(k)) by.set(k, []); for (const p of C.P) if (!p.gone && !p.rides) { by.get(k).push({ p, x: p.x + e[12], y: p.y + e[13], z: p.z + e[14], ox: e[12], oy: e[13], oz: e[14], fixed, shift: C.shift, street: C.street }); if (p.go > 0) n++; } }
  n = max(1, n + (does.more || 0)); const T = new Float32Array(n * WIDE * 4), tex = new THREE.DataTexture(T, WIDE, n, THREE.RGBAFormat, THREE.FloatType); tex.name = 'folk ways'; tex.needsUpdate = true; BENDS.value.dispose(); BENDS.value = tex; const st = { next: 0, T, ...does };
  for (const [k, L] of by) { const hill = L.find(w => w.street)?.street; if (hill) for (const w of L) { w.rise = hill(w.x, w.z); w.y -= w.rise; }
    L.sort((a, b) => a.y - b.y); for (let i = 0, j = 0; i < L.length; i = j) { for (j = i + 1; j < L.length && L[j].y - L[j - 1].y < FOOT; j++); storey(W, k, L.slice(i, j), st, hill); }
    if (hill) for (const { p, ox, oz, rise } of L) p.y += hill(p.x + ox, p.z + oz) - rise; }
  return st;
}

function storey(W, place, L, st, hill) {
  const go = L.filter(w => w.p.go > 0 && !w.p.with), still = L.filter(w => !(w.p.go > 0)), loose = still.filter(w => !w.fixed && w.p.free); if (!go.length && !loose.length) return;
  // what they walk on, and what is in their way
  const reach = (w) => (LANE.L / 2 + LANE.R) * w.p.s + 6, B = [1e9, 1e9, -1e9, -1e9], add = (x, z, r) => { B[0] = min(B[0], x - r); B[1] = min(B[1], z - r); B[2] = max(B[2], x + r); B[3] = max(B[3], z + r); };
  const along = (w, f) => { const h = reach(w), c = cos(w.p.ry), s = sin(w.p.ry); for (let d = -h; d <= h; d += 1.6) f(w.x + s * d, w.z + c * d, ACROSS + 0.4); }; for (const w of go) along(w, add); for (const w of loose) add(w.x, w.z, UPTO + 0.4);
  const G = new Ground(B[0], B[1], B[2], B[3], L[0].y, L[L.length - 1].y, hill); G.rain = L.some(w => w.p.roof); for (const w of go) along(w, (x, z, r) => G.open(x, z, r)); for (const w of loose) G.open(w.x, w.z, UPTO + 0.4);
  { const by = new Map(), at = (w) => Math.round(w.y * 20) / 20, all = L.some(w => !w.street) ? L.filter(w => !w.street) : L; for (const w of all) by.set(at(w), (by.get(at(w)) || 0) + 1); G.top = max(...[...by].filter(q => q[1] >= 0.2 * all.length).map(q => q[0])); }
  const who = []; for (const o of standing(W, place)) things(o, G, who); G.measure(); G.spread(); if (G.rain) G.canopy(); const line = lineOf(W, G), eyes = sights(W, place);
  // (crowds that take turns are never there together: they need not make room for each other)
  const shifts = [...new Set(L.map(w => w.shift))], bare = shifts.length > 1 ? G.room.slice() : null; for (const t of shifts) { if (bare) G.room.set(bare); const of = (l) => l.filter(w => w.shift === t); people(W, place, G, line, of(L), of(go), of(still), of(loose), who, st, t, eyes); }
}

function people(W, place, G, line, L, go, still, loose, who, st, shift, eyes) {
  G.trod.fill(0);
  // whoever stands in something takes a step aside; whoever was put on the pavement's height and stands in the road comes down to it
  for (const w of loose) if (astray(G, w)) lift(G, line, L, w);
  for (const w of loose) { if (w.p.gone) continue; if (boxed(G, w)) { out(G, line, L, w, st); if (w.p.gone) continue; } if (G.room[G.at(w.x, w.z)] < 0.35) { if (w.p.holds) st.part(w.p); if (!step(G, line, L, w) && stuck(G, w)) { away(L, w, st); continue; } } stands(G, w); }
  for (const w of loose) if (!w.p.gone && w.p.pose !== 'strap' && G.hangs(w.p, G.at(w.x, w.z))) duck(G, line, L, w, st);
  for (const w of loose) for (const q of w.p.gone ? [] : circle(L, w)) if (loose.includes(q) && !w.p.gone && G.parts(w.x, w.z, q.x, q.z)) unite(G, line, L, w, q, st);
  for (const w of loose) { const q = !w.p.gone && w.p.talks; if (q && !q.gone && loose.some(o => o.aside && (o === w || o.p === q))) { q.ry = atan2(w.p.x - q.x, w.p.z - q.z); w.p.ry = q.ry + Math.PI; } }      // (they still look at each other)
  for (const w of still) { if (w.p.gone) continue; G.post(w.x, w.z); const m = w.p.talks; if (m) for (let i = 1; i < 4; i++) G.post(w.x + (m.x - w.p.x) * i / 4, w.z + (m.z - w.p.z) * i / 4); } for (const q of who) G.post(q[0], q[1]);
  // the nearest to the line choose first
  for (const w of go) w.near = W.gap(w.x, w.z); go.sort((a, b) => a.near - b.near); const done = [];
  // (with umbrellas those who stand count as well: one goes round an umbrella further than round a man)
  if (G.rain) for (const w of still) if (!w.p.gone) { watched(w, eyes); stays(w); if (w.T) done.push(w); }
  for (const w of go) { const { p } = w; let best = null; watched(w, eyes);
    const { x, z, ry, ph } = p, near = done.filter(q => q.T && abs(q.x - w.x) < 40 && abs(q.z - w.z) < 40), back = () => Object.assign(p, { x, z, ry, ph, way: undefined, long: undefined });
    const well = (off, L, turn = 0) => { const r = through(G, line, w, w.x + sin(ry) * off, w.z + cos(ry) * off, done, L, ry + turn); r.long = L; r.cost += abs(off) * 0.3 + LANE.L - L + 12 * abs(turn); if (r.bad <= 2) { take(w, r, st); r.bad += min(9, 3 * bumps(G, w, near)); back(); } if (!best || r.bad < best.bad || (r.bad === best.bad && r.cost < best.cost)) best = r; return best.bad === 0 && best.cost < 40; };
    // (where the street bends he goes the way it goes on)
    if (![0, 2.5, -2.5, 5, -5].some(off => well(off, LANE.L)) && !(best.bad > 2 && [0.15, -0.15, 0.3, -0.3, 0.45, -0.45].some(turn => well(0, LANE.L, turn)))) for (const [off, L] of stretches(G, line, w)) if (well(off, L)) break;
    if (best.bad > 2 && !(p.own && p.own.pose === 'walk')) {
      if (p.mates) { const all = [p, ...p.mates]; st.part(p); for (const q of all) if (!q.gone) go.push({ ...w, p: q, x: q.x + w.ox, z: q.z + w.oz }); continue; }           // (no room for two: they come to it later, each by himself)
      if (w.street && w.near < STROLL) { p.gone = true; continue; }            // (nobody stands about in the middle of a street, between us and the line)
      p.go = 0; st.stay(p); if (astray(G, w)) lift(G, line, L, w); if (!p.gone && boxed(G, w)) out(G, line, L, w, st); if (p.gone) continue; { const k = G.at(w.x, w.z); if ((G.room[k] < 0.5 || G.trod[k]) && !step(G, line, L, w) && (G.trod[k] || stuck(G, w))) { p.gone = true; continue; } } if (G.hangs(p, G.at(w.x, w.z))) duck(G, line, L, w, st); if (G.rain && !p.gone) aside(w, done, st); if (p.gone) continue; stands(G, w); if (G.rain) stays(w); done.push(w); G.post(w.x, w.z); continue; }
    take(w, best, st); st.next++; w.bad = best.bad; w.x = best.x; w.z = best.z; for (const q of [p, ...(p.mates || [])]) { const e = q === p ? w : { ...w, p: q, x: q.x + w.ox, z: q.z + w.oz }; goes(e); if (e.T) G.tread(e.T); done.push(e); } }
  globalThis.__ways?.push({ W, G, go, still, place, line, shift });            // (for tools/ways.cjs, which draws the plan)
}
// this way is his, and that of those beside him
function take({ p, ox, oz }, r, st) {
  Object.assign(p, { ry: r.ry, x: r.x - ox, z: r.z - oz, way: st.next, long: r.long }); st.T.set(r.row, p.way * WIDE * 4); phase(p, r.x, r.z);
  for (const q of p.mates || []) { const d = q.side * p.s * p.wide; Object.assign(q, { ry: p.ry, x: p.x + d * cos(p.ry), z: p.z - d * sin(p.ry), way: p.way, long: p.long, ph: p.ph + q.later * round(p) / 97 }); }
}
// when his stretch is in the picture at all, and when the spot he was put at is
function watched(w, eyes) {
  const { p, x, z } = w, y = w.y + (w.rise || 0), h = (LANE.L / 2 + LANE.R) * p.s * p.wide, c = h * cos(p.ry), n = h * sin(p.ry); w.when = eyes.filter(({ eyes: E }) => E.some(e => [-1, -0.5, 0, 0.5, 1].some(k => inIt(e, x + n * k, y + 1.5, z + c * k, 4))));
  const here = w.when.filter(({ eyes: E }) => E.some(e => inIt(e, x, y + 1.5, z, 2))); p.seen = here.length ? [here[0].t, here[here.length - 1].t] : undefined;
}
// Who is still seen as he turns round and comes back does so two steps beside the way that was looked over: how often he walks into something in the picture, or through somebody (0.34: he brushes past)
function bumps(G, { p, ox, oz, y, when, rise = 0 }, near) {
  let n = 0; const m = when.length, X = new Float32Array(m), Z = new Float32Array(m), shown = (k, x, z, up) => when[k].eyes.some(e => inIt(e, x, y + rise + up + 1.5, z, 0.8));
  for (const q of [p, ...(p.mates || [])]) {
    for (let k = 0; k < m; k++) for (let i = 0; i < 3; i++) { where(q, when[k].t + i * when[k].d / 3, at); const x = at.x + ox, z = at.z + oz, g = G.at(x, z); if (!i) { X[k] = x; Z[k] = z; } if (g >= 0 && (G.room[g] < 0.25 || G.hangs(q, g)) && shown(k, x, z, at.y)) n++; }
    // (how near two come to each other between two looks. Where the day flies past nobody sees it)
    for (const o of near) { const wide = touch(q, o.p), most = wide || 0.7; if (!wide && !(o.p.go > 0)) continue; for (let k = 0, on = false, a = 0, b = 0; k < m; k++) { const u = (when[k].t - o.t0) / TICK, i = floor(u) * 2; if (i < 0 || i + 3 >= o.T.length) { on = false; continue; } const f = u - floor(u), c = o.T[i] + (o.T[i + 2] - o.T[i]) * f - X[k], d = o.T[i + 1] + (o.T[i + 3] - o.T[i + 1]) * f - Z[k];
      if (on && when[k - 1].d < 1) { const e = c - a, g = d - b, l = e * e + g * g, s = l ? min(1, max(0, -(a * e + b * g) / l)) : 0, h = hypot(a + e * s, b + g * s); if (h < most && shown(k, X[k], Z[k], 0)) n += h < most - 0.15 ? 1 : 0.34; } on = true; a = c; b = d; } }
  }
  return n;
}
// where he is, four times a second, as long as he can be seen
const TICK = 0.25; function goes(w) { const L = w.when; if (!L.length) return; const t0 = w.t0 = L[0].t - 0.5, n = ceil((L[L.length - 1].t + 1 - t0) / TICK) + 1, T = w.T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { where(w.p, t0 + i * TICK, at); T[i * 2] = at.x + w.ox; T[i * 2 + 1] = at.z + w.oz; } }
// the same for one who stands
function stays(w) { const L = w.when; if (!L?.length) return; const t0 = w.t0 = L[0].t - 0.5, n = ceil((L[L.length - 1].t + 1 - t0) / TICK) + 1, T = w.T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { T[i * 2] = w.x; T[i * 2 + 1] = w.z; } }
// what belongs to this place. (What comes and goes as a whole is in a group of its own by now, `uncut` in world.js, and the group does not say whose it is: four people walked through the posts of the traffic lights at Shibuya)
const standing = (W, place) => W.root.children.map(o => o.name === 'uncut' && o.children[0] || o).filter(o => (o.userData.place ?? -1) === place);
// what stands there (who: people by themselves)
const M4 = new THREE.Matrix4(), seen = (m) => [].concat(m).some(t => t && t.visible !== false && t.colorWrite !== false && t.blending !== THREE.AdditiveBlending), solid = (m) => [].concat(m).some(t => t && t.depthWrite && !(t.transparent && t.opacity < 0.3));
// how high the street lies within q metres of a spot: at the least, at the most
const LEVEL = [0, 0], climbs = ({ hill }, x, z, q) => { if (!hill) return LEVEL; let a = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const h = hill(x + q * cos(i * Math.PI / 4), z + q * sin(i * Math.PI / 4)); a = min(a, h); b = max(b, h); } return [a, b]; };
function things(o, G, who) {
  if (!o.visible || o.userData.soft) return; if (o.name === 'person') { const e = o.matrixWorld.elements; if (abs(e[13] - (G.hill ? G.hill(e[12], e[14]) : 0) - G.lo) < 1) who.push([e[12], e[14]]); return; } if (soft(o.name)) return;
  if (o.isMesh && !o.isSkinnedMesh && !o.isBatchedMesh && seen(o.material) && o.geometry.attributes.position) { const g = o.geometry, hard = solid(o.material), leaves = [].concat(o.material).some(t => t?.alphaTest > 0); if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere;
    const one = (m) => { const e = m.elements, x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14], q = r * sqrt(max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[4] ** 2 + e[5] ** 2 + e[6] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2)), [a, b] = climbs(G, x, z, q); if (y + q < G.lo - 0.9 + a || y - q > G.hi + HAT + b || q < 0.05 || !G.matters(x - q, z - q, x + q, z + q)) return; G.shape(g, e, hard, leaves, a || b ? G.hill : null); };
    if (r >= 0) { if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) one(M4.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld)); else one(o.matrixWorld); } }
  for (const q of o.children) things(q, G, who);
}
// For whoever leads somebody through a place himself (folkroad.js, clearPath in chapter 3): what stands there by now, as he would knock against it anywhere from his knees to his head, and where the ground is
// higher than the road (y). spots: [[x, z, r], ...], the pieces that matter. What comes back: near(x, z), how many metres it is to the nearest of it: up to 1.3, and 9 where it is more
export function groundAt(W, spots, { place = W.places.indexOf(W.cur), y = 0, soft = /^meadow/ } = {}) {
  const B = [1e9, 1e9, -1e9, -1e9]; for (const [x, z, r] of spots) { B[0] = min(B[0], x - r); B[1] = min(B[1], z - r); B[2] = max(B[2], x + r); B[3] = max(B[3], z + r); }
  const G = new Ground(B[0], B[1], B[2], B[3], y, y); for (const q of spots) G.open(...q); for (const o of standing(W, place)) if (!o.userData.where && !soft.test(o.name)) { o.updateWorldMatrix(true, true); things(o, G, []); }      // (one runs through grass)
  for (let k = 0; k < G.hard.length; k++) if (G.over[k] || (G.floor[k] > y + 0.16 && G.floor[k] < y + FOOT)) G.hard[k] = 1; G.measure(); const { room, nx, nz } = G, of = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? 1 : min(1, room[j * nx + i]);
  return (x, z) => { const u = (x - G.x0) / CELL - 0.5, v = (z - G.z0) / CELL - 0.5, i = floor(u), j = floor(v), a = u - i, b = v - j, d = (of(i, j) * (1 - a) + of(i + 1, j) * a) * (1 - b) + (of(i, j + 1) * (1 - a) + of(i + 1, j + 1) * a) * b; return d > 0.999 ? 9 : d + WIDTH; };
}
// how far the line's way is: looked up on squares of 0.8 m where it is near, of 3.2 m where it is not
function lineOf(W, G) {
  const grid = (c) => { const nx = ceil(G.nx * CELL / c) + 1, D = new Float32Array(nx * (ceil(G.nz * CELL / c) + 1)).fill(-9); return (x, z) => { const i = floor((x - G.x0) / c), j = floor((z - G.z0) / c), k = j * nx + i; return D[k] > -9 ? D[k] : D[k] = max(-8, W.gap(G.x0 + (i + 0.5) * c, G.z0 + (j + 0.5) * c)); }; }, far = grid(CELL * 16), near = grid(CELL * 4);
  return (x, z) => { if (G.at(x, z) < 0) return 0; const d = far(x, z); return d > LINE + 2.4 ? d : near(x, z); };
}
// a step aside, to the nearest free spot: out of what he stands in, but not through anything else (he does not leave a train by its wall), and out from under what hangs in his face, if there is such a spot (under)
const TALK = 1.4;      // so far apart at least are two who talk: a hand goes up now and then
function step(G, line, L, w) {
  const own = min(2, line(w.x, w.z)), at0 = G.at(w.x, w.z), f0 = G.floor[at0], blocked = (x, z, n) => { let out = !G.hard[at0]; for (let i = 1; i <= n; i++) { const h = G.stop(w.x + (x - w.x) * (i - 1) / n, w.z + (z - w.z) * (i - 1) / n, w.x + (x - w.x) * i / n, w.z + (z - w.z) * i / n); if (h && out) return true; if (!h) out = true; } return false; };
  for (const under of G.hangs(w.p, at0) ? [false, true] : [false]) for (let r = 0.2; r <= 1.8; r += 0.2) for (let a = 0; a < 16; a++) { const x = w.x + r * cos(a * 0.3927), z = w.z + r * sin(a * 0.3927), k = G.at(x, z); if (k < 0 || G.room[k] < 0.6 || G.trod[k] || line(x, z) < own || (f0 > -1e8 && abs(G.floor[k] - f0) > 0.12) || L.some(q => q !== w && q.p !== w.p && hypot(q.x - x, q.z - z) < max(q.p.talks === w.p || w.p.talks === q.p ? TALK : 1.0, touch(q.p, w.p))) || !under && G.hangs(w.p, k) || blocked(x, z, ceil(r * 10))) continue; w.p.x += x - w.x; w.p.z += z - w.z; w.x = x; w.z = z; w.aside = true; return true; } return false;
}

// what hangs so low that a grown-up has it in his face (a strap in a train, a paper lamp, the lowest branches of a cherry tree): he stands a little beside it. Where there is nothing but leaves for
// three metres around he is not there: from above one would see somebody without a head
const tall = (p) => p.tall > HEAD;
function duck(G, line, L, w, st) {
  const f = G.floor[G.at(w.x, w.z)], own = min(2, line(w.x, w.z)), leaves = G.hangs(w.p, G.at(w.x, w.z)) > 1; for (let r = 0.1; r <= (leaves ? 3 : w.p.roof ? 1.8 : 0.8); r += r < 0.8 ? 0.1 : 0.2) for (let a = 0; a < 16; a++) { const x = w.x + r * cos(a * 0.3927), z = w.z + r * sin(a * 0.3927), k = G.at(x, z); if (k < 0 || G.room[k] < 0.45 || G.trod[k] || abs(G.floor[k] - f) > 0.06 || line(x, z) < own || G.hangs(w.p, k) || G.parts(w.x, w.z, x, z) || L.some(q => q !== w && !q.p.gone && hypot(q.x - x, q.z - z) < max(0.85, touch(q.p, w.p)))) continue; w.p.x += x - w.x; w.p.z += z - w.z; w.x = x; w.z = z; return; }
  if (w.p.roof) { st.fold(w.p); if (G.hangs(w.p, G.at(w.x, w.z))) duck(G, line, L, w, st); } else if (leaves) away(L, w, st);
}
// He was to walk and stands now, and there are umbrellas about: is he in the way of one who walks? Then he has none; where that is not enough he is not there
const inWay = (w, done) => done.some(({ p, T }) => { const d = touch(w.p, p) - 0.1; if (T && d > 0) for (let i = 0; i < T.length; i += 2) if (hypot(T[i] - w.x, T[i + 1] - w.z) < d) return true; return false; });
function aside(w, done, st) { if (inWay(w, done) && w.p.roof) st.fold(w.p); if (inWay(w, done)) w.p.gone = true; }

// Was he put into something hollow, or on top of something: a drinks machine, a cabinet, the back of a car? The ground under him is higher than he was put, it is not the pavement, and it ends all round him
const boxed = (G, { x, z, y }) => { const f = G.floor[G.at(x, z)]; if (!(f > y + 0.06) || abs(f - G.top) < 0.07) return false; let low = 0; for (let a = 0; a < 12; a++) { const k = G.at(x + 1.7 * cos(a * 0.5236), z + 1.7 * sin(a * 0.5236)); if (k >= 0 && G.floor[k] < f - 0.06) low++; } return low >= 7; };
// he comes out of it, to the nearest place as high as he was put; where there is none he is not there
function out(G, line, L, w, st) {
  for (let r = 0.4; r <= 3; r += 0.2) for (let a = 0; a < 16; a++) { const x = w.x + r * cos(a * 0.3927), z = w.z + r * sin(a * 0.3927), k = G.at(x, z); if (k < 0 || G.room[k] < 0.5 || abs(G.floor[k] - w.y) > 0.06 || line(x, z) < 2 || L.some(q => q !== w && !q.p.gone && hypot(q.x - x, q.z - z) < max(1.0, touch(q.p, w.p)))) continue; w.p.x += x - w.x; w.p.z += z - w.z; w.x = x; w.z = z; w.aside = true; return; }
  away(L, w, st);
}
// on the ground, that is: he was put a little above or below it
const stands = (G, w) => { const up = G.floor[G.at(w.x, w.z)] - w.y; if (abs(up) > 0.03 && abs(up) < 0.45) { w.p.y += up; w.y += up; } };
// in the middle of something, with no free place near enough
const stuck = (G, w) => G.room[G.at(w.x, w.z)] < 0.15;
// he is not there, nor is who has him by the hand; who talked to him stands by himself now
function away(L, w, st) { for (const q of [w, ...circle(L, w)]) if (q === w || q.p.holds || q.p.with) q.p.gone = true; else if (q.p.talks === w.p || w.p.talks === q.p) { q.p.talks = null; st.stay(q.p); } }

// Whoever stands on the road goes up on the pavement, with those he talks to; where there is none near enough he is not there. (On the road: he was put as high as the pavement, and there is none under
// him; or he was put a kerb lower, to cross the street, and has no way over it)
const astray = (G, w) => !w.p.gone && !w.street && G.below(G.at(w.x, w.z)) && (w.y > G.top - KERB ? G.sees(w.x, w.z, 1, 0) || G.sees(w.x, w.z, 0, 1) : w.y > G.top - 0.35 && !(w.p.own && w.p.own.pose));
// those who stand with him: who talks to him, is beside him, has him by the hand
const circle = (L, { p }) => L.filter(({ p: q }) => q !== p && !q.gone && !(q.go > 0) && (q.talks === p || p.talks === q || q.holds === p || q.beside === p || p.beside === q || (q.with && q.with === p) || (p.with && p.with === q)));
function lift(G, line, L, w) {
  const all = [w, ...circle(L, w)], fits = (x, z, q) => { const k = G.at(x, z); return k >= 0 && G.paved(x, z) && G.room[k] >= 0.6 && line(x, z) >= 2 && !L.some(o => !all.includes(o) && !o.p.gone && hypot(o.x - x, o.z - z) < max(1.0, touch(o.p, q.p))); };
  for (let r = 0.4; r <= UPTO; r += 0.4) for (let a = 0; a < 16; a++) { const dx = r * cos(a * 0.3927), dz = r * sin(a * 0.3927); if (!all.every(q => fits(q.x + dx, q.z + dz, q))) continue; for (const q of all) { q.p.x += dx; q.p.z += dz; q.x += dx; q.z += dz; q.p.y += G.top - q.y; q.y = G.top; q.aside = true; } return; }
  for (const q of all) q.p.gone = true;
}

// Two who stand together with a rail or a wall between them (the second was put beside the first without looking): the one who is further from the line's way is on the wrong side of it. Both move,
// as little as need be, until they stand on the side of the other, with nothing hanging in their faces if there is such a spot (under); where there is no room for two only that one is there. (A chapter's list may put people behind a rail: they stay)
function unite(G, line, L, a, b, st) {
  if (line(b.x, b.z) < line(a.x, a.z)) [a, b] = [b, a]; const f = G.floor[G.at(a.x, a.z)], own = min(2, line(a.x, a.z)), fits = (w, x, z) => { const k = G.at(x, z); return k >= 0 && G.room[k] >= 0.5 && (under || !G.hangs(w.p, k)) && abs(G.floor[k] - f) < 0.12 && line(x, z) >= own && !L.some(q => q !== a && q !== b && !q.p.gone && hypot(q.x - x, q.z - z) < max(0.95, touch(q.p, a.p), touch(q.p, b.p))); };
  let under = false; for (const u of [false, true]) for (let r = 0.2; r <= 3; r += 0.2) for (let i = 0; i < 24; i++) { under = u; const dx = r * cos(i * 0.2618), dz = r * sin(i * 0.2618), X = a.x + dx, Z = a.z + dz; if (!fits(a, X, Z) || !fits(b, b.x + dx, b.z + dz) || G.parts(a.x, a.z, X, Z) || G.parts(X, Z, b.x + dx, b.z + dz)) continue; for (const q of [a, b]) { q.p.x += dx; q.p.z += dz; q.p.y += a.y - q.y; q.y = a.y; q.x += dx; q.z += dz; q.aside = true; } return; }
  if (a.p.holds || a.p.mates) st.part(a.p); b.p.gone = true; st.stay(a.p);
}

// the pieces of his way that are free of walls and holes and of the line, as far as he can go round things within two steps: [their middle in metres
// along it, their length in his own], the one he stands in first
function stretches(G, line, w) {
  const { p } = w, s = p.s * p.wide, c = cos(p.ry), n = sin(p.ry), D = 0.4, m = ceil((LANE.L * s / 2 + 5) / D), ends = 2 * LANE.R * s + 0.4, least = shortest(p) * s, out = [];
  const free = (l) => { let road; for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const X = LANE.R * s + a, x = w.x + c * X + n * l, z = w.z - n * X + c * l, k = G.at(x, z); if (k >= 0 && G.room[k] >= BODY && !G.hangs(p, k) && G.floor[k] > -1e8 && line(x, z) >= LINE && (w.street || !(G.below(k) && (road ??= G.sees(x, z, c, n))))) return true; } return false; };
  for (let i = -m; i <= m; i++) { if (!free(i * D)) continue; let j = i; while (j < m && free((j + 1) * D)) j++; const a = i * D, b = j * D, far = max(0, a, -b); i = j; if (b - a - ends < least || far > 4) continue; const L = min(LANE.L * s, b - a - ends), h = (L + ends) / 2; out.push([max(a + h, min(b - h, 0)), L / s, far]); }
  return out.sort((a, b) => a[2] - b[2]).slice(0, 2);
}

const SEES = new Uint8Array(N + 10), LOW = new Uint8Array(N), besides = (G, x, z, c, n, long) => { let any = 0; for (let k = -5; k < N + 5; k++) { const l = (k / (N - 1) - 0.5) * long; SEES[k + 5] = G.sees(x + n * l, z + c * l, c, n) ? 1 : 0; } for (let k = 0; k < N; k++) { let all = 1; for (let i = 0; i <= 10; i++) all &= SEES[k + i]; any |= LOW[k] = all; } return any ? LOW : null; };
// the best way through for one who was put at (x, z), or for him and those beside him: from the far end of his stretch to the near one, at each step the
// cheapest of the places he can have come from
const BACK = Math.round(2 * LANE.R * 1.8 / STEP), ROOM = new Float32Array(K + BACK), GROUND = new Float32Array(K), NEAR = new Float32Array(K), FACE = new Uint8Array(K);
function through(G, line, w, x, z, done, L, ry = w.p.ry) {
  const { p } = w, s = p.s * p.wide, c = cos(ry), n = sin(ry), cb = comesBy(x, z), tm = middle(p, x, z, L), band = [p, ...(p.mates || [])], beside = p.mates ? [0, ...p.mates.map(q => q.side * s)] : [0], lane = LANE.R * s, dz = L * s / (N - 1);
  const { x0, z0, nx, nz, room, floor: ground } = G, rain = band.some(q => q.roof), over = rain ? G.wide : G.over, high = rain || band.some(tall), k0 = G.at(x + c * lane, z - n * lane), known = k0 >= 0 && ground[k0] > -1e8, wrong = known && w.y > G.top - KERB && G.below(k0), f0 = known && !wrong ? ground[k0] : w.y, sunk = f0 - w.y, close = line(x, z) < LINE + SIDE + L * s / 2 + 3;
  // who else is there when he is: across and along from the middle of his way
  const near = done.filter(q => q.T && abs(q.x - x) < 24 && abs(q.z - z) < 24), others = []; let bad = 0, free = known;
  // (how near each of them may come to him, and to those beside him; -1: he stands, and is among the things already)
  const wide = G.rain ? near.map(q => band.map(e => touch(e, q.p) || (q.p.go > 0 ? 0 : -1))) : null, FAR = G.rain ? 2.4 : PEER, like = (n) => n > 0 ? n + 0.3 : n < 0 ? 0 : PEER;
  for (let k = 0; k < N; k++) {
    const own = (k / (N - 1) - 0.5) * L, l = own * s, t = tm + own / p.go, by = others[k] = []; for (let m = 0; m < near.length; m++) { const q = near[m], u = (t - q.t0) / TICK, i = floor(u) * 2, f = u - floor(u); const T = q.T; if (i < 0 || i + 3 >= T.length) continue; const X = T[i] + (T[i + 2] - T[i]) * f - x, Z = T[i + 1] + (T[i + 3] - T[i + 1]) * f - z, b = n * X + c * Z - l; if (b > -FAR && b < FAR) { const a = c * X - n * Z - lane; if (a > -SIDE - 2.5 && a < SIDE + 2.5) { by.push(a, b, m); if (free) for (let i = 0; i < beside.length; i++) if (hypot(a - beside[i], b) < (wide ? like(wide[m][i]) : PEER)) free = false; } } }
    if (free) for (const a of beside) { const X = lane + a, e = k ? k < N - 1 ? 0 : 1 : -1, t = e && G.at(x + c * a + n * (l + e * lane), z - n * a + c * (l + e * lane)); if (t > 0 && abs(ground[t] - f0) > 0.04 && ground[t] > -1e8) { free = false; break; } const wx = x + c * X + n * l, wz = z - n * X + c * l, q = G.at(wx, wz), Y = a - lane, h = G.at(x + c * Y + n * l, z - n * Y + c * l); if (q < 0 || room[q] < EASY || (high && over[q]) || abs(ground[q] - f0) > 0.04 || (close && line(wx, wz) < LINE) || (h >= 0 && room[h] < BODY)) free = false; }
  }
  // at which steps the pavement goes on beside him, two metres before and behind them too: there the road is not for him. (Where he crosses a street there is none to either side)
  const low = w.street || (free && !G.below(k0)) ? null : besides(G, x + c * lane, z - n * lane, c, n, L * s); if (low && free && low.some(q => q)) free = false;
  // (where the street climbs his way goes up with it)
  const climb = (row) => { if (G.hill) for (let k = 0, h = G.hill(x, z); k < N; k++) { const l = (k / (N - 1) - 0.5) * L * s, a = lane + row[k * 4] * s; row[k * 4 + 1] += (G.hill(x + n * l + c * a, z + c * l - n * a) - h) / p.s; } return row; };
  if (free) return { x, z, ry, cost: 0, bad: 0, row: climb(Float32Array.from({ length: N * 4 }, (_, i) => i % 4 === 3 ? L : i % 4 === 1 && abs(sunk) >= 0.025 ? sunk / p.s : 0)) };           // (nothing at all in his way: straight on)
  for (let k = 0; k < N; k++) {
    const l = (k / (N - 1) - 0.5) * L * s, m = tm + l / s / p.go < cb - 5 ? 0.5 : 1, by = others[k], o = k * K; ROOM.fill(9); GROUND.fill(9); NEAR.fill(99); FACE.fill(0);
    for (const a of beside) for (let j = -BACK; j < K; j++) { const X = lane + a + (j - MID) * STEP, wx = x + n * l + c * X, wz = z + c * l - n * X, ix = (wx - x0) / CELL | 0, iz = (wz - z0) / CELL | 0; if (ix >= nx || iz >= nz || wx < x0 || wz < z0) { ROOM[j + BACK] = 0; continue; } const q = iz * nx + ix; if (room[q] < ROOM[j + BACK]) ROOM[j + BACK] = room[q]; if (j >= 0) { if (high && over[q]) FACE[j] = 1; if (ground[q] < GROUND[j]) GROUND[j] = ground[q]; if (close) NEAR[j] = min(NEAR[j], line(wx, wz)); } }
    for (let j = 0; j < K; j++) {
      const i = o + j, d = (j - MID) * STEP, r = ROOM[j + BACK], f = GROUND[j], g = NEAR[j]; let e = 0.012 * d * d, says = 0, up = 0;
      if (r < BODY) { e += m * (8 + 24 * (BODY - r)) + (r < 0.3 ? 40 : 0); says = r < 0.3 ? 5 : r < 0.42 ? 1 : 0; } else if (r < EASY) e += m * 2 * (EASY - r) / (EASY - BODY);
      if (FACE[j]) { e += 12 * m; says = max(says, 3); }                    // (what hangs there he would have in his face)
      if (known) { if (f < -1e8) { e += 40; says = 5; } else { up = f - w.y; const h = abs(f - f0), beside_ = low && low[k]; if (beside_ && f < G.top - KERB && f > G.top - 0.5) { e += 6; says = max(says, 1); } else if (h > 0.04 && !(beside_ && abs(f - G.top) < 0.07)) e += min(5, 9 * h); } }
      if (g < LINE) { e += 10 + 10 * (LINE - g); if (g < LINE - 0.4) says = 5; } if (ROOM[j] < BODY) e += 0.5 * m;                            // (ROOM[j]: beside him, where he comes back later)
      for (let u = 0; u < by.length; u += 3) for (let h = 0; h < beside.length; h++) { const v = hypot(by[u] - d - beside[h], by[u + 1]), n = wide ? wide[by[u + 2]][h] : 0, far = n ? like(n) : PEER; if (v < far) { e += 14 * (far - v); if (v < (n ? n - 0.1 : 0.7)) says = max(says, 1); } }
      UP[i] = up; SAYS[i] = says; if (!k) { COST[i] = e; continue; }
      let best = COST[i - K] + 8 * abs(UP[i - K] - up), from = 0; if (j) { const q = COST[i - K - 1] + 0.45 + 8 * abs(UP[i - K - 1] - up); if (q < best) { best = q; from = -1; } } if (j < K - 1) { const q = COST[i - K + 1] + 0.45 + 8 * abs(UP[i - K + 1] - up); if (q < best) { best = q; from = 1; } } COST[i] = best + e; FROM[i] = from;
    }
  }
  let j = 0; for (let i = 1; i < K; i++) if (COST[(N - 1) * K + i] < COST[(N - 1) * K + j]) j = i; const cost = COST[(N - 1) * K + j], X = new Float32Array(N), Y = new Float32Array(N), row = new Float32Array(N * 4);
  for (let k = N - 1; k >= 0; k--) { const i = k * K + j; X[k] = (j - MID) * STEP; Y[k] = abs(UP[i]) < 0.7 ? UP[i] : 0; if (k > 1 && k < N - 2) bad += SAYS[i]; j += k ? FROM[i] : 0; }
  // (how high he is comes from the ground under the way as it is in the end: where a kerb runs slantwise he is over it sooner or later than before the bends were evened out)
  soft3(X, N, 7); const under = (l, a, was) => { const q = G.at(x + n * l + c * a, z + c * l - n * a), h = q < 0 ? -1e9 : ground[q] - w.y; return abs(h) < 0.7 ? h : was; };
  if (known) for (let k = 0; k < N; k++) { let y = 9; for (const a of beside) y = min(y, under((k / (N - 1) - 0.5) * L * s, lane + a + X[k], Y[k])); Y[k] = y; }
  { const past = (e, k) => under(e * (L / 2 + LANE.R) * s, X[k], Y[k]); kerbs(Y, past(-1, 0), past(1, N - 1)); } soft3(Y, N, 2); if (Y.every(v => abs(v) < 0.025)) Y.fill(0);
  for (let k = 0; k < N; k++) { row[k * 4] = X[k] / s; row[k * 4 + 1] = Y[k] / p.s; row[k * 4 + 2] = k && k < N - 1 ? atan2(X[k + 1] - X[k - 1], 2 * dz) : 0; row[k * 4 + 3] = L; } return { x, z, ry, cost, bad, row: climb(row) };
}
