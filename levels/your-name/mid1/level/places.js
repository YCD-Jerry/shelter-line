// The one place of this passage: a classroom in the hills, a quarter to four. (plan.js: what is seen when)
import * as THREE from 'three';
import { light } from 'places/lights.js';
import { mitsuha, POSES } from 'places/duo.js';
import { crowd, person, acts } from 'places/folk.js';
import { K, T, ROOM, HER, BOOK, at, desk } from './plan.js';
import { classroom } from './stand_in.js';
import { notebook } from './notebook.js';

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// at her desk: she has stopped writing and looks up. (metres from between the hips; duo.js)
const leg = (s, z) => ({ t: [0, 0, 1], s: [0, -1, 0], foot: [s * 0.085, -0.345, z], pole: [s * 0.05, 0.6, 1], toe: 0.08, lift: 0 });
POSES.desk = { her: { lean: 0.12, side: 0.05, twist: 0.10, head: [-0.02, 0.14, 0.12], armL: { u: [0, -1, 0], f: [0, 0, 1], at: [0.215, 0.240, 0.350], pole: [1, -0.5, -0.3], h: [-0.75, -0.12, 0.7], n: [0.1, -1, 0.1], k: 'flat' }, armR: { u: [0, -1, 0], f: [0, 0, 1], at: [-0.270, 0.240, 0.355], pole: [-1, -0.5, -0.4], h: [0.30, -0.16, 1], n: [0.55, -0.8, 0.1], k: 'hold' }, legL: leg(1, 0.40), legR: leg(-1, 0.31), blow: 0.1 } };
POSES.desk.him = POSES.desk.her;
const SIT = 0.045;                                                          // from standing to the seat of a school chair

const [R0, RF] = light.room, HOUR = [{ ...R0, con: 1.22, exposure: 1.12, sat: 1.08, bloom: 0.5, sun: { colour: 0xffd9a0, k: 6.2, x: 27, z: -9, y: 17 }, sky: 0xb8c4e8, ground: 0xa88a6c, hemi: 0.9, air: 0xdcd8d0, top: 0x6aa0d8, fog: [200, 1200], film: { ...light.noon[0].film, zen: 0x3a78c0, mid: 0x86b4dc, hor: 0xf2e2c4, lit: 0xfff2dc, sunC: 0xffdca0, sunE: 0.3, cum: 0.6, high: 0.4 } }, { ...RF, cloud: 0 }];

export const PLACES = [{ id: 'lesson', from: 0, keys: [[0, ...HOUR]], *build(W) {
  const C = yield* classroom(W, { x: ROOM.x, z: ROOM.z, k: K, empty: [HER] }); yield;
  // she
  { const [x, z] = desk(...HER), o = mitsuha({ look: 'uniform', pose: 'desk', face: 'calm' }), p = at(x, SIT, z - 0.52 + 0.02); o.scale.setScalar(K); o.name = 'mitsuha'; W.add(o, p[0], p[2], { y: p[1] }); W.each((b) => o.userData.face?.('calm', b)); } yield;
  // her notebook
  { const o = notebook(), p = at(...BOOK); W.add(o, p[0], p[2], { y: p[1], ry: 0.05 }); const { first, over, second } = o.userData;
    W.each((b) => { const l = Math.max(0, b - T.page + 1.6); const lift = 0.05 * Math.sin(l * 5) ** 2 * smooth(l) * (b < T.page ? 1 : 0); first.uT.value = b < T.page ? lift : 0.02 + 0.965 * smooth((b - T.page) / 0.95); first.uBow.value = -0.9;
      const k = (b - T.over) / (T.white - T.over); second.visible = b > T.over; over.uT.value = smooth(k); over.uBow.value = -1.0; over.uBig.value = 1 + 3.4 * smooth(k) ** 1.4; over.uGo.value.set(-0.40 * smooth(k * 1.4 - 0.4), 0.20 * smooth(k), 0); over.uGlow.value = 0.4 + 0.45 * smooth(k * 1.2 - 0.2); }); } yield;
  // the others: some write, some listen, one looks out of the window like her. The teacher writes the old word on the board, then turns round
  const L = [], what = ['write', 'attend', 'write', 'chin', 'write', 'attend', 'write']; for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) { if (c === HER[0] && r === HER[1] || c === 1 && r === 3 || (c * 7 + r * 3) % 13 === 4 || r === 4 && c < 3) continue; const [x, z] = desk(c, r), p = at(x, 0, z - 0.28); L.push([p[0], p[2], 0, 0, 0, { who: (c + r) % 2 ? 'summerSchoolF' : 'summerSchoolM', pose: what[(c * 5 + r * 3) % 7] }]); }
  crowd(W, L, { seed: 5, wear: 'class' }); { const t = person({ who: 'teacher', pose: 'board', seed: 2 }), p = at(1.15, 0.18, 4.54 - 0.50); t.scale.setScalar(K); W.add(t, p[0], p[2], { y: p[1] }); acts(W, t, [[T.turn, 'toClass']]); }
} }];
