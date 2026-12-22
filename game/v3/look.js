// The film's finish over everything (round 8, 2026-12-18). Jerry felt the level "has lacked something from the very
// start" and pointed at The Starry Flight; reading its source, the thing we lacked is one medium over every object:
// there every mesh goes through one oil-paint material, is lit by the sky, fades into the air with distance, has the
// shadows of clouds drifting over it and is moved by one wind. Here every MeshStandardMaterial in the world gets the
// same few lines added to its shader (on top of whatever it already does), and the numbers come per scene from the
// table below, blended like the light:
//   - shade: what is out of the sun takes the sky's colour (lavender in her room, blue on the snow, deep blue at night)
//     and is lifted, never black;
//   - rim: edges catch the sky, and the sun's colour where the light comes from behind (the snow's gold-lit leaves);
//   - grain: surfaces are painted, not plastic: soft brush marks and a slow drift of warm and cool;
//   - air: the far part of the picture goes over to the sky's colour;
//   - cloud: outdoors, the shadows of clouds drift over the ground and everything on it;
//   - wind: grass, flowers and crowns sway in one wind whose gusts roll over the land as a wave;
//   - front: at a change of scene, the cells the front has just passed light up cyan for a moment and go out one by
//     one: the film's own way of building and taking down her worlds (bars 12-15, 20, 23, 31).
// The line itself is not touched (main.js), nor glows, sprites and our own shader materials.
import * as THREE from 'three';
import { smooth, lerp, clamp } from '../engine/tween.js';
import { held } from './rewind.js';

export const LOOK = {
  uLkShade: { value: new THREE.Color(1, 1, 1) }, uLkShadeK: { value: 0 }, uLkLift: { value: 0 }, uLkTerm: { value: 0 },
  uLkRim: { value: new THREE.Color(1, 1, 1) }, uLkRimK: { value: 0 },
  uLkAir: { value: new THREE.Color(1, 1, 1) }, uLkAirK: { value: 0 }, uLkAirR: { value: new THREE.Vector2(16, 72) },
  uLkGrain: { value: 0 }, uLkCloud: { value: 0 }, uLkT: { value: 0 },
  uLkWind: { value: new THREE.Vector2(0.8, 0.6) }, uLkWindK: { value: 0 },
  uLkFront: { value: new THREE.Vector4(0.633, 0.774, 0, 1) },     // the front's direction (x, z), where it starts, how far it runs
  uLkSweep: { value: new THREE.Vector3(-1, 1, 0) },                // how far through its run (0..1), the run in seconds, on (0/1)
  uLkFrontC: { value: new THREE.Color(0x8ff0ff) },
  uLkSunD: { value: new THREE.Vector2(0.8, 0) }, uLkDap: { value: 0 },          // sun through leaves: how the sun slants (x/y, z/y), how deep the shade
  uLkHead: { value: new THREE.Vector4(0, 0, 0, 0) }, uLkHeadC: { value: new THREE.Color(0xff8fc0) },     // the line's own light on what it passes (w: how strong)
  uLkHead2: { value: new THREE.Vector4(0, 0, 0, 0) }, uLkHeadC2: { value: new THREE.Color(0xffb050) },   // and the other line's, where two run
  // her room in the morning (zone_room.js): where the hall lies (x, z, its axis), its first bay, the window wall, how much, its end; and the sun's slant in it
  uLkRmA: { value: new THREE.Vector4(0, 0, 1, 0) }, uLkRmB: { value: new THREE.Vector4(0, -14, 0, 0) }, uLkRmS: { value: new THREE.Vector2(0, -1) },
  uLkPool: { value: 0 },                                                                                // how far the light falls off away from the line
};
// and for the whole picture (main.js hands it to post.js): its darks lean to this place's shade colour, its lights to
// the colour of its sun, so even what has its own shader (sky, glows, water, the line's surroundings) is in one light
export const GRADE = { shade: new THREE.Color(1, 1, 1), light: new THREE.Color(1, 1, 1), k: 0, leak: 0, leakC: new THREE.Color(1, 1, 1) };
// the windows of that room: a bay's length, half a window's width, where its arch springs, the arch's rise, the sill, the top of the walls (metres)
export const ROOMC = { PIT: 6.4, HW: 2.2, SPR: 6.5, RISE: 1.7, SILL: 0.7, ROOF: 10.4 };
const F1 = (v) => v.toFixed(3);
export const LOOKCFG = { low: false };     // ?low and small phones: no painted grain (fine detail a small screen can't show anyway)

// ---------------------------------------------------------------- the shader lines
const COMMON_V = /* glsl */`
varying vec3 vLkW;
uniform float uLkT, uLkWindK;
uniform vec3 uLkWindP;
uniform vec2 uLkWind;`;
// world position (after anything else moved the vertex: the fronts that raise things out of the ground), then the wind
const WIND_V = /* glsl */`
{
  vec3 lkWp = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
  float lkA = uLkWindP.x * uLkWindK;
  if (lkA > 0.0) {
    vec4 lkO = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      lkO = instanceMatrix * lkO;
    #endif
    lkO = modelMatrix * lkO;                                     // the plant's own foot: its beat in the wind
    // how much this point moves: by its height in the plant (0: grass, stems: 0 at the foot, 1 at the top), all of it
    // (1: a flower head, a crown), or by its height above the ground (2: bamboo, culm and leaves alike, so they stay together)
    float lkH = uLkWindP.y < 0.5 ? pow(clamp(transformed.y, 0.0, 1.4), 1.6) : uLkWindP.y < 1.5 ? 1.0 : pow(clamp(lkWp.y / uLkWindP.z, 0.0, 1.2), 1.6);
    float lkPh = dot(lkO.xz, vec2(0.37, 0.61));
    float lkG = sin(dot(lkO.xz, uLkWind) * 0.2244 - uLkT * 2.468);   // a gust rolling over the land: 28 m apart, 11 m/s
    float lkS = 0.5 * sin(uLkT * 1.9 + lkPh * 3.1) + 0.22 * sin(uLkT * 3.4 + lkPh * 5.3) + 0.7 * max(lkG, 0.0) + 0.2;
    lkWp.xz += uLkWind * (lkA * lkH * lkS);
    lkWp.y -= lkA * lkH * abs(lkS) * 0.2;
    mvPosition = viewMatrix * vec4(lkWp, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #if NUM_CLIPPING_PLANES > 0
      vClipPosition = - mvPosition.xyz;
    #endif
  }
  vLkW = lkWp;
}`;
const COMMON_F = /* glsl */`
varying vec3 vLkW;
uniform vec3 uLkShade, uLkRim, uLkAir, uLkFrontC, uLkHeadC, uLkHeadC2;
uniform vec4 uLkHead, uLkHead2;
uniform vec2 uLkSunD;
uniform float uLkDap, uLkPool;
uniform float uLkShadeK, uLkLift, uLkTerm, uLkRimK, uLkAirK, uLkGrain, uLkCloud, uLkT;
uniform vec2 uLkAirR, uLkWind;
uniform vec4 uLkFront;
uniform vec3 uLkSweep;
float lkHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float lkNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lkHash(i), lkHash(i + vec2(1.0, 0.0)), f.x), mix(lkHash(i + vec2(0.0, 1.0)), lkHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
uniform vec4 uLkRmA, uLkRmB; uniform vec2 uLkRmS;
// the glass of the window wall at (along it, up it), its edges and bars blurred by s
float rmWin(float a, float h, float s) {
  float q = (a - uLkRmB.x) / ${F1(ROOMC.PIT)}, k = floor(q); if (mod(k, 3.0) > 1.5 || a > uLkRmB.w || k < 0.0) return 0.0;
  float f = (fract(q) - 0.5) * ${F1(ROOMC.PIT)}, x = abs(f), e = f / ${F1(ROOMC.HW)}, top = ${F1(ROOMC.SPR)} + ${F1(ROOMC.RISE)} * sqrt(max(0.0, 1.0 - e * e));
  float o = (1.0 - smoothstep(${F1(ROOMC.HW - 0.1)} - s, ${F1(ROOMC.HW - 0.1)} + s, x)) * smoothstep(${F1(ROOMC.SILL)} - s, ${F1(ROOMC.SILL)} + s, h) * (1.0 - smoothstep(top - s, top + s, h));
  if (o <= 0.001) return 0.0;
  float up = step(${F1(ROOMC.SPR)}, h), d = min(min(x - 0.05, abs(x - ${F1(ROOMC.HW / 2)})), min(abs(fract((h - ${F1(ROOMC.SILL)}) / 1.45 + 0.5) - 0.5) * 1.45 + up * 9.0, abs(h - ${F1(ROOMC.SPR)}) - 0.04));
  o *= mix(1.0, smoothstep(0.03 - s, 0.05 + s, d), 1.0 / (1.0 + s * 3.0));
  return o * (1.0 - 0.6 * smoothstep(${F1(ROOMC.HW - 0.75)}, ${F1(ROOMC.HW - 0.5)}, x) * (1.0 - up));          // (the curtains, drawn aside)
}
// how much sun reaches a point of the room: back along its ray to the window wall, through the leaves outside
float rmLit(vec3 p) {
  vec2 d = p.xz - uLkRmA.xy; float a = dot(d, uLkRmA.zw), c = dot(d, vec2(-uLkRmA.w, uLkRmA.z)), t = (uLkRmB.y - c) / uLkRmS.y;
  if (t <= 0.0) return 0.0;
  float a0 = a + uLkRmS.x * t, h = p.y + t, over = max(smoothstep(${F1(ROOMC.ROOF - 0.3)}, ${F1(ROOMC.ROOF + 0.9)}, h), smoothstep(uLkRmB.w - 0.3, uLkRmB.w + 0.6, a0));
  float L = rmWin(a0, h, 0.02 + 0.010 * t); if (L < 0.001 && over < 0.001) return 0.0;
  vec2 lf = vec2(a0 + 0.12 * sin(uLkT * 0.7 + h), h + 0.06 * sin(uLkT * 1.1 + a0));                      // a tree's leaves stirring before the glass
  float lv = lkNoise(lf * 0.55 + 2.7) * 0.5 + lkNoise(lf * 2.6) * 0.5; L *= 1.0 - 0.55 * smoothstep(0.58, 0.68, lv);
  return max(L, over * 0.85);
}`;
// painted, not plastic: brush marks long one way and short the other, at two sizes, and a slow drift of warm and cool
const GRAIN_F = /* glsl */`
if (uLkGrain > 0.0) {
  vec3 lkq = vLkW;
  vec2 lkb = vec2(lkq.x * 0.8 + lkq.z * 0.45, lkq.z * 0.8 - lkq.x * 0.45) + lkq.y * vec2(0.9, 1.7);
  float lkB = (lkNoise(vec2(lkb.x * 1.1, lkb.y * 4.6)) - 0.5) * 0.7 + (lkNoise(vec2(lkb.x * 2.7, lkb.y * 10.0) + 5.3) - 0.5) * 0.3;
  float lkHue = lkNoise(lkq.xz * 0.09 + lkq.y * 0.05 + 11.0);
  diffuseColor.rgb *= 1.0 + uLkGrain * lkB * 1.7;
  diffuseColor.rgb *= mix(vec3(1.0 + uLkGrain * 0.35, 1.0, 1.0 - uLkGrain * 0.35), vec3(1.0 - uLkGrain * 0.35, 1.0, 1.0 + uLkGrain * 0.35), lkHue);
}`;
// clouds over the sun, and the colour of what is out of it
const SHADE_F = /* glsl */`
#if NUM_DIR_LIGHTS > 0
  float lkSunL = max(dot(directionalLights[0].color, vec3(0.299, 0.587, 0.114)), 0.05);
#else
  float lkSunL = 1.0;
#endif
if (uLkCloud > 0.001) {
  vec2 lkc = vLkW.xz * 0.021 + uLkWind * uLkT * 0.045;           // a few big clouds' shadows, drifting with the wind
  float lkC = lkNoise(lkc) * 0.6 + lkNoise(lkc * 2.3 + 7.1) * 0.28 + lkNoise(lkc * 5.3 - 3.7) * 0.12;
  float lkCs = smoothstep(0.57, 0.66, lkC) * uLkCloud;
  reflectedLight.directDiffuse *= 1.0 - lkCs; reflectedLight.directSpecular *= 1.0 - lkCs;
}
if (uLkDap > 0.001) {
  // crowns out of the picture: broad patches of shade with spots of sun in them, laid along the sun's own slant (so
  // they climb over a stone the way a shadow does), the spots stirring in the wind
  vec2 lkp = vLkW.xz - uLkSunD * vLkW.y;
  float lkM = smoothstep(0.47, 0.6, lkNoise(lkp * 0.085 + 3.7) * 0.72 + lkNoise(lkp * 0.31 - 8.1) * 0.28);
  if (lkM > 0.01) {
    vec2 lks = uLkWind * (0.10 * sin(uLkT * 1.3 + lkp.x * 0.4) + 0.06 * sin(uLkT * 2.3 + lkp.y * 0.7));
    float lkN = lkNoise((lkp + lks) * 1.25) * 0.6 + lkNoise((lkp - lks * 1.4) * 2.9 + 4.4) * 0.4;
    float lkL = 1.0 - lkM * (1.0 - smoothstep(0.5, 0.64, lkN)) * uLkDap;
    reflectedLight.directDiffuse *= lkL; reflectedLight.directSpecular *= lkL;
  }
}
if (uLkRmB.z > 0.001) {
  // the sun comes into her room by its windows only; what they light throws a little of its warmth back
  float lkW = mix(1.0, 0.12 + 1.95 * rmLit(vLkW), uLkRmB.z);
  reflectedLight.directDiffuse *= lkW; reflectedLight.directSpecular *= lkW;
}
if (uLkShadeK > 0.001) {
  // how much sun reaches here (0 in shade, 1 full on): the sun's own share of the light, against the surface's colour
  float lkAlb = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.02);
  float lkDir = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114)) * 3.14159 / (lkAlb * lkSunL);
  float lkSh = (1.0 - smoothstep(0.04, 0.6, lkDir)) * uLkShadeK;
  // in the shade the local colour takes the sky's colour, and runs a little richer, never grey (a painter's shadow:
  // lavender on a cream wall, blue on snow, deep teal-green under a tree on the grass); lift: raised, never black
  vec3 lkI = reflectedLight.indirectDiffuse;
  float lkIl = dot(lkI, vec3(0.299, 0.587, 0.114));
  vec3 lkIs = max(mix(vec3(lkIl), lkI, 1.0 + 0.6 * uLkShadeK), 0.0) + mix(diffuseColor.rgb, vec3(lkAlb), 0.25) * uLkLift;
  reflectedLight.indirectDiffuse = mix(lkI, lkIs * uLkShade, lkSh);
  // and where the light turns into the shade the colour runs richer (the warm edge of a painted shadow)
  float lkTm = smoothstep(0.02, 0.18, lkDir) * (1.0 - smoothstep(0.22, 0.6, lkDir)) * uLkTerm;
  reflectedLight.directDiffuse += diffuseColor.rgb * (diffuseColor.rgb / lkAlb) * lkTm * lkSunL * 0.05;
}
// the line is a light: what it goes past takes its colour for a moment, on the side that faces it
if (uLkHead.w > 0.001) {
  vec3 lkH = uLkHead.xyz - vLkW; float lkR = dot(lkH, lkH);
  if (lkR < 100.0) {
    float lkN = dot(normal, (viewMatrix * vec4(lkH / sqrt(lkR + 1e-4), 0.0)).xyz) * 0.55 + 0.45;
    float lkA = 1.0 - lkR * 0.01;
    reflectedLight.directDiffuse += diffuseColor.rgb * uLkHeadC * (uLkHead.w * max(lkN, 0.0) * lkA * lkA / (1.0 + lkR * 0.24));
  }
}
if (uLkHead2.w > 0.001) {
  vec3 lkH = uLkHead2.xyz - vLkW; float lkR = dot(lkH, lkH);
  if (lkR < 100.0) {
    float lkN = dot(normal, (viewMatrix * vec4(lkH / sqrt(lkR + 1e-4), 0.0)).xyz) * 0.55 + 0.45;
    float lkA = 1.0 - lkR * 0.01;
    reflectedLight.directDiffuse += diffuseColor.rgb * uLkHeadC2 * (uLkHead2.w * max(lkN, 0.0) * lkA * lkA / (1.0 + lkR * 0.24));
  }
}`;
// the sky on the edges, the air in the distance, and the cells of a passing front
const FINISH_F = /* glsl */`
{
  vec3 lkV = normalize(vViewPosition);
  // only true edges (the outline of a thing against what is behind it), and not what faces the sky: the floor, seen
  // from above at a slant, would otherwise go milky all over
  float lkUp = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  float lkF = smoothstep(0.5, 0.97, 1.0 - clamp(dot(normal, lkV), 0.0, 1.0)) * (1.0 - smoothstep(0.45, 0.8, lkUp));
  #ifdef LOOK_ROCK
    lkF *= 0.22;                                   // (split rock: its clefts are all edges, and the sky's light in them read as white wire)
  #endif
  #ifdef LOOK_FINE
    lkF *= 0.3 * (1.0 - smoothstep(0.05, 0.3, length(fwidth(normal))));      // (joinery: at every softened edge the light broke up into a row of stitches)
  #endif
  #ifdef LOOK_GROUND
    lkF = 0.0;
  #endif
  #if NUM_DIR_LIGHTS > 0
    float lkBack = clamp(dot(-lkV, directionalLights[0].direction), 0.0, 1.0);
    vec3 lkSunC = directionalLights[0].color / max(dot(directionalLights[0].color, vec3(0.299, 0.587, 0.114)), 0.05);
  #else
    float lkBack = 0.0; vec3 lkSunC = vec3(1.0);
  #endif
  vec3 lkRimC = mix(uLkRim, lkSunC, lkBack * 0.6);
  outgoingLight += lkRimC * (lkF * uLkRimK * (0.5 + 1.1 * lkBack)) * (0.3 + 0.7 * diffuseColor.rgb);
  if (uLkSweep.z > 0.5 && uLkSweep.x < 1.0) {
    // a ragged band of cells just behind the front (the side where the new place already is): each lights up as the
    // front goes over it and goes out a few metres later, some sooner, some later, so the band frays at its back
    float lkK = clamp(uLkSweep.x, 0.0, 1.0);
    float lkD = uLkFront.z + uLkFront.w * lkK * lkK * (3.0 - 2.0 * lkK) - dot(vLkW.xz, uLkFront.xy);   // metres behind the front
    vec3 lkCell = floor(vLkW / 0.42);
    float lkH = lkHash(lkCell.xz + lkCell.y * vec2(7.13, 3.71));
    float lkOn = step(0.0, lkD) * step(lkD, 0.5 + 5.5 * lkH * lkH) * step(0.45, lkH);
    vec3 lkE = abs(fract(vLkW / 0.42) - 0.5);
    float lkEdge = smoothstep(0.36, 0.5, max(max(lkE.x, lkE.y), lkE.z));
    outgoingLight = mix(outgoingLight, uLkFrontC * (1.25 + 0.9 * lkEdge), lkOn * 0.7);
  }
  if (uLkPool > 0.001) {                         // the light gathers where the line is: away from it things go down toward the shade's colour
    float lkFar = smoothstep(7.0, 34.0, length(vLkW.xz - uLkHead.xz));
    outgoingLight *= mix(vec3(1.0), uLkShade * 0.42, lkFar * uLkPool);
  }
  outgoingLight = mix(outgoingLight, uLkAir, uLkAirK * smoothstep(uLkAirR.x, uLkAirR.y, length(vViewPosition)));
}`;

const WINDU = new WeakMap();        // each material's own wind (see setWind), kept so it can change after the shader is built
const windU = (m) => { let u = WINDU.get(m); if (!u) { const w = m.userData.wind; u = { value: new THREE.Vector3(w ? w.a : 0, w ? w.mode : 0, w ? w.href : 1) }; WINDU.set(m, u); } return u; };
function patch(sh, m) {
  if (sh.vertexShader.includes('vLkW')) return;        // (a copy that took over the hook of one already done)
  for (const k in LOOK) sh.uniforms[k] = LOOK[k];
  sh.uniforms.uLkWindP = windU(m);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + COMMON_V)
    .replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>' + WIND_V);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + COMMON_F)
    .replace('#include <color_fragment>', '#include <color_fragment>' + GRAIN_F)
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>' + SHADE_F)
    .replace('#include <opaque_fragment>', FINISH_F + '\n#include <opaque_fragment>');
}
// give one material the finish (keeping its own shader changes); wind: { a: metres, rigid } for plants
const DONE = new WeakSet();          // (not a flag in userData: copies of a material carry that over, but not the hook)
export function lookify(m) {
  if (!m || !m.isMeshStandardMaterial || DONE.has(m)) return;
  DONE.add(m);
  const prev = m.onBeforeCompile, own = prev !== THREE.Material.prototype.onBeforeCompile;
  const pk = m.customProgramCacheKey, base = pk === THREE.Material.prototype.customProgramCacheKey ? prev.toString() : null;   // (the default key is the hook's own source: take it before the hook changes)
  m.onBeforeCompile = function (sh, r) { if (own) prev.call(this, sh, r); patch(sh, this); };
  m.customProgramCacheKey = function () { return (base ?? pk.call(this)) + '|lk1'; };
  m.needsUpdate = true;
}
// everything under root (run again now and then: a few things are made later, as they come in)
export function lookScene(root) {
  root.traverse(o => { if (o.material) for (const m of [].concat(o.material)) lookify(m); });
}
// a plant's sway: a = metres at the top, mode 0 by its own height (geometry 0..1), 1 all of it, 2 by height above the
// ground up to href metres. Never lamps (Jerry, 2026-12-17: hanging lamps that bob looked wrong).
export function setWind(m, a, mode = 0, href = 1) {
  if (m) for (const x of [].concat(m)) { x.userData.wind = { a, mode, href }; const u = WINDU.get(x); if (u) u.value.set(a, mode, href); }
  return m;
}

// ---------------------------------------------------------------- the finish of each place (colours chosen against
// the film's frames for each scene, film-study/keyframes; held, then blended over the same windows as the light)
// shade: multiplies the light in shadow; lift: how far shadow is raised toward that colour; rim: edge colour; air: how
// far the distance goes to the sky (the colour is the scene's own sky, L.bg); grain; cloud: cloud-shadow depth; wind
const F = (shade, shadeK, lift, rim, rimK, airK, grain, cloud, wind, term = 0.6) => ({ shade: new THREE.Color(...shade), shadeK, lift, rim: new THREE.Color(...rim), rimK, airK, grain, cloud, wind, term });
const ROOM = F([0.97, 0.79, 0.88], 0.82, 0.1, [1.0, 0.9, 0.84], 0.5, 0.08, 0.09, 0, 0);       // her room, morning: a dusky rose shade (lavender alone made everything violet), warm edges
const DOMEL = F([0.76, 0.84, 1.2], 0.85, 0.08, [0.85, 0.93, 1.0], 0.6, 0.12, 0.08, 0.22, 0);   // the glass room in the sky
const SOILL = F([0.8, 0.84, 1.16], 0.8, 0.08, [0.95, 0.97, 1.0], 0.5, 0.16, 0.1, 0.28, 0.3);  // olive slabs under a pale blue sky
const WHITE = F([0.94, 0.94, 1.04], 0.5, 0.12, [1, 1, 1], 0.4, 0.2, 0.05, 0, 0);              // the white world (bars 16, 32)
const SKETCH = F([1, 1, 1], 0, 0, [1, 1, 1], 0, 0, 0, 0, 0, 0);                                // the canyon as a line drawing: leave it alone
const CANY = F([0.66, 0.72, 1.26], 0.9, 0.1, [0.62, 0.78, 1.0], 0.65, 0.16, 0.1, 0.36, 1);    // red rock, cobalt sky: blue-violet shade
const CANYG = F([0.66, 0.72, 1.26], 0.9, 0.1, [1.0, 0.82, 0.55], 0.8, 0.16, 0.1, 0.36, 1);   // the canyon late in the afternoon: gold edges
const SNOWL = F([0.62, 0.76, 1.3], 0.95, 0.16, [1.0, 0.78, 0.42], 0.95, 0.14, 0.07, 0, 0.6);  // golden backlight: blue shade, gold edges
const CAVEL = F([0.66, 0.86, 1.2], 0.85, 0.12, [0.55, 0.95, 1.0], 0.75, 0.12, 0.06, 0, 0);    // icicle cave: cyan
const AUR = F([0.62, 0.92, 1.1], 0.85, 0.12, [0.55, 1.0, 0.78], 0.7, 0.14, 0.06, 0, 0.5);     // aurora: teal, green edges
const MEAD = F([0.7, 0.88, 1.2], 0.9, 0.1, [1.0, 0.95, 0.82], 0.55, 0.12, 0.1, 0.3, 1);       // the meadow in the sun: teal-green shade
const MNIGHT = F([0.56, 0.62, 1.24], 0.85, 0.1, [1.0, 0.74, 0.45], 0.5, 0.12, 0.06, 0, 0.5);  // the meadow at night, amber lamps
const BAMB = F([0.74, 0.94, 1.04], 0.8, 0.1, [0.9, 1.0, 0.9], 0.55, 0.22, 0.08, 0.2, 0.8);   // misty bamboo shallows
const CLIFFL = F([0.56, 0.6, 1.32], 0.9, 0.07, [0.85, 0.8, 1.0], 0.8, 0.1, 0.06, 0, 0.3);   // (round 13: deeper blue shade, less haze: the film's night is dark and clear)  // the ice cliff under a purple night
const BATHL = F([0.84, 0.88, 1.1], 0.75, 0.1, [0.95, 0.96, 1.0], 0.45, 0.06, 0.07, 0, 0);     // the bath, grey daylight
const BWL = F([0.94, 0.94, 0.98], 0.6, 0.12, [1, 1, 1], 0.5, 0.14, 0.1, 0, 0);                // black and white
const DUSKL = F([0.68, 0.68, 1.22], 0.9, 0.1, [0.7, 0.8, 1.0], 0.6, 0.06, 0.07, 0, 0);        // her room at dusk, blue window light
const SKYL = F([0.82, 0.9, 1.14], 0.75, 0.14, [0.95, 0.98, 1.0], 0.55, 0.12, 0.07, 0.15, 0.2);  // bar 65: the glass box in the pale blue sky
const STREETL = F([0.84, 0.86, 1.12], 0.9, 0.1, [1.0, 0.9, 0.74], 0.65, 0.14, 0.08, 0.35, 0.8);   // bars 65.3-68: the street on a clear afternoon
const WASHIL = F([0.9, 0.74, 0.74], 0.8, 0.12, [1.0, 0.86, 0.6], 0.7, 0.14, 0.08, 0, 0.1);      // bar 69 (round 13): the room in golden light, warm brown shade
const SAKURAL = F([0.82, 0.78, 1.04], 0.85, 0.12, [1.0, 0.9, 0.95], 0.6, 0.14, 0.08, 0.4, 0.7); // bar 70.7: under the cherries
const WHITEL = F([0.92, 0.9, 1.0], 0.6, 0.25, [1.0, 1.0, 1.0], 0.4, 0.2, 0.05, 0, 0);          // bar 71.7: white space
const PETALL = F([1.0, 0.72, 0.95], 0.7, 0.16, [1.0, 0.62, 0.9], 0.7, 0.2, 0.06, 0, 0.3);       // bar 72: falling into the magenta
// round 14, bars 73-122
const PARKL = F([0.72, 0.9, 1.15], 0.85, 0.12, [1.0, 0.95, 0.8], 0.6, 0.12, 0.09, 0.35, 1);     // the park in summer
const NURSEL = F([0.7, 0.62, 1.18], 0.9, 0.1, [1.0, 0.78, 0.5], 0.6, 0.06, 0.07, 0, 0);         // her room at night, the lamp
const LABL = F([0.74, 0.84, 1.18], 0.85, 0.06, [0.5, 0.85, 1.0], 0.85, 0.08, 0.05, 0, 0);          // his desk of screens
const HOMEL = F([0.9, 0.72, 0.74], 0.85, 0.12, [1.0, 0.82, 0.55], 0.7, 0.08, 0.08, 0, 0);        // the kitchen, Christmas
const SHRINEL = F([0.82, 0.8, 1.06], 0.85, 0.12, [1.0, 0.92, 0.94], 0.6, 0.14, 0.08, 0.4, 0.7);  // the shrine in spring
const HANGARL = F([0.6, 0.6, 0.8], 0.9, 0.06, [1.0, 0.75, 0.45], 0.75, 0.1, 0.09, 0, 0);         // the hangar, work lamps
const HILLL = F([0.7, 0.45, 0.7], 0.95, 0.08, [1.0, 0.5, 0.4], 0.85, 0.16, 0.07, 0, 0.6);        // the hill under the red sky
const LAUNCHL = F([0.5, 0.8, 1.1], 0.9, 0.08, [0.6, 1.0, 1.0], 0.9, 0.14, 0.05, 0, 0);           // the pod, the pillar
const VOIDL = F([0.78, 0.55, 1.2], 0.9, 0.12, [1.0, 0.72, 0.88], 0.85, 0.1, 0.04, 0, 0);         // the dark of the sim (round 16: violet shade, rose edges)
const ISLEL = F([0.78, 0.9, 1.14], 0.8, 0.14, [1.0, 0.98, 0.9], 0.55, 0.18, 0.08, 0.35, 1);      // the island in the sky
const STARL = F([0.66, 0.52, 1.25], 0.92, 0.09, [0.95, 0.75, 1.0], 0.8, 0.05, 0.04, 0, 0);          // the stars (round 16: violet, rose rim)
// round 23 (2026-12-22): four more numbers for each place:
//   pool: how far the light falls off away from the line (0 even, 1 deep), so every picture has a middle;
//   dap: sun through leaves on the ground (0..1), where trees stand around;
//   head: how strongly the line itself lights what it passes (more in the dark);
//   leak: the sun's own haze over the side of the picture it comes from (post.js), and its colour
const M = (o, pool, dap, head, leak = 0, leakC = 0xffffff) => Object.assign(o, { pool, dap, head, leak, leakC: new THREE.Color(leakC) });
M(ROOM, 0.5, 0, 0.7, 0.34, 0xffc27a); M(DOMEL, 0.42, 0, 0.6, 0.26, 0xffd9a4); M(SOILL, 0.3, 0, 0.6, 0.2, 0xffe6bc); M(WHITE, 0, 0, 0.3); M(SKETCH, 0, 0, 0);
M(CANY, 0.3, 0.75, 0.6, 0.2, 0xffd49a); M(CANYG, 0.36, 0.7, 0.7, 0.34, 0xffa860); M(SNOWL, 0.3, 0, 0.8, 0.26, 0xffc070); M(CAVEL, 0.5, 0, 1.7); M(AUR, 0.4, 0, 1.6);
M(MEAD, 0.22, 0.55, 0.45, 0.2, 0xfff0c0); M(MNIGHT, 0.4, 0, 1.6); M(BAMB, 0.35, 0.5, 0.8, 0.2, 0xe6ffd0); M(CLIFFL, 0.45, 0, 1.6);
M(BATHL, 0.4, 0, 0.5, 0.14, 0xffe8dc); M(BWL, 0.4, 0, 0); M(DUSKL, 0.62, 0, 1.6); M(SKYL, 0.1, 0, 0.4, 0.12, 0xffffff); M(STREETL, 0.3, 0.45, 0.6, 0.26, 0xffdfa8);
M(WASHIL, 0.42, 0, 0.6, 0.34, 0xffbf66); M(SAKURAL, 0.34, 0.8, 0.7, 0.26, 0xffd8d0); M(WHITEL, 0, 0, 0.3); M(PETALL, 0.1, 0, 0.6);
M(PARKL, 0.28, 0.8, 0.55, 0.26, 0xffeab0); M(NURSEL, 0.6, 0, 1.3); M(LABL, 0.5, 0, 1.7); M(HOMEL, 0.6, 0, 1.2); M(SHRINEL, 0.32, 0.85, 0.65, 0.28, 0xffdcc0);
M(HANGARL, 0.55, 0, 1.5); M(HILLL, 0.3, 0, 1.1, 0.2, 0xff7a70); M(LAUNCHL, 0.25, 0, 1.0); M(VOIDL, 0.3, 0, 1.4); M(ISLEL, 0.12, 0.3, 0.4, 0.2, 0xfff2cc); M(STARL, 0, 0, 1.2);
// keys: held from one to the next, blended in between (a cut's two keys sit either side of its front's run)
const KEYS = [
  [-99, ROOM], [19.5, ROOM], [23.5, DOMEL], [44, DOMEL], [48, SOILL], [58, SOILL], [62.6, WHITE], [63.4, SKETCH], [74.3, SKETCH], [76, CANY],
  [102.3, CANY], [104.5, CANYG], [106.3, CANYG], [108, CAVEL], [115.3, CAVEL], [117, AUR], [125, AUR], [127.4, WHITE], [129.5, MEAD], [174, MEAD],
  [177.5, MNIGHT], [189.6, MNIGHT], [191.5, BAMB], [205, BAMB], [208.5, CLIFFL], [221.05, CLIFFL], [226.05, BATHL], [231.8, BATHL], [233.5, BWL],
  [245.85, BWL], [247.55, DUSKL], [255.7, DUSKL], [257.4, SKYL], [257.9, SKYL], [259.6, STREETL], [271.4, STREETL], [272.7, WASHIL], [278.1, WASHIL], [279.4, SAKURAL], [282.1, SAKURAL], [283.4, WHITEL], [284.3, WHITEL], [286.8, PETALL], [289.8, PETALL], [291.4, PARKL], [305.9, PARKL], [307.4, NURSEL], [314.3, NURSEL], [315.8, LABL], [321.9, LABL], [323.4, HOMEL],
  [331.9, HOMEL], [333.4, SHRINEL], [347.8, SHRINEL], [349.3, HANGARL], [365.3, HANGARL], [366.8, HILLL], [379.3, HILLL], [380.8, LAUNCHL], [395.5, LAUNCHL], [397, VOIDL],
  [437.4, VOIDL], [439.5, ISLEL], [455.8, ISLEL], [457.4, STARL], [999, STARL],
];
// once a frame: this place's finish, the sky's colour for the air, the clock, and a front if one is running
export function lookUpdate(beat, t, skyCol, front, sunCol, sunX = 26, sunZ = 0) {
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= beat) i++;
  const [ba, a] = KEYS[i], [bb, b] = KEYS[i + 1], f = smooth(clamp((beat - ba) / (bb - ba), 0, 1));
  LOOK.uLkShade.value.copy(a.shade).lerp(b.shade, f); LOOK.uLkShadeK.value = lerp(a.shadeK, b.shadeK, f); LOOK.uLkLift.value = lerp(a.lift, b.lift, f);
  LOOK.uLkTerm.value = lerp(a.term, b.term, f);
  LOOK.uLkRim.value.copy(a.rim).lerp(b.rim, f); LOOK.uLkRimK.value = lerp(a.rimK, b.rimK, f);
  LOOK.uLkAirK.value = lerp(a.airK, b.airK, f); LOOK.uLkGrain.value = lerp(a.grain, b.grain, f);
  LOOK.uLkCloud.value = lerp(a.cloud, b.cloud, f); LOOK.uLkWindK.value = lerp(a.wind, b.wind, f);
  LOOK.uLkPool.value = lerp(a.pool, b.pool, f); LOOK.uLkDap.value = lerp(a.dap, b.dap, f); LOOK.uLkSunD.value.set(sunX / 34, sunZ / 34);
  GRADE.head = lerp(a.head, b.head, f); GRADE.leak = lerp(a.leak, b.leak, f); GRADE.leakC.copy(a.leakC).lerp(b.leakC, f);
  { const A = LOOK.uLkRmA.value, sx = sunX / 34, sz = sunZ / 34; LOOK.uLkRmS.value.set(sx * A.z + sz * A.w, Math.min(-0.2, -sx * A.w + sz * A.z)); LOOK.uLkRmB.value.z = 1 - smooth(clamp((beat - 19.8) / 1.6, 0, 1)); }   // (open to the sky once the walls go: bar 6)
  if (LOOKCFG.low) LOOK.uLkGrain.value = 0;
  const o = globalThis.__lookOver;          // self-check: try other numbers on a held picture ({ shadeK: 1, shade: [r, g, b], ... })
  if (o) for (const k in o) { const u = LOOK['uLk' + k[0].toUpperCase() + k.slice(1)]; if (u) Array.isArray(o[k]) ? u.value.setRGB ? u.value.setRGB(...o[k]) : u.value.set(...o[k]) : (u.value = o[k]); }
  if (o && o.leak !== undefined) GRADE.leak = o.leak; if (o && o.headK !== undefined) GRADE.head = o.headK;
  if (skyCol) LOOK.uLkAir.value.copy(skyCol);
  const sh = LOOK.uLkShade.value, shl = sh.r * 0.299 + sh.g * 0.587 + sh.b * 0.114;
  GRADE.shade.setRGB(sh.r / shl, sh.g / shl, sh.b / shl); GRADE.k = o && o.gradeK !== undefined ? o.gradeK : LOOK.uLkShadeK.value * lerp(a.grade ?? 1, b.grade ?? 1, f);
  LOOK.uLkT.value = t;
  if (sunCol) { const l = Math.max(0.05, sunCol.r * 0.299 + sunCol.g * 0.587 + sunCol.b * 0.114); GRADE.light.setRGB(0.5 + 0.5 * sunCol.r / l, 0.5 + 0.5 * sunCol.g / l, 0.5 + 0.5 * sunCol.b / l); }
  if (front) { LOOK.uLkFront.value.set(front.dx, front.dz, front.s0, front.run); LOOK.uLkSweep.value.set(front.k, front.secs, 1); if (front.col !== undefined) LOOK.uLkFrontC.value.set(front.col); }
  else LOOK.uLkSweep.value.z = 0;
}
// (what changes here while the level plays: put back after a fall, rewind.js)
held([LOOK, GRADE]);
