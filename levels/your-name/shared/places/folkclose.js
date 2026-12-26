// Two who come so close to one another that a hand, a bag or a foot of the one would be in the other. folklanes.js keeps the middles of two who walk 0.7 m apart, and for most that is enough; it is not where one
// of them carries a briefcase, or swings his arm just then, or where two were put side by side. folk.js asks once, when the whole level stands and everybody has his way, and leaves one of the two out.
//   close(S, name)     S: the stage of folk.js;  name(p): his way of moving, with what he carries (moved in folk.js)
//                      -> [[p, q, how deep in metres of their own when it begins], ...]: those of whom one would see it, on a wide screen or an upright phone. Who sits side by side on a bench may touch,
//                      and so may two who belong together: they were posed for each other (tools/close.cjs looks at them too)
//   leafed(S)          -> [p, ...]: whose head is in the leaves of a tree, where he stands or sits, or somewhere on his way (tools/stuck.cjs --leaves): from where we are he has none
// Each is a dozen rounded sticks between his joints, as he is posed at that very moment, a little thinner than he is drawn: cloth may touch cloth.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { J, MOVES, joined, rig } from './folkrig.js';
import { KIT } from './folkbody.js';
import { figure } from './folkwear.js';
import { halted, heading, inIt, long, sights, where } from './folklanes.js';
import { LANE } from './folkpaint.js';

const { abs, ceil, cos, floor, hypot, max, min, sin } = Math;
const LEAST = 0.02, SEEN = 2;                             // from how deep on (metres of their own), and from how many dots on a screen 1080 high
const REACH = (kits) => kits.includes(KIT.brief) || kits.includes(KIT.tote) ? 0.45 : 0.36;      // how far a hand or a foot gets from the middle of the body, half a step taken; and what one carries in the hand. Two who are farther apart than both together need no look
const THINGS = [KIT.pack, KIT.shoulder, KIT.tote, KIT.brief, KIT.phone];

// a stick: [joint, place, joint, place, how thick], the places in the shape the figure is built in
const sticks = (size) => once('folk sticks ' + size, () => {
  const { P, S } = rig(size), k = { F: 1, M: 1.1, K: 0.68 }[size], up = (y) => [P[4][0], P[4][1] + y * S.head, P[4][2]], L = [[J.hips, P[J.hips], J.chest, P[J.chest], 0.105], [J.L.up, P[J.L.up], J.R.up, P[J.R.up], 0.055], [J.head, up(0.05), J.head, up(0.13), 0.095]];
  for (const a of [J.L, J.R]) for (const [i, j, r] of [[a.up, a.lo, 0.044], [a.lo, a.hand, 0.034], [a.hand, a.f2, 0.026], [a.thigh, a.shin, 0.066], [a.shin, a.foot, 0.046], [a.foot, a.toes, 0.036]]) L.push([i, P[i], j, P[j], r]);
  return L.map(([a, p, b, q, r]) => [a, p, b, q, r * k]);
});
// what he carries: the box round its corners, filled with sticks along its longest side
const things = (who, kit) => once(`folk sticks ${who} ${kit}`, () => {
  const { at } = figure(who), A = at.aA.array, B = at.aBone.array, P = at.position.array, lo = [9, 9, 9], hi = [-9, -9, -9], n = new Map(), L = [];
  for (let i = 0; i < A.length / 4; i++) if ((A[i * 4 + 1] & 31) === kit) { n.set(B[i * 4], (n.get(B[i * 4]) || 0) + 1); for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], P[i * 3 + k]); hi[k] = max(hi[k], P[i * 3 + k]); } } if (!n.size) return L;
  const j = [...n].sort((a, b) => b[1] - a[1])[0][0], half = lo.map((v, k) => (hi[k] - v) / 2 * 0.92), mid = lo.map((v, k) => (hi[k] + v) / 2), [a, b, c] = [0, 1, 2].sort((x, y) => half[x] - half[y]), r = max(0.01, half[a]), wide = max(0, half[b] - r), long = max(0, half[c] - r), m = ceil(wide / (0.85 * r));
  for (let i = 0; i <= m; i++) { const p = mid.slice(), q = mid.slice(); p[b] = q[b] = mid[b] + (m ? 2 * i / m - 1 : 0) * wide; p[c] -= long; q[c] += long; L.push([j, p, j, q, r]); } return L;
});

// where his sticks are at the second t: O gets [x, y, z, x, y, z, how thick, half as long and as thick] of each; how many there are comes back
const at = { x: 0, y: 0, z: 0 }, OA = new Float32Array(8 * 48), OB = new Float32Array(8 * 48);
function posed({ p, o, name, L }, t, O) {
  const R = figure(p.who).R, m = R.move(name), h = p.go ? heading(p, t) : null, u = p.then ? halted(p.then, t) : t, q = m.far > 0 && p.go ? (u * p.go + p.ph * 97) / (p.per || m.far) + p.ph * 3.1 : t / m.secs + p.ph * 7.3, X = R.at(h?.back && m.back ? joined(...MOVES[name].back) : name, floor((q - floor(q)) * m.n));
  if (p.go) where(p, t, at); else { at.x = p.x; at.y = 0; at.z = p.z; } const a = p.ry + (h ? h.a : 0), w = p.s * p.wide, c = cos(a) * w, n = sin(a) * w, x0 = at.x + o.x, y0 = p.y + at.y + o.y, z0 = at.z + o.z;
  const put = (j, x, y, z, k) => { const e = j * 12, u = X[e] * x + X[e + 1] * y + X[e + 2] * z + X[e + 3], v = X[e + 4] * x + X[e + 5] * y + X[e + 6] * z + X[e + 7], g = X[e + 8] * x + X[e + 9] * y + X[e + 10] * z + X[e + 11]; O[k] = x0 + c * u + n * g; O[k + 1] = y0 + p.s * v; O[k + 2] = z0 + c * g - n * u; };
  let k = 0; for (const [i, a, j, b, r] of L) { put(i, a[0], a[1], a[2], k); put(j, b[0], b[1], b[2], k + 3); O[k + 6] = r * p.s; O[k + 7] = hypot(O[k + 3] - O[k], O[k + 4] - O[k + 1], O[k + 5] - O[k + 2]) / 2 + O[k + 6]; k += 8; } return k;
}
// how deep the deepest is of the one's sticks in the other's: how near two lines come to each other between their ends, less how thick they are
const in01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
function deep(A, na, B, nb) {
  let most = 0; for (let i = 0; i < na; i += 8) for (let j = 0; j < nb; j += 8) {
    const wx = A[i] - B[j], wy = A[i + 1] - B[j + 1], wz = A[i + 2] - B[j + 2], ux = A[i + 3] - A[i], uy = A[i + 4] - A[i + 1], uz = A[i + 5] - A[i + 2], vx = B[j + 3] - B[j], vy = B[j + 4] - B[j + 1], vz = B[j + 5] - B[j + 2], mx = wx + (ux - vx) / 2, my = wy + (uy - vy) / 2, mz = wz + (uz - vz) / 2, far = A[i + 7] + B[j + 7]; if (mx * mx + my * my + mz * mz > far * far) continue;
    const a = ux * ux + uy * uy + uz * uz || 1e-9, b = ux * vx + uy * vy + uz * vz, c = vx * vx + vy * vy + vz * vz || 1e-9, d = ux * wx + uy * wy + uz * wz, e = vx * wx + vy * wy + vz * wz, D = a * c - b * b; let s = D > 1e-9 ? in01((b * e - c * d) / D) : 0, t = (b * s + e) / c; if (t < 0 || t > 1) { t = in01(t); s = in01((b * t - d) / a); }
    const x = wx + s * ux - t * vx, y = wy + s * uy - t * vy, z = wz + s * uz - t * vz, h = A[i + 6] + B[j + 6] - Math.sqrt(x * x + y * y + z * z); if (h > most) most = h; }
  return most;
}

const together = (p, q) => [p.with, p.holds, p.rides, p.bears, p.talks, ...(p.mates || [])].includes(q) || [q.with, q.holds, q.rides, q.bears, q.talks, ...(q.mates || [])].includes(p) || (p.with && p.with === q.with);
export function close(S, name) {
  const by = new Map(), out = []; for (const C of S.crowds) { const k = C.all[0].userData.place ?? -1; if (!by.has(k)) by.set(k, []); for (const p of C.P) if (!p.gone) by.get(k).push({ p, C, o: C.all[0].position, sits: MOVES[p.move].sit !== undefined, name: name(p), met: new Set(), reach: REACH(p.kits), L: [...sticks(figure(p.who).R.size), ...THINGS.filter(k => p.kits.includes(k)).flatMap(k => things(p.who, k))] }); }
  const spot = ({ p, o }, t) => { if (!p.go) return [p.x + o.x, p.y + o.y, p.z + o.z]; where(p, t, at); return [at.x + o.x, p.y + at.y + o.y, at.z + o.z]; };
  for (const [place, L] of by) if (L.length > 1) for (const { b, t, d, eyes } of sights(S.W, place)) {
    // who is in the picture for these moments: where he is, by how much he goes on, and how many dots a metre has there. (Who has looked up does something else by then: folkup.js saw to it that he has room)
    const N = L.filter((w) => { const { p, C } = w; if ((p.then && t > p.then.T) || (C.when && !C.when.some(([a, z]) => b > a && b < z))) return false; const [x, y, z] = w.at = spot(w, t); w.dots = max(...eyes.map(e => inIt(e, x, y + 1.5, z, 0.4) ? 540 / (e.h * max(1, hypot(x - e.p[0], y + 1.5 - e.p[1], z - e.p[2]))) : 0)); if (w.dots) w.to = p.go ? spot(w, t + d) : w.at; return w.dots > 0; });
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const A = N[i], B = N[j], s = (A.p.s + B.p.s) / 2, near = (A.reach + B.reach) * s, x = A.at[0] - B.at[0], z = A.at[2] - B.at[2], on = hypot(A.to[0] - B.to[0] - x, A.to[2] - B.to[2] - z), go = A.p.go || B.p.go; if (hypot(x, z) > near + on || abs(A.at[1] - B.at[1]) > s || (A.sits && B.sits) || A.C.shift !== B.C.shift || A.met.has(B) || together(A.p, B.p)) continue;
      // (two who pass each other are looked at every hand's breadth, two who go the same way often enough to see their arms swing)
      for (let k = 0, n = go ? ceil(max(d / 0.15, on / 0.2)) : 1; k < n; k++) { const u = t + d * k / n; if (go) { const a = spot(A, u), b = spot(B, u); if (hypot(a[0] - b[0], a[2] - b[2]) > near) continue; } const h = deep(OA, posed(A, u, OA), OB, posed(B, u, OB)); if (h > LEAST * s && h * max(A.dots, B.dots) > SEEN) { A.met.add(B); out.push([A.p, B.p, h / s]); break; } } } }
  return out;
}

// The sprays of a tree turn toward us, each about its middle (aMid: models/leaves.js). At the edge of a crown two or three of them are nearer to the middle of a head than a quarter of his height, inside it ten and more.
// Who walks is asked at every pace he makes in the picture
const MANY = 5, PACE = 0.4, M = new THREE.Matrix4(), I = new THREE.Matrix4(), V = new THREE.Vector3();
export function leafed(S) {
  const eyes = new Map(), L = S.crowds.filter(C => !C.aboard).flatMap((C) => { const { position: o, userData: { place } } = C.all[0]; return C.P.filter(p => !p.gone && !p.rides).map((p) => { const up = p.tall * (MOVES[p.move].sit === undefined ? 0.93 : 0.70); return { p, o, place, up, n: 0, mid: new THREE.Vector3(p.x + o.x, p.y + o.y + up, p.z + o.z), far: p.go ? (long(p) / 2 + LANE.R) * p.s * p.wide : 0 }; }); });
  const heads = (w) => { const { p, o, up } = w; if (w.heads) return w.heads; if (!p.go) return w.heads = [w.mid]; if (!eyes.has(w.place)) eyes.set(w.place, sights(S.W, w.place)); w.heads = [];
    for (const { t, d, eyes: E } of eyes.get(w.place)) { where(p, t, at); const x = at.x + o.x, y = p.y + at.y + o.y, z = at.z + o.z; if (E.some(e => inIt(e, x, y + 1.5, z, 0.4))) for (let k = 0, n = ceil(p.go * p.s * d / PACE); k < n; k++) { where(p, t + d * k / n, at); w.heads.push(new THREE.Vector3(at.x + o.x, p.y + at.y + o.y + up, at.z + o.z)); } } return w.heads; };
  S.W.root.traverse((m) => {
    const mid = m.isMesh && m.geometry.attributes.aMid; if (!mid) return; let q = m; while (q && q.userData.place === undefined) q = q.parent;
    const here = L.filter(w => !q || w.place === q.userData.place), a = mid.array; if (!here.length) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateWorldMatrix(true, false); const ball = m.geometry.boundingSphere;
    for (let i = 0; i < (m.isInstancedMesh ? m.count : 1); i++) {
      if (m.isInstancedMesh) { m.getMatrixAt(i, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld); const k = M.getMaxScaleOnAxis(), R = ball.radius * k + 1; V.copy(ball.center).applyMatrix4(M); I.copy(M).invert();
      const Q = here.filter(w => w.n <= MANY && w.mid.distanceTo(V) < R + w.far).flatMap(w => heads(w).filter(h => h.distanceTo(V) < R).map(h => ({ w, r: (0.26 * w.p.tall / k) ** 2, n: 0, ...h.clone().applyMatrix4(I) }))); if (!Q.length) continue;
      for (let j = 0; j < a.length; j += 3) if (!j || a[j] !== a[j - 3] || a[j + 1] !== a[j - 2] || a[j + 2] !== a[j - 1]) for (const h of Q) if ((a[j] - h.x) ** 2 + (a[j + 1] - h.y) ** 2 + (a[j + 2] - h.z) ** 2 < h.r) h.n++;
      for (const h of Q) h.w.n = max(h.w.n, h.n); } });
  return L.filter(w => w.n > MANY).map(w => w.p);
}
