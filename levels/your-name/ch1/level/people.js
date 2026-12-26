// The two of them, at the moments of ../../SCRIPT.md: never anywhere just to be there.
import * as THREE from 'three';
import { mitsuha, taki } from 'places/duo.js';
import { LIFE } from 'places/size.js';
import { seen } from 'places/stand.js';
import { eight } from 'places/touches.js';
import { cord, beside } from './p_void.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { skyUniforms } from 'engine/skies.js';
import { spot } from './spot.js';
import { LAST } from './level.js';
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
// (from, to: beats; [on a wide screen, on an upright one] where the two differ)
const only = (W, o, from, to = 1e9) => { const F = [from, from].flat().slice(-2), T = [to, to].flat().slice(-2); W.each((b) => { const i = tall() ? 1 : 0; o.visible = b > F[i] && b < T[i]; }); return o; };


// the night of the comet: he on a roof in Tokyo, she on a hill, the same sky
export const onTheRoof = (W) => {
  only(W, put(W, him('boy', 'back'), { b: 3.5, x: 0.76, foot: 1.0, face: 15, tall: { b: 3.8, x: 0.22, foot: 0.80 } }), -9, 5.4);
  only(W, put(W, him('boy', 'up'), { b: 8.2, x: 0.80, foot: 1.16, face: 25, tall: { b: 8.8, x: 0.70, foot: 0.90 } }), 5.4); };
// (one girl, seen three times on the way: the next one is there as soon as the last is out of the picture, while she herself still is, or stands far off in the flowers)
export const onTheHill = (W) => {
  only(W, put(W, her('yukata', 'back'), { b: 18.9, x: 0.24, foot: 0.82, face: 50, tall: { b: 18.6, x: 0.30, foot: 0.72 } }), 0, [20.8, 20.2]);
  only(W, put(W, her('yukata', 'up'), { b: 28.6, x: 0.76, foot: 1.0, face: 20, tall: { b: 27.7, x: 0.18, foot: 0.72 } }), [20.8, 20.2], [29.6, 33]);
  only(W, put(W, her('yukata', 'up'), { b: 38.4, x: 0.84, foot: 1.0, face: 30, tall: { b: 35.8, x: 0.86, foot: 0.84 } }), [29.6, 1e9], 41); };        // (upright: she would jump from one side to the other in plain sight, so there it stays at two)
// among strangers, each looking round for someone
export const lookingRound = (W) => {
  only(W, put(W, him('uniform', 'turn'), { b: 48.4, x: 0.82, foot: 0.76, face: 'here', tall: { b: 48.2, x: 0.80 } }), 42, 50.4);
  only(W, put(W, her('uniform', 'turn'), { b: 55.0, x: 0.26, foot: 1.0, face: 'here', tall: { b: 54.4, x: 0.26, foot: 0.76 } }), 48, 56.2); };
// which way the picture's right side lies at beat b: a figure turned so looks to the right edge (and + PI: to the left)
const rightward = (b) => { const c = poseAt(focusAt(b, false), 0, b, false), x = c.t[0] - c.p[0], z = c.t[2] - c.p[2]; return Math.atan2(-z, x); };
// (Both run in step, like somebody and his mirror image: a foot comes down on every beat and between two)
// back to back, the cord round both of them; then each goes, and it is drawn out straight and gives. They keep up with the
// line: on an empty floor that is seen by nobody
// (as they run off from each other the leg each leaves behind swings to where the other's is: so one runs a little nearer to us, the other a little farther off)
const ASIDE = 0.10;
// the cord is tied at the small of the back, and goes where the hips go
const tied = (o) => { const p = new THREE.Vector3(); return () => o.userData.at('pel', p, 0, 0.055, -0.11).toArray(); };
export function backToBack(W) {
  const L = midline(57, 74, { w: 3 }), RT = rightward(63), k = 9.0, spot = (b, d) => { const q = tall() ? L.bank(b + 2.9, 6.6) : L.bank(b + 1.4, 9.8); return { x: q.x + Math.sin(RT) * d * k, z: q.z + Math.cos(RT) * d * k }; };
  const make = (f, side) => { const one = f('stand'), two = f('run'), st = { p: [0, 0, 0] }; for (const o of [one, two]) { giant(o, k); W.add(o, spot(60, 0).x, spot(60, 0).z, { ry: RT + (side < 0 ? Math.PI : 0) }); }
    const at = (b) => { const q = spot(b, side * (0.17 + Math.max(0, b - 65.8) * 0.36 + Math.max(0, b - 69.8) ** 2 * 0.6)), d = b > 65.8 ? side * ASIDE * k : 0; return { x: q.x + Math.cos(RT) * d, z: q.z - Math.sin(RT) * d }; };
    W.each((b) => { const q = at(b); one.visible = b > 57.8 && b <= 65.8; two.visible = b > 65.8 && b < 71.7; for (const o of [one, two]) { o.position.x = q.x; o.position.z = q.z; } two.userData.step(b * 4 + (side > 0 ? 2 : 0)); }); return tied(two); };
  const A = make((s) => him('uniform', s), -1), C = make((s) => her('uniform', s), 1), e = new THREE.Group(); W.add(e, 0, 0);
  const o0 = spot(62, 0), E = eight(W, [o0.x, 1.0 * k, o0.z], { from: 59, takes: 2.6, till: 64.4, size: 1.12 * k, width: 0.026 * k, deep: 0.27 * k, turn: [Math.sin(RT), Math.cos(RT)] }); const parts = W.root.children.filter(q => q.name === 'the eight' && q.userData.place === W.places.indexOf(W.cur)), home = parts.map(q => q.position.clone());
  W.each((b) => { if (b < 56 || b > 69) return; const q = spot(b, 0); parts.forEach((o, i) => { o.position.x = home[i].x + q.x - o0.x; o.position.z = home[i].z + q.z - o0.z; }); });
  cord(W, A, C, { from: 65.6, to: 71.7, breaks: 69.8, sag: (b) => 3.4 * Math.max(0, 1 - (b - 65.6) / 4), loop: (b) => 2.0 * Math.max(0, 1 - (b - 65.6) / 3.6), wave: () => 0.2, width: 0.13 });
}
// he runs, the line beside him
export const running = (W) => beside(W, him('uniform', 'run'), { from: 71.6, to: 75.4, f: 3.4, r: 3.4, s: LIFE, gait: 4.3 });      // (4.3: as fast as the ground goes by)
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
  set(him, HIS, 0.20, 0); set(her, HERS, -0.28, 0.12);
}
const clampT = (T, b) => T.length ? Math.min(1, T.filter(t => t <= b).length / T.length) : 0;
export const dancing = (W) => {
  only(W, put(W, her('miko', 'dance'), { b: 97.2, x: 0.72, foot: 0.96, face: 'here', tall: { b: 98.4, x: 0.78 } }), 0, 98.9);
  only(W, put(W, her('miko', 'dance'), { b: 100.4, x: 0.30, foot: 0.94, face: -150, tall: { b: 100.2, x: 0.28 } }), 98.4); };
export const waving = (W, H) => put(W, her('uniform', 'wave'), { b: 153.4, x: 0.74, foot: 0.98, ground: H, tall: { b: 153.4, x: 0.80 } });
export const reaching = (W) => put(W, him('uniform', 'wave'), { b: 147.8, x: 0.72, foot: 1.0, face: 5, tall: { b: 148.0, x: 0.76 } });
// the last run, faster and faster: another picture every four or five beats, while the way stays where it is in the picture.
// Their feet and the cord; the two from the side, the cord drawn tight; her face; his; from above, one straight line; and at
// last they run away from us, one on each side of the way, out into the white
// a place in the picture: x to the right and y down, as parts of it, d metres in front of the camera
const lens = (b) => { const T = tall(), c = poseAt(focusAt(b, T), 0, b, T), f = [0, 1, 2].map(i => c.t[i] - c.p[i]), l = Math.hypot(...f), F = f.map(v => v / l), n = Math.hypot(F[0], F[2]), R = [-F[2] / n, 0, F[0] / n], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], h = Math.tan(c.fov * Math.PI / 360), w = h * innerWidth / innerHeight;
  return { right: Math.atan2(R[0], R[2]), away: Math.atan2(F[0], F[2]), at: (x, y, d) => [0, 1, 2].map(i => c.p[i] + d * (F[i] + R[i] * (2 * x - 1) * w + U[i] * (1 - 2 * y) * h)) }; };
export function apart(W, from, to, wet = false) {
  const [SIDE, HERS, HIS, ABOVE, OVER] = LAST, L = midline(from, to, { w: 3 }), RT = rightward((from + SIDE) / 2), k = 15, D = (b) => 8.2 + 1.2 * (b - from) / (SIDE - from) + 9 * Math.max(0, b - SIDE + 1.1) ** 2;
  const feet = (b, d) => { const q = tall() ? L.bank(b + 3.0, 4.6) : L.bank(b + 1.8, 7.0); if (tall()) d *= 0.56; return [q.x + Math.sin(RT) * d, 0, q.z + Math.cos(RT) * d]; }, t = (b, a, e) => Math.min(1, Math.max(0, (b - a) / (e - a)));
  // side: -1 she, who runs to the left, 1 he, to the right. Where each is at beat b: [x, y, z, turn, size]
  const where = (b, side) => { const P = tall();
    if (b < SIDE) { const q = feet(b, side * D(b)), d = side * ASIDE * k; return [q[0] + Math.cos(RT) * d, 0, q[2] - Math.sin(RT) * d, RT + (side < 0 ? Math.PI : 0), k]; }
    const c = lens(b), run = c.right + (side < 0 ? Math.PI : 0), on = (x, y, d) => { const q = c.at(x, y, d); return [q[0], 0, q[2]]; };
    if (b < HERS) { const u = t(b, SIDE, HERS); return [...on(0.5 + side * (P ? 0.16 + 0.16 * u : 0.10 + 0.24 * u), 0.5, P ? 46 : 40), run, P ? 9 : 10]; }
    if (b < ABOVE) { if ((b < HIS) !== (side < 0)) return null; const u = b < HIS ? t(b, HERS, HIS) : t(b, HIS, ABOVE), z = P ? 50 : 8, q = P ? c.at(0.5 + side * (0.10 * u - 0.05), 0.24, 70) : c.at(0.5 + side * (0.08 * u - 0.36), 0.32, 6); return [q[0], q[1] - 1.50 * z, q[2], run + side * 0.22, z]; }        // (upright: far off and huge, the floor hides them from the waist down)
    if (b < OVER) { const u = t(b, ABOVE, OVER); return [...on(0.5 + side * (0.16 + 0.24 * u), P ? 0.30 : 0.34, 30), run, 3.4]; }
    const u = t(b, OVER, to); return [...on(0.5 + side * (P ? 0.27 : 0.20), 0.5, 27 + 26 * u), c.away + side * 0.30, 5.2]; };        // (whole from head to foot, from the first moment: never a body right before the lens)
  const make = (f, side) => { const o = giant(f('uniform', 'run'), k), S = []; W.add(o, 0, 0); o.traverse(m => { if (m.isMesh && m.castShadow) S.push(m); });
    W.each((b) => { const q = b > from && b < to && where(b, side); if (!(o.visible = !!q)) return; o.position.set(q[0], q[1], q[2]); o.rotation.y = q[3]; o.scale.setScalar(q[4]); const near = b >= HERS && b < ABOVE; for (const m of S) m.castShadow = !near; o.userData.step(b * 4 + (side > 0 ? 2 : 0)); }); return tied(o); };
  // upright, face by face: where the floor cuts them off, a low band of light, as far away as they are. On water a bank of evening mist lies there instead, in the colours of this sky, and the water shows it too
  const low = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: wet ? skyUniforms() : {}, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: !wet ? 'varying vec2 v; void main() { gl_FragColor = vec4(mix(vec3(0.56, 0.22, 0.34), vec3(0.65, 0.29, 0.25), smoothstep(0.05, 0.75, v.y)), smoothstep(1.0, 0.45, v.y) * smoothstep(0.0, 0.10, v.y) * smoothstep(0.0, 0.2, v.x) * smoothstep(1.0, 0.8, v.x)); }' : `varying vec2 v; uniform sampler2D skN; uniform float skT; uniform vec3 skHor, skLit, skSh; void main() { vec2 p = vec2(v.x * 0.42 + skT * 0.0012, v.y * 0.11); float n = texture2D(skN, p).a * 0.55 + texture2D(skN, p * 2.7 + 0.31).r * 0.30 + texture2D(skN, p * vec2(7.3, 9.0) + 0.7).b * 0.15, top = 0.70 + 0.75 * (n - 0.5), up = v.y / top;
      gl_FragColor = vec4(mix(skHor, mix(skHor, skLit, 0.75), smoothstep(0.35, 0.95, up)), smoothstep(1.0, 0.55, up) * smoothstep(0.0, 0.10, v.x) * smoothstep(1.0, 0.90, v.x)); }` }));
  low.frustumCulled = false; low.renderOrder = 3; low.name = wet ? 'mist on the water' : 'light at the edge of the floor'; W.add(low, 0, 0);
  W.each((b) => { if (!(low.visible = tall() && b >= HERS && b < ABOVE)) return; const c = lens(b), q = c.at(0.5, 0.52, 60), l = c.at(0, 0.52, 60), t0 = c.at(0.5, 0.44, 60); low.position.set(q[0], q[1], q[2]); low.rotation.y = c.away + Math.PI; low.scale.set((wet ? 2.5 : 2) * Math.hypot(l[0] - q[0], l[2] - q[2]), 2 * Math.abs(t0[1] - q[1]), 1); });
  const A = make(her, -1), C = make(him, 1), tight = (b) => b >= SIDE ? 1 : 0;
  cord(W, A, C, { from, to: HERS, sag: (b) => tight(b) ? 0 : 6.4 - 1.4 * (b - from) / (SIDE - from), loop: (b) => (1.5 + 0.2 * Math.sin(b)) * (1 - tight(b)), wave: (b) => tight(b) ? 0.10 : 0.4, width: 0.13 });
  cord(W, A, C, { from: ABOVE, to: OVER, sag: () => 0, wave: () => 0.03, width: 0.10 });
}
// on the roof of his house, looking over the city to where he will fly
export const leaving = (W) => only(W, put(W, him('uniform', 'back'), { b: 131, x: 0.69, foot: 0.775, tall: { b: 131.8, x: 0.30, foot: 0.72 } }), 128, 135.4);
// before the door, before it slides open
export const door = (W) => put(W, her('winter', 'back'), { b: 203, x: 0.76, foot: 0.90, tall: { x: 0.70 } });
