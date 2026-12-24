// The two of them, at the moments of ../../SCRIPT.md: never anywhere just to be there.
import { Group } from 'three';
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { eight } from 'places/touches.js';
import { cord, beside } from './p_void.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { midline, corners } from 'places/land.js';

const her = (look, pose) => mitsuha({ look, pose }), him = (look, pose) => taki({ look, pose });
// the spot stays free of whatever the place sets out after this (people, stalls)
const put = (W, o, q) => { stand(W, o, q); (W.taken || (W.taken = [])).push({ x: o.position.x, z: o.position.z, c: 1, s: 0, hw: 2.6, hd: 2.6, H: 9, low: 0, place: W.cur }); return o; };
const only = (W, o, from, to = 1e9) => { W.each((b) => { o.visible = b > from && b < to; }); return o; };


// the night of the comet: he on a roof in Tokyo, she on a hill, the same sky
export const onTheRoof = (W) => { only(W, put(W, him('boy', 'back'), { b: 2.4, x: 0.66, head: 0.44, foot: 0.93, face: 15 }), -9, 5); only(W, put(W, him('boy', 'up'), { b: 11, x: 0.80, head: 0.36, foot: 1.12, face: 25 }), 5); };
export const onTheHill = (W) => { only(W, put(W, her('yukata', 'back'), { b: 20, x: 0.22, head: 0.38, foot: 0.97, face: -50 }), 0, 22.6); only(W, put(W, her('yukata', 'up'), { b: 28.4, x: 0.76, head: 0.40, foot: 1.10, face: 20 }), 22.6, 31.4); only(W, put(W, her('yukata', 'up'), { b: 38.4, x: 0.86, head: 0.62, foot: 1.14, face: 30 }), 31.4, 38.0); };
// among strangers, each looking round for someone
export const lookingRound = (W) => { only(W, put(W, him('uniform', 'turn'), { b: 48.6, x: 0.72, head: 0.14, foot: 1.16, face: 'here' }), 42, 49.0); only(W, put(W, her('uniform', 'turn'), { b: 54.4, x: 0.26, head: 0.16, foot: 1.16, face: 'here' }), 49, 55.6); };
// an upright picture is narrow: the pair stands further ahead and nearer to the way in it
const tall = () => innerHeight > innerWidth;
// which way the picture's right side lies at beat b: a figure turned so looks to the right edge (and + PI: to the left)
const rightward = (b) => { const c = poseAt(focusAt(b, false), 0, b, false), x = c.t[0] - c.p[0], z = c.t[2] - c.p[2]; return Math.atan2(-z, x); };
// back to back, the cord round both of them; then each goes, and it is drawn out straight and gives. They keep up with the
// line: on an empty floor that is seen by nobody
export function backToBack(W) {
  const L = midline(57, 74, { w: 3 }), RT = rightward(63), k = 9.0, spot = (b, d) => { const q = tall() ? L.bank(b + 2.9, 6.6) : L.bank(b + 1.4, 9.8); return { x: q.x + Math.sin(RT) * d * k, z: q.z + Math.cos(RT) * d * k }; };
  const make = (f, side) => { const one = f('stand'), two = f('run'), st = { p: [0, 0, 0] }; for (const o of [one, two]) { o.scale.setScalar(k); W.add(o, spot(60, 0).x, spot(60, 0).z, { ry: RT + (side < 0 ? Math.PI : 0) }); }
    W.each((b) => { const go = Math.max(0, b - 65.8), q = spot(b, side * (0.17 + go * 0.36)); one.visible = b > 57.8 && b <= 65.8; two.visible = b > 65.8 && b < 71.7; for (const o of [one, two]) { o.position.x = q.x; o.position.z = q.z; } two.userData.step(go * 1.7); }); return (b, h) => { const q = spot(b, side * (0.17 + Math.max(0, b - 65.8) * 0.36)); return [q.x, h * k, q.z]; }; };
  const A = make((s) => him('uniform', s), -1), C = make((s) => her('uniform', s), 1), e = new Group(); W.add(e, 0, 0);
  const o0 = spot(62, 0), E = eight(W, [o0.x, 1.0 * k, o0.z], { from: 59, takes: 2.6, till: 64.4, size: 1.12 * k, width: 0.026 * k, turn: [Math.sin(RT), Math.cos(RT)] }); const parts = W.root.children.filter(q => q.name === 'the eight' && q.userData.place === W.places.indexOf(W.cur)), home = parts.map(q => q.position.clone());
  W.each((b) => { if (b < 56 || b > 69) return; const q = spot(b, 0); parts.forEach((o, i) => { o.position.x = home[i].x + q.x - o0.x; o.position.z = home[i].z + q.z - o0.z; }); });
  cord(W, (b) => A(b, 0.84), (b) => C(b, 0.84), { from: 65.6, to: 71.7, breaks: 69.8, sag: (b) => 3.4 * Math.max(0, 1 - (b - 65.6) / 4), loop: (b) => 2.0 * Math.max(0, 1 - (b - 65.6) / 3.6), wave: () => 0.2, width: 0.13 });
}
// he runs, the line beside him
export const running = (W) => beside(W, him('uniform', 'run'), { from: 71.6, to: 75.4, f: 5.5, r: 5.2, s: 2.7, gait: 2.6 });
// she at the braiding stand, down on her knees on the mats
// (at home she wears the undyed one: the same cut, the blue turned to straw, the sash to violet)
const undyed = (o) => { o.traverse(m => { const c = m.isMesh && m.geometry.attributes.color; if (!c) return; m.geometry = m.geometry.clone(); const a = m.geometry.attributes.color.clone(); for (let i = 0; i < a.count; i++) { const r = a.getX(i), g = a.getY(i), b = a.getZ(i); if (b > 0.06 && b > r * 1.7) { const l = Math.min(1, 0.62 + b * 0.5); a.setXYZ(i, 0.78 * l, 0.56 * l, 0.42 * l); } else if (r > 0.08 && r > g * 6 && r > b * 3) a.setXYZ(i, 0.13, 0.05, 0.22); } m.geometry.setAttribute('color', a); }); return o; };
export const braiding = (W, at, r) => { const o = undyed(her('yukata', 'reach')), k = 4.0, L = midline(86, 96, { w: 4 }), q = L.bank(at, r); o.scale.setScalar(k); W.add(o, q.x, q.z, { y: -0.43 * k, ry: q.ry + Math.PI * 0.86 }); (W.taken || (W.taken = [])).push({ x: q.x, z: q.z, c: 1, s: 0, hw: 1.6, hd: 1.6, H: 5, low: 0, place: W.cur }); return o; };
// two small people on the edge of the hill, under the comet
export const small = (W, P, H) => { [[her('yukata', 'up'), -3.4, 2.5], [him('boy', 'up'), 5.2, 2.6]].forEach(([o, d, s]) => { const x = P.x - d * Math.SQRT1_2, z = P.z + d * Math.SQRT1_2; o.scale.setScalar(s); W.add(o, x, z, { y: H(x, z) - 0.05, ry: 0.2 }); }); };
// both look up into the same blue: she left, he right, nothing between them
export const oneSky = (W, H) => { put(W, her('uniform', 'back'), { b: 117.4, x: 0.20, head: 0.38, foot: 1.0, ground: H }); put(W, him('uniform', 'back'), { b: 117.4, x: 0.84, head: 0.33, foot: 1.0, ground: H }); };
// the years: the two stand where they stand and what they wear changes, one of them at every tap
export function years(W, from, to) {
  const L = midline(from, to, { w: 3 }), RT = rightward((from + to) / 2), k = 10.0, HIS = [['uniform', 'stand'], ['dusk', 'stand'], ['suit', 'stand'], ['suit', 'turn']], HERS = [['uniform', 'stand'], ['winter', 'stand'], ['night', 'stand'], ['coat', 'stand'], ['adult', 'stand']];
  const T = corners(from, to).map(q => q.beat), set = (f, list, d, off) => { const all = list.map(([l, s]) => { const o = f(l, s); o.scale.setScalar(k); W.add(o, 0, 0); return o; }); W.each((b) => { const i = b < from - 2 || b > to + 2 ? -1 : Math.min(all.length - 1, Math.floor(clampT(T, b) * (all.length - 0.001) + off)); const q = tall() ? L.bank(b + 3.0, 7.0) : L.bank(b + 1.8, 10.5); all.forEach((o, j) => { o.visible = j === i; if (o.visible) { o.position.set(q.x + Math.sin(RT) * d * k, 0, q.z + Math.cos(RT) * d * k); o.rotation.y = RT + ((f === him) === (b < (from + to) / 2) ? -Math.PI / 2 : Math.PI / 2) + (f === him ? 0.35 : -0.35); } }); }); };
  set(him, HIS, 0.20, 0); set(her, HERS, -0.22, 0.12);
}
const clampT = (T, b) => T.length ? Math.min(1, T.filter(t => t <= b).length / T.length) : 0;
export const dancing = (W) => { put(W, her('miko', 'dance'), { b: 97.4, x: 0.70, head: 0.22, foot: 0.96, face: 'here' }); only(W, put(W, her('miko', 'dance'), { b: 100.2, x: 0.28, head: 0.24, foot: 0.90, face: -150 }), 98.4); };
export const waving = (W, H) => put(W, her('uniform', 'wave'), { b: 152.8, x: 0.72, head: 0.30, foot: 0.98, ground: H });
export const reaching = (W) => put(W, him('uniform', 'wave'), { b: 148, x: 0.70, head: 0.34, foot: 1.08, face: 5 });
// the last run: they run away from each other and the cord still holds. Only their feet are in the picture
export function apart(W, from, to) {
  const L = midline(from, to, { w: 3 }), RT = rightward((from + to) / 2), k = 15, spot = (b, d) => { const q = tall() ? L.bank(b + 3.0, 4.6) : L.bank(b + 1.8, 7.0); if (tall()) d *= 0.56; return { x: q.x + Math.sin(RT) * d, z: q.z + Math.cos(RT) * d }; }, D = (b) => 8.2 + 4.0 * Math.max(0, (b - from) / (to - from)) + 1.0 * Math.max(0, b - to + 4.5) ** 2;
  const make = (f, side) => { const o = f('uniform', 'run'); o.scale.setScalar(k); W.add(o, 0, 0, { ry: RT + (side < 0 ? Math.PI : 0) }); W.each((b) => { o.visible = b > from && b < to; if (!o.visible) return; const q = spot(b, side * D(b)); o.position.set(q.x, 0, q.z); o.userData.step(b * 2 + (side > 0 ? 1 : 0)); }); return (b) => { const q = spot(b, side * D(b)); return [q.x, 0.56 * k, q.z]; }; };
  cord(W, make(her, -1), make(him, 1), { from: from, to: to, sag: () => 1.8, loop: (b) => 1.5 + 0.2 * Math.sin(b), wave: () => 0.4, width: 0.13 });
}
// on his balcony, looking over the city to where he will fly
export const leaving = (W) => only(W, put(W, him('uniform', 'back'), { b: 132.4, x: 0.66, head: 0.30, foot: 0.98 }), 128, 135.4);
// before the door, before it slides open
export const door = (W) => put(W, her('winter', 'back'), { b: 203, x: 0.76, head: 0.28, foot: 0.90 });
