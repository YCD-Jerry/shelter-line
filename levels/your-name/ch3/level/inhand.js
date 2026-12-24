// She has fallen. After the film: we look over her head, out of focus along the lower edge, at her hand on the broken road: the
// white sleeve comes in from the right, the fingers point left, and it is shut. The line runs on out of the cuff and over the
// wrist; three quick taps, and with each the hand lets go a little more: thumb and index, the middle one, the last two. What is
// written comes to light sign by sign, in ink. Then out along her finger, and she is up and running (the next place).
//   yield* inhand(W, b0, b1, { signs: [beat, beat, beat], leaves })
import * as THREE from 'three';
import { palm, UNDER } from 'places/palm.js';
import { P, MPB, posAt } from 'engine/path.js';
import { groundMat } from 'engine/ground.js';
import { smooth, clamp, wave, corners } from 'places/land.js';
import { mesh } from 'models/core.js';
import { way } from 'places/way.js';
import { stretch } from 'places/stretch.js';

export const S = 280;            // so many times as big as it is
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// the road: slabs with jagged cracks between them, the grain of the asphalt, a cold light from the lower left
const BROKEN = `{ vec2 o = p - uO, q = p + 5.0 * (vec2(gN(p * 0.13), gN(p * 0.13 + 40.0)) - 0.5) + 1.5 * (vec2(gN(p * 0.55 + 7.0), gN(p * 0.55 + 90.0)) - 0.5) + 0.5 * (vec2(gN(p * 2.1), gN(p * 2.1 + 30.0)) - 0.5); q /= vec2(30.0, 24.0);
  vec2 n = floor(q), f = fract(q), mg = vec2(0.0), mr = vec2(0.0); float md = 9.0, me = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + 0.12 + 0.76 * vec2(gH(n + g), gH(n + g + 57.0)) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + 0.12 + 0.76 * vec2(gH(n + g), gH(n + g + 57.0)) - f; if (dot(mr - r, mr - r) > 0.0001) me = min(me, dot(0.5 * (mr + r), normalize(r - mr))); }
  float e = me * 26.0, id = gH(n + mg + 11.0), w = 0.10 + 1.15 * pow(gN(p * 0.09 + 21.0), 2.0) + 0.35 * gN(p * 0.8), cr = 1.0 - smoothstep(w * 0.55, w, e), lip = smoothstep(w * 2.6, w, e) * (1.0 - cr);
  float hair = abs(gN(p * 0.21 + 60.0) + 0.35 * gN(p * 0.9 + 3.0) - 0.66), thin = (1.0 - smoothstep(0.004, 0.012, hair)) * smoothstep(0.45, 0.6, gN(p * 0.06 + 5.0));
  float g1 = gN(p * 2.6), g2 = gH(floor(p * 5.5)), g3 = gN(p * 7.0); c *= (0.86 + 0.28 * id) * (0.80 + 0.26 * g1 + 0.16 * g3); c *= 1.0 + 0.55 * step(0.955, g2) * step(0.35, g3); c *= 0.90 + 0.22 * gN(p * 0.12);
  c = mix(c, c * 1.35, lip * 0.5); c = mix(c, vec3(0.004, 0.006, 0.012), max(cr, thin * 0.75)); rough = 0.95; bump = vec2(gN(p * 3.0) - 0.5, gN(p * 3.0 + 9.0) - 0.5) * 0.16; }`;

// what is too near to be sharp: a shape that thins out toward its rim
const soft = (uniforms, paint) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.FrontSide, uniforms,
  vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vQ, vNn, vE; void main() { vQ = position; vNn = normalize(normalMatrix * normal); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vE = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vQ, vNn, vE; ${Object.keys(uniforms).map(k => `uniform ${uniforms[k].value.isColor ? 'vec3' : 'float'} ${k};`).join(' ')}
    float hh(float x) { return fract(sin(x * 91.7) * 43758.5); } float nn(float x) { float i = floor(x), f = fract(x); return mix(hh(i), hh(i + 1.0), f * f * (3.0 - 2.0 * f)); }
    void main() {\n#include <clipping_planes_fragment>\n float face = max(0.0, dot(normalize(vNn), normalize(vE))), a = 1.0; vec3 c = vec3(0.0); ${paint} if (a < 0.004) discard; gl_FragColor = vec4(c, a); }` });

export function* inhand(W, b0, b1, { signs = [272.666, 272.999, 273.332], leaves = 280 } = {}) {
  // where the hand lies: the long straight at the end runs along her index and leaves it at the tip
  const qe = posAt(leaves), O = { x: qe.x - 0.1712 * S, z: qe.z - 0.0290 * S }, loc = (p) => [(p.x - O.x) / S, (p.z - O.z) / S], line = [loc(posAt(267.6))]; for (const q of P) if (q.beat > signs[0] - 0.01 && q.beat < leaves) line.push(loc(q));
  const h = palm({ whose: 'her', signs: true, way: line }), hand = new THREE.Group(); h.scale.multiplyScalar(S); hand.add(h); hand.name = 'her hand'; hand.userData.hangs = 'lies on the broken road'; yield; W.add(hand, O.x, O.z, { y: 0 }); yield;
  // ---- the road under it. Past her fingertips the next slab stands higher: there the line comes down on it
  const edge = (z) => O.x + 0.1695 * S + 1.6 * (wave(z, 0, 0.22, 4) - 0.5) + Math.max(0, Math.abs(z - O.z - 0.030 * S) - 3) * 0.32, low = -UNDER * S, G = (x, z) => { const d = x - edge(z); return (d > 0 ? -0.05 - 0.5 * Math.exp(-d / 0.5) : low * smooth(-d / 0.8)) + 0.5 * (wave(x, z, 0.05, 7) - 0.5) * smooth(Math.abs(d) / 12); };
  const bones = [[-0.02, 0, 0.09, 0, 0.040], [0.09, 0.029, 0.165, 0.029, 0.006], [0.09, 0.0098, 0.172, 0.001, 0.006], [0.09, -0.0088, 0.165, -0.024, 0.006], [0.09, -0.026, 0.15, -0.045, 0.005], [0.016, 0.021, 0.096, 0.064, 0.007], [-0.02, 0, -0.40, 0.004, 0.036]].map(q => q.map(v => v * S));
  const toHand = (x, z) => { let d = 1e9; x -= O.x; z -= O.z; for (const [ax, az, bx, bz, r] of bones) { const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t) - r); } return d; };
  { const nx = 240, nz = 150, pos = [], col = [], ix = [], dark = new THREE.Color(0x4a5450), slab = new THREE.Color(0x76897f), cold = new THREE.Color(0x7fd0c0), c = new THREE.Color(), xs = Array.from({ length: nx + 1 }, (_, i) => { const t = i / nx * 2 - 1; return O.x + 0.169 * S + (t < 0 ? -1 : 1) * Math.pow(Math.abs(t), 2.6) * 700; }), zs = Array.from({ length: nz + 1 }, (_, j) => { const t = j / nz * 2 - 1; return O.z + (t < 0 ? -190 : 760) * Math.pow(Math.abs(t), t < 0 ? 1.4 : 2.4); });
    for (let i = 0; i <= nx; i++) { for (let j = 0; j <= nz; j++) { const x = xs[i], z = zs[j], u = (x - O.x) / S, v = (z - O.z) / S; pos.push(x - O.x, G(x, z), z - O.z); c.copy(dark).lerp(slab, smooth((0.16 - v) / 0.26)).lerp(cold, 0.95 * smooth((u * 0.8 - v - 0.03) / 0.30)); c.multiplyScalar(1 - 0.72 * (1 - smooth((toHand(x + 1.2, z + 1.6) + 1.0) / 5.5))); const st = x - edge(z); if (st < 0 && st > -4) c.multiplyScalar(0.25 + 0.75 * smooth(-st / 4)); col.push(c.r, c.g, c.b); if (i && j) { const a = (i - 1) * (nz + 1) + j - 1, b = i * (nz + 1) + j - 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } if (i % 60 === 59) yield; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    const o = mesh(g, groundMat(BROKEN, { tools: 'uniform vec2 uO;', uniforms: { uO: { value: new THREE.Vector2(O.x, O.z) } }, name: 'broken road, near' }), 0, 0, 0, false); o.name = 'the road, very near'; W.add(o, O.x, O.z); yield; }
  // ---- the way: a thread of light over cloth and skin, bright for the next beats; from her fingertip on the painted stripe again
  { const pos = [], at = [], ix = [], hw = 0.17, L = [posAt(b0 - 1), ...P.filter(q => q.beat > b0 - 1 && q.beat < leaves - 0.2), posAt(leaves - 0.1)]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], X = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), k = pos.length / 3; for (const [p, s] of [[a, -1], [b, 1]]) for (const e of [-1, 1]) { const x = p.x + (X ? s * hw : e * hw), z = p.z + (X ? e * hw : s * hw); pos.push(x, 0, z); at.push(x + z, e); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    const g = new THREE.BufferGeometry(), u = { hd: { value: 0 }, k: { value: 1 } }; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(ix);
    const mat = (k, test) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: test, clipping: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { hd: u.hd, k: { value: k } }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec2 aAt; varying vec2 vA; void main() { vA = aAt; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
      fragmentShader: `#include <common>\n#include <clipping_planes_pars_fragment>\nuniform float hd, k; varying vec2 vA; void main() {\n#include <clipping_planes_fragment>\n float to = (vA.x - hd) / ${MPB.toFixed(3)}; gl_FragColor = vec4(vec3(0.78, 0.92, 1.0) * 1.15, k * step(-0.05, to) * mix(0.34, 1.0, 1.0 - smoothstep(2.6, 5.0, to))); }` });
    for (const [k, test, r] of [[0.92, true, 3], [0.30, false, 5]]) { const o = new THREE.Mesh(g, mat(k, test)); o.renderOrder = r; o.name = 'a thread of light'; W.add(o, 0, 0, { y: 0.03 }); } W.each((b, dt, t, p) => { u.hd.value = p.x + p.z; }); }
  way(W, leaves - 0.1, b1 + 1, { kind: 'asphalt', glow: 0.22, road: false });
  // ---- her head, right before the lens
  const head = new THREE.Group(), C = (c) => ({ value: new THREE.Color(c) }), hair = soft({ dk: C(0x2a2c44), bl: C(0x35608e), li: C(0x9aa4cc), cord: C(0x8c4656) }, `vec3 q = normalize(vQ); float an = q.x + 0.18 * q.z + 0.10 * q.x * q.z, s = nn(an * 13.0 + 20.0) * 0.6 + nn(an * 34.0 + 60.0) * 0.4;
      a = smoothstep(0.03, 0.42, face); c = mix(dk, bl, smoothstep(-0.10, 0.85, q.x * 0.9 - q.z * 0.45) * 0.9); c *= 0.86 + 0.28 * s; float id = floor(an * 11.0), f = abs(fract(an * 11.0) - 0.5), at = 0.02 - 0.5 * hh(id + 3.0), on = 1.0 - smoothstep(0.10, 0.24, abs(q.z - at));
      c = mix(c, li, 0.60 * (1.0 - smoothstep(0.06, 0.17, f)) * on * step(0.45, hh(id))); c = mix(c, dk * 0.35, 0.85 * (1.0 - smoothstep(0.08, 0.24, f)) * (1.0 - smoothstep(0.2, 0.4, abs(q.z - at + 0.1))) * step(hh(id), 0.30));
      float t = abs(0.50 * q.x + 0.866 * q.z - 0.33); c = mix(c, cord * (0.72 + 0.28 * smoothstep(-0.2, 0.7, q.x)), (1.0 - smoothstep(0.002, 0.020, t)) * smoothstep(-0.25, 0.10, q.x) * 0.80); `);
  { const g = new THREE.SphereGeometry(1, 64, 48), o = new THREE.Mesh(g, hair); o.scale.set(0.118, 0.092, 0.106); head.add(o); const skin = soft({ sk: C(0x6a6480), sh: C(0x3c3452) }, 'a = smoothstep(0.05, 0.5, face); c = mix(sh, sk, smoothstep(-0.4, 0.5, normalize(vQ).y)); '), blob = (x, y, z, sx, sy, sz, ry = 0, rz = 0) => { const e = new THREE.Mesh(g, skin); e.position.set(x, y, z); e.scale.set(sx, sy, sz); e.rotation.set(0, ry, rz); head.add(e); }; blob(-0.070, 0.074, -0.008, 0.036, 0.010, 0.019, 0.25, 0.30); blob(-0.128, 0.026, 0.004, 0.060, 0.046, 0.050);
    // wisps along the outline
    for (let i = 0; i < 14; i++) { const a = -0.9 + i * 0.10, r = (n) => { const v = Math.sin(i * 12.9 + n * 78.2) * 43758.5; return v - Math.floor(v); }, c0 = V(Math.cos(a) * 0.100, 0.010 + 0.05 * r(1), Math.sin(a) * 0.088), t = V(Math.cos(a - 0.5) * (0.118 + 0.02 * r(2)), -0.055, Math.sin(a - 0.5) * (0.106 + 0.02 * r(3))), k = new THREE.CatmullRomCurve3([c0, c0.clone().lerp(t, 0.5).multiplyScalar(1.10), t]); const o = new THREE.Mesh(new THREE.TubeGeometry(k, 14, 0.0005 + 0.0008 * r(4), 6), hair); head.add(o); }
    head.traverse(o => { if (o.isMesh) o.renderOrder = o.material === hair ? 8 : 9; }); head.scale.setScalar(S); head.name = 'her head, out of focus'; head.userData.hangs = 'before the lens'; const at = O.z - 0.182 * S; W.add(head, O.x + 0.022 * S, at, { y: 0.056 * S }); W.each((b) => { head.position.z = at - 0.11 * S * (1 - smooth((b - b0 + 0.3) / 2.2)); }); }
  // ---- what happens. By the beat, so it opens for one who misses a tap as well
  const go = (b, at, d) => clamp((b - at) / d), [s0, s1, s2] = signs; W.each((b) => { h.userData.fingers(go(b, s0 - 0.12, 0.9), go(b, s0 - 0.12, 1.0), go(b, s1 - 0.14, 1.0), go(b, s2 - 0.16, 1.0), go(b, s2 - 0.10, 1.1)); signs.forEach((s, i) => h.userData.sign(i, smooth((b - s + 0.10) / 0.14))); });
  const lit = stretch(W, b0, b1, { colour: 0xd4ecff, power: 0.5, half: 0.42 }); for (const q of corners(b0, b1)) W.onTap(q.beat, () => lit.go(q));
  yield; return { h, O };
}
