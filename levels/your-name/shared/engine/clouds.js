// The clouds of the sky. Their shapes are real ones, grown in space and lit from several sides by tools/clouds, and kept in a
// few pictures; here they get the light of the hour. So the same heap is white at noon, burns at its edge at dusk and is a dark
// thing with a pale rim at night, and its light always comes from where the sun, the moon or the comet stands.
//
//   heaps-a, heaps-b   the heaps that stand along the horizon, three strips one under the other, each 120 degrees wide and so
//                      three times round the sky: the great ones, those of the middle distance, the rows far off
//                      a: how much cloud, light from above, its turn to come    b: light from the right, from the left, from behind
//   over-a, over-b     the broken layer over us, as wide, from 3 degrees to 63
//                      a, b: as above
//   ice                threads of ice far above all that, a square that tiles in the plane of the ground
//   fleece             little clouds in rows, the scales of a fish: r how much cloud, g the light of a low sun, b how thick it is all round
//                      (only for a part that asks for it: await fleece() at the top of its places.js)
// To make them again, or other ones: tools/clouds/README.md
import * as THREE from 'three';
import { once } from 'models/core.js';
import { LOOKCFG } from './look.js';

export const load = async (n) => { try { return await createImageBitmap(await (await fetch(new URL(`../places/tex/${n}.jpg`, import.meta.url))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { console.warn('no cloud ' + n, e); return null; } };
const P = typeof window === 'undefined' ? [] : await Promise.all(['heaps-a', 'heaps-b', 'over-a', 'over-b', 'ice'].map(load));
// (a phone gets them half as large: that is as fine as its picture of the sky is. Mostly they come so already, places/tex/half: those are not halved again)
export const picture = (b, key, { tall = false, one = false } = {}) => once('cloudpicture ' + key, () => {      // (tall: it goes on up and down too; one: grey)
  let t; if (!b) { t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }
  const k = LOOKCFG.phone && b.width > (b.width === b.height ? 512 : 1024) ? 0.5 : 1, c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height);
  t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = tall ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (one) t.format = THREE.RedFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.userData.whole = true; return t;      // (whole: smaller.js is not to halve it once more)
});
const tex = (i) => picture(P[i], i, { tall: i === 4, one: i === 4 });
const U = { skHA: { value: null }, skHB: { value: null }, skOA: { value: null }, skOB: { value: null }, skIc: { value: null } }, FL = { skFt: { value: null } };
export const cloudUniforms = () => { if (!U.skHA.value) Object.values(U).forEach((u, i) => { u.value = tex(i); }); FL.skFt.value ||= picture(null, 'no fleece'); return { ...U, ...FL }; };
export const fleece = async () => { if (typeof window !== 'undefined') { const b = await load('fleece'); if (b) FL.skFt.value = picture(b, 'fleece', { tall: true }); } };

export const CLOUD_GLSL = /* glsl */`
uniform sampler2D skHA, skHB, skOA, skOB, skIc, skFt;
// a look at a picture of clouds: gx, gy how wide and how high a piece of it one dot shows. The graphics card can take in a long narrow piece by itself, but that is dear; in a mirror,
// where the waves draw everything out anyway, one plain look does, or two, one above the other
vec4 skLook(sampler2D t, vec2 q, vec2 gx, vec2 gy) {
  if (!skMi) return textureGrad(t, q, gx, gy); vec2 n = vec2(textureSize(t, 0)); float a = length(gx * n), b = length(gy * n), m = max(a, b), s = min(a, b); if (m < 1.6 * s || m < 1.6) return textureLod(t, q, log2(max(m, 1.0)));
  vec2 g = (b > a ? gy : gx) * 0.25; float l = log2(max(max(s, 0.5 * m), 1.0)); return 0.5 * (textureLod(t, q + g, l) + textureLod(t, q - g, l));
}
// how much of a light that comes from s (x to the right, y up, z from behind the cloud) a cloud sends on to us; side: the light from right, left, behind
float skFall(vec3 s, float above, vec3 side) { vec3 w = s * s; float front = 0.22 + 0.78 * max(max(side.x, side.y), above); return w.x * (s.x > 0.0 ? side.x : side.y) + w.y * (s.y > 0.0 ? above : 0.5 * front) + w.z * (s.z > 0.0 ? side.z : front); }
// by night a cloud shows only by the little light that goes through it: soft at its edges, and without the small lumps that a sun draws (else it hangs there like a rock)
float skNight() { return 1.0 - smoothstep(0.17, 0.36, dot(skLit, vec3(0.30, 0.59, 0.11))); }
// a comet as a lamp: its tail is a bow, and a cloud gets its light from the part that is nearest. xy: which way it lies (right, up), z: how far, w: how strong it is there; low: 1 under the bow, where its light is violet
vec4 skLamp(vec3 d, out float low) {
  if (skLs) { low = skLo; return skLw; } float ca = skCs.x, sa = skCs.y, ce = skCs.z, se = skCs.w, h = max(dot(d, vec3(ca * ce, se, sa * ce)), 0.15), z = max(length(skCd), 0.05); vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (h * z), u = skCd / z, v = vec2(-u.y, u.x) * sign(u.x);
  float s = dot(q, u), L = max(skCo.w, 0.01), p = clamp(s, 0.0, L), e = dot(q, v) + 0.30 * p * p / (1.0 + 0.5 * p); vec2 o = u * (s - p) + v * e; float l = length(o); low = smoothstep(0.02, 0.30, -e) * smoothstep(0.10, 0.45, p / L); skLw = vec4(-o / max(l, 1e-4), l * z, 1.0 - 0.55 * p / L); skLo = low; skLs = true; return skLw;
}
// from shade to light: light that has gone a long way through cloud is redder than where it went in, so between the blue of the shade and a warm light lies rose, not grey
vec3 skTone(vec3 sh, vec3 lit, float l) { return mix(sh, lit, l) + clamp((1.0 - lit.b / max(lit.r, 0.05)) * 1.4 - 0.25, 0.0, 1.0) * lit.r * l * (1.0 - l) * vec3(0.15, -0.08, 0.20); }
// One strip of heaps, laid over c. at: where it lies in the picture (its first and its last row, 0..1); band: how high it reaches and how
// low; th: whose turn it is by now; air: how much of the horizon's colour lies over it at its foot, and further up; foot: between which heights it melts into the haze, and how
// far up from its own underside it hangs in shreds (a foot that ends in one straight line looks cut out of paper)
void skHeap(vec3 d, vec2 f, float el, float drift, vec2 at, vec2 band, float th, vec2 air, vec3 foot, vec3 coL, inout vec3 c) {
  float e = el * skHw; if (e > band.x || el < -0.012) return; vec2 q = vec2(skW.x * skHw + skHo + (skTw - 100.0) * drift, mix(at.x, at.y, (band.x - e) / (band.x - band.y))); float w = smoothstep(th - 0.008, th + 0.012, textureLod(skHA, q, 2.5).b); if (w <= 0.0) return; vec2 gx = vec2(skSoft.x * 0.477 * skHw / skW.z, 0.0), gy = vec2(0.0, skSoft.y * skHw * (at.y - at.x) / (band.x - band.y));
  if (textureLod(skHA, q, 2.0).r < 0.008) return; vec4 a = skLook(skHA, q, gx, gy); // (a heap that is only half there is a smaller one: it has melted from its edges, one does not look through it)
  float A = smoothstep(0.65 - 0.55 * w, 1.02 - 0.20 * w, a.r) * smoothstep(0.0, 0.25, w) * smoothstep(-0.012, 0.004, el); if (A < 0.004) return;
  float un = textureLod(skHA, q + vec2(0.0, foot.z), 3.0).r, lo = foot.y - foot.x; if (un < 0.88 || e < foot.y + 0.45 * lo) { vec2 p = vec2(q.x * 6.0, -e * 6.3); float n = textureLod(skN, p, 0.0).r * 0.6 + textureLod(skT2, p * (5.0 / 3.0), 1.0).g * 0.4 - 0.5; A *= smoothstep(0.06, 0.80, un + n * 1.1 * (1.0 - un)) * smoothstep(foot.x, foot.y, e + n * 0.9 * lo); if (A < 0.004) return; }
  vec3 b = skLook(skHB, q, gx, gy).rgb;
  // (a sun that stands right behind them would leave them all grey: its light comes a little from above and from the side)
  vec3 s = normalize(vec3(dot(skSunV.xz, vec2(-f.y, f.x)) * 1.35, max(skSunV.y, 0.0) + 0.22, dot(skSunV.xz, f) * 0.80)); float l0 = skFall(s, a.g, b), nt = skNight(), og = 0.0; vec3 ob = vec3(0.0); if (nt > 0.0 || skCo.x > 0.01) { og = textureLod(skHA, q, 4.5).g; ob = textureLod(skHB, q, 4.5).rgb; } float l = smoothstep(0.05, 0.66, mix(l0, skFall(s, og, ob), 0.5 * nt)), edge = 1.0 - smoothstep(0.35, 0.95, a.r); vec3 k = skTone(skSh * (0.66 + 0.52 * a.g), skLit, l);
  float near = max(dot(d, skSunV), 0.0); near *= near; near *= near; near *= near; float hem = 0.30 * edge + 0.55 * b.b; if (skBh > 0.001) { float n = near * near; n *= n; n *= n; hem = mix(hem, hem * (0.30 + 1.5 * n) + 1.6 * edge * edge * n * n, skBh); } k += skSunC * near * hem * skAmt.w;      // (a moon behind them: the edges close to it burn, the others only show)
  if (skCo.x > 0.01) { float low; vec4 w = skLamp(d, low); vec3 m = normalize(vec3(w.xy * min(w.z * 4.0, 1.0) * 1.5, 0.55)); float l2 = skFall(m, a.g, b), lc = skFall(m, og, ob), rim = 1.0 - smoothstep(0.35, 0.95, textureLod(skHA, q, 3.0).r); l2 = mix(max(l2, 0.70 * lc), lc, 0.25); k += mix(vec3(0.10, 0.30, 0.72), vec3(0.28, 0.20, 0.66), low) * skCo.x * w.w * exp(-w.z * 2.0) * (0.30 * edge + 1.5 * l2 * l2 + 0.8 * rim * l2) + coL * 0.12; }
  k = mix(k, skHor, mix(air.y, air.x, exp(-max(e, 0.0) * 16.0))); c = mix(c, k, A);
}
// all of them. cum 0: none; a little: only the rows far off; the great heaps come last
void skHeaps(vec3 d, float cum, vec3 coL, inout vec3 c) {
  float el = skW.y; if (el * skHw > 0.594 || el < -0.012) return; vec2 f = d.xz / skW.z;
  skHeap(d, f, el, 0.00004, vec2(0.87667, 1.00000), vec2(0.10472, -0.01745), 0.85 - 10.0 * cum, vec2(0.90, 0.62), vec3(-0.02, -0.01, 0.007), coL, c);
  skHeap(d, f, el, 0.00010, vec2(0.62282, 0.86845), vec2(0.22689, -0.01745), 1.04 - cum, vec2(0.66, 0.30), vec3(0.004, 0.040, 0.012), coL, c);
  skHeap(d, f, el, 0.00016, vec2(0.00000, 0.61459), vec2(0.59341, -0.01745), 1.04 - cum, vec2(0.58, 0.10), vec3(0.030, 0.105, 0.022), coL, c);
}
// the broken layer over us. cover: 0 none of it, 1 all, in ten steps: at each step some clouds come, and each of them whole (between two steps they
// melt in from their thick parts; o: the same picture, coarse). Light that goes into a cloud spreads in it: so no hollow is much darker than what
// lies round it (lc), or it would look like a hole, and the feet are a little darker than the heads from whatever side the sun shines. open: 1 where a comet shines through; tail: the light of its tail
void skOver(vec3 d, float cover, vec3 coL, float open, vec3 tail, inout vec3 c) {
  float el = skW.y; if (el < 0.0524 || el > 1.0990) return; vec2 f = d.xz / skW.z, q = vec2(skW.x + skOo + (skTw - 100.0) * 0.00030, (1.0995574 - el) * 0.9549297), gx = vec2(skSoft.x * 0.477 / skW.z, 0.0), gy = vec2(0.0, skSoft.y * 0.955); float g = clamp((floor(textureLod(skOA, q, 1.5).b * 10.0) * 0.1 - 0.95 + cover) * 14.0 + 0.5, 0.0, 1.0); if (g <= 0.0) return;      // (whose turn it is, in tenths: the picture holds it with a grain in it, and a cloud that comes would come as a swarm of specks)
  vec4 o = textureLod(skOA, q, 3.5), a = skLook(skOA, q, gx, gy); vec3 b = skLook(skOB, q, gx, gy).rgb; float A = a.r * mix(smoothstep(1.0 - 0.95 * g, 1.3 - 0.95 * g, o.r), 1.0, g) * smoothstep(0.056, 0.130, el) * (1.0 - smoothstep(0.90, 1.08, el)); vec4 oa = textureLod(skOA, q, 5.0); float nt = skNight(); A *= mix(1.0, smoothstep(0.42, 1.0, 0.5 * o.r + 0.5 * oa.r), nt); if (A < 0.004) return;
  vec3 s = normalize(vec3(dot(skSunV.xz, vec2(-f.y, f.x)), max(skSunV.y, 0.0) + 0.02, dot(skSunV.xz, f))), ob = textureLod(skOB, q, 5.0).rgb; float l = skFall(s, a.g, b), lc = skFall(s, oa.g, ob); l = mix(max(l, 0.62 * lc), lc, 0.15 + 0.35 * nt); l = smoothstep(0.08, 0.92, mix(l, max(l * (0.40 + 0.60 * smoothstep(0.14, 0.55, a.g)), a.g), smoothstep(0.02, 0.24, skSunV.y))); l *= mix(0.58, 1.0, smoothstep(0.16, 0.60, mix(a.g, o.g, 0.5))); l *= 1.0 - 0.70 * smoothstep(0.55, 0.85, cover) * (1.0 - smoothstep(0.18, 0.66, a.g)); float edge = 1.0 - smoothstep(0.20, 0.95, a.r * g);      // (a sun that has risen lights their tops, and their feet lie in shade)
  vec3 k = skTone(skSh * (0.72 + 0.50 * a.g), skLit, l);
  float near = max(dot(d, skSunV), 0.0); near *= near; near *= near; near *= near; k += skSunC * near * (0.10 + 0.50 * edge) * skAmt.w;
  if (skCo.x > 0.01) { float low; vec4 w = skLamp(d, low); k += mix(coL, coL.b * vec3(0.60, 0.30, 0.86), low) * (0.06 + 0.40 * edge); vec3 m = normalize(vec3(w.xy * min(w.z * 4.0, 1.0) * 1.5, 0.55)); float l2 = mix(skFall(m, a.g, b), skFall(m, oa.g, ob), 0.5 * nt), th = smoothstep(0.08, 0.70, o.r) * g * (1.0 - A) * (1.0 - nt); vec3 kl = mix(vec3(0.10, 0.30, 0.72), vec3(0.28, 0.20, 0.66), low) * skCo.x * w.w * exp(-w.z * 2.6); k += kl * (0.30 * edge + 1.5 * l2 * l2); c += kl * th * 0.30 * smoothstep(0.056, 0.130, el); }
  k = mix(k, skHor, 0.80 * exp(-d.y * 9.0));
  // a tail that shines behind them comes through (tail: its light there): a little where they are thick, most of it at their edges
  float shine = smoothstep(0.08, 0.42, max(tail.r, max(tail.g, tail.b))); k = k * (1.0 - 0.55 * shine) + c * shine * (0.24 + 0.56 * edge); c = mix(c, k, A * (1.0 - 0.75 * open));
}
// little clouds in rows, higher than the broken layer: the scales of a fish, the sky of autumn. skFl: how much of the sky they fill (0..1), which way
// their light comes from (radians from +x to +z; the rows lie across it), and what part of the field stands over us. They thin out towards the edge of
// their field, each one growing smaller. A sun that has gone down still shines on them from below; one that stands high leaves them white with grey feet
void skFleece(vec3 d, float up, vec3 coL, vec2 clear, inout vec3 c) {
  float ca = cos(skFl.y), sa = sin(skFl.y), r = max(length(d.xz), 1e-4), z = 1.0 / (up + 0.12); vec2 f = vec2(d.x * ca + d.z * sa, d.z * ca - d.x * sa) / r, q = f * r * z, at = q * 0.62 + skFl.zw + vec2(skTw * 0.0005, 0.0);
  float m = 0.72 * texture2D(skN, q * 0.205 + skFl.wz * 0.37 + 0.13).r + 0.28 * texture2D(skN, q * 0.52 + skFl.zw * 0.61).r, th = 0.88 - 0.64 * smoothstep(0.66 - 0.42 * skFl.x, 0.90 - 0.42 * skFl.x, m + clear.x); if (th > 0.87) return;
  vec3 o = skLook(skFt, at, vec2(-f.y, f.x) * 0.62 * skSoft.x * r * z, f * 0.62 * skSoft.y * (1.0 + 0.12 * up) * z * z).rgb; float A = smoothstep(th - 0.06, th + 0.34, o.r) * smoothstep(0.03, 0.16, up) * clear.y; if (A < 0.004) return;
  float body = smoothstep(th, th + 0.55, o.r), to = dot(d, skSunV), l = smoothstep(0.10, 0.80, o.g) * (0.42 + 0.58 * smoothstep(-0.2, 0.9, to)), day = smoothstep(0.15, 0.45, skSunV.y); l = mix(l, clamp(0.66 + 0.62 * smoothstep(0.1, 0.7, o.g) - 0.46 * o.b * body, 0.0, 1.1), day);
  vec3 k = skTone(skSh, skFc * mix(mix(vec3(0.70, 0.60, 1.05), vec3(1.0), smoothstep(0.35, 0.95, to)), vec3(1.0), day), l);      // (far from a low sun its last light is rose and violet)
  float near = max(to, 0.0); near *= near; near *= near; near *= near; if (skBh > 0.001) { float n = near * near; k *= mix(1.0, 0.42 + 0.30 * near + 0.70 * n * n, skBh); }      // (a moon lights those round it, further off they are only darker spots before the stars)
  k += skSunC * near * (0.10 + 0.50 * (1.0 - body)) * skAmt.w + coL * 0.22; if (skCo.x > 0.01) { float low; vec4 w = skLamp(d, low); k += mix(vec3(0.16, 0.50, 1.00), vec3(0.46, 0.28, 0.90), low) * skCo.x * w.w * exp(-w.z * 3.0) * (0.20 + 1.6 * smoothstep(0.15, 0.85, o.g)); } k = mix(k, skHor, 0.80 * exp(-d.y * 9.0)); c = mix(c, k, A * (0.55 + 0.40 * body));
}
// threads of ice, far above all other cloud
void skIce(vec3 d, float up, float much, inout vec3 c) { vec2 p = d.xz / (up + 0.22) * vec2(0.20) + vec2(skTw * 0.0009, 0.0); p = vec2(p.y * 0.34 - p.x * 0.94, -p.y * 0.94 - p.x * 0.34);      // (they run across what we look at, a little aslant)
   float a = skMi ? textureLod(skIc, p, log2(max(0.20 / (up + 0.22) * skSoft.y * float(textureSize(skIc, 0).x), 1.0))).r : texture2D(skIc, p).r; c = mix(c, mix(skLit, c * 1.25, 0.35), clamp(a * much * 1.5, 0.0, 0.85) * smoothstep(0.03, 0.22, up)); }
`;
