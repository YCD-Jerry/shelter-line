// What all five posters share: where things stand, the camera, and the two lines.
//
//   at(f, r)                       a spot f metres into the picture and r to the right of its middle line, as { x, z }
//   CAM.show = { h, back, fov, sky }    the camera stands `back` metres before at(0, 0), h metres up, looks straight along the middle and has the
//                                  horizon that share down from the upper edge. The render script reads it (render.cjs)
//   trail(W, 'a' | 'b', [f, r], 'RLRL', [lengths], { y })     a line of the game: R goes in and to the right, L in and to the left, as it does in play
import * as THREE from 'three';
import { posAt } from 'engine/path.js';
import { lineMat, piece, place } from 'engine/linelook.js';

const S2 = Math.SQRT1_2, O = posAt(10);
export const at = (f, r) => ({ x: O.x + S2 * (f - r), z: O.z + S2 * (f + r) });
export const back = (x, z) => ({ f: S2 * (x - O.x + z - O.z), r: S2 * (z - O.z - x + O.x) });
export const RY = Math.PI / 4;                 // (what is turned by it looks along the middle, away from us)
export const CAM = window.__poster = { show: null };
export function camera({ h = 5, back = 20, fov = 40, sky = 0.6, r = 0, turn = 0 }) {
  const p = at(-back, r), a = Math.PI / 4 + turn, down = Math.atan((1 - 2 * sky) * Math.tan(fov * Math.PI / 360)), c = Math.cos(down);
  CAM.show = { pos: [p.x, h, p.z], look: [p.x + Math.cos(a) * c * 100, h - Math.sin(down) * 100, p.z + Math.sin(a) * c * 100], fov };
}
const COLOUR = { a: 0xe62a2a, b: 0x2f8fff, deep: 0x0a45e6 }, mats = {};
export const lineOf = (k) => mats[k] || (mats[k] = lineMat(COLOUR[k]));
// thick: a part of its breadth in the game: from this far off a full one is a wall
export function trail(W, k, [f, r], way, long, { y = 0, thick = 0.72 } = {}) {
  const g = new THREE.Group(), m = lineOf(k), t = thick; let { x, z } = at(f, r); g.name = 'poster line ' + k; g.userData.keep = true; g.scale.setScalar(t);
  const legs = []; g.userData.gap = (f, r) => { const q = at(f, r); return Math.min(...legs.map(([a, b, c, d]) => Math.hypot(q.x - Math.max(a, Math.min(c, q.x)), q.z - Math.max(b, Math.min(d, q.z))))); };      // (how far a spot is from the line)
  [...way].forEach((c, i) => { const X = x + (c === 'L' ? long[i] : 0), Z = z + (c === 'R' ? long[i] : 0), p = piece(m); legs.push([x, z, X, Z]); place(p, x / t, z / t, X / t, Z / t, y / t, i > 0); p.receiveShadow = true; g.add(p); x = X; z = Z; });
  W.scene.add(g); g.userData.end = back(x, z); return g;
}
const ASK = new URLSearchParams(location.search);
export const S = (name, usual) => +(ASK.get(name) ?? usual);          // a number that may be tried out from the address: &name=1.5
// the same line, going up the stairs of a mound (hill.js): it lies on every step
export function climb(W, k, [f, r], way, long, M, { thick = 0.72 } = {}) {
  const g = new THREE.Group(), m = lineOf(k), t = thick; let { x, z } = at(f, r); g.name = 'poster line ' + k + ' on the stairs'; g.userData.keep = true; g.scale.setScalar(t); const s2 = Math.SQRT1_2, tread = M.deep / Math.round(M.deep / 0.92);
  [...way].forEach((c, i) => { const n = Math.ceil(long[i] * s2 / tread * 2); for (let j = 0; j < n; j++) { const a = long[i] * j / n, b = long[i] * (j + 1) / n, X0 = x + (c === 'L' ? a : 0), Z0 = z + (c === 'R' ? a : 0), X1 = x + (c === 'L' ? b : 0), Z1 = z + (c === 'R' ? b : 0), F = back((X0 + X1) / 2, (Z0 + Z1) / 2).f; if (F > M.end) continue; const p = piece(m); place(p, X0 / t, Z0 / t, X1 / t, Z1 / t, M.up(F) / t, false); p.receiveShadow = true; g.add(p); } x += c === 'L' ? long[i] : 0; z += c === 'R' ? long[i] : 0; });
  W.scene.add(g); return g;
}
