// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import * as THREE from 'three';
import { mesh, once, Kit, craft, box, PAINT as FLAT } from 'models/core.js';
import { posAt, P } from 'engine/path.js';
import { light } from 'places/lights.js';
import { room } from 'places/room.js';
import { town, gone } from 'places/town.js';
import { tokyo } from 'places/tokyo.js';
import { rim } from 'places/rim.js';
import { crater } from 'places/crater.js';
import { cave, bottle } from 'places/cave.js';
import { station } from 'places/station.js';
import { door } from 'places/door.js';
import { ribbon } from 'places/cord.js';
import { house } from './house.js';
import { rockPainting, handsOver } from './story.js';
import { fall } from './fall.js';
import { comet } from 'places/comet.js';
import { T, HER } from './level.js';

const CLEARER = { ...light.mist[0], sat: 0.74, sky: 0xa4bcc8, air: 0xa8bec8, top: 0x8aa6b6, fog: [80, 620] };                        // no rain yet, everything grey: the water has to be seen from one end to the other
// the mist that shuts the chapter, the very same that chapter 3 opens with (its level/places.js, VEIL): a few steps, then nothing
const [GOLD, GOLDLOOK] = light.gold, M = 0xf0dccb;
const VEIL = [{ ...GOLD, con: 1.08, sun: { ...GOLD.sun, k: 2.6 }, sky: 0xd8cfe6, hemi: 1.0, air: M, top: M, fog: [9, 34], film: { ...GOLD.film, zen: 0xd9d2e4, mid: 0xe8d8d6, hor: M, lit: M, sh: 0xdccfd6, cum: 0, high: 0, deck: 0, disc: 0, flare: 0, sunE: 0.5 } }, GOLDLOOK];
const NEARER = { ...light.mist[0], sat: 0.8, sky: 0x94bcc4, ground: 0x44685e, air: 0x9cc0c4, fog: [26, 230] };                          // in the bowl the tree has to be seen from the far side
// while the cord goes over there is nobody else: white, and lilac toward the ground
const [EV, EVLOOK] = light.evening, LILAC = [{ ...EV, con: 1.05, sun: { ...EV.sun, colour: 0xfff0f4, k: 2.6, line: 3 }, sky: 0xf4f0ff, ground: 0xd8c4ec, hemi: 1.15, air: 0xf0e2fa, top: 0xe4eef8, exposure: 1.12, bloom: 0.3, fog: [18, 31], film: { ...EV.film, zen: 0xd6e6f4, mid: 0xf6f2fb, hor: 0xecd6f8, lit: 0xffffff, sh: 0xe4dcf4, sunC: 0x000000, squeeze: 1, star: 0, cum: 0, high: 0 } }, { ...EVLOOK, shade: [0.94, 0.9, 1.1] }];
const HILL = 16;                                                            // every time the same town (seed)

// a length of the cord on the way itself, beside the line, from beat a to beat b: it goes round the corners with it
function cord(W, a, b) {
  const L = [{ beat: a, ...posAt(a) }, ...P.filter(p => p.beat > a && p.beat < b), { beat: b, ...posAt(b) }], S = 1.15, pts = [];
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(l / 1.6)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const k = j / n, w = 0.10 * Math.sin((p.beat + (q.beat - p.beat) * k) * 5.3); pts.push([p.x + (q.x - p.x) * k + S + w, 0.1, p.z + (q.z - p.z) * k - S + w]); } }
  return W.add(ribbon(pts, { width: 0.1, sway: 0, name: 'red cord' }), 0, 0);
}
// the mouth in the foot of the rock, open from three beats before he gets there; behind it only dark. The same one both times
function mouth(W, at) {
  door(W, { at, kind: 'stone', open: at - 3 }); const p = posAt(at), A = posAt(at - 0.02).dir === 'A', d = 2.2;
  const o = mesh(new THREE.PlaneGeometry(6.4, 6), once('themouth', () => new THREE.MeshBasicMaterial({ color: 0x05060a, side: THREE.DoubleSide })), 0, 0, 0, false); o.name = 'the dark in the mouth'; o.userData.hangs = 'in the rock'; W.add(o, p.x + (A ? d : 0), p.z + (A ? 0 : d), { y: 2.9, ry: A ? -Math.PI / 2 : Math.PI });
}
// what was made for the one who lives in the rock: two flasks on a cut stone beside the mouth
function offering(W, at, side) {
  const p = posAt(at), A = posAt(at - 0.02).dir === 'A', f = -3.2, k = new Kit(3); k.add(box(3.4, 0.9, 2.2, 0.08), 0x9a958c, FLAT, 0, 0.1, 0); k.add(box(2.9, 0.3, 1.8, 0.05), 0xb4aea2, FLAT, 0, 0.68, 0);
  const g = new THREE.Group(); g.add(craft(k.geo(0.2, 0.5))); for (const x of [-0.75, 0.75]) { const b = bottle(); b.position.set(x, 0.83, 0); b.rotation.y = x + 2; g.add(b); } g.name = 'offering';
  W.add(g, p.x + (A ? f : side), p.z + (A ? side : f), { ry: -Math.PI * 0.75, solid: true });
}
const place = (id, from, keys, build, more = {}) => ({ id, from, keys, build, ...more });

export const PLACES = [
  // the room chapter 1 ended in, its paper door; it slides open, and there is the morning
  place('house', -4, [[-4, ...light.room]], (W) => house(W, -4, -2.4)),
  place('home', T.OUTSIDE, [[T.OUTSIDE, ...light.morning]], (W) => town(W, T.OUTSIDE, T.CITY + 2, { time: 'morning', seed: HILL, lake: 11 })),
  // one city, one long day: the rain is over, the lamps come on
  place('city', T.CITY, [[T.CITY, ...light.rain], [T.BACK + 4, ...light.rain], [T.BACK + 22, ...light.evening]],
    function* (W) { yield* tokyo(W, T.CITY, T.TOWN2 + 2, { time: 'rain' }); for (const [a, b] of [[58, 62], [66, 70], [74, 78], [82, 86]]) cord(W, a, b); }),
  // the refrain: from day to day, quicker and quicker
  place('home2', T.TOWN2, [[T.TOWN2, ...light.morning]], (W) => town(W, T.TOWN2, T.CITY2 + 2, { time: 'morning', seed: HILL })),
  place('city2', T.CITY2, [[T.CITY2, ...light.cityNight]], function* (W) { yield* tokyo(W, T.CITY2, T.OFFER + 2, { time: 'night', seed: 41 }); comet(W, { come: T.CITY2 - 1, gone: T.OFFER, size: 0.26, head: [0.80, 0.13], drift: 0 }); }),        // (one comet over both of them, and nobody minds it)
  // autumn: over the stones in the water to the mouth in the rock, with what she made; the sun goes down meanwhile
  place('offer', T.OFFER, [[T.OFFER, ...light.gold], [T.OFFER + 6, ...light.gold], [T.MOUTH1 - 1, ...light.twilight]], function* (W) { yield* crater(W, T.OFFER, T.MOUTH1 + 1.3, { time: 'autumn', mouth: true }); mouth(W, T.MOUTH1); offering(W, T.MOUTH1, 4.6); }),
  place('feast', T.FEAST, [[T.FEAST, ...light.festival], [T.OUT, ...light.festival], [T.OUT + 2, ...light.hush]], function* (W) { yield* town(W, T.FEAST, T.GONE + 2, { time: 'festival', seed: HILL, out: T.OUT + 2 }); comet(W, { come: T.FEAST, gone: T.GONE + 0.6, size: 0.45, head: [0.62, 0.30], drift: 0.05 }); }),
  // nobody; the same slope
  place('gone', T.GONE, [[T.GONE, CLEARER, light.mist[1]]], (W) => gone(W, T.GONE, T.RIM + 2, { seed: HILL, lake: 164 })),
  place('rim', T.RIM, [[T.RIM, ...light.mist]], (W) => rim(W, T.RIM, T.BOWL + 2, { rain: true, tree: T.BAND + 10 })),
  // the same bowl in the rain, the same stones, the same mouth
  place('bowl', T.BOWL, [[T.BOWL, ...light.mist], [T.BOWL + 8, NEARER, light.mist[1]]], function* (W) { yield* crater(W, T.BOWL, T.CAVE, { time: 'rain', mouth: true, brook: 16.6 }); cord(W, T.THERE, T.MOUTH2 - 1.2); mouth(W, T.MOUTH2); }),
  // ---- the song is over; nobody taps
  place('cave', T.CAVE, [[T.CAVE, ...light.cave], [T.FALL - 1, ...light.cave]], function* (W) { yield* cave(W, T.CAVE, T.FALL + 1, { bottles: 243 }); rockPainting(W, T.FALL + 1.6, T.FALL - 2.2); }),
  place('fall', T.FALL, [[T.FALL, ...light.fall]], (W) => fall(W, T.FALL, T.TRAIN)),
  place('train', T.TRAIN, [[T.TRAIN, ...light.evening], [HER.gives - 1.6, ...light.evening], [HER.gives + 0.8, ...LILAC], [HER.leaves - 0.4, ...LILAC], [HER.leaves + 2, ...light.evening]],
    function* (W) { yield* station(W, T.TRAIN, T.ROOM + 1, { diary: false }); handsOver(W, { from: HER.gives, by: HER.by, leaves: HER.leaves - 0.6 }); }),
  place('waking', T.ROOM, [[T.ROOM, ...light.waking], [T.ROOM + 3, ...light.room]], function* (W) { yield* room(W, T.ROOM, T.TOWN + 1, { stand: false }); door(W, { at: T.TOWN - 0.8, kind: 'paper', open: T.TOWN - 2.6 }); }),
  place('eve', T.TOWN, [[T.TOWN, ...light.gold]], (W) => town(W, T.TOWN, T.LAST + 2, { time: 'festival', seed: HILL })),
  place('last', T.LAST, [[T.LAST, ...light.gold], [T.LAST + 1.5, ...light.gold], [T.STOP - 2.5, ...VEIL]], (W) => rim(W, T.LAST, T.END + 4, { rain: false })),
];
