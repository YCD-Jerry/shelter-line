// The two of them, at the moments of ../../SCRIPT.md: never anywhere just to be there.
import { Group } from 'three';
import { mitsuha, taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { seen } from 'places/stand.js';
import { eight } from 'places/touches.js';
import { cord, beside } from './p_void.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { spot } from './spot.js';
import { midline, corners } from 'places/land.js';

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
// an upright picture is narrow
const tall = () => innerHeight > innerWidth;
const only = (W, o, from, to = 1e9) => { W.each((b) => { o.visible = b > from && b < to; }); return o; };


// the night of the comet: he on a roof in Tokyo, she on a hill, the same sky
export const onTheRoof = (W) => {
  only(W, put(W, him('boy', 'back'), { b: 3.5, x: 0.76, foot: 1.0, face: 15, tall: { b: 3.8, x: 0.22, foot: 0.80 } }), -9, 5.4);
  only(W, put(W, him('boy', 'up'), { b: 10.6, x: 0.78, foot: 1.02, face: 25, tall: { b: 11.2, x: 0.66, foot: 0.72 } }), 5.4); };
export const onTheHill = (W) => {
  only(W, put(W, her('yukata', 'back'), { b: 20.0, x: 0.18, foot: 1.0, face: -50, tall: { b: 16.2, x: 0.62, foot: 0.72 } }), 0, 22.6);
  only(W, put(W, her('yukata', 'up'), { b: 28.6, x: 0.76, foot: 1.0, face: 20, tall: { b: 27.7, x: 0.18, foot: 0.72 } }), 22.6, 31.4);
  only(W, put(W, her('yukata', 'up'), { b: 38.4, x: 0.84, foot: 1.0, face: 30, tall: { b: 35.8, x: 0.86, foot: 0.84 } }), 31.4, 41); };
// among strangers, each looking round for someone
export const lookingRound = (W) => {
  only(W, put(W, him('uniform', 'turn'), { b: 48.4, x: 0.82, foot: 0.76, face: 'here', tall: { b: 48.2, x: 0.80 } }), 42, 50.4);
  only(W, put(W, her('uniform', 'turn'), { b: 55.0, x: 0.26, foot: 1.0, face: 'here', tall: { b: 54.4, x: 0.26, foot: 0.76 } }), 48, 56.2); };
// which way the picture's right side lies at beat b: a figure turned so looks to the right edge (and + PI: to the left)
const rightward = (b) => { const c = poseAt(focusAt(b, false), 0, b, false), x = c.t[0] - c.p[0], z = c.t[2] - c.p[2]; return Math.atan2(-z, x); };
// back to back, the cord round both of them; then each goes, and it is drawn out straight and gives. They keep up with the
// line: on an empty floor that is seen by nobody
export function backToBack(W) {
  const L = midline(57, 74, { w: 3 }), RT = rightward(63), k = 9.0, spot = (b, d) => { const q = tall() ? L.bank(b + 2.9, 6.6) : L.bank(b + 1.4, 9.8); return { x: q.x + Math.sin(RT) * d * k, z: q.z + Math.cos(RT) * d * k }; };
  const make = (f, side) => { const one = f('stand'), two = f('run'), st = { p: [0, 0, 0] }; for (const o of [one, two]) { giant(o, k); W.add(o, spot(60, 0).x, spot(60, 0).z, { ry: RT + (side < 0 ? Math.PI : 0) }); }
    W.each((b) => { const go = Math.max(0, b - 65.8), q = spot(b, side * (0.17 + go * 0.36)); one.visible = b > 57.8 && b <= 65.8; two.visible = b > 65.8 && b < 71.7; for (const o of [one, two]) { o.position.x = q.x; o.position.z = q.z; } two.userData.step(go * 1.7); }); return (b, h) => { const q = spot(b, side * (0.17 + Math.max(0, b - 65.8) * 0.36)); return [q.x, h * k, q.z]; }; };
  const A = make((s) => him('uniform', s), -1), C = make((s) => her('uniform', s), 1), e = new Group(); W.add(e, 0, 0);
  const o0 = spot(62, 0), E = eight(W, [o0.x, 1.0 * k, o0.z], { from: 59, takes: 2.6, till: 64.4, size: 1.12 * k, width: 0.026 * k, turn: [Math.sin(RT), Math.cos(RT)] }); const parts = W.root.children.filter(q => q.name === 'the eight' && q.userData.place === W.places.indexOf(W.cur)), home = parts.map(q => q.position.clone());
  W.each((b) => { if (b < 56 || b > 69) return; const q = spot(b, 0); parts.forEach((o, i) => { o.position.x = home[i].x + q.x - o0.x; o.position.z = home[i].z + q.z - o0.z; }); });
  cord(W, (b) => A(b, 0.84), (b) => C(b, 0.84), { from: 65.6, to: 71.7, breaks: 69.8, sag: (b) => 3.4 * Math.max(0, 1 - (b - 65.6) / 4), loop: (b) => 2.0 * Math.max(0, 1 - (b - 65.6) / 3.6), wave: () => 0.2, width: 0.13 });
}
// he runs, the line beside him
export const running = (W) => beside(W, him('uniform', 'run'), { from: 71.6, to: 75.4, f: 3.4, r: 3.4, s: LIFE, gait: 2.6 });
// two small people on the edge of the hill, under the comet
export const small = (W, P, H) => { [[her('yukata', 'up'), -2.6], [him('boy', 'up'), 4.2]].forEach(([o, d]) => { const x = P.x - d * Math.SQRT1_2, z = P.z + d * Math.SQRT1_2; o.scale.setScalar(LIFE); W.add(o, x, z, { y: H(x, z) - 0.05, ry: 0.2 }); }); };
// both look up into the same blue: she left, he right, nothing between them
export const oneSky = (W, H) => {
  put(W, her('uniform', 'back'), { b: 117.2, x: 0.24, foot: 0.96, ground: H, tall: { x: 0.24 } });
  put(W, him('uniform', 'back'), { b: 117.2, x: 0.80, foot: 1.0, ground: H, tall: { x: 0.76, foot: 0.8 } }); };
// the years: the two stand where they stand and what they wear changes, one of them at every tap
export function years(W, from, to) {
  const L = midline(from, to, { w: 3 }), RT = rightward((from + to) / 2), k = 10.0, HIS = [['uniform', 'stand'], ['dusk', 'stand'], ['suit', 'stand'], ['suit', 'turn']], HERS = [['uniform', 'stand'], ['winter', 'stand'], ['night', 'stand'], ['coat', 'stand'], ['adult', 'stand']];
  const T = corners(from, to).map(q => q.beat), set = (f, list, d, off) => { const all = list.map(([l, s]) => { const o = giant(f(l, s), k); W.add(o, 0, 0); return o; }); W.each((b) => { const i = b < from - 2 || b > to + 2 ? -1 : Math.min(all.length - 1, Math.floor(clampT(T, b) * (all.length - 0.001) + off)); const q = tall() ? L.bank(b + 3.0, 7.0) : L.bank(b + 1.8, 10.5); all.forEach((o, j) => { o.visible = j === i; if (o.visible) { o.position.set(q.x + Math.sin(RT) * d * k, 0, q.z + Math.cos(RT) * d * k); o.rotation.y = RT + ((f === him) === (b < (from + to) / 2) ? -Math.PI / 2 : Math.PI / 2) + (f === him ? 0.35 : -0.35); } }); }); };
  set(him, HIS, 0.20, 0); set(her, HERS, -0.22, 0.12);
}
const clampT = (T, b) => T.length ? Math.min(1, T.filter(t => t <= b).length / T.length) : 0;
export const dancing = (W) => {
  only(W, put(W, her('miko', 'dance'), { b: 97.2, x: 0.72, foot: 0.96, face: 'here', tall: { b: 98.4, x: 0.78 } }), 0, 98.9);
  only(W, put(W, her('miko', 'dance'), { b: 100.4, x: 0.30, foot: 0.94, face: -150, tall: { b: 100.2, x: 0.28 } }), 98.4); };
export const waving = (W, H) => put(W, her('uniform', 'wave'), { b: 152.6, x: 0.72, foot: 0.98, ground: H, tall: { b: 153.0, x: 0.84 } });
export const reaching = (W) => put(W, him('uniform', 'wave'), { b: 147.8, x: 0.72, foot: 1.0, face: 5, tall: { b: 148.0, x: 0.76 } });
// the last run: they run away from each other and the cord still holds. Only their feet are in the picture
export function apart(W, from, to) {
  const L = midline(from, to, { w: 3 }), RT = rightward((from + to) / 2), k = 15, spot = (b, d) => { const q = tall() ? L.bank(b + 3.0, 4.6) : L.bank(b + 1.8, 7.0); if (tall()) d *= 0.56; return { x: q.x + Math.sin(RT) * d, z: q.z + Math.cos(RT) * d }; }, D = (b) => 8.2 + 4.0 * Math.max(0, (b - from) / (to - from)) + 1.0 * Math.max(0, b - to + 4.5) ** 2;
  const make = (f, side) => { const o = giant(f('uniform', 'run'), k); W.add(o, 0, 0, { ry: RT + (side < 0 ? Math.PI : 0) }); W.each((b) => { o.visible = b > from && b < to; if (!o.visible) return; const q = spot(b, side * D(b)); o.position.set(q.x, 0, q.z); o.userData.step(b * 2 + (side > 0 ? 1 : 0)); }); return (b) => { const q = spot(b, side * D(b)); return [q.x, 0.56 * k, q.z]; }; };
  cord(W, make(her, -1), make(him, 1), { from: from, to: to, sag: () => 1.8, loop: (b) => 1.5 + 0.2 * Math.sin(b), wave: () => 0.4, width: 0.13 });
}
// on his balcony, looking over the city to where he will fly
export const leaving = (W) => only(W, put(W, him('uniform', 'back'), { b: 132.8, x: 0.70, foot: 0.98, tall: { b: 131.8, x: 0.30, foot: 0.72 } }), 128, 135.4);
// before the door, before it slides open
export const door = (W) => put(W, her('winter', 'back'), { b: 203, x: 0.76, foot: 0.90, tall: { x: 0.70 } });
