// A pleated skirt for anybody: a waistband and a ring of knife pleats that really fold, open and close. It hangs by its own
// weight, swings after the hips, lies over a raised thigh, and no leg comes through. It belongs to no figure: whoever wears it
// brings the measures and the colours.
//
//   FIT     { root, waist, hip, hem, legs, seat, col, ... } see fitted(D, { len, col }), which takes them from a body's measures
//   on a skeleton (rig.js)   FIGURE.skirt = FIT; that is all
//   in a drawing             drape(b, K, FIT) while the body is drawn with an Ink: it hangs over this pose, quiet
//                            drape(b, K, FIT, { round: [K0, K1, K2, K3], at: 1 }): as it is at the second of these drawings, in the middle of the run they make
//                            makeWay(K, FIT) before skirt, sleeves and arms are drawn: hands that hang at the hips move out a little, so that they lie on the cloth and not in it
//   by itself                const s = new Skirt(FIT); o.add(s.object); s.rest(pose); then for every picture s.step(pose, dt, wind, time); s.show();
//                            pose: { o, q: where the hips are and how they are turned, legs: [[hip, knee, ankle], [...]] }, poseOf(bones(D, p)) makes one;
//                            with arms: [[elbow, wrist, finger-tips], [...]] these press the cloth in as well (drawings and the figures of rig.js always have them)
//
// How the cloth works. One pleat is two flat strips: the broad one that is seen, and a narrow one folded back under it. Only the
// outer edges are moved, as strings of small weights; how far two of them stand apart says how deep the fold between them lies.
// So the cloth cannot stretch: it gives by opening its pleats, and closes them again. Two edges come no nearer to each other
// than the pressed pleat is wide, so they never change places and the pleats stay in order.
import { CURTAIN } from '../engine/rehearse.js';
import * as THREE from 'three';
import { SKIN, EDGE } from './ink.js';
import { CURL } from './body.js';

const TAU = Math.PI * 2, { sqrt, max, min, abs, sin, cos, hypot, floor, exp } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (...a) => new THREE.Quaternion(...a);
// the four shares of a smooth curve through points, at f between the second and the third
const curve = (f) => [-0.5 * f + f * f - 0.5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, 0.5 * f + 2 * f * f - 1.5 * f ** 3, -0.5 * f * f + 0.5 * f ** 3];

// a ring as bodies are, a little squarer than an ellipse (loftOf of body.js), from the wearer's left over the front
const oval = (a, c, t, e = 2.25) => { const x = cos(t), z = sin(t); return [a * Math.sign(x) * abs(x) ** (2 / e), c * Math.sign(z) * abs(z) ** (2 / e)]; };
// points round it at even distances along its edge
function even(n, a, c) {
  const M = 1440, P = Array.from({ length: M + 1 }, (_, i) => oval(a, c, TAU * i / M)), at = [0]; for (let i = 1; i <= M; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = at[M], ring = []; let j = 0; for (let i = 0; i < n; i++) { const w = L * i / n; while (at[j + 1] < w) j++; const f = (w - at[j]) / (at[j + 1] - at[j]); ring.push([mix(P[j][0], P[j + 1][0], f), mix(P[j][1], P[j + 1][1], f)]); } return { ring, round: L };
}

// ---------------------------------------------------------------- the cloth: strings of weights, moved by weight, air and the body under them
export class Pleats {
  // waist, hip, hem   [height, half width, half depth] in the wearer's own metres, standing straight, feet at 0. waist: the lower edge of the band
  // root   the height the hips turn about      n   pleats      cloth   metres of cloth in one of them
  // legs   how thick a leg is: [at the hip, above the knee, under it, at the ankle]      arms   the same: [at the elbow, above the wrist, the hand, its finger-tips]      seat   [[height, half width, half depth], ...] of the body under the skirt, from below
  // bell   how firmly a pleat keeps the slant it was pressed into      stiff   of the folds      air   how much of the wind it takes      skin   the room between leg and cloth
  // lift   how far it may fly up in front and behind, in degrees      flat   no fold stands off the leg deeper than this: the cloth is pressed flat there
  constructor({ waist, hip, hem, root, n = 24, cloth = 0.086, rows = [0, 0.09, 0.24, 0.40, 0.56, 0.71, 0.86, 1], legs = [0.076, 0.050, 0.050, 0.040], arms = [0.034, 0.026, 0.028, 0.018], seat = [], air = 1, stiff = 1, bell = 600, skin = 0.008, lift = [52, 40], flat = 0.013 }) {
    const m = rows.length, N = n * m, row = () => new Float64Array(m), all = (k = 3) => new Float64Array(N * k); Object.assign(this, { n, m, rows, cloth, legs, arms, seat, root, air, stiff, bell, skin, flat, top: waist[0] - root });
    // home: at rest; want: that, taken along by the hips; x, was, v: where it is, was, how fast; nor: which way it faces; deep: how far in the fold behind an edge is seen to go; room: what is left for it between cloth and body (it follows slowly: at once, and the two would push each other to and fro)
    this.home = all(); this.want = all(); this.x = all(); this.was = all(); this.v = all(); this.nor = all(); this.deep = all(1); this.room = all(1);
    // down: from one row to the next; gap, shut: between two edges at rest and pressed flat; wide, back: the strip that is seen, the one folded under it
    this.down = row(); this.gap = row(); this.shut = row(); this.wide = row(); this.back = row();
    const [y0, a0, c0] = waist, [y1, a1, c1] = hip, [y2, a2, c2] = hem, vh = (y0 - y1) / (y0 - y2);
    rows.forEach((v, j) => { const k = v < vh ? sin(v / vh * Math.PI / 2) : 1, t = max(0, (v - vh) / (1 - vh)), a = v < vh ? mix(a0, a1, k) : mix(a1, a2, t), c = v < vh ? mix(c0, c1, k) : mix(c1, c2, t), E = even(n, a, c), g = E.round / n, s = g * mix(0.985, 0.90, S(0.25, 1, v));
      E.ring.forEach(([x, z], i) => this.home.set([x, mix(y0, y2, v) - root, z], (i * m + j) * 3)); this.gap[j] = g; this.shut[j] = s; this.wide[j] = (cloth + s) / 2; this.back[j] = (cloth - s) / 2; });
    for (let j = 1; j < m; j++) { let l = 0; for (let i = 0; i < n; i++) l += this.far(this.home, i * m + j, i * m + j - 1); this.down[j] = l / n; }
    // hang: how far below its third row a pleat stays by itself (a share of its length): in front it may be flung up nearly level, at the sides less, behind least
    this.hang = new Float64Array(n); for (let i = 0; i < n; i++) { const x = this.home[(i * m + 1) * 3] / (a1 * a1), z = this.home[(i * m + 1) * 3 + 2] / (c1 * c1); this.hang[i] = cos(mix(lift[1], lift[0], (1 + z / hypot(x, z)) / 2) * Math.PI / 180); }
    this.low = new Float64Array(m); this.high = new Float64Array(m); const J = () => new Float64Array(36); this.held = false; this.now = J(); this.before = J(); this.mid = J(); this.o = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.o0 = [0, 0, 0]; this.q0 = [0, 0, 0, 1]; this.o1 = [0, 0, 0]; this.q1 = [0, 0, 0, 1]; this.hung = false;
  }
  far(A, i, k) { i *= 3; k *= 3; return hypot(A[i] - A[k], A[i + 1] - A[k + 1], A[i + 2] - A[k + 2]); }
  read(pose) { pose.o.toArray(this.o); pose.q.toArray(this.q); this.held = !!pose.arms; [...pose.legs, ...(pose.arms || [])].forEach((L, k) => L.forEach((p, i) => p.toArray(this.now, (k * 3 + i) * 3))); }
  // a point of the resting shape, when that is carried to o and turned by q
  lay(i, o, q, out) { const h = this.home, k = i * 3, x = h[k], y = h[k + 1], z = h[k + 2], a = q[0], b = q[1], c = q[2], w = q[3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); out[k] = o[0] + x + w * tx + b * tz - c * ty; out[k + 1] = o[1] + y + w * ty + c * tx - a * tz; out[k + 2] = o[2] + z + w * tz + a * ty - b * tx; }
  // the bell it was pressed into goes with the hips, but when they tip only half as far: it hangs from them
  bellAt() { const l = hypot(this.q[1], this.q[3]) || 1, turn = Q(0, this.q[1] / l, 0, this.q[3] / l), q = Q(...this.q), half = Q().slerp(q.clone().multiply(turn.clone().invert()), 0.5).multiply(turn), c = V(0, this.top, 0).applyQuaternion(q).add(V(...this.o)).sub(V(0, this.top, 0).applyQuaternion(half)).toArray(), h = half.toArray(); for (let i = 0; i < this.n * this.m; i++) this.lay(i, c, h, this.want); }
  // hung up anew over legs that hang straight down; then they go to where they are (all at once, they would throw it up), the hands come to it from outside, and it is left alone until it is quiet
  rest(pose, { quiet = 60, wind = null, time = 0 } = {}) {
    this.read(pose); const { now } = this, J = now.slice(), down = V(0, -1, 0).applyQuaternion(Q(...this.q)).toArray(), legs = (t) => { for (const s of [0, 9]) for (const j of [0, 3]) { const a = s + j, d = [0, 1, 2].map(i => J[a + 3 + i] - J[a + i]), l = hypot(...d), e = d.map((v, i) => mix(down[i], v / l, t)), w = l / (hypot(...e) || 1); for (let i = 0; i < 3; i++) now[a + 3 + i] = now[a + i] + e[i] * w; } if (this.held) for (const a of [18, 27]) { const x = J[a + 3] - this.o[0], z = J[a + 5] - this.o[2], w = 0.25 * (1 - t) / hypot(x, z); for (const k of [a, a + 3, a + 6]) { now[k] = J[k] + x * w; now[k + 2] = J[k + 2] + z * w; } } };
    for (let i = 0; i < this.n * this.m; i++) this.lay(i, this.o, this.q, this.x); this.was.set(this.x); this.v.fill(0); this.room.fill(this.skin + 0.006); legs(0); this.keep(); this.hung = true; for (let k = 1; k <= quiet; k++) { legs(S(0, max(10, quiet / 2), k)); this.go(1 / 60, wind, time, { damp: 6, rate: 120 }); } now.set(J); return this; }
  keep() { this.before.set(this.now); for (let i = 0; i < 3; i++) this.o0[i] = this.o[i]; for (let i = 0; i < 4; i++) this.q0[i] = this.q[i]; }

  // the wearer has turned round on the spot by this much (radians, to the left): the cloth has not, not yet
  spun(a) { const c = cos(a), s = sin(a), go = (A) => { for (let k = 0; k < A.length; k += 3) { const x = A[k], z = A[k + 2]; A[k] = x * c - z * s; A[k + 2] = x * s + z * c; } }; for (const A of [this.x, this.v, this.before, this.o0]) go(A); Q(0, sin(-a / 2), 0, cos(a / 2)).multiply(Q(...this.q0)).toArray(this.q0); }
  // spin: how far the wearer has turned in this step; rate: small steps a second (half as many will do while nobody looks)
  step(pose, dt, wind = null, time = 0, { spin = 0, damp = 1.1, rate = 240 } = {}) {
    if (!this.hung) return this.rest(pose, { wind, time }); if (CURTAIN.down) { this.read(pose); this.keep(); return this; }      // (rehearsed: nobody sees how it swings)
    if (spin) this.spun(spin); this.read(pose); return this.go(dt, wind, time, { damp, rate });
  }
  go(dt, wind, time, { damp, rate }) {
    const { n, m, x, was, v, nor, now, before, mid, want, air, bell, o1: o, q1: q, o0, q0, q: q2, o: o2 } = this, parts = max(1, Math.round(dt * rate)), h = dt / parts, slow = exp(-damp * h), along = 1 - exp(-h * 20), wx = wind ? wind.x : 0, wy = wind ? wind.y : 0, wz = wind ? wind.z : 0, s = q0[0] * q2[0] + q0[1] * q2[1] + q0[2] * q2[2] + q0[3] * q2[3] < 0 ? -1 : 1; this.faces(); this.bellAt(); { const { deep, room } = this, more = 1 - exp(-dt * 24), less = 1 - exp(-dt * 6); for (let i = 0; i < room.length; i++) { const d = this.skin + deep[i] - room[i]; room[i] += d * (d > 0 ? more : less); } }
    for (let p = 1; p <= parts; p++) {
      const t = p / parts; let l = 0; for (let i = 0; i < 3; i++) o[i] = mix(o0[i], o2[i], t); for (let i = 0; i < 4; i++) { q[i] = mix(q0[i], q2[i] * s, t); l += q[i] * q[i]; } l = 1 / sqrt(l); for (let i = 0; i < 4; i++) q[i] *= l; for (let i = 0; i < mid.length; i++) mid[i] = mix(before[i], now[i], t);
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, k = a * 3; was[k] = x[k]; was[k + 1] = x[k + 1]; was[k + 2] = x[k + 2]; if (j < 2) { this.lay(a, o, q, x); continue; }
        // the air: what comes at the cloth from outside presses it in; behind the body it is stiller
        const nx = nor[k], ny = nor[k + 1], nz = nor[k + 2], g = 0.75 + 0.35 * sin(time * 5.1 + i * 0.9 + j * 0.5) + 0.2 * sin(time * 11.7 + i * 2.3), un = (wx * g - v[k]) * nx + (wy * g - v[k + 1]) * ny + (wz * g - v[k + 2]) * nz, f = clamp(air * un * abs(un) * (un > 0 ? 0.45 : 1), -60, 60) + 1.2 * air * un;
        // and every piece of a pleat turns back to the slant it was pressed into, seen from the piece above it
        v[k] = (v[k] + h * (f * nx + bell * (x[k - 3] - x[k] + want[k] - want[k - 3]))) * slow; v[k + 1] = (v[k + 1] + h * (f * ny - 9.81 + bell * (x[k - 2] - x[k + 1] + want[k + 1] - want[k - 2]))) * slow; v[k + 2] = (v[k + 2] + h * (f * nz + bell * (x[k - 1] - x[k + 2] + want[k + 2] - want[k - 1]))) * slow; x[k] += h * v[k]; x[k + 1] += h * v[k + 1]; x[k + 2] += h * v[k + 2]; }
      this.hold(h); this.out(mid, o, q); for (let i = 0; i < x.length; i++) v[i] = (x[i] - was[i]) / h;
      // neighbours take each other along: the cloth swings as one piece
      for (let i = 0; i < n; i++) { const c = i * m * 3, l = ((i + n - 1) % n) * m * 3, r = ((i + 1) % n) * m * 3; for (let j = 2; j < m; j++) for (let e = j * 3; e < j * 3 + 3; e++) v[c + e] += ((v[l + e] + v[r + e] + v[c + e - 3] + v[c + e + (j < m - 1 ? 3 : 0)]) / 4 - v[c + e]) * along; }
    }
    this.keep(); return this;
  }
  // two weights are to be `want` apart: k of the way there; ga, gb: how freely each of them moves
  pull(a, b, want, k, ga, gb) { const x = this.x; a *= 3; b *= 3; const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = (l - want) / l * k / (ga + gb); x[a] += dx * f * ga; x[a + 1] += dy * f * ga; x[a + 2] += dz * f * ga; x[b] -= dx * f * gb; x[b + 1] -= dy * f * gb; x[b + 2] -= dz * f * gb; }
  hold(h) {
    const { n, m, x, down, gap, shut, stiff } = this, open = this.cloth * 0.96, press = 1 - exp(-h * 25 * stiff), bend = 1 - exp(-h * 160 * stiff), shear = 1 - exp(-h * 60 * stiff), line = 1 - exp(-h * 100 * stiff), heavy = 1 - exp(-h * 60);
    for (let i = 0; i < n; i++) { const c = i * m, e = ((i + 1) % n) * m, r = ((i + 2) % n) * m;
      for (let j = 2; j < m; j++) { const a = c + j, b = e + j, d = this.far(x, a, b), g = j > 2 ? 1 : 0;
        // a pleat opens as far as its cloth goes, shuts until it lies flat, and in between it wants to lie as it was pressed
        if (d > open) this.pull(a, b, open, 1, 1, 1); else if (d < shut[j]) this.pull(a, b, shut[j], 1, 1, 1); else this.pull(a, b, gap[j], press, 1, 1);
        // it does not lean over to the side (from corner to corner it is as far one way as the other), and round the ring there are no sharp corners
        const w = (this.far(x, c + j - 1, b) + this.far(x, e + j - 1, a)) / 2; this.pull(c + j - 1, b, w, shear, g, 1); this.pull(e + j - 1, a, w, shear, g, 1);
        if (this.far(x, a, r + j) < gap[j] * 1.72) this.pull(a, r + j, gap[j] * 1.72, bend, 1, 1);
        // a pressed fold is stiff along its length: it does not fold up
        const L = (down[j] + down[j - 1]) * 0.995; if (this.far(x, a, a - 2) < L) this.pull(a - 2, a, L, bend * 0.6, j > 3 ? 1 : 0, 1); } }
    // (no pleat gives more cloth than it has: once more, the other way round)
    for (let i = n - 1; i >= 0; i--) for (let j = 4; j < m; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; if (this.far(x, a, b) > open) this.pull(a, b, open, 1, 1, 1); }
    // and it hangs straight: a bend in it spreads out up and down
    for (let i = 0; i < n; i++) for (let j = 3; j < m - 1; j++) { const k = (i * m + j) * 3; for (let e = k; e < k + 3; e++) { const d = ((x[e - 3] + x[e + 3]) / 2 - x[e]) * line / 2; x[e] += d; x[e - 3] -= d / 2; x[e + 3] -= d / 2; } }
    // it never turns over; then from the waist down, once more each: the length of a pleat does not change
    for (let i = 0; i < n; i++) { const y = x[(i * m + 2) * 3 + 1]; let l = 0; for (let j = 3; j < m; j++) { l += down[j]; const k = (i * m + j) * 3 + 1, d = x[k] - y + l * this.hang[i]; if (d > 0) x[k] -= d * heavy; } for (let j = 2; j < m; j++) this.pull(i * m + j - 1, i * m + j, down[j], 1, j > 2 ? 0.35 : 0, 1); }
  }
  // out of the body: the seat is a stack of ellipses, a leg two round bars that taper. The fold behind an edge needs its room as well
  out(J, o, q) {
    const { n, m, x, was, nor, skin, seat: T, root } = this, [a, b, c, w] = q, top = T.length ? T[T.length - 1][0] : 0;
    if (T.length) for (let i = 0; i < n; i++) for (let j = 2; j < m; j++) { const k = (i * m + j) * 3, room = this.room[i * m + j], px = x[k] - o[0], py = x[k + 1] - o[1], pz = x[k + 2] - o[2], tx = 2 * (c * py - b * pz), ty = 2 * (a * pz - c * px), tz = 2 * (b * px - a * py), lx = px + w * tx + c * ty - b * tz, ly = py + w * ty + a * tz - c * tx + root, lz = pz + w * tz + b * tx - a * ty;
      if (ly <= T[0][0] || ly >= top) continue; let r = 0; while (T[r + 1][0] < ly) r++; const f = (ly - T[r][0]) / (T[r + 1][0] - T[r][0]), X = lx / (mix(T[r][1], T[r + 1][1], f) + room), Z = lz / (mix(T[r][2], T[r + 1][2], f) + room), rr = X * X + Z * Z; if (rr > 1.09 || rr < 1e-9) continue; const d = sqrt(rr) * (1 - 0.151 * X * X * Z * Z / (rr * rr)); if (d < 1) { const e = 1 / d - 1, gx = lx * e, gz = lz * e, ux = 2 * b * gz, uy = 2 * (c * gx - a * gz), uz = -2 * b * gx; x[k] += gx + w * ux + b * uz - c * uy; x[k + 1] += w * uy + c * ux - a * uz; x[k + 2] += gz + w * uz + a * uy - b * ux; } }
    // A leg meets the cloth between two edges, not only the edges: otherwise it would part them and step through. The nearest
    // places of bar and cloth are found, and the cloth is pushed off to where it belongs: a thigh is always inside the skirt, a
    // hand and a forearm always outside. (They come first: a hand presses the cloth onto the leg, not into it)
    const { low, high } = this; for (let j = 2; j < m; j++) { let a = 1e9, b = -1e9; for (let k = j * 3 + 1; k < x.length; k += m * 3) { const y = x[k]; if (y < a) a = y; if (y > b) b = y; } low[j] = a; high[j] = b; }
    for (let t = this.held ? 0 : 4; t < 8; t++) { const s = (t + 4) % 8, arm = s > 3, side = arm ? -1 : s & 1 ? 0 : 1, R = arm ? this.arms : this.legs, A = ((s >> 1) * 3 + (s & 1)) * 3, Ax = J[A], Ay = J[A + 1], Az = J[A + 2], bx = J[A + 3] - Ax, by = J[A + 4] - Ay, bz = J[A + 5] - Az, bb = bx * bx + by * by + bz * bz, r0 = R[(s & 1) * 2], r1 = R[(s & 1) * 2 + 1], big = max(r0, r1) + skin, y0 = min(Ay, Ay + by) - big - 0.05, y1 = max(Ay, Ay + by) + big + 0.05;      // (only the rows of cloth that are as high up as it is)
      for (let j = 2; j < m; j++) if (high[j] > y0 && low[j] < y1) for (let i = 0; i < n; i++) { const e = i * m + j, k = e * 3, l = (((i + 1) % n) * m + j) * 3, dx = x[l] - x[k], dy = x[l + 1] - x[k + 1], dz = x[l + 2] - x[k + 2], dd = dx * dx + dy * dy + dz * dz, room = arm ? 0.003 : this.room[e], hx = x[k] - Ax, hy = x[k + 1] - Ay, hz = x[k + 2] - Az, mx = hx + dx / 2, my = hy + dy / 2, mz = hz + dz / 2, tm = clamp((mx * bx + my * by + mz * bz) / bb), ex = mx - bx * tm, ey = my - by * tm, ez = mz - bz * tm, reach = big + room + sqrt(dd) / 2; if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
        const f = bx * hx + by * hy + bz * hz, g = dx * hx + dy * hy + dz * hz, y = dx * bx + dy * by + dz * bz, den = dd * bb - y * y; let u = den > 1e-12 ? clamp((y * f - g * bb) / den) : 0.5, t = (y * u + f) / bb; if (t < 0 || t > 1) { t = clamp(t); u = clamp((y * t - g) / (dd || 1e-12)); }
        let cx = hx + dx * u - bx * t, cy = hy + dy * u - by * t, cz = hz + dz * u - bz * t; const r = mix(r0, r1, t) + room, d = sqrt(cx * cx + cy * cy + cz * cz); let away = d;
        if (side) { const nx = side * mix(nor[k], nor[l], u), ny = side * mix(nor[k + 1], nor[l + 1], u), nz = side * mix(nor[k + 2], nor[l + 2], u), v = cx * nx + cy * ny + cz * nz, low = 0.35 * r; if (d >= r) continue; if (v < low) { const px = cx, py = cy, pz = cz; cx += nx * (low - v); cy += ny * (low - v); cz += nz * (low - v); const q = 1 / (sqrt(cx * cx + cy * cy + cz * cz) || 1e-9); cx *= q; cy *= q; cz *= q; away = px * cx + py * cy + pz * cz; } else { cx /= d; cy /= d; cz /= d; } } else { if (d >= r || d < 1e-6) continue; cx /= d; cy /= d; cz /= d; }
        const p = (r - away) / ((1 - u) * (1 - u) + u * u), pa = p * (1 - u), pb = p * u; x[k] += cx * pa; x[k + 1] += cy * pa; x[k + 2] += cz * pa; x[l] += cx * pb; x[l + 1] += cy * pb; x[l + 2] += cz * pb;
        // (and it does not slide freely over the leg)
        const ra = 0.10 * (1 - u), rb = 0.10 * u; for (let q = 0; q < 3; q++) { x[k + q] -= (x[k + q] - was[k + q]) * ra; x[l + q] -= (x[l + q] - was[l + q]) * rb; } } }
  }
  // which way the cloth faces at every weight, and how deep the fold behind it is
  faces() {
    const { n, m, x, nor } = this; for (let i = 0; i < n; i++) { const l = ((i + n - 1) % n) * m, r = ((i + 1) % n) * m, c = i * m; for (let j = 0; j < m; j++) { const a = (l + j) * 3, b = (r + j) * 3, u = (c + max(0, j - 1)) * 3, d = (c + min(m - 1, j + 1)) * 3, k = (c + j) * 3, ax = x[b] - x[a], ay = x[b + 1] - x[a + 1], az = x[b + 2] - x[a + 2], bx = x[d] - x[u], by = x[d + 1] - x[u + 1], bz = x[d + 2] - x[u + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, w = 1 / (hypot(nx, ny, nz) || 1); nor[k] = nx * w; nor[k + 1] = ny * w; nor[k + 2] = nz * w;
      const g = this.far(x, c + j, r + j), B = this.back[j], t = (B * B - this.wide[j] ** 2 + g * g) / (2 * g), h = sqrt(max(0, B * B - t * t)); this.deep[c + j] = min(this.flat, t < 0 ? h / (1 - t / g) : h); } }
  }
}

// ---------------------------------------------------------------- the same cloth as something to look at
// Only what can be seen of a pleat is drawn, one skin all the way round: where it is tucked under the pleat before it, it ends
// just behind that one's edge. (Three layers of cloth a few millimetres apart would show through each other.)
// Across a pleat there are seven corners: the inner edge of its fold, the end of the shadow the pleat before it throws on it
// (twice: the shadow has a hard edge), the middle, the outer edge; then the outer and the inner edge of the strip folded back.
const ACROSS = 7, DARK = [1, 1, 0, 0, 0, 1, 1], LINES = 5;
export class Sheet {
  constructor(s, { down = 14, band = 0.030, thick = 0.004, round = 40 } = {}) {
    const { n, m } = s, R = down + 1; Object.assign(this, { s, R, band, thick, round });
    this.at = Array.from({ length: R }, (_, r) => { const t = r / down * (m - 1), j = min(m - 2, floor(t)); return { j, f: t - j, w: curve(t - j), v: mix(s.rows[j], s.rows[j + 1], t - j) }; });
    this.x = new Float64Array(n * R * 3); this.u = new Float64Array(n * R * 3); this.fold = new Float64Array(n * R * 4);
    // the cloth and the band; then the lines: a shell round the outside, a fin across the edge of every pleat (the outline where
    // the pleats turn away from you), a line along every fold, one along the hem
    const A = n * R * ACROSS, B = (round + 1) * 5, C = n * R * LINES, D = n * 6, tri = this.tri = [], ink = this.ink = [];
    this.cloth = A; this.count = A + B; this.lines = C; this.count2 = C + D + B; this.pos = new Float32Array(this.count * 3); this.nor = new Float32Array(this.count * 3); this.pos2 = new Float32Array(this.count2 * 3); this.nor2 = new Float32Array(this.count2 * 3); this.dark = new Uint8Array(this.count);
    for (let i = 0; i < n; i++) for (let r = 0; r < R; r++) { const a = (i * R + r) * ACROSS, c = (i * R + r) * LINES; DARK.forEach((d, k) => { this.dark[a + k] = d; }); if (r === R - 1) continue;
      for (const [p, q] of [[0, 1], [2, 3], [3, 4], [5, 6]]) tri.push(a + p, a + q, a + p + ACROSS, a + q, a + q + ACROSS, a + p + ACROSS); for (const [p, q] of [[0, 1], [1, 2], [2, 3], [4, 3]]) ink.push(c + p, c + q, c + p + LINES, c + q, c + q + LINES, c + p + LINES); }
    for (let i = 0; i < n; i++) for (const k of [0, 2]) { const c = C + i * 6 + k; ink.push(c, c + 2, c + 1, c + 1, c + 2, c + 3, c, c + 1, c + 2, c + 1, c + 3, c + 2); }
    for (let i = 0; i < round; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; for (const [T, o] of [[tri, A], [ink, C + D]]) T.push(o + a, o + a + 1, o + a + 5, o + a + 5, o + a + 1, o + a + 6); }
  }
  // round the ring, at a place between two edges, so far under the surface: smooth through the edges
  put(r, tau, under, P, N, k) { const { n } = this.s, R = this.R, X = this.x, U = this.u, i = floor(tau), f = tau - i, f2 = f * f, f3 = f2 * f, a = -0.5 * f + f2 - 0.5 * f3, b = 1 - 2.5 * f2 + 1.5 * f3, c = 0.5 * f + 2 * f2 - 1.5 * f3, d = 0.5 * (f3 - f2), i0 = ((i % n) + n) % n, B = (i0 * R + r) * 3, A = (((i0 + n - 1) % n) * R + r) * 3, C = (((i0 + 1) % n) * R + r) * 3, D = (((i0 + 2) % n) * R + r) * 3; let nx = mix(U[B], U[C], f), ny = mix(U[B + 1], U[C + 1], f), nz = mix(U[B + 2], U[C + 2], f); const l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l; P[k] = X[A] * a + X[B] * b + X[C] * c + X[D] * d - nx * under; P[k + 1] = X[A + 1] * a + X[B + 1] * b + X[C + 1] * c + X[D + 1] * d - ny * under; P[k + 2] = X[A + 2] * a + X[B + 2] * b + X[C + 2] * c + X[D + 2] * d - nz * under; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; }
  write() {
    const { s, R, x, u, fold: F, pos, nor, pos2, nor2, at } = this, { n, m, x: X, nor: U, back, wide } = s; s.faces();
    for (let i = 0; i < n; i++) for (let r = 0; r < R; r++) { const { j, w, f } = at[r], c = i * m, k = (i * R + r) * 3, a = (c + max(0, j - 1)) * 3, b = (c + j) * 3, d = b + 3, e = (c + min(m - 1, j + 2)) * 3; for (let q = 0; q < 3; q++) { x[k + q] = X[a + q] * w[0] + X[b + q] * w[1] + X[d + q] * w[2] + X[e + q] * w[3]; u[k + q] = mix(U[b + q], U[d + q], f); } }
    // the inner edge of every fold, as far as it is seen: [round the ring, how deep, how broad the shadow is there (a share of the strip)]
    for (let r = 0; r < R; r++) { const { j, f, v } = at[r], B = mix(back[j], back[j + 1], f), W = mix(wide[j], wide[j + 1], f); for (let i = 0; i < n; i++) { const o = (i * R + r) * 4, k = (i * R + r) * 3, l = (((i + 1) % n) * R + r) * 3, p = (((i + n - 1) % n) * R + r) * 3, g = hypot(x[l] - x[k], x[l + 1] - x[k + 1], x[l + 2] - x[k + 2]) || 1e-6, g0 = hypot(x[p] - x[k], x[p + 1] - x[k + 1], x[p + 2] - x[k + 2]) || 1e-6, t = clamp((B * B - W * W + g * g) / (2 * g), -B, B), h = sqrt(max(0, B * B - t * t)), q = t < 0 ? t / g0 : t / g;
      F[o] = i + (q < 0 ? max(q, -0.06) : q); F[o + 1] = max(mix(0.0022, 0.0045, v), min(s.flat, q < 0 ? h / (1 - q) : h)); F[o + 2] = clamp(0.9 * h / W + 0.05, 0.10, 0.62); } }
    for (let i = 0; i < n; i++) for (let r = 0; r < R; r++) {
      const o4 = (i * R + r) * 4, tq = F[o4], h = F[o4 + 1], a = F[o4 + 2], o = (i * R + r) * ACROSS * 3, z = o + 12, v = at[r].v;
      this.put(r, tq, h, pos, nor, o); this.put(r, mix(tq, i + 1, a), h * (1 - a), pos, nor, o + 3); for (let k = 0; k < 3; k++) { pos[o + 6 + k] = pos[o + 3 + k]; nor[o + 6 + k] = nor[o + 3 + k]; } this.put(r, mix(tq, i + 1, (a + 1) / 2), h * (1 - a) / 2, pos, nor, o + 9); this.put(r, i + 1, 0, pos, nor, z); this.put(r, i, 0, pos, nor, o + 15); this.put(r, tq, h, pos, nor, o + 18);
      // the lines are kept apart from the light: first where they are and which way they grow (as wide as the picture needs them, EDGE), then the cloth's own slant
      const c = (i * R + r) * LINES * 3, tx = pos[z] - pos[o + 9], ty = pos[z + 1] - pos[o + 10], tz = pos[z + 2] - pos[o + 11], L = 1 / (hypot(tx, ty, tz) || 1), e = z, thin = mix(0.45, 1.05, S(0, 0.6, v));
      for (let k = 0; k < 3; k++) { const T = k === 0 ? tx : k === 1 ? ty : tz, N = nor[e + k]; pos2[c + k] = pos[o + 6 + k]; nor2[c + k] = 0; pos2[c + 3 + k] = pos[o + 9 + k]; nor2[c + 3 + k] = nor[o + 9 + k] * 0.7; pos2[c + 6 + k] = pos2[c + 9 + k] = pos2[c + 12 + k] = pos[z + k]; nor2[c + 6 + k] = N; nor2[c + 9 + k] = 0; nor2[c + 12 + k] = -T * L * thin + N * 0.45; }
      const lean = min(0.6, h * L / 2) * 0.9 * L; for (let q = o; q <= z; q += 3) { const nx = nor[q] - tx * lean, ny = nor[q + 1] - ty * lean, nz = nor[q + 2] - tz * lean, w = 1 / hypot(nx, ny, nz); nor[q] = nx * w; nor[q + 1] = ny * w; nor[q + 2] = nz * w; }
      if (r === R - 1) { const d = (this.lines + i * 6) * 3, y = o - ACROSS * 3; [6, 9, 12].forEach((q, g) => { const dx = pos[o + q] - pos[y + q], dy = pos[o + q + 1] - pos[y + q + 1], dz = pos[o + q + 2] - pos[y + q + 2], w = 0.95 / (hypot(dx, dy, dz) || 1), a = d + g * 6; for (let k = 0; k < 3; k++) { pos2[a + k] = pos2[a + 3 + k] = pos[o + q + k]; nor2[a + k] = 0; } nor2[a + 3] = dx * w; nor2[a + 4] = dy * w; nor2[a + 5] = dz * w; }); } }
    this.belt(); return this;
  }
  // the band goes with the hips: over the first bit of the pleats, up, and a little in at the top
  belt() {
    const { s, round: M, band, thick } = this, { home, m, n, o, q } = s, O = V(...o), T = Q(...q), y0 = s.top; let a = 0, c = 0; for (let i = 0; i < n; i++) { a = max(a, home[i * m * 3]); c = max(c, home[i * m * 3 + 2]); }
    const rows = [[-0.004, thick * 0.4, 0, -0.5], [-0.004, thick, 1, -0.4], [band * 0.5, thick * 1.15, 1, 0], [band, thick, 1, 0.4], [band, thick * -0.2, 0.2, 1]], A = this.cloth * 3, B = (this.count2 - (M + 1) * 5) * 3, p = V(), w = V();
    for (let i = 0; i <= M; i++) { const t = TAU * i / M; rows.forEach(([y, out, flat, up], k) => { const e = (i * 5 + k) * 3, [x, z] = oval(a + out, c + out, t); p.set(x, y0 + y, z).applyQuaternion(T).add(O).toArray(this.pos, A + e); p.toArray(this.pos2, B + e); w.set(x / (a * a), 0, z / (c * c)).normalize().multiplyScalar(max(0.05, flat)); w.y = up; w.normalize().applyQuaternion(T).toArray(this.nor, A + e); w.set(x / (a * a), 0, z / (c * c)).normalize(); w.y = up; w.normalize().applyQuaternion(T).toArray(this.nor2, B + e); }); }
  }
}

// ---------------------------------------------------------------- on somebody
const pair = (c) => (Array.isArray(c) ? c : [c, c]).map(q => new THREE.Color(q));
// [in the shade, in the light] of the cloth, of its folds and of the band
function dyes({ col = [0x4a5470, 0x8590b4], belt = null }) { const c = pair(col), fold = [c[0].clone().multiplyScalar(0.58), c[0].clone().multiplyScalar(0.96)], b = belt ? pair(belt) : [c[0].clone().multiplyScalar(0.80), c[1].clone().multiplyScalar(0.84)]; return { c, fold, b, ink: c[0].clone().multiplyScalar(0.16).add(new THREE.Color(0.006, 0.006, 0.010)) }; }
function painted(sheet, look) { const C = new Float32Array(sheet.count * 3), L = new Float32Array(sheet.count * 3), d = dyes(look); for (let i = 0; i < sheet.count; i++) { const [a, b] = i >= sheet.cloth ? d.b : sheet.dark[i] ? d.fold : d.c; a.toArray(C, i * 3); b.toArray(L, i * 3); } return { C, L, ink: d.ink }; }

// one that moves: two shapes, the cloth and its lines, written anew for every picture. paint: another material for the cloth
export class Skirt {
  constructor(fit) {
    this.p = new Pleats(fit); const S_ = this.sheet = new Sheet(this.p, fit), { C, L, ink } = painted(S_, fit), live = (a) => { const q = new THREE.BufferAttribute(a, 3); q.setUsage(THREE.DynamicDrawUsage); return q; }, still = (a, n) => new THREE.BufferAttribute(a, n), shape = (P, N, I, C, L) => { const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', live(P)); g.setAttribute('normal', live(N)); g.setAttribute('color', still(C, 3)); if (L) g.setAttribute('aLit', still(L, 3)); g.setAttribute('aSway', still(new Float32Array(n * 2), 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V(0, fit.root, 0), 1.35); g.boundingBox = new THREE.Box3(V(-0.9, -0.1, -0.9), V(0.9, 2.1, 0.9)); return g; };
    const line = new Float32Array(S_.count2 * 3); for (let i = 0; i < S_.count2; i++) ink.toArray(line, i * 3);
    const a = new THREE.Mesh(shape(S_.pos, S_.nor, S_.tri, C, L), fit.paint || SKIN()), b = new THREE.Mesh(shape(S_.pos2, S_.nor2, S_.ink, line), EDGE()); a.name = 'skirt'; b.name = 'skirt lines'; a.castShadow = true; this.object = new THREE.Group(); this.object.name = 'skirt'; this.object.add(a, b); this.parts = [a, b];
  }
  rest(pose, o) { this.p.rest(pose, o); return this; }
  step(pose, dt, wind, time, o) { this.p.step(pose, dt, wind, time, o); return this; }
  show() { this.sheet.write(); for (const q of this.parts) { q.geometry.attributes.position.needsUpdate = true; q.geometry.attributes.normal.needsUpdate = true; } return this; }
}

// ---- into a drawing: the cloth is let down over the pose, or run through a round of them until it swings with it, and drawn as it is then
const SWUNG = new WeakMap(), limbs = (P) => P.legs.flatMap(([h, k, a]) => [h, k.clone().sub(h), a.clone().sub(k)]);
// a round of poses as one movement: t from 0 (the first) to their number
function between(poses, t) { const n = poses.length, i = floor(t), w = curve(t - i), P = [-1, 0, 1, 2].map(d => poses[((i + d) % n + n) % n]), L = P.map(limbs), sum = (f) => P.reduce((v, _, k) => v.addScaledVector(f(k), w[k]), V()), J = L[0].map((_, j) => { const v = sum(k => L[k][j]); return j % 3 ? v.setLength(L[1][j].length()) : v; }); return { o: sum(k => P[k].o), q: P[1].q.clone().slerp(P[2].q, t - i), arms: P[1].arms.map((a, j) => a.map((_, e) => sum(k => P[k].arms[j][e]))), legs: [0, 3].map(j => [J[j], J[j].clone().add(J[j + 1]), J[j].clone().add(J[j + 1]).add(J[j + 2])]) }; }
// round: the poses (bones() of body.js), at: which of them this drawing is, secs: how long one round takes, speed: metres a second against the air
// sway: metres the hem of the finished drawing still moves in the wind (the rest of it less, and each part a little after the one before it)
export function drape(b, K, fit, { round = null, at = 0, secs = 0.68, speed = 2.6, wind = K.wind, sway = 0 } = {}) {
  const p = new Pleats(fit), air = V(wind.x * 40, 0, wind.z * 40 - (round ? speed : 0));
  if (!round) p.rest(poseOf(K, true), { wind: air });
  else { let all = SWUNG.get(round); if (!all) { const poses = round.map(q => poseOf(q, true)), n = poses.length, N = Math.round(secs * 60); all = []; p.rest(poses[0], { quiet: 20, wind: air }); for (let i = 1; i <= N * 4; i++) { p.step(between(poses, i / N * n), 1 / 60, air, i / 60); const k = i / N * n - 3 * n, j = Math.round(k); if (j > 0 && abs(k - j) <= n / N * 0.501) all[j % n] = p.x.slice(); } SWUNG.set(round, all); } const q = poseOf(K); q.o.toArray(p.o); q.q.toArray(p.q); p.x.set(all[at]); }
  const S_ = new Sheet(p, { ...fit, down: fit.down || 11 }).write(), { C, L, ink } = painted(S_, fit), base = b.P.length / 3, { cloth, count, count2, tri } = S_, none = [0, 0, 0], O = new Float32Array(count * 3), high = p.o[1] + p.top, long = fit.waist[0] - fit.hem[0];
  // the outline of the visible strips and of the band grows from the cloth itself
  for (let i = 0; i < cloth; i++) { const k = i % ACROSS; if (k > 1 && k < 5) for (let q = 0; q < 3; q++) O[i * 3 + q] = S_.nor2[(floor(i / ACROSS) * LINES + 2) * 3 + q]; } for (let i = cloth * 3; i < count * 3; i++) O[i] = S_.nor2[(count2 - count) * 3 + i];
  const put = (P, N, k, c, l, o, e) => { b.P.push(P[k], P[k + 1], P[k + 2]); b.N.push(N[k], N[k + 1], N[k + 2]); b.C.push(...c); b.L.push(...l); b.O.push(...o); b.E.push(e.r, e.g, e.b); if (sway) { const v = clamp((high - P[k + 1]) / long); b.W.push(sway * v * v, 0.7 * cos(Math.atan2(P[k + 2] - p.o[2], P[k] - p.o[0]) - 0.7) - 1.3 * v); } else b.W.push(0, 0); if (b.X) b.X.push(0, 0, 0); if (b.belongs) b.belongs.push(b.onto); };
  for (let i = 0; i < count; i++) put(S_.pos, S_.nor, i * 3, C.subarray(i * 3, i * 3 + 3), L.subarray(i * 3, i * 3 + 3), O.subarray(i * 3, i * 3 + 3), ink);
  for (let i = 0; i < tri.length; i += 3) { const k = tri[i] % ACROSS, hidden = tri[i] < cloth && (k < 2 || k > 4); (hidden ? b.J : b.I).push(base + tri[i], base + tri[i + 1], base + tri[i + 2]); }
  // The lines along folds and hem have a breadth of their own, like all lines of a drawing: the game keeps of a corner's direction only where it points, not how long it is (pack.js).
  // And across every edge stands a fin, seen only where the pleat turns away: without it that side of the skirt would have no outline
  const { R, pos, nor2 } = S_, M = ACROSS * 3, dye = ink.toArray(), pen = (x, y, z, N, out = 1) => { put([x, y, z], N, 0, dye, dye, [N[0] * out, N[1] * out, N[2] * out], ink); return b.P.length / 3 - 1; };
  for (let i = 0; i < p.n; i++) { let was = null; for (let r = 0; r < R; r++) { const a = (i * R + r) * M, e = a + 12, c = ((i * R + r) * LINES + 2) * 3, N = [nor2[c], nor2[c + 1], nor2[c + 2]], [x, y, z] = [pos[e], pos[e + 1], pos[e + 2]], d = [x - pos[a + 9], y - pos[a + 10], z - pos[a + 11]], w = 0.0024 * mix(0.45, 1.05, S(0, 0.6, S_.at[r].v)) / (hypot(...d) || 1), t = [pen(x, y, z, N), pen(x, y, z, N, -1), pen(x - d[0] * w + N[0] * 0.001, y - d[1] * w + N[1] * 0.001, z - d[2] * w + N[2] * 0.001, N)];
      if (was) { b.J.push(was[2], was[0], t[2], was[0], t[0], t[2]); b.I.push(was[0], was[1], t[0], was[1], t[1], t[0]); } was = t;
      if (r === R - 1) { const h = [6, 9, 12].map(k => { const q = a + k, g = [0, 1, 2].map(j => pos[q + j] - pos[q - M + j]), l = 0.0023 / (hypot(...g) || 1); return [pen(pos[q], pos[q + 1], pos[q + 2], N), pen(pos[q] + g[0] * l, pos[q + 1] + g[1] * l, pos[q + 2] + g[2] * l, N)]; }); for (const k of [0, 1]) b.J.push(h[k][0], h[k + 1][0], h[k][1], h[k + 1][0], h[k + 1][1], h[k][1]); } } }
  return p;
}

// out of a body in a pose (bones() of body.js). arms: with what lies on the cloth and presses it in, [elbow, wrist, finger-tips] (a hand is flat: its bar lies a little to the back of it)
const armOf = (K, a) => { const [c0, c1] = CURL[a.k] || CURL.soft, c = c0 + c1 / 2, z = K.D.hand; return [a.el.clone(), a.wr.clone().addScaledVector(a.n, -0.008), a.wr.clone().addScaledVector(a.h, (0.080 + 0.055 * cos(c)) * z).addScaledVector(a.n, 0.05 * sin(c) * z - 0.008)]; };
export const poseOf = (K, arms = false) => ({ o: V(0, K.D.pel, 0).applyMatrix4(K.pel), q: Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(K.pel)), legs: [K.legL, K.legR].map(l => [l.hip.clone(), l.kn.clone(), l.an.clone()]), arms: arms ? [armOf(K, K.armL), armOf(K, K.armR)] : null });
// An arm [elbow, wrist, finger-tips] that hangs against the hips or the thighs of a pose moves out until the cloth has room under it. Says whether it had to
export function yields({ o, q, legs }, arm, { root, seat: T, legs: R, arms: A = [0.034, 0.026, 0.028, 0.018] }, room = 0.022) {
  const last = T.length - 1, [e, w, h] = arm; let moved = false;
  const hips = (p) => { S1.copy(p).sub(o).applyQuaternion(S4.copy(q).invert()); S1.y += root; if (S1.y < T[0][0] || S1.y > T[last][0]) return 1; let r = 0; while (T[r + 1][0] < S1.y) r++; const f = (S1.y - T[r][0]) / (T[r + 1][0] - T[r][0]), k = hypot(S1.x / mix(T[r][1], T[r + 1][1], f), S1.z / mix(T[r][2], T[r + 1][2], f)); return (1 - 1 / k) * hypot(S1.x, S1.z); };
  const thigh = (p, [hip, kn]) => { S2.copy(kn).sub(hip); const t = clamp(S3.copy(p).sub(hip).dot(S2) / S2.lengthSq()); return S3.addScaledVector(S2, -t).length() - mix(R[0], R[1], t); };
  for (let i = 0; i < 24; i++) { let short = 0; for (let j = 1; j < 7; j++) { if (j < 5) S0.copy(e).lerp(w, j / 4); else S0.copy(w).lerp(h, (j - 4) / 2); const r = j < 4 ? mix(A[0], A[1], j / 4) : j === 4 ? A[2] : j === 5 ? (A[2] + A[3]) / 2 : A[3]; short = max(short, room + r - min(hips(S0), thigh(S0, legs[0]), thigh(S0, legs[1]))); } if (short <= 0.0005) break;
    S0.set(w.x - o.x, 0, w.z - o.z).normalize().multiplyScalar(min(short, 0.006)); w.add(S0); h.add(S0); e.addScaledVector(S0, 0.4); moved = true; }
  return moved;
}
const S0 = V(), S1 = V(), S2 = V(), S3 = V(), S4 = Q();
// the same for a body that is being drawn (bones() of body.js): to be called before skirt and arms are drawn
export function makeWay(K, fit, room) {
  const P = poseOf(K, true); [K.armL, K.armR].forEach((a, i) => { const A = P.arms[i], w = A[1].clone(), e = A[0].clone(); if (!yields(P, A, fit, room)) return; a.wr.add(A[1].sub(w)); a.el.add(A[0].sub(e)); a.u.copy(a.el).sub(a.sh).normalize(); a.f.copy(a.wr).sub(a.el).normalize(); });
}
// measures for a body of body.js (MEASURES): len: how long it is below the band, flare: how much wider than the hips its hem is,
// waist, hips: [half width, half depth] of the body there, thigh: how thick its leg is (all of them bare, the skirt keeps its own distance)
export function fitted(D, { len = 0.40, flare = 0.085, band = 0.030, waist = [0.112, 0.088], hips = [0.146, 0.118], thigh = D.leg, ...o } = {}) {
  const top = D.waist - 0.004, [w, d] = waist, [a, c] = hips, y = D.hipY; return { root: D.pel, waist: [top, w + 0.007, d + 0.007], hip: [y - 0.012, a + 0.011, c + 0.011], hem: [top - len, a + flare, c + flare * 1.06], band, skin: 0.008 * max(1, len / 0.40), legs: [thigh * 1.235, thigh * 0.795, thigh * 0.765, thigh * 0.605],
    seat: [[y - 0.115, a * 0.62, c * 0.63], [y - 0.085, a * 0.92, c * 0.92], [y - 0.020, a, c * 0.99], [y + 0.040, a * 0.945, c * 0.93], [D.waist - 0.015, w - 0.004, d - 0.004]], ...o };
}
