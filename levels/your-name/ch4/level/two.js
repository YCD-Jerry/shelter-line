// The two of them, in the front of the picture: each time one step nearer. Where they stand in it is said here and nowhere else.
// They are grown up now: he in his grey suit, looking for work; she in a pale coat, and in spring in a cardigan.
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { midline } from 'places/land.js';

const him = (pose = 'back') => taki({ look: 'suit', pose }), her = (pose = 'back', look = 'adult') => mitsuha({ look, pose });
// somebody who walks along the way, slowly: k metres a beat (negative: toward us), through the place `stand` gave at beat b
const strolls = (W, B0, B1, o, b, k) => { const x = o.position.x, z = o.position.z, q = midline(B0, B1, { w: 3 }).bank(b, 0), s = Math.sin(q.ry), c = Math.cos(q.ry); W.each((t) => { if (t < B0 - 6 || t > B1 + 6) return; const d = Math.max(-8, Math.min(8, t - b)) * k; o.position.x = x + s * d; o.position.z = z + c * d; }); };
// somebody who runs, in the four drawings of it
const runs = (W, o, pace = 2) => W.each((b) => o.userData.step?.(b * pace));

export const TWO = {
  // the first winter: he stands at the wall over the moat and doesn't know what he is looking for
  moat: (W) => stand(W, him(), { b: 18.2, x: 0.13, head: 0.22, foot: 0.95, face: -16, ground: () => 0.2 }),
  // the footbridge, snow in the air: they pass each other under their umbrellas, and neither looks up
  bridge: (W, B0, B1) => { for (const [o, x, head, foot, face, k] of [[him('umbrella'), 0.13, 0.26, 0.92, 'away', 0.5], [her('umbrella', 'coat'), 0.245, 0.33, 0.82, 'here', -0.5]]) { stand(W, o, { b: 40, x, head, foot, face }); strolls(W, B0, B1, o, 40, k); } },
  // a winter later, on the terrace: she, at the railing, looks across the tracks at the same tower
  terrace: (W) => stand(W, her('back', 'coat'), { b: 125.2, x: 0.17, head: 0.27, foot: 0.86, face: 18 }),
  // two trains, side by side: each sees the other through the glass
  trains: (W, T) => {
    const set = (o, q, turn) => { o.scale.setScalar(2.2); W.add(o, q.x, q.z, { y: -1.55, ry: q.ry + turn }); return o; }, n = T.cars.length / 2, she = her('reach'), hers = T.inside(n + 5, 2.9, -6.5); stand(W, him('reach'), { b: 163.6, x: 0.13, head: 0.30, foot: 0.97, face: -42 }); set(she, hers, Math.PI / 2);
    const s = T.sOf(166), from = T.at(s); W.each((b) => { if (b < 150 || b > 180) return; const q = T.at(s - T.slip(b)); she.position.x = hers.x + q.x - from.x; she.position.z = hers.z + q.z - from.z; });            // (her train falls back)
  },
  // out of the station: she runs into the light
  light: (W) => { const o = her('run'); stand(W, o, { b: 185.5, x: 0.84, head: 0.35, foot: 0.93, face: -8 }); runs(W, o); },
  // the stairs. Each comes running beside the line that is theirs, she with the red one, he from the left with the blue one; they pass
  // each other at the foot, he goes on up the steps, she stops; and then, both at once, they turn round and hold out a hand. We have
  // gone round to the side by then: the low sun stands between them (stop + 9)
  stairs: (W, B0, stop, hill) => {
    const L = midline(B0, stop, { w: 2 }), turn = stop + 7, RISE = 0.40 / 0.62, on = (into) => Math.max(0, Math.min(hill.HT, into * RISE)), o0 = hill.up(0, 0), into = (x, z) => ((x - o0.x) + (z - o0.z)) * Math.SQRT1_2, ground = (x, z) => { const u = into(x, z); return u > 0 ? Math.ceil(u / 0.62) * 0.40 : 0; };
    const at = { b: stop + 15 }, hers = stand(W, her('reach'), { ...at, x: 0.25, head: 0.38, foot: 0.90, face: 'right' }), his = stand(W, him('reach'), { ...at, x: 0.655, head: 0.25, foot: 0.80, face: 'left', ground });
    // way: [beat, x, z], ...; then `wait`, the back to the other, until `turn`
    const act = (who, end, way) => { const s = end.scale.x, away = end.rotation.y + Math.PI, [run, wait] = ['run', 'back'].map(p => { const o = who(p); o.scale.setScalar(s); return W.add(o, way[0][1], way[0][2]); }), last = way[way.length - 1]; wait.position.copy(end.position); wait.rotation.y = away;
      W.each((b) => { const go = b > way[0][0] && b < last[0]; run.visible = go; wait.visible = b >= last[0] && b < turn; end.visible = b >= turn; if (!go) return; let i = 1; while (b > way[i][0]) i++; const [b0, x0, z0] = way[i - 1], [b1, x1, z1] = way[i], k = (b - b0) / (b1 - b0), x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; run.position.set(x, ground(x, z), z); run.rotation.y = Math.atan2(x1 - x0, z1 - z0); run.userData.step(b * 2); }); };
    const a = L.bank(stop - 7.5, -8.8), c = L.bank(stop - 1.5, -44), p = hers.position, q = his.position;
    act(her, hers, [[stop - 7.5, a.x, a.z], [stop + 1, p.x, p.z]]); act(him, his, [[stop - 4.5, c.x, c.z], [stop + 4, q.x, q.z]]);
    // where the hand is that each holds out
    const hand = (o, f, y) => { const s = o.scale.x, t = o.rotation.y; return [o.position.x + Math.sin(t) * f * s, o.position.y + y * s, o.position.z + Math.cos(t) * f * s]; }; return { hers: hand(hers, 0.43, 1.06), his: hand(his, 0.47, 1.20) };
  },
};
