// The piece comes down into the lake, seen from the square above it: a pillar of light on the water, a wall of it that runs out
// in a ring, a shell of pressed air that goes over the town ahead of it, and every leaf torn off. Nobody is in the picture.
//   strike(W, { at, till, x, z, y, R })     the beat it hits, how long it can be seen; where; how far the wall runs
import * as THREE from 'three';
import { mesh, glow, held, ease } from 'models/core.js';
import { ring, smooth, clamp } from 'places/land.js';
import { skyUniforms } from 'engine/skies.js';

const CLIP = ['#include <clipping_planes_pars_vertex>', '#include <clipping_planes_vertex>', '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_fragment>'];
const VERT = `varying vec3 vN, vE, vL; varying vec2 vU; ${CLIP[0]}\nvoid main() { vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-mvPosition.xyz); vL = position; vU = uv; gl_Position = projectionMatrix * mvPosition;\n${CLIP[1]}\n}`;
const lit = (frag, k, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: { ...skyUniforms(), k: { value: k } }, vertexShader: VERT, fragmentShader: `varying vec3 vN, vE, vL; varying vec2 vU; uniform vec3 k; uniform sampler2D skN; uniform float skT;\n${CLIP[2]}\nvoid main() {\n${CLIP[3]}\n${frag} }`, ...o });

export function strike(W, { at, till, x, z, y = 0, R = 120 }) {
  const k = held(new THREE.Vector3(0, 0, 0)), all = [], put = (o, name, h = y) => { o.name = name; o.frustumCulled = false; o.visible = false; o.userData.hangs = 'over the lake'; W.add(o, x, z, { y: h }); all.push(o); return o; };
  // the pillar, thin and white in the middle, blue round it
  const beam = put(mesh(new THREE.CylinderGeometry(1, 1.8, 1, 28, 1, true).translate(0, 0.5, 0), lit('float f = abs(dot(vN, vE)), h = 1.0 - vL.y; gl_FragColor = vec4(mix(vec3(0.25, 0.55, 1.7), vec3(2.2, 2.1, 1.9), f * f * f) * f * f * pow(h, 0.7) * k.x, 1.0);', k), 0, 0, 0, false), 'the pillar of light');
  // the shell of air: seen only at its edge
  const shell = put(mesh(new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), lit('float f = pow(1.0 - abs(dot(vN, vE)), 3.5); gl_FragColor = vec4(vec3(0.55, 0.85, 1.6) * f * k.y * smoothstep(1.0, 0.5, vL.y), 1.0);', k), 0, 0, 0, false), 'the shell of air');
  // the wall of water, torn along its crest
  const prof = [[0.90, 0], [0.955, 0.35], [0.985, 0.8], [1, 1], [1.01, 0.72], [1.02, 0.3], [1.05, 0]].map(p => new THREE.Vector2(...p)), wall = put(mesh(new THREE.LatheGeometry(prof, 220), lit('float n = texture2D(skN, vec2(vU.x * 9.0, vL.y * 0.4 - skT * 0.15)).r, m = texture2D(skN, vec2(vU.x * 31.0, vL.y * 0.9 - skT * 0.3)).b, foam = smoothstep(0.35, 0.85, vL.y * 0.8 + 0.6 * (m - 0.4)); vec3 c = mix(vec3(0.03, 0.10, 0.30), vec3(0.10, 0.42, 0.80), n) + foam * vec3(0.75, 0.95, 1.2); gl_FragColor = vec4(c, k.z * smoothstep(0.0, 0.3, vL.y + 0.3 * n) * (1.0 - smoothstep(0.7, 1.0, vL.y + 0.5 * (m - 0.5)) * 0.6));', k, { blending: THREE.NormalBlending }), 0, 0, 0, false), 'the wall of water');
  const core = put(glow(0xffffff, 60, 1), 'the fall', y + 4), halo = put(glow(0x5c9cff, 200, 1), 'the fall', y + 12), ember = put(glow(0xff7a50, 90, 1), 'the fall', y + 5); for (const g of [core, halo, ember]) { g.material.fog = false; g.material.depthTest = false; }
  [[0, 1.5, 0xe6f2ff], [0.7, 1.1, 0x9cc8ff], [1.5, 0.8, 0xffa080]].forEach(([d, p, c]) => { const o = ring(W, x, z, { R: R * 1.5, colour: c, power: p, y: y + 0.6, secs: 2.6 }); W.at(at + d, () => o.go()); });
  W.each((b) => { const u = (b - at) / 3.4, on = u > 0 && b < till; for (const o of all) o.visible = on; if (!on) return; const q = clamp(u), e = ease.out(q);
    k.set(smooth(u / 0.05) * (1 - 0.55 * smooth((u - 0.25) / 0.75)), smooth(u / 0.04) * (1 - q) ** 0.8, smooth(u / 0.1) * (1 - 0.5 * smooth((u - 0.7) / 0.3)));
    beam.scale.set(5 + 7 * e, 260, 5 + 7 * e); shell.scale.setScalar(12 + R * 1.9 * e); const r = 8 + R * (1 - (1 - q) ** 1.6); wall.scale.set(r, 5 + 13 * Math.sin(Math.PI * (0.15 + 0.7 * q)), r);
    core.material.opacity = (1 - 0.7 * q); core.scale.setScalar(50 + 60 * (1 - q)); halo.material.opacity = 0.75 * (1 - 0.6 * q); halo.scale.setScalar(150 + 160 * e); ember.material.opacity = 0.6 * smooth(u / 0.3); });
}
