// Detail for the aurora snowfield (beats 116 to 128). Diamond dust: ice crystals hanging in the cold air that catch
// the aurora's colours and flash as they turn; glints of the same light on the snow itself; a tap sets those near it
// flashing together. And a few shooting stars cross the sky while the camera looks up at it.
// world.js calls: auroraDustBuild(ctx), auroraMeteors(group, r), auroraDetail(beat, t, k, pxH), auroraDustTap(x, z).
import * as THREE from 'three';
import { known } from './rewind.js';

let D = null, MET = null;
// ctx: { root, mids, yOf(beat), PX, PZ, r, low }
export function auroraDustBuild(ctx) {
  const { root, mids, yOf, PX, PZ, r, low } = ctx; if (!mids.length) return null;
  const NA = low ? 220 : 520, NG = low ? 260 : 640, N = NA + NG, pos = new Float32Array(N * 3), sd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const m = mids[Math.floor(r() * mids.length)], s = r() < 0.5 ? 1 : -1, air = i < NA, lat = air ? r() * 15 : 0.8 + r() * 17;
    pos[i * 3] = m.x + PX * s * lat + (r() - 0.5) * 6; pos[i * 3 + 1] = yOf(m.beat) + (air ? 0.4 + r() * r() * 4.5 : 0.05); pos[i * 3 + 2] = m.z + PZ * s * lat + (r() - 0.5) * 6;
    sd[i * 4] = r() * 6.28; sd[i * 4 + 1] = 0.5 + r(); sd[i * 4 + 2] = r(); sd[i * 4 + 3] = air ? 1 : 0; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sd, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uPx: { value: 1 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: `attribute vec4 aS; uniform float uT, uK, uPx; uniform vec4 uTap; varying float vA; varying vec3 vC;
      void main() { vec3 p = position; float ph = aS.x, sp = aS.y, air = aS.w;
        p.x += air * (sin(uT * 0.21 * sp + ph) * 0.9 + uT * 0.0); p.z += air * cos(uT * 0.17 * sp + ph * 1.7) * 0.9; p.y += air * (sin(uT * 0.3 * sp + ph * 2.3) * 0.35);
        float ta = uT - uTap.z, d = length(p.xz - uTap.xy), near = exp(-d * d / 60.0) * exp(-ta * 1.3) * step(0.0, ta);
        float tw = pow(max(0.0, sin(uT * (0.9 + 1.6 * sp) + ph * 9.0 + dot(p.xz, vec2(1.3, 0.7)))), mix(10.0, 5.0, air));    // a turning facet: mostly dark, a quick flash
        vA = uK * (tw * (0.75 + 0.5 * aS.z) + air * 0.14 + near * 1.6 * (0.4 + 0.6 * tw + 0.4 * aS.z));
        float h = fract(aS.z * 3.7 + uT * 0.03 + p.x * 0.01);
        vC = h < 0.45 ? mix(vec3(0.45, 1.0, 0.7), vec3(0.4, 0.95, 1.0), h / 0.45) : h < 0.8 ? mix(vec3(0.4, 0.95, 1.0), vec3(0.75, 0.6, 1.0), (h - 0.45) / 0.35) : mix(vec3(0.75, 0.6, 1.0), vec3(1.0, 0.7, 0.9), (h - 0.8) / 0.2);
        vC = mix(vC, vec3(1.0), 0.35);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * (0.16 + 0.14 * aS.z + 0.14 * near) / -mv.z, uPx * 0.018); }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main() { vec2 c = (gl_PointCoord - 0.5) * 2.0; float d = length(c);
        float a = exp(-d * d * 9.0) + 0.55 * exp(-abs(c.x) * 26.0) * exp(-abs(c.y) * 3.2) + 0.55 * exp(-abs(c.y) * 26.0) * exp(-abs(c.x) * 3.2);   // a small four-point glint
        a *= vA; if (a < 0.015) discard; gl_FragColor = vec4(vC * a, 1.0); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 4; root.add(pts);
  return D = { pts, m };
}
export function auroraDustTap(x, z) { if (D && D.pts.visible) D.m.uniforms.uTap.value.set(x, z, D.m.uniforms.uT.value, 0); }
// shooting stars: thin streaks high ahead, in the group that keeps the aurora round the camera (local z ahead, x across)
export function auroraMeteors(group, r) {
  const g = new THREE.PlaneGeometry(1, 1), list = [];
  const SP = [[122.3, -50, 120, 170, 1], [123.55, 46, 150, 210, -1], [124.4, -14, 170, 230, 1], [125.15, 70, 110, 180, -1], [124.9, -80, 140, 240, 1]];
  for (const [b, x, y, z, dir] of SP) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uP: { value: 0 } },
      vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uK, uP; varying vec2 vU; void main() { float head = uP * 1.25, x = vU.x, tail = smoothstep(head - 0.38, head, x) * step(x, head);
          float w = exp(-(vU.y - 0.5) * (vU.y - 0.5) * 4.0 * mix(60.0, 9.0, tail * tail)), a = tail * tail * w * uK * sin(min(1.0, uP) * 3.1416);
          if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.6, 1.0, 0.85), vec3(1.0), tail * tail) * a, 1.0); }` });
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(80 + r() * 30, 3.4, 1); o.lookAt(0, 0, 0); o.rotateZ(dir > 0 ? -0.5 - r() * 0.3 : Math.PI + 0.5 + r() * 0.3);
    o.frustumCulled = false; o.visible = false; o.renderOrder = 3; group.add(o); list.push({ o, m, b }); }
  return MET = list;
}
// every frame. k: how much of the aurora night is there (0..1)
export function auroraDetail(beat, t, k, pxH, b0, b1) {
  if (D) { const on = k > 0.002 && beat > b0 - 1 && beat < b1 + 1; D.pts.visible = on; if (on) { const u = D.m.uniforms; u.uT.value = t; u.uK.value = k; u.uPx.value = pxH; } }
  if (MET) for (const q of MET) { const p = (beat - q.b) / 0.75, on = p > 0 && p < 1 && k > 0.002; q.o.visible = on; if (on) { q.m.uniforms.uP.value = p; q.m.uniforms.uK.value = k; } }
}
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [D, MET]);
