// The two of them, in the front of the picture: each time one step nearer. Where they stand in it is said here and nowhere else.
// They are grown up now: he in his grey suit, looking for work; she in a pale coat, and in spring in a cardigan.
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { midline } from 'places/land.js';

const him = (pose = 'back') => taki({ look: 'suit', pose }), her = (pose = 'back', look = 'adult') => mitsuha({ look, pose });
// somebody who runs along with the line, on its far side: `lead` metres ahead of it
const beside = (W, F, o, b0, b1, lead) => { const p0 = F.at(0, 0), s = F.face - 2.6; o.scale.setScalar(2.9); W.add(o, p0.x, p0.z, { ry: F.RY }); W.each((b, dt, t, h) => { o.visible = b > b0 - 1 && b < b1 + 1; if (!o.visible) return; const u = (h.x - p0.x) * Math.sin(F.RY) + (h.z - p0.z) * Math.cos(F.RY) + lead, q = F.at(u, s); o.position.x = q.x; o.position.z = q.z; o.userData.step?.(b * 2); }); };

export const TWO = {
  // the morning: he stands between the table and the window, as big as a hill, and looks into his hand, and there is nothing in it
  flat: (W, F) => { const o = him('reach'), q = F.at(34, F.BACK + 5.5); o.scale.setScalar(19); W.add(o, q.x, q.z, { y: -19, ry: F.RY + 1.35 }); },
  // the footbridge, snow in the air: they pass each other under their umbrellas at the far rail; both slow down, neither looks round. F: what the bridge gives back
  bridge: (W, F, b) => { const u0 = F.len * 0.5; for (const [o, e, ry] of [[him('umbrella'), 1, 0], [her('umbrella', 'coat'), -1, Math.PI]]) { o.scale.setScalar(3.2); const s = Math.max(F.right(u0 - 15), F.right(u0), F.right(u0 + 15)) - 1.3 - (e > 0 ? 0.9 : 0), q = F.at(u0, s); W.add(o, q.x, q.z, { ry: F.RY + ry }); W.each((t) => { if (Math.abs(t - b) > 16) return; const d = t - b, k = Math.sign(d) * (Math.abs(d) < 3 ? 0.45 * Math.abs(d) : 1.35 + 0.9 * (Math.abs(d) - 3)), p = F.at(u0 + e * k, s); o.position.x = p.x; o.position.z = p.z; }); } },
  // the big crossing: she is in the crowd, going the other way
  shibuya: (W, F) => { const o = her('back'), u = F.len * 0.5 - 6, q = F.at(u, F.right ? F.right(u) + 1.6 : 10); o.scale.setScalar(2.3); W.add(o, q.x, q.z, { ry: F.RY + 0.6 }); },
  // the reading room: he sits at the end of the table, as big as a hill, over the book
  album: (W, F) => { const o = him('stand'), q = F.at(F.Z + 5, 0); o.scale.setScalar(25); W.add(o, q.x, q.z, { y: -26, ry: F.RY + Math.PI }); },
  // spring: he leans on the wall over the moat, and looks at a whole city full of flowers
  blossom: (W) => stand(W, him('back'), { b: 121.5, x: 0.91, head: 0.24, foot: 1.12, face: -14 }),
  // out of the station into the light, each at their own end of the city: they run beside the line, over there by the doors
  hers: (W, F, b0, b1) => beside(W, F, her('run'), b0, b1, 6), his: (W, F, b0, b1) => beside(W, F, him('run'), b0, b1, 6),
  // two trains, side by side: he at our door with his back to us, she at the door across from it, behind the glass, looking at him
  trains: (W, T) => {
    T.near(mitsuha({ look: 'adult', pose: 'stand', face: 'wide' })); stand(W, him('reach'), { b: 164.3, x: 0.13, head: 0.20, foot: 1.6, face: -24 });
  },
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
