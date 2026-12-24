// Tokyo from high up, by day: a sea of small roofs to the horizon, parks between, towers in clusters, the red and white one
// among them. Three times: before sunrise and as the sun comes; under beams of light; and at the start of the flight.
//
//   yield* cityBelow(W, O, { yaw, down, seed, tone, lit, hole })     O: { x, z } where one looks from; yaw: the middle of the picture; hole(x, z): keep free
import * as THREE from 'three';
import { Kit, craft, mesh, METAL, PAINT as FLAT, box, once } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { skyUniforms } from 'engine/skies.js';
import { corners, rng, wave, lerp, midline, PI, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { towers, PAVING } from 'places/city.js';
import { farTree } from 'places/far.js';
import { way } from 'places/way.js';
import { steppedRoof } from './p_roof.js';
import { metropolis, tokyo, flightMap } from 'places/metropolis.js';

const ROOFS = [0xdfe2e6, 0xb9c0c8, 0x8f9aa6, 0xc9bfb2, 0xa8765a, 0x6f8a9c, 0xe9e4dc, 0x7a848e, 0x9c6a58];
// the tower of iron, red and white: four legs that lean together, cross-bars, two decks, a mast
export const ironTower = () => once('irontower', () => { const k = new Kit(3), R = 0xe04a2a, H = 100, w = (y) => 14 * Math.pow(1 - y / H, 1.7) + 1.1; for (let i = 0; i < 12; i++) { const y0 = i / 12 * H * 0.86, y1 = (i + 1) / 12 * H * 0.86, a = w(y0), b = w(y1), c = i % 4 === 3 ? 0xf4f0ea : R; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const dy = y1 - y0, dx = (b - a), l = Math.hypot(dy, dx * 1.41); k.add(box(1.1, l, 1.1, 0.02), c, FLAT, sx * (a + b) / 2, (y0 + y1) / 2, sz * (a + b) / 2, { rx: sz * dx / dy, rz: -sx * dx / dy }); } for (const s of [-1, 1]) { k.add(box(2 * b, 0.7, 0.5, 0.01), c, FLAT, 0, y1, s * b); k.add(box(0.5, 0.7, 2 * b, 0.01), c, FLAT, s * b, y1, 0); if (i > 1) for (const e of [-1, 1]) { const L = Math.hypot(a + b, y1 - y0); k.add(box(0.4, L, 0.4, 0.01), c, FLAT, 0, (y0 + y1) / 2, s * (a + b) / 2, { rz: e * Math.atan2(a + b, y1 - y0) }); } } }
  k.add(box(11, 4.6, 11, 0.05), 0xf4f0ea, FLAT, 0, 44, 0); k.add(box(5, 3, 5, 0.05), 0xf4f0ea, FLAT, 0, 73, 0); k.add(new THREE.CylinderGeometry(0.4, 1.0, 22, 8), 0xf4f0ea, METAL, 0, 97, 0); const o = craft(k.geo(0)); o.name = 'the iron tower'; return o; });

// what one looks out over, by the outlook's number (seed): 6 from the top of a tower in the west of Shinjuku, toward the sun; 9 from a roof in Hiroo, under the beams
const YAW = 0.836, VIEW = { 6: () => tokyo({ from: [0.2, -0.35], look: 112, yaw: YAW, but: ['tocho', 'mitsui', 'sompo'] }), 9: () => tokyo({ from: [2.4, -4.3], look: 52, yaw: YAW }) };
// (the round trees only close by: with the clouds and the next place the whole picture has to stay under a million triangles)
const SEEN = (x, z, tree) => { const d = Math.hypot(x, z); return tree ? (d < 110 ? -1 : d < 250 ? 0 : 1) : d < 430 ? 0 : d < 980 ? 1 : d < 1900 ? 2 : 3; };
export function* cityBelow(W, O, { down = 74, seed = 6, tone = 1, lit = 0.05 } = {}) { return yield* metropolis(W, O, (VIEW[seed] || VIEW[6])(), { yaw: YAW, low: -down, seed, tone, lit, lod: SEEN }); }
// the same town for the flight (p_flight.js): from the foot of Tokyo Tower to the hills, along the line u of p_land.js. Gives back what has to go once it lies behind us: [u, things]
export function* cityFlown(W, G, { loc, low, end = 690, seed = 14 }) {
  const uv = (x, z) => [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2], at = loc(end / 2 - 20, 0), H = 660, map = flightMap({ loc, end });
  const c = yield* metropolis(W, { x: 0, z: 0 }, map, { low, k: 0.5, bend: 0, yaw: PI / 4, seed, lit: 0, air: 0.8, cast: 0.45, gain: 1.35, name: 'Tokyo below', reach: 1300,
    field: { x0: at[0] - H, z0: at[1] - H, size: 2 * H, n: 1024 }, shade: { x: at[0], z: at[1], half: 520 }, plate: [[-90, -1100], [end + 80, -1100], [end + 80, 1100], [-90, 1100]].map(q => loc(...q)),
    sight: (x, z) => { const [u, v] = uv(x, z); return u > -40 && u < end && Math.abs(v) < 260 + u * 1.15 && Math.abs(v) < 900; },
    lod: (x, z, near) => { const [u, v] = uv(x, z), a = Math.abs(v); return near && a < 60 ? -1 : a < 130 ? 0 : a < 290 ? 1 : a < 540 ? 2 : 3; }, slice: (x, z) => { const [u, v] = uv(x, z); return Math.max(0, Math.floor(u / 85)) * 2 + (v > 0 ? 1 : 0); } });
  W.each(() => c.shift.value.set(G.position.x, G.position.z)); return c.parts.map(([i, o]) => [((i >> 1) + 1) * 85, [o]]);
}
// (the air over the city is clear: only the last towers go pale)
export const crisp = (im, k = 0.42) => { const m = im.material.clone(), was = im.material.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uFar = { value: k }; }; m.customProgramCacheKey = () => 'towers'; im.material = m; return im; };
// (windows in rows on the small ones, only near enough to be seen; far off they take the colour of the air)
const lowMat = () => once('lowhouses', () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, fog: false }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo, vLw, vLs, vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLo = position; vLn = normal; vLs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vLw = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo, vLw, vLs, vLn; uniform vec3 skHor, skMid, skZen;').replace('#include <opaque_fragment>', `
    { float d = length(vLw - cameraPosition), side = 1.0 - step(0.5, abs(vLn.y)); vec2 q = vec2((abs(vLn.x) > 0.5 ? vLo.z * vLs.z : vLo.x * vLs.x) / 1.9, vLo.y * vLs.y / 2.9), f = fract(q); float w = step(0.22, f.x) * step(f.x, 0.78) * step(0.35, f.y) * step(f.y, 0.80) * side * (1.0 - smoothstep(90.0, 220.0, d));
      outgoingLight = mix(outgoingLight, mix(skMid, skZen, 0.6) * 0.42, w * 0.8); if (side < 0.5) { vec2 e = 0.5 - abs(vLo.xz); outgoingLight *= 0.78 + 0.34 * step(0.05, min(e.x, e.y)); }
      outgoingLight = mix(outgoingLight, mix(skHor, skMid, 0.25), 0.62 * smoothstep(140.0, 760.0, d)); }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'lowhouses'; return m; });

// ---- a white roof high over it, with a glass wall round its edge: where one stands to see the sun come
const TILE = '{ vec2 f = fract(p / 2.4), e = min(f, 1.0 - f) * 2.4; float id = gH(floor(p / 2.4)); c *= 0.92 + 0.10 * id + 0.06 * gN(p * 3.0); c *= 1.0 - 0.22 * gLine(min(e.x, e.y), 0.05); rough = 0.5; }';
const glass = (cell) => once('glasswall' + cell, () => { const g = new THREE.Group(), k = new Kit(3); k.add(box(cell, 0.42, 0.4, 0.03), 0xc4ccd6, FLAT, 0, 0.21, 0); k.add(box(cell, 0.10, 0.10, 0.01), 0xeef2f6, METAL, 0, 1.7, 0); for (const x of [-cell / 2, 0]) k.add(box(0.09, 1.7, 0.09, 0.01), 0xeef2f6, METAL, x, 0.85, 0); g.add(craft(k.geo(0)));
  const p = mesh(new THREE.PlaneGeometry(cell, 1.25), new THREE.MeshStandardMaterial({ color: 0xbfe4f0, transparent: true, opacity: 0.20, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }), 0, 1.05, 0, false); p.name = 'glass'; g.add(p); g.name = 'glass wall'; return g; });
export function* deck(W, B0, B1, { colour = 0xe9e6e4, ringC = 0xffd0a0 } = {}) {
  const R = steppedRoof(B0 - 1.6, B1 + 2.4, { room: 3.0, cell: 5.4 }), C = R.cell, m = new THREE.Matrix4();
  const g = new THREE.InstancedMesh(once('roofcell', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), groundMat(TILE, { colour, name: 'deck' }), R.cells.length); R.cells.forEach(([x, z], i) => g.setMatrixAt(i, m.makeScale(C, 1, C).setPosition(x, 0, z))); g.receiveShadow = true; g.name = 'deck'; g.computeBoundingSphere(); W.add(g);
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), w = new THREE.InstancedMesh(once('roofwall', () => new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)), new THREE.MeshStandardMaterial({ color: 0x9aa6b8, roughness: 0.9 }), R.edges.length); R.edges.forEach((e, i) => w.setMatrixAt(i, m.compose(new THREE.Vector3(e.x, 0, e.z), q.setFromAxisAngle(up, e.ry), new THREE.Vector3(C, 60, 1)))); w.name = 'house below'; w.computeBoundingSphere(); W.add(w);
  for (const o of W.many(glass(C), R.edges.map(e => [e.x, 0, e.z, e.ry]))) o.userData.hard = { name: 'the glass wall', y: 1 };
  way(W, B0, B1 + 1, { kind: 'light', line: 0xfaf6ee, glow: 0.4, half: 0.75 });
  const lit = stretch(W, B0, B1, { colour: ringC, power: 0.75 }); for (const c of corners(B0, B1)) { W.onTap(c.beat, () => lit.go(c)); }
  yield; return R;
}
export const lookout = (b0, b1) => { const L = midline(b0, b1, { w: 4 }); return L.mid(lerp(b0, b1, 0.4)); };
