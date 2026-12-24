// Where chapter 2 goes, in the beats of the chart (STORY.md). The places themselves stand in shared/places/; here is only
// the order, the hour, and the red cord, which lies nowhere but on the way one has to go.
import * as THREE from 'three';
import { mesh, once, held, Kit, craft, box, PAINT as FLAT } from 'models/core.js';
import { posAt, P } from 'engine/path.js';
import { light } from 'places/lights.js';
import { home } from './p_home.js';
import { town, gone } from 'places/town.js';
import { signals } from 'places/signals.js';
import { person, crowd } from 'places/folk.js';
import { shinjuku } from 'places/shinjuku.js';
import { footbridge } from 'places/footbridge.js';
import { rim } from 'places/rim.js';
import { crater } from 'places/crater.js';
import { cave, bottle } from 'places/cave.js';
import { station, PLATFORM } from 'places/station.js';
import { trains } from 'places/cars.js';
import { forest } from 'places/forest.js';
import { rain } from 'places/air.js';
// who they are, seen from behind, at the moment the days change over: he where the line turns blue, she where it turns red
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';
import { thin } from '../../ch3/level/vista.js';
import { tidy } from './tidy.js';
import { LIFE } from 'places/size.js';
import { door } from 'places/door.js';
import { ribbon } from 'places/cord.js';
import { cloudSea } from 'engine/skies.js';
import { rng, smooth, wave } from 'places/land.js';
import { rockPainting, handsOver } from './story.js';
// the last picture is the first one of chapter 3 (its level/apart.js, copied): clear, and far off a cloud with a red light in it
import { ruin } from './ruin.js';
import { notes } from './notes.js';
import { apart } from './apart.js';
import { fall } from './fall.js';
import { comet } from 'places/comet.js';
import { T, HER } from './level.js';

const CLEARER = { ...light.mist[0], sat: 0.74, sky: 0xa4bcc8, air: 0xa8bec8, top: 0x8aa6b6, fog: [80, 620] };                        // no rain yet, everything grey: the water has to be seen from one end to the other
// up on the rim the cloud tears open for a while, and the sun stands in the gap
const BREAK = { ...light.mist[0], con: 1.2, sun: { ...light.mist[0].sun, colour: 0xffecc4, k: 3.3 }, sky: 0x94b4cc, exposure: 0.98, fog: [90, 640], film: { ...light.mist[0].film, zen: 0x4f7fa6, mid: 0x86aec6, hor: 0xc4d2d4, lit: 0xeae6d8, sh: 0x7c98aa, sunC: 0xffeccc, cum: 0.9, high: 1, beams: 0.8 } };
const NEARER = { ...light.mist[0], sat: 0.8, sky: 0x9cd0d0, ground: 0x3a6a64, exposure: 1.04, air: 0xa2ccca, fog: [70, 460], film: { ...light.mist[0].film, cum: 0 } };                          // in the bowl the tree has to be seen from the far side
// while the cord goes over there is nobody else: white, and lilac toward the ground
const [EV, EVLOOK] = light.evening, LILAC = [{ ...EV, con: 1.05, sun: { ...EV.sun, colour: 0xfff0f4, k: 2.6, line: 3 }, sky: 0xf4f0ff, ground: 0xd8c4ec, hemi: 1.15, air: 0xf0e2fa, top: 0xe4eef8, exposure: 1.12, bloom: 0.3, fog: [40, 110], film: { ...EV.film, zen: 0xd6e6f4, mid: 0xf6f2fb, hor: 0xecd6f8, lit: 0xffffff, sh: 0xe4dcf4, sunC: 0x000000, squeeze: 1, star: 0, cum: 0, high: 0 } }, { ...EVLOOK, shade: [0.94, 0.9, 1.1] }];
// chapter 1's last light: awake, the sun just up behind the paper (its level/places.js, SUNUP). K1: a beat of its song in beats of this one
const ROOM = light.room[0], SUNUP = { ...ROOM, sun: { colour: 0xffd8a4, k: 1.8, line: 2.4, x: -14, z: -22, y: 24 }, sky: 0xc0b8d8, ground: 0x9a8066, hemi: 0.7, air: 0x3c4878, top: 0x141c3c, exposure: 1.12, sat: 1.12, film: { ...light.festival[0].film, zen: 0x1c3a80, mid: 0x6a78bc, hor: 0xf0b48c, lit: 0xf0c4b0, sh: 0x5a669c, star: 0.15 } }, K1 = 8.226 / 7.571;
// falling: night over a sea of cloud
const [DOWN, DOWNLOOK] = light.fall, FALLING = { ...DOWN, exposure: 1.1, hemi: 0.95, fog: [90, 600], film: { ...DOWN.film, zen: 0x0a1348, mid: 0x27348a, hor: 0x9a6cb4, lit: 0x9a94d8, sh: 0x2e3478, star: 1, cum: 0.9, high: 0.7, deck: 0.8 } };
const PAPER = [{ ...light.room[0], fog: [200, 900], exposure: 1.05, sun: { ...light.room[0].sun, colour: 0xffe6c4, k: 3.4, x: -5, z: -22, y: 20 } }, light.room[1]];      // the desk: lamplight and morning at once
const HILL = 16;                                                            // every time the same town (seed)

// a length of the cord on the way itself, beside the line, from beat a to beat b: it goes round the corners with it
function cord(W, a, b) {
  const L = [{ beat: a, ...posAt(a) }, ...P.filter(p => p.beat > a && p.beat < b), { beat: b, ...posAt(b) }], S = 1.15, pts = [];
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(l / 1.6)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const k = j / n, w = 0.10 * Math.sin((p.beat + (q.beat - p.beat) * k) * 5.3); pts.push([p.x + (q.x - p.x) * k + S + w, 0.1, p.z + (q.z - p.z) * k - S + w]); } }
  return W.add(ribbon(pts, { width: 0.1, sway: 0, name: 'red cord' }), 0, 0);
}
// the way in under the rock, open from three beats before he gets there. The same one both times
const mouth = (W, at) => door(W, { at, kind: 'stone', open: at - 3 });
// what was made for the one who lives in the rock: two flasks on a cut stone beside the mouth
function offering(W, at, side) {
  const p = posAt(at), A = posAt(at - 0.02).dir === 'A', f = -5, k = new Kit(3); k.add(box(3.4, 0.9, 2.2, 0.08), 0x9a958c, FLAT, 0, 0.1, 0); k.add(box(2.9, 0.3, 1.8, 0.05), 0xb4aea2, FLAT, 0, 0.68, 0);
  const g = new THREE.Group(); g.add(craft(k.geo(0.2, 0.5))); for (const x of [-0.75, 0.75]) { const b = bottle(); b.position.set(x, 0.83, 0); b.rotation.y = x + 2; g.add(b); } g.name = 'offering';
  W.add(g, p.x + (A ? f : side), p.z + (A ? side : f), { ry: -Math.PI * 0.75, solid: true });
}
// The walls of the bowl as the film has them: bare brown rock to the edge, no wood on them (crater.js grows meadows and trees up there)
function bare(W, n0, tint = 0x8a745f, beds = true) {
  const rock = new THREE.Color(tint), dark = new THREE.Color(tint).multiplyScalar(0.62), c = new THREE.Color(), m = new THREE.Matrix4();
  for (const o of W.root.children.slice(n0)) {
    if (o.isInstancedMesh && o.count) { let y = 0; if (!beds && /flower|daisy|bloom/i.test(o.name + o.parent?.name)) { o.visible = false; continue; } for (let i = 0; i < o.count; i += Math.max(1, o.count >> 5)) { o.getMatrixAt(i, m); y = Math.max(y, m.elements[13]); } if (y > 4) o.visible = false; continue; }
    if (o.name !== 'crater floor') continue; const P = o.geometry.attributes.position, C = o.geometry.attributes.color;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 2) continue; const x = P.getX(i), z = P.getZ(i), k = smooth((y - 3 - 3 * wave(x, z, 0.08, 2)) / 6), g = wave(x, z, 0.16, 5) * 0.6 + wave(x, z, 0.42, 7) * 0.4; c.fromBufferAttribute(C, i).lerp(g > 0.5 ? rock : dark, k * (0.75 + 0.25 * g)); C.setXYZ(i, c.r, c.g, c.b); P.setY(i, 2 + (y - 2) * 1.55); }
    P.needsUpdate = C.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere();
  }
}
// The heads of the flowers are drawn even when nobody sees them (plants.js switches the test off, because they move): give each
// clump a ball big enough for all it does, and let the camera leave out what lies behind it. Up to 300,000 triangles a picture
const BALL = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.6);
const seen = (o) => { if (o.isInstancedMesh && !o.frustumCulled && o.parent?.parent?.name === 'flowers') { o.boundingSphere = BALL.clone(); o.frustumCulled = true; } };
// the places in the little town: no tree there grows through a house or a pole, no flower through the drinks machine
const TOWNS = new Set(['home', 'lake1', 'lake2', 'feast', 'gone', 'eve']);
const ROOMS = new Set(['house', 'hers', 'waking']);       // (no chest in a wall, no books in a lamp: tidy.js)
const place = (id, from, keys, build, more = {}) => ({ id, from, keys, ...more, build: function* (W) { const n = W.root.children.length, g = build(W); if (g?.next) yield* g; if (TOWNS.has(id)) { thin(W, { trees: /^(tree|far wood)$/, things: /house|lanternPole|utilityPole|stall|gate|torii/i }); thin(W, { trees: /^tree$/, things: /road rail|lanternString/, crown: 0.4 }); thin(W, { trees: /^flowers$/, things: /vendingMachine|house|stoneLantern/, crown: 0.9 }); } if (ROOMS.has(id)) tidy(W, { move: /lowTable|dresser|futon|chest|robe on its rack|books|folding screen|potFlower|floorCushion/, from: /paper wall|paper doors?$|painted doors|house wall|paperLamp/ }); W.root.children.slice(n).forEach(o => o.traverse(seen)); } });

export const PLACES = [
  // the room chapter 1 ended in, the very same picture (its level/places.js, 'door'): she stands before the paper door, the sun behind
  // it. It slides open, and there is the morning
  place('house', -4, [[-4, SUNUP, light.room[1]]], function* (W) { const at = (b) => -4 + (b - 201.5) * K1; yield* home(W, at(176), at(204.5), { stand: [at(195.6), -5.2], look: [at(184), at(193)], rooms: [181, 186.4, 191.8, 197.2].map(at), seed: 3, until: -3.2 }); door(W, { at: -4, ahead: 2.4, kind: 'paper', open: -4, glow: -30 }); }),
  // her town: up through the red gate, and a day goes by over it, from the morning to the evening
  place('home', T.OUTSIDE, [[T.OUTSIDE, ...light.morning], [1.5, ...light.morning], [7.5, ...light.twilight]], (W) => town(W, T.OUTSIDE, T.FIRST + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  // the first time: he wakes up in her room and is her. Her little sister looks in at the door and says nothing
  place('hers', T.FIRST, [[T.FIRST, ...light.room]], function* (W) {
    yield* home(W, T.FIRST, T.CITY + 1, { bed: [17.6, -5.6], rooms: [23, 29], seed: 5, left: -10.6, right: 10.2, until: 31 });
    stand(W, mitsuha({ pose: 'stand' }), { b: 19.4, x: 0.8, foot: 0.97, face: 'left' }); stand(W, person({ who: 'kidF', pose: 'stand', a: 0xc25a78, b: 0x2f6a66, hair: 'tail' }), { b: 25.6, x: 0.24, foot: 0.93, face: 'right' }); }, { early: 1 }),
  // and she, in him, stands in a street and puts her head back: from the night into the day, under the round beam
  place('city', T.CITY, [[T.CITY, ...light.cityDawn], [36, ...light.cityDawn], [42, ...light.noon]], function* (W) { yield* signals(W, T.CITY, T.BACK + 2, { time: 'dawn', cross: 0.6 }); stand(W, taki({ pose: 'up' }), { b: 46, x: 0.2, foot: 1.04, face: 'right' }); }, { early: 1 }),
  // the train she takes is the wrong one
  place('commute', T.BACK, [[T.BACK, ...PLATFORM]], function* (W) { yield* station(W, T.BACK, T.NOTES + 2); stand(W, taki({ pose: 'stand' }), { b: 63.4, x: 0.60, foot: 0.70, face: 'here' }); }),      // (under the name of the wrong stop, beyond the way: nearer to us he would walk across the line's head)
  // what they write to each other
  place('notes', T.NOTES, [[T.NOTES, ...PAPER]], function* (W) { const { at, RY } = yield* notes(W, T.NOTES, T.LAKE1);
    // at the end of the desk the two of them, as large as the picture is, he before his books, she before her paper doors: first she shouts, then he, then both
    // (upright the picture is narrow: smaller, and closer together)
    const she = mitsuha({ pose: 'phone', faces: ['shout', 'closed'] }), he = taki({ pose: 'phone', faces: ['shout', 'closed'] }), lay = held({ tall: null });
    const put = (o, s, ry, size, y) => { const q = at(T.LAKE1 + 10, s); o.scale.setScalar(size); o.position.set(q.x, y, q.z); o.userData.top = y; o.rotation.y = RY + Math.PI + ry; };
    for (const o of [she, he]) { W.add(o, 0, 0); o.visible = false;      // (as tall as a tower: they would look over the houses of the places before and after)
      o.traverse(m => { m.castShadow = false; m.frustumCulled = false; }); }
    W.each(b => { const up = smooth((b - T.NOTES - 0.7) / 1.1) * smooth((T.LAKE1 - 0.8 - b) / 1.1); she.visible = he.visible = up > 0.001; const tall = innerHeight > innerWidth; if (lay.tall !== tall) { lay.tall = tall; if (tall) { put(she, 41, -0.2, 72, -84); put(he, 1, 0.05, 66, -84); } else { put(she, 64, -0.3, 100, -115); put(he, -5, -0.1, 90, -116); } }
      for (const o of [she, he]) o.position.y = o.userData.top - 75 * (1 - up);      // they come up from behind the desk, and duck again before the picture changes: the cut would go right through them
      if (b > 75 && b < 79.6 || b > 83.6) she.userData.face('shout'); else she.userData.face('calm', b); if (b > 79.6) he.userData.face('shout'); else he.userData.face('calm', b); }); }, { early: 1 }),
  // the refrain: a day by her lake, a day in his city, and again, quicker and quicker, till evening comes to both
  place('lake1', T.LAKE1, [[T.LAKE1, ...light.morning]], (W) => town(W, T.LAKE1, T.CITY1 + 2, { time: 'morning', seed: HILL }), { early: 1 }),
  place('city1', T.CITY1, [[T.CITY1, ...light.noon]], (W) => shinjuku(W, T.CITY1, T.LAKE2 + 2, { time: 'day', gate: 0.95 }), { early: 1 }),
  place('lake2', T.LAKE2, [[T.LAKE2, ...light.twilight]], (W) => town(W, T.LAKE2, T.CITY2 + 2, { time: 'dusk', seed: HILL }), { early: 1 }),
  place('city2', T.CITY2, [[T.CITY2, ...light.cityDusk]], (W) => shinjuku(W, T.CITY2, T.OFFER + 2, { time: 'night', gate: 0.95 }), { early: 1 }),
  // autumn, with her grandmother: over the rim, down into the bowl, over the stones in the water to the mouth in the rock, with what she made
  place('offer', T.OFFER, [[T.OFFER, ...light.brink]], (W) => rim(W, T.OFFER, T.BOWL1 + 2, { tree: T.OFFER + 5 })),
  place('bowl1', T.BOWL1, [[T.BOWL1, ...light.gold], [T.MOUTH1 - 1, ...light.twilight]], function* (W) { const n = W.root.children.length; yield* crater(W, T.BOWL1, T.MOUTH1 + 1.3, { time: 'autumn', mouth: T.MOUTH1 }); bare(W, n, 0x96704e); mouth(W, T.MOUTH1); offering(W, T.MOUTH1, 4.6); }),
  place('feast', T.FEAST, [[T.FEAST, ...light.festival], [T.OUT, ...light.festival], [T.OUT + 2, ...light.hush]], function* (W) { yield* town(W, T.FEAST, T.BRIDGE + 2, { time: 'festival', seed: HILL, out: T.OUT + 2 }); comet(W, { come: T.FEAST, split: T.OUT - 2.6, hit: T.BRIDGE + 2.6, gone: T.BRIDGE - 1.2, size: 0.6, head: [0.36, 0.27], drift: 0.05 }); stand(W, mitsuha({ look: 'yukata', pose: 'up' }), { b: 131, x: 0.14, foot: 1.12 }); }),
  // he rings her up, and nobody is there. They never change places again
  place('bridge', T.BRIDGE, [[T.BRIDGE, { ...light.bridgeDusk[0], exposure: light.bridgeDusk[0].exposure * 1.18, hemi: (light.bridgeDusk[0].hemi ?? 0.8) * 1.2 }, light.bridgeDusk[1]]], function* (W) { const F = yield* footbridge(W, T.BRIDGE, T.GONE + 2, { time: 'dusk' }), u = F.len * 0.36, q = F.at(u, F.right(u) - 1.5), o = taki({ pose: 'stand' }); o.scale.setScalar(LIFE); W.add(o, q.x, q.z, { ry: posAt(T.BRIDGE + 8).ry ?? 0 }); }, { early: 1 }),
  // he comes all the same, and the slope is there, and nothing on it
  place('gone', T.GONE, [[T.GONE, CLEARER, light.mist[1]]], function* (W) { const { H } = yield* gone(W, T.GONE, T.WOOD + 2, { seed: HILL, lake: T.GONE + 42 }); yield* ruin(W, T.GONE, T.WOOD, { H, gate: T.GONE + 9 }); stand(W, taki({ look: 'hike', pose: 'straps' }), { b: 153, x: 0.16, foot: 1.06, ground: H }); }),
  // up through the cedars in the rain
  place('wood', T.WOOD, [[T.WOOD, ...light.mist]], function* (W) { const { H } = yield* forest(W, T.WOOD, T.RIM + 2, { town: false }); rain(W); stand(W, taki({ look: 'hike', pose: 'climb' }), { b: 190.7, x: 0.24, foot: 1.14, face: 'away', ground: H }); }),
  // the same bowl from the same place, in the rain; then the same stones, the same mouth
  place('rim', T.RIM, [[T.RIM, BREAK, light.mist[1]]], (W) => rim(W, T.RIM, T.BOWL + 2, { rain: true, tree: T.RIM + 5 })),
  place('bowl', T.BOWL, [[T.BOWL, NEARER, light.mist[1]]], function* (W) { const n = W.root.children.length; yield* crater(W, T.BOWL, T.CAVE, { time: 'rain', mouth: T.MOUTH2, brook: 6.6, pond: 48, lush: 0.6 }); bare(W, n, 0x6f8078, false); cord(W, T.THERE + 6, T.MOUTH2 - 1.2); mouth(W, T.MOUTH2); stand(W, taki({ look: 'hike', pose: 'straps' }), { b: 234.2, x: 0.4, foot: 1.22 }); }),
  // ---- the song is over; nobody taps
  place('cave', T.CAVE, [[T.CAVE, ...light.cave], [T.FALL - 1, ...light.cave]], function* (W) { yield* cave(W, T.CAVE, T.FALL + 1, { bottles: 243 }); rockPainting(W, T.FALL + 0.5, T.FALL - 2.2); }),
  place('fall', T.FALL, [[T.FALL, FALLING, DOWNLOOK]], function* (W) { yield* fall(W, T.FALL, T.TRAIN); const p = posAt(T.FALL + 3), sea = cloudSea(700, { step: 8, high: 10 }); sea.material.clipping = false; W.add(sea, p.x + 60, p.z + 60, { y: -15 }); comet(W, { come: T.FALL - 0.6, split: T.FALL - 1, hit: T.TRAIN + 1.6, gone: T.TRAIN - 0.6, size: 1, head: [0.5, 0.3], drift: 0.08 }); }),
  place('train', T.TRAIN, [[T.TRAIN, ...light.evening], [HER.gives - 1.6, ...light.evening], [HER.gives + 0.8, ...LILAC], [HER.leaves - 0.4, ...LILAC], [HER.leaves + 2, ...light.evening]],
    function* (W) { // who rides along: on our side nobody till the two have passed, on the other nobody behind them
      const where = (x, z) => { let d = 1e9, b = 0, s = 0; for (let t = T.TRAIN - 2; t < T.ROOM + 4; t += 0.1) { const p = posAt(t), q = (x - p.x) ** 2 + (z - p.z) ** 2; if (q < d) { d = q; b = t; s = z - p.z - x + p.x; } } return s < 0 ? b > 259.8 : b < 257.4 || b > 260.8; };
      yield* trains(W, T.TRAIN, T.ROOM + 1, { time: 'evening', beside: false, riders: 130, where, cut: -1, outside: { posts: false } });
      stand(W, taki(), { b: 258.6, x: 0.2, foot: 1.08, face: 'right' }); stand(W, mitsuha({ pose: 'reach' }), { b: 258.6, x: 0.82, foot: 0.86, face: 'left' }); handsOver(W, { from: HER.gives, by: HER.by, leaves: HER.leaves - 0.6 }); }),
  place('waking', T.ROOM, [[T.ROOM, ...light.waking], [T.ROOM + 3, ...light.room]], function* (W) { yield* home(W, T.ROOM, T.TOWN + 1, { bed: [T.ROOM + 1.8, -6.2], rooms: [T.ROOM + 3.6], seed: 1, until: T.TOWN - 0.8 }); door(W, { at: T.TOWN - 0.8, kind: 'paper', open: T.TOWN - 2.6 }); }, { early: 1 }),
  place('eve', T.TOWN, [[T.TOWN, ...light.gold]], (W) => town(W, T.TOWN, T.LAST + 2, { time: 'festival', seed: HILL }), { early: 1 }),
  place('last', T.LAST, [[T.LAST, ...light.gold]], function* (W) { yield* rim(W, T.LAST, T.END + 6, { rain: false }); const h = posAt(T.STOP); apart(W, { o: { x: h.x + 54.2, z: h.z + 53.3 }, red: { x: h.x + 45.3, z: h.z + 69.7 } });
    // she is up here too, three years away: he hears her and puts out his hand, and there is only a faint red line (they meet in chapter 3)
    stand(W, taki({ look: 'dusk', pose: 'reach' }), { b: 281.6, x: 0.24, foot: 0.90, face: 'right' }); }),
];
