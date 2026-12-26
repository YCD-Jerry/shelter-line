// The buildings by which one knows Tokyo, built after the real ones, in real metres, each one draw. They look toward +z, their foot at 0.
//
//   import { docomo, tocho, tokyoTower, moriTower, mitsui, sompo, cocoon, parkTower } from 'places/landmarks.js';
//   const o = docomo({ lit: 0.7 }); o.scale.setScalar(0.6); put(o, u, s, 0, PI);
//   docomo      the stepped one with the clock beside the garden of Shinjuku: 240 m, its spire 272; the clock looks toward +z
//   tocho       the city hall: two towers on one body, 243 m, 98 wide
//   tokyoTower  333 m, orange and white ({ gold: true }: by night in its lamps, orange all over)        moriTower   Roppongi, 238 m, four shells round a glass core
//   mitsui      black glass, 225 m, crosses on its narrow sides
//   sompo       200 m, white shells whose feet swing out, a dark body between; its broad side looks toward +z
//   parkTower   three square shafts in a row, 217, 196 and 174 m, a pyramid of glass on each, 115 wide; the tallest on the left as one looks at its front
//   cocoon      204 m, three shells in a white web, slots of blue glass between them
//   lit         { value }, or 0 by day .. 1 by night: how many windows burn (and for tokyoTower, how the lamps on it glow)
//   air         how much of the sky's haze lies over it far away (0.8, like towers() in city.js)
//   For a far skyline, where each is a finger wide, they are light enough as they are: 0.3 to 5 thousand triangles.
import * as THREE from 'three';
import { once } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';

const PI = Math.PI, { cos, sin, hypot, abs, max, min, round } = Math, _c = new THREE.Color();
// what a wall is made of: [width of a bay, height of a floor, part of the bay that is window, part of the floor, 1 glass or 0 a groove in the stone]
const STONE = [1, 1, 0, 0, 0], RIBS = [2.0, 300, 0.30, 1, 0], SMALL = [2.0, 4.2, 0.46, 0.40, 1], GRID = [3.0, 4.2, 0.62, 0.52, 1], PAIR = [1.7, 4.2, 0.60, 0.60, 1], LONG = [40, 4.2, 0.985, 0.56, 1], GLASS = [1.6, 4.2, 0.93, 0.80, 1], SLOT = [1.7, 12.6, 0.52, 0.80, 1], TWIN = [1.7, 4.2, 0.60, 0.60, 0.86];

class Block {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.F = []; this.K = []; this.at(0, 0, 0); }
  at(x, z, ry = 0) { this.x = x; this.z = z; this.c = cos(ry); this.s = sin(ry); return this; }
  // a flat piece: four corners in order, u in metres along it; the wall `f`
  quad(p, col, f = STONE, u0 = 0, lit = 0) {
    const q = p.map(([x, y, z]) => [this.x + this.c * x + this.s * z, y, this.z - this.s * x + this.c * z]), a = q[1].map((v, i) => v - q[0][i]), b = q[3].map((v, i) => v - q[0][i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], L = hypot(...n) || 1, w = hypot(...a); _c.set(col);
    for (const i of [0, 1, 2, 0, 2, 3]) { this.P.push(...q[i]); this.N.push(n[0] / L, n[1] / L, n[2] / L); this.C.push(_c.r, _c.g, _c.b); this.U.push(u0 + (i === 1 || i === 2 ? w : 0), p[i][1]); this.F.push(f[0], f[1], f[2], f[3]); this.K.push(f[4], lit); } return this;
  }
  // a box standing at x, z: w wide, d deep, from y up by h. f: its walls, all alike or [front, right, back, left]
  box(x, z, w, d, y, h, col, f = STONE, top = col) {
    const X = w / 2, Z = d / 2, E = [[-X, Z, X, Z], [X, Z, X, -Z], [X, -Z, -X, -Z], [-X, -Z, -X, Z]]; E.forEach(([a, b, c, e], i) => { const g = Array.isArray(f[0]) ? f[i] : f, l = hypot(c - a, e - b), n = max(1, Math.round(l / g[0])); this.quad([[x + a, y, z + b], [x + c, y, z + e], [x + c, y + h, z + e], [x + a, y + h, z + b]], col, g[0] < l ? [l / n, ...g.slice(1)] : [l, ...g.slice(1)]); });
    return this.quad([[x - X, y + h, z + Z], [x + X, y + h, z + Z], [x + X, y + h, z - Z], [x - X, y + h, z - Z]], top);
  }
  // a round or bent wall over a plan [[x, z], ...] (counter-clockwise from above seen from below: left to right as one looks at it)
  wall(plan, y0, y1, col, f, { close = false, top = null } = {}) { const n = plan.length, T = typeof y1 === 'function' ? y1 : () => y1; let u = 0; for (let i = 0; i < n - (close ? 0 : 1); i++) { const a = plan[i], b = plan[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); this.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], T(...b), b[1]], [a[0], T(...a), a[1]]], col, f, u); u += l; if (top !== null) this.quad([[a[0], T(...a), a[1]], [b[0], T(...b), b[1]], [0, T(...b), 0], [0, T(...a), 0]], top); } return this; }
  // a skin over a net of points: at(i, j) => { p: [x, y, z], u: [u, v], f: [four], n: what it is made of }
  skin(nu, nv, at, col, kind) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], b = this.P.length / 3; this.quad(q.map(o => o.p), col, [1, 1, 0, 0, kind]); [0, 1, 2, 0, 2, 3].forEach((k, m) => { const o = q[k], n = o.n; this.U[(b + m) * 2] = o.u[0]; this.U[(b + m) * 2 + 1] = o.u[1]; for (let c = 0; c < 4; c++) this.F[(b + m) * 4 + c] = o.f[c]; if (n) { this.N[(b + m) * 3] = this.c * n[0] + this.s * n[2]; this.N[(b + m) * 3 + 1] = n[1]; this.N[(b + m) * 3 + 2] = -this.s * n[0] + this.c * n[2]; } }); } return this; }
  // a bar from a to b, r thick
  bar(a, b, r, col, lit = 1) { const D = b.map((v, i) => v - a[i]), L = hypot(...D), h = abs(D[1]) / L > 0.95 ? [1, 0, 0] : [0, 1, 0], x = [D[1] * h[2] - D[2] * h[1], D[2] * h[0] - D[0] * h[2], D[0] * h[1] - D[1] * h[0]], lx = hypot(...x), X = x.map(v => v / lx * r), Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]].map(v => v / L), S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], p = (o, [i, j]) => o.map((v, k) => v + X[k] * i + Y[k] * j); for (let i = 0; i < 4; i++) this.quad([p(a, S[i]), p(a, S[(i + 1) % 4]), p(b, S[(i + 1) % 4]), p(b, S[i])], col, STONE, 0, lit); return this; }
  mesh(name, lit, glow, air) { const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', this.P, 3); F('normal', this.N, 3); F('color', this.C, 3); F('aU', this.U, 2); F('aF', this.F, 4); F('aK', this.K, 2); g.computeBoundingSphere(); const o = new THREE.Mesh(g, wallMat(lit, glow, air)); o.name = name; return o; }
}
// one material for them all: the windows are drawn by the shader, and melt into an even tone where they grow too small to see
const live = (lit) => typeof lit === 'object', tag = (lit) => live(lit) ? 'run' : lit;       // (lit as { value }: a place where the hours pass)
const wallMat = (lit, glow, air) => once(`landmark${tag(lit)},${tag(glow)},${air}`, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, fog: false }), U = { uLit: live(lit) ? lit : { value: lit }, uGlow: live(glow) ? glow : { value: glow }, uAir: { value: air } }; m.customProgramCacheKey = () => 'landmark';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), U);
    s.vertexShader = 'attribute vec2 aU, aK; attribute vec4 aF; varying vec2 vU, vK; varying vec4 vF; varying vec3 vLw, vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU = aU; vK = aK; vF = aF; vLw = (modelMatrix * vec4(transformed, 1.0)).xyz; vLn = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = SKY_GLSL + '\nuniform float uLit, uGlow, uAir; varying vec2 vU, vK; varying vec4 vF; varying vec3 vLw, vLn; float lmWin, lmOn, lmSill; float lmH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 c = vU / vF.xy, a = max(fwidth(c), vec2(1e-4)), q = abs(fract(c) - 0.5), h = vF.zw * 0.5; vec2 e; if (vF.z >= 1.0) e.x = 1.0; else e.x = clamp((h.x - q.x) / a.x + 0.5, 0.0, 1.0); if (vF.w >= 1.0) e.y = 1.0; else e.y = clamp((h.y - q.y) / a.y + 0.5, 0.0, 1.0);
        e = mix(e, min(vF.zw, vec2(1.0)), smoothstep(vec2(0.35), vec2(0.9), a)); lmWin = e.x * e.y; if (vF.z <= 0.0) lmWin = 0.0; vec2 w0 = (fract(c) - 0.5) / vF.zw + 0.5; lmSill = (1.0 - smoothstep(0.12, 0.2, 1.0 - w0.y)) * (1.0 - smoothstep(0.1, 0.35, a.y)) * step(vF.w, 0.99);          // near by, the window lies in its reveal: a shadow under its head
        // near by: the glass lies 0.55 m behind the stone, so one sees the side of the opening; a thin frame; joints between the slabs; on the city hall every other pier and every sill of darker granite
        float near = (1.0 - smoothstep(0.05, 0.16, max(a.x, a.y))) * step(0.01, vF.z) * step(vF.z, 0.99) * step(vF.w, 0.99) * step(vK.x, 1.4), side = 0.0, frame = 0.0, dark = 0.0, joint = 0.0;
        if (near > 0.0) { vec3 wn = normalize(vLn), wv = normalize(vLw - cameraPosition); if (dot(wn, wv) > 0.0) wn = -wn; vec3 wt = normalize(vec3(wn.z, 0.0, -wn.x) + 1e-5); if (dot(dFdx(vLw), wt) * dFdx(vU.x) + dot(dFdy(vLw), wt) * dFdy(vU.x) < 0.0) wt = -wt;
          vec2 off = vec2(dot(wv, wt), wv.y) / max(0.12, -dot(wv, wn)) * 0.55 / vF.xy, k = abs(fract(c) - 0.5 + off), i = clamp((h - k) / a + 0.5, 0.0, 1.0); side = lmWin * (1.0 - i.x * i.y) * near; vec2 f2 = clamp((k - h + 0.07 / vF.xy) / a + 0.5, 0.0, 1.0); frame = lmWin * (1.0 - side) * max(max(f2.x, f2.y), clamp((0.035 / vF.y - abs(fract(c.y) - 0.5 + off.y - 0.12)) / a.y + 0.5, 0.0, 1.0)) * near;
          vec2 j = abs(fract(c + vec2(0.5)) - 0.5); joint = (1.0 - lmWin) * max(clamp((0.022 / vF.x - j.x) / a.x + 0.5, 0.0, 1.0), clamp((0.022 / vF.y - abs(j.y - h.y * 0.55)) / a.y + 0.5, 0.0, 1.0)) * near; }
        if (vK.x > 0.8 && vK.x < 0.9) { float pier = step(q.x, 0.5) * step(h.x, q.x) * step(0.5, fract((floor(c.x + 0.5)) * 0.5 + 0.25)); dark = max(pier * step(q.y, h.y), 0.55 * step(h.y, q.y) * step(q.x, h.x) * step(0.5, fract(floor(c.y + 0.5) * 0.5 + 0.25))) * (1.0 - lmWin) * (1.0 - smoothstep(0.35, 0.9, max(a.x, a.y))); }
        vec2 id = floor(vec2(vU.x / 3.2, vU.y / 4.2)); lmOn = step(1.0 - 0.62 * uLit, lmH(id)) * (0.55 + 0.45 * lmH(id + 7.0));
        vec3 n = normalize(vNormal), v = normalize(vViewPosition); float f = pow(1.0 - abs(dot(n, v)), 3.0); vec3 g = mix(vec3(0.035, 0.055, 0.09), vec3(0.17, 0.26, 0.37), 0.22 + 0.6 * f + 0.10 * lmH(id + 3.0)) * mix(1.0, 0.45, uLit) * (1.0 - 0.6 * lmSill); if (vK.x > 0.9 && vK.x < 0.98) g = g * vec3(0.35, 0.85, 1.0) + vec3(0.0, 0.03, 0.05);
        if (vK.x > 1.5) { float lx = 0.0, sh = 0.0; vec2 aw = fwidth(vU) + 1e-5; float w = aw.x + aw.y;                                    // the web: two families of white bars, their shade on the glass behind, an oval window left open near the top
          for (int k = 0; k < 2; k++) { float s = k == 0 ? 1.0 : -1.0, t = vU.x + s * vU.y; vec2 d = abs(fract(vec2(t, t + 0.10 * s + 0.05)) - 0.5); lx = max(lx, clamp((d.x - 0.5 + 0.10) / w + 0.5, 0.0, 1.0)); sh = max(sh, clamp((d.y - 0.5 + 0.10) / w + 0.5, 0.0, 1.0)); }
          lx = mix(lx, 0.38, smoothstep(0.5, 1.1, w)); sh = mix(sh, 0.3, smoothstep(0.3, 0.8, w)); vec2 el = vec2(vF.x / 7.6, (vF.y - 172.0) / 13.5); float ed = (length(el) - 1.0) * 7.6, ea = fwidth(ed) + 1e-4, inside = clamp(0.5 - ed / ea, 0.0, 1.0), rim = clamp((0.75 - abs(ed)) / ea + 0.5, 0.0, 1.0);
          float fl = fwidth(vU.y * 2.0) + 1e-4, band = clamp((abs(fract(vU.y * 2.0) - 0.5) - 0.5 + 0.055) / fl + 0.5, 0.0, 1.0); lx = max(mix(lx, 0.0, inside), rim); band = mix(band, 0.11, smoothstep(0.4, 1.0, fl)); id = inside > 0.5 ? floor(vF.xy / vec2(3.4, 4.1)) : floor(vec2(vU.x + vU.y, vU.x - vU.y)) + floor(vU.y * 2.0) * vec2(0.37, 1.13); lmOn = step(1.0 - 0.62 * uLit, lmH(id)) * (0.55 + 0.45 * lmH(id + 7.0));
          lmWin = (1.0 - lx) * (1.0 - 0.85 * band); lmSill = 0.0; vec3 gl = vec3(0.075, 0.115, 0.165) * (0.9 + 0.25 * lmH(id + 3.0)) * (1.0 - 0.55 * sh * (1.0 - inside)) * mix(1.0, 0.5, uLit); diffuseColor.rgb = mix(mix(gl, vec3(0.62, 0.66, 0.70), band), diffuseColor.rgb, lx); lmWin *= 0.45; } else
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.96 + 0.07 * lmH(id + 11.0)), vK.x > 0.5 ? g : diffuseColor.rgb * 0.52, lmWin); if (vK.x < 1.5) { vec3 wall = vColor.rgb; diffuseColor.rgb = mix(diffuseColor.rgb, wall * vec3(0.60, 0.63, 0.69), dark); diffuseColor.rgb = mix(diffuseColor.rgb, wall * vec3(0.50, 0.53, 0.60), side); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.33, 0.37), frame); diffuseColor.rgb *= 1.0 - 0.28 * joint; lmWin *= 1.0 - max(side, frame); } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, lmWin * min(vK.x, 1.0));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.78, 0.47) * (lmWin * min(vK.x, 1.0) * lmOn * uLit * 0.9) + vColor.rgb * uGlow * vK.y;')
      .replace('#include <opaque_fragment>', `{ vec3 v = normalize(vLw - cameraPosition), n = normalize(vLn); if (dot(n, v) > 0.0) n = -n; vec3 r = reflect(v, n); r.y = abs(r.y); float lw = lmWin * min(vK.x, 1.0) * (1.0 - lmSill) * (0.07 + 0.55 * pow(1.0 - abs(dot(n, v)), 3.0)) * (1.0 - 0.7 * lmOn * uLit); if (lw > 0.003) outgoingLight = mix(outgoingLight, skyCol(normalize(r), 0.0), lw);
        float far = distance(vLw, cameraPosition); outgoingLight = mix(outgoingLight, mix(skHor, skHor * vec3(0.66, 0.84, 1.06), smoothstep(0.0, 46.0, vLw.y)), uAir * smoothstep(60.0, 420.0, far) * (1.0 - 0.45 * smoothstep(4.0, 60.0, vLw.y))); }
        #include <opaque_fragment>`); };
  return m; });
const kept = (name, lit, air, glow, build) => once(`lm${name}${tag(lit)},${air}`, () => { const k = new Block(); build(k); return k.mesh(name, lit, glow, air); }).clone();

// ---------------------------------------------------------------- the one with the clock. A brown shaft with a taller bay on each side of it; above 150 m it steps in,
// ribbed all the way, and every step ends in a row of fins of unlike height
export const docomo = ({ lit = 0, air = 0.8 } = {}) => kept('the tower with the clock', lit, air, live(lit) ? { get value() { return 0.12 + 0.8 * lit.value; } } : 0.12 + 0.8 * lit, (k) => {
  const A = 0xb59a80, B = 0xc4aa8e, C = 0xd2ba9f, D = 0x8d7763;
  k.box(0, 0, 54, 54, 0, 9, D, GRID); k.box(0, 0, 38, 38, 0, 150, A, SMALL);
  for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2);
    k.box(-10.5, 19.2, 9, 3.4, 0, 158, A, RIBS); k.box(10.5, 19.2, 9, 3.4, 0, 158, A, RIBS); k.box(0, 18.2, 12, 3, 0, 150, B, [[3.0, 4.2, 0.72, 0.82, 1], STONE, STONE, STONE]);                   // the lift shaft of glass between two ribs
    k.box(-17.6, 17.6, 5.2, 5.2, 0, 153, A, RIBS); for (let j = 0; j < 9; j++) k.box(-15.5 + j * 3.9, 19.0, 0.9, 1.2, 146, 8 + (j * 7 % 5) * 1.3, B); }
  k.at(0, 0); const step = (w, y, h, c, n, up) => { k.box(0, 0, w, w, y, h, c, RIBS); for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2); k.box(0, w / 2 + 0.5, w * 0.62, 1.6, y - 1, h + up, c, RIBS); for (let j = 0; j < n; j++) { const x = (j / (n - 1) - 0.5) * w; k.box(x, w / 2 + 0.2, 0.8, 1.3, y, h + 0.6 + up * (1 - abs(x) / w * 1.5) + (j * 5 % 3) * 0.6, C); } } k.at(0, 0); };
  step(32, 150, 40, B, 9, 5); step(26, 190, 14, C, 8, 4); step(20, 204, 14, C, 7, 4); step(12, 218, 13, C, 5, 3); step(7.6, 231, 9, C, 4, 1);
  // aerials: round dishes on the steps
  for (const [x, y, z] of [[13, 195, 13], [-13, 195, 13], [10, 209, 10], [-10, 209, -10], [6, 223, 7], [-6, 222, 7], [13, 194, -13]]) { const p = []; for (let i = 0; i < 10; i++) p.push([x + 1.9 * cos(i * PI / 5), y + 1.9 * sin(i * PI / 5), z + 1.2]); for (let i = 0; i < 10; i += 2) k.quad([[x, y, z + 0.7], p[i], p[(i + 1) % 10], p[(i + 2) % 10]], 0xf0efec); }
  // the spire: a lattice mast, red and white by turns
  for (let i = 0; i < 8; i++) { const y = 240 + i * 4, r = 1.5 - i * 0.14, c = i % 2 ? 0xf3f1ee : 0xd8392e; for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { k.bar([a * r, y, b * r], [a * (r - 0.14), y + 4, b * (r - 0.14)], 0.26, c); k.bar([a * r, y, b * r], [-b * r, y + 4, a * r], 0.14, c); } }
  // the clock, 15 m across: no dial, only twelve strokes and two hands on the ribs
  const Z = 17.4, Y = 166; for (let i = 0; i < 12; i++) { const a = i * PI / 6, l = i % 3 ? 5.9 : 5.2; k.bar([sin(a) * l, Y + cos(a) * l, Z], [sin(a) * 7.6, Y + cos(a) * 7.6, Z], i % 3 ? 0.5 : 0.8, 0xfffaf0); }
  k.bar([0, Y, Z + 0.4], [-3.0, Y + 2.7, Z + 0.4], 0.75, 0xfffaf0); k.bar([0, Y, Z + 0.4], [4.6, Y + 4.4, Z + 0.4], 0.55, 0xfffaf0);
});

// ---------------------------------------------------------------- the city hall: a body of 127 m between two towers; from half way up each of them is a square turned on its corner,
// open at the top, and in the opening a white drum with dishes
export const tocho = ({ lit = 0, air = 0.8 } = {}) => kept('the city hall', lit, air, 0, (k) => {
  const S = 0xdcdbd7, T = 0xe9e8e4, M = 0xc4c4c1, X = 35; k.box(0, 4, 112, 42, 0, 8, M, GRID);
  k.box(0, 0, 40, 26, 0, 127, S, [SLOT, STONE, SLOT, STONE], M); for (let y = 24; y < 128; y += 12.6) k.box(0, 13.2, 40, 1.4, y - 0.9, 1.9, T); k.box(0, 13.6, 26, 1.6, 8, 18, T, TWIN);
  for (const e of [-1, 1]) { const x = e * X; k.box(x, 0, 31, 31, 0, 152, S, TWIN, M);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.box(x + a * 14.6, b * 14.6, 8.6, 8.6, 0, 172, T, TWIN, M); k.box(x + a * 12.4, b * 12.4, 7, 7, 172, 8, T, TWIN, M); k.box(x + a * 7.2, b * 16.2, 3.6, 3.4, 0, 160, T, TWIN, M); k.box(x + a * 16.2, b * 7.2, 3.4, 3.6, 0, 160, T, TWIN, M); }                                             // piers at the corners and along the sides, each ending at its own height
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { k.box(x + a * 15, b * 15, a ? 7 : 9.4, b ? 7 : 9.4, 0, 190, T, TWIN, M); k.box(x + a * 14.6, b * 14.6, a ? 5 : 6.2, b ? 5 : 6.2, 190, 10, T, TWIN, M); }                       // the pier before each corner of the head
    k.at(x, 0, PI / 4); k.box(0, 0, 30.5, 30.5, 152, 54, S, TWIN, M); const drum = Array.from({ length: 24 }, (_, i) => [12.4 * sin((i - 12) * PI / 12), 12.4 * cos((i - 12) * PI / 12)]); k.wall(drum, 206, 228, 0xf7f7f5, [1.2, 300, 0.12, 1, 0], { close: true, top: 0xe4e4e2 });
    for (let i = 0; i < 4; i++) { k.at(x, 0, PI / 4 + i * PI / 2); k.box(-13.2, 13.2, 4, 4, 206, 37, T, TWIN); for (const s of [-1, 1]) { k.box(s * 9.9, 13.9, 2.6, 2.4, 206, 26, T, TWIN); k.quad([[s * 8.6, 232, 15], [s * 11.2, 232, 15], [s * 11.2, 238, 15], [s * 5.4, 238, 15]], T); }                     // the frame of the head: a post at each corner, a beam on top, the opening rounded at its shoulders
      k.box(0, 14.1, 23, 2.2, 238, 5, T, TWIN, M); for (const [a, y, q] of [[-0.42, 218, 2.2], [0.30, 221.5, 2.4], [0.0, 213, 1.9]]) for (let j = 0; j < 8; j += 2) { const o = (n) => { const w = a + q / 12.6 * cos(n * PI / 4); return [12.6 * sin(w), y + q * sin(n * PI / 4), 12.6 * cos(w)]; }; k.quad([[12.6 * sin(a), y, 12.7 * cos(a)], o(j), o(j + 1), o(j + 2)], 0x2b2f35); } } k.at(0, 0); }                  // dishes
});

// ---------------------------------------------------------------- Tokyo Tower: four legs that lean together, bands of orange and white above the lower deck
// (gold: seen near by night, in its winter lamps: they stand in the legs and shine up, so every bar burns orange, the thick ones nearly yellow, and the paint is not to be told any more)
export const tokyoTower = ({ lit = 0, air = 0.8, gold = false } = {}) => kept('Tokyo Tower' + (gold ? ' in gold' : ''), lit, air, live(lit) ? { get value() { return 0.10 + 0.75 * lit.value; } } : 0.10 + 0.75 * lit, (k) => {
  if (gold) { const bar = k.bar.bind(k), box = k.box.bind(k); k.bar = (a, b, r, col) => bar(a, b, r, r > 0.5 ? 0xff9a30 : r > 0.36 ? 0xff7a1c : 0xf05a12); k.box = (x, z, w, d, y, h, col, f, top) => y > 30 && y < 143 || w === 6 ? box(x, z, w, d, y, h, 0x7a3410, f, top) : box(x, z, w, d, y, h, y > 100 ? 0xc87838 : 0x8a6a50, f, top); }
  const O = 0xe8482a, W = 0xf6f2ec, R = [[0, 42], [20, 34], [45, 26], [75, 18.6], [105, 13.4], [145, 9.2], [200, 6.0], [250, 3.6]], half = (y) => { for (let i = 1; i < R.length; i++) if (y <= R[i][0]) { const [a, b] = [R[i - 1], R[i]], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 3; };
  const Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]], paint = (y) => y < 145 ? O : [O, W, O, W, O, W][min(5, Math.floor((y - 158) / 16))] || O;
  // the legs: each a lattice of its own as far as the arch
  const leg = (y) => 7.5 - y * 0.045; for (let y = 0; y < 45; y += 7.5) for (const [a, b] of Q) { const h0 = half(y), h1 = half(y + 7.5), l0 = leg(y), l1 = leg(y + 7.5), C = (h, l) => [[h, h], [h - l, h], [h - l, h - l], [h, h - l]], A = C(h0, l0), B = C(h1, l1); for (let i = 0; i < 4; i++) { const p = A[i], q = B[i], n = B[(i + 1) % 4], m = A[(i + 1) % 4]; k.bar([a * p[0], y, b * p[1]], [a * q[0], y + 7.5, b * q[1]], 0.62, O); k.bar([a * p[0], y, b * p[1]], [a * n[0], y + 7.5, b * n[1]], 0.30, O); k.bar([a * p[0], y, b * p[1]], [a * m[0], y, b * m[1]], 0.26, O); } }
  for (let i = 0; i < 4; i++) { k.at(0, 0, i * PI / 2); const N = 12, arch = (t) => { const x = (t * 2 - 1) * 24, y = 45 - 20 * (x / 24) ** 2 + 0; return [x, y, half(y) - 0.4]; }; for (let j = 0; j < N; j++) k.bar(arch(j / N), arch((j + 1) / N), 0.55, O); } k.at(0, 0);
  let y = 45; while (y < 250) { const h = max(6.2, half(y) * 0.62), y1 = min(250, y + h), a = half(y), b = half(y1), c = paint((y + y1) / 2), t = y < 145 ? 0.62 : 0.42; for (let i = 0; i < 4; i++) { const [p, q] = [Q[i], Q[(i + 1) % 4]]; k.bar([p[0] * a, y, p[1] * a], [p[0] * b, y1, p[1] * b], t, c); k.bar([p[0] * a, y, p[1] * a], [q[0] * a, y, q[1] * a], t * 0.6, c); const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (a > 7) { k.bar([p[0] * a, y, p[1] * a], [m[0] * b, y1, m[1] * b], t * 0.5, c); k.bar([q[0] * a, y, q[1] * a], [m[0] * b, y1, m[1] * b], t * 0.5, c); } else { k.bar([p[0] * a, y, p[1] * a], [q[0] * b, y1, q[1] * b], t * 0.5, c); k.bar([q[0] * a, y, q[1] * a], [p[0] * b, y1, p[1] * b], t * 0.5, c); } } y = y1; }
  // the lift in the middle, the two decks, the house under it
  k.box(0, 0, 6, 6, 0, 145, 0xd9d2c8, GRID); k.box(0, 0, 25, 25, 143, 2.4, 0xd8d6d2); k.box(0, 0, 27.5, 27.5, 145.4, 4.4, W, [2.2, 4.4, 0.9, 0.62, 1]); k.box(0, 0, 25.5, 25.5, 149.8, 4.6, W, [2.2, 4.6, 0.9, 0.62, 1]); k.box(0, 0, 22, 22, 154.4, 3, 0xe9e7e3);
  const ring = (r) => Array.from({ length: 16 }, (_, i) => [r * sin((i - 8) * PI / 8), r * cos((i - 8) * PI / 8)]); k.wall(ring(5), 222, 226, W, STONE, { close: true, top: W }); k.wall(ring(6.6), 247, 251.6, W, [1.4, 4.6, 0.9, 0.55, 1], { close: true, top: W }); k.wall(ring(6.0), 251.6, 255, O, STONE, { close: true, top: O }); k.box(0, 0, 62, 44, 0, 21, 0xe3dfd8, [4, 4.2, 0.7, 0.5, 1], 0xc9c6c0);
  // the mast
  for (let i = 0; i < 10; i++) { const a = 255 + i * 7.8, r = i < 5 ? 2.0 - i * 0.16 : 0.75 - (i - 5) * 0.1, c = [O, O, W, W, O, O, O, W, O, O][i]; if (i < 5) for (const p of Q) { k.bar([p[0] * r, a, p[1] * r], [p[0] * (r - 0.16), a + 7.8, p[1] * (r - 0.16)], 0.3, c); k.bar([p[0] * r, a, p[1] * r], [-p[1] * r, a + 7.8, p[0] * r], 0.18, c); } else k.bar([0, a, 0], [0, a + 7.8, 0], max(0.3, r), c); }
});

// ---------------------------------------------------------------- the tower on the hill of Roppongi: a rounded core of glass, four curved shells laid round it like armour, their shoulders cut slantwise
export const moriTower = ({ lit = 0, air = 0.8 } = {}) => kept('the tower of Roppongi', lit, air, 0, (k) => {
  const arc = (r, a0, a1, n, e = 3.2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, s = sin(a), c = cos(a), q = r / Math.pow(Math.pow(abs(s), e) + Math.pow(abs(c), e), 1 / e); return [q * s, q * c]; });
  k.wall(arc(35, -PI, PI, 48).slice(0, 48), 0, 230, 0x9fb4c2, GLASS, { close: true, top: 0xaab4ba }); k.wall(arc(31, -PI, PI, 32).slice(0, 32), 230, 236, 0xc6ced2, RIBS, { close: true, top: 0x9aa2a6 });
  for (let i = 0; i < 4; i++) { k.at(0, 0, PI / 4 + i * PI / 2); const half = 0.56, P = arc(39, -half + PI / 4, half + PI / 4, 14).map(([x, z]) => { const a = -PI / 4; return [x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)]; }), m = P[14][0], top = (x) => 236 - 26 * Math.pow(abs(x) / abs(m), 2.2); k.wall(P, 8, top, 0xd4d9db, LONG); for (const j of [0, 14]) { const [x, z] = P[j], l = 5; k.quad(j ? [[x, 8, z], [x * 0.9, 8, z - l], [x * 0.9, top(x), z - l], [x, top(x), z]] : [[x * 0.9, 8, z - l], [x, 8, z], [x, top(x), z], [x * 0.9, top(x), z - l]], 0xb7bfc3); } }
  k.at(0, 0); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.bar([28 * sin(a), 236, 28 * cos(a)], [36 * sin(a), 241, 36 * cos(a)], 0.6, 0xc9cfd2); } k.box(0, 0, 96, 84, 0, 12, 0xc9c0b2, GRID);
});

// ---------------------------------------------------------------- two more of the west side
export const mitsui = ({ lit = 0, air = 0.8 } = {}) => kept('the black tower', lit, air, 0, (k) => { const D = 0x2c343c, S = 0x8b959c; k.box(0, 0, 62, 40, 0, 212, D, [GLASS, STONE, GLASS, STONE], 0x4a5258); for (const e of [-1, 1]) { k.box(e * 32.5, 0, 3.4, 44, 0, 222, S, STONE); for (let i = 0; i < 6; i++) { const y = 14 + i * 33; for (const f of [-1, 1]) k.bar([e * 34.5, y, -f * 20], [e * 34.5, y + 33, f * 20], 1.0, 0xc3cacd); k.bar([e * 34.4, y, -20], [e * 34.4, y, 20], 0.7, 0xc3cacd); } } for (const z of [-20.4, 20.4]) for (const y of [70, 140, 206]) k.box(0, z, 62, 0.8, y, 6, 0x6d767c, RIBS); });
// The one that people say looks like a PS5: two white shells whose feet swing out, a dark body between them, and at each narrow end a white shaft with a black slot down its middle
export const sompo = ({ lit = 0, air = 0.8 } = {}) => kept('the tower with the skirt', lit, air, 0, (k) => {
  const W = 0xf1efea, D = 0x3b2f2b, B = 0x352a27, L = 26, H = 186, out = (y) => 12.8 + (y < 96 ? 11.5 * Math.pow(1 - y / 96, 2.1) : 0), Y = [0, 6, 13, 21, 30, 40, 52, 66, 92, H], n = 17;
  for (const e of [0, PI]) { k.at(0, 0, e);
    for (let i = 0; i < Y.length - 1; i++) { const a = Y[i], b = Y[i + 1], oa = out(a), ob = out(b); k.quad([[-L, a, oa], [L, a, oa], [L, b, ob], [-L, b, ob]], W, [L * 2 / n, 4.2, 0.70, 0.60, 1]);                  // the shell with its windows, and the ribs between them
      for (let j = 0; j <= n; j++) { const x = (j / n - 0.5) * 2 * L, r = 0.48, q = j === 0 || j === n ? 1.0 : r, t = 1.1; k.quad([[x - q, a, oa + t], [x + q, a, oa + t], [x + q, b, ob + t], [x - q, b, ob + t]], W); for (const s of [-1, 1]) k.quad([[x + s * q, a, oa], [x + s * q, a, oa + t], [x + s * q, b, ob + t], [x + s * q, b, ob]], W); }
      for (const s of [-1, 1]) { k.quad([[s * L, a, 0], [s * L, a, oa - 0.2], [s * L, b, ob - 0.2], [s * L, b, 0]], B); k.quad([[s * (L + 0.9), a, oa - 1.6], [s * (L + 0.9), a, oa + 1.1], [s * (L + 0.9), b, ob + 1.1], [s * (L + 0.9), b, ob - 1.6]], W); k.quad([[s * L, a, oa - 1.6], [s * (L + 0.9), a, oa - 1.6], [s * (L + 0.9), b, ob - 1.6], [s * L, b, ob - 1.6]], W); } }                // the dark end between the shells, and the white edge of each
    k.box(0, 12.3, 2 * L + 2, 2.8, H, 5, W, [L * 2 / n, 5, 0.5, 0.35, 1]); }
  k.at(0, 0); k.box(0, 0, 2 * L, 24, H, 4, D, STONE, 0x8a8580); k.box(0, 0, 34, 14, H + 4, 5, 0xc9c4bc, RIBS);
  for (const e of [-1, 1]) { const x = e * (L + 4.5); for (const s of [-1, 1]) k.box(x, s * 6.0, 9, 6.6, 0, 195, W, [9, 8.4, 0.985, 0.985, 0], 0xd9d6cf); k.box(x - e * 0.8, 0, 7.6, 5, 0, 196, D, [5, 4.2, 0.9, 0.42, 1]); for (let y = 8; y < 194; y += 4.2) k.box(x + e * 3.2, 0, 1.2, 4.4, y, 0.5, 0x7a6a62); k.box(x, 0, 9, 18.6, 195, 5.4, W); }          // (the cap stands on the shafts, not round them: two walls in one plane shimmer)
  k.box(0, 0, 74, 54, 0, 2.5, 0xb4afa6);
});

// ---------------------------------------------------------------- the cocoon: three bent shells, each wrapped in a white web, leaning together to a point; between them, from the foot nearly to the top, a slot of blue
// glass that opens and closes like a leaf. Widest a little above half way, drawn in at the foot; an oval window high up in each shell; the round hall beside it. A shell looks toward +z
// Does the cocoon stand in the streets? One switch for every place: Jerry has not judged it yet. false takes it out everywhere
export const COCOON = true;
export const cocoon = ({ lit = 0, air = 0.8, web = true } = {}) => kept('the cocoon', lit, air, 0, (k) => {
  const S = [[0, 22.5], [0.12, 24.4], [0.3, 26.6], [0.48, 27.4], [0.64, 26.4], [0.78, 24.0], [0.89, 20.9], [0.96, 17.8], [1, 15.4]], spline = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [x0, y0] = P[i], [x1, y1] = P[i + 1], m = (j) => { const a = P[max(0, j - 1)], b = P[min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, h = x1 - x0, q = (t - x0) / h, q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * y0 + (q3 - 2 * q2 + q) * h * m(i) + (3 * q2 - 2 * q3) * y1 + (q3 - q2) * h * m(i + 1); };
  const TH = PI / 3, smooth = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, R = (t) => spline(S, t), flat = (t) => 0.10 + 0.24 * smooth((t - 0.40) / 0.6), rad = (t, f) => R(t) * (1 + flat(t) * 0.36 - flat(t) * (1 - (f / TH) ** 2)), slot = (t) => 7.8 * Math.pow(smooth((0.87 - t) / 0.42), 0.8) * (0.80 + 0.20 * smooth(t / 0.35)), half = (t) => TH - slot(t) / rad(t, TH), top = (f) => 201.5 + 2.5 * (f / TH) ** 2;
  const at = (t, f, o = 0) => { const r = rad(t, f) + o; return [r * sin(f), t * top(f), r * cos(f)]; }, nrm = (t, f) => { const e = 1e-3, a = at(t, f + e), b = at(t, f - e), c = at(min(1, t + e), f), d = at(max(0, t - e), f), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = -hypot(...n); return n.map(q => -q / l); };
  const NU = 14, NV = 30, COLS = 10, ROWS = 26;
  for (let i = 0; i < 3; i++) { k.at(0, 0, i * 2 * TH);
    k.skin(NU, NV, (a, b) => { const t = b / NV, h = half(t), f = (a / NU * 2 - 1) * h, p = at(t, f); return { p, n: nrm(t, f), u: [f / TH * COLS / 2, t * ROWS], f: [f * rad(t, f), p[1], 0, 0] }; }, 0xffffff, 2);
    for (const s of [-1, 1]) for (let b = 0; b < NV; b++) { const t0 = b / NV, t1 = (b + 1) / NV, f0 = s * half(t0), f1 = s * half(t1), g0 = f0 - s * 0.9 / rad(t0, f0), g1 = f1 - s * 0.9 / rad(t1, f1), P = [at(t0, g0, 0.35), at(t0, f0, 0.35), at(t1, f1, 0.35), at(t1, g1, 0.35)]; k.quad(s > 0 ? P : [P[1], P[0], P[3], P[2]], 0xf4f6f7); k.quad([at(t0, f0, 0.35), at(t0, f0, -4), at(t1, f1, -4), at(t1, f1, 0.35)], 0xdfe4e7); }          // the edge of the shell and its depth
    for (let a = 0; a < NU; a++) { const f = (j) => (j / NU * 2 - 1) * half(1); k.quad([at(0.988, f(a), 0.3), at(0.988, f(a + 1), 0.3), at(1, f(a + 1), 0.3), at(1, f(a), 0.3)], 0xf4f6f7); k.quad([at(1, f(a), 0.3), at(1, f(a + 1), 0.3), at(1, f(a + 1), -1), at(1, f(a), -1)], 0xe6eaec); k.quad([at(0.965, f(a), -0.6), at(0.965, f(a + 1), -0.6), [0, 190, 0], [0, 190, 0]], 0x6a7076); }
    // the slot: glass by three storeys at a time, a white lip at each hall's floor
    k.at(0, 0, i * 2 * TH + TH); const g = (t, s) => { const r = rad(t, TH) - 1.9, w = slot(t) * 0.99; return [s * w, t * top(TH), r - w * w * 0.012]; }; let y = 0; const N = 17; for (let b = 0; b < N; b++) { const t0 = b * 0.87 / N, t1 = (b + 1) * 0.87 / N; for (const [p, q] of [[-1, 0], [0, 1]]) { const c = (t) => { const o = g(t, 0); o[2] += 1.6 * slot(t) / 7.8; return o; }, m = (t, s) => s ? g(t, s) : c(t); k.quad([m(t0, p), m(t0, q), m(t1, q), m(t1, p)], 0x8fb6c6, [2.2, 4.1, 0.94, 0.9, 0.95]); const l0 = m(t1 - 0.0025, p), l1 = m(t1 - 0.0025, q), u0 = m(t1, p), u1 = m(t1, q); for (const o of [l0, l1, u0, u1]) o[2] += 0.35; k.quad([l0, l1, u1, u0], 0xeef2f3); } } }
  // the round hall: white scales, dark ones growing toward the ground
  k.at(38, 24); const E = (a, b) => [21 * cos(b) * sin(a), 17 * sin(b) + 2, 21 * cos(b) * cos(a)], A = 24, V = 8; for (let j = 0; j < V; j++) for (let a = 0; a < A; a++) { const s = 2 * PI / A, b0 = j * PI / 2 / V, b1 = (j + 1) * PI / 2 / V, o = (j % 2) * s / 2, p = E(a * s + o, b0), q = E((a + 1) * s + o, b0), u = E((a + 0.5) * s + o, b1), v = E((a + 1.5) * s + o, b1); k.quad([p, q, u, u], j * 7 + (a * 5 + j * 3) % 11 < 25 ? 0x23282d : 0xf0f1f1); k.quad([q, v, u, u], 0xf4f5f5); }
  k.at(0, 0); k.box(0, 0, 50, 50, 0, 3, 0xb9bcbd, GRID);
});

// ---------------------------------------------------------------- the one at the end of the western road: three square shafts side by side, each lower than the last and a step further back. Pale granite at the corners,
// bands of glass between; near the top all is glass, ends in a gable on every side, and over that a pyramid of glass, in which the lamps of a bar burn by night. (Measures from the survey)
export const parkTower = ({ lit = 0, air = 0.8 } = {}) => kept('the tower with three roofs', lit, air, live(lit) ? { get value() { return min(0.62, lit.value); } } : min(0.62, lit), (k) => {
  const S = 0xb4b9bd, T = 0xc6cbce, G = 0x7f97a6, R = 0xffdca8, PIER = [3.4, 4.2, 0.40, 0.42, 1], w = 34, e = 7.4, m = w - 2 * e;
  for (const [x, z, H, mast] of [[-39, 10, 217, 1], [0, 0, 196, 0], [39, -9, 174, 0]]) {
    k.box(x, z, w - 5, w - 5, 0, H - 2, 0x8d979f, STONE); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * (w - e) / 2, z + b * (w - e) / 2, e, e, 0, H, S, PIER, T);
    for (let i = 0; i < 4; i++) { k.at(x, z, i * PI / 2); const h = w / 2 - 1.1, y = H - 50, q = (y0, y1, f, d = 0) => k.quad([[-m / 2, y0, h + d], [m / 2, y0, h + d], [m / 2, y1, h + d], [-m / 2, y1, h + d]], f === GLASS ? G : T, [m / round(m / f[0]), ...f.slice(1)]);
      q(0, y, [m, 4.2, 0.985, 0.54, 1]); q(y, H - 6, GLASS, 0.5); k.quad([[-m / 2, H - 6, h + 0.5], [m / 2, H - 6, h + 0.5], [0, H + 4, h + 0.5], [0, H + 4, h + 0.5]], G, GLASS); k.bar([-m / 2, H - 6, h + 0.7], [0, H + 4, h + 0.7], 0.45, T, 0); k.bar([m / 2, H - 6, h + 0.7], [0, H + 4, h + 0.7], 0.45, T, 0);
      // the roof: four panes that lean together, a bar on every edge and two across
      const b = 12.5, t = H + 17; k.quad([[-b, H, b], [b, H, b], [0, t, 0], [0, t, 0]], R, STONE, 0, 0.55); k.bar([-b, H, b], [0, t, 0], 0.5, T, 0); for (const g of [0.36, 0.68]) k.bar([-b * (1 - g), H + (t - H) * g, b * (1 - g) + 0.2], [b * (1 - g), H + (t - H) * g, b * (1 - g) + 0.2], 0.28, T, 0); }
    k.at(0, 0); if (mast) for (const [a, l] of [[-1.6, 20], [2.2, 14]]) k.bar([x + a, H + 14, z], [x + a, H + 14 + l, z], 0.5, 0xe6e8ea, 0); }
  // between the shafts a dark bay of glass, lower than either; the long house at their feet
  for (const [x, z, H] of [[-19.5, 5, 188], [19.5, -4.5, 168]]) k.box(x, z, 7, 22, 0, H, 0x5d6a74, [7, 4.2, 0.96, 0.6, 1]); k.box(0, 20, 128, 34, 0, 26, 0xa9a9a4, GRID);
});
