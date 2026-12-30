// Old stone beside a country way: a lantern, a wall laid without mortar, a flight of steps. Three separate things, each stands alone.
// All in metres, on y = 0, looking toward +z.
//
//   oldLantern({ height: 2.1, moss: 0.5, light: 0, seed })             light 0..1: a flame behind paper; o.userData.light(k) changes it while the level plays
//   dryWall({ L: 6, h: 1.1, t: 0.7, size: 0.5, round: 0.7, moss: 0.4, grass: 1.6, seed })    along x from -L/2 to L/2, t thick, stones on all sides; size: about how wide
//        a stone is; round 0..1: split stones fitted close, or boulders with room between them; bend(x) -> how far the ground rises there;
//        back: false: no stones on the side of -z; plain: a third of the triangles, for many of them, seen from ten metres
//   paleSteps({ n: 7, w: 3, rise: 0.17, tread: 0.42, moss: 0.4, sides: true, seed })  climbs toward -z; the front edge of the lowest step lies on z = 0
//        steps.userData.top(z) -> how high one stands there
import * as THREE from 'three';
import { rngOf, Strips, strips, glow } from 'models/core.js';
import { rockFinish, crease } from 'models/rocks.js';
import { noise } from 'models/carve.js';

const { PI, min, max, abs, sin, cos, pow, floor, hypot, round } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sst = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const POOL = {}, once = (k, f) => POOL[k] || (POOL[k] = f());
// cut or broken stone without a crack drawn in it: its grain and blotches, moss on what faces the sky, pale spots of lichen, and the
// dark that rain has drawn down every side. (a tenth of its colour is its own light: in the shade of a hard noon it would go black)
const stone = (moss, size = 2.0, bump = 0.55) => { const k = round(moss * 10) / 10; return once(`stone${k},${size},${bump}`, () => { const m = rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { dust: 0x5a6a2c, dustK: 0, crack: 0x4a463e, bump, size, gain: 1.12, low: 1.2, joints: 0 }), was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => key() + 'old' + k; m.onBeforeCompile = (sh) => { was(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMoss; varying float vMoss;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMoss = aMoss;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMoss;').replace('#include <roughnessmap_fragment>', `{ vec3 an = abs(normalize(vRn)); float uy = normalize(vRn).y; vec2 sp = an.x > an.z ? vRp.zy : vRp.xy; if (an.y > 0.7) sp = vRp.xz;
      vec4 l1 = texture2D(uRockT, sp * 0.61 + 0.13), l2 = texture2D(uRockT, sp * 2.3 + 0.4), l3 = texture2D(uRockT, vec2(sp.x * 0.42 + 0.10 * l1.a, sp.y * 0.10 + 0.05 * l1.b) + 0.7); float fd = 1.0 - smoothstep(0.004, 0.03, fwidth(sp.x) + fwidth(sp.y));
      float wet = smoothstep(0.44, 0.78, l3.b) * smoothstep(0.30, 0.62, l1.b) * (1.0 - smoothstep(0.3, 0.8, an.y)); diffuseColor.rgb *= 1.0 - ${(0.18 + 0.28 * k).toFixed(2)} * wet;      // (a stain here and there, not a stripe beside a stripe)
      float spot = smoothstep(0.60, 0.66, l1.b * 0.55 + l2.b * 0.45 + 0.05 * (l2.a - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.53, 0.44) * (0.75 + 0.5 * l2.a), spot * ${(0.75 * min(1, 0.25 + k)).toFixed(2)});
      float up = smoothstep(-0.1, 0.85, uy), hold = l1.b * 0.6 + l2.b * 0.4 + 0.45 * up + vMoss - 0.26 * step(uy, -0.2), green = smoothstep(${(1.12 - 0.62 * k).toFixed(2)}, ${(1.24 - 0.62 * k).toFixed(2)}, hold); vec3 mc = mix(vec3(0.052, 0.078, 0.020), vec3(0.165, 0.205, 0.050), l2.a * 0.6 + l1.a * 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, mc, green * ${k > 0 ? 0.92 : 0}); }
      #include <roughnessmap_fragment>`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.10;'); }; return m; }); };

// loose triangles, sewn by rings; the light over an edge is settled at the end. A point: x, y, z, how light, how much more (or less) moss holds there
class Soup {
  constructor() { this.P = []; this.C = []; this.M = []; this.c = new THREE.Color(0xffffff); }
  at(p, k) { this.P.push(p[0], p[1], p[2]); const s = p[3] ?? k; this.C.push(this.c.r * s, this.c.g * s, this.c.b * s); this.M.push(p[4] ?? 0); }
  tri(a, b, c, k = 1) { this.at(a, k); this.at(b, k); this.at(c, k); }
  quad(a, b, c, d, k = 1) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  // rings of the same number of points, each seen from outside running to the left; closed: the last joins the first
  sew(R, closed = true) { for (let j = 1; j < R.length; j++) { const A = R[j - 1], B = R[j], n = A.length; for (let i = 0; i < (closed ? n : n - 1); i++) this.quad(A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]); } return this; }
  lid(A, up = true) { const n = A.length, m = [0, 0, 0, 0, 0]; for (const p of A) for (let k = 0; k < 5; k++) m[k] += (p[k] ?? (k === 3 ? 1 : 0)) / n; for (let i = 0; i < n; i++) up ? this.tri(A[i], A[(i + 1) % n], m) : this.tri(A[(i + 1) % n], A[i], m); return this; }
  mesh(name, m, deg = 38) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aMoss', new THREE.Float32BufferAttribute(this.M, 1)); crease(g, deg); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; }
}
// blades and small leaves that have found a hold between two stones
function tuft(S, r, x, y, z, nx, nz, len, n) { for (let i = 0; i < n; i++) { const a = (r() - 0.5) * 2.4, dx = nx * cos(a) - nz * sin(a), dz = nz * cos(a) + nx * sin(a), l = len * (0.5 + 0.7 * r()), out = 0.35 + 0.5 * r(), P = []; for (let k = 0; k <= 4; k++) { const t = k / 4; P.push([x + dx * out * l * t + (r() - 0.5) * 0.004, y + l * (0.95 * t - 0.62 * out * t * t * (0.6 + 0.8 * r() * 0.4)), z + dz * out * l * t]); } S.strip(P, (t) => 0.0055 * (1 + 0.6 * r()) * (1 - t * t) + 0.0006, [-dz, 0, dx], r() < 0.5 ? 0x4c6a2a : 0x5a7430, r() < 0.3 ? 0xa8ac58 : 0x86a044, 0.6); } }
const green = (S, name) => { const o = new THREE.Mesh(S.geo(), strips([0.02, 0.4])); o.name = name; o.receiveShadow = true; o.castShadow = false; return o; };

// ---------------------------------------------------------------- the lantern: foot, lotus, shaft with its rings, table, fire box, roof with curled corners, jewel
export function oldLantern({ height = 2.1, moss = 0.5, light = 0, seed = 1, colour = 0xa7a297 } = {}) {
  const G = new THREE.Group(), s = height / 2.1, q = new Soup(), sd = seed * 3.7; q.c.set(colour);
  const w = (p, k = 1) => { const [x, y, z] = p, n = noise(x * 9 + sd, y * 9, z * 9) - 0.5, m = noise(x * 34 + sd, y * 34, z * 34) - 0.5, f = 1 + 0.030 * n + 0.012 * m; return [x * f * s, (y + 0.008 * n) * s, z * f * s, k * (0.80 + 0.42 * noise(x * 4 + sd, y * 5, z * 4)) * (0.72 + 0.28 * sst(0, 0.5, y))]; };
  const FEW = [0.045, 0.5, 0.955], MANY = [0.03, 0.14, 0.32, 0.5, 0.68, 0.86, 0.97], corner = (i, R) => { const a = (i + 0.5) / 6 * TAU + PI / 6 * 0; return [sin(a) * R, cos(a) * R]; };
  const hex = (R, y, fr = FEW, k = 1, lift = null) => { const A = []; for (let i = 0; i < 6; i++) { const [ax, az] = corner(i - 1, 1), [bx, bz] = corner(i, 1); for (const f of fr) { const e = abs(2 * f - 1), [up, out] = lift ? lift(e) : [0, 0], x = lerp(ax, bx, f), z = lerp(az, bz, f); A.push(w([x * (R + out), y + up, z * (R + out)], k)); } } return A; };
  const ring = (R, y, k = 1, n = 48, f = null) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return w([sin(a) * R * (f ? f(a) : 1), y, cos(a) * R * (f ? f(a) : 1)], k); });
  const petal = (n, d) => (a) => 1 + d * (pow(abs(cos(a * n / 2)), 0.55) - 0.6);
  // the foot
  q.sew([hex(0.50, -0.06, FEW, 0.6), hex(0.50, 0.085, FEW, 0.9), hex(0.485, 0.10)]).lid(hex(0.485, 0.10));
  q.sew([hex(0.415, 0.09, FEW, 0.6), hex(0.415, 0.185), hex(0.40, 0.20)]).lid(hex(0.40, 0.20));
  q.sew([ring(0.36, 0.195, 0.6, 48, petal(8, 0.10)), ring(0.372, 0.225, 1, 48, petal(8, 0.12)), ring(0.345, 0.262, 1, 48, petal(8, 0.13)), ring(0.28, 0.292, 1, 48, petal(8, 0.12)), ring(0.205, 0.305, 0.85, 48, petal(8, 0.05)), ring(0.185, 0.31, 0.6, 48)]);
  // the shaft and its three rings
  { const P = [[0.172, 0.30, 0.7], [0.176, 0.325], [0.176, 0.35], [0.150, 0.362, 0.75], [0.141, 0.40], [0.137, 0.60, 1], [0.136, 0.625, 0.75], [0.158, 0.640], [0.164, 0.662], [0.158, 0.685], [0.136, 0.70, 0.75], [0.136, 0.72], [0.138, 0.93], [0.143, 0.965, 0.75], [0.168, 0.975], [0.168, 1.0], [0.15, 1.012, 0.7]]; q.sew(P.map(([R, y, k]) => ring(R, y, k ?? 1, 24))); }
  // the table: petals underneath, a slab with a sunk panel on every side
  q.sew([ring(0.15, 1.005, 0.6, 48), ring(0.22, 1.02, 0.62, 48, petal(8, 0.08)), ring(0.30, 1.06, 0.72, 48, petal(8, 0.12)), ring(0.335, 1.105, 0.8, 48, petal(8, 0.13)), ring(0.31, 1.118, 0.6, 48)]);
  { const a = 1.112, b = 1.225, R = 0.385, C = cos(PI / 6); q.lid(hex(R, a, FEW, 0.6), false); q.sew([hex(R, a, FEW, 0.8), hex(R, a + 0.022), ]); q.sew([hex(R, b - 0.022), hex(R, b), hex(R - 0.02, b + 0.014)]).lid(hex(R - 0.02, b + 0.014));
    for (let i = 0; i < 6; i++) { const A = corner(i - 1, R), B = corner(i, R), nx = (A[0] + B[0]) / 2 / (R * C), nz = (A[1] + B[1]) / 2 / (R * C), pt = (f, y, d, k = 1) => w([lerp(A[0], B[0], f) - nx * d, y, lerp(A[1], B[1], f) - nz * d], k), y0 = a + 0.022, y1 = b - 0.022, f0 = 0.10, f1 = 0.90, d = 0.014;
      q.quad(pt(0, y0, 0), pt(f0, y0, 0), pt(f0, y1, 0), pt(0, y1, 0)); q.quad(pt(f1, y0, 0), pt(1, y0, 0), pt(1, y1, 0), pt(f1, y1, 0)); q.quad(pt(f0, y0, d, 0.86), pt(f1, y0, d, 0.86), pt(f1, y1, d, 0.86), pt(f0, y1, d, 0.86)); q.quad(pt(f0, y0, 0), pt(f1, y0, 0), pt(f1, y0, d, 0.8), pt(f0, y0, d, 0.8)); q.quad(pt(f0, y1, d, 0.6), pt(f1, y1, d, 0.6), pt(f1, y1, 0, 0.7), pt(f0, y1, 0, 0.7)); q.quad(pt(f0, y0, 0), pt(f0, y0, d, 0.7), pt(f0, y1, d, 0.7), pt(f0, y1, 0)); q.quad(pt(f1, y0, d, 0.7), pt(f1, y0, 0), pt(f1, y1, 0), pt(f1, y1, d, 0.7)); } }
  // the fire box: open in front and behind, a round and a crescent opening by turns in the other sides
  { const R = 0.262, y0 = 1.235, y1 = 1.545, th = 0.045, C = cos(PI / 6);
    for (let i = 0; i < 6; i++) { const A = corner(i - 1, R), B = corner(i, R), nx = (A[0] + B[0]) / 2 / (R * C), nz = (A[1] + B[1]) / 2 / (R * C), pt = (u, v, d, k = 1) => w([lerp(A[0], B[0], u) - nx * d, lerp(y0, y1, v), lerp(A[1], B[1], u) - nz * d], k), face = i % 3 === 0;
      // a hole of n corners, in a wall sewn round it
      const n = 24, O = [], H = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, c = cos(a), z = sin(a), m = 1 / max(abs(c), abs(z)); O.push([0.5 + 0.5 * c * m, 0.5 + 0.5 * z * m]); if (face) H.push([0.5 + 0.345 * c * m, 0.5 + 0.36 * z * m]); else { const cr = i % 2 && c > 0 ? 0.30 : 1; H.push([0.5 + 0.23 * c * cr + (i % 2 ? 0.07 : 0), 0.5 + 0.215 * z]); } }
      for (let j = 0; j < n; j++) { const e = (j + 1) % n, o = (p, d, k) => pt(p[0], p[1], d, k); q.quad(o(O[j], 0), o(O[e], 0), o(H[e], 0), o(H[j], 0)); q.quad(o(H[j], 0, 0.9), o(H[e], 0, 0.9), o(H[e], th, 0.42), o(H[j], th, 0.42)); } } }
  // the roof: a slow hollow slope, thick eaves that rise to the corners, a rib to every corner that ends in a curl
  { const y = 1.545, up = (h, o) => (e) => [h * pow(e, 3.2), o * pow(e, 5)], S = [[0.20, y, 0.45], [0.545, y - 0.004, 0.6, up(0.045, 0.022)], [0.580, y + 0.006, 0.85, up(0.050, 0.026)], [0.585, y + 0.050, 1, up(0.055, 0.028)], [0.570, y + 0.064, 1.05, up(0.055, 0.028)], [0.44, y + 0.098, 1, up(0.030, 0.012)], [0.31, y + 0.150, 1, up(0.014, 0)], [0.20, y + 0.218, 1], [0.135, y + 0.285, 1], [0.12, y + 0.305, 0.9]];
    q.sew(S.map(([R, h, k, l]) => hex(R, h, MANY, k, l))).lid(hex(0.12, y + 0.305, MANY));
    const tube = (P, rad, m = 8) => { const V = P.map(p => new THREE.Vector3(...p)), a = new THREE.Vector3(P[0][2], 0, -P[0][0]).normalize(), rows = V.map((v, i) => { const d = V[min(V.length - 1, i + 1)].clone().sub(V[max(0, i - 1)]).normalize(), b = d.clone().cross(a); return Array.from({ length: m }, (_, j) => { const t = -j / m * TAU, R = rad(i / (V.length - 1)); return w([v.x + (a.x * cos(t) + b.x * sin(t)) * R, v.y + (a.y * cos(t) + b.y * sin(t)) * R, v.z + (a.z * cos(t) + b.z * sin(t)) * R]); }); }); q.sew(rows).lid(rows[rows.length - 1]); };
    for (let i = 0; i < 6; i++) { const [cx, cz] = corner(i, 1), P = [[0.115, y + 0.300], [0.20, y + 0.222], [0.31, y + 0.170], [0.44, y + 0.134], [0.53, y + 0.124]], c = [0.565, y + 0.178]; for (let j = 0; j <= 13; j++) { const a = -PI / 2 + 0.05 + j / 13 * 4.9, R = 0.056 * (1 - 0.52 * j / 13); P.push([c[0] + cos(a) * R, c[1] + sin(a) * R]); } tube(P.map(([R, h]) => [cx * R, h, cz * R]), (t) => 0.017 + 0.011 * sst(0.1, 0.45, t) - 0.006 * t); } }
  // the jewel on its lotus
  { const y = 1.845, P = [[0.13, 0, 0.7], [0.15, 0.022], [0.142, 0.05], [0.09, 0.064, 0.75], [0.078, 0.078, 0.7], [0.108, 0.100], [0.118, 0.135], [0.106, 0.172], [0.072, 0.205], [0.030, 0.232], [0.006, 0.255]]; q.sew(P.map(([R, h, k], i) => ring(R, y + h, k ?? 1, 24, i > 0 && i < 3 ? petal(8, 0.10) : null))); }
  G.add(q.mesh('old lantern', stone(moss)));
  // the paper behind the openings
  const pm = new THREE.MeshStandardMaterial({ color: 0x8a8274, roughness: 1, emissive: 0xffa44e, emissiveIntensity: 0 }), box = new THREE.Mesh(new THREE.CylinderGeometry(0.185 * s, 0.185 * s, 0.30 * s, 6, 1).translate(0, 1.39 * s, 0), pm); box.name = 'lantern paper'; G.add(box);
  const h = glow(0xffa650, 1.9 * s, 0); h.position.set(0, 1.39 * s, 0); G.add(h); const set = (k) => { pm.emissiveIntensity = 2.6 * k; h.material.opacity = 0.5 * k; h.visible = k > 0.01; }; set(light); G.userData.light = set;
  G.name = 'old lantern'; return G;
}

// ---------------------------------------------------------------- the wall: stones of every size, each cut to fit its neighbours
function cells(L, h, size, r) {      // -> polygons that fill L by h, wider than high, the lower ones larger
  const X = 0.70, pts = [], n = max(6, round(L * h * X / (size * size * 0.72 * X))); for (let i = 0; i < n; i++) pts.push([r() * L, h * pow(r(), 0.86)]);
  const cut = (P, a, b, c) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 0) o.push(p); if ((u < 0) !== (v < 0) && u !== v) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
  const all = () => pts.map((p, i) => { let P = [[0, 0], [L, 0], [L, h], [0, h]]; for (let j = 0; j < pts.length; j++) { if (j === i) continue; const q = pts[j], dx = (q[0] - p[0]) * X * X, dy = q[1] - p[1]; if (abs(q[0] - p[0]) > size * 4) continue; P = cut(P, dx, dy, dx * (p[0] + q[0]) / 2 + dy * (p[1] + q[1]) / 2); if (P.length < 3) break; } return P; });
  for (let k = 0; k < 3; k++) all().forEach((P, i) => { if (P.length < 3) return; let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } pts[i] = [lerp(pts[i][0], x / P.length, 0.75), lerp(pts[i][1], y / P.length, 0.75)]; });
  return all().filter(P => P.length > 2);
}
export function dryWall({ L = 6, h = 1.1, t = 0.7, size = 0.5, round: soft = 0.7, moss = 0.4, grass = 1.6, seed = 1, colour = 0xaea99d, bend = () => 0, back = true, plain = false } = {}) {
  const G = new THREE.Group(), r = rngOf(seed * 131 + 9), q = new Soup(), S = new Strips(), A = new THREE.Color(colour), B = new THREE.Color(), tint = [0xffffff, 0xf2ead8, 0xdfe4ea, 0xe8e0cc, 0xcfd0cc];
  for (const [face, wide, side] of [[0, L, 1], [0, L, -1], [1, t, 1], [1, t, -1]]) if (back || face || side > 0) for (const P of cells(wide, h, face ? size * 0.9 : size, r)) {
    // its outline: drawn in from its neighbours, the corners knocked off
    let mx = 0, my = 0; for (const p of P) { mx += p[0] / P.length; my += p[1] / P.length; } const sz = Math.sqrt(P.reduce((s, p, i) => { const e = P[(i + 1) % P.length]; return s + abs(p[0] * e[1] - p[1] * e[0]) * 0; }, 0) + P.reduce((s, p, i) => { const e = P[(i + 1) % P.length]; return s + (p[0] * e[1] - p[1] * e[0]) / 2; }, 0)) || 0.1, gap = 0.009 + 0.008 * r() + 0.010 * soft, O = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) continue; const c = min(0.30 + 0.05 * soft, (0.045 + 0.13 * soft) / l); O.push([lerp(a[0], b[0], c), lerp(a[1], b[1], c)]); if (l > (plain ? 0.75 * size : 0.16)) O.push([lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)]); O.push([lerp(a[0], b[0], 1 - c), lerp(a[1], b[1], 1 - c)]); } if (O.length < 4) continue;
    const top = my > h - size * 0.7, out = (0.010 + 0.055 * r() + 0.05 * soft) * (0.5 + sz * 1.6), tx = (r() - 0.5) * 0.16, ty = (r() - 0.5) * 0.18, ns = r() * 90, crown = top ? 0.05 * (r() - 0.45) : 0; B.set(tint[floor(r() * tint.length)]); q.c.copy(A).multiply(B).multiplyScalar(0.80 + 0.36 * r());
    const at = (p, k, d, sh) => { const x0 = mx + (p[0] - mx) * k, y0 = my + (p[1] - my) * k, wob = noise(x0 * 7 + ns, y0 * 7, side * 3 + ns) - 0.5, x = x0 + 0.02 * (noise(p[0] * 13 + ns, p[1] * 13, 1) - 0.5), y = y0 + 0.02 * (noise(p[0] * 13 + ns, p[1] * 13, 5) - 0.5) + crown * sst(h - size, h, y0), z = (face ? L : t) / 2 - 0.045 + d + (d > 0 ? (0.050 * wob + tx * (x0 - mx) + ty * (y0 - my)) : 0), X = face ? side * z : x - L / 2; return [X, y + bend(X), face ? x - t / 2 : side * z, sh * (0.76 + 0.24 * sst(0, 0.5, y))]; };
    const g = 1 - gap / sz, R = [[g, face ? -0.1 : -(t / 2 - 0.05), 0.35], [g, -0.03, 0.42], [g, 0.012, 0.72], [g - (0.025 + 0.05 * soft) / sz, 0.030 + out * (0.45 + 0.1 * soft), 0.98], [0.62 - 0.04 * soft, 0.036 + out * 0.88, 1.04], [0.28, 0.038 + out, 1.05]].filter((_, i) => !plain || (i > 0 && i !== 2 && i !== 5)).map(([k, d, sh]) => O.map(p => at(p, k, d, sh))); if ((side < 0) !== (face > 0)) for (const a of R) a.reverse(); q.sew(R).lid(R[R.length - 1]);
    // what grows between it and the next
    if (grass && !face) for (const p of P) if (r() < (p[1] > h - 0.02 ? 0.5 : 0.24) * grass && p[1] > 0.05 && abs(p[0] - L / 2) < L / 2 - 0.12) { const X = p[0] - L / 2; tuft(S, r, X, p[1] + bend(X) - 0.01, side * (p[1] > h - 0.02 ? t / 2 * r() : t / 2 - 0.03), 0, side, (p[1] > h - 0.02 ? 0.20 : 0.16) * (0.7 + 0.7 * r()), 4 + floor(r() * 6)); } }
  // the dark inside
  { q.c.set(0x4a4438); const n = max(2, round(L / 0.8)), z = t / 2 - 0.10, row = (e, y) => Array.from({ length: n + 1 }, (_, i) => { const x = -L / 2 + 0.05 + (L - 0.1) * i / n; return [x, y + bend(x), e * z]; }); const a = row(1, -0.1), b = row(1, h - 0.05), c = row(-1, h - 0.05), d = row(-1, -0.1); q.sew([a, b, c, d], false); for (const [i, f] of [[0, 1], [n, 0]]) f ? q.quad(a[i], b[i], c[i], d[i]) : q.quad(d[i], c[i], b[i], a[i]); }
  G.add(q.mesh('dry wall', stone(moss, 1.5, 0.7), 42)); if (S.P.length) G.add(green(S, 'grass in the wall')); G.name = 'dry wall'; return G;
}

// ---------------------------------------------------------------- the steps: pale blocks, hollowed where people walk, a chip off an edge here and there
export function paleSteps({ n = 7, w = 3, rise = 0.17, tread = 0.42, moss = 0.4, sides = true, grass = 1, seed = 1, colour = 0xcfc9ba } = {}) {
  const G = new THREE.Group(), r = rngOf(seed * 77 + 3), q = new Soup(), S = new Strips(), A = new THREE.Color(colour), hollow = (x) => 0.020 * Math.exp(-pow(x / (w * 0.22), 2));
  const block = (x0, x1, y0, y1, z0, z1, worn, ns) => {      // z0: its front
    const N = max(3, round((x1 - x0) / 0.14)), rows = [], e = 0.018; for (let i = 0; i <= N; i++) { const u = i / N, x = lerp(x0, x1, u), end = i === 0 || i === N ? 1 : 0, c = 0.016 * (noise(x * 9 + ns, y1 * 7, 2) - 0.5) + (noise(x * 5 + ns, y1 * 3, 8) > 0.74 ? 0.020 : 0), dy = -(worn ? hollow(x) : 0) - 0.010 * (noise(x * 4 + ns, y1, 4) - 0.5) - 0.006 * end, a = 0.55, lo = 0.60, sd = sst(0.26, 0.5, abs(x) / w), f = worn ? -0.42 + 0.44 * sd : 0;
      rows.push([[x, y0, z0 - 0.004, a], [x, lerp(y0, y1, 0.55), z0 + 0.006 * (noise(x * 6 + ns, y1, 6) - 0.5), 0.92], [x, y1 - e * 1.2 + dy - c, z0 + 0.002, 1.02, f], [x, y1 - 0.004 + dy - c * 0.5, z0 - e - c, 1.10, f], [x, y1 + dy, z0 - 0.07 - c, 1.06, f], [x, y1 + dy * 0.8, lerp(z0, z1, 0.62), 1.0, f * 0.9], [x, y1 + dy * 0.35, z1 + 0.05, 0.80, 0.02 + 0.10 * sd], [x, y1 - 0.05, z1, lo]]); }
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[0].length; j++) q.quad(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j]);
    for (const [R, f] of [[rows[0], 1], [rows[N], 0]]) { const m = [R[0][0], (y0 + y1) / 2, (z0 + z1) / 2, 0.22], P = [...R, [R[0][0], y0, z1, 0.2]].map(p => [p[0], p[1], p[2], 0.22, -1]); for (let j = 0; j < P.length; j++) { const a = P[j], b = P[(j + 1) % P.length]; f ? q.tri(a, b, m) : q.tri(b, a, m); } } };
  for (let i = 0; i < n; i++) { const y1 = (i + 1) * rise, z0 = -i * tread, k = 2 + (r() < 0.4 ? 1 : 0), at = [-w / 2]; for (let j = 1; j < k; j++) at.push(-w / 2 + w * (j / k + (r() - 0.5) * 0.26)); at.push(w / 2);
    for (let j = 0; j < k; j++) { q.c.copy(A).multiplyScalar(0.86 + 0.22 * r()); const o = 0.008 * (r() - 0.5); block(at[j] + 0.004, at[j + 1] - 0.004, y1 - rise - 0.06, y1 + o, z0 + 0.012 * (r() - 0.5), z0 - tread - 0.05, true, r() * 60); if (j && grass && r() < 0.6 * grass) tuft(S, r, at[j], y1 - rise * (r() < 0.5 ? 0 : 0.9) + 0.004, z0 + 0.01, 0, 1, 0.09 + 0.05 * r(), 4 + floor(r() * 4)); }
    if (grass) for (let j = 0; j < 5; j++) if (r() < 0.55 * grass) { const x = (r() < 0.5 ? -1 : 1) * w * (0.30 + 0.19 * r()); tuft(S, r, x, y1 + 0.002, z0 - tread + 0.02, 0, 1, 0.07 + 0.08 * r(), 4 + floor(r() * 5)); } }
  if (sides) for (const e of [-1, 1]) { let z = 0.18; const end = -n * tread; for (let i = 0; z > end + 0.1; i++) { const l = min(0.62 + 0.4 * r(), z - end), za = z, zb = z - l, y = (v) => cl(-v / tread + 0.9, 0.55, n + 0.25) * rise; q.c.copy(A).multiplyScalar(0.72 + 0.2 * r()); const x0 = e * (w / 2 + 0.005), x1 = e * (w / 2 + 0.20 + 0.03 * r()), up = 0.03 * r(), c = 0.022; const P = [[za, -0.1], [za - 0.004, y(za) + up - c], [za - c, y(za - c) + up], [zb + c, y(zb + c) + up], [zb + 0.004, y(zb) + up - c], [zb, -0.1]], K = [0.55, 0.95, 1.05, 1.0, 0.9, 0.55], xa = min(x0, x1), xb = max(x0, x1), inner = e > 0 ? xa : xb, ring = (x, d) => P.map(([a, b], j) => [x, b - d * (j > 0 && j < 5 ? 1 : 0), a, K[j] * (x === inner ? 0.45 : 1)]); const R = [ring(xa, 0.016), ring(xa + 0.018, 0), ring(xb - 0.018, 0), ring(xb, 0.016)]; q.sew([R[3], R[2], R[1], R[0]], false); q.lid(R[0], true); q.lid(R[3], false); z = zb - 0.012; } }
  G.add(q.mesh('steps', stone(moss, 1.7, 0.5), 40)); if (S.P.length) G.add(green(S, 'grass in the steps')); G.name = 'pale steps'; G.userData.top = (z) => cl(floor(-z / tread) + 1, 0, n) * rise; return G;
}
