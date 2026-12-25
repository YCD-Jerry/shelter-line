// Where the picture is taken from (../lake.cjs), in metres of the studio: the lake's middle, and the two ways the screen is held.
import { posAt, P } from 'engine/path.js';
const p = posAt(17), MID = [p.x, p.z + 425];      // (itomori.js: the lake lies 425 m to the right of the lane, 24 below it)
export const at = (x, y, z) => [MID[0] + x, y, MID[1] + z];
export const VIEW = { wide: { eye: [0, 100, -540], look: [0, -60, 0], fov: 60 }, tall: { eye: [0, 150, -560], look: [0, -40, 0], fov: 70 } };
