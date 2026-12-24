// What is left of the town: a gate, a house, the rock with the tree. Only light, nobody can touch it. In the snow it comes
// up for a moment and dies; in the spring, on the same street, it comes up again and stays.
import * as THREE from 'three';
import { held, tween, ease, once, clamp } from 'models/core.js';
import { makeTorii } from 'models/japan.js';
import { makeHouse } from 'models/street.js';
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
const THINGS = { gate: () => { const o = makeTorii({}); return { o, s: 2.9 }; }, house: () => ({ o: makeHouse({ seed: 2, floors: 2 }), s: 1.5 }), home: () => ({ o: makeHouse({ seed: 4, floors: 2 }), s: 1.4 }), tree: () => ({ o: shintai({ seed: 1 }), s: 0.62 }) };

// kind: one of THINGS; at the beat, r metres to the right (0: over the way, for the gate). up(k, secs): it rises to k of its
// light; down(secs)
export function echo(W, L, kind, b, r, { colour = 0xffc890, turn = 0 } = {}) {
  const { o, s } = THINGS[kind](), q = L.bank(b, r), u = held({ k: new THREE.Vector3(0, 0, 0) }), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(colour) }, k: { value: u.k } }, vertexShader: V, fragmentShader: F });
  o.traverse(x => { if (x.isMesh) { x.material = m; x.castShadow = x.receiveShadow = false; x.renderOrder = 4; } }); o.scale.multiplyScalar(s); o.updateMatrixWorld(true); const H = new THREE.Box3().setFromObject(o).max.y; held(o); o.name = 'light of ' + kind; o.visible = false; o.userData.update = null; W.add(o, q.x, q.z, { ry: q.ry + turn });
  return { up: (k = 1, secs = 0.5) => { o.visible = true; tween(secs, t => u.k.set(k * Math.min(1, t * 3), (H + 2) * ease.out(t), 0)); }, down: (secs = 0.9, late = 0) => tween(secs, t => { u.k.x = u.k.x * (1 - t * 0.35); if (t >= 1) { u.k.x = 0; o.visible = false; } }, late) };
}
// list: [[beat it rises, kind, how far ahead of the line it stands (beats), metres to the right, strength], ...]. keep: it stays
export function echoes(W, B0, B1, list, { keep = false, colour } = {}) {
  const L = midline(B0, B1, { w: 5 }); for (const [b, kind, ahead, r, k] of list) { const e = echo(W, L, kind, b + ahead, r, { colour, turn: kind === 'gate' ? PI : r < 0 ? PI / 2 : -PI / 2 }); W.at(b, () => { e.up(k, keep ? 1.1 : 0.45); if (!keep) e.down(1.1, 0.7); }); }
}
