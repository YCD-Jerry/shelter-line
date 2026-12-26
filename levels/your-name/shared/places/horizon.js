// Mountains at the horizon: wooded hills, behind them blue ranges, behind those bare peaks with old snow in their gullies.
// One painted picture (tex/src/ranges.mjs), 100 degrees wide and two triangles a step, but not a flat one: it knows for every point
// how the slope lies, how much sky it sees and how far off it is, so the sun, the shade and the air are those of the hour.
//
//   horizon(W, x, z, y, from, to, { way: Math.PI / 4 });      x, z: where it is seen from    y: the height of our eye there
//
// They stand still in the world (a place that is long moves them along); they come up out of the air over the beat before `from`
// and go back into it after `to`. Behind everything, whatever the distance: nothing that is built can stand behind them.
//   way    the direction they are looked at in, radians from +x to +z       round   true: all the way round (four pictures, every other one mirrored)
//   tall   how much higher (or lower) than life they stand                  haze    1: as painted; less is a clearer day
import * as THREE from 'three';
import { held, smooth } from 'models/core.js';
import { BACK } from '../engine/skies.js';
import { country, dots, AIR } from './grove.js';

const HALF = 0.875, LOW = -0.075, HIGH = 0.175, R = 900;      // (as in tex/src/ranges.mjs)
const [PIC, NRM] = typeof window === 'undefined' ? [null, null] : await Promise.all(['ranges', 'ranges_n'].map(n => dots(n).then(i => { const { width: w, height: h, data: a } = i, d = new Uint8Array(a.length); for (let y = 0; y < h; y++) d.set(a.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); const t = new THREE.DataTexture(d, w, h); t.wrapS = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }).catch(e => { console.warn('no picture of mountains', e); const t = new THREE.DataTexture(new Uint8Array([0, 0, 200, 0]), 1, 1); t.needsUpdate = true; return t; })));
const V = /* glsl */`#include <common>
#include <clipping_planes_pars_vertex>
varying vec2 vUv; varying vec3 vR, vA; varying float vE;
void main() {
  float w = position.x; vUv = uv; vE = position.y; vA = mat3(modelMatrix) * vec3(cos(w), 0.0, sin(w)); vR = mat3(modelMatrix) * vec3(-sin(w), 0.0, cos(w)); if (position.z < 0.0) vR = -vR;
  vec4 mvPosition = modelViewMatrix * vec4(cos(w) * ${R}.0, tan(position.y) * ${R}.0, sin(w) * ${R}.0, 1.0); gl_Position = projectionMatrix * mvPosition; gl_Position.z = gl_Position.w * 0.99999;
  #include <clipping_planes_vertex>
}`;
const F = /* glsl */`#include <common>
#include <clipping_planes_pars_fragment>
varying vec2 vUv; varying vec3 vR, vA; varying float vE; uniform sampler2D tA, tN; uniform float k, haze;
${AIR}
void main() {
  #include <clipping_planes_fragment>
  vec4 a = texture2D(tA, vUv), b = texture2D(tN, vUv); if (a.a * k < 0.004) discard;
  vec3 n = normalize(vR * (b.r * 2.0 - 1.0) + vec3(0.0, b.g, 0.0) - vA * (b.b * 2.0 - 1.0)); float nl = max(dot(n, hlSun), 0.0), far = b.a;
  vec3 c = mix(mix(vec3(0.050, 0.120, 0.066), vec3(0.036, 0.082, 0.066), far * 2.0), vec3(0.24, 0.235, 0.25), a.g); c = mix(c, vec3(0.88, 0.92, 0.97), a.r);
  c *= (mix(hlLow, hlSky, 0.5 + 0.5 * n.y) + uLkLift * 0.5) * (0.25 + 0.95 * a.b) * uLkShade + hlSunC * nl * (0.55 + 0.45 * smoothstep(0.35, 0.75, a.b));
  // each range has its own air, and more of it lies at its foot
  float foot = exp(-max(vE + 0.012 - 0.030 * far, 0.0) / 0.034), t = haze * (0.72 + 0.62 * far + 0.62 * foot); vec3 q = 1.0 - exp(-t * vec3(1.22, 1.0, 0.92));
  float s = max(dot(vA, hlSun), 0.0); vec3 air = mix(hlMid * vec3(0.90, 0.99, 1.07), hlHor, clamp(0.10 + 0.20 * far + 0.46 * foot, 0.0, 1.0)) + hlSunC * 0.05 * s * s * s;
  c = mix(c, air, q); float gr = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(gr) * vec3(0.46, 0.92, 1.50), 0.75 * uLkMoon);
  gl_FragColor = vec4(c, a.a * k);
}`;
export function horizon(W, x, z, y, from, to = 1e9, { way = Math.PI / 4, round = false, tall = 1, haze = 1, turn = 0 } = {}) {
  const P = [], U = [], I = [], m = round ? 4 : 1, wide = round ? Math.PI / 4 : HALF, n = 28, ROWS = [[-0.35, 0], [LOW, 0], [HIGH, 1]];
  for (let c = 0; c < m; c++) for (let i = 0; i <= n; i++) for (const [e, v] of ROWS) { P.push((c * 2 - 1 + 2 * i / n) * wide, e * tall, c & 1 ? -1 : 1); U.push(c + i / n, v); }
  for (let i = 0; i < m * (n + 1) - 1; i++) if (i % (n + 1) !== n) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.1); g.boundingBox = new THREE.Box3(new THREE.Vector3(-R, -R / 3, -R), new THREE.Vector3(R, R / 3, R));
  // (drawn right after the sky, behind everything that stands: hence blending in the opaque pass)
  const k = held({ value: 0 }), o = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { ...country(W, { turn }), k, haze: { value: haze }, tA: { value: PIC }, tN: { value: NRM } }, side: THREE.DoubleSide, clipping: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  o.name = 'mountains at the horizon'; o.frustumCulled = o.castShadow = o.receiveShadow = false; o.renderOrder = BACK + 2; W.add(o, x, z, { y, ry: -way }); o.userData.sky = true; if (o.userData.clip) o.userData.clip = o.userData.clip.slice(1);      // (the front of a new place does not cut them)
  W.each((b) => { k.value = smooth((b - from + 1) / 1.1) * (1 - smooth(b - to)); o.visible = k.value > 0.004; }); return o;
}
