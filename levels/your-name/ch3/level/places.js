// Where chapter 3 goes, in the beats of the cut song (STORY.md). All of it stands in shared/places/; here is only
// the order, the hour, and the white at the end.
import * as THREE from 'three';
import { mesh, glow, tween, ease } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { rim } from 'places/rim.js';
import { door } from 'places/door.js';
import { forest } from 'places/forest.js';
import { comet } from 'places/comet.js';
import { ring } from 'places/land.js';
import { DARK, MEET } from './level.js';

const LEAVE = 212, TOWN = 291, SEEN = 216, SPLIT = 278, HIT = 380, BLANK = 385;       // out of the bowl, into the town; the comet: first seen, apart, down; nothing left but the way
const FALLS = 1.05;                                                     // the way it comes down, radians round from +x (0.79 is straight ahead)

// the white that ends the chapter: the far things go first, then the front takes the street, and the way and the line are left
const [NIGHT, NIGHTLOOK] = light.festival, W1 = 0xffffff;
const WHITE = [{ ...NIGHT, con: 1, sun: { colour: 0xffffff, k: 3.2, line: 2.6, x: 22, y: 24, z: 26 }, sky: 0xffffff, ground: 0xffffff, hemi: 1.8, air: W1, top: W1, exposure: 1.7, bloom: 0.35, fog: [30, 70], film: { ...NIGHT.film, zen: W1, mid: W1, hor: W1, lit: W1, sh: W1, sunC: 0x000000, star: 0, cum: 0, high: 0, deck: 0 } }, { ...NIGHTLOOK, shade: [1, 1, 1], pool: 0 }];

// the piece comes down ahead of us, where the sky has carried it: a light behind the last houses, and rings that run back to us
function falls(W, b) {
  const p = posAt(b), x = p.x + 150 * Math.cos(FALLS), z = p.z + 150 * Math.sin(FALLS);
  const big = glow(0xbfd4ff, 60, 1), core = glow(0xffffff, 26, 1);
  for (const g of [big, core]) { g.material.opacity = 0; g.material.fog = false; g.name = 'the light where it falls'; W.add(g, x, z, { y: 2 }); }
  const rings = [0xffffff, 0xffb49a].map((colour, i) => ring(W, x, z, { R: 150, colour, power: 1.4 - i * 0.5, y: 0.1 + i * 0.1, secs: 3.2 + i * 0.8 }));
  W.at(b, () => { rings.forEach(o => o.go()); tween(3.4, t => { const k = Math.min(1, t * 10); big.material.opacity = 0.9 * k; core.material.opacity = k; big.scale.setScalar(60 + 300 * ease.out(t)); core.scale.setScalar(26 + 150 * ease.out(t)); }); });
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...light.gold], [64, ...light.gold], [84, ...light.twilight], [144, ...light.twilight], [186, ...light.afterglow], [DARK + 6, ...light.festival]],
    *build(W) { yield* rim(W, -4, LEAVE + 2, { tree: MEET + 4 }); door(W, { at: -2.4, kind: 'stone', open: -5 }); } },
  { id: 'down', from: LEAVE, keys: [[LEAVE, ...light.festival]],
    *build(W) { yield* forest(W, LEAVE, TOWN, { clear: [272, 289] }); comet(W, { come: SEEN, split: SPLIT, hit: HIT, gone: HIT + 1.5, head: [0.6, 0.17], drift: 0.2 }); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...light.festival], [HIT + 0.5, ...light.festival], [BLANK, ...WHITE]],
    *build(W) { yield* town(W, TOWN, BLANK + 2, { time: 'festival', lake: HIT + 14 }); falls(W, HIT); } },
  { id: 'white', from: BLANK, frontColour: W1, keys: [[BLANK, ...WHITE]],
    *build(W) { const p = posAt(BLANK), g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: W1 }), 0, 0, 0, false); W.add(g, p.x, p.z, { y: -0.02 }); yield; } },
];
