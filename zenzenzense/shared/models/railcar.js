// A commuter car as they run in Tokyo, seen from outside: sheet steel with the grain of the brush in it, a coloured band, tall panes in
// black rubber. All in real metres: 19.6 m long, 2.95 wide, its floor at y = 0 and the rail 1.13 below; along z, it runs toward +z.
//
//   flank({ band, thin })     one side of the first car, close to: every edge, rubber and rim is there. Its face at x = 0 looks to +x. For the
//                             two trains that stand window to window; made to be seen with a door as high as half the picture
//       .userData.behind(o, door, leaf, back)     puts somebody behind the pane of door 0..3, leaf -1 | 1, so far behind the glass
//       .userData.band(colour)                    its band from now on
//       .userData.run                             { value } how far the world has run past, in metres: it slides over the steel and the glass
//       .userData.first(on)                       it is the first car of its train, or another one goes before it (as it is made)
//   rowCar(kind), rowMat({ … })                 a whole closed car for the rows in a yard, 250 to 500 triangles, windows and doors drawn by the material:
//                             for an InstancedMesh (places/yard.js does it). kind 0 in the middle of a train, 1 with a pantograph, 2 its first car
//   STEEL                                         the shader's few lines, for whatever else is made of that sheet
// What the steel mirrors is worked out from where one stands: dark ground, a warm bright band at the height of the eye, a violet sky.
// (Measured on the film: #b9b3b3 above, #fef7f5 in the band, #94919f below.)
import * as THREE from 'three';
import { Kit, craft, box, rbox, tube, once, rng, canvasTex, mesh, METAL, PAINT } from './core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';

const PI = Math.PI;
export const CAR = { long: 19.6, wide: 2.95, bay: 4.9, door: 1.3, high: 1.87, roof: 2.62, rail: -1.13 };
const DOORS = [-7.35, -2.45, 2.45, 7.35], WIN = [0.93, 1.80], PANE = [0.44, 0.64, 1.79];

// ---------------------------------------------------------------- the sheet it is made of
export const STEEL = /* glsl */`
  float rcH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float rcN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rcH(i), rcH(i + vec2(1, 0)), f.x), mix(rcH(i + vec2(0, 1)), rcH(i + vec2(1, 1)), f.x), f.y); }
  float rcR(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }      // how far from the edge of a rounded rectangle, less than 0 inside
  float rcE(float d, float w) { float a = max(fwidth(d), 0.0006); return 1.0 - smoothstep(w - a * 0.5, w + a, abs(d)); }             // a line so wide where d is 0
  float rcI(float d) { float a = max(fwidth(d), 0.0006); return 1.0 - smoothstep(-a * 0.5, a * 0.5, d); }                             // 1 inside
  // P, N: where and which way, in the world; F: the way the whole side looks (N may be bent a little from it); q: metres along and up the car; run: how far the world has gone by
  vec3 rcSteel(vec3 P, vec3 N, vec3 F, vec2 q, float run) {
    vec3 v = normalize(P - cameraPosition), r = reflect(v, N); float far = length(P - cameraPosition), e = r.y / max(0.25, length(r.xz));
    e += 0.16 * (rcN(vec2(q.x * 0.23 + run * 0.05, q.y * 0.9)) - 0.5) + 0.05 * (rcN(vec2(q.x * 0.7, q.y * 130.0)) - 0.5) * (1.0 - smoothstep(16.0, 60.0, far)) + 0.05 * (rcN(vec2(q.x * 0.35, q.y * 11.0)) - 0.5);
    float g = dot(skHor, vec3(0.30, 0.45, 0.25)); vec3 own = mix(vec3(1.0), skHor / max(g, 0.05), 0.16), warm = mix(vec3(1.0), skSunC, 0.45);
    vec3 c = mix(vec3(0.150, 0.142, 0.170), vec3(0.42, 0.395, 0.425), smoothstep(-0.62, -0.16, e)); c = mix(vec3(0.56, 0.52, 0.46), c, smoothstep(-0.95, -0.50, e)); c = mix(c, vec3(0.46, 0.435, 0.485), smoothstep(0.10, 0.75, e));
    float hot = exp(-pow((e - 0.02) / 0.17, 2.0)), core = exp(-pow((e - 0.02) / 0.022, 2.0)); c += warm * (0.50 * hot + 0.50 * core * (0.6 + 0.8 * rcN(vec2(q.x * 0.8 + run * 0.4, 3.0))));
    float post = smoothstep(0.62, 0.86, rcN(vec2((q.x + run) * 0.42, 1.0))) * smoothstep(0.75, 0.0, abs(e)); c *= 1.0 - 0.34 * post;            // (masts and the ends of houses go by in it, drawn out by the brush)
    float lat = r.x * F.z - r.z * F.x; c *= 0.66 + 0.62 * smoothstep(0.15, 0.85, rcN(vec2(lat * 3.6 + 1.7, 7.0)));
    return c * own * (g * 1.5) * (0.94 + 0.10 * rcN(q * vec2(1.7, 0.6)));
  }`;
// part: what a triangle is made of. 0 sheet  1 a door's sheet  2 rubber  3 bright rim  4 the dark of a gap  5 cream paint  6 iron under the floor  7 roof  8 a red lamp  9 black glass  10 a white lamp  11 the lid of the cooler on the roof  12 the end of a car that another hangs on  13 the front of the first one  10 a white lamp  11 the lid of the cooler on the roof
function skinMat(name, paint, uniforms, defines = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }); m.defines = { ...defines }; m.customProgramCacheKey = () => 'railcar ' + name;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aP; varying float vRp; varying vec3 vRq, vRw;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vRp = aP; vRq = position; vec4 w = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
      #endif
      vRw = (modelMatrix * w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vRp; varying vec3 vRq, vRw; uniform vec3 uBand, uThin; uniform float uRun;\n${SKY_GLSL}\n${STEEL}`)
      .replace('#include <opaque_fragment>', `{ float part = floor(vRp + 0.5), lit = clamp(dot(outgoingLight, vec3(0.333)), 0.0, 1.05), fine = 1.0 - smoothstep(26.0, 80.0, length(vRw - cameraPosition)); vec3 N = normalize(inverseTransformDirection(normal, viewMatrix)), c = vec3(0.4), own = vec3(0.0); vec2 q = vRq.zy; float all = 0.0;
        ${paint}
        #ifdef TONE
          c *= TONE;
        #endif
        outgoingLight = c * mix(0.36 + 0.56 * lit, 1.0, all) + own; }
      #include <opaque_fragment>`); };
  return m;
}
const SHEET = `
  if (part < 1.5) { vec3 F = N, along = vec3(-N.z, 0.0, N.x); float bow = 0.0;
    if (part > 0.5 && abs(N.y) < 0.2) { float z = mod(q.x, 4.9) - 2.45, a = abs(z); vec2 pc = vec2(a - 0.335, q.y - 1.215), h = vec2(0.24, 0.595); float d = rcR(pc, h, 0.075), round_ = 0.40 * smoothstep(0.050, 0.0, d); vec2 way = vec2(rcR(pc + vec2(0.004, 0.0), h, 0.075) - d, rcR(pc + vec2(0.0, 0.004), h, 0.075) - d) / 0.004;
      bow = (0.55 * smoothstep(0.075, 0.0, 0.645 - a) - 0.40 * smoothstep(0.10, 0.045, a) - round_ * way.x) * sign(z); N = normalize(N + along * bow - vec3(0.0, round_ * way.y * 0.7, 0.0)); }
    c = rcSteel(vRw, N, F, q, uRun); float face = abs(F.y) < 0.3 ? 1.0 : 0.0;
    for (int i = 0; i < 3; i++) { float y = q.y - 0.17 - 0.075 * float(i); c *= 1.0 - 0.30 * rcE(y, 0.006) * face; c += 0.10 * rcE(y - 0.011, 0.004) * face; }       // three pressed beads along the foot
    float lum = dot(c, vec3(0.333)), b1 = step(0.415, q.y) * step(q.y, 0.60) * face, b2 = step(0.375, q.y) * step(q.y, 0.398) * face, b3 = step(2.10, q.y) * step(q.y, 2.17) * face; c = mix(c, uBand * (0.26 + 1.05 * lum), b1); c = mix(c, uThin * (0.26 + 1.05 * lum), max(b2, b3));
    if (part < 0.5) { float seam = abs(mod(q.x, 4.9) - 2.45) - 0.82; c *= 1.0 - 0.30 * rcE(seam, 0.004) * face * step(q.y, 2.05); c *= 1.0 - 0.16 * smoothstep(0.30, 0.0, abs(abs(mod(q.x, 4.9) - 2.45) - 0.66)) * step(q.y, 1.9); c *= 0.90 + 0.10 * smoothstep(-0.42, 0.1, q.y); c *= 1.0 - 0.12 * smoothstep(0.55, 0.8, rcN(vec2(q.x * 2.6, 0.4))) * smoothstep(0.93, 0.62, q.y); }      // where the door slides in; rain has run down under the windows
    else c *= 0.95;
    c *= mix(vec3(0.36, 0.34, 0.44), vec3(1.0), smoothstep(-0.10, 0.52, q.y)); }
  else if (part < 2.5) { float s = 1.0 - max(dot(N, normalize(cameraPosition - vRw)), 0.0); c = vec3(0.022, 0.022, 0.028) + vec3(0.13, 0.13, 0.155) * smoothstep(0.25, 0.75, s) * smoothstep(1.0, 0.8, s); }
  else if (part < 3.5) { vec3 r = reflect(normalize(vRw - cameraPosition), N); c = mix(vec3(0.20, 0.20, 0.24), vec3(1.05, 1.02, 1.0), smoothstep(-0.25, 0.35, r.y + 0.4 * r.z + 0.15 * sin(q.y * 3.0))); }
  else if (part < 4.5) c = vec3(0.035, 0.038, 0.048);
  else if (part < 5.5) c = vec3(0.60, 0.585, 0.54);
  else if (part < 6.5) c = vec3(0.085, 0.085, 0.095) * (0.7 + 0.6 * rcN(vec2(q.x * 3.0, q.y * 9.0)));
  else if (part < 7.5) { float t = q.x / 0.17, w = fwidth(t), bead = mix(0.5, smoothstep(0.2, 0.65, abs(fract(t) - 0.5) * 2.0), 1.0 - smoothstep(0.35, 0.8, w)); c = vec3(0.42, 0.41, 0.43) * (0.80 + 0.30 * bead) * (0.86 + 0.24 * rcN(vec2(q.x * 0.3, vRq.x * 2.0))) * (0.8 + 0.5 * max(N.y, 0.0)); }
  else if (part < 8.5) { vec3 v = normalize(cameraPosition - vRw); c = vec3(0.62, 0.05, 0.04) * (0.6 + 0.7 * max(N.y, 0.0)); own = vec3(0.35, 0.03, 0.02) + vec3(0.8) * pow(max(dot(N, normalize(v + vec3(0.0, 0.9, 0.0))), 0.0), 40.0); }
  else if (part > 15.5) c = vec3(0.155, 0.165, 0.215) * (0.62 + 0.55 * smoothstep(-0.2, 0.9, abs(N.x))) * (0.82 + 0.25 * smoothstep(0.0, 1.9, q.y));
  else if (part > 12.5 && part < 13.5) { float y = vRq.y, s = vRq.z + 0.055 * y, a = max(fwidth(s), 0.002); c = 0.90 * rcSteel(vRw, N, N, vec2(vRq.x, y), uRun); float lum = dot(c, vec3(0.333)); c = mix(c, uBand * (0.26 + 1.05 * lum), step(0.415, y) * step(y, 0.60)); c = mix(c, uThin * (0.26 + 1.05 * lum), max(step(0.375, y) * step(y, 0.398), step(2.10, y) * step(y, 2.17)));
    float g = smoothstep(10.055 - a, 10.055 + a, s) * step(0.94, y) * step(y, 2.34); vec3 r = reflect(normalize(vRw - cameraPosition), N); c = mix(c, vec3(0.030, 0.034, 0.044) + skHor * 0.14 * smoothstep(-0.05, 0.10, r.y) * smoothstep(0.75, 0.10, r.y), g); all = g; c *= 1.0 - 0.5 * rcE(s - 10.055, 0.012) * (1.0 - g); c *= mix(vec3(0.42, 0.40, 0.48), vec3(1.0), smoothstep(-0.10, 0.52, y)); }      // the front: the bands go round it, and so does the black glass before the driver
  else if (part > 14.5) { float a = abs(mod(q.x, 4.9) - 2.45); c = vec3(0.40, 0.40, 0.43) * (0.86 + 0.20 * rcN(vec2(q.x, vRq.x) * 9.0)); c = mix(c, vec3(0.78, 0.60, 0.10), step(a, 0.62) * step(-0.34, vRq.x) * step(vRq.x, -0.10)); c = mix(c, vec3(0.62, 0.63, 0.65), step(a, 0.66) * step(-0.10, vRq.x)); c *= 0.55 + 0.45 * smoothstep(-2.6, -0.2, vRq.x); }
  else { vec3 v = normalize(vRw - cameraPosition), r = reflect(v, N); c = vec3(0.022, 0.026, 0.034) + skHor * 0.30 * smoothstep(-0.05, 0.10, r.y) * smoothstep(0.60, 0.15, r.y); all = 1.0; }`;

// ---------------------------------------------------------------- the pieces, put together into one geometry with their part in aP
class Parts {
  constructor() { this.P = []; this.N = []; this.A = []; this.I = []; }
  add(g, part, m) { const p = g.attributes.position, n = g.attributes.normal, k = this.P.length / 3, v = new THREE.Vector3(), q = m && new THREE.Matrix3().getNormalMatrix(m), c = g.index ? g.index.count : p.count, flip = m && m.determinant() < 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(q).normalize(); this.N.push(v.x, v.y, v.z); this.A.push(part); }
    for (let i = 0; i < c; i += 3) { const a = g.index ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)] : [i, i + 1, i + 2]; if (flip) a.reverse(); this.I.push(k + a[0], k + a[1], k + a[2]); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(this.A, 1)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
}
const at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const rr = (H, x0, y0, x1, y1, r) => { const h = new H(); h.moveTo(x0 + r, y0); h.lineTo(x1 - r, y0); h.absarc(x1 - r, y0 + r, r, -PI / 2, 0); h.lineTo(x1, y1 - r); h.absarc(x1 - r, y1 - r, r, 0, PI / 2); h.lineTo(x0 + r, y1); h.absarc(x0 + r, y1 - r, r, PI / 2, PI); h.lineTo(x0, y0 + r); h.absarc(x0 + r, y0 + r, r, PI, PI * 1.5); return h; };
// a flat sheet standing at x, drawn as (z, y), its face to +x
const face = (shape, x, n = 5) => { const g = new THREE.ShapeGeometry(shape, n), p = g.attributes.position, m = g.attributes.normal, I = g.index.array; for (let i = 0; i < p.count; i++) { p.setXYZ(i, x, p.getY(i), p.getX(i)); m.setXYZ(i, 1, 0, 0); } for (let i = 0; i < I.length; i += 3) { const a = I[i]; I[i] = I[i + 1]; I[i + 1] = a; } return g; };
const quad = (x, z0, z1, y0, y1) => new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(PI / 2).translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
// a bead round a rounded rectangle: w wide to each side, h high above x
function bead(z0, y0, z1, y1, r, w, h, x, { round = 4, open = false } = {}) {
  const L = [], c = [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, 1], [z0 + r, y0 + r, 2], [z1 - r, y0 + r, 3]]; if (open) { L.push([z1, y0, 1, 0]); for (const [a, b, q] of c.slice(0, 2)) for (let i = 0; i <= round; i++) { const t = (q + i / round) * PI / 2; L.push([a + r * Math.cos(t), b + r * Math.sin(t), Math.cos(t), Math.sin(t)]); } L.push([z0, y0, -1, 0]); } else for (const [a, b, q] of c) for (let i = 0; i <= round; i++) { const t = (q + i / round) * PI / 2; L.push([a + r * Math.cos(t), b + r * Math.sin(t), Math.cos(t), Math.sin(t)]); }
  const P = [], N = [], I = [], S = 4, n = L.length, m = open ? n - 1 : n; for (const [z, y, nz, ny] of L) for (let k = 0; k <= S; k++) { const t = (k / S - 0.5) * PI, a = Math.sin(t), b = Math.cos(t); P.push(x + h * b, y + ny * a * w, z + nz * a * w); N.push(b, ny * a, nz * a); } for (let i = 0; i < m; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = ((i + 1) % n) * (S + 1) + k; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const wins = () => [[-9.50, -8.42], [-6.02, -3.78], [-1.12, 1.12], [3.78, 6.02]];

// one leaf of the door at d, the half toward e: the sheet with its pane cut out, the rubber round it and where the two meet, the hollow for a hand, the dark behind
function leafOf(K, d, e, plate = false) {
  const D = CAR.door / 2, c = d + e * 0.335, a = Math.min(d + e * 0.012, d + e * D), b = Math.max(d + e * 0.012, d + e * D), l = rr(THREE.Shape, a, 0, b, CAR.high, 0.02); l.holes.push(rr(THREE.Path, c - PANE[0] / 2, PANE[1], c + PANE[0] / 2, PANE[2], 0.062)); K.add(face(l, -0.030, 4), 1); K.add(bead(c - PANE[0] / 2, PANE[1], c + PANE[0] / 2, PANE[2], 0.062, 0.017, 0.020, -0.034, { round: 5 }), 2);
  K.add(new THREE.CylinderGeometry(0.019, 0.019, CAR.high - 0.01, 8, 1, true), 2, at(-0.024, CAR.high / 2, d + e * 0.0205)); K.add(face(rr(THREE.Shape, c - e * 0.262 - 0.026, 0.83, c - e * 0.262 + 0.026, 0.97, 0.024), -0.026), 4);
  if (plate) { const q = rr(THREE.Shape, Math.min(d, d + e * (D + 0.03)), -0.045, Math.max(d, d + e * (D + 0.03)), CAR.high + 0.03, 0.01); q.holes.push(rr(THREE.Path, c - 0.225, PANE[1] - 0.005, c + 0.225, PANE[2] + 0.005, 0.06)); K.add(face(q, -0.055, 4), 4); }
}
function flankGeo(leaves = true) {
  return once('railcar flank' + (leaves ? '' : ' open'), () => { const K = new Parts(), D = CAR.door / 2, B = (w, h, d, part, x, y, z) => K.add(new THREE.BoxGeometry(w, h, d), part, at(x, y, z)), S = new THREE.Shape(); S.moveTo(-9.75, -0.42); S.lineTo(9.55, -0.42); S.lineTo(9.55, 2.19); S.lineTo(-9.75, 2.19); S.lineTo(-9.75, -0.42);
    for (const [a, b] of wins()) S.holes.push(rr(THREE.Path, a, WIN[0], b, WIN[1], 0.09)); for (const d of DOORS) S.holes.push(rr(THREE.Path, d - D - 0.022, -0.035, d + D + 0.022, CAR.high + 0.02, 0.06)); S.holes.push(rr(THREE.Path, 8.52, 0.92, 9.02, 1.84, 0.08)); K.add(face(S, 0, 4), 0);
    for (const d of DOORS) { if (leaves) for (const e of [-1, 1]) leafOf(K, d, e); K.add(bead(d - D - 0.022, -0.035, d + D + 0.022, CAR.high + 0.02, 0.06, 0.013, 0.016, 0.0, { open: true }), 3);
      if (leaves) { const q = rr(THREE.Shape, d - D - 0.03, -0.045, d + D + 0.03, CAR.high + 0.03, 0.02); for (const e of [-1, 1]) q.holes.push(rr(THREE.Path, d + e * 0.335 - 0.225, PANE[1] - 0.005, d + e * 0.335 + 0.225, PANE[2] + 0.005, 0.06)); K.add(face(q, -0.055, 4), 4); }
      else { for (const e of [-1, 1]) B(0.17, CAR.high + 0.06, 0.03, 5, -0.165, CAR.high / 2, d + e * (D + 0.03)); B(0.17, 0.05, CAR.door + 0.08, 5, -0.165, CAR.high + 0.04, d); }      // (an open door shows how thick the wall is)
      B(0.05, 0.022, CAR.door + 0.16, 3, 0.015, -0.050, d); B(0.024, 0.012, CAR.door + 0.30, 3, 0.012, CAR.high + 0.095, d); K.add(new THREE.SphereGeometry(1, 10, 6).scale(0.035, 0.030, 0.058), 8, at(0.004, 2.015, d - 0.98)); }
    if (!leaves) K.add(new THREE.PlaneGeometry(2.75, 19.2).rotateX(-PI / 2), 15, at(-1.45, 0, -0.1));
    for (const [a, b] of wins()) { K.add(bead(a, WIN[0], b, WIN[1], 0.09, 0.021, 0.018, -0.004, { round: 5 }), 2); const n = b - a > 1.4 ? 3 : 1; for (let i = 1; i < n; i++) B(0.03, WIN[1] - WIN[0], 0.028, 2, -0.018, (WIN[0] + WIN[1]) / 2, a + (b - a) * i / n); if (n > 1) B(0.014, 0.014, b - a, 3, -0.045, WIN[1] - 0.20, (a + b) / 2); }
    K.add(bead(8.52, 0.92, 9.02, 1.84, 0.08, 0.018, 0.016, -0.004), 2); K.add(bead(8.42, 0.02, 9.12, 1.93, 0.05, 0.007, 0.006, 0.0), 4); for (const z of [8.30, 9.22]) K.add(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 6), 3, at(0.045, 0.95, z));
    // the gutter, and the roof over it, bending inward
    B(0.030, 0.026, 19.3, 3, 0.012, 2.200, -0.1); const H = [[0, 2.19], [-0.012, 2.30], [-0.055, 2.395], [-0.135, 2.475], [-0.26, 2.54], [-0.44, 2.585], [-0.75, 2.625], [-1.475, 2.645]], R = leaves ? H : [...H, ...H.slice(0, -1).reverse().map(([x, y]) => [-2.95 - x, y])], BACK = R[R.length - 1][0], P = [], N = [], I = []; R.forEach(([x, y], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const z of [-9.75, 9.55]) { P.push(x, y, z); N.push((b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0); } if (i) { const k = i * 2 - 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }); const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); roof.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); roof.setIndex(I); K.add(roof, 7); for (const z of [-4.9, 4.9]) B(1.3, 0.24, 3.0, 7, -1.475 + 0.3, 2.74, z);
    // the front of it, cut off slanting, and what hangs under the floor
    const E = new THREE.Shape(); E.moveTo(0, -0.42); R.forEach(([x, y]) => E.lineTo(x, y)); E.lineTo(BACK, -0.42); K.add(new THREE.ShapeGeometry(E), 0, at(0, 0, 9.55)); K.add(new THREE.ShapeGeometry(E), 0, at(0, 0, -9.75).multiply(new THREE.Matrix4().makeScale(1, 1, -1))); for (const [w, z] of [[0.42, 9.61], [0.50, 9.70], [0.42, 9.79]]) B(1.475 - w, 2.16 - w * 0.2, 0.085, 16, -1.475 + (1.475 - w) / 2, 1.06, z);      // (the folds between two cars)
    for (const [z, l, h] of [[-4.4, 1.7, 0.5], [-2.6, 1.2, 0.42], [-0.9, 1.6, 0.56], [1.1, 1.5, 0.44], [2.9, 1.3, 0.55], [4.5, 1.2, 0.4]]) { B(0.5, h, l, 6, -0.36, -0.42 - h / 2, z); B(0.02, h * 0.7, l * 0.42, 6, -0.10, -0.42 - h / 2, z - l * 0.2); } for (const z of [-7.0, 7.0]) { B(0.4, 0.34, 2.9, 6, -0.36, -0.66, z); for (const w of [-1.05, 1.05]) { K.add(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 18).rotateZ(PI / 2), 6, at(-0.42, -0.70, z + w)); K.add(new THREE.CylinderGeometry(0.12, 0.12, 0.20, 10).rotateZ(PI / 2), 6, at(-0.34, -0.70, z + w)); } }
    return K.geo(); });
}
// what it runs ahead with if it is the first one: its nose, drawn round the middle of the car (one sees no more of it than how the side bends in)
const noseGeo = () => once('railcar nose', () => { const half = [[0, -0.42], [0, 2.19], [-0.012, 2.30], [-0.055, 2.395], [-0.135, 2.475], [-0.26, 2.54], [-0.44, 2.585], [-0.75, 2.625], [-1.475, 2.645]].map(([x, y]) => [x + 1.475, y]); return frontOf(new Parts(), [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])], at(-1.475, 0, 0.49)).add(new THREE.BoxGeometry(0.02, 2.62, 0.10), 4, at(-0.035, 0.89, 9.56)).geo(); });
// the panes: what they mirror, over whatever is behind them
const paneGeo = (doors = true) => once('railcar panes' + doors, () => { const K = new Parts(); for (const [a, b] of [...wins().map(([a, b]) => [a, b, WIN[0], WIN[1], -0.020]), [8.52, 9.02, 0.92, 1.84, -0.020]].map(([a, b, c, d, x]) => [quad(x ?? -0.02, a, b, c, d), 0])) K.add(a, b); if (doors) for (const d of DOORS) for (const e of [-1, 1]) { const c = d + e * 0.335; K.add(quad(-0.040, c - PANE[0] / 2, c + PANE[0] / 2, PANE[1], PANE[2]), 1); } return K.geo(); });
function paneMat(run) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { ...skyUniforms(), uRun: run }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute float aP; varying vec3 vW, vN; varying vec2 vQ; varying float vD; void main() { vQ = position.zy; vD = aP; mat4 k = modelMatrix;
    #ifdef USE_INSTANCING
      k = k * instanceMatrix;
    #endif
    vec4 w = k * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(k) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    varying vec3 vW, vN; varying vec2 vQ; varying float vD; uniform float uRun; ${SKY_GLSL}
    ${STEEL}
    void main() {
    #include <clipping_planes_fragment>
    vec3 v = normalize(vW - cameraPosition), N = normalize(vN), r = reflect(v, N); float e = r.y / max(0.25, length(r.xz)), f = 0.05 + 0.95 * pow(1.0 - min(1.0, abs(dot(v, N))), 4.0), lat = r.x * N.z - r.z * N.x;
    float sky = smoothstep(-0.12, 0.05, e), roofs = smoothstep(0.0, 0.02, e - 0.05 - 0.16 * rcH(vec2(floor(lat * 9.0 + uRun * 0.35), 5.0))), g = dot(skHor, vec3(0.30, 0.45, 0.25)); vec3 c = mix(vec3(0.16, 0.17, 0.20), mix(vec3(0.50, 0.50, 0.54), vec3(0.98, 0.97, 0.94), roofs), sky) * g * 1.4;
    float band = smoothstep(0.42, 0.60, fract(vQ.x * 0.42 + vQ.y * 0.55 + uRun * 0.06)) * smoothstep(0.92, 0.70, fract(vQ.x * 0.42 + vQ.y * 0.55 + uRun * 0.06)); vec2 q = vD > 0.5 ? vec2(abs(mod(vQ.x, 4.9) - 2.45) - 0.335, vQ.y - 1.215) : vec2(0.0); float edge = vD > 0.5 ? smoothstep(0.075, 0.0, -rcR(q, vec2(0.22, 0.575), 0.062)) : 0.0, top = vD > 0.5 ? smoothstep(0.30, 0.575, q.y) : smoothstep(1.45, 1.80, vQ.y);
    float a = clamp(f * 1.6 + 0.08 * band + 0.05 * sky + 0.16 * edge * edge + 0.15 * top, 0.0, 0.85); if (vD > 0.5 && rcR(q, vec2(0.22, 0.575), 0.062) > 0.0) discard; gl_FragColor = vec4(c, a); }` });
}
// Who rides in it, seen through its panes: places/tex/aboard.webp (tex/src/aboard.cjs), our own passers-by in this car, photographed once. Three sheets one behind the other, so that they
// shift against each other as one goes past: 0 the far side and its bench, 1 who stands in between, under the straps, 2 the heads on the bench on our side
const ABOARD = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL('../places/tex/aboard.webp', import.meta.url).href; });
const LAYER = [[0, 240, 0], [240, 200, 0], [440, 60, 0.80]], DOT = 9.8 / 1024, aboardTex = () => once('railcar aboard', () => { const t = new THREE.Texture(ABOARD); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = !!ABOARD; return t; });
// tint: the light in there, if it is not white
export const aboard = (i, z0, z1, k = 1, tint = null) => { const [top, h, y] = LAYER[i], g = quad(0, z0, z1, y, y + h * DOT), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (0.05 - z1 + u.getX(j) * (z1 - z0)) / 9.8, 1 - (top + h * (1 - u.getY(j))) / 512); return [g, once('railcar aboard mat' + i + k + tint, () => { const m = new THREE.MeshBasicMaterial({ map: aboardTex(), color: tint === null ? new THREE.Color(k, k, k * 1.02) : new THREE.Color(tint).multiplyScalar(k), transparent: i > 0, depthWrite: !i }); m.name = 'aboard'; return m; })]; };
// the notice on every pane of the doors: do not run for a door that is shutting. Words and picture of our own making, no railway's mark
const notice = () => once('railcar notice', () => canvasTex(320, 376, (g) => { const R = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, l = g.createLinearGradient(0, 0, 0, 376); l.addColorStop(0, '#cfe3f5'); l.addColorStop(0.30, '#cfe8ea'); l.addColorStop(0.62, '#d3ecd6'); l.addColorStop(1, '#eef4f0'); R(4, 4, 312, 368, 20); g.fillStyle = l; g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 27px sans-serif'; g.fillStyle = '#5b78b4'; g.fillText('かけこみ乗車は', 116, 40); g.fillStyle = '#d2566a'; g.fillText('危険', 236, 40); g.fillStyle = '#5b78b4'; g.fillText('です', 284, 40);
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#3d5178'; g.lineWidth = 9; R(76, 72, 168, 176, 14); g.stroke(); g.lineWidth = 6; for (const x of [132, 188]) { g.beginPath(); g.moveTo(x, 72); g.lineTo(x, 248); g.stroke(); } g.lineWidth = 5; for (const x of [90, 200]) { R(x, 92, 30, 62, 10); g.stroke(); }
    g.strokeStyle = g.fillStyle = '#2f9e62'; g.beginPath(); g.arc(170, 104, 17, 0, 7); g.fill(); g.lineWidth = 25; g.beginPath(); g.moveTo(158, 136); g.lineTo(147, 176); g.stroke(); g.lineWidth = 13; for (const q of [[[157, 132], [128, 138], [108, 164]], [[158, 134], [180, 154], [200, 146]], [[148, 180], [172, 200], [168, 234]], [[146, 180], [126, 208], [92, 214]]]) { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    g.fillStyle = '#d8384a'; for (const s of [1, -1]) { const x = s > 0 ? 122 : 198; g.beginPath(); g.moveTo(x, 172); g.lineTo(x - 22 * s, 154); g.lineTo(x - 22 * s, 165); g.lineTo(x - 42 * s, 165); g.lineTo(x - 42 * s, 179); g.lineTo(x - 22 * s, 179); g.lineTo(x - 22 * s, 190); g.fill(); }
    g.fillStyle = '#7f9099'; for (const [y, w] of [[272, 196], [288, 226], [304, 170]]) for (let i = 0; i < w / 11; i++) g.fillRect(160 - w / 2 + i * 11, y, 8, 7); g.strokeStyle = '#4c9a78'; g.lineWidth = 4; g.beginPath(); g.arc(160, 338, 9, 0, 7); g.stroke(); }));
// small signs on the steel: the number of the car, how cool it is, seats to give up, where it goes
const signs = () => once('railcar signs', () => canvasTex(512, 128, (g) => { const R = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); }, F = (s, w = 700) => { g.font = `${w} ${s}px sans-serif`; }; g.textAlign = 'center'; g.textBaseline = 'middle'; R(4, 4, 88, 88, 8, '#f4f3ee'); g.fillStyle = '#24262c'; F(62); g.fillText('6', 34, 50); F(18); g.fillText('号車', 71, 72);
  R(100, 4, 120, 88, 8, '#3f86c8'); F(23); g.fillStyle = '#fff'; g.fillText('弱冷房車', 160, 34); F(12, 500); g.fillText('Mildly', 160, 58); g.fillText('Air-conditioned Car', 160, 74);
  R(228, 4, 88, 88, 8, '#f2f1ea'); R(234, 10, 76, 34, 4, '#3a9b62'); F(21); g.fillStyle = '#fff'; g.fillText('優先席', 272, 28); g.fillStyle = '#3a9b62'; for (const x of [250, 272, 294]) { g.beginPath(); g.arc(x, 56, 5, 0, 7); g.fill(); g.fillRect(x - 5, 63, 10, 18); }
  R(324, 4, 184, 60, 4, '#0d0f12'); F(34); g.fillStyle = '#ffa23a'; g.fillText('快速', 362, 36); g.fillStyle = '#ffd9a0'; F(36); g.fillText('東 京', 452, 36); }));
const signGeo = () => once('railcar sign places', () => { const P = [], N = [], U = [], I = [], put = (z, y, w, h, x, [a, b, c, d]) => { const k = P.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x, y + (v - 0.5) * h, z + (0.5 - u) * w); N.push(1, 0, 0); U.push((a + c * u) / 512, 1 - (b + d * (1 - v)) / 128); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (const d of DOORS) put(d - 0.80, 1.52, 0.115, 0.115, 0.003, [4, 4, 88, 88]); for (const [a, b] of wins()) if (b - a > 1.4) put(b - 0.17, 1.03, 0.19, 0.139, -0.012, [100, 4, 120, 88]); put(-9.22, 1.02, 0.13, 0.13, -0.012, [228, 4, 88, 88]); put(0, 2.0, 0.56, 0.183, 0.004, [324, 4, 184, 60]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; });

export function flank({ band = 0xf0c81c, thin = band } = {}) {
  const g = new THREE.Group(), run = { value: 0 }, uB = { value: new THREE.Color(band) }, uT = { value: new THREE.Color(thin) }, put = (geo, mat, name, order = 0, x = 0) => { const o = new THREE.Mesh(geo, mat); o.name = name; o.renderOrder = order; o.position.x = x; g.add(o); return o; };
  const body = put(flankGeo(), skinMat('flank', SHEET, { uBand: uB, uThin: uT, uRun: run }, { LOOK_OUT: '' }), 'the side of a train'); body.castShadow = body.receiveShadow = true;
  const nose = put(noseGeo(), body.material, 'its front'); nose.visible = false; g.userData.first = (on) => { nose.visible = on; };
  // its far side, whoever stands under the straps, the heads on the bench on our side: all in the teal dusk one sees behind a pane by day
  for (const [i, x, k, name] of [[0, -1.95, 0.62, 'the far side of the car'], [1, -1.05, 0.62, 'who stands in the car'], [2, -0.40, 0.70, 'who sits with his back to us']]) { const [q, m] = aboard(i, -9.7, i ? 9.3 : 10.1, k, 0x8fc4cc); put(q, m, name, i, x); }
  put(quad(0, -9.7, 10.1, -0.1, 2.3), new THREE.MeshBasicMaterial({ color: 0x173c48, transparent: true, opacity: 0.30, depthWrite: false }), 'the dusk in the car', 1, -0.66);      // (whoever stands behind it is less clear)
  put(paneGeo(), paneMat(run), 'panes', 4);
  put(once('railcar notices', () => { const pos = [], uv = [], ix = []; for (const d of DOORS) for (const e of [-1, 1]) { const c = d + e * (CAR.door / 4 + 0.010) - 0.02, k = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(-0.043, 0.76 + v * 0.27, c + (0.5 - u) * 0.23); uv.push(u, v); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 ? 0 : 1), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); return q; }), new THREE.MeshBasicMaterial({ map: notice(), transparent: true, opacity: 0.90, depthWrite: false }), 'notices', 3);
  put(signGeo(), new THREE.MeshBasicMaterial({ map: signs(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'signs', 2);
  g.userData.band = (c) => { uB.value.set(c); uT.value.set(c); };
  g.userData.run = run; g.userData.behind = (o, door, leaf, deep = 0.34, dy = 0, along = 0) => { o.position.set(-0.05 - deep, dy, DOORS[door] + leaf * (CAR.door / 4 + 0.010) + along); o.rotation.y = PI / 2; g.add(o); return o; };
  g.name = 'the other train'; return g;
}

// ---------------------------------------------------------------- a train that stands at a platform: n of these sides one behind the other, every door of its own
//   const t = stopped(5, { band: 0xf08018 });  W.add(t.g, x, z, { ry })  its face looks to +x, its middle at z = 0, the floor at y = 0, in real metres: scale it as a whole
//   tone      darker than 1 where the sun stands on it and one looks down on it
//   t.doors   where each door is (z)       t.open(i, k)   0 shut .. 1 open       t.show()   after that, once a frame
//   entry     only its face: nothing under the sill, no floor, no roof. For a door one goes in by, with another place behind it.   t.riders   { door, sides }: who is seen through that door as long as it is shut, and who behind the panes beside it (each hides them itself)
const faceOf = (g) => once('railcar entry', () => { const p = g.attributes.position, a = g.attributes.aP, I = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((k) => g.index.getX(i + k)); if (t.every((j) => p.getY(j) <= -0.04) || t.some((j) => p.getX(j) < -0.30) || a.getX(t[0]) === 15) continue; I.push(...t); } const o = g.clone(), q = o.attributes.position; o.setIndex(I); for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setY(i, 0); return o; });
export function stopped(n, { band = 0xf08018, thin = band, day = true, tone = 1, entry = false } = {}) {
  const g = new THREE.Group(), run = { value: 0 }, uB = { value: new THREE.Color(band) }, uT = { value: new THREE.Color(thin) }, L = CAR.long, Z = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * L), doors = Z.flatMap((z) => DOORS.map((d) => z + d)), m4 = new THREE.Matrix4(), own = doors.map(() => 0), M = [];
  const many = (geo, mat, name, order, list, x = 0) => { const o = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((z, i) => o.setMatrixAt(i, m4.makeTranslation(x, 0, z))); o.name = name; o.renderOrder = order; o.frustumCulled = false; g.add(o); return o; }, skin = skinMat('flank' + tone, SHEET, { uBand: uB, uThin: uT, uRun: run }, { TONE: tone.toFixed(3) }), glass = paneMat(run);
  const body = many(entry ? faceOf(flankGeo(false)) : flankGeo(false), skin, 'the side of a train', 0, Z), riders = { door: [], sides: [] }; body.castShadow = body.receiveShadow = true;
  for (const [i, x, k, name] of [[0, -2.70, 0.80, 'the far side of the car'], [1, -1.15, 0.86, 'who stands in the car'], [2, -0.36, 0.95, 'who sits with his back to us']]) { const gap = [2.2, 1.27, 0.82][i], cut = entry ? [[-9.72, 2.45 - gap], [2.45 + gap, 9.52], [2.45 - gap, 2.45 + gap]] : [[-9.72, 9.52]]; cut.forEach(([a, b], j) => { const [q, m] = aboard(i, a, b, day ? k : k * 0.5), o = many(q, m, name, i, Z, x); (j === 2 ? riders.door : riders.sides).push(o); }); }
  many(paneGeo(false), glass, 'panes', 4, Z); many(signGeo(), new THREE.MeshBasicMaterial({ map: signs(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'signs', 2, Z);
  // the leaves are drawn about the door at 2.45, so that the paint finds its place on them
  const HOME = 2.45; for (const e of [-1, 1]) { const leaf = once('railcar leaf' + e, () => { const K = new Parts(); leafOf(K, HOME, e, true); return K.geo(); }), pane = once('railcar leaf pane' + e, () => { const K = new Parts(), c = HOME + e * 0.335; K.add(quad(-0.040, c - PANE[0] / 2, c + PANE[0] / 2, PANE[1], PANE[2]), 1); return K.geo(); }), note = once('railcar leaf notice' + e, () => { const q = quad(-0.043, HOME + e * (CAR.door / 4 + 0.010) - 0.135, HOME + e * (CAR.door / 4 + 0.010) + 0.095, 0.76, 1.03); return q; });
    const a = many(leaf, skin, 'doors', 0, doors), b = many(pane, glass, 'panes', 4, doors), c = many(note, once('railcar notice mat', () => new THREE.MeshBasicMaterial({ map: notice(), transparent: true, opacity: 0.90, depthWrite: false })), 'notices', 3, doors); a.castShadow = a.receiveShadow = true; for (const o of [a, b, c]) { o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.push([o, e]); } }
  const show = () => { for (const [o, e] of M) { doors.forEach((z, i) => o.setMatrixAt(i, m4.makeTranslation(own[i] > 0.001 ? -0.012 : 0, 0, z - HOME + e * 0.60 * own[i]))); o.instanceMatrix.needsUpdate = true; } }; show(); g.name = 'a train at the platform';
  return { g, doors, riders, long: n * L, open: (i, k) => { own[i] = k; }, show, run };
}

// ---------------------------------------------------------------- what takes the current from the wire, as the newer trains have it: one arm with its knee to the back, on four insulators
// (0, 0, 0): on the roof, in the middle of it; up: how high the wire hangs over that. In real metres, along z
export const collector = (up = 1.85) => once('railcar collector ' + up, () => {
  const k = new Kit(17), F = 0x6d747b, A = 0x868e95, R = (a, b, r, c) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), 'YXZ'); p.addScaledVector(d, l / 2); k.add(new THREE.CylinderGeometry(r, r, l, 7), c, PAINT, p.x, p.y, p.z, { rx: e.x, ry: e.y, rz: e.z, v: 0 }); };
  for (const x of [-0.52, 0.52]) { for (const z of [-0.72, 0.72]) for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.062, 0.086, 0.055, 10), 0xe2ddd0, PAINT, x, 0.03 + i * 0.058, z, { v: 0 }); R([x, 0.215, -0.92], [x, 0.215, 0.92], 0.032, F); } for (const z of [-0.80, 0.10, 0.80]) R([-0.60, 0.215, z], [0.60, 0.215, z], 0.030, F);
  k.add(box(0.44, 0.15, 0.40, 0.02), F, PAINT, 0, 0.27, 0.36, { v: 0 }); const J = [0, 0.27, 0.66], K = [0, 0.27 + (up - 0.27) * 0.47, -0.70], H = up - 0.055, Z = 0.24;
  R(J, K, 0.050, A); R([0.10, 0.22, 0.30], [0.05, K[1] - 0.13, K[2] + 0.02], 0.018, F); R([-0.13, K[1], K[2]], [0.13, K[1], K[2]], 0.045, F);                    // (the lower arm, the thin rod that steers it, the knee)
  for (const s of [-1, 1]) { R([s * 0.07, K[1], K[2]], [s * 0.30, H - 0.10, Z - 0.02], 0.026, A); R([s * 0.30, H - 0.12, Z], [s * 0.30, H, Z - 0.14], 0.016, F); R([s * 0.30, H - 0.12, Z], [s * 0.30, H, Z + 0.14], 0.016, F); } R([-0.30, H - 0.11, Z], [0.30, H - 0.11, Z], 0.020, A);
  for (const z of [Z - 0.14, Z + 0.14]) { k.add(box(1.06, 0.055, 0.055, 0.01), 0x4a4038, PAINT, 0, H + 0.028, z, { v: 0 }); for (const s of [-1, 1]) { const P = [[0.52, H + 0.03], [0.66, H + 0.01], [0.78, H - 0.06], [0.86, H - 0.17]]; for (let i = 1; i < P.length; i++) R([s * P[i - 1][0], P[i - 1][1], z], [s * P[i][0], P[i][1], z], 0.015, F); } }      // (two strips of carbon, their ends bent down so that no wire is caught)
  const o = craft(k.geo(0)); o.name = 'the arm to the wire'; o.castShadow = true; return o; });

// ---------------------------------------------------------------- a car for the rows in a yard: closed, its sides painted by the shader
// kind   0 between two others   1 with the bow on its roof that takes the current   2 the first one, with the driver's window (toward +z)
const PROF = [[1.475, 0], [1.475, 2.02], [1.40, 2.30], [1.16, 2.50], [0.72, 2.61], [0, 2.645]];
// the front of a train, from z = 9.10 on: three slices of its outline `full` that draw in and lean back, on them a mask of black glass; two lamps, the number of the train, a plough. m: put where
function frontOf(K, full, m = new THREE.Matrix4()) {
  const add = (g, part, q) => K.add(g, part, q ? q.premultiply(m) : m);
  const ring_ = (z, k, y) => full.map(([x, v]) => [x * k, v * y, z - 0.055 * v]), S = [ring_(9.10, 1, 1), ring_(9.52, 0.965, 0.992), ring_(9.72, 0.86, 0.965)], V = [], M = [], J = []; S.forEach((q, j) => q.forEach(([x, y, z], i) => { V.push(x, y, z); const f = [0.12, 0.55, 0.92][j], [px, py] = full[i], o = Math.hypot(px / 1.475, Math.max(0, py - 1.6)) || 1; const n = new THREE.Vector3(px / 1.475 / o * (1 - f), Math.max(0, py - 1.6) / o * (1 - f) + 0.06, f).normalize(); M.push(n.x, n.y, n.z); })); const n = full.length; for (let j = 0; j < 2; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; J.push(a, a + 1, b, a + 1, b + 1, b); } const c0 = V.length / 3; V.push(0, 1.1, 9.72 - 0.06); M.push(0, 0.06, 1); for (let i = 0; i < n; i++) J.push(2 * n + i, 2 * n + (i + 1) % n, c0);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); q.setIndex(J); add(q, 13); const lean = (y) => 9.735 - 0.055 * y, mask = new THREE.ShapeGeometry(rr(THREE.Shape, -1.17, 0.98, 1.17, 2.30, 0.20), 4), p = mask.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, lean(p.getY(i))); mask.computeVertexNormals(); add(mask, 9);
  for (const s of [-1, 1]) { add(new THREE.PlaneGeometry(0.34, 0.13), 10, at(s * 0.88, 0.78, lean(0.78) + 0.005)); add(new THREE.PlaneGeometry(0.16, 0.13), 8, at(s * 0.60, 0.78, lean(0.78) + 0.005)); } add(new THREE.PlaneGeometry(0.86, 0.20), 10, at(0, 2.12, lean(2.12) + 0.03)); add(new THREE.BoxGeometry(2.3, 0.50, 0.14), 6, at(0, -0.42, 9.62)); add(new THREE.BoxGeometry(0.36, 0.26, 0.5), 6, at(0, -0.10, 9.80)); return K;
}
function rowGeo(kind) {
  return once('railcar row ' + kind, () => { const K = new Parts(), L = kind === 2 ? [-9.75, 9.10] : [-9.75, 9.75], full = [...PROF, ...PROF.slice(0, -1).reverse().map(([x, y]) => [-x, y])], P = [], N = [], A = [], I = [];
    for (let i = 0; i < full.length - 1; i++) { const [x0, y0] = full[i], [x1, y1] = full[i + 1], d = Math.hypot(x1 - x0, y1 - y0), n = [(y1 - y0) / d, -(x1 - x0) / d], side = Math.abs(n[0]) > 0.99, k = P.length / 3; const nn = (j) => { if (side) return n; const a = full[Math.max(0, j - 1)], b = full[Math.min(full.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
      for (const [x, y, j] of [[x0, y0, i], [x1, y1, i + 1]]) for (const z of L) { const m = nn(j); P.push(x, y, z); N.push(m[0], m[1], 0); A.push(side ? 0 : 7); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const b0 = K.P.length / 3; K.add(g, 0); A.forEach((v, i) => { K.A[b0 + i] = v; });
    const e = new THREE.Shape(); full.forEach(([x, y], i) => i ? e.lineTo(x, y) : e.moveTo(x, y)); e.lineTo(1.475, 0); const cap = new THREE.ShapeGeometry(e); K.add(cap, 12, at(0, 0, L[0], PI)); if (kind !== 2) K.add(cap, 12, at(0, 0, L[1])); for (const z of kind === 2 ? [L[0]] : L) for (let i = 0; i < 3; i++) K.add(new THREE.BoxGeometry(1.12 - (i % 2) * 0.12, 2.16 - (i % 2) * 0.12, 0.16), 14, at(0, 1.06, z + Math.sign(z) * (0.08 + i * 0.155)));      // (the bellows between two cars)
    if (kind === 2) frontOf(K, full);
    // on the roof the box that cools it, two pipes and hatches; under the floor boxes and wheels
    K.add(new THREE.BoxGeometry(1.96, 0.30, 3.3), 7, at(0, 2.74, 0)); K.add(new THREE.PlaneGeometry(1.70, 2.9).rotateX(-PI / 2), 11, at(0, 2.90, 0)); for (const z of [-6.9, -4.2, 4.0]) K.add(new THREE.BoxGeometry(0.62, 0.13, 0.86), 7, at(0.05, 2.70, z)); for (const x of [-0.98, 0.98]) K.add(new THREE.BoxGeometry(0.06, 0.07, 18.4), 7, at(x, 2.58, 0));
    K.add(new THREE.BoxGeometry(2.5, 0.62, 9.2), 6, at(0, -0.42, 0)); for (const z of [-7, 7]) { K.add(new THREE.BoxGeometry(2.4, 0.42, 3.0), 6, at(0, -0.62, z)); for (const w of [-1.05, 1.05]) K.add(new THREE.CylinderGeometry(0.43, 0.43, 2.3, 10).rotateZ(PI / 2), 6, at(0, -0.70, z + w)); }
    if (kind === 1) { const T = (a, b, r = 0.035) => { const A0 = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A0), l = D.length(); K.add(new THREE.CylinderGeometry(r, r, l, 5), 6, new THREE.Matrix4().compose(A0.clone().addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))); }; const z = 6.6; K.add(new THREE.BoxGeometry(1.7, 0.10, 1.9), 6, at(0, 2.72, z)); for (const s of [-0.55, 0.55]) { T([s, 2.78, z + 0.6], [s * 0.8, 3.45, z - 0.75]); T([s * 0.8, 3.45, z - 0.75], [s * 0.9, 4.05, z + 0.15]); } T([-0.95, 4.08, z + 0.10], [0.95, 4.08, z + 0.10], 0.05); T([-0.95, 4.08, z + 0.32], [0.95, 4.08, z + 0.32], 0.05); T([-0.5, 3.45, z - 0.75], [0.5, 3.45, z - 0.75]); }
    return K.geo(); });
}
const ROW = `if (part < 0.5) { vec3 F = N; vec2 b = vec2(mod(q.x + 2.45, 4.9) - 2.45, q.y); float side = step(1.40, abs(vRq.x));
    c = rcSteel(vRw, N, F, q, uRun); float lum = dot(c, vec3(0.333)), b1 = step(0.415, q.y) * step(q.y, 0.60), b2 = step(1.90, q.y) * step(q.y, 1.965), rn = floor(vRn * 97.0); c = mix(c, vRb * (0.30 + 0.95 * lum), max(b1, b2)); c *= 1.0 - 0.22 * smoothstep(0.22, 0.1, q.y);
    float dz = mod(q.x, 4.9) - 2.45, win = max(rcI(rcR(vec2(b.x, q.y - 1.365), vec2(1.02, 0.435), 0.09)) * step(abs(q.x), 7.0), rcI(rcR(vec2(abs(q.x) - 8.88, q.y - 1.365), vec2(0.46, 0.435), 0.09))) * side, door = rcI(rcR(vec2(abs(dz) - 0.335, q.y - 1.215), vec2(0.22, 0.575), 0.055)) * side * step(abs(q.x), 8.4), frame = rcE(abs(dz) - 0.655, 0.012) * step(q.y, 1.88) * side; c *= 1.0 - 0.45 * frame; c *= 1.0 - 0.6 * rcE(dz, 0.018) * step(q.y, 1.86) * side;
    c = mix(c, vec3(0.035), 0.9 * max(rcE(rcR(vec2(b.x, q.y - 1.365), vec2(1.02, 0.435), 0.09), 0.022) * step(abs(q.x), 7.0), rcE(rcR(vec2(abs(dz) - 0.335, q.y - 1.215), vec2(0.22, 0.575), 0.055), 0.018) * step(abs(q.x), 8.4)) * side);
    // one looks through it and out on the other side, where it is bright; whoever stands or sits in there is dark before that
    float who = 0.0; for (int i = 0; i < 2; i++) { float w = 0.55 + 0.32 * float(i), n = floor(q.x / w), h = rcH(vec2(n + 31.0 + rn * 1.7 + 7.0 * float(i), 3.0)), sit = float(1 - i); vec2 o = vec2((fract(q.x / w) - 0.5) * w - (h - 0.5) * 0.16, q.y); float up = mix(1.52 + 0.14 * h, 1.16 + 0.10 * h, sit), on = step(mix(0.72, 0.42, sit), fract(h * 7.7)); o.y -= up; float man = max(rcI(length(o * vec2(1.25, 1.0)) - 0.112), rcI(abs(o.x) - 0.045 - 0.19 * smoothstep(-0.10, -0.26, o.y)) * step(o.y, -0.05)); who = max(who, on * man * mix(0.62, 0.40, sit)); }
    float gap = smoothstep(0.30, 0.62, rcN(vec2(q.x * 0.33 + vRn * 9.0 + uRun * 0.2, 1.0))); vec3 through = mix(uPane * 0.42, uPane, gap); through *= 1.0 - 0.22 * step(q.y, 1.08) * win - 0.30 * max(rcE(b.x - 0.34, 0.012), rcE(b.x + 0.34, 0.012)) * win; through = mix(through, uPane * 0.16 + vec3(0.03, 0.04, 0.05), who); own = through * max(win, door); c *= 1.0 - max(win, door); }
  else if (part < 4.5) c = vec3(0.045, 0.045, 0.055);
  else if (part < 6.5) c = vec3(0.10, 0.098, 0.105);
  else if (part < 7.5) { vec2 r = vRq.xz; float t = r.x / 0.185, w = fwidth(t), bead = mix(0.5, smoothstep(0.25, 0.60, abs(fract(t) - 0.5) * 2.0), 1.0 - smoothstep(0.30, 0.75, w)), seam = rcE(mod(r.y + 0.8, 1.633) - 0.816, 0.020);
    c = vec3(0.475, 0.460, 0.440) * (0.78 + 0.30 * bead) * (0.80 + 0.36 * rcN(vec2(r.x * 1.3, r.y * 0.24) + 9.0 * vRn)); c *= 1.0 - 0.34 * smoothstep(0.62, 0.18, abs(r.x)) * rcN(vec2(r.y * 0.5 + 40.0 * vRn, 2.0)); c *= 1.0 - 0.30 * seam; c = mix(c, vec3(0.86, 0.84, 0.80), 0.30 * smoothstep(0.55, 0.15, abs(N.y - 0.55))); if (vRq.y > 2.70) c = vec3(0.60, 0.59, 0.565) * (0.88 + 0.14 * rcN(r * 2.0)); }
  else if (part < 8.5) { c = vec3(0.4, 0.03, 0.02); own = vec3(0.5, 0.05, 0.03); }
  else if (part < 9.5) { vec3 v = normalize(vRw - cameraPosition), r = reflect(v, N); c = vec3(0.022, 0.026, 0.034) + skHor * (0.10 + 0.55 * smoothstep(-0.05, 0.10, r.y) * smoothstep(0.60, 0.15, r.y)) * (0.25 + 0.75 * pow(1.0 - abs(dot(v, N)), 2.0)); all = 1.0; }
  else if (part < 10.5) { c = vec3(0.0); own = vec3(1.5, 1.35, 1.0); }
  else if (part < 11.5) { vec2 r = vRq.xz, f = vec2(r.x, abs(r.y) - 0.68); float d = length(f), fan = rcI(d - 0.50); c = vec3(0.46, 0.455, 0.44) * (1.0 - 0.42 * step(0.5, fract(r.y / 0.10)) * (1.0 - smoothstep(0.3, 0.8, fwidth(r.y / 0.10)))); c = mix(c, vec3(0.13, 0.13, 0.14) * (1.0 + 0.9 * step(0.5, fract(d / 0.10))), fan); c = mix(c, vec3(0.66, 0.65, 0.62), rcE(d - 0.50, 0.03)); }
  else if (part < 12.5) { c = vec3(0.23, 0.225, 0.23) * (0.7 + 0.4 * smoothstep(0.0, 2.4, vRq.y)); c = mix(c, vec3(0.055, 0.06, 0.07), rcI(rcR(vec2(vRq.x, vRq.y - 1.0), vec2(0.42, 0.96), 0.08))); }
  else if (part > 13.5) { c = vec3(0.13, 0.135, 0.15) * (0.6 + 0.5 * smoothstep(0.0, 2.1, vRq.y)) * (N.y > 0.5 ? 1.8 : 1.0); }
  else { c = rcSteel(vRw, N, N, vec2(vRq.x, vRq.y), uRun); float b1 = step(0.415, vRq.y) * step(vRq.y, 0.60); c = mix(c, vRb * (0.30 + 0.95 * dot(c, vec3(0.333))), b1); }
  { float dim = uShade * yardShade(vRw.xz); c *= uTone * mix(vec3(1.0), vec3(0.27, 0.285, 0.36), dim); own *= mix(1.0, 0.72, dim); }`;
// the hard shadows of houses that lie over a yard and are run past: one function for the ground and for every train on it. w: x and z in the world
export const YARDSHADE = /* glsl */`uniform vec4 uYd; uniform float uShade;
  float yardShade(vec2 w) { float s = dot(w, uYd.xy) + uYd.z, r = dot(w, vec2(-uYd.y, uYd.x)) - uYd.w, a = s + 0.62 * r, n = floor(a / 74.0), f = a - n * 74.0, h = fract(sin(n * 12.98) * 43.7), h2 = fract(sin(n * 78.2) * 12.3); float t = floor((s - 0.9 * r) / 13.0), j = (fract(sin((t + n * 7.0) * 3.7) * 91.7) - 0.5) * 13.0, m = 16.0 + 20.0 * h, k = 26.0 + 22.0 * h2; return smoothstep(0.0, 0.5, f - m - j) * smoothstep(0.0, 0.5, m + k + j * 0.5 - f) * step(0.18, h2); }`;
// the material of all of them: instances carry aB (the band's colour, linear) and aR (a number of their own). run, yd, shade: { value } from the yard; pane: how bright it is behind the windows; tone: the colour of the light on them
export function rowMat({ run = { value: 0 }, yd = { value: new THREE.Vector4(1, 0, 0, 0) }, shade = { value: 0 }, pane = [1.15, 1.10, 1.0], tone = [1, 1, 1] } = {}) {
  const u = { uRun: run, uYd: yd, uShade: shade, uPane: pane.value ? pane : { value: new THREE.Vector3(...pane) }, uTone: tone.value ? tone : { value: new THREE.Vector3(...tone) }, uBand: { value: new THREE.Color() }, uThin: { value: new THREE.Color() } }, m = skinMat('row', ROW, u), was = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { was(s); s.vertexShader = 'attribute vec3 aB; attribute float aR; varying vec3 vRb; flat varying float vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRb = aB; vRn = aR;'); s.fragmentShader = s.fragmentShader.replace(STEEL, STEEL + '\nvarying vec3 vRb; flat varying float vRn; uniform vec3 uPane, uTone;\n' + YARDSHADE); };
  return m;
}
export const rowCar = rowGeo;
