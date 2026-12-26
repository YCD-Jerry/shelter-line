// A sea of cloud: heads that catch the light, hollows that lie in shade. Its shape, and how light falls through it from every side,
// come out of tools/clouds (sea) and are kept in two pictures that tile:
//   sea-a   how high it stands, light from above, light from +x        sea-b   light from -x, from +z, from -z
// They are laid down twice, once as large as a heap and once four times as large and aslant, so nothing is seen to come again.
// It has no end: it goes along with the camera, in a fan that is fine near by and wide far off, out to where the sky begins.
//
//   cloudSea({ high, ... })   the sea, heads standing in it      puffs(list, { ... })   heaps and torn scraps one by one, also close to the eye
//   cloudLamp()               a light in the cloud, for both     cloudLand(...)         the ground both thin out on
//   towers(list, { ... })     great heaps that stand up out of the sea, kilometres off, each in a place of its own
//   pour(at, { ... })         the sea runs over: down behind an edge, or up a slope
//   cloudRush()               for the breath in which one falls or climbs through a cloud: its walls rush past close by, never a plain grey
import * as THREE from 'three';
import { once, held, lerp } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from './skies.js';
import { load, picture } from './clouds.js';
import { LOOKCFG } from './look.js';
import { townList, TOWNS_GLSL } from './nightland.js';

const P = typeof window === 'undefined' ? [] : await Promise.all(['sea-a', 'sea-b', 'puffs-a', 'puffs-b'].map(load)), REACH = 4200, WIDE = 13, f1 = (v) => v.toFixed(1);
// Two nets, one after the other. A corner: how far to the side of where we look, -1..1; how far off; how far to the next one (less than 0: it belongs to the lower,
// coarse net, whose cloud shows through where the upper one is thin). The far corners come first: what lies nearer is drawn over them
const fan = () => once('cloud fan', () => {
  const low = LOOKCFG.phone || LOOKCFG.low, p = [], ix = [], net = (A, k, sign) => { const R = [], o = p.length / 3, w = A + 1; for (let r = 6; r < REACH; r += Math.max(70 * k, r * k * (r < 500 ? 1 : 2))) R.push(r); R.push(REACH);
    for (let j = 0; j < R.length; j++) for (let i = 0; i <= A; i++) p.push(i / A * 2 - 1, R[j], sign * (R[Math.min(R.length - 1, j + 1)] - R[Math.max(0, j - 1)]) / 2); for (let j = R.length - 2; j >= 0; j--) for (let i = 0; i < A; i++) { const a = o + j * w + i, b = a + w; ix.push(a, a + 1, b, a + 1, b + 1, b); } };
  net(48, 0.06, -1); net(low ? 100 : 160, low ? 0.034 : 0.0195, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e5, -1e5, -1e5), new THREE.Vector3(1e5, 1e5, 1e5)); return g;
});
const MEAN = ['vec3(0.322, 0.731, 0.417)', 'vec3(0.417)'];      // (what the two pictures come to on the whole)
const SENDS = 'float seaFall(vec3 s, vec3 a, vec3 b) { vec3 w = s * s; return w.x * (s.x > 0.0 ? a.b : b.r) + w.y * a.g + w.z * (s.z > 0.0 ? b.g : b.b); }';
// (what lies more than 400 metres off is drawn less than 600 off, in its place in the picture: so it comes before the ranges at the end of the world.
//  The logarithm keeps every row of heads far off some forty centimetres behind the one before it: were they all at 600, depth could not tell them apart and the line where the sea ends would shimmer.
//  Whatever goes in and out of a sea has to be drawn by the same rule: NEARER in a shader, seaNear(d) = by how much a distance shrinks)
export const NEARER = 'vec3 seaNear(vec3 w) { vec3 v = w - cameraPosition; float d = length(v); return cameraPosition + (d > 400.0 ? v * ((550.0 - 150.0 * exp((400.0 - d) / 150.0) + 11.0 * log(d / 400.0)) / d) : v); }';
export const seaNear = (d) => d > 400 ? (550 - 150 * Math.exp((400 - d) / 150) + 11 * Math.log(d / 400)) / d : 1;
const LAY = /* glsl */`uniform sampler2D seA, seB; uniform vec2 seK; uniform vec4 seO, seP, cE, seF; uniform vec2 seQ, cF, seV; uniform float seE; const mat2 ASLANT = mat2(0.8253, -0.5646, 0.5646, 0.8253);
  // a place over the ground -> where it lies in the pictures, laid down as large as a heap (xy) and four times as large (zw)
  vec4 seaAt(vec2 w) { return vec4(w / seK.y + vec2(skT * 0.0009, 0.0), ASLANT * w / (seK.y * 4.3) + vec2(0.37, 0.61 + skT * 0.0002)); }
  // the part of a light from s that a place sends on: a, b its two pictures; of the sun; and how open it lies to the sky
  ${SENDS}
  float seaSun(vec3 s, vec3 S, vec3 a, vec3 b, vec3 A, vec3 B) { return max(seaFall(s, a, b) - 0.10, 0.0) * (0.35 + 1.55 * seaFall(S, A, B)); }
  float seaOpen(vec3 a, vec3 b, vec3 A, vec3 B) { return clamp((a.b + b.r + b.g + b.b) * (0.42 + 0.34 * (A.b + B.r + B.g + B.b)) * 0.55, 0.0, 1.4); }
  // how high it stands there, in parts of high; l: how coarsely it is looked at
  float seaTop(vec4 u, float l) { float low = textureLod(seA, u.xy, 6.0).r, h = 1.5 * (textureLod(seA, u.xy, l).r - low) + 1.3 * (low - 0.32) + 2.6 * (textureLod(seA, u.zw, max(l - 2.1, 0.0)).r - 0.32) + 0.7 * (textureLod(seA, u.xy * 5.3 + 0.37, l + 2.4).r - 0.32) + 0.17 * (textureLod(seA, u.xy * 26.0 + 0.71, l + 4.7).r - 0.32); return h < 0.0 ? 0.55 * h : h / (1.0 + 0.40 * h); }
  // from high over it (or far under it) one sees further: so many times as far as REACH, always to about one degree from the horizon
  float seaWide(float y) { return clamp(abs(cameraPosition.y - y) / 75.0, 1.0, 9.0); }
  float seaTall(vec2 p) { return seK.x * (1.0 + 1.2 * smoothstep(140.0, 1300.0, distance(p, cameraPosition.xz))); }
  // the gaps in it, where the clouds of the widest kind lie apart: 1 at their edge, more towards the thick of the cloud
  float seaGap(vec4 u) { return seV.x <= 0.0 ? 9.0 : 1.0 + 19.0 * (0.62 * textureLod(seA, u.zw * seV.y + 0.21, 3.5).r + 0.38 * textureLod(seA, u.zw * seV.y * 3.1 + 0.55, 4.0).r - seV.x) + 0.8 * (textureLod(seA, u.xy * 1.7, 5.0).r - 0.32); }
  float seaTorn(vec4 u) { return (seE > 0.0 ? 0.5 : 1.0) * (0.9 * (textureLod(seA, u.zw, 3.0).r - 0.32) + 0.55 * (textureLod(seA, u.xy, 3.0).r - 0.32)); }
  // how far out of the hole or the next gap a place lies: 1 at its edge, which is torn
  float seaHole(vec2 p, vec4 u) { vec2 m = p - seF.xy; float g = seaGap(u) + 5.0 * smoothstep(1000.0, 2800.0, distance(p, cameraPosition.xz)) + seF.w * exp(-dot(m, m) / (seF.z * seF.z)); return seO.w < 0.001 ? g : min(g, 1.0 + (length(p - seO.xy) / (seO.z * seO.w) - 1.0 + seaTorn(u)) * (seE > 0.0 ? max(seO.z * seO.w / seE, 1.0) : 1.0)); }
  // how far it is drawn down there by something that has gone through it, 1 in the middle, 0 outside: a blunt bag with a few strands, and it leans the way that thing went
  vec2 seaRound(vec2 p) { vec2 d = p - seP.xy + 1e-4; float q = max(1.0 - length(d) / seP.z, 0.0); return d - seQ * q * q; }
  float seaPull(vec2 p, vec4 u) { if (seP.w < 0.01) return 0.0; vec2 d = seaRound(p); float l = length(d) / seP.z; if (l > 2.0) return 0.0; float a = atan(d.y, d.x), q = max(1.0 - l, 0.0);
    q = max(1.0 - l * (1.0 + 0.9 * (textureLod(seA, u.xy * 2.1 + 0.2, 4.0).r - 0.32) + 0.15 * sin(a * 3.0 + 5.0 * q) + 0.05 * sin(a * 7.0 - 9.0 * q + 1.3)), 0.0); return q * q * (3.0 - 2.0 * q); }
  // and out of the bowl: 1 at its edge
  float seaBowl(vec2 p) { vec2 d = p - cE.xy; float c = (d.y * cE.z - d.x * cE.w) / cF.x, e = max(0.0, abs(dot(d, cE.zw)) - cF.y + cF.x) / cF.x; return cF.x < 0.0 ? 1e6 : sqrt(c * c + e * e); }
  ${NEARER}`;
// The ground that stands in the cloud: a square of size metres round (x, z); H(x, z): how high it is there. level: how high the cloud stands, only near it is it looked at closely.
// Where it comes up to the cloud, the cloud thins out on it instead of being cut off. (outside of the square there must be none that high) n: into how many fields the square is cut, a multiple of 8
export function cloudLand(x, z, size, H, level = 0, n = LOOKCFG.phone ? 112 : 192) {
  const d = new Float32Array(n * n), K = 8, at = (i) => (i + 0.5) / n - 0.5, h = (i, j) => { const o = j * n + i; return d[o] || (d[o] = H(x + at(i) * size, z + at(j) * size) || 1e-6); };
  for (let j = 0; j < n; j += K) for (let i = 0; i < n; i += K) { const i1 = Math.min(n - 1, i + K), j1 = Math.min(n - 1, j + K), q = [h(i, j), h(i1, j), h(i, j1), h(i1, j1)], far = Math.max(...q) < level - 18 || Math.min(...q) > level + 18;
    for (let b = j; b <= j1; b++) for (let a = i; a <= i1; a++) if (!far) h(a, b); else if (!d[b * n + a]) { const u = (a - i) / (i1 - i), v = (b - j) / (j1 - j); d[b * n + a] = (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[2] * (1 - u) + q[3] * u) * v; } }
  const t = new THREE.DataTexture(Uint16Array.from(d, (v) => THREE.DataUtils.toHalfFloat(v)), n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { seG: { value: t }, seH: { value: new THREE.Vector3(x, z, 1 / size) } };
}
const LAND = /* glsl */`uniform sampler2D seG; uniform vec3 seH; float seaGround(vec2 p) { vec2 q = (p - seH.xy) * seH.z + 0.5; return seH.z <= 0.0 || abs(q.x - 0.5) > 0.5 || abs(q.y - 0.5) > 0.5 ? -1e4 : textureLod(seG, q, 0.0).r; }
`, NOLAND = () => ({ seG: { value: null }, seH: { value: new THREE.Vector3(0, 0, 0) } });

// ---------------------------------------------------------------- heads and scraps
// Single heaps of cloud (the first four pictures) and torn ones, blown thin (the last four), light sent through them from six sides, also from below:
//   puffs-a   how much cloud, light from above, from below        puffs-b   light from the right, from the left, from behind
// They always turn their face to us
// s: where a light stands, seen from the picture: to its right, over it, behind it. a, b: what the two pictures hold there -> how much of it comes to us
export const FALL = 'float puFall(vec3 s, vec3 a, vec3 b) { vec3 w = s * s; return w.x * (s.x > 0.0 ? b.x : b.y) + w.y * (s.y > 0.0 ? a.g : a.b) + w.z * (s.z > 0.0 ? b.z : 0.22 + 0.78 * max(max(b.x, b.y), a.g)); }';
const PUFF = /* glsl */`uniform sampler2D puA, puB; uniform vec3 seL, seC; uniform float seR; varying vec2 vU; varying vec3 vW, vS, vM, vC; varying float vA;
`, FACE = /* glsl */`
  // corner q (-1..1) of a square of size metres round c, lying along r and u, seen along f; k: which picture; flip: 1, or -1 for its mirror image
  void puFace(vec3 c, vec3 r, vec3 u, vec3 f, vec2 q, float size, float k, float flip) {
    vW = c + (r * q.x + u * q.y) * size * 0.5; vU = (vec2(mod(k, 4.0), floor(k / 4.0)) + 0.5 + 0.496 * vec2(q.x * flip, -q.y)) * vec2(0.25, 0.5); r *= flip;
    vS = vec3(dot(skSunV, r) * 1.35, dot(skSunV, u) + 0.22, dot(skSunV, f) * 0.80); vec3 m = seL - vW; vM = vec3(dot(m, r), dot(m, u), dot(m, f)); m = vec3(cos(skCh.x), 0.45, sin(skCh.x)); vC = vec3(dot(m, r), dot(m, u), dot(m, f)); }`, LOOK = (soft) => /* glsl */`
  ${FALL}
  uniform float puL, seCo, seGl; uniform vec2 seHz; float puThin = 0.0, puWide = 1.0; vec4 puLook() { vec3 a = texture2D(puA, vU).rgb; if (a.r < 0.05) discard; vec3 b = texture2D(puB, vU).rgb, v = vW - cameraPosition;      // (half of its square is empty: nothing is worked out there)
    float far = length(v); v /= far;
    float near = max(dot(v, normalize(vec3(skSunV.x, max(skSunV.y, 0.0) - 0.05, skSunV.z))), 0.0), wide = near * near * near;
    // (the thick of a heap that stands before the sun is in its own shade)
    float l = puL * smoothstep(0.05, 0.62, puFall(normalize(vS), a, b)) * (1.0 - 0.50 * wide * smoothstep(0.45, 1.0, a.r) * skAmt.w), edge = ${soft ? '(1.0 - smoothstep(0.35, 0.98, texture2D(puA, vU, 2.0).r)) * (0.12 + 0.88 * smoothstep(0.25, 0.80, puFall(normalize(vec3(vS.xy, 0.1)), a, b)))' : '1.0 - smoothstep(0.30, 0.95, a.r)'}; vec3 k = skTone(skSh * mix(0.28 + 1.40 * smoothstep(0.35, 0.95, a.g), 0.34 + 0.70 * a.g, puL), skLit, l) + vec3(1.20, 0.40, 0.10) * seGl * smoothstep(0.50, 1.0, a.b);
     near *= near; near *= near; near *= near; k += skSunC * (near * (0.03 + 0.55 * edge + 0.30 * b.z + 0.40 * l) + 0.30 * wide * edge * b.z) * skAmt.w;
    if (skCo.x * seCo > 0.01) k += vec3(0.20, 0.36, 0.66) * skCo.x * seCo * puFall(normalize(vC), a, b);
    float g = length(vM); if (g < seR * 5.0) k += seC * puFall(vM / g, a, b) * exp(-g / seR);
    k = mix(k, skHor + skSunC * near * 0.12, seHz.y > 0.0 ? smoothstep(seHz.x, seHz.y, far / puWide) : 0.72 * (1.0 - exp(-far / 1300.0))); return vec4(k, smoothstep(0.05 + 0.90 * puThin, 0.85 + 0.35 * puThin, a.r) * vA); }`;      // (puThin: 0 all of it, 1 none: it dissolves from its edges inward, no ghost of the whole is left)
export const puffPics = () => { const [a, b] = ['a', 'b'].map((n, i) => { const t = picture(P[2 + i], 'puffs ' + n); t.anisotropy = 1; return { value: t }; }); return { puA: a, puB: b }; };
// A light in the cloud, to be moved and turned up while it plays: at, colour (as strong as it is), reach (metres). The same one can be given to a sea and to scraps
export const cloudLamp = () => { const u = { seL: held({ value: new THREE.Vector3(0, -1e6, 0) }), seC: held({ value: new THREE.Color(0, 0, 0) }), seR: held({ value: 100 }) }; return { u, at: u.seL.value, colour: u.seC.value, get reach() { return u.seR.value; }, set reach(v) { u.seR.value = v; } }; };
// Heaps and scraps one by one. list: { x, y, z, size (metres across), kind: 0..3 a heap, 4..7 torn, turn: radians, flip, a: how dense, 0..1, go: [dx, dy, dz], since: 0..1 }
//   go     one that travels (take a torn one, kind 4..7): it forms where it stands, drifts that far, dissolves there and forms anew. since: how much of its way lay behind it at userData.flow 0; flow counts whole ways (reckon it from the beat)
//   near   [a, b]: closer than a one is not seen any more, from b on it is whole: so none ever fills the picture, and nobody is left in fog
//   far    [a, b]: gone from b on.     lamp: cloudLamp()     land: cloudLand(): they thin out on the ground
//   haze   [from, to] metres: as with the sea they stand in     glow: how much warm light of towns comes up to them from below, 0..1     dim: 0.6 torn ones that lie low, in the shade of the heads round them
// To be moved while it plays: userData.on, how much of them is there, 0..1; userData.light and userData.comet, how much of the sun (or the moon) and of the comet reaches them (less inside a cloud and under it), 0..1
const knobs = (o, K) => { for (const k in K) Object.defineProperty(o.userData, k, { get: () => K[k].value, set: (v) => { K[k].value = v; }, enumerable: true }); };
export function puffs(list, { near = [16, 60], far = null, haze = null, glow = 0, dim = 1, lamp = cloudLamp(), land = null, name = 'scraps of cloud' } = {}) {
  const p = [], q = [], ix = [], on = held({ value: 1 }), puL = held({ value: 1 }), seCo = held({ value: 1 }), flow = held({ value: 0 }), goes = list.some(o => o.go), way = [], C = list.map(o => new THREE.Vector3(o.x, o.y, o.z)); list.forEach((o, i) => { if (goes) for (let c = 0; c < 4; c++) way.push(...(o.go || [0, 0, 0]), o.go ? o.since || 0 : -9); for (let c = 0; c < 4; c++) { p.push(o.x, o.y, o.z); q.push(c + 4 * (o.kind ?? 4 + i % 4) + (o.flip ? 32 : 0), o.size, o.turn || 0, o.a ?? 1); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('puff', new THREE.Float32BufferAttribute(q, 4)); if (goes) g.setAttribute('goes', new THREE.Float32BufferAttribute(way, 4)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += Math.max(0, ...list.map(o => o.size + (o.go ? Math.hypot(...o.go) : 0)));
  const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...skyUniforms(), ...puffPics(), ...lamp.u, ...(land || NOLAND()), on, flow, puL, seCo, seGl: { value: glow }, seHz: { value: new THREE.Vector2(...(haze || [0, 0])) } },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 puff;${goes ? ' attribute vec4 goes;' : ''} uniform vec3 skSunV; uniform vec2 skCh; uniform float on, flow; ${PUFF + FACE}${goes ? ' varying float vThin;' : ''}
      void main() {
        ${goes ? 'float gone = goes.w < -1.0 ? 0.5 : fract(goes.w + flow); ' : ''}vec3 c = (modelMatrix * vec4(position${goes ? ' + goes.xyz * gone' : ''}, 1.0)).xyz, f = c - cameraPosition; float d = length(f), t = puff.x; f /= max(d, 0.01); vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)), u = cross(r, f); float cs = cos(puff.z), sn = sin(puff.z), flip = t > 31.5 ? -1.0 : 1.0; t = mod(t, 32.0);
        puFace(c, r * cs + u * sn, u * cs - r * sn, f, vec2(mod(t, 2.0) > 0.5 ? 1.0 : -1.0, mod(t, 4.0) > 1.5 ? 1.0 : -1.0), puff.y, floor(t / 4.0), flip);
        ${goes ? 'vThin = 1.0 - smoothstep(0.0, 0.34, gone) * (1.0 - smoothstep(0.58, 1.0, gone)); ' : ''}vA = on * puff.w * smoothstep(${f1(near[0])}, ${f1(near[1])}, d)${far ? ` * (1.0 - smoothstep(${f1(far[0])}, ${f1(far[1])}, d))` : ''}; vec4 mvPosition = viewMatrix * vec4(vW, 1.0); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      ${PUFF + SKY_GLSL + LAND + LOOK()}${goes ? ' varying float vThin;' : ''}
      void main() {
        #include <clipping_planes_fragment>
        ${goes ? 'puThin = vThin; ' : ''}vec4 c = puLook(); ${land ? 'c.a *= smoothstep(-0.3, 5.0, vW.y - seaGround(vW.xz));' : ''}${dim < 1 ? ` c.rgb *= ${dim.toFixed(2)};` : ''} if (c.a < 0.004) discard; gl_FragColor = c; }` });
  // (what is far off is drawn first)
  const o = new THREE.Mesh(g, m), D = new Float32Array(list.length), O = list.map((_, i) => i), at = new THREE.Vector3(); let I0 = null, I = null; o.name = name; o.userData.lamp = lamp; knobs(o, { on, light: puL, comet: seCo, ...(goes && { flow }) });
  o.onBeforeRender = (_, __, cam, geo) => { if (!geo.index) return; if (I !== geo.index) { I = geo.index; I0 = I.array.slice(); } at.setFromMatrixPosition(cam.matrixWorld); o.worldToLocal(at); let ok = true; for (let i = 0; i < C.length; i++) D[i] = C[i].distanceToSquared(at); for (let i = 1; i < O.length; i++) if (D[O[i]] > D[O[i - 1]]) { ok = false; break; } if (ok) return; O.sort((a, b) => D[b] - D[a]); O.forEach((a, i) => { for (let k = 0; k < 6; k++) I.array[i * 6 + k] = I0[a * 6 + k]; }); I.needsUpdate = true; };
  o.renderOrder = 4; return o;
}

// ---------------------------------------------------------------- great towers of cloud
// They stand up out of a sea, kilometres off: the great heaps of the sky's own pictures (clouds.js), but each in a place of its own, so they move past one another while one climbs or falls.
//   list: { x, z, y (its foot), tall (metres), kind: 0 the great one with its shoulder, 1 a slender one, 2 a cone, 3 a tall one in a row of low ones, 4 a long low row, flip }
//   eye    [x, z]: from about where they are seen: on that side low heaps lie round their feet     roof   the height of a layer of cloud over them: their heads go up into it
// To be moved while it plays: userData.light, how much of the sun reaches them, 0..1
const CUTS = [[838, 98, 1664, 517], [1654, 336, 1766, 530], [1764, 356, 1996, 515], [1990, 300, 2466, 522], [498, 660, 972, 785]].map(([a, b, c, d]) => [a / 2048, b / 973, c / 2048, d / 973]), LONG = CUTS.map(([a, b, c, d]) => (c - a) * 2048 / ((d - b) * 973));
export function towers(list, { eye = [0, 0], roof = 1e6, name = 'towers of cloud' } = {}) {
  const p = [], q = [], w = [], ix = [], on = held({ value: 1 }), puL = held({ value: 1 }), S = skyUniforms(), from = (o) => Math.hypot(o.x - eye[0], o.z - eye[1]), all = list.flatMap((o) => { const d = from(o), a = (eye[0] - o.x) / d, b = (eye[1] - o.z) / d, W = o.tall * LONG[o.kind || 0]; return [o, ...(o.kind === 4 ? [] : [[-0.34, 0.10, 0.30], [0.30, 0.16, 0.24], [0.02, 0.24, 0.17]].map(([s, n, h], i) => ({ x: o.x + a * n * W - b * s * W, z: o.z + b * n * W + a * s * W, y: o.y - 0.02 * o.tall, tall: h * o.tall * Math.min(1, 0.5 + 0.35 * LONG[o.kind || 0]), kind: 4, flip: !!((i + (o.flip ? 1 : 0)) % 2) })))]; }).sort((a, b) => from(b) - from(a));
  all.forEach((o, i) => { const [u0, v0, u1, v1] = CUTS[o.kind || 0], W = o.tall * LONG[o.kind || 0]; for (let c = 0; c < 4; c++) { const s = c % 2 ? 1 : -1, h = c > 1 ? 1 : 0; p.push(o.x, o.y, o.z); q.push(s * W / 2, h * o.tall, o.flip ? -1 : 1, h); w.push(s * (o.flip ? -1 : 1) > 0 ? u1 : u0, h ? v0 : v1); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tow', new THREE.Float32BufferAttribute(q, 4)); g.setAttribute('cut', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...S, puA: S.skHA, puB: S.skHB, on, puL },
    vertexShader: `attribute vec4 tow; attribute vec2 cut; uniform vec3 skSunV; uniform float on; varying vec2 vU, vAt; varying vec3 vW, vS; varying float vA; ${NEARER}
      void main() { vec3 c = (modelMatrix * vec4(position, 1.0)).xyz, f = c - cameraPosition; f.y = 0.0; f = normalize(f); vec3 r = vec3(-f.z, 0.0, f.x); vW = c + r * tow.x + vec3(0.0, tow.y, 0.0); vU = cut; vAt = vec2(sign(tow.x), tow.w); vA = on; r *= tow.z;
        vS = vec3(dot(skSunV, r) * 2.0, skSunV.y + 0.30, dot(skSunV, f) * 0.70);
        gl_Position = projectionMatrix * viewMatrix * vec4(seaNear(vW), 1.0); }`,
    fragmentShader: `uniform sampler2D puA, puB; uniform float puL; varying vec2 vU, vAt; varying vec3 vW, vS; varying float vA; ${SKY_GLSL + FALL}
      void main() {
        vec3 a = texture2D(puA, vU).rgb, b = texture2D(puB, vU).rgb, v = vW - cameraPosition; float n = texture2D(skN, vW.xz * 0.0007 + vW.y * 0.0011).r, foot = vAt.y, al = smoothstep(0.10, 0.85, a.r) * smoothstep(0.02, 0.22, foot + 0.18 * (n - 0.5)) * smoothstep(1.0, 0.95, abs(vAt.x)) * (1.0 - smoothstep(${f1(roof - 110)}, ${f1(roof)}, vW.y + 90.0 * (n - 0.5))) * vA; if (al < 0.004) discard;
        // (the side towards the sun has its light; what is thick lies in shade, a little of the glow of the seas over and under it in it; where the edge is thin and the sun behind it, it burns)
        float far = length(v), sun = max(dot(normalize(vec3(v.x, 0.0, v.z)), normalize(vec3(skSunV.x, 0.0, skSunV.z))), 0.0), s4 = sun * sun; s4 *= s4; float s16 = s4 * s4; s16 *= s16; float l = puL * smoothstep(0.08, 0.80, puFall(normalize(vS), a, b)), soft = textureLod(puA, vU, 3.0).r, rim = 1.0 - smoothstep(0.42, 0.98, soft); rim *= rim * (0.12 + 0.88 * smoothstep(0.30, 0.85, puFall(normalize(vec3(vS.xy, 0.1)), a, b))) * (0.55 + 0.9 * n);
        vec3 k = skTone(skSh * (0.60 + 0.95 * a.g) + skLit * 0.05 * (1.0 - foot), mix(skLit, skSunC, 0.6 * s4), l); k += skSunC * puL * skAmt.w * rim * (0.62 * s4 + 1.10 * s16);
        vec3 air = skAir(normalize(vec3(v.x, 0.012, v.z)), sun); k = mix(k, air, clamp(1.0 - exp(-far / 30000.0) + 0.07 * (1.0 - smoothstep(0.0, 0.5, foot)), 0.0, 0.85)); gl_FragColor = vec4(k, al); }` });
  const o = new THREE.Mesh(g, m); o.name = name; o.frustumCulled = false; o.renderOrder = -4.8; knobs(o, { on, light: puL }); return o;
}

// ---------------------------------------------------------------- where the sea runs over
// A sheet of the same cloud laid over the land: it brims over an edge and runs down behind it as slowly as cloud does, or climbs up a slope.
//   at(u, v)       -> [x, y, z]: where it lies; u: metres across the way it runs, v: 0 (still in the sea) .. 1 (as far as it can ever come). Lay it a few metres over the ground: its heads need room
//   u: [from, to, step], rows     how finely it is cut          reach(u)     0..1: how far it comes there when it is all out: tongues, bare ground between them
//   high           metres: how far its heads stand out          wide     metres: how large the pictures lie on it          near         [a, b]: closer than a one never sees any of it
// To be moved while it plays: userData.on, 0..1, how far out it is; userData.flow, how many metres it has run (reckon both from the beat); userData.light, userData.comet as above
export function pour(at, { u: [u0, u1, du = 4], rows = 24, reach = () => 1, high = 4, wide = 90, near = [26, 44], name = 'cloud that runs over' }) {
  const p = [], F = [], N = [], L = [], ix = [], n = Math.round((u1 - u0) / du), v3 = (q) => new THREE.Vector3(...q), d = new THREE.Vector3(), a = new THREE.Vector3(), e = 0.5 / rows; let hand = 1;
  for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), R = reach(u); let run = 0, was = null; for (let j = 0; j <= rows; j++) { const v = j / rows, q = v3(at(u, v)); d.copy(v3(at(u, Math.min(1, v + e)))).sub(v3(at(u, Math.max(0, v - e)))).normalize(); a.copy(v3(at(u + 2, v))).sub(v3(at(u - 2, v))).cross(d).normalize(); if (a.y < 0) { a.negate(); hand = -1; } if (was) run += was.distanceTo(q); was = q; p.push(q.x, q.y, q.z); F.push(u, run, v, R); N.push(a.x, a.y, a.z); L.push(d.x, d.y, d.z); if (i && j) { const k = i * (rows + 1) + j, l = k - rows - 1; ix.push(l - 1, k - 1, l, l, k - 1, k); } } }
  const g = new THREE.BufferGeometry(); for (const [k, l, m] of [['position', p, 3], ['aF', F, 4], ['aN', N, 3], ['aL', L, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, m)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += high * 2;
  const [A, B] = ['a', 'b'].map((n, i) => { const t = picture(P[i], 'sea ' + n, { tall: true }); t.anisotropy = LOOKCFG.phone ? 1 : 8; return { value: t }; }), on = held({ value: 1 }), flow = held({ value: 0 }), puL = held({ value: 1 }), seCo = held({ value: 1 });
  const LAID = `uniform sampler2D seA, seB; uniform float flow, on; varying vec3 vW, vN, vL; varying vec4 vF; vec2 lie(vec4 f) { return vec2(f.x, f.y - flow) / vec2(${f1(wide)}, ${f1(wide * 2.1)}); }`;
  const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...skyUniforms(), seA: A, seB: B, flow, on, puL, seCo },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 aF; attribute vec3 aN, aL; ${LAID}
      // (its heads: high where it brims over, flatter the thinner it runs out)
      float tall(vec4 f) { vec2 q = lie(f); return ${f1(high)} * (2.1 * (textureLod(seA, q, 3.5).r - 0.32) + 0.9 * (textureLod(seA, q * 3.1 + 0.37, 4.0).r - 0.32)) * mix(1.0, 0.45, f.z); }
      void main() {
        vF = aF; vL = aL; float h = tall(aF), x = tall(aF + vec4(2.0, 0.0, 0.0, 0.0)) - h, l = tall(aF + vec4(0.0, 2.0, 0.0, 0.0)) - h; vec3 X = ${f1(hand)} * cross(aL, aN); vN = normalize(aN * 2.0 - X * x - aL * l); vW = (modelMatrix * vec4(position + aN * h, 1.0)).xyz;
        vec4 mvPosition = viewMatrix * vec4(vW, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      ${SKY_GLSL}${LAID} uniform float puL, seCo; ${SENDS}
      void main() {
        #include <clipping_planes_fragment>
        if (vF.w * on < 0.02) discard; vec3 v = vW - cameraPosition; float far = length(v); v /= far; vec2 q = lie(vF); vec3 a = texture2D(seA, q).rgb, b = texture2D(seB, q).rgb, c = texture2D(seA, q * 4.3 + 0.37).rgb, d = texture2D(seB, q * 4.3 + 0.37).rgb;
        // how much of it there is: it comes out of the sea, ends in a torn front, and the further it has run the more holes it has
        float n = 1.35 * (a.r - 0.32) + 0.40 * (c.r - 0.32), left = on * vF.w - vF.z, al = smoothstep(-0.02, 0.30, left + 0.40 * n) * smoothstep(0.02, 0.20, vF.w + 0.25 * n) * smoothstep(0.0, 0.14, vF.z) * mix(1.0, smoothstep(-0.34, 0.26, n + 0.60 * left), smoothstep(0.35, 0.8, vF.z));
        vec3 N = normalize(vN), F = dot(N, v) > 0.0 ? -N : N, Y = normalize(vL - N * dot(vL, N)), X = ${f1(hand)} * cross(Y, N); float turn = -dot(F, v); al *= smoothstep(0.02, 0.42, turn + 0.9 * (c.r - 0.32)) * smoothstep(${f1(near[0])}, ${f1(near[1])}, far); if (al < 0.01) discard;
        // the light, as the sheet lies
        #define FRAME(s) vec3(dot(s, X), max(dot(s, normalize(N + vec3(0.0, 1.2, 0.0))), 0.0), dot(s, Y))
        vec3 s = normalize(vec3(skSunV.x, max(skSunV.y, 0.0) + 0.10, skSunV.z)), t = FRAME(s); float open = clamp((a.b + b.r + b.g + b.b) * 0.55, 0.0, 1.4) * (0.75 + 0.35 * N.y), l = puL * smoothstep(0.04, 0.74, seaFall(t, a, b) * (0.55 + 1.05 * seaFall(t, c, d)));
        vec3 k = skTone(skSh * (0.46 + 0.95 * open), skLit, l) * clamp(1.0 + 1.6 * (seaFall(t, c, d) - 0.42), 0.5, 1.45);
        // (thin, and with the light behind it, it glows)
        float near = max(dot(v, normalize(vec3(skSunV.x, max(skSunV.y, 0.0) - 0.10, skSunV.z))), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * (0.10 + 0.55 * (1.0 - al)) * skAmt.w;
        if (skCo.x * seCo > 0.01) { vec3 h = normalize(vec3(cos(skCh.x), 0.45, sin(skCh.x))), g = FRAME(h); k += vec3(0.20, 0.36, 0.66) * skCo.x * seCo * seaFall(g, a, b) * (0.35 + 2.0 * seaFall(g, c, d)); }
        k = mix(k, skHor + skSunC * near * 0.12, 0.72 * (1.0 - exp(-far / 1300.0))); gl_FragColor = vec4(k, al); }` });
  const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = 3; knobs(o, { on, flow, light: puL, comet: seCo }); return o;
}

// ---------------------------------------------------------------- inside a cloud
// Four walls of cloud round the camera, one behind the other, standing still in the world while we fall or climb past them, in the light of the sky of that moment; it covers the
// whole picture. userData.on: how dense it is, 0..1 (1: nothing is seen through it, a place may change behind it); userData.glow: a colour, light from within
export function cloudRush() {
  const on = held({ value: 0 }), glow = held({ value: new THREE.Color(0, 0, 0) }), [a, b] = ['a', 'b'].map((n, i) => { const t = picture(P[i], 'sea ' + n, { tall: true }); return { value: t }; });
  const o = new THREE.Mesh(once('cloud rush', () => { const g = new THREE.PlaneGeometry(2, 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; }), new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: false, uniforms: { ...skyUniforms(), seA: a, seB: b, on, glow },
    vertexShader: 'varying vec3 vD; void main() { vec3 v = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0); vD = v * mat3(viewMatrix); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D seA, seB; uniform float on; uniform vec3 glow; varying vec3 vD; ${SKY_GLSL}
      void main() {
        vec3 v = normalize(vD); float az = atan(v.z, v.x), up = clamp(v.y / max(length(v.xz), 0.15), -4.0, 4.0), rest = 1.0; vec3 c = vec3(0.0); vec2 toSun = normalize(skSunV.xz + 1e-4), side = normalize(v.xz + 1e-5); float s = dot(vec2(-side.y, side.x), toSun), sun = max(dot(v, skSunV), 0.0);
        for (int i = 0; i < 4; i++) {
          float k = float(i), R = 9.0 * exp2(k * 1.15), T = R * 6.28318 / (k < 0.5 ? 1.0 : k < 1.5 ? 1.0 : 2.0), y = cameraPosition.y + R * up; vec2 p = vec2(az / 6.28318 * (k < 1.5 ? 1.0 : 2.0) + 0.37 * k, y / T + 0.23 * k);
          // (what is close goes past so fast that it is drawn out lengthwise)
          vec3 A = vec3(0.0), B = vec3(0.0); float blur = 3.2 / T; for (int j = 0; j < 4; j++) { vec2 q = p + vec2(0.0, (float(j) - 1.5) * blur * 0.35); A += 0.25 * textureLod(seA, q, 2.2).rgb; B += 0.25 * textureLod(seB, q, 2.2).rgb; }
          float d = smoothstep(0.20, 0.56, A.r + 0.35 * (textureLod(seA, p * vec2(3.0, 2.1) + 0.4, 3.0).r - 0.32)), l = smoothstep(0.25, 0.85, mix(B.r, A.b, smoothstep(-0.7, 0.7, s))) * 0.7 + 0.3 * smoothstep(0.30, 0.70, B.g);
          vec3 w = mix(skSh * (0.55 + 0.9 * smoothstep(0.2, 0.7, B.g)), skLit * 0.80, 0.62 * l); float al = clamp(d * (0.35 + 0.22 * k) * (0.25 + 0.75 * on), 0.0, 1.0); c += rest * al * w; rest *= 1.0 - al;
        }
        // (behind the last wall: the light of the sky, scattered by all of it)
        float s2 = sun * sun; s2 *= s2; vec3 back = mix(skSh, skHor, 0.45) * (0.85 + 0.25 * v.y) + skSunC * skAmt.w * (0.10 * s2 + 0.55 * s2 * s2 * s2 * s2); c += rest * back; c += glow * (0.35 + 0.65 * (1.0 - rest)); gl_FragColor = vec4(c, clamp((1.0 - rest) * on * 1.3 + on * on, 0.0, 1.0)); }` }));
  o.frustumCulled = false; o.renderOrder = 30; o.name = 'inside a cloud'; o.userData.glow = glow.value;
  // (dense, it covers the depth as well: else the finish draws the creases of what lies behind it over it)
  Object.defineProperty(o.userData, 'on', { get: () => on.value, set: (v) => { on.value = v; o.material.depthWrite = v > 0.6; }, enumerable: true }); return o;
}

// ---------------------------------------------------------------- heads that stand in a sea: here and there one in the fields of three chequered grounds that go along with the camera, great ones
// far and wide, smaller ones near by, small ones close to us; what is far off comes first. A corner: which one (0..3; +4 of a smaller one, +8 of a small one), which field from the one below us
// FAR: the great ones of a sea that one looks down on from high up: they stand out to where it ends
const NEAR = { F: [3.1, 1.05, 0.36], S: [[1.8, 5.4], [1.0, 2.4], [0.36, 0.86]], N: [15, 15, 11], few: [9, 8, 6] }, FAR = { F: [11.0, 4.2, 34.0], S: [[6.4, 20.0], [3.6, 9.0], [12.0, 30.0]], N: [27, 20, 22], few: [19, 18, 13] }, pick = (l) => `(n < 0.5 ? ${l[0].toFixed(3)} : n < 1.5 ? ${l[1].toFixed(3)} : ${l[2].toFixed(3)})`, crowd = (K) => once('cloud heads ' + K.F[0], () => { const N = LOOKCFG.phone || LOOKCFG.low ? K.few : K.N, L = [], p = [], ix = []; N.forEach((n, k) => { for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n) L.push([k, i, j, (i * i + j * j) * K.F[k] ** 2]); }); L.sort((a, b) => b[3] - a[3]);
  L.forEach(([k, i, j], o) => { for (let c = 0; c < 4; c++) p.push(c + 4 * k, i, j); ix.push(o * 4, o * 4 + 1, o * 4 + 2, o * 4 + 2, o * 4 + 1, o * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e5, -1e5, -1e5), new THREE.Vector3(1e5, 1e5, 1e5)); g.userData.reach = N; return g; });
// round: so many of them stand round the edge of the hole instead (their places go round with it, the furthest from us first)
const collar = (N) => once('cloud collar' + N, () => { const p = [], ix = []; for (let k = 0; k < N; k++) for (const row of [2, 1, 0]) { const o = p.length / 3; for (let c = 0; c < 4; c++) p.push(c, k, row); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e5, -1e5, -1e5), new THREE.Vector3(1e5, 1e5, 1e5)); g.userData.reach = [0, 0, 0]; return g; });
function heads(U, big, many, clip, round = 0, soft = false, K = NEAR) {
  const huge = K === FAR, g = round ? collar(round) : crowd(K), m = new THREE.ShaderMaterial({ clipping: clip, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, ...puffPics() },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      uniform vec3 skSunV; uniform vec2 skCh; uniform float skT; varying float vY, vH${huge ? ', vFoot' : ''}; ${PUFF + FACE + LAY + LAND}
      void main() {
        ${round ? `float N = ${round.toFixed(1)}, R = seO.z * seO.w, q = position.x; vec2 d = seO.xy - cameraPosition.xz; float slot = floor(atan(d.y, d.x) / 6.28318531 * N) + (mod(position.y, 2.0) < 0.5 ? 1.0 : -1.0) * floor((position.y + 1.0) * 0.5), id = mod(slot, N); vec4 h = fract(sin(position.z * 3.7 + id * vec4(127.1, 269.5, 419.2, 37.7)) * 43758.5453), at;
        float a = (slot + 0.5 + 0.8 * (h.x - 0.5)) / N * 6.28318531, o = R, size = seK.x * mix(${(2.4 * Math.sqrt(big)).toFixed(2)}, ${(9.5 * Math.sqrt(big)).toFixed(2)}, h.z * h.z * h.z); vec2 way = vec2(cos(a), sin(a)), p;
        for (int i = 0; i < 4; i++) { at = seaAt(seO.xy + way * o); o = mix(o, R * (1.0 - seaTorn(at)), 0.8); }
        o += (0.45 * position.z + 0.30 * h.y - 0.1) * size; p = seO.xy + way * o; at = seaAt(p); float y = modelMatrix[3].y + seaTall(p) * seaTop(at, 3.0) - (position.z < 0.5 ? 0.25 + 0.35 * h.w : 0.0) * size;
        vA = step(0.01, seO.w) * step(1.0 + 0.40 * size / max(cF.x, 1.0), seaBowl(p)) * step(seaGround(p), y - 0.10 * size); vec3 c = vec3(p.x, y, p.y), f = c - cameraPosition; vA *= smoothstep(0.75, 1.3, length(f) / size); f = normalize(f); vA *= 1.0 - smoothstep(0.50, 0.76, -f.y);
        ` : `float n = floor(position.x / 4.0 + 0.01), F = seK.x * ${pick(K.F.map(v => v * big))}, q = position.x - 4.0 * n; vec2 id = floor(cameraPosition.xz / F) + position.yz; vec4 h = fract(sin(n * 3.7 + vec4(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)), dot(id, vec2(37.7, 93.1)))) * 43758.5453);
        vec2 p = (id + 0.5 + (h.xy - 0.5) * 0.9) * F; vec4 at = seaAt(p); float size = seK.x * mix(${pick(K.S.map(v => v[0]))}, ${pick(K.S.map(v => v[1]))}, h.z * h.z) * ${Math.sqrt(big).toFixed(2)}, far = distance(p, cameraPosition.xz), up = seaTop(at, n < 1.5 ? 4.0 : 2.0), y = modelMatrix[3].y + seaTall(p) * up;
        // (most of them where the sea stands high anyway, hardly any in the hollows)
        vA = step(h.w, ${many.toFixed(2)} * (n > 1.5 ? 1.4 : 1.0) * (0.25 + 1.5 * smoothstep(-0.15, 0.55, up))) * step(1.0 + 0.40 * size / max(cF.x, 1.0), seaBowl(p)) * step(seaGround(p), y - 0.10 * size);
        // (at the end of their field and round a hole they sink into the sea; one that would fill the picture is not there)
        float sunk = max(smoothstep(0.66, 0.96, far / (F * ${pick(g.userData.reach)})), 1.0 - (seE > 0.0 ? smoothstep(0.85, 1.35, seaHole(p, at)) : smoothstep(1.2, 2.2, seaHole(p, at)))); vA *= step(sunk, seV.x > 0.0 ? 0.45 : 0.99);${huge ? ' { float a = 1.0 - (n > 1.5 ? smoothstep(4200.0, 7200.0, far) : smoothstep(620.0, 1150.0, far)); sunk = max(sunk, a); vA *= step(a, 0.99); vec2 d = p - cameraPosition.xz, s = normalize(skSunV.xz); if (dot(d, s) > 0.0 && (y + 0.45 * size - cameraPosition.y) / far > skSunV.y - 0.03) vA *= smoothstep(0.50, 0.62, (abs(d.x * s.y - d.y * s.x) - 0.045 * far) / size); }      // (near by stand those of the other crowd; and none hides the sun)' : ''}
        vec3 c = vec3(p.x, y + (0.07 - 0.42 * sunk) * size, p.y), f = c - cameraPosition; vA *= smoothstep(0.65, 1.15, length(f) / size); f = normalize(f); vA *= 1.0 - smoothstep(0.50, 0.76, -f.y);      // (nor does one see from above that they are flat)
        `}
        vec3 r = normalize(vec3(-f.z, 0.0, f.x)), u = normalize(vec3(0.0, 1.0, 0.0) - f * f.y * 0.7);
        puFace(c, r, u, f, vec2(mod(q, 2.0) > 0.5 ? 1.0 : -1.0, q > 1.5 ? 1.0 : -1.0), size, floor(fract(h.w * 17.3) * 3.999), fract(h.z * 31.7) > 0.5 ? 1.0 : -1.0); vS.y = max(vS.y, 0.22); vY = ${round ? 'c.y' : 'modelMatrix[3].y'}; vH = size;${huge ? ' vFoot = seaTall(vW.xz) * seaTop(seaAt(vW.xz), 3.0);      // (from so far off its foot is a straight line)' : ''}
        vec4 mvPosition = viewMatrix * vec4(seaNear(vW), 1.0); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying float vY, vH${huge ? ', vFoot' : ''}; ${PUFF + SKY_GLSL + LAY + LAND + LOOK(soft)}
${round ? '' : `      // (how far it is out of the sea: where it stands clear of its highest lumps the sea is not asked)
      float puFoot() { ${huge ? 'return smoothstep(-0.02, 0.17, (vW.y - vY - vFoot) / vH);' : 'float up = vW.y - vY, tall = seaTall(vW.xz); if (up > 0.17 * vH + 1.7 * tall) return 1.0; return smoothstep(-0.02, 0.17, (up - tall * seaTop(seaAt(vW.xz), 3.0)) / vH);'} }
`}      void main() {
        #include <clipping_planes_fragment>
        ${huge ? 'puWide = seaWide(vY); ' : ''}vec4 c = puLook(); c.a *= ${round ? 'smoothstep(-0.44, -0.16, (vW.y - vY) / vH)' : 'puFoot()'} * smoothstep(-0.3, 5.0, vW.y - seaGround(vW.xz)); if (c.a < 0.004) discard; gl_FragColor = c; }` });
  const o = new THREE.Mesh(g, m); o.name = 'heads in the cloud sea'; o.frustumCulled = false; o.renderOrder = -4.9; return o;
}

// ---------------------------------------------------------------- the sea
// y: the middle height of its top (under: of its foot, seen from below)
//   high   how far its heads stand out, in metres; heaps grow wider with it. big: that many times wider still
//   haze   [from, to] metres: where it goes over into the colour of the horizon (from high up as many times further as one sees further). Not given: thin air, as over a real one
//   thick  how far it goes down into a hole
//   gaps   0..1: how much of it lies open (0.3 a third), torn at the edges; through them one sees whatever lies below. wide: 2 makes gaps and clouds between them twice as wide
//   fill   [x, z, reach, how much]: no gap round there (how much: about 1). Where one falls into it or comes close: a gap right under the camera shows its torn thin edges
//   thin   0..1: a veil instead of a thick cloud: one sees the land through it wherever it stands low. For thin cloud round a lake: a hole over the lake, thin 1, gaps 0.35, big 1.8
//   towns  the towns below, the same list as for nightLand() (nightland.js): their light warms the cloud from underneath
//   edge   metres: a wide hole goes down steeply over so many, heads standing round it, like the shaft it is. (Not given: it thins out over a third of its width)
//   bowl   { x, z, dx, dz, wide, long }: two straight sides and round ends, long along (dx, dz), that has no cloud over it
//   land   cloudLand(): the ground it lies against      heads   how many heads stand in it: 0 none, 1 a crowd
//   clip   true: where one place goes over into the next it is cut off with all the rest; else it stays until it is made invisible
//   under  true: its foot, for a camera below it. A second one, some 58 metres under the sea, shown when the camera has come through
//   aloft  for a sea one looks out over from high up, or for the foot of one that is far over us: great heads stand in it all the way to the horizon, the wide pictures
//          stand for the fine ones far off; with under its foot lies in long folds, one behind the other. 1, or { x, z }: which way the folds go off
// What may be moved while it plays: userData.hole, a hole torn into it: x, z, how wide, how far open 0..1; userData.pull, where something that went through it has drawn it
// down to a tip: x, z, how wide, how many metres; userData.lean, x, z: how many metres aside that tip is; userData.lamp, a light in it (cloudLamp); userData.light and
// userData.comet, how much of the sun (or the moon) and of the comet reaches it, 0..1 (under another cloud: none of the comet; from below one sees none of it anyway)
export function cloudSea({ high = 9, big = 1, haze = null, gaps = 0, wide = 1, thin = 0, towns = null, thick = (gaps ? 1.1 : 2.2) * high, bowl = null, land = null, heads: many = 0.9, hole = [0, 0, 1, 0], fill = [0, 0, 1, 0], edge = 0, lamp = cloudLamp(), under = false, aloft = 0, clip = false } = {}) {
  const q = bowl || { x: 0, z: 0, dx: 1, dz: 0, wide: 1, long: 1 }, [a, b] = ['a', 'b'].map((n, i) => { const t = picture(P[i], 'sea ' + n, { tall: true }); t.anisotropy = LOOKCFG.phone ? 1 : 8; return t; });
  const seO = held({ value: new THREE.Vector4(...hole) }), seP = held({ value: new THREE.Vector4(0, 0, 100, 0) }), seQ = held({ value: new THREE.Vector2() }), U = { ...skyUniforms(), seA: { value: a }, seB: { value: b }, seK: { value: new THREE.Vector2(high, high * WIDE * big) }, seO, seP, seQ, ...lamp.u, ...(land || NOLAND()), cE: { value: new THREE.Vector4(q.x, q.z, q.dx, q.dz) }, cF: { value: new THREE.Vector2(bowl ? q.wide : -1, q.long) }, seV: { value: new THREE.Vector2(gaps ? 0.20 + 0.235 * gaps : 0, 0.55 / wide) }, seF: { value: new THREE.Vector4(...fill) }, seE: { value: edge }, puL: held({ value: 1 }), seCo: held({ value: under ? 0 : 1 }), seGl: { value: 0 }, seHz: { value: new THREE.Vector2(...(haze || [0, 0])) }, ...(towns ? townList(towns) : {}) };
  // (a veil has no lumps, and no lower net. Of that one never sees more than a thin line, but for the walls of the gaps: so it is lit corner by corner, and only near a gap dot by dot)
  // (a phone does without the finest of the pictures, lays only the broad one from the side, and far off takes for the wide pictures one it has at hand)
  const few = LOOKCFG.phone || LOOKCFG.low, soft = thin ? `, ${(2.2 * thin).toFixed(2)}` : '', two = !thin, VARY = `varying vec3 vW, vN; varying float vLow, vY;${two ? ' varying vec2 vDim;' : ''}${towns ? ' varying float vT;' : ''}`;
  const FROM = `vec3 seaFrom() { return normalize(vec3(skSunV.x, ${under ? '0.10' : 'max(skSunV.y, 0.0) + 0.10'}, skSunV.z)); }      // (light from a sun that is almost down still falls a little from above)\n`;
  // (the underside of a layer lies in long folds, one after the other, aslant to the light: where in them a place is, in radians)
  const FOLDS = under && aloft ? `float seaFold(vec2 p) { vec2 h = normalize(vec2(${f1(aloft.x ?? 0.47)}, ${f1(aloft.z ?? 0.88)})); return 6.28318 * (dot(p, vec2(h.x * 0.77 - h.y * 0.64, h.x * 0.64 + h.y * 0.77)) / 880.0 + 3.0 * (textureLod(seA, ASLANT * p / (seK.y * 14.8) + 0.24, 3.0).r - 0.32)); }\n      ` : '';
  const m = new THREE.ShaderMaterial({ clipping: clip, transparent: true, side: THREE.DoubleSide, uniforms: U, ...(FOLDS && { depthFunc: THREE.AlwaysDepth }),      // (its folds far off lie closer one behind the other than depth can tell: they are drawn in their order, the furthest first)
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      ${VARY} uniform float skT; ${LAY}${two ? `uniform vec3 skSunV; ${FROM}` : ''}${towns ? TOWNS_GLSL : ''}
      ${FOLDS}float top(vec2 p, float l) {
        vec4 u = seaAt(p); float y = ${under ? '0.7 * seK.x' : 'seaTall(p)'} * seaTop(u, l);${FOLDS ? ' { float r = distance(p, cameraPosition.xz); y += 60.0 * (sin(seaFold(p)) - 1.0) * smoothstep(420.0, 2200.0, r) * (1.0 - smoothstep(7.2, 8.4, l)); }' : ''}
        y -= ${edge ? '0.7 * max(y, 0.0)' : f1(thick)} * (1.0 - smoothstep(${edge ? '0.9, 2.2' : '0.80, 1.45'}, seaHole(p, u)));
        y ${under ? '+= seP.w' : '-= 0.7 * seP.w'} * seaPull(p, u);
        ${bowl ? 'y -= 70.0 * (1.0 - smoothstep(0.86, 1.04, seaBowl(p) + 0.10 * (textureLod(seA, u.zw, 4.0).r - 0.3)));' : ''}
        return ${under ? '-y' : 'y'};
      }
      void main() {
        vec2 f = -vec2(viewMatrix[0][2], viewMatrix[2][2]) + (viewMatrix[1][2] > 0.0 ? 1.0 : -1.0) * vec2(viewMatrix[0][1], viewMatrix[2][1]); f = normalize(f + vec2(1e-5, 0.0)); float a = position.x * 1.36, w = (seaWide(modelMatrix[3].y) - 1.0) * smoothstep(400.0, ${f1(REACH)}, position.y), D = position.y * (1.0 + w), e = abs(position.z) * (1.0 + 2.0 * w); vLow = position.z < 0.0 ? 1.0 : 0.0;
        vec2 p = cameraPosition.xz - f * (34.0 + 1.3 * smoothstep(0.25, 0.85, abs(viewMatrix[1][2])) * abs(cameraPosition.y - modelMatrix[3].y)) + mat2(cos(a), sin(a), -sin(a), cos(a)) * f * D; float l = log2(max(e / seK.y * float(textureSize(seA, 0).x), 1.0)), y = top(p, l) - vLow * ${under ? '-' : ''}0.30 * seK.x * (1.0 + D / 600.0);
        vN = vec3(y - top(p + vec2(e, 0.0), l), e, y - top(p + vec2(0.0, e), l)); vY = modelMatrix[3].y; vW = vec3(p.x, vY + y, p.y);
        ${towns ? 'vT = townGlow(p);' : ''}
        ${two ? `vDim = vec2(0.0); if (vLow > 0.5) { vec4 u = seaAt(p); float z = max(l - 1.0, 2.0); vec3 s = seaFrom(), S = vec3(ASLANT * s.xz, s.y).xzy, a = textureLod(seA, u.xy, z).rgb, b = textureLod(seB, u.xy, z).rgb, A = textureLod(seA, u.zw, max(z - 2.1, 0.0)).rgb, B = textureLod(seB, u.zw, max(z - 2.1, 0.0)).rgb; vDim = vec2(seaSun(s, S, a, b, A, B) * (0.55 + 1.05 * seaFall(s, ${MEAN[0]}, ${MEAN[1]})), seaOpen(a, b, A, B)); }` : ''}
        ${edge ? '// (it does not cut through the heads that stand round the hole: in its place in the picture it is drawn a little further off)\n        ' : ''}vec4 mvPosition = viewMatrix * vec4(${edge ? 'mix(cameraPosition, seaNear(vW), 1.0 + 0.18 * (1.0 - smoothstep(4.0, 7.0, seaHole(p, seaAt(p)))))' : 'seaNear(vW)'}, 1.0); gl_Position = ${thin ? 'vLow > 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : ' : ''}projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      ${VARY} uniform vec3 seL, seC; uniform float seR, puL, seCo;` + SKY_GLSL + LAY + LAND + FROM + FOLDS + `
      void main() {
        #include <clipping_planes_fragment>
        vec3 v = vW - cameraPosition; float far = length(v); v /= far; float W = seaWide(vY); if (vLow > 0.5 && far > 900.0 || far > ${f1(0.97 * REACH)} * W) discard; vec4 u = seaAt(vW.xz);
        // (where there is no cloud nothing is worked out: in the hole, in the gaps, under the ground that stands in it)
        float hole = seaHole(vW.xz, u);${land ? ' float G = seaGround(vW.xz);' : ''} if (hole < ${edge ? '0.70' : gaps ? '0.42' : '0.27'}${land ? ' || G - vY > 3.0 || vW.y - G < -3.6' : ''}) discard;
        // (of the lower net the broad shapes are enough: dim, not even those are read. The finest picture counts only close by; from high up, far off, the widest ones stand for the first two)
        bool low = vLow > 0.5, dim = low${two ? gaps ? ' && hole > 2.5' : '' : ' && false'}; float ${few ? '' : 'fine = low ? 0.0 : 1.0 - smoothstep(1.5, 5.0, far / seK.x), '}wide = low ? 0.0 : smoothstep(500.0, 2400.0, far) * smoothstep(1.0, 3.0, W);
        vec3 a = ${MEAN[0]}, b = ${MEAN[1]}, A = a, B = b, c = a, d = b${few ? '' : ', e = a, f = b'};
        if (!dim) { a = texture2D(seA, u.xy${soft}).rgb; b = texture2D(seB, u.xy${soft}).rgb; A = texture2D(seA, u.zw).rgb; B = texture2D(seB, u.zw).rgb; } if (!low) { c = texture2D(seA, u.xy * 5.3 + 0.37${soft}).rgb; d = texture2D(seB, u.xy * 5.3 + 0.37${soft}).rgb;${few ? '' : ' if (fine > 0.0) { e = texture2D(seA, u.xy * 26.0 + 0.71).rgb; f = texture2D(seB, u.xy * 26.0 + 0.71).rgb; }'} }
        if (wide > 0.0) { ${few ? 'a = mix(a, A, wide); b = mix(b, B, wide);' : `a = mix(a, texture2D(seA, u.zw * 1.31 + 0.47${aloft ? under ? ', 1.6' : ', 0.5' : ''}).rgb, wide); b = mix(b, texture2D(seB, u.zw * 1.31 + 0.47${aloft ? under ? ', 1.6' : ', 0.5' : ''}).rgb, wide);`} ${aloft ? `A = mix(A, texture2D(seA, u.zw * 0.29 + 0.13).rgb, wide); B = mix(B, texture2D(seB, u.zw * 0.29 + 0.13).rgb, wide); c = mix(c, ${MEAN[0]}, wide); d = mix(d, ${MEAN[1]}, wide); ` : ''}}
        ${gaps && !thin ? `// (against the steep walls of a gap the pictures are laid from the side, or they would run down them like wax)
        { vec3 n = abs(normalize(vN)); float steep = smoothstep(0.80, 0.45, n.y); if (steep > 0.01 && !dim) { float z = log2(max(far * 0.0014 * float(textureSize(seA, 0).x) / seK.y, 1.0)), t = smoothstep(0.35, 0.65, n.x / (n.x + n.z)); vec2 p = vec2(vW.x, vW.y * 1.4) / seK.y + 0.21, q = vec2(vW.z, vW.y * 1.4) / seK.y + 0.63;
          #define SIDE(T, k, l) mix(textureLod(T, p * k, l).rgb, textureLod(T, q * k, l).rgb, t)
          a = mix(a, SIDE(seA, 1.0, z), steep); b = mix(b, SIDE(seB, 1.0, z), steep);${few ? ' c = mix(c, a, steep); d = mix(d, b, steep);' : ' if (!low) { c = mix(c, SIDE(seA, 5.3, z + 2.4), steep); d = mix(d, SIDE(seB, 5.3, z + 2.4), steep); } if (fine > 0.0) { e = mix(e, SIDE(seA, 26.0, z + 4.7), steep); f = mix(f, SIDE(seB, 26.0, z + 4.7), steep); }'} } }
        ` : ''}float open = seaOpen(a, b, A, B);
        ${gaps ? `// the walls of a gap: how far down in it a place lies. There is less light from above there, and no lumps one behind the other
        float down = (1.0 - smoothstep(0.80, 1.55, hole + 0.2 * (c.r - 0.32))) * smoothstep(-0.4, 0.9, (vY - vW.y) / ${f1(thick)});` : 'float down = 0.0;'}
        vec3 s = seaFrom(), S = vec3(ASLANT * s.xz, s.y).xzy;
        float l = seaSun(s, S, a, b, A, B) * (0.55 + 1.05 * seaFall(s, c, d))${few ? '' : ' * mix(1.0, 0.62 + 0.90 * seaFall(s, e, f), fine)'}; ${two ? 'if (dim) { l = vDim.x; open = vDim.y; } ' : ''}l = puL * smoothstep(0.04, 0.74, l)${aloft ? ' * mix(1.0, smoothstep(0.06, 0.60, seaFall(normalize(vec3(-v.x, max(abs(v.y), 0.12), -v.z)), a, b)), wide)' : ''}${under ? ' * (1.0 - smoothstep(0.02, 0.35, skSunV.y))' : ''};
        // (from high up one sees that it lies in broad fields, brighter and darker)
        if (wide > 0.0) { float w = ${few ? 'A.g + 0.5 * a.b' : 'textureLod(seA, u.zw * 0.23 + 0.31, 3.0).g + 0.5 * textureLod(seA, u.zw * 0.71 + 0.12, 3.0).b'}, z = mix(1.0, 0.55 + 1.1 * smoothstep(0.25, 0.75, w), wide); l *= z; open *= 0.4 + 0.6 * z; }
        // (where it is drawn down to a tip the pictures are laid round that, and what hangs there out of the shade has the low sun on one side)
        float hang = 0.75 * smoothstep(0.05, 0.60, seaPull(vW.xz, u)); vec3 a2 = a, b2 = b, hn = vec3(0.0, 1.0, 0.0), ht = vec3(1.0, 0.0, 0.0), hb = vec3(0.0, 0.0, 1.0);
        if (hang > 0.0) { vec2 o = seaRound(vW.xz), q = vec2(atan(o.y, o.x) / 3.14159, (vW.y - vY) / (seP.z * 1.5)); q.x += 0.5 * q.y; float z = log2(max(far * 0.95 / seP.z, 1.0)) + ${aloft ? '2.6' : '1.3'}; a2 = textureLod(seA, q, z).rgb; b2 = textureLod(seB, q, z).rgb;
          hn = normalize(${under ? '-vN' : 'vN'}); ht = normalize(vec3(-o.y, 0.0, o.x)); hb = normalize(cross(hn, ht)); ht = cross(hb, hn); vec3 h = vec3(dot(s, ht), dot(s, hn), dot(s, hb)); float l2 = smoothstep(0.10, 0.80, seaFall(vec3(h.x, max(h.y, 0.0), h.z), a2, b2) * (0.4 + 0.9 * smoothstep(-0.5, 0.7, h.y)));
          l = mix(l, l2, hang); open = mix(open, clamp(0.62 + 0.55 * (a2.b + b2.r + b2.g + b2.b - 1.6), 0.0, 1.3), hang); }
        ${FOLDS ? `// (one side of each fold has the low sun)
        { float r = 0.5 + 0.5 * cos(seaFold(vW.xz)), w = smoothstep(300.0, 1700.0, far); l = mix(l, clamp(0.06 + 0.80 * r * r, 0.0, 1.0) * (0.25 + 0.85 * l), 0.9 * w); open *= mix(1.0, 0.55 + 0.55 * r, w); }
        ` : ''}${gaps ? 'open = mix(open, 0.62, 0.5 * down) * (1.0 - 0.45 * down); l = mix(l, 0.30, 0.5 * down) * (1.0 - 0.5 * down);' : ''}
        // (what is finer than a dot of the wide picture, once more by itself: so every lump on a heap is seen)
        vec3 lit = skLit; ${aloft ? 'float ward = dot(normalize(v.xz), normalize(skSunV.xz)); ward = smoothstep(0.1, 1.0, ward); lit = mix(skLit * vec3(0.80, 0.60, 0.80), mix(skLit, skSunC, 0.45) * 1.15, ward * ward);' : ''} vec3 k = skTone(skSh * (0.34 + 0.86 * open), lit, l); if (!low) k *= clamp(1.0 + 1.6 * (1.0 - 0.4 * down) * ${aloft ? '(1.0 - wide) * ' : ''}(seaFall(s, a, b) - seaFall(s, textureLod(seA, u.xy, 4.5).rgb, textureLod(seB, u.xy, 4.5).rgb)), 0.55, 1.5);
        float near = max(dot(v, normalize(vec3(skSunV.x, max(skSunV.y, 0.0) - 0.10, skSunV.z))), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * ${aloft ? '(0.06 + 0.42 * l)' : '(0.10 + 0.80 * l)'} * skAmt.w;
        if (skCo.x * seCo > 0.01) { vec3 m = normalize(vec3(cos(skCh.x), 0.45, sin(skCh.x))); k += vec3(0.20, 0.36, 0.66) * skCo.x * seCo * seaFall(m, a, b) * (0.3 + 1.2 * seaFall(vec3(ASLANT * m.xz, m.y).xzy, A, B)); }
        // (where a head turns away from us it is thin: there it goes over softly into what lies behind it, and lets light through)
        float turn = abs(dot(normalize(vN), v)) / (abs(v.y) + 0.03) + 0.9 * (c.r - 0.32), rim = 1.0 - smoothstep(0.10, 1.00, turn); k += (skLit * 0.12 * l + skSunC * near * 0.45 * skAmt.w) * rim${FOLDS ? ' * (1.0 - smoothstep(300.0, 1000.0, far))' : ''};
        // a light in it: what is turned towards it takes it from there; from inside it comes out where the cloud is thinnest, in the hollows
        vec3 m = seL - vW; float g = length(m), t; m /= g; ${under ? 'm.y = -m.y;' : ''} if (g < seR * 5.0) { vec3 m0 = m; t = m.y > 0.0 ? seaFall(m, a, b) : seaFall(vec3(m.x, 0.0, m.z), a, b) + m.y * m.y * (0.85 - 0.75 * a.r - 0.35 * A.r); t = max(t, 0.0) * (0.5 + 1.0 * seaFall(vec3(m.x, max(m.y, 0.0), m.z), c, d)); if (hang > 0.0) { ${under ? 'm0.y = -m0.y; ' : ''}vec3 h = vec3(dot(m0, ht), dot(m0, hn), dot(m0, hb)); t = mix(t, h.y > 0.0 ? seaFall(h, a2, b2) : 0.5 * seaFall(vec3(h.x, 0.0, h.z), a2, b2) + h.y * h.y * (0.75 - 0.7 * a2.r), hang) * mix(1.0, 0.30 + 1.25 * smoothstep(0.28, 0.58, (a2.b + b2.r + b2.g + b2.b) * 0.25), hang); } k += seC * max(t, 0.0) * exp(-g / seR); }
        ${towns ? `// the towns under it: their light comes up through what is thin, most of all round the gaps, and warms the walls of those from below
        if (vT > 0.002) k += vec3(1.20, 0.40, 0.10) * vT * (0.26 * max(0.75 - a.r, 0.0) * (1.0 - smoothstep(1.0, 2.0, hole)) + 0.44 * down * (0.06 + smoothstep(0.45, 1.25, b.r + b.b) * (0.45 + 1.30 * smoothstep(0.45, 1.25, d.r + d.b))));` : ''}
        vec3 air = ${aloft ? 'skAir(normalize(vec3(v.x, 0.012, v.z)), max(dot(normalize(vec3(v.x, 0.0, v.z)), skSunV), 0.0))' : 'skHor + skSunC * near * 0.12'}; ${haze ? `k = mix(k, air, smoothstep(${f1(haze[0])}, ${f1(haze[1])}, far / W));` : 'k = mix(k, air, 0.72 * (1.0 - exp(-far / 1300.0)));'} ${under ? '' : `k = mix(k, air, smoothstep(0.45, 0.96, far / (${f1(REACH)} * W)));`}
        gl_FragColor = vec4(k + skPillar(v), ${thin ? `mix(1.0, smoothstep(0.24, 0.80, 0.55 * a.r + 0.50 * A.r + 0.30 * c.r + ${few ? '0.032' : '0.10 * e.r'} + 0.05 * min(hole - 1.0, 3.0)), ${thin.toFixed(2)}) * ` : ''}max(max(vLow, max(smoothstep(300.0, 800.0, far), smoothstep(0.10, 0.45, down))), smoothstep(0.0, 0.55, turn)) * ${edge ? 'smoothstep(1.25, 2.0, hole + 0.8 * (c.r - 0.32))' : `smoothstep(0.62, 0.95, hole + ${gaps ? '0.28' : '0.5'} * (c.r - 0.32))`}${land ? ' * smoothstep(-0.2, 4.0, vW.y - G + 5.0 * (c.r - 0.32)) * (1.0 - smoothstep(-5.0, 3.0, G - vY))' : ''}); ${thin ? `{ float o = 1.0 - clamp(gl_FragColor.a, 0.0, 1.0); gl_FragColor.a = 1.0 - o * mix(1.0, o, 1.0 - smoothstep(700.0, 1000.0, far)); }       // (a veil needs no second net: near by it is twice as thick instead)
        ` : ''}gl_FragColor.a *= 1.0 - smoothstep(${under ? '0.40' : '0.62'}, 0.97, far / (${f1(REACH)} * W)); if (gl_FragColor.a < ${gaps && !thin ? '0.03' : '0.012'}) discard; }` });      // (or what is not there would still hide what stands in the hole)
  const o = new THREE.Mesh(fan(), m); o.name = under ? 'cloud from below' : 'cloud sea'; o.frustumCulled = false; o.renderOrder = -5; o.userData.hole = seO.value; o.userData.pull = seP.value; o.userData.lean = seQ.value; o.userData.opts = { high, big, haze, gaps, wide, thin, towns, thick, bowl, land, heads: many, fill, edge, under }; o.userData.lamp = lamp; knobs(o, { light: U.puL, comet: U.seCo }); if (many > 0 && !under) { if (aloft) o.add(heads(U, big, many, clip, 0, true, FAR)); o.add(heads(U, big, many, clip, 0, !!aloft)); if (edge) o.add(heads(U, big, many, clip, LOOKCFG.phone || LOOKCFG.low ? 48 : 76)); } return o;
}
