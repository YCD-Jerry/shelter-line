// Rape blossom, nanohana: what stands yellow in April on every river bank and railway bank of Japan. Stalks as high as a hip, blue green leaves below, and at the
// end of every stalk a loose head of small yellow crosses with the buds in its middle; between them, where they have not come up, the long grass of spring.
//
//   W.add(nanohana([[x, y, z, much], ...], { seed: 1 }), x, z)        each place is one tuft, as wide as an arm is long. much: 1 full flower .. 0.5 just begun .. 0 grass alone
//   nanohana(bed(10, 8, { seed: 2, much: (x, z) => 0.8, y: (x, z) => 0.3 * z }))        a bed 10 by 8 metres round its middle (x and z), as dense as they grow
//     size     how large a metre is (LIFE, among people)        hue: -0.3 lemon and green .. 0.3 golden        own: how far one bed differs from the next (0 for one that travels: it is worked out from where it stands)
//   shokatsu(list, {})      the same for its violet cousin, that grows lower and stands in the half shade under the trees along every line in Tokyo in the same weeks
// Two triangles a tuft: a bed of ten metres by ten has some three hundred and fifty.
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { pictures, cutout, filled } from '../places/pictures.js';
import { LIFE } from '../places/size.js';
import { Leaves, leafMaterial, GREENS, DEPTH, rng, V3, floor, round, clamp } from './leaves.js';

const [SHEET, SHEET_N] = await pictures(['nanohana', 'nanohana_n']);       // four tufts side by side, 0.6 by 1.2 m: two in full flower, one that begins, grass (tex/src/nanohana.html)
const FILLED = filled(SHEET, 4, 1);

// the picture's hue: 0 the lowest leaves .. 0.33 a stalk .. 0.5 a bud .. 0.67 a petal in the light .. 0.83 one deep in the head
const NANOHANA = {
  ...GREENS, name: 'nanohana', grid: () => [4, 1], lean: '0.8',
  hues: /* glsl */`
const vec3 MPL[7] = vec3[7](vec3(0.044, 0.110, 0.044), vec3(0.115, 0.235, 0.058), vec3(0.260, 0.400, 0.080), vec3(0.560, 0.620, 0.070), vec3(0.940, 0.830, 0.075), vec3(0.970, 0.720, 0.024), vec3(0.620, 0.360, 0.030));
const vec3 MPD[7] = vec3[7](vec3(0.016, 0.048, 0.038), vec3(0.042, 0.098, 0.050), vec3(0.100, 0.175, 0.060), vec3(0.270, 0.310, 0.064), vec3(0.560, 0.480, 0.085), vec3(0.560, 0.370, 0.046), vec3(0.300, 0.170, 0.050));
vec3 mpHue(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPL[i], MPL[i + 1], h - float(i)); }
vec3 mpDim(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPD[i], MPD[i + 1], h - float(i)); }`,
  pictures: () => once('nanohana sheet', () => { const c = (im) => ({ xs: [0, 0.25, 0.5, 0.75, 1].map(x => x * im.width), ys: [0, im.height] }); return [cutout(SHEET, c(SHEET)), cutout(SHEET_N, { ...c(SHEET_N), solid: true })]; }),
  dim: 'vec3(0.30, 0.31, 0.30)', shade: '0.94',
  // (petals see more of the sky than what is under them, and a bed is lit as a whole: from above)
  tree: () => `float mpPet = smoothstep(0.42, 0.60, mpA.r), mpHu = mpA.r + (uMpHue + vMp.z + (vMp.y - 0.5) * 0.9) * mix(0.17, 0.13, mpPet) - 0.05 * (1.0 - mpSky) * (1.0 - mpPet); mpSky = mix(mpSky, 1.0, 0.35 * mpPet); mpNw = normalize(mpNw + vec3(0.0, 0.55, 0.0));
        diffuseColor = vec4(mpHue(mpHu), mpAl); mpGlow = mpHue(mpHu + 0.10 * (1.0 - mpPet)) * mix(vec3(1.20, 1.28, 0.90), vec3(1.04, 1.02, 0.80), mpPet); mpDeep = mpDim(mpHu); mpLitC = mpHue(mpHu + mix(0.09, -0.03, mpPet)) * mix(1.10, 1.16, mpPet) + vec3(0.012, 0.016, 0.004);`,
};
// shokatsusai, violet: the same shape of plant, with another colour from the buds on
const VIOLET = { ...NANOHANA, name: 'shokatsusai', hues: NANOHANA.hues.replace('vec3(0.560, 0.620, 0.070), vec3(0.940, 0.830, 0.075), vec3(0.970, 0.720, 0.024), vec3(0.620, 0.360, 0.030)', 'vec3(0.440, 0.420, 0.420), vec3(0.660, 0.520, 0.900), vec3(0.560, 0.390, 0.830), vec3(0.360, 0.220, 0.580)').replace('vec3(0.270, 0.310, 0.064), vec3(0.560, 0.480, 0.085), vec3(0.560, 0.370, 0.046), vec3(0.300, 0.170, 0.050)', 'vec3(0.190, 0.185, 0.260), vec3(0.330, 0.270, 0.560), vec3(0.270, 0.190, 0.480), vec3(0.160, 0.100, 0.310)'),
  tree: () => NANOHANA.tree().replace('vec3(1.04, 1.02, 0.80)', 'vec3(1.02, 0.97, 1.05)') };
export const shokatsu = (list, { size = LIFE * 0.62, ...o } = {}) => nanohana(list, { size, ...o, F: VIOLET });
export function nanohana(list, { seed = 1, hue = 0, own = 0.12, size = LIFE, sway = 1, shadow = false, F = NANOHANA } = {}) {
  const g = once(['nanohana', seed, size, list.length, list.flat().reduce((a, v, i) => (a * 31 + round(v * 1000) + i) % 1e9, 7)].join(), () => { const r = rng(seed * 41 + 3), L = new Leaves(FILLED);
    for (const [x, y, z, much = 1] of list) { const a = r(), cell = much > 0.62 ? floor(r() * 2) : much > 0.30 ? 2 : 3, k = size * (0.70 + 0.30 * a + 0.26 * a * a * a) * (cell === 3 ? 0.86 : 1), t = r() * 6.283, l = 0.10 + 0.16 * r(), p = V3(x, y - 0.06 * k, z);
      L.add([p, p.clone().add(V3(Math.cos(t) * l, 1, Math.sin(t) * l).multiplyScalar(1.2 * k))], [cell / 4, 0, 1 / 4, 1], 0.33 * k, (r() - 0.5) * 2.4, clamp(0.5 + 0.8 * (r() - 0.5)), r() < 0.5); }
    return L.geo(0.6 * size); });
  const m = leafMaterial(F, { hue, own, tip: 0.6, sway }), o = mesh(g, m, 0, 0, 0, shadow); o.receiveShadow = true; o.customDepthMaterial = DEPTH.get(m); o.name = 'rape blossom'; return o;
}
// the places of a bed, x by z metres round its middle; not in rows, and none right behind another. dense: how many to a square metre (of the world, not of the plants)
export function bed(wide, deep, { seed = 1, dense = 1.7, much = () => 1, y = () => 0, on = () => true } = {}) {
  const r = rng(seed * 67 + 11), s = 1 / Math.sqrt(dense), nx = Math.max(1, round(wide / s)), nz = Math.max(1, round(deep / s)), L = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = ((i + (j % 2 ? 0.75 : 0.25) + 0.7 * (r() - 0.5)) / nx - 0.5) * wide, z = ((j + 0.5 + 0.7 * (r() - 0.5)) / nz - 0.5) * deep; if (on(x, z)) L.push([x, y(x, z), z, much(x, z) + 0.3 * (r() - 0.5)]); } return L;
}
