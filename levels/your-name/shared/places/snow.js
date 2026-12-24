// Snow that has settled on things, and trees in winter. For the ground itself write it into its paint (engine/ground.js).
//
//   snowed(material, k)      a copy of any lit material on which snow lies wherever it looks up, k 0..1
//   underSnow(object, k)     the same for everything an object is made of; what they share stays shared
//   winterTree({ seed, height, snow })      a bare tree that forks up into fine twigs, for thirty metres off and more (some 700 triangles)
//   snowfall(W, { n, op, size, wind, fall })      it snows round the camera, wherever that looks
import * as THREE from 'three';
import { once, rng, mesh, canvasTex } from 'models/core.js';

const COPY = new Map();
export function snowed(m, k = 1) {
  if (!m.isMeshStandardMaterial) return m; let c = COPY.get(m); if (c) return c; COPY.set(m, c = m.clone()); const was = m.onBeforeCompile, key = m.customProgramCacheKey, base = key === THREE.Material.prototype.customProgramCacheKey ? was.toString() : null, u = { value: k };
  c.onBeforeCompile = function (s, r) { was.call(m, s, r); s.uniforms.uSnowK = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 snw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        snw = instanceMatrix * snw;
      #endif
      vSnW = (modelMatrix * snw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSnW; uniform float uSnowK;
      float snH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float snN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snH(i), snH(i + vec2(1, 0)), f.x), mix(snH(i + vec2(0, 1)), snH(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 n = normalize(inverseTransformDirection(normal, viewMatrix)); vec2 p = vSnW.xz + 500.0; float on = uSnowK * smoothstep(0.30, 0.62, n.y + 0.26 * (snN(p * 1.9) - 0.5) + 0.16 * (snN(p * 6.0) - 0.5)); vec3 k = mix(vec3(1.0), vec3(0.80, 0.84, 0.92) / max(diffuseColor.rgb, vec3(0.025)), on); reflectedLight.directDiffuse *= k; reflectedLight.indirectDiffuse *= k; reflectedLight.directSpecular *= 1.0 - 0.8 * on; }`); };
  c.customProgramCacheKey = () => 'snowed ' + (base ?? key.call(m)); return c;
}
export function underSnow(o, k = 1) { o.traverse((q) => { if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map((m) => snowed(m, k)) : snowed(q.material, k); }); return o; }

// ---------------------------------------------------------------- a tree without its leaves
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const winterGeo = (seed) => once('winter tree ' + seed, () => {
  const r = rng(seed * 131 + 7), P = [], N = [], I = [], up = V(0, 1, 0);
  // a limb from a to b, a little bent, with `n` sides (2: a flat twig)
  const limb = (a, b, r0, r1, n, seg) => { const d = b.clone().sub(a).normalize(), x = d.clone().cross(abs(d.y) > 0.92 ? V(1, 0, 0) : up).normalize(), y = d.clone().cross(x), sag = x.clone().multiplyScalar((r() - 0.5) * 0.12 * a.distanceTo(b)), k0 = P.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, c = a.clone().lerp(b, t).addScaledVector(sag, 4 * t * (1 - t)), q = r0 + (r1 - r0) * t; for (let j = 0; j < n; j++) { const w = j / n * 6.2832, o = x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)); P.push(c.x + o.x * q, c.y + o.y * q, c.z + o.z * q); n > 2 ? N.push(o.x, o.y, o.z) : N.push(0, 1, 0); } if (i) for (let j = 0; j < (n > 2 ? n : 1); j++) { const e = (j + 1) % n, k = k0 + (i - 1) * n; I.push(k + j, k + e, k + n + j, k + e, k + n + e, k + n + j); } } };
  // each fork: the way it came, turned outward, its children spread round it
  const grow = (a, d, len, rad, level) => { const b = a.clone().addScaledVector(d, len), n = [6, 4, 3, 3, 2][level], end = rad * [0.72, 0.66, 0.60, 0.5, 0.2][level]; limb(a, b, rad, end, n, level < 2 ? 2 : 1); if (level === 4) return; const kids = [4, 3, 4, 4][level], turn = r() * 6.28, x = d.clone().cross(abs(d.y) > 0.92 ? V(1, 0, 0) : up).normalize(), y = d.clone().cross(x);
    for (let i = 0; i < kids; i++) { const w = turn + i * 6.2832 / kids + (r() - 0.5) * 0.7, out = [0.52, 0.50, 0.62, 0.72][level] * (0.75 + 0.5 * r()), q = d.clone().multiplyScalar(Math.cos(out)).addScaledVector(x, Math.sin(out) * Math.cos(w)).addScaledVector(y, Math.sin(out) * Math.sin(w)); q.y += 0.16; grow(a.clone().lerp(b, i && level ? 0.55 + 0.45 * r() : 1), q.normalize(), len * [0.92, 0.70, 0.62, 0.62][level] * (0.8 + 0.4 * r()), end * 0.86, level + 1); } };
  const { abs } = Math; grow(V(0, -0.1, 0), V((r() - 0.5) * 0.10, 1, (r() - 0.5) * 0.10).normalize(), 2.5, 0.27, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingBox(); const h = g.boundingBox.max.y; g.scale(1 / h, 1 / h, 1 / h); g.computeBoundingSphere(); return g; });
export function winterTree({ seed = 1, height = 9, snow = 1, bark = 0x5a4c48 } = {}) { const m = once('winter bark' + bark, () => new THREE.MeshStandardMaterial({ color: bark, roughness: 0.95, side: THREE.DoubleSide })), o = mesh(winterGeo(seed), snow ? snowed(m, snow) : m); o.scale.setScalar(height); o.name = 'a tree in winter'; const g = new THREE.Group(); g.add(o); g.name = o.name; return g; }

// ---------------------------------------------------------------- it snows
// (n flakes in a box of air before the lens; what leaves it on one side comes in again on the other, so that they stay where they are when the camera moves)
const flake = () => once('flake', () => canvasTex(64, 64, (g) => { const r = rng(5); for (let i = 0; i < 9; i++) { const x = 32 + (r() - 0.5) * 22, y = 32 + (r() - 0.5) * 22, R = 10 + r() * 9, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.5, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } }));
export function snowfall(W, { n = 1600, op = 0.95, size = 0.13, wind = [0.9, 0.35], fall = 2.6 } = {}) {
  const r = rng(23), P = new Float32Array(n * 3), A = new Float32Array(n * 4); for (let i = 0; i < n * 3; i++) P[i] = r() * 64; for (let i = 0; i < n * 4; i++) A[i] = r();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, op: { value: op }, size: { value: size }, px: { value: 900 }, map: { value: flake() }, wind: { value: new THREE.Vector3(wind[0], fall, wind[1]) } }, v = new THREE.Vector2(), i0 = W.places.indexOf(W.cur), from = W.cur.from, to = W.places[i0 + 1]?.from ?? 1e9;
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aR; uniform float t, size, px; uniform vec3 wind; varying float vA;
    void main() { vec3 box = vec3(64.0, 36.0, 64.0), f = -vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]), c = cameraPosition + normalize(f) * 27.0 + vec3(0.0, 1.5, 0.0), p = position; float k = 0.7 + 0.6 * aR.x; p += vec3(wind.x, -wind.y * k, wind.z) * t; p.xz += (0.35 + 0.4 * aR.y) * vec2(sin(t * (0.7 + aR.z) + aR.w * 6.3), cos(t * (0.6 + aR.w) + aR.z * 6.3));
      p = c + mod(p - c, box) - box * 0.5; vec3 e = abs(p - c) / box * 2.0; float d = distance(p, cameraPosition); vA = smoothstep(1.6, 5.0, d) * smoothstep(1.0, 0.86, max(e.x, max(e.y, e.z))) * (0.65 + 0.35 * aR.z); vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; float s = size * (0.55 + 0.9 * aR.y * aR.y) * px / max(-mvPosition.z, 0.1); vA *= min(1.0, s / 2.2); gl_PointSize = clamp(s, 2.2, 26.0);
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform float op; uniform sampler2D map; varying float vA; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vec3(0.97, 0.985, 1.0), texture2D(map, gl_PointCoord).a * vA * op); }` })); o.frustumCulled = false; o.name = 'snow falling'; o.renderOrder = 6; W.add(o, 0, 0);
  W.before((R, cam) => { if (!o.visible) return; R.getDrawingBufferSize(v); u.px.value = v.y / (2 * Math.tan(cam.fov * Math.PI / 360)); }); W.each((b, dt, t) => { u.t.value = t + 20; o.visible = b > from - 1.5 && b < to + 1.5; }); return o;
}
