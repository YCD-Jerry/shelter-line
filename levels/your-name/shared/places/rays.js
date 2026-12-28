// The rays of a low sun, for a place whose camera moves: they stand round the sun of the sky wherever one looks from, and lie
// over whatever is farther away than `far` metres (towers, trees), so the sun seems to shine out between them. Clouds that race past let
// through now more, now less.
//
//   sunRays(W, { path, k, strength, far })
//     path      (k) => [az, el], the same as the hours were made with (lapse.js)
//     k         (b) => how much of the time is gone
//     strength  (k) => 0..1.  It has to be 0 while the front of a change of scene passes: the rays are not cut by it
import * as THREE from 'three';
import { smooth } from './land.js';

const RAD = Math.PI / 180, NEAR0 = new THREE.Color(1.0, 0.50, 0.28), GOLD = new THREE.Color(1.0, 0.76, 0.48), PALE = new THREE.Color(1.0, 0.90, 0.72);
const FRAG = `varying vec2 v; uniform float a, t, fan; uniform vec3 col;
  float H(float n) { return fract(sin(n * 12.9898) * 43758.5453); } float ray(float u) { float i = floor(u), f = fract(u); return mix(H(i), H(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  void main() { float r = length(v), w = atan(v.x, -v.y), reach = 0.20 + 0.42 * ray(w * 9.0 + 71.0 + t * 0.7);
    float f = 0.46 * ray(w * 5.0 + 3.0 + t) + 0.32 * ray(w * 13.0 + 40.0 - t * 1.6) + 0.22 * ray(w * 31.0 + 90.0 + t * 2.3); f = f * f * f * 5.0 * exp(-r / reach) * smoothstep(0.02, 0.12, r);
    float g = 0.55 * exp(-r / 0.045) + 0.22 * exp(-r / 0.22); gl_FragColor = vec4(col * (f * fan + g) * a * (1.0 - smoothstep(0.6, 1.0, r)), 1.0); }`;

export function sunRays(W, { path, k, strength, far = 110 }) {
  const u = { a: { value: 0 }, t: { value: 0 }, fan: { value: 0.5 }, far: { value: far }, dir: { value: new THREE.Vector3(1, 0, 0) }, col: { value: new THREE.Color() } };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: FRAG,
    vertexShader: 'varying vec2 v; uniform vec3 dir; uniform float far; void main() { v = position.xy; vec4 c = viewMatrix * vec4(cameraPosition + dir * far, 1.0); c.xy += position.xy * far * 1.1; gl_Position = projectionMatrix * c; }' }));
  o.name = 'rays of the sun'; o.frustumCulled = false; o.renderOrder = 6; o.userData.free = 1; W.add(o, 0, 0);
  W.each((b) => { const n = k(b), [az, el] = path(n), c = Math.cos(el * RAD); u.dir.value.set(Math.cos(az * RAD) * c, Math.sin(el * RAD), Math.sin(az * RAD) * c); u.t.value = b * 0.30;
    u.a.value = strength(n) * (0.80 + 0.13 * Math.sin(b * 1.9) + 0.07 * Math.sin(b * 4.3 + 1)); u.col.value.copy(NEAR0).lerp(GOLD, smooth(el / 7)).lerp(PALE, smooth((el - 7) / 12)); o.visible = u.a.value > 0.002; });
  return o;
}
