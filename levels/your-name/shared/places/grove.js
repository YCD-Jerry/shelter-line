// Woods on hillsides, by the ten thousand. Every tree is a painted picture that turns to face us, two triangles; ten kinds
// (four planted cedars, five broad crowns, a red pine), each painted from three heights, so that one may look along a slope or
// down on it. A picture holds only how light a leaf is, how much sky it sees and which way it faces (tex/src/trees.py): the sun,
// the shade and the air are worked out here, from the light of the hour.
//
//   const air = country(W, { floor: -74 });                       the light and the air of a landscape, shared by all that stands in it
//   const wood = new Wood(); wood.add(kind, x, y, z, height, colour, { nx, nz, sun, sky });      CEDAR + 0..3, BROAD + 0..4, PINE
//   W.add(wood.group(air), 0, 0);                                 in tiles, each drawn only when it is in the picture (all by one call: engine/woods.js)
//   aired(material, air), inThisAir(object, air)                  whatever else stands in that landscape, in the same air
//
// For whatever stands more than some thirty metres away. Nearer than that use a real tree (models/plants.js, places/canopy.js).
import * as THREE from 'three';
import { LOOK, LOOKCFG } from '../engine/look.js';
import { SKY } from '../engine/skies.js';

export const CEDAR = 0, BROAD = 4, PINE = 9;
// ---------------------------------------------------------------- the pictures
const CELL = 256, WIDE = 2048, TALL = 768, COLS = [0, 128, 256, 384, 512, 768, 1024, 1280, 1536, 1792, 2048];
export const dots = async (n) => { const b = await (await fetch(new URL(`./tex/${n}.webp`, import.meta.url))).blob(), i = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
// Smaller and smaller copies, made cell by cell: no tree runs into its neighbour, and none gets thinner the further off it is
// (each copy keeps as much leaf as the first one has). Colours are weighed by how much leaf there is
function copies(im, solid) {
  const { width: W, height: H } = im, A = im.data, D = new Uint8Array(W * H * 4), out = [], cell = CELL * W / WIDE; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = solid ? 1 : A[s + 3] / 255; for (let k = 0; k < 3; k++) D[d + k] = A[s + k] * a; D[d + 3] = solid ? 255 : A[s + 3]; } out.push({ data: D, width: W, height: H });
  const cols = COLS.map(c => c * W / WIDE), full = []; let P = D, w = W, h = H;
  const share = (Q, w, h, i, r, t) => { const f = w / W, x0 = Math.round(cols[i] * f), x1 = Math.round(cols[i + 1] * f), n = Math.round(cell * f); let s = 0; for (let y = r * n; y < (r + 1) * n; y++) for (let x = x0; x < x1; x++) if (Q[(y * w + x) * 4 + 3] >= t) s++; return s / ((x1 - x0) * n); };
  if (!solid) for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) full.push(share(D, W, H, i, r, 118));
  while (w * CELL / WIDE * (WIDE / W) > 0 && cell * w / W > 4) { const w2 = w >> 1, h2 = h >> 1, Q = new Uint8Array(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let k = 0; k < 4; k++) { const o = (y * 2 * w + x * 2) * 4 + k; Q[(y * w2 + x) * 4 + k] = (P[o] + P[o + 4] + P[o + w * 4] + P[o + w * 4 + 4] + 2) >> 2; }
    if (!solid) for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const want = full[r * 10 + i]; let lo = 8, hi = 118; for (let q = 0; q < 6; q++) { const m = (lo + hi) / 2; share(Q, w2, h2, i, r, m) > want ? lo = m : hi = m; } const g = 118 / ((lo + hi) / 2), f = w2 / W, x0 = Math.round(cols[i] * f), x1 = Math.round(cols[i + 1] * f), n = Math.round(cell * f); if (g > 1.01) for (let y = r * n; y < (r + 1) * n; y++) for (let x = x0; x < x1; x++) { const o = (y * w2 + x) * 4, a = Q[o + 3], b = Math.min(255, a * g); if (a) { for (let k = 0; k < 3; k++) Q[o + k] = Math.min(255, Q[o + k] * b / a); Q[o + 3] = b; } } }
    out.push({ data: Q, width: w2, height: h2 }); P = Q; w = w2; h = h2; }
  const t = new THREE.DataTexture(D, W, H); t.mipmaps = out; t.generateMipmaps = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const grey = () => new THREE.DataTexture(new Uint8Array([128, 180, 128, 255]), 1, 1);
const TREES = typeof window === 'undefined' ? [null, null] : await Promise.all([dots('trees').then(i => copies(i, false)), dots('trees_n').then(i => copies(i, true))]).catch(e => { console.warn('no pictures of trees', e); return [0, 1].map(() => { const t = grey(); t.needsUpdate = true; return t; }); });
// one patch of sprays (tex/src/trees_near.py) for the trees one comes near to: r, g the cedar's, b, a the broad leaves': how light, and which lies uppermost
const SPRAYS = typeof window === 'undefined' ? null : await dots('trees_near').then((i) => { const n = i.height, D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = ((n - 1 - y) * n + x) * 4, a = (y * 2 * n + x) * 4, b = a + n * 4; D[d] = i.data[a]; D[d + 1] = i.data[a + 1]; D[d + 2] = i.data[b]; D[d + 3] = i.data[b + 1]; } const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }).catch(e => { console.warn('no sprays for the near trees', e); const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); t.needsUpdate = true; return t; });

// ---------------------------------------------------------------- light and air
// One air over a whole landscape. It takes nothing from what is near; then the darks go blue first, as they do outdoors, and the
// lights last; it lies thicker in the valleys than on the crests, so that ridge stands before ridge. It never closes: `most` is
// how much of a thing it may take at the very end of the picture
//   clear   metres that stay quite clear       reach   metres after that until two thirds are taken        most   0..1
//   floor   the height of the valley floors    deep    how many metres up from there the thicker air lies      mist    how much thicker it is
//   shade   0..1 how dark the clouds' shadows on the land are
//   turn    radians: the light may come a little more from the side than the sun is drawn, or every slope that faces us lies in shade
const HAZE = /* glsl */`
uniform vec3 hlSun, hlSunC, hlHor, hlMid; uniform vec4 hlAir, hlVal;
vec3 hlFar(vec3 c, vec3 w) {
  vec3 v = w - cameraPosition; float d = length(v), low = exp(-max(w.y - hlVal.x, 0.0) / hlVal.y), t = max(d - hlAir.x, 0.0) / hlAir.y * (0.72 + hlVal.w * low * smoothstep(120.0, 520.0, d));
  vec3 k = hlAir.z * (1.0 - exp(-t * vec3(1.28, 1.0, 0.90)));                 // (the red goes first)
  float s = max(dot(v / d, hlSun), 0.0); vec3 a = mix(hlMid * vec3(0.92, 1.0, 1.08), hlHor, clamp(0.16 + 0.42 * t, 0.0, 1.0)); a += hlSunC * 0.05 * s * s * s;
  return mix(c, a, k);
}`;
export const AIR = HAZE + /* glsl */`
uniform vec3 hlSky, hlLow, uLkShade; uniform float hlT, uLkLift, uLkMoon;
float hlH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float hlN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hlH(i), hlH(i + vec2(1.0, 0.0)), f.x), mix(hlH(i + vec2(0.0, 1.0)), hlH(i + vec2(1.0, 1.0)), f.x), f.y); }
// the shadows of clouds: they belong to the land and drift over it (p: metres on the land)
float hlCloud(vec2 p) { p = p * 0.0072 + vec2(hlT * 0.010, hlT * 0.006) + 40.0; float n = hlN(p) * 0.62 + hlN(p * 2.7 + 7.1) * 0.28 + hlN(p * 6.1 + 3.3) * 0.10; return 1.0 - hlVal.z * smoothstep(0.49, 0.60, n); }`;
export function country(W, { clear = 90, reach = 570, most = 0.83, floor = -74, deep = 26, mist = 0.5, shade = 0.5, turn = 0 } = {}) {
  const u = { hlSun: { value: new THREE.Vector3(0.5, 0.6, 0.6) }, hlSunC: { value: new THREE.Color(1, 1, 1) }, hlSky: { value: new THREE.Color(0.2, 0.25, 0.3) }, hlLow: { value: new THREE.Color(0.1, 0.12, 0.1) }, hlHor: SKY.foot, hlMid: SKY.far, hlZen: SKY.zen, hlAir: { value: new THREE.Vector4(clear, reach, most, 0) }, hlVal: { value: new THREE.Vector4(floor, deep, shade, mist) }, hlT: LOOK.uLkT, uLkShade: LOOK.uLkShade, uLkLift: LOOK.uLkLift, uLkMoon: LOOK.uLkMoon };
  const ct = Math.cos(turn), st = Math.sin(turn); W.before(() => { const s = W.sun, h = W.hemi; const d = u.hlSun.value.copy(s.position).sub(s.target.position).normalize(), x = d.x * ct - d.z * st; d.z = d.x * st + d.z * ct; d.x = x; u.hlSunC.value.copy(s.color).multiplyScalar(s.intensity / Math.PI); u.hlSky.value.copy(h.color).multiplyScalar(h.intensity / Math.PI); u.hlLow.value.copy(h.groundColor).multiplyScalar(h.intensity / Math.PI); });
  return u;
}
// a material of three's own (a ground, a road, a house that somebody else painted) in this air instead of the scene's fog
export function aired(m, air) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey, base = key === THREE.Material.prototype.customProgramCacheKey ? was.toString() : null; m.fog = false;      // (the default key is the hook's own source: taken before the hook changes)
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); Object.assign(s.uniforms, air); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAirW;').replace('#include <project_vertex>', `#include <project_vertex>
    #ifdef USE_INSTANCING
    vAirW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
    #else
    vAirW = (modelMatrix * vec4(transformed, 1.0)).xyz;
    #endif`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAirW;\n' + HAZE).replace('#include <fog_fragment>', 'gl_FragColor.rgb = hlFar(gl_FragColor.rgb, vAirW);'); };
  m.customProgramCacheKey = function () { return (base ?? key.call(this)) + ' aired'; }; return m;
}
// a whole object: each of its materials is copied once for this air
const COPIES = new WeakMap();
export const inThisAir = (o, air) => { let m = COPIES.get(air); if (!m) COPIES.set(air, m = new Map()); const one = (q) => { if (!q.isMeshStandardMaterial) return q; let c = m.get(q); if (!c) { c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = q.customProgramCacheKey; m.set(q, c = aired(c, air)); } return c; }; o.traverse(q => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(one) : one(q.material); }); return o; };

// ---------------------------------------------------------------- the trees
const V = /* glsl */`#include <common>
#include <clipping_planes_pars_vertex>
#ifdef LISTED
attribute uint aI; uniform highp usampler2D tT;      // (one of all the trees there are: engine/woods.js)
vec4 bytes(uint v) { return vec4(uvec4(v, v >> 8, v >> 16, v >> 24) & 255u) / 255.0; }
#else
attribute vec3 aP, aC; attribute vec4 aK, aG;
#endif
varying vec2 vNext; varying vec3 vUv, vR, vF, vW, vC, vZ, vD; varying vec4 vG; varying float vFlip;
${AIR}
void main() {
  #ifdef LISTED
  ivec2 at = ivec2(int(aI & 1023u) * 2, int(aI >> 10)); uvec4 t0 = texelFetch(tT, at, 0), t1 = texelFetch(tT, at + ivec2(1, 0), 0); vec3 aP = uintBitsToFloat(t0.xyz), aC = bytes(t1.y).xyz; vec4 aK = bytes(t0.w), aG = bytes(t1.x);
  #endif
  float kind = floor(aK.x * 255.0 + 0.5), H = aK.y * HIGHEST * (1.0 + 0.40 * smoothstep(260.0, 620.0, distance(cameraPosition, (modelMatrix * vec4(aP, 1.0)).xyz))), flip = aK.z > 0.5 ? -1.0 : 1.0, w = kind < 3.5 ? 0.5 : 1.0;
  vec3 foot = (modelMatrix * vec4(aP, 1.0)).xyz, c = foot + vec3(0.0, H * 0.5, 0.0), z = cameraPosition - c; z /= length(z);
  vec3 r = normalize(vec3(z.z, 0.0, -z.x)), u = cross(z, r); float e = asin(clamp(z.y, -0.999, 0.999)), g = e * 57.2958 + (aK.w - 0.5) * 12.0, row = g < 29.0 ? 0.0 : 1.0, th = (row < 0.5 ? 8.0 : 28.0) * 0.0174533, next = (row < 0.5 ? 28.0 : 52.0) * 0.0174533;
  vec2 q = position.xy; float S = H * 1.10, sway = sin(hlT * 1.3 + dot(foot.xz, vec2(0.21, 0.34))) * 0.006 * H * max(q.y + 0.3, 0.0);
  vec3 p = c + r * (q.x * S * w + sway) + u * (q.y * S + 0.5 * H * (cos(th) - cos(e)));
  float x0 = kind < 3.5 ? kind * 0.0625 : 0.25 + (kind - 4.0) * 0.125; 
  // (it was painted from three heights: between two of them the one picture grows into the other, their feet in the same place. vUv.z: how high in the other one we are, 0.5 is its upper end)
  float up = q.y + 0.5 * (cos(th) - cos(next)) / 1.10; vUv = vec3(x0 + (flip * q.x + 0.5) * w * 0.125, 1.0 - (row + 0.5 - q.y) / 3.0, up); vNext = vec2(1.0 - (row + 1.5 - up) / 3.0, row < 0.5 ? smoothstep(14.0, 22.0, g) : smoothstep(36.0, 44.0, g));
  vD = vec3(vec2(flip * q.x * S * w, q.y * S) / clamp(H * 0.25, 1.6, 7.0) + vec2(aK.w * 7.0, aK.w * 3.0 + H), step(3.5, kind) * step(kind, 8.5));
  vFlip = flip; vR = r; vF = normalize(vec3(z.x, 0.0, z.z)); vW = p; vZ = z; vC = aC * aC;
  vec3 G = vec3(aG.x * 2.0 - 1.0, 0.0, aG.y * 2.0 - 1.0); G.y = sqrt(max(0.05, 1.0 - dot(G, G))); G = mat3(modelMatrix) * G; vG = vec4(dot(G, z), aG.z * hlCloud(aP.xz), aG.w, H);
  vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; vec4 n = projectionMatrix * viewMatrix * vec4(c + z * H * 0.26, 1.0); n = projectionMatrix * vec4(mvPosition.xyz * (n.w / max(-mvPosition.z, 0.01)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w;      // (the whole picture as deep as its crown is: its foot does not cut into the slope, and no tree cuts into the next or into a bank of mist)
  #include <clipping_planes_vertex>
}`;
// (three's own soft edge at a clipping plane divides by zero on a picture that faces us: the plain one is used)
const F = /* glsl */`#undef ALPHA_TO_COVERAGE
#include <common>
#include <clipping_planes_pars_fragment>
uniform sampler2D tA, tN, tD; varying vec2 vNext; varying vec3 vUv, vR, vF, vW, vC, vZ, vD; varying vec4 vG; varying float vFlip;
${AIR}
vec4 seen(sampler2D t, vec4 none) { vec4 a = texture2D(t, vUv.xy); if (vNext.y > 0.0) { vec4 b = texture2D(t, vec2(vUv.x, vNext.x)); a = mix(a, vUv.z < 0.5 ? b : none, vNext.y); } return a; }
// the same as from further off, softer; by: a little to the side
vec4 soft(vec2 by) { vec4 a = textureLod(tA, vUv.xy + by, 2.0); if (vNext.y > 0.0) { vec4 b = textureLod(tA, vec2(vUv.x, vNext.x) + by, 2.0); a = mix(a, vUv.z + by.y * 3.0 < 0.5 ? b : vec4(0.0), vNext.y); } return a; }
void main() {
  #include <clipping_planes_fragment>
  vec4 a = seen(tA, vec4(0.0)); float cover = a.a;
  // drawn larger than it was painted, a tree gets the sprays it is made of: the uppermost reach out over its edge, and each is lighter at its tips than where it lies under the next
  vec2 grain = fwidth(vUv.xy) * vec2(2048.0, 768.0), dx = dFdx(vD.xy), dy = dFdy(vD.xy); float near = 1.0 - smoothstep(0.35, 0.95, max(grain.x, grain.y)), leaf = 0.0, rim = 0.0;
  if (near > 0.0) { vec4 t = textureGrad(tD, vD.xy, dx, dy), s = soft(vec2(0.0)); vec2 d = vD.z > 0.5 ? t.ba : t.rg; float stem = 1.0 - smoothstep(0.06, 0.17, s.r / max(s.a, 0.02)); near *= 1.0 - stem; cover = mix(a.a, s.a + (d.y - 0.5) * 0.75, near); a = mix(a, mix(s, a, smoothstep(0.2, 0.8, a.a)), near); leaf = (d.x - 0.5) * near * 1.35;
    // (against the sun a crown is lit through along its edge on that side: where a step of a metre toward the light leaves it)
    vec2 to = vec2(dot(hlSun, vR) * vFlip, hlSun.y); to *= 1.0 / max(length(to), 0.2) / (vG.w * 1.10); rim = clamp(s.a - soft(to * vec2(0.125, 0.3333)).a, 0.0, 1.0) * near * smoothstep(-0.1, 0.7, -dot(vZ, hlSun)); }
  float al = clamp((cover - 0.46) / max(fwidth(cover), 0.03) + 0.5, 0.0, 1.0); if (al < 0.12) discard; a.rgb /= max(a.a, 0.02);
  vec3 m = seen(tN, vec4(0.5, 0.5, 1.0, 1.0)).rgb * 2.0 - 1.0; vec3 n = normalize(vR * m.x * vFlip + vec3(0.0, m.y, 0.0) + vF * m.z);
  float wood = 1.0 - smoothstep(0.06, 0.17, a.r), tone = a.r + 0.9 * leaf, sky = clamp(a.g * (1.0 + 1.5 * leaf), 0.0, 1.0), thin = a.b, reach = vG.y, nl = dot(n, hlSun);
  // the light falls in shapes, as one would paint it: shade, light, and on the lightest leaves a third tone
  float k = (nl * 0.85 + 0.30) * (0.20 + 1.10 * sky) + 0.55 * (tone - 0.52), k1 = smoothstep(0.20, 0.44, k) * reach, k2 = smoothstep(0.55, 0.88, k) * reach;
  vec3 mid = vC, dark = vC * vec3(0.60, 0.84, 1.10), lite = vC * vec3(1.46, 1.38, 0.82) + vec3(0.016, 0.022, 0.0);
  vec3 amb = (mix(hlLow, hlSky, 0.5 + 0.5 * n.y) + uLkLift * 0.55) * (0.78 + 0.86 * sky) * (0.76 + 0.60 * vG.z) * uLkShade;
  vec3 c = mix(dark, mid, 0.35 + 0.5 * k1) * amb * (0.75 + 0.5 * tone) + mix(mid, lite, k2) * hlSunC * k1 * (0.62 + 0.62 * k2) * (0.80 + 0.40 * tone);
  // against the sun the thin edges of a crown are lit through
  float back = max(dot(-vZ, hlSun), 0.0); c += lite * vec3(1.15, 1.10, 0.5) * hlSunC * back * back * thin * thin * smoothstep(0.30, 0.85, sky) * reach * 0.55;
  c += lite * vec3(1.9, 1.5, 0.7) * hlSunC * rim * smoothstep(0.25, 0.80, sky) * reach * (1.0 + 1.6 * leaf) * 4.0;
  // the sky shines back from every needle and leaf, most in the shade of what stands close by, where no air lies before it
  c += hlMid * (0.5 + 0.5 * n.y) * (0.55 + 0.45 * sky) * (1.0 + 2.6 * leaf) * (1.0 + 2.5 * uLkMoon) * exp(-distance(vW, cameraPosition) / 140.0) * 0.11;
  c = mix(c, vec3(0.16, 0.105, 0.075) * (amb * 1.2 + hlSunC * 0.30 * reach * sky), wood);
  // (by moonlight, and by the comet's, a leaf has hardly a colour of its own: no crown shines yellow green as it does by day)
  float gr = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(gr) * vec3(0.46, 0.98, 0.88) * (0.98 - 0.46 * smoothstep(0.05, 0.42, gr)), 0.84 * uLkMoon);
  gl_FragColor = vec4(hlFar(c, vW), al);
}`;
let QUAD = null;
// (highest: the tallest tree there may be, the same as the Wood's own)
export const woodMat = (air, highest = 16) => { const m = new THREE.ShaderMaterial({ defines: { HIGHEST: highest.toFixed(1) }, vertexShader: V, fragmentShader: F, uniforms: { ...air, tA: { value: TREES[0] }, tN: { value: TREES[1] }, tD: { value: SPRAYS } }, side: THREE.DoubleSide, clipping: true }); m.alphaToCoverage = true; return m; };
const _c = new THREE.Color();
export class Wood {
  constructor(tile = 64, highest = 16) { this.tile = tile; this.highest = highest; this.T = new Map(); this.n = 0; }
  // colour: the middle tone of its leaves; nx, nz: the way the slope leans; sun, sky: 0..1 how much of either reaches this spot
  add(kind, x, y, z, height, colour, { nx = 0, nz = 0, sun = 1, sky = 1, turn = 0.3, seed = 0.5 } = {}) {
    const k = Math.floor(x / this.tile) + ',' + Math.floor(z / this.tile); let t = this.T.get(k); if (!t) this.T.set(k, t = { p: [], k: [], g: [], c: [], h: 0 }); const b = (v) => Math.max(0, Math.min(255, Math.round(v * 255))), c = colour.isColor ? colour : _c.set(colour);
    t.p.push(x, y, z); t.k.push(kind, b(height / this.highest), b(turn), b(seed)); t.g.push(b(nx * 0.5 + 0.5), b(nz * 0.5 + 0.5), b(sun), b(sky)); t.c.push(b(Math.sqrt(c.r)), b(Math.sqrt(c.g)), b(Math.sqrt(c.b)), 255); t.h = Math.max(t.h, height); this.n++;
  }
  // (the further off a tile, the fewer of its trees are drawn, and those a little larger: half as many at six hundred metres. One
  // by one, in no order, where each is a few points high: nothing is seen of it)
  group(air, { name = 'wood', mat = woodMat(air, this.highest), thin = LOOKCFG.phone ? 0.75 : 1 } = {}) {
    const G = new THREE.Group(), at = new THREE.Vector3(); G.name = name; QUAD ||= new THREE.PlaneGeometry(1, 1);
    for (const t of this.T.values()) { const g = new THREE.InstancedBufferGeometry(), n = t.p.length / 3; { let q = 7; for (let i = n - 1; i > 0; i--) { q = (q * 16807) % 2147483647; const j = q % (i + 1); for (const [A, s] of [[t.p, 3], [t.k, 4], [t.g, 4], [t.c, 4]]) for (let a = 0; a < s; a++) { const x = A[i * s + a]; A[i * s + a] = A[j * s + a]; A[j * s + a] = x; } } } g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.instanceCount = n;
      for (const [k, A, s] of [['aP', new Float32Array(t.p), 3], ['aK', new Uint8Array(t.k), 4], ['aG', new Uint8Array(t.g), 4], ['aC', new Uint8Array(t.c), 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(A, s, s === 4));
      const b = new THREE.Box3().setFromArray(t.p); b.min.y -= 1; b.max.y += t.h; b.expandByScalar(t.h * 0.6); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.userData.tile = { thin }; const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = o.receiveShadow = false; G.add(o);      // (tile: in a level the tiles are drawn together, engine/woods.js)
      o.onBeforeRender = (r, s, cam) => { const d = at.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position), f = Math.min(1, Math.max(0, (d - 260) / 360)); g.instanceCount = Math.ceil(n * thin * (cam.userData.thin ?? 1) * (1 - 0.5 * f * f * (3 - 2 * f))); }; }      // (cam.userData.thin: a camera may ask for fewer trees, the mirror of a lake does)
    return G;
  }
}
