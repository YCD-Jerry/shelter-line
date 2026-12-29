// A skeleton for drawn figures: they stand and breathe, walk, run, reach out, turn round; hair, ribbons and skirts come after.
// It knows nobody: who it is, is handed in. The shape is made once in a middling pose and then moved by its bones.
//
//   const o = alive(FIGURE, { live: [[60, 'stand'], [65.8, 'run', { turns: 0.8 }], [71, 'reach']] });
//   W.add(o, x, z); W.each(b => o.userData.play(b));
//   FIGURE  { id, D: measures (body.js), draw(b, K): draws it with an Ink, poses: { name: pose }, skin(face): what it is painted with (left out: plain ink), size, loose: how much thicker what they wear on the back makes them (1.3: a cardigan), so that long hair lies on it }
//           draw says what belongs to which part: b.as('armL', () => ...). Parts: trunk, neck, skull, armL/R, handL/R, legL/R, footL/R; hand() of body.js does its fingers itself.
//           What hangs has a name of its own and its points from the root to the tip: b.as('tail', f, { on: 'skull', pts }), a skirt a ring of them: { on: 'pel', ring: [pts, ...] }
//           Drawn as in the wind of its own running (blown: true): hair and ribbons come down when it stands
//           A pleated skirt is not drawn but worn: FIGURE.skirt = fitted(D, { len, col }) (pleats.js), real cloth with pleats that open and close
//   live    [beat, what, { over, ... }]   from that beat on. what: one of its poses, or walk, stroll, jog, sprint, idle (moves.js), run, runMan (runs.js: how a young woman and a young man run)
//           over   how many beats it takes to get there (1.2)      turns   how often a gait goes round in a beat (0.5: a foot comes down on every beat)
//           more: whatever a pose has (head, lean, twist, wind ...) laid over it
//   bind    the pose the shape is made in, rest or gait: the nearer to what it does, the better the elbows and folds
//   beat    seconds a beat lasts (0.6): hair and cloth swing in seconds, not in beats
//   more    (stance, beat) => ...: a last word on how it stands at that moment
// o.userData.gone(b): how far it has walked by then, to be moved on by (times its scale).
// o.userData.at(name, p): where a bone is just now, in the world (handL, fingerL20, skull ...).
// What it does depends on the beat alone, so it can be entered anywhere and gone back to.
import * as THREE from 'three';
import { once, held } from 'models/core.js';
import { Ink, SKIN, drawn, V } from './ink.js';
import { CURL, bones, S, mix } from './body.js';
import { BONES, PARENT, CLIPS } from './moves.js';
import { RUNS } from './runs.js';
import { Skirt as Pleated, yields } from './pleats.js';

Object.assign(CLIPS, RUNS);
const Q = (x = 0, y = 0, z = 0, w = 1) => new THREE.Quaternion(x, y, z, w), SIDES = [['L', 1], ['R', -1]], M4 = THREE.Matrix4, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), b1 = V(), b2 = V(), q1 = Q(), q2 = Q(), m1 = new M4(), UP = V(0, 1, 0);

// ---------------------------------------------------------------- how somebody stands at one moment: turns of the trunk, directions of the limbs
// poses and the clips of moves.js both come down to this, so one can pass into the other
export class Stance {
  constructor() { this.P = V(); this.pel = Q(); this.chest = Q(); this.head = Q(); this.wind = V(); for (const [k] of SIDES) { this['arm' + k] = { u: V(0, -1, 0), f: V(0, -1, 0), h: V(0, -1, 0), n: V(0, 0, 1), up: 0, give: V(), curl: [0.32, 0.12, 0.35, 0.02] }; this['leg' + k] = { t: V(0, -1, 0), z: V(0, -1, 0), foot: Q(), toe: Q() }; } }
  copy(a) { return this.blend(a, a, 0); }
  // from a to b. head and arms may be ahead or behind: { head: t, arms: t }
  blend(a, b, t, { head = t, arms = t } = {}) {
    this.P.lerpVectors(a.P, b.P, t); this.wind.lerpVectors(a.wind, b.wind, t); this.pel.slerpQuaternions(a.pel, b.pel, t); this.chest.slerpQuaternions(a.chest, b.chest, t); this.head.slerpQuaternions(a.head, b.head, head);
    for (const [k, s] of SIDES) { const A = a['arm' + k], B = b['arm' + k], C = this['arm' + k], L = a['leg' + k], M = b['leg' + k], N = this['leg' + k]; arc(C.u, A.u, B.u, arms, s); arc(C.f, A.f, B.f, arms, s); arc(C.h, A.h, B.h, arms, s); arc(C.n, A.n, B.n, arms, s); C.up = mix(A.up, B.up, arms); C.give.lerpVectors(A.give, B.give, arms); for (let i = 0; i < 4; i++) C.curl[i] = mix(A.curl[i], B.curl[i], arms); arc(N.t, L.t, M.t, t, s); arc(N.z, L.z, M.z, t, s); N.foot.slerpQuaternions(L.foot, M.foot, t); N.toe.slerpQuaternions(L.toe, M.toe, t); }
    return this;
  }
  // the whole upper body turns with q (about the waist), the head by its own q
  top(q, h = q) { this.chest.premultiply(q); this.head.premultiply(h); for (const [k] of SIDES) { const a = this['arm' + k]; for (const d of ['u', 'f', 'h', 'n']) a[d].applyQuaternion(q); } return this; }
}
// between two directions: along the shortest way, but an arm that goes from hanging to raised passes in front and outside
function arc(o, a, b, t, s) { const d = a.dot(b), k = S(-0.2, -0.95, d) * 4 * t * (1 - t); o.set(mix(a.x, b.x, t) + s * 0.55 * k, mix(a.y, b.y, t), mix(a.z, b.z, t) + 0.75 * k); if (o.lengthSq() < 1e-8) o.copy(b); return o.normalize(); }

const turnOf = (m, q) => q.setFromRotationMatrix(m1.extractRotation(m)), basis = (x, y, z, q) => q.setFromRotationMatrix(m1.makeBasis(x, y, z));
// out of a pose (body.js)
export function posed(D, p, o = new Stance()) {
  const K = bones(D, p); o.P.set(0, D.pel, 0).applyMatrix4(K.pel); turnOf(K.pel, o.pel); turnOf(K.chest, o.chest); turnOf(K.skull, o.head); o.wind.copy(K.wind);
  for (const [k, s] of SIDES) { const A = K['arm' + k], a = o['arm' + k]; a.u.copy(A.u).normalize(); a.f.copy(A.f).normalize(); a.h.copy(A.h).normalize(); a.n.copy(A.n).normalize(); a.up = 0; a.give.set(0, 0, 0); a.curl = [...(CURL[A.k] || CURL.soft)];
    const L = K['leg' + k], l = o['leg' + k], x = V(Math.cos(L.toe), 0, -Math.sin(s * L.toe)), g = V(Math.sin(s * L.toe), 0, Math.cos(L.toe)).multiplyScalar(Math.cos(L.lift)).addScaledVector(UP, -Math.sin(L.lift)); l.t.copy(L.t).normalize(); l.z.copy(L.z).normalize(); basis(x, V().crossVectors(g, x).normalize(), g, l.foot); l.toe.copy(l.foot); }
  o.P.y -= sole(D, o) - (p.air || 0); return o;
}
// out of a clip, at a point of its round (0 .. 1)
const DATA = {}, clip = (name) => DATA[name] || (DATA[name] = (() => { const C = CLIPS[name], raw = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); }; return { ...C, turns: raw(C.turns), hips: raw(C.hips), low: new Map() }; })()), AT = Object.fromEntries(BONES.map((n, i) => [n, i])), W_ = BONES.map(() => Q());
const LONG = { L: 'left', R: 'right' };
export function stepped(D, name, round, o = new Stance(), still = false) {
  const C = clip(name), n = C.frames, x = ((round % 1) + 1) % 1 * n, i = Math.floor(x) % n, j = (i + 1) % n, f = x - Math.floor(x), N = BONES.length, T = C.turns, H = C.hips;
  for (let b = 0; b < N; b++) { q1.fromArray(T, (i * N + b) * 4); q2.fromArray(T, (j * N + b) * 4); if (q1.dot(q2) < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); W_[b].set(mix(q1.x, q2.x, f), mix(q1.y, q2.y, f), mix(q1.z, q2.z, f), mix(q1.w, q2.w, f)).normalize(); if (PARENT[b] >= 0) W_[b].premultiply(W_[PARENT[b]]); }
  const h = (k) => mix(H[i * 3 + k], H[j * 3 + k], f) / 32767 * D.hipY; o.P.set(h(0), D.pel + h(1), h(2)); o.pel.copy(W_[AT.hips]); o.chest.copy(W_[AT.upperChest]); o.head.copy(W_[AT.head]); o.wind.set(0, 0, 0);
  for (const [k, s] of SIDES) { const a = o['arm' + k], l = o['leg' + k], w = (b) => W_[AT[LONG[k] + b]]; a.u.set(s, 0, 0).applyQuaternion(w('UpperArm')); a.f.set(s, 0, 0).applyQuaternion(w('LowerArm')); a.h.set(s, 0, 0).applyQuaternion(w('Hand')); a.n.set(0, -1, 0).applyQuaternion(w('Hand')); a.up = 0; a.curl = [...(CURL[C.hand] || CURL.soft)];
    // the collar bone takes the shoulder along, if the clip says what it does
    a.give.set(0, 0, 0); if (C.collar) { a1.set(s * D.sh * 0.85, 0, -0.02); a.give.copy(a1).applyQuaternion(q1.copy(o.chest).invert().multiply(w('Shoulder'))).sub(a1); } l.t.set(0, -1, 0).applyQuaternion(w('UpperLeg')); l.z.set(0, -1, 0).applyQuaternion(w('LowerLeg')); l.foot.copy(w('Foot')); l.toe.copy(w('Toes')); }
  if (!still) { if (!C.low.has(D)) { const t = new Stance(); let low = 9; for (let m = 0; m < 24; m++) low = Math.min(low, sole(D, stepped(D, name, m / 24, t, true))); C.low.set(D, low); stepped(D, name, round, o, true); } o.P.y -= C.low.get(D); }
  return o;
}

// ---------------------------------------------------------------- the bones: where each of them is and how it is turned
const REST = { L: V(0.42, -0.9, 0).normalize(), R: V(-0.42, -0.9, 0).normalize() }, THIGH = { L: V(0.03, -1, 0.01).normalize(), R: V(-0.03, -1, 0.01).normalize() }, PALM = { L: V(-0.9, -0.42, 0).normalize(), R: V(0.9, -0.42, 0).normalize() };
const FIXED = ['pel', 'chest', 'neck', 'skull', ...SIDES.flatMap(([k]) => ['up', 'fore', 'twist', 'hand', 'thigh', 'shin', 'foot', 'toe'].map(n => n + k)), ...SIDES.flatMap(([k]) => [0, 1, 2, 3].flatMap(i => [0, 1, 2].map(j => `finger${k}${i}${j}`)))];
const frames = (names) => Object.fromEntries(names.map(n => [n, { o: V(), q: Q() }]));
function skeleton(D, st, F) {
  const at = (f, x, y, z) => a1.set(x, y, z).applyQuaternion(f.q).add(f.o), { pel, chest, neck, skull } = F;
  pel.o.copy(st.P); pel.q.copy(st.pel); chest.o.copy(at(pel, 0, D.waist - D.pel, 0)); chest.q.copy(st.chest); neck.o.copy(at(chest, 0, D.neck - D.waist, -0.01)); neck.q.slerpQuaternions(st.chest, st.head, 0.5); skull.o.copy(neck.o); skull.q.copy(st.head);
  for (const [k, s] of SIDES) { const a = st['arm' + k], U = F['up' + k], E = F['fore' + k], T = F['twist' + k], H = F['hand' + k];
    U.o.copy(at(chest, s * D.sh + a.give.x, D.shY - D.waist + a.up + a.give.y, a.give.z - 0.008)); U.q.setFromUnitVectors(a2.copy(REST[k]).applyQuaternion(chest.q), a.u).multiply(chest.q); E.o.copy(U.o).addScaledVector(a.u, D.up); E.q.setFromUnitVectors(a.u, a.f).multiply(U.q);
    // the hand turned against the elbow: the forearm takes half of it
    a2.copy(PALM[k]).applyQuaternion(E.q); a2.addScaledVector(a.f, -a2.dot(a.f)).normalize(); a3.copy(a.n).addScaledVector(a.f, -a.n.dot(a.f)).normalize(); const w = Math.atan2(a4.crossVectors(a2, a3).dot(a.f), a2.dot(a3)); T.o.copy(E.o); T.q.setFromAxisAngle(a.f, w * 0.5).multiply(E.q);
    H.o.copy(E.o).addScaledVector(a.f, D.fore); const n = a3.copy(a.n).addScaledVector(a.h, -a.n.dot(a.h)).normalize(), side = a4.crossVectors(a.h, n).multiplyScalar(-s); basis(a.h, n, a2.crossVectors(a.h, n), H.q);
    // the fingers, as hand() in body.js bends them (side: toward the thumb)
    const [c0, c1, c2, fan] = a.curl, z = D.hand, X = V(), lay = V(), v = V(), p = V(); for (let i = 0; i < 4; i++) { const L = [0.066, 0.074, 0.069, 0.054][i] * z; lay.copy(a.h).applyAxisAngle(n, s * (1.5 - i) * fan); X.crossVectors(lay, n).normalize(); p.copy(H.o).addScaledVector(a.h, 0.078 * z).addScaledVector(side, (0.0265 - i * 0.0178) * z); let c = 0; [c0 * (1 + i * 0.12), c1 * (1 + i * 0.1), c2].forEach((d, j) => { c += d; const B = F[`finger${k}${i}${j}`]; B.o.copy(p); B.q.setFromAxisAngle(X, c).multiply(q1.setFromAxisAngle(n, s * (1.5 - i) * fan)).multiply(H.q); p.addScaledVector(v.copy(lay).applyAxisAngle(X, c), L * [0.44, 0.31, 0.25][j]); }); }
    const l = st['leg' + k], A = F['thigh' + k], B = F['shin' + k], G = F['foot' + k], O = F['toe' + k]; A.o.copy(at(pel, s * D.hip, D.hipY - D.pel, 0)); A.q.setFromUnitVectors(a2.copy(THIGH[k]).applyQuaternion(pel.q), l.t).multiply(pel.q); B.o.copy(A.o).addScaledVector(l.t, D.hipY - D.knee); B.q.setFromUnitVectors(l.t, l.z).multiply(A.q); G.o.copy(B.o).addScaledVector(l.z, D.knee - D.ank); G.q.copy(l.foot); O.o.copy(at(G, 0, -D.ank + 0.02, 0.45 * D.foot)); O.q.copy(l.toe); }
  return F;
}
const SOLE = frames(FIXED);
function sole(D, st) { skeleton(D, st, SOLE); let y = 9; for (const [k] of SIDES) for (const [f, dy, z] of [['foot' + k, -D.ank, -0.25], ['foot' + k, -D.ank, 0.43], ['toe' + k, -0.02, 0.26]]) y = Math.min(y, a1.set(0, dy, z * D.foot).applyQuaternion(SOLE[f].q).add(SOLE[f].o).y); return y; }

// ---------------------------------------------------------------- the shape: made once in one pose, every corner tied to up to four bones
// along a row of points: which piece a place lies at, and how far along it
function along(P, p) { let best = 1e9, i0 = 0, t0 = 0; for (let i = 0; i < P.length - 1; i++) { a2.subVectors(P[i + 1], P[i]); const l = a2.lengthSq(), r = a3.subVectors(p, P[i]).dot(a2) / l, t = clamp(r, i ? 0 : -9, i < P.length - 2 ? 1 : 9), d = a3.addScaledVector(a2, -clamp(t)).lengthSq(); if (d < best - 1e-12) { best = d; i0 = i; t0 = t; } } return [i0, t0]; }
// the shares of the pieces of a chain; what lies before its root belongs to what it hangs from
function links(name, P, p, on, k = 1) { const [i, t] = along(P, p), n = P.length - 1, w = [], a = 0.5 * (1 - S(0, 0.42, t)), b = 0.5 * S(0.58, 1, t); let mine = 1; if (i > 0) { w.push([name + '_' + (i - 1), a * k]); mine -= a; } else { const c = 1 - S(-0.15, 0.35, t); w.push([on, c * k]); mine -= c; } if (i < n - 1) { w.push([name + '_' + (i + 1), b * k]); mine -= b; } w.push([name + '_' + i, mine * k]); return w; }
function shares(D, B, chains) {
  const loc = (f, p) => a4.copy(p).sub(f.o).applyQuaternion(q2.copy(f.q).invert());
  return (part, p) => {
    if (chains[part]) { const c = chains[part]; if (!c.ring) return links(part, c.pts, p, c.on);
      // round a ring of chains: between the two it lies between
      loc(B[c.on], p); const th = Math.atan2(a4.z * c.flat, a4.x), n = c.ring.length; let i = 0, f = 0; if (c.open) { i = 0; while (i < n - 2 && turned(c.at[i + 1], c.at[0]) < turned(th, c.at[0])) i++; f = clamp(turned(th, c.at[i]) / turned(c.at[i + 1], c.at[i])); } else for (i = 0; i < n; i++) { const g = turned(c.at[(i + 1) % n], c.at[i]), d = turned(th, c.at[i]); if (d < g) { f = d / g; break; } } i %= n;
      return [...links(part + i, c.ring[i], p, c.on, 1 - f), ...links(part + (i + 1) % n, c.ring[(i + 1) % n], p, c.on, f)]; }
    if (part === 'skull') return [['skull', 1]];
    const k = part.at(-1), limb = part.slice(0, -1);
    if (part.startsWith('finger')) { const n = part, P = [0, 1, 2].map(j => B[n + j].o), [i, t] = P.length ? along([...P, P[2].clone().multiplyScalar(2).sub(P[1])], p) : [0, 0], w = i ? 0.5 * (1 - S(0, 0.4, t)) : 0, v = i < 2 ? 0.5 * S(0.6, 1, t) : 0, h = i ? 0 : 1 - S(-0.25, 0.2, t); return [[n + i, 1 - w - v - h], [n + Math.max(0, i - 1), w], [n + Math.min(2, i + 1), v], ['hand' + part[6], h]]; }
    if (limb === 'hand' || limb === 'thumb') { const t = loc(B['hand' + k], p).x, w = S(-0.012, 0.014, t); return [['hand' + k, w], ['twist' + k, 1 - w]]; }
    if (limb === 'arm') { const U = B['up' + k], E = B['fore' + k], H = B['hand' + k], u = V().subVectors(E.o, U.o).normalize(), f = V().subVectors(H.o, E.o).normalize(), t = a2.subVectors(p, U.o).dot(u) / D.up, w = S(-0.30, 0.24, t), e = S(-0.042, 0.042, a2.subVectors(p, E.o).dot(a3.addVectors(u, f).normalize())), r = a2.subVectors(p, E.o).dot(f) / D.fore, g = S(0.12, 0.85, r), h = S(0.96, 1.05, r) * 0.7; return e < 0.5 ? [['chest', 1 - w], ['up' + k, w * (1 - e)], ['fore' + k, w * e]] : [['up' + k, 1 - e], ['fore' + k, e * (1 - g)], ['twist' + k, e * g * (1 - h)], ['hand' + k, e * g * h]]; }
    if (limb === 'leg') { const A = B['thigh' + k], N = B['shin' + k], G = B['foot' + k], t = V().subVectors(N.o, A.o).normalize(), z = V().subVectors(G.o, N.o).normalize(), w = S(-0.12, 0.07, a2.subVectors(p, A.o).dot(t)), e = S(-0.05, 0.05, a2.subVectors(p, N.o).dot(a3.addVectors(t, z).normalize())), g = S(-0.035, 0.03, a2.subVectors(p, G.o).dot(z)); return e < 0.5 ? [['pel', 1 - w], ['thigh' + k, w * (1 - e)], ['shin' + k, w * e]] : [['thigh' + k, 1 - e], ['shin' + k, e * (1 - g)], ['foot' + k, e * g]]; }
    if (limb === 'foot') { const y = loc(B['foot' + k], p).y, h = S(0.0, 0.05, y), t = S(-0.014, 0.018, loc(B['toe' + k], p).z); return [['shin' + k, h], ['foot' + k, (1 - h) * (1 - t)], ['toe' + k, (1 - h) * t]]; }
    const y1 = loc(B.chest, p).y + D.waist, x1 = Math.abs(a4.x), side = a4.x > 0 ? 'L' : 'R', y0 = loc(B.pel, p).y + D.pel, x0 = a4.x;
    if (part === 'neck') { const a = S(D.neck - 0.045, D.neck - 0.005, y1), b = S(D.neck, D.neck + 0.05, y1); return [['chest', 1 - a], ['neck', a * (1 - b)], ['skull', b]]; }
    // the trunk: hips below, chest above, and between them the same mixture body.js builds it with; the seat gives with the thighs, the shoulder with the arm
    const s = S(D.waist - 0.05, D.chest, (y0 + y1) / 2), th = 0.45 * S(D.hipY + 0.02, D.hipY - 0.13, y0), l = S(-0.04, 0.04, x0), sh = 0.30 * S(D.sh * 0.72, D.sh * 1.2, x1) * S(D.shY - 0.11, D.shY - 0.01, y1) * s;
    return s > 0.5 ? [['pel', 1 - s], ['chest', s - sh], ['up' + side, sh]] : [['pel', (1 - s) * (1 - th)], ['chest', s], ['thighL', (1 - s) * th * l], ['thighR', (1 - s) * th * (1 - l)]];
  };
}
const turned = (a, b) => ((a - b) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
// what the arms do most decides how it is made: hanging a little away from the body, or bent as in running
const BIND = { rest: ({ lean: 0, side: 0, twist: 0, head: [0, 0, 0], armL: { u: [0.30, -1, 0.06], f: [0.16, -1, 0.34], h: [0.10, -1, 0.30], n: [-1, 0, 0], k: 'soft' }, armR: { u: [-0.30, -1, 0.06], f: [-0.16, -1, 0.34], h: [-0.10, -1, 0.30], n: [1, 0, 0], k: 'soft' }, legL: { t: [0.05, -1, 0.08], s: [0.03, -1, -0.06], toe: 0.10 }, legR: { t: [-0.05, -1, 0.08], s: [-0.03, -1, -0.06], toe: 0.10 }, wind: [0, 0, 0], blow: 0.12 }),
  gait: ({ lean: 0, side: 0, twist: 0, head: [0, 0, 0], armL: { u: [0.34, -1, 0.0], f: [0.10, -0.45, 1], h: [0.04, -0.40, 1], n: [-1, 0, 0], k: 'soft' }, armR: { u: [-0.34, -1, 0.0], f: [-0.10, -0.45, 1], h: [-0.04, -0.40, 1], n: [1, 0, 0], k: 'soft' }, legL: { t: [0.05, -1, 0.30], s: [0.03, -1, -0.34], toe: 0.06 }, legR: { t: [-0.05, -1, 0.30], s: [-0.03, -1, -0.34], toe: 0.06 }, wind: [0, 0, 0], blow: 0.12 }) };
function shape(who, bind) {
  return once(`rig ${who.id} ${bind}`, () => {
    const D = who.D, p = BIND[bind] || who.poses[bind], b = new Ink(); if (who.pictures) b.X = []; b.belongs = []; who.draw(b, bones(D, p));
    const st = posed(D, { ...p, air: 0 }), low = V(0, D.pel, 0).applyMatrix4(bones(D, p).pel).y - st.P.y, B = skeleton(D, st, frames(FIXED)), chains = {}, names = [...FIXED];
    for (const k in b.chains) { const c = b.chains[k], put = (P) => P.map(q => V(q.x, q.y - low, q.z)); if (c.ring) { const ring = c.ring.map(put), f = B[c.on], inv = f.q.clone().invert(), flat = c.flat || 1.2, at = ring.map(P => { const q = P[P.length - 1].clone().sub(f.o).applyQuaternion(inv); return Math.atan2(q.z * flat, q.x); }), ord = ring.map((_, i) => i).sort((i, j) => at[i] - at[j]); chains[k] = { ...c, flat, ring: ord.map(i => ring[i]), at: ord.map(i => at[i]) }; ring.forEach((P, i) => P.slice(1).forEach((_, j) => names.push(k + i + '_' + j))); } else { chains[k] = { ...c, pts: put(c.pts) }; c.pts.slice(1).forEach((_, j) => names.push(k + '_' + j)); } }
    const T = b.belongs, of = shares(D, B, chains), id = Object.fromEntries(names.map((n, i) => [n, i])), n = T.length, I = new Uint8Array(n * 4), W = new Uint16Array(n * 4), q = V(); if (names.length > 255) throw new Error(`rig.js: ${names.length} bones`);
    for (let i = 0; i < n; i++) { b.P[i * 3 + 1] -= low; q.fromArray(b.P, i * 3); let w = of(T[i], q).filter(a => a[1] > 0.004).sort((a, c) => c[1] - a[1]).slice(0, 4); const sum = w.reduce((a, c) => a + c[1], 0); let left = 65535; w.forEach(([m, v], j) => { if (id[m] === undefined) throw new Error('rig.js: no bone ' + m); const x = j === w.length - 1 ? left : Math.round(v / sum * 65535); left -= x; I[i * 4 + j] = id[m]; W[i * 4 + j] = x; }); if (chains[T[i]] && T[i] !== 'tie') b.W[i * 2] = 0; }
    const g = b.geometry(); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.boundingBox = new THREE.Box3(V(-0.9, -0.1, -0.9), V(0.9, 2.1, 0.9)); g.boundingSphere = new THREE.Sphere(V(0, 0.95, 0), 1.35); g.userData.rig = { D, B, chains, names, loose: who.loose }; return g;
  });
}

// ---------------------------------------------------------------- what hangs: every joint is a small weight on a string of fixed length
// It wants back to where it lies at rest, the air takes it along, the thighs push it. stiff: how fast it goes back (per second),
// down: how much it hangs from the world and not from the body, air: how much of the wind it takes
const HANG = { lock: { stiff: 9, down: 0.65, air: 2.4, damp: 4 }, tail: { stiff: 30, down: 0.15, air: 1.4, damp: 7 }, cord: { stiff: 3.5, down: 0.85, air: 4.5, damp: 2.6 }, tie: { stiff: 8, down: 0.7, air: 2.5, damp: 4 }, other: { stiff: 10, down: 0.5, air: 2, damp: 4 } };
// A skirt is a ring of such strings, but it cannot fold or fall through the legs: every pleat only swings outward and back in
// its own plane (al, one angle for each of its pieces), and never further in than the thighs leave room for. The thigh throws it
// up, it flies when the body drops, the pleats beside it are taken along like a tent over a pole
class Skirt {
  constructor(D, c, rows, B) {
    this.rows = rows; this.legs = c.legs || [[ 'thigh', 'shin', D.leg * 1.10 + 0.020, D.leg * 0.78 + 0.018, 6 ]]; this.open = c.open; const n = rows[0].n, f = B[c.on], inv = f.q.clone().invert(); this.on = c.on; this.n = n; this.g = V(); this.k = c.k ?? 62; this.damp = c.damp ?? 7.5;
    for (const R of rows) { R.skirt = true; const p = R.dir.reduce((a, d, i) => a.addScaledVector(d, R.len[i]), V()); R.out = V(p.x, 0, p.z); if (R.out.lengthSq() < 1e-6) R.out.set(R.root.x, 0, R.root.z); R.out.normalize(); R.lie = R.dir.map(d => Math.atan2(d.x * R.out.x + d.z * R.out.z, -d.y)); R.al = Float64Array.from(R.lie); R.va = new Float64Array(n); R.be = 0; R.vb = 0; R.min = new Float64Array(n); R.e = V(); R.s = V(); R.old = V(); R.vel = V(); R.fresh = true; }
    this.balls = [...SIDES.flatMap(([k]) => this.legs.flatMap(([a, b, r0, r1, m]) => Array.from({ length: m }, (_, i) => ({ a: a + k, b: b + k, t: i / (m - 1), r: mix(r0, r1, i / (m - 1)), p: V() }))))];
  }
  rest() { for (const R of this.rows) { R.al.set(R.lie); R.va.fill(0); R.be = R.vb = 0; R.fresh = true; } }
  step(F, dt, wind, time) {
    const q = F[this.on].q, g = this.g.set(0, -1, 0).applyQuaternion(q).multiplyScalar(0.35); g.y -= 0.65; g.normalize(); for (const b of this.balls) b.p.lerpVectors(F[b.a].o, F[b.b].o, b.t);
    const { rows, n } = this, m = rows.length;
    for (const R of rows) { R.e.copy(R.out).applyQuaternion(q); R.e.addScaledVector(g, -R.e.dot(g)).normalize(); R.s.crossVectors(g, R.e); a1.subVectors(R.x[0], R.old).divideScalar(dt); if (R.fresh) { a1.set(0, 0, 0); R.vel.set(0, 0, 0); R.fresh = false; } a2.subVectors(R.vel, a1).divideScalar(dt).clampLength(0, 26); R.vel.copy(a1); R.old.copy(R.x[0]);        // (a2: what it feels when its root is jerked)
      const puff = 0.6 + 0.4 * Math.sin(time * 2.3 + R.root.x * 11 + R.root.z * 7), we = wind.dot(R.e) * puff, ws = wind.dot(R.s) * puff;
      for (let j = 0; j < n; j++) { const c = Math.cos(R.al[j]), z = Math.sin(R.al[j]), pull = a2.dot(R.e) * c - a2.dot(g) * z, want = R.lie[j] + clamp(we * 0.055, -0.10, 0.42) * (0.55 + 0.45 * j); R.va[j] += dt * (this.k * (want - R.al[j]) - this.damp * R.va[j] + pull * 0.9); R.al[j] += dt * R.va[j]; }
      R.vb += dt * (this.k * (clamp(ws * 0.045, -0.35, 0.35) - R.be) - this.damp * R.vb + a2.dot(R.s) * 0.7); R.be = clamp(R.be + dt * R.vb, -0.6, 0.6); }
    // neighbours share what they do
    for (let j = 0; j < n; j++) { for (let i = 0; i < m; i++) rows[i].min[j] = rows[i].al[j] - rows[i].lie[j]; for (let i = 0; i < m; i++) { const A = rows[(i + m - 1) % m], C = rows[(i + 1) % m]; rows[i].al[j] = rows[i].lie[j] + mix(rows[i].min[j], (A.min[j] + C.min[j]) / 2, 0.30); } }
    for (let j = 0; j < n; j++) {
      for (const R of rows) { let lo = -0.35; const X = R.x[j], L = R.len[j], far = L * (j === n - 1 ? 1.0 : 1.5); for (const b of this.balls) { a1.subVectors(b.p, X); const d = Math.max(0, Math.abs(a1.dot(R.s)) - 0.035); if (d >= b.r) continue; const x = a1.dot(R.e), y = a1.dot(g), r = Math.sqrt(b.r * b.r - d * d), l = Math.hypot(x, y); if (l <= r + 1e-4) { if (y > -0.02) lo = Math.max(lo, Math.min(1.7, Math.atan2(x, y) + 1.45)); continue; } const reach = Math.sqrt(l * l - r * r), w = S(far * 1.35, far, reach); if (w > 0) lo = Math.max(lo, mix(-0.35, Math.min(1.75, Math.atan2(x, y) + Math.asin(r / l)), w)); } R.min[j] = lo; }
      // over the thigh it is drawn tight: what lies between two pleats that are pushed out goes out with them
      for (let k = 0; k < 4; k++) for (let i = 0; i < m; i++) { const A = rows[(i + m - 1) % m], C = rows[(i + 1) % m]; rows[i].min[j] = Math.max(rows[i].min[j], (A.min[j] + C.min[j]) / 2 - 0.05); }
      for (const R of rows) { if (R.al[j] < R.min[j]) { R.va[j] = Math.max(R.va[j], Math.min(5, (R.min[j] - R.al[j]) / dt * 0.35)); R.al[j] = R.min[j]; } a1.copy(g).multiplyScalar(Math.cos(R.al[j])).addScaledVector(R.e, Math.sin(R.al[j])).addScaledVector(R.s, R.be * (0.6 + 0.4 * j)).normalize(); R.x[j + 1].copy(R.x[j]).addScaledVector(a1, R.len[j]); } }
  }
}
const DOWN = V(0, -1, 0);
class Hanging {
  constructor({ D, B, chains, loose = 1 }) {
    this.D = D; this.loose = loose; this.rows = []; this.skirts = []; this.calm = 0;
    const row = (name, on, pts, kind) => { const f = B[on], inv = f.q.clone().invert(), x = pts.map(p => p.clone()), R = { name, on, kind, root: pts[0].clone().sub(f.o).applyQuaternion(inv), dir: [], abs: [], len: [], x, was: pts.map(p => p.clone()), q: [], n: pts.length - 1 }; for (let i = 0; i < R.n; i++) { const d = pts[i + 1].clone().sub(pts[i]); R.len.push(d.length()); d.normalize(); R.abs.push(d); R.dir.push(d.clone().applyQuaternion(inv)); R.q.push(Q()); } this.rows.push(R); return R; };
    for (const k in chains) { const c = chains[k], kind = c.swing || HANG[Object.keys(HANG).find(n => k.startsWith(n)) || 'other']; if (c.ring) this.skirts.push(new Skirt(D, c, c.ring.map((P, i) => row(k + i, c.on, P, kind)), B)); else row(k, c.on, c.pts, kind); }
    this.body = this.solid(D); for (const R of this.rows) R.near = this.body.map(b => R.x.map(p => Math.min(1.12, this.deep(b, B, p) * 0.98)));
  }
  rest(F) { for (const c of this.skirts) c.rest(); for (const R of this.rows) { this.lie(R, F); for (let i = 1; i <= R.n; i++) { R.x[i].copy(R.x[i - 1]).addScaledVector(this.want(R, F, i - 1), R.len[i - 1]); R.was[i].copy(R.x[i]); } } }
  // nothing that hangs goes through the body: the trunk and the head are three round things. What lies closer than that in the bound shape may stay as close
  solid(D) { return [['chest', D.chest - D.waist - 0.10, 0.122, 0.17, 0.094], ['chest', D.shY - D.waist - 0.045, 0.142, 0.105, 0.086], ['skull', 0.105, 0.070, 0.112, 0.088]].map(([on, y, w, h, d]) => ({ on, c: V(0, y, on === 'skull' ? -0.012 : -0.004), i: V(1 / w, 1 / h, 1 / (on === 'skull' ? d : d * this.loose)) })); }
  deep(b, F, p) { return a3.copy(p).sub(F[b.on].o).applyQuaternion(q1.copy(F[b.on].q).invert()).sub(b.c).multiply(b.i).length(); }
  out(R, F, i) { const p = R.x[i]; this.body.forEach((b, k) => { const l = this.deep(b, F, p), m = R.near[k][i]; if (l < m && l > 1e-4) { a3.multiplyScalar(m / l).divide(b.i).add(b.c).applyQuaternion(F[b.on].q).add(F[b.on].o); p.copy(a3); R.was[i].lerp(p, 0.5); } }); }
  lie(R, F) { R.x[0].copy(R.root).applyQuaternion(F[R.on].q).add(F[R.on].o); }
  want(R, F, i) { a1.copy(R.dir[i]).applyQuaternion(F[R.on].q).lerp(R.abs[i], R.kind.down).normalize(); return this.calm ? a1.lerp(DOWN, this.calm * 0.85).normalize() : a1; }
  step(F, dt, wind, time) {
    for (const R of this.rows) { this.lie(R, F); if (R.skirt) continue; const { stiff, air, damp } = R.kind, back = 1 - Math.exp(-stiff * dt), keep = Math.exp(-damp * dt);
      for (let i = 1; i <= R.n; i++) { const p = R.x[i], w = R.was[i], d = this.want(R, F, i - 1), vx = (p.x - w.x) * keep, vy = (p.y - w.y) * keep, vz = (p.z - w.z) * keep, g = 0.5 + 0.5 * Math.sin(time * 2.1 + R.root.x * 9 + i * 0.7) + 0.35 * Math.sin(time * 5.3 + R.root.x * 23 + i), k = air * dt * dt * (0.55 + 0.45 * g) * (0.4 + 0.6 * i / R.n);
        w.copy(p); p.x += vx + wind.x * k; p.y += vy + wind.y * k; p.z += vz + wind.z * k; a2.copy(R.x[i - 1]).addScaledVector(d, R.len[i - 1]); p.lerp(a2, back / (1 + 0.6 * (i - 1))); } }
    this.fix(); for (const R of this.rows) if (!R.skirt) for (let i = 1; i <= R.n; i++) this.out(R, F, i); this.fix(); for (const c of this.skirts) c.step(F, dt, wind, time);
  }
  fix() { for (const R of this.rows) if (!R.skirt) for (let i = 1; i <= R.n; i++) { a2.subVectors(R.x[i], R.x[i - 1]); const l = a2.length(); if (l > 1e-6) R.x[i].copy(R.x[i - 1]).addScaledVector(a2, R.len[i - 1] / l); } }
  // each piece turned from how it lay in the bound shape to how it lies now
  place(F) { for (const R of this.rows) { const base = F[R.on].q; for (let i = 0; i < R.n; i++) { a2.subVectors(R.x[i + 1], R.x[i]).normalize(); const f = F[R.name + '_' + i] || (F[R.name + '_' + i] = { o: V(), q: Q() }); f.o.copy(R.x[i]); f.q.setFromUnitVectors(a3.copy(R.dir[i]).applyQuaternion(base), a2).multiply(base); } } }
}

// ---------------------------------------------------------------- somebody
class Skel { constructor(n) { const s = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4); this.bones = []; this.boneInverses = []; this.boneMatrices = new Float32Array(s * s * 4); this.boneTexture = new THREE.DataTexture(this.boneMatrices, s, s, THREE.RGBAFormat, THREE.FloatType); this.boneTexture.needsUpdate = true; this.frame = -1; } update() {} computeBoneTexture() { return this; } dispose() {} }
const GAIT = new Set(Object.keys(CLIPS)), ONE = V(1, 1, 1), ROUGH = { rate: 120 }, ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };

export function alive(who, { live = [[0, 'stand']], bind, face, beat = 0.6, wind = [0, 0, 0], more } = {}) {
  const D = who.D, runs = live.some(l => GAIT.has(l[1]) && l[1] !== 'idle'), g = shape(who, bind || (runs ? 'gait' : 'rest')), { B, chains, names } = g.userData.rig, sk = new Skel(names.length), paint = who.skin || (() => SKIN()), o = drawn(g, who.id, paint(face), sk);
  o.userData.face = (m) => { o.children[0].material = paint(m); }; o.userData.size = who.size || [0.6, 1.7, 0.6]; o.userData.hip = D.hipY; o.userData.more = more;
  const F = frames(FIXED), hang = new Hanging(g.userData.rig), st = held({ t: null }), now = new Stance(), A = new Stance(), C = new Stance(), poses = {}, blow = V(), inv = names.map(n => null), m = new M4(), qi = Q(), sc = ONE, t0 = V();
  hang.place(F); const B0 = { ...B }; { const h = new Hanging(g.userData.rig); h.place(B0); } names.forEach((n, i) => { inv[i] = { o: B0[n].o.clone(), q: B0[n].q.clone().invert() }; });
  const track = live.map(([b, what, q = {}], i) => ({ b, what, q, over: q.over ?? 1.2 }));
  // the pleated skirt it wears: hung from the hips, with the thighs and shins under it; hands and forearms press it in. It feels the air of its own way forward, and when the whole figure is turned round it comes after
  const worn = who.skirt ? new Pleated(who.skirt) : null, joints = { o: F.pel.o, q: F.pel.q, legs: SIDES.map(([k]) => ['thigh', 'shin', 'foot'].map(n => F[n + k].o)), arms: SIDES.map(([k]) => ['fore' + k, 'hand' + k, `finger${k}12`].map(n => F[n].o)) }, arm = [V(), V(), V()], air = V(), way = held({ y: null }); if (worn) o.add(worn.object);
  const pace = (b) => (o.userData.gone(b) - o.userData.gone(b - 0.05)) / (0.05 * beat), turnedBy = () => { o.getWorldQuaternion(qi); const y = Math.atan2(2 * (qi.w * qi.y + qi.x * qi.z), 1 - 2 * (qi.x * qi.x + qi.y * qi.y)), d = way.y === null ? 0 : turned(y, way.y + Math.PI) - Math.PI; way.y = y; return Math.abs(d) < 0.6 ? d : 0; };
  // one entry of the track at beat b
  const one = (e, b, out) => { const q = e.q; if (GAIT.has(e.what)) { stepped(D, e.what, (q.from || 0) + (b - e.b) * (q.turns ?? 0.5), out); if (q.amp !== undefined) out.blend(poses.still || (poses.still = posed(D, who.poses.stand)), out, q.amp); } else { const key = e.what + track.indexOf(e); out.copy(poses[key] || (poses[key] = posed(D, { ...who.poses[e.what], ...q }))); }
    if (q.wind) out.wind.set(...q.wind); return out; };
  const stance = (b) => { let i = track.length - 1; while (i > 0 && b < track[i].b) i--; const e = track[i], t = i ? (b - e.b) / e.over : 1; one(e, b, now); if (who.blown) { const on = (e) => GAIT.has(e.what) ? 0 : 1; hang.calm = i ? mix(on(track[i - 1]), on(e), ease(t)) : on(e); } if (t < 1) { one(track[i - 1], b, A); C.copy(now); now.blend(A, C, ease(t), { head: ease(t * 1.35), arms: ease(t * 1.12 - 0.06) }); } if (o.userData.more) o.userData.more(now, b);
    // breath, and the weight that is never quite still
    const s = b * beat, k = GAIT.has(e.what) ? 0.25 : 1; now.top(q1.setFromAxisAngle(a1.set(1, 0, 0), -0.010 * k * Math.sin(s * 1.75)).multiply(q2.setFromAxisAngle(a1.set(0, 0, 1), 0.008 * k * Math.sin(s * 0.62))), qi.setFromAxisAngle(a1.set(1, 0, 0), 0.010 * k * Math.sin(s * 0.9 + 1)).multiply(q2.setFromAxisAngle(a1.set(0, 1, 0), 0.020 * k * Math.sin(s * 0.43)))); for (const [n] of SIDES) now['arm' + n].up += 0.003 * k * Math.sin(s * 1.75); return now; };
  // the bones at beat b; arms that would hang in the skirt give it room
  const stand = (b) => { const s = stance(b); skeleton(D, s, F); if (!worn) return; let moved = false; SIDES.forEach(([k], i) => { const a = s['arm' + k], [e, w, h] = arm.map((v, j) => v.copy(joints.arms[i][j])); if (yields(joints, arm, who.skirt)) { moved = true; a.u.copy(e).sub(F['up' + k].o).normalize(); a.f.copy(w).sub(e).normalize(); } }); if (moved) skeleton(D, s, F); };
  const step = (b, dt, cloth = dt, o) => { stand(b); const s = b * beat; blow.set(...wind).addScaledVector(now.wind, 40); blow.x += 0.9 * (Math.sin(s * 1.3) + 0.4 * Math.sin(s * 3.1)); blow.z += 0.6 * Math.sin(s * 1.1 + 2); hang.step(F, dt, blow, s); if (worn && cloth) { air.copy(blow); air.z = Math.min(air.z, -pace(b)); worn.step(joints, cloth, air, s, o); } };
  o.userData.play = (b) => { if (!o.visible) { st.t = null; return; } const s = b * beat; let dt = st.t === null ? 9 : s - st.t; if (Math.abs(dt) < 1e-6) return;
    // entered from somewhere else: a little while is lived through first, so that hair and cloth already swing
    if (dt < 0 || dt > 0.25) { stand(b - 0.9 / beat); hang.rest(F); if (worn) { worn.rest(joints, { quiet: 10 }); way.y = null; turnedBy(); } for (let i = 1; i <= 54; i++) { const near = i > 48; step(b + (i - 54) / 60 / beat, 1 / 60, near ? 1 / 60 : i % 2 ? 0 : 1 / 30, near ? undefined : ROUGH); } } else { const n = Math.max(1, Math.round(dt * 60)), o = worn && { spin: turnedBy() / n }; for (let i = 1; i <= n; i++) step(b - (n - i) * dt / n / beat, dt / n, dt / n, o); }
    st.t = s; if (worn) worn.show(); hang.place(F); const E = sk.boneMatrices; for (let i = 0; i < names.length; i++) { const f = F[names[i]], z = inv[i]; qi.multiplyQuaternions(f.q, z.q); t0.copy(z.o).applyQuaternion(qi).negate().add(f.o); m.compose(t0, qi, sc).toArray(E, i * 16); } sk.boneTexture.needsUpdate = true; };
  // how far its feet have carried it by beat b, in metres of its own size: moved on by this, straight ahead (+z), it does not slide
  const rate = track.map(e => GAIT.has(e.what) ? (CLIPS[e.what].way || 0) * D.hipY * (e.q.turns ?? 0.5) * (e.q.amp ?? 1) : 0);
  o.userData.gone = (b) => { let m = 0; track.forEach((e, i) => { const x = Math.min(b, track[i + 1] ? track[i + 1].b : b) - e.b; if (x <= 0) return; const t = i ? clamp(x / e.over) : 1; m += rate[i] * x; if (i) m += (rate[i - 1] - rate[i]) * e.over * (t - t ** 4 * (t * (t - 3) + 2.5)); }); return m; };
  o.userData.at = (name, p, x = 0, y = 0, z = 0) => o.localToWorld(p.set(x, y, z).applyQuaternion(F[name].q).add(F[name].o));
  o.userData.play(live[0][0]); return o;
}
