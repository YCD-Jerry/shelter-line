// What all broad leaves have in common, on a tree, on a bush, a fern or on the ground: how they are drawn, how the light falls on them and goes through
// them, and how boughs and leaves are put together. maple.js, broad.js and undergrowth.js build with it; each brings the pictures and colours of its own family.
//
// A leaf is a strip with the picture of a spray that was grown leaf by leaf (places/tex/src/, grow.js); the picture holds no light, only what the light has to know: hue, how
// much sky a dot sees, how thin it is there, which way it faces, its veins. Sun, shade and colour come from the place in the plant and from the hour.
import * as THREE from 'three';
import { once, held } from './core.js';
import { LOOK } from '../engine/look.js';

export const { sin, cos, PI, min, max, round, sqrt, hypot, floor, abs, atan2 } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, UP = V3(0, 1, 0);
export const rng = (s) => { let a = (s * 2654435761 + 17) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };


// ---------------------------------------------------------------- where a leaf is drawn
// (attributes: normal = along its twig; aAxis, aMid: the whole strip's direction, half its length, its middle; color = sky, hue, half its width and roll in one)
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
    vec3 p = mpP - mpO; mpP = mpO + p * c + cross(a, p) * s + a * dot(a, p) * (1.0 - c); mpS = mpS * c + cross(a, mpS) * s + a * dot(a, mpS) * (1.0 - c); mpT = mpT * c + cross(a, mpT) * s + a * dot(a, mpT) * (1.0 - c); mpU = normalize(cross(mpS, mpT));/*EDGE*/ }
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
// a surface of its own (a frond, a long blade): it lies where it was built. color = sky, hue, how far the wind moves it; aAxis: along it
const PLAIN_V = /* glsl */`
  mat4 mpM = modelMatrix;
  #ifdef USE_INSTANCING
    mpM = modelMatrix * instanceMatrix;
  #endif
  float mpK2 = dot(mpM[1].xyz, mpM[1].xyz), mpK = sqrt(mpK2); vec3 mpW = (mpM * vec4(position, 1.0)).xyz, mpU = normalize(mat3(mpM) * normal), mpT = normalize(mat3(mpM) * aAxis.xyz), mpS = normalize(cross(mpT, mpU)); mpT = cross(mpU, mpS);
  { float ph = dot(mpM[3].xz, vec2(0.9, 0.7)) + dot(aAxis.xz, vec2(1.7, 2.3)); mpW += (vec3(uMpWind.x, 0.0, uMpWind.y) * (sin(uMpT * 1.2 + ph) + 0.45 * sin(uMpT * 2.7 + ph * 2.1)) * 0.05 + mpU * sin(uMpT * 2.1 + ph * 3.0) * 0.012) * (uMpSway * mpK * color.b);
    mpW = mix(mpM[3].xyz, mpW, smoothstep(0.9, 1.9, distance(mpM[3].xyz + mpM[1].xyz * 0.3, cameraPosition))); }      // (what comes too near to the lens draws in)
  vec3 mpLocal = transpose(mat3(mpM)) * (mpW - mpM[3].xyz) / mpK2; vMpUv = uv; vMpS = mpS; vMpT = mpT; vMpU = mpU; { vec2 q = fract(mpM[3].xz * vec2(0.1731, 0.2917)); vMp = vec3(color.r, color.g, (fract(q.x * 7.13 + q.y * 3.71) - 0.5) * uMpOwn); }`;
// a tuft of grass on a picture: it stands on its foot (aMid; position.y: how high up) and turns toward us; seen from above it leans back; the gusts that run over the whole land (look.js) lay it over and show its paler side.
// color = sky, hue, half its width and its lean in one. Its matrix may stretch it and lay it on a slope. uMpHigh: from how many metres on there is none
const PUFFS = 3; export const PUFF = held({ value: Array.from({ length: PUFFS }, () => new THREE.Vector4(0, 0, -1e3, 0)), n: 0 });
export const puff = (x, z, k = 1) => { PUFF.value[PUFF.n].set(x, z, LOOK.uLkT.value, k); PUFF.n = (PUFF.n + 1) % PUFFS; };      // a breath of wind that runs outward through the grass from there
const TUFT_V = /* glsl */`
  mat4 mpM = modelMatrix;
  #ifdef USE_INSTANCING
    mpM = modelMatrix * instanceMatrix;
  #endif
  float mpQ = floor(color.b * 65535.0 + 0.5), mpH = floor(mpQ / 256.0) / 255.0 * length(mpM[0].xyz), mpY = position.y * length(mpM[1].xyz); vec2 mpC = fract(uv * uMpGrid) * 2.0 - 1.0;
  vec3 mpO = (mpM * vec4(aMid, 1.0)).xyz, mpF = cameraPosition - mpO; float mpD = length(mpF), mpLay = 0.50 * clamp(mpF.y / mpD, 0.0, 1.0), mpDn = smoothstep(0.34, 0.66, mpLay * 2.0), mpAn = mod(mpQ, 256.0) / 255.0; vec3 mpV = mpF / mpD; mpF = normalize(vec3(mpF.x, 0.0, mpF.z) + vec3(1e-4, 0.0, 0.0));
  vec3 mpS = vec3(mpF.z, 0., -mpF.x), mpT = normalize(vec3(0.0, 1.0, 0.0) - mpF * (mpLay * (1.0 - mpDn)) + mpS * ((mpAn - 0.5) * 0.36)), mpU = normalize(mpF + vec3(0.0, mpLay, 0.0)); mpAn = 6.2832 * fract(mpAn * 5.0 + dot(mpO.xz, vec2(0.37, 0.61)));
  // (looked down upon, the blades part to all sides; all of them turned our way they would lie in rings around us)
  if (mpDn > 0.0) { mpT = normalize(mpT + vec3(cos(mpAn), 0.0, sin(mpAn)) * (0.85 * mpDn)); mpS = normalize(mix(mpS, normalize(cross(mpT, mpV)), mpDn)); mpU = normalize(cross(mpS, mpT)); mpY *= 1.0 - mpDn * smoothstep(0.70, 0.92, dot(mpT, mpV)); }
  float mpA1 = dot(mpO.xz, uMpWind), mpB1 = dot(mpO.xz, vec2(-uMpWind.y, uMpWind.x)), mpG = smoothstep(0.0, 1.0, sin(mpA1 * 0.2244 - uMpT * 2.468 + 1.1 * sin(mpB1 * 0.09 + 0.6) + 0.5 * sin(mpB1 * 0.21 + mpA1 * 0.05))) * (0.55 + 0.45 * sin(mpB1 * 0.055 - uMpT * 0.31 + mpA1 * 0.02)) * uMpSway;
  vec2 mpP1 = vec2(0.0); for (int i = 0; i < 3; i++) { vec4 q = uMpPuff[i]; float a = uMpT - q.z; if (a > 0.0 && a < 3.0) { vec2 e = mpO.xz - q.xy; float l = length(e), w = exp(-pow((l - a * 11.0) / 2.2, 2.0)) * exp(-a * 1.4) * q.w; mpG += w; mpP1 += e / max(l, 0.1) * w; } }
  float mpL1 = mpY * (0.05 * uMpSway + 0.26 * mpG + 0.025 * uMpSway * sin(uMpT * 3.1 + dot(mpO.xz, vec2(1.7, 2.3))));
  // (its foot lies along the slope its matrix lies on: a level one would hang in the air on the lower side. Flowers with a head: only the foot, or every bloom would be drawn out aslant)
  vec3 mpW = mpO + mpS * (mpC.x * mpH) + mpT * mpY; mpW.y += /*HEADS*/ mpC.x * mpH * clamp(dot(mpM[0].y * mpM[0].xz + mpM[2].y * mpM[2].xz, mpS.xz) / max(dot(mpM[0].xz, mpM[0].xz), 1e-6), -0.85, 0.85); vec2 mpB2 = uMpWind * mpL1 + mpP1 * (mpY * 0.42); mpW.xz += mpB2; mpW.y -= dot(mpB2, mpB2) / max(mpY, 0.05) * 0.6; mpW = mix(mpO, mpW, smoothstep(1.0, 2.2, mpD) * (1.0 - smoothstep(uMpHigh * 0.78, uMpHigh, mpD)));
  vec3 mpLocal = inverse(mat3(mpM)) * (mpW - mpM[3].xyz); vMpUv = uv; vMpS = mpS; vMpT = mpT; vMpU = mpU; { vec2 q = fract(mpM[3].xz * vec2(0.1731, 0.2917)); vMp = vec3(mix(color.r, 1.0, max(mpDn, 0.85 * (1.0 - min(1.0, length(mpM[1].xyz))))), color.g, (fract(q.x * 7.13 + q.y * 3.71) - 0.5) * uMpOwn + 0.075 * mpG * color.r); }`;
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
// (families with `clouds`: a yard of bough with its whole cloud of blossom on one picture. It lies along its bough, aAxis, and turns round that toward us; seen from its end it is as short as the bough then is. All four corners lie in its middle)
const PUFF_V = /* glsl */`
  if (aAxis.w < 0.001) { vec3 v = normalize(cameraPosition - mpO); float l = dot(mpA0, v), q = sqrt(max(0.0, 1.0 - l * l)); mpU = normalize(v + normalize(mat3(mpM) * normal) * 0.30); mpT = mpA0 - mpU * dot(mpA0, mpU); mpT = length(mpT) > 0.05 ? normalize(mpT) : normalize(cross(mpU, vec3(1.0, 0.0, 0.0))); mpS = cross(mpT, mpU);
    mpC = fract(uv * uMpGrid) * 2.0 - 1.0; mpPh = dot(mpO, vec3(0.9, 0.5, 0.7)); mpW = mpO + v * (mpH * 0.40) + (mpS * mpC.x + mpT * (mpC.y * mix(0.70, 1.0, q))) * (mpH * smoothstep(1.5, 3.0, distance(mpO, cameraPosition))) + vec3(uMpWind.x, 0.0, uMpWind.y) * (uMpSway * (sin(uMpT * 1.3 + mpPh * 0.5) + 0.5 * sin(uMpT * 2.3 + mpPh)) * 0.030);
    mpLocal = transpose(mat3(mpM)) * (mpW - mpM[3].xyz) / mpK2; vMpS = mpS; vMpT = mpT; vMpU = mpU; }`;
// a crown that throws no shadow (W.many(..., { shadow: false })) has none on itself either: which of its leaves would the sun reach? Those that see the sky, and more on its own side
const GUESS_V = /* glsl */`
  { vec2 d = mpO.xz - mpM[3].xz; vMpE = smoothstep(0.14, 0.50, color.r + 0.30 * min(1.0, length(uMpSunD)) * dot(d, normalize(uMpSunD + 1e-4)) / (length(d) + 0.6 * mpK)); }`;
const PARS = 'varying vec2 vMpUv; varying vec3 vMp; varying vec3 vMpS, vMpT, vMpU; varying float vMpE;';
// ---------------------------------------------------------------- how the light falls on it
// in shapes, as one would paint it; what falls on the far side comes through, in the colour that a leaf gives to the light. F: the family (below)
const LEAF_LIGHT = (F) => /* glsl */`
float mpSky, mpThin, mpWood, mpVein, mpSun = 1.0, mpLow = 0.0, mpOpen = 1.0; vec3 mpGlow, mpDeep, mpLitC;
vec3 mpNight(vec3 c) { return mix(c, mix(c, dot(c, vec3(0.299, 0.587, 0.114)) * vec3(0.52, 0.98, 1.02), 0.72) * 0.62, smoothstep(0.0, 0.05, c.g - max(c.r, c.b)) * uMpMoon); }      // (as look.js does it with the leaf's own colour)
float mpRust = 0.0;
void RE_Direct_Maple(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  float nl = dot(geometryNormal, directLight.direction), open = 0.12 + 1.02 * mpSky; vec3 E = directLight.color * (RECIPROCAL_PI * mpOpen);${F.calm ? ` E = mix(E, vec3(dot(E, vec3(0.299, 0.587, 0.114))), ${F.calm});` : ''}
  float k = nl * open, k1 = smoothstep(-0.05, 0.28, k), k2 = smoothstep(0.48, 0.84, k + 0.10 * mpVein) * (1.0 - mpWood);
  reflectedLight.directDiffuse += E * mix(material.diffuseColor, mpLitC, k2) * k1 * (0.50 + 0.30 * k2) * mix(mix(${F.dim}, ${F.floor || F.dim}, mpLow), vec3(1.0 + 0.55 * mpLow), mpSun);        // (mpLow: on the ground)
  // (what comes through goes through several: a crown against the sun glows down to its lowest plate, the more so the nearer we look to the sun)
  float b = -nl * (0.42 + 0.70 * mpSky), b1 = smoothstep(-0.09, 0.28, b), b2 = smoothstep(0.32, 0.78, b), fw = smoothstep(-0.1, 0.95, dot(-geometryViewDir, directLight.direction));
  reflectedLight.directDiffuse += E * mpGlow * mix(${F.through[0]}, ${F.through[1]}, b2) * (0.36 * b1 + 0.60 * b2) * (1.0 + 0.18 * fw) * mpThin * (1.0 - mpWood) * (1.0 + 0.30 * mpVein) * mix(${F.behind} * (0.40 + 0.60 * mpSky), vec3(1.18), mpSun);
  // (within a crown light comes from everywhere, through other leaves, warmer with each: no leaf in there is black)
  reflectedLight.directDiffuse += E * mpGlow * mix(${F.within[0]}, ${F.within[1]}, mpSky) * ${F.much || '(0.09 + 0.24 * mpSky)'} * (0.88 + 0.12 * nl) * (0.50 + 0.50 * mpThin) * (1.0 + 0.35 * mpVein) * (1.0 - 0.8 * mpSun) * (1.0 - mpWood);
}
// (the light from the ground and the sky on its far side; none where a picture is drawn without lamps)
vec3 mpUnder(vec3 n) {
  #if NUM_HEMI_LIGHTS > 0
    return getHemisphereLightIrradiance(hemisphereLights[0], n);
  #else
    return vec3(0.0);
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_Maple`;
// where the sun comes through crowns that are not in the picture: 0 shade .. 1 sun, for a place w in the world: broad shade, a few spots on the ground, that stir. The floor of a wood and all that grows on it ask the same
export const ROOF = /* glsl */`
float rfH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float rfV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rfH(i), rfH(i + vec2(1, 0)), f.x), mix(rfH(i + vec2(0, 1)), rfH(i + vec2(1, 1)), f.x), f.y); }
float roofed(vec3 w, vec2 sun, vec2 wind, float t) { vec2 q = w.xz - sun * w.y + 300.0 + wind * (0.10 * sin(t * 1.1 + w.x * 0.3) + 0.05 * sin(t * 2.1 + w.z * 0.6)); float a = rfV(q * 0.13 + 3.0) * 0.62 + rfV(q * 0.43 + 17.0) * 0.38, b = rfV(q * 1.15 + 5.0) * 0.6 + rfV(q * 2.7 + 8.0) * 0.4; return smoothstep(0.56, 0.65, a * 0.42 + b * 0.58 + 0.04); }`;
export const DEPTH = new WeakMap(); const CUT = 'vec4 mpA = texture2D(tMp, vMpUv, -0.5); float mpCut = 0.46;';
// F: what a family of plants brings with it:
//   name; pictures(kind) -> [colours, directions] (two textures of tex/); grid(kind) -> how many cells its sheet has, [across, up]
//   hues: GLSL with vec3 mpHue(float h), a leaf in the sun, and vec3 mpDim(float h), one in the shade; tree(kind), ground(kind): GLSL that makes mpHu, diffuseColor, mpGlow (what comes through), mpDeep (in the shade), mpLitC (in full sun) out of them
//   edge: GLSL for a strip that is about to be drawn: mpU: the way it faces, v: toward us, mpH: half its width
//   lean: GLSL, 0..1: how far a leaf's own direction counts beside that of its spray (small flowers that look everywhere would make a cloud flat)
//   clouds: true where Leaves.puff() is used
//   soft, veil: GLSL for a bough out of focus: its colours as in `tree`, and what becomes of its light (uMpSoft.x: how much of the sun reaches it)
//   bulge: how round a whole tree on a picture is lit, beside what its own clumps show
//   calm: 0..1, how little an orange sun colours them (a green leaf in it would be brown; a painter leaves it green)
//   dim, floor: how much of the sun is left where it does not reach; through, behind, within: the colour of the light that has gone through leaves; shade: how light a leaf stays in the shade; far: a crown's underside from far off
// kind: 'spray' and 'one' (on a tree), 'plain' (a frond, a blade), 'tuft' (grass, meadow.js), 'stand' (a whole tree on a picture), 'floor', 'carpet', 'fall', 'soft' (out of focus; sun, until: see softBough, maple.js). hue: of the whole plant; own: how far one differs from the next;
// light: 1, less for leaves darker than any on the scale, or [red, green, blue]; material.color and the colours of W.many's instances are laid over them as well (dim, dyed)
// tip: how much a spray turns to us; high: how far a leaf falls (metres), or, for the carpet, how much larger than life its leaves are, or, for grass, from how many metres on there is none
export function leafMaterial(F, { kind = 'spray', hue = 0.55, own = 0.11, tip = kind === 'one' ? 0.9 : 0.5, sway = 1, high = 9, sun = 0.25, until = 9, drift = null, close = 0.7, roof = 0, light = 1, silk = [1, 1, 1] } = {}) {
  return once([F.name + ' leaves', kind, hue, own, tip, sway, high, sun, until, drift, close, roof, light, silk].join(), () => {
    // (bare: the foot of a maple far off stands free under its crown, in the light of the open ground)
    const soft = kind === 'soft', rug = kind === 'carpet', bare = kind === 'stand' && F.name === 'maple', guess = kind === 'spray' || kind === 'one', T = F.pictures(kind), V = { spray: LEAF_V, one: LEAF_V, soft: LEAF_V, plain: PLAIN_V, stand: FLAT_V, floor: FLOOR_V, carpet: CARPET_V, fall: FALL_V, tuft: TUFT_V }[kind].replace('/*EDGE*/', F.edge || '').replace('/*HEADS*/', F.heads ? '(1.0 - color.r) / 0.70 *' : '') + (F.clouds && kind === 'spray' ? PUFF_V : '') + (guess ? GUESS_V : kind === 'tuft' ? ' vMpE = mix(1.0, (color.r - 0.30) / 0.70, mpDn);' : ' vMpE = 1.0;'), U = { tMp: { value: T[0] }, tMpN: { value: T[1] }, uMpHue: { value: hue }, uMpOwn: { value: own }, uMpTip: { value: tip }, uMpSway: { value: sway }, uMpHigh: { value: high }, uMpSoft: { value: new THREE.Vector2(sun, until) }, uMpClose: { value: close }, uMpDrift: { value: new THREE.Vector2(...(drift || [0, 0])) }, uMpGrid: { value: new THREE.Vector2(...F.grid(kind)) }, uMpT: LOOK.uLkT, uMpWind: LOOK.uLkWind, uMpMoon: LOOK.uLkMoon, uMpRoof: { value: roof }, uMpSunD: LOOK.uLkSunD, ...(kind === 'tuft' ? { uMpPuff: PUFF, uMpSilk: { value: new THREE.Vector3(...silk) } } : {}) };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, alphaTest: soft ? 0 : 0.01 }); m.color.fromArray(Array.isArray(light) ? light : [light, light, light]); if (soft) { m.transparent = true; m.depthWrite = false; } else m.alphaToCoverage = true; if (rug) { m.side = THREE.FrontSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; }
    const vert = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform float uMpOwn, uMpTip, uMpSway, uMpT, uMpHigh;${kind === 'tuft' ? ` uniform vec4 uMpPuff[${PUFFS}];` : ''} uniform vec2 uMpWind, uMpGrid, uMpDrift, uMpSunD; const float uMpSoftV = ${soft ? '1.0' : '0.0'}; ${kind === 'stand' || kind === 'tuft' || rug ? '' : 'attribute vec4 aAxis;'} ${kind === 'stand' || kind === 'floor' || kind === 'plain' || rug ? '' : 'attribute vec3 aMid;'}`).replace('#include <beginnormal_vertex>', V + `\n vec3 objectNormal = ${kind === 'floor' || rug ? 'normal' : 'vec3(0.0, 1.0, 0.0)'};`).replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;').replace('#include <color_vertex>', `vColor = vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
        vColor = instanceColor;
      #endif`); };
    // what a dot of the picture says: hue (or wood), sky, how thin, which way it faces, its veins
    const READ = /* glsl */`
        float mpAl = clamp((mpA.a - mpCut) / max(fwidth(mpA.a), 0.04) + 0.5, 0.0, 1.0); if (mpAl < 0.10) discard; mpA.rgb /= max(mpA.a, 0.02); vec3 mpN = texture2D(tMpN, vMpUv).rgb * 2.0 - 1.0;
        ${kind === 'stand' ? `mpVein = 0.0; vec2 mpB = vec2(vMp.x * 2.0 - 1.0, vMp.y * 2.41 - 1.36); float mpBz = sqrt(max(0.02, 1.0 - dot(mpB, mpB)));
        vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z + ${F.bulge || '1.1'} * (vMpS * mpB.x + vMpT * mpB.y + vMpU * mpBz));` : `mpVein = mpN.z;${F.lean ? ` mpN.xy *= ${F.lean};` : ''} mpN.z = sqrt(max(0.05, 1.0 - dot(mpN.xy, mpN.xy))); vec3 mpNw = normalize(vMpS * mpN.x + vMpT * mpN.y + vMpU * mpN.z);
        ${kind === 'floor' ? '' : 'vec3 mpV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz); if (dot(vMpU, mpV) < 0.0) mpNw = -mpNw;       // (its underside)'}`}
        mpWood = smoothstep(0.90, 0.97, mpA.r);`;
    const TREE = /* glsl */`${kind === 'stand' ? `float mpUp = mix(1.0, smoothstep(0.42, 0.84, vMp.y + 0.26 * (mpA.g - 0.5) - 0.10 * abs(mpB.x)), uMpClose); mpSun = smoothstep(0.20, 0.72, mpA.g) * mpUp; mpSky = mpA.g * mix(0.12, 1.0, mpUp); mpThin = (0.30 + 0.70 * mpA.b) * mix(1.0, 0.45, mpBz * mpBz);` : `mpSky = clamp(vMp.x * ${guess && F.name === 'broad' ? '(0.22 + 0.98 * mpA.g)' : '(0.45 + 0.70 * mpA.g)'}, 0.0, 1.0);${kind === 'tuft' ? ' mpSky = mix(0.85, mpSky, uMpClose);' : ''} mpThin = 0.30 + 0.70 * mpA.b;`}
        ${F.tree(kind)}${guess ? '\n#ifndef USE_SHADOWMAP\n        mpSun = vMpE;\n#endif\n' : ''}`;
    // (out of focus: a wash of its colour with the twigs in it as darker streaks; it opens before the lens and is gone from afar)
    const SOFT = /* glsl */`bool mpT0 = vMpUv.x < -1.0; vec4 mpA = mpT0 ? vec4(0.5, 0.3, 1.0, 1.0) : texture2D(tMp, vMpUv); if (mpT0) { float x = abs(fract(vMpUv.x) * 2.0 - 1.0); mpA.a = 0.62 * exp(-3.2 * x * x) * (1.0 - smoothstep(0.75, 1.0, x)) * smoothstep(0.0, 0.5, vMp.x); } float mpZ = vViewPosition.z;
        mpA.a *= smoothstep(0.35, 0.9, mpZ) * (1.0 - smoothstep(uMpSoft.y * 0.7, uMpSoft.y, mpZ)) ; if (mpA.a < 0.01) discard; mpVein = 0.0; mpWood = mpA.b * 0.85; mpSky = 0.25 + 0.75 * mpA.g; mpThin = 0.62; mpSun = uMpSoft.x; vec3 mpNw = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz); mpNw = normalize(mix(mpNw, vec3(0.0, 1.0, 0.0), 0.35));
        ${F.soft || ''}`;
    // (on the ground: fresh ones over older ones, those brown, dry and dull)
    const FLOORED = /* glsl */`float mpOldV = ${rug ? 'mpOld' : 'vMp.z'}, mpLit = ${rug ? 'vMp.z' : 'vMp.x'}; mpWood = 0.0; mpThin = 0.0; mpLow = 1.0; mpGlow = vec3(0.0); mpSky = clamp(mpLit * (0.30 + 0.85 * mpA.g), 0.0, 1.0); ${F.ground || ''}`;
    // (diffuse, vColor: white, unless a scene has given its plants a colour; one much bluer than red is for the leaves alone, the twigs stay brown)
    const night = (c) => `${c} = mpNight(${c});`;
    const TINT = ` { vec3 q = diffuse * vColor; q = mix(q, vec3(min(q.r, min(q.g, q.b))), mpWood * smoothstep(1.9, 2.4, q.b / max(q.r, 0.01))); diffuseColor.rgb *= q; mpGlow *= mix(q, sqrt(q), 0.35); mpDeep *= q; mpLitC *= q; if (uMpMoon > 0.001) { mpRust = uMpMoon * smoothstep(-0.2, 0.0, (mpLitC.r - mpLitC.g) / max(mpLitC.r, 0.004)); ${night('mpGlow')} ${night('mpDeep')} ${night('mpLitC')} } }`;
    m.onBeforeCompile = (s) => { vert(s); if (kind === 'stand') s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 n = projectionMatrix * viewMatrix * vec4(mpM[3].xyz + (mpT * 5.0 + mpU) * mpK, 1.0); n = projectionMatrix * vec4(mvPosition.xyz * (n.w / max(-mvPosition.z, 0.01)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }');      // (one depth for the whole picture, as in conifers.js)
      s.fragmentShader = '#undef ALPHA_TO_COVERAGE\n#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp, tMpN; uniform float uMpHue, uMpMoon;${kind === 'plain' ? ROOF + ' uniform float uMpRoof, uMpT; uniform vec2 uMpSunD, uMpWind;' : ''} uniform vec2 uMpSoft; uniform float uMpClose;${F.hues}`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LEAF_LIGHT(F))
      .replace('#include <map_fragment>', soft ? SOFT : (rug ? CARPET_F + FLOORED : CUT + (kind === 'tuft' ? ' float mpDown = smoothstep(0.26, 0.62, vMpU.y); mpA.a *= smoothstep(-0.05, 0.12, vMpE * 1.5 + mpA.g / max(mpA.a, 0.05) - 0.62); mpA.g = mix(mpA.g, mpA.a, 0.7 * mpDown);' : '') + READ + (kind === 'floor' ? FLOORED : TREE)) + TINT)
      .replace('#include <color_fragment>', '#undef USE_COLOR\n#include <color_fragment>').replace('#include <alphatest_fragment>', '')
      // (what stands in the shade of other leaves still gets the light that came through them: see above)
      .replace('#include <lights_fragment_begin>', soft ? '#include <lights_fragment_begin>' : THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, (_, q) => ({
        fall: `mpSun = max(0.7, ${q});`, plain: `mpSun = ${q}; if (uMpRoof > 0.001) { vec3 w = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; mpOpen = 1.0 - uMpRoof * 0.92 * (1.0 - roofed(w, uMpSunD, uMpWind, uMpT)); }` })[kind] || (guess ? `mpSun = ${q.replace(' && receiveShadow', '')}; if (!receiveShadow) mpSun *= vMpE;` : `mpSun = ${q};`)))
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(mpNw, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse = (reflectedLight.indirectDiffuse * mpDeep / max(diffuseColor.rgb, vec3(0.004)) * ' + (bare ? 'mix(0.35 + 0.80 * mpSky, 3.4, mpWood)' : '(0.35 + 0.80 * mpSky)') + ' + mpGlow * RECIPROCAL_PI * mpUnder(-geometryNormal) * 0.55 * mpThin * mpSky * (1.0 - mpWood)) * (1.0 + 0.25 * mpVein) * mix(vec3(1.0), vec3(1.05, 1.32, 1.68), uMpMoon * (1.0 - mpWood));      // (by moonlight what faces the sky is seen as well)')
      // (a crown by moonlight is more dark than light: only what faces the moon is seen, the rest is one with the night. In the shade a leaf keeps its own colour and goes toward crimson, never grey; a red or golden tree far off is no lamp by moonlight: it loses more of its colour than one we stand beside; a golden crown near us keeps its gold where the light falls on it, dulled, and is grey in its shade)
      .replace('#include <opaque_fragment>', '{ float l = dot(outgoingLight, vec3(0.299, 0.587, 0.114)), e = dot(mpDeep, vec3(0.299, 0.587, 0.114)), f = clamp(1.0 - dot(reflectedLight.directDiffuse, vec3(0.6)) / max(l, 0.004), 0.0, 1.0); outgoingLight = mix(outgoingLight, mpDeep * (l * ' + F.shade + ' / max(e, 0.004)), 0.92 * f * (1.0 - mpWood)); }' + (soft ? ' ' + F.veil : kind === 'stand' ? ' outgoingLight *= mix(' + F.far + ', vec3(1.0), ' + (bare ? 'max(mpUp, mpWood)' : 'mpUp') + '); outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.299, 0.587, 0.114)) * mix(vec3(0.34, 0.13, 0.25), vec3(1.02, 0.45, 0.55), smoothstep(0.12, 0.70, mpA.g) * mpUp), 0.9 * mpRust);' : '') + (guess && /^(broad|maple)$/.test(F.name) ? ' { float d = (mpLitC.r - mpLitC.g) / max(mpLitC.r, 0.004), l = dot(outgoingLight, vec3(0.299, 0.587, 0.114)); outgoingLight = mix(outgoingLight, l * mix(vec3(0.52, 0.62, 0.72), vec3(1.08, 0.86, 0.36), smoothstep(0.02, 0.26, l)), 0.62 * mpRust * (1.0 - smoothstep(0.42, 0.66, d)) * (1.0 - mpWood)); }' : '') + (soft ? ' outgoingLight *= diffuse * vColor;' : ' if (uMpMoon > 0.001) { float l = dot(outgoingLight, vec3(0.299, 0.587, 0.114)); outgoingLight *= mix(1.0, (0.47 + 0.65 * smoothstep(0.02, 0.17, l)) * (0.80 + 0.40 * mpSky), uMpMoon * (1.0 - mpWood));' + (((guess || kind === 'stand' || kind === 'spray') && /^(broad|maple)$/.test(F.name)) || F.name === 'fern' ? ' float f = max(clamp(1.0 - dot(reflectedLight.directDiffuse, vec3(0.6)) / max(l, 0.002), 0.0, 1.0), exp(-28.0 * l)) * uMpMoon * (1.0 - mpWood); outgoingLight = outgoingLight * (1.0 + 0.5 * f) + f * ' + (F.name === 'maple' ? 'vec3(0.046, 0.017, 0.024)' : F.name === 'fern' ? 'vec3(0.007, 0.023, 0.026)' : 'vec3(0.010, 0.034, 0.044)') + ' * (' + (kind === 'stand' ? '0.62 + 1.2 * mpA.g * mpA.g' : '0.30 + 0.75 * mpA.g + 1.2 * mpSky * mpSky') + ');      // (against the light a crown is not a hole in the picture: the sky lies on it)\n' : '') + ' }') + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => F.name + ' ' + kind; m.userData.leaf = !soft; m.userData.guess = guess; if (kind === 'floor' || soft || rug) return m;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.vertexColors = true;
    d.onBeforeCompile = (s) => { vert(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = mpLocal;').replace('void main() {', 'void main() {\n' + V); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\nuniform sampler2D tMp;`).replace('#include <map_fragment>', 'if (texture2D(tMp, vMpUv).a < 0.46) discard;'); }; d.customProgramCacheKey = () => 'leaf depth ' + F.name + ' ' + kind;      // (each family has lines of its own in there: with one key for all, a cherry took the shader of a bush and threw no shadow)
    DEPTH.set(m, d); return m;
  });
}

// The greens, for whatever is not a maple. hue: 0 the blue green of a camphor or a cedar's shade, 0.17 dark summer, 0.33 summer, 0.5 fresh, 0.67 yellow green, 0.83 gold, 1 rust. A family is made of them with
// { ...GREENS, name, pictures, grid }; wood: the colour of its stalks; more: GLSL of its own, after the colours are made
const SCALE = [[0.050, 0.120, 0.052], [0.090, 0.190, 0.046], [0.160, 0.290, 0.050], [0.270, 0.410, 0.056], [0.430, 0.500, 0.060], [0.690, 0.470, 0.046], [0.420, 0.165, 0.040]];
export const GREENS = {
  hues: /* glsl */`
const vec3 MPL[7] = vec3[7](${SCALE.map(c => `vec3(${c})`)});
const vec3 MPD[7] = vec3[7](vec3(0.014, 0.050, 0.038), vec3(0.024, 0.076, 0.042), vec3(0.044, 0.118, 0.044), vec3(0.084, 0.176, 0.044), vec3(0.170, 0.250, 0.042), vec3(0.390, 0.240, 0.032), vec3(0.200, 0.074, 0.030));
float mpAu = 0.0;       // 0 green .. 1 turned
vec3 mpHue(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPL[i], MPL[i + 1], h - float(i)); }
vec3 mpDim(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPD[i], MPD[i + 1], h - float(i)); }`,
  // (what comes through a green leaf is yellower than the leaf; what lies in the shade takes the sky's blue)
  dim: 'vec3(0.20, 0.27, 0.24)', through: ['vec3(0.62, 0.82, 0.40)', 'vec3(1.06, 1.14, 0.72)'], behind: 'vec3(0.20, 0.32, 0.13)', within: ['vec3(0.20, 0.42, 0.22)', 'vec3(0.70, 0.92, 0.50)'], shade: '0.92', far: 'vec3(0.34, 0.42, 0.46)', wood: 'vec3(0.120, 0.086, 0.056)', more: '',
  tree(kind) { const far = kind === 'stand'; return `float mpHu = uMpHue + vMp.z + ${far ? '0.05 * (mpUp - 0.5)' : '(vMp.y - 0.5) * 0.46'} + (mpA.r - 0.46) * ${far ? '0.60' : '0.44'} - 0.05 * (1.0 - mpSky);${kind === 'plain' ? ' if (vMp.y > 0.97) mpHu = 0.88 + 0.12 * mpA.r;        // (last year\'s)\n       ' : ''} diffuseColor = vec4(mix(mpHue(mpHu), ${this.wood}, mpWood), mpAl); mpAu = smoothstep(0.70, 0.84, mpHu); mpGlow = mpHue(min(mpHu + 0.10, max(mpHu, 0.68))) * mix(vec3(1.20, 1.28, 0.90), vec3(1.26, 1.06, 0.90), mpAu); mpDeep = mix(mpDim(mpHu - 0.02), diffuseColor.rgb, mpWood); mpLitC = mpHue(min(mpHu + 0.09, max(mpHu, 0.70))) * 1.10 + vec3(0.012, 0.016, 0.004); ${this.more}`; },
};
// the same for whole crowns, of trees and bushes: deeper and bluer within, so that a tree against the sun has a light and a dark side; a golden one stays gold in the shade and by moonlight
export const CROWNS = {
  ...GREENS,
  calm: '0.45 + 0.27 * mpAu', dim: 'mix(vec3(0.20, 0.27, 0.24), vec3(0.42, 0.31, 0.27), mpAu)', through: ['mix(vec3(0.42, 0.76, 0.60), vec3(0.95, 0.68, 0.52), mpAu)', 'mix(vec3(0.76, 1.00, 0.86), vec3(1.06, 0.90, 0.70), mpAu)'], behind: 'mix(vec3(0.09, 0.17, 0.15), vec3(0.36, 0.20, 0.14), mpAu)',
  within: ['mix(vec3(0.06, 0.17, 0.39), vec3(0.46, 0.22, 0.26), mpAu)', 'mix(vec3(0.22, 0.36, 0.54), vec3(0.80, 0.54, 0.46), mpAu)'], much: '(0.03 + 0.06 * mpSky + 0.20 * mpSky * mpSky)', far: 'vec3(0.47, 0.55, 0.58)',
};

// what comes nearest to a list of colours (0x5c8a4c, ...) on the scale of the greens: { hue, light }. For scenes that say with a few colours how their trees should look: hue is chosen by how light they are, `light` (red, green, blue) makes up for the rest
export function likeness(list) {
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b, all = [list].flat(), c = all.reduce((a, q) => new THREE.Color(q).toArray().map((v, i) => a[i] + v / all.length), [0, 0, 0]), l = lum(c); let i = 0; while (i < 3 && lum(SCALE[i + 1]) < l) i++;
  const f = clamp((l - lum(SCALE[i])) / (lum(SCALE[i + 1]) - lum(SCALE[i])), i ? 0 : 0.12, i < 3 ? 1 : 0.7); const t = c.map((v, k) => v / lerp(SCALE[i][k], SCALE[i + 1][k], f)); return { hue: round((i + f) / 6 * 100) / 100, light: [t[1] * clamp(t[0] / t[1], 0.86, 1.25), t[1], t[1] * clamp(t[2] / t[1], 1.05, 2.6)].map(v => round(max(0.3, v) * 100) / 100) };      // (never greener than the scale)
}

// the same for one colour that is no green at all, on the turned end of the scale: grass gone gold or red in autumn, violet where it flowers
export function turned(c) {
  const f = clamp((c.r / c.g - 1.47) / 1.08); return { hue: round((5 + f) / 6 * 100) / 100, light: [c.r, c.g, c.b].map((v, k) => round(clamp(v / lerp(SCALE[5][k], SCALE[6][k], f), 0.3, 6) * 100) / 100) };
}

// ---------------------------------------------------------------- building
// on: how much of a cell its picture fills (filled(sheet, across, up), pictures.js): what is drawn is cut down to that; whoever reads p, u and the rest finds the whole strips
export class Leaves {
  constructor(on = null) { this.on = on; this.cell = []; this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.x = []; this.i = []; this.mid = []; this.size = []; }
  // pts: along its twig, from where it joins; cell: which picture; half: half its width in metres; roll: how it is tipped to one side; hue 0..1 about 0.5
  add(pts, cell, half, roll, hue, flip = false) {
    const b = this.p.length / 3, n = pts.length, t = V3(), M = V3().lerpVectors(pts[0], pts[n - 1], 0.5), X = V3().subVectors(pts[n - 1], pts[0]), long = X.length() / 2, [x0, y0, w, h] = cell, e = 0.006, q = (round(clamp(half) * 255) * 256 + round(clamp(roll / 3 + 0.5) * 255)) / 65535; X.normalize();
    for (let k = 0; k < n; k++) { t.subVectors(pts[min(n - 1, k + 1)], pts[max(0, k - 1)]).normalize(); for (let j = 0; j < 2; j++) { this.p.push(pts[k].x, pts[k].y, pts[k].z); this.n.push(t.x, t.y, t.z); this.u.push(x0 + w * lerp(e, 1 - e, flip ? 1 - j : j), y0 + h * lerp(e, 1 - e, k / (n - 1))); this.c.push(1, clamp(hue), q); this.m.push(M.x, M.y, M.z); this.x.push(round(X.x * 127), round(X.y * 127), round(X.z * 127), round(min(1.27, long) * 100)); } }
    for (let k = 0; k < n - 1; k++) { const o = b + k * 2; this.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    this.mid.push(M); this.size.push([half, n]); this.cell.push(cell);
  }
  // a cloud round p, on a bough that runs toward `along`, on the side d of its tree (for a family with `clouds`)
  puff(p, along, d, cell, half, hue, flip = false) { const b = this.p.length / 3, [x0, y0, w, h] = cell, e = 0.006, q = (round(clamp(half) * 255) * 256 + 128) / 65535; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { this.p.push(p.x, p.y, p.z); this.n.push(d.x, d.y, d.z); this.u.push(x0 + w * lerp(e, 1 - e, flip ? 1 - i : i), y0 + h * lerp(e, 1 - e, j)); this.c.push(1, clamp(hue), q); this.m.push(p.x, p.y, p.z); this.x.push(round(along.x * 127), round(along.y * 127), round(along.z * 127), 0); } this.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); this.mid.push(V3().copy(p)); this.size.push([half, 2]); this.cell.push(cell); }
  // (every so manieth spray once more, larger: that is all the light sees of the crown. Only for sprays of two points)
  shade(every, k, BOUGH) { this.mark = this.i.length; for (let i = 0, N = this.mid.length; i < N; i += every) { const o = i * 12, A = V3(this.p[o], this.p[o + 1], this.p[o + 2]), B = V3(this.p[o + 6], this.p[o + 7], this.p[o + 8]), M = this.mid[i], [h] = this.size[i], q = h < 0.4 ? k : k * 0.62; this.add([A.sub(M).multiplyScalar(q).add(M), B.sub(M).multiplyScalar(q).add(M)], BOUGH, h * q, 0, 0.5); } return this; }
  // the empty rim of each picture cut off: its corners move in, on the picture and along the strip (across, the shader puts them where their uv says)
  cut() { const P = this.p.slice(), U = this.u.slice(), e = 0.006; let o = 0;
    this.cell.forEach(([x0, y0, w, h], i) => { const n = this.size[i][1], [l, r, b, t] = this.on(x0, y0, w, h), to = (a, c, v) => { const s = clamp((a < c ? v - e : 1 - e - v) / (1 - 2 * e) * (n - 1)); for (let j = 0; j < 2; j++) { for (let k = 0; k < 3; k++) P[(a + j) * 3 + k] = lerp(this.p[(a + j) * 3 + k], this.p[(c + j) * 3 + k], s); U[(a + j) * 2 + 1] = y0 + h * v; } };
      to(o, o + 2, max(e, b)); to(o + 2 * n - 2, o + 2 * n - 4, min(1 - e, t)); for (let j = 0; j < 2 * n; j++) U[(o + j) * 2] = x0 + w * clamp((U[(o + j) * 2] - x0) / w < 0.5 ? l : r, e, 1 - e); o += 2 * n; }); return [P, U]; }
  geo(reach) { const g = new THREE.BufferGeometry(); if (this.mark) { g.userData.shade = { start: this.mark, count: this.i.length - this.mark }; g.setDrawRange(0, this.mark); } for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aMid', this.m, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(this.x), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += reach;      // (the ball is that of the whole strips: from it is reckoned where the coarse version takes over)
    if (this.on) { const [P, U] = this.cut(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); } return g; }
}
// how much sky each spray sees between the others, from what lies over it; the crown's rim and its top are redder than what grew in the shade
export function settle(all, { dark = 0.05, red = 0.20, deep = 0.9, top, foot }) {
  const P = [], A = []; for (const L of all) L.mid.forEach((p, i) => { P.push(p); A.push(L.size[i][0] ** 2 * 3.2); });
  // (a spray sees what lies in the nine cells round it, from 5 cm to 5 m above itself. The cells are laid out one behind the other, each from its lowest spray to its highest: so one goes up through a cell and keeps two marks in every one round it, and nothing outside those is ever looked at)
  const N = P.length, cell = 1.6, G = new Map(), key = (x, z) => floor(x / cell) * 4096 + floor(z / cell), Q = new Float64Array(N * 4), at = new Int32Array(N), S = new Float64Array(N);
  for (const i of Int32Array.from(P, (_, i) => i).sort((a, b) => P[a].y - P[b].y)) { const k = key(P[i].x, P[i].z), l = G.get(k); l ? l.push(i) : G.set(k, [i]); }
  { let o = 0; for (const [k, l] of G) { G.set(k, [o, o + l.length]); for (const i of l) { at[o] = i; Q[o * 4] = P[i].x; Q[o * 4 + 1] = P[i].y; Q[o * 4 + 2] = P[i].z; Q[o++ * 4 + 3] = A[i]; } } }
  for (const [k, [a0, a1]] of G) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = G.get(k + a * 4096 + b); if (!l) continue; const end = l[1] * 4; let lo = l[0] * 4, hi = lo;
    for (let i = a0; i < a1; i++) { const px = Q[i * 4], py = Q[i * 4 + 1], pz = Q[i * 4 + 2]; while (lo < end && Q[lo + 1] - py < 0.05) lo += 4; while (hi < end && Q[hi + 1] - py <= 5) hi += 4; let s = 0; for (let j = lo; j < hi; j += 4) { const x = Q[j] - px, z = Q[j + 2] - pz, y = Q[j + 1] - py, y2 = y * y, d2 = x * x + y2 + z * z; s += Q[j + 3] * y2 / (d2 * (d2 + 0.16)); } S[at[i]] += s; } }
  const mid = S.slice().sort()[N >> 1] || 1; for (let i = 0; i < N; i++) S[i] = Math.exp(-S[i] / mid * deep);       // (half of a crown's leaves see less than 0.4 of the sky, however thick it is)
  let o = 0; for (const L of all) { let v = 0; L.size.forEach(([, n], i) => { const s = S[o + i], k = lerp(dark, 1, smooth(s * 1.05)), h = red * (s - 0.62) + 0.10 * (clamp((L.mid[i].y - foot) / (top - foot)) - 0.5); for (let j = 0; j < 2 * n; j++, v++) { L.c[v * 3] = k; L.c[v * 3 + 1] = clamp(L.c[v * 3 + 1] + h); } }); o += L.size.length; }
}
export class Wood {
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
// drawn only while the camera is between so many metres from its crown (metres of the tree itself: a bigger one is seen from further off); its shadow always, and with less. ball: measured from there, not from its own
const BALL = new THREE.Sphere(), NONE = { start: 0, count: 0 };
export function onlyFrom(o, a, b, ball = null) {
  let was = null; o.onBeforeRender = function (r, s, cam, g) { BALL.copy(this.isInstancedMesh ? this.boundingSphere : ball || g.boundingSphere).applyMatrix4(this.matrixWorld); const d = (BALL.center.distanceTo(cam.position) - BALL.radius) / (this.isInstancedMesh ? 1 : this.matrixWorld.getMaxScaleOnAxis()); if (d < a || d >= b) { was = g.drawRange; g.drawRange = NONE; } }; o.onAfterRender = (r, s, c, g) => { if (was) { g.drawRange = was; was = null; } }; return o;
}
// several versions of one mesh, one behind the other: L: [[geometry, up to how many metres from the camera], ...], the fine one first. For levels()
export function pile(L) {
  const g = new THREE.BufferGeometry(), I = [], at = []; let n = 0, S = null; for (const k in L[0][0].attributes) { const A = L.map(([q]) => q.attributes[k]), a = new A[0].array.constructor(A.reduce((s, x) => s + x.array.length, 0)); let o = 0; for (const x of A) { a.set(x.array, o); o += x.array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, A[0].itemSize, A[0].normalized)); }
  let R = 0; for (const [q, far] of L) { const i = q.index.array, d = q.userData.shade; at.push([I.length, d && d.start ? d.start : i.length, far]); if (d) S = { start: I.length + d.start, count: d.count }; for (let j = 0; j < i.length; j++) I.push(i[j] + n); n += q.attributes.position.count; R = max(R, q.boundingSphere.radius); } g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius = max(g.boundingSphere.radius, R); g.userData.levels = at; if (S) g.userData.shade = S; return g;
}
// a copy of it (clone()) keeps what three's own copies forget: the hooks that choose its version, and the shape of its shadow
const HOOKS = ['onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow', 'customDepthMaterial'];
export function faithful(o) { o.clone = function (deep) { const c = THREE.Mesh.prototype.clone.call(this, deep); for (const k of HOOKS) if (Object.hasOwn(this, k)) c[k] = this[k]; return faithful(c); }; return o; }
// one mesh with several versions in it, one behind the other in its index (g.userData.levels: [[first, how many, up to how many metres from the camera], ...], fine ones first). Its shadow is that of g.userData.shade ({ start, count }), or the last one's.
// (it works with the geometry it is given: the engine cuts wide plantings into strips, each with one of its own, and asks for each strip: cull.js)
export function levels(o) { faithful(o);
  const L = o.geometry.userData.levels, use = L.map(([start, count]) => ({ start, count })), last = o.geometry.userData.shade || use[use.length - 1]; o.geometry.setDrawRange(last.start, last.count);
  o.onBeforeRender = function (r, s, cam, g) { BALL.copy(this.isInstancedMesh ? this.boundingSphere : g.boundingSphere).applyMatrix4(this.matrixWorld); const d = (BALL.center.distanceTo(cam.position) - BALL.radius) / (this.isInstancedMesh ? 1 : this.matrixWorld.getMaxScaleOnAxis()); let i = cam.userData.thin ? -1 : L.findIndex(l => d < l[2]); g.drawRange = use[i < 0 ? L.length - 1 : i]; }; o.onAfterRender = (r, s, c, g) => { g.drawRange = last; }; o.onBeforeRender.levels = L; return o;      // (thin: the small picture a wet street or a lake mirrors, mirror.js)
}
export function lighter(o) { const g = o.geometry, S = g.userData.shade; if (!S) return o; let was = null; o.onBeforeShadow = () => { was = g.drawRange; g.drawRange = S; }; o.onAfterShadow = () => { g.drawRange = was; }; o.onBeforeShadow.shade = S; o.onBeforeShadow.of = g; return o; }
// the shade of a tree that no picture shows, one that stands behind the camera or right beside it: it throws its shadow and is not drawn. level: 0 its finest version (a shade like lace), 1 the next
export function shadeOnly(o, level = 0) {
  const g = new THREE.Group(); g.name = o.name + ', its shade'; for (const m of o.children) { const G = m.geometry, L = G.userData.levels, l = L && L[min(level, L.length - 1)], q = new THREE.BufferGeometry(); for (const k in G.attributes) q.setAttribute(k, G.attributes[k]); q.setIndex(G.index); if (l) q.setDrawRange(l[0], l[1]); q.boundingSphere = G.boundingSphere;
    const n = new THREE.Mesh(q, m.material); let was = null; n.name = m.name; n.castShadow = true; n.receiveShadow = false; if (m.customDepthMaterial) n.customDepthMaterial = m.customDepthMaterial; n.onBeforeRender = (r, s, c, g) => { was = g.drawRange; g.drawRange = NONE; }; n.onAfterRender = (r, s, c, g) => { g.drawRange = was; }; g.add(n); } return g;
}
// a tree in two versions, `near` (its groups' children) and `far`: the fine one from the lens up to `at` metres, the coarse one from there on and for the shadow of both
// (all its parts measure from one ball, the widest of theirs: each from its own, and for some frames the fine crown is gone already and the coarse one not yet there, a bare tree)
export function nearAndFar(g, near, far, at) {
  const ball = [...near, ...far].map(m => m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)).reduce((a, b) => b.radius > a.radius ? b : a).clone();
  for (const m of near) { onlyFrom(m, -1e9, at, ball); m.castShadow = false; g.add(m); } for (const m of far) { onlyFrom(m, at, 1e9, ball); g.add(m); } return g;
}
// the sprays of a sheet (two by two) as a lens shows them that looks at something further off: soft all over (hue of the leaves, sky, how much of it is twig, cover)
export const outOfFocus = (name, im) => once(name + ' out of focus', () => { const { width: W0, height: H0, data: D } = im, W = 512, k = max(1, W0 / W), H = round(H0 / k), N = W * H; let A = new Float32Array(N * 5); const O = new Uint8Array(N * 4), S = 2.7, K = Array.from({ length: 17 }, (_, i) => Math.exp(-((i - 8) ** 2) / (2 * S * S))), all = K.reduce((a, b) => a + b, 0), half = W / 2, tall = H / 2; if (W0 < W) return new THREE.DataTexture(new Uint8Array(4), 1, 1);
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const s = ((H0 - 1 - y) * W0 + x) * 4, o = (floor(y / k) * W + floor(x / k)) * 5, a = D[s + 3] / 255 / (k * k), w = clamp((D[s] / 255 - 0.90) / 0.07); A[o] += D[s] / 255 * a * (1 - w); A[o + 1] += a * (1 - w); A[o + 2] += D[s + 1] / 255 * a; A[o + 3] += a * w; A[o + 4] += a; }
  // (once along, once across, each picture for itself)
  for (const [dx, dy] of [[1, 0], [0, 1]]) { const B = new Float32Array(N * 5); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = x < half ? 0 : half, cy = y < tall ? 0 : tall, o = (y * W + x) * 5; for (let i = 0; i < 17; i++) { const X = x + dx * (i - 8), Y = y + dy * (i - 8); if (X < cx || X >= cx + half || Y < cy || Y >= cy + tall) continue; const q = (Y * W + X) * 5, w = K[i] / all; for (let c = 0; c < 5; c++) B[o + c] += A[q + c] * w; } } A = B; }
  for (let i = 0; i < N; i++) { const o = i * 5, x = i % W % half, y = floor(i / W) % tall, rim = smooth(min(x, half - 1 - x, y + 6, tall - 1 - y) / 16), a = A[o + 4]; O[i * 4] = 255 * clamp(A[o] / max(A[o + 1], 1e-4)); O[i * 4 + 1] = 255 * clamp(A[o + 2] / max(a, 1e-4)); O[i * 4 + 2] = 255 * clamp(A[o + 3] / max(a, 1e-4)); O[i * 4 + 3] = 255 * clamp(a * 1.12 * rim); }
  const t = new THREE.DataTexture(O, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
// and a bough hung with them, close to the lens (softBough, maple.js; cherryBough, cherry.js). It grows from its origin along +x, `reach` metres, and hangs down at its end by `droop` of that; cells: its sprays in the sheet, [left, bottom, wide, high, metres]
export function softSprays(name, cells, { seed = 1, reach = 2.4, droop = 0.35, rich = 1 } = {}) {
  return once([name + ' soft bough', seed, reach, droop, rich].join(), () => { const r = rng(seed * 17 + 5), L = new Leaves(), z = r() * 6, Q = (s) => V3(reach * s, -droop * reach * s * s + 0.05 * reach * (sin(s * 5 + z) - sin(z)), 0.10 * reach * (sin(s * 4 + z * 2) - sin(z * 2)));
    const twig = (P, w0, w1) => { const n = P.length; for (let i = 0; i < n - 1; i++) { const o = L.p.length; L.add([P[i], P[i + 1]], [-9, 0, 1, 1], lerp(w0, w1, (i + 0.5) / (n - 1)), 0, 0.5); for (let j = 0; j < 4; j++) { const k = i + (j >> 1), t = V3().subVectors(P[min(n - 1, k + 1)], P[max(0, k - 1)]).normalize(); L.n[o + j * 3] = t.x; L.n[o + j * 3 + 1] = t.y; L.n[o + j * 3 + 2] = t.z; if (k === 0 || k === n - 1) L.c[o + j * 3] = 0; } } };      // (uv below zero: wood; it comes and goes softly at both ends)
    twig(Array.from({ length: 13 }, (_, i) => Q(i / 12)), 0.060 * reach / 2.4, 0.026); const n = round(reach * 2.4 * rich); for (let i = 0; i < n; i++) { const s = lerp(0.04, 1, ((i + r()) / n) ** 1.25), p = Q(s), w = (i & 1 ? 1 : -1) * (0.35 + 0.9 * r()), l = reach * (0.42 - 0.26 * s) * (0.6 + 0.7 * r()) + 0.15, d = V3(cos(w), -0.25 - 0.5 * r() * droop, sin(w)).normalize(), e = p.clone().addScaledVector(d, l), h = p.clone().lerp(e, 0.5).add(V3(0, 0.06 * l, 0)); twig([p, h, e], 0.026, 0.018);
      for (let j = 0, m = max(1, round(l / 0.34)); j < m; j++) { const t = (j + 0.8) / m, q = p.clone().lerp(e, t), a = w + (r() - 0.5) * 1.3, f = V3(cos(a), -0.45 - 0.6 * r(), sin(a)).normalize(), c = cells[floor(r() * cells.length)], k = 1.25 * (0.8 + 0.4 * r()) * c[4]; L.add([q.clone().addScaledVector(f, -0.03 * k), q.clone().addScaledVector(f, 0.97 * k)], c, k / 2, (r() - 0.5) * 0.9, 0.5 + (r() - 0.5) * 0.34, r() < 0.5); } }
    return L.geo(0.8); });
}
// places: [[x, y, z, turn, scale], ...]. shadow: they throw one; hard: the stems can be crashed into; light: all in their light version (a hill or a town one never comes near to);
// apart: each is drawn by itself, near or light by its own distance (a few that stand far from one another; by the dozen they are cheaper in one go: strips of a planting go over from one version to the other)
export function plantOut(W, o, places, { shadow = true, hard = true, stem = 0.45, light = false, apart = false } = {}) {
  if (apart || o.children.length > 2) return places.map(([x, y, z, ry = 0, k = 1]) => { const t = o.clone(); t.children.forEach((m, i) => { const q = o.children[i]; for (const k of ['onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow', 'customDepthMaterial']) if (Object.hasOwn(q, k)) m[k] = q[k]; m.castShadow = shadow && q.castShadow; }); t.scale.setScalar(k); return W.add(t, x, z, { y, ry, solid: hard ? [stem * k, stem * k] : false }); });
  const L = W.many(o, places); for (const m of L) { m.castShadow = shadow; if (m.material.userData.leaf) m.customDepthMaterial = DEPTH.get(m.material); else if (hard) m.userData.hard = { name: o.name };
    const v = light && m.geometry.userData.levels?.at(-1), R = v && { start: v[0], count: v[1] }; if (R) m.onBeforeRender = (r, s, c, g) => { g.drawRange = R; }; } return L;
}
