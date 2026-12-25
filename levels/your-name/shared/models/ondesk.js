// What lies on a desk, seen from a hand's breadth: where the line is no wider than a stroke, a rubber is a house and what a sharpener peels off lies about like fallen leaves.
// All in CENTIMETRES, true size, standing on y = 0: grain, weave and paper of the kit (core.js) are drawn for things of this size. Scale the mesh to what the level needs
// (ch2/level/lesson.js: three metres to a centimetre). Each puts itself into a Kit; what needs a material of its own says so.
//
//   pencil(k, { l, ends })       six-sided, along x; both ends sharpened: one red, one blue. The cone cuts the lacquer in scallops
//   leadPencil(k)                the kind one clicks: along x, its point at 0
//   rubber(k)                    in its sleeve, one end worn round and grey; sleeveGeo() the print on the sleeve (a picture of its own, uv of the whole)
//   crumbGeo(i)                  what is rubbed off, rolled up: three shapes
//   sharpener(k)                 a small wedge of metal
//   curlGeo(i, c)                a shaving: a fan of wood as thin as paper, its scalloped rim still wears the lacquer c; thin() its material, the sun shines through
//   textbook(k)                  a soft cover, not quite flat any more; coverGeo() its front (a picture of its own)
//   pencilCase(k)                linen, with a zip along its back; linen() its material
//   rulerGeo(), glassy()         clear plastic, 18 cm; its marks are painted by the material
//   flagGeo(i)                   a strip of coloured foil that sticks out of a book
import * as THREE from 'three';
import { Kit, box, rbox, rboxLite, lathe, sheet, tube, once, rng, clamp, lerp, smooth, craftMat, TAU, PAINT as FLAT, WOOD, CLOTH, GLAZE, PAPER } from './core.js';
import { change } from 'places/cloth.js';

const PI = Math.PI, _c = new THREE.Color();
// soft bumps for cloth and curls, the same every time
const lump = (x, y, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1 + z)) * 0.5 + Math.sin(y * 2.3 + 1.7 * Math.sin(z * 1.3 - x * 0.7)) * 0.3 + Math.sin((x + z) * 3.1 + y) * 0.2;

// ---------------------------------------------------------------- pencils
const FLATS = 0.345, SLOPE = 0.192, across = (t) => { const a = t + PI / 6, s = ((a % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6; return Math.min(FLATS / Math.cos(s), 0.387); };      // (from the axis to the six-sided outside, one flat below)
export const REDBLUE = [[0xd23527, 0xc42a20], [0x2a4ea6, 0x213f9c]];                      // [lacquer, lead] of either end
export function pencil(k, { l = 17.2, ends = REDBLUE, lead = 0.155 } = {}) {
  const turned = (key, nv, f) => sheet(`desk pencil ${key} ${l} ${lead}`, 48, nv, (u, v) => { const a = u * TAU, [x, r] = f(a, v); return [x, r * Math.cos(a), r * Math.sin(a)]; }, true), x0 = lead / SLOPE;
  ends.forEach(([coat, core], i) => k.at(i ? l : 0, FLATS, 0, { ry: i ? PI : 0 }, () => {
    k.add(turned('lead', 8, (a, v) => { if (v < 0.5) { const q = v / 0.5 * 1.25; return [0.26 + 0.075 * (1 - Math.cos(q)), 0.068 * Math.sin(q) * (1 + 0.10 * Math.cos(a * 2))]; } const x = lerp(0.335, x0, v * 2 - 1); return [x, x * SLOPE]; }), core, FLAT, 0, 0, 0, { v: 0, tint: (x, y, z) => 0.90 + 0.14 * lump(x * 9, y * 14, z * 14) });
    k.add(turned('wood', 4, (a, v) => { const x = lerp(x0, across(a) / SLOPE, v); return [x, x * SLOPE]; }), 0xd9ab78, WOOD, 0, 0, 0, { g: 0, v: 0, tint: (x, y, z) => 1 + 0.07 * Math.sin(Math.atan2(z, y) * 23 + 3 * Math.sin(x * 4)) });
    k.add(turned('coat', 1, (a, v) => [v ? l / 2 : across(a) / SLOPE, across(a)]), coat, GLAZE, 0, 0, 0, { g: 0, v: 0 });
    // (the bare edge where the knife went through the lacquer)
    k.add(turned('edge', 1, (a, v) => { const R = across(a); return [(R - v * 0.012) / SLOPE - 0.004, R - v * 0.012 + 0.002]; }), 0xf0e6d6, FLAT, 0, 0, 0, { v: 0 }); }));
  k.add(sheet(`desk pencil ring ${l}`, 48, 1, (u, v) => { const a = u * TAU, r = across(a) + 0.003; return [l / 2 + (v - 0.5) * 0.05, r * Math.cos(a), r * Math.sin(a)]; }, true), 0xe9dcc0, GLAZE, 0, FLATS, 0, { v: 0 });
}
export function leadPencil(k, { c = 0x7d9fa6, grip = 0x3b4650 } = {}) {
  const spun = (pts, col, kind, seg = 30) => k.add(lathe(pts, seg).clone().rotateZ(-PI / 2), col, kind, 0, 0.46, 0, { v: 0, g: 0 });      // (pts: [radius, how far from the point])
  k.at(0, 0, 0, { rz: 0.004 }, () => {
    spun([[0, 0], [0.028, 0.02], [0.028, 0.16]], 0x3a3c44, FLAT, 10); spun([[0.028, 0.15], [0.050, 0.16], [0.054, 0.46], [0.085, 0.50], [0.17, 0.86], [0.31, 1.36], [0.36, 1.5]], 0xd8dade, GLAZE);
    const g = [[0.36, 1.5]]; for (let i = 0; i < 9; i++) { const y = 1.62 + i * 0.32; g.push([0.405, y], [0.405, y + 0.2], [0.375, y + 0.235], [0.375, y + 0.29]); } g.push([0.41, 4.56]); spun(g, grip, FLAT);
    spun([[0.41, 4.56], [0.43, 4.6], [0.43, 11.0], [0.40, 11.06]], c, GLAZE); spun([[0.445, 11.0], [0.445, 11.5], [0.40, 11.56], [0.40, 13.0], [0.36, 13.1], [0.30, 13.12], [0.30, 13.7], [0.27, 13.82], [0, 13.84]], 0xd4d8e0, GLAZE);
    k.add(rboxLite(3.4, 0.06, 0.34, 0.03), 0xd4d8e0, GLAZE, 9.85, 1.01, 0, { rz: -0.015 }); k.add(rboxLite(0.3, 0.22, 0.34, 0.03), 0xd4d8e0, GLAZE, 11.4, 0.94, 0); k.add(rboxLite(0.22, 0.12, 0.30, 0.05), 0xd4d8e0, GLAZE, 8.3, 0.96, 0); });
}

// ---------------------------------------------------------------- the rubber, and what it leaves
const RUB = { l: 4.3, h: 1.15, w: 1.8 }, SLEEVE = { x0: -1.98, x1: 0.62, t: 0.035 };
export const sleeveSize = [SLEEVE.x1 - SLEEVE.x0, RUB.h + SLEEVE.t * 2 + RUB.w + SLEEVE.t * 2];      // (the picture shows its top and below it the side toward +z: so long, so wide)
export function rubber(k) {
  const { l, h, w } = RUB, R = 0.16, e = 0.22, f = (v) => Math.sign(v) * Math.abs(v) ** e, worn = (x, z) => 0.70 * smooth((x - 0.72) / 1.42) ** 1.5 * (0.80 + 0.32 * z / (w / 2));
  k.add(sheet('desk rubber', 52, 48, (u, v) => { const q = u * 1.12 - 0.06, d = clamp(q) * l, m = Math.min(d, l - d), inset = m < R ? R - Math.sqrt(Math.max(0, R * R - (R - m) ** 2)) : 0, cap = q < 0 ? 1 + q / 0.06 : q > 1 ? 1 - (q - 1) / 0.06 : 1, a = v * TAU, x = d - l / 2;
    const z = f(Math.cos(a)) * (w / 2 - inset) * Math.max(0, cap); let y = h / 2 + f(Math.sin(a)) * (h / 2 - inset) * Math.max(0, cap); const top = h - worn(x, z); y -= Math.max(0, y - top + 0.10) * 0.72 * smooth((y - top + 0.10) / 0.14 + 0.2) * (x > 0.6 ? 1 : 0); return [x + 0.02 * worn(x, z) * lump(z * 3, y * 5, 1), Math.max(0, y), z]; }), 0xf4f0ea, FLAT, 0, 0, 0,
  { v: 0, tint: (x, y, z) => { const q = worn(x, z) / 0.7; return 1 - q * (0.20 + 0.22 * smooth(lump(x * 1.2, y * 2, z * 6) * 0.9 + 0.35)) * smooth(y / 0.5); } });
  // the sleeve: thin card, white inside; at its mouth one sees how thin
  const S = SLEEVE, wrap = (key, x0, x1, H, W) => sheet('desk sleeve ' + key, 1, 40, (u, v) => { const a = v * TAU, q = 0.12, s = (t) => Math.sign(t) * Math.abs(t) ** q; return [lerp(x0, x1, u), h / 2 + s(Math.sin(a)) * H, s(Math.cos(a)) * W]; });
  k.add(wrap('out', S.x0, S.x1, h / 2 + S.t, w / 2 + S.t), 0x2f7d74, CLOTH, 0, S.t, 0, { v: 0 }); k.add(wrap('in', S.x0, S.x1 + 0.004, h / 2 + 0.008, w / 2 + 0.008), 0xf4f1ea, CLOTH, 0, S.t, 0, { v: 0 });
}
export const sleeveGeo = () => once('desk sleeve print', () => { const { x0, x1, t } = SLEEVE, H = RUB.h + 2 * t, W = RUB.w + 2 * t, y = H + 0.004, z = W / 2 + 0.004, c = 0.05, v1 = 1 - W / (W + H), P = [], N = [], U = [], I = [];
  const quad = (a, b, n, va, vb) => { const i = P.length / 3; P.push(x0, ...a, x1, ...a, x1, ...b, x0, ...b); for (let j = 0; j < 4; j++) N.push(...n); U.push(0, va, 1, va, 1, vb, 0, vb); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  quad([y, W / 2 - c], [y, -W / 2 + c], [0, 1, 0], v1, 1); quad([c, z], [H - c, z], [0, 0, 1], 0, v1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; });
export const crumbGeo = (i) => once('desk crumb ' + i, () => { const L = [0.34, 0.48, 0.20][i], R = [0.042, 0.034, 0.060][i], b = [0.5, 0.9, 0.2][i], c = new THREE.Color(0xe3dcd8), g = sheet('crumb ' + i, 8, 7, (u, v) => { const a = v * TAU, t = u - 0.5, r = R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t), 3)), 0.5) * (0.82 + 0.26 * Math.sin(u * 9 + i)); return [t * L, R * 0.9 + r * Math.cos(a), b * (t * t - 0.1) * L + r * Math.sin(a)]; }, false).clone();
  g.deleteAttribute('uv'); const C = [], q = g.attributes.position; for (let j = 0; j < q.count; j++) { const k = 0.86 + 0.14 * Math.sin(q.getX(j) * 23 + i) - 0.22 * (1 - smooth(q.getY(j) / (R * 1.6))); C.push(c.r * k, c.g * k, c.b * k); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });

// ---------------------------------------------------------------- the sharpener, and what it peels off
export function sharpener(k) {
  const c = 0xe4e0da, d = 0xc4c0c0, half = (x) => 0.40 + 0.20 * (x / 1.25) ** 2 + (x < 0 ? 0.12 * (x / 1.25) ** 2 : 0), block = (key, y0, y1, grow) => sheet('desk sharpener ' + key, 26, 1, (u, v) => { const a = u * 2 - 1, x = 1.25 * Math.min(1, Math.max(-1, a)); return [x, lerp(y0, y1, v), half(x) + grow]; });
  // two waisted sides with ribs for thumb and finger, two flat ends, a floor and a roof that slants toward the blade
  for (const s of [-1, 1]) { k.add(block('side', 0.05, 1.0, 0), c, GLAZE, 0, 0, 0, { sz: s, v: 0 }); for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.18; k.add(rboxLite(0.085, 0.80, 0.10, 0.03), i % 2 ? c : d, GLAZE, x, 0.52, s * (half(x) + 0.012), { v: 0 }); } }
  for (const s of [-1, 1]) k.add(rboxLite(0.10, 0.98, half(s * 1.25) * 2 + 0.02, 0.03), c, GLAZE, s * 1.22, 0.51, 0, { v: 0 }); k.add(sheet('desk sharpener roof', 26, 4, (u, v) => { const x = (u * 2 - 1) * 1.26; return [x, 1.0, (v * 2 - 1) * (half(x) + 0.004)]; }), c, GLAZE, 0, 0, 0, { v: 0 });
  // the blade lies aslant in its bed, one screw holds it
  k.at(0.02, 1.0, 0.02, { rx: 0.09, ry: 0.10 }, () => { k.add(box(2.36, 0.05, 0.80, 0.008), 0xb9bcc6, GLAZE, 0, 0.045, 0, { v: 0 }); k.add(box(2.32, 0.012, 0.14, 0.004), 0xffffff, GLAZE, 0, 0.074, 0.33, { v: 0 }); k.add(lathe([[0.30, 0], [0.30, 0.06], [0.25, 0.10], [0, 0.115]], 26), 0xcfcac2, GLAZE, 0.1, 0.06, -0.08, { v: 0 }); k.add(box(0.5, 0.02, 0.07, 0.004), 0x4d4a56, FLAT, 0.1, 0.170, -0.08, { ry: 0.6, v: 0 }); });
  k.add(lathe([[0.44, 0], [0.44, 0.03], [0.385, 0.03], [0.385, 0]], 30).clone().rotateZ(PI / 2), 0xf4f0ea, GLAZE, -1.262, 0.50, 0, { v: 0 }); k.add(lathe([[0.385, 0], [0.385, 0.006], [0, 0.006]], 30).clone().rotateZ(PI / 2), 0x35303a, FLAT, -1.268, 0.50, 0, { v: 0 });
}
// (each has another length and has sprung open by another measure: [turns, inner radius, how far the fan leans out, pitch, 1: it lies on its rim])
const CURLS = [[0.92, 0.36, 1.14, 0.12, 0], [1.16, 0.30, 1.02, 0.26, 1], [1.55, 0.20, 0.80, 0.42, 1], [0.58, 0.55, 1.26, 0.05, 0], [1.05, 0.26, 0.92, 0.34, 0]];
// (its rim is scalloped, for the pencil has six sides; along it runs what was the lacquer, a hair wide)
export const curlGeo = (i, c = 0xd23527) => once(`desk curl ${i} ${c}`, () => { const [T, r0, lean, pitch, over] = CURLS[i % CURLS.length], r = rng(i * 31 + 5), nu = Math.round(48 * T), P = [], C = [], I = [], wood = new THREE.Color(0xf0d2a6), coat = new THREE.Color(c), side = PI / 3;
  let low = 1e9; for (let a = 0; a <= nu; a++) { const u = a / nu, p = a / 48 * TAU, w = 0.78 * smooth(u / 0.07 + 0.12) * smooth((1 - u) / 0.05 + 0.2) * (1 + 0.05 * Math.sin(p * 0.9)) * (0.88 + 0.12 * Math.cos((p % side) - side / 2) ** -3.2), rr = r0 * (1 + 0.22 * u), ln = lean * (1 + 0.16 * Math.sin(p * 1.3 + i)), streak = (a % 3 ? 0.94 : 0.80) + 0.16 * r(), rim = 1 - 0.075 / Math.max(w, 0.15);
    for (const v of [0, 0.35, 0.7, rim, rim + 0.004, 1]) { const q = v * w, ro = rr + q * Math.sin(ln) + 0.035 * v * Math.sin(p * 5 + i), z = (over ? -1 : 1) * (q * Math.cos(ln) + 0.035 * v * Math.sin(p * 4 + 2 * i) + pitch * u * T); P.push(ro * Math.cos(p), z, ro * Math.sin(p)); low = Math.min(low, z); _c.copy(v > rim ? coat : wood).multiplyScalar(v > rim ? 1 : streak * (0.80 + 0.22 * v)); C.push(_c.r, _c.g, _c.b); }
    if (a) for (let j = 0; j < 5; j++) { if (j === 3) continue; const o = (a - 1) * 6 + j; I.push(o, o + 6, o + 1, o + 1, o + 6, o + 7); } }
  for (let j = 1; j < P.length; j += 3) P[j] -= low; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g; });
export const thin = (k = 0.30) => change(once('desk thin', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), 'desk thin ' + k, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse += diffuseColor.rgb * sqrt(diffuseColor.rgb) * directionalLights[0].color * (${k.toFixed(3)} * max(0.0, -dot(normal, directionalLights[0].direction)));
  #endif`); });

// ---------------------------------------------------------------- the textbook
const BOOK = { w: 18.2, d: 25.7, h: 1.3 }, sag = (x, z) => { const e = smooth((-x - 5.6) / 3.5) * smooth((z - 7.5) / 5.4); return 0.55 * e * e + 0.03 * Math.sin(x * 0.4 + z * 0.23); };      // (what is written from top to bottom is bound on its right; the corner one turns it over by has been turned many times)
export const coverSize = [BOOK.w, BOOK.d];
export function textbook(k, { c = 0x2c4b45, back = 0x263f3b } = {}) {
  const { w, d, h } = BOOK; k.add(box(w - 0.12, h - 0.18, d - 0.10, 0.02), 0xece2ce, PAPER, -0.04, h / 2 - 0.05, 0, { v: 0, g: 0 }); k.add(box(w, 0.045, d, 0.01), back, CLOTH, 0, 0.023, 0, { v: 0 });
  k.add(sheet('desk book spine', 10, 1, (u, v) => { const a = (u - 0.5) * PI * 0.92; return [w / 2 - 0.10 + 0.13 * Math.cos(a), h / 2 + Math.sin(a) * h / 2 * 0.995, (0.5 - v) * d]; }), c, CLOTH, 0, 0, 0, { v: 0 });
  k.add(sheet('desk book cover edge', 24, 24, (u, v) => { const x = (u - 0.5) * w, z = (v - 0.5) * d; return [x, h - 0.03 + sag(x, z), z]; }), c, CLOTH, 0, 0, 0, { v: 0 });
}
export const coverGeo = () => sheet('desk book cover', 24, 24, (u, v) => { const x = (u - 0.5) * BOOK.w, z = (0.5 - v) * BOOK.d; return [x, BOOK.h - 0.012 + sag(x, z), z]; });

// ---------------------------------------------------------------- the pencil case
export function pencilCase(k, { c = 0xd9cbb2, stripe = 0x3f5a7c, zip = 0x46607e, l = 19, w = 6.2, h = 5.4 } = {}) {
  const f = (v, p) => Math.sign(v) * Math.abs(v) ** p, at = (t, a, out = 0, cap = 1) => { const m = Math.min(1, Math.abs(t)), x = t * l / 2, full = (0.90 + 0.10 * Math.cos(t * 1.4)) * (1 - 0.10 * smooth((m - 0.86) / 0.14) ** 2), sn = Math.sin(a), cs = Math.cos(a), up = Math.max(0, sn);
    // (it sags between what lies in it; along the zip the cloth is gathered, and at the ends it pulls into folds)
    const crease = (q, k) => 1 - Math.abs(Math.sin(q)) ** k, folds = 0.20 * lump(x * 0.42, 1.3 * sn, 1.3 * cs + 2.0) + 0.12 * m ** 5 * crease(a * 3.5 + 1.2 * Math.sin(x * 0.8), 0.6) - 0.10 * crease(x * 0.62 + 1.1 * Math.sin(a * 2 + x * 0.21) + 0.4, 0.5) * (0.25 + 0.75 * up) - 0.07 * crease(x * 2.3 + Math.sin(a * 4) * 1.4, 0.55) * up ** 3;
    const R = (1 + (folds + out) / (h / 2)) * full * cap, seam = 1 - 0.045 * Math.exp(-(((a - PI / 2) / 0.17) ** 2)); return [x, Math.max(0, h * 0.47 + f(sn, 0.74) * h * 0.53 * R * seam), f(cs, 0.62) * w / 2 * R]; }, ring = (t) => Array.from({ length: 30 }, (_, i) => at(t, i / 30 * TAU, 0.03));
  k.add(sheet('desk pencil case', 104, 60, (u, v) => { const q = u * 2.16 - 1.08, t = clamp(q, -1, 1), cap = Math.abs(q) > 1 ? 1 - (Math.abs(q) - 1) / 0.08 : 1; return at(t, v * TAU, 0, cap); }, true), c, CLOTH, 0, 0, 0, { v: 0, g: 0, tint: (x, y, z) => 0.95 + 0.09 * lump(x * 0.6, y, z * 0.7) });
  for (const t of [-1, 1]) k.add(tube(ring(t * 0.995), 0.085, 60, 6, true), stripe, CLOTH, 0, 0, 0, { v: 0 });
  for (const [x0, x1] of [[-0.80, -0.71], [-0.66, -0.63]]) k.add(sheet('desk case stripe' + x0, 10, 60, (u, v) => at(lerp(x0, x1, u), v * TAU, 0.022), false), stripe, CLOTH, 0, 0, 0, { v: 0 });
  // the zip: two tapes, stitched down, the teeth between them, the tab with its cord
  const A = (t) => at(t, PI / 2, 0.03), span = (q) => lerp(-0.90, 0.90, q); for (const s of [-1, 1]) { k.add(sheet('desk zip tape' + s, 60, 1, (u, v) => at(span(u), PI / 2 - s * (0.03 + v * 0.18), 0.05)), zip, CLOTH, 0, 0, 0, { v: 0 }); for (let i = 0; i < 62; i++) { const p = at(span((i + 0.5) / 62), PI / 2 - s * 0.175, 0.075); k.add(box(0.17, 0.03, 0.035, 0.008), 0xe9e0cc, CLOTH, ...p, { v: 0 }); } }
  const tooth = box(0.10, 0.09, 0.20, 0.02); for (let i = 0; i < 100; i++) { const p = A(span(i / 99)); k.add(tooth, 0xd2c498, GLAZE, p[0], p[1] + 0.06, p[2] + (i % 2 ? 0.05 : -0.05), { v: 0.05 }); }
  const p = A(-0.82); k.add(rboxLite(0.62, 0.24, 0.52, 0.06), 0xdccfa4, GLAZE, p[0], p[1] + 0.13, p[2]); k.add(rboxLite(1.5, 0.09, 0.42, 0.04), 0xdccfa4, GLAZE, p[0] - 0.62, p[1] + 0.02, p[2] + 0.46, { ry: 0.55, rz: 0.26 });
}
// its weave, close to: threads over and under each other, some thicker than others
export const linen = () => change(craftMat(), 'desk linen', (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `if (cK > 1.5 && cK < 2.5) { vec2 q = vec2(vG.x, vG.y + vG.z) * 9.0, i = floor(q), f = fract(q) - 0.5; float w = max(fwidth(q.x), fwidth(q.y)), nr = 1.0 - smoothstep(0.25, 0.75, w), up = mod(i.x + i.y, 2.0), th = up > 0.5 ? 1.0 - 4.0 * f.x * f.x : 1.0 - 4.0 * f.y * f.y, sl = up > 0.5 ? cN(vec2(i.x * 1.7, q.y * 0.16)) : cN(vec2(q.x * 0.16, i.y * 1.7) + 30.0);
    diffuseColor.rgb *= mix(1.0, 0.70 + 0.40 * th, nr) * (0.90 + 0.22 * sl); }
#include <roughnessmap_fragment>`); });

// ---------------------------------------------------------------- clear plastic
// 18 cm along x, 3 cm wide, the marks along the side toward +z; the marks and the light in its edges are painted: glassy(digits), digits: a line of GLSL that gives the ink of the numbers at q (cm)
export const RULE = { l: 18.6, w: 3.0, h: 0.22 };
export const rulerGeo = () => once('desk ruler', () => { const { l, w, h } = RULE, r = 0.18, s = new THREE.Shape(), X = l / 2, Z = w / 2; s.moveTo(-X + r, -Z); s.lineTo(X - r, -Z); s.quadraticCurveTo(X, -Z, X, -Z + r); s.lineTo(X, Z - r); s.quadraticCurveTo(X, Z, X - r, Z); s.lineTo(-X + r, Z); s.quadraticCurveTo(-X, Z, -X, Z - r); s.lineTo(-X, -Z + r); s.quadraticCurveTo(-X, -Z, -X + r, -Z);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 4 }).rotateX(-PI / 2); return g; });

// ---------------------------------------------------------------- foil flags
export const FLAGS = [0xf2779a, 0xf6c445, 0x6fc3a8, 0xf09a55];
export const flagGeo = (i) => once('desk flag ' + i, () => { const c = new THREE.Color(FLAGS[i % FLAGS.length]), g = sheet('desk flag sheet ' + i, 7, 1, (u, v) => [u * 2.2, 0.02 + 0.34 * u * u * (0.6 + 0.25 * (i % 3)) , (v - 0.5) * 0.75]).clone(), n = g.attributes.position.count, C = []; for (let j = 0; j < n; j++) C.push(c.r, c.g, c.b); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g; });
