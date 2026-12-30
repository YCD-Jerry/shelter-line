// Japanese cedars (sugi) and pines (matsu) as one meets them by the wayside, from three metres on.
//
// The bark is a relief: long strips that lie over one another and peel, or the thick plates of a pine. A crown is boughs that leave
// the stem level, sag under their load and turn up at the end, and tufts all along them. A tuft is a strip that bends with its bough
// and turns round it toward us, and on it lies the picture of a tuft that was grown needle by needle (tex/src/needles.html); where it
// points at us a second picture takes over, the same tuft seen from its tip. So nothing is ever seen edge on, and a crown that has
// some hundred thousand needles costs a thousand triangles. The pictures hold no light: sun, shade and colour come from the hour.
//
//   W.add(sugi({ seed: 1 }), x, z, { solid: [1, 1] })          one tree
//   conifers(W, sugi({ seed: 2 }), [[x, y, z, turn, scale], ...], { shadow, hard })      a wood of them
//
//   sugi:   height, bole (0..1: where the living boughs begin; 0.05 for a tree that stands alone, 0.5 in a wood), wide (its crown, metres), girth (radius of the stem)
//   matsu:  height, kind 'red' (bark orange above) or 'black', lean (0..1), wide
//   both:   seed, colour (the middle tone of its leaves), snow (0..1)
import * as THREE from 'three';
import { once, mesh } from 'models/core.js';
import { LOOK } from '../engine/look.js';
import { SKY } from '../engine/skies.js';
import { pictures, cutout, surface, filled } from './pictures.js';

const { sin, cos, PI, min, max, round, sqrt, hypot, floor } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rng = (s) => { let a = (s * 2654435761 + 91) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- the pictures
const [NEEDLES, NEEDLES_N, SUGI, SUGI_N, MATSU, MATSU_N, FAR] = await pictures(['needles', 'needles_n', 'bark_sugi', 'bark_sugi_n', 'bark_matsu', 'bark_matsu_n', 'needles_m']);
const [STAND, STAND_N] = await pictures(['conifers', 'conifers_n']);
// two cedars of a wood, two that stand free with boughs down to the ground, and two red pines: at: where they stand in the picture (dots); high: how many metres of each it shows
export const STANDS = { w: 1152, h: 512, at: [0, 128, 256, 448, 640, 896, 1152], high: [24.8, 24.8, 24.8, 24.8, 14.2, 14.2], of: [['sugi', { seed: 1, height: 24, bole: 0.44, wide: 2.2, rich: 1.8 }], ['sugi', { seed: 4, height: 24, bole: 0.50, wide: 2.1, rich: 1.8 }], ['sugi', { seed: 2, height: 24, bole: 0.05, wide: 3.5, rich: 1.8 }], ['sugi', { seed: 5, height: 24, bole: 0.08, wide: 3.2, rich: 1.8 }], ['matsu', { seed: 3, height: 14, wide: 2.9, lean: 0.12, bole: 0.50 }], ['matsu', { seed: 6, height: 14, wide: 2.7, lean: 0.14, bole: 0.44 }]] };
const STAND_AT = (im) => ({ xs: STANDS.at.map(x => x / STANDS.w * im.width), ys: [0, im.height], least: 3 });
const cells = (im) => ({ xs: [0, 1, 2, 3, 4].map(i => i * im.width / 4), ys: [0, im.height / 2, im.height] });
const FILLED = filled(NEEDLES, 4, 2);      // (pines in the lower row, cedars in the upper)
const TUFT = 1.40, BRUSH = 0.56;        // metres of a cedar's tuft and of a pine's that a picture shows, both ways

// ---------------------------------------------------------------- the leaves
const LEAF_V = /* glsl */`
  mat4 lfM = modelMatrix;
  #ifdef USE_INSTANCING
    lfM = modelMatrix * instanceMatrix;
  #endif
  float lfK2 = dot(lfM[0].xyz, lfM[0].xyz), lfK = sqrt(lfK2);
  vec3 lfP = (lfM * vec4(position, 1.0)).xyz, lfT = normalize(mat3(lfM) * normal), lfV = cameraPosition - lfP; float lfD = max(length(lfV), 0.01); lfV /= lfD;
  bool lfE = uv.x > 0.5; vec2 lfQ = fract(uv * vec2(4.0, 2.0)) * 2.0 - 1.0; float lfH = color.b * 2.0 * lfK;
  vec3 lfS = cross(lfT, lfV); float lfL = length(lfS); lfS = lfL > 0.03 ? lfS / lfL : normalize(cross(vec3(0.0, 1.0, 0.0), lfV) + vec3(1e-4)); vec3 lfU = cross(lfV, lfS);
  float lfPh = dot(lfP, vec3(0.31, 0.17, 0.23)); vec3 lfW = lfP + (lfE ? lfS * lfQ.x + lfU * lfQ.y : lfS * lfQ.x) * lfH;
  lfW += (lfS * 0.6 + vec3(uLfWind.x, 0.0, uLfWind.y)) * (uLfSway * min(1.0, length(position.xz)) * (sin(uLfT * 1.7 + lfPh * 2.0) + 0.5 * sin(uLfT * 3.1 + lfPh * 5.0)) * 0.03);
  vec3 lfO = normalize(vec3(position.x, uLfUp, position.z)); vec3 lfLocal = transpose(mat3(lfM)) * (lfW - lfM[3].xyz) / lfK2;
  vLfUv = uv; vLf = vec4(color.r, color.g, 1.0 - lfL * lfL, lfE ? 1.0 : 0.0); vLfS = lfS; vLfT = lfE ? lfU : lfT; vLfF = lfE ? lfV : cross(lfS, lfT); vLfO = normalize(mat3(lfM) * lfO);
  { vec2 q = fract(lfM[3].xz * vec2(0.1731, 0.2917)); float a = fract(q.x * 7.13 + q.y * 3.71), b = fract(q.x * 2.37 + q.y * 9.17); vLfC = uLfC * mix(vec3(0.86, 0.92, 1.02), vec3(1.16, 1.08, 0.90), a) * (0.88 + 0.24 * b); }`;
// a whole tree on one picture that stands up and turns toward us (every other one the other way round, so that a wood does not repeat itself)
const FLAT_V = /* glsl */`
  mat4 lfM = modelMatrix;
  #ifdef USE_INSTANCING
    lfM = modelMatrix * instanceMatrix;
  #endif
  float lfK2 = dot(lfM[1].xyz, lfM[1].xyz), lfK = sqrt(lfK2); vec3 lfF = cameraPosition - lfM[3].xyz; float lfUp0 = lfF.y / max(length(lfF), 0.01); lfF = normalize(vec3(lfF.x, 0.0, lfF.z) + vec3(1e-4)); vec2 lfH2 = fract(lfM[3].xz * vec2(0.1731, 0.2917));
  vec3 lfS = vec3(lfF.z, 0.0, -lfF.x) * (fract(lfH2.x * 5.3 + lfH2.y * 7.7) < 0.5 ? -1.0 : 1.0); float lfTilt = 0.55 * clamp(lfUp0, 0.0, 1.0); vec3 lfU = normalize(vec3(0.0, 1.0, 0.0) - lfF * lfTilt); lfF = normalize(lfF + vec3(0.0, lfTilt, 0.0));
  vec3 lfW = lfM[3].xyz + (lfS * position.x + lfU * position.y) * lfK, lfO = vec3(0.0, 1.0, 0.0); vec3 lfLocal = transpose(mat3(lfM)) * (lfW - lfM[3].xyz) / lfK2;
  vLfUv = uv; vLf = vec4(1.0, 0.5, 0.0, 0.0); vLfS = lfS; vLfT = lfU; vLfF = lfF; vLfO = vec3(0.0);
  { float a = fract(lfH2.x * 7.13 + lfH2.y * 3.71), b = fract(lfH2.x * 2.37 + lfH2.y * 9.17); vLfC = uLfC * mix(vec3(0.84, 0.92, 1.04), vec3(1.18, 1.08, 0.86), a) * (0.84 + 0.32 * b); }`;
const LEAF_PARS = 'varying vec2 vLfUv; varying vec4 vLf; varying vec3 vLfS, vLfT, vLfF, vLfO, vLfC;';
const CUT = /* glsl */`
  vec4 lfA = texture2D(tLf, vLfUv, -0.6); float lfG = sqrt(clamp(vLf.z, 0.0, 1.0)), lfCut = vLf.w > 0.5 ? mix(1.25, 0.42, smoothstep(0.40, 0.76, lfG)) : mix(0.46, 1.25, smoothstep(0.74, 0.95, lfG));`;
// how the light falls on leaves: in shapes, as one would paint it: shade, light, and on the lightest a third tone, that is nearly yellow; and through them from behind.
// The crown as a whole comes first and its tufts after it: they say which way out of the crown they lie (lfOut), and a low sun behind a tree makes one side of it gold and draws its edge. (A flat picture
// knows only its tufts: flat. On it a step toward the light tells: where that leads from a bough into the dark behind it, or out of the crown, the edge is lit through)
const LEAF_LIGHT = (flat) => /* glsl */`
float lfTone, lfSky, lfThin, lfWood, lfIn = 1.0; vec3 lfOut;
void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction), ${flat ? 'k = (nl * 0.85 + 0.30) * (0.20 + 1.10 * lfSky) + 0.55 * (lfTone - 0.52), k1 = smoothstep(0.18, 0.46, k), k2 = smoothstep(0.55, 0.90, k) * (1.0 - lfWood), rim = 1.0' : 'form = smoothstep(-0.34, 0.30, dot(lfOut, directLight.direction)), k = form * (0.30 + 0.95 * lfSky) * (0.60 + 0.40 * smoothstep(-0.6, 0.5, nl)) + 0.55 * (lfTone - 0.52), k1 = smoothstep(0.22, 0.54, k), k2 = smoothstep(0.62, 0.95, k) * (1.0 - lfWood), rim = 1.0 - abs(dot(lfOut, geometryViewDir))'}; k1 = mix(k1, smoothstep(-0.05, 0.85, nl) * (0.35 + 0.65 * lfSky), lfWood);
  vec3 mid = material.diffuseColor, lite = mid * vec3(2.60, 1.62, 0.78) + vec3(0.034, 0.034, 0.0);
  reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * mix(mid, lite, k2) * k1 * (0.60 + 0.62 * k2) * (0.80 + 0.40 * lfTone);${flat ? `
  float against = smoothstep(-0.1, 0.7, dot(-geometryViewDir, directLight.direction)); if (against > 0.0) { vec2 to = vec2(dot(directLight.direction, (viewMatrix * vec4(vLfS, 0.0)).xyz), dot(directLight.direction, (viewMatrix * vec4(vLfT, 0.0)).xyz)); to *= 0.03 / max(length(to), 0.2);
    reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * (mid * vec3(2.2, 1.9, 1.2) + vec3(0.03)) * against * clamp(textureLod(tLf, vLfUv, 1.5).g - textureLod(tLf, vLfUv + to * vec2(${(STANDS.h / STANDS.w).toFixed(4)}, 1.0), 1.5).g, 0.0, 1.0) * (0.5 + lfTone) * mix(1.4, 2.8, uLfMoon) * (1.0 - lfWood); }` : ''}
  float back = max(dot(-geometryViewDir, directLight.direction), 0.0); reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * lite * vec3(1.15, 1.10, 0.5) * back * back * lfThin * smoothstep(0.20, 0.75, lfSky) * (0.95 + 0.3 * uLfMoon) * (1.0 - lfWood)${flat ? '' : ' * (0.35 + 0.65 * rim)'};${flat ? '' : `
  reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * lite * vec3(2.10, 1.80, 0.80) * form * rim * rim * rim * lfThin * smoothstep(0.35, 0.90, lfSky) * smoothstep(-0.3, 0.6, dot(-geometryViewDir, directLight.direction)) * (1.0 - lfWood);`}
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf`;
const DEPTH = new WeakMap(), HUE = { sugi: 0x2f6a48, matsu: 0x44793c };
export function needleMat(kind = 'sugi', { colour = HUE[kind], snow = 0, sway = 1, flat = false, close = 0 } = {}) {
  return once(['needles', kind, colour, snow, sway, flat, close].join(), () => {
    const T = flat ? once('conifer pictures', () => [cutout(STAND, STAND_AT(STAND)), cutout(STAND_N, { ...STAND_AT(STAND_N), solid: true })]) : once('needle pictures', () => [cutout(NEEDLES, { ...cells(NEEDLES), own: FAR }), cutout(NEEDLES_N, { ...cells(NEEDLES_N), solid: true, own: FAR })]), V = flat ? FLAT_V : LEAF_V, own = { tLf: { value: T[0] }, tLfN: { value: T[1] }, uLfC: { value: new THREE.Color(colour) }, uLfUp: { value: kind === 'sugi' ? 0.9 : 2.2 }, uLfT: LOOK.uLkT, uLfWind: LOOK.uLkWind, uLfSway: { value: sway }, uLfSnow: { value: snow }, uLfMoon: LOOK.uLkMoon, uLfMid: SKY.mid, uLfClose: { value: close } };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, alphaTest: 0.01 }); m.alphaToCoverage = true;
    const vert = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LEAF_PARS}\nuniform vec3 uLfC; uniform float uLfUp, uLfT, uLfSway; uniform vec2 uLfWind;`).replace('#include <beginnormal_vertex>', V + '\n vec3 objectNormal = lfO;').replace('#include <begin_vertex>', 'vec3 transformed = lfLocal;'); };
    // (written into the shader, not into the material's defines: those a copy of the material would lose. LOOK_ROCK: next to none of the bright edge that look.js gives to things)
    m.onBeforeCompile = (s) => { vert(s); if (flat) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 n = projectionMatrix * viewMatrix * vec4(lfM[3].xyz + (lfU * 5.0 + lfF) * lfK, 1.0); n = projectionMatrix * vec4(mvPosition.xyz * (n.w / max(-mvPosition.z, 0.01)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }');      // (one depth for the whole picture: no tree cuts into the next or into a bank of mist. It is taken on each dot's own line of sight, or it is wrong in a lake's mirror, whose picture is cut off along the water)
      s.fragmentShader = '#undef ALPHA_TO_COVERAGE\n#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <common>', `#include <common>\n${LEAF_PARS}\nuniform sampler2D tLf, tLfN; uniform float uLfSnow, uLfMoon, uLfClose; uniform vec3 uLfMid;`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LEAF_LIGHT(flat))
      .replace('#include <map_fragment>', CUT + (flat ? '' : 'lfCut += 0.9 * smoothstep(7.5, 3.5, vViewPosition.z);') + /* glsl */`      // (close before the lens the tufts draw in, so that none lies over the line)
        float lfAl = clamp((lfA.a - lfCut) / max(fwidth(lfA.a), 0.04) + 0.5, 0.0, 1.0); if (lfAl < 0.10) discard; lfA.rgb /= max(lfA.a, 0.02);
        vec3 lfN = texture2D(tLfN, vLfUv).rgb * 2.0 - 1.0; lfTone = clamp(lfA.r + (vLf.y - 0.5) * 0.7, 0.0, 1.0); float lfFar = clamp(log2(max(length(fwidth(vLfUv * vec2(1024.0, 512.0))), 1.0)) * 0.4, 0.0, 1.0); lfSky = ${flat ? 'lfA.g * 1.30' : 'mix(lfA.g * 1.30, 0.68, 0.35 * lfFar) * (0.20 + 0.80 * vLf.x)'}; lfThin = lfA.b; lfWood = 1.0 - smoothstep(0.10, 0.24, lfA.r);${flat ? ' lfIn = mix(1.0, smoothstep(0.30, 0.92, vLfUv.y + 0.22 * (lfA.g - 0.45)), uLfClose); lfSky *= mix(0.30, 1.0, lfIn);      // (others stand round it: only its head is in the open)\n        float lfBark = 1.0; if (lfWood > 0.1) { vec2 q = vLfUv * vec2(1152.0, 512.0) * vec2(1.35, 0.10); q.x += 0.7 * sin(q.y * 0.9); vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1, 0), vec2(12.99, 78.23)), dot(i + vec2(0, 1), vec2(12.99, 78.23)), dot(i + vec2(1, 1), vec2(12.99, 78.23)))) * 43758.5); lfBark = 0.55 + 0.90 * mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }' : ''}
        vec3 lfNw = normalize(normalize(vLfS * lfN.x + vLfT * lfN.y + vLfF * lfN.z) * 0.70 + vLfO * 0.45); ${flat ? '' : 'lfOut = normalize((viewMatrix * vec4(vLfO, 0.0)).xyz);'} float lfOn = uLfSnow * smoothstep(0.15, 0.75, lfNw.y + (lfTone - 0.5) * 0.8) * smoothstep(0.2, 0.6, lfSky);
        diffuseColor = vec4(mix(mix(mix(vLfC * vec3(0.60, 0.84, 1.10), vLfC, 0.45 + 0.40 * lfTone), vec3(0.150, 0.116, 0.096)${flat ? ' * lfBark' : ''}, lfWood), vec3(0.86, 0.91, 1.0), lfOn), lfAl);`)
      .replace('#include <color_fragment>', '#undef USE_COLOR\n#include <color_fragment>').replace('#include <alphatest_fragment>', '')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(lfNw, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= mix(0.72, 1.50, smoothstep(-0.25, 0.85, lfNw.y)) * (0.50 + 0.90 * lfSky) * (0.62 + 0.76 * lfTone) * mix(vec3(1.0), vec3(1.2, 1.45, 1.75), uLfMoon * (1.0 - lfWood));
        float lfGreen = (1.0 - lfWood) * (1.0 - lfOn);
        // in the red light of evening a needle stays green: the crown is olive there and gold along its edge, never brown (one that is given a red or violet colour of its own keeps that)
        { float r = reflectedLight.directDiffuse.r + reflectedLight.indirectDiffuse.r, g = reflectedLight.directDiffuse.g + reflectedLight.indirectDiffuse.g, over = max(r - 0.60 * g, 0.0) * lfGreen * (1.0 - smoothstep(1.0, 1.3, vLfC.r / max(vLfC.g, 1e-3))) * (1.0 - uLfMoon) * (1.0 - 0.6 * smoothstep(0.03, 0.12, g)), k = 1.0 - over / max(r, 1e-4); reflectedLight.directDiffuse.r *= k; reflectedLight.indirectDiffuse.r *= k; reflectedLight.directDiffuse.g += 0.35 * over; }
        // by moonlight what faces the sky is seen as well, and a needle has hardly a colour of its own: no tree stands there black, and none looks withered in the red light of a comet (the painted woods do the same: grove.js)
        if (uLfMoon > 0.001) { reflectedLight.indirectDiffuse += uLfMid * (0.5 + 0.5 * lfNw.y) * (0.55 + 0.45 * lfSky) * (0.30 + 1.40 * lfTone) * 1.0 * uLfMoon * exp(-length(vViewPosition) / 140.0) * lfGreen;
          float k = 0.84 * uLfMoon * lfGreen; reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114)) * vec3(0.42, 1.03, 0.74), k); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, dot(reflectedLight.indirectDiffuse, vec3(0.299, 0.587, 0.114)) * vec3(0.42, 1.03, 0.80), k); }`)
      .replace('#include <opaque_fragment>', (flat ? 'outgoingLight *= mix(mix(vec3(0.30, 0.38, 0.48), vec3(0.50, 0.57, 0.65), uLfMoon), vec3(1.0), lfIn);' : '') + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => flat ? 'needles far' : 'needles'; m.userData.leaf = true;
    // (what it gives to the shadow map turns toward the sun the same way)
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.vertexColors = true;
    d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = lfLocal;').replace('void main() {', 'void main() {\n' + V.replace('color.b * 2.0 * lfK', 'color.b * 2.7 * lfK')); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LEAF_PARS}\nuniform sampler2D tLf;`).replace('#include <map_fragment>', CUT + ' if (lfA.a < lfCut) discard;'); }; d.customProgramCacheKey = () => flat ? 'needles far depth' : 'needles depth';
    DEPTH.set(m, d); return m;
  });
}
export const barkMat = (kind = 'sugi') => once('conifer bark ' + kind, () => { const [a, n] = kind === 'sugi' ? [SUGI, SUGI_N] : [MATSU, MATSU_N]; const m = new THREE.MeshStandardMaterial({ color: kind === 'sugi' ? 0xd6dce0 : 0xf2eeea, map: surface(a, { colour: true }), normalMap: surface(n), normalScale: new THREE.Vector2(1.25, 1.25), vertexColors: true, roughness: 0.95 }); m.onBeforeCompile = (s) => { s.fragmentShader = '#define LOOK_ROCK\n' + s.fragmentShader; }; m.customProgramCacheKey = () => 'conifer bark'; return m; });

// ---------------------------------------------------------------- building
class Tufts {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.far = []; this.near = []; this.count = 0; }
  // pts: four places along it. row 0: cedar, 1: pine; v 0 or 1: which of the two pictures; half: half as wide as the picture; sky, tone 0..1 (the card is only as wide as what is on it: its corners say in uv where they are on the picture, and the shader puts them there)
  add(pts, row, v, half, sky, tone) {
    const b = this.p.length / 3, e = 0.012, y0 = row ? 0 : 0.5, t = V3(), put = (P, x, y, cell) => { this.p.push(P.x, P.y, P.z); this.n.push(t.x, t.y, t.z); this.u.push((cell + clamp(x, e, 1 - e)) * 0.25, y0 + clamp(y, e, 1 - e) * 0.5); this.c.push(clamp(sky), clamp(tone), half * 0.5); }, box = (cell) => FILLED(cell * 0.25, y0, 0.25, 0.5);
    const [l, r] = box(v); for (let k = 0; k < 4; k++) { t.subVectors(pts[min(3, k + 1)], pts[max(0, k - 1)]).normalize(); const y = lerp(e, 1 - e, k / 3); put(pts[k], l, y, v); put(pts[k], r, y, v); }
    t.subVectors(pts[3], pts[0]).normalize(); const Q = V3().lerpVectors(pts[1], pts[2], 0.5), [l2, r2, b2, t2] = box(v + 2); put(Q, l2, b2, v + 2); put(Q, r2, b2, v + 2); put(Q, l2, t2, v + 2); put(Q, r2, t2, v + 2);
    const end = [b + 8, b + 9, b + 10, b + 9, b + 11, b + 10]; this.far.push(b, b + 1, b + 6, b + 1, b + 7, b + 6, ...end); for (let k = 0; k < 6; k += 2) this.near.push(b + k, b + k + 1, b + k + 2, b + k + 1, b + k + 3, b + k + 2); this.near.push(...end); this.count++;
  }
  // how much sky each sees among the others: what lies above it and further out takes light away, the more the nearer
  settle(axis, dark = 0.12) {
    const N = this.count, P = []; for (let i = 0; i < N; i++) { const o = (i * 12 + 4) * 3; P.push(V3(this.p[o] + this.p[o + 6], this.p[o + 1] + this.p[o + 7], this.p[o + 2] + this.p[o + 8]).multiplyScalar(0.5)); } const S = P.map((p, i) => { const m = axis(p.y), O = V3(p.x - m.x, 0, p.z - m.z); O.y = max(0.5, O.length() * 0.9); O.normalize(); let s = 0; for (let j = 0; j < N; j++) { if (j === i) continue; const q = P[j], x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d2 = x * x + y * y + z * z; if (d2 > 9) continue; const c = (x * O.x + y * O.y + z * O.z) / sqrt(d2 + 1e-6), w = this.c[j * 36 + 2]; if (c > 0) s += c * w * w / (d2 + 0.10); } return Math.exp(-s * 0.62); });
    const L = [...S].sort((a, b) => a - b), lo = L[floor(N * 0.04)], hi = L[floor(N * 0.94)]; S.forEach((q, i) => { const k = lerp(dark, 1, smooth((q - lo) / (hi - lo + 1e-6))); for (let v = 0; v < 12; v++) this.c[(i * 12 + v) * 3] = clamp(this.c[(i * 12 + v) * 3] * k); }); return this;
  }
  // (every other one comes first: that many are enough for a shadow, each drawn wider)
  geo(reach) { const g = new THREE.BufferGeometry(), F = [[], []]; for (let i = 0; i < this.far.length; i += 12) F[i / 12 & 1].push(...this.far.slice(i, i + 12)); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex([...F[0], ...F[1], ...this.near]); g.computeBoundingSphere(); g.boundingSphere.radius += reach; g.userData.parts = { few: { start: 0, count: F[0].length }, far: { start: 0, count: this.far.length }, near: { start: this.far.length, count: this.near.length } }; g.setDrawRange(this.far.length, this.near.length); return g; }
}
export class Wood {
  // (rough: how much of the index is a stem of its own for far off, with fewer sides: it comes first)
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.j = []; this.rough = null; }
  // a stem through pts, rad[k] thick at each: turns: how often the bark goes round, high: metres up of one picture; swell(a, k): its flutes; tint(a, k): [r, g, b]; fine: left out far off
  stem(pts, rad, { sides = 8, turns = 1, high = 3, swell = null, tint = null, v0 = 0, fine = false } = {}) {
    const b = this.p.length / 3, n = pts.length, P = [], t = V3(), x = V3(), z = V3(); let run = v0; const q = pts[1].clone().sub(pts[0]).normalize(); x.set(Math.abs(q.x) > 0.9 ? 0 : 1, 0, Math.abs(q.x) > 0.9 ? 1 : 0); x.addScaledVector(q, -x.dot(q)).normalize();
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); x.addScaledVector(t, -x.dot(t)).normalize(); z.crossVectors(x, t); if (k) run += pts[k].distanceTo(pts[k - 1]); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, R = rad[k] * (swell ? swell(a, k) : 1), w = V3().copy(pts[k]).addScaledVector(x, cos(a) * R).addScaledVector(z, sin(a) * R); P.push(w); this.p.push(w.x, w.y, w.z); this.u.push(j / sides * turns, run / high); const c = tint ? tint(a, k) : [1, 1, 1]; this.c.push(...c); } }
    const at = (k, j) => P[k * (sides + 1) + (j + sides) % sides], d = V3(), e = V3(); for (let k = 0; k < n; k++) for (let j = 0; j <= sides; j++) { d.subVectors(at(k, j + 1), at(k, j - 1)); e.subVectors(at(min(n - 1, k + 1), j), at(max(0, k - 1), j)); d.cross(e).normalize(); const o = V3().subVectors(at(k, j), pts[k]); if (d.dot(o) < 0) d.negate(); this.n.push(d.x, d.y, d.z); }
    for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) { const a = b + k * (sides + 1) + j, c = a + sides + 1; (fine ? this.j : this.i).push(a, c, a + 1, a + 1, c, c + 1); }
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex([...this.i, ...this.j]); g.computeBoundingSphere(); const n = this.i.length, m = this.rough ?? n; g.userData.parts = { far: { start: 0, count: m }, near: { start: this.rough ?? 0, count: n - (this.rough ?? 0) + this.j.length } }; if (this.rough) g.setDrawRange(m, n - m + this.j.length); return g; }
}
// near, every tuft bends with its bough; further off it is a straight piece
const BALL = new THREE.Sphere();
export function byDistance(o, near = 34) {
  let was = null; const put = (g, q) => { was = g.drawRange; g.drawRange = q; }, back = (g) => { if (was) { g.drawRange = was; was = null; } };
  o.onBeforeRender = function (r, s, cam, g) { const P = g.userData.parts || o.geometry.userData.parts, b = this.isInstancedMesh ? this.boundingSphere : g.boundingSphere; if (!P || g.drawRange.count === 0) return; BALL.copy(b).applyMatrix4(this.matrixWorld); if (BALL.center.distanceTo(cam.position) - BALL.radius > near) put(g, P.far); };
  o.onAfterRender = (r, s, c, g) => back(g); o.onBeforeShadow = (r, q, c1, c2, g) => { const P = g.userData.parts || o.geometry.userData.parts; if (P && g.drawRange.count) put(g, P.few || P.far); }; o.onAfterShadow = (r, q, c1, c2, g) => back(g);
  // (the same in numbers, for engine/batch.js: it draws all trees of one shape together. plain: metres are metres, whatever the tree's size)
  const P = o.geometry.userData.parts; if (P) { o.onBeforeRender.levels = Object.assign([[P.near.start, P.near.count, near], [P.far.start, P.far.count, Infinity]], { plain: true }); o.onBeforeShadow.shade = P.few || P.far; } return o;
}
function tree(G, kind, o) { const g = new THREE.Group(), w = byDistance(mesh(G.wood, barkMat(kind)), o.near), m = needleMat(kind, o), l = byDistance(mesh(G.leaves, m), o.near); w.name = 'stem'; l.name = 'crown'; l.receiveShadow = o.shade ?? false; l.customDepthMaterial = DEPTH.get(m); g.add(w, l); g.name = kind; return g; }

// ---------------------------------------------------------------- the cedar
// where its stem runs, and how thick it is: mid(y), R(y); y0: where the living boughs begin
export function stemLine({ seed = 1, height: H = 22, bole = 0.42, girth = H * 0.0185 } = {}) {
  const r = rng(seed * 7 + 3), ph = r() * 6, top = H * 0.985, y0 = H * bole, bend = (0.10 + 0.16 * r()) * H / 22; return { r, ph, top, y0, mid: (y) => V3(bend * (sin(y * 0.16 + ph) - sin(ph)), y, bend * (cos(y * 0.13 + ph * 2) - cos(ph * 2))),
    R: (y) => girth * (1 - 0.42 * clamp(y / H) - 0.56 * smooth((y - y0 * 0.8) / (top - y0 * 0.8)) * clamp(y / H + 0.2)) + 0.012 };
}
// from: its stem is drawn from so many metres up (what is below comes from somewhere else: models/oldcedar.js); near: nearer than so many metres to its crown every tuft bends with its bough (34)
export function sugi(o = {}) {
  const { seed = 1, height: H = 22, bole = 0.42, wide = H * 0.104, girth = H * 0.0185, rich = 1, from = -0.6 } = o;
  return tree(once(['sugi', seed, H, bole, wide, girth, rich, from].join(), () => {
    const T = new Tufts(), K = new Wood(), { r, ph, top, y0, mid, R } = stemLine({ seed, height: H, bole, girth });
    // the stem: flutes at its foot that run out into roots, moss on them on one side
    { const Y = [-0.6, 0, 0.18, 0.45, 0.85, 1.4, 2.2, 3.4, 5.2, 7.6].filter(y => y > from + 0.05); if (from > -0.55) Y.unshift(from); else Y.unshift(-0.6); while (Y[Y.length - 1] < top - 3.4) Y.push(Y[Y.length - 1] + 2.8); Y.push(top); const n = 5 + floor(r() * 2), a1 = r() * 6, a2 = r() * 6, wet = r() * 6, k0 = girth / 0.4;
      const foot = (y) => 0.62 * Math.exp(-max(0, y + 0.1) / (0.42 * k0)) + 0.16 * Math.exp(-max(0, y) / (1.5 * k0)); const v0 = r() * 3; for (const sides of [8, 14]) { K.stem(Y.map(mid), Y.map(R), { sides, turns: max(1, round(TAU * girth)), high: 3, v0,
        swell: (a, k) => 1 + foot(Y[k]) * (0.55 + 0.62 * cos(a * n + a1 + 0.9 * sin(a + a2))) + 0.045 * sin(a * 3 + a2 + Y[k] * 0.5), tint: (a, k) => { const y = Y[k], low = clamp(0.42 + 0.58 * smooth((y + 0.1) / 0.8)), m = 0.75 * smooth((1.7 + 0.8 * sin(a * 2 + a1) - y) / 1.8) * (0.55 + 0.45 * cos(a - wet)), up = (0.95 + 0.10 * sin(y * 0.9 + a * 2 + ph)) * lerp(1, 0.26, smooth((y - y0 + 0.4) / 2.2)); return [low * up * lerp(0.92, 0.58, m), low * up * lerp(0.90, 0.92, m), low * up * lerp(0.90, 0.46, m)]; } }); K.rough ??= K.i.length; } }
    // boughs. f: how far up the crown, 0..1; s: how far out on the bough. Each ends in a clump of tufts, one ahead, some to both sides, some up, and low in the crown some that hang
    // (out: how far they reach there: widest a fifth of the way up, a blunt point above, and lumps and hollows all over)
    const L = top - y0, n1 = r() * 6, n2 = r() * 6, out = (f, a = null) => (wide * (1 - f) ** 0.64 * (0.66 + 0.34 * smooth(f / 0.18)) + 0.10) * (a === null ? 1 : 1 + 0.17 * sin(f * L * 1.1 + n1 + 1.6 * sin(a + n2)) + 0.12 * sin(f * L * 2.3 + 2 * a + n2)); let a = r() * TAU;
    const bough = (y, f, a, l) => { const d = V3(cos(a), 0, sin(a)), s0 = R(y) * 0.8, base = mid(y), up = lerp(-0.12, 1.15, f ** 1.6) + (r() - 0.5) * 0.18, sag = lerp(0.17, 0.02, f), lift = lerp(0.30, 0.12, f), at = (s) => V3(0, l * (up * s - sag * sin(PI * min(1, s * 0.95)) + lift * s * s * s), 0).addScaledVector(d, s0 + l * s).add(base);
      const mood = 0.44 + 0.22 * r() + 0.06 * f, D = clamp(l * 0.80, 0.66, 1.35) * rich ** -0.22, tuft = (p, e, z, curl, open, tone = mood) => { const q = [0, 1, 2, 3].map(k => { const t = k / 3; return p.clone().addScaledVector(e, z * t * 0.97).add(V3(0, z * curl * t * t, 0)); }); T.add(q, 0, floor(r() * 2), z / 2 * (1.10 + 0.14 * r()), open, tone + 0.10 * (r() - 0.5)); };
      const along = (s, turn, lift) => { const w = a + turn; return V3(cos(w) * cos(lift), sin(lift), sin(w) * cos(lift)); }, k = lerp(-0.10, 0.95, f);
      tuft(at(1.02 - 0.72 * D / l), at(1).sub(at(0.8)).normalize(), D, 0.05, 1);
      const n = max(2, round((l - 0.25) / 0.42 * rich ** 0.5)); let side = r() < 0.5 ? -1 : 1; for (let j = 0; j < n; j++) { const s = lerp(0.92, 0.34, (j + 0.35 * r()) / n); side = -side; tuft(at(s), along(s, side * (0.62 + 0.55 * r()), k + 0.25 * (r() - 0.6)), clamp(D * (0.72 + 0.34 * r()), 0.5, 1.2), 0.24, 0.96); }
      if (l > 0.9) tuft(at(0.60 + 0.25 * r()), along(0, (r() - 0.5) * 1.6, k + 0.75 + 0.3 * r()), clamp(D * 0.80, 0.5, 1.0), 0.05, 1.08, mood + 0.05); if (l > 1.2 && f < 0.7) tuft(at(0.55 + 0.35 * r()), along(0, (r() - 0.5) * 1.3, -0.55 - 0.5 * r()), D * 0.72, 0.10, 0.85, mood - 0.08);
      if (l > 0.8) tuft(at(0.02 + 0.1 * r()), along(0, (r() - 0.5) * 1.5, 0.35 + 0.5 * r()), clamp(l * 0.8, 0.7, 1.7), 0.05, 0.9, mood - 0.10);       // (and one close to the stem, in the dark: a crown is not looked through)
      if (f < 0.42) K.stem([base, at(0.38), at(0.78)], [0.030 + 0.012 * l, 0.022 + 0.007 * l, 0.008], { sides: 3, high: 3, fine: true, tint: () => [0.52, 0.47, 0.45] }); };
    for (let y = y0; y < top - 0.35;) { const f = (y - y0) / L; a += 2.39996 + (r() - 0.5) * 0.5; bough(y, f, a, out(f, a) * (0.76 + 0.34 * r())); y += lerp(0.28, 0.155, f) / rich * (0.75 + 0.5 * r()) * (wide / 2.15) ** 0.5; }
    // the leader, and what stands round it: a crown ends in a point, never in a stick
    for (const [q, w, z] of [[0, 0, 1.05], [2.1, 0.34, 0.80], [4.2, 0.30, 0.84], [5.6, 0.40, 0.74]]) { const b = mid(top - (w ? 0.75 : 0.55)), e = V3(cos(q + ph) * w, 1, sin(q + ph) * w).normalize(); T.add([0, 1, 2, 3].map(k => b.clone().addScaledVector(e, z * k / 3)), 0, floor(r() * 2), z / 2 * 0.86, 0.95, 0.62); }
    // below the crown the stubs of old boughs, some with a last green end
    for (let i = 0, n = round(L * bole * 1.6); i < n; i++) { const y = lerp(2.6, y0 - 0.2, (i + r()) / n), w = r() * TAU, l = 0.14 + 0.75 * r() ** 2 * clamp(y / y0 + 0.2), e = V3(cos(w), 0.12 - 0.5 * r(), sin(w)).normalize(), b = mid(y).addScaledVector(e, R(y) * 0.7); K.stem([b, b.clone().addScaledVector(e, l * 0.6 + 0.12), b.clone().addScaledVector(e, l + 0.12).add(V3(0, -0.10 * l, 0))], [0.034, 0.022, 0.006], { sides: 3, high: 3, fine: true, tint: () => [0.66, 0.62, 0.60] }); }
    return { wood: K.geo(), leaves: T.settle(mid).geo(0.8), tufts: T.count };
  }), 'sugi', o);
}

// ---------------------------------------------------------------- the pine
export function matsu(o = {}) {
  const { seed = 1, height: H = 9, kind = 'red', lean = 0.35, bole = 0.44, wide = H * 0.40, girth = 0.045 + H * 0.0145 } = o;
  return tree(once(['matsu', seed, H, kind, lean, bole, wide, girth].join(), () => {
    const r = rng(seed * 13 + 5), T = new Tufts(), K = new Wood(), a0 = r() * TAU, ph = r() * 6, D = V3(cos(a0), 0, sin(a0)), E = V3(-D.z, 0, D.x), wob = 0.045 + 0.03 * r(), ORANGE = kind === 'red' ? [1.32, 0.82, 0.60] : [0.86, 0.80, 0.80], LOW = [0.94, 0.90, 0.88];
    // t 0..1 up the stem; it leans, and bends back again and again
    const mid = (t) => V3(0, H * 0.93 * t, 0).addScaledVector(D, H * (lean * 0.34 * max(0, t) ** 1.3 + wob * (sin(t * 6.2 + ph) - sin(ph)) * min(1, t * 2))).addScaledVector(E, H * wob * 0.8 * (cos(t * 5.1 + ph * 2) - cos(ph * 2)) * min(1, t * 2)), R = (t) => girth * (1 - 0.86 * t ** 0.9) + 0.012;
    { const N = 13, t = Array.from({ length: N + 3 }, (_, i) => i < 3 ? [-0.05, 0, 0.022][i] : 0.022 + (i - 2) / N * 0.978), n = 5, a1 = r() * 6; K.stem(t.map(mid), t.map(q => R(max(0, q))), { sides: 11, turns: max(1, round(TAU * girth / 0.8)), high: 0.8, swell: (a, k) => 1 + 0.75 * Math.exp(-max(0, t[k] * H + 0.1) / 0.28) * (0.6 + 0.6 * cos(a * n + a1)), tint: (a, k) => { const u = smooth((t[k] - 0.30 + 0.06 * sin(a * 2)) / 0.32), l = 0.55 + 0.45 * smooth((t[k] * H + 0.1) / 0.5); return [0, 1, 2].map(i => l * lerp(LOW[i], ORANGE[i], u)); } }); }
    const tint = () => ORANGE.map(c => c * 0.88), pad = (c, Rp, from) => { const n = round(7 + 15 * Rp * Rp + 5 * Rp), g = r() * TAU; for (let i = 0; i < n; i++) { const q = sqrt((i + 0.4) / n) * (0.92 + 0.16 * r()), a = g + i * 2.39996, b = V3(cos(a) * q * Rp, Rp * (0.26 * (1 - q * q) - 0.10) + (r() - 0.5) * 0.10, sin(a) * q * Rp).add(c), e = V3(cos(a) * q * 0.95 + (r() - 0.5) * 0.3, 1, sin(a) * q * 0.95 + (r() - 0.5) * 0.3).normalize(), z = 0.54 + 0.20 * r();
        T.add([0, 1, 2, 3].map(k => b.clone().addScaledVector(e, z * k / 3).add(V3(0, 0.05 * (k / 3) ** 2, 0))), 1, floor(r() * 2), z / 2, 1, 0.44 + 0.20 * r()); if (i % 3 === 0) K.stem([from, from.clone().lerp(b, 0.55).add(V3(0, -0.05 * Rp, 0)), b.clone().addScaledVector(e, 0.06)], [0.026, 0.017, 0.008], { sides: 3, high: 0.8, fine: true, tint }); } };
    const n = 9 + floor(r() * 3); let a = r() * TAU; for (let j = 0; j < n; j++) { const u = (j + 0.2 + 0.5 * r()) / n, t = lerp(bole, 0.985, u ** 0.9), b = mid(t); a += 2.39996 + (r() - 0.5) * 0.6; const l = wide * (1 - 0.80 * u ** 1.9) * (0.72 + 0.40 * r()) * (j === 0 ? 0.8 : 1), d = V3(cos(a), 0, sin(a)), e = V3(-d.z, 0, d.x), z = r() * 6, rise = lerp(0.02, 0.34, u) + 0.10 * (r() - 0.5), at = (s) => b.clone().addScaledVector(d, l * s).addScaledVector(e, l * 0.10 * (sin(s * 5 + z) - sin(z))).add(V3(0, l * (rise * s + 0.07 * (sin(s * 6.5 + z * 2) - sin(z * 2)) + 0.10 * s * s), 0));
      const th = R(t) * 0.62; K.stem([0, 0.18, 0.4, 0.62, 0.82, 1].map(at), [1, 0.86, 0.68, 0.5, 0.36, 0.22].map(k => th * k + 0.008), { sides: 6, turns: 1, high: 0.8, tint });
      const Rp = clamp(l * 0.42, 0.42, 1.25); pad(at(1).add(V3(0, 0.10, 0)), Rp * (0.85 + 0.25 * r()), at(0.96)); if (l > 1.5) for (const s of [0.66, 0.44].slice(0, l > 2.6 ? 2 : 1)) { const side = r() < 0.5 ? -1 : 1, c = at(s).addScaledVector(e, side * Rp * (0.75 + 0.3 * r())).add(V3(0, 0.16 + 0.12 * r(), 0)); K.stem([at(s - 0.04), at(s).lerp(c, 0.6).add(V3(0, 0.03, 0)), c], [th * 0.42 + 0.01, th * 0.28 + 0.008, 0.014], { sides: 4, high: 0.8, tint }); pad(c, Rp * (0.68 + 0.25 * r()), c.clone().add(V3(0, -0.06, 0))); } }
    pad(mid(1).add(V3(0, 0.12, 0)), clamp(wide * 0.26, 0.4, 0.9), mid(0.97));
    return { wood: K.geo(), leaves: T.settle(y => mid(y / (H * 0.93)), 0.20).geo(0.5), tufts: T.count };
  }), 'matsu', o);
}

// ---------------------------------------------------------------- a wood of them
// places: [[x, y, z, turn, scale], ...]. shadow: the crowns throw one too (for trees with open ground round them); hard: the stems can be crashed into
export function conifers(W, o, places, { shadow = false, hard = true } = {}) {
  const D = o.getObjectByName('crown').customDepthMaterial, L = W.many(o, places); for (const m of L) if (m.material.userData.leaf) { m.castShadow = shadow; m.receiveShadow = false; m.customDepthMaterial = D; } else if (hard) m.userData.hard = { name: o.name }; return L;
}

// ---------------------------------------------------------------- far trees
// one picture each, two triangles: for whatever stands more than some thirty metres away. The pictures are taken of the trees above (tex/src/conifers.html),
// and lit the same way. which 0..1; bare: a cedar out of a wood, no boughs on its lower half; close: how closely others stand round it (0 it stands alone, 1 a thick wood: dark up to the head). Give it to W.many(..., { shadow: false })
export function farConifer(kind = 'sugi', which = 0, height = 20, { bare = false, colour = HUE[kind], snow = 0, close = bare ? 0 : 0.7 } = {}) {
  const c = (kind === 'sugi' ? (bare ? 0 : 2) : 4) + which % 2, tall = STANDS.high[c], k = height / (tall - 0.8), h = tall * k, x0 = STANDS.at[c], x1 = STANDS.at[c + 1], w = h * (x1 - x0) / STANDS.h, e = 0.004;
  // (it begins just at the ground: the whole picture has one depth, and what it showed of the stem below would lie on the slope before it)
  const g = once(['farconifer', c, height].join(), () => { const g = new THREE.PlaneGeometry(w, h - 0.32 * k).translate(0, h / 2 - 0.24 * k, 0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, lerp(x0, x1, lerp(e, 1 - e, u.getX(i))) / STANDS.w, u.getY(i) || 0.32 * k / h); g.computeBoundingSphere(); g.boundingSphere.radius += w; return g; });
  const o = new THREE.Group(), m = mesh(g, needleMat(kind, { colour, snow, flat: true, close }), 0, 0, 0, false); m.receiveShadow = false; m.name = 'far ' + kind; o.add(m); o.name = 'far ' + kind; return o;
}
