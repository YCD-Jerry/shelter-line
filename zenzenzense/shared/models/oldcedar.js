// A cedar some hundreds of years old, as they stand along the ways up to mountain shrines: a stem two men cannot reach round, that spreads at its foot
// into ribs, and the ribs into roots which run out over the ground and go under; bark in thick ridges with dark furrows between them, worn grey, red
// where a strip has come off; moss on the roots, in the furrows of the wet side and as high as the damp goes. Above that it is the cedar of
// places/conifers.js, only that its boughs begin far up. All in real metres (in a scene with people: scale LIFE, size.js).
//
//   W.add(oldCedar({ seed: 1 }), x, z, { y, s: LIFE, solid: [1.6 * LIFE, 1.6 * LIFE] })
//     seed     its shape: 1, 2, 4, 6 are good ones
//     height, bole (0..1: where the living boughs begin), wide (its crown, metres), rich (how full of green)
//     girth    how thick it is: half across, breast high (0.6 a tall old one, 1.0 a sacred one, 1.6 one of the oldest)
//     moss     0 dry .. 1 damp .. 1.6 all over
//     roots    0 none to be seen, 1
//     without  [which, ...]: these of its roots are left out
//     fine     how many metres off it still has every furrow and root (18); more for a tree one walks towards
//   conifers(W, oldCedar({ ... }), [[x, y, z, turn, scale], ...])      many of one shape
//   what it gives has userData.roots: [[x, z, how thick, which], ...], where its roots lie (so that one can turn it until none of them crosses a way)
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { pictures, surface } from '../places/pictures.js';
import { sugi, stemLine, Wood, byDistance } from '../places/conifers.js';

const { sin, cos, PI, min, max, round, floor, abs, exp, hypot, atan2 } = Math, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rng = (s) => { let a = (s * 2654435761 + 91) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const [BARK, BARK_N] = await pictures(['bark_old', 'bark_old_n']);      // 1.6 m round, 3.2 m up (tex/src/bark.py)

// the corner colours say: how much light gets there, how damp it is (moss), how worn
export const oldBark = ({ moss = 1 } = {}) => once('old bark ' + moss, () => {
  const m = new THREE.MeshStandardMaterial({ map: surface(BARK, { colour: true }), normalMap: surface(BARK_N), normalScale: new THREE.Vector2(1.35, 1.35), vertexColors: true, roughness: 0.96 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uOcMoss = { value: moss };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOcP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOcP = position;');
    s.fragmentShader = '#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
varying vec3 vOcP; uniform float uOcMoss; float ocMoss = 0.0, ocFuzz = 0.0;
float ocH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ocNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ocH(i), ocH(i + vec3(1, 0, 0)), f.x), mix(ocH(i + vec3(0, 1, 0)), ocH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ocH(i + vec3(0, 0, 1)), ocH(i + vec3(1, 0, 1)), f.x), mix(ocH(i + vec3(0, 1, 1)), ocH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', /* glsl */`
        { float deep = dot(diffuseColor.rgb, vec3(0.30, 0.50, 0.20)), ridge = smoothstep(0.012, 0.16, deep); vec3 up = normalize((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz);
          float n = ocNoise(vOcP * vec3(3.1, 1.7, 3.1)) * 0.6 + ocNoise(vOcP * vec3(9.0, 5.0, 9.0)) * 0.4, far = clamp(length(fwidth(vOcP)) * 30.0, 0.0, 1.0); ocFuzz = mix(ocNoise(vOcP * 46.0) * 0.6 + ocNoise(vOcP * 110.0) * 0.4, 0.5, far);
          // (moss: from below, on what lies flat, thick in some places and gone in others; it takes the ridges' sides first and leaves the driest crests)
          float damp = uOcMoss * (vColor.g * 1.15 + 0.75 * smoothstep(0.25, 0.80, up.y) * smoothstep(1.4, 0.2, vOcP.y)); ocMoss = smoothstep(0.42, 0.72, damp + (n - 0.5) * 1.5 - 0.20 * ridge + 0.16 * (ocFuzz - 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(deep) * vec3(1.06, 1.0, 0.94), 0.45 * vColor.b);      // (worn)
          float old = ocNoise(vOcP * vec3(1.3, 0.9, 1.3) + 3.0); vec3 green = mix(mix(vec3(0.022, 0.040, 0.014), vec3(0.040, 0.050, 0.014), old), mix(vec3(0.090, 0.150, 0.038), vec3(0.190, 0.205, 0.048), old), clamp(0.05 + 0.70 * ocFuzz * ocFuzz + 0.75 * (n - 0.4) + 0.22 * ridge, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, green * (0.45 + 0.55 * ridge), ocMoss);
          float lich = smoothstep(0.62, 0.72, ocNoise(vOcP * vec3(4.3, 3.1, 4.3) + 7.0)) * smoothstep(0.35, 0.65, ocNoise(vOcP * 21.0)) * ridge * (1.0 - ocMoss) * smoothstep(0.6, 2.4, vOcP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.34, 0.27) * (0.7 + 0.5 * ocFuzz), 0.42 * lich);
          diffuseColor.rgb *= 0.18 + 0.82 * vColor.r; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 g = normalize(vNormal) * faceDirection; normal = normalize(mix(normal, g, 0.62 * ocMoss) + ocMoss * 0.9 * (vec3(ocFuzz, ocNoise(vOcP * 61.0 + 5.0), ocNoise(vOcP * 53.0 + 9.0)) - 0.5) * (1.0 - clamp(length(fwidth(vOcP)) * 30.0, 0.0, 1.0))); }')
      // (moss is a fur: it holds light at its edge)
      .replace('#include <opaque_fragment>', ' { float e = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); outgoingLight *= 1.0 + 0.85 * ocMoss * e * e; }\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= 0.35 + 0.65 * vColor.r;');
  };
  m.customProgramCacheKey = () => 'old bark'; return m;
});

export function oldCedar(o = {}) {
  const { seed = 1, height = 36, bole = 0.36, girth: g = 1.0, wide = 6.2, rich = 1.7, moss = 1, roots = 1, without = [], fine = 18 } = o, base = { seed, height, bole, girth: g, wide, rich }, L = stemLine(base), upTo = min(L.y0 + 1.6, height * 0.6);
  const geo = once(['old cedar', seed, height, bole, g, roots, ...without].join(), () => {
    const r = rng(seed * 5 + 1), { mid, R } = L, k = g / 0.75, n = 6 + floor(r() * 3), wrap = (a) => a - TAU * round(a / TAU), wet = r() * TAU, p1 = r() * 6, p2 = r() * 6, p3 = r() * 6, twist = (r() < 0.5 ? -1 : 1) * (0.02 + 0.03 * r());
    // the ribs: none like the next, some close together, some far apart
    const RIB = Array.from({ length: n }, (_, i) => ({ a: (i + 0.62 * (r() - 0.5)) / n * TAU + p1, s: 0.42 + 0.62 * r(), w: 0.20 + 0.17 * r() })), rib = (a, w = 1) => { let s = 0; for (const q of RIB) s += q.s * exp(-((wrap(a - q.a) / (q.w * w)) ** 2)); return min(1.15, s); };
    const KNOB = Array.from({ length: floor(r() * 2.6) }, () => ({ a: r() * TAU, y: 1.9 + 4.5 * r(), h: g * (0.08 + 0.12 * r()), w: 0.28 + 0.30 * r() })), HOLE = r() < 0.4 ? { a: RIB[0].a + TAU / n * 0.5, y: 0.30 * k, d: 0.46 * g } : null;
    const hole = (a, y) => HOLE ? exp(-((wrap(a - HOLE.a) / 0.20) ** 2) - ((y - HOLE.y) / (0.42 * k)) ** 2) : 0;
    const wall = (a, y) => { const q = max(0, y), b = a - twist * y; let v = R(q) * (1 + 0.20 * exp(-q / (0.55 * k))) + g * (0.66 * rib(b) * exp(-q / (0.40 * k)) + 0.20 * rib(b, 1.15) * exp(-q / (1.5 * k)) + 0.115 * rib(b, 1.2) * exp(-q / (8 * k)) + 0.030 * sin(3 * b + p2 + 0.3 * q) + 0.016 * sin(7 * b + p3 - 0.5 * q));
      for (const c of KNOB) v += c.h * exp(-((wrap(a - c.a) * g / c.w) ** 2) - ((y - c.y) / (c.w * 1.25)) ** 2); return v - (HOLE ? HOLE.d * hole(a, y) : 0) + g * 0.010 * sin(b * 23 + 3 * sin(q * 0.8 + p1)) * (0.5 + 0.5 * sin(b * 5 + q)); };
    const tint = (a, y, rb = rib(a - twist * y)) => { const low = smooth((y + 0.15) / (0.9 * k)), in1 = exp(-max(0, y) / (0.8 * k)) * (1 - min(1, rb * 1.3)); const damp = clamp((1.10 * k + 1.5 * k * (0.5 + 0.5 * cos(a - wet)) ** 2 - y) / (1.5 * k) + 0.25) * (0.42 + 0.58 * (0.5 + 0.5 * cos(a - wet)));
      return [clamp(lerp(0.42, 1, low) * (1 - 0.62 * in1) * (1 - 0.92 * hole(a, y)) * lerp(1, 0.30, smooth((y - L.y0 + 0.9) / 2.4))), clamp(damp * (1 - 0.8 * hole(a, y))), clamp(0.35 + 0.35 * cos(a - wet + PI) + 0.25 * sin(y * 0.7 + a * 2 + p2))]; };
    const K = new Wood(), turns = max(1, round(TAU * g * 1.12 / 1.6));
    const stem = (Y, sides) => K.stem(Y.map(mid), Y.map(y => R(max(0, y))), { sides, turns, high: 3.2, v0: r() * 0, swell: (a, i) => wall(a, Y[i]) / R(max(0, Y[i])), tint: (a, i) => tint(a, Y[i]) });
    // a root comes out of its rib and slides down on the spread foot, half inside it, till it lies on the ground; there it runs out, half under it; it bends, it forks
    const skin = (a, d) => { let y0 = 0, y1 = 3 * k; if (wall(a, 0) < d) return 0; for (let i = 0; i < 14; i++) { const m = (y0 + y1) / 2; if (wall(a, m) > d) y0 = m; else y1 = m; } return y0; };
    const run1 = [];      // where its roots lie: [x, z, how thick, which], ...
    const root = (sides, few) => { if (!roots) return; const q = rng(seed * 9 + 4), o = mid(0.3); for (const [nr, b] of RIB.entries()) { const long = g * (1.5 + 2.8 * b.s * q()) * roots, th = g * 0.27 * (0.55 + 0.55 * b.s), w0 = wall(b.a, 0.45 * k), z = q() * 6, gone = without.includes(nr);
        const run = (a0, from, long, th, bend, forks) => { const N = few ? 6 : 12, z1 = q() * 6, z2 = q() * 6, at = (s) => { const a = a0 + bend * s * s + 0.26 * (sin(s * 5.5 + z1) - sin(z1)) * s, t = from.clone().add(V3(cos(a) * long * s, 0, sin(a) * long * s)), X = t.x - o.x, Z = t.z - o.z; t.y = skin(atan2(Z, X), hypot(X, Z) + lerp(0.80, 0.42, smooth(s / 0.3)) * th) + th * (-0.16 + 0.20 * sin(s * 9 + z2) * (1 - s) - 1.05 * smooth((s - 0.45) / 0.55)); return t; }, S = Array.from({ length: N }, (_, i) => (i / (N - 1)) ** 1.15), P = S.map(at), rad = S.map(s => th * (1 - 0.70 * s ** 1.1) * (0.30 + 0.70 * smooth(s / 0.26)) + 0.010); if (!few && !gone) P.forEach((p, i) => run1.push([p.x, p.z, rad[i], nr]));
          if (!gone) K.stem(P, rad, { sides, turns: 1, high: 3.2, v0: z + z1, swell: (a, i) => 1 + 0.10 * sin(a * 2 + i * 0.7 + z1) + 0.07 * sin(a * 3 + i * 1.3 + z2), tint: (a, i) => { const y = P[i].y + rad[i] * 0.3, d = smooth((y + 0.02) / (0.24 * k)), X = P[i].x - o.x, Z = P[i].z - o.z, up = smooth((y - 0.10 * k) / (0.30 * k)); return [lerp(1.35, 1, up) * clamp(0.62 + 0.38 * d), lerp(0.30 + 0.16 * sin(i * 0.8 + z1), tint(atan2(Z, X), y)[1], up), 0.45]; } });      // (on the foot it is as damp as the foot; on the ground there is light on it)
          for (let m = 0; m < (few ? 0 : forks); m++) { const s = 0.30 + 0.34 * q(), p = at(s), side = m & 1 ? -1 : 1; run(a0 + bend * s + side * (0.50 + 0.5 * q()), V3(p.x, 0, p.z), long * (0.36 + 0.3 * q()), th * (0.44 + 0.16 * q()), (q() - 0.5) * 1.2, 0); } };
        const d0 = wall(b.a, 0.9 * k) - 0.80 * th; run(b.a, V3(o.x + cos(b.a) * d0, 0, o.z + sin(b.a) * d0), long + w0 - d0 + 0.4 * w0, th, (q() - 0.5) * 1.1, b.s > 0.7 ? 2 : 1); } };
    // far off: fewer sides, and no small roots
    const rows = (l) => { const Y = l.map(y => y * k); while (Y[Y.length - 1] < upTo - 2.2) Y.push(Y[Y.length - 1] + 1.9); return [...Y, upTo]; };
    stem(rows([-0.9, 0, 0.20, 0.45, 0.85, 1.4, 2.2, 3.4]), 26); root(5, true); const farN = K.i.length;
    stem(rows([-0.9, -0.4, -0.14, 0, 0.07, 0.15, 0.24, 0.34, 0.46, 0.60, 0.77, 0.97, 1.21, 1.50, 1.85, 2.27, 2.77, 3.36, 4.05, 4.85, 5.8, 6.9, 8.2]), 96); root(10, false);
    const G = K.geo(); G.userData.parts = { far: { start: 0, count: farN }, near: { start: farN, count: K.i.length - farN } }; G.userData.roots = run1; G.setDrawRange(farN, K.i.length - farN); return G;
  });
  const t = sugi({ near: 16, ...o, ...base, from: upTo - 0.4 }), s = byDistance(mesh(geo, oldBark({ moss })), fine); s.name = 'old stem'; t.add(s); t.name = 'old cedar'; t.userData.roots = geo.userData.roots; return t;
}
