// Two commuter trains side by side, as at the end of the film: silver cars with a coloured band under the windows and a thin
// one over them, doors with tall panes and the green running man on the glass, long benches, racks, rows of white strap handles.
// The roofs are off (only their ribs stand), so that one looks in from above. The floor is the way. Every car is straight; where
// the way swings, the next car stands at a slight angle and a bellows joins the two. Outside, the yard, the masts, a wall with
// cherry trees on it and the city run backward, and slow down before the door opens.
//
//   const T = yield* trains(W, b0, b1, { time: 'morning' })     morning   sun, cherry blossom       evening   dark, lamps drawn out into streaks
//     see     the beat they see each other: the glass lights up from the two doors between them outward (leave out: nothing)
//     open    the beat the door at the far end opens: the line is through it 0.7 beats later, on a stretch without taps, and comes
//             out on a platform (leave out: no door, the train runs on past b1)
//     beside  a second train, moved by (-beside, +beside) in x and z, which is to the right (12.4; false: only this one). The other line: beside: -12.4
//     part    from here on the second train falls back along its track and out of the picture (b1)
//     bloom   false: bare trees along the track, no blossom
//     seat, stripe      the colours of this one (blue, orange)      seat2, stripe2   of the other (red, yellow)
//   Gives back { at(s, r), sOf(b), slip(b) }: a point s metres along the track and r to its right; where on it the line is; how far the second train has fallen back
// Give the place a light of its own: light.morning by day, light.evening after dark.
import * as THREE from 'three';
import { Kit, craft, box, rod, tube, sheet as skinOf, mesh, glow, once, rng, held, tween, ease, clamp, canvasTex, METAL, CLOTH, PAINT } from 'models/core.js';
import { corners, ring, smooth, PI, S2 } from './land.js';
import { way } from './way.js';
import { groundMat } from '../engine/ground.js';
import { towers } from './city.js';
import { motes } from './air.js';
import { makeCherry, makeBareTree, lightShade } from 'models/plants.js';
import { P, START, MPB, posAt } from '../engine/path.js';

// metres. HALF: from the middle to the inside of a wall; ROOM: what the line needs from the middle of its way to a wall that
// stands at 45 degrees to it (a late tap before a corner puts it off in both directions at once)
const HALF = 7.5, T = 0.24, TOP = 3.62, ROOM = 3.2, GAP = 2.6, CAR = 28, SEAT = 1.4, DOOR = 2.5, SILL = 1.42, HEAD = 3.02, PIPE = 3.36, BED = -2.0;

// ---------------------------------------------------------------- where the cars stand
// Straight cars of one length, laid so that the way keeps to the middle of them: from the far end backward, each at a small
// angle to the last. A few hundred little steps downhill; the same beats give the same train every time
function lay(a, e, exit) {
  const Q = []; for (let b = a; b <= e + 1e-6; b += 0.05) Q.push(posAt(Math.max(START, b))); const A = Q[0], E = Q[Q.length - 1], D = Math.hypot(E.x - A.x, E.z - A.z), dx = (E.x - A.x) / D, dz = (E.z - A.z) / D;
  const q = Q.map(p => [(p.x - E.x) * dx + (p.z - E.z) * dz, (p.z - E.z) * dx - (p.x - E.x) * dz]).reverse(), n = Math.max(1, Math.round(D / CAR)), L = D / n, V = new Array(n + 1).fill(0), lim = HALF - ROOM, most = 0.26;
  const nodes = () => { let u = 0, r = V[0]; const N = [[u, r]]; for (let i = 1; i <= n; i++) { u -= Math.cos(V[i]) * L; r -= Math.sin(V[i]) * L; N.push([u, r]); } return N; };
  const cost = () => { const N = nodes(); let s = exit ? 40 * Math.max(0, Math.abs(V[0]) - 0.9) ** 2 : 0, k = 0; for (const [u, r] of q) { while (k < n - 1 && u < N[k + 1][0]) k++; const d = (r - N[k][1]) * Math.cos(V[k + 1]) - (u - N[k][0]) * Math.sin(V[k + 1]), o = Math.max(0, Math.abs(d) - lim); s += o * o * 30 + d * d * 0.002; }
    for (let i = 2; i <= n; i++) { const w = V[i] - V[i - 1]; s += w * w * 100 + Math.max(0, Math.abs(w) - most) ** 2 * 2e5; } return s; };
  let best = cost(); for (const st of [0.3, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005]) for (let it = 0, on = true; on && it < 80; it++) { on = false; for (let i = 0; i <= n; i++) for (const g of [-1, 1]) for (const tail of [0, 1]) { const was = V.slice(); if (tail && i) for (let j = i; j <= n; j++) V[j] += g * st; else V[i] += g * st * (i ? 1 : 10); const s = cost(); if (s < best - 1e-6) { best = s; on = true; } else for (let j = 0; j <= n; j++) V[j] = was[j]; } }
  const N = nodes().map(([u, r]) => ({ x: E.x + dx * u - dz * r, z: E.z + dz * u + dx * r })).reverse(), turn = V.slice(1).reverse().map(v => Math.atan2(dx * Math.cos(v) - dz * Math.sin(v), dz * Math.cos(v) + dx * Math.sin(v)));
  return { N, turn, n, L, long: L - GAP };                      // N: the joints, first to last; turn[i]: the way car i looks
}
// the track: the same line with its corners rounded. at(s, r): s metres along it from its rear end, r to the right
function track({ N, turn, n, L }) {
  const len = n * L, raw = (s) => { const i = clamp(Math.floor(s / L), 0, n - 1), d = s - i * L; return [N[i].x + Math.sin(turn[i]) * d, N[i].z + Math.cos(turn[i]) * d]; }, X = [], A0 = -60, H = 1.5, C = Math.ceil((len + 160) / H);
  for (let i = 0; i <= C; i++) { let x = 0, z = 0; for (let k = -6; k <= 6; k++) { const p = raw(A0 + (i + k) * H * 0.9 + i * H * 0.1); x += p[0]; z += p[1]; } X.push([x / 13, z / 13]); }
  const at = (s, r = 0) => { const t = clamp((s - A0) / H, 0, C - 1.001), i = Math.floor(t), k = t - i, p = X[i], q = X[i + 1], u = X[Math.max(0, i - 1)], v = X[Math.min(C, i + 2)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), dx = (v[0] - u[0]) / l, dz = (v[1] - u[1]) / l, over = (s - A0) / H - t; return { x: p[0] + (q[0] - p[0]) * (k + over) - dz * r, z: p[1] + (q[1] - p[1]) * (k + over) + dx * r, ry: Math.atan2(dx, dz) }; };
  const near = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < X.length; i++) { const w = (X[i][0] - x) ** 2 + (X[i][1] - z) ** 2; if (w < d) { d = w; k = i; } } return A0 + k * H; }; return { at, near, len };
}

// ---------------------------------------------------------------- what a car is made of. z along it, x across, both sides alike
const HELP = `float kH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1, 0)), f.x), mix(kH(i + vec2(0, 1)), kH(i + vec2(1, 1)), f.x), f.y); }`;
const go = held({ value: 0 }), rush = held({ value: 1 });        // how far the world outside has run back, in metres; how fast it runs (1: at full speed)
// a skin painted in the car's own metres (q), outside and inside of the same sheet
function painted(name, paint, { uniforms = {}, ground = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6 }); if (ground) m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'car ' + name;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms, { uGo: go }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = position; vM = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ, vM; uniform vec3 band; uniform float uGo, LONG;\n${HELP}`).replace('#include <color_fragment>', `#include <color_fragment>\n vec3 c = vec3(0.6), light = vec3(0.0); float rough = 0.6, metal = 0.0; { vec3 q = vQ; float fine = 1.0 - smoothstep(16.0, 60.0, length(vViewPosition)), out_ = vM.x * q.x; ${paint} } diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += light;'); };
  return m;
}
const WALL = `float bay = LONG * 0.33, dz = min(abs(q.z), abs(abs(q.z) - bay)), door = step(dz, ${(DOOR / 2 + 0.02).toFixed(2)});
  if (out_ > 0.5) { // brushed steel, two bands, a drip of dirt under the sills; light from the passing houses slides along it
    c = vec3(0.60, 0.61, 0.63) * (0.93 + 0.09 * kN(vec2(q.z * 0.5, q.y * 38.0)) * fine + 0.05 * kN(q.zy * 0.7)); rough = 0.34; metal = 0.45;
    float rib = step(q.y, 0.36) + step(3.34, q.y); c *= 1.0 - 0.10 * rib * step(0.5, fract(q.y * 7.0)) * fine;
    float low = smoothstep(0.40, 0.42, q.y) * smoothstep(0.98, 0.96, q.y), thin = smoothstep(3.16, 3.18, q.y) * smoothstep(3.32, 3.30, q.y); c = mix(c, band, max(low, thin)); c = mix(c, band * 1.35 + 0.05, smoothstep(0.80, 0.82, q.y) * low); if (low + thin > 0.5) { metal = 0.05; rough = 0.4; }
    c *= 1.0 - 0.5 * smoothstep(0.035, 0.0, abs(dz - ${(DOOR / 2 + 0.07).toFixed(2)})) * step(q.y, 3.3);
    float run = pow(0.5 + 0.5 * sin((q.z + uGo) * 0.21), 14.0) + 0.6 * pow(0.5 + 0.5 * sin((q.z + uGo) * 0.083 + 1.7), 24.0); light = vec3(1.0, 0.82, 0.55) * run * 0.34 * smoothstep(0.9, 1.5, q.y) * smoothstep(3.2, 2.4, q.y) * (0.6 + 0.4 * kN(vec2(q.z * 0.3, q.y * 9.0)));
  } else if (out_ < -0.5) { // cream panels, over the windows a row of notices, doors of bare steel
    c = vec3(0.78, 0.77, 0.73) * (0.97 + 0.04 * kN(q.zy * 1.3)); rough = 0.45; if (q.y < 0.34) c *= 0.42; if (door > 0.5) { c = vec3(0.62, 0.64, 0.67) * (0.95 + 0.08 * kN(vec2(q.z * 0.6, q.y * 30.0)) * fine); metal = 0.4; rough = 0.35; }
    float n = floor(q.z / 1.24), f = fract(q.z / 1.24); if (q.y > 3.14 && q.y < 3.56 && f > 0.05 && f < 0.95 && door < 0.5) { float h = kH(vec2(n, sign(q.x) + 4.0)), g = fract(h * 7.3); vec3 a = 0.55 + 0.24 * cos(6.28 * (vec3(0.0, 0.33, 0.62) + h)); c = mix(a, vec3(0.86), step(0.52, f) * step(0.35, g) * 0.85 + 0.12); c = mix(c, vec3(0.2, 0.22, 0.28), step(0.7, kN(vec2(q.z * 22.0, floor(q.y * 14.0) * 3.0))) * step(0.52, f) * fine * 0.7); }
    if (q.y > 3.06 && q.y < 3.2 && door > 0.5) { c = vec3(0.10, 0.12, 0.16); light = vec3(0.5, 0.9, 0.6) * step(0.55, kN(vec2(q.z * 9.0, 3.0))) * step(0.3, fract(q.y * 12.0)) * 0.7; }
  } else { c = vec3(0.16, 0.17, 0.19); rough = 0.5; }`;
const FLOOR = `float bay = LONG * 0.33, dz = min(abs(q.z), abs(abs(q.z) - bay)), wide = ${HALF.toFixed(2)} - abs(q.x); c = vec3(0.47, 0.475, 0.50) * (0.94 + 0.07 * kN(q.xz * 0.8)); c *= 1.0 + 0.16 * (step(0.70, kH(floor(q.xz * 11.0))) - 0.3) * fine; rough = 0.38;
  c = mix(c, vec3(0.36, 0.37, 0.42), smoothstep(1.72, 1.66, wide)); float yel = step(dz, ${(DOOR / 2 - 0.1).toFixed(2)}) * step(0.10, wide) * step(wide, 0.62); vec2 k = fract(q.xz * 8.0) - 0.5; c = mix(c, vec3(0.80, 0.58, 0.07) * (0.86 + 0.3 * smoothstep(0.30, 0.2, length(k)) * fine), yel); if (wide < 0.10) { c = vec3(0.55); metal = 0.5; }`;

const rect = (H, x0, y0, x1, y1, r) => { const h = new H(); h.moveTo(x0 + r, y0); h.lineTo(x1 - r, y0); h.quadraticCurveTo(x1, y0, x1, y0 + r); h.lineTo(x1, y1 - r); h.quadraticCurveTo(x1, y1, x1 - r, y1); h.lineTo(x0 + r, y1); h.quadraticCurveTo(x0, y1, x0, y1 - r); h.lineTo(x0, y0 + r); h.quadraticCurveTo(x0, y0, x0 + r, y0); return h; };
// a flat sheet with holes, t thick, standing along z; its outer face at x
const slab = (shape, t, x) => { const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 3 }), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { p.setXYZ(i, x - p.getZ(i), p.getY(i), p.getX(i)); n.setXYZ(i, -n.getZ(i), n.getY(i), n.getX(i)); } return g; };
const join = (list, flip = false) => { const P = [], N = [], I = []; for (const g of list) for (const s of [1, -1]) { const p = g.attributes.position, n = g.attributes.normal, k = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) * s, p.getY(i), p.getZ(i) * s); N.push(n.getX(i) * s, n.getY(i), n.getZ(i) * s); } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) I.push(k + (g.index ? g.index.getX(i) : i)); }      // (the other side is this one turned half round)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; };
const panes = (long) => { const bay = long * 0.33, mid = bay / 2, half = (bay - DOOR) / 2 - 0.62, end = [bay + DOOR / 2 + 0.55, long / 2 - 0.55]; return { bay, doors: [-bay, 0, bay], win: [...[-mid, mid].flatMap(m => [[m - half, m - half + (half * 2 - 0.14) * 0.62], [m - half + (half * 2 - 0.14) * 0.62 + 0.14, m + half]]), end, [-end[1], -end[0]]], benches: [[-mid, bay - DOOR - 0.55, 7], [mid, bay - DOOR - 0.55, 7], [(bay + DOOR / 2 + long / 2) / 2, long / 2 - bay - DOOR / 2 - 0.5, 3], [-(bay + DOOR / 2 + long / 2) / 2, long / 2 - bay - DOOR / 2 - 0.5, 3]] }; };

function shell(long) {
  return once('car shell' + long.toFixed(2), () => { const { doors, win } = panes(long), s = new THREE.Shape(), z = long / 2, D = DOOR / 2; s.moveTo(-z, -0.42); s.lineTo(z, -0.42); s.lineTo(z, TOP); s.lineTo(-z, TOP); s.lineTo(-z, -0.42);
    for (const d of doors) s.holes.push(rect(THREE.Path, d - D, 0.0, d + D, 3.2, 0.08)); for (const [a, b] of win) s.holes.push(rect(THREE.Path, a, SILL, b, HEAD, 0.2)); const L = [slab(s, T, HALF + T)];
    for (const d of doors) for (const k of [-1, 1]) { const m = d + k * D / 2, w = D / 2 - 0.012, l = rect(THREE.Shape, m - w, 0.01, m + w, 3.19, 0.03); l.holes.push(rect(THREE.Path, m - 0.40, 1.2, m + 0.40, 2.86, 0.14)); L.push(slab(l, 0.09, HALF + 0.17)); } return join(L); });
}
const quad = (x, z0, z1, y0, y1) => { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(PI / 2).translate(x, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
const glassGeo = (long) => once('car glass' + long.toFixed(2), () => { const { doors, win } = panes(long); return join([...win.map(([a, b]) => quad(HALF + 0.12, a, b, SILL, HEAD)), ...doors.flatMap(d => [-1, 1].map(k => quad(HALF + 0.125, d + k * DOOR / 4 - 0.4, d + k * DOOR / 4 + 0.4, 1.2, 2.86)))]); });
// the notice on the door panes: somebody running for a door that is shutting
const NOTICE = () => once('car notice', () => { const t = canvasTex(256, 256, (g) => { const r = (x, y, w, h, q) => { g.beginPath(); g.roundRect(x, y, w, h, q); }; const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#cfe6f4'); l.addColorStop(0.45, '#cfe9d6'); l.addColorStop(1, '#eaf3f2'); r(8, 8, 240, 240, 18); g.fillStyle = l; g.fill();
    g.fillStyle = '#7d9cc8'; for (let i = 0; i < 9; i++) g.fillRect(38 + i * 20.5, 28, 15, 13); g.lineWidth = 7; g.strokeStyle = '#3a4048'; r(66, 60, 124, 122, 9); g.stroke(); g.lineWidth = 4; for (const x of [107, 149]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x, 182); g.stroke(); } for (const x of [76, 159]) { r(x, 74, 21, 40, 6); g.stroke(); }
    g.strokeStyle = g.fillStyle = '#3fa56c'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(134, 84, 12, 0, 7); g.fill(); g.lineWidth = 15; g.beginPath(); g.moveTo(127, 106); g.lineTo(119, 136); g.stroke(); g.lineWidth = 9; for (const q of [[[126, 106], [106, 112], [94, 128]], [[126, 106], [142, 120], [156, 112]], [[119, 138], [136, 152], [134, 174]], [[117, 138], [104, 156], [80, 160]]]) { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    g.fillStyle = '#d0555e'; for (const s of [1, -1]) { g.beginPath(); const x = s > 0 ? 84 : 172; g.moveTo(x + 16 * s, 134); g.lineTo(x, 122); g.lineTo(x, 130); g.lineTo(x - 14 * s, 130); g.lineTo(x - 14 * s, 138); g.lineTo(x, 138); g.lineTo(x, 146); g.fill(); } g.fillStyle = '#8a98a4'; for (const [y, w] of [[196, 120], [208, 170], [220, 130]]) g.fillRect(128 - w / 2, y, w, 5); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); });
const noticeGeo = (long) => once('car notices' + long.toFixed(2), () => { const P = [], N = [], U = [], I = []; for (const d of panes(long).doors) for (const s of [1, -1]) { const k = P.length / 3, z = d + DOOR / 4, x = HALF + 0.13; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x * s, 1.32 + v * 0.62, (z + (0.5 - u) * 0.62) * s); N.push(s, 0, 0); U.push(u, v); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; });

// the wall across the end of a car, open in the middle: open metres to each side
const portal = (open, up = 3.62) => once(`car end ${open}`, () => { const W = HALF + T, s = new THREE.Shape(), r = 0.7; s.moveTo(-W, -0.42); if (open > 1) { s.lineTo(-open, -0.42); s.lineTo(-open, up - r); s.quadraticCurveTo(-open, up, -open + r, up); s.lineTo(open - r, up); s.quadraticCurveTo(open, up, open, up - r); s.lineTo(open, -0.42); } s.lineTo(W, -0.42); s.lineTo(W, TOP - 0.1); s.quadraticCurveTo(W, 4.06, W - 0.72, 4.06); s.lineTo(-W + 0.72, 4.06); s.quadraticCurveTo(-W, 4.06, -W, TOP - 0.1); s.lineTo(-W, -0.42);
  if (open < 1) for (const [a, b, y] of [[-6.9, -2.6, 1.3], [-1.7, 1.7, 0.9], [2.6, 6.9, 1.3]]) s.holes.push(rect(THREE.Path, a, y, b, 3.1, 0.25));
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.08); });
// everything that stands still in a car and is not wall or bench: ends, the edge of the roof and its ribs, racks, pipes, what hangs under the floor
function fittings(long, ends) {
  return once(`car fittings ${long.toFixed(2)} ${ends}`, () => { const k = new Kit(3), Z = long / 2, { bay, benches } = panes(long), CREAM = 0xe6e4dd, STEEL = 0xc4cfdc, cove = skinOf('car cove' + long.toFixed(2), 5, 1, (u, v) => [HALF + T - 0.02 - 0.72 * (1 - Math.cos(u * PI / 2)), TOP - 0.02 + 0.42 * Math.sin(u * PI / 2), (v - 0.5) * long]);
    k.add(portal(ends[0]), CREAM, PAINT, 0, 0, Z - 0.08); k.add(portal(ends[1]), CREAM, PAINT, 0, 0, -Z + 0.08);
    for (const s of [1, -1]) { k.add(cove, 0xd4dae2, PAINT, 0, 0, 0, { ry: s > 0 ? 0 : PI }); k.add(box(0.12, 0.1, long, 0.02), CREAM, PAINT, s * (HALF - 0.5), 4.02, 0);
      k.add(box(0.11, 0.11, long - 0.4, 0.04), STEEL, METAL, s * (HALF - 1.78), PIPE, 0);
      for (const [z, w] of benches) { for (let i = 0; i < 4; i++) k.add(box(0.05, 0.05, w + 0.3, 0.01), STEEL, METAL, s * (HALF - 0.2 - i * 0.24), 3.12, z); for (const e of [-1, 1]) k.add(box(1.0, 0.09, 0.05, 0.01), STEEL, METAL, s * (HALF - 0.5), 3.08, z + e * (w / 2 + 0.05)); }
      k.add(box(0.5, 0.6, long * 0.3, 0.05), 0x3c4048, PAINT, s * (HALF - 0.5), -0.86, 0); for (const z of [-long * 0.36, long * 0.36]) { k.add(box(0.5, 0.5, 4.2, 0.08), 0x30343c, PAINT, s * (HALF - 1.0), -1.25, z); for (const e of [-1.3, 1.3]) k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 14).rotateZ(PI / 2), 0x4a4e57, METAL, s * (HALF - 1.1), BED + 0.66, z + e); } }
    if (ends[0] < 1) { const N = new THREE.Shape(), W = HALF + T; N.moveTo(-W, 0); N.lineTo(W, 0); N.quadraticCurveTo(W, 1.5, W - 1.4, 1.6); N.lineTo(-W + 1.4, 1.6); N.quadraticCurveTo(-W, 1.5, -W, 0); k.add(new THREE.ExtrudeGeometry(N, { depth: 1.3, bevelEnabled: false, curveSegments: 5 }).rotateX(PI / 2), 0xd9dde3, PAINT, 0, 0.9, Z); k.add(box(HALF * 2 - 1.6, 1.9, 0.14, 0.05), 0x1c2430, METAL, 0, 2.2, Z + 1.35, { rx: -0.12 }); for (const s of [1, -1]) k.add(box(1.0, 0.34, 0.1, 0.04), 0xfff6e0, PAINT, s * 5.2, 0.45, Z + 1.62); }      // the driver's place: a desk of steel behind a black pane
    for (const z of [-bay * 1.5, -bay / 2, bay / 2, bay * 1.5]) { const Q = []; for (let i = 0; i <= 8; i++) { const x = (i / 4 - 1) * (HALF - 0.5); Q.push([x, 4.03 + 0.5 * (1 - (x / (HALF - 0.5)) ** 2), 0]); } if (Math.abs(z) < Z - 0.5) { k.add(tube(Q, 0.06, 12, 5), 0xdfe4ea, PAINT, 0, 0, z); for (const s of [1, -1]) k.add(box(0.13, 4.2 - PIPE, 0.13, 0.03), CREAM, PAINT, s * (HALF - 1.78), (4.2 + PIPE) / 2, z); } }
    return k.geo(0); });
}
// the handles: a sleeve on the pipe, a belt, a rounded triangle
function strapGeo(long) {
  return once('car straps' + long.toFixed(2), () => { const k = new Kit(5), n = 18, tri = []; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + PI / 2, r = 0.155 + 0.05 * Math.cos(3 * (a - PI / 2)); tri.push([0, r * Math.sin(a) - 0.02, r * Math.cos(a) * 1.1]); }
    const g = tube(tri, 0.028, 12, 4, true), N = Math.floor((long - 1) / 0.66); for (const s of [1, -1]) for (let i = 0; i <= N; i++) { const z = -long / 2 + 0.5 + i * 0.66, x = s * (HALF - 1.78); k.add(box(0.15, 0.2, 0.12, 0.02), 0xe9ebee, PAINT, x, PIPE, z); k.add(box(0.025, 0.36, 0.07, 0.005), 0xd8d6cf, PAINT, x, PIPE - 0.26, z); k.add(g, 0xf0efe9, PAINT, x, PIPE - 0.6, z); } return k.geo(0); });
}
// a bench for n: every place a little hollow, a white wall at each end with a bent rail, poles up to the pipe
function bench(w, n, col) {
  return once(`car bench ${w.toFixed(2)} ${n} ${col}`, () => { const k = new Kit(9), X = HALF, F = X - SEAT, prof = [[F + 0.12, 0.42], [F, 0.62], [F + 0.05, 0.76], [F + 0.4, 0.80], [X - 0.42, 0.72], [X - 0.30, 0.80], [X - 0.20, 1.2], [X - 0.13, 1.40], [X - 0.02, 1.42]];
    const g = skinOf(`car seat ${w.toFixed(2)} ${n}`, n * 5, prof.length - 1, (u, v) => { const i = Math.round(v * (prof.length - 1)), [x, y] = prof[i], t = (u * n) % 1, e = u === 1 ? 0 : t, h = Math.pow(Math.sin(PI * e), 0.6); return [x + (i > 4 ? 0.05 : 0) * h, y - (i > 0 && i < 5 ? 0.06 * (h - 0.6) : 0) - (i === 7 ? 0.05 * (1 - h) : 0), (u - 0.5) * w]; }); k.add(g, col, CLOTH);
    k.add(box(0.1, 0.42, w, 0.02), 0xb9bcc2, PAINT, F + 0.3, 0.21, 0); const e = new THREE.Shape(); e.moveTo(X - 0.02, 0.3); e.lineTo(F - 0.05, 0.3); e.lineTo(F - 0.05, 1.3); e.quadraticCurveTo(F - 0.02, 2.1, F + 0.6, 2.1); e.lineTo(X - 0.02, 2.1); e.lineTo(X - 0.02, 0.3); const end = new THREE.ExtrudeGeometry(e, { depth: 0.07, bevelEnabled: false, curveSegments: 4 });
    for (const s of [-1, 1]) { k.add(end, 0xe4e2dc, PAINT, 0, 0, s * (w / 2 + 0.06) - 0.035); k.add(tube([[F - 0.09, 0.3, 0], [F - 0.1, 1.3, 0], [F + 0.02, 2.0, 0], [F - 0.2, 2.6, 0], [X - 1.78, PIPE, 0]], 0.042, 10, 5), 0xd3dae2, METAL, 0, 0, s * (w / 2 + 0.06)); }
    if (n > 4) for (const z of [-w * 0.2, w * 0.2]) k.add(tube([[F + 0.06, 0.72, 0], [F - 0.2, 1.2, 0], [F - 0.24, 2.4, 0], [X - 1.78, PIPE, 0]], 0.042, 10, 5), 0xd3dae2, METAL, 0, 0, z); return k.geo(0); });
}
// the pleats between two cars, and the plate one steps over: from the end of one to the end of the other
function bellows(a, b) {
  const V = [], C = [], I = [], F = 9, side = [[HALF - 0.05, 0.02], [HALF + 0.02, 1.3], [HALF + 0.02, 2.7], [HALF - 0.05, 3.5], [HALF - 0.3, 3.9], [HALF - 0.8, 4.0]], at = (p, x, z = 0) => [p.x + Math.cos(p.ry) * x, p.z - Math.sin(p.ry) * x];
  for (const s of [1, -1]) for (let i = 0; i <= F; i++) for (const [x, y] of side) { const t = i / F, o = i % 2 ? 0.16 : -0.1, X = s * (x + (y < 3.95 ? o : 0)), p = at(a, X), q = at(b, X); V.push(p[0] + (q[0] - p[0]) * t, y + (y > 3.95 ? o : 0), p[1] + (q[1] - p[1]) * t); const d = i % 2 ? 0.17 : 0.07; C.push(d, d * 1.02, d * 1.1); }
  const m = side.length; for (const h of [0, 1]) for (let i = 0; i < F; i++) for (let j = 0; j < m - 1; j++) { const k = h * (F + 1) * m + i * m + j; I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
  const k = V.length / 3; for (const [p, x] of [[a, -HALF], [a, HALF], [b, -HALF], [b, HALF]]) { const q = at(p, x); V.push(q[0], 0.012, q[1]); C.push(0.20, 0.21, 0.23); } I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- one train
// ends: [the last car's far end open so wide, or 0 for the driver's place]
function* train(W, C, K, { from = [0, 0], seat, stripe, sway, glass, day, exit }) {
  const G = [], n = C.n, long = C.long, half = C.L / 2, car = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), hers = from[0] !== 0;
  for (let i = 0; i < n; i++) { const c = { x: C.N[i].x + Math.sin(C.turn[i]) * half + from[0], z: C.N[i].z + Math.cos(C.turn[i]) * half + from[1], ry: C.turn[i] }; c.s = K.near(c.x - from[0], c.z - from[1]); c.m = new THREE.Matrix4().compose(v.set(c.x, 0, c.z), Q.setFromAxisAngle(up, c.ry), one).clone(); car.push(c); }
  // list: [car, matrix in the car or null]
  const put = (geo, mat, list, name, { shadow = true, solid = false } = {}) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([c, m], i) => im.setMatrixAt(i, m ? M.multiplyMatrices(car[c].m, m) : car[c].m)); im.castShadow = shadow; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); W.add(im); if (hers) im.frustumCulled = false; else if (solid) W.solids.add(im, W.cur, { fix: true }); G.push([im, list]); return im; };
  const all = car.map((_, i) => [i, null]), u = { band: { value: new THREE.Color(stripe) }, LONG: { value: long } }, wall = painted('wall', WALL, { uniforms: u }), floor = painted('floor', FLOOR, { uniforms: u, ground: true }), kit = craft(new THREE.BufferGeometry()).material;
  put(shell(long), wall, all, 'car wall', { solid: true }); put(once('car floor' + long.toFixed(2), () => new THREE.PlaneGeometry(HALF * 2 + 0.1, long).rotateX(-PI / 2)), floor, all, 'car floor', { shadow: false }); yield;
  const last = all.slice(-1), rest = all.slice(0, -1), wide = HALF - 0.6; if (rest.length) put(fittings(long, [wide, wide]), kit, rest, 'car fittings', { solid: true }); put(fittings(long, [exit ? 4.3 : hers ? 0.02 : wide, wide]), kit, last, 'car fittings', { solid: true }); yield;
  put(noticeGeo(long), NOTICE(), all, 'car notice', { shadow: false }); const pane = put(glassGeo(long), glass, all, 'car glass', { shadow: false }); pane.renderOrder = 2;
  put(strapGeo(long), once('car strap mat', () => { const t = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); t.onBeforeCompile = (s) => { s.uniforms.sway = sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 sway;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float h = max(0.0, ${(PIPE - 0.1).toFixed(2)} - position.y), a = sway.x * sin(sway.y + position.z * 0.11) + 0.045 * sin(sway.z + position.z * 0.05); transformed.x += h * sin(a); transformed.y += h * (1.0 - cos(a)); }`); }; t.customProgramCacheKey = () => 'car strap'; return t; }), all, 'straps', { shadow: false });
  { const lamp = once('car lamp' + day, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(...(day ? [1.25, 1.22, 1.12] : [2.4, 2.1, 1.7])) })); put(once('car lamps' + long.toFixed(2), () => join([box(0.13, 0.05, long - 0.6, 0.01).clone().translate(HALF - 0.6, 3.95, 0)])), lamp, all, 'car lamps', { shadow: false }); } yield;
  // the benches, wherever the way leaves room for one
  const lists = new Map(), m4 = (z, s) => new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI).premultiply(new THREE.Matrix4().makeTranslation(0, 0, z)); car.forEach((c, i) => { for (const [z, w, seats] of panes(long).benches) for (const s of [1, -1]) { let ok = true; for (const x of [HALF - SEAT - 0.15, HALF - 0.6]) for (let t = -1; ok && t <= 1; t += 0.25) { v.set(s * x, 0, z + t * (w / 2 + 0.12)).applyMatrix4(c.m); if (W.solids.gap(v.x - from[0], v.z - from[1]) < 0) ok = false; } if (ok) { const k = seats; (lists.get(k) || lists.set(k, [w, []]).get(k))[1].push([i, m4(z, s)]); } } });
  for (const [seats, [w, list]] of lists) put(bench(w, seats, seat), kit, list, 'car bench', { solid: true }); yield;
  // between the cars
  const joints = [], rubber = once('car bellows', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })), end = (c, s) => ({ x: c.x + Math.sin(c.ry) * s * long / 2, z: c.z + Math.cos(c.ry) * s * long / 2, ry: c.ry });
  for (let i = 1; i < n; i++) { const o = mesh(bellows(end(car[i - 1], 1), end(car[i], -1)), rubber, 0, 0, 0, true); o.name = 'bellows'; W.add(o); if (!hers) W.solids.add(o, W.cur, { fix: true }); else { o.frustumCulled = false; const s = (car[i - 1].s + car[i].s) / 2; joints.push([o, s, new THREE.Matrix4()]); } }
  const spot = (s, m) => { const p = K.at(s); return m.compose(v.set(p.x + from[0], 0, p.z + from[1]), Q.setFromAxisAngle(up, p.ry), one); }; for (const j of joints) { spot(j[1], j[2]).invert(); j[0].matrixAutoUpdate = false; }
  // d metres back along the track from where it was laid. (`was` is what the matrices show, so rewind.js must not touch it)
  let was = 0; const base = car.map(c => [new THREE.Matrix4().copy(c.m), spot(c.s, new THREE.Matrix4()).invert().multiply(c.m)]);
  const back = (d) => { if (d === was) return; was = d; car.forEach((c, i) => d ? spot(c.s - d, c.m).multiply(base[i][1]) : c.m.copy(base[i][0])); for (const [im, list] of G) { list.forEach(([c, m], i) => im.setMatrixAt(i, m ? M.multiplyMatrices(car[c].m, m) : car[c].m)); im.instanceMatrix.needsUpdate = true; } for (const [o, s, inv] of joints) { spot(s - d, o.matrix).multiply(inv); o.matrixWorldNeedsUpdate = true; } };
  return { car, back };
}

// ---------------------------------------------------------------- what lies outside
// the yard: ballast, sleepers and rails painted into one sheet that follows the track, a concrete wall on either side, grass on top
const YARD = `{ vec2 q = vec2(vAt.x + uGo, vAt.y); float still = 1.0 - uRush; vec3 n = normalize(cross(dFdx(vGp), dFdy(vGp)));
    float st = mix(gN(vec2(q.x * 0.22, q.y * 5.0)), gH(floor(q * 5.0)), still * fine); c = tone * (0.72 + 0.42 * st) * (0.88 + 0.2 * gN(q * 0.21));
    if (abs(n.y) < 0.4) { float f = fract(q.x / 7.0) * 7.0, j = min(f, 7.0 - f); c = wall * (0.86 + 0.2 * gN(vec2(q.x * 0.35, vGp.y * 1.6)) - 0.22 * smoothstep(0.45, 0.8, gN(vec2(q.x * mix(0.5, 1.6, still), vGp.y * 0.3)))); c *= 1.0 - 0.5 * gLine(j, mix(0.4, 0.08, still)) * mix(0.35, 1.0, still); c *= 0.8 + 0.2 * smoothstep(-2.0, 1.0, vGp.y); }
    else if (vGp.y > 1.0) { c = lawn * (0.78 + 0.34 * gN(vec2(q.x * mix(0.2, 0.8, still), q.y * 0.8)) + 0.12 * gN(vec2(q.x * mix(0.3, 3.0, still), q.y * 3.0))); }
    else for (int i = 0; i < 6; i++) { float r = q.y - lane[i], a = abs(r); float tie = smoothstep(2.35, 2.2, a); c = mix(c, vec3(0.30, 0.25, 0.21) * mix(1.0, step(0.42, fract(q.x / 1.15)) * 1.5 + 0.1, still * 0.9) , tie * mix(0.45, 0.8, still) * mix(1.0, step(0.42, fract(q.x / 1.15)), still)); float rail = gLine(abs(a - 1.35), 0.17); c = mix(c, vec3(0.40, 0.37, 0.34), rail * 0.9); rough = mix(rough, 0.35, rail); } }`;
function yard(W, K, far, day) {
  const F = [[-96, 4.6], [-34, 3.3], [-20.4, 3.0], [-20, 2.9], [-20, BED], [-8, BED], [far + 8, BED], [far + 20, BED], [far + 20, 2.9], [far + 20.4, 3.0], [far + 34, 3.3], [far + 96, 4.6]], P0 = [], A = [], I = [], S = []; for (let s = -56; s <= K.len + 92; s += 4) S.push(s);
  for (let j = 1; j < F.length; j++) for (const s of S) { const k = P0.length / 3; for (const [r, y] of [F[j - 1], F[j]]) { const p = K.at(s, r); P0.push(p.x, y, p.z); A.push(s, r); } if (s !== S[S.length - 1]) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeVertexNormals();
  const col = (v) => ({ value: new THREE.Color(v) }), m = groundMat(YARD, { colour: 0xffffff, name: 'yard', uniforms: { uGo: go, uRush: rush, tone: col(day ? 0xa3937f : 0x272c42), wall: col(day ? 0xc4bcae : 0x343a56), lawn: col(day ? 0x86a24e : 0x1f2b3c), lane: { value: [0, far, -14.2, far + 14.2, -200, -200] } } }), was = m.onBeforeCompile; m.side = THREE.DoubleSide;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = 'attribute vec2 aAt; varying vec2 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = aAt;'); s.fragmentShader = 'varying vec2 vAt; uniform float uGo, uRush, lane[6]; uniform vec3 tone, wall, lawn;\n' + s.fragmentShader; };
  const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'yard'; W.add(o); return o;
}
// a mast as they stand there: a tapering concrete pole, a bent steel arm, the wire's hangers
function mast() {
  return once('yard mast', () => { const k = new Kit(8), C = 0xe2ddce, S = 0xc3c4c6; k.add(new THREE.CylinderGeometry(0.2, 0.3, 11.5, 10), C, PAINT, 0, 5.75, 0); k.add(tube([[0, 7.0, 0], [0.2, 8.6, 0], [1.4, 9.3, 0], [4.6, 9.5, 0]], 0.13, 14, 6), S, METAL); rod(k, [0, 6.6, 0], [4.3, 8.7, 0], 0.06, S); rod(k, [4.3, 9.5, 0], [4.3, 8.2, 0], 0.05, S);
    for (const y of [7.3, 9.6]) for (const x of [-0.1, 4.3]) k.add(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8), 0xf0efe8, PAINT, x + (y > 8 ? 0 : 0.2), y, 0); for (const y of [1.2, 4.1, 6.9]) k.add(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 10), 0x9a968c, METAL, 0, y, 0); k.add(box(0.5, 0.8, 0.4, 0.04), 0xb9bdb8, METAL, 0.1, 3.0, 0.3); const o = craft(k.geo(0)); o.name = 'mast'; return o; });
}
// what stands along the track and is passed again and again: list [s, r, y, turn, size]
function passing(W, K, model, list, name, S) {
  const own = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), z = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, list.length); im.name = name; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; lightShade(im, 0.5); W.add(im); own.push([im, o.matrixWorld.clone()]); });
  return (head) => { list.forEach(([s, r, y, a, k], i) => { const u = (((s - go.value - head) % S) + S) % S - 48 + head, p = K.at(u, r); M.compose(v.set(p.x, y, p.z), Q.setFromAxisAngle(up, p.ry + a), z.setScalar(k)); for (const [im, m] of own) { im.setMatrixAt(i, own.length > 1 || m ? new THREE.Matrix4().multiplyMatrices(M, m) : M); } }); for (const [im] of own) im.instanceMatrix.needsUpdate = true; };
}
// after dark: the lamps of the city drawn out into streaks, faster the nearer they are
function night(W, K, inner, outer, headOf) {
  const r = rng(77), n = 420, P0 = [], A = [], C = [], I = [], tone = [[1.0, 0.72, 0.4], [0.55, 0.75, 1.0], [1.0, 0.94, 0.84], [1.0, 0.36, 0.28]];
  for (let i = 0; i < n; i++) { const s = r() < 0.5 ? -1 : 1, d = 1.5 + 46 * r() * r(), lat = s < 0 ? inner - d : outer + d, y = -1.0 + r() * (2 + d * 0.3), len = 3 + r() * 9, c = tone[Math.floor(r() * 4)], k = P0.length / 3, h = 0.05 + d * 0.004; for (const [e, u] of [[0, -h], [1, -h], [1, h], [0, h]]) { P0.push(0, y + u, 0); A.push(lat, e * len, i / n * 150, 2.4 / (1 + d * 0.05)); C.push(...c); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { uGo: go, at: { value: new THREE.Vector4() } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aA; attribute vec3 aC; uniform float uGo; uniform vec4 at; varying vec3 vC; varying float vE; void main() { float u = mod(aA.z - uGo * aA.w, 150.0) - 45.0; vE = aA.y > 0.0 ? 1.0 : 0.0; vC = aC * smoothstep(-45.0, -20.0, u) * smoothstep(105.0, 60.0, u); u += aA.y;
    vec2 d = at.zw, q = at.xy + d * u + vec2(-d.y, d.x) * aA.x; vec4 mvPosition = viewMatrix * vec4(q.x, position.y, q.y, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec3 vC; varying float vE; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vC * (0.15 + 0.85 * (1.0 - vE)) * 0.9, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'lamps going by'; o.renderOrder = 3; W.add(o); return (head) => { const p = K.at(head); u.at.value.set(p.x, p.z, Math.sin(p.ry), Math.cos(p.ry)); };
}

export function* trains(W, B0, B1, { time = 'morning', see = null, open = null, part = B1, beside = 12.4, seat = 0x5b7796, stripe = 0xe8862a, seat2 = 0xb0575a, stripe2 = 0xe6c21e, bloom = true, dazzle = 1 } = {}) {
  const day = time !== 'evening', BY = beside || 0, far = BY / S2, out = open === null ? B1 + 6 : open + 0.7, C = lay(B0 - 7, out, open !== null), K = track(C), sOf = (b) => { const p = posAt(Math.max(START, b)); return K.near(p.x, p.z); };
  const sw = held({ v: new THREE.Vector3(0, 0, 0) }), sway = { value: sw.v }, heads = []; for (let b = B0 - 3; b <= B1 + 3; b += 0.25) heads.push(sOf(b)); for (let i = 1; i < heads.length; i++) heads[i] = Math.max(heads[i], heads[i - 1]);
  const headAt = (b) => { const t = clamp((b - B0 + 3) * 4, 0, heads.length - 1.001), i = Math.floor(t); return heads[i] + (heads[i + 1] - heads[i]) * (t - i); };
  // the world outside runs back 10 metres a beat; before the door opens the train brakes
  const V = 10, stop = open === null ? 1e9 : open - 0.3, brake = 5, run = (b) => { const t = b - (stop - brake); return V * (b - B0) - (t <= 0 ? 0 : t < brake ? V * t * t / (2 * brake) : V * (t - brake / 2)); }, slip = (b) => b <= part ? 0 : 1.3 * (b - part) ** 2;
  const pane = (c) => { const k = held({ value: 0.10 }), wave = held({ value: -99 }), s = see === null ? { x: 0, z: 0 } : posAt(see); return { k, wave, m: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(c) }, k, wave, uGo: go, at: { value: new THREE.Vector2(s.x - BY / 2, s.z + BY / 2) } }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vP, vQ; void main() { vQ = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform vec3 col; uniform vec2 at; uniform float k, wave, uGo; varying vec3 vP, vQ; void main() {
    #include <clipping_planes_fragment>
    float u = (vQ.z + uGo) * 0.055 + vQ.y * 0.16, s = smoothstep(0.30, 0.42, abs(fract(u) - 0.5)) + 0.6 * smoothstep(0.42, 0.48, abs(fract(u * 0.61 + 0.3) - 0.5)), d = length(vP.xz - at), f = smoothstep(wave, wave - 9.0, d) * exp(-d * 0.028); gl_FragColor = vec4(col * (k * (0.35 + 0.9 * s) + f * 1.15 * (0.75 + 0.25 * s)), 1.0); }` }) }; };
  const mine = pane(0xcfe2ff), hers = pane(0xffe2c4); way(W, B0 - 2.5, open === null ? B1 + 6 : out, { kind: 'city', y: 0.03 }); yield;
  yield* train(W, C, K, { seat, stripe, sway, glass: mine.m, day, exit: open !== null }); const other = beside ? yield* train(W, C, K, { from: [-BY, BY], seat: seat2, stripe: stripe2, sway, glass: hers.m, day, exit: false }) : null;
  // ---- outside
  yard(W, K, far, day); const go1 = [], r = rng(31), S = 190;
  { const T0 = Array.from({ length: 16 }, (_, i) => [(i >> 1) / 8 * S, i % 2 ? far + 10.6 : -10.6, BED, i % 2 ? PI : 0, 1]); go1.push(passing(W, K, mast(), T0, 'mast going by', S)); }
  if (day) { const T0 = []; for (let i = 0; i < 56; i++) { const s = i % 2 ? 1 : -1, d = 23.5 + 26 * r() ** 1.5; T0.push([(i + r() * 0.7) / 56 * S, s < 0 ? -d : far + d, 2.9 + (d - 20) * 0.02, r() * 6.28, 0.95 + r() * 0.5]); } for (const [seed, k] of [[1, 0], [3, 1]]) go1.push(passing(W, K, bloom ? makeCherry({ seed, far: 2 }) : makeBareTree({ seed, height: 5.6 }), T0.filter((_, i) => (i >> 1) % 2 === k), 'tree going by', S)); } else go1.push(night(W, K, -11, far + 11));
  yield;
  { const q = rng(5), T0 = []; for (const [q0, step, lo, hi] of [[58, 17, 10, 26], [78, 20, 18, 46], [108, 25, 30, 84]]) for (const s of [-1, 1]) for (let u = -40; u < K.len + 130; u += step * (0.8 + q() * 0.4)) { const w = 11 + q() * 7, p = K.at(u, far / 2 + s * (q0 + q() * 7)); T0.push([p.x, p.z, w, w * (0.8 + q() * 0.4), lo + (hi - lo) * Math.pow(q(), 1.6), p.ry, 2]); } for (let i = 0; i < 30; i++) { const p = K.at(K.len + 118 + q() * 90, (q() - 0.5) * 210); T0.push([p.x, p.z, 13 + q() * 9, 13 + q() * 9, 18 + q() * 56, p.ry, -2]); } towers(W, T0, { lit: day ? 0.03 : 0.24, tone: day ? 1 : 0.34, seed: 61, name: 'city outside', shadow: false }); } yield;
  // ---- the door at the far end, and the platform that comes up to it
  const arrive = [];
  if (open !== null) {
    const e = { x: C.N[C.n].x, z: C.N[C.n].z, ry: C.turn[C.n - 1] }, f = [Math.sin(e.ry), Math.cos(e.ry)], put = (o, x, z) => { o.rotation.y = e.ry; return W.add(o, e.x + f[1] * x + f[0] * z, e.z - f[0] * x + f[1] * z, { ry: e.ry }); }, zd = -GAP / 2 - 0.14;
    const leaf = (s) => { const k = new Kit(7), o = rect(THREE.Shape, -1.09, 0.02, 1.09, 3.7, 0.04); o.holes.push(rect(THREE.Path, -0.78, 0.9, 0.78, 3.3, 0.2)); k.add(new THREE.ExtrudeGeometry(o, { depth: 0.08, bevelEnabled: false, curveSegments: 3 }), 0xc9d0d8, METAL, 0, 0, -0.04); k.add(box(0.05, 0.7, 0.14, 0.02), 0x5c6470, METAL, -s * 0.9, 1.7, 0); return craft(k.geo(0)); };
    const glassy = new THREE.MeshBasicMaterial({ color: 0xbfd8f0, transparent: true, opacity: 0.32, depthWrite: false }), L = []; for (const s of [-1, 1]) for (const i of [0, 1]) { const g = new THREE.Group(); g.add(leaf(s)); g.add(mesh(new THREE.PlaneGeometry(1.56, 2.4), glassy, 0, 2.1, 0, false)); g.name = 'leaf of the door'; const x0 = s * (1.1 + i * 2.18); put(g, x0, zd - i * 0.12); L.push({ g: held(g), x0, x1: s * (5.45 + i * 0.15), z: zd - i * 0.12 }); }
    const sun = held(glow(0xfff6e4, 11, 0)); sun.name = 'daylight'; W.add(sun, e.x + f[0] * 1.5, e.z + f[1] * 1.5, { y: 2.6 }); const lamp = W.lamp(e.x, e.z, { colour: 0xfff0d0, reach: 16, k: 1.6 });
    W.at(open, () => { lamp.light(0.8); tween(0.42, (t) => { const q = ease.inOut(t); for (const { g, x0, x1, z } of L) { const x = x0 + (x1 - x0) * q; g.position.set(e.x + f[1] * x + f[0] * z, 0, e.z - f[0] * x + f[1] * z); } }); tween(1.6, (t) => { sun.material.opacity = 0.85 * Math.min(1, t * 5) * (1 - t); }); });
    // the platform: paving, the yellow line along its edge. It stands still from the moment the train does
    const from = -GAP / 2 + 0.5, g = new THREE.Group(), top = mesh(new THREE.BoxGeometry(far + 40, 1.9, 74).translate(-far / 2, -0.96, 37 + from), groundMat(`{ vec2 q = p / 1.2, f = fract(q), k = min(f, 1.0 - f); c *= 0.94 + 0.08 * gH(floor(q)) + 0.05 * gN(p * 0.6); c *= 1.0 - 0.22 * gLine(min(k.x, k.y) * 1.2, 0.03) * fine; rough = 0.6; }`, { colour: day ? 0x8f949c : 0x3a4160, name: 'platform' + day }), 0, 0, 0, false); g.add(top);
    const k = new Kit(12); k.add(box(far + 40, 0.05, 0.9, 0.01), 0xd9a81e, PAINT, -far / 2, 0.015, from + 2.1); k.add(box(far + 40, 0.05, 0.3, 0.01), 0xeceae4, PAINT, -far / 2, 0.012, from + 0.2); const trim = craft(k.geo(0)); trim.castShadow = false; g.add(trim); g.name = 'platform'; put(g, 0, 0); arrive.push(g, ...way(W, out, B1 + 6, { kind: 'city', y: 0.03 })); for (const o of arrive) o.userData.home = o.position.clone(); arrive.f = f;
  }
  W.each((b, dt, t) => { if (b < B0 - 3 || b > B1 + 3) return; go.value = run(b); rush.value = b < stop - brake ? 1 : Math.max(0, 1 - (b - stop + brake) / brake); sw.v.z = t * 2.1; const h = headAt(b); for (const q of go1) q(h); if (other) other.back(slip(b)); const d = run(1e8) < 1e8 ? run(1e8) - go.value : 0; for (const o of arrive) o.position.set(o.userData.home.x + arrive.f[0] * d, o.userData.home.y, o.userData.home.z + arrive.f[1] * d); });
  // ---- a tap: a ring on the floor, and every strap in both trains swings
  const air = motes(W, { colour: day ? 0xffe0b0 : 0xffd0a0, seed: 8, size: 0.09, op: 0.5, n: 60, drift: [-0.4, 0.05, -0.4], up: 3 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffd8a0, power: 0.6, y: 0.05 }), o2 = beside && q.beat < part && ring(W, q.x - BY, q.z + BY, { R: 6, colour: 0xffd8a0, power: 0.6, y: 0.05 }), l = W.lamp(q.x, q.z, { colour: 0xffc890, reach: 6, k: day ? 0.22 : 0.5 }); W.onTap(q.beat, () => { o.go(); if (o2) o2.go(); l.light(0.4); air.burst(q.x, 0.5, q.z, 10); const s0 = sw.v.x; tween(1.6, t => { sw.v.x = Math.max(s0 * (1 - t), 0.36 * (1 - t) ** 2); sw.v.y = t * 9.5; }); }); }
  // ---- they see each other: the light starts at the panes between them and runs out along both trains
  if (see !== null) { W.at(see - 0.3, () => tween(3.0, (t) => { const k = (1 - t) ** 1.5; for (const g of [mine, hers]) { g.wave.value = t >= 1 || dazzle < 1 ? -99 : 90 * smooth(Math.min(1, t * 2.4)); g.k.value = 0.10 + 0.8 * dazzle * k * smooth(Math.min(1, t * 6)); if (t >= 1) g.k.value = 0.10; } })); const s = posAt(see), big = ring(W, s.x - BY / 2, s.z + BY / 2, { R: 22, colour: 0xfff0dc, power: 0.9, y: 0.07, secs: 2.6 }); W.at(see, () => { big.go(); air.burst(s.x, 1, s.z, 60); if (beside) air.burst(s.x - BY, 1, s.z + BY, 60); }); }
  return { at: K.at, sOf, slip };
}
