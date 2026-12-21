// The meadow's look (beats 128 to 192): the grass as a living field instead of one flat green, and its night.
// Day: broad drifts of tone in the grass (sunlit yellow-green, lush deep green, cool clover), and the wind seen
// crossing it in soft bands of light. Night (from beat 176): moonlight instead of an orange dusk, so the grass goes
// blue-green and the amber lamps carry the warmth; fireflies rise over the field, and gather and flare at each tap.
// world.js calls: meadowGrass(sh, 'vWxz') inside the grass materials, meadowLook(beat, t) every frame,
// firefliesBuild(ctx) in meadowSet, firefliesTap(x, z).
import * as THREE from 'three';

export const MEADOW_U = { t: { value: 0 }, n: { value: 0 } };
// night palette (replaces the orange dusk keys at 177.5 and 189.6)
export const MEADOW_NIGHT = { sun: [0xc4d6ff, 1.7, -10, 14], hs: 0x6a7ed0, hg: 0x121c30, hi: 0.78, bg: 0x121a3c, cloud: [0x3a4468, 0.3], ex: 1.06, bloom: 0.95, aces: 0.3, sat: 1.08, fog: [26, 120] };
// inject after the map: v = name of a varying holding world x, z
export function meadowGrass(sh, v) {
  sh.uniforms.uMT = MEADOW_U.t; sh.uniforms.uMN = MEADOW_U.n;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uMT, uMN;
    float mdH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float mdN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mdH(i), mdH(i + vec2(1, 0)), f.x), mix(mdH(i + vec2(0, 1)), mdH(i + vec2(1, 1)), f.x), f.y); }
    float mdF(vec2 p) { return 0.5 * mdN(p) + 0.3 * mdN(p * 2.1 + 3.0) + 0.2 * mdN(p * 4.3 + 9.0); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
    { vec2 mp = ${v}; float a = mdF(mp * 0.045), b = mdF(mp * 0.13 + 5.0);
      vec3 tone = mix(vec3(0.7, 0.9, 0.7), vec3(1.17, 1.1, 0.76), smoothstep(0.3, 0.7, a));           // lush hollows, sunlit rises
      tone = mix(tone, vec3(0.78, 0.98, 0.9), smoothstep(0.6, 0.78, b) * 0.6);                             // cool drifts of clover
      float w = sin(dot(mp, vec2(0.17, 0.11)) + mdF(mp * 0.06 + uMT * 0.05) * 7.0 - uMT * 1.5);            // the wind crossing the field
      float sheen = smoothstep(0.55, 1.0, w) * (0.5 + 0.5 * mdN(mp * 0.4));
      diffuseColor.rgb *= tone * (1.0 + 0.3 * sheen * (1.0 - 0.6 * uMN));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.98, 1.2), uMN); }`);
}
let FF = null;
// ctx: { root, mids (midline points with beat, x, z), yOf(beat), PX, PZ, r, b0, b1, low }
export function firefliesBuild(ctx) {
  const { root, mids, yOf, PX, PZ, r, low } = ctx, N = low ? 160 : 380, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  if (!mids.length) return null;
  for (let i = 0; i < N; i++) { const m = mids[Math.floor(r() * mids.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.2 + r() * r() * 16;
    pos[i * 3] = m.x + PX * sd * lat + (r() - 0.5) * 3; pos[i * 3 + 1] = yOf(m.beat) + 0.25 + r() * r() * 2.4; pos[i * 3 + 2] = m.z + PZ * sd * lat + (r() - 0.5) * 3;
    seed[i * 3] = r() * 6.28; seed[i * 3 + 1] = 0.5 + r(); seed[i * 3 + 2] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aS; uniform float uT, uK, uPx; uniform vec4 uTap; varying float vA;
      void main() { vec3 p = position; float ph = aS.x, sp = aS.y;
        p.x += sin(uT * 0.5 * sp + ph) * 0.7 + sin(uT * 1.3 + ph * 3.0) * 0.15; p.z += cos(uT * 0.42 * sp + ph * 1.7) * 0.7; p.y += sin(uT * 0.8 * sp + ph * 2.3) * 0.3;
        float ta = uT - uTap.z, d = length(p.xz - uTap.xy), near = exp(-d * d / 40.0) * exp(-ta * 0.9) * step(0.0, ta);   // a tap: those near it lift and flare
        p.y += near * (1.2 + aS.z) * (1.0 - exp(-ta * 3.0));
        float blink = smoothstep(0.1, 0.9, sin(uT * (1.1 + sp) + ph * 5.0) * 0.5 + 0.5);
        vA = uK * (0.25 + 0.75 * blink + 1.5 * near);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (0.27 + 0.16 * aS.z + 0.2 * near) / -mv.z; }`,
    fragmentShader: `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; float a = exp(-d * d * 5.0) + 0.35 * exp(-d * 2.5); if (a < 0.02) discard;
        gl_FragColor = vec4(mix(vec3(0.75, 1.0, 0.35), vec3(1.0, 0.95, 0.6), exp(-d * d * 14.0)) * a * vA, 1.0); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; root.add(pts);
  return FF = { pts, m, b0: ctx.b0, b1: ctx.b1 };
}
export function firefliesTap(x, z) { if (FF && FF.pts.visible) FF.m.uniforms.uTap.value.set(x, z, FF.m.uniforms.uT.value, 0); }
// every frame: time, how far into the night (0..1), the fireflies
export function meadowLook(beat, t, night0, dark, pxH) {
  MEADOW_U.t.value = t; const k = Math.min(1, Math.max(0, (beat - night0) / 1.5)) * (beat < dark + 2 ? 1 : 0); MEADOW_U.n.value = k * k * (3 - 2 * k);
  if (FF) { const on = beat > FF.b0 - 0.5 && beat < FF.b1 + 0.4; FF.pts.visible = on;
    if (on) { const u = FF.m.uniforms; u.uT.value = t; u.uPx.value = pxH; u.uK.value = Math.min(1, Math.max(0, (beat - FF.b0 + 0.5) / 2.5)) * Math.min(1, Math.max(0, (FF.b1 + 0.4 - beat) / 0.5)); } }
}
