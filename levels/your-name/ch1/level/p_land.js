// The land under the flight of p_flight.js: wooded ridges, each with its spurs, the light on their edges and the dark in their
// folds; the round lake among them, torn open on one side; behind it the valley with its stepped rice fields and one road, and at
// the end of the valley the old house on its wall of stones, the wood close behind it. Everything lies in the flight's own
// measure: u metres on, v metres to the right. The land slides, so its paint goes by its own metres, never by the world's.
import * as THREE from 'three';
import { Kit, craft, mesh, box, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { water } from 'engine/water.js';
import { wave, rng, smooth, lerp, PI, TAU, S2 } from 'places/land.js';
import { homestead } from 'places/homes.js';
import { woodland } from 'places/woodland.js';
import { aired, inThisAir } from 'places/grove.js';
import { matsu } from 'places/conifers.js';
import { yard, STEPS } from './p_yard.js';

export const LOW = -74, CITY = 700, LAKE = 1440, LR = 122, KV = -10, END = 1890, YARD = -0.6;
export const loc = (u, v) => [(u - v) * S2, (u + v) * S2], uv = (x, z) => [(x + z) * S2, (z - x) * S2];
const WALL = END - 15;      // where the yard ends, towards us

// ---------------------------------------------------------------- how high it lies
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
// a mountain with spurs: ridge upon ridge, the smaller ones only where the larger one is high
const ridges = (u, v) => { let x = u / 210 + 0.5 * noise(u / 170, v / 170), y = v / 210 + 0.5 * noise(u / 170 + 9, v / 170 + 4), sum = 0, a = 1, w = 1; for (let o = 0; o < 5; o++) { let n = 1 - Math.abs(2 * noise(x + o * 7.3, y + o * 3.1) - 1); n *= n * w; w = Math.min(1, n * 2.1); sum += n * a; a *= 0.47; [x, y] = [(x * 0.8 - y * 0.6) * 2.05, (x * 0.6 + y * 0.8) * 2.05]; } return sum / 1.6; };
const shore = (u, v) => { const a = Math.atan2(v - KV, u - LAKE); return Math.hypot(u - LAKE, v - KV) - LR * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7) + 0.012 * Math.sin(a * 17 + 2)); };      // metres from the water's edge
const torn = (u, v) => { const a = Math.atan2(v - KV, u - LAKE); return smooth(1.6 - Math.abs(a - 1.25) * 1.5) * (0.75 + 0.25 * Math.sin(a * 23)) + 0.6 * smooth(1.2 - Math.abs(a + 2.2) * 2.2); };       // where its bank is bare earth: far right, and a little on this side
const MID = (u) => 12 * Math.sin(u / 70);
const valley = (u, v) => smooth((u - LAKE - LR - 4) / 40) * (1 - smooth((Math.abs(v - MID(u)) - 62 - 26 * noise(u / 60, v < 0 ? 3 : 8)) / 46)) * (1 - smooth((u - WALL + 6) / 14));      // 1 where the fields are
export const height = (u, v) => {
  const far = smooth((Math.abs(v) - 24) / 150), in1 = smooth((u - CITY + 30) / 170); let y = LOW - 3 + in1 * (7 + (54 + 62 * far) * ridges(u, v)), d = shore(u, v);
  y = lerp(LOW + 13 + 5 * noise(u / 40, v / 40), y, smooth((d - 14) / 95)); if (d < 26) y = Math.max(y, LOW + 11 + 20 * torn(u, v) * smooth((d + 1) / 9)); if (d < 7) y = lerp(LOW + 2, y, smooth((d + 3) / 10));
  const k = valley(u, v); if (k > 0) { const t = (u - LAKE - LR) / (WALL - LAKE - LR), floor = LOW + 12 + 46 * t * t * (0.7 + 0.3 * t) + 9 * smooth((Math.abs(v - MID(u)) - 26) / 50) + 2.4 * noise(u / 34, v / 34); y = lerp(y, floor, k); }
  // the shoulder the yard lies on: a step of eleven metres at the wall, going out on both sides into the slope; behind it up to the wood
  const w = Math.max(0, Math.abs(v - 12) - 56), side = smooth(1 - w / 120), step = 11 * smooth(1 - w / 26); if (u < WALL + 2) y = lerp(y, YARD - 11, side * smooth(1 - (WALL - u) / 48)); else y = lerp(y, YARD - 0.8 - (11 - step), side); if (u > END + 40) y += smooth(1 - (Math.max(0, Math.abs(v - 34) - 50) - 40 * noise(u / 60, v / 44)) / 210) * (30 + 34 * noise(u / 70 + 2, v / 52)) * smooth((u - END - 40) / 110);
  return y; };

// ---------------------------------------------------------------- its paint: crowns of trees from above, fields in steps
const PAINT = `{ vec2 q = vec2(dot(p, vec2(${S2})), dot(p, vec2(${-S2}, ${S2}))); float far = length(vViewPosition), near = 1.0 - smoothstep(200.0, 800.0, far);
  vec2 s = p / 6.2, i = floor(s), f = fract(s), to = vec2(0.0); float m = 9.0, id = 0.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 n = vec2(float(a), float(b)), o = n + 0.12 + 0.76 * vec2(gH(i + n), gH(i + n + 17.0)) - f; float e = dot(o, o) * (0.8 + 0.5 * gH(i + n + 31.0)); if (e < m) { m = e; to = o; id = gH(i + n + 5.0); } }
  float dome = sqrt(max(0.0, 1.0 - 1.5 * m)), cedar = smoothstep(0.42, 0.62, gN(p * 0.021 + 3.0) * 0.7 + gN(p * 0.09) * 0.3), leaf = gN(p * 1.3) * 0.6 + gN(p * 3.1) * 0.4;
  vec3 wood = c * mix(vec3(1.0), vec3(0.62, 0.80, 0.86), cedar) * mix(1.0, (0.40 + 0.78 * dome) * (0.80 + 0.42 * id) * (0.62 + 0.76 * leaf), 0.35 + 0.65 * near); wood = mix(wood, wood * vec3(1.35, 1.16, 0.62), step(0.86, id) * (1.0 - cedar) * near);
  // (rice on terraces: every step follows the height, winds with it and is as long as the slope lets it; its front is a bank of grass, lit at the lip and dark at the foot. All of it was planted in the same weeks: one green, going over
  // into the next one slowly, and here and there a few fields side by side that still stand under water)
  float st = vField.y / 2.1 + 1.5 * gN(q * 0.017) + 0.5 * gN(q * 0.052), row = floor(st), up = fract(st), aa = fwidth(st) + 1e-4, cell = q.y / (38.0 + 34.0 * gH(vec2(row, 2.0))) + gH(vec2(row, 7.0)) * 9.0, id_ = floor(cell), k = gH(vec2(row, id_)), cut = min(fract(cell), 1.0 - fract(cell)) * 50.0, high = 0.20 + 0.16 * gN(q * 0.045 + 5.0);
  float ripe = gN(vec2(q.x * 0.012, q.y * 0.016) + 3.0) * 0.66 + k * 0.34, rows_ = up * 24.0, lines = (1.0 - smoothstep(0.25, 0.6, fwidth(rows_))) * (sin(rows_ * 6.2832) + 1.2 * (gN(vec2(rows_ * 2.0, q.y * 2.6)) - 0.5)), wet = step(0.79, gN(vec2(row * 0.34, id_ * 0.8 + row * 0.2) + 11.0) * 0.8 + k * 0.3);
  vec3 rice = mix(vec3(0.17, 0.40, 0.055), vec3(0.36, 0.53, 0.10), smoothstep(0.22, 0.74, ripe)) * (0.93 + 0.14 * k) * (0.94 + 0.12 * gN(p * 0.32)) * mix(vec3(1.0), mix(vec3(0.62, 0.76, 0.72), vec3(1.16, 1.12, 1.02), 0.5 + 0.42 * lines), 1.0 - smoothstep(70.0, 150.0, far)); float deep = smoothstep(0.62, 1.0, up); rice *= 0.90 + 0.22 * gN(vec2(q.x * 0.05, q.y * 0.012) + 7.0); rice = mix(rice, mix(mix(vec3(0.62, 0.83, 1.02), vec3(0.98, 1.02, 1.06), smoothstep(0.52, 0.70, gN(p * 0.035 + 4.0))) * (1.0 - 0.62 * deep), rice, 0.10 + 0.16 * lines), wet); rice *= 1.0 - 0.46 * smoothstep(0.80, 1.0, up);
  vec3 turf_ = mix(vec3(0.055, 0.15, 0.04), vec3(0.40, 0.53, 0.12), smoothstep(0.1, 1.0, up / high)) * (0.62 + 0.76 * leaf); float bank = 1.0 - smoothstep(high, high + 1.5 * aa, up), path = 1.0 - smoothstep(0.35, 0.35 + 1.5 * fwidth(q.y), cut); rice = mix(rice, turf_, max(bank, 0.75 * path)); rice = mix(rice, mix(vec3(0.15, 0.33, 0.06), vec3(0.31, 0.46, 0.11), gN(p * 0.11)) * (0.62 + 0.76 * leaf), smoothstep(${(WALL - 19).toFixed(1)}, ${(WALL - 15).toFixed(1)}, q.x - ${(1000 * S2).toFixed(3)}));
  float in_ = smoothstep(0.55, 0.62, vField.x + 0.25 * (gN(p * 0.06) - 0.5)); c = mix(wood, rice, in_); bump = to * 1.25 * near * (1.0 - in_) * dome;
  float raw = vField.z; c = mix(c, vec3(0.36, 0.22, 0.13) * (0.6 + 0.6 * gN(vec2(q.x + q.y, vField.y * 2.0) * 0.5) + 0.2 * leaf), raw); bump *= 1.0 - raw; rough = 1.0; }`;
const landMat = () => { const m = groundMat(PAINT, { name: 'land under the flight' }), was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); s.vertexShader = s.vertexShader.replace('(modelMatrix * vec4(position, 1.0)).xyz', 'position; vField = field').replace('#include <common>', '#include <common>\nattribute vec3 field; varying vec3 vField;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vField;'); }; return m; };

// `goes(o, u)`: whatever ends at u is not drawn once we are past it; `hills`: the country before it (highlands.js), whose light and air it shares
export function* land(W, { goes, hills }) {
  const { air, sun, cut } = hills;
  const r = rng(77), U0 = 1325, U1 = END + 300, S = 5, nu = Math.round((U1 - U0) / S), nv = 172, V0 = -nv * S / 2, G = new Float32Array((nu + 5) * (nv + 5)), g = (i, j) => G[(i + 2) * (nv + 5) + j + 2];
  for (let i = -2; i <= nu + 2; i++) { for (let j = -2; j <= nv + 2; j++) G[(i + 2) * (nv + 5) + j + 2] = cut(U0 + i * S, V0 + j * S, height(U0 + i * S, V0 + j * S)); if (i % 60 === 0) yield; }
  const on = (u, v) => { const a = (u - U0) / S, b = (v - V0) / S, i = Math.max(0, Math.min(nu - 1, Math.floor(a))), j = Math.max(0, Math.min(nv - 1, Math.floor(b))), f = a - i, h = b - j; return lerp(lerp(g(i, j), g(i + 1, j), f), lerp(g(i, j + 1), g(i + 1, j + 1), f), h); };
  // the ground, in bands across the flight
  const DARK = new THREE.Color(0x1c4a30), GREEN = new THREE.Color(0x3f7c3a), LIT = new THREE.Color(0x8fb552), c = new THREE.Color(), mat = aired(landMat(), air), BAND = 40, HOMES = [];
  for (let i0 = 0; i0 < nu; i0 += BAND) { const n = Math.min(BAND, nu - i0), P = [], N = [], C = [], F = [], I = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= nv; j++) { const a = i0 + i, u = U0 + a * S, v = V0 + j * S, y = g(a, j), [x, z] = loc(u, v), du = (g(a + 1, j) - g(a - 1, j)) / (2 * S), dv = (g(a, j + 1) - g(a, j - 1)) / (2 * S), [gx, gz] = loc(-du, -dv), l = Math.hypot(gx, 1, gz); P.push(x, y, z); N.push(gx / l, 1 / l, gz / l);
      const edge = y - (g(a + 2, j) + g(a - 2, j) + g(a, Math.min(nv + 2, j + 2)) + g(a, j - 2)) / 4; c.copy(GREEN).lerp(edge > 0 ? LIT : DARK, Math.min(1, Math.abs(edge) / (edge > 0 ? 4.2 : 3.0)) * (edge > 0 ? 0.8 : 0.85)); C.push(c.r * 0.6, c.g * 0.6, c.b * 0.6); const d = shore(u, v); F.push(valley(u, v), y, d > -8 && d < 24 ? smooth(torn(u, v) * 2.2 - 0.5) * (1 - smooth((d - 7) / 9)) : 0);
      if (i < n && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } }
    const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); B.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); B.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); B.setAttribute('field', new THREE.Float32BufferAttribute(F, 3)); B.setIndex(I); const o = mesh(B, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = 'mountains'; W.add(o); goes([o], U0 + (i0 + n) * S); yield; }
  // the lake: still water, deep blue where one looks down into it, and further off the sky and the hills in it (p_flight.js says what: reflects)
  { const o = water(2 * (LR + 16), 2 * (LR + 16), { deep: 0x1f5a4e, clear: 0.62, ripple: 0.03, mirror: 0.92, rides: true, name: 'round lake' }), [x, z] = loc(LAKE, KV); o.geometry = new THREE.CircleGeometry(LR + 16, 72).rotateX(-PI / 2); o.name = 'round lake'; W.add(o, x, z, { y: LOW + 8.5 }); goes([o], LAKE + LR + 20); }
  // ---- the road: out of the hills, round the water, up through the fields in bends, along the foot of the wall
  const strip = (pts, wide, col, lift, name) => { const c = new THREE.CatmullRomCurve3(pts.map(([u, v]) => new THREE.Vector3(u, 0, v))), n = Math.round(c.getLength() / 3), P = [], C = [], I = [], K = [[-0.5, 1.25], [-0.44, 1.25], [-0.43, 1], [0.43, 1], [0.44, 1.25], [0.5, 1.25]], w = new THREE.Color(col); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), t = c.getTangentAt(i / n); let y = -1e9; for (const e of [-0.5, 0, 0.5]) y = Math.max(y, on(q.x - t.z * e * wide, q.z + t.x * e * wide)); for (const [e, k] of K) { const [x, z] = loc(q.x - t.z * e * wide, q.z + t.x * e * wide); P.push(x, y + lift, z); C.push(w.r * k, w.g * k, w.b * k); } if (i < n) for (let j = 0; j < 5; j++) { const a = i * 6 + j; I.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); const m = groundMat('{ c *= 0.92 + 0.12 * gN(p * 0.8); }', { name: 'land road' }); m.side = THREE.DoubleSide; aired(m, air); const o = mesh(G, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); goes([o], END + 90); return c; };
  const E = LAKE + LR, ROAD = [[E - 60, -128], [E - 14, -92], [E + 22, -34], [E + 40, 28], [E + 74, 62], [E + 112, 40], [E + 132, -10], [E + 164, -56], [E + 204, -50], [E + 226, 0], [E + 244, 52], [WALL - 26, 78], [WALL - 12, 40], [WALL - 11, 0], [WALL - 12, -50], [WALL - 2, -96]], road = strip(ROAD, 6.5, 0xb9bab6, 0.5, 'the road up the valley'); strip([[E + 74, 62], [E + 100, 84], [E + 150, 74], [E + 190, 58], [E + 244, 52]], 4.2, 0xb4ae9e, 0.45, 'a lane'); strip([[E + 22, -34], [E + 66, -44], [E + 100, -34], [E + 132, -10]], 4.2, 0xb4ae9e, 0.45, 'a lane'); yield;
  const rd = road.getSpacedPoints(160), byRoad = (u, v) => { let m = 1e18; for (const q of rd) { const x = q.x - u, z = q.z - v, d = x * x + z * z; if (d < m) m = d; } return Math.sqrt(m); }, at = (o, u, v, y, ry = 0) => { const [x, z] = loc(u, v); W.add(inThisAir(o, air), x, z, { y, ry }); return o; };
  // farmhouses beside it, their backs to the slope
  { const ROOF = [0x4a5560, 0x3f7a5c, 0x54606a, 0x6a4a40, 0x3c4a58], L = []; for (let i = 0; i < 400 && L.length < 17; i++) { const u = E + 16 + r() * (WALL - E - 60), v = MID(u) + (r() - 0.5) * 170, d = byRoad(u, v); if (d < 9 || d > 26 || valley(u, v) < 0.3 || L.some(q => Math.hypot(q[0] - u, q[1] - v) < 17)) continue; L.push([u, v]); HOMES.push([u, v]); const o = homestead({ kind: i % 3 ? 'long' : 'low', seed: 1 + i % 4, roof: ROOF[i % 5], plain: true }); o.scale.setScalar(1.15); at(o, u, v, on(u, v) + 0.3, PI * (1.1 + r() * 0.4)); goes([o], u + 10); } }
  yield;
  // ---- the wood: near the flight every tree is there, further out the painted ground does it
  { const w = yield* woodland(air, { u0: U0, u1: U1 - 6, v0: -424, v1: 424, on, seed: 9, sun, near: 200, size: (u) => lerp(1, 2.5, smooth((u - 1330) / 500)), eyes: Array.from({ length: 22 }, (_, i) => [1000 + i * 40, 12, 0]),
      free: (u, v) => shore(u, v) < 5 || on(u, v) < LOW + 5 || valley(u, v) > 0.35 || (u > WALL - 10 && u < END + 44 && Math.abs(v - 12) < 62) || byRoad(u, v) < 6 ? 0 : 1, limit: (u, v) => u < END && Math.abs(v) < 16 ? -9 : 1e9,
      more: (put, q) => { for (const [u, v] of HOMES) for (let i = 0, n = 5 + q() * 5; i < n; i++) { const a = (q() - 0.5) * 2.6, d = 10 + q() * 7, x = u + Math.cos(a) * d, z = v + Math.sin(a) * d; if (byRoad(x, z) > 5 && !(x > WALL - 90 && Math.abs(z) < 34) && !HOMES.some(h => Math.hypot(h[0] - x, h[1] - z) < 8.5)) put(x, z, 5 + q() * 5); } } }); W.add(w.group, 0, 0, { ry: -PI / 4 }); } yield;
  // ---- the end of the valley: the wall of stones, the yard on it, the old house with its green roofs, a pine, the wood behind
  // (dry stones, laid by hand: large below, small above, no two corners square, dark in the joints and at the foot, moss where the wet runs down)
  { const k = new Kit(6), q = rng(4), len = 116, TOP = YARD + 0.72, LOWEST = YARD - 10.4, wet_ = (x) => wave(x, 3, 0.35, 2), BACK = new THREE.BoxGeometry(len, 11, 0.5); k.add(BACK, 0x34332c, FLAT, 0, YARD - 5.2, 0.3, { rx: -0.16 });
    for (let y = LOWEST; y < TOP - 0.1;) { const t = (y - LOWEST) / (TOP - LOWEST), h = Math.min(TOP - y, lerp(1.05, 0.62, t) * (0.86 + 0.3 * q())); for (let x = -len / 2 - q(); x < len / 2;) { const w = h * (1.0 + 1.5 * q()), mid = x + 12 + w / 2; if (y > LOWEST + 1.3 || mid + w / 2 < STEPS[0] - 0.3 || mid - w / 2 > STEPS[1] + 0.3) { const S = new THREE.BoxGeometry(w * 0.95, h * 0.93, 1.1), P = S.attributes.position, J = Array.from({ length: 8 }, () => [(q() - 0.5) * 0.17 * h, (q() - 0.5) * 0.15 * h, q() * 0.24]); for (let i = 0; i < P.count; i++) { const n = (P.getX(i) > 0 ? 1 : 0) + (P.getY(i) > 0 ? 2 : 0) + (P.getZ(i) > 0 ? 4 : 0), e = J[n]; P.setXYZ(i, P.getX(i) + e[0], P.getY(i) + e[1], P.getZ(i) + (n > 3 ? e[2] : 0)); } S.computeVertexNormals();
        const moss = wet_(mid) + 0.45 * (1 - t) - 0.42 + 0.34 * q() > 0.56, col = moss ? [0x717459, 0x7c7d5c, 0x67704f][Math.floor(q() * 3)] : [0x9c968b, 0x8a857c, 0xaaa497, 0x77736e, 0x8c8a78, 0x968a7a][Math.floor(q() * 6)]; k.add(S, col, FLAT, x + w / 2, y + h / 2, (TOP - y) * 0.16, { rz: (q() - 0.5) * 0.06, rx: -0.12, tint: (X, Y) => (Y > 0 ? 1.08 : 0.72) * (0.72 + 0.32 * t) }); } x += w; } y += h * 0.99; } const o = craft(k.geo(0)); o.name = 'the wall of stones'; at(o, WALL, 12, 0, -PI * 0.75);
    const BUSH = [[END - 10, 24, 1.7], [END - 8, 33, 1.5], [END + 12, 26, 2.0], [END - 2, -26, 1.6], [END + 4, -20, 1.9], [END + 12, -12, 2.0], [END - 11, 42, 1.8]];
    yield* yard(W, { air, loc, wall: WALL, y: YARD, on, shade: [...BUSH.map(([u, v, k]) => [u - WALL, v, 1.5 * k]), [END + 8 - WALL, 21, 4]] });
    const hs = homestead({ kind: 'long', seed: 5, roof: 0x3f8a68 }), two = homestead({ kind: 'low', seed: 2, roof: 0x4aa080 }); hs.scale.setScalar(2.3); two.scale.setScalar(2.1); at(hs, END + 27, 8, YARD, PI * 1.25); at(two, END + 29, 38, YARD, PI * 1.25);
    at(matsu({ seed: 3, height: 9, lean: 0.55, bole: 0.34, wide: 4.2 }), END + 8, 21, YARD, 1); const bush = [M.makeBush({ seed: 2, hue: 0.14 }), M.makeAzalea({ seed: 1 })]; BUSH.forEach(([u, v, s], i) => { const o = bush[i % 2].clone(); o.scale.setScalar(s); at(o, u, v, YARD, i); }); }
  yield;
}
