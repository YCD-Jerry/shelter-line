// The braided cord: three strands that go over and under each other, red with a little orange and gold. ribbon(): a long one
// that lies or hangs along points, stirring in the air.
import * as THREE from 'three';
import { strandTex } from './cordtex.js';
import { SKY } from './sky.js';

export function ribbon(pts, { width = 0.3, sway = 0.25, name = 'red cord', tight = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), len = curve.getLength(), n = Math.min(900, Math.round(len * 3)), g = new THREE.TubeGeometry(curve, n, width, 6), u = g.attributes.uv, P = g.attributes.position, A = new Float32Array(P.count);
  for (let i = 0; i < u.count; i++) { A[i] = u.getX(i); u.setX(i, u.getX(i) * len / (width * 6.5) * tight); } g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
  const m = new THREE.MeshStandardMaterial({ map: strandTex(), roughness: 0.6, emissive: 0xc02010, emissiveIntensity: 0.18 });
  m.onBeforeCompile = (s) => { s.uniforms.cT = SKY.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cT; attribute float aS;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float k = ${sway.toFixed(3)} * smoothstep(0.0, 0.04, aS) * (1.0 - smoothstep(0.96, 1.0, aS)), q = aS * ${(len * 0.16).toFixed(2)}; transformed += k * vec3(sin(cT * 0.9 + q), 0.8 * sin(cT * 1.3 + q * 1.4), cos(cT * 0.8 + q * 0.8)); }`); }; m.customProgramCacheKey = () => 'cord' + sway + len.toFixed(1);
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.name = name; return o;
}
