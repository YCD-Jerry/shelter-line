// A wall of rock with water coming down it, for the head of a valley. After what one finds in the hills of Japan where a brook leaves an old lava flow: grey
// rock that split into blocks when it cooled, ledges with moss and fallen leaves on them, and in the middle a smooth dark groove the water has worn. It shoots
// out over the edge as one thick rope, strikes a ledge, and goes down from there as a veil of many threads with the wet rock showing between them.
//
//   const F = yield* waterfall(W, { line, at, high: 36, seed: 1, pool: -1.35, sun: 0.5 })
//     line    [[x, z], ...]: the foot of the wall, from left to right as one looks at it
//     at      where on it the water comes down: metres from its left end; or foot: [x, z], at the place nearest to that
//     high    how high it is there; top(s, at): the height at every place, if it isn't the same everywhere (s: metres from the left end)
//     lip     how deep the notch is that it comes out of; ledge: how high the ledge is that it strikes (0..1 of the height)
//     wide    [at the lip, on the ledge, at the foot]: how wide the water is, in metres
//     pool    how high the water stands at its foot
//     sun     0..1: down to where the sun reaches it from above (0: only the edge, 1: all of it)
//   F.foot { x, z }, F.n [x, z]: where it strikes the pool, and which way the wall looks there
//   F.behind(x, z)      metres behind the foot of the wall (before it: less than 0); F.top(x, z): the height of the edge there
//   F.within(x, z)      metres of rock before this place where the wall is hollowed out most (ground that rises behind it may begin at 1.5); F.edge(x, z): metres behind its upper edge
//   F.ledges            [[s, y, how far the rock goes back there], ...]: where something may grow; F.spot(s, y, out): the point of the rock there, out metres before it
//   F.shade(x, z)       1 at its foot .. 0: how much of its own shade lies on the ground there
//   F.go()              a surge: more water leaves the edge at this moment, one sees it come down as a white band. For a tap
//
// What falls keeps what it had when it left the edge: a thick place stays a thick place and is drawn out longer and longer on its way, as in real falls. So the
// pattern is not one that slides, it is asked for by when that water left the edge.
import * as THREE from 'three';
import { mesh, held, once } from 'models/core.js';
import { rockFinish, crease } from 'models/rocks.js';
import { rng, clamp, lerp, smooth, wave } from './land.js';
import { SKY } from '../engine/skies.js';

const { sin, cos, min, max, abs, floor, round, sqrt, hypot, PI } = Math, G = 9.8;
const hash = (i, j, k) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
// blocks: each has a face of its own, tilted its own way, a little further out or in than its neighbours; between them a joint. wide by high metres, seen flat
const blocks = (wide, high, seed) => (s, y) => { const i0 = floor(s / wide), j0 = floor(y / high); let best = -9, id = 0;
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 2; j <= j0 + 1; j++) { const a = hash(i, j, seed), b = hash(i, j, seed + 1), c = hash(i, j, seed + 2), d = hash(i, j, seed + 3), e = hash(i, j, seed + 4), ds = s / wide - i - 0.5 - 0.5 * (a - 0.5), dy = y / high - j - 0.5 - 0.5 * (b - 0.5) - 0.5 * (i & 1), q = max(abs(ds) * 0.96, abs(dy)) * 0.72 + 0.28 * hypot(ds, dy), v = (c - 0.5) + ds * (d - 0.5) * 1.1 - dy * (0.10 + 0.45 * e) - 2.4 * max(0, q - 0.40); if (v > best) { best = v; id = a; } }
  return [best, id]; };

// ---------------------------------------------------------------- the water
const NOISE = /* glsl */`float wfH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float wfN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wfH(i), wfH(i + vec2(1, 0)), f.x), mix(wfH(i + vec2(0, 1)), wfH(i + vec2(1, 1)), f.x), f.y); }`;
const PULSES = 10;
// aW: metres across (measured at the edge, so that threads run apart as it spreads), seconds since it left the edge, 0..1 across, metres above the pool
const FALL_V = '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec4 aW; varying vec4 vW; varying float vFar; void main() { vW = aW; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vFar = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}';
const FALL_F = /* glsl */`#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec4 vW; varying float vFar; uniform float t, full, thin, lit, born, dies, op; uniform float uP[${PULSES}]; uniform vec3 hor, sunC; ${NOISE}
  void main() {
    #include <clipping_planes_fragment>
    float x = vW.x, tau = vW.y, e = vW.z, T = t - tau, far = smoothstep(25.0, 90.0, vFar);
    // thick ropes that hold together, and in them fine threads; far off the fine ones are too fine to be seen
    float rope = wfN(vec2(x * 1.15 + 3.0, T * 0.55)) * 0.6 + wfN(vec2(x * 2.6 + 9.0, T * 1.3)) * 0.4, thread = wfN(vec2(x * 6.5, T * 2.3 + 7.0)), fine = wfN(vec2(x * 15.0, T * 5.0)), drop = wfN(vec2(x * 9.0 + 2.0, T * 11.0));
    float er = e + (0.42 * (wfN(vec2(5.0 + 40.0 * step(0.5, e), T * 2.3)) - 0.5) + 0.30 * (wfN(vec2(x * 1.7 + 9.0, T * 6.1)) - 0.5)) * abs(e * 2.0 - 1.0), edge = smoothstep(0.02, 0.20, er) * smoothstep(0.98, 0.80, er), body = 1.0 - pow(abs(e * 2.0 - 1.0), 2.2), k = rope * 0.52 + mix(thread * 0.32 + fine * 0.16, 0.24, far);
    // (over rock it keeps to its own runnels: thick in some places and thin in others, always the same ones)
    k += thin * 0.62 * (wfN(vec2(x * 1.35 + 2.0, tau * 0.22)) * 0.65 + wfN(vec2(x * 3.7 + 7.0, tau * 0.35)) * 0.35 - 0.44);
    // (what a tap let over the edge: a short thick piece. Taps that follow quickly stay one below the other, the beat hangs in the water)
    float surge = 0.0; for (int i = 0; i < ${PULSES}; i++) { float d = (T - uP[i] - 0.10) / (0.075 + 0.022 * tau); surge += exp(-d * d); } surge = min(surge, 1.0);
    // (the further down, the more it has come apart into threads and drops)
    float apart = smoothstep(0.2, 2.2, tau) * thin, hole = mix(0.12, 0.47, apart) - 0.20 * body * full - 0.20 * surge + 0.16 * thin * pow(abs(e * 2.0 - 1.0), 3.0), a = smoothstep(hole, hole + mix(0.34, 0.28, apart), k + 0.12 * (drop - 0.5) * apart) * edge * op * smoothstep(born, born + 0.30, tau) * (1.0 - smoothstep(dies - 0.22, dies, tau));
    a *= mix(0.84, 1.0, surge); float light = smoothstep(0.24, 0.78, k + 0.55 * (thread - 0.5) + 0.35 * (fine - 0.5) * (1.0 - far) + 0.12 * body); light = mix(light * 0.92, 1.0, 0.70 * surge);
    vec3 cool = mix(vec3(0.21, 0.31, 0.45), vec3(0.80, 0.88, 0.96), light) * (0.72 + 0.28 * hor), warm = mix(vec3(1.0, 0.88, 0.70), sunC, 0.35) * (0.45 + 0.70 * light);
    float sun = smoothstep(lit - 2.5, lit + 2.5, vW.w + 1.6 * (rope - 0.5)); gl_FragColor = vec4(mix(cool, warm, sun), a); }`;
const fallMat = (U, full, thin, born = -1, dies = 99, op = 1) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: { t: SKY.t, hor: SKY.hor, sunC: SKY.sunC, ...U, full: { value: full }, thin: { value: thin }, born: { value: born }, dies: { value: dies }, op: { value: op } }, vertexShader: FALL_V, fragmentShader: FALL_F }); m.name = 'falling water'; return m; };
// the spray where it strikes: soft puffs that go up and outward and are gone, each at its own time. aA: where across, its own number, how large, how high it goes; it never becomes a fog
const SPRAY_V = /* glsl */`#include <common>
  #include <clipping_planes_pars_vertex>
  attribute vec4 aA; uniform float t; uniform vec3 out0, side0; varying vec2 vU; varying float vK;
  void main() { float T = t * (0.26 + 0.16 * fract(aA.y * 7.3)) + aA.y, n = floor(T), a = T - n, h = fract(sin((n + aA.y) * 91.7) * 4375.5); vec3 p = position + side0 * (aA.x * (0.9 + 0.5 * a) + (h - 0.5) * 1.2) + out0 * (0.3 + 3.6 * a * (0.4 + h)) + vec3(0.0, aA.w * (1.7 * a - 1.1 * a * a), 0.0);
    vec4 c = modelViewMatrix * vec4(p, 1.0); float R = aA.z * (0.45 + 1.15 * a); c.xy += uv0() * R; vU = uv0(); vK = smoothstep(0.0, 0.14, a) * (1.0 - a) * (1.0 - a); vec4 mvPosition = c; gl_Position = projectionMatrix * c;
    #include <clipping_planes_vertex>
  }`.replace('void main()', 'attribute vec2 aC; vec2 uv0() { return aC; }\n  void main()');
const SPRAY_F = /* glsl */`#include <common>
  #include <clipping_planes_pars_fragment>
  varying vec2 vU; varying float vK; uniform vec3 hor; uniform float op; ${NOISE}
  void main() {
    #include <clipping_planes_fragment>
    float d = dot(vU, vU); if (d > 1.0) discard; float s = (1.0 - d) * (1.0 - d) * (0.55 + 0.9 * wfN(vU * 2.6 + vK * 7.0)); gl_FragColor = vec4(mix(vec3(0.86, 0.92, 1.0), hor, 0.35), s * vK * op); }`;

// (a side seen almost along its face is a line no wider than a point or two, and the sun on it made it a white cord: there the rock keeps less of the light)
const blunt = (m) => { const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + ' blunt'; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.42, 1.0, smoothstep(0.06, 0.40, dot(normalize(vNormal), normalize(vViewPosition))));\n#include <opaque_fragment>'); }; return m; };

export function* waterfall(W, { line, at, foot: by = null, high = 36, top = null, lip = 2.2, ledge = 0.60, wide = [2.6, 4.4, 8.0], pool = -1.35, sun = 0.35, seed = 1, spray = 0.20, moss = 0x62793a } = {}) {
  // ---- the foot of the wall: a smooth line through the points, and at every place the way it looks
  const C = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), N = 480, P = C.getSpacedPoints(N), long = C.getLength(), D = P.map((p, i) => { const a = P[max(0, i - 6)], b = P[min(N, i + 6)], l = hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; });
  const point = (s) => { const u = clamp(s / long, 0, 1) * N, i = min(N - 1, floor(u)), k = u - i; return [lerp(P[i].x, P[i + 1].x, k), lerp(P[i].z, P[i + 1].z, k), lerp(D[i][0], D[i + 1][0], k), lerp(D[i][1], D[i + 1][1], k)]; };       // x, z, and along the wall; it looks to the right of that as seen from above with z down: (-dz, dx)
  const near = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i <= N; i += 3) { const q = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (q < d) { d = q; k = i; } } return k; }, behind = (x, z) => { const i = near(x, z), p = P[i], [dx, dz] = D[i]; return (x - p.x) * dz - (z - p.z) * dx; }; if (by) at = near(...by) / N * long;
  const topAt = (s) => (top ? top(s, at) : high) + 1.3 * (wave(s, 0, 0.21, seed) - 0.5) + 0.7 * (wave(s, 4, 0.63, seed) - 0.5) - lip * (1 - smooth((abs(s - at) - wide[0] * 0.45) / 2.2));
  // ---- its face: great buttresses, blocks as large as a cart, small ones on them; the groove of the water, the ledge under it
  const big = blocks(9.5, 13, seed * 7), mid = blocks(3.3, 4.2, seed * 7 + 20), small = blocks(1.15, 1.7, seed * 7 + 40), H = topAt(at) + lip, yLedge = lerp(pool, H, ledge), yLip = H - lip + 0.12;
  const groove = (s, y) => { const w = y > yLedge ? wide[0] * 0.5 + 0.5 : lerp(wide[2] * 0.52, wide[1] * 0.5 + 0.4, clamp((y - pool) / (yLedge - pool))), d = abs(s - at) / w; return 1 - smooth((d - 0.75) / 0.75); };
  const face = (s, y) => { const [b] = big(s, y), [m, id] = mid(s, y), [q] = small(s, y), lean = 0.085 * y, rough = 4.6 * b + 1.75 * m + 0.46 * q - lean, g = groove(s, y); if (g <= 0) return [rough, id, 0];
    const base = -0.40 - lean, worn = y > yLedge ? base - 1.5 + 0.24 * m : base + 1.35 * Math.exp(-max(0, yLedge - y) / 1.3) + 0.30 + 0.85 * m + 0.26 * q; return [lerp(rough, worn, g), id, g]; };
  // the grid: fine by the water, coarser far from it
  const S = [0]; while (S[S.length - 1] < long) { const s = S[S.length - 1], d = abs(s - at); S.push(min(long, s + (d < 13 ? 0.34 : d < 32 ? 0.48 : 0.85))); if (S[S.length - 1] >= long) break; } const rows = round((high - pool + 2) / 0.44), V = [], K = [], I = [], F = [], R = rows + 5, col = new THREE.Color(), r = rng(seed * 13 + 5), ledges = [];
  for (const s of S) { const t = topAt(s); for (let j = 0; j < rows; j++) { const y = pool - 1.6 + (t - pool + 1.6) * j / (rows - 1); F.push(face(s, y)); } }
  yield;
  // how much sky a place on it sees: what stands out around it takes it away. And ledges: where the rock goes back as it rises
  const deepest = S.map((_, i) => { let o = 9; for (let k = max(0, i - 4); k <= min(S.length - 1, i + 4); k++) for (let j = 3; j < rows; j++) o = min(o, F[k * rows + j][0]); return o; }), rowAt = (s) => { let i = 0, k = S.length - 1; while (k - i > 1) { const m = (i + k) >> 1; S[m] <= s ? i = m : k = m; } return i; };
  const f = (i, j) => F[clamp(i, 0, S.length - 1) * rows + clamp(j, 0, rows - 1)][0], RAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]], STEP = [1, 2, 4, 8], base = new THREE.Color(0xa09c96), warmer = new THREE.Color(0xb3a48c), cold = new THREE.Color(0x868d99), dark = new THREE.Color(0x272d34), green = new THREE.Color(moss), leaf = new THREE.Color(0x9c3a1c), gold = new THREE.Color(0xb87a24);
  for (let i = 0; i < S.length; i++) { const s = S[i], t = topAt(s), dy = (t - pool + 1.6) / (rows - 1), ds = S[min(i + 1, S.length - 1)] - S[max(0, i - 1)] || 0.7, [px, pz, dx, dz] = point(s);
    for (let j = 0; j < rows; j++) { const y = pool - 1.6 + dy * j, [o, id, g] = F[i * rows + j]; let open = 0; for (const [a, b] of RAYS) { let h = 0; for (const n of STEP) h = max(h, (f(i + round(a * n), j + round(b * n)) - o) / (n * hypot(a * ds / 2, b * dy) + 0.05)); open += 1 / sqrt(1 + h * h * (b > 0 ? 1.8 : 0.9)); } open /= 8;
      const deep = f(i, j - 1) - f(i, j + 2), flat = clamp(deep / (3 * dy) * 0.9 - 0.18), wet = max(g, 0.55 * smooth((wave(s, y * 0.12, 0.8, seed + 3) - 0.70) * 6)) * (0.75 + 0.25 * smooth((H - y) / 6)), low = smooth((pool + 1.5 - y) / 2.2); if (deep > 0.85 && g < 0.05 && y > pool + 5 && y < t - 3) ledges.push([s, y + dy * 1.5, deep]);
      col.copy(base).lerp(id < 0.5 ? cold : warmer, 0.75 * smooth((abs(id - 0.5) - 0.1) * 3.5)).multiplyScalar(0.76 + 0.42 * hash(floor(id * 97), 3, seed)); col.multiplyScalar(lerp(0.20, 1.16, open ** 2.1)).lerp(dark, 0.74 * max(wet, low));
      const n = wave(s, y, 0.45, 8), m = flat * smooth((n - 0.20) * 2.4) * (1 - 0.8 * g); col.lerp(green, clamp(1.5 * m)); col.lerp(hash(i, j, 5) < 0.6 ? leaf : gold, clamp(1.6 * flat - 0.35) * (hash(i, j, 9) < 0.42 ? 0.85 : 0) * (1 - g)); K.push(col.r, col.g, col.b); V.push(px - dz * o, y, pz + dx * o); }
    // over the edge, back under what grows up there
    const o = F[i * rows + rows - 1][0]; for (const [back, up] of [[0.35, 0.22], [1.2, 0.42], [2.8, 0.55], [5.0, 0.45], [7.5, -1.2]]) { V.push(px - dz * (o - back), t + up, pz + dx * (o - back)); const c = lerp(0.9, 0.7, back / 7); K.push(green.r * c, green.g * c, green.b * c); } }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + R; I.push(a, b, a + 1, b, b + 1, a + 1); } yield;
  // (its edges are sharp where it broke. It throws no shadow: the sun is behind it, and the dark at its foot is laid into the ground: shade(x, z))
  { const n = I.length, P3 = new Float32Array(n * 3), C3 = new Float32Array(n * 3); I.forEach((k, i) => { for (let q = 0; q < 3; q++) { P3[i * 3 + q] = V[k * 3 + q]; C3[i * 3 + q] = K[k * 3 + q]; } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P3, 3)); g.setAttribute('color', new THREE.BufferAttribute(C3, 3)); yield; crease(g, 32); g.computeBoundingSphere(); const o = mesh(g, once('waterfall rock ' + moss, () => blunt(rockFinish(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92 }), { dust: moss, dustK: 0.42, crack: 0x262a30, bump: 1.5, size: 6.0 }))), 0, 0, 0, false); o.receiveShadow = true; o.name = 'rock face'; W.add(o); } yield;

  // ---- the water: from the edge in one arc onto the ledge, from there down over the rock, thin threads to both sides of it
  const U = { uP: { value: held(Array(PULSES).fill(-99)) }, lit: { value: lerp(H, pool, sun) } }, st = held({ n: 0 }), G1 = [], G2 = [];
  const sheetOf = (cols, rowsN, fn, L) => { const V = [], A = [], I = []; for (let j = 0; j <= rowsN; j++) for (let i = 0; i <= cols; i++) { const [x, y, z, a] = fn(i / cols, j / rowsN); V.push(x, y, z); A.push(...a); } for (let j = 0; j < rowsN; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeBoundingSphere(); L.push(g); return g; };
  // (out: how far the rock stands out there, with half a metre above and below it: nothing of it may poke through the water)
  const v0 = 1.25, T1 = sqrt(2 * (yLip - yLedge) / G), out = (s, y) => max(face(s, y - 0.45)[0], face(s, y)[0], face(s, y + 0.45)[0]), out0 = face(at, yLip - 0.6)[0] + 0.30, place = (s, o, y) => { const [x, z, dx, dz] = point(s); return [x - dz * o, y, z + dx * o]; };
  for (const [k, dw] of [[0, 1], [0.28, 0.72]]) sheetOf(12, 30, (e, v) => { const run = max(0, 0.12 - v) / 0.12, tau = T1 * max(0, v - 0.12) / 0.88, w = lerp(wide[0], wide[1] * 0.86, v * v) * dw, s = at + (e - 0.5) * w, y = yLip - 0.5 * G * tau * tau, o = run > 0 ? out0 + k - 3.2 * run : max(out0 + v0 * tau * (1 - 0.12 * (2 * e - 1) ** 2) + k, tau > 0.3 ? out(s, y) + 0.16 + k : -99); return [...place(s, o, y), [(e - 0.5) * wide[0] * dw + k * 9, tau, e, y - pool]]; }, G1);
  const T2 = sqrt(2 * (yLedge + 1.6 - pool) / (G * 0.62)); for (const [k, dw] of [[0, 1], [0.34, 0.66]]) sheetOf(34, 56, (e, v) => { const tau = T2 * v, y = max(pool - 0.1, yLedge + 1.6 - 0.5 * G * 0.62 * tau * tau), u = (2 * e - 1), q = max(0, 1 - (y - pool) / (yLedge - pool)), w = lerp(wide[1] * (0.86 + 0.14 * smooth(q / 0.10)), wide[2], q ** 1.1) * dw, s = at + u * w / 2, o = max(out(s, y), y > yLedge - 0.5 ? out(s, yLedge - 0.4) : -99) + 0.16 + k + 0.5 * Math.exp(-(((tau - 0.55) / 0.35) ** 2)) * (1 - u * u); return [...place(s, o, y), [(e - 0.5) * wide[1] * dw * 1.15 + k * 11, T1 + tau, e, y - pool]]; }, G2);
  // (a few threads that find their own way down beside it)
  const G3 = [], SIDE = [[wide[2] * 0.72, 0.56, 1.5], [-wide[2] * 0.68, 0.40, 1.1]]; for (const [ds, h0, w0] of SIDE) { const y0 = lerp(pool, H, h0), T = sqrt(2 * (y0 - pool) / (G * 0.5)); sheetOf(6, 60, (e, v) => { const tau = T * v, y = max(pool - 0.1, y0 - 0.5 * G * 0.5 * tau * tau), s = at + ds + (e - 0.5) * w0 * (0.5 + 1.1 * v), o = out(s, y) + 0.12; return [...place(s, o, y), [(e - 0.5) * w0 * 1.6 + ds, tau, e, y - pool]]; }, G3); }
  const add = (L, m, order) => { for (const g of L) { const o = new THREE.Mesh(g, m); o.renderOrder = order; o.name = 'falling water'; W.add(o); } }; add(G1, fallMat(U, 1.05, 0.25, -1, T1 + 0.06), 2); add(G2, fallMat(U, 0.62, 1.0, T1 - 0.02), 2); add(G3, fallMat(U, -1.1, 1.0, 0, 99, 0.62), 2); yield;
  // ---- the spray, on the ledge a little, at the foot more
  const [fx, fz, dx, dz] = point(at), oFoot = face(at, pool + 0.3)[0] + 0.5, oLedge = face(at, yLedge)[0] + 0.6, foot = { x: fx - dz * oFoot, z: fz + dx * oFoot }, puffs = (n, x, y, z, half, size, up, op) => { const V = [], A = [], C = [], I = []; for (let i = 0; i < n; i++) { const a = [(r() - 0.5) * 2 * half, r() * 9, size * (0.6 + 0.8 * r()), up * (0.5 + r())], q = V.length / 3; for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { V.push(x, y, z); A.push(...a); C.push(...c); } I.push(q, q + 1, q + 2, q, q + 2, q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), 14);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { t: SKY.t, hor: SKY.hor, op: { value: op }, out0: { value: new THREE.Vector3(-dz, 0, dx) }, side0: { value: new THREE.Vector3(dx, 0, dz) } }, vertexShader: SPRAY_V, fragmentShader: SPRAY_F })); o.name = 'spray'; o.renderOrder = 3; W.add(o); };
  puffs(34, foot.x, pool + 0.1, foot.z, wide[2] * 0.52, 1.7, 3.0, spray * 1.25); puffs(18, fx - dz * oLedge, yLedge + 0.2, fz + dx * oLedge, wide[1] * 0.42, 0.95, 1.5, spray * 1.6);
  return { foot, at, n: [-dz, dx], along: [dx, dz], long, point, behind, high: H, top: (x, z) => topAt(near(x, z) / N * long), within: (x, z) => behind(x, z) + deepest[rowAt(near(x, z) / N * long)], edge: (x, z) => behind(x, z) + F[rowAt(near(x, z) / N * long) * rows + rows - 1][0], face, ledges, spot: (s, y, o = 0) => place(s, face(s, y)[0] + o, y), shade: (x, z) => { const d = -behind(x, z); return d < 0 ? 1 : 1 - smooth((d - 2) / 20); }, go: () => { U.uP.value[st.n++ % PULSES] = SKY.t.value; } };
}
