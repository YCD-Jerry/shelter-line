// Feet that stand where they are put, for somebody on the bones of rig.js who runs up or down a stair: every foot comes down on a step
// of its own, stays there while the body goes over it, and swings past the edge of the next one. Trunk, arms and head go on as in the run.
//   const T = treads(D, [[s, y], ...], { r, side, up: true });      o.userData.under((stance, round) => T.feet(stance, round, share));
//   D       the measures of the figure (duo.js: SHE, HE). All lengths here are its own: what is seen, divided by its scale
//   places  where one foot after the other goes, half a round apart: s: the middle of the step, along the way; y: how high it is. The last two side by side
//   r       the round in which the body is over the first of them; side: which foot that is: 1 left, -1 right (in the runs of runs.js the left foot has the body over it at 0.28, the right at 0.78; in the walks of moves.js at 0.175 and 0.675)
//   walk    they walk up or down it, at two steps a second or less, and do not run
//   share   0: the legs as in the run, 1: on the steps
//   T.root(r)     where the figure itself is by then: [s, y]      T.end: the round in which it has arrived
import * as THREE from 'three';
import { V } from './ink.js';

const { sin, cos, max, min, sqrt, PI, floor } = Math, clamp = (t) => max(0, min(1, t)), S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, X = V(1, 0, 0), E = new THREE.Euler(), Q = () => new THREE.Quaternion();
// up:    the foot is set down flat and pushes off from the ball; the trunk leans into the hill
// down:  the ball comes first, the heel after; the knees stay soft, the trunk upright, the eyes on the steps
//   on: how much of a round a foot stands; ahead: how far the body is before the ankle in the middle of that; hip: how high the hip is over the step, in leg lengths
//   roll: how far the heel is up when the foot is set down and when it leaves; flat, heel: until when it has come down, from when on it rises; lift, reach: how the foot swings, up and along, at the start and at the end
//   pel, chest, head: how far they lean forward; keep: how much stays of the run's own turns
const WAYS = {
  up: { on: 0.56, ahead: 0.06, hip: 0.94, roll: [0.02, 0.62], flat: 0.1, heel: 0.52, lift: [0.22, 0.15], reach: [-0.05, -0.11], pel: 0.16, chest: 0.30, head: -0.04, keep: 0.55 },
  down: { on: 0.54, ahead: 0.02, hip: 0.925, roll: [0.50, 0.42], flat: 0.42, heel: 0.62, lift: [0.09, 0.19], reach: [0.05, -0.09], pel: 0.02, chest: 0.06, head: 0.16, keep: 0.55 },
};

// and for somebody who walks: the leg that carries is nearly straight, the trunk upright, the feet stay close to the steps
const WALKS = {
  up: { on: 0.62, ahead: 0.045, hip: 0.968, roll: [0.02, 0.58], flat: 0.1, heel: 0.55, lift: [0.13, 0.10], reach: [-0.04, -0.08], pel: 0.03, chest: 0.04, head: 0.08, keep: 0.45 },
  down: { on: 0.60, ahead: 0.02, hip: 0.945, roll: [0.36, 0.50], flat: 0.36, heel: 0.60, lift: [0.05, 0.12], reach: [0.05, -0.07], pel: -0.02, chest: -0.04, head: 0.12, keep: 0.45 },
};

export function treads(D, places, { r: r0, side: first = 1, up = true, walk = false }) {
  const W = (walk ? WALKS : WAYS)[up ? 'up' : 'down'], L1 = D.hipY - D.knee, L2 = D.knee - D.ank, ball = 0.43 * D.foot, last = places.length - 1, end = r0 + last / 2, hipH = W.hip * D.hipY;
  const plants = places.map(([s, y], j) => ({ r: r0 + j / 2, s: s - 0.23 * D.foot, y, side: j % 2 ? -first : first, over: j < last - 1 ? W.ahead : 0 })), legs = [['legL', 1], ['legR', -1]].map(([k, side]) => ({ k, side, P: plants.filter(p => p.side === side) }));
  // evenly from foot to foot, the corners rounded
  const line = (r) => { const x = max(0, min(last, (r - r0) * 2)), i = min(last - 1, floor(x)), a = plants[i], b = plants[i + 1], t = x - i; return [mix(a.s + a.over, b.s + b.over, t), mix(a.y, b.y, t)]; };
  const root = (r) => { let s = 0, y = 0; for (let i = -3; i <= 3; i++) { const p = line(r + i / 14); s += p[0] / 7; y += p[1] / 7; } return [s, y]; };
  // the ankle over a foot that stands with its ball on the step, the heel lifted by a
  const over = (p, a) => [p.s + ball - ball * cos(a) + D.ank * sin(a), p.y + D.ank * cos(a) + ball * sin(a)], bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  // -> [s, y, how far the heel is up, how far the toes are bent against the foot]
  const foot = (P, r) => {
    let j = 0; while (j < P.length - 1 && r >= P[j + 1].r - W.on / 2) j++; const p = P[j], t = (r - p.r) / W.on + 0.5, stays = j === P.length - 1;
    if (t <= 1 || stays) { const x = clamp(t), roll = W.roll[0] * (1 - S(0, W.flat, x)) + (stays ? 0 : W.roll[1] * S(W.heel, 1.02, x)); return [...over(p, roll), roll, roll]; }
    const z = P[j + 1], u = clamp((r - p.r - W.on / 2) / (z.r - p.r - W.on)), A = over(p, W.roll[1]), B = over(z, W.roll[0]), v = 0.5 * u + 0.5 * u * u * (3 - 2 * u);
    return [bez(A[0], A[0] + W.reach[0], B[0] + W.reach[1], B[0], v), bez(A[1], A[1] + W.lift[0], B[1] + W.lift[1], B[1], v), mix(W.roll[1], W.roll[0], v) + (up ? 0.25 : 0.1) * sin(PI * v), 0.5 * (1 - S(0, 0.3, u))]; };
  const h = V(), a = V(), d = V(), n = V(), t = V(), z = V(), q = Q(), lean = (x) => q.setFromAxisAngle(X, x);
  const feet = (st, r, k = 1) => {
    if (k <= 0) return; const [s0, y0] = root(r);
    st.pel.slerp(lean(W.pel), (1 - W.keep) * k); st.chest.slerp(lean(W.chest), (1 - W.keep) * k); st.head.slerp(lean(W.head), 0.6 * k);
    st.P.set(mix(st.P.x, st.P.x * 0.5, k), mix(st.P.y, hipH + D.pel - D.hipY, k), mix(st.P.z, 0, k));
    for (const { k: name, side, P } of legs) { const [s, y, roll, toes] = foot(P, r), l = st[name];
      h.set(side * D.hip, D.hipY - D.pel, 0).applyQuaternion(st.pel).add(st.P); a.set(side * D.hip * 0.80, y - y0, s - s0); d.subVectors(a, h); let far = d.length(); const most = (L1 + L2) * 0.9985; if (far > most) { d.multiplyScalar(most / far); far = most; }
      // hip, knee and ankle are a triangle; the knee points forward and a little out
      const c = (L1 * L1 + far * far - L2 * L2) / (2 * far), e = sqrt(max(0, L1 * L1 - c * c)); d.divideScalar(far); n.set(side * 0.10, 0, 1).addScaledVector(d, -(side * 0.10 * d.x + d.z)).normalize();
      t.copy(d).multiplyScalar(c).addScaledVector(n, e); z.copy(d).multiplyScalar(far).sub(t).normalize(); l.t.lerp(t.normalize(), k).normalize(); l.z.lerp(z, k).normalize();
      l.foot.slerp(q.setFromEuler(E.set(roll, side * 0.07, 0, 'YXZ')), k); l.toe.slerp(q.setFromEuler(E.set(roll - toes, side * 0.07, 0, 'YXZ')), k); }
  };
  return { root, feet, end };
}
