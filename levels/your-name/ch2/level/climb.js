// The second verse and its refrain (beats 130.5 to 262): the way up to the mountain's god, first half; the second half is climb2.js.
// A stand-in, so that the chart can be played through: bare ground and the way. The lead thread builds it.
import * as THREE from 'three';
import { mesh } from 'models/core.js';
import { posAt } from 'engine/path.js';
import { way } from 'places/way.js';

export function bare(W, b0, b1, colour, kind) {
  const a = posAt(b0), b = posAt(b1), o = mesh(new THREE.PlaneGeometry(Math.hypot(b.x - a.x, b.z - a.z) + 500, 500).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 1 }), 0, 0, 0, false);
  o.receiveShadow = true; o.name = 'bare ground'; W.add(o, (a.x + b.x) / 2, (a.z + b.z) / 2, { y: -0.02, ry: -Math.atan2(b.z - a.z, b.x - a.x) }); way(W, b0 - 1, b1, { kind });
}
export function* climb(W, b0, b1) { bare(W, b0, b1, 0x8a5a3a, 'earth'); }
