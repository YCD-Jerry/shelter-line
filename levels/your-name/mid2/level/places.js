import * as THREE from 'three';
import { once, canvasTex, mesh, rng } from 'models/core.js';
import { kumi, LOOM } from 'places/kumi.js';
import { light } from 'places/lights.js';
import { crowd } from 'places/folk.js';
import { bottle } from 'places/cave.js';
import { Wood, country, BROAD, CEDAR } from 'places/grove.js';
import { sheet, wave, smooth, lerp, TAU } from 'places/land.js';
import { swardMat } from 'places/sward.js';
import { shafts, SKY } from 'engine/skies.js';
import { rim as crest } from 'places/rim.js';
import { spot, vale } from 'places/vale.js';
import { MAP } from 'places/itomori.js';
import { posAt } from 'engine/path.js';
import { rockFinish } from 'models/rocks.js';
import { K, T, ROOM, WOOD, wood, RIM } from './plan.js';
import { way } from 'places/way.js';
import { maple, maples as stand, middleMaple, fallen, falling } from 'models/maple.js';

// ---- she braids: the threads cross once for the player's hand, then twice more by themselves
function* braid(W) {
  const g = kumi({ from: -5.8, to: 6.5, deep: 3.4 }); g.scale.setScalar(K); W.add(g, ROOM.x, ROOM.z); for (const b of [T.ask, T.ask + 1.05, T.ask + 2.0, T.ask + 2.9]) W.at(b, () => g.userData.react()); yield;
}

// ---- the red woods. Our eyes look along +x; u from the path into the picture, v along it
const HUES = { gold: [0xe8a63a, 0xf0b84a, 0xd9952e, 0xe6c050], orange: [0xe0662a, 0xe87a36, 0xd8582a, 0xf08a40], red: [0xb8362a, 0xc84432, 0xa62c2c, 0xd05030], wine: [0x8a2238, 0x9c2c44], olive: [0xa8a040, 0x8c9a3c] };
const cliff = () => once('mid2 cliff', () => { const m = rockFinish(new THREE.MeshStandardMaterial({ color: 0x8c98a8, vertexColors: true, roughness: 0.9 }), { dust: 0xd8dce0, dustK: 0.35, crack: 0x2c3444, bump: 1.2, size: 7 }); return m; });
const fallMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { t: SKY.t }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `varying vec2 vU; uniform float t;\n#include <clipping_planes_pars_fragment>
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {\n#include <clipping_planes_fragment>\n float d = 1.0 - vU.y, s = n(vec2(vU.x * 16.0, d * 1.2 - t * 0.9)) * 0.6 + n(vec2(vU.x * 46.0, d * 3.0 - t * 2.1)) * 0.4, b = n(vec2(vU.x * 7.0, 3.0)), e = smoothstep(0.0, 0.10, vU.x) * smoothstep(1.0, 0.90, vU.x); float a = smoothstep(0.30, 0.72, s * 0.62 + b * 0.5) * e * smoothstep(0.0, 0.05, vU.y) * (0.75 + 0.35 * smoothstep(0.5, 1.0, vU.y)); gl_FragColor = vec4(mix(vec3(0.62, 0.76, 0.90), vec3(1.05, 1.08, 1.10), s), a * 0.85); }` });
// a branch so near that it is out of focus: leaves in their thousands, only their colour is left
const nearTex = (seed, C, low) => once('mid2 near' + seed, () => canvasTex(1024, 512, (g, w, h) => { const r = rng(seed); g.filter = 'blur(5px)'; for (let b = 0; b < 11; b++) { let x = w * (b + r()) / 11, y = low ? h * 1.02 : -h * 0.02, a = (low ? -1 : 1) * (1.1 + 0.9 * r()), L = h * (0.4 + 0.5 * r() * r()); const s = low ? -1 : 1; for (let i = 0; i < 230; i++) { const q = Math.pow(r(), 0.8), px = x + (r() - 0.5) * w * 0.17 * (1 - 0.5 * q) + q * L * 0.35 * Math.cos(a), py = y + s * q * L, R = 6 + 15 * r(); g.globalAlpha = 0.55 + 0.4 * r(); g.fillStyle = C[Math.floor(r() * C.length)]; g.beginPath(); for (let k = 0; k < 10; k++) { const e = k / 10 * TAU + r(), l = k % 2 ? R : R * 0.45; g.lineTo(px + Math.cos(e) * l, py + Math.sin(e) * l); } g.fill(); } } g.filter = 'none'; }));
function* maples(W) {
  const gully = (u, v) => smooth((u - 38) / 16) * smooth((106 - u) / 5) * smooth((15 - Math.abs(v + 9) + 0.05 * (100 - u)) / 6), r = rng(44), Z = WOOD.z, X = WOOD.x, H = (x, z) => { const u = x - X, v = z - Z, n = wave(x, z, 0.06, 3), g = Math.abs(u), up = Math.max(0, u - 4); return (g < 2.6 ? 0 : (u > 0 ? 0.29 * up * (0.75 + 0.5 * n) * (1 - 0.96 * gully(u, v)) : -0.10 * Math.max(0, -u - 3)) + 0.25 * n) + 9 * smooth((Math.abs(v + 4) - 22) / 34) * smooth(up / 20); };
  sheet(W, { x0: X - 44, z0: Z - 90, w: 190, d: 180, step: 1.8, h: H, tone: (x, z, c) => c.set(0x8a4a2c).lerp(new THREE.Color(0xc07a34), wave(x, z, 0.2, 5)).lerp(new THREE.Color(0x5a4636), 0.5 * smooth(1.4 - Math.abs(x - X) / 3)), mat: swardMat('', true), name: 'leaves on the ground' }); yield;
  way(W, T.wood - 1, T.rim + 0.4, { kind: 'earth' });
  // the rock face, grey and blue: the one cold place in the picture, and the water down it
  { const g = new THREE.PlaneGeometry(64, 34, 90, 60), p = g.attributes.position, c = new Float32Array(p.count * 3), F = (y, z) => { const e = wave(z, y, 0.11, 2), f = wave(z * 1.0, y * 0.5, 0.33, 6); return 7 * smooth((y + 17) / 34) ** 1.5 + 4.5 * (e - 0.5) + 2.0 * (f - 0.5) + 14 * smooth((y - 9 - 3 * wave(z, 3, 0.12, 8)) / 9); };
    for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, F(y, z), y, z); const k = 0.6 + 0.6 * wave(z, y, 0.25, 9); c.set([k * 0.82, k * 0.9, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } } g.computeVertexNormals(); const o = mesh(g, cliff(), 0, 0, 0, false); o.name = 'rock face'; o.receiveShadow = true; W.add(o, X + 96, Z - 5, { y: 14 });
    const f = new THREE.PlaneGeometry(22, 27, 40, 40), q = f.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getX(i) + 3, y = q.getY(i) - 2; q.setXYZ(i, F(y, z) - 0.7, y, z); } const w = new THREE.Mesh(f, fallMat()); w.material.side = THREE.DoubleSide; w.name = 'fall'; w.renderOrder = 2; W.add(w, X + 96, Z - 5, { y: 14 }); } yield;
  // trees, layer behind layer: orange on the left, gold and orange to the right and below, wine and red between; dark cedars above the rock
  const air = country(W, { floor: -6, clear: 60, reach: 420, most: 0.55, deep: 20, shade: 0.1 }), D = new Wood(64, 16);
  for (let i = 0; i < 1500; i++) { const u = 9 + 120 * r(), v = (r() - 0.5) * (50 + u * 1.15), x = X + u, z = Z + v; if (gully(u, v) > 0.25 && u > 47) continue; if (u < 16 && r() < 0.5) continue; const left = v < -0.10 * u - 6, n = wave(x, z, 0.07, 12), set = u > 104 ? (n > 0.55 ? 'olive' : 'red') : left ? (n > 0.62 ? 'red' : 'orange') : n > 0.60 ? 'gold' : n > 0.44 ? 'orange' : n > 0.34 ? 'red' : v > 12 && u < 34 ? 'wine' : 'gold', L = HUES[set]; const h = (u < 30 ? 5.5 : 8) * (0.8 + 0.5 * r());
    D.add(BROAD + Math.floor(r() * 5), x, H(x, z) - 0.4, z, h, L[Math.floor(r() * L.length)], { nx: -0.3, nz: 0.1, sun: 0.75 + 0.25 * r(), sky: 0.85, turn: r(), seed: r() }); }
  for (let i = 0; i < 160; i++) { const u = 112 + 40 * r(), v = (r() - 0.5) * 130; D.add(r() < 0.5 ? CEDAR + Math.floor(r() * 4) : BROAD + Math.floor(r() * 5), X + u, 27 + 6 * r(), Z + v, 11 + 4 * r(), [0x4c7a48, 0x6a8f4a, 0x3f6a52][i % 3], { sun: 0.7, sky: 0.8 }); }
  W.add(D.group(air, { name: 'red woods' }), 0, 0); yield;
  // the nearest of them leaf by leaf, on both sides of the path; leaves on the way and in the air
  { const M = [[6.5, -13, 1.25, 0.62], [7.5, 9, 1.35, 0.30], [8.5, 21, 1.2, 0.15], [9, -24, 1.3, 0.8]]; for (const [i, [u, v, k, hue]] of M.entries()) { const x = X + u, z = Z + v; W.add(maple({ seed: 3 + i, height: 7, hue, wide: 5 }), x, z, { y: H(x, z) - 0.1, s: k }); } yield;
    const S = []; for (let i = 0; i < 400; i++) S.push([X - 5 + 14 * r(), Z + (r() - 0.5) * 60]); void S; void stand; void middleMaple; void fallen;
    W.add(falling(W, X + 6, Z, { wide: 40, high: 13, n: 90, hue: 0.45 }), 0, 0); } yield;
  // the branches before the lens
  { const M = (seed, C, low) => new THREE.MeshBasicMaterial({ map: nearTex(seed, C, low), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), G = new THREE.PlaneGeometry(1, 1), put = (m, u, y, v, w, h, a) => { const o = new THREE.Mesh(G, m); o.scale.set(w, h, 1); o.name = 'branch before the lens'; o.renderOrder = 6; W.add(o, ...[wood(u, y, v)].map(p => [p[0], p[2]])[0], { y, ry: -Math.PI / 2 }); W.each((b, dt, t) => { o.visible = b < T.near; o.position.z = WOOD.z + v + 0.05 * Math.sin(t * 0.7 + a); o.rotation.z = 0.012 * Math.sin(t * 0.55 + a * 2); }); };
    put(M(3, ['#7a1626', '#8e1e2c', '#5e1220', '#a02c34', '#6a1a38'], false), -26, 8.65, 0.1, 5.4, 1.9, 0); put(M(8, ['#5c1030', '#8a1a44', '#a8244e', '#6a1440'], true), -26.4, 6.05, 1.5, 1.5, 0.9, 2); }
  { const o = shafts([[X + 30, Z + 10, 7, 60], [X + 44, Z + 24, 5, 60], [X + 22, Z - 2, 4, 50]], { colour: 0xffd8b0, op: 0.30, lean: [0.1, 0.9] }); W.add(o, 0, 0, { y: -2 }); }
  // who goes there: grandmother first, two girls behind her
  const at = (b, u, v) => { const p = posAt(b); return [p.x + u, p.z + v]; };
  { const [x1, z1] = at(20, 3.3, 3.2), [x2, z2] = at(20, 3.1, -1.4), [x3, z3] = at(20, 3.6, -3.4); crowd(W, [[x1, z1, 0, 1, 0, { who: 'oldF', pose: 'walk' }], [x2, z2, 0, 1, 0, { who: 'schoolF', hair: 'cord', pose: 'walk', trim: 0xd23a26 }], [x3, z3, 0, 1, 0, { who: 'kidF', hair: 'tail', pose: 'walk', a: 0xd8b04a }]], { seed: 3 }); } yield;
  // from close by: two flasks of white ware, a red cord round the neck of each, in the hands of the two sisters
  for (const [b, u] of [[29.6, 3.3], [28.4, 3.1]]) { const o = bottle(), [x, z] = at(b, u - 0.55, 0.35); o.scale.setScalar(0.2); W.add(o, x, z, { y: 1.25 }); W.each((q) => { o.visible = q > T.near - 0.5; }); }
}

function* top(W) {
  const { sea } = yield* crest(W, T.rim, T.end + 1, { tree: 39 }); yield; const down = [];
  // back over the shoulder: the clouds have gone from the valley, and there it lies, one round lake
  const F = yield* spot(RIM.x, RIM.z, { s: 470, r: -90, up: 300, way: -Math.PI / 4, bear: Math.atan2(515, -470), off: (x, z) => Math.hypot(x - RIM.x, z - RIM.z) }), V = yield* vale(W, F, { h: () => -90, span: [T.back, T.end], air: { clear: 300, reach: 1900, most: 0.5, deep: 60, shade: 0.35 }, wat: { deep: 0x2a6fa8, clear: 0.4, ripple: 0.05 } }); void V; void down;
  W.each((b) => { if (b > T.back) sea.visible = false; });
}
const [A0, AF] = light.noon, RED = [{ ...A0, con: 1.2, exposure: 1.1, sat: 1.12, bloom: 0.55, sun: { colour: 0xffe0b0, k: 5.4, x: 22, z: 26, y: 25 }, sky: 0xb0b4dc, ground: 0xb07850, hemi: 0.9, fog: [120, 700] }, { ...AF, shade: [0.96, 0.84, 1.02], leak: 0.12 }];
export const PLACES = [
  { id: 'braid', from: 0, keys: [[0, ...LOOM]], build: braid },
  { id: 'maples', from: T.wood, keys: [[T.wood, ...RED]], build: maples },
  { id: 'rim', from: T.rim, keys: [[T.rim, ...light.noon]], build: top },
];
void lerp; void RIM; void MAP; void spot; void vale;
