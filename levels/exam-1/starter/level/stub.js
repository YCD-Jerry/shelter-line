import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { posAt } from '../engine/path.js';
export const stub = (colour) => function* (W) { const p = posAt(W.cur.from + 8); W.add(mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), groundMat('c *= 0.9 + 0.2 * gN(p * 0.4);', { colour, name: 'stub' }), 0, 0, 0, false), p.x, p.z).name = 'ground'; yield; };
