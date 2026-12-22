// The mirror (beats 438.1 to 456.5): an original scene for the level's last bright place. After the dark, the line
// comes out onto a sheet of still water as wide as the sky, and the water is the sky: blue overhead, pale rose at the
// horizon, slow clouds going by underfoot. Whatever stands in it is seen twice: half rings of old white stone that the
// water makes whole, terraced islets of rock and turf, cherries in blossom, lily pads. From the first the way leads to
// a gate far off, half a ring as high as a house, that holds a night full of stars; the line goes in, and flies.
// How the doubles are made: the water writes no depth, and each thing has a second copy of itself upside down under
// the surface (`double`), drawn plainly lit, thinned toward the water's colour and swayed by the same rings.
// world.js calls: isleBuild(ctx) inside finaleSet, isleUpdate(F, ...) every frame, makeReedTuft(r, ctx) for the corners.
import * as THREE from 'three';
import * as PL from './plants.js';
import { rockFinish, crackGeo } from './zone_canyon.js';
import { setWind } from './look.js';
import { held } from './rewind.js';

const BLOSSOM = [0xffdbe8, 0xfff1f5, 0xffc7db], TAU = Math.PI * 2, { cos, sin, PI, floor, max, min, sqrt, abs } = Math;
const rnd = (s) => { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cl = (x) => min(1, max(0, x)), sst = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z), keepG = new Map(), keep = (k, f) => { let g = keepG.get(k); if (!g) keepG.set(k, g = f()); return g; };

// ------------------------------------------------------------------ putting shapes together
// many small shapes with their colours in one mesh; the index is kept
class Bake {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, col, M = null, fn = null) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, at = this.p.length / 3, v = V(0, 0, 0), n = V(0, 0, 0), c0 = new THREE.Color(col), c = new THREE.Color(), nm = new THREE.Matrix3(); if (M) nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); if (M) { v.applyMatrix4(M); n.applyMatrix3(nm).normalize(); }
      c.copy(c0); if (C) { c.r *= C.getX(i); c.g *= C.getY(i); c.b *= C.getZ(i); } if (fn) fn(c, v, n); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); }
    const I = g.index, m = I ? I.count : P.count; for (let i = 0; i < m; i++) this.i.push(at + (I ? I.getX(i) : i)); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...o });
const MATS = {
  rock: () => keep('rock', () => rockFinish(std({ roughness: 0.95 }), { dust: 0x86ab58, dustK: 0.75, crack: 0x3a3358, bump: 1.2, size: 2.6 })),
  stone: () => keep('stone', () => rockFinish(std({ roughness: 0.78 }), { dust: 0xf4ecdc, dustK: 0.25, crack: 0x9a8fb0, bump: 0.55, size: 3.2, gain: 1.05 })),
  // turf: mown by nothing, so mottled in patches, and drawn all over with short strokes of grass that lean one way or another
  turf: () => keep('turf', () => { const m = std({ roughness: 0.95 }); m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTw = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vTw; float tfH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float tfN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(tfH(i), tfH(i + vec2(1, 0)), f.x), mix(tfH(i + vec2(0, 1)), tfH(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vTw.xz + vTw.y * 0.6; float a = tfN(p * 0.9) * 3.0, big = tfN(p * 1.1 + 4.0), ca = cos(a), sa = sin(a); vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
        float st = tfN(q * vec2(38.0, 7.0)), s2 = tfN(q.yx * vec2(27.0, 5.0) + 9.0);
        diffuseColor.rgb *= (0.62 + 0.34 * st + 0.3 * s2) * mix(vec3(0.78, 0.9, 0.8), vec3(1.08, 1.04, 0.9), smoothstep(0.25, 0.75, big)); }`); };
    m.customProgramCacheKey = () => 'isleTurf'; return m; }),
  leaf: () => keep('leafs', () => setWind(std({ side: THREE.DoubleSide, roughness: 0.75 }), 0.9, 0, 1)),
  gold: () => keep('gold', () => new THREE.MeshStandardMaterial({ color: 0xffd890, roughness: 0.32, metalness: 0.5, emissive: 0xb8863a, emissiveIntensity: 0.5 })),
};
const M = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; };

// the same thing upside down under the water: lit as the thing itself is, paler where it is looked at steeply, swayed
const DBL = { uT: { value: 0 }, uHead: { value: V(0, 0, 0) }, uTint: { value: new THREE.Color(0x9fb8ee) }, uY: { value: 0 }, uK: { value: 1 }, uFog: { value: new THREE.Vector4(1, 1, 1, 0) } };
const DMS = new Map();
// col: what the thing's own picture (bark, leaves) comes to on the whole; its double has only the colours in the mesh
const dblMat = (col = 0xffffff) => DMS.get(col) || (DMS.set(col, new THREE.ShaderMaterial({ transparent: true, vertexColors: true, clipping: true, fog: false, side: THREE.DoubleSide, uniforms: { ...DBL, uMul: { value: new THREE.Color(col) } },
  vertexShader: `#include <clipping_planes_pars_vertex>
    uniform float uT, uY; uniform vec3 uHead; varying vec3 vC, vN, vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vN.y = -vN.y; vC = color.rgb;
      float dp = max(uY - w.y, 0.0); vec2 h = w.xz - uHead.xz; float d = length(h), ring = sin(d * 2.4 - uT * 3.2) * exp(-d * 0.2);
      w.xz += (vec2(sin(w.y * 3.1 + uT * 1.3 + w.x), cos(w.y * 2.7 + uT * 1.1 + w.z)) * 0.045 + (d > 0.01 ? h / d : vec2(0.0)) * ring * 0.16) * min(dp, 2.0);
      vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
    }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform vec3 uTint, uMul; uniform float uY, uK; uniform vec4 uFog; varying vec3 vC, vN, vW;
    void main() {
      #include <clipping_planes_fragment>
      if (vW.y > uY) discard;
      vec3 V = normalize(cameraPosition - vW), n = normalize(vN); float dist = length(cameraPosition - vW);
      float l = 0.5 + 0.62 * clamp(dot(n, vec3(-0.42, 0.72, -0.55)), 0.0, 1.0), dp = clamp((uY - vW.y) / 14.0, 0.0, 1.0);
      float fr = 0.5 + 0.38 * pow(clamp(1.0 - abs(V.y), 0.0, 1.0), 1.5);
      vec3 c = mix(vC * uMul * l * vec3(0.92, 0.96, 1.06), uTint, 0.2 + 0.3 * dp); c = mix(c, uFog.rgb, clamp(uFog.a * smoothstep(16.0, 90.0, dist), 0.0, 1.0));
      gl_FragColor = vec4(clamp(c, 0.0, 4.0), clamp(fr * uK, 0.0, 1.0));
      #include <colorspace_fragment>
    }` })), DMS.get(col));
// o stands on the water at its own y = 0
function double(o) { const g = new THREE.Group(); o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert();
  o.traverse(q => { if (!q.isMesh || q.isInstancedMesh || !q.geometry.attributes.color || q.userData.nodbl) return; const d = new THREE.Mesh(q.geometry, dblMat(q.userData.dbl)); d.matrixAutoUpdate = false; d.matrix.multiplyMatrices(new THREE.Matrix4().makeScale(1, -1, 1), inv.clone().multiply(q.matrixWorld)); d.renderOrder = 1; d.castShadow = d.receiveShadow = false; PL.lightShade(d, 0.5); g.add(d); });
  o.add(g); return o; }

// ------------------------------------------------------------------ the shapes
// a sheet bent over rings and spokes; y and colour from the caller. at(j, i) gives [x, y, z, colour]
function skin(B, nr, na, at) {
  const p = [], c = [], ix = []; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const [x, y, z, k] = at(j / nr, i / na * TAU); p.push(x, y, z); c.push(k.r, k.g, k.b); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + (i + 1) % na, d = a + na, e = b + na; ix.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return B.add(g, 0xffffff); }
const C = (h) => new THREE.Color(h);
// an islet: two or three ledges of broken rock, each with turf on it that hangs a little over the edge; boulders at the
// waterline, darker where the water wets them. Returns { g, R, top(x, z) } (g stands at the water)
const TF = [[0x8fc45c, 0x4c8c44], [0x9cc868, 0x5a984a], [0x80bc60, 0x3f8248]], RK = [[0xb4aac0, 0x7d748f], [0xc2b6b8, 0x8a7d86]];
function islet(seed, R, H, tiers = 2) {
  return keep('islet' + [seed, R.toFixed(1), H.toFixed(1), tiers], () => {
    const r = rnd(seed), ph = [r() * TAU, r() * TAU, r() * TAU, r() * TAU], am = [0.13 + r() * 0.1, 0.08 + r() * 0.06, 0.035], turf = new Bake(), rock = new Bake(), tc = TF[floor(r() * 3)].map(C), rc = RK[floor(r() * 2)].map(C), wet = C(0x4a4462);
    const out = (a, t) => 1 + am[0] * sin(a * 2 + ph[0] + t * 0.7) + am[1] * sin(a * 3 + ph[1] - t) + am[2] * sin(a * 7 + ph[2]) + 0.018 * sin(a * 13 + ph[3] + t * 2);
    const n1 = (x, z) => 0.5 + 0.5 * sin(x * 1.9 / R * 2.2 + ph[1]) * sin(z * 2.3 / R * 2.2 + ph[2]), off = [], RQ = [], HT = [];
    for (let t = 0; t < tiers; t++) { RQ.push(R * (1 - t * (0.34 + 0.05 * r()))); HT.push(H * (t + 1) / tiers * (tiers > 1 && t === 0 ? 0.8 : 1)); const a = r() * TAU, d = t ? R * 0.14 * t : 0; off.push([cos(a) * d, sin(a) * d]); }
    const c = new THREE.Color();
    for (let t = 0; t < tiers; t++) { const Q = RQ[t], y1 = HT[t], y0 = t ? HT[t - 1] - 0.05 : -0.35, [ox, oz] = off[t], lift = Q * 0.09;
      const h = (q, a) => y1 + lift * (1 - q * q) * (0.7 + 0.6 * sin(a * 2 + ph[2]) * q);
      // turf, its lip bent down over the rock
      skin(turf, 9, 44, (j, a) => { const q = j < 0.75 ? j / 0.75 * 0.96 : 0.96 + (j - 0.75) / 0.25 * 0.07, e = j < 0.75 ? 0 : (j - 0.75) / 0.25, k = out(a, t), x = ox + cos(a) * q * k * Q, z = oz + sin(a) * q * k * Q, lip = e * e * (0.1 + 0.09 * (0.5 + 0.5 * sin(a * 17 + ph[0])));
        const m = n1(x, z); c.copy(tc[1]).lerp(tc[0], cl(0.25 + 0.75 * m - 0.5 * e)); return [x, h(min(q, 1), a) - lip - e * 0.02, z, c.clone()]; });
      // the rock under it: courses that step in and out, broken by upright cracks
      const cr = []; for (let i = 0; i < 12; i++) cr.push(r() * TAU);
      skin(rock, 7, 88, (j, a) => { let ck = 0; for (const q of cr) { let d = abs(((a - q + PI * 3) % TAU) - PI); ck = max(ck, 1 - d / 0.07); } ck = cl(ck); const y = lerp(h(1, a) - 0.05, y0, j), st = 0.035 * sin(y * 16 + a * 2) + 0.05 * sin(a * 11 + ph[1]) * j, k = out(a, t) * (0.97 + 0.07 * j + st * 0.5 - ck * 0.06);
        c.copy(rc[1]).lerp(rc[0], cl(0.35 + 0.5 * sin(floor(y * 5) * 2.4 + a * 1.3) + 0.4 * j)).multiplyScalar((1 - ck * 0.5) * (0.72 + 0.28 * cl(j * 3))); c.lerp(wet, 0.75 * (1 - sst(0.02, 0.14, y))); return [ox + cos(a) * k * Q, y, oz + sin(a) * k * Q, c.clone()]; }); }
    // boulders where it meets the water, in two or three heaps
    const nh = 2 + floor(r() * 2); for (let k = 0; k < nh; k++) { const a0 = r() * TAU; for (let i = 0, n = 2 + floor(r() * 3); i < n; i++) { const a = a0 + (r() - 0.5) * 0.9, S = (0.11 + r() * 0.15) * (0.5 + R * 0.32) * (i ? 0.75 : 1.25), d = R * out(a, 0) * (1.0 + r() * 0.12) + S * 0.2;
        rock.add(crackGeo(floor(r() * 7) + 30, 12), rc[0].getHex(), mtx(cos(a) * d, S * (0.05 + r() * 0.2), sin(a) * d, (r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5, S * (1 + r() * 0.4), S * (0.7 + r() * 0.4), S), (q, v) => q.lerp(wet, 0.75 * (1 - sst(0.02, 0.12, v.y)))); } }
    const top = (x, z) => { for (let t = tiers - 1; t >= 0; t--) { const X = x - off[t][0], Z = z - off[t][1], a = Math.atan2(Z, X), q = sqrt(X * X + Z * Z) / (RQ[t] * out(a, t)); if (q < 0.93) return HT[t] + RQ[t] * 0.09 * (1 - q * q) * (0.7 + 0.6 * sin(a * 2 + ph[2]) * q); if (q < 1.12) return -1; } return -1; };
    return { turf: turf.geo(), rock: rock.geo(), top, R, H: HT[tiers - 1] + RQ[tiers - 1] * 0.09, crown: off[tiers - 1] }; });
}
// an islet torn loose and afloat in the dark (zone_stars.js): the same ledges, and under them the root of rock it came away with
export function floatIslet(seed, R, H, ctx, tree = 0) {
  const I = islet(seed, R, H, 2), g = new THREE.Group(), r = rnd(seed + 50); g.add(M(I.turf, MATS.turf(), false), M(I.rock, MATS.rock(), false));
  g.add(M(keep('root' + seed + R, () => { const B = new Bake(), a0 = C(0xa59ab8), a1 = C(0x4e4468), c = new THREE.Color(), ph = [r() * 6, r() * 6, r() * 6];
    skin(B, 12, 60, (j, a) => { const y = -0.25 - j * R * 1.25, st = floor(j * 6) / 6, k = (1 - Math.pow(lerp(st, j, 0.45), 1.35)) * (1 + 0.16 * sin(a * 3 + ph[0] + j * 4) + 0.1 * sin(a * 5 + ph[1] - j * 5) + 0.05 * sin(a * 9 + ph[2] + st * 20)); c.copy(a0).lerp(a1, cl(j * 1.1 + 0.2 * sin(a * 7 + st * 9))); return [cos(a) * R * 0.98 * k + sin(j * 3) * R * 0.1, y - 0.12 * R * sin(a * 6 + ph[1]) * j, sin(a) * R * 0.98 * k, c.clone()]; }); return B.geo(); }), MATS.rock(), false));
  if (tree) { const t = blossomTree(40 + seed % 5, tree, ctx); t.position.set(I.crown[0], I.top(I.crown[0], I.crown[1]) - 0.08, I.crown[1]); g.add(t); }
  const n = Math.round(46 * R * R), im = new THREE.InstancedMesh(tuftGeo(seed % 3), MATS.leaf(), n); let k = 0; const d = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = r() * TAU, q = sqrt(r()) * R, x = cos(a) * q, z = sin(a) * q, y = I.top(x, z); if (y < 0) continue; d.position.set(x, y, z); d.rotation.y = r() * 6; d.scale.setScalar(0.9 + r() * 0.8); d.updateMatrix(); im.setMatrixAt(k++, d.matrix); } im.count = k; g.add(im);
  return g;
}
// a long leaf, bent by its own weight: n steps along it, folded down the middle
function leafBlade(B, L, w, a, lean, bend, c0, c1, x = 0, z = 0, y = 0, n = 5, flat = false) {      // (flat: a strip without a fold, for grass finer than a pixel)
  const p = [], c = [], ix = [], nn = [], A = C(c0), D = C(c1), q = new THREE.Color(), dx = cos(a), dz = sin(a); let X = 0, Y = 0, t = PI / 2 - lean;
  for (let i = 0; i <= n; i++) { const u = i / n, W = w * (0.55 + 0.9 * sin(PI * min(1, 0.18 + u * 0.72))) * (1 - u * u * u) + 0.0015; q.copy(A).lerp(D, u);
    for (const s of flat ? [-1, 1] : [-1, 0, 1]) { p.push(x + dx * X - dz * W * s, y + Y + (s ? W * 0.35 : 0), z + dz * X + dx * W * s); c.push(q.r * (s ? 1 : 0.86), q.g * (s ? 1 : 0.86), q.b * (s ? 1 : 0.86)); const nx = -sin(t), ny = cos(t); nn.push(dx * nx * 0.7 - dz * s * -0.35, abs(ny) * 0.7 + 0.45, dz * nx * 0.7 + dx * s * -0.35); }
    X += cos(t) * L / n; Y += sin(t) * L / n; t -= bend / n; }
  const nx = flat ? 2 : 3; for (let i = 0; i < n; i++) for (let s = 0; s < nx - 1; s++) { const a0 = i * nx + s; ix.push(a0, a0 + 1, a0 + nx, a0 + 1, a0 + nx + 1, a0 + nx); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); B.add(g, 0xffffff); }
// a clump of tall water plants: blades from one root, a few stems with brown heads (0-1) or blue irises (2-3)
const reedGeo = (k) => keep('reeds' + k, () => { const r = rnd(k + 71), B = new Bake(), G0 = [0x3f7a48, 0x4a8a50][k % 2], G1 = [0xb4da84, 0x9fd48c][k % 2];
  for (let i = 0; i < 15; i++) { const a = r() * TAU, d = r() * 0.12; leafBlade(B, 0.6 + r() * 0.75, 0.017 + r() * 0.009, a, 0.06 + r() * 0.4, 0.3 + r() * 1.0, G0, G1, cos(a) * d, sin(a) * d); }
  for (let i = 0; i < 3; i++) { const a = r() * TAU, H = 0.85 + r() * 0.45, X = cos(a) * 0.1, Z = sin(a) * 0.1, tx = (r() - 0.5) * 0.2, tz = (r() - 0.5) * 0.2; const m = mtx(X, 0, Z, tx, 0, tz);
    B.add(new THREE.CylinderGeometry(0.006, 0.01, H, 5, 1, true).translate(0, H / 2, 0), 0x6a9a50, m);
    if (k < 2) { B.add(new THREE.CapsuleGeometry(0.026, 0.13, 3, 8).translate(0, H * 0.94, 0), 0x7d5236, m); B.add(new THREE.ConeGeometry(0.006, 0.1, 5).translate(0, H * 0.94 + 0.13, 0), 0xb99a5a, m); }
    else iris(B, m.clone().multiply(mtx(0, H, 0, 0, r() * TAU)), 0.1, r); }
  return B.geo(); });
// one petal: a cupped, pointed leaf shape lying along +z from the origin
const petalGeo = keep('petal', () => { const p = [], c = [], ix = [], nz = 6, nx = 4; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = j / nz, s = i / nx * 2 - 1, w = 0.32 * Math.pow(sin(PI * min(1, 0.08 + u * 0.92)), 0.75); p.push(s * w, 0.16 * u * u + 0.32 * w * s * s, u); const k = 0.8 + 0.2 * u; c.push(k + 0.12 * (1 - u), k, k); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
function iris(B, m, S, r) { const c = r() < 0.6 ? 0x7f7be6 : 0xf6f2ff; for (let i = 0; i < 3; i++) { B.add(petalGeo, c, m.clone().multiply(mtx(0, 0, 0, 0.5, i * TAU / 3, 0, S))); B.add(petalGeo, c === 0x7f7be6 ? 0xa8a4f6 : 0xffffff, m.clone().multiply(mtx(0, 0, 0, -1.15, i * TAU / 3 + 1.05, 0, S * 0.8))); } B.add(new THREE.SphereGeometry(S * 0.16, 6, 4), 0xffd24a, m); }
// turf grass: a tuft of nine blades; and small meadow flowers on stems
const tuftGeo = (k) => keep('tuft' + k, () => { const r = rnd(k + 11), B = new Bake(); for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 0.07; leafBlade(B, 0.12 + r() * 0.17, 0.008, a, 0.1 + r() * 0.5, 0.5 + r() * 0.8, 0x5f9f48, 0xc2e58c, cos(a) * d, sin(a) * d, -0.01, 3, true); } return B.geo(); });
const wildGeo = (k) => keep('wild' + k, () => { const r = rnd(k + 23), B = new Bake(), c = [0xffffff, 0xffb8d4, 0xffe27a][k]; for (let i = 0; i < 4; i++) { const a = r() * TAU, d = 0.05 + r() * 0.13, h = 0.1 + r() * 0.12, X = cos(a) * d, Z = sin(a) * d; leafBlade(B, h * 1.05, 0.004, a, 0.05, 0.1, 0x5f9f48, 0x8cc060, X, Z, -0.01, 2, true);
    for (let j = 0; j < 5; j++) B.add(new THREE.CircleGeometry(0.021, 5).scale(0.75, 1, 1).translate(0, 0.024, 0).rotateX(-PI / 2 + 0.25), c, mtx(X + cos(a) * 0.01, h, Z + sin(a) * 0.01, 0, j * TAU / 5, 0)); B.add(new THREE.OctahedronGeometry(0.012), k === 2 ? 0xd8892a : 0xffc93a, mtx(X + cos(a) * 0.01, h + 0.006, Z + sin(a) * 0.01)); } return B.geo(); });
// a lily pad: a notched round leaf, its veins standing up, its rim turned up like a tray, veins paler; and the flower, three rings of petals round gold
const padGeo = keep('pad', () => { const p = [], c = [], ix = [], na = 26, nr = 4, A = C(0x4f9a5a), D = C(0x9fd070), E = C(0xc98a7a), q = new THREE.Color(); for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const u = j / nr, a = 0.13 + i / na * (TAU - 0.26), w = 1 + 0.03 * sin(a * 5) * u; p.push(cos(a) * u * w, 0.02 + (i % 2 ? -0.028 : 0.022) * sin(PI * u * 0.92) + (j === nr ? 0.15 : 0) + 0.03 * sin(a * 5) * u * u, sin(a) * u * w); q.copy(A).lerp(D, (i % 3 === 0 ? 0.75 : 0.25) * (1 - u * 0.5)); if (j === nr) q.lerp(E, 0.55); c.push(q.r, q.g, q.b); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; ix.push(a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const lilyGeo = (k) => keep('lily' + k, () => { const B = new Bake(), cs = [[0xffffff, 0xfff4f8], [0xffc2da, 0xffe2ee]][k]; [[8, -0.12, 1, 0], [7, -0.55, 0.86, 0.2], [6, -0.95, 0.68, 0.45]].forEach(([n, tilt, S, o], L) => { for (let i = 0; i < n; i++) B.add(petalGeo, cs[L ? 1 : 0], mtx(0, 0.05, 0).multiply(new THREE.Matrix4().makeRotationY(i / n * TAU + o)).multiply(mtx(0, 0, 0.05, tilt, 0, 0, S))); });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 0.03 + 0.012 * i * 0.6; B.add(keep('stam', () => new THREE.CylinderGeometry(0.02, 0.012, 0.2, 4).translate(0, 0.1, 0)), 0xffc63a, mtx(cos(a) * d, 0.08, sin(a) * d, sin(a) * 0.4, 0, -cos(a) * 0.4)); } return B.geo(); });

// half a ring of old stone standing in the water: wedge blocks with worn edges, a raised band and a line of gold set in
// both faces; some blocks gone, the last ones slipped. From a0 to a1 (radians, 0 at the right foot)
const wedge = (R0, R1, da, D, b) => keep('wedge' + [R0, R1, da, D].map(x => x.toFixed(3)), () => { const s = new THREE.Shape(), g = 0.012 / R0; const pt = (R, a) => [sin(a) * R, cos(a) * R]; const L = [pt(R0, -da / 2 + g), pt(R0, da / 2 - g), pt(R1, da / 2 - g), pt(R1, -da / 2 + g)]; s.moveTo(...L[0]); for (const q of L.slice(1)) s.lineTo(...q); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: D - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1 }).translate(0, 0, -D / 2 + b); return e; });
export function arch(seed, R, { w = 0.34, D = 0.6, a0 = 0, a1 = PI, gap = null, ctx = null, vine = 0.5, whole = false } = {}) {   // whole: a full ring that stands in nothing
  const r = rnd(seed), g = new THREE.Group(), B = new Bake(), nB = max(9, Math.round(PI * R / max(0.55, R * 0.07))) * (whole ? 2 : 1), da = PI / nB * (whole ? 2 : 1), wet = C(0x7a7698), tones = [0xf6efe6, 0xe9e0e2, 0xfbf6ee, 0xddd4dc]; const gold = new Bake();
  for (let i = 0; i < nB; i++) { const a = (i + 0.5) * da; if (a < a0 || (a > a1 && !whole) || (gap && a > gap[0] && a < gap[1])) continue; const edge = !whole && min(a - a0, a1 - a, gap ? min(abs(a - gap[0]), abs(a - gap[1])) : 9) < da * 1.2 && a > 0.3 && a < PI - 0.3, j = edge ? 0.12 : 0.012;
    const m = mtx((r() - 0.5) * j, (r() - 0.5) * j, (r() - 0.5) * j * 0.8, 0, (r() - 0.5) * j, a - PI / 2 + (r() - 0.5) * j * 0.6), t = tones[floor(r() * 4)];
    const tint = whole ? null : (c, v) => { c.lerp(wet, 0.6 * (1 - sst(0.03, 0.4, v.y + 0.08 * sin(v.x * 9 + v.z * 7)))); };
    B.add(wedge(R - w / 2, R + w / 2, da, D, 0.028), t, m, tint); B.add(wedge(R + w * 0.34, R + w * 0.62, da, D + 0.14, 0.022), tones[(i + 1) % 4], m, tint); B.add(wedge(R - w * 0.6, R - w * 0.4, da, D + 0.08, 0.02), t, m, tint);
    for (const s of [-1, 1]) gold.add(wedge(R - 0.022, R + 0.022, da * 0.96, 0.03, 0.006), 0xffffff, m.clone().multiply(mtx(0, 0, s * (D / 2 + 0.004)))); }
  // its feet: a low plinth in the water
  if (!whole) for (const s of [0, PI]) if (s >= a0 && s <= a1 + 0.01) { const X = cos(s) * R; B.add(new THREE.CylinderGeometry(w * 1.25, w * 1.5, 0.22, 8, 1).rotateY(PI / 8), 0xe4dbe0, mtx(X, 0.05, 0, 0, 0, 0, 1, 1, D / w * 0.72), (c, v) => c.lerp(wet, 0.6 * (1 - sst(0.03, 0.2, v.y)))); }
  g.add(M(B.geo(), MATS.stone(), !whole)); { const q = M(gold.geo(), whole ? MATS.gold().clone() : MATS.gold(), false); g.userData.gold = q.material; g.add(q); }
  // blossom that has climbed one side of it
  if (vine && ctx && ctx.spray && R > 1.6) { const V0 = new Bake(), n = floor(R * 5 * vine), s0 = r() < 0.5 ? 0.12 : PI - 0.12, dirn = s0 < 1 ? 1 : -1; for (let i = 0; i < n; i++) { const a = s0 + dirn * i / n * 1.35 * vine * 1.4; if (a < a0 || a > a1 || (gap && a > gap[0] && a < gap[1])) continue; const q = (0.24 - 0.12 * i / n) * (0.8 + r() * 0.5); V0.add(keep('vb', () => new THREE.SphereGeometry(1, 7, 5)), 0xffffff, mtx(cos(a) * (R + w * 0.45), sin(a) * (R + w * 0.45), (r() - 0.5) * D, 0, r() * 6, 0, q * 1.3, q * 0.8, q * 1.2)); }
    if (V0.p.length) { const vg = V0.geo(), lf = ctx.leaf([0x4f8f4c, 0x6fae58, 0x88c468], 'broad'); { const q = M(vg, lf); q.userData.dbl = 0x6aa850; g.add(q); } const S1 = M(ctx.spray.geo(vg, n * 9, 0.3), ctx.spray.mat('leaf', [0x5a9a4c, 0x7ab860, 0x9ad074]), false), S2 = M(ctx.spray.geo(vg.clone(), n * 5, 0.26), ctx.spray.mat('bloom', [0xffffff, 0xfff0f6, 0xffd4e4]), false); S1.userData.nodbl = S2.userData.nodbl = true; g.add(S1, S2); } }
  return g;
}
// a small tree in blossom: the game's own cherry (plants.js), its outline broken by sprays
let BLM = null;
function blossomTree(k0, H, ctx) {
  const g = new THREE.Group(), T = PL.broadTreeGeo(k0, { H: 5.6, spread: 3.3, style: 'weep', lean: 0.3 }), k = H * 1.3 / 5.6;
  if (!BLM) BLM = PL.leafMat(PL.leafTex([0xf7c9da, 0xf0b0c8, 0xfbe0ea, 0xffeef4, 0xf4a6c0], 'blossom', 1));
  const wd = M(T.wood, PL.barkMat(0x4e3a34)), lv = PL.lightShade(M(T.leaves, BLM)); wd.userData.dbl = 0x6a4a40; lv.userData.dbl = 0xf6b4cc; g.add(wd, lv);
  if (ctx && ctx.spray) { const s = M(ctx.spray.geo(T.leaves, ctx.low ? 260 : 620, 0.62), ctx.spray.mat('bloom', [0xffffff, 0xffeaf2, 0xffcfe0]), false); s.userData.nodbl = true; g.add(s); }
  g.scale.setScalar(k); return g;
}
// by a corner: a stone at the water with a clump of iris, and one white lily that opens on the tap
export function makeReedTuft(r) {
  const S = 0.5 + r() * 0.2, k = floor(r() * 4), g = new THREE.Group(), q = rnd(floor(r() * 999)), B = new Bake(), wet = C(0x4a4462);
  for (let i = 0; i < 4; i++) { const a = i * 1.9 + q(), s = S * (i ? 0.26 + q() * 0.16 : 0.52), d = i ? S * 0.55 : 0; B.add(crackGeo(30 + i, 12), 0xb8adc4, mtx(cos(a) * d, s * 0.22, sin(a) * d, (q() - 0.5) * 0.4, q() * 6, (q() - 0.5) * 0.4, s * 1.2, s * 0.75, s), (c, v) => c.lerp(wet, 0.75 * (1 - sst(0.02, 0.12, v.y)))); }
  g.add(M(B.geo(), MATS.rock()));
  const rd = M(reedGeo(k), MATS.leaf()); rd.position.set(-S * 0.3, 0.06, -S * 0.25); rd.rotation.y = r() * 6; rd.scale.setScalar(0.8 + r() * 0.2); g.add(rd); double(g);
  for (const [x, z, s] of [[S * 0.75, S * 0.35, 0.3], [S * 0.2, S * 0.85, 0.22], [S * 1.0, -S * 0.25, 0.18]]) { const p = M(padGeo, MATS.leafStill || (MATS.leafStill = std({ side: THREE.DoubleSide, roughness: 0.55 })), false); p.position.set(x, 0.012, z); p.rotation.y = r() * 6; p.scale.setScalar(s); g.add(p); }
  const fl = new THREE.Group(), pm = MATS.lily || (MATS.lily = std({ side: THREE.DoubleSide, roughness: 0.55, emissive: 0xffe8f0, emissiveIntensity: 0.12 })), petals = [];
  for (const [n, o, s, c] of [[8, 1.35, 0.2, 0], [6, 1.0, 0.165, 0.3]]) for (let i = 0; i < n; i++) { const e = new THREE.Group(), p = M(petalGeo, pm, false); p.scale.setScalar(s); e.rotation.y = i / n * TAU + c; p.rotation.x = -1.42; p.userData.o = o; e.add(p); fl.add(e); petals.push(p); }
  const eye = M(new THREE.SphereGeometry(0.034, 8, 6), keep('eye', () => new THREE.MeshStandardMaterial({ color: 0xffc94a, roughness: 0.6 })), false); eye.position.y = 0.03; fl.add(eye);
  fl.position.set(S * 0.72, 0.035, S * 0.36); g.add(fl);
  const st = held({ open: 0, t0: -1 });
  return { g, w: S * 2.3, d: S * 2.2, h: 1.2, kind: 'reed',
    react() { st.t0 = 0; },
    update(dt) { if (st.t0 < 0 || st.open >= 1) return; st.t0 += dt; st.open = min(1, st.t0 / 0.6); const k = 1 - Math.pow(1 - st.open, 3); for (const p of petals) p.rotation.x = -1.42 + p.userData.o * k * 0.92; fl.scale.setScalar(1 + 0.25 * k); } };
}

// the water: it shows the sky. Reflection of the view ray in a nearly flat surface: horizon colour low, zenith high,
// clouds drifting in it, the sun's glitter; rings round the line's head; far off it meets the sky without a seam.
export function mirrorMat() {
  return new THREE.ShaderMaterial({ fog: false, clipping: true, depthWrite: false,   // (no depth: what lies under the surface is the doubles)
    uniforms: { uTop: { value: new THREE.Color(0x4a8ce6) }, uHor: { value: new THREE.Color(0xffe2ea) }, uSun: { value: new THREE.Vector3(-0.45, 0.5, -0.74).normalize() }, uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uK: { value: 1 }, uCl: { value: 1 }, uGone: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 uTop, uHor, uSun, uHead; uniform vec4 uTap; uniform float uT, uK, uCl, uGone; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n1(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main() {
        #include <clipping_planes_fragment>
        if (uGone > 0.0 && h1(gl_FragCoord.xy) < uGone) discard;      // the water beyond the front thins out into the sky of stars (2026-12-22: it stood there as a dark band)
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition);
        vec2 dh = vW.xz - uHead.xz; float d = length(dh);
        float ring = sin(d * 2.4 - uT * 3.2) * exp(-d * 0.22) * smoothstep(0.3, 1.2, d);            // rings going out from the line
        vec2 nrm = (d > 0.001 ? dh / d : vec2(0.0)) * ring * 0.05;
        nrm += (vec2(n1(vW.xz * 0.35 + uT * 0.12), n1(vW.zx * 0.35 - uT * 0.1)) - 0.5) * 0.012;       // the faintest breath of wind
        vec2 dt2 = vW.xz - uTap.xy; float td = length(dt2), ta = uT - uTap.z;                         // a tap: one bright ring opening from the corner
        float tr = exp(-(td - ta * 6.0) * (td - ta * 6.0) * 1.2) * exp(-ta * 1.3) * step(0.0, ta);
        nrm += (td > 0.001 ? dt2 / td : vec2(0.0)) * tr * 0.12;
        vec3 R = reflect(V, normalize(vec3(nrm.x, 1.0, nrm.y)));
        float e = max(R.y, 0.0);
        vec3 sky = mix(uHor, uTop, pow(smoothstep(0.0, 0.7, e), 0.55));
        vec2 q = R.xz / (e + 0.3) * 1.25 + vW.xz * 0.006 + vec2(uT * 0.008, uT * 0.003);
        float c = fb(q + 0.6 * vec2(fb(q * 0.6 + 3.0), fb(q * 0.6 - 2.0)));
        float cl = smoothstep(0.46, 0.6, c) * smoothstep(0.03, 0.3, e);
        vec3 cloudC = mix(vec3(1.0, 0.93, 0.95), vec3(1.0), smoothstep(0.55, 0.8, c));               // rose in their shade, white in their tops
        sky = mix(sky, cloudC, cl * 0.9 * uCl);
        float sd = max(dot(R, normalize(uSun)), 0.0);
        vec3 col = sky + vec3(1.0, 0.95, 0.86) * (pow(max(sd, 0.0), 220.0) * 1.6 + pow(max(sd, 0.0), 14.0) * 0.22) * uCl;
        float down = max(-V.y, 0.0);                                                                // looking straight down, a little of the water's own depth
        col = mix(col, col * vec3(0.8, 0.9, 0.97) + vec3(0.0, 0.02, 0.05), 0.3 * down * down);
        col += vec3(1.0) * (ring * 0.035 + tr * 0.22);
        col = mix(col, uHor, smoothstep(140.0, 460.0, dist));
        gl_FragColor = vec4(col * uK, 1.0);
        #include <colorspace_fragment>
      }` });
}

// ------------------------------------------------------------------ the gate of stars
// what is seen through it: the deep sky of the flight that follows, by the direction of the eye, so that it lies far beyond
const gateMat = (dn) => new THREE.ShaderMaterial({ fog: false, clipping: true, transparent: true, side: THREE.DoubleSide, uniforms: { uT: DBL.uT, uDn: { value: dn }, uR: { value: 1 } },
  vertexShader: `#include <clipping_planes_pars_vertex>
    varying vec3 vW; varying vec2 vL; void main() { vL = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
    }`,
  fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform float uT, uDn, uR; varying vec3 vW; varying vec2 vL;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n1(p); p = p * 2.07 + 11.3; a *= 0.5; } return s; }
    void main() {
      #include <clipping_planes_fragment>
      vec3 V = normalize(vW - cameraPosition); if (uDn > 0.5) V.y = -V.y; vec2 q = vL / uR; float rr = length(q);
      vec2 s = vec2(atan(V.x, V.z) * 2.2, V.y * 2.4) + q * 0.35;
      vec3 c = mix(vec3(0.05, 0.03, 0.17), vec3(0.012, 0.01, 0.06), clamp(q.y * 1.1, 0.0, 1.0)); float n = fb(s * 1.7 + uT * 0.01), m = fb(s * 3.1 + 9.0);
      c += vec3(0.42, 0.14, 0.62) * smoothstep(0.38, 0.8, n) * (0.4 + m) + vec3(0.9, 0.32, 0.46) * smoothstep(0.55, 0.85, m) * 0.35;
      for (int k = 0; k < 3; k++) { float z = 9.0 + float(k) * 11.0; vec2 p = s * z, i = floor(p), f = fract(p) - 0.5; float h = h1(i + float(k) * 17.0); vec2 o = (vec2(h1(i + 3.1), h1(i + 7.7)) - 0.5) * 0.6; float d = length(f - o);
        c += vec3(1.0, 0.94, 0.9) * exp(-d * d * (260.0 - 60.0 * float(k))) * step(0.62, h) * (0.6 + 0.4 * sin(uT * (1.0 + h * 2.0) + h * 40.0)) * 1.6; }
      c += vec3(1.0, 0.72, 0.56) * (exp(-(1.0 - min(rr, 1.0)) * 16.0) * 0.55);                              // its rim holds the light
      float a = 1.0; if (uDn > 0.5) { a = 0.78; c = mix(c, vec3(0.36, 0.44, 0.78), 0.22); }
      gl_FragColor = vec4(clamp(c, 0.0, 3.0), a);
      #include <colorspace_fragment>
    }` });
function starGate(R, ctx) {
  const g = new THREE.Group(); const a = arch(5, R, { w: 1.25, D: 1.5, ctx, vine: 0.42 }); double(a); g.add(a);
  const disc = (dn) => { const q = new THREE.Mesh(new THREE.CircleGeometry(R - 0.55, 64, 0, PI), gateMat(dn)); q.material.uniforms.uR.value = R - 0.55; if (dn) q.scale.y = -1; q.renderOrder = dn ? 0.5 : 2; return q; };
  g.add(disc(0), disc(1)); return g;
}

// ctx: { world, r, Y, add, mids, PX, PZ, F, cumulusTex, clear, ISLE, STARS, distToPath, P, low, spray, leaf }
export function isleBuild(ctx) {
  const { r, Y, add, mids, PX, PZ, F, cumulusTex, clear, ISLE, STARS, world, distToPath, P, low } = ctx, zn = 'isle';
  const c = world.posAt((ISLE + STARS) / 2);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), mirrorMat()); sea.position.set(c.x, Y - 0.012, c.z); sea.frustumCulled = false; sea.receiveShadow = false; sea.renderOrder = -3;
  add(zn, sea, ISLE, 6, false); F.mirror = sea; DBL.uY.value = Y - 0.012;
  const all = mids(ISLE + 0.2, STARS + 0.2); if (!all.length) return;
  const at = (b) => all.reduce((a, m) => Math.abs(m.beat - b) < Math.abs(a.beat - b) ? m : a), fx = PZ, fz = -PX;   // fx, fz: along the way
  const taken = [], inst = { tuft: [[], [], []], wild: [[], [], []], reed: [[], [], [], []], pad: [], lily: [[], []] }, d3 = new THREE.Object3D(), MW = (x, y, z, ry, s, sy = s) => { d3.position.set(x, y, z); d3.rotation.set(0, ry, 0); d3.scale.set(s, sy, s); d3.updateMatrix(); return d3.matrix.clone(); };
  // the nearest free place beside the way at beat b, side sd, from lat out
  const place = (b, sd, lat, rad, H, need = 2.2) => { const m = at(b); for (let k = 0; k < 14; k++) { const L = lat + k * 0.9, x = m.x + PX * sd * L, z = m.z + PZ * sd * L; if (distToPath(P, x, z) < rad + need || taken.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad + 0.4) || !clear(x, z, rad, H, m.beat, H > 3 ? 1.4 : 0)) continue; taken.push([x, z, rad]); return [x, z, m.beat]; } return null; };
  const fwd = Math.atan2(fx, fz);
  const isletAt = (b, sd, lat, R, H, tiers, tree = 0, ar = 0) => { const p = place(b, sd, lat, R, tree ? tree * 1.25 + H : H + 0.8); if (!p) return; const [x, z, mb] = p, I = islet(1 + floor(r() * 6), R, H, tiers), g = new THREE.Group(), ry = r() * TAU; g.add(M(I.turf, MATS.turf()), M(I.rock, MATS.rock()));
    const cr = cos(ry), sr = sin(ry), wd = (lx, lz) => [x + lx * cr + lz * sr, z - lx * sr + lz * cr];
    if (tree) { const t = blossomTree(40 + floor(r() * 5), tree, ctx); t.position.set(I.crown[0], I.top(I.crown[0], I.crown[1]) - 0.08, I.crown[1]); t.rotation.y = r() * TAU; g.add(t); }
    if (ar) { const q = arch(20 + floor(r() * 40), ar, { ctx, a0: 0, a1: PI * (0.55 + r() * 0.2), D: 0.5, w: 0.3 }); q.position.set(I.crown[0] - ar * 0.3, I.H - 0.25, I.crown[1]); q.rotation.y = fwd - ry + 0.4; g.add(q); }
    g.position.set(x, Y, z); g.rotation.y = ry; double(g); add(zn, g, mb, 5, true);
    // turf grass and flowers in patches, and water plants round one side
    for (let i = 0, n = Math.round((low ? 30 : 80) * R * R); i < n; i++) { const a = r() * TAU, q = sqrt(r()) * R * 1.05, lx = cos(a) * q, lz = sin(a) * q, y = I.top(lx, lz); if (y < 0) continue; const [X, Z] = wd(lx, lz), pt = sin(lx * 2.1 + x) * sin(lz * 2.4 + z); (pt > 0.35 && r() < 0.4 ? inst.wild[floor(r() * 3)] : inst.tuft[floor(r() * 3)]).push(MW(X, Y + y, Z, r() * TAU, 0.9 + r() * 0.8)); }
    const a0 = r() * TAU; for (let i = 0, n = 3 + floor(R * 2.4); i < n; i++) { const a = a0 + (r() - 0.5) * 1.5, q = R * (1.12 + r() * 0.32), [X, Z] = wd(cos(a) * q, sin(a) * q); if (distToPath(P, X, Z) > 1.6) inst.reed[floor(r() * 4)].push(MW(X, Y - 0.05, Z, r() * TAU, 0.75 + r() * 0.55)); }
    lilies(x, z, R * 1.25, 5 + floor(r() * 6)); return g; };
  const lilies = (x, z, R0, n, sp = 2.2) => { const a0 = r() * TAU, put = []; for (let i = 0, t = 0; i < n && t < n * 6; t++) { const a = a0 + (r() - 0.5) * (R0 ? 1.6 : 6.3), q = R0 + sqrt(r()) * sp, X = x + cos(a) * q, Z = z + sin(a) * q, s = 0.16 + r() * r() * 0.3; if (distToPath(P, X, Z) < 1.5 || put.some(o => Math.hypot(o[0] - X, o[1] - Z) < (o[2] + s) * 0.9)) continue; put.push([X, Z, s]); i++; inst.pad.push(MW(X, Y + 0.008 + r() * 0.01, Z, r() * TAU, s)); if (r() < 0.26) inst.lily[r() < 0.5 ? 0 : 1].push(MW(X + s * 0.5, Y + 0.02, Z + s * 0.3, r() * TAU, 0.17 + r() * 0.08)); } };
  const archAt = (b, sd, lat, R, turn, o = {}) => { const p = place(b, sd, lat, R * 0.8, R + 0.4, 2.0); if (!p) return; const g = arch(floor(r() * 900), R, { ctx, ...o }); g.position.set(p[0], Y, p[1]); g.rotation.y = fwd + PI / 2 + turn; double(g); g.rotation.z = 0; add(zn, g, p[2], 5, true); lilies(p[0], p[1], 0, 5, 1.6); };
  // the way through it, place by place: near things and far, never a row
  isletAt(439.2, -1, 7.5, 2.7, 0.85, 2, 3.6); archAt(439.9, 1, 6, 2.6, 0.5, { gap: [1.35, 1.75] }); isletAt(440.8, -1, 4.5, 0.8, 0.3, 1);
  archAt(442.2, -1, 8, 3.6, -0.35); isletAt(442.6, 1, 7, 1.7, 0.6, 2); isletAt(443.8, 1, 13, 3.4, 1.2, 3, 4.2); isletAt(444.2, -1, 13, 2.4, 0.9, 2, 3.4);
  lilies(at(445.6).x + PX * 5.5, at(445.6).z + PZ * 5.5, 0, low ? 18 : 34, 3.4); archAt(446.4, 1, 9, 2.2, 0.8, { a1: 2.2 }); isletAt(446.8, -1, 6, 1.9, 0.7, 2, 0, 1.3);
  isletAt(448.6, 1, 7.5, 2.9, 1.0, 3, 3.8); archAt(449.2, -1, 7, 3.0, 0.25); lilies(at(449.6).x - PX * 5, at(449.6).z - PZ * 5, 0, low ? 12 : 24, 3); archAt(450.2, -1, 13, 4.2, -0.2, { gap: [1.7, 2.3] });
  isletAt(451.2, 1, 5, 1.1, 0.4, 1); isletAt(451.8, -1, 8.5, 3.0, 1.1, 2, 4.0); archAt(452.8, 1, 8, 3.2, -0.3); isletAt(453.8, -1, 6, 1.4, 0.55, 2); archAt(454.6, -1, 10, 3.8, 0.3); isletAt(454.8, 1, 9, 2.4, 0.9, 2, 3.4); lilies(at(454.2).x + PX * 4.5, at(454.2).z + PZ * 4.5, 0, low ? 10 : 20, 2.6);
  // the gate, across the way where the stars begin
  { const m = world.posAt(STARS + 1.1), g = starGate(low ? 12 : 13, ctx); g.position.set(m.x, Y, m.z); g.rotation.y = fwd; add(zn, g, ISLE, 6, false); F.gate = g; }
  const flat = (geo, L, mt, sh = false) => { if (!L.length) return; const im = new THREE.InstancedMesh(geo, mt, L.length); L.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = sh; im.receiveShadow = true; add(zn, im, ISLE, 6, false); };
  inst.tuft.forEach((L, k) => flat(tuftGeo(k), L, MATS.leaf())); inst.wild.forEach((L, k) => flat(wildGeo(k), L, MATS.leaf())); inst.reed.forEach((L, k) => flat(reedGeo(k), L, MATS.leaf(), true)); flat(padGeo, inst.pad, MATS.leafStill || (MATS.leafStill = std({ side: THREE.DoubleSide, roughness: 0.55 }))); inst.lily.forEach((L, k) => flat(lilyGeo(k), L, MATS.lily || (MATS.lily = std({ side: THREE.DoubleSide, roughness: 0.55, emissive: 0xffe8f0, emissiveIntensity: 0.12 }))));
  // petals afloat in loose drifts beside the way
  { const N = 520, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2).scale(1, 1, 0.62), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }), N), d = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
    for (let k = 0; k < 34; k++) { const m = all[Math.floor(r() * all.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.6 + r() * 9, cx = m.x + PX * sd * lat, cz = m.z + PZ * sd * lat, dir = r() * 3.14, L = 2 + r() * 4;
      for (let i = 0; i < 16 && n < N; i++) { const u = (r() - 0.5) * 2 * L, v = (r() - 0.5) * 1.2; d.position.set(cx + Math.cos(dir) * u - Math.sin(dir) * v, Y + 0.004 + r() * 0.004, cz + Math.sin(dir) * u + Math.cos(dir) * v); d.rotation.y = r() * 6.28; d.scale.setScalar(0.05 + r() * 0.05); d.updateMatrix(); pm.setMatrixAt(n, d.matrix); pm.setColorAt(n++, col.setHex(BLOSSOM[Math.floor(r() * 3)])); } }
    pm.count = n; pm.frustumCulled = false; pm.castShadow = false; add(zn, pm, ISLE, 6, false); }
  // white birds low over the water: a loose flight of them crosses ahead of the line twice
  // (modelled: a white bird with a long neck and bill, a fanned tail, long wings that bend at the wrist and end in dark feathers)
  { const NB = 11, pos = [], nor = [], cen = [], ph = [], aw = [], ak = [];
    const put = (ge, c, p0, kind, wf) => { const g2 = ge.index ? ge.toNonIndexed() : ge; g2.computeVertexNormals(); const P = g2.attributes.position, N = g2.attributes.normal;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); cen.push(...c); ph.push(p0); aw.push(wf ? wf(P.getX(i), P.getY(i), P.getZ(i)) : 0); ak.push(typeof kind === 'function' ? kind(P.getX(i), P.getY(i), P.getZ(i)) : kind); } };
    const ell = (sx, sy, sz, x, y, z, ws = 8, hs = 6) => new THREE.SphereGeometry(1, ws, hs).scale(sx, sy, sz).translate(x, y, z);
    const flat = (pts) => { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); return g2; };
    for (let i = 0; i < NB; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, c = [-row * 1.5 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.5, sd * row * 1.1 + (r() - 0.5) * 0.5], p0 = r() * 6.28, S = 0.85 + r() * 0.3;
      put(ell(0.25, 0.075, 0.08, 0, 0, 0, 10, 6), c, p0, 0);                                            // body
      put(new THREE.CylinderGeometry(0.022, 0.04, 0.24, 6).rotateZ(-Math.PI / 2 + 0.22).translate(0.31, 0.03, 0), c, p0, 0);   // neck, held out ahead
      put(ell(0.05, 0.04, 0.04, 0.44, 0.058, 0, 8, 5), c, p0, 0);                                       // head
      put(new THREE.ConeGeometry(0.016, 0.13, 5).rotateZ(-Math.PI / 2).translate(0.545, 0.05, 0), c, p0, 2);   // bill
      put(flat([[-0.2, 0.01, 0.05], [-0.2, 0.01, -0.05], [-0.46, 0.0, 0.11], [-0.2, 0.01, -0.05], [-0.46, 0.0, -0.11], [-0.46, 0.0, 0.11], [-0.46, 0, 0.11], [-0.46, 0, -0.11], [-0.5, 0, 0]]), c, p0, 0);   // tail fan
      for (const w of [1, -1]) {                                                                       // a wing: seven stations out along the span; fore edge swept, hind edge with feather steps
        const L = 0.86 * S, st = []; for (let k = 0; k <= 7; k++) { const t = k / 7, chord = 0.2 * (1 - 0.75 * t * t) + 0.02, sweep = -0.16 * t * t + 0.05 * Math.sin(t * 3.14); st.push([0.07 + sweep, t * L, chord, t]); }
        const tris = [], T = [];
        for (let k = 0; k < 7; k++) { const a = st[k], b = st[k + 1], notch = k % 2 ? 0.02 : 0;
          const A0 = [a[0], 0.015 * (1 - a[3]), a[1] * w], A1 = [a[0] - a[2], 0, a[1] * w], B0 = [b[0], 0.015 * (1 - b[3]), b[1] * w], B1 = [b[0] - b[2] - notch, 0, b[1] * w];
          const q = w > 0 ? [A0, B0, A1, B0, B1, A1] : [A0, A1, B0, B0, A1, B1]; tris.push(...q); T.push(a[3], b[3], a[3], b[3], b[3], a[3]); if (w < 0) { T.splice(-6, 6, a[3], a[3], b[3], b[3], a[3], b[3]); } }
        const wg = flat(tris); wg.computeVertexNormals(); const P = wg.attributes.position, N = wg.attributes.normal;
        for (let k = 0; k < P.count; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), Math.abs(N.getY(k)), N.getZ(k)); cen.push(...c); ph.push(p0); aw.push(T[k] * w); ak.push(T[k] > 0.8 ? 1 : 0); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ph, 1));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(aw, 1)); g.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 1));
    const bm = (ref) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: !!ref, depthWrite: !ref, uniforms: { uT: { value: 0 }, uRef: { value: ref ? 1 : 0 } },
      vertexShader: `attribute vec3 aC; attribute float aP, aW, aK; uniform float uT, uRef; varying float vS, vK;
        void main() { vec3 p = position; float ph = uT * 5.2 + aP, s = abs(aW), f = sin(ph), f2 = sin(ph - 0.9), wrist = max(s - 0.45, 0.0);
          float lift = s * (0.42 * f + 0.1) + wrist * (0.55 * f2 - 0.12);                          // the arm beats, the hand follows late
          p.y += lift * 0.86; p.z *= 1.0 - s * (0.1 + 0.1 * f * f) - wrist * 0.12 * (1.0 - f2);
          p.y -= (1.0 - step(0.001, s)) * 0.03 * f;                                                 // the body rides against the wings
          vec3 n = normalize(normal + vec3(0.0, 0.0, -sign(aW) * lift * 1.2)); vS = 0.62 + 0.38 * clamp(dot(n, normalize(vec3(-0.35, 0.8, -0.3))), 0.0, 1.0); vK = aK;
          p.y *= 1.0 - uRef; p += aC * vec3(1.0, 1.0 - uRef, 1.0); p.y += sin(uT * 1.3 + aP) * 0.12 * (1.0 - uRef);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uRef; varying float vS, vK; void main() { vec3 c = mix(vec3(0.6, 0.68, 0.84), vec3(1.0, 0.99, 0.97), vS);
          c = mix(c, vec3(0.2, 0.2, 0.27) * (0.7 + 0.5 * vS), smoothstep(0.5, 1.0, vK) * (1.0 - step(1.5, vK))); c = mix(c, vec3(0.95, 0.62, 0.25), step(1.5, vK));
          gl_FragColor = uRef > 0.5 ? vec4(0.16, 0.26, 0.42, 0.28) : vec4(c, 1.0); }` });
    F.birds = [];
    for (const [b0, sd] of [[443.2, 1], [450.6, -1]]) { const m = world.posAt(b0 + 2.2), o = new THREE.Mesh(g, bm(false)), sh = new THREE.Mesh(g, bm(true)); o.frustumCulled = sh.frustumCulled = false; o.scale.setScalar(1.15); sh.scale.setScalar(1.15); add(zn, o, ISLE, 6, false); add(zn, sh, ISLE, 6, false);
      F.birds.push({ o, sh, b0, x: m.x, z: m.z, ax: PX * sd, az: PZ * sd }); } }
  // clouds standing low along the horizon all round, far off (the water shows its own)
  const ct = cumulusTex(); F.isleClouds = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.28 + r() * 0.3, R = 260 + r() * 140, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: 0xfff2f4, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    const W = 90 + r() * 110; s.scale.set(W, W * (0.45 + r() * 0.2), 1); s.position.set(c.x + Math.cos(a) * R, Y + W * 0.2 + r() * 14, c.z + Math.sin(a) * R); add(zn, s, ISLE, 6, false); (F.isleClouds || (F.isleClouds = [])).push(s);
  }
}
export function isleUpdate(F, t, head, skyU, beat, ISLE) {
  if (!F.mirror || !F.mirror.visible) return;
  const u = F.mirror.material.uniforms; u.uT.value = t; DBL.uT.value = t; if (head) DBL.uHead.value.set(head.x, 0, head.z); if (head) u.uHead.value.set(head.x, 0, head.z);
  if (skyU) { u.uTop.value.copy(skyU.uTop.value); u.uHor.value.copy(skyU.uHor.value); }
  for (const B of F.birds || []) { const u = (beat - B.b0) / 5.2, on = u > 0 && u < 1 && F.mirror.visible; B.o.visible = on; if (on) { const d = (u - 0.5) * 64, h = 0.9 + 2.2 * u * u;       // across the way from one side to the other, climbing away at the end
      B.o.position.set(B.x + B.ax * d, F.mirror.position.y + h, B.z + B.az * d); B.o.rotation.y = Math.atan2(-B.az, B.ax); B.o.material.uniforms.uT.value = t;
      B.sh.visible = true; B.sh.position.set(B.o.position.x, F.mirror.position.y + 0.02, B.o.position.z); B.sh.rotation.y = B.o.rotation.y; B.sh.material.uniforms.uT.value = t; } else B.sh.visible = false; }
  const k = Math.min(1, Math.max(0, (beat - ISLE - 0.4) / 2.2)); const go = 1 - sst(456.1, 456.5, beat); u.uCl.value = (0.12 + 0.88 * k * k * (3 - 2 * k)) * go; u.uGone.value = sst(456.3, 456.85, beat); for (const c of F.isleClouds || []) c.material.opacity = 0.9 * go;     // (the night comes over all that is still beyond the front)
  //      // the mist lifts: the clouds and the sun come into the water
}
export function isleTap(F, x, z, t) { if (F.mirror) F.mirror.material.uniforms.uTap.value.set(x, z, t, 0); }
// the sky over it (top, horizon), the mist it opens in, and the light once the mist has lifted
export const ISLE_SKY = [0x4a8ce6, 0xffd2de], ISLE_MIST = 0xe9e2ee;
export const isleSun = (k) => { k.sun = [0xfff3e2, 3.0, -20, -20]; k.hs = 0xe2ecff; k.hg = 0xc8b4d0; k.hi = 1.0; k.bg = 0xe6dcf0; k.cloud = [0xffffff, 0]; k.bloom = 0.6; k.sat = 1.06; k.fog = [70, 300]; };
// (what changes here while the level plays: put back after a fall, rewind.js)
held([DBL]);
