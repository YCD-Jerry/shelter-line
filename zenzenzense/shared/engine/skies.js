// One sky for the whole level, and everything that shows it: the dome, the lake, the wet street, the panes of the towers and
// the sea of cloud all ask the same function, so an evening is the same evening wherever you look.
//
// It is never empty; clouds have flat feet and heaped tops, bright on the edge
// that faces the sun and blue in their own shade; the horizon is lighter than the top; the sun stands in front of us.
//
// A place gives its sky in its light (places.js, `film`): zen mid hor colours from top to horizon; lit, sh the clouds' light and
// shade; sunC the sun's colour, sunE how high it is drawn (0 on the horizon, 1 overhead); beams broad
// rosy shafts through gaps in the cloud, column the pillar of light through a low sun; cum heaped clouds along the horizon
// 0..1 (heapAt: turns them round, to bring a tall one where the camera looks; heapWide 1 or 2: each twice as wide), high the torn ones above, star, flare.
// behind 1: the sun, or a moon in its place, stands behind the clouds; its light is then close round it, the edges next to it burn, the night further off stays dark.
// fleece little clouds in rows high over us, 0..1 (fleeceC the light on them, else lit; fleeceTo which way that light comes from, radians from +x to +z:
// the sun's side; fleeceAt [x, y] another part of their field). A part that wants them says so once, at the top of its places.js: await fleece() (engine/clouds.js)
import * as THREE from 'three';
import { held, rng, glowTex, once, clamp, lerp, smooth } from 'models/core.js';
import { cloudUniforms, CLOUD_GLSL } from './clouds.js';
const TAU = Math.PI * 2;

export const SKY = {
  zen: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, lit: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, sunC: { value: new THREE.Color() },
  far: { value: new THREE.Color() }, foot: { value: new THREE.Color() },      // what the air of a landscape takes from the things in it (places/grove.js): a hill far off, and the furthest of all. They are mid and hor, unless the row says otherwise: at dusk hills turn blue-grey, not the colour of the sky
  sunV: { value: new THREE.Vector3(0.6, 0.3, 0.6) }, amt: { value: new THREE.Vector4(0.6, 0.5, 0, 0) },      // heaped, high, stars, sun disc
  fleece: { value: new THREE.Vector4(0, 0, 0, 0) }, fleeceC: { value: new THREE.Color() },      // little clouds in rows: how much, where their light comes from, which part of the field; the colour of that light
  ho: { value: 0 }, oo: { value: 0 }, hw: { value: 1 }, sq: { value: 1 }, behind: { value: 0 }, deck: { value: 0 }, column: { value: 0 }, beams: { value: 0 }, fine: { value: 1 }, t: { value: 0 }, wind: { value: 0 } /* the clouds' own clock: on a day that runs by they alone hurry */, noise: { value: null }, torn: { value: null },
  // the comet: a how much of it is there, b how far it has split, c how far the piece has fallen (0..1), d the tail's length
  comet: { value: new THREE.Vector4(0, 0, 0, 1) }, cHead: { value: new THREE.Vector2(0.72, 0.34) }, cDir: { value: new THREE.Vector2(0.75, 0.66) },      // (its length is the comet's size)
  cPiece: { value: new THREE.Vector4(0, 0, 1, 0) },      // where the piece really is, if it goes to a place on the ground (comet.js falling()): radians round, radians up, how big; w 1: this counts, 0: it only hangs beside the comet
  train: { value: new THREE.Vector2(0, 0) },      // the bits that came off with the piece: how many beats ago, and how much of them is there, 0..1 (only with cPiece.w 1)
  moon: { value: new THREE.Vector4(1.2, 0.2, 0.02, 0) },   // a thin moon: which way, how high, its radius, how much of it is there
  roof: { value: 2, next: 2 },      // under a sea of cloud: how high up (the sine of it) the sky is still seen, above that only its colour is worked out. Such a place says so in every frame: SKY.roof.next = 0.1
};
// The sky is drawn after everything that stands, and only where nothing does: so a room or a street pays for no sky. What lies behind all that stands but
// before the sky (mountains at the horizon, land far below) and leaves no depth takes an order of BACK + 1 or more
export const BACK = 900;
const COLS = ['zen', 'mid', 'hor', 'lit', 'sh', 'sunC', 'fleeceC', 'far', 'foot'];
export const film = (f) => { const o = { behind: 0, sunE: 0.4, squeeze: 1, heapAt: 0, heapWide: 1, overAt: 0, cum: 0.6, high: 0.5, deck: 0, star: 0, disc: 1, flare: 0, column: 0, beams: 0, fleece: 0, fleeceTo: 0, fleeceAt: [0, 0], ...f }; o.far ??= o.mid; o.foot ??= o.hor; for (const k of COLS) o[k] = new THREE.Color(o[k] ?? 0xffffff); if (f.litK) o.lit.multiplyScalar(f.litK); if (f.fleeceC === undefined) o.fleeceC.copy(o.lit); return o; };
held(Object.values(SKY));

// soft noise that tiles: r clouds (four octaves), g heaps (round bumps), b fine, a coarse
function noiseTex() {
  return once('filmnoise', () => {
    const N = 256, D = new Uint8Array(N * N * 4), r = rng(77);
    const lat = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const X = x * n / N, Y = y * n / N, i = Math.floor(X), j = Math.floor(Y); let f = X - i, h = Y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = (p, q) => g[((q % n + n) % n) * n + (p % n + n) % n]; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - h) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * h; }; };
    const L = [4, 8, 16, 32, 64].map(lat), cells = (n) => { const p = []; for (let i = 0; i < n * n; i++) p.push([(i % n + r()) / n * N, (Math.floor(i / n) + r()) / n * N]); return (x, y) => { let d = 1e9; const c = N / n, ci = Math.floor(x / c), cj = Math.floor(y / c); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const i = ci + u, j = cj + v, q = p[((j % n + n) % n) * n + (i % n + n) % n], qx = q[0] + (i < 0 ? -N : i >= n ? N : 0), qy = q[1] + (j < 0 ? -N : j >= n ? N : 0); d = Math.min(d, Math.hypot(x - qx, y - qy)); } return Math.max(0, 1 - d / c); }; };
    const C = [6, 13, 27].map(cells);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const l = L.map(f => f(x, y)), i = (y * N + x) * 4; D[i] = 255 * (l[0] * 0.42 + l[1] * 0.28 + l[2] * 0.18 + l[3] * 0.12); D[i + 1] = 255 * clamp(C[0](x, y) * 0.62 + C[1](x, y) * 0.3 + C[2](x, y) * 0.16); D[i + 2] = 255 * (l[3] * 0.55 + l[4] * 0.45); D[i + 3] = 255 * (l[0] * 0.65 + l[1] * 0.35); }
    const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  });
}
// Torn cloud, a sheet of it that tiles: r the body, heaped out of balls of every size; g the same, finer, for its edges; b wide
// soft fields that say where there is any; a small grain. Clouds that are cut out sharply and shaded in few tones look painted.
function tornTex() {
  return once('filmtorn', () => {
    const N = 512, D = new Uint8Array(N * N * 4), r = rng(411), S = new Float32Array(N * N), F = new Float32Array(N * N), G = new Float32Array(N * N), M = new Float32Array(N * N);
    const fade = (f) => f * f * (3 - 2 * f), soft = (n, k, out, X, Y) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, u = (X ? x + X[o] : x) * n / N, v = (Y ? y + Y[o] : y) * n / N, i = Math.floor(u), j = Math.floor(v), f = fade(u - i), h = fade(v - j), a = ((i % n) + n) % n, b = (a + 1) % n, c = (((j % n) + n) % n) * n, d = ((((j + 1) % n) + n) % n) * n; out[o] += k * ((g[c + a] * (1 - f) + g[c + b] * f) * (1 - h) + (g[d + a] * (1 - f) + g[d + b] * f) * h); } };
    // balls: each adds a round top to what is there, the smaller ones on the shoulders of the larger
    const balls = (n, k, out) => { const c = N / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const cx = (i + r()) * c, cy = (j + r()) * c, R = c * (0.75 + 0.55 * r()), q = k * (0.55 + 0.45 * r()); for (let y = Math.ceil(cy - R); y < cy + R; y++) for (let x = Math.ceil(cx - R); x < cx + R; x++) { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R); if (d >= 1) continue; const o = ((y + N) % N) * N + (x + N) % N, h = q * Math.sqrt(1 - d); if (h > out[o]) out[o] = h; } } };
    const X = new Float32Array(N * N), Y = new Float32Array(N * N); soft(9, 34, X); soft(9, 34, Y); soft(24, 12, X); soft(24, 12, Y);      // (pulled about, so that nothing lies in rows)
    for (const [n, k] of [[5, 0.40], [11, 0.27], [23, 0.17], [47, 0.10]]) soft(n, k, S, X, Y); for (const [n, k] of [[4, 0.6], [8, 0.4]]) soft(n, k, M); soft(96, 0.6, G); soft(190, 0.4, G);
    let T = new Float32Array(N * N); for (const [n, k] of [[13, 0.5], [29, 0.27], [61, 0.15], [120, 0.08]]) { T.fill(0); balls(n, k, T); for (let o = 0; o < N * N; o++) F[o] += T[o]; }
    for (let o = 0; o < N * N; o++) { D[o * 4] = 255 * clamp(S[o]); D[o * 4 + 1] = 255 * clamp(F[o]); D[o * 4 + 2] = 255 * clamp(M[o]); D[o * 4 + 3] = 255 * clamp(G[o]); }
    const x = new THREE.DataTexture(D, N, N); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
  });
}
// (the pictures are only made if somewhere in the level such a sky is asked for)
export const skyUniforms = () => { SKY.noise.value ||= noiseTex(); SKY.torn.value ||= tornTex(); return { ...cloudUniforms(), skT2: SKY.torn, skTn: SKY.train, skZen: SKY.zen, skMid: SKY.mid, skHor: SKY.hor, skLit: SKY.lit, skSh: SKY.sh, skSunC: SKY.sunC, skSunV: SKY.sunV, skAmt: SKY.amt, skT: SKY.t, skTw: SKY.wind, skHo: SKY.ho, skOo: SKY.oo, skHw: SKY.hw, skSq: SKY.sq, skBh: SKY.behind, skDk: SKY.deck, skSC: SKY.column, skBe: SKY.beams, skFi: SKY.fine, skN: SKY.noise, skCo: SKY.comet, skCh: SKY.cHead, skCd: SKY.cDir, skPc: SKY.cPiece, skMo: SKY.moon, skRf: SKY.roof, skFl: SKY.fleece, skFc: SKY.fleeceC }; };

export const SKY_GLSL = /* glsl */`
uniform vec3 skZen, skMid, skHor, skLit, skSh, skSunC, skSunV, skFc; uniform vec4 skAmt, skPc; uniform vec2 skCh, skCd, skTn; uniform float skT, skTw, skHw, skHo, skOo, skSq, skBh, skDk, skSC, skBe, skFi, skRf; uniform sampler2D skN, skT2;
// What the sky over a water never has in it is left out of the water's shader (water({ bare })): a phone pays for all that stands there, also for what is never asked for
#ifdef SK_NO_COMET
const vec4 skCo = vec4(0.0, 0.0, 0.0, 1.0);
#else
uniform vec4 skCo;
#endif
#ifdef SK_NO_MOON
const vec4 skMo = vec4(0.0);
#else
uniform vec4 skMo;
#endif
#ifdef SK_NO_FLEECE
const vec4 skFl = vec4(0.0);
#else
uniform vec4 skFl;
#endif
vec2 skSoft = vec2(0.005);      // how far what is seen is drawn out, sideways and up and down, in radians; a rough mirror (water.js) sets it before it asks
float skTail = 1.0;            // how much of the comet is drawn (rough water shows it in its own way, as broken light: water.js)
// What several of them ask is worked out once for a dot (skyCol), or when the first one asks. skCs: where the comet's head stands, as cosine and sine round us and up; skW: the way of the
// look, round us (1: a third of the circle) and up (radians), and how long it is along the ground; skLw, skLo: the comet as a lamp for the clouds (skLamp)
vec4 skCs, skLw; vec3 skW; float skLo; bool skLs = false;
// skMi: this sky is seen in a mirror (water, a pane, a car): everywhere but in the sky itself (SK_DOME)
#ifdef SK_DOME
const bool skMi = false;
#else
const bool skMi = true;
#endif
float skHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// What came off together with the piece. Whatever breaks up there strings out along its own way, not to the sides (Peekskill 1992: more than 20 km long, 1 km wide): all of it
// goes where the piece goes, the smaller a bit the more it is held back and the sooner it is out, and each draws a thin trail of its own.
// x: how far behind the piece it comes to hang, as a share of the piece's trail; y: how far to the side; z: how big; w: after how many beats it is out
const int SK_BITS = 24; const vec4 skBits[SK_BITS] = vec4[SK_BITS](vec4(0.09, -0.52, 1.00, 62.0), vec4(0.17, 0.46, 0.80, 46.0), vec4(0.28, -0.24, 0.66, 36.0),
  vec4(0.13, 0.98, 0.46, 27.0), vec4(0.21, -0.95, 0.50, 25.0), vec4(0.34, 0.66, 0.40, 22.0), vec4(0.40, -0.66, 0.44, 21.0), vec4(0.48, 0.24, 0.36, 19.0),
  vec4(0.06, 0.62, 0.30, 17.0), vec4(0.11, -1.18, 0.24, 15.0), vec4(0.16, 0.16, 0.22, 16.0), vec4(0.19, 1.22, 0.20, 13.0), vec4(0.25, 0.86, 0.26, 15.5), vec4(0.27, -0.70, 0.18, 12.5), vec4(0.31, 0.30, 0.16, 12.0), vec4(0.36, -1.06, 0.22, 14.0),
  vec4(0.42, 1.00, 0.15, 11.0), vec4(0.45, -0.14, 0.18, 13.5), vec4(0.52, -0.84, 0.14, 11.5), vec4(0.55, 0.56, 0.16, 12.8), vec4(0.60, -0.36, 0.13, 10.0), vec4(0.66, 0.90, 0.10, 9.5), vec4(0.70, 0.10, 0.12, 10.8), vec4(0.77, -0.60, 0.09, 9.0));
// The comet, laid out flat round its head: s along the tail, e across it, measured from the bow it makes. A needle of light
// that widens slowly; blue threads stand off its upper edge like an aurora, a magenta band runs along under it, and behind the
// head goes one thin straight line. The piece that breaks off is small and red and has a line of its own.
void skComet(vec3 d, float sharp, inout vec3 c, inout vec3 coL, inout float open) {
  float ca = skCs.x, sa = skCs.y, ce = skCs.z, se = skCs.w, h = dot(d, vec3(ca * ce, se, sa * ce)); if (h < 0.08) return;
  vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (h * length(skCd)), u = normalize(skCd), v = vec2(-u.y, u.x) * sign(u.x);
  float px = 0.0007 / length(skCd), s = dot(q, u), w = dot(q, v), sp = max(s, 0.0), L = skCo.w, k = clamp(s / L, 0.0, 1.0), e = w + 0.30 * sp * sp / (1.0 + 0.5 * sp), A = abs(e), I = skCo.x; vec3 a = vec3(0.0);
  if (s > -0.25 && s < L) {      // (before its head and behind the end of its tail there is nothing of it)
  float on = smoothstep(-0.0015, 0.0015, s), end = 1.0 - smoothstep(0.30, 1.0, k);
  float flow = texture2D(skN, vec2(e / (0.05 + 0.40 * k) * 0.35 + 0.1, s * 0.10)).b;
  a += vec3(0.75, 1.15, 1.45) * exp(-A / max(px, 0.0011 + 0.011 * k)) * exp(-k * 3.0) * 2.0;
  a += vec3(0.05, 0.42, 1.25) * exp(-A * A / (0.000012 + 0.0060 * k * k)) * (0.35 + 1.3 * flow) * (1.0 - 0.5 * k) * 1.25;
  if (e > 0.0) { float s0 = s - e * 1.55, k0 = clamp(s0 / L, 0.0, 1.0), th = texture2D(skN, vec2(s0 * 0.75 + e * 0.02, 0.23)).b, co = texture2D(skN, vec2(s0 * 0.55, 0.61)).a, top = (0.004 + 0.62 * k0) * (0.30 + 1.2 * co);
    float t = (0.25 + 1.0 * smoothstep(0.30, 0.80, th)) * exp(-e / top * 1.7) * smoothstep(0.02, 0.16, s0); a += mix(vec3(0.10, 0.62, 1.35), vec3(0.03, 0.17, 0.95), clamp(e / top, 0.0, 1.0)) * t * 1.7; }
  float m0 = -(0.006 + 0.13 * k + 0.10 * k * k), mw = 0.004 + 0.060 * k, run = 0.35 + 1.3 * flow;
  a += vec3(0.62, 0.12, 0.85) * exp(-(e - m0) * (e - m0) / (mw * mw)) * smoothstep(0.08, 0.32, k) * run * 0.95;
  a += vec3(0.03, 0.42, 0.46) * exp(-(e - m0 * 0.48) * (e - m0 * 0.48) / (mw * mw * 0.5)) * smoothstep(0.10, 0.4, k) * run * 0.75;
  a += vec3(0.16, 0.06, 0.55) * exp(-(e - m0 * 1.8) * (e - m0 * 1.8) / (mw * mw * 2.2)) * smoothstep(0.15, 0.5, k) * run * 0.7;
  if (sharp > 0.5) { vec2 g = q * 150.0, i = floor(g), f = fract(g) - 0.5; float n = skHash(i + 5.0), r = length(f - (vec2(skHash(i + 1.7), skHash(i + 9.2)) - 0.5) * 0.6); a += mix(vec3(0.5, 0.8, 1.3), vec3(1.1, 0.5, 1.1), step(0.5, fract(n * 31.0))) * step(0.80, n) * (1.0 - smoothstep(0.05, 0.22, r)) * exp(-A / (0.03 + 0.22 * k)) * smoothstep(0.12, 0.45, k) * 1.1; }
  a *= on * end; a += vec3(0.015, 0.060, 0.15) * exp(-A / (0.03 + 0.26 * k)) * smoothstep(-0.05, 0.16, s) * end * 1.6;
  { vec2 u2 = vec2(0.955 * u.x - 0.296 * u.y * sign(u.x), 0.296 * u.x * sign(u.x) + 0.955 * u.y); float x = dot(q, u2), y = abs(dot(q, vec2(-u2.y, u2.x))); a += vec3(0.10, 0.45, 1.4) * step(0.0, x) * exp(-y / max(px, 0.0011)) * pow(1.0 - clamp(x / 0.15, 0.0, 1.0), 1.2) * 1.5; }
  a += vec3(0.8, 1.2, 1.5) * (exp(-length(q) / 0.0026) * 2.6 + exp(-length(q) / 0.010) * 0.22);
  coL = vec3(0.10, 0.46, 0.72) * I * exp(-A / (0.05 + 0.30 * k)) * smoothstep(-0.25, 0.10, s) * end; open = 0.5 * I * on * exp(-A / (0.012 + 0.05 * k)) * end; }
  // the piece: it came out of the comet itself. Its tail is the comet's own as far back as where the two came apart (sb), and only
  // from there it leaves, slowly first, bending down to the piece: one line that forks, never two that cross
  if (skCo.y > 0.001 && skPc.w > 0.5) {
    // it goes to a place on the ground: a line that leaves the comet's own tail along it, bends, and comes down straight; the nearer the bigger.
    // (it leaves the tail behind where the piece stands now, never before it: a falling thing does not come round from below)
    float cp = cos(skPc.y), g = min(1.0, skCo.y * 3.0), z = skPc.z / length(skCd); vec3 pd = vec3(cos(skPc.x) * cp, sin(skPc.y), sin(skPc.x) * cp); float hp = max(dot(pd, vec3(ca * ce, se, sa * ce)), 0.12); vec2 pq = vec2(pd.z * ca - pd.x * sa, pd.y * ce - (pd.x * ca + pd.z * sa) * se) / (hp * length(skCd)), P = vec2(dot(pq, u), dot(pq, v));
    float px0 = max(P.x, 0.0), sb = max(0.05 + 0.18 * skCo.y + 0.30 * skCo.z, P.x + 0.30 * max(0.0, -0.30 * px0 * px0 / (1.0 + 0.5 * px0) - P.y)), bb = 1.0 + 0.5 * sb; vec2 X = vec2(s, w) - P, c0 = vec2(sb, -0.30 * sb * sb / bb) - P, m = normalize(vec2(1.0, -0.30 * (2.0 * sb + 0.5 * sb * sb) / (bb * bb))); float l = max(length(c0), 1e-4); c0 /= l;
    float t = dot(X, c0) / l, tn = clamp((c0.x * m.y - c0.y * m.x) / max(dot(c0, m), 0.30), -1.3, 1.3), y = abs(dot(X, vec2(-c0.y, c0.x)) - l * tn * (t * t * t - t * t)) / sqrt(1.0 + tn * tn * (3.0 * t * t - 2.0 * t) * (3.0 * t * t - 2.0 * t)), f1 = 1.0 - clamp(t, 0.0, 1.0), r = length(X), wd = (0.0012 + 0.0016 * f1) * z;
    a += g * step(0.0, t) * (1.0 - smoothstep(0.72, 1.0, t)) * (mix(vec3(0.16, 0.42, 1.35), vec3(1.9, 0.52, 0.46), smoothstep(0.45, 1.0, f1)) * exp(-y / max(px, wd)) * 1.5 + vec3(1.0, 0.14, 0.10) * exp(-y / (0.0055 * z)) * f1 * f1 * f1 * 0.8);
    if (r < 0.20 * z) { float cr = texture2D(skN, X * 9.0 / z + 0.4).b; a += g * (vec3(2.4, 0.95, 0.70) * exp(-r / (0.0040 * z)) * (0.8 + 0.8 * cr) * 2.2 + vec3(0.85, 0.12, 0.09) * exp(-r / (0.015 * z)) * 0.6);
    // (in a mirror they would be less than a dot each. T: how long ago; far, side: how far they have come apart by now, one behind the other and sideways)
    if (skTn.y > 0.001 && sharp > 0.5 && t > -0.03 && t < 1.0) { float T = skTn.x, q1 = dot(X, vec2(-c0.y, c0.x)) - l * tn * (t * t * t - t * t), wide = 0.13 * l * T / (T + 3.0), lag = T * T / (T * T + 30.0), born = min(T * 0.8, 1.0) * g * skTn.y;
      if (abs(q1) < wide * 1.3 + 0.004) for (int i = 0; i < SK_BITS; i++) { vec4 F = skBits[i]; float left = 1.0 - T / F.w, at = F.x * lag, back = (t - at) * l, len = l * (0.035 + 0.30 * F.z); if (left <= 0.0 || back < -0.006 || back > len) continue;
        float y1 = abs(q1 - F.y * wide * (1.0 - t) / (1.0 - at)), w1 = max(px, (0.0004 + 0.0009 * F.z) * z), v = 1.0 - max(back, 0.0) / len, B = born * (0.25 + 0.95 * F.z) * min(left * 1.6, 1.0);
        a += B * (mix(vec3(1.10, 0.20, 0.14), vec3(2.1, 0.74, 0.48), v) * exp(-y1 / w1) * step(0.0, back) * v * v + mix(vec3(1.7, 0.50, 0.30), vec3(2.6, 1.35, 0.86), F.z) * exp(-length(vec2(back, y1)) / (w1 * 1.5)) * 1.3); } }
    for (int i = 0; i < 4; i++) { float n = float(i); vec2 f = X - (c0 * (0.010 + 0.009 * n) + vec2(-c0.y, c0.x) * 0.004 * sin(n * 2.4 + 0.6)) * z; a += g * vec3(1.8, 0.42, 0.24) * exp(-length(f) / (0.0015 * z)) * 1.2; } }
  } else if (skCo.y > 0.001) { vec2 p = vec2(0.085 * skCo.y + 0.10 * skCo.z, -0.012 * skCo.y - 0.13 * skCo.z - 0.12 * skCo.z * skCo.z), o = q - p; float s1 = dot(p, u), sb = s1 + 0.04 + 0.16 * skCo.y + 0.34 * skCo.z, sq = max(s1, 0.0), drop = dot(p, v) + 0.30 * sq * sq / (1.0 + 0.5 * sq), z = clamp((s - s1) / (sb - s1), 0.0, 1.0), f1 = 1.0 - z, lean = 2.0 * drop * f1 / (sb - s1), y = abs(e - drop * f1 * f1) / sqrt(1.0 + lean * lean), g = min(1.0, skCo.y * 3.0);
    a += g * step(s1, s) * (1.0 - smoothstep(0.80, 1.0, z)) * (mix(vec3(1.7, 0.34, 0.45), vec3(0.16, 0.42, 1.35), smoothstep(0.0, 0.38, z)) * exp(-y / max(px, 0.0013 + 0.0022 * z)) * 1.4 + vec3(1.0, 0.12, 0.10) * exp(-y / 0.006) * f1 * f1 * f1 * 0.7);
    if (dot(o, o) < 0.04) { float cr = texture2D(skN, o * 9.0 + 0.4).b; a += g * (vec3(2.0, 0.42, 0.30) * exp(-length(o * vec2(1.3, 0.9)) / 0.0050) * (0.7 + 0.9 * cr) * 1.9 + vec3(0.75, 0.08, 0.07) * exp(-length(o) / 0.013) * 0.5);
    for (int i = 0; i < 4; i++) { float n = float(i); vec2 f = o - vec2(0.010 * sin(n * 2.4 + 0.6), 0.008 + 0.0065 * n) * (0.6 + 0.9 * skCo.z); a += g * vec3(1.8, 0.35, 0.22) * exp(-length(f) / 0.0016) * 1.3; } } }
  c += a * I;
}
// Stars as they are: a few bright ones, some more of a middling kind, and most so faint that one sees them only together. Each
// size has its own grid of cells on the sides of a cube round us; there are more in one place than in another, their colours go
// from amber to blue-white, and none is ever smaller than a dot of the picture (a smaller one would flicker as the camera goes)
vec3 skStarLay(vec2 p, float n, float some, float px, vec2 size, vec2 lum, float seed) {
  vec2 g = p * n + seed, i = floor(g); float h = skHash(i + seed), k = skHash(i * 1.7 + 4.1 + seed); if (h > some) return vec3(0.0); vec2 o = (vec2(skHash(i + 3.1), skHash(i + 7.7)) - 0.5) * 0.72; float m = k * k * k, r = max(mix(size.x, size.y, m) * 0.001, px * 0.62) * n, q = length(fract(g) - 0.5 - o) / r;
  vec3 tint = mix(vec3(1.0, 0.80, 0.60), vec3(0.74, 0.86, 1.0), smoothstep(0.08, 0.50, skHash(i + 11.3))); float tw = 0.86 + 0.14 * sin(skT * (0.7 + 1.9 * h) + k * 40.0);
  return tint * mix(lum.x, lum.y, m) * tw * (exp(-q * q * 1.4) + 0.05 * m * exp(-q * 0.42)) * min(1.0, 2.4 * mix(size.x, size.y, m) * 0.001 / max(px, 1e-5) + 0.35);
}
vec3 skStars(vec3 d, float up) {
  // (on a day that runs by they wheel round the pole)
  if (skTw != skT) { float w = (skTw - skT) * 0.00025; vec3 o = vec3(-0.58, 0.58, 0.58); d = d * cos(w) + cross(o, d) * sin(w) + o * dot(o, d) * (1.0 - cos(w)); }
  vec3 a = abs(d); vec2 p = a.y > max(a.x, a.z) ? d.xz / a.y : a.x > a.z ? d.zy / a.x + vec2(sign(d.x) * 9.0, 0.0) : d.xy / a.z + vec2(sign(d.z) * 5.0, 3.0); float px = clamp(length(fwidth(d)) * 0.8, 0.0002, 0.004), z = skAmt.z, w = texture2D(skN, p * 0.21 + 0.3).a;
  vec3 c = skStarLay(p, 6.0, 0.34, px, vec2(1.1, 2.0), vec2(0.45, 1.9), 0.0) + skStarLay(p, 17.0, 0.25 + 0.45 * w, px, vec2(0.8, 1.2), vec2(0.16, 0.75), 3.0) * z; if (z > 0.5) c += skStarLay(p, 44.0, 0.9 * w * w + 0.12, px, vec2(0.6, 0.8), vec2(0.05, 0.26), 8.0) * (z * 2.0 - 1.0);
  return c * z * smoothstep(0.02, 0.24, up);
}
// a pillar of light that stands over a low sun: about as wide as the sun, soft at its sides, gone long before the top of the picture; and the short glints of the lens
vec3 skPillar(vec3 d) {
  if (skSC < 0.01) return vec3(0.0); vec2 z = normalize(skSunV.xz); float f = dot(d.xz, z); if (f < 0.1) return vec3(0.0); float x = abs(d.x * z.y - d.z * z.x) / f, y = d.y / f - skSunV.y, up = y > 0.0 ? exp(-y * 5.0) : exp(y * 14.0), w = 0.0062 + 0.012 * max(y, 0.0);
  return skSC * (0.52 * exp(-x * x / (w * w)) * up * mix(vec3(1.0, 0.52, 0.42), vec3(1.0, 0.82, 0.50), exp(-abs(y) * 5.0)) + vec3(1.0, 0.86, 0.62) * exp(-x / 0.006 - abs(y) / 0.05) * 0.8 + vec3(1.0, 0.62, 0.45) * exp(-abs(y) / 0.0030 - x / 0.16) * 0.55);
}
${CLOUD_GLSL}
// the air alone, without anything that stands in it (sun: how near the sun is)
vec3 skAir(vec3 d, float sun) {
  float up = max(d.y, 0.0);
  // from the horizon up. A low sun warms its own side of the horizon, away from it the colour is already that of the sky above;
  // and where warm meets blue the real sky goes through a pale yellow grey, not through pink
  float uq = up * skSq, warm = clamp((skHor.r - skHor.b) * 2.2, 0.0, 1.0) * (1.0 - smoothstep(0.10, 0.45, skSunV.y)), to = 0.5 + 0.5 * dot(d.xz, skSunV.xz) / max(length(d.xz) * length(skSunV.xz), 1e-4); to *= to; to *= to;
  vec3 low = mix(skHor, mix(skHor * vec3(0.70, 0.72, 0.86), skMid, 0.35), warm * (1.0 - to) * 0.85); float k1 = smoothstep(0.0, 0.26, uq), k2 = smoothstep(0.16, 0.8, uq);
  vec3 c = mix(low, skMid, k1); c *= 1.0 + warm * 4.0 * k1 * (1.0 - k1) * vec3(-0.02, 0.10, -0.04); c = mix(c, skZen, k2);
  float s2 = sun * sun, s8 = s2 * s2; s8 *= s8; float s16 = s8 * s8, wide = 0.09 * s2 * s2 + 0.16 * s16;
  if (skBh > 0.001) { float s = s16 * s16; s *= s; wide = mix(wide, 0.012 * s2 * s2 + 0.045 * s16 + 0.12 * s + 0.20 * s * s * s, skBh); }      // (a moon lights up no more of the night than lies close round it)
  return c + skSunC * wide * skAmt.w;
}
// and the air with the comet in it but no cloud: enough for water in which a hill stands, where next to nothing of the sky is seen
vec3 skFew(vec3 d) {
  vec3 c = skAir(d, max(dot(d, skSunV), 0.0)); if (skCo.x * skTail > 0.001) { vec3 c0 = c, coL = vec3(0.0); float open = 0.0; skCs = vec4(cos(skCh.x), sin(skCh.x), cos(skCh.y), sin(skCh.y)); skComet(d, 0.0, c, coL, open); c = mix(c0, c, skTail); } return max(c, 0.0);
}
vec3 skyCol(vec3 d, float sharp) {
  if (d.y < -0.03) return max(skHor, 0.0);
  if (sharp > 0.5) skSoft = vec2(clamp(length(fwidth(d)) * 0.7, 0.0003, 0.004)); float up = max(d.y, 0.0), sun = max(dot(d, skSunV), 0.0); vec3 c = skAir(d, sun); if (d.y > skRf) return max(c, 0.0);
  if (skAmt.z > 0.01 && sharp > 0.5 && up > 0.02) c += skStars(d, up) * (1.0 - 0.85 * skBh * smoothstep(0.80, 0.995, sun));
  skLs = false; if (skCo.x > 0.001) skCs = vec4(cos(skCh.x), sin(skCh.x), cos(skCh.y), sin(skCh.y)); if (skAmt.x > 0.01 || skDk > 0.01) skW = vec3(atan(d.z, d.x) * 0.4774648, asin(clamp(d.y, -1.0, 1.0)), max(length(d.xz), 1e-4));
  // the comet, before the clouds: they pass in front of it, and take its light on their near sides (coL)
  vec3 coL = vec3(0.0), tail = vec3(0.0); float open = 0.0; if (skCo.x * skTail > 0.001) { vec3 c0 = c; skComet(d, sharp, c, coL, open); c = mix(c0, c, skTail); tail = max(c - c0, 0.0); }
  // a moon a few days old, as thin as it is by then: its lower right edge is lit, the rest of it gets a little light back from the earth. (gap: how near the moon or the comet is; high clouds are thin there)
  float gap = min(coL.b * 1.2, 1.0); if (skMo.w > 0.01) {
    float ca = cos(skMo.x), sa = sin(skMo.x), ce = cos(skMo.y), se = sin(skMo.y), h = dot(d, vec3(ca * ce, se, sa * ce)); if (h > 0.5) {
      vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (h * skMo.z), s = vec2(dot(q, vec2(0.62, -0.785)), dot(q, vec2(0.785, 0.62))); float r = length(q), e = clamp(skSoft.y * 0.8, 0.0005, 0.02) / skMo.z, disc = 1.0 - smoothstep(1.0 - e, 1.0 + e, r), dark = 0.84 * sqrt(max(1.0 - s.y * s.y, 0.0));
      c += skMo.w * (disc * (vec3(0.015, 0.019, 0.028) * (0.45 + 1.1 * texture2D(skN, q * 0.16 + 0.3).r) + vec3(2.5, 2.25, 1.85) * smoothstep(dark - e, dark + e + 0.09, s.x)) + vec3(0.20, 0.19, 0.18) * exp(-1.5 * length(q - vec2(0.45, -0.57))) * (1.0 - 0.7 * disc)); gap = max(gap, skMo.w * exp(-r * r * 0.03)); } }
  // the disc of the sun: over the clouds, as a lens sees it, or behind them (skBh), where it is only seen through a gap or a thin edge
  vec3 disc = skSunC * skAmt.w * (4.5 * smoothstep(0.99945, 0.9997, sun) + 0.9 * pow(sun, 900.0)); if (skBh > 0.001) c += disc * skBh;
  // clouds: ice, the broken layer over us, and the heaps along the horizon (clouds.js)
  if (up > 0.012) { if (skAmt.y > (skMi ? 0.08 : 0.01)) skIce(d, up, skAmt.y, c); if (skFl.x > 0.01) skFleece(d, up, coL, vec2(-0.30 * gap, 1.0), c); if (skDk > 0.01) skOver(d, skDk, coL, open, tail, c); }
  if (skAmt.x > 0.01) skHeaps(d, skAmt.x, coL, c);
  c += disc * (1.0 - skBh); if (sharp > 0.5) { c += skPillar(d);
    // shafts: where the cloud has a gap the light comes down in one, and all of them run away from the sun's place. a goes round it, 0 straight down;
    // they show a little way off it, and thin out again where they are far
    if (skBe > 0.01) { vec3 lv = normalize(vec3(-skSunV.z, 0.0, skSunV.x)), dn = cross(lv, skSunV); float x = dot(d, lv), y = dot(d, dn), a = atan(x, y) + 0.010 * sin(skT * 0.05), e = length(vec2(x, y)) + step(dot(d, skSunV), 0.0),
      n = texture2D(skN, vec2(a * 0.83 + 0.21, 0.37)).a, m = texture2D(skN, vec2(a * 2.6 + 0.4, 0.81)).r, b = smoothstep(0.40, 0.72, n) * (0.45 + 0.75 * smoothstep(0.32, 0.68, m));
      c = mix(c, mix(skHor, vec3(1.10, 1.04, 0.94), 0.75), clamp(b * skBe * 0.42 * smoothstep(0.16, 0.50, e) * (1.0 - smoothstep(0.78, 1.0, e)) * smoothstep(-1.0, 0.1, y / max(e, 1e-3)), 0.0, 1.0)); } }
  if (d.y < 0.0) c = mix(c, skHor, smoothstep(0.0, 0.03, -d.y));
  return max(c, 0.0);
}`;
// for a material of three's own: the same function as an extra line in its shader
export function withSky(m, glsl, key, uniforms = {}, where = '#include <opaque_fragment>') {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 skw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        skw = instanceMatrix * skw;
      #endif
      vSkW = (modelMatrix * skw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkW;\n' + SKY_GLSL).replace(where, glsl + '\n' + where); };
  m.customProgramCacheKey = () => 'sky ' + key; return m;
}

// how much of the broken layer a light asks for, in the ten steps of its clouds (clouds.js): so none of them ever stands there half torn
const steps = (l) => Math.round((1 - (1 - 0.6 * l.high) * (1 - l.deck)) * 10) / 10;
// and how much of the heaps: each of them comes at its own amount (tools/clouds, great.txt and middle.txt: 1.04 - its turn), and just there it would stand half torn
const HEAPS = [0.09, 0.155, 0.215, 0.28, 0.345, 0.395, 0.465, 0.52, 0.58, 0.64], heaps = (x) => x <= 0.01 || x > 0.64 ? x : HEAPS.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
export class FilmSky {
  constructor(W) {
    // the first light of a place whose sun stands elsewhere than the last one's: see `set`
    const side = ([, { film: q, sun }]) => { const x = q.sunX ?? sun.x, z = q.sunZ ?? sun.z, c = Math.sqrt(Math.max(0, 1 - q.sunE * q.sunE)) / (Math.hypot(x, z) || 1); return new THREE.Vector3(x * c, q.sunE, z * c); }, K = W.K;
    for (let i = 2; i < K.length; i++) if (K[i][1] !== K[i - 1][1] && K[i - 1][1] === K[i - 2][1]) { const from = side(K[i - 1]), to = side(K[i]); if (from.angleTo(to) > 0.07) K[i][1].film.turns = { from, to }; }
    this.W = W; const m = W.sky; m.geometry = new THREE.SphereGeometry(400, 32, 20); m.renderOrder = BACK;
    m.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...skyUniforms(), earth: this.ground = { value: new THREE.Vector4() } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }', fragmentShader: '#define SK_DOME\nvarying vec3 d; uniform vec4 earth;' + SKY_GLSL + 'void main() { vec3 n = normalize(d); gl_FragColor = vec4(mix(skyCol(n, 1.0), earth.rgb, earth.a * smoothstep(0.012, -0.012, n.y)), 1.0); }' });
    // the sun in the lens: a row of soft spots across the picture, only while the sun is in it
    const g = this.flare = new THREE.Group(); g.userData.keep = true; g.frustumCulled = false; this.spots = [];
    for (const [k, s, c, o] of [[0, 0.42, 0xffe2b0, 0.42], [0, 1.5, 0xffb070, 0.10], [0.42, 0.10, 0x9fe8c8, 0.20], [0.62, 0.05, 0xffd0a0, 0.3], [0.8, 0.16, 0x8fb8ff, 0.15], [1.25, 0.09, 0xffa0c0, 0.22], [1.5, 0.26, 0x9fd8ff, 0.13], [1.85, 0.13, 0xffe0a0, 0.16]]) {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: k ? discTex() : glowTex(), color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false })); p.renderOrder = 40; p.frustumCulled = false; g.add(p); this.spots.push([p, k, s, o]); }
    W.scene.add(g); this.k = 0; const v = new THREE.Vector3(), q = new THREE.Vector3();
    W.before((r, cam) => {
      let on = 0; if (this.k > 0.01) { v.copy(SKY.sunV.value).multiplyScalar(300).add(cam.position).project(cam); on = v.z < 1 ? this.k * clamp((1.35 - Math.max(Math.abs(v.x), Math.abs(v.y))) / 0.4) : 0; }
      g.visible = on > 0.01; if (!g.visible) return; const h = Math.tan(cam.fov * Math.PI / 360) * 2;
      for (const [p, k, s, o] of this.spots) { q.set(v.x * (1 - k), v.y * (1 - k), 0.5).unproject(cam).sub(cam.position).normalize(); const f = 2 / Math.max(0.2, q.dot(cam.getWorldDirection(new THREE.Vector3()))); p.position.copy(cam.position).addScaledVector(q, f); p.scale.setScalar(s * h * 2); p.material.opacity = o * on * (k > 0.3 ? 0.12 : 1); }
    });
  }
  // below the horizon earth instead of haze, k of it: while a change of scene cuts a hill open one looks in under its turf
  earth(colour, k) { this.ground.value.set(colour.r, colour.g, colour.b, k); }
  // (even: a day that runs by, lapse.js. There the heaps grow and melt instead of coming one by one)
  set(a, b, f, sx, sz, t, wind, head) {
    SKY.roof.value = SKY.roof.next; SKY.roof.next = 2; for (const k of COLS) SKY[k].value.copy(a[k]).lerp(b[k], f); const m = (k) => lerp(a[k], b[k], f), e = m('sunE'), l = Math.hypot(sx, sz) || 1, c = Math.sqrt(Math.max(0, 1 - e * e));
    const A = Math.atan2(a.sunZ ?? sz, a.sunX ?? sx), B = Math.atan2(b.sunZ ?? sz, b.sunX ?? sx), az = lerp(A, B, f); SKY.sunV.value.set(Math.cos(az) * c, e, Math.sin(az) * c);
    // The light turns to the new place's side while the front runs, half a circle in a few pictures. The sun is not seen to race across the sky with it: it goes out where it stood, and comes where it is to stand
    const turns = a !== b && b.turns, still = (v) => 1 - smooth((SKY.sunV.value.angleTo(v) - 0.01) / 0.08), out = turns && still(turns.from) * (1 - smooth(f / 0.45)), come = turns && still(turns.to) * smooth((f - 0.55) / 0.45), sun = (k) => turns ? a[k] * out + b[k] * come : m(k);
    const late = a.behind && b.behind ? smooth(a.disc < b.disc ? (f - 0.3) / 0.7 : f / 0.6) : f;      // (a moon behind clouds comes after them and goes before them, or it would hang there bare)
    SKY.amt.value.set(a.even ? m('cum') : lerp(heaps(a.cum), heaps(b.cum), f), m('high'), m('star'), turns ? sun('disc') : lerp(a.disc, b.disc, late)); SKY.t.value = t; SKY.wind.value = wind; SKY.sq.value = m('squeeze'); SKY.behind.value = m('behind'); SKY.ho.value = m('heapAt'); SKY.hw.value = m('heapWide') === 2 ? 2 / 3 : 1; SKY.deck.value = a.even ? m('deck') : lerp(steps(a), steps(b), f); SKY.oo.value = m('overAt'); SKY.column.value = sun('column'); SKY.beams.value = sun('beams'); this.k = sun('flare'); { const A = a.fleece > 0 ? a : b, B = b.fleece > 0 ? b : a, x = (k) => lerp(A.fleeceAt[k], B.fleeceAt[k], f); SKY.fleece.value.set(m('fleece'), lerp(A.fleeceTo, B.fleeceTo, f), x(0), x(1)); } this.W.sky.position.set(head.x, -2, head.z);
  }
}
const discTex = () => once('discTex', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.35)'); r.addColorStop(0.8, 'rgba(255,255,255,.6)'); r.addColorStop(0.92, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });

// (water that lies still: water.js)
export { water, waterMat } from './water.js';

// (a sea of cloud, seen from above: cloudsea.js)

// light that falls in beams through gaps in the cloud or between leaves. list: [x, z, how wide, how high]; lean: how far they lean for each metre up,
// towards the sun. A beam is a bundle of fine rays, and none of them has an end one could point at: each comes out of the air at its own height and is lost in it at another
export function shafts(list, { colour = 0xfff0d0, op = 0.16, lean = [0.5, 0.5] } = {}) {
  const tex = once('shaft', () => {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N), r = rng(31), n = 12;
    const R = Array.from({ length: n }, (_, i) => ({ u: -0.74 + 1.48 * (i + 0.5 + 0.8 * (r() - 0.5)) / n, w: 0.035 + 0.15 * r() ** 2, k: 0.25 + 0.75 * r(), a: 0.34 * r(), b: 0.70 + 0.30 * r() }));
    for (let y = 0; y < N; y++) { const v = 1 - (y + 0.5) / N, all = smooth(v / 0.5) * smooth((1 - v) / 0.55), L = R.map(q => q.k * smooth((v - q.a) / 0.42) * smooth((q.b - v) / 0.46)); for (let x = 0; x < N; x++) { const u = (x + 0.5) / N * 2 - 1; let k = 0.34 * all; for (let i = 0; i < n; i++) { const d = (u - R[i].u) / R[i].w; if (d * d < 9) k += 0.62 * L[i] * Math.exp(-d * d); } const o = (y * N + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255; I.data[o + 3] = 255 * Math.min(1, k * (1 - u * u) ** 1.5); } }
    g.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); });
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: tex, color: colour, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); g.name = 'light shafts';
  for (const [j, [x, z, w, h]] of list.entries()) { const P = [], T = j % 2 ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1], dx = lean[0] * h, dz = lean[1] * h, rx = -0.7071 * w / 2, rz = 0.7071 * w / 2; P.push(x - rx, 0, z - rz, x + rx, 0, z + rz, x + rx * 0.8 + dx, h, z + rz * 0.8 + dz, x - rx * 0.8 + dx, h, z - rz * 0.8 + dz); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.renderOrder = 7; g.add(o); }
  return g;
}
// worn away in patches: what is left of paint or thread on a ground after years
export function withFade(m, much = 0.5) {
  m.onBeforeCompile = (s) => { s.uniforms.fN = SKY.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw; uniform sampler2D fN;').replace('#include <color_fragment>', `#include <color_fragment>
      { float n = texture2D(fN, vFw.xz * 0.11).r * 0.6 + texture2D(fN, vFw.xz * 0.53).b * 0.4; diffuseColor.a *= smoothstep(${(much - 0.09).toFixed(3)}, ${(much + 0.07).toFixed(3)}, n); }`); };
  m.customProgramCacheKey = () => 'worn' + much; return m;
}

// ---------------------------------------------------------------- the end of the world
// Mountains at the end of the world: three ranges one behind the other, each paler; only their upper edges come out of the haze
// They come up out of the haze over the last beat before `from` (the front of a new place does not reach so far in time)
export function ranges(W, x, z, y, from, list = [[305, 30, 0.62, 2], [345, 46, 0.44, 5], [385, 66, 0.28, 9]]) {
  const k = held({ value: 0 }); const all = []; W.each((b) => { k.value = smooth((b - from + 1) / 1.1); for (const o of all) if (o.visible !== k.value > 0.004) o.visible = k.value > 0.004; });
  for (const [R, hh, tint, sd] of list) { const n = 420, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, u = a * R / 60, N = (k, o) => 0.5 + 0.5 * Math.sin(a * k + o + 1.3 * Math.sin(a * k * 0.5 + o * 2)), peak = 1 - Math.abs(2 * N(7, sd) - 1), y = hh * (0.22 + 0.5 * peak * N(3, sd * 1.7) + 0.2 * (1 - Math.abs(2 * N(23, sd) - 1)) + 0.06 * N(61, sd) + 0.03 * N(131, sd)); P.push(Math.cos(a) * R, -34, Math.sin(a) * R, Math.cos(a) * R, y, Math.sin(a) * R); U.push(0, 0, 1, y / hh); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, clipping: true, transparent: true, uniforms: { ...skyUniforms(), k, tint: { value: tint } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying float vY; void main() { vY = position.y; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: 'varying float vY; uniform float tint, k; uniform vec3 skHor, skZen, skSh;\n#include <clipping_planes_pars_fragment>\nvoid main() {\n#include <clipping_planes_fragment>\n vec3 c = mix(skHor, mix(skSh, skZen, 0.6) * 0.62, tint * smoothstep(-16.0, 34.0, vY)); if (k < 0.004) discard; gl_FragColor = vec4(c, k); }' });
    const o = new THREE.Mesh(g, m); o.name = 'far ranges'; o.frustumCulled = false; o.renderOrder = -R / 1000; W.add(o, x, z, { y }); o.userData.clip = o.userData.clip.slice(1); o.userData.sky = true; all.push(o); }
}
