// The city under the ridge (beats 366-396.2), 2026-12-22. It was one box, a thousand times, with squares of light on it,
// and from the ridge it read as cardboard (Jerry). Now it is built the way a small harbour city is: streets of tiled
// houses with eaves, blocks of flats with a balcony to every door, a tank on the roof and a stair tower, shops with
// lit fronts, awnings and signs, office towers that step back as they go up, warehouses by the water, trees between
// them, a railway on its piers with a train going through, a big wheel on the shore, boats out on the bay.
//
// Every building is a kit: real geometry, made once, one instanced mesh each (townBuild puts them on the streets' own
// grid). Each wall knows its own windows (uv counted in windows and floors), so a window never runs over a corner; the
// shader draws frames, sills, curtains and rooms behind them, and the light of the evening on the walls. Houses far off
// use plainer kits. A ship going up puts out the lights round it, street by street, as before (zone_launch.js).
import * as THREE from 'three';
import { litWords } from './signs.js';

const FH = 0.8, CW = 0.72;           // a storey, a window's share of the wall
// kinds of surface (the shader's switch)
const WIN = 0, GLASS = 1, DOOR = 2, PLAIN = 3, TILE = 4, SHOP = 5, SIGN = 6, METAL = 7, BEACON = 8, LEAF = 9, RAIL = 10, TRAIN = 11;

const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
class Kit {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.f = 0; }
  // corners a b c d anticlockwise seen from outside, a at u 0 v 0, b at u 1 v 0
  quad(a, b, c, d, mat, us = 1, vs = 1) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], L = Math.hypot(...n) || 1, f = this.f++;
    for (const [q, u, v] of [[a, 0, 0], [b, us, 0], [c, us, vs], [a, 0, 0], [c, us, vs], [d, 0, vs]]) { this.p.push(...q); this.n.push(n[0] / L, n[1] / L, n[2] / L); this.u.push(u, v); this.m.push(mat, us, vs, f % 61); }
  }
  tri(a, b, c, mat, us = 1, vs = 1) { this.quad(a, b, c, c, mat, us, vs); this.p.length -= 9; this.n.length -= 9; this.u.length -= 6; this.m.length -= 12; }
  // a box standing on y; side: one kind for all four walls or [front +z, right +x, back -z, left -x]
  box(x, z, w, d, y, h, side = PLAIN, top = PLAIN) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h, S = Array.isArray(side) ? side : [side, side, side, side], fl = Math.max(1, Math.round(h / FH)), cw = Math.max(1, Math.round(w / CW)), cd = Math.max(1, Math.round(d / CW));
    if (S[0] !== null) this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], S[0], cw, fl);
    if (S[1] !== null) this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], S[1], cd, fl);
    if (S[2] !== null) this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], S[2], cw, fl);
    if (S[3] !== null) this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], S[3], cd, fl);
    if (top !== null) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, w, d);
    return this;
  }
  parapet(x, z, w, d, y, h = 0.16, t = 0.12, mat = PLAIN) { this.box(x, z + d / 2 - t / 2, w, t, y, h, mat, mat); this.box(x, z - d / 2 + t / 2, w, t, y, h, mat, mat); this.box(x + w / 2 - t / 2, z, t, d - 2 * t, y, h, mat, mat); this.box(x - w / 2 + t / 2, z, t, d - 2 * t, y, h, mat, mat); return this; }
  // a tiled roof, its ridge along x; hip 0: gables, up to 1: a pyramid's ends
  roof(x, z, w, d, y, h, over = 0.24, hip = 0) {
    const x0 = x - w / 2 - over, x1 = x + w / 2 + over, z0 = z - d / 2 - over, z1 = z + d / 2 + over, k = hip * Math.min(w, d) * 0.5, r0 = x0 + k, r1 = x1 - k, yr = y + h, ye = y - over * h / (d / 2 + over) * 0.7, th = 0.07;
    this.quad([x0, ye, z1], [x1, ye, z1], [r1, yr, z], [r0, yr, z], TILE, (x1 - x0) / 0.2, 1); this.quad([x1, ye, z0], [x0, ye, z0], [r0, yr, z], [r1, yr, z], TILE, (x1 - x0) / 0.2, 1);
    if (hip > 0) { this.tri([x1, ye, z1], [x1, ye, z0], [r1, yr, z], TILE, d / 0.2, 1); this.tri([x0, ye, z0], [x0, ye, z1], [r0, yr, z], TILE, d / 0.2, 1); }
    else { const a = x + w / 2, b = x - w / 2; this.tri([a, y, z + d / 2], [a, y, z - d / 2], [a, yr - th, z], PLAIN, 1, 1); this.tri([b, y, z - d / 2], [b, y, z + d / 2], [b, yr - th, z], PLAIN, 1, 1); }
    this.quad([x0, ye - th, z1], [x1, ye - th, z1], [x1, ye, z1], [x0, ye, z1], METAL); this.quad([x1, ye - th, z0], [x0, ye - th, z0], [x0, ye, z0], [x1, ye, z0], METAL);
    this.box((r0 + r1) / 2, z, Math.max(0.1, r1 - r0), 0.1, yr - 0.03, 0.09, METAL, METAL); return this;
  }
  cyl(x, z, r, y, h, mat, n = 10, top = PLAIN, r2 = r, fl = 1) { const P = (i, R, yy) => { const a = i / n * 6.28319; return [x + Math.cos(a) * R, yy, z - Math.sin(a) * R]; }, us = Math.max(1, Math.round(6.283 * r / CW / n));
    for (let i = 0; i < n; i++) { const f = this.f; this.quad(P(i, r, y), P(i + 1, r, y), P(i + 1, r2, y + h), P(i, r2, y + h), mat, us, fl); if (mat === GLASS) this.f = f; if (top !== null) this.tri([x, y + h, z], P(i, r2, y + h), P(i + 1, r2, y + h), top); } this.f++; return this; }
  // a thin bar between two points
  bar(a, b, t, mat = METAL) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize(); const s = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = new THREE.Vector3().crossVectors(d, s).normalize(), P = (q, i, j) => [q[0] + (s.x * i + u.x * j) * t / 2, q[1] + (s.y * i + u.y * j) * t / 2, q[2] + (s.z * i + u.z * j) * t / 2];
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.quad(P(a, i, j), P(a, k, l), P(b, k, l), P(b, i, j), mat, 1, 1); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 4)); return g; }
}

// ---------------------------------------------------------------- the kits (front: +z, the street)
function house(v) {
  const k = new Kit(), r = rnd(31 + v * 97), w = 2.7 + r() * 0.5, d = 2.1 + r() * 0.4;
  k.box(0, 0, w, d, 0, 0.14, PLAIN, PLAIN);
  if (v % 2) { k.box(0, 0, w * 0.96, d * 0.94, 0.14, FH, WIN, null); k.roof(0, 0, w * 0.96, d * 0.94, 0.14 + FH, 0.34, 0.26, 0.5); k.box(-w * 0.1, -0.08, w * 0.68, d * 0.7, 0.3 + FH, FH, WIN, null); k.roof(-w * 0.1, -0.08, w * 0.68, d * 0.7, 0.3 + FH * 2, 0.6, 0.25, v % 3 ? 0.9 : 0); }     // a smaller upper floor, a skirt of roof round it
  else { k.box(0, 0, w * 0.94, d * 0.92, 0.14, FH * 2, WIN, null); k.roof(0, 0, w * 0.94, d * 0.92, 0.14 + FH * 2, 0.7, 0.28, 0); k.box(0, d * 0.46 + 0.16, w * 0.6, 0.34, 0.14 + FH, 0.05, METAL, METAL); k.box(0, d * 0.46 + 0.32, w * 0.6, 0.03, 0.14 + FH, 0.3, RAIL, RAIL); }                          // two floors, a balcony over the door
  k.box(w * 0.3, d * 0.5 + 0.12, 0.7, 0.5, 0.1 + FH * 0.86, 0.06, METAL, METAL); k.box(w * 0.3, d * 0.475, 0.42, 0.05, 0.14, FH * 0.72, [SHOP, PLAIN, PLAIN, PLAIN], PLAIN);     // the porch, its lamp on
  k.box(-w * 0.62, 0.3, 0.3, 0.22, 0, 0.3, METAL, METAL); k.box(w * 0.2, -d * 0.2, 0.16, 0.16, 1.6 + 0.3, 0.75, PLAIN, METAL);
  for (const s of [-1, 1]) k.box(s * w * 0.36 - (s > 0 ? 0 : 0.1), d * 0.5 + 0.62, w * 0.42, 0.07, 0, 0.3, PLAIN, PLAIN);   // the garden wall, open in the middle
  return k.geo();
}
function flats(F, v) {
  const k = new Kit(), w = 5.4, d = 2.0, H = F * FH + 0.3, r = rnd(501 + v * 31 + F);
  k.box(0, 0, w, d, 0, 0.3, PLAIN, null); k.box(0, 0, w, d, 0.3, F * FH, [DOOR, PLAIN, WIN, PLAIN], PLAIN);
  for (let f = 0; f < F; f++) { const y = 0.3 + f * FH; k.box(0, d / 2 + 0.24, w, 0.48, y - 0.05, 0.07, PLAIN, PLAIN); k.box(0, d / 2 + 0.46, w, 0.04, y + 0.02, 0.3, RAIL, RAIL); }
  for (let i = 0; i <= 4; i++) k.box(-w / 2 + i * w / 4 + (i === 0 ? 0.03 : i === 4 ? -0.03 : 0), d / 2 + 0.23, 0.06, 0.46, 0.25, F * FH + 0.05, PLAIN, PLAIN);     // the walls between one flat's balcony and the next
  k.box(0, d / 2 + 0.24, w, 0.5, H - 0.03, 0.07, PLAIN, PLAIN);
  k.box((v ? 1 : -1) * (w / 2 + 0.42), -0.2, 0.84, 1.3, 0, H + 0.75, [WIN, PLAIN, WIN, PLAIN], PLAIN);                                                            // the stairs
  k.parapet(0, 0, w, d, H); k.cyl(-1.1, -0.2, 0.42, H + 0.42, 0.6, METAL, 10, PLAIN); for (const [x, z] of [[-1.4, 0.1], [-0.8, 0.1], [-1.4, -0.5], [-0.8, -0.5]]) k.box(x, z, 0.06, 0.06, H, 0.44, METAL, null);
  for (let i = 0; i < 3; i++) k.box(0.4 + i * 0.7, 0.3 - r() * 0.7, 0.42, 0.3, H, 0.26, METAL, METAL);
  k.bar([1.9, H, -0.6], [1.9, H + 1.1, -0.6], 0.035); k.bar([1.6, H + 0.95, -0.6], [2.2, H + 0.95, -0.6], 0.03); k.bar([1.7, H + 0.75, -0.6], [2.1, H + 0.75, -0.6], 0.03);
  return k.geo();
}
function shop(v) {
  const k = new Kit(), r = rnd(77 + v * 131), w = 2.3 + r() * 0.5, d = 2.7, F = 2 + v % 3, H = F * FH + 0.12;
  k.box(0, 0, w, d, 0, FH + 0.12, [SHOP, PLAIN, PLAIN, PLAIN], null); k.box(0, 0, w, d, FH + 0.12, (F - 1) * FH, [WIN, PLAIN, WIN, PLAIN], PLAIN); k.parapet(0, 0, w, d, H, 0.2);
  const y = FH * 0.98; k.quad([-w / 2, y - 0.16, d / 2 + 0.42], [w / 2, y - 0.16, d / 2 + 0.42], [w / 2, y + 0.12, d / 2], [-w / 2, y + 0.12, d / 2], RAIL, w / 0.22, 1); k.quad([w / 2, y - 0.2, d / 2 + 0.42], [-w / 2, y - 0.2, d / 2 + 0.42], [-w / 2, y - 0.02, d / 2], [w / 2, y - 0.02, d / 2], METAL);           // the awning
  k.box(0, d / 2 + 0.04, w * 0.82, 0.08, FH + 0.2, 0.26, [SIGN, METAL, METAL, METAL], METAL); k.box(w / 2 - 0.12, d / 2 + 0.24, 0.1, 0.36, FH + 0.5, Math.max(0.5, (F - 1) * FH * 0.72), [METAL, SIGN, METAL, SIGN], METAL);                                                                                 // its name over the door, and a sign down the corner
  if (v % 2) { k.box(0, 0.5, w * 0.8, 0.1, H + 0.42, 0.8, [SIGN, METAL, METAL, METAL], METAL); for (const x of [-0.7, 0, 0.7]) { k.bar([x, H, 0.42], [x, H + 1.2, 0.42], 0.05); k.bar([x, H, -0.2], [x, H + 1.0, 0.42], 0.04); } }                                                                            // a hoarding on the roof
  else { k.box(-0.4, -0.5, 0.9, 0.8, H, 0.55, PLAIN, PLAIN); k.box(0.6, -0.2, 0.36, 0.36, H, 0.3, METAL, METAL); }
  k.box(-w / 2 + 0.25, d / 2 + 0.2, 0.26, 0.2, 0, 0.5, [SIGN, METAL, METAL, METAL], METAL); return k.geo();       // a drinks machine
}
function office(F, v) {
  const k = new Kit(), r = rnd(901 + v * 57 + F), w = 4.6 - v * 0.35, d = 4.3 - r() * 0.5, F1 = Math.round(F * (0.6 + 0.12 * v)), y0 = 1.1;
  k.box(0, 0, w + 0.9, d + 0.9, 0, y0, SHOP, PLAIN); k.box(0, 0, w + 1.1, d + 1.1, y0, 0.1, METAL, PLAIN);
  k.box(0, 0, w, d, y0 + 0.1, F1 * FH, GLASS, PLAIN); const y1 = y0 + 0.1 + F1 * FH; k.parapet(0, 0, w, d, y1, 0.22);
  const w2 = w * 0.74, d2 = d * 0.74, F2 = F - F1; k.box(0, 0, w2, d2, y1, F2 * FH, GLASS, PLAIN); const y2 = y1 + F2 * FH; k.parapet(0, 0, w2, d2, y2, 0.26);
  const n = v === 1 ? 6 : v === 2 ? 3 : 4;                                                                          // fins up the walls
  for (let i = 0; i <= n; i++) { const t = -0.5 + i / n; for (const s of [-1, 1]) { k.box(t * (w - 0.1), s * (d / 2 + 0.05), 0.12, 0.12, y0 + 0.1, F1 * FH + 0.12, PLAIN, PLAIN); k.box(s * (w / 2 + 0.05), t * (d - 0.1), 0.12, 0.12, y0 + 0.1, F1 * FH + 0.12, PLAIN, PLAIN); if (i === 0 || i === n) k.box(t * (w2 - 0.1), s * (d2 / 2 + 0.04), 0.1, 0.1, y1, F2 * FH + 0.12, PLAIN, PLAIN); } }
  if (v === 0) { k.box(0, 0, w2 * 0.6, d2 * 0.6, y2, 1.0, METAL, PLAIN); k.bar([0, y2 + 1, 0], [0, y2 + 3.6, 0], 0.09); k.box(0, 0, 0.16, 0.16, y2 + 3.6, 0.16, BEACON, BEACON); for (let i = 1; i < 4; i++) k.bar([-0.3 + i * 0.05, y2 + 1 + i * 0.6, 0], [0.3 - i * 0.05, y2 + 1 + i * 0.6, 0], 0.04); }
  if (v === 1) { k.box(0, 0, w2 * 0.9, 0.16, y2 + 0.1, 1.1, [SIGN, METAL, SIGN, METAL], METAL); k.box(0.7, -0.9, 0.9, 0.7, y2, 0.5, METAL, METAL); }
  if (v === 2) { k.roof(0, 0, w2, d2, y2, 1.5, 0.05, 1); k.bar([0, y2 + 1.4, 0], [0, y2 + 2.5, 0], 0.06); k.box(0, 0, 0.13, 0.13, y2 + 2.5, 0.13, BEACON, BEACON); }
  for (let i = 0; i < 3; i++) k.box(-w / 2 + 0.45, -1 + i * 0.8, 0.4, 0.5, y1, 0.28, METAL, METAL); return k.geo();
}
function round(F) { const k = new Kit(); k.cyl(0, 0, 3.3, 0, 1.1, SHOP, 20, PLAIN, 3.3, 1); const y = 1.1; k.cyl(0, 0, 2.5, y, F * FH, GLASS, 20, PLAIN, 2.5, F); for (let i = 1; i * 4 < F; i++) k.cyl(0, 0, 2.62, y + i * 4 * FH - 0.06, 0.12, PLAIN, 20, PLAIN); const t = y + F * FH; k.cyl(0, 0, 2.7, t, 0.2, PLAIN, 20, PLAIN); k.cyl(0, 0, 1.9, t + 0.2, 1.0, SIGN, 16, PLAIN); k.cyl(0, 0, 2.2, t + 1.2, 0.14, PLAIN, 16, PLAIN); k.bar([0, t + 1.3, 0], [0, t + 5, 0], 0.12); k.box(0, 0, 0.2, 0.2, t + 5, 0.2, BEACON, BEACON); return k.geo(); }
function shed() { const k = new Kit(); k.box(0, 0, 6.2, 3.6, 0, 1.5, PLAIN, null); k.roof(0, 0, 6.2, 3.6, 1.5, 0.7, 0.16, 0); for (let i = -1; i <= 1; i++) { k.box(i * 1.9, 1.82, 1.1, 0.05, 0, 1.05, [i ? METAL : SHOP, METAL, METAL, METAL], METAL); k.cyl(i * 1.9, 0, 0.2, 2.1, 0.32, METAL, 8, METAL); k.box(i * 1.9, 1.95, 0.26, 0.24, 1.18, 0.07, BEACON + 0.4, METAL); } for (let i = 0; i < 5; i++) k.box(-2.6 + (i % 3) * 0.75, 2.5 + (i > 2 ? 0.1 : 0), 0.66, 0.5, i > 2 ? 0.45 : 0, 0.42, RAIL, RAIL); return k.geo(); }
function crane() { const k = new Kit(), H = 7.4; for (const [x, z] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) k.bar([x, 0, z], [x * 0.8, H, z * 0.8], 0.24, RAIL); for (const z of [-0.9, 0.9]) { k.bar([-1.2, 2.6, z], [1.2, 2.6, z], 0.16, RAIL); k.bar([-1.2, 2.6, z], [1.05, H, z * 0.9], 0.11, RAIL); } k.box(0, 0, 2.5, 1.9, H, 0.3, METAL, METAL); k.box(-1.6, 0, 1.6, 1.2, H + 0.3, 0.9, WIN, METAL); k.bar([-3, H + 0.5, 0], [6.8, H + 0.5, 0], 0.3, RAIL); k.bar([0, H + 0.4, 0], [0, H + 3.2, 0], 0.22, RAIL); k.bar([0, H + 3.2, 0], [6.4, H + 0.6, 0], 0.07); k.bar([0, H + 3.2, 0], [-2.8, H + 0.6, 0], 0.07); k.bar([5, H + 0.4, 0], [5, H - 3, 0], 0.05); k.box(5, 0, 0.9, 0.6, H - 3.6, 0.55, RAIL, RAIL); k.box(0, 0, 0.18, 0.18, H + 3.2, 0.18, BEACON, BEACON); return k.geo(); }
function boat(v) { const k = new Kit(), L = v ? 2.6 : 1.7, W = v ? 0.55 : 0.4, P = (t, s, y) => [t * L, y, s * W * (t > 0.2 ? Math.sqrt(Math.max(0, 1 - ((t - 0.2) / 0.8) ** 2)) : 1)], N = 6, y1 = v ? 0.55 : 0.4; for (let i = 0; i < N; i++) { const a = -1 + i * 2 / N, b = a + 2 / N, q = y => y + 0; for (const s of [1, -1]) { const A = P(a, s * 0.75, -0.1), B = P(b, s * 0.75, -0.1), C = P(b, s, y1 + 0.12 * Math.max(0, b)), D = P(a, s, y1 + 0.12 * Math.max(0, a)); s > 0 ? k.quad(A, B, C, D, RAIL) : k.quad(B, A, D, C, RAIL); } k.quad(P(a, 1, y1 - 0.05), P(b, 1, y1 - 0.05), P(b, -1, y1 - 0.05), P(a, -1, y1 - 0.05), PLAIN); } k.quad(P(-1, -1, -0.1), P(-1, 1, -0.1), P(-1, 1, y1), P(-1, -1, y1), RAIL);
  k.box(-L * 0.3, 0, L * 0.6, W * 1.15, y1 - 0.05, 0.55, SHOP, PLAIN); if (v) k.box(-L * 0.2, 0, L * 0.3, W * 0.8, y1 + 0.5, 0.42, SHOP, PLAIN); const m = y1 + (v ? 2 : 1.5); k.bar([-L * 0.1, y1, 0], [-L * 0.1, m, 0], 0.05); k.bar([-L * 0.1, m, 0], [L * 0.96, y1 + 0.1, 0], 0.02); k.box(-L * 0.1, 0, 0.13, 0.13, m, 0.13, BEACON + 0.4, METAL); return k.geo(); }
function tree(v) { const k = new Kit(), r = rnd(11 + v * 7), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; k.bar([0, 0, 0], [0, 0.7, 0], 0.12); for (const [x, y, z, s] of v ? [[0, 1.0, 0, 0.62]] : [[0, 1.05, 0, 0.56], [0.36, 0.86, 0.16, 0.4], [-0.3, 0.84, -0.22, 0.42]]) { const J = (i) => { const h = 1 + 0.16 * Math.sin(p.getX(i) * 7 + p.getY(i) * 9 + v) * Math.cos(p.getZ(i) * 8); return [x + p.getX(i) * s * h, y + p.getY(i) * s * h * 0.9, z + p.getZ(i) * s * h]; }; const f = k.f; for (let i = 0; i < p.count; i += 3) { k.tri(J(i), J(i + 1), J(i + 2), LEAF); for (let c = 0; c < 3; c++) { const o = k.n.length - 9 + c * 3; const q = [p.getX(i + c), p.getY(i + c), p.getZ(i + c)]; k.n[o] = q[0]; k.n[o + 1] = q[1]; k.n[o + 2] = q[2]; } } k.f = f; } return k.geo(); }
// far off: the shape and its windows are enough
function plain(kind, F) { const k = new Kit(), H = F * FH; if (kind === 'h') { k.box(0, 0, 2.6, 2.1, 0, FH * 2, WIN, null); k.roof(0, 0, 2.6, 2.1, FH * 2, 0.7, 0.22, 0); } else { const w = kind === 'f' ? 5.6 : 4.8, d = kind === 'f' ? 2.3 : 4.4; k.box(0, 0, w, d, 0, H, kind === 'f' ? [DOOR, PLAIN, WIN, PLAIN] : GLASS, PLAIN); k.box(-0.8, 0, 1.4, 1.1, H, 0.7, PLAIN, PLAIN); if (F > 11) k.box(0, 0, w * 0.7, d * 0.7, H, FH * 2, GLASS, PLAIN); } return k.geo(); }

const FRAG = (NOISE, SKY, train) => `#include <clipping_planes_pars_fragment>
  ${NOISE} ${SKY} uniform float uB, uWave, uY0; uniform vec3 uPC; varying vec3 vW, vN; varying vec2 vS, vU; varying vec4 vM;
  vec3 hue(float k) { return k < 0.2 ? vec3(1.0, 0.30, 0.52) : k < 0.4 ? vec3(0.28, 0.86, 0.92) : k < 0.6 ? vec3(1.0, 0.62, 0.20) : k < 0.8 ? vec3(0.62, 0.45, 1.0) : vec3(1.0, 0.92, 0.80); }
  vec3 wallC(float k) { return k < 0.18 ? vec3(0.62, 0.53, 0.48) : k < 0.34 ? vec3(0.46, 0.45, 0.50) : k < 0.46 ? vec3(0.50, 0.25, 0.21) : k < 0.60 ? vec3(0.36, 0.44, 0.55) : k < 0.76 ? vec3(0.72, 0.68, 0.68) : k < 0.88 ? vec3(0.60, 0.44, 0.28) : vec3(0.26, 0.42, 0.44); }
  void main() {
    #include <clipping_planes_fragment>
    float dist = length(vW - cameraPosition), sd = vS.x; vec3 V = (vW - cameraPosition) / max(dist, 0.01), N = normalize(vN);
    float lit = 1.0 - smoothstep(0.0, 0.6, uB - vS.y), k = floor(vM.x + 0.5), hy = max(vW.y - uY0, 0.0);
    vec2 u = vU, c = floor(min(u, vM.yz - 0.001)), f = u - c, fw = fwidth(vU); float det = 1.0 - smoothstep(0.30, 0.85, max(fw.x, fw.y)); vec2 cs = c + vM.w * 7.31 + sd * vec2(91.0, 57.0);
    // the evening on a wall: the violet sky from above, the planet's red from its side, the streets' lamps from below
    vec3 pl = normalize(vec3(uPD.x, 0.42, uPD.z)); float nl = max(dot(N, pl), 0.0);
    vec3 lamp = mix(vec3(1.0, 0.52, 0.22), vec3(1.0, 0.80, 0.56), h1(vec2(sd * 9.0, 5.0)));
    vec3 L = mix(vec3(0.17, 0.13, 0.32), vec3(0.055, 0.085, 0.20), uNight) * (0.62 + 0.38 * N.y) + mix(vec3(1.05, 0.44, 0.42), vec3(0.16, 0.18, 0.34), uNight) * nl * 0.62;
    L *= 0.55 + 0.45 * smoothstep(0.0, 3.0, hy); L += lamp * lit * 0.42 * exp(-hy * 0.95) * (1.0 - max(N.y, 0.0));
    float wk = h1(vec2(floor(sd * 997.0), 3.0)); vec3 wall = wallC(wk), alb = wall, em = vec3(0.0);
    vec3 R = reflect(V, N); vec3 mir = mix(mix(vec3(0.72, 0.36, 0.52), vec3(0.10, 0.14, 0.30), uNight), mix(vec3(0.13, 0.10, 0.27), vec3(0.02, 0.035, 0.10), uNight), smoothstep(-0.05, 0.5, R.y)) + vec3(0.85, 0.28, 0.28) * pow(max(dot(R, uPD), 0.0), 7.0) * (1.0 - 0.6 * uNight);
    if (k < 0.5 || (k > 1.5 && k < 2.5)) {                       // windows in a wall; the tall doors behind a balcony
      bool dr = k > 1.0; vec4 b = dr ? vec4(0.10, 0.90, 0.06, 0.80) : vec4(0.20, 0.80, 0.30, 0.80);
      float in0 = step(b.x, f.x) * step(f.x, b.y) * step(b.z, f.y) * step(f.y, b.w); vec2 g = (f - b.xz) / (b.yw - b.xz);
      float fr = 1.0 - step(0.07, g.x) * step(g.x, 0.93) * step(0.07, g.y) * step(g.y, 0.94) * step(0.035, abs(g.x - 0.5));
      float gone = step(0.94, h1(cs * 1.7 + 4.0)), on = max(step(0.50, h1(cs + 1.3)) * lit, gone * 0.7), kk = h1(cs + 8.8);
      vec3 rm = mix(lamp, kk < 0.12 ? vec3(0.50, 0.72, 1.0) : kk < 0.28 ? vec3(1.0, 0.36, 0.20) : kk < 0.6 ? vec3(1.0, 0.62, 0.26) : vec3(1.0, 0.80, 0.50), 0.7) * (0.45 + 0.65 * g.y) * (0.55 + 0.75 * h1(cs + 12.0));
      float cur = kk < 0.55 ? 1.0 - smoothstep(0.02, 0.05, min(g.x, 1.0 - g.x) - (0.10 + 0.22 * h1(cs + 2.2))) : step(1.0 - 0.6 * h1(cs + 6.1), g.y);           // curtains drawn to the sides, or a blind half down
      rm *= mix(1.0, 0.62, cur); rm *= 0.82 + 0.18 * step(0.3, fract(g.x * 3.0 + kk));
      vec3 win = mix(mir * 0.55 + vec3(0.012, 0.012, 0.03), rm * 1.05, on);
      float sill = dr ? 0.0 : step(b.x - 0.04, f.x) * step(f.x, b.y + 0.04) * step(b.z - 0.07, f.y) * step(f.y, b.z), head2 = dr ? 0.0 : step(b.x, f.x) * step(f.x, b.y) * step(b.w - 0.05, f.y) * step(f.y, b.w);
      alb *= 1.0 - 0.22 * step(f.y, 0.035) * det; alb = mix(alb, alb * 1.35 + 0.05, sill * det); alb *= 0.9 + 0.14 * n1(u * 3.0 + sd * 50.0);
      float a = in0 * (1.0 - fr); vec3 avg = lamp * 0.20 * lit;
      em = mix(avg, win * a, det); alb = mix(alb * 0.8, mix(alb, vec3(0.10, 0.09, 0.12), in0), det); em *= 1.0 - 0.35 * head2 * det;
    } else if (k < 1.5) {                                        // office glass: long bands, whole floors lit or dark, the sky in the rest
      float band = step(0.20, f.y) * step(f.y, 0.92), mu = step(0.05, abs(fract(u.x) - 0.0)) * step(fract(u.x), 0.95), fl = h1(vec2(c.y * 3.1 + sd * 40.0, vM.w > 60.0 ? 1.0 : 2.0)), on = lit * step(0.56, fl * 0.55 + 0.45 * h1(vec2(floor(u.x * 0.5), c.y) + vM.w * 3.0 + sd * 70.0)) + step(0.96, h1(cs + 9.0)) * 0.6;
      vec3 rm = mix(vec3(1.0, 0.64, 0.32), vec3(0.55, 0.78, 1.0), step(0.66, h1(vec2(sd * 31.0, 2.0)))) * (0.22 + 0.42 * f.y) * (0.6 + 0.6 * h1(cs + 3.0)); rm += vec3(1.0, 0.88, 0.70) * step(0.82, f.y) * step(fract(u.x * 2.0), 0.55) * 0.45; rm *= 1.0 - 0.5 * step(f.y, 0.20 + 0.34 * h1(vec2(floor(u.x * 3.0), c.y) + sd * 9.0));       // the strip lights on the ceilings
      vec3 gl = mix(mir * 0.55, rm * 1.15 + mir * 0.16, clamp(on, 0.0, 1.0)); alb = mix(vec3(0.20, 0.20, 0.27), wall * 0.5, 0.4);
      em = mix(gl * 0.60, gl * band * mu, det); alb *= mix(0.4, 1.0 - 0.92 * band * mu, det);
    } else if (k < 3.5) { alb *= N.y > 0.5 ? mix(vec3(0.55, 0.55, 0.62), vec3(0.72), step(0.5, fract(sd * 7.0))) * (0.82 + 0.3 * n1(u * 2.3 + sd * 30.0)) : vec3(0.88 + 0.2 * n1(vec2(u.x * 5.0, u.y * 0.8) + sd * 30.0)); }          // plaster and concrete
    else if (k < 4.5) { float t = fract(u.x); vec3 rc = wk < 0.34 ? vec3(0.20, 0.24, 0.36) : wk < 0.62 ? vec3(0.50, 0.20, 0.13) : wk < 0.82 ? vec3(0.18, 0.18, 0.22) : vec3(0.22, 0.34, 0.33); float rows = fract(u.y * 9.0); alb = rc * (mix(0.92, 0.66 + 0.55 * sin(t * 3.14159), det)) * (1.0 - 0.28 * step(rows, 0.16) * det) * (0.85 + 0.3 * h1(floor(vec2(u.x, u.y * 9.0)) + sd * 20.0)); }
    else if (k < 5.5) {                                          // a lit front: glass between posts, shelves behind it, a door
      float px = fract(u.x), post = step(px, 0.07) + step(0.93, px), sh = step(0.55, fract(f.y * 3.0)) * step(f.y, 0.72), goods = h1(floor(vec2(u.x * 7.0, f.y * 9.0)) + sd * 60.0); vec3 rm = mix(vec3(1.0, 0.86, 0.62), vec3(0.86, 0.96, 1.0), step(0.6, h1(vec2(sd * 13.0, 1.0))));
      vec3 in1 = rm * (0.75 + 0.6 * f.y) * mix(1.0, 0.45 + 0.6 * goods, sh * 0.8); in1 = mix(rm * 0.8, in1 * (1.0 - min(post, 1.0) * 0.85), det); float on = max(lit, step(0.8, h1(vec2(sd * 77.0, 7.0))) * 0.8); em = mix(mir * 0.4, in1 * 1.25, on); alb = vec3(0.12); }
    else if (k < 6.5) {                                          // a sign: a coloured panel, bars and dots on it (no words)
      vec2 q = vec2(u.x / vM.y, u.y / vM.z); vec3 h0 = hue(h1(vec2(sd * 43.0 + vM.w, 4.0))), h2 = hue(h1(vec2(sd * 19.0 + vM.w, 6.0))); float asp = vM.y / vM.z, tall = step(asp, 0.8); vec2 g = tall > 0.5 ? vec2(q.x, q.y * 4.0) : vec2(q.x * 5.0, q.y); vec2 gi = floor(g), gf = abs(fract(g) - 0.5);
      float edge = step(0.06, min(q.x, 1.0 - q.x)) * step(0.10, min(q.y, 1.0 - q.y)), sh = h1(gi + sd * 33.0 + vM.w), mark = sh < 0.4 ? step(gf.x, 0.10) + step(gf.y, 0.10) * step(gf.x, 0.32) : sh < 0.75 ? step(abs(length(gf) - 0.24), 0.07) : step(gf.x, 0.30) * step(abs(gf.y - 0.18), 0.06); mark = min(mark, 1.0) * edge;
      vec3 pn = mix(h0 * 0.95, vec3(1.0, 0.96, 0.88), mark); if (sh > 2.0) pn = h2; em = mix(h0 * 0.10, pn * (1.05 + 0.25 * sin(uT * 2.0 + sd * 60.0)), max(lit, step(0.85, fract(sd * 71.0)))); alb = h0 * 0.25; }
    else if (k < 7.5) alb = vec3(0.13, 0.13, 0.17) + 0.05 * wall;
    else if (k < 8.2 || k > 8.8 && k < 8.95) { em = vec3(2.4, 0.22, 0.16) * (0.25 + 0.75 * smoothstep(0.2, 0.9, sin(uT * 2.6 + sd * 40.0))); alb = vec3(0.1); }
    else if (k < 9.5) { alb = mix(vec3(0.20, 0.34, 0.24), vec3(0.42, 0.26, 0.26), h1(vec2(sd * 7.0, 9.0))) * (0.7 + 0.5 * n1(vW.xz * 4.0 + vW.y * 3.0)); L *= 0.75 + 0.5 * max(N.y, 0.0); }
    else if (k < 10.5) { vec3 ac = hue(h1(vec2(sd * 23.0, 8.0))); alb = mix(wall * 1.1, ac * 0.55, step(2.5, vM.y) * step(vM.z, 1.5) * step(0.5, fract(u.x * 0.5)) * step(abs(N.y), 0.99) * step(0.2, N.y)); alb *= 1.0 - 0.35 * step(0.86, f.x) * det * step(1.5, vM.y); }
    else { float w = step(0.12, f.x) * step(f.x, 0.88) * step(0.38, f.y) * step(f.y, 0.80); em = vec3(1.0, 0.88, 0.66) * w * 1.5; alb = mix(vec3(0.70, 0.70, 0.74), vec3(0.85, 0.20, 0.32), step(0.16, f.y) * step(f.y, 0.28)); }
    if (vM.x > 8.3 && vM.x < 8.5) em = vec3(1.0, 0.82, 0.52) * 2.0 * lit;
    vec3 col = alb * L * 1.35 + em;
    vec2 dp = vW.xz - uPC.xz; float dr2 = length(dp); col += (alb * 1.2 + 0.05) * vec3(0.25, 1.0, 0.8) * uPil * exp(-dr2 / 120.0) * max(dot(N.xz, -dp / max(dr2, 0.1)), N.y * 0.4) * 1.1;
    vec3 hz = skyCol(normalize(vec3(V.x, 0.012, V.z)), 0.0); col = mix(col, hz, smoothstep(120.0, 520.0, dist) * 0.92); gl_FragColor = vec4(max(col, 0.0), 1.0); }`;
const VERT = `#include <clipping_planes_pars_vertex>
  attribute vec2 aS; attribute vec4 aM; varying vec3 vW, vN; varying vec2 vS, vU; varying vec4 vM;
  void main() { mat4 I = modelMatrix;
    #ifdef USE_INSTANCING
      I = I * instanceMatrix;
    #endif
    vec4 w = I * vec4(position, 1.0); vW = w.xyz; vN = mat3(I) * normal; vS = aS; vU = uv; vM = aM;
    vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;

// ctx: { r, Y, BAY, low, U, skyU, NOISE, SKY, toS, coast, ridgeD, ridgeH, OX, OZ, PAD, near(x, z): metres from the way }
export function townBuild(ctx) {
  const { r, Y, BAY, low, U, skyU, NOISE, SKY, toS, coast, ridgeD, ridgeH, OX, OZ, near } = ctx, ca = 0.94, sa = 0.342, sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const mat = new THREE.ShaderMaterial({ fog: false, clipping: true, uniforms: { ...skyU(), uPC: U.uPC, uWave: U.uWave, uY0: { value: Y - BAY } }, vertexShader: VERT, fragmentShader: FRAG(NOISE, SKY) });
  const KITS = {}, L = {}, kit = (n) => KITS[n] || (KITS[n] = { house: house, flats: (v) => flats([4, 6, 8, 10][v], v % 2), shop, office: (v) => office([8, 11, 15, 19, 23][v], v % 3), round, shed, crane, boat, tree, ph: () => plain('h', 2), pf: (v) => plain('f', [4, 6, 9][v]), po: (v) => plain('o', [6, 9, 13, 18][v]) }[n.split(':')[0]](+(n.split(':')[1] || 0)));
  const root = new THREE.Group(), S = U.uSite.value, y0 = Y - BAY - 0.3, grid = (gx, gz) => [ca * gx - sa * gz, sa * gx + ca * gz], G0 = [ca * OX + sa * OZ, -sa * OX + ca * OZ].map(v => Math.floor(v / 9) * 9);
  const off = (x, z) => { let nd = 1e9, o = 1e9; for (const s of S) { const d = Math.hypot(x - s.x, z - s.y); if (d < nd) { nd = d; o = s.z + d * 0.012 + sm(15, 27, d) * 14; } } return o + r() * 0.4; };
  const put = (n, gx, gz, rot = 0, y = 0, sc = 1) => { const [x, z] = grid(gx, gz); (L[n] || (L[n] = [])).push([x, z, rot, y, sc]); };
  const RAILZ = 1;                                                       // the railway's street (blocks from the middle)
  for (let i = -34; i < 40; i++) for (let j = -34; j < 40; j++) {
    const gx = G0[0] + (i + 0.5) * 9, gz = G0[1] + (j + 0.5) * 9, [x, z] = grid(gx, gz), s = toS(x, z), co = coast(x, z);
    if (s < -95 || s > 235 || co < 5 || co > 170) continue; if (ridgeD(x, z) < 44 && ridgeH(x, z) > -BAY - 0.4) continue;
    if (ctx.keepOff && ctx.keepOff(x, z)) continue;
    if (r() < 0.05 + 0.34 * sm(100, 235, s)) continue;
    const dn = near(x, z), far = dn > (low ? 70 : 105), down = Math.exp(-((s - 70) ** 2 + (co - 62) ** 2) / 2600), q = r(), tr = (dx, dz) => { if (dn < 80) put('tree:' + (r() < 0.6 ? 0 : 1), gx + dx, gz + dz, r() * 6, 0, 0.7 + r() * 0.5); };
    if (co < 13 && s > 20 && q < 0.6) { put('shed', gx, gz, r() < 0.5 ? 0 : 2); continue; }                                    // along the water
    if (q < down * 1.25) {                                                                                                    // downtown
      const h = down * (0.4 + 0.75 * r()); if (far) { const v = Math.min(3, Math.floor(h * 4.4)); put('po:' + v, gx, gz, Math.floor(r() * 4)); }
      else { const v = Math.min(4, Math.floor(h * 5.2)); put('office:' + v, gx, gz, Math.floor(r() * 4)); tr(-3.3, 3.3); tr(3.3, -3.3); }
    } else if (q < 0.30 + down * 0.8) {                                                                                       // flats, two rows of them
      const t = r() < 0.5 ? 0 : 1; for (const o of [-1.75, 1.9]) { const n = far ? 'pf:' + Math.floor(r() * 3) : 'flats:' + Math.min(3, Math.floor(r() * (2 + 3 * down) + 0.3)); t ? put(n, gx + o, gz, 1) : put(n, gx, gz + o, 0); }
      if (!far) { tr(t ? 0 : 3.3, t ? 3.3 : 0); tr(-3.4, -3.3); }
    } else if (q < 0.52 && !far) {                                                                                             // a row of shops on each side
      for (const [o, t] of [[2.1, 0], [-2.1, 2]]) for (let n = 0; n < 3; n++) if (r() < 0.92) put('shop:' + Math.floor(r() * 6), gx - 2.55 + n * 2.55, gz + o, t); 
    } else if (q > 0.95 && dn < 110) { for (let n = 0; n < 9; n++) tr((r() - 0.5) * 6.4, (r() - 0.5) * 6.4); }                 // a little park
    else for (const [a, b, t] of [[-1.85, 1.95, 0], [1.85, 1.95, 0], [-1.85, -1.95, 2], [1.85, -1.95, 2]]) { if (r() < 0.07) { tr(a, b); continue; } put(far ? 'ph' : 'house:' + Math.floor(r() * 6), gx + a + (r() - 0.5) * 0.3, gz + b, t); if (r() < 0.4) tr(a + 1.75 * Math.sign(a), b - 0.2); }
  }
  // one round tower downtown, two cranes on the quay, boats on the water
  { let bs = null; for (const n in L) if (n.startsWith('office')) L[n].forEach((o, i) => { const d = Math.hypot(toS(o[0], o[1]) - 62, coast(o[0], o[1]) - 48); if (!bs || d < bs.d) bs = { d, n, i, o }; }); if (bs) { L[bs.n].splice(bs.i, 1); L['round:21'] = [bs.o]; } }
  for (const [s0, c0, rt] of [[34, 5.5, 0.4], [88, 5.5, 2.2]]) for (let l = -30; l < 90; l += 1) { const x = OX + (s0 + l) * Math.SQRT1_2, z = OZ + (s0 - l) * Math.SQRT1_2; if (coast(x, z) > c0) { (L.crane || (L.crane = [])).push([x, z, rt, 0.2, 1]); break; } }
  for (let t = 0, c = 0; t < 400 && c < 11; t++) { const s = -10 + r() * 150, l = -70 + r() * 90, x = OX + (s + l) * Math.SQRT1_2, z = OZ + (s - l) * Math.SQRT1_2, co = coast(x, z); if (co > -7 || co < -70 || near(x, z) < 26 || ridgeD(x, z) < 34 || Math.hypot(x - ctx.PAD.x, z - ctx.PAD.z) < 26) continue; (L['boat:' + c % 2] || (L['boat:' + c % 2] = [])).push([x, z, r() * 4, 0.3, 1]); c++; }
  const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), base = -Math.atan2(sa, ca), P = new THREE.Vector3(), Sc = new THREE.Vector3(); let count = 0, tris = 0;
  for (const n in L) { const g = kit(n).clone(), sd = new Float32Array(L[n].length * 2), im = new THREE.InstancedMesh(g, mat, L[n].length);
    L[n].forEach(([x, z, rot, y, sc], i) => { im.setMatrixAt(i, M.compose(P.set(x, y0 + 0.3 + y - 0.02, z), Qn.setFromAxisAngle(up, base + rot * Math.PI / 2), Sc.setScalar(sc))); sd[i * 2] = r(); sd[i * 2 + 1] = n.startsWith('boat') || n === 'crane' ? 1e9 : off(x, z); });
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 2)); im.frustumCulled = false; im.matrixAutoUpdate = false; root.add(im); count += L[n].length; tris += L[n].length * g.attributes.position.count / 3; }
  // the railway: a deck on piers down the middle of a street, and a train on it
  const one = (g, s0 = 0.5) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = s0; a[i * 2 + 1] = 1e9; } g.setAttribute('aS', new THREE.BufferAttribute(a, 2)); return g; };
  { const k = new Kit(), H = 2.5, gz = G0[1] + RAILZ * 9, a = []; for (let gx = G0[0] - 130; gx < G0[0] + 230; gx += 4.5) { const [x, z] = grid(gx, gz); if (coast(x, z) > 2 && coast(x, z) < 165 && !(ridgeD(x, z) < 42 && ridgeH(x, z) > -BAY + 0.5)) a.push(gx); }
    const g0 = a[0], g1 = a[a.length - 1]; root.userData.rail = { g0, g1 };
    for (const gx of a) { const x = gx - g0; k.box(x, 0, 4.5, 1.5, H, 0.28, PLAIN, METAL); for (const s of [-1, 1]) k.box(x, s * 0.72, 4.5, 0.06, H + 0.28, 0.26, RAIL, PLAIN); k.box(x, 0, 0.4, 0.4, 0, H, PLAIN, null); k.box(x, 0, 0.44, 1.3, H - 0.3, 0.3, PLAIN, null); k.bar([x, H + 0.3, 0.68], [x, H + 1.75, 0.68], 0.06); k.bar([x, H + 1.6, 0.68], [x, H + 1.6, -0.1], 0.04); }
    const m = new THREE.Mesh(one(k.geo()), mat), [x, z] = grid(g0, gz); m.position.set(x, y0 + 0.28, z); m.rotation.y = base; m.frustumCulled = false; root.add(m);
    const t = new Kit(); for (let i = 0; i < 6; i++) { const cx = -i * 3.3; t.box(cx, 0, 3.15, 0.98, H + 0.44, 0.86, TRAIN, METAL); t.box(cx, 0, 2.6, 0.7, H + 0.32, 0.12, METAL, null); t.box(cx + 0.5, 0, 0.8, 0.5, H + 1.3, 0.12, METAL, METAL); } t.box(1.6, 0, 0.06, 0.7, H + 0.6, 0.18, BEACON + 0.4, METAL);
    const tm = new THREE.Mesh(one(t.geo(), 0.11), mat); tm.rotation.y = base; tm.frustumCulled = false; root.add(tm); root.userData.train = { m: tm, x, z, y: y0 + 0.28, len: g1 - g0 }; }
  root.userData.stats = { count, tris }; root.userData.mat = mat; root.userData.one = one; return root;
}
// the big wheel on the shore: a double rim of lamps, spokes, sixteen cars; it turns, and its lamps run round on the beat
export function wheelBuild(x, y, z, ry, town) {
  const g = new THREE.Group(), R = 7.2, H = 8.6, turn = new THREE.Group(), mat = town.userData.mat, one = town.userData.one, f = new Kit();
  for (const s of [-1, 1]) { f.bar([0, H, s * 0.9], [-3.4, 0, s * 2.1], 0.3, PLAIN); f.bar([0, H, s * 0.9], [3.4, 0, s * 2.1], 0.3, PLAIN); f.bar([-1.7, H / 2, s * 1.5], [1.7, H / 2, s * 1.5], 0.16, PLAIN); } f.box(0, 0, 9, 5.4, -0.3, 0.6, PLAIN, PLAIN); f.box(0, 3.1, 3, 1, 0.3, 0.9, SHOP, PLAIN); g.add(new THREE.Mesh(one(f.geo(), 0.62), mat));
  const w = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, c = Math.cos(a), s = Math.sin(a), b = (i + 1) / 16 * 6.2832; for (const e of [-0.55, 0.55]) { w.bar([0, 0, e * 1.3], [c * R, s * R, e], 0.055); w.bar([c * R * 0.62, s * R * 0.62, e], [Math.cos(b) * R * 0.62, Math.sin(b) * R * 0.62, e], 0.06); } w.bar([c * R, s * R, -0.55], [c * R, s * R, 0.55], 0.07); } w.cyl(0, 0, 0.01, 0, 0.01, METAL, 3); turn.add(new THREE.Mesh(one(w.geo(), 0.62), mat));
  const rim = new THREE.ShaderMaterial({ clipping: true, uniforms: { uB: { value: 0 }, uK: { value: 1 } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying float vA; void main() { vA = uv.x; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform float uB, uK; varying float vA; void main() {\n#include <clipping_planes_fragment>\n float q = fract(vA * 4.0 - uB * 0.25), n = fract(vA * 64.0), d = smoothstep(0.5, 0.2, abs(n - 0.5)); vec3 c = mix(vec3(1.0, 0.36, 0.62), vec3(0.45, 0.80, 1.0), 0.5 + 0.5 * sin(vA * 12.566 + uB * 0.7854)); c = mix(c, vec3(1.0, 0.86, 0.6), smoothstep(0.7, 1.0, q)); gl_FragColor = vec4(c * (0.35 + 1.5 * d * (0.5 + smoothstep(0.55, 1.0, q))) * uK, 1.0); }' });
  for (const e of [-0.55, 0.55]) { const o = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 6, 96), rim); o.position.z = e; turn.add(o); }
  turn.position.y = H; g.add(turn); const c = new Kit(); c.cyl(0, 0, 0.42, -0.9, 0.62, RAIL, 8, PLAIN, 0.46); c.cyl(0, 0, 0.44, -0.62, 0.26, SHOP, 8, null); c.bar([0, 0, 0], [0, -0.3, 0], 0.06); const cg = c.geo(), cars = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(one(cg.clone(), (i * 0.37) % 1), mat); m.position.set(Math.cos(i / 16 * 6.2832) * R, Math.sin(i / 16 * 6.2832) * R, 0); turn.add(m); cars.push(m); }
  // its hub: a drum that does not turn, on each of its faces a ring of light and the 80 % (Jerry 2026-12-22)
  { const board = new THREE.CylinderGeometry(3, 3, 2.7, 48).rotateX(Math.PI / 2), hoop = new THREE.TorusGeometry(3, 0.11, 6, 64), dark = new THREE.MeshBasicMaterial({ color: 0x1b1440 }), pink = new THREE.MeshBasicMaterial({ color: 0xff8cc4 });
    const drum = new THREE.Mesh(board, dark); drum.position.y = H; g.add(drum); for (const s of [1, -1]) { const h = new THREE.Group(), w = litWords(80, 1.85); w.position.z = 0.08; h.add(new THREE.Mesh(hoop, pink), w); h.position.set(0, H, s * 1.3); h.rotation.y = s > 0 ? 0 : Math.PI; g.add(h); } }
  g.position.set(x, y, z); g.rotation.y = ry; g.traverse(o => { o.frustumCulled = false; }); g.userData = { turn, cars, rim }; return g;
}
export function townUpdate(town, wheel, beat, t) {
  const T = town.userData.train; if (T) { const p = ((t * 13) % (T.len + 60)) - 10, ca = 0.94, sa = 0.342; T.m.position.set(T.x + ca * p, T.y, T.z + sa * p); T.m.visible = p > 18 && p < T.len; }
  if (wheel) { const { turn, cars, rim } = wheel.userData, a = t * 0.09; turn.rotation.z = a; for (const c of cars) c.rotation.z = -a; rim.uniforms.uB.value = beat; }
}
