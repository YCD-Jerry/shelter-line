// The two of them, in the front of the picture: each time one step nearer. Where they stand in it is said here and nowhere else.
// They are grown up now: he in his grey suit, looking for work; she in a pale coat, and in spring in a cardigan.
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { PI } from 'places/land.js';
import { posAt } from 'engine/path.js';
import { LIFE } from 'places/size.js';
import { rimmed } from './library.js';

const him = (pose = 'back') => taki({ look: 'suit', pose }), her = (pose = 'back', look = 'adult') => mitsuha({ look, pose });
// somebody who runs along with the line, on its far side: `lead` metres ahead of it
const beside = (W, F, o, b0, b1, lead) => { const p0 = F.at(0, 0), s = F.face - 2.6; o.scale.setScalar(LIFE); W.add(o, p0.x, p0.z, { ry: F.RY }); W.each((b, dt, t, h) => { o.visible = b > b0 - 1 && b < b1 + 1; if (!o.visible) return; const u = (h.x - p0.x) * Math.sin(F.RY) + (h.z - p0.z) * Math.cos(F.RY) + lead, q = F.at(u, s); o.position.x = q.x; o.position.z = q.z; o.userData.step?.(b * 2); }); };

export const TWO = {
  // the morning: he stands between the table and the window, as big as a hill, and looks into his hand, and there is nothing in it
  flat: (W, F) => { const o = taki({ look: 'suit', pose: 'palm', faces: ['closed'] }), q = F.at(F.END + 5.5, 6); W.each((b) => { o.userData.face('calm', b); if (F.gone !== undefined) o.visible = b < F.gone; }); o.scale.setScalar(30); o.userData.big = true; W.add(o, q.x, q.z, { y: F.FLOOR - 9.6, ry: F.RY + Math.PI }); },
  // the footbridge, snow in the air: they pass each other under their umbrellas at the far rail; both slow down, neither looks round. F: what the bridge gives back
  bridge: (W, F, b) => { const u0 = F.len * 0.5; for (const [o, e, ry] of [[him('umbrella'), 1, 0], [her('umbrella', 'coat'), -1, Math.PI]]) { o.scale.setScalar(LIFE); const s = Math.max(F.right(u0 - 15), F.right(u0), F.right(u0 + 15)) - 1.3 - (e > 0 ? 0.9 : 0), q = F.at(u0, s); W.add(o, q.x, q.z, { ry: F.RY + ry }); W.each((t) => { if (Math.abs(t - b) > 16) return; const d = t - b, k = Math.sign(d) * (Math.abs(d) < 3 ? 0.45 * Math.abs(d) : 1.35 + 0.9 * (Math.abs(d) - 3)), p = F.at(u0 + e * k, s); o.position.x = p.x; o.position.z = p.z; }); } },
  // the big crossing: she is in the crowd, going the other way
  shibuya: (W, F) => { const o = her('back'), u = F.len * 0.5 - 6, q = F.at(u, F.right ? F.right(u) + 1.6 : 10); o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: F.RY + 0.6 }); },
  // the reading room: he sits at the end of the table, as big as a hill, over the book
  album: (W, F) => { const o = taki({ look: 'suit', pose: 'read', face: 'closed' }), q = F.at(F.HE.u, F.HE.s); o.scale.setScalar(75); o.userData.big = true; rimmed(o, 1, 1.16); W.add(o, q.x, q.z, { y: F.FLOOR - 34, ry: F.RY + Math.PI }); },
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
    const s0 = posAt(stop), FL = 1.79, FI = 7.35, at = (l, i) => ({ x: s0.x + (i + l) * Math.SQRT1_2, z: s0.z + (i - l) * Math.SQRT1_2 }), ground = (i) => i > FI ? Math.min(hill.HT, Math.ceil((i - FI) / 0.62) * 0.40) : 0, UP = PI / 4, S = 2.4;
    const cast = (list) => list.map((o) => { o.scale.setScalar(S); return W.add(o, s0.x, s0.z); });
    // way: [[beat, l, i], ...], then they stand; from `turn` on they look round by `by`
    const act = ([run, wait, end], way, turn, look, by, face) => { const z = way[way.length - 1]; W.each((b) => { let n = 1; while (n < way.length - 1 && b > way[n][0]) n++; const [b0, l0, i0] = way[n - 1], [b1, l1, i1] = way[n], k = Math.max(0, Math.min(1, (b - b0) / (b1 - b0))), l = l0 + (l1 - l0) * k, i = i0 + (i1 - i0) * k, q = at(l, i), y = ground(i), go = b < z[0], t = Math.max(0, Math.min(1, (b - turn) / 1.4)), e = t * t * (3 - 2 * t);
      run.visible = go && b > way[0][0]; wait.visible = !go && b < turn; end.visible = !go && b >= turn; for (const o of [run, wait, end]) o.position.set(q.x, y, q.z); run.rotation.y = UP + Math.atan2(l1 - l0, i1 - i0); if (go) run.userData.step(b * 1.6); wait.rotation.y = look; end.rotation.y = look + by * e; face(end, b); }); };
    act(cast([him('run'), him('back'), taki({ look: 'suit', pose: 'reach', face: 'wide', faces: ['call', 'smile'] })]), [[stop - 6, FL + 14, 1], [stop - 1.7, FL - 2.85, FI - 2.0], [stop + 6.4, FL - 2.85, FI + 9.9]], stop + 8, UP, PI - 0.05, (o, b) => o.userData.face(b < stop + 9 ? 'wide' : b < stop + 12.5 ? 'call' : 'smile', b));
    act(cast([her('run'), mitsuha({ look: 'adult', pose: 'stand', face: 'calm' }), mitsuha({ look: 'adult', pose: 'stand', face: 'wide', faces: ['tears'] })]), [[stop - 7, FL + 2.0, FI + 25.8], [stop + 6.2, FL + 1.9, FI - 0.75]], stop + 9.4, UP + PI, 0.85, (o, b) => o.userData.face(b < stop + 12 ? 'wide' : 'tears', b));
    const h = at(FL + 1.35, FI - 0.65), q = at(FL - 2.75, FI + 8.8); return { hers: [h.x, 2.2, h.z], his: [q.x, ground(FI + 9.9) + 1.2 * S, q.z], across: [Math.SQRT1_2, -Math.SQRT1_2] };
  },
};
