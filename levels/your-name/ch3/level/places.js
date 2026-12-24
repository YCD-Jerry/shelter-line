// The ground plan only: the way, the light and a bare floor, so that the route, the camera and the two lines can be judged.
// Each floor gives way to the shared place named beside it (rim, town, comet) as soon as that stands in shared/places/.
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';

const GOLD = { sun: { colour: 0xffc27a, k: 3.6, line: 2.2, x: 40, y: 20, z: 12 }, sky: 0xe8b9a0, ground: 0x6a4a3c, hemi: 0.8, air: 0xf4b98a, top: 0x8f86c8, exposure: 1.05, bloom: 0.45, aces: 0.35, sat: 1.1, fog: [60, 260] };
const DUSK = { ...GOLD, sun: { colour: 0xff9c78, k: 2.0, line: 1.8, x: 40, y: 14, z: 12 }, sky: 0xb79ad0, ground: 0x4a3a52, hemi: 0.8, air: 0xb087b4, top: 0x4a4f98 };
const NIGHT = { ...GOLD, sun: { colour: 0x9fb8ff, k: 1.3, x: -20, y: 34, z: 24 }, sky: 0x5a70b8, ground: 0x1c2238, hemi: 0.75, air: 0x26305c, top: 0x0d1434, bloom: 0.55 };

const floor = (W, b0, b1, paint, colour) => { const p = posAt(b0), q = posAt(b1), g = mesh(new THREE.PlaneGeometry(q.x - p.x + 240, q.z - p.z + 240).rotateX(-Math.PI / 2), groundMat(paint, { colour }), 0, 0, 0, false); g.receiveShadow = true; W.add(g, (p.x + q.x) / 2, (p.z + q.z) / 2, { y: -0.01 }); };

export const PLACES = [
  { id: 'rim', from: -4, keys: [[-4, GOLD, {}], [120, GOLD, {}], [170, DUSK, {}], [182, NIGHT, {}]],          // rim gold, dusk, night
    *build(W) { floor(W, -4, 196, PAINT.sand, 0x6f4d3d); yield; way(W, -4, 200, { kind: 'rock' }); } },
  { id: 'down', from: 196, keys: [[196, NIGHT, {}]],                                                          // the path down through the woods
    *build(W) { floor(W, 196, 275, PAINT.grass, 0x24382f); yield; way(W, 195, 278, { kind: 'earth', glow: 0.12 }); } },
  { id: 'town', from: 275, keys: [[275, NIGHT, {}]],                                                          // town festival, then night
    *build(W) { floor(W, 275, 375, PAINT.slabs, 0x2c3350); yield; way(W, 274, 379, { kind: 'stone', glow: 0.16 }); } },
];
