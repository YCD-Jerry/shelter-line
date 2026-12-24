// One place of a chapter: { id, from, keys, build }, and once it is built, what is looked after in all of them: no tree through a
// roof, no chest in a wall, no clump of flowers drawn behind the camera's back. (chapter 2, and the quiet passage after it)
import * as THREE from 'three';
import { thin } from '../../ch3/level/vista.js';
import { tidy } from './tidy.js';

// The heads of the flowers are drawn even when nobody sees them (plants.js switches the test off, because they move): give each
// clump a ball big enough for all it does, and let the camera leave out what lies behind it. Up to 300,000 triangles a picture
const BALL = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.6);
const seen = (o) => { if (o.isInstancedMesh && !o.frustumCulled && o.parent?.parent?.name === 'flowers') { o.boundingSphere = BALL.clone(); o.frustumCulled = true; } };
// the places in the little town: no tree there grows through a house or a pole, no flower through the drinks machine
const TOWNS = new Set(['home', 'lake1', 'lake2', 'feast', 'gone', 'eve', 'logs', 'moon', 'wayi', 'laked', 'duski']);
const ROOMS = new Set(['house', 'hers', 'waking']);       // (no chest in a wall, no books in a lamp: tidy.js)
export const place = (id, from, keys, build, more = {}) => ({ id, from, keys, ...more, build: function* (W) { const n = W.root.children.length, g = build(W); if (g?.next) yield* g; if (TOWNS.has(id)) { thin(W, { trees: /^(tree|far wood)$/, things: /house|lanternPole|utilityPole|stall|gate|torii/i }); thin(W, { trees: /^tree$/, things: /road rail|lanternString/, crown: 0.4 }); thin(W, { trees: /^flowers$/, things: /vendingMachine|house|stoneLantern/, crown: 0.9 }); } if (ROOMS.has(id)) tidy(W, { move: /lowTable|dresser|futon|chest|robe on its rack|books|folding screen|potFlower|floorCushion/, from: /paper wall|paper doors?$|painted doors|house wall|paperLamp/ }); W.root.children.slice(n).forEach(o => o.traverse(seen)); } });
