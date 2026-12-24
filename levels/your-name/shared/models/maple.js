// Japanese maples in autumn, as one meets them on a mountain path: near ones with every leaf to be seen, one for the middle distance, and
// the leaves on the ground and in the air.
//
// A maple forks low; its boughs leave the stem at a slant, bend over and lie level, and every one carries a flat plate of leaves, one plate over
// the other with air between. The leaves of a plate are sprays: a strip that lies with its twig, hangs over at the end, and shows the picture of a
// spray that was grown leaf by leaf (places/tex/src/maple.html), with single leaves hanging at the rim. Seen from the side a strip tips toward us a
// little, so that a plate never thins to a line. A leaf is thin: what light falls on its upper side comes out below, warmer and deeper, and that is
// what makes a maple glow from beneath. The pictures hold no light; sun, shade and hue come from the place in the tree and from the hour.
//
//   W.add(maple({ seed: 1 }), x, z, { solid: [0.5, 0.5] })                          one tree
//   maples(W, maple({ seed: 2 }), [[x, y, z, turn, scale], ...], { shadow, hard })    many of one kind
//   seed, height (metres), wide (how far its boughs reach), stems (1..4), bole (0..1: where it forks), lean (0..1) toward +x, hue (0 gold, 0.5 orange, 0.75 scarlet, 1 crimson)
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { LOOK } from '../engine/look.js';
import { pictures, cutout, surface } from '../places/pictures.js';

const { sin, cos, PI, min, max, round, sqrt, hypot, floor, abs, atan2 } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, UP = V3(0, 1, 0);
const rng = (s) => { let a = (s * 2654435761 + 17) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- the pictures
const [SPRAYS, SPRAYS_N, FLOOR, FLOOR_N, BARK, BARK_N, STAND, STAND_N] = await pictures(['maple', 'maple_n', 'maple_floor', 'maple_floor_n', 'bark_maple', 'bark_maple_n', 'maples', 'maples_n']);
// whole trees seen from the side, for those far off (tex/src/stands.html): at: where they stand in the picture (dots); high: how many metres of each it shows
export const STANDS = { w: 1024, h: 256, at: [0, 256, 512, 768, 1024], high: [9.8, 9.8, 9.8, 9.8], of: [1, 3, 4, 6].map(seed => ['maple', { seed, height: 7, rich: 1.1 }]) };
// a cell of a sheet: [left, bottom, wide] in parts of the sheet's width and height, and how many metres it shows
const SPRAY = [[0, 0.5, 0.5, 0.5, 0.52], [0.5, 0.5, 0.5, 0.5, 0.52], [0, 0, 0.5, 0.5, 0.52]], BOUGH = [0.5, 0, 0.5, 0.5, 1.06], HEAP = [0, 0, 0.5, 1, 1.0], ONE = [[0.5, 0.5, 0.25, 0.5, 0.104], [0.75, 0.5, 0.25, 0.5, 0.104], [0.5, 0, 0.25, 0.5, 0.104], [0.75, 0, 0.25, 0.5, 0.104]];
const at = (im, xs, ys) => ({ xs: xs.map(x => x * im.width), ys: ys.map(y => y * im.height) });
const sprays = () => once('maple sprays', () => { const c = (im) => at(im, [0, 0.5, 1], [0, 0.5, 1]); return [cutout(SPRAYS, c(SPRAYS)), cutout(SPRAYS_N, { ...c(SPRAYS_N), solid: true })]; }), ground = () => once('maple floor', () => { const c = (im) => at(im, [0, 0.5, 0.75, 1], [0, 0.5, 1]); return [cutout(FLOOR, c(FLOOR)), cutout(FLOOR_N, { ...c(FLOOR_N), solid: true })]; }), stands = () => once('maple stands', () => { const c = (im) => ({ ...at(im, STANDS.at.map(x => x / STANDS.w), [0, 1]), least: 3 }); return [cutout(STAND, c(STAND)), cutout(STAND_N, { ...c(STAND_N), solid: true })]; });

// ---------------------------------------------------------------- the leaves
const LEAF_V = /* glsl */`
  mat4 mpM = modelMatrix;
  #ifdef USE_INSTANCING
    mpM = modelMatrix * instanceMatrix;
  #endif
  float mpK2 = dot(mpM[0].xyz, mpM[0].xyz), mpK = sqrt(mpK2), mpQ = floor(color.b * 65535.0 + 0.5), mpH = floor(mpQ / 256.0) / 255.0 * mpK, mpR = (mod(mpQ, 256.0) / 255.0 - 0.5) * 3.0;
  vec3 mpP = (mpM * vec4(position, 1.0)).xyz, mpO = (mpM * vec4(aMid, 1.0)).xyz, mpA0 = normalize(mat3(mpM) * aAxis.xyz), mpS = normalize(cross(mpA0, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)), mpU = cross(mpS, mpA0);
  { float c = cos(mpR), s = sin(mpR); vec3 a = mpS * c + mpU * s; mpU = mpU * c - mpS * s; mpS = a; }
  // seen from the side it tips toward us, its upper face or its lower one, so that a plate never thins to a line (each spray goes over from the one to the other at a height of its own)
  vec3 mpT = normalize(mat3(mpM) * normal);
  { vec3 v = normalize(cameraPosition - mpO), a = cross(mpU, v); float l = length(a), t = asin(clamp(dot(v, mpU), -1.0, 1.0)), o = (fract(mpQ * 0.0173) - 0.5) * 0.5, d = uMpTip * (2.0 / (1.0 + exp(-(t - o) * 24.0)) - 1.0) * exp(-t * t * 4.0), c = cos(d), s = sin(d); a = l > 0.001 ? a / l : mpS;
    vec3 p = mpP - mpO; mpP = mpO + p * c + cross(a, p) * s + a * dot(a, p) * (1.0 - c); mpS = mpS * c + cross(a, mpS) * s + a * dot(a, mpS) * (1.0 - c); mpT = mpT * c + cross(a, mpT) * s + a * dot(a, mpT) * (1.0 - c); mpU = normalize(cross(mpS, mpT)); }
  vec2 mpC = fract(uv * uMpGrid) * 2.0 - 1.0; float mpPh = dot(mpP, vec3(0.9, 0.5, 0.7));
  vec3 mpW = mpP + mpS * (mpC.x * mpH);
  mpW += vec3(uMpWind.x, 0.0, uMpWind.y) * (uMpSway * min(1.0, length(position.xz) * 0.5) * (sin(uMpT * 1.3 + mpPh * 0.5) + 0.5 * sin(uMpT * 2.3 + mpPh)) * 0.035) + mpU * (uMpSway * mpC.x * sin(uMpT * 2.9 + mpPh * 3.0) * 0.018);
  vec3 mpLocal = transpose(mat3(mpM)) * (mpW - mpM[3].xyz) / mpK2;
  vMpUv = uv; vMp = vec3(color.r, color.g, 0.0); vMpS = mpS; vMpT = mpT; vMpU = mpU;
  { vec2 q = fract(mpM[3].xz * vec2(0.1731, 0.2917)); vMp.z = (fract(q.x * 7.13 + q.y * 3.71) - 0.5) * uMpOwn; }`;
// a whole tree on one picture that stands up and turns toward us, every other one the other way round
const FLAT_V = /* glsl */`
  mat4 mpM = modelMatrix;
  #ifdef USE_INSTANCING
    mpM = modelMatrix * instanceMatrix;
  #endif
  float mpK2 = dot(mpM[1].xyz, mpM[1].xyz), mpK = sqrt(mpK2); vec3 mpF = cameraPosition - mpM[3].xyz; float mpUp = mpF.y / max(length(mpF), 0.01); mpF = normalize(vec3(mpF.x, 0.0, mpF.z) + vec3(1e-4)); vec2 mpH2 = fract(mpM[3].xz * vec2(0.1731, 0.2917));
  vec3 mpS = vec3(mpF.z, 0.0, -mpF.x) * (fract(mpH2.x * 5.3 + mpH2.y * 7.7) < 0.5 ? -1.0 : 1.0); float mpTilt = 0.55 * clamp(mpUp, 0.0, 1.0); vec3 mpT = normalize(vec3(0.0, 1.0, 0.0) - mpF * mpTilt), mpU = normalize(mpF + vec3(0.0, mpTilt, 0.0));
  vec3 mpW = mpM[3].xyz + (mpS * position.x + mpT * position.y) * mpK, mpLocal = transpose(mat3(mpM)) * (mpW - mpM[3].xyz) / mpK2; vMpUv = uv; vMp = vec3(1.0, 0.5, (fract(mpH2.x * 7.13 + mpH2.y * 3.71) - 0.5) * uMpOwn); vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
// on the ground: where it was laid, drawn a hand's breadth nearer than it is, or the ground's own facets would cut through it
const FLOOR_V = /* glsl */`
  vec3 mpW = (modelMatrix * vec4(position, 1.0)).xyz; mpW += normalize(cameraPosition - mpW) * 0.05; vec3 mpU = normalize(normal), mpT = normalize(aAxis.xyz), mpS = normalize(cross(mpT, mpU)); mpT = cross(mpU, mpS);
  vec3 mpLocal = (inverse(modelMatrix) * vec4(mpW, 1.0)).xyz; vMpUv = uv; vMp = color; vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
// in the air: down slowly, from side to side, turning over and over; gone where the ground is, there again at the top
const FALL_V = /* glsl */`
  vec3 mpO = (modelMatrix * vec4(aMid, 1.0)).xyz; float mpA = fract(aAxis.x * 0.5 + 0.5), mpB = fract(aAxis.y * 0.5 + 0.5), mpC1 = fract(aAxis.z * 0.5 + 0.5), mpH = color.b, mpY = mod(mpO.y - uMpT * (0.42 + 0.30 * mpA), uMpHigh), mpP1 = uMpT * (0.7 + 0.6 * mpB) + mpC1 * 6.28;
  mpO = vec3(mpO.x + sin(mpP1) * (0.35 + 0.3 * mpA) + uMpWind.x * (uMpHigh - mpY) * 0.22, color.r * 200.0 - 100.0 + mpY, mpO.z + cos(mpP1 * 0.8 + mpA * 6.0) * 0.35 + uMpWind.y * (uMpHigh - mpY) * 0.22); mpH *= smoothstep(0.0, 0.5, mpY) * smoothstep(0.0, 0.8, uMpHigh - mpY);
  float mpG = uMpT * (0.9 + 1.4 * mpC1) + mpB * 6.28, mpE = 0.9 * sin(mpP1 + 0.8) + mpA; vec3 mpT = vec3(cos(mpG) * cos(mpE), sin(mpE), sin(mpG) * cos(mpE)), mpS = normalize(vec3(-sin(mpG), 0.35 * sin(mpP1 * 1.3), cos(mpG))), mpU = normalize(cross(mpS, mpT)); mpS = cross(mpT, mpU);
  vec3 mpW = mpO + (mpS * position.x + mpT * position.y) * mpH, mpLocal = (inverse(modelMatrix) * vec4(mpW, 1.0)).xyz; vMpUv = uv; vMp = vec3(1.0, color.g, 0.0); vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
const PARS = 'varying vec2 vMpUv; varying vec3 vMp; varying vec3 vMpS, vMpT, vMpU;';
// gold, orange, scarlet, crimson
const HUES = /* glsl */`
vec3 mpHue(float h) { h = clamp(h, 0.0, 1.0) * 4.0;
  vec3 a = vec3(0.60, 0.42, 0.035), b = vec3(0.80, 0.36, 0.028), c = vec3(0.80, 0.150, 0.020), d = vec3(0.60, 0.034, 0.018), e = vec3(0.26, 0.008, 0.020);
  return h < 1.0 ? mix(a, b, h) : h < 2.0 ? mix(b, c, h - 1.0) : h < 3.0 ? mix(c, d, h - 2.0) : mix(d, e, h - 3.0); }`;
// how the light falls on them: in shapes, as one would paint it; what falls on the far side comes through, warmer
const LEAF_LIGHT = /* glsl */`
float mpSky, mpThin, mpWood, mpVein, mpSun = 1.0; vec3 mpGlow, mpDeep;
void RE_Direct_Maple(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction), open = 0.12 + 1.02 * mpSky; vec3 E = directLight.color * RECIPROCAL_PI;
  float k = nl * open, k1 = smoothstep(0.02, 0.30, k), k2 = smoothstep(0.48, 0.84, k + 0.10 * mpVein) * (1.0 - mpWood);
  reflectedLight.directDiffuse += E * mix(material.diffuseColor, material.diffuseColor * vec3(1.18, 1.30, 1.4) + vec3(0.05, 0.030, 0.018), k2) * k1 * (0.52 + 0.50 * k2) * mix(vec3(0.50, 0.36, 0.28), vec3(1.0), mpSun);
  float b = -nl * open, b1 = smoothstep(0.0, 0.34, b), b2 = smoothstep(0.34, 0.80, b);
  reflectedLight.directDiffuse += E * mpGlow * (0.62 * b1 + 0.66 * b2) * mpThin * (1.0 - mpWood) * (1.0 + 0.30 * mpVein) * mix(vec3(0.86, 0.66, 0.50), vec3(1.30), mpSun);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Maple`;
const DEPTH = new WeakMap(), CUT = 'vec4 mpA = texture2D(tMp, vMpUv, -0.5); float mpCut = 0.46 + 0.9 * smoothstep(2.6, 1.0, vViewPosition.z);';
// kind: 'spray' and 'one' (on a tree), 'stand' (a whole one on a picture), 'floor', 'fall'. hue: of the whole tree; own: how far one tree differs from the next; tip: how much a spray turns to us; high: how far a leaf falls (metres)
export function leafMat({ kind = 'spray', hue = 0.58, own = 0.16, tip = kind === 'one' ? 0.9 : 0.5, sway = 1, high = 9 } = {}) {
  return once(['maple leaves', kind, hue, own, tip, sway, high].join(), () => {
    const T = kind === 'spray' ? sprays() : kind === 'stand' ? stands() : ground(), V = { spray: LEAF_V, one: LEAF_V, stand: FLAT_V, floor: FLOOR_V, fall: FALL_V }[kind], U = { tMp: { value: T[0] }, tMpN: { value: T[1] }, uMpHue: { value: hue }, uMpOwn: { value: own }, uMpTip: { value: tip }, uMpSway: { value: sway }, uMpHigh: { value: high }, uMpGrid: { value: kind === 'spray' ? new THREE.Vector2(2, 2) : new THREE.Vector2(4, 2) }, uMpT: LOOK.uLkT, uMpWind: LOOK.uLkWind, uMpMoon: LOOK.uLkMoon };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, alphaTest: 0.01 }); m.alphaToCoverage = true;
    const vert = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform float uMpOwn, uMpTip, uMpSway, uMpT, uMpHigh; uniform vec2 uMpWind, uMpGrid; ${kind === 'stand' ? '' : 'attribute vec4 aAxis;'} ${kind === 'stand' || kind === 'floor' ? '' : 'attribute vec3 aMid;'}`).replace('#include <beginnormal_vertex>', V + `\n vec3 objectNormal = ${kind === 'floor' ? 'normal' : 'vec3(0.0, 1.0, 0.0)'};`).replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;'); };
    // what a dot of the picture says: hue (or wood), sky, how thin, which way it faces, its veins
    const READ = /* glsl */`
        float mpAl = clamp((mpA.a - mpCut) / max(fwidth(mpA.a), 0.04) + 0.5, 0.0, 1.0); if (mpAl < 0.10) discard; mpA.rgb /= max(mpA.a, 0.02); vec3 mpN = texture2D(tMpN, vMpUv).rgb * 2.0 - 1.0;
        ${kind === 'stand' ? 'mpVein = 0.0; vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z);' : `mpVein = mpN.z; mpN.z = sqrt(max(0.05, 1.0 - dot(mpN.xy, mpN.xy))); vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z);
        ${kind === 'floor' ? '' : 'vec3 mpV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz); if (dot(vMpU, mpV) < 0.0) mpNw = -mpNw;       // (its underside)'}`}
        mpWood = smoothstep(0.90, 0.97, mpA.r);`;
    const TREE = /* glsl */`mpSky = ${kind === 'stand' ? 'mpA.g' : 'clamp(vMp.x * (0.45 + 0.70 * mpA.g), 0.0, 1.0)'}; mpThin = 0.30 + 0.70 * mpA.b;
        float mpHu = uMpHue + vMp.z + (vMp.y - 0.5) + (mpA.r - 0.50) * ${kind === 'stand' ? '1.0' : '0.80'} + 0.08 * (1.0 - mpSky); diffuseColor = vec4(mix(mpHue(mpHu), vec3(0.085, 0.060, 0.050), mpWood), mpAl); mpGlow = mpHue(mpHu - 0.10) * vec3(1.55, 1.35, 1.0); mpDeep = mix(mpHue(mpHu + 0.20) * vec3(1.0, 0.9, 1.1), diffuseColor.rgb, mpWood);`;
    // (on the ground: fresh ones over older ones, those brown, dry and dull)
    const FLOORED = /* glsl */`mpWood = 0.0; mpThin = 0.0; mpGlow = vec3(0.0); mpSky = clamp(vMp.x * (0.30 + 0.85 * mpA.g), 0.0, 1.0); float mpDry = clamp(mpA.b * 0.75 + vMp.z, 0.0, 0.94), mpHu = uMpHue + (vMp.y - 0.5) + (mpA.r - 0.48) * 1.15;
        diffuseColor = vec4(mix(mpHue(mpHu), mix(vec3(0.185, 0.072, 0.026), vec3(0.090, 0.042, 0.026), vMp.z), mpDry), mpAl); mpDeep = mix(mpHue(mpHu + 0.16), diffuseColor.rgb, mpDry);`;
    m.onBeforeCompile = (s) => { vert(s); s.fragmentShader = '#undef ALPHA_TO_COVERAGE\n#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp, tMpN; uniform float uMpHue, uMpMoon;${HUES}`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LEAF_LIGHT)
      .replace('#include <map_fragment>', CUT + READ + (kind === 'floor' ? FLOORED : TREE))
      .replace('#include <color_fragment>', '#undef USE_COLOR\n#include <color_fragment>').replace('#include <alphatest_fragment>', '')
      // (what stands in the shade of other leaves still gets the light that came through them: see above)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, 'mpSun = $1;'))
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(mpNw, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse * mpDeep / max(diffuseColor.rgb, vec3(0.004)) * (0.35 + 0.80 * mpSky) + mpGlow * RECIPROCAL_PI * getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal) * 0.55 * mpThin * mpSky * (1.0 - mpWood)) * (1.0 + 0.25 * mpVein);')
      // (in the shade a leaf keeps its own colour and goes toward crimson, never grey)
      .replace('#include <opaque_fragment>', '{ float l = dot(outgoingLight, vec3(0.299, 0.587, 0.114)), e = dot(mpDeep, vec3(0.299, 0.587, 0.114)), f = clamp(1.0 - dot(reflectedLight.directDiffuse, vec3(0.6)) / max(l, 0.004), 0.0, 1.0); outgoingLight = mix(outgoingLight, mpDeep * (l * 0.74 / max(e, 0.004)), 0.92 * f * (1.0 - mpWood)); }\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'maple ' + kind; m.userData.leaf = true; if (kind === 'floor') return m;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.vertexColors = true;
    d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;').replace('void main() {', 'void main() {\n' + V); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp;`).replace('#include <map_fragment>', 'if (texture2D(tMp, vMpUv).a < 0.46) discard;'); }; d.customProgramCacheKey = () => 'maple depth ' + kind;
    DEPTH.set(m, d); return m;
  });
}
export const barkMat = () => once('maple bark', () => { const m = new THREE.MeshStandardMaterial({ color: 0xc8c2be, map: surface(BARK, { colour: true }), normalMap: surface(BARK_N), normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, roughness: 0.92, alphaTest: 0.01 }); m.onBeforeCompile = (s) => { s.fragmentShader = '#define LOOK_ROCK\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 'conifer bark'; return m; });

// ---------------------------------------------------------------- building
class Leaves {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.x = []; this.far = []; this.near = []; this.mid = []; this.size = []; }
  // pts: along its twig, from where it joins; cell: which picture; half: half its width in metres; roll: how it is tipped to one side; hue 0..1 about 0.5
  add(pts, cell, half, roll, hue, flip = false) {
    const b = this.p.length / 3, n = pts.length, t = V3(), M = V3().lerpVectors(pts[0], pts[n - 1], 0.5), X = V3().subVectors(pts[n - 1], pts[0]).normalize(), [x0, y0, w, h] = cell, e = 0.006, q = (round(clamp(half) * 255) * 256 + round(clamp(roll / 3 + 0.5) * 255)) / 65535;
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); for (let j = 0; j < 2; j++) { this.p.push(pts[k].x, pts[k].y, pts[k].z); this.n.push(t.x, t.y, t.z); this.u.push(x0 + w * lerp(e, 1 - e, flip ? 1 - j : j), y0 + h * lerp(e, 1 - e, k / (n - 1))); this.c.push(1, clamp(hue), q); this.m.push(M.x, M.y, M.z); this.x.push(round(X.x * 127), round(X.y * 127), round(X.z * 127), 0); } }
    this.far.push(b, b + 1, b + 2 * n - 2, b + 1, b + 2 * n - 1, b + 2 * n - 2); for (let k = 0; k < n - 1; k++) { const o = b + k * 2; this.near.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    this.mid.push(M); this.size.push([half, n]);
  }
  geo(reach, single = false) { const g = new THREE.BufferGeometry(); if (single) this.far.length = 0; for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aMid', this.m, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(this.x), 4, true)); g.setIndex([...this.far, ...this.near]); g.computeBoundingSphere(); g.boundingSphere.radius += reach; g.userData.parts = { far: { start: 0, count: this.far.length }, near: { start: this.far.length, count: this.near.length } }; g.setDrawRange(this.far.length, this.near.length); return g; }
}
// how much sky each spray sees between the others, from what lies over it; the crown's rim and its top are redder than what grew in the shade
function settle(all, { dark = 0.07, red = 0.20, deep = 1.0, top, foot }) {
  const P = [], A = []; for (const L of all) L.mid.forEach((p, i) => { P.push(p); A.push(L.size[i][0] ** 2 * 3.2); }); const N = P.length, cell = 1.6, G = new Map(), key = (x, z) => floor(x / cell) * 4096 + floor(z / cell); P.forEach((p, i) => { const k = key(p.x, p.z); G.has(k) ? G.get(k).push(i) : G.set(k, [i]); });
  const S = P.map((p, i) => { let s = 0; const cx = floor(p.x / cell), cz = floor(p.z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = G.get((cx + a) * 4096 + cz + b); if (!l) continue; for (const j of l) { const q = P[j], y = q.y - p.y; if (y < 0.05 || y > 5) continue; const x = q.x - p.x, z = q.z - p.z, d2 = x * x + y * y + z * z, c = y / sqrt(d2); s += A[j] * c * c / (d2 + 0.16); } } return Math.exp(-s * deep); });
  let o = 0; for (const L of all) { let v = 0; L.size.forEach(([, n], i) => { const s = S[o + i], k = lerp(dark, 1, smooth(s * 1.05)), h = red * (s - 0.45) + 0.10 * (clamp((L.mid[i].y - foot) / (top - foot)) - 0.5); for (let j = 0; j < 2 * n; j++, v++) { L.c[v * 3] = k; L.c[v * 3 + 1] = clamp(L.c[v * 3 + 1] + h); } }); o += L.size.length; }
}
class Wood {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.j = []; }
  stem(pts, rad, { sides = 6, turns = 1, swell = null, tint = null, v0 = 0, fine = false } = {}) {
    const b = this.p.length / 3, n = pts.length, P = [], t = V3(), x = V3(), z = V3(); let run = v0; const q = V3().subVectors(pts[1], pts[0]).normalize(); x.set(abs(q.x) > 0.9 ? 0 : 1, 0, abs(q.x) > 0.9 ? 1 : 0); x.addScaledVector(q, -x.dot(q)).normalize();
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); x.addScaledVector(t, -x.dot(t)).normalize(); z.crossVectors(x, t); if (k) run += pts[k].distanceTo(pts[k - 1]); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, R = rad[k] * (swell ? swell(a, k) : 1), w = V3().copy(pts[k]).addScaledVector(x, cos(a) * R).addScaledVector(z, sin(a) * R); P.push(w); this.p.push(w.x, w.y, w.z); this.u.push(j / sides * turns, run / 1.6); this.c.push(...(tint ? tint(a, k, w) : [0.8, 0.8, 0.8])); } }
    const g = (k, j) => P[k * (sides + 1) + (j + sides) % sides], d = V3(), e = V3(), o = V3(); for (let k = 0; k < n; k++) for (let j = 0; j <= sides; j++) { d.subVectors(g(k, j + 1), g(k, j - 1)); e.subVectors(g(min(n - 1, k + 1), j), g(max(0, k - 1), j)); d.cross(e).normalize(); o.subVectors(g(k, j), pts[k]); if (d.dot(o) < 0) d.negate(); this.n.push(d.x, d.y, d.z); }
    for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) { const a = b + k * (sides + 1) + j, c = a + sides + 1; (fine ? this.j : this.i).push(a, c, a + 1, a + 1, c, c + 1); }
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex([...this.i, ...this.j]); g.computeBoundingSphere(); const n = this.i.length; g.userData.parts = { far: { start: 0, count: n }, near: { start: 0, count: n + this.j.length } }; return g; }
}
const BALL = new THREE.Sphere();
function byDistance(o, near) {
  let was = null; const put = (g, q) => { was = g.drawRange; g.drawRange = q; }, back = (g) => { if (was) { g.drawRange = was; was = null; } };
  o.onBeforeRender = function (r, s, cam, g) { const P = g.userData.parts || o.geometry.userData.parts, b = this.isInstancedMesh ? this.boundingSphere : g.boundingSphere; if (!P || g.drawRange.count === 0) return; BALL.copy(b).applyMatrix4(this.matrixWorld); if (BALL.center.distanceTo(cam.position) - BALL.radius > near) put(g, P.far); };
  o.onAfterRender = (r, s, c, g) => back(g); o.onBeforeShadow = (r, q, c1, c2, g) => { const P = g.userData.parts || o.geometry.userData.parts; if (P && g.drawRange.count) put(g, P.far); }; o.onAfterShadow = (r, q, c1, c2, g) => back(g); return o;
}

// ---------------------------------------------------------------- the tree
export function maple(o = {}) {
  const { seed = 1, height: H = 7, wide = H * 0.56, stems = 3, bole = 0.17, lean = 0.25, girth = 0.05 + H * 0.0165, rich = 1, hue = 0.58, shade = true, coarse = false } = o;
  const G = once(['maple', seed, H, wide, stems, bole, lean, girth, rich, coarse].join(), () => {
    const r = rng(seed * 11 + 3), K = new Wood(), S = new Leaves(), O = new Leaves(), n1 = r() * 6, n2 = r() * 6, foot = H * bole, curl = (V) => V, wet = r() * TAU;
    const bark = (l = 1) => (a, k, w) => { const low = 0.50 + 0.50 * smooth((w.y + 0.05) / 0.7), m = 0.85 * smooth((0.9 + 0.5 * sin(a * 2 + n1) - w.y) / 1.1) * (0.5 + 0.5 * cos(a - wet)), c = low * l; return [c * lerp(1, 0.62, m), c * lerp(0.97, 0.86, m), c * lerp(0.94, 0.42, m)]; };
    // the foot, and the stems it forks into: each goes out first, then up, then bends over at the top
    const tilt = V3(0.30 * lean, 1, 0).normalize(), F = V3().copy(tilt).multiplyScalar(foot), roots = 5 + floor(r() * 2), top = [];
    { const Y = coarse ? [-0.5, 0.05, 0.4, foot, foot + 1.3 * girth] : [-0.5, -0.05, 0.08, 0.22, 0.45, 0.8, foot * 0.82, foot, foot + 0.7 * girth, foot + 1.3 * girth, foot + 1.7 * girth].filter((y, i, l) => !i || y > l[i - 1] + 0.05); K.stem(Y.map(y => V3().copy(tilt).multiplyScalar(y).add(V3(0.05 * sin(y * 2 + n1), 0, 0.05 * sin(y * 2.4 + n2)).multiplyScalar(1 - smooth((y - foot * 0.5) / (foot * 0.5))))), Y.map(y => girth * (1 - 0.12 * clamp(y / foot)) * sqrt(max(0.004, 1 - (max(0, y - foot) / (1.72 * girth)) ** 2))), { sides: coarse ? 8 : 14, turns: max(1, round(TAU * girth / 0.8)), v0: r(), swell: (a, k) => { const y = max(0, Y[k]); return 1 + 0.85 * Math.exp(-y / 0.20) * (0.45 + 0.55 * cos(a * roots + n1 + 0.8 * sin(a + n2))) + 0.10 * sin(a * 2 + n2) * smooth(y / foot) + 0.05 * sin(a * 3 + y * 2); }, tint: bark() }); }
    const st = []; for (let i = 0; i < stems; i++) { const w = n1 + i * TAU / stems + (r() - 0.5) * 0.7, out = V3(cos(w), 0, sin(w)), h = H * (i ? 0.72 + 0.20 * r() : 0.95), far = wide * (i ? 0.34 + 0.16 * r() : 0.14 + 0.10 * r()), z = r() * 6, side = V3(-out.z, 0, out.x), g0 = girth * (i ? 0.62 + 0.10 * r() : 0.74) * (stems > 1 ? 1 : 1.18);
      const pt = (t) => V3().copy(F).add(V3(lean * 0.34 * H * t * t, 0, 0)).addScaledVector(out, far * (1 - (1 - t) ** 1.7) + 0.05 * H * (sin(t * 5 + z) - sin(z)) * t).addScaledVector(side, 0.055 * H * (sin(t * 6.2 + z * 2) - sin(z * 2)) * min(1, t * 2)).add(V3(0, (h - foot) * (t - 0.10 * t ** 4), 0)), rad = (t) => g0 * (1 - 0.86 * t ** 0.85) + 0.010;
      const T = coarse ? [-0.03, 0.1, 0.3, 0.5, 0.7, 0.86, 1] : [-0.03, 0.04, 0.12, 0.22, 0.33, 0.45, 0.57, 0.69, 0.80, 0.90, 1]; K.stem(T.map(t => t < 0 ? V3().copy(F).addScaledVector(tilt, -1.9 * girth) : pt(t)), T.map(t => rad(max(0, t)) * (t < 0 ? 0.62 : 1)), { sides: coarse ? 5 : 9, turns: 1, v0: r() * 2, tint: bark() }); st.push({ pt, rad, h, out, w }); top.push(pt(1)); }
    // how far the crown reaches at a height, to one side: broadest above its middle, flat below, with lumps and hollows
    const hi = max(...st.map(s => s.h)), reach = (y, a) => { const v = clamp((y - H * 0.20) / (hi - H * 0.20)); return wide * (0.80 + 0.20 * smooth(v / 0.35)) * sqrt(max(0.02, 1 - (max(0, v - 0.30) / 0.72) ** 2)) * (1 + 0.16 * sin(a * 2 + n1 + y * 0.9) + 0.11 * sin(a * 3 + n2 - y * 1.7)); };
    // a spray at p that grows toward d and hangs over; k: its size
    let tick = 0; const spray = (p, d, k, dip, L = S, cell = SPRAY[floor(r() * 3)], hu = 0.5) => { if (coarse && cell !== BOUGH) { if (tick++ % 5) return; cell = BOUGH; k *= 0.84; } const l = cell[4] * k, e = V3(d.x, 0, d.z).normalize(), q = [0, 0.5, 1].map(t => V3().copy(p).addScaledVector(e, l * (t - 0.04) * (1 - 0.06 * t)).add(V3(0, l * (d.y * t - dip * t * (0.72 + 0.28 * t)), 0)));        // (nearly flat: the crest of a bent one would draw a straight line against the sky)
      L.add(coarse ? [q[0], q[2]] : q, cell, l / 2, (r() - 0.5) * 0.75, hu + (r() - 0.5) * 0.14, r() < 0.5); };
    // one level plate: a bough from b toward a, long as it says, smaller ones to both sides, sprays on all of them
    const plate = (b, a, l, rise, th, hu) => { const from = S.mid.length, d = V3(cos(a), 0, sin(a)), e = V3(-d.z, 0, d.x), z = r() * 6, hang = 0.10 + 0.08 * r(), Q = (s) => V3().copy(b).addScaledVector(d, l * s).addScaledVector(e, l * 0.07 * (sin(s * 5 + z) - sin(z)) * min(1, s * 3)).add(V3(0, l * (rise * s - (rise + hang) / 2 * s * s), 0)); const N = coarse ? 3 : max(4, round(l / 0.42)), T = Array.from({ length: N + 1 }, (_, i) => i / N), R = (s) => th * (1 - 0.95 * s ** 0.8) + 0.0025;
      K.stem(T.map(Q), T.map(R), { sides: coarse ? 3 : th > 0.03 ? 6 : 5, tint: bark(0.94), v0: r() * 2 }); const n = max(2, round(l / 0.30)), dirAt = (s) => V3().subVectors(Q(min(1, s + 0.04)), Q(max(0, s - 0.04))).normalize(); let side = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) { const s = lerp(0.24, 0.97, (i + 0.5 * r()) / n), o = Q(s), f = dirAt(s), a1 = atan2(f.z, f.x); for (const w of [side, -side]) { if (r() < 0.12) continue; const l1 = l * 0.60 * (1 - 0.66 * s) * (0.70 + 0.55 * r()) + 0.12, q = a1 + w * (0.72 + 0.34 * r()), c = V3(cos(q), 0, sin(q)), bend = (r() - 0.5) * 0.5 - w * 0.25, P = (t) => { const g = q + bend * t; return V3().copy(o).add(V3(cos(g) * l1 * t, l1 * ((0.10 + 0.10 * r()) * t - 0.17 * t * t), sin(g) * l1 * t)); }, p = [P(0), P(0.5), P(1)]; if (l1 > 0.25 && !coarse) K.stem(p, [R(s) * 0.55 + 0.003, 0.0050, 0.0018], { sides: 3, fine: true, tint: bark(0.80) }); const m = max(1, round(l1 / 0.24 * rich));
          for (let j = 0; j < m; j++) { const t = m > 1 ? 1 - j / m : 1, u = p[0].clone().lerp(p[1], min(1, t * 2)).lerp(p[2], max(0, t * 2 - 1)), g = q + bend * t + (j ? (j & 1 ? 1 : -1) * (0.45 + 0.4 * r()) : (r() - 0.5) * 0.3); u.y += (r() - 0.45) * 0.10; spray(u.addScaledVector(V3(cos(g), 0, sin(g)), -0.14), V3(cos(g), 0.03 + 0.16 * (r() - 0.5), sin(g)), 0.92 + 0.36 * r(), 0.16 + 0.26 * r(), S, undefined, hu); } } side = -side; }
      const f = dirAt(1), a1 = atan2(f.z, f.x); for (const w of [0, 0.62, -0.62]) spray(Q(0.98).addScaledVector(f, -0.10), V3(cos(a1 + w), 0.02, sin(a1 + w)), 0.98 + 0.3 * r(), 0.22 + 0.2 * r(), S, undefined, hu);
      if (l > 1.1) for (let i = 0, m = round(l * 0.9); i < m; i++) { const s = lerp(0.30, 0.72, (i + r()) / m), a2 = a + (r() - 0.5) * 1.6; spray(Q(s).add(V3(0, 0.03 + 0.05 * r(), 0)).addScaledVector(d, -0.25), V3(cos(a2), 0.02, sin(a2)), 0.85 + 0.3 * r(), 0.10, S, BOUGH, hu - 0.04); }
      // single leaves that hang at the rim
      if (!coarse) for (let i = from; i < S.mid.length; i++) { const o = i * 18, A = V3(S.p[o], S.p[o + 1], S.p[o + 2]), B = V3(S.p[o + 12], S.p[o + 13], S.p[o + 14]), f = V3().subVectors(B, A).setY(0).normalize(), e = V3(-f.z, 0, f.x), H2 = S.size[i][0]; for (let j = 0, m = r() < 0.6 ? 1 : r() < 0.5 ? 2 : 0; j < m; j++) { const t = 0.35 + 0.5 * r(), w = (r() < 0.5 ? 1 : -1) * (0.25 + 0.4 * r()) * H2, p = V3().lerpVectors(A, B, t).addScaledVector(e, w).add(V3(0, -0.015, 0)), g = atan2(f.z, f.x) + (r() - 0.5) * 2.4, c = ONE[floor(r() * 4)], k = c[4] * (0.70 + 0.40 * r()), q = V3(cos(g), -0.25 - 1.1 * r(), sin(g)).normalize(); O.add([p, V3().copy(p).addScaledVector(q, k)], c, k / 2, (r() - 0.5) * 1.8, hu + (r() - 0.5) * 0.30, r() < 0.5); } } };
    // the plates: tier above tier, each stem gives some to every side
    let a = r() * TAU; const tiers = round(9 + H * 0.7); for (let i = 0; i < tiers; i++) { const v = (i + 0.35 * r()) / tiers, y = lerp(H * 0.30, hi * 0.985, v ** 0.92), hu = 0.5 + (r() - 0.5) * 0.16, many = v > 0.86 ? 2 : 3; for (let j = 0; j < many; j++) { a += TAU / many + (j ? 0 : 1.1) + (r() - 0.5) * 0.5; let best = null, far = -9; for (const s of st) { let t = clamp((y - foot) / (s.h - foot)) - 0.10 - 0.05 * r(); if (t < 0.06 || t > 0.97) continue; const p = s.pt(t), q = p.x * cos(a) + p.z * sin(a) + 0.6 * r(); if (q > far) { far = q; best = [s, t, p]; } } if (!best) continue; const [s, t, p] = best, l = clamp(reach(y, a) * (0.80 + 0.30 * r()) - (p.x * cos(a) + p.z * sin(a)) * 0.92, 0.45, wide * 1.15), rise = clamp((y - p.y) / l * 2 + 0.12, 0.16, 0.95); plate(p, a, l, rise, clamp(s.rad(t) * 0.52, 0.010, 0.012 + l * 0.016), hu); } }
    // the top of every stem: small plates close over one another, and sprays that stand up a little
    for (const s of st) { let q = r() * TAU; for (let j = 0; j < 7; j++) { const t = lerp(0.76, 0.985, j / 6); q += 2.4 + 0.5 * (r() - 0.5); plate(s.pt(t), q, wide * lerp(0.46, 0.20, j / 6) * (0.85 + 0.3 * r()), 0.45, clamp(s.rad(t) * 0.5, 0.008, 0.02), 0.52); } for (let j = 0; j < 4; j++) { const w = q + j * TAU / 4; spray(s.pt(1).add(V3(0, -0.14, 0)), V3(cos(w), 0.55, sin(w)), 0.9 + 0.2 * r(), 0.35); } }
    settle(coarse ? [S] : [S, O], { top: hi, foot: H * 0.25 }); return { wood: K.geo(), sprays: S.geo(0.7), loose: O.geo(0.2, true), count: [S.mid.length, O.mid.length] };
  });
  const g = new THREE.Group(), w = byDistance(mesh(G.wood, barkMat()), 26), l = byDistance(mesh(G.sprays, leafMat({ ...o.leaf, hue })), 22), C = [l]; w.name = 'stem'; if (!coarse) { const f = byDistance(mesh(G.loose, leafMat({ ...o.leaf, hue, kind: 'one' })), 22); f.castShadow = false; C.push(f); } g.add(w); for (const m of C) { m.name = 'crown'; m.receiveShadow = shade; m.customDepthMaterial = DEPTH.get(m.material); g.add(m); } g.name = 'maple'; g.userData.count = G.count; return g;
}
// places: [[x, y, z, turn, scale], ...]. shadow: the crowns throw one; hard: the stems can be crashed into
export function maples(W, o, places, { shadow = true, hard = true } = {}) {
  const L = W.many(o, places); for (const m of L) if (m.material.userData.leaf) { m.castShadow = shadow; m.customDepthMaterial = DEPTH.get(m.material); } else if (hard) m.userData.hard = { name: o.name }; return L;
}
// for the middle distance, some 14 to 40 metres off: the same tree with whole boughs for leaves, a tenth of the work
export const middleMaple = (o = {}) => maple({ shade: false, ...o, coarse: true });
// further than that: one picture each, two triangles. which 0..3
export function farMaple(which = 0, height = 7, { hue = 0.58 } = {}) {
  const c = which % 4, tall = STANDS.high[c], k = height / 7, h = tall * k, w = h * (STANDS.at[c + 1] - STANDS.at[c]) / STANDS.h, e = 0.004;
  const g = once(['farmaple', c, height].join(), () => { const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.4 * k, 0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, lerp(STANDS.at[c], STANDS.at[c + 1], lerp(e, 1 - e, u.getX(i))) / STANDS.w, u.getY(i)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(1), 3)); g.computeBoundingSphere(); g.boundingSphere.radius += w; return g; });
  const o = new THREE.Group(), m = mesh(g, leafMat({ kind: 'stand', hue, own: 0.22 }), 0, 0, 0, false); m.receiveShadow = false; m.name = 'far maple'; o.add(m); o.name = 'far maple'; return o;
}

// ---------------------------------------------------------------- on the ground, and in the air
// heaps: [[x, z, size, turn, age (0 just fallen, 1 last year's), light (0..1)], ...] and singles the same way; y(x, z): the ground. All of it one mesh for every `piece` metres of land
export function fallen(W, { heaps = [], singles = [], y = () => 0, hue = 0.60, seed = 1, piece = 26 } = {}) {
  const r = rng(seed * 5 + 1), m = leafMat({ kind: 'floor', hue }), B = new Map(), out = [], n = V3(), e = 0.25, up = (x, z) => n.set((y(x - e, z) - y(x + e, z)) / (2 * e), 1, (y(x, z - e) - y(x, z + e)) / (2 * e)).normalize();
  const bin = (x, z) => { const k = floor(x / piece) + ',' + floor(z / piece); let b = B.get(k); if (!b) B.set(k, b = { p: [], n: [], u: [], c: [], x: [], i: [] }); return b; }, put = (b, x, h, z, N, u, v, c, ax) => { b.p.push(x, h, z); b.n.push(N.x, N.y, N.z); b.u.push(u, v); b.c.push(...c); b.x.push(round(ax[0] * 127), 0, round(ax[1] * 127), 0); };
  for (const [x, z, k = 1, turn = 0, age = 0, light = 1] of heaps) { const b = bin(x, z), o = b.p.length / 3, c = cos(turn), s = sin(turn), hu = clamp(0.5 + 0.16 * (r() - 0.5)), mir = r() < 0.5 ? -1 : 1, lift = 0.012 - 0.008 * age + 0.004 * r(); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = (i / 2 - 0.5) * k * mir, v = (j / 2 - 0.5) * k, X = x + u * c - v * s, Z = z + u * s + v * c; put(b, X, y(X, Z) + lift, Z, up(X, Z), HEAP[0] + HEAP[2] * lerp(0.004, 0.996, i / 2), HEAP[1] + HEAP[3] * lerp(0.004, 0.996, j / 2), [light, hu, age], [-s, c]); } for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = o + j * 3 + i; b.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
  // (single ones lie a little crooked, or stand half up against the others)
  for (const [x, z, k = 1, turn = 0, age = 0, light = 1] of singles) { const b = bin(x, z), o = b.p.length / 3, cell = ONE[floor(r() * 4)], h = cell[4] * k, c = cos(turn), s = sin(turn), N = up(x, z).clone(), t1 = (r() - 0.35) * 0.9, t2 = (r() - 0.5) * 0.8, hu = clamp(0.5 + 0.36 * (r() - 0.5)), T = V3(-s, 0, c), S = V3(c, 0, s); T.addScaledVector(N, -T.dot(N)).normalize(); S.crossVectors(T, N); T.addScaledVector(N, t1).normalize(); S.addScaledVector(N, t2).normalize(); const M = V3().crossVectors(S, T).normalize(); if (M.y < 0) M.negate(); const q = V3(x, y(x, z) + 0.018 + h * 0.5 * (abs(T.y - 0) + abs(S.y)) * 0.75, z); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const P = V3().copy(q).addScaledVector(S, (i - 0.5) * h).addScaledVector(T, (j - 0.5) * h); put(b, P.x, P.y, P.z, M, cell[0] + cell[2] * i, cell[1] + cell[3] * j, [light, hu, age], [T.x, T.z]); } b.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  for (const b of B.values()) { const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(b.x), 4, true)); g.setIndex(b.i); g.computeBoundingSphere(); const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'fallen leaves'; W.add(o); out.push(o); } return out;
}
// where leaves lie under trees: thick below the crown, thinner outward. trees: [[x, z, reach], ...]; keep(x, z): 0..1, how much of them stays there (less where people walk)
export function under(trees, { seed = 1, thick = 1, keep = () => 1 } = {}) {
  const r = rng(seed * 9 + 2), heaps = [], singles = []; for (const [x, z, R] of trees) { const n = round(R * R * 2.6 * thick); for (let i = 0; i < n; i++) { const a = r() * TAU, d = R * 1.35 * sqrt(r()), k = 1 - smooth((d / R - 0.7) / 0.65), X = x + cos(a) * d, Z = z + sin(a) * d, q = keep(X, Z) * k; if (r() < q) heaps.push([X, Z, 0.85 + 0.5 * r(), r() * TAU, r() < 0.42 ? 0.45 + 0.4 * r() : 0, 1]); for (let j = 0; j < 3; j++) { const b = r() * TAU, e = R * 1.7 * sqrt(r()), u = x + cos(b) * e, v = z + sin(b) * e; if (r() < 0.25 + 0.75 * keep(u, v)) singles.push([u, v, 0.75 + 0.4 * r(), r() * TAU, r() < 0.3 ? 0.4 * r() : 0, 1]); } } }
  heaps.sort((a, b) => b[4] - a[4]); return { heaps, singles };
}
// leaves that come down, in a room of `wide` metres round (x, z), from `high` metres up; y: the ground there. In its own time, for ever
export function falling(W, x, z, { wide = 22, high = 8, n = 60, y = 0, hue = 0.60, seed = 1 } = {}) {
  const r = rng(seed * 3 + 7), P = [], N = [], U = [], C = [], M = [], A = [], I = []; for (let i = 0; i < n; i++) { const c = ONE[floor(r() * 4)], h = c[4] * (0.9 + 0.5 * r()) / 2, m = [(r() - 0.5) * wide, r() * high, (r() - 0.5) * wide], a = [0, 1, 2].map(() => round((r() * 2 - 1) * 127)), hu = clamp(0.5 + 0.34 * (r() - 0.5)), o = P.length / 3; for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { P.push(k * 2 - 1, j * 2 - 1, 0); N.push(0, 1, 0); U.push(c[0] + c[2] * k, c[1] + c[3] * j); C.push((y + 100) / 200, hu, h); M.push(...m); A.push(...a, 0); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aMid', M, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(A), 4, true)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V3(0, y + high / 2, 0), hypot(wide * 0.75, high / 2) + 3);
  const o = mesh(g, leafMat({ kind: 'fall', hue, high }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'falling leaves'; W.add(o, x, z); return o;
}
