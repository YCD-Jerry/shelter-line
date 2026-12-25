// A road on which rain still lies: whatever stands on it hangs in it upside down, drawn out long as on tar by night, sharp where the
// water is deeper. How wet it is may change while one looks (what fell at night dries in the morning): it is one number, not another material.
//
//   const wet = held({ value: 1 }); put(damp(lay(ROAD, { ... }), wet)); reflects(W, [what is seen in it], b0, b1)      (engine/mirror.js)
//   inTheWet(W, [what is seen in it], b0, b1)      the same, but only from when the place itself has begun to come in (else what hangs in the wet of two places
//                                                  that follow each other is drawn at once, though one of them is not to be seen yet)
import { skyUniforms, SKY_GLSL } from '../engine/skies.js';
import { MIRROR, MIRROR_GLSL, reflects } from '../engine/mirror.js';

export function inTheWet(W, list, b0, b1) { const now = [], away = () => list.some((o) => (o.userData.clip || []).some((p) => p.constant < -1e8)); reflects(W, now, b0, b1); W.each(() => { now.length = 0; if (!away()) now.push(...list); }); }

export function damp(m, wet) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { old.call(this, s, r); Object.assign(s.uniforms, skyUniforms(), MIRROR, { dpW: wet });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dpW;\n' + SKY_GLSL + MIRROR_GLSL).replace('#include <opaque_fragment>', `if (dpW > 0.004) {
      vec2 p = vGp.xz; vec3 v = normalize(vGp - cameraPosition); float n = texture2D(skN, p * 0.017).r * 0.6 + texture2D(skN, p * 0.061 + 0.3).r * 0.4, film = smoothstep(0.34, 0.50, n), pool = smoothstep(0.525, 0.56, n), coarse = mix(1.0, 0.12, pool);
      vec2 g = vec2(texture2D(skN, p * 0.83).r, texture2D(skN, p * 0.83 + 0.37).r) - 0.5; vec2 h = (vec2(texture2D(skN, p * 0.09).r, texture2D(skN, p * 0.09 + 0.37).r) - 0.5) * 0.08 + g * 0.015; vec3 N = normalize(vec3(h.x * coarse, 1.0, h.y * coarse)), w = reflect(v, N);      // (the sky moves in it in long soft waves: with the grain of the tar a red cloud lay there in crumbs, like leaves)
      w.y = abs(w.y) + 0.05 * coarse;
      vec4 q = mrM * vec4(vGp, 1.0), s = vec4(0.0); vec2 uv = q.xy / q.w + vec2(g.x * 0.010 * coarse, 0.0); float all_ = 0.0;
      if (mrK > 0.5) { for (int i = -4; i < 5; i++) { float k = float(i) + g.y * 1.6, a = exp(-k * k * 0.09); s += texture2D(mrT, uv + vec2(0.0, k * 0.017 * coarse)) * a; all_ += a; } s /= all_; }
      vec3 seen = s.rgb; float k = (0.05 + 0.95 * pow(clamp(1.0 + dot(v, N), 0.0, 1.0), 3.0)) * mix(0.42 + 0.30 * film, 1.0, pool) * dpW; if (s.a < 0.995 && k > 0.003) seen += skyCol(normalize(w), 0.0) * (1.0 - clamp(s.a, 0.0, 1.0));
      outgoingLight = outgoingLight * mix(1.0, mix(0.70, 0.50, pool), dpW) * (1.0 - k) + seen * k; }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => key + ' damp'; return m;
}
