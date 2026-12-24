// The minute after the light went. He was speaking to her, and there is nobody: he calls into the empty bowl, and while he looks
// at his own hand the name is gone. Then the same picture with her in it, and he is not there. She does not wait: she runs.
//   alone(W, R)     R: what rim() gave back
import { stand } from 'places/stand.js';
import { acts } from 'places/acts.js';
import { pen } from 'places/touches.js';
import { rest, down } from 'places/duo.js';
import { mitsuha } from 'places/duo.js';
import { runs } from './runner.js';

const LOW = { u: [0.16, -1, -0.10], f: [0.04, -1, 0.10], h: [0, -1, 0.1], n: [-1, 0, 0], k: 'fist' }, BACK = { u: [-0.20, -1, -0.16], f: [-0.04, -1, 0.06], h: [0, -1, 0.05], n: [1, 0, 0], k: 'fist' };
const CALL = { lean: 0.16, side: 0, twist: 0, head: [-0.44, 0, 0], armL: LOW, armR: BACK, ...rest(-1, false, 0.16) };                                                     // out of a full breast, over the edge
const BREATH = { ...CALL, lean: -0.04, head: [-0.12, 0, 0] };
const PALM = (g) => ({ lean: 0.05, side: 0, twist: g ? 0.04 : -0.04, head: [0.46, g ? 0.10 : -0.10, 0], armR: { u: [-0.16, -1, 0.22], f: [0.34, 0.42, 1], h: [0.40, 0.62, 0.72], n: [0.10, 0.72, -0.72], k: 'open' }, armL: down(1), ...rest(g ? 1 : -1, g, 0.06) });      // what stands in the hand
const HEART = { lean: 0.06, side: 0, twist: 0.04, head: [0.34, 0.06, 0], armR: { u: [-0.20, -1, 0.10], f: [0.62, 0.66, 0.66], h: [0.80, 0.50, 0.10], n: [0.10, 0, -1], k: 'fist' }, armL: { u: [0.20, -1, 0.10], f: [-0.62, 0.62, 0.66], h: [-0.80, 0.44, 0.16], n: [-0.10, 0, -1], k: 'soft' }, ...rest(1, true, 0.04) };      // she shuts it, and holds it to her

export function alone(W, R) {
  const ground = R?.H || (() => 0), from = (o, a, z) => { W.solids.add(o, W.cur, { fix: true }); W.each((b) => { o.visible = b >= a && b < z; if (o.visible) o.userData.play(b); }); return o; };
  // small on the crest, the whole bowl before him
  from(stand(W, acts('him', { look: 'dusk', id: 'he calls', keys: [[-9, 'reach', 'wide'], [2.5, BREATH, 'wide', 2], [5, CALL, 'call', 1], [8.6, BREATH, 'wide', 1.4], [11, CALL, 'call', 1]] }), { b: 3, x: 0.40, foot: 0.70, face: 'away', ground }), -9, 21);
  // near, from the side. On the right is where she stood
  from(stand(W, acts('him', { look: 'dusk', id: 'he forgets', keys: [[0, CALL, 'call'], [26.5, BREATH, 'wide', 2], [29.5, PALM(false), 'calm', 3]] }), { b: 30, x: 0.33, foot: 0.812, face: 'right', ground }), 21, 47);
  { const p = pen(0); p.userData.pen = true; stand(W, p, { b: 30, x: 0.60, foot: 0.885, face: 62, ground, size: 0.24 }); p.visible = true; W.each((b) => { p.visible = b > 18 && b < 44; }); p.position.y += 0.06; }
  from(stand(W, acts('her', { look: 'night', id: 'she keeps it', keys: [[0, PALM(true), 'calm'], [58, HEART, 'tears', 2.4]] }), { b: 57, x: 0.62, foot: 0.812, face: 'left', ground }), 47, 68);
  runs(W, R.L, 65, 80, { r: 3.6, back: -2, gain: 5, H: ground, o: mitsuha({ look: 'night', pose: 'run', face: 'call' }) });
}
