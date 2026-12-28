// The braided cord: three strands that go over and under each other, red with a little orange and gold. ribbon(): a long one
// that lies or hangs along points, stirring in the air.
import * as THREE from 'three';
import { strandTex } from './cordtex.js';
import { SKY } from '../engine/skies.js';
import { held, tween } from 'models/core.js';

export const ROUND = 10;      // corners all round it
export function ribbon(pts, { width = 0.3, sway = 0.25, name = 'red cord', tight = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), len = curve.getLength(), n = Math.min(900, Math.round(len * 3)), g = new THREE.TubeGeometry(curve, n, width, ROUND), u = g.attributes.uv, P = g.attributes.position, A = new Float32Array(P.count);
  for (let i = 0; i < u.count; i++) { A[i] = u.getX(i); u.setX(i, u.getX(i) * len / (width * 6.5) * tight); } g.setAttribute('aS', new THREE.BufferAttribute(A, 1));
  const pl = { value: [0, 1, 2].map(() => new THREE.Vector3()) }, nx = held({ i: 0 }); held(pl.value); const run = held({ value: 0 });          // run: how much of it, from the near end, has gone by
              // pluck: where, how far the wave has run (metres), how high it stands
  const m = new THREE.MeshStandardMaterial({ map: strandTex(), roughness: 0.6, emissive: 0xc02010, emissiveIntensity: 0.18 });
  m.onBeforeCompile = (s) => { s.uniforms.cT = SKY.t; s.uniforms.cP = pl; s.uniforms.cR = run; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cT; uniform vec3 cP[3]; attribute float aS; varying float vG, vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vS = aS; float k = ${sway.toFixed(3)} * smoothstep(0.0, 0.04, aS) * (1.0 - smoothstep(0.96, 1.0, aS)), q = aS * ${(len * 0.16).toFixed(2)}; transformed += k * vec3(sin(cT * 0.9 + q), 0.8 * sin(cT * 1.3 + q * 1.4), cos(cT * 0.8 + q * 0.8));
        vG = 0.0; for (int i = 0; i < 3; i++) { vec3 p = cP[i]; float w = abs(aS - p.x) * ${len.toFixed(1)} - p.y; vG += p.z * exp(-w * w * 0.09); transformed.y += p.z * exp(-w * w * 0.12) * cos(w * 1.1) * smoothstep(0.0, 0.03, aS) * (1.0 - smoothstep(0.97, 1.0, aS)); } }`);
    // (the wave carries light with it, so that a tap is seen to go along the cord)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG, vS; uniform float cR;').replace('#include <map_fragment>', 'if (vS < cR) discard;\n#include <map_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.7, 0.20, 0.10) * clamp(vG, 0.0, 1.0);'); }; m.customProgramCacheKey = () => 'cord' + sway + len.toFixed(1);
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.name = name;
  // plucked at the point nearest to (x, z): a wave runs out from there both ways
  o.userData.pluck = (x, z, high = 1.9) => { let d = 1e9, at = 0; for (let i = 0; i <= 160; i++) { const p = curve.getPointAt(i / 160), e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; at = i / 160; } } const v = pl.value[nx.i = (nx.i + 1) % 3]; tween(1.7, t => v.set(at, 30 * t, high * Math.min(1, t * 9) * (1 - t) ** 1.6)); };
  o.userData.run = run; return o;
}
