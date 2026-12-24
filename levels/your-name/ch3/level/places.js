// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and the white at the end.
import * as THREE from 'three';
import { mesh, glow, tween, ease } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { comet } from 'places/comet.js';
import { ribbon } from 'places/cord.js';
import { motes } from 'places/air.js';
import { ring } from 'places/land.js';
import { OTHERS } from 'engine/two.js';
import { feast } from './feast.js';
import { MEET, DARK, SPLIT, FALL, BLANK, OVER } from './level.js';

const DOWN = 80, IN = 144, LANE = 158.5, OUT = 186, TOWN = 291, CUT = 152, HALL = 364, SEEN = 83, HIT = 380;       // into the wood, into the town, out of it again, the town in the dark; the comet: first seen, down
const FALLS = 1.05;                                                     // the way it comes down, radians round from +x (0.79 is straight ahead)

// the mist on the rim that chapter 2 ends in and this one begins in: the same place and hour, and one sees ten steps of it
const [GOLD, GOLDLOOK] = light.gold, M = 0xf0dccb;
export const VEIL = [{ ...GOLD, con: 1.08, sun: { ...GOLD.sun, k: 2.6 }, sky: 0xd8cfe6, hemi: 1.0, air: M, top: M, fog: [9, 34], film: { ...GOLD.film, zen: 0xd9d2e4, mid: 0xe8d8d6, hor: M, lit: M, sh: 0xdccfd6, cum: 0, high: 0, deck: 0, disc: 0, flare: 0, sunE: 0.5 } }, GOLDLOOK];

// the white that ends the chapter: the far things go first, then the front takes the street, and the way and the line are left
const [NIGHT, NIGHTLOOK] = light.festival, W1 = 0xffffff;
const WHITE = [{ ...NIGHT, con: 1, aces: 0, sun: { colour: 0xffffff, k: 3.2, line: 2.6, x: 22, y: 24, z: 26 }, sky: 0xffffff, ground: 0xffffff, hemi: 1.8, air: W1, top: W1, exposure: 3.2, bloom: 0.2, fog: [30, 70], film: { ...NIGHT.film, zen: W1, mid: W1, hor: W1, lit: W1, sh: W1, sunC: 0x000000, star: 0, cum: 0, high: 0, deck: 0 } }, { ...NIGHTLOOK, shade: [1, 1, 1], pool: 0 }];

// the piece comes down ahead of us, where the sky has carried it: a light behind the last houses, and rings that run back to us
function falls(W, b) {
  const p = posAt(b), x = p.x + 150 * Math.cos(FALLS), z = p.z + 150 * Math.sin(FALLS);
  const big = glow(0xbfd4ff, 60, 1), core = glow(0xffffff, 26, 1);
  for (const g of [big, core]) { g.material.opacity = 0; g.material.fog = false; g.name = 'the light where it falls'; W.add(g, x, z, { y: 2 }); }
  const rings = [0xffffff, 0xffb49a].map((colour, i) => ring(W, x, z, { R: 150, colour, power: 1.4 - i * 0.5, y: 0.1 + i * 0.1, secs: 3.2 + i * 0.8 }));
  W.at(b, () => { rings.forEach(o => o.go()); tween(3.4, t => { const k = Math.min(1, t * 10); big.material.opacity = 0.9 * k; core.material.opacity = k; big.scale.setScalar(60 + 300 * ease.out(t)); core.scale.setScalar(26 + 150 * ease.out(t)); }); });
}

// he gives the cord back: it goes over from his line to hers, once, in the four beats in which nobody sings
function givesBack(W, b) {
  const L = OTHERS[1].pts, hers = (x) => { const i = Math.max(0, L.findIndex(q => q.beat > x) - 1), p = L[i], q = L[i + 1], k = (x - p.beat) / (q.beat - p.beat); return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k }; };
  const o = posAt(b + 0.6), h = hers(b + 3.4), q = [0, 0.2, 0.4, 0.6, 0.8, 1].map(k => [o.x + (h.x - o.x) * k, 0.9 + 1.7 * Math.sin(Math.PI * k), o.z + (h.z - o.z) * k]), c = ribbon(q, { width: 0.17, sway: 0.25, name: 'the cord goes back' });
  c.userData.hangs = 'in the air, from one to the other'; W.add(c, 0, 0); c.frustumCulled = false; const n = c.geometry.index.count, all = 36;
  W.each((x) => { const a = Math.max(0, Math.min(1, (x - b) / 3.4)), z = Math.max(0, Math.min(1, (x - b - 3.0) / 1.8)), s = Math.floor(n * z / all) * all, e = Math.floor(n * a / all) * all; c.visible = e > s; c.geometry.setDrawRange(s, e - s); });
}
// where she fell: dust, stillness, and then a small warm light by her hand. It is the only one in the wood
function inHerHand(W) {
  const p = posAt(FALL + 1.2), A = p.dir === 'A', x = p.x + (A ? 1.5 : 1.7), z = p.z + (A ? 1.7 : 1.5), g = glow(0xffb870, 1, 0), hot = glow(0xfff0d8, 1, 0), l = W.lamp(x, z, { colour: 0xffb870, reach: 8, k: 1.1, on: false }), dust = motes(W, { colour: 0xcbbfae, seed: 4, size: 0.1, n: 90, drift: [0.1, 0.05, 0.1] }), up = motes(W, { colour: 0xffd9a0, seed: 8, size: 0.09, n: 90, drift: [0.1, 0.5, 0.05] });
  for (const o of [g, hot]) { o.material.opacity = 0; o.name = 'the light in her hand'; o.userData.hangs = 'in her hand'; W.add(o, x, z, { y: 0.8 }); } const q = posAt(FALL);
  W.at(FALL, () => dust.burst(q.x, 0.3, q.z, 30)); W.at(FALL + 1.8, () => { l.light(1.6); tween(1.2, t => { const e = ease.out(t); g.material.opacity = 0.8 * e; hot.material.opacity = e; g.scale.setScalar(1.5 + 3 * e); hot.scale.setScalar(0.4 + 0.9 * e); }); up.burst(x, 0.7, z, 16); });
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...VEIL], [0.5, ...VEIL], [9, ...light.gold], [40, ...light.gold], [54, ...light.twilight], [64, ...light.twilight], [70, ...light.afterglow], [DARK + 4, ...light.festival]],
    *build(W) { yield* rim(W, -4, DOWN + 2, { tree: MEET + 5 }); givesBack(W, 61.4); } },
  { id: 'down', from: DOWN, keys: [[DOWN, ...light.festival]],
    *build(W) { yield* forest(W, DOWN, IN, { clear: [DOWN + 1, 94] }); comet(W, { come: SEEN, gone: 100, head: [1.0, 0.27], drift: 0.05 }); comet(W, { come: 160, split: SPLIT, hit: HIT, gone: HIT + 1.5, head: [0.6, 0.19], drift: 0.2 }); } },
  { id: 'feast', from: IN, keys: [[IN, ...light.festival]],
    *build(W) { yield* feast(W, IN, LANE + 1, { cut: CUT }); } },
  { id: 'lane', from: LANE, keys: [[LANE, ...light.festival]],
    *build(W) { yield* town(W, LANE, OUT + 2, { time: 'festival', out: 'already' }); } },
  { id: 'alone', from: OUT, keys: [[OUT, ...light.hush], [212, ...light.hush], [260, ...light.festival]],
    *build(W) { yield* forest(W, OUT, TOWN, { seed: 5, town: false, clear: [272, 289] }); inHerHand(W); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...light.festival], [HIT + 0.5, ...light.festival], [BLANK, ...WHITE]],
    *build(W) { const T = yield* town(W, TOWN, BLANK + 2, { time: 'festival', out: 'already', people: false, hall: HALL, lake: HIT + 14 }); W.at(HALL - 2, () => T.hall.userData.open(2.4)); falls(W, HIT); } },
  { id: 'white', from: BLANK, frontColour: W1, keys: [[BLANK, ...WHITE]],
    *build(W) { const p = posAt((BLANK + OVER) / 2 + 8), g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: W1 }), 0, 0, 0, false); W.add(g, p.x, p.z, { y: -0.02 }); yield; } },
];
