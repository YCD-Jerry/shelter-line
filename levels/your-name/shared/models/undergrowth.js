// What grows in the shade of a Japanese mountain wood, after the real plants: ferns, each a funnel of fronds that arch over, with last year's brown ones
// at its foot, and bamboo grass, knee-high, broad leaves in a fan at the end of every stalk, their edges pale and dry from the winter. A frond is a strip
// that bends with its rib and lies in a shallow roof over it, and shows a frond that was grown pinnule by pinnule (places/tex/src/undergrowth.html).
// In real metres (among people: scale LIFE, size.js).
//
//   W.add(fern({ seed: 1 }), x, z, { s: LIFE })
//     kind     'lacy' (broad, soft, light green), 'sword' (narrow, dark, shiny), 'crown' (an upright vase, like a shuttlecock)
//     size     metres from its middle to the tip of a frond; fronds: how many; hue: 0 blue green .. 0.33 summer .. 0.5 fresh .. 0.8 going yellow; old: how many brown ones hang at its foot
//   W.add(sasa({ seed: 1 }), x, z, { s: LIFE })
//     high     metres; stalks; wide: how far they stand apart (half across); hue
//     both: near: metres from the camera up to which every frond bends finely (0: never; give the bamboo grass 4 or 5 in front of a still camera); shade: 0..1, how much of the sun the crowns above keep off (as `roof` of woodfloor.js: the same spots)
//   undergrowth(W, [fern(..), fern(..), sasa(..)], [[x, y, z, turn, scale, which], ...], { shadow })      many
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { pictures, cutout } from '../places/pictures.js';
import { GREENS, DEPTH, leafMaterial, levels, rng, V3, TAU, PI, clamp, lerp, smooth, sin, cos, min, max, round, floor } from './leaves.js';

const [FERN, FERN_N, SASA, SASA_N] = await pictures(['fern', 'fern_n', 'sasa', 'sasa_n']);
// [left, bottom, wide, high] in parts of the sheet, metres across and up
const FROND = { lacy: [0, 0, 0.375, 1, 0.30, 0.80], sword: [0.375, 0, 0.25, 1, 0.20, 0.80], crown: [0.625, 0, 0.375, 1, 0.30, 0.80] }, BLADE = [0, 1, 2, 3].map(i => [i * 0.2, 0, 0.2, 1, 0.06, 0.24]), CULM = [0.8, 0, 0.1, 1, 0.03, 0.24];
const sheet = (name, im, n, xs) => once(name + ' pictures', () => { const c = (q) => ({ xs: xs.map(x => x * q.width), ys: [0, q.height] }); return [cutout(im, c(im)), cutout(n, { ...c(n), solid: true })]; });
const FERNS = { ...GREENS, name: 'fern', grid: () => [1, 1], pictures: () => sheet('fern', FERN, FERN_N, [0, 0.375, 0.625, 1]), wood: 'vec3(0.170, 0.125, 0.055)', more: 'mpWood *= 0.55;' };
// (an edge that has died back is straw, whatever the leaf is)
const SASAS = { ...GREENS, name: 'sasa', grid: () => [1, 1], pictures: () => sheet('sasa', SASA, SASA_N, [0, 0.2, 0.4, 0.6, 0.8, 0.9, 1]), wood: 'vec3(0.200, 0.160, 0.080)', more: '{ float pale = 0.80 * smoothstep(0.66, 0.92, mpVein) * (1.0 - mpWood); vec3 straw = vec3(0.50, 0.44, 0.24); diffuseColor.rgb = mix(diffuseColor.rgb, straw, pale); mpGlow = mix(mpGlow, straw * 0.7, pale); mpDeep = mix(mpDeep, straw * 0.40, pale); mpLitC = mix(mpLitC, straw * 1.15, pale); mpThin *= 1.0 - 0.6 * pale; mpVein *= 1.0 - pale; }' };

// surfaces of their own: strips along a line of points
class Blades {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.x = []; this.i = []; }
  // P: the points; U: where its upper face looks at each; half: half its width; cell; roof: how far its edges hang under the rib (parts of `half`; 0: flat, two points across); sky(s), hue, sway(s)
  add(P, U, cell, half, { roof = 0, sky = () => 1, hue = 0.5, sway = (s) => s * s } = {}) {
    const n = P.length, C = roof ? [-1, 0, 1] : [-1, 1], b = this.p.length / 3, t = V3(), S = V3(), [x0, y0, w, h] = cell, e = 0.004; for (let k = 0; k < n; k++) { const s = k / (n - 1); t.subVectors(P[min(n - 1, k + 1)], P[max(0, k - 1)]).normalize(); S.crossVectors(t, U[k]).normalize(); const N = V3().crossVectors(S, t).normalize();
      for (const c of C) { const q = V3().copy(P[k]).addScaledVector(S, c * half).addScaledVector(N, c ? -roof * half : 0), m = V3().copy(N).addScaledVector(S, c * roof * 1.2).normalize(); this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.u.push(x0 + w * lerp(e, 1 - e, c / 2 + 0.5), y0 + h * lerp(e, 1 - e, s)); this.c.push(clamp(sky(s)), clamp(hue), clamp(sway(s))); this.x.push(round(t.x * 127), round(t.y * 127), round(t.z * 127), 0); } }
    const m = C.length; for (let k = 0; k < n - 1; k++) for (let j = 0; j < m - 1; j++) { const o = b + k * m + j; this.i.push(o, o + 1, o + m, o + 1, o + m + 1, o + m); }
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setAttribute('aAxis', new THREE.BufferAttribute(new Int8Array(this.x), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += 0.15; return g; }
}
// L: [[(blades) => puts one version of the plant in, up to how many metres from the camera], ...], the fine one first; the last one throws the shadow
function plant(name, key, L, mat) {
  const g = once(key, () => { const B = new Blades(), at = L.map(([make, far]) => { const o = B.i.length; make(B); return [o, B.i.length - o, far]; }), g = B.geo(); g.userData.levels = at; return g; }), o = new THREE.Group(), m = levels(mesh(g, mat)); m.receiveShadow = true; m.name = name; m.customDepthMaterial = DEPTH.get(mat); o.add(m); o.name = name; return o;
}
// a stem that leaves its root at an angle from upright and bends over: points, and where its upper face looks. a: to which side, e: that angle, bow: how much more of it at the tip, l: metres
function arch(at, a, e, bow, l, rows, roll = 0, pow = 1.2) {
  const A = V3(cos(a), 0, sin(a)), B = V3(-A.z, 0, A.x), P = [at.clone()], U = [], fine = 24, p = at.clone(), every = fine / (rows - 1), dir = (s) => e + bow * s ** pow; for (let i = 0; i <= fine; i++) { const q = dir(i / fine); if (i % every === 0) U.push(V3().addScaledVector(A, -cos(q)).add(V3(0, sin(q), 0)).addScaledVector(B, roll).normalize()); if (i < fine) { p.addScaledVector(A, sin(q) * l / fine).add(V3(0, cos(q) * l / fine, 0)); if ((i + 1) % every === 0) P.push(p.clone()); } } return [P, U];
}

const FERN_OF = { lacy: { size: 0.78, fronds: 11, up: 0.42, bow: 1.15, roof: 0.30, hue: 0.36 }, sword: { size: 0.72, fronds: 14, up: 0.50, bow: 1.25, roof: 0.38, hue: 0.22 }, crown: { size: 0.95, fronds: 13, up: 0.20, bow: 0.85, roof: 0.22, hue: 0.40 } };
export function fern({ seed = 1, kind = 'lacy', near = 10, shade = 0, ...o } = {}) {
  const { size, fronds, up, bow, roof, hue, old = 2 } = { ...FERN_OF[kind], ...o }, cell = FROND[kind], make = (fine) => (B) => {
    const r = rng(seed * 13 + 2), rows = fine ? 7 : 3; let a = r() * TAU; for (let i = 0; i < fronds + old; i++) { const dead = i >= fronds, in0 = dead ? 0 : i / fronds, l = size * (dead ? 0.85 : lerp(1.05, 0.62, in0 ** 1.4)) * (0.86 + 0.28 * r()); a += 2.39996 + (r() - 0.5) * 0.5; const e = dead ? 1.0 + 0.3 * r() : up * lerp(1.35, 0.42, in0) * (0.8 + 0.4 * r()), root = V3(cos(a) * 0.035, dead ? 0.01 : -0.02, sin(a) * 0.035), [P, U] = arch(root, a, e, dead ? 0.85 + 0.3 * r() : bow * (0.80 + 0.45 * r()), l, rows, (r() - 0.5) * 0.5), dark = 0.20 + 0.20 * r(), hu = dead ? 1 : 0.5 + (r() - 0.5) * 0.24 + 0.16 * in0;
      if (dead) for (const p of P) p.y = max(p.y, 0.025); B.add(P, U, cell, cell[4] / cell[5] * l / 2 * (0.95 + 0.15 * r()), { roof: fine ? roof * (dead ? 2 : 1) : 0, hue: hu, sky: (s) => (dead ? 0.55 : 1) * lerp(dark, 1, smooth(s * 1.6)), sway: (s) => (dead ? 0.1 : 1) * s * s }); } };
  return plant('fern', ['fern', kind, seed, size, fronds, up, bow, roof, old, near].join(), [[make(true), near], [make(false), 1e9]], leafMaterial(FERNS, { kind: 'plain', hue, own: 0.10, roof: shade }));
}
export function sasa({ seed = 1, high = 0.72, stalks = 24, wide = 0.58, hue = 0.27, near = 0, shade = 0 } = {}) {
  const make = (fine) => (B) => { const r = rng(seed * 17 + 3), N = fine ? stalks : round(stalks * 0.45); for (let i = 0; i < N; i++) { const q = wide * Math.sqrt((i + 0.6 * r()) / N), w = i * 2.39996 + r(), x = cos(w) * q, z = sin(w) * q, h = high * (0.55 + 0.55 * r()) * (1 - 0.25 * (q / wide) ** 2), lean = (r() - 0.2) * 0.34, a = w + (r() - 0.5) * 1.4, [P, U] = arch(V3(x, -0.05, z), a, lean * 0.4, lean, h, fine > 2 ? 3 : 2); if (fine) B.add(P, U, CULM, 0.015, { sky: (s) => 0.15 + 0.6 * s, hue: 0.5, sway: (s) => 0.35 * s * s });
      // a fan at the end of the stalk: the lowest leaves hang, the last one stands
      const top = P[P.length - 1], n = fine ? 6 + floor(r() * 4) : 4, b0 = r() * TAU; for (let j = 0; j < n; j++) { const v = j / (n - 1), b = b0 + j * 2.39996 * 0.94 + (r() - 0.5) * 0.4, l = (0.27 - 0.06 * Math.abs(v - 0.5)) * (0.82 + 0.36 * r()) * (0.8 + 0.3 * high) * (fine ? 1 : 1.5), e = lerp(1.62, 0.72, v) + (r() - 0.5) * 0.35, base = top.clone().add(V3(cos(b) * 0.006, -0.10 * (1 - v) * high, sin(b) * 0.006)), [p, u] = arch(base, b, e, 0.55 + 0.5 * r(), l, [2, 2, 3, 5][fine], (r() - 0.5) * 0.7, 1.5), d = r();
        B.add(p, u, BLADE[d < 0.36 ? 0 : d < 0.70 ? 1 : d < 0.95 ? 2 : 3], l / 4 / 2, { roof: fine > 2 ? -0.22 + 0.5 * r() : 0, hue: 0.5 + (r() - 0.5) * 0.30, sky: (s) => lerp(0.28, 1, clamp(0.25 + 0.55 * h / high + 0.25 * s + 0.15 * v)), sway: (s) => 0.35 + 0.65 * s }); } } };
  return plant('bamboo grass', ['sasa', seed, high, stalks, wide, near].join(), [...(near ? [[make(3), near]] : []), [make(2), 9], [make(1), 18], [make(0), 1e9]], leafMaterial(SASAS, { kind: 'plain', hue, own: 0.10, roof: shade }));
}
// places: [[x, y, z, turn, scale, which of the plants (or one after the other)], ...]; shadow: they throw one
export function undergrowth(W, plants, places, { shadow = false } = {}) {
  return plants.flatMap((o, i) => { const l = places.filter((p, j) => (p[5] ?? j) % plants.length === i); return l.length ? W.many(o, l, { shadow }).map(m => { m.customDepthMaterial = o.children[0].customDepthMaterial; return m; }) : []; });
}
