// A road on which rain still lies: whatever stands on it hangs in it upside down, drawn out long as on tar by night, sharp where the
// water is deeper. How wet it is may change while one looks (what fell at night dries in the morning): it is one number, not another material.
//
//   const wet = held({ value: 1 }); put(damp(lay(ROAD, { ... }), wet)); reflects(W, [what is seen in it], b0, b1)      (engine/mirror.js)
//   inTheWet(W, [what is seen in it], b0, b1)      the same, but only from when the place itself has begun to come in (else what hangs in the wet of two places
//                                                  that follow each other is drawn at once, though one of them is not to be seen yet); { y: how high the road lies, wet: nothing is drawn once it is dry }
//   damp(material, wet, { mirror: false })         wet ground on another height than the one that has the mirror: it shows the sky only
//   damp(material, wet, { dry: 1 })                the shower is over and the sun has dried the road: only the puddles are left, with a dark rim of damp round each. A { value } where one sees it dry
//   damp(material, wet, { dry: 1, rim: 0.3, clear: 0.4 })      rim: how broad that rim is (1); clear: how much of the sky the puddles hold for one who looks down on them (0.05, as water does; more
//                                                  as a painter would have it: blue holes in a pale square)
//   damp(material, wet, { size: 0.5, where: 'GLSL' })     size: how big the puddles are (1: some twenty metres); where: 0..1 at p (metres, x and z), how much rain fell there: under a roof none
//   damp(material, wet, { shine: 3 })              what stands in it is that much brighter than it is: for windows far off at night, whose light a camera would have to wait for; { more: 0.03 }: that much more of the ground lies under water; { sky: 0.7 }: the sky in it is that much darker; { deep: 0.8 }: how much of the ground's own light is left under the water
//                                                  (and where hardly any of the sky would be seen in it, it is not worked out: the sky is dear, and by night a road fills half the picture)
//   damp(material, wet, { slush: true })           slush or earth lies on the wet in rags: nothing is mirrored where the ground's own paint sets rough over 0.95 (a paint that never
//                                                  touches rough stays at 1.0: say it only for a ground that sets it)
//   const st = new Strokes(W, n, y), f = st.next(); f(x, y, z, width, colour, power)      what a lamp draws on such a road by night: a long stroke toward whoever looks. y (of the first): how
//                                                  high the road lies. Hundreds of them are one draw; call f again whenever the lamp moves
import * as THREE from 'three';
import { skyUniforms, SKY_GLSL } from '../engine/skies.js';
import { MIRROR, MIRROR_GLSL, reflects } from '../engine/mirror.js';
import { LOOKCFG } from '../engine/look.js';

// a country road after a shower, by night: water stands in its hollows, and the sky with its comet lies in it
export const DEW = { size: 0.32, clear: 0.38, more: 0.01, dry: 0.7, sky: 1.05, deep: 0.8 };

const smoothstep = (x) => { const t = Math.min(1, Math.max(0, x / 0.4)); return t * t * (3 - 2 * t); };
export function inTheWet(W, list, b0, b1, { y = 0, wet = null } = {}) { const now = [], away = () => list.some((o) => (o.userData.clip || []).some((p) => p.constant < -1e8)); reflects(W, now, b0, b1, y); W.each(() => { now.length = 0; if ((!wet || wet.value > 0.01) && !away()) now.push(...list); }); }

export function damp(m, wet, { mirror = true, dry = 0, slush = false, rim = 1, clear = 0.05, size = 1, where = '1.0', shine = 1, more = 0, sky = 1, deep = null } = {}) {
  const runs = typeof dry === 'object', D = runs ? 'dpD' : dry.toFixed(2), LOW = (0.50 - 0.16 * rim).toFixed(3), C = clear.toFixed(3), G = (1 / size).toFixed(3), DEEP = (deep ?? 0.50 - 0.16 * smoothstep(clear - 0.05)).toFixed(3);
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { old.call(this, s, r); Object.assign(s.uniforms, skyUniforms(), MIRROR, { dpW: wet }, runs ? { dpD: dry } : {});
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float dpW${runs ? ', dpD' : ''};\n${deep !== null && LOOKCFG.phone ? '#define SK_NO_FLEECE\n' : ''}` + SKY_GLSL + MIRROR_GLSL).replace('#include <opaque_fragment>', `{ vec2 p = vGp.xz; float fell = dpW * (${where}); if (fell > 0.004) {
      vec3 v = normalize(vGp - cameraPosition); float n = texture2D(skN, p * ${G} * 0.017).r * 0.6 + texture2D(skN, p * ${G} * 0.061 + 0.3).r * 0.4, film = smoothstep(${LOW}, 0.50, n), pool = smoothstep(${(0.525 - more).toFixed(3)}, ${(0.56 - more).toFixed(3)}, n), coarse = mix(1.0, 0.12, pool);
      ${deep === null ? '' : `float k0 = mix(mix(0.05, ${C}, pool), 1.0, pow(clamp(1.0 + v.y, 0.0, 1.0), 3.0)) * mix((0.42 + 0.30 * film) * (1.0 - ${D}), 1.0, pool) * fell; if (k0 < 0.03) outgoingLight *= mix(1.0, mix(mix(0.70, 1.0 - 0.24 * film, ${D}), ${DEEP}, pool), fell); else`} {
      vec2 g = vec2(texture2D(skN, p * 0.83).r, texture2D(skN, p * 0.83 + 0.37).r) - 0.5; vec2 h = (vec2(texture2D(skN, p * 0.09).r, texture2D(skN, p * 0.09 + 0.37).r) - 0.5) * 0.08 + g * 0.015; vec3 N = normalize(vec3(h.x * coarse, 1.0, h.y * coarse)), w = reflect(v, N);      // (the sky moves in it in long soft waves: with the grain of the tar a red cloud lay there in crumbs, like leaves)
      w.y = abs(w.y) + 0.05 * coarse;
      vec4 q = mrM * vec4(vGp, 1.0), s = vec4(0.0); vec2 uv = q.xy / q.w + vec2(g.x * 0.010 * coarse, 0.0); float all_ = 0.0;
      if (${mirror ? 'mrK > 0.5' : 'false'}) { for (int i = -4; i < 5; i++) { float k = float(i) + g.y * 1.6, a = exp(-k * k * 0.09); s += texture2D(mrT, uv + vec2(0.0, k * 0.017 * coarse)) * a; all_ += a; } s /= all_; }
      vec3 seen = s.rgb${shine === 1 ? '' : ' * ' + shine.toFixed(2)}; float k = ${deep === null ? '' : 'smoothstep(0.03, 0.09, k0) * '}mix(mix(0.05, ${C}, pool), 1.0, pow(clamp(1.0 + dot(v, N), 0.0, 1.0), 3.0)) * mix((0.42 + 0.30 * film) * (1.0 - ${D}), 1.0, pool) * fell${slush ? ' * (1.0 - 0.9 * smoothstep(0.93, 0.97, roughnessFactor))' : ''}; if (s.a < 0.995 && k > 0.003) seen += skyCol(normalize(w), 0.0) * (1.0 - clamp(s.a, 0.0, 1.0))${sky === 1 ? '' : ' * ' + sky.toFixed(2)};
      outgoingLight = outgoingLight * mix(1.0, mix(mix(0.70, 1.0 - 0.24 * film, ${D}), ${DEEP}, pool), fell) * (1.0 - k) + seen * k; } } }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => key + ' damp' + [mirror, D, slush, LOW, C, G, where, shine, more, sky, deep]; return m;
}

export class Strokes {
  constructor(W, n, y) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.n = 0; this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.P); g.setAttribute('iC', this.C); g.instanceCount = n;
    // the lamp's picture hangs as deep under the road as the lamp stands over it; seen from the eye it is drawn out up and down by the grain of the tar, hardly to the sides
    const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { y0: { value: y + 0.05 } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      uniform float y0; attribute vec4 iP; attribute vec3 iC; varying vec3 vQ, vC; varying vec2 vW;
      void main() { vC = iC; vec2 d = iP.xz - cameraPosition.xz; float D = max(length(d), 0.1), H = max(cameraPosition.y - y0, 0.2), th = atan(H + max(iP.y - y0, 0.0), D), r0 = H / tan(th + 0.16), r1 = min(H / tan(max(th - 0.10, 0.012)), D * 0.985), r = mix(r0, max(r1, r0), position.y); d /= D;
      vec2 p = cameraPosition.xz + d * r + vec2(-d.y, d.x) * position.x * iP.w * r / D; vQ = vec3(position.x, r, th); vW = p; vec4 mvPosition = viewMatrix * vec4(p.x, y0, p.y, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      uniform float y0; varying vec3 vQ, vC; varying vec2 vW;
      float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() {
      #include <clipping_planes_fragment>
      float a = (atan(max(cameraPosition.y - y0, 0.2), max(vQ.y, 0.01)) - vQ.z) / (vQ.z < 0.0 ? 1.0 : 0.055), k = exp(-a * a * (a > 0.0 ? 0.32 : 0.9)) * exp(-vQ.x * vQ.x * 3.4) * (1.0 - smoothstep(0.8, 1.0, abs(vQ.x))); k *= 0.42 + 1.1 * n2(vW * 0.9) * n2(vW * 2.7 + 7.0) + 0.35 * n2(vW * 0.23);
      gl_FragColor = vec4(vC * k, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'lights on the wet road'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; W.add(this.mesh); }
  next() { const i = this.n++, c = new THREE.Color(); return (x, y, z, width, colour, power = 1) => { c.set(colour).multiplyScalar(power); this.P.setXYZW(i, x, y, z, width); this.C.setXYZ(i, c.r, c.g, c.b); this.P.needsUpdate = this.C.needsUpdate = true; }; }
}
