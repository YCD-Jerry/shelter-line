// Where the picture is taken from (../lake.cjs): metres of the studio round the lake's middle. s goes along the lane to the school, r across the lake,
// away from the town (itomori.js); y 0 is the lane, the water lies 24 below it.
import { posAt } from 'engine/path.js';
const p = posAt(17), q = Math.SQRT1_2, R = 425;
export const at = (s, y, r) => [p.x + s * q - (r + R) * q, y, p.z + s * q + (r + R) * q];
export const VIEW = { wide: { eye: [30, 128, -555], look: [-4, -56, 0], fov: 54 }, tall: { eye: [30, 140, -520], look: [0, -60, 0], fov: 80 } };
