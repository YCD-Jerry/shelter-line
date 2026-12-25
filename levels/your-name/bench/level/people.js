// The passers-by by themselves: ?show=class (a lesson: pupils at their desks, and a teacher who turns round at beat 8),
// ?show=table (what people do at a table, two cooks at their counter, and those who wait at table),
// ?show=pairs (who is out with somebody: couples, friends, pupils, a grown-up with a child, two old people; on the right as told, on the left as a crowd does it by itself)
// ?show=size (a man, a woman and a child beside what stands in a street; the white post is two metres high, a band every half metre)
// ?show=rain (umbrellas over a wet pavement: on the right one of each colour, walking, standing, talking, two under one; on the left a crowd in rain, and behind it one in snow)
// ?show=up (between beat 10 and beat 12 they stop, one after the other, and look up at the sky; on the right as told, one of each kind, on the left a crowd of a festival)
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { crowd, person, acts, SEAT, DESK, COUNTER } from 'places/folk.js';
import { LIFE } from 'places/size.js';
import { damp, inTheWet } from 'places/damp.js';
import { car, vending, boxes, guard } from 'places/streetkit.js';
import { bicycle, busStop, whiteRail, cone } from 'places/kerbside.js';
import { cityBus } from 'places/citybus.js';
import { makeVendingMachine } from 'models/street.js';

const mat = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
export const CLASS = [{ id: 'class', len: 30, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 6), x0 = c.x + 7, z0 = c.z + 2, wood = mat(0xd9b07c), steel = mat(0x98a2ab), board = mat(0x2f5a48), box = (m, w, h, d, x, y, z) => { const o = mesh(new THREE.BoxGeometry(w * LIFE, h * LIFE, d * LIFE), m, 0, 0, 0, true); o.receiveShadow = true; W.add(o, x0 + x * LIFE, z0 + z * LIFE, { y: y * LIFE }); };
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.planks, { colour: 0xb08a62 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  const L = [], what = ['write', 'attend', 'chin', 'write', 'attend', 'write', 'write', 'chin', 'attend', 'write', 'attend', 'write'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = (2 - i) * 1.25, z = -j * 1.35; L.push([x0 + x * LIFE, z0 + z * LIFE, 0, 0, 0, { who: (i + j) % 2 ? 'summerSchoolM' : 'summerSchoolF', pose: what[(i * 5 + j * 3) % 12] }]);
    box(wood, 0.65, 0.02, 0.45, x, 0.69, z + 0.28); box(steel, 0.60, 0.10, 0.36, x, 0.62, z + 0.30); for (const e of [-0.29, 0.29]) for (const f of [0.10, 0.46]) box(steel, 0.025, 0.68, 0.025, x + e, 0.34, z + f); box(wood, 0.38, 0.02, 0.38, x, 0.41, z - 0.25); box(wood, 0.38, 0.12, 0.02, x, 0.72, z - 0.46); for (const e of [-0.17, 0.17]) { box(steel, 0.02, 0.40, 0.02, x + e, 0.20, z - 0.08); box(steel, 0.02, 0.78, 0.02, x + e, 0.39, z - 0.45); } box(mat(0xf6f6f2), 0.36, 0.006, 0.257, x, 0.703, z + 0.255); }
  yield; crowd(W, L, { seed: 3, wear: 'class' });
  box(board, 4.2, 1.15, 0.03, 0, 1.55, 3.015); const t = person({ who: 'teacher', pose: 'board', seed: 2 }); t.scale.setScalar(LIFE); W.add(t, x0 + 0.5 * LIFE, z0 + 2.5 * LIFE); acts(W, t, [[a + 8, 'toClass'], [a + 16, 'toBoard']]);
} }];
export const TABLE = [{ id: 'table', len: 30, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 6), x0 = c.x - 1, z0 = c.z + 17, wood = mat(0xa8784c), dark = mat(0x4a3a34), top = mat(0xe9e5dd, 0.4), steel = mat(0xb4bcc4, 0.4), put = (g, m, x, y, z) => { const o = mesh(g, m, 0, 0, 0, true); o.receiveShadow = true; W.add(o, x0 + x * LIFE, z0 + z * LIFE, { y: y * LIFE }); }, box = (m, w, h, d, x, y, z) => put(new THREE.BoxGeometry(w * LIFE, h * LIFE, d * LIFE), m, x, y, z), disc = (m, r, h, x, y, z) => put(new THREE.CylinderGeometry(r * LIFE, r * LIFE, h * LIFE, 28), m, x, y, z);
  const floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.planks, { colour: 0xb08a62 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  // two at each table, face to face: the feet 0.43 from its middle
  const L = [], who = ['summerF', 'casualM', 'blouseF', 'officeM', 'officeF', 'shirtM', 'oldF', 'oldM'], what = ['chat', 'hear', 'sip', 'wine', 'dine', 'glee', 'hear', 'chat'];
  for (let i = 0; i < 4; i++) { const x = (1.5 - i) * 1.7; disc(top, 0.35, 0.025, x, DESK - 0.0125, 0); disc(dark, 0.028, DESK, x, DESK / 2, 0); disc(dark, 0.20, 0.03, x, 0.015, 0);
    for (const e of [-1, 1]) { const n = i * 2 + (e > 0 ? 1 : 0); L.push([x0 + x * LIFE, z0 + e * 0.43 * LIFE, e > 0 ? Math.PI : 0, 0, 0, { who: who[n], pose: what[n] }]); box(wood, 0.40, 0.03, 0.40, x, SEAT - 0.015, e * 0.66); box(wood, 0.40, 0.30, 0.025, x, SEAT + 0.30, e * 0.89); for (const f of [-0.18, 0.18]) for (const g of [0.48, 0.88]) box(dark, 0.025, g > 0.6 ? 0.86 : SEAT, 0.025, x + f, g > 0.6 ? 0.43 : SEAT / 2, e * g); if (what[n] === 'dine') disc(top, 0.13, 0.012, x + e * 0.02, DESK + 0.006, e * 0.195); } }
  // the kitchen's counter behind them; its edge is 0.17 before the cooks' feet
  box(steel, 5.2, 0.03, 0.62, 0, COUNTER - 0.015, 2.60); box(dark, 5.1, COUNTER - 0.03, 0.54, 0, (COUNTER - 0.03) / 2, 2.60); for (const [x, pose] of [[1.5, 'plate'], [-0.2, 'stir'], [-1.7, 'plate']]) { L.push([x0 + x * LIFE, z0 + (2.91 + 0.17) * LIFE, Math.PI, 0, 0, { who: 'cook', pose }]); if (pose === 'plate') for (const d of [-0.02, 0.34]) disc(top, 0.14, 0.014, x + d, COUNTER + 0.007, 2.72); }
  L.push([x0 - 3.3 * LIFE, z0 + 1.0 * LIFE, 2.6, 0, 0, { who: 'waiterF', pose: 'tray' }], [x0 + 1.4 * LIFE, z0 + 1.35 * LIFE, -Math.PI / 2, 1, 0, { who: 'waiterM' }], [x0 - 0.6 * LIFE, z0 - 1.6 * LIFE, Math.PI / 2, 1, 0, { who: 'waiterF' }]); yield; crowd(W, L, { seed: 8 });
} }];
export const PAIRS = [{ id: 'pairs', len: 40, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 10), floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.flags || PAINT.planks, { colour: 0xb9bcc2 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  // u along the line's way, s across it (above 0: to its right); they come towards who looks
  const D = Math.SQRT1_2, at = (u, s, t = 0) => [c.x + (u - s) * D, c.z + (u + s) * D, -Math.PI * 0.75 + t], go = (u, s, who, w, how, pose) => [...at(u, s), pose ? 0 : 1, 0, { who, with: { who: w }, how, pose }];
  const F = 'casualF', T = [[F, 'casualM', 'hand'], ['summerF', 'summerM', 'hand'], ['blouseF', 'kidF'], ['summerM', 'kidM'], ['schoolF', 'schoolF'], ['summerSchoolM', 'summerSchoolM'], ['oldF', 'oldM'], ['yukataF', 'yukataM', 'hand'], ['yukataF', 'kidYukata'], ['officeM', 'shirtM'], ['coatF', 'coatM', 'hand'], ['yukataF', 'yukataM', 'hand', 'sky'], ['summerM', 'kidF', 'lead', 'sky']];
  crowd(W, T.map((q, i) => go((i % 5) * 7 - 10, 7 + Math.floor(i / 5) * 5, ...q)), { seed: 4 }); yield;
  // on somebody's back: walking, and standing (the last two look up)
  const B = [['casualF', 'oldF'], ['casualM', 'kidF'], ['summerM', 'oldM'], ['summerF', 'kidM'], ['yukataM', 'kidYukata'], ['officeM', 'oldF', 'stand'], ['summerM', 'kidF', 'sky'], ['yukataM', 'kidYukata', 'sky']];
  crowd(W, B.map(([a, b, pose], i) => go((i % 5) * 7 - 7, 22 + Math.floor(i / 5) * 5, a, b, 'back', pose)), { seed: 9 }); yield;
  const L = []; for (let i = 0; i < 48; i++) L.push([...at((i % 8) * 4.2 - 10 + (i * 7 % 5) * 0.4, -7 - Math.floor(i / 8) * 3 - (i * 3 % 4) * 0.3, i % 11 === 5 ? Math.PI : 0), i % 6 === 4 ? 0 : 1]); crowd(W, L.slice(0, 16), { seed: 5, wear: 'school' }); crowd(W, L.slice(16, 32), { seed: 6 }); crowd(W, L.slice(32), { seed: 7, wear: 'festival' });
} }];
export const UP = [{ id: 'up', len: 40, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 10), floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.flags || PAINT.planks, { colour: 0xb9bcc2 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  // u along the line's way, s across it (above 0: to its right), t: so far they are turned away from who looks; what there is to see is behind him
  const D = Math.SQRT1_2, at = (u, s, t = 0) => [c.x + (u - s) * D, c.z + (u + s) * D, -Math.PI * 0.75 + t], up = { at: [a + 10, a + 12], way: -Math.PI * 0.75 }, w = (who, how) => ({ with: { who }, how });
  const T = [[1.6, 1, { who: 'casualM' }], [3.1, 1, { who: 'casualF', ...w('casualM', 'hand') }], [0.2, 1, { who: 'summerF', ...w('kidF', 'lead') }], [2.4, 1, { who: 'yukataF', ...w('yukataM', 'hand') }], [3.0, 1, { who: 'summerM', ...w('kidM', 'back') }], [1.1, 1, { who: 'schoolF', ...w('schoolF', 'talk') }],
    [2.8, 0, { who: 'officeM', pose: 'bag' }], [1.2, 0, { who: 'blouseF', pose: 'phone' }], [-2.2, 0, { who: 'summerF', pose: 'stand', ...w('summerM', 'hand') }], [3.1, 0, { who: 'casualM', pose: 'stand', ...w('kidF', 'back') }], [0.1, 0, { who: 'shirtM', pose: 'photo' }], [1.9, 0, { who: 'kidYukata', pose: 'stand' }],
    [-1.4, 0, { who: 'yukataF', pose: 'stand', ...w('kidYukata', 'lead') }], [2.2, 0, { who: 'oldM', pose: 'stand' }], [-2.9, 0, { who: 'casualF', pose: 'talk' }], [0.3, 0, { who: 'casualM', pose: 'answer' }]];
  crowd(W, T.map(([t, go, own], i) => [...at((i % 4) * 5 - 6, 7 + Math.floor(i / 4) * 5, t), go, 0, own]), { seed: 4, up }); yield;
  const L = []; for (let i = 0; i < 26; i++) L.push([...at((i % 6) * 5 - 10 + (i * 7 % 5) * 0.4, -10 - Math.floor(i / 6) * 4 - (i * 3 % 4) * 0.3, (i * 5 % 7) * 0.9), i % 5 < 3 ? 1 : 0]); crowd(W, L, { seed: 7, wear: 'festival', up });
} }];
export const RAIN = [{ id: 'rain', len: 40, keys: [[0, ...light.rain]], *build(W, a) {
  const c = posAt(a + 10), floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), damp(groundMat(PAINT.flags || PAINT.planks, { colour: 0x868d98 }), { value: 1 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  // u along the line's way, s across it (above 0: to its right); they come towards who looks
  const D = Math.SQRT1_2, at = (u, s, t = 0) => [c.x + (u - s) * D, c.z + (u + s) * D, -Math.PI * 0.75 + t], two = (who, how, side) => ({ with: { who }, how, side });
  const T = [['coatF', 1, 'red'], ['coatM', 1, 'black'], ['officeM', 1, 'navy'], ['officeF', 1, 'clear'], ['casualF', 1, 'beige'], ['oldF', 1, 'plum'], ['oldM', 1, 'grey'], ['schoolF', 1, 'clear', two('schoolF')], ['coatM', 1, 'red', two('coatF', 'share')], ['casualM', 1, 'clear', two('summerF', 'share')],
    ['blouseF', 0, 'rose', { pose: 'phone' }], ['shirtM', 0, 'steel', { pose: 'stand' }], ['casualF', 0, 'sky', { pose: 'talk' }], ['casualM', 0, 'green', { pose: 'answer' }], ['coatF', 0, 'ivory', { pose: 'stand' }], ['schoolM', 0, 'clear', { pose: 'phone' }], ['coatM', 0, 'navy', { pose: 'stand', ...two('coatF', 'share') }], ['officeM', 0, 'black', { pose: 'bag' }]];
  const list = [...crowd(W, T.map(([who, go, umbrella, own], i) => [...at((i % 5) * 5 - 8, 7 + Math.floor(i / 5) * 5, go ? 0 : (i * 5 % 7) * 0.5 - 1.5), go, 0, { who, umbrella, ...own }]), { seed: 4 })]; yield;
  const L = (n, s0) => Array.from({ length: n }, (_, i) => [...at((i % 6) * 5 - 10 + (i * 7 % 5) * 0.4, s0 - Math.floor(i / 6) * 4 - (i * 3 % 4) * 0.3, i % 5 < 4 ? 0 : (i * 5 % 7) * 0.9), i % 5 < 4 ? 1 : 0]);
  list.push(...crowd(W, L(24, -7), { seed: 7, umbrellas: 0.9 }), ...crowd(W, L(12, -25), { seed: 3, wear: 'winter', umbrellas: 0.8 })); inTheWet(W, list, a - 4, a + 40);
} }];
export const SIZE = [{ id: 'size', len: 40, keys: [[0, ...light.noon]], *build(W, a) {
  const c = posAt(a + 10), floor = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.flags || PAINT.planks, { colour: 0xb9bcc2 }), 0, 0, 0, false); floor.receiveShadow = true; W.add(floor, c.x, c.z, { y: -0.01 });
  // u along the line's way, s across it (above 0: to its right); everything shows its side to who looks
  const D = Math.SQRT1_2, at = (u, s, t = 0) => [c.x + (u - s) * D, c.z + (u + s) * D, -Math.PI * 0.75 + t], put = (o, u, s, t) => { const [x, z, ry] = at(u, s, t); W.add(o.clone(), x, z, { ry }); }, SIDE = Math.PI / 2, L = [];
  const T = [[car('car', 0xe9ebea), 5.4], [car('taxi', 0x1c2340), 5.4], [car('van', 0xf1f2f0), 5.4], [cityBus({ band: 0x2f7f9a }), 11.2], [vending(), 3.2, 0], [makeVendingMachine({ variant: 1 }), 2.0, 0], [boxes(), 2.6, 0], [guard(), 3.4, 0], [whiteRail(), 3.4], [bicycle(0x3a6a9c), 2.6], [busStop('駅前'), 2.0, 0], [cone(), 1.6, 0]];
  const post = new THREE.Group(); for (let i = 0; i < 4; i++) post.add(mesh(new THREE.BoxGeometry(0.12, 0.5 * LIFE, 0.12), mat(i % 2 ? 0xd8342a : 0xf6f6f2), 0, (i + 0.5) * 0.5 * LIFE, 0));
  // (two rows: vehicles, and what stands on the pavement)
  let u = -20, s = 24; T.forEach(([o, w, t = SIDE], i) => { if (i === 4) { u = 14; s = 11; } put(o, u, s - w / 2 - 1.6, t); put(post, u, s, 0); const who = [['casualM', 'summerF'], ['officeM', 'blouseF'], ['shirtM', 'casualF'], ['summerM', 'coatF']][i % 4]; L.push([...at(u, s + 1.3), 0, 0, { who: who[0], pose: 'stand' }], [...at(u, s + 2.6), 0, 0, { who: who[1], pose: 'stand' }]); if (i % 3 === 0) L.push([...at(u, s + 3.7), 0, 0, { who: 'kidF', pose: 'stand' }]); s -= w + 7.0; }); yield;
  crowd(W, L, { seed: 4 });
} }];
