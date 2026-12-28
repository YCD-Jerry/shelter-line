// Old painted wood, iron and stone for things one stands right in front of: a gate, a railing, a hall's posts.
// The paint has a thickness. It has come off in flakes that follow the grain and the net of cracks in it, paler round the edge of
// every gap; under it is wood that has gone grey-white, with its figure and its long splits; where a beam was cut one sees the rings.
// Everything is asked of one drawn sheet (1.2 m, repeating, laid along the grain in metres), so a flake has a sharp edge however near
// the camera comes, and from far away the colour is what is left of the paint, not all or none of it.
//
//   const k = new Old(seed);                 parts of one mesh; every part says its colour (that is the paint), its kind and how much has gone
//   k.beam({...}); k.turn({...}); k.mesh('gate')
// kinds: PAINTED  END (a cut end: rings)  IRON  STONE
import * as THREE from 'three';
import { rngOf } from 'models/core.js';

export const PAINTED = 0, END = 1, IRON = 2, STONE = 3;
const { PI, min, max, abs, hypot, floor, sin, cos, pow } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sst = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const TILE = 1.2;
const POOL = {}, once = (k, f) => POOL[k] || (POOL[k] = f());

// R: the order in which the flakes go (every value as often as every other, so "0.3 gone" is three tenths)   G: the net of cracks in the paint (0 on a crack)
// B: the figure of the wood   A: its splits (0 in a split)              across the grain: x, along it: y
const oldTex = () => once('tex', () => {
  const W = 512, r = rngOf(4117), T = new Float32Array(8192), d = new Uint8Array(W * W * 4), F = new Float32Array(W * W); for (let i = 0; i < 8192; i++) T[i] = r();
  const vn = (u, v, px, py, k) => { u *= px; v *= py; const i = floor(u), j = floor(v); let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
    const q = (a, b) => T[(((a % px) + px) % px + (((b % py) + py) % py) * 131 + k * 577) & 8191], a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), e = q(i + 1, j + 1); return a + (b - a) * f + (c - a) * h + (a - b - c + e) * f * h; };
  const PX = 24, PY = 7;
  // the splits: long, nearly straight, running out to nothing at both ends, a few wide ones and many hairs
  const S = new Float32Array(W * W); for (let c = 0; c < 150; c++) { const big = c < 16, x0 = r() * W, y0 = r() * W, len = (big ? 0.22 + r() * 0.5 : 0.05 + r() * 0.24) * W, w = big ? 1.5 + r() * 1.6 : 0.55 + r() * 0.5, sway = (big ? 5 : 3) * (r() - 0.5), ph = r() * 9, tilt = (r() - 0.5) * 0.03;
    for (let i = 0; i < len; i++) { const t = i / len, x = x0 + tilt * i + sway * sin(t * 3 + ph) + 0.7 * sin(i * 0.21 + ph), h = w * pow(sin(PI * t), 0.6), y = floor(y0 + i) % W; for (let q = floor(x - h - 1); q <= x + h + 1; q++) { const o = y * W + ((q % W) + W) % W; S[o] = max(S[o], cl(h + 0.5 - abs(q - x)) * (big ? 1 : 0.75)); } } }
  for (let y = 0, o = 0; y < W; y++) for (let x = 0; x < W; x++, o++) { const u = x / W, v = y / W;
    // the paint has cracked into pieces longer than wide; a piece goes as one, sooner where its neighbours went
    const wu = (u + 0.020 * (vn(u, v, 9, 5, 1) - 0.5) + 0.010 * (vn(u, v, 40, 22, 2) - 0.5)) * PX, wv = (v + 0.05 * (vn(u, v, 11, 5, 3) - 0.5) + 0.022 * (vn(u, v, 46, 26, 4) - 0.5)) * PY, i = floor(wu), j = floor(wv); let d1 = 9, d2 = 9, cu = 0, cv = 0, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = ((i + a) % PX + PX) % PX, cj = ((j + b) % PY + PY) % PY, h = (ci * 7 + cj * 151) & 4095, qx = i + a + 0.5 + (T[h] - 0.5) * 0.9, qy = j + b + 0.5 + (T[h + 4096] - 0.5) * 0.9, D = max(abs(qx - wu), abs(qy - wv)) * 0.55 + hypot(qx - wu, qy - wv) * 0.5; if (D < d1) { d2 = d1; d1 = D; cu = qx / PX; cv = qy / PY; id = h; } else if (D < d2) d2 = D; }
    const warp = 0.030 * (vn(u, v, 4, 2, 9) - 0.5) + 0.006 * (vn(u, v, 22, 5, 10) - 0.5), g = u + warp, ring = (g * 26) % 1, line = sst(0, 0.55, ring < 0 ? ring + 1 : ring) * (1 - sst(0.82, 1, ring < 0 ? ring + 1 : ring)), fibre = vn(g, v, 170, 5, 11) * 0.6 + vn(g, v, 96, 3, 12) * 0.4;
    // (and it lets go along the fibres: the edges of a gap are frayed lengthwise)
    F[o] = 0.40 * vn(u, v, 3, 2, 5) + 0.30 * vn(cu, cv, 7, 3, 6) + 0.20 * vn(u, v, 11, 4, 18) + 0.13 * T[(id * 5 + 11) & 8191] + 0.30 * (vn(g, v, 44, 7, 7) - 0.5) + 0.16 * (vn(g, v, 130, 17, 8) - 0.5) + 0.07 * (vn(u, v, 150, 110, 19) - 0.5) - 0.07 * sst(0.12, 0, d2 - d1);
    d[o * 4 + 1] = 255 * sst(0.0, 0.07, d2 - d1);
    d[o * 4 + 2] = 255 * cl(0.5 + 0.34 * (line - 0.5) + 0.62 * (fibre - 0.5) + 0.25 * (vn(u, v, 6, 2, 13) - 0.5));
    d[o * 4 + 3] = 255 * (1 - S[o]); }
  const L = Float32Array.from(F).sort(); for (let o = 0; o < F.length; o++) { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m] < F[o]) a = m + 1; else b = m; } d[o * 4] = 255 * a / L.length; }
  const t = new THREE.DataTexture(d, W, W, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });

// one material for everything here: aW = metres along the grain, metres across it, how much of the paint has gone (0..1), the kind
// glow: how much of its own colour the paint gives off, for a gate that must stay red in deep night
export const oldMat = (glow = 0) => once('mat' + glow, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.customProgramCacheKey = () => 'old painted wood' + glow;
  m.onBeforeCompile = (sh) => { sh.uniforms.uOld = { value: oldTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vW = aW;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vW; uniform sampler2D uOld;
      float oGone, oSoft, oKind, oPaint = 0.55;
      // x: how much paint is here, y: how high the surface stands (metres), z: how far from the edge of the paint
      vec3 oSkin(vec2 p) { vec4 a = texture2D(uOld, p.yx / ${TILE.toFixed(2)}), b = texture2D(uOld, p.yx / ${(TILE / 4).toFixed(2)} + 0.37); float h = a.r * 0.80 + b.r * 0.20 - oGone, k = smoothstep(-oSoft, oSoft, h);
        float wood = 0.0012 * (a.b - 0.5) + 0.0007 * (b.b - 0.5) - 0.0050 * (1.0 - a.a) - 0.0014 * (1.0 - b.a), skin = 0.0011 + 0.0006 * smoothstep(0.07, 0.0, h) - 0.0004 * (1.0 - a.g) + 0.55 * wood; return vec3(k, mix(wood, skin, k), h); }
      float oH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float oN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oH(i), oH(i + vec2(1, 0)), f.x), mix(oH(i + vec2(0, 1)), oH(i + vec2(1, 1)), f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      oKind = floor(vW.w + 0.5); vec2 oP = vW.xy, oW = fwidth(oP); float oWide = max(oW.x * 0.4, oW.y), oFar = smoothstep(0.004, 0.09, oWide), oRough = 0.8, oMetal = 0.0; vec2 oG = vec2(0.0);
      if (oKind < 0.5) {
        oGone = vW.z; oSoft = mix(0.014, 0.5, oFar); vec3 s = oSkin(oP); vec4 a = texture2D(uOld, oP.yx / ${TILE.toFixed(2)}), b = texture2D(uOld, oP.yx / ${(TILE / 4).toFixed(2)} + 0.37), big = texture2D(uOld, oP.yx * vec2(0.31, 0.13) + 0.2);
        vec2 e = max(vec2(0.0035), oW); oG = vec2(oSkin(oP + vec2(e.x, 0.0)).y - s.y, oSkin(oP + vec2(0.0, e.y)).y - s.y) / e * (1.0 - 0.8 * oFar);
        // the paint: chalky and paler where the sun has had it, darker where water runs, paler again round every gap
        vec3 paint = diffuseColor.rgb; float lum = dot(paint, vec3(0.3, 0.6, 0.1)), chalk = 0.75 * smoothstep(0.30, 0.75, big.b) * smoothstep(0.9, 0.2, big.g * 0.5 + a.r * 0.5) + 0.35 * (a.b - 0.5) + 0.25 * (b.b - 0.5), run = smoothstep(0.52, 0.8, texture2D(uOld, vec2(oP.y * 0.9, oP.x * 0.06) + 0.61).b);
        paint = mix(paint * 0.90, paint * vec3(1.02, 1.5, 1.6) + 0.16 * lum + 0.02, clamp(chalk + 0.12, 0.0, 1.0)); paint *= 1.0 - 0.30 * run; paint = mix(paint * 0.74, paint, smoothstep(0.0, 0.9, a.g + 0.55 * oFar));
        paint = mix(paint, paint * 0.9 + vec3(0.13, 0.115, 0.10), smoothstep(0.075, 0.0, s.z) * (1.0 - oFar)); paint *= mix(1.0, 0.45, (1.0 - a.a) * 0.9);
        // the wood: silver, its summer rings worn deeper and darker, black in the splits; a little of the colour has stayed in it
        vec3 wood = vec3(0.64, 0.605, 0.555) * (0.50 + 0.72 * a.b + 0.30 * (b.b - 0.5)); wood = mix(wood, wood * vec3(0.72, 0.66, 0.60), smoothstep(0.55, 0.8, big.g * 0.4 + big.b * 0.7)); wood = mix(wood, wood * diffuseColor.rgb * 1.6 + diffuseColor.rgb * 0.38, 0.72 * smoothstep(0.20, 0.0, -s.z) * smoothstep(0.25, 0.6, b.r * 0.5 + big.r * 0.5) + 0.05);
        wood *= mix(1.0, 0.20, max(1.0 - a.a, 0.7 * (1.0 - b.a))); wood *= mix(1.0, 0.72, smoothstep(0.05, 0.0, -s.z) * (1.0 - oFar));
        diffuseColor.rgb = mix(wood, paint, s.x); oRough = mix(0.93, 0.66 + 0.16 * a.b, s.x); oPaint = 0.5 + 0.5 * s.x;
      } else if (oKind < 1.5) {                       // a cut end: rings round the heart, splits that run out from it, the paint worn thin
        vec2 q = oP; float rr = length(q * vec2(1.0, 1.15)), an = atan(q.y, q.x), wob = 0.012 * (oN(q * 14.0) - 0.5) + 0.004 * (oN(q * 60.0) - 0.5), f1 = fract((rr + wob) * 46.0), ln = smoothstep(0.0, 0.6, f1) * (1.0 - smoothstep(0.78, 1.0, f1));
        float fd = 1.0 - smoothstep(0.004, 0.02, oWide), sp = abs(fract(an * 1.114 + 0.35 * oN(vec2(rr * 9.0, 3.0))) - 0.5), split = (1.0 - smoothstep(0.004, 0.05, sp * (0.35 + rr * 2.5))) * smoothstep(0.62, 0.70, oH(vec2(floor(an * 1.114 + 0.35 * oN(vec2(rr * 9.0, 3.0))), 7.0)) + 0.18) * smoothstep(0.02, 0.05, rr);
        vec3 wood = vec3(0.54, 0.51, 0.465) * (0.74 + 0.36 * mix(0.5, ln, fd) + 0.25 * (oN(q * 90.0) - 0.5) * fd) * (1.0 - 0.75 * split); float k = smoothstep(vW.z - 0.12, vW.z + 0.12, oN(q * 11.0 + 5.0) * 0.6 + oN(q * 34.0) * 0.4); diffuseColor.rgb = mix(wood, diffuseColor.rgb * 0.9, k * (1.0 - 0.5 * split)); oRough = 0.9;
      } else if (oKind < 2.5) {                       // iron and copper: dark, blotched, bright only where hands and rain go
        float n = oN(oP * 16.0) * 0.6 + oN(oP * 55.0) * 0.4, st = oN(vec2(oP.x * 3.0, oP.y * 34.0)); diffuseColor.rgb *= 0.70 + 0.55 * n; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 1.05, 1.0) + vec3(0.02, 0.045, 0.038), smoothstep(0.55, 0.85, st) * vW.z); oRough = 0.48 + 0.34 * n; oMetal = 0.35;
      } else {                                        // stone: grains of three colours, lichen, damp
        float g1 = oN(oP * 95.0), g2 = oN(oP * 43.0 + 9.0), li = oN(oP * 5.0) * 0.6 + oN(oP * 17.0) * 0.4, fd = 1.0 - smoothstep(0.004, 0.03, oWide); diffuseColor.rgb *= 0.92 + (0.30 * (g1 - 0.5) + 0.34 * (g2 - 0.5)) * fd + 0.35 * (li - 0.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.33, 0.20) * (0.7 + 0.6 * g2), smoothstep(0.52, 0.72, li) * vW.z); oRough = 0.94; }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${glow ? `\n  totalEmissiveRadiance += diffuseColor.rgb * oPaint * ${(+glow).toFixed(3)};` : ''}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = oRough;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = oMetal;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (oKind < 0.5) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), c1 = cross(q1, normal), c0 = cross(normal, q0); vec2 s0 = dFdx(vW.xy), s1 = dFdy(vW.xy); vec3 T = c1 * s0.x + c0 * s1.x, B = c1 * s0.y + c0 * s1.y; float dt = max(dot(T, T), dot(B, B));
        if (dt > 1e-20) { float iv = inversesqrt(dt); normal = normalize(normal - (T * iv * clamp(oG.x, -1.2, 1.2) + B * iv * clamp(oG.y, -1.2, 1.2))); } }`); };
  return m; });

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _m3 = new THREE.Matrix3(), I4 = new THREE.Matrix4();
export class Old {
  constructor(seed = 1) { this.r = rngOf(seed * 7919 + 5); this.P = []; this.N = []; this.C = []; this.W = []; this.I = []; this.hum = Array.from({ length: 64 }, () => this.r()); }
  // slow noise along a part, 0..1
  slow(x) { const i = floor(x), f = x - i, q = f * f * (3 - 2 * f), h = (j) => this.hum[((j % 64) + 64) % 64]; return h(i) + (h(i + 1) - h(i)) * q; }
  put(p, n, m, w, k = 1) { _v.set(...p).applyMatrix4(m); _n.set(...n).applyMatrix3(_m3).normalize(); this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(_c.r * k, _c.g * k, _c.b * k); this.W.push(...w); return this.P.length / 3 - 1; }
  tri(a, b, c) { const P = this.P, N = this.N, x = (i, j) => P[i * 3 + j], u = [0, 1, 2].map(j => x(b, j) - x(a, j)), v = [0, 1, 2].map(j => x(c, j) - x(a, j)), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (hypot(...q) < 1e-10) return; let d = 0; for (const i of [a, b, c]) for (let j = 0; j < 3; j++) d += q[j] * N[i * 3 + j]; if (d < 0) this.I.push(a, c, b); else this.I.push(a, b, c); }
  // a beam along x. shape: its section, [y, z] round once; round: how far its edges are broken; bend(t) -> { y, s, x }: how far it is lifted, how much thicker it is and
  // where it is cut, t -1..1 along it (cut(y): how much further the upper part reaches). gone: how much paint is off, or gone(t, up, edge)
  beam({ L, shape, round = 0.02, steps = 1, bend = null, cut = 0, colour, kind = PAINTED, gone = 0.3, ends = true, endGone = null, at = I4, shade = null }) {
    const n = shape.length, A = [], D = (a, b) => [b[0] - a[0], b[1] - a[1]], unit = (v) => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l]; }; _c.set(colour); _m3.getNormalMatrix(at); const off = this.r() * 20, turn = this.r() * 9;
    let area = 0; for (let i = 0; i < n; i++) { const a = shape[i], b = shape[(i + 1) % n]; area += a[0] * b[1] - a[1] * b[0]; } const S = area < 0 ? [...shape].reverse() : shape;
    for (let i = 0; i < n; i++) { const p = S[i], a = unit(D(p, S[(i + n - 1) % n])), b = unit(D(p, S[(i + 1) % n])); A.push([[p[0] + a[0] * round, p[1] + a[1] * round], [p[0] + b[0] * round, p[1] + b[1] * round]]); }
    const T = []; for (let i = 0; i <= steps; i++) T.push(-1 + 2 * i / steps); const inset = min(round, L * 0.1) / (L / 2); if (ends) { T.unshift(-1); T.push(1); T[1] = -1 + inset; T[T.length - 2] = 1 - inset; if (steps === 1) { T.splice(1, T.length - 2, -1 + inset, 1 - inset); } }
    const y0 = min(...S.map(p => p[0])), y1 = max(...S.map(p => p[0])), mid = [(y0 + y1) / 2, (min(...S.map(p => p[1])) + max(...S.map(p => p[1]))) / 2], place = (t, [y, z], small) => { const b = bend ? bend(t) : { y: 0, s: 1 }, k = (b.s ?? 1); let Y = mid[0] + (y - mid[0]) * small, Z = mid[1] + (z - mid[1]) * small; return [t * L / 2 + cut * Math.sign(t) * cl((abs(t) - 0.8) / 0.2) * (Y - y0), y0 + (Y - y0) * k + (b.y || 0), Z * (1 + (k - 1) * 0.5)]; };
    const smallAt = (i) => ends && (i === 0 || i === T.length - 1) ? 1 - round * 1.2 / max(0.05, min(y1 - y0, 1e9) / 2) : 1, g = typeof gone === 'function' ? gone : () => gone; let u = turn;
    const strip = (p, q, np, nq, edge) => { const w = hypot(q[0] - p[0], q[1] - p[1]), rows = []; for (let i = 0; i < T.length; i++) { const t = T[i], s = smallAt(i), a = place(t, p, s), b = place(t, q, s), e = 0.004, slope = bend ? (bend(min(1, t + e)).y - bend(max(-1, t - e)).y) / (L / 2 * (min(1, t + e) - max(-1, t - e))) : 0, tilt = ends && (i === 0 || i === T.length - 1) ? Math.sign(t) * 0.9 : 0, N = ([ny, nz]) => [tilt - slope * ny, ny, nz], lo = (m) => cl(g(t, m[0], edge) + (edge ? 0.10 : 0), 0, 0.98), k = shade ? shade(t, np[0]) : 1;
        rows.push([this.put(a, N(np), at, [t * L / 2 + off, u, lo(np), kind], k), this.put(b, N(nq), at, [t * L / 2 + off, u + w, lo(nq), kind], k)]); }
      for (let i = 1; i < rows.length; i++) { const [a, b] = rows[i - 1], [c, d] = rows[i]; this.tri(a, b, c); this.tri(b, d, c); } u += w; };
    const nor = (i) => { const d = unit(D(S[i], S[(i + 1) % n])); return [d[1], -d[0]]; }; const out = (v, i) => { const m = [(S[i][0] + S[(i + 1) % n][0]) / 2 - mid[0], (S[i][1] + S[(i + 1) % n][1]) / 2 - mid[1]]; return v[0] * m[0] + v[1] * m[1] < 0 ? [-v[0], -v[1]] : v; }, NN = S.map((_, i) => out(nor(i), i));
    for (let i = 0; i < n; i++) { strip(A[i][0], A[i][1], NN[(i + n - 1) % n], NN[i], true); strip(A[i][1], A[(i + 1) % n][0], NN[i], NN[(i + 1) % n] && NN[i], false); }
    if (ends) for (const e of [-1, 1]) { const i = e < 0 ? 0 : T.length - 1, s = smallAt(i), ring = A.flat(), h = kind === PAINTED ? END : kind, lz = endGone ?? 0.62, q = place(e, mid, s), c = this.put(q, [e, 0, 0], at, [0, 0, lz, h], 1); const id = ring.map(p => { const a = place(e, p, s); return this.put(a, [e, 0, 0], at, [a[1] - q[1], a[2] - q[2], lz, h], 1); }); for (let j = 0; j < id.length; j++) this.tri(c, id[j], id[(j + 1) % id.length]); }
    return this; }
  // something turned round y: prof [[radius, height], ...] from below; corners sharper than about 40 degrees stay corners. gone(y, angle)
  turn({ prof, seg = 24, colour, kind = PAINTED, gone = 0.3, at = I4, rough = 0, fit = true, shade = null }) {
    _c.set(colour); _m3.getNormalMatrix(at); const g = typeof gone === 'function' ? gone : () => gone, off = this.r() * 20, R = max(...prof.map(p => p[0])), round = fit ? max(1, Math.round(TAU * R / TILE)) * TILE : TAU * R, sg = this.r() * 9, wob = (a, y) => 1 + rough * (sin(a * 2 + y * 1.3 + sg) * 0.6 + sin(a * 5 - y * 2.1 + sg * 2) * 0.4);
    const N = prof.slice(1).map((p, i) => { const dr = p[0] - prof[i][0], dy = p[1] - prof[i][1], l = hypot(dr, dy) || 1; return [dy / l, -dr / l]; }), soft = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > 0.77, avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y) || 1; return [x / l, y / l]; }; let run = off;
    for (let i = 0; i < N.length; i++) { const p = prof[i], q = prof[i + 1], np = soft(N[i - 1], N[i]) ? avg(N[i - 1], N[i]) : N[i], nq = soft(N[i], N[i + 1]) ? avg(N[i], N[i + 1]) : N[i], len = hypot(q[0] - p[0], q[1] - p[1]), rows = [];
      for (let s = 0; s <= seg; s++) { const a = -PI / 2 + s / seg * TAU, c = cos(a), z = sin(a), k = shade ? shade(p[1]) : 1, k2 = shade ? shade(q[1]) : 1; rows.push([this.put([c * p[0] * wob(a, p[1]), p[1], z * p[0] * wob(a, p[1])], [c * np[0], np[1], z * np[0]], at, [run, s / seg * round, cl(g(p[1], a), 0, 0.98), kind], k), this.put([c * q[0] * wob(a, q[1]), q[1], z * q[0] * wob(a, q[1])], [c * nq[0], nq[1], z * nq[0]], at, [run + len, s / seg * round, cl(g(q[1], a), 0, 0.98), kind], k2)]); }
      for (let s = 1; s <= seg; s++) { const [a, b] = rows[s - 1], [c, d] = rows[s]; this.tri(a, b, c); this.tri(b, d, c); } run += len; }
    return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.W, 4)); g.setIndex(this.I); g.computeBoundingSphere(); return g; }
  mesh(name, glow = 0) { const m = new THREE.Mesh(this.geo(), oldMat(glow)); m.name = name; m.castShadow = m.receiveShadow = true; return m; }
}
export const rect = (h, d, y = 0, z = 0) => [[y - h / 2, z - d / 2], [y + h / 2, z - d / 2], [y + h / 2, z + d / 2], [y - h / 2, z + d / 2]];
