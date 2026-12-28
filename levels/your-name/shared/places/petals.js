// What the cherry trees have let go: petals on the ground, thick at the foot of a wall and blown into streaks further out, and petals in the air.
//
//   groundMat(PAVING + strewn('0.4 * ptStreak(p, vec2(0.3, 0.95))'), { tools: PETALS, colour, name })
//       much: GLSL, how thick they lie at p (groundMat's place on the ground): 0 none .. 0.4 one here and there .. 1 no stone to be seen
//       ptStreak(p, wind)   0..1: long low drifts along the wind (a unit vector), a metre wide, that bend and run out
//       ptN(p)              soft noise 0..1, about one blob a metre
//   const o = flurry(W, { wind: [-0.4, -1.1], seed: 3 });      round the camera, all the time: they come down aslant and tumble
//       wind: metres a second, x and z       fall: how fast they sink       n: how many hang about       size: in metres (among people: larger than life)       light: 0..1, at night less
//       ride: a THREE.Vector2, how far the ground has moved (x, z) where it moves (outside a train): they stay with it, to be set every frame
//       only: [nx, nz, c, y]: they hang where x * nx + z * nz > c, elsewhere only higher than y (over open cars)      most: how large one may look, as a share of the picture's height
//   o.gust(1);  o.burst(x, y, z, { wide: 1.5, up: 2.2 });      for a tap: for a while all of them fly; a handful whirls up from that place, or (up below 0) comes down from a bough
import * as THREE from 'three';
import { held, once, mesh } from 'models/core.js';
import { rng } from './land.js';
import { LOOK } from '../engine/look.js';

// a petal: q.y runs from its foot (-1) to its tip (1), where it has the notch that only a cherry's has; above 0 inside
const SHAPE = /* glsl */`
float ptShape(vec2 q, float slim) { float w = slim * 0.72 * sqrt(max(0.0, 1.0 - q.y * q.y)) * (0.86 + 0.26 * q.y), tip = 1.0 - 0.34 * max(0.0, 1.0 - abs(q.x) / 0.24); return min(w - abs(q.x), (tip - q.y) * 0.8); }`;
export const PETALS = SHAPE + /* glsl */`
float ptH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ptN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ptH(i), ptH(i + vec2(1, 0)), f.x), mix(ptH(i + vec2(0, 1)), ptH(i + vec2(1, 1)), f.x), f.y); }
float ptStreak(vec2 p, vec2 wind) { float u = dot(p, wind), v = dot(p, vec2(-wind.y, wind.x)); v += 2.6 * (ptN(p * 0.11 + 7.0) - 0.5) + 0.8 * (ptN(p * 0.43 + 19.0) - 0.5); float a = ptN(vec2(u * 0.085, v * 0.60) + 3.0) * 0.60 + ptN(vec2(u * 0.26, v * 1.9) + 31.0) * 0.40; return smoothstep(0.47, 0.76, a); }
// one layer, a petal to a square of a grid. x: how much of this dot it hides, y: its tone, z: the shade it throws beside itself. e: how much of a square one dot of the picture is
vec3 ptLay(vec2 k, float much, float e) { vec2 i = floor(k); if (ptH(i + 41.7) > much) return vec3(0.0); vec2 f = fract(k) - 0.5; float a = ptH(i + 3.1), b = ptH(i + 17.3), d = ptH(i + 71.9), s = sin(a * 6.283), o = cos(a * 6.283), z = 0.33 + 0.13 * d; mat2 R = mat2(o, -s, s, o); f -= (vec2(b, d) - 0.5) * 0.26;
  float slim = 0.62 + 0.38 * ptH(i + 5.7), g = 1.3 * e / z; return vec3(smoothstep(-g, g, ptShape(R * f / z, slim)), b, smoothstep(-g - 0.1, g + 0.1, ptShape(R * (f - 0.055) / z, slim))); }
vec4 petals(vec2 p, float much) {
  much = clamp(much, 0.0, 1.0); if (much < 0.004) return vec4(0.0); float e = sqrt(max(length(dFdx(p)) * length(dFdy(p)), 1e-7)), heap = smoothstep(0.38, 0.92, much), far = smoothstep(3.0, 4.2, log2(e / 0.027)); vec4 A = vec4(mix(vec3(0.64, 0.42, 0.47), vec3(1.20, 0.88, 0.83), heap), heap * 0.95);
  // (three layers; further off each goes over to larger ones, a clump for a petal, so that they stay flecks that one sees and never melt into a wash)
  for (int l = 0; l < 3; l++) { float n = float(l), an = 0.7 + n * 1.9, c = cos(an), s = sin(an), L = clamp(log2(e / 0.027) + n * 0.33, 0.0, 3.0), o = floor(L), f = smoothstep(0.60, 1.0, L - o), w = 0.082 * exp2(o); vec2 q = mat2(c, s, -s, c) * p; float m = much * (1.10 - 0.10 * n); vec3 S = ptLay(q / w + n * 37.0, m, e / w); if (f > 0.01) S = mix(S, ptLay(q / (w * 2.0) + n * 37.0 + 11.0, m, 0.5 * e / w), f); float k = mix(S.x, much * 0.24, far);
    A.rgb *= 1.0 - 0.32 * S.z; A.a = max(A.a, 0.50 * S.z * (1.0 - A.a)); vec3 col = mix(vec3(1.42, 1.15, 1.05), vec3(1.38, 0.84, 0.82), S.y * S.y); float a = k + A.a * (1.0 - k); A = vec4((col * k + A.rgb * A.a * (1.0 - k)) / max(a, 0.001), a); }
  return A; }`;
export const strewn = (much) => `{ vec4 pt = petals(p, ${much}); c = mix(c, pt.rgb, pt.a); rough = mix(rough, 1.0, pt.a); }`;

const SLOTS = 8;
const V = /* glsl */`#include <common>
  #include <clipping_planes_pars_vertex>
  attribute vec4 aA; attribute vec3 aO; uniform float t, size, px, most; uniform vec3 go, box, at, sun; uniform vec2 wind, ride; uniform vec4 only; uniform vec4 uB[${SLOTS}], uC[${SLOTS}]; varying vec2 vQ; varying float vL, vT;
  void main() {
    vec3 p; float k = 1.0, own = 0.75 + 0.6 * aA.x;
    if (aA.w < 0.5) { vec3 q = aO * box + go * own; q.xz += ride + (0.55 + 0.5 * aA.y) * vec2(sin(t * (0.7 + 0.5 * aA.z) + aA.x * 30.0), cos(t * (0.6 + 0.5 * aA.x) + aA.y * 30.0)); vec2 c = at.xz; p.xz = c + mod(q.xz - c + box.xz * 0.5, box.xz) - box.xz * 0.5; p.y = mod(q.y, box.y);
      vec2 e = abs(p.xz - c) / (box.xz * 0.5); k = (1.0 - smoothstep(0.80, 0.98, max(e.x, e.y))) * smoothstep(0.02, 0.30, p.y) * smoothstep(0.0, 0.10, 1.0 - p.y / box.y) * max(smoothstep(-4.0, 3.0, dot(p.xz, only.xy) - only.z), smoothstep(only.w, only.w + 3.0, p.y)); }
    else { int s = int(aA.w - 0.5); vec4 B = uB[s], C = uC[s]; float l = t - B.w; k = 0.0; p = B.xyz; if (l > 0.0 && l < C.z) { float a = aO.x * 6.283, r = sqrt(aO.y) * C.x, e = 1.0 - exp(-2.2 * l), f = l / C.z; p += vec3(cos(a) * r * (0.5 + 1.1 * e), 0.0, sin(a) * r * (0.5 + 1.1 * e)); p.xz += wind * (own * (l - e / 2.2) * 1.5); p.y += C.y > 0.0 ? C.y * (0.4 + aO.z) * e - 0.42 * own * l * l * 0.5 : (aO.z - 0.5) * 1.6 + C.y * own * l; p.xz += 0.35 * vec2(sin(t * 1.7 + aA.y * 30.0), cos(t * 1.5 + aA.z * 30.0)) * e;
        k = smoothstep(0.0, 0.10, f) * (1.0 - smoothstep(0.72, 1.0, f)) * smoothstep(0.0, 0.10, p.y); } }
    float d = distance(p, cameraPosition), h = min(size * (0.75 + 0.5 * aA.y), most * d / px); k *= smoothstep(1.2, 3.2, d) * smoothstep(0.5, 1.1, h * px / d); if (k < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float g = t * (1.6 + 2.8 * aA.z) + aA.x * 40.0, e = 0.95 * sin(t * (0.9 + aA.y) + aA.z * 20.0); vec3 T = vec3(cos(g) * cos(e), sin(e), sin(g) * cos(e)), S = normalize(vec3(-sin(g), 0.6 * sin(g * 0.7 + 2.0), cos(g))), N = normalize(cross(S, T)); S = cross(T, N);
    vQ = position.xy; vL = abs(dot(N, sun)); vT = aA.x; vec4 mvPosition = viewMatrix * vec4(p + (S * position.x * 0.8 + T * position.y) * (h * k), 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
const F = /* glsl */`#include <clipping_planes_pars_fragment>
  uniform vec3 lit, dim; varying vec2 vQ; varying float vL, vT; ${SHAPE}
  void main() {
  #include <clipping_planes_fragment>
  float s = ptShape(vec2(vQ.x * 0.8, vQ.y), 1.0), a = smoothstep(-0.02, max(0.03, 1.5 * fwidth(vQ.y)), s); if (a < 0.02) discard; gl_FragColor = vec4(mix(dim, lit, smoothstep(0.05, 0.75, vL)) * mix(vec3(1.0), vec3(0.985, 0.86, 0.90), max(vT * 0.8, 0.8 * smoothstep(0.1, -0.9, vQ.y))), a); }`;

export function flurry(W, { n = 460, store = 60, wind = [-0.4, -1.1], fall = 0.55, size = 0.055, box = [40, 11, 40], light = 1, seed = 1, lit = [1.06, 0.965, 0.985], dim = [0.80, 0.60, 0.74], ride = new THREE.Vector2(), only = [0, 0, -99, 0], most = 1 } = {}) {
  const r = rng(seed * 71 + 5), N = n + store * SLOTS, P = [], A = [], O = [], I = [];
  for (let i = 0; i < N; i++) { const a = [r(), r(), r(), i < n ? 0 : 1 + Math.floor((i - n) / store)], o = [r(), r(), r()]; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(x, y, 0); A.push(...a); O.push(...o); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const U = { t: { value: 0 }, size: { value: size }, px: { value: 800 }, most: { value: 800 }, ride: { value: ride }, only: { value: new THREE.Vector4(...only) }, go: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(...box) }, at: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0.6, 0.6, 0.5) }, wind: { value: new THREE.Vector2(...wind) }, lit: { value: new THREE.Color(...lit).multiplyScalar(light) }, dim: { value: new THREE.Color(...dim).multiplyScalar(light) }, uB: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, 0, -1e3)) }, uC: { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(1, 1, 3, 0)) } };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, uniforms: U, vertexShader: V, fragmentShader: F })); o.frustumCulled = false; o.castShadow = false; o.name = 'petals'; o.renderOrder = 5; W.add(o, 0, 0);
  const st = held({ slot: 0, gust: 0 }), v = new THREE.Vector2(), d = new THREE.Vector3(), i0 = W.places.indexOf(W.cur), from = W.cur.from, to = W.places[i0 + 1]?.from ?? 1e9; held([U.go, ...U.uB.value, ...U.uC.value]);
  W.before((R, cam) => { if (!o.visible) return; R.getDrawingBufferSize(v); U.px.value = v.y / (2 * Math.tan(cam.fov * Math.PI / 360)); U.most.value = v.y * most; cam.getWorldDirection(d); d.y = 0; d.normalize(); U.at.value.copy(cam.position).addScaledVector(d, box[0] * 0.40); const s = LOOK.uLkSunD.value; U.sun.value.set(s.x, 1, s.y).normalize(); });
  W.each((b, dt, t) => { U.t.value = t; o.visible = b > from - 1.5 && b < to + 1.5; const k = 1 + 3.2 * st.gust; U.go.value.x += wind[0] * k * dt; U.go.value.z += wind[1] * k * dt; U.go.value.y -= fall * (1 - 0.7 * Math.min(1, st.gust)) * dt; st.gust *= Math.exp(-dt / 0.85); });
  o.gust = (k = 1) => { st.gust = Math.min(1.6, st.gust + k); };
  o.burst = (x, y, z, { wide = 1.4, up = 2.2, last = 3.6 } = {}) => { const i = st.slot++ % SLOTS; U.uB.value[i].set(x, y, z, U.t.value); U.uC.value[i].set(wide, up, last, 0); };
  return o;
}
