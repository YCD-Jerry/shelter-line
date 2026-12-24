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
  moat: (W) => stand(W, him(), { b: 15, x: 0.25, head: 0.24, foot: 0.93, face: -16, ground: () => 0.2 }),
  // the footbridge, snow in the air: they pass each other under their umbrellas, and neither looks up
  bridge: (W, B0, B1) => { for (const [o, x, head, foot, face, k] of [[him('umbrella'), 0.13, 0.26, 0.92, 'away', 0.5], [her('umbrella', 'coat'), 0.245, 0.33, 0.82, 'here', -0.5]]) { stand(W, o, { b: 40, x, head, foot, face }); strolls(W, B0, B1, o, 40, k); } },
  // a winter later, on the terrace: she, at the railing, looks across the tracks at the same tower
  terrace: (W) => stand(W, her('back', 'coat'), { b: 125.2, x: 0.17, head: 0.27, foot: 0.86, face: 18 }),
  // two trains, side by side: each sees the other through the glass
  trains: (W, T) => {
    const s = T.sOf(164.3), at = (o, d, r, turn) => { const q = T.at(s + d, r); o.scale.setScalar(1.8); return W.add(o, q.x, q.z, { ry: q.ry + turn }); }, she = her('reach'); at(him('reach'), 0, 5.5, -Math.PI / 2); at(she, 3.5, 12.4 * Math.SQRT2 - 5.6, Math.PI / 2);
    W.each((b) => { if (b < 150 || b > 180) return; const q = T.at(s + 3.5 - T.slip(b), 12.4 * Math.SQRT2 - 5.6); she.position.x = q.x; she.position.z = q.z; });            // (her train falls back)
  },
  // out of the station: she runs into the light
  light: (W) => { const o = her('run'); stand(W, o, { b: 185.5, x: 0.83, head: 0.20, foot: 0.97, face: -8 }); runs(W, o); },
  // the stairs. Each comes running beside the line that is theirs, he from the left with the blue one, she on the near side of the
  // red one; they have passed the foot of the stairs, they stop; and then, both at once, they turn
  // round (in that pose the head looks 78 degrees to the left of the feet)
  stairs: (W, B0, stop) => {
    const L = midline(B0, stop, { w: 2 }), turn = stop + 5.5; for (const [who, x, head, foot, away, face, b0, from] of [[him, 0.14, 0.27, 1.0, 'left', 172, stop - 5, L.bank(stop - 1.5, -52)], [her, 0.735, 0.42, 0.80, 'right', 24, stop - 7.5, L.bank(stop - 7.5, -8.8)]]) {
      const [run, wait, look] = ['run', 'back', 'turn'].map((pose, i) => stand(W, who(pose), { b: stop + 12, x, head, foot, face: i === 2 ? face : away })), to = { x: look.position.x, z: look.position.z }, b1 = stop + 0.5, ry = Math.atan2(to.x - from.x, to.z - from.z);
      W.each((b) => { const k = Math.min(1, (b - b0) / (b1 - b0)); run.visible = k > 0 && k < 1; wait.visible = k >= 1 && b < turn; look.visible = b >= turn; if (!run.visible) return; run.position.x = from.x + (to.x - from.x) * k; run.position.z = from.z + (to.z - from.z) * k; run.rotation.y = ry; run.userData.step(b * 2); });
    }
  },
};
