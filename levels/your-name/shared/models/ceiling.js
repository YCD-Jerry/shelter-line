// What is over one's head in a commuter train, and what is printed in it: the white ceiling with two rows of lamps and the duct between
// them, adverts held in the curve over the windows, papers that hang from the ceiling, a lit display over every door, an upright poster
// on either side of it, the small notices. In a car's own metres as in places/cars.js: z along it, x across, the floor at 0, HALF to a wall.
// The ceiling is there for whoever stands under it only: from above one looks through it into the car.
//
//   WALL, TOP                     where the wall ends and the ceiling begins; its flat part
//   ceilingGeo(long), CEILING     its shape, and the lines of a shader that paint it (cars.js painted())
//   overGeo(long, kind)           { steel, hung }: rails, rods, the arches at both ends  |  the adverts in the curve and the ones that hang
//   lowGeo(long, stop)            { steel, lit, paper }: over and beside the doors. stop: the next one, 0 新宿  1 千駄ヶ谷  2 四ツ谷
//   foldsGeo(a, b)                the pleats over the step from the end of one car to the end of the next
//   endGeo(stop)                  { steel, lit, small }: the front of the first car, a wide door, a pane beside it on either side and a long one over it
//   printed(glow, sway)           their material.  posterMat()   the one for `paper`
// What is printed lies in places/tex/car.webp (tex/src/car.cjs) and hall_ads.webp (tex/src/hall.cjs): stops and lines have their names, there is
// no railway's mark, and every paper, school, tea house and book is made up.
import * as THREE from 'three';
import { Kit, box, once, rng, PAINT, GLAZE } from './core.js';
import { Pics } from './study.js';
import { AD, adSheet } from './gates.js';

const { PI, sin, cos, atan2, hypot, floor, max } = Math;
export const HALF = 7.5, WALL = 3.74, TOP = 6.6;
const EX = 4.2, RX = HALF - EX, RY = TOP - WALL, DUCT = 0.95, CREAM = 0xe4e4e2, STEEL = 0xc2cad4;
// the curve: t from 0 at the wall to a quarter turn where it is flat; grown outward by g
const curve = (t, g = 0) => [EX + (RX + g) * cos(t), WALL + (RY + g) * sin(t)];

// ---------------------------------------------------------------- the ceiling itself: one skin that looks down
export const ceilingGeo = (long) => once('car ceiling' + long.toFixed(2), () => {
  const S = [], N = 20, half = []; for (let i = 0; i < N; i++) { const a = i / N * PI / 2, b = (i + 1) / N * PI / 2, n = (t) => { const x = cos(t) / RX, y = sin(t) / RY, l = hypot(x, y); return [-x / l, -y / l]; }; half.push([curve(a), curve(b), n(a), n(b)]); }
  half.push([[EX, TOP], [DUCT, TOP], [0, -1], [0, -1]], [[DUCT, TOP], [DUCT, TOP - 0.12], [1, 0], [1, 0]], [[DUCT, TOP - 0.12], [0, TOP - 0.12], [0, -1], [0, -1]]); S.push(...half); for (const [a, b, n, m] of half) S.push([[-b[0], b[1]], [-a[0], a[1]], [-m[0], m[1]], [-n[0], n[1]]]);
  const P = [], M = [], I = []; for (const [a, b, n, m] of S) { const k = P.length / 3; for (const [q, w, z] of [[a, n, -1], [b, m, -1], [a, n, 1], [b, m, 1]]) { P.push(q[0], q[1], z * long / 2); M.push(w[0], w[1], 0); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; });
// white sheet in the light of its own lamps, violet where that does not reach; the seams of its panels; the slats of the duct
export const LAMP = 3.3;
export const CEILING = `float a = abs(q.x), d = abs(a - ${LAMP.toFixed(2)}), k = mod(q.z + 1.3, 2.6) - 1.3, near = exp(-d * 1.05), mid = step(a, ${(DUCT - 0.005).toFixed(3)}); rough = 0.5; own = 1.0;
  c = mix(vec3(0.405, 0.415, 0.510), vec3(0.80, 0.805, 0.835), near) * (0.97 + 0.05 * kN(q.xz * 0.7)); c = mix(c, vec3(0.70, 0.71, 0.76), 0.45 * smoothstep(4.6, 7.2, a) * smoothstep(0.0, 0.9, q.y - 3.9)); c *= 1.0 - 0.17 * rcE(k, 0.012) * (1.0 - mid); c *= 1.0 - 0.10 * rcE(a - 5.4, 0.010); c *= 1.0 - 0.25 * smoothstep(0.55, 0.0, q.y - ${WALL.toFixed(2)});
  if (mid > 0.5) { float s = abs(fract(q.z * 3.2) - 0.5) * 2.0; c = mix(vec3(0.50, 0.505, 0.57), vec3(0.235, 0.24, 0.30), smoothstep(0.30, 0.42, s) * step(abs(a - 0.42), 0.34) * mix(0.45, 1.0, fine)); c *= 1.0 - 0.22 * rcE(k, 0.02); }
  float lamp = step(d, 0.19) * step(abs(k), 1.21), rim = step(d, 0.26) * (1.0 - lamp); c = mix(c, vec3(0.52, 0.51, 0.56), rim * step(abs(k), 1.28)); if (lamp > 0.5) { c = vec3(1.0, 0.985, 0.95); light = vec3(0.62, 0.60, 0.56) * (0.7 + 0.3 * smoothstep(0.19, 0.05, d)); }`;

// ---------------------------------------------------------------- what is printed
const load = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(`../places/tex/${n}.webp`, import.meta.url).href; }), SHEET = await load('car');
const sheet = () => once('car sheet', () => { const t = new THREE.Texture(SHEET); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = !!SHEET; return t; });
const W1 = 1024 / 3, ADV = (i) => [i % 3 * W1, floor(i / 3) * 192, W1, 192], STOP = (i) => [i * W1, 768, W1, 64], SMALL = { priority: [0, 836, 400, 100], hands: [408, 836, 124, 124], sos: [540, 836, 96, 124], six: [644, 836, 124, 124] };
// sway: { value: Vector3 } as the straps have it (cars.js): then what is lower than 6.3 swings from there, along the car; and a paper that comes too near to the lens rolls up to its bar
export const printed = (glow, sway = null) => once('car print' + glow + !!sway, () => { const t = sheet(), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.6 }); m.customProgramCacheKey = () => 'car print' + !!sway;
  if (sway) m.onBeforeCompile = (s) => { s.uniforms.sway = sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 sway;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float h = step(abs(position.x), 6.0) * max(0.0, ${HANG.toFixed(2)} - position.y), a = 0.6 * sway.x * sin(sway.y * 0.8 + position.z * 0.23) + 0.018 * sin(sway.z * 0.7 + position.z * 0.4 + position.x); transformed.z += h * sin(a); transformed.y += h * (1.0 - cos(a));
    vec4 o = vec4(sign(position.x) * ${ROW.toFixed(2)}, ${(HANG - 0.7).toFixed(2)}, position.z, 1.0);
    #ifdef USE_INSTANCING
      o = instanceMatrix * o;
    #endif
    if (h > 0.0) transformed.y = mix(${HANG.toFixed(2)}, transformed.y, smoothstep(2.4, 4.4, distance((modelMatrix * o).xyz, cameraPosition))); }`); }; return m; });
export const posterMat = (glow = 0.16) => once('car poster' + glow, () => { const t = adSheet(), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.45 }); m.customProgramCacheKey = () => 'car print' + false; return m; });

const M0 = new THREE.Matrix4(), E0 = new THREE.Euler(), Q0 = new THREE.Quaternion(), V0 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const at = (x, y, z, rx = 0, ry = 0) => M0.compose(V0.set(x, y, z), Q0.setFromEuler(E0.set(rx, ry, 0, 'YXZ')), ONE);
// on a side wall, looking in. s: 1 the left one, -1 the right one
const facing = (s) => -s * PI / 2;
const HANG = 6.28, ROW = 4.35, PAPER = [2.30, 2.30 * 192 / W1], DEEP = [0.215, 0.70];            // (where the papers hang from, and how far from the middle; how large they are; the curve's adverts reach from .. to, in its own angle)

// the arch at the end of a car, from the top of the wall up; what stands below it is cars.js
const arch = (inner = 0.6, thick = 0.18, outer = 0.24) => once('car arch' + inner + outer, () => { const s = new THREE.Shape(), n = 26, L = (g, a, b, first) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, sd = t > PI / 2 ? -1 : 1, [x, y] = curve(sd < 0 ? PI - t : t, g); if (first && !i) s.moveTo(sd * x, y); else s.lineTo(sd * x, y); } }; s.moveTo(HALF + outer, WALL - 0.5); L(outer, 0, PI / 2); L(outer, PI / 2, PI); s.lineTo(-HALF - outer, WALL - 0.5); s.lineTo(-HALF + inner, WALL - 0.5); L(-inner, PI, PI / 2); L(-inner, PI / 2, 0); s.lineTo(HALF - inner, WALL - 0.5); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2); });

// bare: nothing hangs on the left (1) or on the right (-1): a camera comes in there
export function overGeo(long, kind = 0, { pipe = 3.8, spots = [], ends = [true, true], bare = 0 } = {}) {
  return once(`car over ${long.toFixed(2)} ${kind} ${ends} ${bare}`, () => {
    const k = new Kit(31), p = new Pics(1024, 960), r = rng(kind * 17 + 5), Z = long / 2, n = floor((long - 1.4) / 2.5), order = Array.from({ length: 12 }, (_, i) => i).sort(() => r() - 0.5); let q = kind * 5;
    const tm = (DEEP[0] + DEEP[1]) / 2, [x, y] = curve(tm, -0.07), lean = atan2(sin(tm) / RY, cos(tm) / RX);
    for (const s of [1, -1]) {
      for (let i = 0; i < n; i++) p.add(at(s * x, y, (i - (n - 1) / 2) * 2.5, lean, facing(s)), ...PAPER, ADV(order[q++ % 12]));
      for (const t of DEEP) { const [a, b] = curve(t + (t < tm ? -0.02 : 0.02), -0.06); k.add(new THREE.BoxGeometry(0.06, 0.07, long - 0.4), STEEL, PAINT, s * a, b, 0); }
      const [, roof] = curve(Math.acos((HALF - 1.78 - EX) / RX)); if (s !== bare) for (const z of spots) k.add(new THREE.CylinderGeometry(0.045, 0.045, roof - pipe, 6), CREAM, PAINT, s * (HALF - 1.78), (roof + pipe) / 2, z);
    }
    // the papers that hang across the car, two by two, clear of its middle: there the camera goes
    const m = floor((long - 4) / 5.4); for (let i = 0; i < m; i++) { const z = (i - (m - 1) / 2) * 5.4; for (const s of [1, -1]) { const c = ADV(order[q++ % 12]); if (s === bare) continue; for (const f of [0, PI]) p.add(at(s * ROW, HANG - 0.03 - PAPER[1] / 2, z + (f ? -0.012 : 0.012), 0, f), ...PAPER, f ? ADV(order[(q + 3) % 12]) : c);
      k.add(box(PAPER[0] + 0.14, 0.09, 0.07, 0.02), STEEL, PAINT, s * ROW, HANG + 0.02, z); for (const e of [-0.95, 0.95]) k.add(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 5), STEEL, PAINT, s * ROW + e, HANG + 0.2, z); } }
    ends.forEach((on, i) => { if (!on) return; const z = (i ? -1 : 1) * (Z - 0.09); k.add(arch(), CREAM, PAINT, 0, 0, z); k.add(arch(0.64, 0.24, -0.555), 0xb4bcc6, GLAZE, 0, 0, z); k.add(arch(0.33, 0.21, -0.30), 0x9aa1ab, PAINT, 0, 0, z); });      // (a rim of steel round the opening, and the joint in the sheet)
    return { steel: k.geo(0), hung: p.geo() }; });
}

// over each door a display, tipped a little toward whoever looks up; beside it upright posters in thin frames; what else is stuck there
const POST = [3, 0, 8, 5, 1, 11, 2, 9, 7, 4, 6];
export function lowGeo(long, stop = 0, kind = 0, doors = [], door = 2.5) {
  return once(`car low ${long.toFixed(2)} ${stop} ${kind}`, () => { const k = new Kit(33), lit = new Pics(1024, 960), pap = new Pics(1024, 512), small = new Pics(1024, 960); let q = kind * 4;
    for (const s of [1, -1]) for (const d of doors) {
      k.add(box(0.16, 0.56, 2.44, 0.03), 0x2a2e38, GLAZE, s * (HALF - 0.12), 3.53, d, { rz: s * 0.10 }); lit.add(at(s * (HALF - 0.212), 3.525, d, 0.10, facing(s)), 2.28, 0.4275, STOP(stop));
      for (const e of [-1, 1]) { const z = d + e * (door / 2 + 0.60); k.add(box(0.05, 1.24, 0.92, 0.012), 0xb9c0c8, GLAZE, s * (HALF - 0.02), 2.40, z); pap.add(at(s * (HALF - 0.051), 2.40, z, 0, facing(s)), 0.80, 0.80 * 240 / 170, AD(POST[q++ % POST.length])); }
      small.add(at(s * (HALF + 0.06), 1.02, d - door / 4, 0, facing(s)), 0.34, 0.34, SMALL.hands); small.add(at(s * (HALF + 0.06), 1.02, d + door / 4, 0, facing(s)), 0.34, 0.34, SMALL.hands); }
    const b = small, c = max(...doors) + door / 2; for (const s of [1, -1]) { b.add(at(s * (HALF - 0.012), 1.72, s * (c + 0.36), 0, facing(s)), 0.36, 0.465, SMALL.sos); b.add(at(s * (HALF - 0.012), 3.34, s * (c + 0.60), 0, facing(s)), 0.40, 0.40, SMALL.six); }
    return { steel: k.geo(0), lit: lit.geo(), paper: pap.geo(), small: small.geo() }; });
}

// the pleats over the step between two cars. a, b: where one ends and the next begins, { x, z, ry }
export function foldsGeo(a, b) {
  // (every pleat has its own two rows of points: the bend between two of them is sharp, one side in the light and the other in shade)
  const V = [], C = [], I = [], F = 9, n = 14, on = (p, x) => [p.x + cos(p.ry) * x, p.z - sin(p.ry) * x]; for (let r = 0; r < 2 * F; r++) for (let i = (r + 1) >> 1, j = 0; j <= n; j++) { const o = i % 2 ? 0.0 : -0.24, t = j / n * PI, s = t > PI / 2 ? -1 : 1, [x, y] = curve(s < 0 ? PI - t : t, o - 0.05), p = on(a, s * x), q = on(b, s * x), k = i / F; V.push(p[0] + (q[0] - p[0]) * k, y, p[1] + (q[1] - p[1]) * k); const d = i % 2 ? 0.16 : 0.32; C.push(d, d * 1.02, d * 1.1); }
  for (let i = 0; i < F; i++) for (let j = 0; j < n; j++) { const k = 2 * i * (n + 1) + j; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// the front of the first car, seen from inside: a door as wide as the way needs, a rail to hold on either side of it, a pane beside each; over it, from one end of the curve to the
// other, one long pane. (A camera goes out through that.) { steel, lit, small }: stop, the station it says
const FRONT = [5.15, 4.36, 6.24];                      // the long pane: half its width, its foot, its top
export const endGeo = (stop = 0, open = 4.3, high = 3.74) => once(`car front ${stop} ${open}`, () => { const k = new Kit(35), lit = new Pics(1024, 960), small = new Pics(1024, 960), W = HALF + 0.24, s = new THREE.Shape(), n = 12, [X, Y0, Y1] = FRONT;
  const R = (x0, y0, x1, y1, r = 0.22, q = r) => { const h = new THREE.Path(); h.moveTo(x0 + r, y0); h.lineTo(x1 - r, y0); h.quadraticCurveTo(x1, y0, x1, y0 + r); h.lineTo(x1, y1 - q); h.quadraticCurveTo(x1, y1, x1 - q, y1); h.lineTo(x0 + q, y1); h.quadraticCurveTo(x0, y1, x0, y1 - q); h.lineTo(x0, y0 + r); h.quadraticCurveTo(x0, y0, x0 + r, y0); return h; };
  s.moveTo(open, -0.42); s.lineTo(W, -0.42); s.lineTo(W, WALL); for (let i = 1; i <= n; i++) s.lineTo(...curve(i / n * PI / 2, 0.24)); for (let i = n; i >= 0; i--) { const [x, y] = curve(i / n * PI / 2, 0.24); s.lineTo(-x, y); } s.lineTo(-W, -0.42); s.lineTo(-open, -0.42); s.lineTo(-open, high); s.lineTo(open, high); s.closePath();
  s.holes.push(R(-X, Y0, X, Y1, 0.24, 1.0)); const [a, b] = [5.02, 6.98]; for (const e of [1, -1]) s.holes.push(e > 0 ? R(a, 1.36, b, 3.1) : R(-b, 1.36, -a, 3.1));
  k.add(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.09), CREAM, PAINT);
  // rubber round the panes, two thin posts in the long one, the frame of the door
  const rim = (x0, y0, x1, y1, r, q = r) => { const o = new THREE.Shape(R(x0 - 0.06, y0 - 0.06, x1 + 0.06, y1 + 0.06, r + 0.05, q + 0.05).getPoints(6)); o.holes.push(R(x0, y0, x1, y1, r, q)); for (const f of [0, PI]) k.add(new THREE.ShapeGeometry(o, 6), 0x23252c, GLAZE, 0, 0, f ? -0.105 : 0.105, { ry: f }); };
  rim(-X, Y0, X, Y1, 0.24, 1.0); for (const e of [1, -1]) rim(...(e > 0 ? [a, 1.36, b, 3.1] : [-b, 1.36, -a, 3.1]), 0.22); for (const x of [-X / 3, X / 3]) k.add(new THREE.BoxGeometry(0.07, Y1 - Y0, 0.12), 0x2c2f38, GLAZE, x, (Y0 + Y1) / 2, 0);
  for (const e of [1, -1]) { k.add(new THREE.BoxGeometry(0.10, high, 0.26), 0xd8b32a, PAINT, e * open, high / 2, 0); k.add(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 8), STEEL, PAINT, e * (open + 0.36), 1.75, -0.26); for (const y of [0.92, 2.58]) k.add(new THREE.BoxGeometry(0.06, 0.06, 0.2), STEEL, PAINT, e * (open + 0.36), y, -0.17); k.add(new THREE.BoxGeometry(2.3, 0.07, 0.05), STEEL, PAINT, e * 6.0, 1.12, -0.16); }
  k.add(new THREE.BoxGeometry(open * 2 + 0.1, 0.09, 0.28), STEEL, PAINT, 0, high, 0); k.add(new THREE.BoxGeometry(open * 2 + 0.4, 0.04, 0.7), 0x8d929b, PAINT, 0, 0.0, 0); k.add(new THREE.BoxGeometry(open * 2 - 0.2, 0.012, 0.34), 0xe0b41c, PAINT, 0, 0.012, -0.62);
  // a red box with an extinguisher in it, what the train says, what is stuck there
  k.add(box(0.62, 0.86, 0.22, 0.03), 0xc3332c, GLAZE, -6.1, 0.52, -0.2); k.add(new THREE.BoxGeometry(0.40, 0.10, 0.02), 0xf2f0ea, PAINT, -6.1, 0.66, -0.318); k.add(box(2.6, 0.54, 0.16, 0.03), 0x2a2e38, GLAZE, 0, 4.04, -0.14); lit.add(at(0, 4.04, -0.226, 0, PI), 2.42, 0.454, STOP(stop));
  small.add(at(open + 0.36, 3.12, -0.1, 0, PI), 0.36, 0.465, SMALL.sos); small.add(at(-open - 0.36, 3.12, -0.1, 0, PI), 0.40, 0.40, SMALL.six); small.add(at(-3.2, 4.04, -0.1, 0, PI), 1.60, 0.40, SMALL.priority); small.add(at(3.1, 4.04, -0.1, 0, PI), 0.38, 0.38, SMALL.hands);
  return { steel: k.geo(0), lit: lit.geo(), small: small.geo() }; });
// a sticker for a leaf of that door: mind your hands
export const handsGeo = () => once('car hands', () => new Pics(1024, 960).add(at(0, 0, 0, 0, PI), 0.34, 0.34, SMALL.hands).geo());
