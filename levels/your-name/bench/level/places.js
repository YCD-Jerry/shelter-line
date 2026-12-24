import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat, PAINT } from 'engine/ground.js';
import { way } from 'places/way.js';
import { posAt } from 'engine/path.js';
const DAY = { sun: { colour: 0xfff0cc, k: 4, x: 40, z: 6 }, sky: 0xb9d2f6, ground: 0x5f6e3c, hemi: 0.84, air: 0xd9e8f4, top: 0x6fb0e8, exposure: 1.1, bloom: 0.4, aces: 0.35, sat: 1.1, fog: [80, 340] };
export const PLACES = [{ id: 'ways', from: -4, keys: [[-4, DAY, {}]], *build(W) { const c = posAt(30); const g = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), groundMat(PAINT.grass, { colour: 0x5c8a3c }), c.x, -0.01, c.z, false); g.receiveShadow = true; W.add(g, c.x, c.z);
  ['stone', 'asphalt', 'city', 'earth', 'rock', 'boards', 'stones', 'light'].forEach((kind, i) => way(W, i ? i * 8 : -4, i * 8 + 8 + (i === 7 ? 10 : 0), { kind })); } }];
