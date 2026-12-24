// One sky for the whole level, and everything that shows it: the dome, the lake, the wet street, the panes of the towers and
// the sea of cloud all ask the same function, so an evening is the same evening wherever you look.
//
// It is never empty; clouds have flat feet and heaped tops, bright on the edge
// that faces the sun and blue in their own shade; the horizon is lighter than the top; the sun stands in front of us.
//
// A place gives its sky in its light (places.js, `film`): zen mid hor colours from top to horizon; lit, sh the clouds' light and
// shade; sunC the sun's colour, sunE how high it is drawn (0 on the horizon, 1 overhead); beams broad
// rosy shafts through gaps in the cloud, column the pillar of light through a low sun; cum heaped clouds along the horizon
// 0..1 (heapAt: turns them round, to bring a tall one where the camera looks; heapWide 1 or 2: each twice as wide), high the torn ones above, star, flare, band the pink belt over the horizon.
import * as THREE from 'three';
import { MIRROR, MIRROR_GLSL } from './mirror.js';
import { held, rng, glowTex, once, clamp, lerp, smooth } from 'models/core.js';
const TAU = Math.PI * 2;

export const SKY = {
  zen: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, lit: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, sunC: { value: new THREE.Color() },
  sunV: { value: new THREE.Vector3(0.6, 0.3, 0.6) }, amt: { value: new THREE.Vector4(0.6, 0.5, 0, 0) },      // heaped, high, stars, sun disc
  ho: { value: 0 }, hw: { value: 1 }, sq: { value: 1 }, deck: { value: 0 }, column: { value: 0 }, beams: { value: 0 }, fine: { value: 1 }, t: { value: 0 }, noise: { value: null }, heap: { value: null }, torn: { value: null },
  // the comet: a how much of it is there, b how far it has split, c how far the piece has fallen (0..1), d the tail's length
  comet: { value: new THREE.Vector4(0, 0, 0, 1) }, cHead: { value: new THREE.Vector2(0.72, 0.34) }, cDir: { value: new THREE.Vector2(0.75, 0.66) },      // (its length is the comet's size)
  moon: { value: new THREE.Vector4(1.2, 0.2, 0.02, 0) },   // a thin moon: which way, how high, its radius, how much of it is there
};
const COLS = ['zen', 'mid', 'hor', 'lit', 'sh', 'sunC'];
export const film = (f) => { const o = { sunE: 0.4, squeeze: 1, heapAt: 0, heapWide: 1, cum: 0.6, high: 0.5, deck: 0, star: 0, disc: 1, flare: 0, column: 0, beams: 0, ...f }; for (const k of COLS) o[k] = new THREE.Color(o[k] ?? 0xffffff); if (f.litK) o.lit.multiplyScalar(f.litK); return o; };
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
// The heaped clouds, piled up once from some thousands of balls and kept as a picture that runs round the sky: r, g which way
// the surface faces (across, up), b how far up its own tower a place is, a how much cloud. The light is worked out in the
// shader, so that one picture does for morning, dusk and night. It covers half the round and comes twice.
function heapTex() {
  return once('filmheaps', () => {
    const W = 2048, H = 368, X = new Float32Array(W * H), Y = new Float32Array(W * H), B = new Float32Array(W * H), A = new Float32Array(W * H), r = rng(2016);
    // where the towers stand (0..1 along the picture; the camera sees 0 to 0.5), how wide, how high
    const T = [[0.03, 0.050, 0.50], [0.085, 0.040, 0.26], [0.14, 0.055, 0.15], [0.20, 0.05, 0.20], [0.255, 0.06, 0.13], [0.31, 0.05, 0.24], [0.365, 0.045, 0.40], [0.44, 0.075, 0.97], [0.52, 0.06, 0.62], [0.59, 0.06, 0.30], [0.66, 0.07, 0.72], [0.74, 0.06, 0.34], [0.81, 0.06, 0.52], [0.88, 0.07, 0.24], [0.95, 0.06, 0.62]], L = [];
    for (const [u, w, h] of T) { const n = Math.round(70 + 420 * h), cx = u * W, w1 = w * W, h1 = h * H * 0.92; for (let i = 0; i < n; i++) { const t = Math.pow(r(), 0.8), half = w1 * Math.sqrt(Math.max(0.02, 1 - t * t * 0.96)) * (0.72 + 0.28 * Math.sin(t * 9 + u * 40)), s = (r() + r() + r()) / 1.5 - 1, x = cx + s * half * 1.05, y = t * h1, rim = Math.min(1, Math.abs(s)), R = (6 + 24 * r() * r() + 20 * (1 - rim)) * (0.55 + 0.6 * h) * (1.15 - 0.5 * t); L.push([x, y, R, (1 - rim) * 0.55 + (1 - t) * 0.35 + 0.25 * r(), s, t, h]); } }
    L.sort((a, b) => a[3] - b[3]);
    for (const [x, y, R, , s, t, h] of L) { const p1 = r() * 6.28, p2 = r() * 6.28; for (let j = Math.max(0, Math.floor(y - R)); j < Math.min(H, y + R); j++) for (let i = Math.floor(x - R); i < x + R; i++) { const dx = (i - x) / R, dy = (j - y) / R, a = Math.atan2(dy, dx), q = Math.hypot(dx, dy) * (1 + 0.07 * Math.sin(a * 5 + p1) + 0.05 * Math.sin(a * 11 + p2)); if (q >= 1) continue; const k = Math.min(1, (1 - q) * R / 2.2), o = j * W + ((i % W) + W) % W, e = 1 - A[o] * (1 - k), nx = 0.62 * dx + 0.5 * s, ny = 0.70 * dy + 0.42 * (t - 0.25); X[o] += (nx - X[o]) * k; Y[o] += (ny - Y[o]) * k; B[o] += (y / H - B[o]) * k; A[o] = Math.max(A[o], k); } }
    // where there is no cloud the picture must hold what is next to it, or the edges go dark
    for (let pass = 0; pass < 3; pass++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (A[o] > 0 || X[o]) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = Math.min(H - 1, Math.max(0, j + b)) * W + (i + a + W) % W; if (A[n] > 0 || X[n]) { X[o] = X[n]; Y[o] = Y[n]; B[o] = B[n]; break; } } }
    // a heap is one body before it is many balls: most of the light and shade goes by the large form, a little by each ball,
    // and the edge is torn finely, or it looks like a bunch of grapes
    const soft = (F, R) => { const G = new Float32Array(W * H), T = new Float32Array(W * H), n = 2 * R + 1; for (let j = 0; j < H; j++) { let s = 0; for (let i = -R; i <= R; i++) s += F[j * W + (i + W) % W]; for (let i = 0; i < W; i++) { T[j * W + i] = s / n; s += F[j * W + (i + R + 1) % W] - F[j * W + (i - R + W) % W]; } } for (let i = 0; i < W; i++) { let s = 0; for (let j = -R; j <= R; j++) s += T[Math.min(H - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < H; j++) { G[j * W + i] = s / n; s += T[Math.min(H - 1, j + R + 1) * W + i] - T[Math.max(0, j - R) * W + i]; } } return G; };
    const X1 = soft(X, 13), Y1 = soft(Y, 13), X2 = soft(X, 4), Y2 = soft(Y, 4); for (let o = 0; o < W * H; o++) { X[o] = 0.62 * X1[o] + 0.24 * X2[o] + 0.14 * X[o]; Y[o] = 0.62 * Y1[o] + 0.24 * Y2[o] + 0.14 * Y[o]; }
    const D = new Uint8Array(W * H * 4); for (let o = 0; o < W * H; o++) { D[o * 4] = 255 * clamp(X[o] * 0.45 + 0.5); D[o * 4 + 1] = 255 * clamp(Y[o] * 0.45 + 0.5); D[o * 4 + 2] = 255 * clamp(B[o]); D[o * 4 + 3] = 255 * A[o]; }
    const x = new THREE.DataTexture(D, W, H); x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.ClampToEdgeWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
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
export const skyUniforms = () => { SKY.heap.value ||= heapTex(); SKY.noise.value ||= noiseTex(); SKY.torn.value ||= tornTex(); return { skT2: SKY.torn, skZen: SKY.zen, skMid: SKY.mid, skHor: SKY.hor, skLit: SKY.lit, skSh: SKY.sh, skSunC: SKY.sunC, skSunV: SKY.sunV, skAmt: SKY.amt, skT: SKY.t, skHo: SKY.ho, skHw: SKY.hw, skSq: SKY.sq, skDk: SKY.deck, skSC: SKY.column, skBe: SKY.beams, skFi: SKY.fine, skN: SKY.noise, skP: SKY.heap, skCo: SKY.comet, skCh: SKY.cHead, skCd: SKY.cDir, skMo: SKY.moon }; };

export const SKY_GLSL = /* glsl */`
uniform vec3 skZen, skMid, skHor, skLit, skSh, skSunC, skSunV; uniform vec4 skAmt, skCo, skMo; uniform vec2 skCh, skCd; uniform float skT, skHw, skHo, skSq, skDk, skSC, skBe, skFi; uniform sampler2D skN, skP, skT2;
// how much torn cloud there is at p, cover 0..1; about 0 at its edge
float skTorn(vec2 p, float cover, float fine) {
  float any = texture2D(skT2, p * vec2(0.23, 0.31) + 0.21).b - 0.80 + 0.52 * cover, body = texture2D(skT2, p * 0.5).r - 0.5, puff = texture2D(skT2, p * 1.6 + 0.13).g - 0.55;
  return 1.7 * any + 0.85 * body + 0.34 * puff + (fine > 0.5 ? (texture2D(skT2, p * 5.3 + 0.4).g - 0.55) * 0.15 : 0.0);
}
float skHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The comet, laid out flat round its head: s along the tail, e across it, measured from the bow it makes. A needle of light
// that widens slowly; blue threads stand off its upper edge like an aurora, a magenta band runs along under it, and behind the
// head goes one thin straight line. The piece that breaks off is small and red and has a line of its own.
void skComet(vec3 d, float sharp, inout vec3 c, inout vec3 coL, inout float open) {
  float ca = cos(skCh.x), sa = sin(skCh.x), ce = cos(skCh.y), se = sin(skCh.y), h = dot(d, vec3(ca * ce, se, sa * ce)); if (h < 0.08) return;
  vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (h * length(skCd)), u = normalize(skCd), v = vec2(-u.y, u.x) * sign(u.x);
  float px = 0.0007 / length(skCd), s = dot(q, u), w = dot(q, v), sp = max(s, 0.0), L = skCo.w, k = clamp(s / L, 0.0, 1.0), e = w + 0.30 * sp * sp / (1.0 + 0.5 * sp), A = abs(e), I = skCo.x;
  float on = smoothstep(-0.0015, 0.0015, s), end = 1.0 - smoothstep(0.30, 1.0, k); vec3 a = vec3(0.0);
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
  coL = vec3(0.10, 0.46, 0.72) * I * exp(-A / (0.05 + 0.30 * k)) * smoothstep(-0.25, 0.10, s) * end; open = 0.5 * I * on * exp(-A / (0.012 + 0.05 * k)) * end;
  // the piece: it came out of the comet itself. Its tail is the comet's own as far back as where the two came apart (sb), and only
  // from there it leaves, slowly first, bending down to the piece: one line that forks, never two that cross
  if (skCo.y > 0.001) { vec2 p = vec2(0.085 * skCo.y + 0.10 * skCo.z, -0.012 * skCo.y - 0.13 * skCo.z - 0.12 * skCo.z * skCo.z), o = q - p; float s1 = dot(p, u), sb = s1 + 0.04 + 0.16 * skCo.y + 0.34 * skCo.z, sq = max(s1, 0.0), drop = dot(p, v) + 0.30 * sq * sq / (1.0 + 0.5 * sq), z = clamp((s - s1) / (sb - s1), 0.0, 1.0), f1 = 1.0 - z, lean = 2.0 * drop * f1 / (sb - s1), y = abs(e - drop * f1 * f1) / sqrt(1.0 + lean * lean), g = min(1.0, skCo.y * 3.0);
    a += g * step(s1, s) * (1.0 - smoothstep(0.80, 1.0, z)) * (mix(vec3(1.7, 0.34, 0.45), vec3(0.16, 0.42, 1.35), smoothstep(0.0, 0.38, z)) * exp(-y / max(px, 0.0013 + 0.0022 * z)) * 1.4 + vec3(1.0, 0.12, 0.10) * exp(-y / 0.006) * f1 * f1 * f1 * 0.7);
    float cr = texture2D(skN, o * 9.0 + 0.4).b; a += g * (vec3(2.0, 0.42, 0.30) * exp(-length(o * vec2(1.3, 0.9)) / 0.0050) * (0.7 + 0.9 * cr) * 1.9 + vec3(0.75, 0.08, 0.07) * exp(-length(o) / 0.013) * 0.5);
    for (int i = 0; i < 4; i++) { float n = float(i); vec2 f = o - vec2(0.010 * sin(n * 2.4 + 0.6), 0.008 + 0.0065 * n) * (0.6 + 0.9 * skCo.z); a += g * vec3(1.8, 0.35, 0.22) * exp(-length(f) / 0.0016) * 1.3; } }
  c += a * I;
}
// a pillar of light that stands through a low sun, as a lens draws it: thin, and as tall as the picture
vec3 skPillar(vec3 d) {
  if (skSC < 0.01) return vec3(0.0); vec2 z = normalize(skSunV.xz); float f = dot(d.xz, z); if (f < 0.1) return vec3(0.0); float x = abs(d.x * z.y - d.z * z.x) / f, y = d.y / f - skSunV.y, up = y > 0.0 ? exp(-y * 1.1) : exp(y * 3.0);
  return skSC * ((exp(-x / 0.0026) * 0.75 + exp(-x / 0.011) * 0.30) * up * mix(vec3(1.0, 0.45, 0.42), vec3(1.0, 0.82, 0.50), exp(-abs(y) * 5.0)) + vec3(1.0, 0.86, 0.62) * exp(-x / 0.006 - abs(y) / 0.05) * 0.8 + vec3(1.0, 0.62, 0.45) * exp(-abs(y) / 0.0030 - x / 0.16) * 0.55);
}
  // the angle round the horizon. Where it jumps from one end to the other the picture of the clouds is read much too coarse, one pixel wide: a thin broken line from the hills to the top. So the jump always lies behind the camera
  float skAz(vec3 d) { vec2 f = normalize(-vec2(viewMatrix[0][2], viewMatrix[2][2]) + 1e-5); return atan(d.z * f.x - d.x * f.y, dot(d.xz, f)) + atan(f.y, f.x); }
vec3 skyCol(vec3 d, float sharp) {
  float up = max(d.y, 0.0), sun = max(dot(d, skSunV), 0.0);
  float uq = up * skSq; vec3 c = mix(skHor, skMid, smoothstep(0.0, 0.26, uq)); c = mix(c, skZen, smoothstep(0.16, 0.8, uq));
  float s2 = sun * sun, s8 = s2 * s2; s8 *= s8;
  c += skSunC * (0.09 * s2 * s2 + 0.16 * s8 * s8) * skAmt.w;
  if (skAmt.z > 0.01 && sharp > 0.5) {
    vec2 g = vec2(atan(d.z, d.x) * 34.0, d.y * 46.0), i = floor(g), f = fract(g) - 0.5; float h = skHash(i), r = length(f - (vec2(skHash(i + 3.1), skHash(i + 7.7)) - 0.5) * 0.7);
    c += vec3(0.8, 0.88, 1.0) * skAmt.z * step(0.74, h) * (0.25 + 1.6 * fract(h * 57.0) * fract(h * 57.0)) * (1.0 - smoothstep(0.02, 0.075, r)) * smoothstep(0.02, 0.2, up);
  }
  // the comet, before the clouds: they pass in front of it, and take its light on their near sides (coL)
  vec3 coL = vec3(0.0); float open = 0.0; if (skCo.x > 0.001) skComet(d, sharp, c, coL, open);
  if (skMo.w > 0.01) {                                  // the moon a few days old: a grey disc, its lower right edge lit
    float ca = cos(skMo.x), sa = sin(skMo.x), ce = cos(skMo.y), se = sin(skMo.y), h = dot(d, vec3(ca * ce, se, sa * ce)); vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (max(h, 0.1) * skMo.z);
    float r = length(q), on = step(0.1, h) * skMo.w, e = 0.0012 / skMo.z, lit = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * smoothstep(0.96, 0.96 + 2.0 * e + 0.05, length(q - vec2(-0.20, 0.17))), disc = 1.0 - smoothstep(1.0 - e, 1.0 + e, r); c = mix(c, vec3(0.34, 0.36, 0.46) * (0.8 + 0.4 * texture2D(skN, q * 0.13).r), 0.75 * disc * on); c += on * (vec3(1.5, 1.42, 1.15) * lit + vec3(0.30, 0.32, 0.40) * exp(-max(r - 0.6, 0.0) * 1.5) * 0.18);
  }
  // torn clouds, over the whole sky: in clumps, cut out sharply, a lit side and a side in shade. Two sheets of them: small high
  // ones, and the deck, larger and lower, that comes over us
  for (int lay = 0; lay < 2; lay++) {
    float cover = lay == 0 ? skAmt.y : skDk; if (cover < 0.01 || up < 0.012) continue;
    vec2 p = lay == 0 ? d.xz / (up + 0.16) * 0.42 + vec2(skT * 0.0022, skT * 0.0009) : d.xz / (up + 0.14) * vec2(0.46) + vec2(skT * 0.0030 + 0.31, skT * 0.0012);
    vec2 g = normalize(skSunV.xz / (max(skSunV.y, 0.0) + 0.16) - d.xz / (up + 0.16) + 1e-3); if (skCo.x > 0.01) g = mix(g, normalize(vec2(cos(skCh.x), sin(skCh.x)) / (skCh.y + 0.16) - d.xz / (up + 0.16) + 1e-3), skCo.x);
    float n = skTorn(p, cover, sharp * skFi), a = smoothstep(0.0, 0.055, n) * smoothstep(0.012, 0.10, up); if (a < 0.004) continue;
    float far = 1.0 - smoothstep(0.05, 0.30, up), n1 = skTorn(p + g * 0.028, cover, sharp * skFi), n2 = skTorn(p + g * 0.10, cover, 0.0), thick = smoothstep(0.04, 0.34, n);
    float k0 = 0.60 + (n - n1) * 4.6 + (n - n2) * 1.7 - 0.62 * thick, l = 0.40 * smoothstep(0.10, 0.80, k0) + 0.34 * smoothstep(0.40, 0.52, k0) + 0.26 * smoothstep(0.66, 0.80, k0);
    vec3 k = mix(skSh * (1.0 - 0.18 * thick), skLit, l); k = mix(k, skHor, 0.40 * far); float edge = 1.0 - smoothstep(0.0, 0.16, n);
    k += skSunC * s8 * (0.15 + 0.55 * edge) * skAmt.w + coL * (0.16 + 0.75 * l + 0.5 * edge);
    c = mix(c, k, a * (0.97 - 0.30 * edge) * (1.0 - 0.75 * open));
  }
  // heaps along the horizon: a lit side, a side in shade, and between them an edge one can see
  if (skAmt.x > 0.01) {
    float az = skAz(d); vec2 q = vec2(az / 3.14159 * skHw + skHo + (skT - 420.0) * 0.00020, d.y / (0.60 * (0.25 + 0.75 * skAmt.x))); vec2 wob = vec2(texture2D(skN, q * vec2(26.0, 7.0)).b, texture2D(skN, q * vec2(26.0, 7.0) + 0.37).b) - 0.5; q += wob * vec2(0.0022, 0.012);
    if (q.y > -0.02 && q.y < 0.999) { vec4 h = texture2D(skP, vec2(q.x, max(q.y, 0.0))); vec2 n = (h.rg - 0.5) / 0.45, fq = q * vec2(11.0, 3.4); float puff = (texture2D(skT2, fq * 0.62).g - 0.55) * 0.62 + (texture2D(skT2, fq * 1.9 + 0.2).g - 0.55) * 0.40 + 0.04; float a = smoothstep(0.30, 0.62, h.a + puff * 1.1 * (1.0 - smoothstep(0.90, 1.0, h.a))) * smoothstep(-0.01, 0.03, d.y);
      if (a > 0.004) { float da = atan(skSunV.z, skSunV.x) - az; da = mod(da + 3.14159, 6.2832) - 3.14159; float dir = clamp(da * 2.2, -1.0, 1.0), k0 = n.x * dir * 0.75 + n.y * 0.85 + 0.12 + 0.9 * puff, l = 0.45 * smoothstep(-0.45, 0.85, k0) + 0.30 * smoothstep(-0.02, 0.10, k0) + 0.25 * smoothstep(0.34, 0.46, k0);
        float cz = 0.0; if (skCo.x > 0.01) { float de = mod(skCh.x - az + 3.14159, 6.2832) - 3.14159; cz = max(0.0, n.x * clamp(de * 3.0, -1.0, 1.0) * 0.9 + n.y * 0.35 + 0.05); }
        float rim = (1.0 - smoothstep(0.5, 1.0, h.a)) * (0.6 * s8); vec3 hs = mix(skSh, skLit * vec3(0.74, 0.60, 0.72), 0.7 * smoothstep(0.08, 0.35, skLit.r - skLit.b)), k = mix(hs * (0.86 + 0.22 * n.y), skLit, l); k = mix(k, skHor, 0.72 * (1.0 - smoothstep(0.0, 0.42, q.y))); k += skSunC * rim * 0.6 + vec3(0.42, 0.74, 1.35) * skCo.x * cz * exp(-abs(d.y - skCh.y) * 3.0) * 0.45 + coL * 0.12;
        c = mix(c, k, a * 0.98); } }
  }
  c += skSunC * skAmt.w * (4.5 * smoothstep(0.99945, 0.9997, sun) + 0.9 * pow(sun, 900.0)); if (sharp > 0.5) { c += skPillar(d);
    if (skBe > 0.01) { float az = mod(atan(d.z, d.x) - 0.79 + 3.14159, 6.28318) - 3.14159, x = az - 0.52 * d.y + 0.012 * sin(skT * 0.05), n = texture2D(skN, vec2(x * 0.62 + 0.13, 0.37)).a, m = texture2D(skN, vec2(x * 1.7 + 0.4, 0.81)).r, b = smoothstep(0.50, 0.66, n) * (0.55 + 0.9 * smoothstep(0.35, 0.65, m)) + 0.5 * smoothstep(0.60, 0.70, m); c = mix(c, vec3(1.18, 0.86, 0.84), clamp(b * skBe * 0.62 * smoothstep(0.02, 0.20, up) * (1.0 - smoothstep(0.45, 0.95, up)), 0.0, 1.0)); } }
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

export class FilmSky {
  constructor(W) {
    this.W = W; const m = W.sky; m.geometry = new THREE.SphereGeometry(400, 32, 20);
    m.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyUniforms(), vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d;' + SKY_GLSL + 'void main() { gl_FragColor = vec4(skyCol(normalize(d), 1.0), 1.0); }' });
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
  set(a, b, f, sx, sz, t, head) {
    for (const k of COLS) SKY[k].value.copy(a[k]).lerp(b[k], f); const m = (k) => lerp(a[k], b[k], f), e = m('sunE'), l = Math.hypot(sx, sz) || 1, c = Math.sqrt(Math.max(0, 1 - e * e));
    const A = Math.atan2(a.sunZ ?? sz, a.sunX ?? sx), B = Math.atan2(b.sunZ ?? sz, b.sunX ?? sx), az = lerp(A, B, f); SKY.sunV.value.set(Math.cos(az) * c, e, Math.sin(az) * c);
    SKY.amt.value.set(m('cum'), m('high'), m('star'), m('disc')); SKY.t.value = t; SKY.sq.value = m('squeeze'); SKY.ho.value = m('heapAt'); SKY.hw.value = m('heapWide') === 2 ? 0.5 : 1; SKY.deck.value = m('deck'); SKY.column.value = m('column'); SKY.beams.value = m('beams'); this.k = m('flare'); this.W.sky.position.set(head.x, -2, head.z);
  }
}
const discTex = () => once('discTex', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.35)'); r.addColorStop(0.8, 'rgba(255,255,255,.6)'); r.addColorStop(0.92, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });

// ---------------------------------------------------------------- water: mostly the sky, seen from below
// o: deep, shallow colours; clear how much of the water's own colour shows from above; ripple size and height; edge(x, z) in vertex colours is not needed: the shore covers its rim
export function waterMat({ deep = 0x1c4a6a, clear = 0.45, ripple = 0.05, scale = 0.09, glint = 1, name = 'lake', extra = '', uniforms = {}, mirror = false } = {}) {
  const m = new THREE.ShaderMaterial({ clipping: true, fog: false, uniforms: { ...skyUniforms(), wDeep: { value: new THREE.Color(deep) }, wP: { value: new THREE.Vector4(clear, ripple, scale, glint) }, ...(mirror ? MIRROR : {}), ...uniforms },
    vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vW; uniform vec3 wDeep; uniform vec4 wP;' + SKY_GLSL + (mirror ? MIRROR_GLSL : '') + `
      void main() {
        #include <clipping_planes_fragment>
        vec3 v = normalize(vW - cameraPosition); float far = length(vW - cameraPosition), soft = 1.0 / (1.0 + far * 0.02);
        vec2 p = vW.xz * wP.z; vec2 n = vec2(texture2D(skN, p + vec2(skT * 0.008, skT * 0.003)).r + texture2D(skN, p * 3.1 - vec2(skT * 0.011, 0.0)).b * 0.5, texture2D(skN, p.yx + vec2(0.37 - skT * 0.006, 0.0)).r + texture2D(skN, p.yx * 2.7 + skT * 0.009).b * 0.5) - 0.75;
        vec3 N = normalize(vec3(n.x * wP.y * 6.0 * soft, 1.0, n.y * wP.y * 6.0 * soft)), r = reflect(v, N); r.y = abs(r.y);
        float f = clamp(0.04 + 0.96 * pow(clamp(1.0 - max(dot(-v, N), 0.0), 0.0, 1.0), 3.0), 0.0, 1.0);
        vec3 s = skyCol(normalize(r), 0.0), c = mix(wDeep * (0.6 + 0.6 * (skMid + skHor) * 0.5), s, max(f, 1.0 - wP.x));
        c += skSunC * wP.w * pow(max(dot(normalize(r), skSunV), 0.0), 180.0) * 1.6 * skAmt.w;
        { vec2 g = vec2(atan(v.z, v.x) * 260.0 + 9.0 * skHash(vec2(floor(2600.0 / far), 3.0)), 2600.0 / far), i = floor(g); float h = skHash(i + floor(skT * 1.6 + 7.0 * skHash(i))), road = pow(max(dot(normalize(vec2(r.x, r.z)), normalize(skSunV.xz)), 0.0), 60.0); vec2 o = vec2(skHash(i + 2.3), skHash(i + 6.1)) - 0.5; c += skSunC * skAmt.w * wP.w * road * step(0.80, h) * (1.0 - smoothstep(0.08, 0.30 + 0.2 * o.x, length((fract(g) - 0.5 - o * 0.6) * vec2(0.6, 1.2)))) * 2.6 * smoothstep(0.0, 0.25, skSunV.y + 0.2) * smoothstep(6.0, 20.0, far); }      // the sun broken up on it, a road of sparks
        ${mirror ? 'c = mix(c, mirrored(vW, n * wP.y * 0.6 * soft, c), ' + mirror.toFixed(2) + ');' : ''} ${extra}
        gl_FragColor = vec4(mix(c, skHor, smoothstep(90.0, 330.0, far)), 1.0); }` }); m.name = name; return m;
}
export const water = (w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat(o)); m.name = 'water'; return m; };

// ---------------------------------------------------------------- a sea of cloud, seen from above: heaps that catch the sun
export function cloudSea(size = 640, { step = 5.5, high = 9, y0 = 0, hole = [0, 0, 0, 0], bowl = null } = {}) {        // (bowl: { x, z, dx, dz, wide, long }: two straight sides and round ends, long along (dx, dz), that has no cloud over it)
  const n = Math.round(size / step), q = bowl || { x: 0, z: 0, dx: 1, dz: 0, wide: 1, long: 1 }, g = new THREE.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: { ...skyUniforms(), cH: { value: high }, cO: { value: new THREE.Vector4(...hole) }, cE: { value: new THREE.Vector4(q.x, q.z, q.dx, q.dz) }, cF: { value: new THREE.Vector3(q.wide, q.long, bowl ? 1 : 0) } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vW; varying float vH; uniform sampler2D skN; uniform float skT, cH; uniform vec4 cO, cE; uniform vec3 cF;
      float H(vec2 p) { p = p * 0.0042 + vec2(skT * 0.0011, 0.0); return texture2D(skN, p).g * 0.55 + texture2D(skN, p * 0.41 + 0.2).a * 0.6 + texture2D(skN, p * 2.9).g * 0.16; }
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vH = H(w.xz); w.y += (vH - 0.55) * cH; if (cO.z > 0.0) { float o = length((w.xz - cO.xy) / cO.z) + 0.10 * (vH - 0.5); w.y -= 34.0 * cO.w * (1.0 - smoothstep(0.52, 1.02, o)); } if (cF.z > 0.0) { vec2 d = w.xz - cE.xy; float a = (d.y * cE.z - d.x * cE.w) / cF.x, l = max(0.0, abs(dot(d, cE.zw)) - cF.y + cF.x) / cF.x; w.y -= 70.0 * cF.z * (1.0 - smoothstep(0.86, 1.04, sqrt(a * a + l * l) + 0.10 * (vH - 0.5))); } vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec3 vW; varying float vH; uniform float cH;` + SKY_GLSL + `
      float H(vec2 p) { p = p * 0.0042 + vec2(skT * 0.0011, 0.0); return texture2D(skN, p).g * 0.55 + texture2D(skN, p * 0.41 + 0.2).a * 0.6 + texture2D(skN, p * 2.9).g * 0.16 + texture2D(skT2, p * 3.1).g * 0.10 + texture2D(skT2, p * 9.7).g * 0.05 - 0.06; }
      void main() {
        #include <clipping_planes_fragment>
        float far = length(vW - cameraPosition), h = H(vW.xz); vec2 s = normalize(skSunV.xz + 1e-4); float a = H(vW.xz + s * 3.2), b = H(vW.xz + s * 11.0);
        float l = clamp(0.42 + (h - a) * 3.4 + (h - b) * 2.0, 0.0, 1.0), top = smoothstep(0.35, 0.85, h);
        vec3 v = normalize(vW - cameraPosition); float back = pow(max(dot(v, normalize(vec3(skSunV.x, -0.12, skSunV.z))), 0.0), 6.0);
        vec3 c = mix(skSh * 0.92, skLit, l * (0.45 + 0.55 * top)); c += skSunC * back * (0.16 + 0.75 * l) * skAmt.w; c = mix(skSh * 0.7, c, smoothstep(0.12, 0.5, h));
        gl_FragColor = vec4(mix(c, skHor + skSunC * back * 0.12, smoothstep(60.0, 330.0, far)) + skPillar(v), 1.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'cloud sea'; o.position.y = y0; o.frustumCulled = false; return o;
}
// light that falls in broad beams from gaps in the cloud: a few leaning sheets, brightest at the top. dir: where the sun is
export function shafts(list, { colour = 0xfff0d0, op = 0.16, lean = [0.5, 0.5] } = {}) {
  const tex = once('shaft', () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), I = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = x / 63 * 2 - 1, k = Math.pow(Math.max(0, 1 - u * u), 1.6) * Math.pow(1 - y / 127, 0.8) * Math.min(1, y / 10); const i = (y * 64 + x) * 4; I.data[i] = I.data[i + 1] = I.data[i + 2] = 255; I.data[i + 3] = 255 * k; } g.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); });
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: tex, color: colour, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); g.name = 'light shafts';
  for (const [x, z, w, h] of list) { const P = [], T = [0, 0, 1, 0, 1, 1, 0, 1], dx = lean[0] * h, dz = lean[1] * h, rx = -0.7071 * w / 2, rz = 0.7071 * w / 2; P.push(x - rx, 0, z - rz, x + rx, 0, z + rz, x + rx * 0.8 + dx, h, z + rz * 0.8 + dz, x - rx * 0.8 + dx, h, z - rz * 0.8 + dz); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.renderOrder = 7; g.add(o); }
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
