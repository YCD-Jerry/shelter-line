// What hangs in the air: seeds, petals, drops of light. One cloud of points per place, moved in its shader; a tap throws
// up a handful from a store that was made beforehand (nothing is made while the level plays).
import * as THREE from 'three';
import { held, once, canvasTex } from 'models/core.js';
import { rng, midline } from './land.js';

const V = `#include <common>
  #include <clipping_planes_pars_vertex>
  attribute vec4 aA, aB; uniform float t, size, px; uniform vec3 drift; varying float vA; varying float vS;
  void main() { float life = aB.w > 0.0 ? (t - aB.w) / 2.6 : -1.0; vec3 p = position; float k = 1.0;
    if (aA.w > 0.5) { if (life < 0.0 || life > 1.0) { gl_Position = vec4(9.0); gl_PointSize = 0.0; return; } float e = 1.0 - (1.0 - life) * (1.0 - life); p += aB.xyz * e; p += drift * life * 2.6 * 0.6; k = (1.0 - life) * min(1.0, life * 14.0); }
    else { vec3 box = vec3(60.0, 9.0, 60.0); p = position + drift * t + 0.5 * sin(t * aA.xyz + aB.xyz * 6.0); vec3 c = cameraPosition + vec3(18.0, 0.0, 18.0); p.xz = c.xz + mod(p.xz - c.xz, box.xz) - box.xz * 0.5; p.y = mod(p.y, box.y); k = (0.55 + 0.45 * sin(t * (1.0 + aA.x) + aB.x * 20.0)) * min(1.0, p.y * 2.0) * (1.0 - p.y / box.y); }
    vS = aA.x; vA = k; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = min(40.0, size * (0.6 + aA.y) * px / -mvPosition.z);
    #include <clipping_planes_vertex>
  }`;
const F = `#include <clipping_planes_pars_fragment>
  uniform vec3 col; uniform float op, hard; uniform sampler2D map; varying float vA, vS;
  void main() {
  #include <clipping_planes_fragment>
  vec4 q = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col * (0.8 + 0.4 * vS), q.a * vA * op); }`;
const soft = () => once('mote', () => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,.9)'); r.addColorStop(0.4, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
const petal = () => once('motepetal', () => canvasTex(64, 64, (g) => { g.translate(32, 32); g.rotate(0.6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(22, -14, 18, 18, 0, 26); g.bezierCurveTo(-18, 18, -22, -14, 0, -26); g.fill(); }));
// n: how many hang about; store: how many a place's taps can have in the air at once
export function motes(W, { n = 130, store = 340, colour = 0xffffff, size = 0.12, drift = [0.5, 0.12, -0.3], op = 0.85, seed = 1, shape = 'soft', add = true, spread = 3.2, up = 3.2, over = false } = {}) {
  const r = rng(seed * 91), N = n + store, P = new Float32Array(N * 3), A = new Float32Array(N * 4), B = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { P[i * 3] = r() * 60; P[i * 3 + 1] = r() * 9; P[i * 3 + 2] = r() * 60; for (let j = 0; j < 3; j++) { A[i * 4 + j] = r(); B[i * 4 + j] = r(); } A[i * 4 + 3] = i < n ? 0 : 1; }
  const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3), ba = new THREE.BufferAttribute(B, 4); g.setAttribute('position', pa); g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aB', ba); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, size: { value: size }, px: { value: 900 }, col: { value: new THREE.Color(colour) }, op: { value: op }, map: { value: shape === 'petal' ? petal() : soft() }, drift: { value: new THREE.Vector3(...drift) } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: u, vertexShader: V, fragmentShader: F }), o = new THREE.Points(g, m); o.frustumCulled = false; o.name = 'motes'; o.renderOrder = 5; W.add(o, 0, 0);
  const st = held({ i: 0 }), v = new THREE.Vector2(), i0 = W.places.indexOf(W.cur), from = W.cur.from, to = W.places[i0 + 1]?.from ?? 1e9;
  W.before((R, cam) => { if (!o.visible) return; R.getDrawingBufferSize(v); u.px.value = v.y / (2 * Math.tan(cam.fov * PI180)); }); W.each((b, dt, t) => { u.t.value = t + 1; o.visible = b > from - 1.5 && b < to + 1.5; });
  // (round specks never fly up over the way itself: Jerry wants no dots on it; petals and snow may)
  o.burst = (x, y, z, k = 16) => { if (shape === 'soft' && !over && W.gap(x, z) < 3.2) return; for (let j = 0; j < k; j++) { const i = n + (st.i++ % store); P[i * 3] = x + (r() - 0.5) * 1.2; P[i * 3 + 1] = y + r() * 0.4; P[i * 3 + 2] = z + (r() - 0.5) * 1.2; const a = r() * 6.283, q = spread * (0.4 + r()); B[i * 4] = Math.cos(a) * q; B[i * 4 + 1] = up * (0.35 + r()); B[i * 4 + 2] = Math.sin(a) * q; B[i * 4 + 3] = u.t.value; } pa.needsUpdate = ba.needsUpdate = true; };
  o.tint = (c) => u.col.value.copy(c); return o;
}
const PI180 = Math.PI / 360;

// Rain round the camera: thin streaks a little aslant, each with its own length, width and speed; bright where the drop is, fading out behind it. One is never drawn
// thinner than a dot of the picture, it grows fainter instead, so that nothing glitters. n: how many; lean: how far they go aside for each metre down; len: how long, in metres
export function rain(W, { n = 1500, op = 0.42, lean = [0.12, 0.05], len = 1.1 } = {}) {
  const r = rng(12), P = [], A = [], I = []; for (let i = 0; i < n; i++) { const q = [r() * 44, r() * 22, r() * 44], v = 0.8 + r() * 0.5, L = 0.55 + 0.9 * r() * r(), w = 0.45 + 0.75 * r(); for (const e of [0, 1]) for (const s of [-1, 1]) { P.push(...q); A.push(e, v, s * w, L); } const o = i * 4; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { t: { value: 0 }, op: { value: op }, dot1: { value: 0.001 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aE; uniform float t, dot1; varying float vA; varying vec2 vS; void main() { vec3 c = cameraPosition + vec3(13.0, 0.0, 13.0), p = position; float y = p.y - t * 26.0 * aE.y; vec2 l = vec2(${lean[0].toFixed(3)}, ${lean[1].toFixed(3)}); p.xz -= l * y; p.xz = c.xz + mod(p.xz - c.xz, 44.0) - 22.0; p.y = mod(y, 22.0);
      vec3 way = vec3(-l.x, 1.0, -l.y); p += aE.x * ${len.toFixed(2)} * aE.w * way; float d = distance(p, cameraPosition), w = 0.0085 * abs(aE.z), wide = max(w, dot1 * d * 0.75); p += normalize(cross(p - cameraPosition, way)) * sign(aE.z) * wide;
      vS = vec2(sign(aE.z), aE.x); vA = smoothstep(1.5, 6.0, d) * min(1.0, 1.25 * w / wide) * (0.55 + 0.45 * abs(aE.z)); vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform float op; varying float vA; varying vec2 vS; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vec3(0.84, 0.93, 0.98), vA * op * (1.0 - vS.x * vS.x) * smoothstep(1.0, 0.25, vS.y) * smoothstep(0.0, 0.05, vS.y)); }` });
  const o = new THREE.Mesh(g, m), v = new THREE.Vector2(); o.frustumCulled = false; o.name = 'rain'; o.renderOrder = 6; W.add(o, 0, 0); W.before((R, cam) => { if (o.visible) u.dot1.value = 2 * Math.tan(cam.fov * PI180) / R.getDrawingBufferSize(v).y; }); W.each((b, dt, t) => { u.t.value = t; }); return o;
}
