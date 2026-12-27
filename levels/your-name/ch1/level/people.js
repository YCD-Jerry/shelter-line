// The two of them, at the moments of ../../SCRIPT.md: never anywhere just to be there.
import * as THREE from 'three';
import { mitsuha, taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { seen } from 'places/stand.js';
import { silhouette, TALL } from 'places/silhouette.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { spot } from './spot.js';
import { midline } from 'places/land.js';

const her = (look, pose) => mitsuha({ look, pose }), him = (look, pose) => taki({ look, pose });
// Someone beside the way, as big as everybody (size.js): at beat b the feet are at x, foot in the picture (spot.js). tall: the
// same for a phone held upright, where they stand elsewhere; turned over while playing, they change places. face: degrees
// from looking where the camera looks, 'here' at the camera. Both spots stay free of whatever is set out after this. Nobody
// passes before the head of the line or the next two and a half beats of the way: ch1/tools/block.cjs
const put = (W, o, { face = 0, ground, tall: up = {}, ...q }) => {
  const see = { ground, gap: (x, z) => W.gap(x, z) }, a = spot(q, false, see), b = spot({ ...q, foot: 0.92, ...up }, true, see), turn = face === 'here' ? Math.PI : face * Math.PI / 180;
  o.scale.setScalar(LIFE); W.add(o, a.x, a.z, { y: a.y, ry: a.away + turn }); o.userData.stands = { b: q.b, x: a.at, foot: q.foot, head: seen(q.b, a.x, a.y + 1.68 * LIFE, a.z)[1], gap: a.room };
  for (const p of [a, b]) { if (p.room < 1.6) console.error(`people: no room beside the way at beat ${q.b}`); (W.taken || (W.taken = [])).push({ x: p.x, z: p.z, c: 1, s: 0, hw: 2, hd: 2, H: 6, low: 0, place: W.cur }); }
  W.each(() => { const p = tall() ? b : a; o.position.set(p.x, p.y, p.z); o.rotation.y = p.away + turn; }); return o; };
// bigger than life, where nobody else is in the picture to be measured by: an empty floor, the camera at their feet
const giant = (o, k) => { o.scale.setScalar(k); o.traverse(q => { q.userData.big = true; }); return o; };
// (Jerry, 26 Dec: never close to their faces. On the empty floors they stand far off and against the light, and the red cord is all the colour there is)
const shape = (o, k, colours) => { giant(silhouette(o, colours), k); o.userData.level(0, k); return o; };
const BLUE = { dark: 0x0b1230, pale: 0x36588c, edge: 0xffffff, k: 0.55, own: 0.12 };
// an upright picture is narrow
const tall = () => innerHeight > innerWidth;
// (from, to: beats; [on a wide screen, on an upright one] where the two differ)
const only = (W, o, from, to = 1e9) => { const F = [from, from].flat().slice(-2), T = [to, to].flat().slice(-2); W.each((b) => { const i = tall() ? 1 : 0; o.visible = b > F[i] && b < T[i]; }); return o; };


// the night of the comet: he on a roof in Tokyo, she on a hill, the same sky
export const onTheRoof = (W) => {
  only(W, put(W, him('boy', 'back'), { b: 39.5, x: 0.76, foot: 1.0, face: 15, tall: { b: 39.8, x: 0.22, foot: 0.80 } }), -9, 41.4);
  only(W, put(W, him('boy', 'up'), { b: 44.2, x: 0.80, foot: 1.16, face: 25, tall: { b: 44.8, x: 0.70, foot: 0.90 } }), 41.4); };
// (one girl, seen three times on the way: the next one is there as soon as the last is out of the picture, while she herself still is, or stands far off in the flowers)
export const onTheHill = (W) => {
  only(W, put(W, her('yukata', 'back'), { b: 54.9, x: 0.24, foot: 0.82, face: 50, tall: { b: 54.6, x: 0.30, foot: 0.72 } }), 36, [56.8, 56.2]);
  only(W, put(W, her('yukata', 'up'), { b: 64.6, x: 0.76, foot: 1.0, face: 20, tall: { b: 63.7, x: 0.18, foot: 0.72 } }), [56.8, 56.2], [65.6, 69]);
  only(W, put(W, her('yukata', 'up'), { b: 74.4, x: 0.84, foot: 1.0, face: 30, tall: { b: 71.8, x: 0.86, foot: 0.84 } }), [65.6, 1e9], 77); };        // (upright: she would jump from one side to the other in plain sight, so there it stays at two)
// among strangers, each looking round for someone
export const lookingRound = (W) => {
  only(W, put(W, him('uniform', 'turn'), { b: 84.4, x: 0.82, foot: 0.76, face: 'here', tall: { b: 84.2, x: 0.80 } }), 78, 86.4);
  only(W, put(W, her('uniform', 'turn'), { b: 91, x: 0.26, foot: 1.0, face: 'here', tall: { b: 90.4, x: 0.26, foot: 0.76 } }), 84, 92.2); };
// which way the picture's right side lies at beat b: a figure turned so looks to the right edge (and + PI: to the left)
const rightward = (b) => { const c = poseAt(focusAt(b, false), 0, b, false), x = c.t[0] - c.p[0], z = c.t[2] - c.p[2]; return Math.atan2(-z, x); };
// two small people on the edge of the hill, under the comet
export const small = (W, P, H) => { [[her('yukata', 'up'), -2.6], [him('boy', 'up'), 4.2]].forEach(([o, d]) => { const x = P.x - d * Math.SQRT1_2, z = P.z + d * Math.SQRT1_2; o.scale.setScalar(LIFE); W.add(o, x, z, { y: H(x, z) - 0.05, ry: 0.2 }); }); };
// both look up into the same blue: she left, he right, nothing between them
export const oneSky = (W, H) => {
  put(W, her('uniform', 'back'), { b: 137.2, x: 0.24, foot: 0.96, ground: H, tall: { x: 0.24 } });
  put(W, him('uniform', 'back'), { b: 137.2, x: 0.80, foot: 1.0, ground: H, tall: { x: 0.76, foot: 0.8 } }); };
// the years: the two stand where they stand, back to back, far off and with the light behind them, and what they wear changes, now
// hers, now his, each time from the feet up. With every year there is a little more room between them
export function years(W, from, to) {
  const L = midline(from, to, { w: 3 }), RT = rightward((from + to) / 2), k = 7.6, TAKES = 1.1, soft = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, at = (t) => from + (to - from) * t;
  const set = (f, looks, side) => looks.forEach(([look, t]) => { const i = looks.findIndex((q) => q[0] === look), o = shape(f(look, 'stand'), k, { ...BLUE, own: 0.8 }), come = i ? at(t) : -1e9, gone = looks[i + 1] ? at(looks[i + 1][1]) : 1e9; W.add(o, 0, 0); W.each((b) => { o.visible = b > from - 2 && b < to + 2 && b > come && b < gone + TAKES; if (!o.visible) return;
    const q = tall() ? L.bank(b + 3.0, 7.0) : L.bank(b + 1.8, 10.5), d = side * (0.20 + 0.26 * soft((b - from) / (to - from))) * k; o.position.set(q.x + Math.sin(RT) * d, 0, q.z + Math.cos(RT) * d); o.rotation.y = RT + (side < 0 ? Math.PI + AWAY : -AWAY);
    o.userData.cut.value.set(b < gone ? -1 : TALL * soft((b - gone) / TAKES), i ? TALL * soft((b - come) / TAKES) + 0.001 : 9); }); });
  set(her, [['uniform', 0], ['winter', 0.06], ['night', 0.30], ['coat', 0.54], ['adult', 0.78]], -1); set(him, [['uniform', 0], ['dusk', 0.18], ['suit', 0.44]], 1);
}
const AWAY = -0.55;      // (each turned a little from us: a shoulder, hair, no face)
export const dancing = (W) => {
  only(W, put(W, her('miko', 'dance'), { b: 117.2, x: 0.72, foot: 0.96, face: 'here', tall: { b: 118.4, x: 0.78 } }), 20, 118.9);
  only(W, put(W, her('miko', 'dance'), { b: 120.4, x: 0.30, foot: 0.94, face: -150, tall: { b: 120.2, x: 0.28 } }), 118.4); };
export const waving = (W, H) => put(W, her('uniform', 'wave'), { b: 172.9, x: 0.76, foot: 0.98, ground: H, tall: { b: 172.9, x: 0.82 } });
// on the roof of his house, looking over the city to where he will fly
export const leaving = (W) => only(W, put(W, him('uniform', 'back'), { b: 151, x: 0.69, foot: 0.775, tall: { b: 151.8, x: 0.30, foot: 0.72 } }), 148, 155.4);
