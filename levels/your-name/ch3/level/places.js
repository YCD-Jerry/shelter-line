// Where chapter 3 goes, in the beats of the cut song (STORY.md). The rim and the path down are still a bare floor with the
// right light and way: they give way to the shared places rim and forest as soon as those stand in shared/places/.
import * as THREE from 'three';
import { mesh, glow, tween, ease } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';
import { light } from 'places/lights.js';
import { town } from 'places/town.js';
import { comet } from 'places/comet.js';
import { ring } from 'places/land.js';
import { DARK } from './level.js';

const LEAVE = 196, TOWN = 275, SEEN = 200, SPLIT = 262, HIT = 364, BLANK = 369;       // out of the bowl, into the town; the comet: first seen, apart, down; nothing left but the way
const FALLS = 1.05;                                                     // the way it comes down, radians round from +x (0.79 is straight ahead)

const floor = (W, b0, b1, paint, colour) => { const p = posAt(b0), q = posAt(b1), g = mesh(new THREE.PlaneGeometry(q.x - p.x + 900, q.z - p.z + 900).rotateX(-Math.PI / 2), groundMat(paint, { colour }), 0, 0, 0, false); g.receiveShadow = true; W.add(g, (p.x + q.x) / 2, (p.z + q.z) / 2, { y: -0.01 }); };

// the white that ends the chapter: the far things go first, then the front takes the street, and the way and the line are left
const [NIGHT, NIGHTLOOK] = light.festival, W1 = 0xffffff;
const WHITE = [{ ...NIGHT, con: 1, sun: { colour: 0xffffff, k: 3.2, line: 2.6, x: 22, y: 24, z: 26 }, sky: 0xffffff, ground: 0xffffff, hemi: 1.8, air: W1, top: W1, exposure: 1.25, bloom: 0.35, fog: [30, 70], film: { ...NIGHT.film, zen: W1, mid: W1, hor: W1, lit: W1, sh: W1, sunC: 0x000000, star: 0, cum: 0, high: 0, deck: 0 } }, { ...NIGHTLOOK, shade: [1, 1, 1], pool: 0 }];

// the piece comes down ahead of us, where the sky has carried it: a light behind the last houses, and rings that run back to us
function falls(W, b) {
  const p = posAt(b), x = p.x + 150 * Math.cos(FALLS), z = p.z + 150 * Math.sin(FALLS);
  const big = glow(0xbfd4ff, 60, 1), core = glow(0xffffff, 26, 1);
  for (const g of [big, core]) { g.material.opacity = 0; g.material.fog = false; g.name = 'the light where it falls'; W.add(g, x, z, { y: 2 }); }
  const rings = [0xffffff, 0xffb49a].map((colour, i) => ring(W, x, z, { R: 150, colour, power: 1.4 - i * 0.5, y: 0.1 + i * 0.1, secs: 3.2 + i * 0.8 }));
  W.at(b, () => { rings.forEach(o => o.go()); tween(3.4, t => { const k = Math.min(1, t * 10); big.material.opacity = 0.9 * k; core.material.opacity = k; big.scale.setScalar(60 + 300 * ease.out(t)); core.scale.setScalar(26 + 150 * ease.out(t)); }); });
}

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, ...light.gold], [64, ...light.gold], [84, ...light.twilight], [144, ...light.twilight], [172, ...light.afterglow], [DARK + 6, ...light.festival]],
    *build(W) { floor(W, -4, LEAVE, PAINT.sand, 0x6f4d3d); yield; way(W, -4, LEAVE + 4, { kind: 'rock' }); } },
  { id: 'down', from: LEAVE, keys: [[LEAVE, ...light.festival]],
    *build(W) { floor(W, LEAVE, TOWN, PAINT.grass, 0x24382f); yield; way(W, LEAVE - 1, TOWN + 3, { kind: 'earth', glow: 0.12 }); comet(W, { come: SEEN, split: SPLIT, hit: HIT, head: [0.6, 0.17], drift: 0.2 }); } },
  { id: 'town', from: TOWN, keys: [[TOWN, ...light.festival], [HIT + 0.5, ...light.festival], [BLANK, ...WHITE]],
    *build(W) { yield* town(W, TOWN, BLANK + 2, { time: 'festival' }); falls(W, HIT); } },
  { id: 'white', from: BLANK, frontColour: W1, keys: [[BLANK, ...WHITE]],
    *build(W) { const p = posAt(BLANK), g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: W1 }), 0, 0, 0, false); W.add(g, p.x, p.z, { y: -0.02 }); yield; } },
];
