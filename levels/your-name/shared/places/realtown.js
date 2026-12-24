// Tokyo as it really stands: houses out of the government's open city model (maps/*.js, made by maps/plateau.py), seen from one
// point. Every house has its true place, outline and height; its walls are ours (skyline.js), the famous ones are landmarks.js.
//
//   import { HOUSES } from './maps/gyoen.js';
//   const T = realtown(W, HOUSES, { eye: { x, y, z }, up: 28, bearing: 287, ahead: [1, 1], lit: 0.03 });
//     eye       where our camera stands in the middle of the run; `up`: how many metres over the street that is in the real place
//     bearing   the point of the compass that lies straight ahead, `ahead` the way that is in our world
//     lit, on   as in skyline.js; { value } where the hours pass
//   T.put(east, south, h) -> { x, y, z, s }    where a point of the map stands in our world, and how large a metre is there
//
// Two kilometres have to stand within a camera's reach. So the land is drawn in towards the eye the further off it is, and every
// house shrinks as much as it comes nearer: from the eye nothing looks any different. Close by a metre is two of ours, like
// everything in this level.
// Source of the maps: 国土交通省 PLATEAU, https://www.mlit.go.jp/plateau/ (Public Data License 1.0, compatible with CC BY 4.0), worked over.
import * as THREE from 'three';
import { rng } from 'models/core.js';
import { Blocks, cityMat, two, GLASS, RIBBON, PUNCH, FINS, GRID, FLATS, GALLERY, CORE, DARK, LOUVRE } from './skyline.js';
import { docomo, tocho, cocoon, mitsui, sompo, tokyoTower, moriTower, COCOON } from './landmarks.js';

const NEAR = 60, BEND = 174;                                          // metres that keep their size (two of ours each); how fast the rest is drawn in: 1.2 km stand at 640, 3 km at 800
export const reachOf = (d) => d < NEAR ? 2 * d : 2 * NEAR + BEND * Math.log(d / NEAR);
// the famous ones: [the model, where its front looks (degrees of the compass)]
const FAMOUS = { 1: [docomo, 90], 2: [tocho, 80], 3: [COCOON ? cocoon : null, 90], 4: [mitsui, 180], 5: [sompo, 100], 6: [tokyoTower, 0], 7: [moriTower, 0] };
const WALLS = { 1: [0xd8d2c6, 0xc9bfb2, 0xe2dfd8, 0xb59f8c, 0xa88f7e, 0xcfd2d2, 0xbfb4a6], 2: [0xdfe5ea, 0xb5bfc7, 0xa4b0ba, 0xcbd0d4, 0xd6d6d3, 0x8d9aa6, 0xc2bab0], 3: [0xe6e5e2, 0xd6d6d3, 0xcfc4b4, 0xb9b4ae], 4: [0xd9cdbd, 0xe2ddd4, 0xc2b2a0], 5: [0xdcd8cc, 0xd2cfc6, 0xc8c6be] };
const SORTS = { 1: [FLATS, FLATS, GALLERY, PUNCH], 2: [RIBBON, GLASS, GRID, PUNCH, FINS, RIBBON], 3: [RIBBON, PUNCH, GRID, GLASS], 4: [PUNCH, PUNCH, GRID], 5: [RIBBON, PUNCH, RIBBON] };
const turnOf = (x, z) => Math.atan2(-z, x);                           // the angle by which three.js has to turn +x to get there

export function realtown(W, HOUSES, { eye, up = 28, bearing = 287, ahead = [1, 1], lit = 0.03, on = 1, air = 0.7, tone = 1, seed = 1, limit = 1e9, name = 'the real town' } = {}) {
  const b = bearing * Math.PI / 180, phi = turnOf(...ahead) - turnOf(Math.sin(b), -Math.cos(b)), c = Math.cos(phi), s = Math.sin(phi), r = rng(seed * 71), G = new THREE.Group(); G.name = name;
  const put = (e, so, h = 0) => { const d = Math.max(1, Math.hypot(e, so)), k = reachOf(d) / d; return { x: eye.x + (c * e + s * so) * k, y: eye.y + (h - up) * k, z: eye.z + (c * so - s * e) * k, s: k }; };
  const K = new Blocks({ seed }), pick = (l) => l[Math.floor(r() * l.length) % l.length];
  for (const H of HOUSES) {
    const [e0, , s0, , , , , kind] = H[0], d = Math.hypot(e0, s0), top = Math.max(...H.map(q => q[1] + q[4])); if (d > limit) continue;
    if (kind < 0) { const [make, front] = FAMOUS[-kind], [e, foot, so, , , , turn] = H[0], p = put(e, so, foot); if (make) { // its walls stand as the real ones do; of the four ways round, the one whose front looks the right way
        const want = turnOf(Math.sin(front * Math.PI / 180), -Math.cos(front * Math.PI / 180)) + Math.PI / 2; let ry = turn; for (let i = 1; i < 4; i++) { const q = turn + i * Math.PI / 2; if (Math.cos(q - want) > Math.cos(ry - want)) ry = q; }
        const o = make({ lit, air: air * 0.8 }); o.position.set(p.x, p.y, p.z); o.rotation.y = ry + phi; o.scale.setScalar(p.s); G.add(o); } continue; }
    const type = kind || (top > 45 ? 2 : pick([1, 2, 3])), col = pick(WALLS[type]), a = top > 100 && type === 2 ? pick([GLASS, GRID, RIBBON, FINS, DARK, PUNCH]) : pick(SORTS[type]), side = a === GLASS || a === DARK || top > 80 ? a : pick([CORE, a, PUNCH]), p = put(e0, s0), sd = r() * 90, last = H.length - 1, peak = Math.max(...H.map(q => q[1] + q[4]));
    H.forEach(([e, foot, so, w, h, dp, turn], i) => {            // (one house keeps one scale, or its parts would come apart)
      const q = { x: p.x + (c * (e - e0) + s * (so - s0)) * p.s, z: p.z + (c * (so - s0) - s * (e - e0)) * p.s }, crown = i && h < 9 && top > 30 && foot + h >= peak - 1; K.at(q.x, q.z, turn + phi, { y: p.y + foot * p.s, s: p.s, seed: sd }); K.box(0, 0, 0, w, h, dp, col, crown ? LOUVRE : two(a, side));
      if (i === last && !crown && w > 7 && dp > 7 && d < 2600) K.roof(0, h, 0, w, dp, { big: Math.min(w, dp) > 20, mast: top > 140 && r() < 0.35 ? 14 + r() * 14 : 0 });
    });
  }
  const m = cityMat({ air, ground: eye.y - 14, on, name }); G.add(K.mesh(name, { lit: lit.value ?? lit, tone, mat: m, eye: { x: eye.x, z: eye.z, r: 40 } })); W.add(G, 0, 0); return { group: G, put };
}
