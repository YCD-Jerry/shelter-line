// The minute after the light went. He was speaking to her, and there is nobody: he calls into the empty bowl, and while he looks
// at his own hand the name is gone. Then the same picture with her in it, and he is not there. She does not wait: she runs.
//   alone(W, R)     R: what rim() gave back
import { stand } from 'places/stand.js';
import { acts } from 'places/acts.js';
import { pen } from 'places/touches.js';
import { rest, down } from 'places/duo.js';
import { mitsuha } from 'places/duo.js';
import { runs } from './runner.js';
import { LIFE } from 'places/size.js';

const LOW = { u: [0.16, -1, -0.10], f: [0.04, -1, 0.10], h: [0, -1, 0.1], n: [-1, 0, 0], k: 'fist' }, BACK = { u: [-0.20, -1, -0.16], f: [-0.04, -1, 0.06], h: [0, -1, 0.05], n: [1, 0, 0], k: 'fist' };
const CALL = { lean: 0.16, side: 0, twist: 0, head: [-0.44, 0, 0], armL: LOW, armR: BACK, ...rest(-1, false, 0.16) };                                                     // out of a full breast, over the edge
const BREATH = { ...CALL, lean: -0.04, head: [-0.12, 0, 0] };
const PALM = (g) => ({ lean: 0.05, side: 0, twist: g ? 0.04 : -0.04, head: [0.46, g ? 0.10 : -0.10, 0], armR: { u: [-0.16, -1, 0.22], f: [0.34, 0.42, 1], h: [0.40, 0.62, 0.72], n: [0.10, 0.72, -0.72], k: 'open' }, armL: down(1), ...rest(g ? 1 : -1, g, 0.06) });      // what stands in the hand
const HEART = { lean: 0.06, side: 0, twist: 0.04, head: [0.34, 0.06, 0], armR: { u: [-0.20, -1, 0.10], f: [0.62, 0.66, 0.66], h: [0.80, 0.50, 0.10], n: [0.10, 0, -1], k: 'fist' }, armL: { u: [0.20, -1, 0.10], f: [-0.62, 0.62, 0.66], h: [-0.80, 0.44, 0.16], n: [-0.10, 0, -1], k: 'soft' }, ...rest(1, true, 0.04) };      // she shuts it, and holds it to her

export function alone(W, R) {
  const ground = R?.H || (() => 0), from = (o, a, z) => { W.solids.add(o, W.cur, { fix: true }); W.each((b) => { o.visible = b >= a && b < z; if (o.visible) o.userData.play(b); }); return o; };
  // on the way itself, a few steps to one side, so that the line comes up to them and goes by. turn: where they look, from along the way
  const beside = (o, b, r, side) => { const q = R.L.bank(b, r), m = R.L.mid(b); o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: Math.atan2(m.dx, m.dz) + side * 1.25, y: ground(q.x, q.z) }); return o; }, HIS = -3.6, HERS = 3.6;
  // small on the crest, the whole bowl before him
  from(stand(W, acts('him', { look: 'dusk', id: 'he calls', keys: [[-9, 'reach', 'wide'], [2.5, BREATH, 'wide', 2], [5, CALL, 'call', 1], [8.6, BREATH, 'wide', 1.4], [11, CALL, 'call', 1]] }), { b: 3, x: 0.40, foot: 0.70, face: 'away', ground }), -9, 21);
  // near, from the side. On the right is where she stood
  from(beside(acts('him', { look: 'dusk', id: 'he forgets', keys: [[0, CALL, 'call'], [26.5, BREATH, 'wide', 2], [29.5, PALM(false), 'calm', 3]] }), 39, HIS, 1), 21, 50);
  { const p = pen(0), q = R.L.bank(41, HIS * 0.72); p.userData.pen = true; p.scale.setScalar(LIFE * 0.10); W.add(p, q.x, q.z, { ry: 1.1, y: ground(q.x, q.z) + 0.06 }); W.each((b) => { p.visible = b > 18 && b < 50; }); }
  from(beside(acts('her', { look: 'night', id: 'she keeps it', keys: [[0, PALM(true), 'calm'], [58, HEART, 'tears', 2.4]] }), 63.5, HERS, -1), 50, 68);
  runs(W, R.L, 65, 80, { r: 3.6, back: -2, gain: 6.5, stay: true, H: ground, o: mitsuha({ look: 'night', pose: 'run', face: 'call' }) });
}
