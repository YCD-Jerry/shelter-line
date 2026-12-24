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
//   seed, height (metres), wide (how far its boughs reach), stems (1..4), bole (0..1: where it forks), lean (0..1) toward +x, rich (how full of leaves: 0.5 thin, 1 thick), hue (0 the last green, 0.17 yellow, 0.33 gold, 0.5 orange, 0.67 scarlet, 0.83 crimson, 1 wine)
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { LOOK } from '../engine/look.js';
import { pictures, cutout, surface } from '../places/pictures.js';

const { sin, cos, PI, min, max, round, sqrt, hypot, floor, abs, atan2 } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, UP = V3(0, 1, 0);
const rng = (s) => { let a = (s * 2654435761 + 17) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- the pictures
const [SPRAYS, SPRAYS_N, FLOOR, FLOOR_N, BARK, BARK_N, STAND, STAND_N, RUG, RUG_N] = await pictures(['maple', 'maple_n', 'maple_floor', 'maple_floor_n', 'bark_maple', 'bark_maple_n', 'maples', 'maples_n', 'maple_carpet', 'maple_carpet_n']);
// whole trees seen from the side, for those far off (tex/src/stands.html): at: where they stand in the picture (dots); high: how many metres of each it shows
export const STANDS = { w: 1920, h: 560, at: [0, 640, 1280, 1920], high: [8.2, 8.2, 8.2], of: [3, 14, 12].map(seed => ['maple', { seed, height: 7 }]) };
// a cell of a sheet: [left, bottom, wide] in parts of the sheet's width and height, and how many metres it shows
const SPRAY = [[0, 0.5, 0.5, 0.5, 0.52], [0.5, 0.5, 0.5, 0.5, 0.52], [0, 0, 0.5, 0.5, 0.52]], BOUGH = [0.5, 0, 0.5, 0.5, 1.06], HEAP = [0, 0, 0.5, 1, 1.0], ONE = [[0.5, 0.5, 0.25, 0.5, 0.104], [0.75, 0.5, 0.25, 0.5, 0.104], [0.5, 0, 0.25, 0.5, 0.104], [0.75, 0, 0.25, 0.5, 0.104]];
const at = (im, xs, ys) => ({ xs: xs.map(x => x * im.width), ys: ys.map(y => y * im.height) });
const sprays = () => once('maple sprays', () => { const c = (im) => at(im, [0, 0.5, 1], [0, 0.5, 1]); return [cutout(SPRAYS, c(SPRAYS)), cutout(SPRAYS_N, { ...c(SPRAYS_N), solid: true })]; }), ground = () => once('maple floor', () => { const c = (im) => at(im, [0, 0.5, 0.75, 1], [0, 0.5, 1]); return [cutout(FLOOR, c(FLOOR)), cutout(FLOOR_N, { ...c(FLOOR_N), solid: true })]; }), stands = () => once('maple stands', () => { const c = (im) => ({ ...at(im, STANDS.at.map(x => x / STANDS.w), [0, 1]), least: 3 }); return [cutout(STAND, c(STAND)), cutout(STAND_N, { ...c(STAND_N), solid: true })]; });

// the sprays as a lens shows them that looks at something further off: soft all over (hue of the leaves, sky, how much of it is twig, cover)
const blurred = () => once('maple blurred', () => { const { width: W0, height: H0, data: D } = SPRAYS, W = 512, k = max(1, W0 / W), H = round(H0 / k), N = W * H; let A = new Float32Array(N * 5); const O = new Uint8Array(N * 4), S = 2.7, K = Array.from({ length: 17 }, (_, i) => Math.exp(-((i - 8) ** 2) / (2 * S * S))), all = K.reduce((a, b) => a + b, 0), half = W / 2, tall = H / 2; if (W0 < W) return new THREE.DataTexture(new Uint8Array(4), 1, 1);
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const s = ((H0 - 1 - y) * W0 + x) * 4, o = (floor(y / k) * W + floor(x / k)) * 5, a = D[s + 3] / 255 / (k * k), w = clamp((D[s] / 255 - 0.90) / 0.07); A[o] += D[s] / 255 * a * (1 - w); A[o + 1] += a * (1 - w); A[o + 2] += D[s + 1] / 255 * a; A[o + 3] += a * w; A[o + 4] += a; }
  // (once along, once across, each picture for itself)
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const B = new Float32Array(N * 5); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = x < half ? 0 : half, cy = y < tall ? 0 : tall, o = (y * W + x) * 5; for (let i = 0; i < 17; i++) { const X = x + dx * (i - 8), Y = y + dy * (i - 8); if (X < cx || X >= cx + half || Y < cy || Y >= cy + tall) continue; const q = (Y * W + X) * 5, w = K[i] / all; for (let c = 0; c < 5; c++) B[o + c] += A[q + c] * w; } } A = B; }
  for (let i = 0; i < N; i++) { const o = i * 5, x = i % W % half, y = floor(i / W) % tall, rim = smooth(min(x, half - 1 - x, y + 6, tall - 1 - y) / 16), a = A[o + 4]; O[i * 4] = 255 * clamp(A[o] / max(A[o + 1], 1e-4)); O[i * 4 + 1] = 255 * clamp(A[o + 2] / max(a, 1e-4)); O[i * 4 + 2] = 255 * clamp(A[o + 3] / max(a, 1e-4)); O[i * 4 + 3] = 255 * clamp(a * 1.12 * rim); }
  const t = new THREE.DataTexture(O, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });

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
  // (out of focus it always shows its whole width; one that would point at the lens leans over the way it already leans: end on it would be a blot)
  if (uMpSoftV > 0.5) { vec3 v = normalize(cameraPosition - mpO), o = mpO - mpA0 * (aAxis.w * 1.27 * mpK); float d = dot(mpA0, v), e = clamp(d, -0.45, 0.45), l = dot((mpM * vec4(position, 1.0)).xyz - o, mpA0); mpT = normalize(mpA0 - v * d + vec3(0.0, -0.02, 0.0)) * sqrt(1.0 - e * e) + v * e; mpP = o + mpT * l; mpS = normalize(cross(mpT, v) + vec3(1e-4)); mpU = cross(mpS, mpT); }
  bool mpRib = uv.x < -1.0; if (mpRib) { mpP = (mpM * vec4(position, 1.0)).xyz; mpT = normalize(mat3(mpM) * normal); mpU = normalize(cameraPosition - mpP); mpS = normalize(cross(mpT, mpU)); }
  vec2 mpC = fract(uv * uMpGrid) * 2.0 - 1.0; if (mpRib) mpC.x = fract(uv.x) < 0.5 ? -1.0 : 1.0; float mpPh = dot(mpP, vec3(0.9, 0.5, 0.7));
  vec3 mpW = mpP + mpS * (mpC.x * mpH);
  mpW += vec3(uMpWind.x, 0.0, uMpWind.y) * (uMpSway * min(1.0, length(position.xz) * 0.5) * (sin(uMpT * 1.3 + mpPh * 0.5) + 0.5 * sin(uMpT * 2.3 + mpPh)) * 0.035) + mpU * (uMpSway * mpC.x * sin(uMpT * 2.9 + mpPh * 3.0) * 0.018);
  mpW = mix(mpRib ? mpP : mpO, mpW, uMpSoftV > 0.5 ? 1.0 : smoothstep(1.5, 2.6, distance(mpO, cameraPosition)));      // (what comes too near to the lens draws in)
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
  vec3 mpW = mpM[3].xyz + (mpS * position.x + mpT * position.y) * mpK, mpLocal = transpose(mat3(mpM)) * (mpW - mpM[3].xyz) / mpK2; vMpUv = uv; vMp = vec3(color.xy, (fract(mpH2.x * 7.13 + mpH2.y * 3.71) - 0.5) * uMpOwn); vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
// on the ground: where it was laid, drawn a hand's breadth nearer than it is, or the ground's own facets would cut through it
const FLOOR_V = /* glsl */`
  vec3 mpW = (modelMatrix * vec4(position, 1.0)).xyz; mpW += normalize(cameraPosition - mpW) * 0.05; vec3 mpU = normalize(normal), mpT = normalize(aAxis.xyz), mpS = normalize(cross(mpT, mpU)); mpT = cross(mpU, mpS);
  vec3 mpLocal = (inverse(modelMatrix) * vec4(mpW, 1.0)).xyz; vMpUv = uv; vMp = color; vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
// a whole floor of them: the ground's own sheet once more, a hair above it; the leaves are laid out dot by dot (below)
const CARPET_V = /* glsl */`
  vec3 mpW = (modelMatrix * vec4(position, 1.0)).xyz; vec3 mpU = normalize(normal), mpS = normalize(vec3(1.0, 0.0, 0.0) - mpU * mpU.x), mpT = cross(mpS, mpU);
  vec3 mpLocal = position; vMpUv = (mpW.xz - uMpDrift * uMpT) / (uMpHigh * 1.2); vMp = color; vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
// two layers of the painted square, the lower one turned and darker. Every leaf has its number: where few lie only the low ones are shown, each of them whole
const CARPET_F = /* glsl */`
  if (vMp.x < 0.01) discard; float mpNo = texture2D(tMp, vMpUv * 0.071 + 0.3, 5.0).r * 0.55 + texture2D(tMp, vMpUv * 0.023 + 0.6, 6.0).g * 0.45; mpNo = clamp((mpNo - 0.56) * 7.0 + 0.5, 0.0, 1.0); float mpD = vMp.x + (mpNo - 0.5) * 1.5 * vMp.x * (1.0 - vMp.x) * 2.0, mpFar = smoothstep(1.5, 5.0, log2(max(length(fwidth(vMpUv)) * 1024.0, 1.0)));
  vec4 mpA = vec4(0.0); vec3 mpN = vec3(0.0); float mpOld = 0.0;
  for (int k = 0; k < 2; k++) { float fk = float(k), an = 0.4 + fk * 2.1, ca = cos(an), sa = sin(an); mat2 R = mat2(ca, sa, -sa, ca); vec2 uv = R * vMpUv * (1.0 - 0.13 * fk) + fk * vec2(0.37, 0.81); vec4 A = texture2D(tMp, uv, -0.6);
    float d = mpD * (1.06 - 0.10 * fk), few = 1.0 - smoothstep(0.03, 0.05, A.b - (floor(d * 12.0) + 0.5) / 12.0), many = smoothstep(-0.10, 0.10, d * 1.1 - texture2D(tMp, uv * 0.17 + 0.2).b * 0.8 - 0.05), a = smoothstep(0.30, 0.62, mix(A.a, 1.0, mpFar)) * mix(few, many, mpFar) * (1.0 - mpA.a); if (a < 0.004) continue;
    vec3 n = texture2D(tMpN, uv, -0.6).rgb * 2.0 - 1.0; n.xy = n.xy * R; mpA.rgb += vec3(A.r, A.g * (1.0 - 0.38 * fk), 0.0) * a; mpN += n * a; mpOld += a * clamp(smoothstep(0.62, 1.0, A.b) * 0.75 * (1.0 - 0.6 * mpFar) + 0.22 * fk, 0.0, 1.0); mpA.a += a; if (mpA.a > 0.97) break; }
  float mpAl = mpA.a; if (mpAl < 0.10) discard; mpA.rgb /= mpA.a; mpN /= mpA.a; mpOld /= mpA.a; mpA.r += (mpNo - 0.5) * 0.20 + (texture2D(tMp, vMpUv * 0.083 + 0.1, 4.0).b - 0.40) * 0.38; mpVein = mpN.z; mpN.z = sqrt(max(0.05, 1.0 - dot(mpN.xy, mpN.xy))); vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z);`;
// in the air: down slowly, from side to side, turning over and over; gone where the ground is, there again at the top
const FALL_V = /* glsl */`
  vec3 mpO = (modelMatrix * vec4(aMid, 1.0)).xyz; float mpA = fract(aAxis.x * 0.5 + 0.5), mpB = fract(aAxis.y * 0.5 + 0.5), mpC1 = fract(aAxis.z * 0.5 + 0.5), mpH = color.b, mpY = mod(mpO.y - uMpT * (0.42 + 0.30 * mpA), uMpHigh), mpP1 = uMpT * (0.7 + 0.6 * mpB) + mpC1 * 6.28;
  mpO = vec3(mpO.x + sin(mpP1) * (0.35 + 0.3 * mpA) + uMpWind.x * (uMpHigh - mpY) * 0.22, color.r * 200.0 - 100.0 + mpY, mpO.z + cos(mpP1 * 0.8 + mpA * 6.0) * 0.35 + uMpWind.y * (uMpHigh - mpY) * 0.22); mpH *= smoothstep(0.0, 0.5, mpY) * smoothstep(0.0, 0.8, uMpHigh - mpY);
  float mpG = uMpT * (0.9 + 1.4 * mpC1) + mpB * 6.28, mpE = 0.9 * sin(mpP1 + 0.8) + mpA; vec3 mpT = vec3(cos(mpG) * cos(mpE), sin(mpE), sin(mpG) * cos(mpE)), mpS = normalize(vec3(-sin(mpG), 0.35 * sin(mpP1 * 1.3), cos(mpG))), mpU = normalize(cross(mpS, mpT)); mpS = cross(mpT, mpU);
  vec3 mpW = mpO + (mpS * position.x + mpT * position.y) * mpH, mpLocal = (inverse(modelMatrix) * vec4(mpW, 1.0)).xyz; vMpUv = uv; vMp = vec3(1.0, color.g, 0.0); vMpS = mpS; vMpT = mpT; vMpU = mpU;`;
const PARS = 'varying vec2 vMpUv; varying vec3 vMp; varying vec3 vMpS, vMpT, vMpU;';
// from the last green over yellow, gold, orange, scarlet and crimson to wine: in the light, and in the shade of other leaves
const HUES = /* glsl */`
const vec3 MPL[7] = vec3[7](vec3(0.33, 0.41, 0.045), vec3(0.70, 0.53, 0.050), vec3(0.83, 0.40, 0.030), vec3(0.82, 0.185, 0.022), vec3(0.66, 0.052, 0.018), vec3(0.40, 0.015, 0.022), vec3(0.21, 0.007, 0.038));
const vec3 MPD[7] = vec3[7](vec3(0.15, 0.22, 0.026), vec3(0.54, 0.34, 0.028), vec3(0.68, 0.235, 0.020), vec3(0.58, 0.078, 0.016), vec3(0.36, 0.017, 0.018), vec3(0.20, 0.006, 0.022), vec3(0.10, 0.004, 0.036));
vec3 mpHue(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPL[i], MPL[i + 1], h - float(i)); }
vec3 mpDim(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPD[i], MPD[i + 1], h - float(i)); }`;
// how the light falls on them: in shapes, as one would paint it; what falls on the far side comes through, warmer
const LEAF_LIGHT = /* glsl */`
float mpSky, mpThin, mpWood, mpVein, mpSun = 1.0, mpLow = 0.0; vec3 mpGlow, mpDeep, mpLitC;
void RE_Direct_Maple(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction), open = 0.12 + 1.02 * mpSky; vec3 E = directLight.color * RECIPROCAL_PI;
  float k = nl * open, k1 = smoothstep(-0.05, 0.28, k), k2 = smoothstep(0.48, 0.84, k + 0.10 * mpVein) * (1.0 - mpWood);
  reflectedLight.directDiffuse += E * mix(material.diffuseColor, mpLitC, k2) * k1 * (0.50 + 0.30 * k2) * mix(mix(vec3(0.46, 0.33, 0.26), vec3(0.10, 0.07, 0.07), mpLow), vec3(1.0 + 0.55 * mpLow), mpSun);        // (mpLow: on the ground)
  // (what comes through goes through several: a crown against the sun glows down to its lowest plate, the more so the nearer we look to the sun)
  float b = -nl * (0.42 + 0.70 * mpSky), b1 = smoothstep(-0.09, 0.28, b), b2 = smoothstep(0.32, 0.78, b), fw = smoothstep(-0.1, 0.95, dot(-geometryViewDir, directLight.direction));
  reflectedLight.directDiffuse += E * mpGlow * mix(vec3(0.98, 0.66, 0.70), vec3(1.05, 1.16, 1.10), b2) * (0.36 * b1 + 0.60 * b2) * (1.0 + 0.18 * fw) * mpThin * (1.0 - mpWood) * (1.0 + 0.30 * mpVein) * mix(vec3(0.56, 0.32, 0.20) * (0.40 + 0.60 * mpSky), vec3(1.18), mpSun);
  // (within a crown light comes from everywhere, through other leaves, warmer with each: no leaf in there is black)
  reflectedLight.directDiffuse += E * mpGlow * mix(vec3(0.80, 0.30, 0.26), vec3(1.0, 0.86, 0.70), mpSky) * (0.09 + 0.24 * mpSky) * (0.88 + 0.12 * nl) * (0.50 + 0.50 * mpThin) * (1.0 + 0.35 * mpVein) * (1.0 - 0.8 * mpSun) * (1.0 - mpWood);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Maple`;
const DEPTH = new WeakMap(), CUT = 'vec4 mpA = texture2D(tMp, vMpUv, -0.5); float mpCut = 0.46;';
// kind: 'spray' and 'one' (on a tree), 'stand' (a whole one on a picture), 'floor', 'carpet', 'fall', 'soft' (out of focus; sun, until: see softBough). hue: of the whole tree; own: how far one tree differs from the next; tip: how much a spray turns to us; high: how far a leaf falls (metres), or, for the carpet, how much larger than life its leaves are
export function leafMat({ kind = 'spray', hue = 0.55, own = 0.11, tip = kind === 'one' ? 0.9 : 0.5, sway = 1, high = 9, sun = 0.25, until = 9, drift = null, close = 0.7 } = {}) {
  return once(['maple leaves', kind, hue, own, tip, sway, high, sun, until, drift, close].join(), () => {
    const soft = kind === 'soft', rug = kind === 'carpet', T = kind === 'spray' ? sprays() : kind === 'stand' ? stands() : soft ? [blurred(), null] : rug ? once('maple carpet', () => [surface(RUG), surface(RUG_N)]) : ground(), V = { spray: LEAF_V, one: LEAF_V, soft: LEAF_V, stand: FLAT_V, floor: FLOOR_V, carpet: CARPET_V, fall: FALL_V }[kind], U = { tMp: { value: T[0] }, tMpN: { value: T[1] }, uMpHue: { value: hue }, uMpOwn: { value: own }, uMpTip: { value: tip }, uMpSway: { value: sway }, uMpHigh: { value: high }, uMpSoft: { value: new THREE.Vector2(sun, until) }, uMpClose: { value: close }, uMpDrift: { value: new THREE.Vector2(...(drift || [0, 0])) }, uMpGrid: { value: kind === 'spray' || soft ? new THREE.Vector2(2, 2) : new THREE.Vector2(4, 2) }, uMpT: LOOK.uLkT, uMpWind: LOOK.uLkWind, uMpMoon: LOOK.uLkMoon };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, alphaTest: soft ? 0 : 0.01 }); if (soft) { m.transparent = true; m.depthWrite = false; } else m.alphaToCoverage = true; if (rug) { m.side = THREE.FrontSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
    const vert = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform float uMpOwn, uMpTip, uMpSway, uMpT, uMpHigh; uniform vec2 uMpWind, uMpGrid, uMpDrift; const float uMpSoftV = ${soft ? '1.0' : '0.0'}; ${kind === 'stand' || rug ? '' : 'attribute vec4 aAxis;'} ${kind === 'stand' || kind === 'floor' || rug ? '' : 'attribute vec3 aMid;'}`).replace('#include <beginnormal_vertex>', V + `\n vec3 objectNormal = ${kind === 'floor' || rug ? 'normal' : 'vec3(0.0, 1.0, 0.0)'};`).replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;'); };
    // what a dot of the picture says: hue (or wood), sky, how thin, which way it faces, its veins
    const READ = /* glsl */`
        float mpAl = clamp((mpA.a - mpCut) / max(fwidth(mpA.a), 0.04) + 0.5, 0.0, 1.0); if (mpAl < 0.10) discard; mpA.rgb /= max(mpA.a, 0.02); vec3 mpN = texture2D(tMpN, vMpUv).rgb * 2.0 - 1.0;
        ${kind === 'stand' ? `mpVein = 0.0; vec2 mpB = vec2(vMp.x * 2.0 - 1.0, vMp.y * 2.41 - 1.36); float mpBz = sqrt(max(0.02, 1.0 - dot(mpB, mpB)));
        vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z + 1.1 * (vMpS * mpB.x + vMpT * mpB.y + vMpU * mpBz));` : `mpVein = mpN.z; mpN.z = sqrt(max(0.05, 1.0 - dot(mpN.xy, mpN.xy))); vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z);
        ${kind === 'floor' ? '' : 'vec3 mpV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz); if (dot(vMpU, mpV) < 0.0) mpNw = -mpNw;       // (its underside)'}`}
        mpWood = smoothstep(0.90, 0.97, mpA.r);`;
    const TREE = /* glsl */`${kind === 'stand' ? `float mpUp = mix(1.0, smoothstep(0.42, 0.84, vMp.y + 0.26 * (mpA.g - 0.5) - 0.10 * abs(mpB.x)), uMpClose); mpSun = smoothstep(0.20, 0.72, mpA.g) * mpUp; mpSky = mpA.g * mix(0.12, 1.0, mpUp); mpThin = (0.30 + 0.70 * mpA.b) * mix(1.0, 0.45, mpBz * mpBz);` : 'mpSky = clamp(vMp.x * (0.45 + 0.70 * mpA.g), 0.0, 1.0); mpThin = 0.30 + 0.70 * mpA.b;'}
        float mpHu = uMpHue + vMp.z + ${kind === 'stand' ? '0.10 * (0.5 - mpUp)' : '(vMp.y - 0.5) * 0.70'} + (mpA.r - 0.50) * ${kind === 'stand' ? '0.70' : '0.54'} + 0.05 * (1.0 - mpSky); diffuseColor = vec4(mix(mpHue(mpHu), vec3(0.150, 0.092, 0.066) + 0.10 * mpDim(mpHu), mpWood), mpAl); mpGlow = mpHue(mpHu - 0.05); mpGlow *= vec3(1.55, 1.35, 1.0) * mix(1.0, 0.66, smoothstep(0.10, 0.50, mpGlow.g)); mpDeep = mix(mpDim(mpHu + 0.03 + 0.13 * smoothstep(0.16, 0.36, mpHu) * (1.0 - smoothstep(0.55, 0.75, mpHu))), diffuseColor.rgb, mpWood); mpLitC = mpHue(mpHu - 0.10) * 1.08 + vec3(0.02, 0.012, 0.006);`;       // (in the shade gold goes to orange: dark yellow would be mud)
    // (out of focus: a wash of its colour with the twigs in it as darker streaks; it opens before the lens and is gone from afar)
    const SOFT = /* glsl */`bool mpT0 = vMpUv.x < -1.0; vec4 mpA = mpT0 ? vec4(0.5, 0.3, 1.0, 1.0) : texture2D(tMp, vMpUv); if (mpT0) { float x = abs(fract(vMpUv.x) * 2.0 - 1.0); mpA.a = 0.62 * exp(-3.2 * x * x) * (1.0 - smoothstep(0.75, 1.0, x)) * smoothstep(0.0, 0.5, vMp.x); } float mpZ = vViewPosition.z;
        mpA.a *= smoothstep(0.35, 0.9, mpZ) * (1.0 - smoothstep(uMpSoft.y * 0.7, uMpSoft.y, mpZ)) ; if (mpA.a < 0.01) discard; mpVein = 0.0; mpWood = mpA.b * 0.85; mpSky = 0.25 + 0.75 * mpA.g; mpThin = 0.62; mpSun = uMpSoft.x; vec3 mpNw = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz); mpNw = normalize(mix(mpNw, vec3(0.0, 1.0, 0.0), 0.35));
        float mpHu = uMpHue + (vMp.y - 0.5) * 0.70 + (mpA.r - 0.45) * 0.54; diffuseColor = vec4(mix(mpHue(mpHu), vec3(0.050, 0.030, 0.030), mpWood), mpA.a); mpGlow = mpHue(mpHu - 0.05) * vec3(1.45, 1.3, 1.0); mpDeep = mix(mpDim(mpHu), diffuseColor.rgb, mpWood); mpLitC = diffuseColor.rgb;`;
    // (on the ground: fresh ones over older ones, those brown, dry and dull)
    const FLOORED = /* glsl */`float mpOldV = ${rug ? 'mpOld' : 'vMp.z'}, mpLit = ${rug ? 'vMp.z' : 'vMp.x'}; mpWood = 0.0; mpThin = 0.0; mpLow = 1.0; mpGlow = vec3(0.0); mpSky = clamp(mpLit * (0.30 + 0.85 * mpA.g), 0.0, 1.0); float mpDry = clamp(mpA.b * 0.75 + mpOldV, 0.0, 0.94), mpHu = uMpHue + (vMp.y - 0.5) * 0.70 + (mpA.r - 0.48) * 0.80;
        diffuseColor = vec4(mix(mpHue(mpHu), mix(vec3(0.185, 0.072, 0.026), vec3(0.090, 0.042, 0.026), mpOldV), mpDry) * 0.78, mpAl); mpLitC = mix(mpHue(mpHu - 0.07) * 0.90, diffuseColor.rgb * 1.2, mpDry); mpDeep = mix(mpDim(mpHu + 0.03), diffuseColor.rgb, mpDry);`;
    m.onBeforeCompile = (s) => { vert(s); s.fragmentShader = '#undef ALPHA_TO_COVERAGE\n#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp, tMpN; uniform float uMpHue, uMpMoon; uniform vec2 uMpSoft; uniform float uMpClose;${HUES}`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LEAF_LIGHT)
      .replace('#include <map_fragment>', soft ? SOFT : rug ? CARPET_F + FLOORED : CUT + READ + (kind === 'floor' ? FLOORED : TREE))
      .replace('#include <color_fragment>', '#undef USE_COLOR\n#include <color_fragment>').replace('#include <alphatest_fragment>', '')
      // (what stands in the shade of other leaves still gets the light that came through them: see above)
      .replace('#include <lights_fragment_begin>', soft ? '#include <lights_fragment_begin>' : THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, kind === 'fall' ? 'mpSun = max(0.7, $1);' : 'mpSun = $1;'))
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(mpNw, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse * mpDeep / max(diffuseColor.rgb, vec3(0.004)) * (0.35 + 0.80 * mpSky) + mpGlow * RECIPROCAL_PI * getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal) * 0.55 * mpThin * mpSky * (1.0 - mpWood)) * (1.0 + 0.25 * mpVein);')
      // (in the shade a leaf keeps its own colour and goes toward crimson, never grey)
      .replace('#include <opaque_fragment>', '{ float l = dot(outgoingLight, vec3(0.299, 0.587, 0.114)), e = dot(mpDeep, vec3(0.299, 0.587, 0.114)), f = clamp(1.0 - dot(reflectedLight.directDiffuse, vec3(0.6)) / max(l, 0.004), 0.0, 1.0); outgoingLight = mix(outgoingLight, mpDeep * (l * mix(0.74, 0.98, smoothstep(0.12, 0.40, mpDeep.g)) / max(e, 0.004)), 0.92 * f * (1.0 - mpWood)); }' + (soft ? ' outgoingLight *= (0.26 + 0.80 * uMpSoft.x) * (0.45 + 0.95 * mpA.g); outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.299, 0.587, 0.114))) * vec3(1.55, 0.80, 0.62), outgoingLight, 0.72 + 0.20 * uMpSoft.x);' : kind === 'stand' ? ' outgoingLight *= mix(vec3(0.46, 0.33, 0.36), vec3(1.0), mpUp);' : '') + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'maple ' + kind; m.userData.leaf = !soft; if (kind === 'floor' || soft || rug) return m;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.vertexColors = true;
    d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;').replace('void main() {', 'void main() {\n' + V); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp;`).replace('#include <map_fragment>', 'if (texture2D(tMp, vMpUv).a < 0.46) discard;'); }; d.customProgramCacheKey = () => 'maple depth ' + kind;
    DEPTH.set(m, d); return m;
  });
}
export const barkMat = () => once('maple bark', () => { const m = new THREE.MeshStandardMaterial({ color: 0xc8c2be, map: surface(BARK, { colour: true }), normalMap: surface(BARK_N), normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, roughness: 0.92, alphaTest: 0.01 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aThin;').replace('#include <begin_vertex>', `vec3 transformed = position;
    { mat4 mpM = modelMatrix;
      #ifdef USE_INSTANCING
        mpM = modelMatrix * instanceMatrix;
      #endif
      transformed -= normal * aThin * smoothstep(3.1, 1.9, distance((mpM * vec4(position, 1.0)).xyz, cameraPosition)); }`);
  s.fragmentShader = '#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= vec3(1.36, 1.08, 0.80);'); }; m.customProgramCacheKey = () => 'maple bark'; return m; });       // (under a red roof the shade is warm; what comes nearer than three metres to the lens draws in, boughs and leaves alike)

// ---------------------------------------------------------------- building
class Leaves {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.x = []; this.i = []; this.mid = []; this.size = []; }
  // pts: along its twig, from where it joins; cell: which picture; half: half its width in metres; roll: how it is tipped to one side; hue 0..1 about 0.5
  add(pts, cell, half, roll, hue, flip = false) {
    const b = this.p.length / 3, n = pts.length, t = V3(), M = V3().lerpVectors(pts[0], pts[n - 1], 0.5), X = V3().subVectors(pts[n - 1], pts[0]), long = X.length() / 2, [x0, y0, w, h] = cell, e = 0.006, q = (round(clamp(half) * 255) * 256 + round(clamp(roll / 3 + 0.5) * 255)) / 65535; X.normalize();
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); for (let j = 0; j < 2; j++) { this.p.push(pts[k].x, pts[k].y, pts[k].z); this.n.push(t.x, t.y, t.z); this.u.push(x0 + w * lerp(e, 1 - e, flip ? 1 - j : j), y0 + h * lerp(e, 1 - e, k / (n - 1))); this.c.push(1, clamp(hue), q); this.m.push(M.x, M.y, M.z); this.x.push(round(X.x * 127), round(X.y * 127), round(X.z * 127), round(min(1.27, long) * 100)); } }
    for (let k = 0; k < n - 1; k++) { const o = b + k * 2; this.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    this.mid.push(M); this.size.push([half, n]);
  }
  // (every so manieth spray once more, larger: that is all the light sees of the crown. Only for sprays of two points)
  shade(every, k) { this.mark = this.i.length; for (let i = 0, N = this.mid.length; i < N; i += every) { const o = i * 12, A = V3(this.p[o], this.p[o + 1], this.p[o + 2]), B = V3(this.p[o + 6], this.p[o + 7], this.p[o + 8]), M = this.mid[i], [h] = this.size[i], q = h < 0.4 ? k : k * 0.62; this.add([A.sub(M).multiplyScalar(q).add(M), B.sub(M).multiplyScalar(q).add(M)], BOUGH, h * q, 0, 0.5); } return this; }
  geo(reach) { const g = new THREE.BufferGeometry(); if (this.mark) { g.userData.shade = { start: this.mark, count: this.i.length - this.mark }; g.setDrawRange(0, this.mark); } for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aMid', this.m, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(this.x), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += reach; return g; }
}
// A bough close to the lens, while we look at what lies behind it: soft, dark against the light, it hangs into the picture from the edge. It grows from its
// origin along +x, `reach` metres, and hangs down at its end by `droop` of that. sun: how much of it the sun still reaches (0..1); until: it is there only when nearer than so many metres
export function softBough({ seed = 1, reach = 2.4, droop = 0.35, hue = 0.80, sun = 0.2, rich = 1, until = 9 } = {}) {
  const g = once(['soft bough', seed, reach, droop, rich].join(), () => { const r = rng(seed * 17 + 5), L = new Leaves(), z = r() * 6, Q = (s) => V3(reach * s, -droop * reach * s * s + 0.05 * reach * (sin(s * 5 + z) - sin(z)), 0.10 * reach * (sin(s * 4 + z * 2) - sin(z * 2)));
    const twig = (P, w0, w1) => { const n = P.length; for (let i = 0; i < n - 1; i++) { const o = L.p.length; L.add([P[i], P[i + 1]], [-9, 0, 1, 1], lerp(w0, w1, (i + 0.5) / (n - 1)), 0, 0.5); for (let j = 0; j < 4; j++) { const k = i + (j >> 1), t = V3().subVectors(P[min(n - 1, k + 1)], P[max(0, k - 1)]).normalize(); L.n[o + j * 3] = t.x; L.n[o + j * 3 + 1] = t.y; L.n[o + j * 3 + 2] = t.z; if (k === 0 || k === n - 1) L.c[o + j * 3] = 0; } } };      // (uv below zero: wood; it comes and goes softly at both ends)
    twig(Array.from({ length: 13 }, (_, i) => Q(i / 12)), 0.060 * reach / 2.4, 0.026); const n = round(reach * 2.4 * rich); for (let i = 0; i < n; i++) { const s = lerp(0.04, 1, ((i + r()) / n) ** 1.25), p = Q(s), w = (i & 1 ? 1 : -1) * (0.35 + 0.9 * r()), l = reach * (0.42 - 0.26 * s) * (0.6 + 0.7 * r()) + 0.15, d = V3(cos(w), -0.25 - 0.5 * r() * droop, sin(w)).normalize(), e = p.clone().addScaledVector(d, l), h = p.clone().lerp(e, 0.5).add(V3(0, 0.06 * l, 0)); twig([p, h, e], 0.026, 0.018);
      for (let j = 0, m = max(1, round(l / 0.34)); j < m; j++) { const t = (j + 0.8) / m, q = p.clone().lerp(e, t), a = w + (r() - 0.5) * 1.3, f = V3(cos(a), -0.45 - 0.6 * r(), sin(a)).normalize(), c = SPRAY[floor(r() * 3)], k = 1.25 * (0.8 + 0.4 * r()) * c[4]; L.add([q.clone().addScaledVector(f, -0.03 * k), q.clone().addScaledVector(f, 0.97 * k)], c, k / 2, (r() - 0.5) * 0.9, 0.5 + (r() - 0.5) * 0.34, r() < 0.5); } }
    return L.geo(0.8); });
  const o = new THREE.Group(), m = mesh(g, leafMat({ kind: 'soft', hue, own: 0, tip: 1.0, sun, until }), 0, 0, 0, false); m.receiveShadow = false; m.renderOrder = 6; m.name = 'soft bough'; o.add(m); o.name = 'soft bough'; return o;
}
// how much sky each spray sees between the others, from what lies over it; the crown's rim and its top are redder than what grew in the shade
function settle(all, { dark = 0.05, red = 0.20, deep = 0.9, top, foot }) {
  const P = [], A = []; for (const L of all) L.mid.forEach((p, i) => { P.push(p); A.push(L.size[i][0] ** 2 * 3.2); }); const N = P.length, cell = 1.6, G = new Map(), key = (x, z) => floor(x / cell) * 4096 + floor(z / cell); P.forEach((p, i) => { const k = key(p.x, p.z); G.has(k) ? G.get(k).push(i) : G.set(k, [i]); });
  const S = P.map((p, i) => { let s = 0; const cx = floor(p.x / cell), cz = floor(p.z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = G.get((cx + a) * 4096 + cz + b); if (!l) continue; for (const j of l) { const q = P[j], y = q.y - p.y; if (y < 0.05 || y > 5) continue; const x = q.x - p.x, z = q.z - p.z, d2 = x * x + y * y + z * z, c = y / sqrt(d2); s += A[j] * c * c / (d2 + 0.16); } } return s; }), mid = [...S].sort((a, b) => a - b)[S.length >> 1] || 1; S.forEach((s, i) => S[i] = Math.exp(-s / mid * deep));       // (half of a crown's leaves see less than 0.4 of the sky, however thick it is)
  let o = 0; for (const L of all) { let v = 0; L.size.forEach(([, n], i) => { const s = S[o + i], k = lerp(dark, 1, smooth(s * 1.05)), h = red * (s - 0.62) + 0.10 * (clamp((L.mid[i].y - foot) / (top - foot)) - 0.5); for (let j = 0; j < 2 * n; j++, v++) { L.c[v * 3] = k; L.c[v * 3 + 1] = clamp(L.c[v * 3 + 1] + h); } }); o += L.size.length; }
}
class Wood {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.r = []; this.i = []; }
  // thin: a bough (it draws in before the lens), not a stem
  stem(pts, rad, { sides = 6, turns = 1, swell = null, tint = null, v0 = 0, thin = false } = {}) {
    const b = this.p.length / 3, n = pts.length, P = [], t = V3(), x = V3(), z = V3(); let run = v0; const q = V3().subVectors(pts[1], pts[0]).normalize(); x.set(abs(q.x) > 0.9 ? 0 : 1, 0, abs(q.x) > 0.9 ? 1 : 0); x.addScaledVector(q, -x.dot(q)).normalize();
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); x.addScaledVector(t, -x.dot(t)).normalize(); z.crossVectors(x, t); if (k) run += pts[k].distanceTo(pts[k - 1]); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, R = rad[k] * (swell ? swell(a, k) : 1), w = V3().copy(pts[k]).addScaledVector(x, cos(a) * R).addScaledVector(z, sin(a) * R); P.push(w); this.p.push(w.x, w.y, w.z); this.r.push(thin ? R : 0); this.u.push(j / sides * turns, run / 1.6); this.c.push(...(tint ? tint(a, k, w) : [0.8, 0.8, 0.8])); } }
    const g = (k, j) => P[k * (sides + 1) + (j + sides) % sides], d = V3(), e = V3(), o = V3(); for (let k = 0; k < n; k++) for (let j = 0; j <= sides; j++) { d.subVectors(g(k, j + 1), g(k, j - 1)); e.subVectors(g(min(n - 1, k + 1), j), g(max(0, k - 1), j)); d.cross(e).normalize(); o.subVectors(g(k, j), pts[k]); if (d.dot(o) < 0) d.negate(); this.n.push(d.x, d.y, d.z); }
    for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) { const a = b + k * (sides + 1) + j, c = a + sides + 1; this.i.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  geo() { const g = new THREE.BufferGeometry(); if (this.mark) g.userData.shade = { start: 0, count: this.mark }; for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aThin', this.r, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
// drawn only while the camera is between so many metres from its crown (metres of the tree itself: a bigger one is seen from further off); its shadow always, and with less
const BALL = new THREE.Sphere(), NEAR = 9, NONE = { start: 0, count: 0 };
function onlyFrom(o, a, b) {
  let was = null; o.onBeforeRender = function (r, s, cam, g) { BALL.copy(this.isInstancedMesh ? this.boundingSphere : g.boundingSphere).applyMatrix4(this.matrixWorld); const d = (BALL.center.distanceTo(cam.position) - BALL.radius) / (this.isInstancedMesh ? 1 : this.matrixWorld.getMaxScaleOnAxis()); if (d < a || d >= b) { was = g.drawRange; g.drawRange = NONE; } }; o.onAfterRender = (r, s, c, g) => { if (was) { g.drawRange = was; was = null; } }; return o;
}
function lighter(o) { const g = o.geometry, S = g.userData.shade; if (!S) return o; let was = null; o.onBeforeShadow = () => { was = g.drawRange; g.drawRange = S; }; o.onAfterShadow = () => { g.drawRange = was; }; return o; }

// ---------------------------------------------------------------- the tree
export function maple(o = {}) {
  const { seed = 1, height: H = 7, wide = H * 0.56, stems = 3, bole = 0.17, lean = 0.25, girth = 0.05 + H * 0.0165, rich = 0.72, hue = 0.55, shade = true, coarse = false } = o;
  const G = once(['maple', seed, H, wide, stems, bole, lean, girth, rich, coarse].join(), () => {
    const r = rng(seed * 11 + 3), K = new Wood(), S = new Leaves(), O = new Leaves(), n1 = r() * 6, n2 = r() * 6, foot = H * bole, curl = (V) => V, wet = r() * TAU;
    const bark = (l = 1) => (a, k, w) => { const low = 0.50 + 0.50 * smooth((w.y + 0.05) / 0.7), m = 0.85 * smooth((0.9 + 0.5 * sin(a * 2 + n1) - w.y) / 1.1) * (0.5 + 0.5 * cos(a - wet)), c = low * l; return [c * lerp(1, 0.62, m), c * lerp(0.97, 0.86, m), c * lerp(0.94, 0.42, m)]; };
    // the foot, and the stems it forks into: each goes out first, then up, then bends over at the top
    const tilt = V3(0.30 * lean, 1, 0).normalize(), F = V3().copy(tilt).multiplyScalar(foot), roots = 5 + floor(r() * 2), top = [];
    { const Y = coarse ? [-0.6, 0.02, 0.24, 0.6, foot, foot + 1.3 * girth] : [-0.5, -0.05, 0.08, 0.22, 0.45, 0.8, foot * 0.82, foot, foot + 0.7 * girth, foot + 1.3 * girth, foot + 1.7 * girth].filter((y, i, l) => !i || y > l[i - 1] + 0.05); K.stem(Y.map(y => V3().copy(tilt).multiplyScalar(y).add(V3(0.05 * sin(y * 2 + n1), 0, 0.05 * sin(y * 2.4 + n2)).multiplyScalar(1 - smooth((y - foot * 0.5) / (foot * 0.5))))), Y.map(y => girth * (1 - 0.12 * clamp(y / foot)) * sqrt(max(0.004, 1 - (max(0, y - foot) / (1.72 * girth)) ** 2))), { sides: coarse ? 8 : 14, turns: max(1, round(TAU * girth / 0.8)), v0: r(), swell: (a, k) => { const y = max(0, Y[k]); if (coarse) return 1 + 0.42 * Math.exp(-y / 0.22) + 0.06 * sin(a * 2 + n2); return 1 + 0.85 * Math.exp(-y / 0.20) * (0.45 + 0.55 * cos(a * roots + n1 + 0.8 * sin(a + n2))) + 0.10 * sin(a * 2 + n2) * smooth(y / foot) + 0.05 * sin(a * 3 + y * 2); }, tint: bark() }); }
    const st = []; for (let i = 0; i < stems; i++) { const w = n1 + i * TAU / stems + (r() - 0.5) * 0.7, out = V3(cos(w), 0, sin(w)), h = H * (i ? 0.72 + 0.20 * r() : 0.95), far = wide * (i ? 0.34 + 0.16 * r() : 0.14 + 0.10 * r()), z = r() * 6, side = V3(-out.z, 0, out.x), g0 = girth * (i ? 0.62 + 0.10 * r() : 0.74) * (stems > 1 ? 1 : 1.18);
      const pt = (t) => V3().copy(F).add(V3(lean * 0.34 * H * t * t, 0, 0)).addScaledVector(out, far * (1 - (1 - t) ** 1.7) + 0.05 * H * (sin(t * 5 + z) - sin(z)) * t).addScaledVector(side, 0.055 * H * (sin(t * 6.2 + z * 2) - sin(z * 2)) * min(1, t * 2)).add(V3(0, (h - foot) * (t - 0.10 * t ** 4), 0)), rad = (t) => g0 * (1 - 0.94 * t ** 0.85) + 0.006;
      const T = coarse ? [-0.03, 0.1, 0.3, 0.5, 0.7, 0.86, 1] : [-0.03, 0.04, 0.12, 0.22, 0.33, 0.45, 0.57, 0.69, 0.80, 0.90, 1]; K.stem(T.map(t => t < 0 ? V3().copy(F).addScaledVector(tilt, -1.9 * girth) : pt(t)), T.map(t => rad(max(0, t)) * (t < 0 ? 0.62 : 1)), { sides: coarse ? 5 : 9, turns: 1, v0: r() * 2, tint: bark() }); st.push({ pt, rad, h, out, w }); top.push(pt(1)); } if (coarse) K.mark = K.i.length;
    // how far the crown reaches at a height, to one side: broadest above its middle, flat below, with lumps and hollows
    const hi = max(...st.map(s => s.h)), reach = (y, a) => { const v = clamp((y - H * 0.20) / (hi - H * 0.20)); return wide * (0.80 + 0.20 * smooth(v / 0.35)) * sqrt(max(0.02, 1 - (max(0, v - 0.30) / 0.72) ** 2)) * (1 + 0.16 * sin(a * 2 + n1 + y * 0.9) + 0.11 * sin(a * 3 + n2 - y * 1.7)); };
    // a spray at p that grows toward d and hangs over; k: its size
    let tick = 0; const spray = (r, p, d, k, dip, L = S, cell = SPRAY[floor(r() * 3)], hu = 0.5) => { if (coarse && cell !== BOUGH) { if (tick++ % 2) return; k *= 1.24; } const l = cell[4] * k, e = V3(d.x, 0, d.z).normalize(), q = [0, 0.5, 1].map(t => V3().copy(p).addScaledVector(e, l * (t - 0.04) * (1 - 0.06 * t)).add(V3(0, l * (d.y * t - dip * t * (0.72 + 0.28 * t)), 0)));        // (nearly flat: the crest of a bent one would draw a straight line against the sky)
      L.add(coarse ? [q[0], q[2]] : q, cell, l / 2, (r() - 0.5) * 0.75, hu + (r() - 0.5) * (coarse ? 0.08 : 0.14), r() < 0.5); };
    // one level plate: a bough from b toward a, long as it says, smaller ones to both sides, sprays on all of them
    let nth = 0; const plate = (b, a, l, rise, th, hu, in0 = 0) => { const own = seed * 100 + nth++, r = rng(own), from = S.mid.length, d = V3(cos(a), 0, sin(a)), e = V3(-d.z, 0, d.x), z = r() * 6, hang = 0.10 + 0.08 * r(), Q = (s) => V3().copy(b).addScaledVector(d, l * s).addScaledVector(e, l * min(1, s * 3) * (0.080 * (sin(s * 5 + z) - sin(z)) + 0.026 * sin(s * 13 + z * 3) + 0.010 * sin(s * 31 + z))).add(V3(0, l * (rise * s - (rise + hang) / 2 * s * s + 0.022 * sin(s * 11 + z * 2) * min(1, s * 4)), 0)); const N = coarse ? 3 : max(5, round(l / 0.28)), s0 = in0 * 0.86 / l, T = [...(coarse || !in0 ? [] : [0, s0, s0 + th / l, s0 + 2.4 * th / l]), ...Array.from({ length: N + 1 }, (_, i) => i / N).filter(s => coarse || !in0 || s > s0 + 4 * th / l)], R = (s) => th * (1 - 0.95 * s ** 0.8) + 0.0025, neck = (s) => coarse || !in0 ? 1 : 1 + 0.85 * Math.exp(-max(0, s - s0) * l / (1.5 * th));       // (it leaves the stem with a collar)
      K.stem(T.map(Q), T.map(s => R(s) * neck(s)), { sides: coarse ? 3 : th > 0.03 ? 6 : 5, tint: bark(0.94), v0: r() * 2, thin: true }); const n = max(2, round(l / 0.30)), dirAt = (s) => V3().subVectors(Q(min(1, s + 0.04)), Q(max(0, s - 0.04))).normalize(); let side = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) { const s = lerp(0.24, 0.97, (i + 0.5 * r()) / n), o = Q(s), f = dirAt(s), a1 = atan2(f.z, f.x); for (const w of [side, -side]) { const r = rng(own * 64 + i * 2 + (w > 0 ? 1 : 0) + 7); if (r() < 0.12) continue; const l1 = l * 0.60 * (1 - 0.66 * s) * (0.70 + 0.55 * r()) + 0.12, q = a1 + w * (0.72 + 0.34 * r()), c = V3(cos(q), 0, sin(q)), bend = (r() - 0.5) * 0.5 - w * 0.25, up = [r(), r(), r()], P = (t) => { const g = q + bend * t; return V3().copy(o).add(V3(cos(g) * l1 * t, l1 * ((0.10 + 0.10 * up[2]) * t - 0.17 * t * t), sin(g) * l1 * t)); }, p = [P(0), P(0.5), P(1)]; if (l1 > 0.25 && !coarse) { const m = clamp(round(l1 / 0.28), 2, 7), z1 = up[0] * 6, e1 = V3(-sin(q), 0, cos(q)), w0 = min(0.055, 0.045 * l1); K.stem(Array.from({ length: m + 1 }, (_, i) => { const t = i / m; return P(t).addScaledVector(e1, w0 * (sin(t * l1 * 5.5 + z1) - sin(z1)) + (i & 1 ? 0.014 : -0.014) * (i && i < m ? 1 : 0)).add(V3(0, 0.6 * w0 * (sin(t * l1 * 4.3 + z1 * 2) - sin(z1 * 2)), 0)); }), Array.from({ length: m + 1 }, (_, i) => (R(s) * 0.50 + 0.0030) * (1 - i / m) ** 1.3 + 0.0018), { sides: 3, tint: bark(0.80), thin: true }); } const m = max(1, round(l1 / 0.24 * rich));
          for (let j = 0; j < m; j++) { const t = m > 1 ? 1 - j / m : 1, u = p[0].clone().lerp(p[1], min(1, t * 2)).lerp(p[2], max(0, t * 2 - 1)), g = q + bend * t + (j ? (j & 1 ? 1 : -1) * (0.45 + 0.4 * r()) : (r() - 0.5) * 0.3); u.y += (r() - 0.45) * 0.10; spray(r, u.addScaledVector(V3(cos(g), 0, sin(g)), -0.14), V3(cos(g), 0.03 + 0.16 * (r() - 0.5), sin(g)), 0.92 + 0.36 * r(), 0.16 + 0.26 * r(), S, undefined, hu); } } side = -side; }
      const f = dirAt(1), a1 = atan2(f.z, f.x); for (const w of [0, 0.62, -0.62]) spray(r, Q(0.98).addScaledVector(f, -0.10), V3(cos(a1 + w), 0.02, sin(a1 + w)), 0.98 + 0.3 * r(), 0.22 + 0.2 * r(), S, undefined, hu);
      if (l > 1.1) for (let i = 0, m = round(l * 0.9); i < m; i++) { const s = lerp(0.30, 0.72, (i + r()) / m), a2 = a + (r() - 0.5) * 1.6; if (coarse) spray(r, Q(s).add(V3(0, 0.03 + 0.05 * r(), 0)).addScaledVector(d, -0.25), V3(cos(a2), 0.02, sin(a2)), 0.85 + 0.3 * r(), 0.10, S, BOUGH, hu - 0.04); else for (const w of [-0.9, 0, 0.9]) spray(r, Q(s).add(V3(0, 0.03 + 0.07 * r(), 0)), V3(cos(a2 + w), 0.04, sin(a2 + w)), 0.95 + 0.35 * r(), 0.10 + 0.1 * r(), S, undefined, hu - 0.03); }
      // single leaves that hang at the rim
      if (!coarse) for (let i = from; i < S.mid.length; i++) { const o = i * 18, A = V3(S.p[o], S.p[o + 1], S.p[o + 2]), B = V3(S.p[o + 12], S.p[o + 13], S.p[o + 14]), f = V3().subVectors(B, A).setY(0).normalize(), e = V3(-f.z, 0, f.x), H2 = S.size[i][0]; for (let j = 0, m = r() < 0.6 ? 1 : r() < 0.5 ? 2 : 0; j < m; j++) { const t = 0.35 + 0.5 * r(), w = (r() < 0.5 ? 1 : -1) * (0.25 + 0.4 * r()) * H2, p = V3().lerpVectors(A, B, t).addScaledVector(e, w).add(V3(0, -0.015, 0)), g = atan2(f.z, f.x) + (r() - 0.5) * 2.4, c = ONE[floor(r() * 4)], k = c[4] * (0.70 + 0.40 * r()), q = V3(cos(g), -0.25 - 1.1 * r(), sin(g)).normalize(); O.add([p, V3().copy(p).addScaledVector(q, k)], c, k / 2, (r() - 0.5) * 1.8, hu + (r() - 0.5) * 0.30, r() < 0.5); } } };
    // the plates: tier above tier, each stem gives some to every side
    let a = r() * TAU; const tiers = round(9 + H * 0.7); for (let i = 0; i < tiers; i++) { const v = (i + 0.85 * r()) / tiers, y = lerp(H * 0.30, hi * 0.985, v ** 0.92), hu = 0.5 + (r() - 0.5) * 0.16, many = v > 0.86 ? 2 : 3; for (let j = 0; j < many; j++) { a += TAU / many + (j ? 0 : 1.1) + (r() - 0.5) * 0.5; let best = null, far = -9; for (const s of st) { let t = clamp((y - foot) / (s.h - foot)) - 0.05 - 0.15 * r(); if (t < 0.06 || t > 0.97) continue; const p = s.pt(t), q = p.x * cos(a) + p.z * sin(a) + 0.6 * r(); if (q > far) { far = q; best = [s, t, p]; } } if (!best) continue; const [s, t, p] = best, l = clamp(reach(y, a) * (0.80 + 0.30 * r()) - (p.x * cos(a) + p.z * sin(a)) * 0.92, 0.45, wide * 1.15), rise = clamp((y - p.y) / l * 2 + 0.12, 0.16, 0.95); plate(p, a, l, rise, clamp(s.rad(t) * 0.52, 0.010, 0.012 + l * 0.016), hu, s.rad(t)); } }
    // the top of every stem: small plates close over one another, and sprays that stand up a little
    for (const s of st) { let q = r() * TAU; for (let j = 0; j < 7; j++) { const t = lerp(0.76, 0.985, j / 6); q += 2.4 + 0.5 * (r() - 0.5); plate(s.pt(t), q, wide * lerp(0.46, 0.20, j / 6) * (0.85 + 0.3 * r()), 0.45, clamp(s.rad(t) * 0.5, 0.008, 0.02), 0.52); } const r2 = rng(seed * 31 + nth); for (let j = 0; j < 4; j++) { const w = q + j * TAU / 4; spray(r2, s.pt(1).add(V3(0, -0.14, 0)), V3(cos(w), 0.55, sin(w)), 0.9 + 0.2 * r2(), 0.35); } }
    settle(coarse ? [S] : [S, O], { top: hi, foot: H * 0.25 }); if (coarse) S.shade(7, 2.1); return { wood: K.geo(), sprays: S.geo(0.7), loose: O.geo(0.2), count: [S.mid.length, O.mid.length] };
  });
  const g = new THREE.Group(), leaf = leafMat({ ...o.leaf, hue }), part = (geo, mat, name) => { const m = mesh(geo, mat); m.name = name; if (name === 'crown') { m.receiveShadow = shade; m.customDepthMaterial = DEPTH.get(mat); } lighter(m); g.add(m); return m; }; g.name = 'maple'; g.userData.count = G.count;
  if (coarse) { part(G.wood, barkMat(), 'stem'); part(G.sprays, leaf, 'crown'); return g; }
  // (two trees in one: from some 24 metres on, and for its shadow, the coarse one stands in for it)
  const far = maple({ ...o, coarse: true }); for (const m of [part(G.wood, barkMat(), 'stem'), part(G.sprays, leaf, 'crown'), part(G.loose, leafMat({ ...o.leaf, hue, kind: 'one' }), 'crown')]) { onlyFrom(m, -1e9, NEAR); m.castShadow = false; } for (const m of [...far.children]) { onlyFrom(m, NEAR, 1e9); g.add(m); } return g;
}
// places: [[x, y, z, turn, scale], ...]. shadow: they throw one; hard: the stems can be crashed into. Near trees are set out one by one (each is near or far by itself), coarse ones in one go
export function maples(W, o, places, { shadow = true, hard = true } = {}) {
  if (o.children.length > 2) return places.map(([x, y, z, ry = 0, k = 1]) => { const t = o.clone(); t.children.forEach((m, i) => { const q = o.children[i]; for (const k of ['onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow', 'customDepthMaterial']) if (Object.hasOwn(q, k)) m[k] = q[k]; m.castShadow = shadow && q.castShadow; }); t.scale.setScalar(k); return W.add(t, x, z, { y, ry, solid: hard ? [0.45 * k, 0.45 * k] : false }); });
  const L = W.many(o, places); for (const m of L) { m.castShadow = shadow; if (m.material.userData.leaf) m.customDepthMaterial = DEPTH.get(m.material); else if (hard) m.userData.hard = { name: o.name }; } return L;
}
// for the middle distance, some 14 to 40 metres off: the same tree with whole boughs for leaves, a tenth of the work
export const middleMaple = (o = {}) => maple({ ...o, coarse: true });
// further than that: one picture each, two triangles. which 0..2
export function farMaple(which = 0, height = 7, { hue = 0.55, close = 0.7 } = {}) {
  const c = which % 3, tall = STANDS.high[c], k = height / 7, h = tall * k, w = h * (STANDS.at[c + 1] - STANDS.at[c]) / STANDS.h, e = 0.004;
  const g = once(['farmaple', c, height].join(), () => { const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.4 * k, 0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, lerp(STANDS.at[c], STANDS.at[c + 1], lerp(e, 1 - e, u.getX(i))) / STANDS.w, u.getY(i)); g.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1], 3)); g.computeBoundingSphere(); g.boundingSphere.radius += w; return g; });
  const o = new THREE.Group(), m = mesh(g, leafMat({ kind: 'stand', hue, own: 0.15, close }), 0, 0, 0, false); m.receiveShadow = false; m.name = 'far maple'; o.add(m); o.name = 'far maple'; return o;
}

// ---------------------------------------------------------------- on the ground, and in the air
// heaps: [[x, z, size, turn, age (0 just fallen, 1 last year's), light (0..1)], ...] and singles the same way; y(x, z): the ground. All of it one mesh for every `piece` metres of land
export function fallen(W, { heaps = [], singles = [], y = () => 0, hue = 0.57, seed = 1, piece = 26 } = {}) {
  const r = rng(seed * 5 + 1), m = leafMat({ kind: 'floor', hue }), B = new Map(), out = [], n = V3(), e = 0.25, up = (x, z) => n.set((y(x - e, z) - y(x + e, z)) / (2 * e), 1, (y(x, z - e) - y(x, z + e)) / (2 * e)).normalize();
  const bin = (x, z) => { const k = floor(x / piece) + ',' + floor(z / piece); let b = B.get(k); if (!b) B.set(k, b = { p: [], n: [], u: [], c: [], x: [], i: [] }); return b; }, put = (b, x, h, z, N, u, v, c, ax) => { b.p.push(x, h, z); b.n.push(N.x, N.y, N.z); b.u.push(u, v); b.c.push(...c); b.x.push(round(ax[0] * 127), 0, round(ax[1] * 127), 0); };
  for (const [x, z, k = 1, turn = 0, age = 0, light = 1] of heaps) { const b = bin(x, z), o = b.p.length / 3, c = cos(turn), s = sin(turn), hu = clamp(0.5 + 0.16 * (r() - 0.5)), mir = r() < 0.5 ? -1 : 1, lift = 0.012 - 0.008 * age + 0.004 * r(); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = (i / 2 - 0.5) * k * mir, v = (j / 2 - 0.5) * k, X = x + u * c - v * s, Z = z + u * s + v * c; put(b, X, y(X, Z) + lift, Z, up(X, Z), HEAP[0] + HEAP[2] * lerp(0.004, 0.996, i / 2), HEAP[1] + HEAP[3] * lerp(0.004, 0.996, j / 2), [light, hu, age], [-s, c]); } for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = o + j * 3 + i; b.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
  // (single ones lie a little crooked, or stand half up against the others)
  for (const [x, z, k = 1, turn = 0, age = 0, light = 1] of singles) { const b = bin(x, z), o = b.p.length / 3, cell = ONE[floor(r() * 4)], h = cell[4] * k, c = cos(turn), s = sin(turn), N = up(x, z).clone(), t1 = (r() - 0.35) * 0.9, t2 = (r() - 0.5) * 0.8, hu = clamp(0.5 + 0.36 * (r() - 0.5)), T = V3(-s, 0, c), S = V3(c, 0, s); T.addScaledVector(N, -T.dot(N)).normalize(); S.crossVectors(T, N); T.addScaledVector(N, t1).normalize(); S.addScaledVector(N, t2).normalize(); const M = V3().crossVectors(S, T).normalize(); if (M.y < 0) M.negate(); const q = V3(x, y(x, z) + 0.018 + h * 0.5 * (abs(T.y - 0) + abs(S.y)) * 0.75, z); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const P = V3().copy(q).addScaledVector(S, (i - 0.5) * h).addScaledVector(T, (j - 0.5) * h); put(b, P.x, P.y, P.z, M, cell[0] + cell[2] * i, cell[1] + cell[3] * j, [light, hu, age], [T.x, T.z]); } b.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  for (const b of B.values()) { const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(b.x), 4, true)); g.setIndex(b.i); g.computeBoundingSphere(); const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'fallen leaves'; W.add(o); out.push(o); } return out;
}
// a floor of them over a ground that was made with sheet() (land.js): the same x0, z0, w, d, step and h, or the two would cut through one another. much(x, z): 0 none .. 1 nothing else is seen;
// hue(x, z): as with the trees; light(x, z): 0..1; size: 1.8 where everything is that much larger than life; hole(x, z): true where the ground has a hole too; drift: [x, z] metres a second, for leaves that lie on water
export function carpet(W, { x0, z0, w, d, step = 2, h = () => 0, much, hue = () => 0.55, light = () => 1, size = 1, hole = null, drift = null } = {}) {
  const nx = round(w / step), nz = round(d / step), g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), I = g.index.array, K = []; g.deleteAttribute('uv');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, h(x, z)); c[i * 3] = clamp(much(x, z)); c[i * 3 + 1] = clamp(0.5 + (hue(x, z) - 0.5) / 0.7); c[i * 3 + 2] = light(x, z); } g.computeVertexNormals();
  for (let i = 0; i < I.length; i += 3) if (c[I[i] * 3] + c[I[i + 1] * 3] + c[I[i + 2] * 3] > 0.03 && !(hole && hole((p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2])) / 3, (p.getZ(I[i]) + p.getZ(I[i + 1]) + p.getZ(I[i + 2])) / 3))) K.push(I[i], I[i + 1], I[i + 2]); g.setIndex(K); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeBoundingSphere(); const o = mesh(g, leafMat({ kind: 'carpet', hue: 0.5, high: size, drift }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'floor of leaves'; W.add(o); return o;
}
// where leaves lie under trees: thick below the crown, thinner outward. trees: [[x, z, reach], ...]; keep(x, z): 0..1, how much of them stays there (less where people walk)
export function under(trees, { seed = 1, thick = 1, size = 1, keep = () => 1 } = {}) {
  const r = rng(seed * 9 + 2), heaps = [], singles = []; for (const [x, z, R] of trees) { const n = round(R * R * 2.6 * thick / (size * size)); for (let i = 0; i < n; i++) { const a = r() * TAU, d = R * 1.35 * sqrt(r()), k = 1 - smooth((d / R - 0.7) / 0.65), X = x + cos(a) * d, Z = z + sin(a) * d, q = keep(X, Z) * k; if (r() < q) heaps.push([X, Z, (0.85 + 0.5 * r()) * size, r() * TAU, r() < 0.42 ? 0.45 + 0.4 * r() : 0, 1]); for (let j = 0; j < 3; j++) { const b = r() * TAU, e = R * 1.7 * sqrt(r()), u = x + cos(b) * e, v = z + sin(b) * e; if (r() < 0.25 + 0.75 * keep(u, v)) singles.push([u, v, (0.75 + 0.4 * r()) * size, r() * TAU, r() < 0.3 ? 0.4 * r() : 0, 1]); } } }
  heaps.sort((a, b) => b[4] - a[4]); return { heaps, singles };
}
// leaves that come down, in a room of `wide` metres round (x, z), from `high` metres up; y: the ground there. In its own time, for ever
export function falling(W, x, z, { wide = 22, high = 8, n = 60, y = 0, hue = 0.57, size = 1, seed = 1 } = {}) {
  const r = rng(seed * 3 + 7), P = [], N = [], U = [], C = [], M = [], A = [], I = []; for (let i = 0; i < n; i++) { const c = ONE[floor(r() * 4)], h = c[4] * (0.9 + 0.5 * r()) / 2 * size, m = [(r() - 0.5) * wide, r() * high, (r() - 0.5) * wide], a = [0, 1, 2].map(() => round((r() * 2 - 1) * 127)), hu = clamp(0.5 + 0.34 * (r() - 0.5)), o = P.length / 3; for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { P.push(k * 2 - 1, j * 2 - 1, 0); N.push(0, 1, 0); U.push(c[0] + c[2] * k, c[1] + c[3] * j); C.push((y + 100) / 200, hu, h); M.push(...m); A.push(...a, 0); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aMid', M, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(A), 4, true)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V3(0, y + high / 2, 0), hypot(wide * 0.75, high / 2) + 3);
  const o = mesh(g, leafMat({ kind: 'fall', hue, high }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'falling leaves'; W.add(o, x, z); return o;
}
