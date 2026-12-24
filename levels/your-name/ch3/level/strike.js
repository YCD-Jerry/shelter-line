// The piece comes down into the lake, seen from the square above it: light out of the water, strongest in the middle and gone
// before it reaches the edge of the picture; round its foot a wall of water that runs out in a ring, and behind that wall rolling
// dust and spray, lit through from inside. Every tree and roof before it is black. Nobody is in the picture.
//   strike(W, { at, till, x, z, y, R, change })     the beat it hits, how long it can be seen; where; how far the wall runs; the beat
//     the next place comes: the light grows over the picture there for half a second; stay: and never leaves it, only warms into the white of a morning
import * as THREE from 'three';
import { mesh, glow, held, ease } from 'models/core.js';
import { ring, smooth, clamp, rng } from 'places/land.js';
import { skyUniforms } from 'engine/skies.js';

const CLIP = ['#include <clipping_planes_pars_vertex>', '#include <clipping_planes_vertex>', '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_fragment>'];
const vert = (head, pos) => `varying vec3 vN, vE, vL; varying vec2 vU; ${head}
${CLIP[0]}
void main() { ${pos} vN = normalize(normalMatrix * normal); vE = normalize(-mvPosition.xyz); vL = position; vU = uv; gl_Position = projectionMatrix * mvPosition;\n${CLIP[1]}\n}`;
const VERT = vert('', 'vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);');
const lit = (frag, k, { head = '', ...o } = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: { ...skyUniforms(), k: { value: k } }, vertexShader: VERT, fragmentShader: `varying vec3 vN, vE, vL; varying vec2 vU; uniform vec3 k; uniform sampler2D skN, skT2; uniform float skT; ${head}\n${CLIP[2]}\nvoid main() {\n${CLIP[3]}\n${frag} }`, ...o });

export function strike(W, { at, till, x, z, y = 0, R = 120, change = till, stay = false }) {
  const k = held(new THREE.Vector3(0, 0, 0)), all = [], put = (o, name, h = y) => { o.name = name; o.frustumCulled = false; o.visible = false; o.userData.hangs = 'over the lake'; W.add(o, x, z, { y: h }); all.push(o); return o; };
  // the light: a thin white heart, and round it a wide blue one that opens towards the water like the foot of a tree
  const flare = (a, b, p) => new THREE.LatheGeometry(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) ** 2; return new THREE.Vector2(a + b * Math.exp(-t * p), t); }), 36), soft = (c, q, h) => lit(`float f = abs(dot(vN, vE)); gl_FragColor = vec4(${c} * pow(f, ${q}) * pow(1.0 - vL.y, ${h}) * k.x, 1.0);`, k);
  const beam = put(mesh(flare(1, 1.6, 26), soft('vec3(1.9, 1.95, 2.0)', '2.6', '1.5'), 0, 0, 0, false), 'the light out of the lake'), wide = put(mesh(flare(1, 2.6, 14), soft('vec3(0.24, 0.52, 1.20)', '2.2', '2.4'), 0, 0, 0, false), 'the light round it');
  // the shell of air: seen only at its edge
  const shell = put(mesh(new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), lit('float f = pow(1.0 - abs(dot(vN, vE)), 4.0); gl_FragColor = vec4(vec3(0.40, 0.70, 1.4) * f * k.y * smoothstep(0.9, 0.2, vL.y), 1.0);', k), 0, 0, 0, false), 'the shell of air');
  // the wall of water, torn along its crest
  const prof = [[0.90, 0], [0.955, 0.35], [0.985, 0.8], [1, 1], [1.01, 0.72], [1.02, 0.3], [1.05, 0]].map(p => new THREE.Vector2(...p)), wall = put(mesh(new THREE.LatheGeometry(prof, 220), lit('float n = texture2D(skN, vec2(vU.x * 9.0, vL.y * 0.4 - skT * 0.15)).r, m = texture2D(skN, vec2(vU.x * 31.0, vL.y * 0.9 - skT * 0.3)).b, crest = 0.45 + 0.55 * texture2D(skN, vec2(vU.x * 5.0, 0.3)).r + 0.35 * (m - 0.5), foam = smoothstep(0.35, 0.85, vL.y / crest * 0.8 + 0.6 * (m - 0.4)); vec3 c = mix(vec3(0.03, 0.10, 0.30), vec3(0.10, 0.42, 0.80), n) + foam * vec3(0.55, 0.75, 1.0); gl_FragColor = vec4(c, k.z * smoothstep(0.0, 0.3, vL.y + 0.3 * n) * smoothstep(crest, crest - 0.28, vL.y));', k, { blending: THREE.NormalBlending }), 0, 0, 0, false), 'the wall of water');
  // dust and spray: big soft puffs that roll out behind it and up, bright towards the light, dark outside
  const n = 150, r = rng(17), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), A = new Float32Array(n * 4), B = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const o = r(); A.set([r() * 6.283, 0.25 + 0.75 * Math.sqrt(o), 0.15 + 0.85 * r(), r()], i * 4); B.set([0.7 + 0.8 * r(), r() * 6.283], i * 2); } g.instanceCount = n; g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 2));
  const grow = held({ value: 0 }), dm = lit(`vec2 q = vU - 0.5; float r2 = length(q) * 2.0, t = texture2D(skT2, vU * 0.42 + vD.zw).g * 0.6 + texture2D(skT2, vU * 1.1 + vD.wz).g * 0.4, a = smoothstep(1.0, 0.25, r2 + 0.9 * (0.62 - t)) * k.z * vD.y; float l = clamp(vD.x + 0.9 * (t - 0.5), 0.0, 1.3); vec3 c = mix(vec3(0.050, 0.085, 0.20), vec3(0.42, 0.62, 1.05), l) + vec3(0.9, 0.85, 0.75) * pow(clamp(l, 0.0, 1.0), 5.0); gl_FragColor = vec4(c, a * 0.8);`, k, { blending: THREE.NormalBlending, head: 'varying vec4 vD;' });
  dm.uniforms.grow = grow; dm.uniforms.R = { value: R }; dm.vertexShader = vert('attribute vec4 iA; attribute vec2 iB; varying vec4 vD; uniform float grow, R;', `float rr = R * iA.y * grow, e = smoothstep(0.0, 0.5, grow), up = iA.z * (1.15 - iA.y) * ${(62 * Math.max(1, R / 120)).toFixed(1)} * e; vec4 mvPosition = modelViewMatrix * vec4(cos(iA.x) * rr, up + 4.0, sin(iA.x) * rr, 1.0); float s = (16.0 + 34.0 * e) * ${Math.max(1, R / 120).toFixed(2)} * iB.x, c0 = cos(iB.y + grow), s0 = sin(iB.y + grow); mvPosition.xy += mat2(c0, s0, -s0, c0) * position.xy * s; vD = vec4(1.15 - iA.y * 0.95 - 0.35 * iA.z * iA.y, 1.0 - 0.45 * iA.z, iA.w, iA.w * 0.7 + 0.1);`);
  const dust = put(new THREE.Mesh(g, dm), 'dust and spray'); dust.renderOrder = 2; wall.renderOrder = 3; beam.renderOrder = wide.renderOrder = 4;
  const core = put(glow(0xffffff, 60, 1), 'the fall', y + 4), halo = put(glow(0x5c9cff, 200, 1), 'the fall', y + 12), ember = put(glow(0xff9a60, 90, 1), 'the fall', y + 5); for (const o of [core, halo, ember]) { o.material.fog = false; o.renderOrder = 5; }
  [[0, 1.5, 0xe6f2ff], [0.7, 1.1, 0x9cc8ff], [1.5, 0.8, 0xffa080]].forEach(([d, p, c]) => { const o = ring(W, x, z, { R: R * 1.5, colour: c, power: p, y: y + 0.6, secs: 2.6 }); W.at(at + d, () => o.go()); });
  W.each((b) => { const u = (b - at) / 3.4, on = u > 0 && b < till; for (const o of all) o.visible = on; if (!on) return; const q = clamp(u), e = ease.out(q);
    k.set(smooth(u / 0.05) * (1 - 0.35 * smooth((u - 0.25) / 0.75)), smooth(u / 0.04) * (1 - q) ** 1.4, smooth(u / 0.1)); grow.value = 1 - (1 - q) ** 1.7;
    const f = Math.max(1, R / 120), g = f ** 1.6; beam.scale.set((2.6 + 1.6 * e) * g, 170 * g, (2.6 + 1.6 * e) * g); wide.scale.set((16 + 20 * e) * g, 150 * g, (16 + 20 * e) * g); shell.scale.setScalar(12 + R * 1.7 * e); const w = 8 + R * grow.value; wall.scale.set(w, f * (6 + 12 * Math.sin(Math.PI * (0.15 + 0.7 * q))), w);
    core.material.opacity = 1 - 0.55 * q; core.scale.setScalar((50 + 60 * (1 - q)) * f); halo.material.opacity = 0.6 * (1 - 0.4 * q); halo.scale.setScalar((150 + 160 * e) * f); ember.material.opacity = 0.65 * smooth(u / 0.3); });
  // over the change of place: the light itself, from where it stands out to the edges
  const h = held({ value: 0 }), w = held({ value: 0 }), P = held({ value: new THREE.Vector2(0.5, 0.5) }), v = new THREE.Vector3(), over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: { h, P, w }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, -0.999, 1.0); }', fragmentShader: 'varying vec2 v; uniform float h, w; uniform vec2 P; void main() { float d = length(v - P); gl_FragColor = vec4(mix(vec3(1.55, 1.6, 1.7), vec3(2.30, 1.52, 0.82), w), clamp(h * 1.5 - d * (1.0 - h), 0.0, 1.0)); }' }));
  over.name = 'the light over everything'; over.frustumCulled = false; over.renderOrder = 61; over.userData.keep = true; W.add(over, 0, 0);
  W.before((_, cam) => { if (!over.visible) return; v.set(x, y + 10, z).project(cam); P.value.set(clamp(v.x * 0.5 + 0.5), clamp(v.y * 0.5 + 0.5)); });
  W.each((b) => { const a = smooth((b - change + 0.55) / 0.5) * (stay ? 1 : 1 - smooth((b - change - 0.1) / 0.55)); h.value = a; w.value = stay ? smooth((b - change) / 2.4) : 0; over.visible = a > 0.001; });
}
