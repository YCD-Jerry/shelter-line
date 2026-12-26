// Satsuki azaleas: the low clipped cushions of Japan's gardens, temple slopes and pavements, that are more flower than leaf for two weeks of May. They grow as all bushes do
// (broad.js), with tufts and clumps of their own (places/tex/src/azalea.html): wide funnels of five lobes on whorls of small dark leaves, thickest where the bush looks up into
// the light, few down at its foot. In real metres (among people: scale LIFE, size.js).
//
//   W.add(azalea({ seed: 1 }), x, z, { y, s: LIFE })            broads(W, azalea({ ... }), [[x, y, z, turn, scale], ...], { shadow, hard: false })      many of one shape
//     height, wide (how far it reaches from its middle, metres)       bloom    0 leaves alone .. 1 full flower
//     hue      of the petals: 0 white .. 0.2 a breath of pink .. 0.4 pink .. 0.6 rose .. 0.8 magenta .. 1 crimson
//   the rest as with broad(): rich, near, own, shade
import { once } from './core.js';
import { pictures, cutout, filled } from '../places/pictures.js';
import { broad } from './broad.js';
import { CROWNS, clamp } from './leaves.js';

const [SHEET, SHEET_N] = await pictures(['azalea', 'azalea_n']);
// cells of the sheet: [left, bottom, wide, high] in parts of it, metres shown: a tuft in full flower, one with few; a whole clump of each
const FULL = [0, 0.5, 0.5, 0.5, 0.29], FEW = [0.5, 0.5, 0.5, 0.5, 0.29], CLUMPS = [[0, 0, 0.5, 0.5, 0.58], [0.5, 0, 0.5, 0.5, 0.58]], FILLED = filled(SHEET, 2, 2);
// the third number of a dot says petal or leaf, so each keeps its own scale however small the picture gets
const AZALEA = {
  ...CROWNS, name: 'azalea', bulge: '0.55', grid: () => [2, 2], edge: ' if (uv.y < 0.5) { float f = smoothstep(0.10, 0.34, abs(dot(mpU, v))); mpP = mix(mpO, mpP, f); mpH *= f; }',
  pictures: () => once('azalea sprays', () => { const c = (im) => ({ xs: [0, 0.5, 1].map(x => x * im.width), ys: [0, 0.5, 1].map(y => y * im.height) }); return [cutout(SHEET, c(SHEET)), cutout(SHEET_N, { ...c(SHEET_N), solid: true })]; }),
  hues: CROWNS.hues + /* glsl */`
float mpF = 0.0;
const vec3 AZL[6] = vec3[6](vec3(0.940, 0.880, 0.885), vec3(0.930, 0.640, 0.740), vec3(0.900, 0.330, 0.530), vec3(0.820, 0.125, 0.355), vec3(0.660, 0.040, 0.235), vec3(0.430, 0.012, 0.075));
const vec3 AZD[6] = vec3[6](vec3(0.600, 0.545, 0.660), vec3(0.560, 0.350, 0.570), vec3(0.500, 0.150, 0.400), vec3(0.400, 0.052, 0.255), vec3(0.290, 0.016, 0.170), vec3(0.170, 0.006, 0.060));
vec3 azHue(float h) { h = clamp(h, 0.0, 0.9999) * 5.0; int i = int(h); return mix(AZL[i], AZL[i + 1], h - float(i)); }
vec3 azDim(float h) { h = clamp(h, 0.0, 0.9999) * 5.0; int i = int(h); return mix(AZD[i], AZD[i + 1], h - float(i)); }`,
  dim: 'mix(vec3(0.20, 0.27, 0.24), vec3(0.42, 0.32, 0.44), mpF)', through: [`mix(${CROWNS.through[0]}, vec3(0.92, 0.62, 0.74), mpF)`, `mix(${CROWNS.through[1]}, vec3(1.08, 0.92, 0.98), mpF)`], behind: `mix(${CROWNS.behind}, vec3(0.46, 0.28, 0.40), mpF)`,
  within: [`mix(${CROWNS.within[0]}, vec3(0.62, 0.40, 0.62), mpF)`, `mix(${CROWNS.within[1]}, vec3(1.0, 0.82, 0.92), mpF)`], much: `mix(${CROWNS.much}, 0.09 + 0.24 * mpSky, mpF)`, shade: 'mix(0.92, 0.98, mpF)',
  tree: () => `mpF = smoothstep(0.28, 0.62, mpA.b); mpThin = mix(0.50, 0.84, mpF); float mpHu = 0.14 + (vMp.y - 0.5) * 0.34 + (mpA.r - 0.36) * 0.46 - 0.06 * (1.0 - mpSky), mpHp = uMpHue + vMp.z + (vMp.y - 0.5) * 0.18 + (mpA.r - 0.50) * 0.80 + 0.04 * (1.0 - mpSky);
        diffuseColor = vec4(mix(mix(mpHue(mpHu), azHue(mpHp), mpF), vec3(0.120, 0.086, 0.056), mpWood), mpAl); mpGlow = mix(mpHue(mpHu + 0.10) * vec3(1.20, 1.28, 0.90), azHue(mpHp + 0.03) * vec3(1.08, 0.94, 1.00), mpF); mpDeep = mix(mix(mpDim(mpHu - 0.02), azDim(mpHp + 0.03), mpF), diffuseColor.rgb, mpWood);
        mpLitC = mix(mpHue(mpHu + 0.07) * 1.04 + vec3(0.012, 0.016, 0.004), azHue(mpHp - 0.09) * 1.10 + vec3(0.016, 0.010, 0.012), mpF);`,
};
const KIND = (bloom) => ({
  height: 1.05, wide: 1.07, bole: 0.02, from: 0, girth: 0.024, clouds: 9, puff: 0.42, clump: 0.25, leaf: 0.56, cells: [FULL, FEW], bark: 0x8c8078, hang: 0.06, low: true, form: (v) => (1 - clamp(v) ** 2.4) ** 0.5,
  leaves: { clumps: CLUMPS, half: 1.036, on: FILLED, which: (c, q, L) => L[q < (c.in ? 0.2 : clamp(0.46 + 0.62 * c.n.y + 0.8 * (c.v - 0.2))) * bloom ? 0 : 1] },
});
export function azalea({ hue = 0.44, bloom = 1, own = 0.12, ...o } = {}) { const g = broad({ ...o, hue, own, F: AZALEA, kind: `azalea ${bloom}`, like: once(`azalea kind ${bloom}`, () => KIND(bloom)) }); g.name = 'azalea'; return g; }
