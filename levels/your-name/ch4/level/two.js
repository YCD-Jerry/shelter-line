// The two of them, in the front of the picture: each time one step nearer. Where they stand in it is said here and nowhere else.
// They are grown up now: he in his grey suit, looking for work; she in a pale coat, and in spring in a cardigan.
import { mitsuha, taki, SHE, HE } from 'places/duo.js';
import { treads } from 'places/treads.js';
import { stand } from 'places/stand.js';
import { PI } from 'places/land.js';
import { posAt } from 'engine/path.js';
import { LIFE } from 'places/size.js';
import { rimmed } from './library.js';
import { smooth } from 'models/core.js';
import { Quaternion, Vector3 } from 'three';

const him = (pose = 'back') => taki({ look: 'suit', pose }), her = (pose = 'back', look = 'adult') => mitsuha({ look, pose });
// somebody who runs along with the line, on its far side: `lead` metres ahead of it
const beside = (W, F, o, b0, b1, lead) => { const p0 = F.at(0, 0), s = F.face - 2.6, on = (b) => b > b0 - 1 && b < b1 + 1, along = (h) => (h.x - p0.x) * Math.sin(F.RY) + (h.z - p0.z) * Math.cos(F.RY) + lead; o.scale.setScalar(LIFE); W.add(o, p0.x, p0.z, { ry: F.RY });
  o.userData.where = (b) => on(b) ? F.at(along(posAt(b)), s) : null;      // (so places/folk.js knows whom of the passers-by not to put there)
  W.each((b, dt, t, h) => { o.visible = on(b); if (!o.visible) return; const u = along(h), q = F.at(u, s); o.position.x = q.x; o.position.z = q.z; o.userData.ran(u); }); };

export const TWO = {
  // the morning: he stands between the table and the window, as big as a hill, and looks into his hand, and there is nothing in it
  flat: (W, F) => { const o = taki({ look: 'desk', pose: 'palm', faces: ['closed'] }), q = F.at(F.END + 5.5, 6); W.each((b) => { o.userData.face('calm', b); if (F.gone !== undefined) o.visible = b < F.gone; }); o.scale.setScalar(30); o.userData.big = true; W.add(o, q.x, q.z, { y: F.FLOOR - 9.6, ry: F.RY + Math.PI }); },
  // the footbridge, snow in the air: they pass each other under their umbrellas at the far rail; both slow down, neither looks round. F: what the bridge gives back
  bridge: (W, F, b) => { const u0 = F.len * 0.5; for (const [o, e, ry] of [[him('umbrella'), 1, 0], [her('umbrella', 'coat'), -1, Math.PI]]) { o.scale.setScalar(LIFE); const s = Math.max(F.right(u0 - 15), F.right(u0), F.right(u0 + 15)) - 1.3 - (e > 0 ? 2.1 : 0), q = F.at(u0, s); W.add(o, q.x, q.z, { ry: F.RY + ry }); W.each((t) => { if (Math.abs(t - b) > 16) return; const d = t - b, k = Math.sign(d) * (Math.abs(d) < 3 ? 0.45 * Math.abs(d) : 1.35 + 0.9 * (Math.abs(d) - 3)), p = F.at(u0 + e * k, s); o.position.x = p.x; o.position.z = p.z; }); } },
  // the big crossing: she is in the crowd, going the other way
  shibuya: (W, F) => { const o = her('back'), u = F.len * 0.5 - 6, q = F.at(u, F.right ? F.right(u) + 1.6 : 10); o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: F.RY + 0.6 }); },
  // the reading room: he sits at the end of the table, as big as a hill, over the book
  album: (W, F) => { const o = taki({ look: 'desk', pose: 'read', face: 'closed' }), q = F.at(F.HE.u, F.HE.s); o.scale.setScalar(75); o.userData.big = true; rimmed(o, 1, 1.16); W.add(o, q.x, q.z, { y: F.FLOOR - 34, ry: F.RY + Math.PI }); },
  // spring: he leans on the wall over the moat, and looks at a whole city full of flowers
  blossom: (W) => stand(W, him('back'), { b: 121.5, x: 0.91, head: 0.24, foot: 1.12, face: -14 }),
  // a morning like every morning: he stands on the moving stairs among the others, his back to us, and goes up
  hall: (W, C) => C.ride(him('back'), 0, 143.4),
  // out of the station into the light, each at their own end of the city: they run beside the line, over there by the doors
  hers: (W, F, b0, b1) => beside(W, F, her('run'), b0, b1, 6), his: (W, F, b0, b1) => beside(W, F, him('run'), b0, b1, 6),
  // two trains, side by side: he at our door with his back to us, she at the door across from it, behind the glass, looking at him
  trains: (W, T) => {
const her = mitsuha({ look: 'adult', pose: 'stand', face: 'wide', faces: ['calm'] }), his = taki({ look: 'suit', pose: 'stand', face: 'wide' }); T.near(her, { until: 164 }); T.near(his, { from: 164 }); W.each((b) => { her.userData.face(b < 162.4 ? 'calm' : 'wide', b); his.userData.face('wide', b); });
    T.front(taki({ look: 'suit', pose: 'stand' }), { until: 164 }); T.front(mitsuha({ look: 'adult', pose: 'stand' }), { from: 164, tall: 1.56 });
  },
  // the stairs. She comes down them, he goes up; they pass each other and do not look. He stops first, up there; she is down already.
  // He turns and calls; and then we see her face. Measured from where the line stops: l to the left, i into the picture
  stairs: (W, B0, stop, hill) => {
    const s0 = posAt(stop), FL = 1.79, FI = 7.35, DEEP = 0.62, HIGH = 0.40, at = (l, i) => ({ x: s0.x + (i + l) * Math.SQRT1_2, z: s0.z + (i - l) * Math.SQRT1_2 }), step = (n) => FI + (n + 0.5) * DEEP, high = (n) => Math.min(hill.HT, Math.max(0, n + 1) * HIGH), ground = (i) => i > FI ? Math.min(hill.HT, Math.ceil((i - FI) / DEEP) * HIGH) : 0, UP = PI / 4, S = 2.4;
    // They walk: one step after the other, no more than one and a half to a beat, or it would be a run. So each sets out as early as that takes.
    // feet: [[i, y], ...] where one foot after the other comes down (treads.js); round(b): how far the walk has gone round; before(b): [l, i, turn, way still to go] on the flat, until the first of them.
    // Having arrived it stands; from `turn` on it looks round by `by`, one foot after the other, the head first, and comes into the pose `to`, at i1. One figure all the time, so nothing jumps
    const R0 = 10.175, act = (make, D, to, { feet, up, l, turn, look, by, i1, round, before, since, face }) => {
      const e = up ? 1 : -1, T = treads(D, feet.map(([i, y]) => [e * i / S, y / S]), { r: R0, side: 1, up, walk: true }), r1 = round(T.end), run = make([[T.end - 0.4, 'stand', { over: 1.1 }], ...to ? [[r1(turn + 0.9), to, { over: 1.3 }]] : []]), on = (r) => smooth((r - R0 + 0.28) / 0.28) * (1 - smooth((r - T.end) / 0.6));
      let u = 0; const yaw = new Quaternion(), UPW = new Vector3(0, 1, 0); run.scale.setScalar(S); W.add(run, s0.x, s0.z); run.userData.under((st, r) => { T.feet(st, r, on(r)); if (u <= 0 || u >= 1) return;
        for (const [k, a] of [['legL', 0.05], ['legR', 0.5]]) { const q = Math.sin(PI * Math.min(1, Math.max(0, (u - a) / 0.45))) * 0.24; st[k].t.z += q; st[k].t.normalize(); st[k].z.z -= q * 1.3; st[k].z.normalize(); } st.head.premultiply(yaw.setFromAxisAngle(UPW, Math.sign(by) * 0.55 * Math.sin(PI * u))); });
      const q1 = at(l, i1), y1 = ground(i1), sT = T.root(T.end + 9);
      W.each((b) => { run.visible = b > since; if (!run.visible) return; const r = r1(b), w = before?.(b, run.userData.pace * S), [s, y] = T.root(w ? 0 : r), q = w ? at(w[0], w[1]) : at(l, e * s * S), k = smooth((b - turn) / 1.6), x = (a, z) => a + (z - a) * k; u = Math.min(1, Math.max(0, (b - turn) / 1.6));
        run.position.set(x(q.x, q1.x), w ? 0 : x(y * S, y1), x(q.z, q1.z)); run.rotation.y = w ? UP + w[2] : look + by * k; run.userData.play(w ? R0 - w[3] : r); face(run, b); }); };
    // so many rounds from beat b0 to b1, at first a in a beat and at last z, slowing down over the last `over` beats; after that at the pace of somebody who stands and breathes
    const going = (b0, b1, z, over) => (end) => { const n = end - R0, a = (n - z * over / 2) / (b1 - b0 - over / 2); return (b) => { const x = b - b0, x1 = b1 - b0, k = Math.max(0, x - x1 + over); return R0 + (x < x1 ? a * x - (a - z) * k * k / 2 / over : n + 0.7 * (x - x1)); }; };
    // he: out of the street in a bend, and up the steps, slower and slower
    { const l = FL - 2.85, t0 = stop - 14.5, t1 = stop - 6.4, P = [[FL + 14, 1], [l, 2.2], [l, FI - 0.3]], bend = (u) => [0, 1].map(k => (1 - u) ** 2 * P[0][k] + 2 * u * (1 - u) * P[1][k] + u * u * P[2][k]), far = [0]; for (let i = 1; i <= 80; i++) { const a = bend((i - 1) / 80), b = bend(i / 80); far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      const before = (b, pace) => { if (b >= t1) return null; const s = far[80] * Math.max(0, (b - t0) / (t1 - t0)); let i = 0; while (i < 79 && far[i + 1] < s) i++; const u = (i + (s - far[i]) / (far[i + 1] - far[i])) / 80, p = bend(u), q = bend(u + 0.002); return [p[0], p[1], Math.atan2(q[0] - p[0], q[1] - p[1]), (far[80] - s) / pace]; };
      act((then) => taki({ look: 'suit', pose: 'walk', then, faces: ['wide', 'call', 'smile'] }), HE, 'reach', { feet: [...Array.from({ length: 17 }, (_, j) => [step(j - 1), high(j - 1)]), [step(15), high(15)]], up: true, l, since: t0, before, round: going(t1, stop + 7.2, 0.5, 4), turn: stop + 8.2, look: UP, by: PI - 0.05, i1: FI + 9.72, face: (o, b) => o.userData.face(b < stop + 8.2 ? 'calm' : b < stop + 9.8 ? 'wide' : b < stop + 12.5 ? 'call' : 'smile', b) }); }
    // she: down the whole flight
    act((then) => mitsuha({ look: 'adult', pose: 'walk', then, faces: ['wide', 'tears'] }), SHE, null, { feet: [...Array.from({ length: 44 }, (_, j) => [step(43 - j), high(43 - j)]), [FI - 0.38, 0], [FI - 0.87, 0], [FI - 0.87, 0]], up: false, l: FL + 0.95, since: stop - 24, round: going(stop - 23.6, stop + 7.9, 0.6, 2), turn: stop + 9.4, look: UP + PI, by: PI - 0.30, i1: FI - 0.75, face: (o, b) => o.userData.face(b < stop + 9.4 ? 'calm' : b < stop + 12 ? 'wide' : 'tears', b) });
    const h = at(FL + 0.35, FI - 0.65), q = at(FL - 2.75, FI + 8.8); return { hers: [h.x, 2.2, h.z], his: [q.x, ground(FI + 9.9) + 1.2 * S, q.z], across: [-Math.SQRT1_2, Math.SQRT1_2] };
  },
};
