// The clouds of the sky. Their shapes are real ones, grown in space and lit from several sides by tools/clouds, and kept in four
// pictures; here they get the light of the hour. So the same heap is white at noon, burns at its edge at dusk and is a dark
// thing with a pale rim at night, and its light always comes from where the sun, the moon or the comet stands.
//
//   heaps-a, heaps-b   a strip 120 degrees wide, three times round the sky, from 1 degree under the horizon to 34 over it:
//                      a: how much cloud, light from above, how far away     b: light from the right, from the left, from behind
//   deck-a, deck-b     broken cloud right over us, a square that tiles in the plane of the ground:
//                      a: how thick, light from above, streaks of ice        b: light from +x, from -x, from +z
// To make them again, or other ones: tools/clouds/README.md
import * as THREE from 'three';
import { once } from 'models/core.js';
import { LOOKCFG } from './look.js';

const load = async (n) => { try { return await createImageBitmap(await (await fetch(new URL(`../places/tex/${n}.jpg`, import.meta.url))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { console.warn('no cloud ' + n, e); return null; } };
const P = typeof window === 'undefined' ? [] : await Promise.all(['heaps-a', 'heaps-b', 'deck-a', 'deck-b'].map(load));
// (a phone gets them half as large: that is as fine as its picture of the sky is)
const tex = (i, round) => once('cloudpicture' + i, () => {
  const b = P[i]; let t; if (!b) { t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }
  const k = LOOKCFG.phone ? 0.5 : 1, c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height);
  t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = round ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; return t;
});
const U = { skHA: { value: null }, skHB: { value: null }, skDA: { value: null }, skDB: { value: null } };
export const cloudUniforms = () => { if (!U.skHA.value) { U.skHA.value = tex(0, false); U.skHB.value = tex(1, false); U.skDA.value = tex(2, true); U.skDB.value = tex(3, true); } return U; };

export const CLOUD_GLSL = /* glsl */`
uniform sampler2D skHA, skHB, skDA, skDB;
// how much of a light that comes from s (x to the right, y up, z from behind the cloud) a cloud sends on to us; side: the light from right, left, behind
float skFall(vec3 s, float above, vec3 side) { vec3 w = s * s; float front = 0.22 + 0.78 * max(max(side.x, side.y), above); return w.x * (s.x > 0.0 ? side.x : side.y) + w.y * (s.y > 0.0 ? above : 0.5 * front) + w.z * (s.z > 0.0 ? side.z : front); }
// where in the strip of heaps a direction looks; f: the way it goes over the ground, el: how high, in radians
vec2 skStrip(vec2 f, float el) { return vec2(skAz(vec3(f.x, 0.0, f.y)) * 0.4774648 * skHw + skHo + (skT - 420.0) * 0.00020, (0.5934 - el * skHw) / 0.6109); }
// the heaps along the horizon, laid over c. cum: 1 all of them, towards 0 the near and tall ones go first and only rows far off stay
void skHeaps(vec3 d, float sharp, float cum, vec3 coL, inout vec3 c) {
  float el = asin(clamp(d.y, -1.0, 1.0)); if (el * skHw > 0.590 || el < -0.012) return; float r = length(d.xz); vec2 f = d.xz / max(r, 1e-4), q = skStrip(f, el), gx = dFdx(q), gy = dFdy(q); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);
  vec4 a = textureGrad(skHA, q, gx, gy); float th = mix(0.90, 0.10, smoothstep(0.0, 1.0, cum)), A = smoothstep(0.10, 0.82, a.r) * smoothstep(th - 0.05, th + 0.05, a.b + 0.04) * smoothstep(-0.012, 0.004, el) * mix(1.0, smoothstep(0.004, 0.050, el), smoothstep(0.50, 0.85, a.b)); if (A < 0.004) return; vec3 b = textureGrad(skHB, q, gx, gy).rgb;
  // (a sun that stands right behind them would leave them all grey: its light comes a little from above and from the side)
  vec3 s = vec3(dot(skSunV.xz, vec2(-f.y, f.x)) * 1.35, max(skSunV.y, 0.0) + 0.22, dot(skSunV.xz, f) * 0.80); s = normalize(s); float l = skFall(s, a.g, b), edge = 1.0 - smoothstep(0.35, 0.95, a.r);
  l = smoothstep(0.05, 0.66, l); vec3 k = mix(skSh * (0.66 + 0.52 * a.g), skLit, l);
  float near = max(dot(d, skSunV), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * (0.30 * edge + 0.55 * b.b) * skAmt.w;
  if (skCo.x > 0.01) { vec3 m = normalize(vec3(sin(mod(skCh.x - atan(f.y, f.x) + 3.14159, 6.2832) - 3.14159) * 1.2, skCh.y - 0.6 * el, 0.75)); k += vec3(0.20, 0.36, 0.66) * skCo.x * skFall(m, a.g, b) * exp(-length(vec2(mod(skCh.x - atan(f.y, f.x) + 3.14159, 6.2832) - 3.14159, skCh.y - el)) * 1.6) * 1.1 + coL * 0.12; }
  k = mix(k, skHor, clamp(a.b * 1.02 - 0.12, 0.0, 0.92)); c = mix(c, k, A);
}
// the sheets over us: lay 0 small and high, lay 1 larger and lower. cover 0..1
void skSheet(vec3 d, float up, float cover, float lay, vec3 coL, float open, inout vec3 c) {
  vec2 p = lay < 0.5 ? d.xz / (up + 0.16) * 0.42 + vec2(skT * 0.0022, skT * 0.0009) : d.xz / (up + 0.14) * 0.24 + vec2(skT * 0.0024 + 0.31, skT * 0.0010);
  vec4 a = texture2D(skDA, p); float th = mix(0.86, 0.04, cover), A = smoothstep(th, th + 0.30, a.r) * smoothstep(0.012, 0.10, up); if (A < 0.004) return; vec3 b = texture2D(skDB, p).rgb;
  vec3 s = skSunV; s.y = max(s.y, 0.0); vec3 w = s * s / dot(s, s); float l = w.x * (s.x > 0.0 ? b.r : b.g) + w.z * (s.z > 0.0 ? b.b : max(b.r + b.g - b.b, 0.0)) + w.y * a.g, edge = 1.0 - smoothstep(th, th + 0.5, a.r);
  l = smoothstep(0.08, 0.72, l); vec3 k = mix(skSh * (0.72 + 0.40 * a.g), skLit, l); float near = max(dot(d, skSunV), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * (0.12 + 0.50 * edge) * skAmt.w + coL * (0.05 + 0.30 * a.g + 0.45 * edge);
  k = mix(k, skHor, 0.62 * exp(-up * 9.0)); c = mix(c, k, A * (0.97 - 0.35 * edge) * (1.0 - 0.75 * open));
}
// threads of ice, far above all other cloud
void skIce(vec3 d, float up, float much, inout vec3 c) { vec2 p = d.xz / (up + 0.22) * vec2(0.20) + vec2(skT * 0.0009, 0.0); p = vec2(p.y * 0.34 - p.x * 0.94, -p.y * 0.94 - p.x * 0.34);      // (they run across what we look at, a little aslant)
   float a = texture2D(skDA, p).b; c = mix(c, mix(skLit, c * 1.25, 0.35), clamp(a * much * 0.8, 0.0, 0.6) * smoothstep(0.03, 0.22, up)); }
`;
