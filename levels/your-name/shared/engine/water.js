// Water that lies still: a lake, a pond, a moat. It shows the sky (skies.js) and, where it is told to, what stands round it
// (mirror.js). Three things make it look like water and not like glass:
//   - ripples lean towards and away from us, so far off everything in it is drawn out downwards, and small waves that are finer
//     than a dot of the picture are not lost, they make the mirror rough (the third number of the wave picture keeps count)
//   - wind: patches where it is ruffled and pale strips where it lies calm, the way one sees them from a hill
//   - a low sun (or the moon) breaks up on it into single sparks, close together under it, fewer to the sides
//   - so does a line of light over it: the comet's tail (by itself), or one a place hands over (lightLine): a band that lies
//     across the water, broken by the waves, with sparks round it; and under each of the comet's heads a path, as under a lamp
import * as THREE from 'three';
import { once, rng, held } from 'models/core.js';
import { SKY, skyUniforms, SKY_GLSL, BACK } from './skies.js';
import { MIRROR, MIRROR_GLSL } from './mirror.js';
import { posAt } from './path.js';
import { LOOKCFG } from './look.js';

// the waves, a square that tiles: r, g how the water leans, b how much it leans in all (squared), a how high it stands
const M = 4;            // (the steepest lean the picture can hold)
const waveTex = () => once('waves', () => {
  const N = 256, r = rng(19), S = new Float32Array(N).map((_, i) => Math.sin(i / N * 2 * Math.PI)), W = [];
  for (let i = 0; i < 90; i++) { const k = 3 * Math.pow(18, Math.pow(r(), 0.8)), a = 0.5 + (r() + r() - 1) * 1.5, x = Math.round(k * Math.cos(a)), z = Math.round(k * Math.sin(a)), l = Math.hypot(x, z) || 1; W.push([x, z, Math.floor(r() * N), 1 / Math.pow(l, 0.35), l]); }
  let sum = 0; for (const w of W) sum += w[3] * w[3] / 2; const s = 1 / Math.sqrt(sum), D = new Uint8Array(N * N * 4);
  // (each wave once as a row of N numbers, and gone along it: N is a power of two, so & (N - 1) goes round)
  const T = W.map(([i, j, , k, l]) => { const A = new Float64Array(N), B = new Float64Array(N), H = new Float64Array(N); for (let q = 0; q < N; q++) { const c = S[(q + N / 4) % N] * k * s; A[q] = c * i / l; B[q] = c * j / l; H[q] = S[q] * k * s * 3 / l; } return [A, B, H]; }), RA = new Float64Array(N), RB = new Float64Array(N), RH = new Float64Array(N);
  for (let y = 0; y < N; y++) { RA.fill(0); RB.fill(0); RH.fill(0); W.forEach(([i, j, p], w) => { const [A, B, H] = T[w]; for (let x = 0, q = j * y + p; x < N; x++, q += i) { const e = q & (N - 1); RA[x] += A[e]; RB[x] += B[e]; RH[x] += H[e]; } });
    for (let x = 0; x < N; x++) { const a = RA[x], b = RB[x], h = RH[x], o = (y * N + x) * 4, f = (v) => Math.max(0, Math.min(255, Math.round((v / M * 0.5 + 0.5) * 255))); D[o] = f(a); D[o + 1] = f(b); D[o + 2] = Math.min(255, Math.round((a * a + b * b) / (M * M) * 255)); D[o + 3] = Math.max(0, Math.min(255, Math.round(128 + 60 * h))); } }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LOOKCFG.phone ? 1 : 4; t.needsUpdate = true; return t;
});
const WAVES = { value: null };
// the comet's tail as skComet (skies.js) lays it out: eight ways to look along the same bow. They are the same for every dot of a picture, so they are worked out here, whenever a water is drawn
const TAIL = { ways: Array.from({ length: 8 }, () => new THREE.Vector3()), get value() {
  const h = SKY.cHead.value, { x, y } = SKY.cDir.value, l = Math.hypot(x, y) || 1, ca = Math.cos(h.x), sa = Math.sin(h.x), ce = Math.cos(h.y), se = Math.sin(h.y), t = Math.sign(x);
  this.ways.forEach((o, i) => { const k = i / 7, s = k * Math.sqrt(k) * 0.92 * SKY.comet.value.w, sp = Math.max(s, 0), b = t * 0.30 * sp * sp / (1 + 0.5 * sp), p = x * s + y * b, q = y * s - x * b; o.set(ca * ce - sa * p - ca * se * q, se + ce * q, sa * ce + ca * p - sa * se * q).normalize(); }); return this.ways; } };
// its two heads, the comet's own and the piece's: the way to each, w how bright (the same places as in skComet). Worked out here too
const HEADS = { ways: [new THREE.Vector4(), new THREE.Vector4()], get value() {
  const h = SKY.cHead.value, c = SKY.comet.value, P = SKY.cPiece.value, l = SKY.cDir.value.length(), ca = Math.cos(h.x), sa = Math.sin(h.x), ce = Math.cos(h.y), se = Math.sin(h.y), [a, b] = this.ways, g = Math.min(1, c.y * 3), p = l * (0.085 * c.y + 0.10 * c.z), q = l * (-0.012 * c.y - 0.13 * c.z - 0.12 * c.z * c.z);
  a.set(ca * ce, se, sa * ce, c.x); if (P.w > 0.5) b.set(Math.cos(P.x) * Math.cos(P.y), Math.sin(P.y), Math.sin(P.x) * Math.cos(P.y), c.x * g * Math.min(P.z, 1.5)); else { b.set(ca * ce - sa * p - ca * se * q, se + ce * q, sa * ce + ca * p - sa * se * q, 0).normalize(); b.w = c.x * g; } return this.ways; } };
// a line of light over the water, from a to b in the world's metres, c its colour times how bright it is; wide: metres across.
// Make one, hand it to water({ line }), move it as the song goes (nothing of it is seen but what the water shows)
export const lightLine = () => held({ a: new THREE.Vector3(0, 100, 0), b: new THREE.Vector3(1, 100, 0), c: new THREE.Color(0, 0, 0), wide: { value: 3 } });

// deep: its own colour, seen where one looks down into it; clear: how much of that shows (0 a mirror from everywhere, 1 only at
// a flat angle); ripple: how rough it is; scale: the size of its waves; glint: how strongly the sun breaks up on it; mirror: how
// much of what stands round it is seen in it (say which: reflects() in mirror.js); open: metres after which it melts into the
// foot of the sky, for water that has no other shore; haze: [from, to, most] how it goes over into the air
// (metres, metres, 0..1), without it only as much as the hills behind it do; windy: how much more of it is ruffled (0.1: about half);
// ring: { value: new THREE.Vector4(x, z, how far its front has come in metres, how steep) }: a ring of waves that runs out from x, z.
// It has no light of its own, it tilts what the water shows, like a stone thrown in; steep 0.1 is much, 0 none
// way: alongWay(b0, b1): the way goes over this water from beat b0 to b1, and a breeze goes along with it: next to it, some two metres to both sides and then less and less, the water is a little
// ruffled and shows no clouds but the plain sky higher up, which is darker. So a pale way never lies on something as pale as itself
// taps: tapRings(): from where a tap fell a small ring runs out, two or three waves that grow longer and lower, and is gone after three seconds. It has no light either (R = tapRings(); water({ taps: R }); R.tap(x, z, how strong))
// rain: 0..1: how hard it rains on it: no wind patches any more, everywhere small rings, each round a drop, that open and die away
// bare: ['comet', 'moon', 'fleece']: what the sky over it never has in it. All that belongs to it is left out of its shader, which a phone feels
// skyIn: true: on a phone the clouds over it are taken from the mirror's small picture (give reflects() mirrorSky(W) in its list), not worked out once more for every dot of the water. For a wide, still water that fills half of the picture
// stars: 0..2: how brightly the stars lie in it, by night, where no breath of wind goes over it and no hill stands in it. For a big calm lake one looks down on, which is else one plain blue
// rides: true: the water goes along with a land that slides by under us: its waves and winds are laid out in its own metres, not in the world's
// shore: { map, box, reach, bank, colour, pads } (places/marsh.js makes it): where the water ends, as a picture of how far the shore is. Its edge then frays like turf, however coarse the net
// of the ground is (which must lie lower than the water some way round), it is dark and brown right at the shore, and what grows there, bank metres high and of that colour, stands in it upside down. pads: 0..1, the small round leaves of a pond weed, in drifts near the shore
// (the line only ever goes to +x or to +z: so how far it is off the diagonal is one number for every x + z. r: its middle, without the single corners; g: how far these stand out from it)
export function alongWay(b0, b1, n = 512) {
  const a = posAt(b0), z = posAt(b1), from = a.x + a.z, long = z.x + z.z - from, mid = (a.x - a.z + z.x - z.z) / 2, U = [], w = Math.ceil(16 / long * n), D = new Uint16Array(n * 2); let b = b0;
  for (let i = 0; i < n; i++) { const s = from + (i + 0.5) / n * long; for (let step = (b1 - b0) / 8; step > 1e-4; step /= 2) while (b + step <= b1) { const p = posAt(b + step); if (p.x + p.z > s) break; b += step; } const p = posAt(b); U.push((p.x - p.z - mid) / 2); }
  const at = (L, i) => L[Math.min(n - 1, Math.max(0, i))], even = (L) => L.map((_, i) => { let s = 0, k = 0; for (let j = -w; j <= w; j++) { const q = 1 - Math.abs(j) / (w + 1); s += at(L, i + j) * q; k += q; } return s / k; });
  const M = even(U), O = even(U.map((_, i) => { let m = 0; for (let j = -w; j <= w; j++) m = Math.max(m, Math.abs(at(U, i + j) - at(M, i + j))); return m; })); for (let i = 0; i < n; i++) { D[i * 2] = THREE.DataUtils.toHalfFloat(M[i]); D[i * 2 + 1] = THREE.DataUtils.toHalfFloat(O[i]); }
  const map = new THREE.DataTexture(D, n, 1, THREE.RGFormat, THREE.HalfFloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true; return { map, box: new THREE.Vector4(from, 1 / long, mid, 14 / long) };
}
export const tapRings = (n = 8) => { const at = held(Array.from({ length: n }, () => new THREE.Vector4(0, 0, -99, 0))), st = held({ n: 0 }); return { n, uniform: { value: at }, tap(x, z, k = 1) { at[st.n++ % n].set(x, z, SKY.t.value, k); } }; };
export function waterMat({ deep = 0x1c4a6a, clear = 0.45, ripple = 0.05, scale = 0.09, glint = 1, name = 'lake', extra = '', uniforms = {}, mirror = 0, open = 0, haze = null, windy = 0, line = null, ring = null, taps = null, way = null, rain = 0, shore = null, rides = false, bare = [], skyIn = false, stars = 0 } = {}) {
  skyIn &&= LOOKCFG.phone && !!mirror;
  WAVES.value ||= waveTex(); const on = rides ? 'vL' : 'vW.xz', own = rides ? ' varying vec2 vL;' : '';
  const m = new THREE.ShaderMaterial({ clipping: true, fog: false, uniforms: { ...skyUniforms(), wW: WAVES, wTail: TAIL, wHeads: HEADS, wDeep: { value: new THREE.Color(deep) }, wP: { value: new THREE.Vector4(clear, ripple, scale, glint) }, ...(mirror ? MIRROR : {}), ...(line ? { wlA: { value: line.a }, wlB: { value: line.b }, wlC: { value: line.c }, wlW: line.wide } : {}), ...(ring ? { wRing: ring } : {}), ...(taps ? { wTaps: taps.uniform } : {}), ...(way ? { wyT: { value: way.map }, wyB: { value: way.box } } : {}), ...(shore ? { wsT: { value: shore.map }, wsB: { value: shore.box }, wsC: { value: new THREE.Color(shore.colour ?? 0x3c3a1c) } } : {}), ...uniforms },
    vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; varying float vP;' + own + ' void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;' + (rides ? ' vL = position.xz;' : '') + ' vP = projectionMatrix[1][1] * 0.5; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: (shore ? '#undef ALPHA_TO_COVERAGE\n' : '') + bare.map(k => `#define SK_NO_${k.toUpperCase()}\n`).join('') + '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vW; varying float vP;' + own + ' uniform vec3 wDeep, wTail[8]; uniform vec4 wP, wHeads[2]; uniform sampler2D wW;' + (line ? 'uniform vec3 wlA, wlB, wlC; uniform float wlW;' : '') + (ring ? 'uniform vec4 wRing;' : '') + (taps ? `uniform vec4 wTaps[${taps.n}];` : '') + (way ? 'uniform sampler2D wyT; uniform vec4 wyB;' : '') + (shore ? `uniform sampler2D wsT; uniform vec4 wsB; uniform vec3 wsC; float shoreAt(vec2 p) { return (textureLod(wsT, (p - wsB.xy) * wsB.zw, 0.0).r * 2.0 - 1.0) * ${shore.reach.toFixed(1)}; }` : '') + SKY_GLSL + (mirror ? MIRROR_GLSL : '') + `
      // one sheet of waves: how it leans here, and (z) how much of its lean is too fine to be seen from here
      vec3 waves(vec2 p) { vec4 t = texture2D(wW, p); vec2 s = (t.rg * 2.0 - 1.0) * ${M.toFixed(1)}; return vec3(s, max(t.b * ${(M * M).toFixed(1)} - dot(s, s), 0.0)); }
${taps ? `      // the rings that taps have left: how they lean the water here
      vec2 tapped(vec2 p, float t) { vec2 o = vec2(0.0); for (int i = 0; i < ${taps.n}; i++) { float a = t - wTaps[i].z; if (a < 0.0 || a > 3.0) continue; vec2 d = p - wTaps[i].xy; float l = length(d), q = (0.5 + 2.6 * a - l) / (0.36 + 0.13 * a); if (q < -1.0 || q > 4.5) continue; o += d / max(l, 0.1) * cos(6.28318 * q) * smoothstep(-0.9, 0.3, q) * exp(-1.05 * max(q, 0.0) - 0.9 * a) * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(2.2, 3.0, a)) * wTaps[i].w; } return o; }
` : ''}${rain ? `      // Rain. Each square of the water has its own drop, again and again somewhere else in it, and a ring that ends before the square does; four such layers
      // lie over one another, each turned. xy: how the rings lean the water here; z: how much of that is too fine to be seen from here; w: a drop that has just struck
      vec4 drops(vec2 p) { vec2 s = vec2(0.0); float hit = 0.0; float dots = length(fwidth(p)), keep = 1.0 - smoothstep(0.10, 0.34, dots); if (keep > 0.0) for (int i = 0; i < 4; i++) { float fi = float(i), an = 0.6 + fi * 1.27, ca = cos(an), sa = sin(an), size = 1.60 - 0.20 * fi; vec2 q = mat2(ca, sa, -sa, ca) * p / size + fi * 17.31, c = floor(q), f = q - c - 0.5; float h = skHash(c + fi * 3.7), T = skT * (0.75 + 0.35 * h) + h * 9.0, n = floor(T), a = T - n; vec2 o = (vec2(skHash(c + n * 1.73 + 0.31), skHash(c + n * 2.37 + 5.13)) - 0.5) * 0.36, d = f - o;
        float l = length(d), R = 0.30 * a * (1.3 - 0.3 * a), wd = 0.022 + 0.018 * a, u = (l - R) / wd, u2 = (l - R * 0.58) / wd, g = u * exp(-u * u) + 0.55 * u2 * exp(-u2 * u2), am = (1.0 - a) * sqrt(1.0 - a) * smoothstep(0.0, 0.05, a); hit += exp(-l * l * 1100.0) * smoothstep(0.16, 0.02, a); vec2 e = d / max(l, 0.001) * g * am; s += vec2(e.x * ca + e.y * sa, e.y * ca - e.x * sa); }
        return vec4(s * keep, 1.0 - keep, hit * keep); }
` : ''}      // Single sparks. P: how likely it is that a wave here throws the light to us. The cells they sit in are as wide everywhere in
      // the picture, and flatter where one looks along the water. Most of them are faint, one in five or six is bright
      // (where they sit and how bright each one is, is the same for the sun, the tail and the comet's heads: worked out once for a dot, when the first of them asks. spB: how bright; spH: its lot)
      vec2 spB = vec2(-1.0), spH = vec2(0.0);
      vec2 spark(float el, float az, float q, float o, float big) { float y = 236.0 * q * log(1.0 + 4.67 * el) + o, row = floor(y), er = (exp((row + 0.5 - o) / (236.0 * q)) - 1.0) / 4.67; vec2 g = vec2(az * 330.0 * q * cos(er) / (1.0 + 1.2 * er) + o + 13.0 * skHash(vec2(row, 3.0)), y), i = floor(g), z = fract(g) - 0.5; float h = skHash(i + 1.7), tm = skT * (0.9 + 1.6 * h) + h * 17.0; z.x += (h - 0.5) * 0.3; float b = h * h; b *= b * h;
        return vec2(skHash(i + floor(tm)), sin(3.14159 * fract(tm)) * big * (0.09 + 2.3 * b) * (1.0 - smoothstep(0.10, 0.42, length(z * vec2(0.95, 2.1)) * (1.45 - 0.5 * h)))); }
      float sparks(vec3 v, float far, float P) { if (spB.x < 0.0) { float el = asin(clamp(-v.y, 0.0, 1.0)), az = atan(v.z, v.x); vec2 a = spark(el, az, 1.0, 0.0, 1.0), b = spark(el, az, 0.52, 7.3, 1.7); spH = vec2(a.x, b.x); spB = vec2(a.y, b.y) * smoothstep(4.0, 16.0, far); } return dot(step(vec2(1.0 - min(0.92, P * 0.62)), spH), spB); }
      // A point of light is seen where a wave leans in one certain way, a line of light where it leans in one of a row of ways. o: how
      // far the lean "at" is from that row (so far), and where on the line the nearest is
      void leaning(vec2 at, vec2 a, vec2 b, float ka, float kb, inout vec2 o) { vec2 ba = b - a, pa = at - a; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0.0, 1.0), d = length(pa - ba * t); if (d < o.x) o = vec2(d, mix(ka, kb, t)); }
      vec2 leanFor(vec3 to, vec3 v) { vec3 h = to - v; return h.xz / max(h.y, 0.03); }
      void main() {
        #include <clipping_planes_fragment>
        ${shore ? `// (metres from the shore; turf hangs over it, a hand further out here, a hand less there)
        float inn = shoreAt(vW.xz) + 1.3 * (texture2D(skN, vW.xz * 0.031).b - 0.5) + 0.5 * (texture2D(skN, vW.xz * 0.11 + 0.3).b - 0.5), cover = clamp(inn / max(fwidth(inn), 0.004) + 0.5, 0.0, 1.0); if (cover < 0.02) discard;` : ''}
        vec3 e = vW - cameraPosition; float far = length(e); vec3 v = e / far; vec2 q = ${on} * wP.z, along = normalize(v.xz + 1e-5), side = vec2(-along.y, along.x);
        // the wind: long strips across it, ruffled ones and calm ones, that wander slowly
        vec2 wq = vec2(dot(${on}, vec2(0.8, 0.6)), dot(${on}, vec2(-0.6, 0.8))); float gust = texture2D(skN, wq * vec2(0.0021, 0.0062) + vec2(skT * 0.0011, 0.13)).a * 0.54 + texture2D(skN, wq * vec2(0.0075, 0.021) + vec2(skT * 0.0024, 0.4)).r * 0.30 + texture2D(skN, wq * vec2(0.022, 0.094) + vec2(skT * 0.004, 0.7)).b * 0.16, wind = smoothstep(${(0.42 - windy).toFixed(3)}, ${(0.70 - windy).toFixed(3)}, gust)${rain ? ` * ${(1 - 0.85 * rain).toFixed(2)}` : ''}, k = wP.y * mix(0.10, 0.70, wind);
        vec3 a = waves(q * 0.9 + vec2(skT * 0.020, skT * 0.012)), b = waves(vec2(q.y, -q.x) * 2.3 + vec2(0.37 - skT * 0.030, skT * 0.017)), g = waves(q * 0.21 + vec2(-skT * 0.006, skT * 0.005));
        vec2 lean = (a.xy * 0.62 + b.xy * 0.50 + g.xy * 0.34) * k; float rough = sqrt((a.z * 0.38 + b.z * 0.25 + g.z * 0.12) * k * k + 0.000004);
        ${rain ? `float struck; { vec4 d = drops(vW.xz); struck = d.w; lean += d.xy * ${(0.85 * rain).toFixed(2)}; rough = sqrt(rough * rough + ${(0.0030 * rain * rain).toFixed(5)} * d.z + ${(0.0004 * rain).toFixed(5)}); }` : ''}
        ${ring ? `vec2 tilt = vec2(0.0); { vec2 p = vW.xz - wRing.xy; float l = length(p), t = (wRing.z - l) / (20.0 + 0.030 * wRing.z); if (wRing.w > 0.0 && t > 0.0 && t < 8.0) tilt = p / max(l, 1.0) * sin(6.28318 * t * (1.0 + 0.05 * t)) * smoothstep(0.0, 0.6, t) * exp(-0.48 * t) * wRing.w; lean += tilt; }      // (long waves run ahead, shorter and lower ones follow)` : ''}
        ${taps ? 'lean += tapped(vW.xz, skT) * 0.16;' : ''}
        vec3 N = normalize(vec3(-lean.x, 1.0, -lean.y)), r = reflect(v, N); r.y = abs(r.y) + rough * 0.55 * (1.0 - smoothstep(0.0, 0.35, -v.y));
        // where the wind goes over it one sees the little slopes that lean to us, and in them the sky higher up instead of the shore
        float ruffled = wind * wind; r.y += 0.20 * ruffled * (1.0 - smoothstep(0.10, 0.60, -v.y)); r = normalize(r);
        // (seen flat, a rough lake is never quite a mirror: what leans away from us is hidden, what leans to us shows its depth)
        float cs = clamp(max(dot(-v, N), 0.0) + rough * 0.7, 0.0, 1.0), f = 1.0 - cs; f = f * f * f * (0.6 * f * f + 0.4); f = mix(max(0.04, 1.0 - wP.x), 1.0, f);
        // From high above and far off there are countless small slopes in every dot of the picture: clouds lie in it as soft lights, without an outline,
        // and a slow swell carries strips of them to one side and the other
        float down = smoothstep(0.08, 0.40, -v.y) * smoothstep(80.0, 700.0, far), swell = down > 0.0 || skCo.x > 0.01 ? texture2D(skN, wq * vec2(0.0031, 0.029) + vec2(skT * 0.0016, 0.55)).r + 0.5 * texture2D(skN, wq * vec2(0.009, 0.083) + vec2(skT * 0.0021, 0.31)).b - 0.75 : 0.0;
        if (down > 0.0) r = normalize(r + vec3(side.x, 0.0, side.y) * swell * 0.75 * down);
        skSoft = vec2(0.0015 + rough * (0.3 + 1.4 * max(-v.y, 0.0)) + 0.110 * down, 0.003 + rough * 1.5 + 0.080 * down); skTail = 1.0 - smoothstep(0.003, 0.018, rough);${shore ? ' skSoft += vec2(0.012, 0.050);' : ''}
        ${way ? `float nigh = (vW.x + vW.z - wyB.x) * wyB.y; { vec2 m = texture2D(wyT, vec2(nigh, 0.5)).rg; float d = abs(0.5 * (vW.x - vW.z - wyB.z) - m.r) - m.g + 3.4 * (texture2D(skN, wq * vec2(0.013, 0.031) + vec2(skT * 0.002, 0.6)).r - 0.5);
          nigh = 0.94 * (1.0 - smoothstep(1.4, 6.6, d)) * smoothstep(0.0, wyB.w, nigh) * smoothstep(1.0, 1.0 - wyB.w, nigh) * (1.0 - smoothstep(50.0, 130.0, far)); }` : ''}
        ${skyIn ? `vec4 hill = mirrorOf(vW, vec2(dot(lean, side) * (0.35 + 1.6 * max(-v.y, 0.0)), dot(lean, along) * -2.0) * vP, (0.002 + rough * 0.8) * vP); vec3 c = skAir(r, max(dot(r, skSunV), 0.0)); if (mrK > 0.5) c = mix(hill.rgb * (1.0 - 0.14 * hill.a), c, 0.62 * ruffled);${way ? ' if (nigh > 0.0) c = mix(c, skAir(normalize(r + vec3(0.0, 0.26, 0.0)), 0.0), nigh * (1.0 - hill.a * mrK));' : ''}` : mirror ? `vec4 hill = mirrorOf(vW, vec2(dot(lean, side) * (0.35 + 1.6 * max(-v.y, 0.0)), dot(lean, along) * -2.0) * vP, (0.002 + rough * 0.8) * vP) * (1.0 - 0.62 * ruffled); vec3 c; if (hill.a > 0.97) c = skFew(r); else c = skyCol(r, 0.0); ${way ? 'if (nigh > 0.0) c = mix(c, skFew(normalize(r + vec3(0.0, 0.26, 0.0))), nigh);' : ''} c = mix(c, c * (1.0 - hill.a) + hill.rgb * 0.86, ${mirror.toFixed(2)});` : 'vec3 c = skyCol(r, 0.0);'}
        ${shore ? `// the grass on the far bank, upside down: a dark fringe, each blade of its own length, that the waves pull about
        { float up = max(-v.y, 0.03) / max(length(v.xz), 0.2), hang = ${(shore.bank ?? 0.7).toFixed(2)} / up, bl = dot(vW.xz, side), nib = texture2D(skN, vec2(bl * 0.13, 0.37 + 0.01 * dot(vW.xz, along))).b, go = min(hang * (0.45 + 1.2 * nib), 4.5); vec2 to = vW.xz + along * go + side * lean.x * 1.2;
          float land = smoothstep(0.25, -0.35, shoreAt(to)) * 0.75 + smoothstep(0.25, -0.35, shoreAt(vW.xz + along * go * 0.45)) * 0.25; c = mix(c, wsC * (0.25 + 0.75 * (skMid + skHor) * 0.5), land * 0.88 * (1.0 - 0.6 * ruffled)); }` : ''}
        c = mix(wDeep * (0.6 + 0.6 * (skMid + skHor) * 0.5), c, f);
        ${shore ? `c = mix(vec3(dot(c, vec3(0.32, 0.50, 0.18))), c, 0.58) * vec3(1.06, 1.0, 0.88);      // (water that stands in peat is brown: it takes the blue out of the sky)
        c = mix(c, wsC * 0.62 * (0.4 + 0.6 * (skMid + skHor) * 0.5), 0.80 * exp(-max(inn, 0.0) * 5.5) + 0.16 * exp(-max(inn, 0.0) * 1.1));
        // (looking down into it: the brown bottom rises towards the shore, and weed stands in it in dim patches)
        c = mix(c, wsC * (0.30 + 0.50 * texture2D(skN, vW.xz * 0.013 + 0.2).r) * (0.4 + 0.6 * (skMid + skHor) * 0.5), (1.0 - f) * (0.28 + 0.62 * exp(-max(inn, 0.0) * 0.55)));` : ''}
        ${shore && shore.pads ? `// pond weed: in every square one leaf, or none, with a notch in it; close together where the drift is thick, single ones round it
        float leafy = 0.0; vec3 leafC = vec3(0.0); if (far < 90.0) { float drift = smoothstep(0.50, 0.66, texture2D(skN, vW.xz * 0.017 + 0.6).r) * smoothstep(0.15, 0.9, inn) * smoothstep(4.6, 1.6, inn) * ${shore.pads.toFixed(2)}; if (drift > 0.01) for (int j = 0; j < 2; j++) { vec2 g = vW.xz / (j == 0 ? 0.46 : 0.33) + float(j) * 7.7, i = floor(g), o = fract(g) - 0.5 - (vec2(skHash(i + 1.3), skHash(i + 6.1)) - 0.5) * 0.42; float h = skHash(i + 3.9), r = 0.20 + 0.16 * skHash(i + 8.4), l = length(o), w = max(length(fwidth(g)) * 0.6, 0.02), a = h * 40.0; if (h > 0.95 * drift) continue;
          float on = (1.0 - smoothstep(r - w, r + w, l)) * (1.0 - smoothstep(0.93, 0.98, dot(o / max(l, 0.01), vec2(cos(a), sin(a)))) * (1.0 - smoothstep(0.05, 0.25, w))); vec3 k = mix(vec3(0.20, 0.17, 0.035), vec3(0.42, 0.13, 0.030), smoothstep(0.45, 0.95, skHash(i + 5.5))) * (0.75 + 0.6 * skHash(i + 2.2)); leafC = mix(leafC, k * (0.7 + 0.5 * l / r), on); leafy = max(leafy, on); } }
        c = mix(c, leafC * (0.35 + 1.1 * (skMid + skHor) * 0.5 + skSunC * 0.10), leafy * 0.94);` : ''}
        // the sun on it: first the light of all the sparks too small to be seen alone, then those one can see
        ${glint ? `{ vec3 h = normalize(skSunV + vec3(0.0, 0.02, 0.0) - v); vec2 sl = h.xz / max(h.y, 0.05)${ring ? ' + tilt' : ''}; float w = 0.030 + wP.y * 0.8 * mix(0.6, 1.3, wind), P = exp(-dot(sl, sl) / (2.0 * w * w)) * wP.w * skAmt.w * smoothstep(0.0, 0.10, skSunV.y + 0.06);
          // (right under the sun half of the water still lies dark between them: they never run together into one white sheet)
          if (P > 0.002) c += skSunC * (P * 0.07 + 2.2 * sparks(v, far, P * (0.95 - 0.45 * P))); }` : ''}
        // a line of light over it: a band the waves break up (as wide as they are rough), and sparks a good way to both sides
        float wide = 0.020 + wP.y * 0.85 * mix(0.5, 1.3, wind), fine = sqrt(k * k * 0.6 + 0.00006), some = (0.10 + 1.15 * smoothstep(0.36, 0.64, texture2D(skN, wq * vec2(0.0065, 0.047) + vec2(skT * 0.003, 0.2)).r)) * (0.40 + 0.80 * wind), low = 1.0 - smoothstep(0.02, 0.40, -v.y), ws = 0.58 * wide + 0.085 * low;      // (seen along the water, only those waves show that lean to us: the sparks reach much further)
        // (a slow swell carries strips of it to one side and the other: where the comet's head ends it, the band has no straight edge)
        if (skCo.x > 0.01) { vec2 sw = side * swell * 0.22 * (1.0 - smoothstep(0.26, 0.42, -v.y)), o = vec2(9.0, 0.0), f0 = vec2(9.0, 0.0), n0 = vec2(0.0), at = sw - lean * 1.6; float k0 = 0.0; for (int i = 0; i < 8; i++) { float kk = float(i) / 7.0; kk *= sqrt(kk) * 0.92; vec2 n = leanFor(wTail[i], v); if (i > 0) { leaning(sw, n0, n, k0, kk, o); leaning(at, n0, n, k0, kk, f0); } n0 = n; k0 = kk; }
          float end = skCo.x * (1.0 - smoothstep(0.45, 0.92, o.y)), P = exp(-o.x * o.x / (2.0 * wide * wide)), S = (0.70 * exp(-o.x * o.x / (2.0 * ws * ws)) + 0.30 * exp(-o.x / (1.9 * ws))) * some, fw = fine + 0.010 + 0.05 * o.y; vec3 glow = mix(vec3(0.22, 0.66, 1.25), vec3(0.34, 0.30, 1.10), smoothstep(0.15, 0.65, o.y));
          c += end * (glow * ((1.0 - skTail) * (0.62 * exp(-f0.x * f0.x / (2.0 * fw * fw)) + 0.5 * exp(-f0.x * f0.x / (2.0 * fine * fine)) * exp(-3.0 * f0.y)) + 0.08 * P + 0.10 * S) + mix(vec3(0.75, 1.10, 1.45), glow, smoothstep(0.0, 0.7, o.y)) * 1.6 * (S > 0.001 ? sparks(v, far, S) : 0.0));
          // under each head a path of its own, white and red: narrow (as wide as the water is rough), and long, for seen flat the waves throw some of it to us all the way to the far shore
          for (int i = 0; i < 2; i++) if (wHeads[i].w > 0.01) { vec2 n = leanFor(wHeads[i].xyz, v) - sw * 0.5; float si = dot(n, side), al = dot(n, along), w = 0.018 + 0.32 * wide, C = exp(-si * si / (2.0 * w * w)) * exp(-al * al / 0.042) * low * wHeads[i].w; if (C < 0.004) continue;
            float m = si - dot(lean, side) * 1.6; c += (i == 0 ? vec3(0.95, 1.55, 2.00) : vec3(1.55, 0.42, 0.30)) * C * ((0.10 + 0.80 * some) * exp(-m * m / (2.0 * w * w)) + 2.1 * sparks(v, far, min(C * 1.2, 1.0))); } }
        ${line ? `if (wlC.r + wlC.g + wlC.b > 0.001) { vec2 o = vec2(9.0, 0.0), f0 = vec2(9.0, 0.0), n0 = vec2(0.0), at = -lean * 1.6; float k0 = 0.0; for (int i = 0; i < 6; i++) { float kk = float(i) / 5.0; vec3 to = mix(wlA, wlB, kk) - vW; vec2 n = leanFor(normalize(to), v); if (i > 0) { leaning(vec2(0.0), n0, n, k0, kk, o); leaning(at, n0, n, k0, kk, f0); } n0 = n; k0 = kk; }
          float thin = wlW * 0.25 / length(mix(wlA, wlB, o.y) - vW), fw = sqrt(fine * fine + thin * thin); c += wlC * (1.0 - 0.85 * o.y) * (min(1.6, 2.4 * thin / fw + 0.22) * exp(-f0.x * f0.x / (2.0 * fw * fw)) + 0.05 * exp(-o.x * o.x / (2.0 * wide * wide)) + 1.4 * sparks(v, far, exp(-o.x * o.x / (2.0 * ws * ws)) * some)); }` : ''}
        ${rain ? 'c += vec3(0.24, 0.28, 0.30) * min(struck, 1.0);' : ''}
        ${stars ? `// (drawn long by the little waves; none in what the hills cover, none where a wind goes over it)
        { float calm = (1.0 - smoothstep(0.05, 0.45, wind)) * smoothstep(0.05, 0.22, -v.y)${mirror ? ' * (1.0 - hill.a * mrK)' : ''}; if (calm > 0.01) { vec3 q = reflect(v, normalize(vec3(-lean.x * 0.45, 1.0, -lean.y * 0.45))); q.y = max(q.y, 0.05); c += skStars(normalize(q), 1.0) * calm * ${stars.toFixed(2)}; } }` : ''}
        ${extra}
        c = mix(c, skHor, ${open ? `smoothstep(${(open * 0.35).toFixed(1)}, ${open.toFixed(1)}, far)` : haze ? `${haze[2].toFixed(2)} * smoothstep(${haze[0].toFixed(1)}, ${haze[1].toFixed(1)}, far)` : '0.55 * (1.0 - exp(-far / 1900.0))'});
        gl_FragColor = vec4(c, ${shore ? 'cover' : '1.0'}); }` }); m.name = name; m.userData.opts = { deep, clear, ripple, scale, glint, name, extra, uniforms, mirror, open, haze, windy, line, ring, taps, way, rain, shore, rides, bare, skyIn, stars }; if (shore) m.alphaToCoverage = true; return m;
}
// (a sheet of water is wider than its lake, the ground lies over the rest of it: it is drawn when the ground is there, just before the sky, so that nothing is worked out twice)
export const water = (w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat(o)); m.name = 'water'; m.renderOrder = BACK - 10; return m; };
