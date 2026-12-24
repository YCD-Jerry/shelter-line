// What is left of the town: a gate, a house, the rock with the tree. Only light, nobody can touch it. In the snow it comes
// up for a moment and dies; in the spring, on the same street, it comes up again and stays.
import * as THREE from 'three';
import { held, tween, ease, once, clamp } from 'models/core.js';
import { makeTorii } from 'models/japan.js';
import { oldHouse } from './oldhouse.js';
import { shintai } from 'places/shintai.js';
import { midline, PI } from 'places/land.js';

const V = `#include <common>
  #include <clipping_planes_pars_vertex>
  varying vec3 vN, vE; varying float vH; void main() { vec4 p = vec4(position, 1.0); vec3 n = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p, mvPosition = viewMatrix * w; vH = w.y; vN = normalMatrix * n; vE = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
  }`;
const F = `#include <clipping_planes_pars_fragment>
  uniform vec3 col; uniform vec3 k; varying vec3 vN, vE; varying float vH; void main() {
  #include <clipping_planes_fragment>
  float f = 1.0 - abs(dot(normalize(vN + 1e-5), normalize(vE))), rise = smoothstep(k.y + 1.2, k.y - 0.6, vH), edge = exp(-abs(vH - k.y) * 1.6); float a = k.x * (rise * (0.10 + 0.95 * f * f) + 1.2 * edge * step(vH, k.y + 1.5)); gl_FragColor = vec4(col * a, 1.0); }`;
// The houses are no ghosts: the very houses that stood there, tiles, boards and curtains, in the light of an evening nobody else sees.
// They come up out of the ground behind an edge of light and crumble into sparks when they go
const HV = V.replace('varying vec3 vN, vE;', 'attribute vec3 color; varying vec3 vN, vE, vW, vC;').replace('vH = w.y;', 'vH = w.y; vW = w.xyz; vC = color; vN = mat3(modelMatrix) * n; vE = cameraPosition - w.xyz;').replace(' vN = normalMatrix * n; vE = -mvPosition.xyz;', '');
const HF = `#include <clipping_planes_pars_fragment>
  uniform vec3 col, k; uniform vec3 lamp; varying vec3 vN, vE, vW, vC; varying float vH;
  float h3(vec3 p) { return fract(sin(dot(floor(p), vec3(41.3, 289.1, 113.7))) * 43758.5453); }
  void main() {
  #include <clipping_planes_fragment>
  float spark = h3(vW * 5.0), top = k.y - vH; if (top < 0.0 || spark > k.x * 1.35) discard;
  vec3 n = normalize(vN + 1e-5), e = normalize(vE); if (dot(n, e) < 0.0) n = -n; vec3 c = vC;
  float day = max(0.0, dot(n, normalize(vec3(-0.75, 0.55, -0.35)))), rim = pow(1.0 - abs(dot(n, e)), 3.0); c = c * (vec3(0.30, 0.20, 0.30) + vec3(1.55, 1.02, 0.55) * day + vec3(0.42, 0.24, 0.12) * smoothstep(9.0, 0.0, vH)) + col * 0.38 * rim + lamp * c;
  c += col * (1.8 * exp(-top * 2.2) + 2.2 * smoothstep(0.25, 0.0, k.x * 1.35 - spark)); gl_FragColor = vec4(c, 1.0); }`;
const real = (light, colour, k) => new THREE.ShaderMaterial({ clipping: true, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(colour) }, lamp: { value: light ? new THREE.Vector3(2.4, 1.35, 0.55) : new THREE.Vector3() }, k }, vertexShader: HV, fragmentShader: HF });
const THINGS = { gate: () => { const o = makeTorii({}); return { o, s: 2.9 }; }, house: () => ({ o: oldHouse({ seed: 2, floors: 2 }), s: 1.25 }), home: () => ({ o: oldHouse({ seed: 4, floors: 1 }), s: 1.4 }), tree: () => ({ o: shintai({ seed: 1 }), s: 0.62 }) };

// kind: one of THINGS; at the beat, r metres to the right (0: over the way, for the gate). up(k, secs): it rises to k of its
// light; down(secs)
export function echo(W, L, kind, b, r, { colour = 0xffc890, turn = 0 } = {}) {
  const { o, s } = THINGS[kind](), q = L.bank(b, r), u = held({ k: new THREE.Vector3(0, 0, 0) }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(colour) }, k: { value: u.k } }, vertexShader: V, fragmentShader: F });
  const solid = kind === 'house' || kind === 'home', both = solid && [false, true].map(l => real(l, colour, m.uniforms.k)); o.traverse(x => { if (x.isMesh) { x.material = solid ? both[+(x.name === 'light')] : m; x.castShadow = x.receiveShadow = false; if (!solid) x.renderOrder = 4; } }); o.scale.multiplyScalar(s); o.updateMatrixWorld(true); const H = new THREE.Box3().setFromObject(o).max.y; held(o); o.name = 'light of ' + kind; o.visible = false; o.userData.update = null; W.add(o, q.x, q.z, { ry: q.ry + turn });
  return { up: (k = 1, secs = 0.5) => { o.visible = true; tween(secs, t => u.k.set(k * Math.min(1, t * 3), (H + 2) * ease.out(t), 0)); }, down: (secs = 0.9, late = 0) => tween(secs, t => { u.k.x = u.k.x * (1 - t * 0.35); if (t >= 1) { u.k.x = 0; o.visible = false; } }, late) };
}
// list: [[beat it rises, kind, how far ahead of the line it stands (beats), metres to the right, strength], ...]. keep: it stays
export function echoes(W, B0, B1, list, { keep = false, colour } = {}) {
  const L = midline(B0, B1, { w: 5 }); for (const [b, kind, ahead, r, k] of list) { const e = echo(W, L, kind, b + ahead, r, { colour, turn: kind === 'gate' ? PI : r < 0 ? PI / 2 : -PI / 2 }); W.at(b, () => { e.up(k, keep ? 1.1 : 0.45); if (!keep) e.down(1.1, 0.7); }); }
}
