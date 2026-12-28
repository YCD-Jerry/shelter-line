// People who go the same way as the line does, along the road it runs in (engine/road.js): in the strip between the stones of its way and the edge of the road, on either side of it. They go at a
// person's pace, so the line comes up with one after another and leaves him behind. Nobody crosses its way or hides the corner it comes to next, nobody walks into a lamp post or into another, and
// whoever is faster is let by.
//
//   const F = alongRoad(W, b0, b1, { edge: 2.9, H, others: [her] });      looks over the road from beat b0 to b1, as the place that is being furnished stands by now: ask for it last
//   F.add(person({ who: 'summerF', pose: 'jog' }), { at: 304, lead: 9, side: 1, from: 302, to: 336 })
//        at beat `at` he is `lead` beats of the way ahead of the line, on its right (side 1) or on its left (-1); he is there from beat `from` until `to`, or until the line has left him behind
//        pace: metres a second (4.2: somebody grown who runs);  out: how far from the stones he likes to be (1.3);  beside: who he goes with (added before him): on the same side as he
//        (where he would hide the line's way, or finds none, he goes on the other side, or half a beat before or after)
//        What comes back is he, or null where there is no way for him; `userData.where(beat)` is where he is then
//   edge    how far the road goes on beyond the stones (`out` of tarmac in chapter 3's vista.js)         H(x, z)   how high the ground is
//   others  whoever else goes there, each with a userData.where(beat) -> { x, z } or null (runs() in chapter 3's runner.js gives them one)
import { posAt, secAt, beatAtSec, yAt, TAPS } from '../engine/path.js';
import { sections, toXZ } from '../engine/road.js';
import { focusAt, heroPose, poseAt } from '../engine/camera.js';
import { groundAt } from './folklanes.js';
import { LIFE } from './size.js';

const { max, min, hypot, floor, round, sign, abs, atan2 } = Math;
// The strips beside the stones as one way, for whoever runs along them by himself (runs() in chapter 3's runner.js), called like midline() of land.js:  bank(beat, r)  r metres to the right of the
// road's middle, to its left if negative, as if the road went straight on and its stones reached EDGE metres to either side. From EDGE to EDGE + `out` lies the tarmac, wherever the road swings to
export const EDGE = 2;
export function roadside(b0, b1) {
  const S = sections(b0, b1), n = S.length, u0 = S[0].u, du = S[1].u - u0;
  return { bank: (b, r) => { const p = posAt(b), u = (p.x + p.z) * Math.SQRT1_2, i = max(0, min(n - 1.001, (u - u0) / du)), j = floor(i), k = r < 0 ? 'lo' : 'hi', [x, z] = toXZ(u, S[j][k] + (S[j + 1][k] - S[j][k]) * (i - j) + r - (r < 0 ? -EDGE : EDGE)); return { x, z }; } };
}

const E0 = -0.8, DE = 0.2, M = 24;                          // the lanes he may take: metres beyond the edge of the stones
const FAR = 4.2, NEAR = 2.6;                                // so many beats ahead of the line it no longer matters if he hides something; from so near on it matters most
const TALL = 3.2, HALF = 0.75;                              // how high and how (half as) wide he is for whoever looks past him
const PASS = 0.285;                                         // so much room (of his size) beside his middle is enough for him to get past a pole
const SOON = 1.3, BLIND = 0.2;                              // in the last SOON seconds before its tap a corner may be hidden for BLIND seconds and no longer

// both strips, every half metre along the road: where its edge is, which way is out, how far the road goes on, how near the next thing is
function strips(b0, b1, edge) {
  const S = sections(b0, b1), n = S.length;
  return [1, -1].map((side) => {
    const X = S.map(q => toXZ(q.u, side > 0 ? q.hi : q.lo)), out = [], wide = [];
    for (let i = 0; i < n; i++) { const a = X[max(0, i - 1)], b = X[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l; out.push([-z * side, x * side]); wide.push(edge * (x + z) * Math.SQRT1_2); }
    return { side, n, X, out, wide, room: new Float32Array(n * M), U: S.map(q => q.u) };
  });
}

// What somebody hides from the player:  hides(beat, x, z)  how much of the line's last beat and of the next three beats of its way, on a wide screen and on an upright one, corners counting most;
// matters(ahead)  how much that matters if he is so many beats ahead of the line;  blinds(spot, from, to)  the corner that he hides for longest in the last seconds before its tap: how many seconds
// of them (spot(beat) -> { x, z } where he is then, and perhaps { y, tall }: how high he stands, how tall he is; within: only corners so near to him)
export function sight(W) {
  const cams = W.cams || (W.cams = new Map()), next = new Map(), soon = (b) => { let l = next.get(b); if (!l) next.set(b, l = TAPS.filter(t => t > b && t < b + 3)); return l; };
  const eye = (b, tall) => { const k = b + (tall ? 'p' : 'w'); let c = cams.get(k); if (!c) cams.set(k, c = heroPose(poseAt(focusAt(b, tall), yAt(b), b, tall), b, tall)); return c.p; };
  // does somebody who stands there hide that point of the line's way from the lens?
  // (the look goes down to the line from t0, where it is as high as his crown, to t1, his feet: foot, how high he stands; tall, how much higher his crown is)
  const hits = (c, b, x, z, half, foot = yAt(b), tall = TALL) => { const s = posAt(b), y = yAt(b) + 0.4, h = max(1e-6, c[1] - y), t0 = max(0, (c[1] - foot - tall) / h), t1 = min(1, (c[1] - foot) / h); if (t0 >= t1) return false;
    const px = c[0] + (s.x - c[0]) * t0, pz = c[2] + (s.z - c[2]) * t0, dx = (s.x - c[0]) * (t1 - t0), dz = (s.z - c[2]) * (t1 - t0), t = max(0, min(1, ((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz || 1))); return hypot(px + dx * t - x, pz + dz * t - z) < half; };
  // (hides() is asked some hundred thousand times for the same few hundred half beats: all the looks from the lens to the way at each, once. [how much it counts, and as in hits: where it begins, how far it goes, that squared] one after another)
  const rays = new Map(), looks = (B) => { const R = []; for (const tall of [false, true]) { const c = eye(B, tall), add = (b, w) => { const s = posAt(b), y = yAt(b) + 0.4, h = max(1e-6, c[1] - y), foot = yAt(b), t0 = max(0, (c[1] - foot - TALL) / h), t1 = min(1, (c[1] - foot) / h); if (t0 >= t1) return;
    const dx = (s.x - c[0]) * (t1 - t0), dz = (s.z - c[2]) * (t1 - t0); R.push(w, c[0] + (s.x - c[0]) * t0, c[2] + (s.z - c[2]) * t0, dx, dz, dx * dx + dz * dz || 1); }; for (let a = -1; a <= 3; a += 0.5) add(B + a, 1); for (const t of soon(B)) add(t, 2); } return Float64Array.from(R); };
  return {
    matters: (ahead) => ahead > -2.5 && ahead < FAR ? min(1, (FAR - ahead) / (FAR - NEAR)) : 0,
    hides: (b, x, z) => { const B = round(b * 2) / 2; let R = rays.get(B), n = 0; if (!R) rays.set(B, R = looks(B));
      for (let i = 0; i < R.length; i += 6) { const X = R[i + 1], Z = R[i + 2], dx = R[i + 3], dz = R[i + 4], t = max(0, min(1, ((x - X) * dx + (z - Z) * dz) / R[i + 5])); if (hypot(X + dx * t - x, Z + dz * t - z) < HALF) n += R[i]; } return n; },
    blinds: (spot, from, to, within = 0) => { let most = 0; for (const t of TAPS) if (t > from && t < to + 4) { if (within) { const p = spot(t), q = posAt(t); if (!p || hypot(p.x - q.x, p.z - q.z) > within) continue; } for (const tall of [false, true]) { let s = 0; for (let b = max(from, beatAtSec(secAt(t) - SOON)); b < min(t, to); b += 0.125) { const p = spot(b), i = floor(b * 2) / 2, k = (b - i) * 2, u = eye(i, tall), v = eye(i + 0.5, tall); if (p && hits([0, 1, 2].map(a => u[a] + (v[a] - u[a]) * k), t, p.x, p.z, 0.55, p.y, p.tall)) s += secAt(b + 0.125) - secAt(b); } most = max(most, s); } } return most; },
  };
}

export function alongRoad(W, b0, b1, { edge = 2.9, H = () => 0, others = [] } = {}) {
  const T = strips(b0, b1, edge), all = others.filter(Boolean), { hides, matters, blinds } = sight(W), S2 = Math.SQRT1_2, along = (b) => { const p = posAt(b); return (p.x + p.z) * S2; };
  // (what stood at the place before this one is not looked at: nobody sees him there)
  const here = along(max(b0, W.cur.from - 4)), near = groundAt(W, T.flatMap(q => q.X.filter((_, i) => !(i % 4) && q.U[i] > here).map(([x, z]) => [x, z, 5])), { soft: /^(meadow|verge)/ }); for (const q of T) for (let i = 0; i < q.n; i++) for (let j = 0; j < M; j++) { const e = E0 + j * DE; q.room[i * M + j] = near(q.X[i][0] + q.out[i][0] * e, q.X[i][1] + q.out[i][1] * e); }

  // his way along one side: e(i), how far from the stones he is at each half metre, and by when he comes by there
  function plan(q, { at, lead, pace, from, to, out, size }) {
    const { n, X, out: N, wide, room, U } = q, u0 = along(at + lead), s0 = secAt(at), E = new Float32Array(n).fill(out), A = new Float32Array(n), x = new Float32Array(n), z = new Float32Array(n), when = new Float32Array(n); if (u0 < U[0] || u0 > U[n - 1]) return null;
    const i0 = (u0 - U[0]) / (U[1] - U[0]), k0 = min(n - 2, floor(i0)), lay = () => { for (let i = 0; i < n; i++) { x[i] = X[i][0] + N[i][0] * E[i]; z[i] = X[i][1] + N[i][1] * E[i]; A[i] = i ? A[i - 1] + hypot(x[i] - x[i - 1], z[i] - z[i - 1]) : 0; } const a0 = A[k0] + (A[k0 + 1] - A[k0]) * (i0 - k0); for (let i = 0; i < n; i++) { A[i] -= a0; when[i] = beatAtSec(s0 + A[i] / pace); } };
    lay(); let ia = 0, iz = n - 1;
    for (let round = 0; round < 2; round++) {
      ia = 0; while (ia < n - 2 && when[ia + 1] < from) ia++; iz = n - 1; while (iz > ia + 1 && when[iz - 1] > to) iz--; const m = iz - ia + 1; if (m < 6) return null; let cost = new Float32Array(M); const back = [], Q = [];
      for (let i = ia; i <= iz; i++) { const b = when[i], ahead = (U[i] - along(b)) / (along(b + 1) - along(b)), sees = 2 * matters(ahead), about = all.map(o => o.userData.where(b)).filter(p => p && hypot(p.x - x[i], p.z - z[i]) < 6), next = new Float32Array(M), prev = new Int8Array(M); Q.push(about);
        for (let j = 0; j < M; j++) { const e = E0 + j * DE, px = X[i][0] + N[i][0] * e, pz = X[i][1] + N[i][1] * e; let c = 0.12 * (e - out) ** 2 + 40 * max(0, 0.3 - e) + 14 * max(0, e - wide[i] + 0.35) + 90 * max(0, 0.42 * size - room[i * M + j]) + 3000 * max(0, PASS * size - room[i * M + j]); for (const p of about) c += 60 * max(0, 0.9 * size - hypot(p.x - px, p.z - pz)); if (sees && !(i % 2)) c += sees * hides(b, px, pz);
          let v = 1e9, k = j; for (let d = -1; d <= 1; d++) { const o = j + d; if (o < 0 || o >= M) continue; const w = cost[o] + abs(d); if (w < v) { v = w; k = o; } } next[j] = v + c; prev[j] = k; } cost = next; back.push(prev); }
      let j = cost.indexOf(min(...cost)); const R = new Float32Array(m), J = new Int8Array(m); for (let i = m - 1; i >= 0; i--) { R[i] = E0 + j * DE; J[i] = j; j = back[i][j]; }
      // (that way goes by steps: now it is drawn tight like a string, and whatever stands beside it holds it off; but it stays on the side of every pole on which it found its way: LO to HI, the lanes that are free there)
      const free = (i, j) => { const k = i + ia, e = E0 + j * DE, x = X[k][0] + N[k][0] * e, z = X[k][1] + N[k][1] * e; let v = room[k * M + j] - PASS * size; for (const p of Q[i]) v = min(v, hypot(p.x - x, p.z - z) - 0.78 * size); return v; };
      const LO = new Float32Array(m), HI = new Float32Array(m); for (let i = 0; i < m; i++) { const least = min(0, free(i, J[i])); let a = J[i], b = a; while (a > 0 && free(i, a - 1) >= least) a--; while (b < M - 1 && free(i, b + 1) >= least) b++; LO[i] = E0 + a * DE; HI[i] = E0 + b * DE; }
      const wall = (i, e) => { const t = max(0, min(M - 1.001, (e - E0) / DE)), j = floor(t), k = (i + ia) * M + j; let v = room[k] + (room[k + 1] - room[k]) * (t - j) - 0.44 * size; const x = X[i + ia][0] + N[i + ia][0] * e, z = X[i + ia][1] + N[i + ia][1] * e; for (const p of Q[i]) v = min(v, hypot(p.x - x, p.z - z) - 0.9 * size); return v; };
      for (let k = 0; k < 90; k++) for (let i = 0; i < m; i++) { let e = R[i]; e += 0.5 * ((R[max(0, i - 1)] + R[min(m - 1, i + 1)]) / 2 - e) + 0.004 * (out - e); const v = wall(i, e); if (v < 0) e += 0.4 * min(0.5, -v) * (wall(i, e + 0.1) >= wall(i, e - 0.1) ? 1 : -1); R[i] = max(LO[i], min(HI[i], e)); }
      for (let i = 0; i < n; i++) E[i] = R[max(0, min(m - 1, i - ia))]; lay();
    }
    const spot = (b) => { const a = (secAt(b) - s0) * pace; let lo = 0, hi = n - 2; while (lo < hi) { const c = (lo + hi + 1) >> 1; if (A[c] <= a) lo = c; else hi = c - 1; } const t = max(0, min(1, (a - A[lo]) / max(1e-6, A[lo + 1] - A[lo]))); return { x: x[lo] + (x[lo + 1] - x[lo]) * t, z: z[lo] + (z[lo + 1] - z[lo]) * t, u: U[lo] + (U[lo + 1] - U[lo]) * t }; };
    // (till the line has left him three beats behind)
    let end = to; for (let b = from; b < to; b += 0.25) if (spot(b).u < along(b) - 3 * (along(b + 1) - along(b))) { end = b; break; }
    let hidden = 0; for (let b = max(from, end - 14); b < end; b += 0.5) { const p = spot(b), ahead = (p.u - along(b)) / (along(b + 1) - along(b)); hidden += hides(b, p.x, p.z) * matters(ahead); }
    let tight = 9, met = 9; for (let b = from; b < end; b += 0.1) { const p = spot(b); tight = min(tight, near(p.x, p.z)); for (const o of all) { const w = o.userData.where(b); if (w) met = min(met, hypot(w.x - p.x, w.z - p.z)); } }
    return { spot, from, to: end, tight, hidden, good: tight > 0.25 * size && met > 0.72 * size && blinds(spot, from, end) < BLIND };
  }

  return { all, add(o, { at = b0, lead = 6, side = 1, pace = 4.2, from = b0, to = b1, out = 1.3, size = LIFE, name = 'they go along', beside = null } = {}) {
    let way = null, least = 1e9; const was = beside?.userData.goes; if (was) side = was.side;
    for (const [s, more] of was ? [[side, was.more], [side, was.more + 0.22], [side, was.more - 0.22]] : [[side, 0], [-side, 0], [side, 0.45], [side, -0.45], [-side, 0.45], [-side, -0.45], [side, 0.9], [-side, 0.9]]) { const p = plan(T[s > 0 ? 0 : 1], { at, lead: lead + more, pace, from, to, out, size }); if (!p || p.to < p.from + 1 || !p.good) continue; const c = p.hidden + 3 * abs(more - (was ? was.more : 0)) + (s === side ? 0 : 3); if (c < least) { least = c; way = p; way.goes = { side: s, more }; } if (least < 3) break; }
    if (!way) return null; o.userData.goes = way.goes;
    const { spot } = way, s0 = secAt(at), p = spot(way.from); o.name = name; o.scale.setScalar(size); W.add(o, p.x, p.z); o.frustumCulled = false; o.visible = false; o.userData.where = (b) => b > way.from && b < way.to ? spot(b) : null; o.userData.tight = way.tight; all.push(o);
    W.each((b) => { const on = b > way.from && b < way.to; o.visible = on; if (!on) return; const p = spot(b), q = spot(b + 0.12), l = spot(b - 0.12); o.position.set(p.x, H(p.x, p.z), p.z); o.rotation.y = atan2(q.x - l.x, q.z - l.z); o.userData.ran?.((secAt(b) - s0) * pace); });
    return o;
  } };
}
