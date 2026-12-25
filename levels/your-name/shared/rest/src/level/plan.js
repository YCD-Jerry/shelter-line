// Where things stand in the picture (places.js) and where it is taken from (../lesson.cjs). In the room's own metres: from the middle of the floor, x to the
// windows, z to the blackboard, y up.
import { P } from 'engine/path.js';
export const K = 1.8;                                                        // everything is this much bigger than life (places/size.js)
export const ROOM = { x: P[1].x - 2.39 * K, z: 4.22 * K };                   // where the middle of the floor stands in the world
export const at = (x, y, z) => [ROOM.x + x * K, y * K, ROOM.z + z * K];
export const desk = (c, r) => [2.95 - 1.12 * c, 2.35 - 1.38 * r];            // the middle of a desk; the chair stands 0.52 behind it
export const HER = [1, 3], BOOK = [desk(...HER)[0] - 0.02, 0.705, desk(...HER)[1] - 0.01];        // (the notebook's spine)
export const VIEW = { wide: { eye: [1.85, 1.6, -3.3], look: [3.4, 0.72, 0.75], fov: 63 }, tall: { eye: [1.72, 1.66, -2.97], look: [2.2, 0.36, 0.05], fov: 82 } };
