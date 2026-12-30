// The rim of the crater: a ridge of bare brown rock above the clouds. The way runs along the crest. On the left the mountain
// goes down in gullies into a sea of cloud, on the right into the bowl, green at the bottom, water winding round the rock
// with the tree. The sun stands straight ahead. Nothing grows up here: worn slabs of stone, heaped to both sides, are the edge.
//
//   yield* rim(W, b0, b1, { tree, rain, path, autumn, heath, lay, tilt })     tree: which beat the rock with the tree lies beside (the middle)     rain: true     path, track: the colour of the trodden way and of the line's own track on it     autumn: the bowl gold and brown (as in crater.js)
//     heath: (x, z, c) => the colour of what grows on the crest: short grass combed by the wind instead of bare stone     lay: (W, b0, b1) => lays a way of your own instead of the trodden one
//     tilt: how far every piece of broken stone leans out of the wall (1). Under a high sun that runs along the wall take less, or the pieces are black or bright by turns, like the coat of a soldier (and with less of it what lies between the fans is not so dark)
//     meadow: the two greens of the bottom, light and dark     haze: 0..1, thin mist that lies in the bowl here and there and drifts
//   The hour comes from the light: gold, twilight, afterglow, festival; with rain: mist (lights.js). Any length: a longer stay, a longer bowl.
//   Gives back { L, H(x, z), C, sea, skyline, crest }: L.bank(b, r) for things of your own, how high the ground, where the tree is, the clouds; skyline: all that lies
//   outside, the clouds and the far mountains, for a place that shows something else there; crest(s, w) -> [x, z]: s metres
//   round the ring from the middle of the way, further on is more, and w metres out from the inner edge (less than 0: down into the bowl)
import * as THREE from 'three';
import { mesh, once } from 'models/core.js';
import { planesGeo, rockFinish } from 'models/rocks.js';
import { own, ring, wave, rng, clamp, smooth, lerp, PI, TAU, S2 } from './land.js';
import { groundMat } from '../engine/ground.js';
import { SKY, water } from '../engine/skies.js';
import { cloudSea, cloudLand, puffs } from '../engine/cloudsea.js';
import { ranges } from './far.js';
import { shintai } from './shintai.js';
import { motes, rain } from './air.js';
import { way } from './way.js';
import { pictures, surface } from './pictures.js';

const [STONE, STONE_N] = await pictures(['stone', 'stone_n']), GRAIN = () => once('rim grain', () => ({ tSt: { value: surface(STONE, { colour: true }) }, tStN: { value: surface(STONE_N) } }));

const { abs, min, max, hypot, sin, cos, atan2, floor } = Math;
// numbers strung on a line, and a soft curve through them: 0..1
const hash = (i, k) => { const q = sin(i * 127.1 + k * 311.7) * 43758.5453; return q - floor(q); }, KEPT = new Map(), kept = (k) => { let T = KEPT.get(k); if (!T) { KEPT.set(k, T = new Float64Array(2048)); for (let i = 0; i < 2048; i++) T[i] = hash(i - 1024, k); } return T; };      // (kept: each number is asked for some hundred times)
let lastK = NaN, lastT = null; const line = (x, k) => { const i = floor(x), f = x - i, j = i + 1024; if (j < 0 || j > 2046) return lerp(hash(i, k), hash(i + 1, k), f * f * (3 - 2 * f)); if (k !== lastK) { lastT = kept(k); lastK = k; } return lerp(lastT[j], lastT[j + 1], f * f * (3 - 2 * f)); };
export { line };

// ---------------------------------------------------------------- the ground's own paint
// uv: how far along the crest, how far across it (metres), so that whatever the rain has washed runs straight down every wall.
// The vertex colour says which side of a gully we are on; where it is green it is the meadow. Here: finer runnels, rubble
// caught in them, and on the crest itself bare slabs with grit between
const WEATHER = `{ vec3 gn = normalize(cross(dFdx(vGp), dFdy(vGp))); float steep = smoothstep(0.975, 0.87, abs(gn.y)), green = smoothstep(0.02, 0.09, c.g - c.r), near = 1.0 - smoothstep(42.0, 100.0, length(vViewPosition)); vec2 q = vRun;
    // the walls are loose earth that has slid: broad fans that open on the way down, each leaning a little its own way, dark
    // where the gully between two of them is, and all over them clods and stones, coarser near us
    float here = 1.0 - smoothstep(55.0, 150.0, length(vViewPosition)), w1 = gN(vec2(q.x * 0.055 + 40.0, q.y * 0.03 + 40.0)), sl = q.x + q.y * (w1 - 0.5) * 1.5; float fan = gN(vec2(sl * 0.085 + 60.0, q.y * 0.020 + 60.0)), run = gN(vec2(sl * 0.30 + 2.0 * w1 + 60.0, q.y * 0.055 + 60.0)), thin = gN(vec2(sl * 0.95 + 90.0, q.y * 0.16 + 90.0));
    float rub = gN(vec2(q.x * 0.55 + 70.0, q.y * 0.42 + 70.0)) * 0.55 + gN(vec2(q.x * 1.5 + 70.0, q.y * 1.15 + 70.0)) * 0.45, clod = gN(vec2(q.x * 3.1 + 30.0, q.y * 2.4 + 30.0));
    float l = fan * 0.30 + run * 0.24 + thin * 0.22 + rub * 0.24; vec3 wall = c * mix(mix(vec3(0.66, 0.58, 0.70), vec3(0.52, 0.43, 0.60) * (1.5 - 0.5 * rLean), here), vec3(1.16, 1.10, 1.00), smoothstep(0.38, 0.58, l));
    // (where grass grows on the crest, bare rock comes through it on the steep: grey, not the colour of the grass)
    if (rHeath > 0.5) { float red = smoothstep(1.45, 2.4, c.r / max(c.g, 0.002)) * (0.45 + 0.55 * smoothstep(0.34, 0.58, gN(q * vec2(0.24, 0.13) + 27.0))); wall = mix(wall, vec3(0.30, 0.255, 0.262) * (0.62 + 0.9 * dot(c, vec3(0.3, 0.6, 0.1))) * mix(vec3(0.74, 0.70, 0.80), vec3(1.22, 1.16, 1.08), smoothstep(0.38, 0.58, l)), red); }
    wall *= mix(1.0, 0.80 + 0.32 * smoothstep(0.34, 0.62, rub * 0.6 + clod * 0.4), 0.8);
    { // (which way along and across the crest run on the ground, so that the light falls right on every clod)
      vec2 qx = dFdx(q), qy = dFdy(q), px_ = dFdx(vGp.xz), py_ = dFdy(vGp.xz); float dt = qx.x * qy.y - qx.y * qy.x; dt = abs(dt) < 1e-9 ? 1e-9 : dt; vec2 al = normalize((px_ * qy.y - py_ * qx.y) / dt + 1e-5), ac = normalize((py_ * qx.x - px_ * qy.x) / dt + 1e-5);
      float rn2 = gN(vec2((sl + 1.2) * 0.30 + 2.0 * w1 + 60.0, q.y * 0.055 + 60.0)); bump += al * (rn2 - run) * 1.7 * steep;
      // broken stone: every piece a flat face that leans its own way, big ones and small ones between them, a dark joint round each
      if (here * steep > 0.02) for (int n = 0; n < 2; n++) { vec2 g = vec2(sl, q.y) * (n == 0 ? vec2(0.62, 0.50) : vec2(1.9, 1.55)) + float(n) * 17.0 + 60.0 + 0.5 * vec2(gN(q * 1.1 + 40.0), gN(q * 1.1 + 57.0)), i = floor(g), f = g - i; float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
        for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { vec2 k = vec2(float(a), float(b)), o = k + 0.15 + 0.7 * vec2(gH(i + k + 3.0), gH(i + k + 11.0)) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; id = i + k; } else if (d < d2) d2 = d; }
        float gap_ = sqrt(d2) - sqrt(d1), on = here * (n == 0 ? smoothstep(0.30, 0.55, gN(q * 0.13 + 33.0)) : 0.75) * step(0.22, gH(id + 71.0)); vec2 le = vec2(gH(id + 21.0), gH(id + 37.0)) - 0.5;
        wall *= mix(1.0, (0.88 + 0.22 * gH(id + 51.0)) * (0.78 + 0.22 * smoothstep(0.02, 0.20, gap_)), on); bump += (al * le.x + ac * (le.y - 0.10)) * 1.25 * rLean * on * steep; } }
    // (within a stone's throw the rock has a skin: grain, chips and hairline cracks out of a picture of broken stone, one print of it over another so that neither is seen to repeat)
    { float skin = here * here * steep; vec2 qa = q * 0.21, qb = vec2(q.y, -q.x) * 0.083 + 0.37; vec3 sa = texture2D(tSt, qa).rgb, sb = texture2D(tSt, qb).rgb; float lum = dot(sa, vec3(0.2)) + dot(sb, vec3(0.133)); wall *= mix(1.0, clamp(pow(lum / 0.531, 1.35), 0.35, 1.7), 0.9 * skin); vec2 na = texture2D(tStN, qa).xy * 2.0 - 1.0, nb = texture2D(tStN, qb).xy * 2.0 - 1.0; bump += ((dFdx(q.x) == 0.0 && dFdy(q.x) == 0.0) ? vec2(0.0) : vec2(na.x + 0.6 * nb.y, na.y - 0.6 * nb.x)) * 0.55 * skin; }
    // the crest: grit and bare rock, flat stones lying about on it, close together here, hardly any there
    float patch_ = gN(p * 0.13 + 9.0), grain = gN(p * 5.1) * 0.5 + gN(p * 2.1) * 0.5; vec3 top = c * (0.74 + 0.36 * gN(p * 0.33) + 0.20 * patch_) * mix(vec3(1.0), mix(vec3(0.80, 0.74, 0.80), vec3(1.20, 1.16, 1.08), smoothstep(0.30, 0.70, grain)), near);
    if (near > 0.01 && steep < 0.99 && rHeath < 0.5) for (int n = 0; n < 2; n++) { float z = n == 0 ? 0.62 : 1.55; vec2 g = p * z + float(n) * 13.0 + 0.14 * vec2(gN(p * 1.3), gN(p * 1.3 + 17.0)), i = floor(g), f = g - i - 0.5; float id = gH(i + 5.0), t = gH(i + 23.0) * 6.283, size = 0.20 + 0.26 * gH(i + 47.0);
      vec2 o = f - (vec2(gH(i + 3.0), gH(i + 11.0)) - 0.5) * (0.9 - 2.0 * size), k = vec2(cos(t) * o.x + sin(t) * o.y, cos(t) * o.y - sin(t) * o.x) * vec2(1.0, 1.35); float th = atan(k.y, k.x), d = length(k) * (1.0 + 0.10 * cos(th * 5.0 + id * 9.0) + 0.06 * cos(th * 3.0 + id * 20.0)) / size;
      float on = step(id, 0.18 + 0.75 * smoothstep(0.35, 0.68, patch_)) * near; vec3 st = c * mix(vec3(0.92, 0.88, 0.93), vec3(1.22, 1.16, 1.09), gH(i + 71.0)) * (0.90 + 0.20 * grain);
      top *= 1.0 - 0.24 * on * (1.0 - smoothstep(0.98, 1.20, d)); top = mix(top, st, on * (1.0 - smoothstep(0.93, 1.0, d))); bump -= normalize(o + 1e-4) * 0.42 * on * smoothstep(0.62, 0.95, d) * (1.0 - smoothstep(0.98, 1.06, d)) * (1.0 - steep); }
    // or grown over: the short grass of a high ridge, cushion by cushion, every blade of it laid over by the wind that comes up from the clouds; worn down to the grit in patches.
    // (a cushion is dark at its root and bright at its tips, and the tips end blade by blade over the root of the next one: with an even edge they looked like the scales of a fish)
    if (rHeath > 0.5 && steep < 0.99) { vec2 wp = p + 1.3 * vec2(gN(p * 0.21), gN(p * 0.21 + 23.0)), wq = vec2(dot(wp, vec2(-0.23, 0.97)), dot(wp, vec2(0.97, 0.23))), cu = wq * vec2(0.95, 1.7) + 0.7 * vec2(gN(p * 1.1 + 3.0), gN(p * 1.1 + 31.0)); float c1 = gN(wq * vec2(0.9, 8.5)), c2 = gN(wq * vec2(2.3, 21.0)); cu.x += (1.3 * (c1 - 0.5) + 0.8 * (c2 - 0.5)) * near; vec2 ci = floor(cu), cf = cu - ci; float hd = 9.0, hv = 0.0; vec2 ho = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 n_ = vec2(float(i), float(j)), o_ = n_ + 0.15 + 0.7 * vec2(gH(ci + n_ + 7.0), gH(ci + n_ + 19.0)) - cf; float d_ = length(o_) / (0.62 + 0.5 * gH(ci + n_ + 43.0)); if (d_ < hd) { hd = d_; hv = gH(ci + n_ + 61.0); ho = o_; } }
      float comb = c1 * 0.55 + c2 * 0.45, head = 1.0 - smoothstep(0.10, 1.0, hd), tip = smoothstep(-0.7, 0.7, ho.x), bare = smoothstep(0.68, 0.80, gN(p * 0.17 + 51.0) * 0.6 + gN(p * 0.9 + 5.0) * 0.4);
      vec3 h = c * mix(1.0, (0.56 + 0.40 * tip + 0.18 * head) * (0.78 + 0.42 * hv), near) * mix(1.0, 0.58 + 0.84 * comb, near) * (0.78 + 0.44 * gN(p * 0.27 + 12.0)), grit = vec3(0.105, 0.085, 0.090) * (0.6 + 0.8 * grain) * (0.8 + 0.4 * step(0.72, gH(floor(p * 3.0))));
      top = mix(h, grit, 0.8 * bare); bump += vec2(-0.23 * ho.x + 0.97 * ho.y, 0.97 * ho.x + 0.23 * ho.y) * (1.0 - head) * 0.2 * near * (1.0 - bare); }
    // the meadow: a bog of tussocks, each lit on its head and dark round its foot; sedge gone yellow in broad patches, wet moss between, a trodden thread of bare earth here and there
    vec3 g = c * (0.74 + 0.42 * gN(p * 0.19) + 0.30 * gN(p * 0.71)) * mix(vec3(0.78, 0.94, 0.94), vec3(1.16, 1.06, 0.78), gN(p * 0.06));
    if (green > 0.01) { float gw = max(length(fwidth(p)), 1e-3), f1 = 1.0 - smoothstep(0.35, 1.3, gw), f2 = 1.0 - smoothstep(0.15, 0.55, gw); vec2 tq = p * 0.78 + 1.5 * vec2(gN(p * 0.5 + 3.0), gN(p * 0.5 + 31.0)) + 0.5 * vec2(gN(p * 1.9 + 13.0), gN(p * 1.9 + 41.0)), ti = floor(tq), tf = fract(tq); float td = 9.0, th_ = 0.0; vec2 to_ = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 n_ = vec2(float(i), float(j)), o_ = n_ + 0.15 + 0.7 * vec2(gH(ti + n_ + 7.0), gH(ti + n_ + 19.0)) - tf; float r_ = 0.62 + 0.5 * gH(ti + n_ + 43.0), d_ = length(o_) / r_; if (d_ < td) { td = d_; th_ = gH(ti + n_ + 61.0); to_ = o_; } }
      float head = 1.0 - smoothstep(0.10, 1.0, td), sedge = smoothstep(0.46, 0.66, gN(p * 0.045 + 70.0) * 0.7 + gN(p * 0.21 + 20.0) * 0.3), blade = gN(p * vec2(6.0, 3.1)), bog = smoothstep(0.60, 0.74, gN(p * 0.10 + 90.0)) * (1.0 - sedge);
      float lum = dot(g, vec3(0.3, 0.6, 0.1)); g = mix(g, lum * vec3(1.62, 1.22, 0.56), 0.62 * sedge); g = mix(g, lum * mix(vec3(2.05, 1.40, 0.42), vec3(2.10, 0.98, 0.40), smoothstep(0.42, 0.72, gN(p * 0.035 + 11.0))) * 2.3, 0.9 * rFall); g = mix(g, lum * vec3(0.62, 0.78, 0.66), 0.5 * bog); g *= mix(1.0, mix(0.80, 1.20, head) * (0.74 + 0.52 * th_), 0.95 * f1); g *= mix(1.0, 0.80 + 0.40 * blade, f2); bump += to_ * (1.0 - head) * 0.6 * f1 * green * (1.0 - steep); }
    c = mix(mix(top, wall, steep), g, green * (1.0 - 0.7 * steep)); rough = 0.95; }`;
// In the rain mist stands at the foot of the walls and creeps over the meadow, lit as the clouds are. (On a clear day it only made the bowl look out of focus)
const MIST = `{ float rLow = 0.85 * (1.0 - smoothstep(0.02, 0.20, rSun.y)); vec2 mq = vGp.xz * vec2(0.0105, 0.0135) + vec2(rT * 0.0035, 0.0) + 300.0; float t1 = gN(mq * 2.3 + 40.0), a = 0.62 * gN(mq + 0.35 * t1) + 0.26 * gN(mq * 3.1 + 0.8 * t1 + vec2(rT * 0.004, 9.0)) + 0.12 * gN(mq * 8.3 + vec2(rT * 0.01, vGp.y * 0.09));
    float k = smoothstep(0.47, 0.80, a) * smoothstep(-9.0, -30.0, vGp.y + 7.0 * t1) * smoothstep(30.0, 90.0, length(vViewPosition)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(mix(rHor, rLit, 0.15) * 0.94, mix(rSh, rHor, 0.25) * 1.15, rLow), k * rK); }`;      // (rLow: when the sun is low the bowl lies in shade, and so does the mist)
// (autumn: how far the meadow has turned, 0..1. tall: a wall of so many times the rim's own height, seen from its foot: what lies slanting on a low wall would twist into rings on a high one)
// (gold: the walls in the last sun, as the film draws them: broad gullies that stand violet in their own shade, the ribs between them pale gold)
const GILT = WEATHER.replace('vec3(0.66, 0.58, 0.70), vec3(0.52, 0.43, 0.60) * (1.5 - 0.5 * rLean)', 'vec3(0.40, 0.35, 0.52), vec3(0.50, 0.40, 0.55) * (1.5 - 0.5 * rLean)').replace('vec3(1.16, 1.10, 1.00), smoothstep(0.38, 0.58, l)', 'vec3(1.26, 1.18, 1.04), smoothstep(0.36, 0.60, l)').replace('fan * 0.30 + run * 0.24 + thin * 0.22 + rub * 0.24', 'fan * 0.40 + run * 0.32 + thin * 0.10 + rub * 0.18');
export const ground = (wet, autumn, heath, tilt, tall = 1, gold = 0) => { const m = groundMat(gold ? GILT : tall > 1 ? WEATHER.replace('sl = q.x + q.y * (w1 - 0.5) * 1.5', `sl = q.x + q.y * (w1 - 0.5) * ${(1.5 / tall ** 2).toFixed(3)}`).replace(/2\.0 \* w1/g, `${(2 / tall).toFixed(3)} * w1`) : WEATHER, { name: gold ? 'weathered in the last sun' : tall > 1 ? 'weathered high wall' : wet ? 'weathered in rain' : autumn ? 'weathered in autumn' : 'weathered', uniforms: { ...GRAIN(), rFall: { value: +autumn }, rHeath: { value: heath ? 1 : 0 }, rLean: { value: tilt }, rT: SKY.t, rLit: SKY.lit, rHor: SKY.hor, rSh: SKY.sh, rSun: SKY.sunV, rK: { value: 0.6 } } }), base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSt, tStN; uniform float rT, rK, rFall, rHeath, rLean; uniform vec3 rLit, rHor, rSh, rSun;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (wet ? MIST : '')); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRun = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun;'); }; return m; };

// ---------------------------------------------------------------- the stones: flat slabs, broken along their beds and worn round
// kind: which one; fine: how many corners round it. Each leans in its own way, so that a heap is a heap
const SLABS = [[0.36, 1.25, 0.9, 0.12], [0.30, 1.05, 1.15, -0.18], [0.44, 1.0, 0.85, 0.24], [0.25, 1.3, 0.8, -0.09], [0.52, 0.9, 0.95, -0.28], [0.33, 1.15, 1.0, 0.36]];
const slabGeo = (kind, fine) => { const r = rng(900 + kind * 17), [h, w, d, lean] = SLABS[kind], pl = [[0.05, 1, 0.04, h], [0, -1, 0, h * 1.1]], n = 6 + kind % 3;
  for (let i = 0; i < n; i++) { const a = (i + 0.5 * r()) / n * TAU, c = cos(a), s = sin(a), R = hypot(c * w, s * d) * (0.88 + 0.2 * r()); pl.push([c, 0.12 * (r() - 0.3), s, R]); if (i % 2) pl.push([c * 0.62, 0.78, s * 0.62, 0.62 * R + 0.60 * h]); }
  const g = planesGeo(pl.map(([x, y, z, q]) => { const l = hypot(x, y, z); return [x / l, y / l, z / l, q / (l > 1.05 || l < 0.95 ? l : 1)]; }), fine, Math.round(fine * 0.6), 20); g.rotateZ(lean).rotateX(lean * 0.6 * (kind % 2 ? 1 : -1)); return g; };
// (old: grey, with lichen on it, as stones are that lie in grass)
export const slab = (kind, fine, old = false) => { const o = mesh(once('rimslab' + kind + '.' + fine, () => slabGeo(kind, fine)), once('rimslabmat' + kind % 3 + old, () => rockFinish(new THREE.MeshStandardMaterial({ color: (old ? [0x968a8a, 0x82787c, 0xa3978f] : [0xd2b594, 0xbca188, 0xdcc2a0])[kind % 3], vertexColors: true, roughness: 0.92 }), { dust: old ? 0x8d8a6c : 0xd6bda2, dustK: old ? 0.45 : 0.30, crack: 0x4a3a3c, bump: old ? 0.8 : 0.45, size: 4.6, low: 1.2 }))); o.name = 'stone'; return o; };

export function* rim(world, b0, b1, { tree = (b0 + b1) / 2, rain: wet = false, sea: clouds = {}, path = 0xf2d9bc, track, autumn = false, heath = null, lay = null, tilt = 1, until = null, meadow: floor_ = [0x7f9158, 0x365a4c], haze = 0 } = {}) {
  const O = own(world, b0, b1, 0), { W, B0, B1, midline, corners, t, u } = O, r = rng(31), L = midline(B0, B1, { w: 5, more: 34 }), MID = (B0 + B1) / 2, RATE = 5.8167, half = (B1 - B0) / 2 * RATE;
  // The bowl is a ring: two straight sides and a round end each, WIDE across to the middle, the middle OFF metres right of the
  // way. Whatever is on the ground is measured along the ring (s, 0 beside the way's middle) and across it (w, 0 at the inner
  // edge, outward positive), so gullies run straight down and the corners of the ground follow them
  const WIDE = 150, OFF = 154.5, SEG = max(60, half + 6), HALF = 2 * SEG + PI * WIDE, c0 = L.mid(MID);
  // (the middle of the way wanders; near it the crest goes along, further off the ring stands still. Beyond the two ends of the way there is nothing to follow: a way that is over runs straight on for ever, and would pull the ring apart)
  const N = 2 * Math.ceil((half + 190) / 2), wander = Float32Array.from({ length: N + 1 }, (_, i) => { const m = L.mid(clamp(MID + (i - N / 2) * 2 / RATE, B0 - 3, B1 + 3)); return (m.z - c0.z - (m.x - c0.x)) * S2; });
  let k0 = 0, k1 = 0, kn = 0; for (let i = 0; i <= N; i++) { const a = (i - N / 2) * 2; if (abs(a) < half) { k0 += wander[i]; k1 += a * wander[i]; kn += a * a; } } k0 /= half + 1e-6; k1 /= kn || 1; const mean = (a) => k0 + k1 * clamp(a, -half, half), off = (a) => { const q = clamp(a / 2 + N / 2, 0, N - 0.001), i = floor(q); return lerp(wander[i], wander[i + 1], q - i) - mean(a); }, hold = (v) => 1 - smooth((abs(v) - 20) / 78);
  const place = (a, q) => { const m = mean(a), o = off(a); let v = q; for (let i = 0; i < 9; i++) v = q + o * hold(v); v += m; return [c0.x + (a - v) * S2, c0.z + (a + v) * S2]; };
  const find = (x, z) => { const a = (x - c0.x + z - c0.z) * S2, v = (z - c0.z - x + c0.x) * S2 - mean(a); return [a, v - off(a) * hold(v)]; };
  const round = (f) => (s, ...o) => { const e = HALF - 30; if (abs(s) < e) return f(s, ...o); const k = smooth((s > 0 ? s - e : s + HALF + 30) / 60), v = s > 0 ? s : s + 2 * HALF; return lerp(f(v, ...o), f(v - 2 * HALF, ...o), k); };
  const beside = (s) => 1 - smooth((abs(s) - half - 12) / 46), edge = round((s) => lerp(5 * (line(s / 46, 3) - 0.5), 2.4 * (line(s / 11, 4) - 0.5) + 1.2 * (line(s / 4.1, 5) - 0.5), beside(s))), flat = round((s) => lerp(3.0, 8.2, beside(s)) + 1.6 * (line(s / 8, 6) - 0.5) + 0.9 * (line(s / 3.1, 7) - 0.5));
  // (the far side is shorter than ours: both its corners stand in the picture, and it reads as round)
  const DRAWN = 0.85, draw = (q) => 1 + DRAWN * clamp((q - 8) / (2 * OFF)) ** 1.2;
  const toRing = (a0, q) => { const a = a0 * draw(q), c = clamp(a, -SEG, SEG), dx = a - c, dy = q - OFF, R = hypot(dx, dy); let s; if (dx === 0) s = dy < 0 ? a : a < 0 ? -HALF + SEG + a : HALF - SEG - a; else s = Math.sign(dx) * (SEG + WIDE * (atan2(dy, abs(dx)) + PI / 2)); return [s, R - WIDE - edge(s)]; };
  const fromRing = (s, w) => { const [a, q] = ringAt(s, w); return [a / draw(q), q]; }, ringAt = (s, w) => { const R = WIDE + edge(s) + w, k = Math.sign(s) || 1, l = abs(s); if (l <= SEG) return [s, OFF - R]; if (l >= HALF - SEG) return [k * (HALF - l), OFF + R]; const f = (l - SEG) / WIDE - PI / 2; return [k * (SEG + cos(f) * R), OFF + sin(f) * R]; };

  // gullies: how far the wall stands back or comes forward at s; they shift a little on the way down, as water does
  const ridge = (x, k) => { const v = abs(line(x, k) - line(x + 0.5, k + 9)) * 2; return min(1, v); };
  const rib = round((s, d) => { const m = (line(s / 41, 11) - 0.5) * d * 1.1; return 1.15 * (ridge((s + m) / 15, 12) - 0.42) + 0.6 * (ridge((s + m) / 5.6, 13) - 0.4) + 1.1 * (line((s + m) / 33, 14) - 0.5); });
  const soft = (a, b) => { const h = clamp(0.5 + (b - a) / 6); return max(0, lerp(b, a, h) - 1.5 * h * (1 - h)); };
  const fall = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 1.75;
  // hard beds stand out of the wall as ledges, soft ones wear back between them: steps, each running a way along the wall and
  // breaking off. The crest itself, away from the path, goes up and down against the sky
  const ledge = round((s, k) => { const q = k * 5.2 + 1.1 * (line(s / 27, 41) - 0.5) + 0.35 * (line(s / 7, 42) - 0.5), i = floor(q), f = q - i, hold = smooth((line(s / 13 + i * 7.7, 43) - 0.22) * 4); return (smooth((f - 0.42) / 0.5) - f) / 5.2 * hold * smooth(k * 7) * smooth((1 - k) * 7); });
  const crest = round((s) => (1 - beside(s)) * (2.4 * (line(s / 61, 44) - 0.4) + 1.1 * (line(s / 17, 45) - 0.5) + 0.7 * (line(s / 5.3, 46) - 0.5)));
  const DEEP = 34, WALL = 50, OUT = 104, DOWN = 47, FOOT = WALL + 5;
  // the meadow at the bottom: the river comes in at one end, parts round the tree and goes out at the other; brooks run to it
  const [tx, tz] = (() => { const c = L.bank(u(tree), OFF + 10); return [c.x, c.z]; })(), [ta, tq] = find(tx, tz);
  const RIVER = [[[-34, 5], [-29, -2], [-23, -13], [-12, -22], [2, -25], [15, -20], [24, -9], [30, 3], [39, 9]], [[-29, -2], [-27, 9], [-17, 20], [-2, 24], [13, 22], [23, 14], [30, 3]], [[2, -25], [9, -29], [20, -31], [31, -27]], [[-34, 5], [-40, 14], [-52, 17]], [[39, 9], [47, 19], [60, 22]], [[-23, -13], [-31, -21], [-43, -24], [-58, -23]]], BROAD = [5.6, 3.8, 0.9, 0.8, 0.9, 0.9], WET = 1.5;
  const brook = (a) => 9 * sin(a / 17) + 5 * sin(a / 7.3 + 1), wet_ = (a, q) => { const x = (a - ta) / WET, y = (q - tq) / WET; let d = 99; RIVER.forEach((l, j) => { for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], ex = bx - ax, ey = by - ay, f = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)); d = min(d, hypot(x - ax - ex * f, y - ay - ey * f) - BROAD[j] * (0.55 + 0.95 * line((x + y * 0.6) / 9, 20 + j))); } });
    const l = abs(x) - 34; if (l > 0) d = min(d, abs(y - (x < 0 ? 5 : 9) - (brook(x) - brook(Math.sign(x) * 34)) * smooth(l / 14)) - 2.6 * (0.6 + 0.8 * line(x / 11, 30))); d *= WET; return d + 1.1 * (wave(a, q, 0.42, 3) - 0.5) + 0.5 * (wave(a, q, 1.1, 6) - 0.5); };
  const meadow = (a, q, x, z) => { const d = wet_(a, q), g = 0.35 + 0.9 * wave(x, z, 0.11, 4) + 0.3 * wave(x, z, 0.31, 1); return lerp(-0.9, g, smooth((d + 0.7) / 2.0)); };
  // the lay of the land in the ring's own measure, and what a place is made of: rib, how far down (0..1), inside or out
  const gapAt = (x, z) => { const g = W.gap(x, z); if (g > 30) return g; const k = 2.6, m = (g * 2 + W.gap(x + k, z) + W.gap(x - k, z) + W.gap(x, z + k) + W.gap(x, z - k)) / 6; return lerp(min(g, m), m, smooth((g - 3) / 4)); };
  const high = (s, w, a, q, x, z, o) => { const top = flat(s); let y = 0; o.k = 0; o.g = 0; o.rib = 0;
    // (the way of the places before and after this one runs on over here: the ground does not follow it there, or a wall would stand out of the slope)
    const over = smooth((abs(a) - half - 18) / 26), gap = abs(q) < 46 && over < 1 ? lerp(gapAt(x, z), 99, over) : 99, keep = gap - 3.3 - 1.5 * line(a / 5 + q / 7, 8);
    if (w < 0) { const d = soft(-w, keep), v = rib(s, d); o.rib = v; const f = d + 3.0 * v * smooth(d / 5) * (1 - smooth((d - WALL * 0.7) / 16)); o.k = fall(f / WALL); o.led = ledge(s, o.k); o.k += 0.16 * o.led; o.g = smooth((d - WALL * 0.84 - 4 * v - 5 * (line(s / 9, 15) - 0.5)) / 5); y = -DEEP * o.k + (d > WALL * 0.78 ? smooth((d - WALL * 0.78) / 10) * meadow(a, q, x, z) : 0); }
    else if (w > top) { const d = soft(w - top, keep), v = rib(s + 400, d); o.rib = v; o.k = 1 - (1 - clamp((d + 2.7 * v * smooth(d / 6)) / OUT)) ** 1.35; y = -DOWN * o.k; }
    const rough = smooth((gap - 2.6) / 3) * (1 - o.k); return y + (1 - o.k) ** 1.5 * crest(s) + rough * (0.34 * (wave(x, z, 0.62, 2) - 0.42) + 0.22 * (wave(x, z, 1.5, 7) - 0.5)) * (o.g > 0.5 ? 0 : 1); };
  const tmp = {}, H = (x, z) => { const [a, q] = find(x, z), [s, w] = toRing(a, q); return high(s, w, a, q, x, z, tmp); };

  // ---- the ground: a net whose lines run along the crest and down the gullies, close beside the way, wide on the far side
  const TAN = new THREE.Color(0xe2cfa6), BROWN = new THREE.Color(0xb59c82), SHADE = new THREE.Color(0x7c6a74), CREST = new THREE.Color(0xc4a68c), GREEN = new THREE.Color(floor_[0]), DARK = new THREE.Color(floor_[1]), MUD = new THREE.Color(0x8f8a66), col = new THREE.Color();
  const tone = (s, w, a, q, o, x, z) => { col.copy(CREST).lerp(BROWN, 0.4 * line(s / 6 + w * 0.2, 16)); if (heath) heath(x, z, col); const k = smooth(o.k * 9 - (heath ? 0.5 * line(s / 7, 48) : 0)); if (k > 0) { const v = smooth(o.rib * 0.75 + 0.42); _c.copy(SHADE).lerp(BROWN, smooth(v * 2)).lerp(TAN, smooth(v * 2 - 0.9)); _c.lerp(BROWN, 0.35 * line(s / 31, 17)); col.lerp(_c, k); }
    if (o.g > 0) { const d = wet_(a, q); _c.copy(GREEN).lerp(DARK, clamp(0.25 + 0.75 * smooth((line(a / 31 + q / 90, 18) * 0.5 + line(q / 9 + a / 60, 19) * 0.5 - 0.34) * 4) + 0.5 * smooth(1 - d / 5))).lerp(MUD, 0.55 * smooth(1 - abs(d - 0.2) / 1.0)); col.lerp(_c, o.g); } return col; }, _c = new THREE.Color();
  const mat = ground(wet, autumn, heath, tilt, 1, haze), net = (P, C, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = 'crater rim'; return o; };
  const RO = [108, 84, 66, 53, 43, 35, 29, 24, 20, 17, 14.4, 12.2, 10.3, 8.6, 7, 5.6, 4.3, 3.1, 2, 1], RI = Array.from({ length: 26 }, (_, i) => 0.7 + (FOOT - 0.7) * (i / 25) ** 1.35), RP = 8;
  { const S = []; for (let s = -HALF; s < HALF - 0.4; s += abs(s) < half + 34 ? 1.15 : 2.4) S.push(s); S.push(HALF); const n = RO.length + RP + 1 + RI.length, PATCH = 48;
    for (let i0 = 0; i0 < S.length - 1; i0 += PATCH) { const i1 = min(S.length - 1, i0 + PATCH), P = [], C = [], U = [], I = [], far = 1 - beside(S[i0 + ((i1 - i0) >> 1)]);
      // (one column more at either end, only for the normals, so that no seam shows)
      const col0 = max(0, i0 - 1), col1 = min(S.length - 1, i1 + 1); for (let i = col0; i <= col1; i++) { const s = S[i], top = flat(s); for (let j = 0; j < n; j++) { const w = j < RO.length ? top + RO[j] : j <= RO.length + RP ? top * (1 - (j - RO.length) / RP) : -RI[j - RO.length - RP - 1], [a, q] = fromRing(s, w), [x, z] = place(a, q), o = {}, y = high(s, w, a, q, x, z, o); P.push(x, y, z); tone(s, w, a, q, o, x, z).toArray(C, C.length); U.push(s, w); } }
      for (let i = 0; i < col1 - col0; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; if ((i + j) % 2) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b + 1, b, a, a + 1, b + 1); }
      const o = net(P, C, U, I), K = [], lo = (i0 - col0), hi = lo + (i1 - i0); for (let i = lo; i < hi; i++) for (let j = 0; j < n - 1; j++) K.push(...I.slice((i * (n - 1) + j) * 6, (i * (n - 1) + j) * 6 + 6)); o.geometry.setIndex(K); W.add(o); if (i0 % (PATCH * 3) === 0) yield; } }
  // (the bottom: an even net of its own, finest round the tree)
  { const A = [], q0 = OFF - WIDE + FOOT - 5, q1 = OFF + WIDE - FOOT + 5, Q = Array.from({ length: Math.ceil((q1 - q0) / 2) + 1 }, (_, i) => q0 + i * 2), end = SEG + WIDE - FOOT + 5; for (let a = -end; a < end;) { A.push(a); a += lerp(2, 4, smooth((abs(a - ta) - 110) / 60)); } A.push(end); const P = [], C = [], U = [], I = [], m = Q.length;
    for (const a of A) for (const q of Q) { const [x, z] = place(a, q), [s, w] = toRing(a, q), o = {}, y = high(s, w, a, q, x, z, o); P.push(x, y, z); tone(s, w, a, q, o, x, z).toArray(C, C.length); U.push(a, q); }
    const inn = (i, j) => { const [, w] = toRing(A[i], Q[j]); return w < 1.4 - FOOT; }; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < m - 1; j++) if (inn(i, j) || inn(i + 1, j) || inn(i, j + 1) || inn(i + 1, j + 1)) { const a = i * m + j, b = a + m; I.push(a, b + 1, b, a, a + 1, b + 1); } const o = net(P, C, U, I); o.name = 'crater floor'; W.add(o); } yield;
  if (lay) lay(world, b0 - 2, b1 + 1); else way(world, b0 - 2, b1 + 1, { kind: 'rock', tint: path, line: track });

  // clouds and far mountains go along with whoever walks here: they have no end
  const [cx, cz] = place(0, OFF), lean = hypot(1, k1), ax = [(1 - k1) * S2 / lean, (1 + k1) * S2 / lean], land = cloudLand(cx, cz, 2 * (SEG * S2 + WIDE + 85), H, -19), sea = cloudSea({ high: 11, ...clouds, land, bowl: { x: cx, z: cz, dx: ax[0], dz: ax[1], wide: WIDE + 3, long: (SEG + WIDE) * lean + 3 } }); sea.material.clipping = false; W.add(sea, c0.x, c0.z, { y: -19 });
  const far = ranges(W, c0.x, c0.z, -10, B0, [[640, 14, 1.3, 2], [700, 22, 1.0, 5], [760, 34, 0.7, 9]], B1, 0.85); for (const o of far) o.renderOrder -= 5;      // (before the clouds: these stand in front of them)
  const skyline = [sea, ...far]; let torn;
  const gone = until === null ? B1 + 1.5 : u(until); W.each((b) => { sea.visible = b > B0 - 2.4 && b < gone; if (!sea.visible) return;      // (until: the beat from which the next place hides all of it: this sea has no end, and its heads would come up through the ground there)
    const m = L.mid(clamp(b, B0, B1)), g = 9; sea.position.set(Math.round((m.x + 60) / g) * g, -19 - 60 * (1 - clamp((b - B0 + 2.4) / 2.4)) ** 2, Math.round((m.z + 60) / g) * g); for (const o of far) { o.position.x = m.x + 40; o.position.z = m.z + 40; } });

  for (let i = 5 * (Math.round((B1 - B0) / 5) + 1); i--;) r();      // (random numbers that something here once took: without them every stone on the crest would lie somewhere else)
  // torn pieces of the same cloud drift up the outer slope below the way: never over the way itself, and gone before one could stand in them (with haze: wide and thin, one sees the rubble through them)
  { const n = Math.round((B1 - B0) / (haze ? 1.8 : 4.5)), r = rng(77), T = Array.from({ length: n + 1 }, (_, i) => { const q = L.bank(lerp(B0 - 2, B1 + 2, (i + 0.5 * r()) / n), -(haze ? 25 + 13 * r() : 17 + 9 * r())), size = haze ? 15 + 11 * r() * r() : 9 + 11 * r() * r(); return { x: q.x, z: q.z, y: H(q.x, q.z) + 0.16 * size, size, kind: 4 + Math.floor(r() * 4), turn: (r() - 0.5) * 0.7, flip: r() < 0.5, a: haze ? 0.16 + 0.22 * r() : 0.55 + 0.4 * r() }; }), o = puffs(T, { near: [13, 30], land, name: 'torn cloud on the slope' }); o.renderOrder = 3; W.add(o); skyline.push(torn = o); }

  // and a thin mist in the bowl itself, over the water and along the foot of the wall: one sees the green through it
  if (haze) { const q = rng(1931), n = Math.round((SEG * 2 + WIDE) / 17), T = Array.from({ length: n }, (_, i) => { const a = (i + q()) / n * 2 * (SEG + WIDE * 0.6) - SEG - WIDE * 0.6, wall = q() < 0.45, [x, z] = place(a, OFF + (wall ? WIDE * (0.62 + 0.2 * q()) : (q() - 0.4) * WIDE * 1.1)), size = (wall ? 26 : 58) + (wall ? 14 : 34) * q(); return { x, z, y: -DEEP + size * 0.36 + (wall ? 2 : 0), size, kind: 4 + floor(q() * 4), turn: (q() - 0.5) * 0.3, flip: q() < 0.5, a: haze * (0.14 + 0.22 * q()) * (wall ? 0.32 : 1), go: [14, 1.5, 9], since: q() }; }), o = puffs(T, { near: [40, 90], name: 'mist in the bowl' }); o.renderOrder = 3; W.add(o); W.each((b) => { o.userData.flow = b / 90; }); skyline.push(o); }

  // the bottom of the bowl: the water stands where the ground is lower, the rock and its tree on dry ground in the middle
  const C = L.bank(u(tree), OFF + 10), size = 2 * (SEG + WIDE) + 10, pond = water(2 * (WIDE - FOOT) + 22, size - 2 * FOOT + 12, { deep: haze ? 0x7a90a0 : 0x2a5a50, clear: haze ? 0.30 : 0.62, ripple: 0.035, windy: 0.05, name: 'crater pond', extra: haze ? 'c = c * 1.22 + 0.05;' : 'c = mix(vec3(dot(c, vec3(0.32, 0.50, 0.18))), c, 0.75);' }); W.add(pond, cx, cz, { y: -DEEP - 0.15, ry: atan2(ax[0], ax[1]) });
  // low bushes and stones that rolled down, in drifts, away from the water; nothing down there is as high as the tree
  { const q0 = rng(415), bush = [0, 1, 2].map((k) => once('bowl bush ' + k + autumn, () => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, c = new Float32Array(p.count * 3), hue = (autumn ? [0xc8702c, 0xb8923a, 0x6a6a3c] : [0x4a6440, 0x5d6c3c, 0x6a6040]).map(c => new THREE.Color(c))[k]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.74 + 0.5 * wave(x * 3 + k * 9, z * 3 + y * 2, 1, k); p.setXYZ(i, x * n * 1.15, max(-0.1, y * n * 0.72), z * n * 1.15); _c.copy(hue).multiplyScalar(0.45 + 0.75 * clamp(y * 0.6 + 0.5) + 0.25 * (n - 1)).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }));
    const M = once('bowl bush mat', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), B = [[], [], []], ST = SLABS.map(() => []); for (let i = 0; i < 9000; i++) { const a = (q0() - 0.5) * 2 * (SEG + WIDE), q = OFF + (q0() - 0.5) * 2 * WIDE, c = q0(), e = q0(), [x, z] = place(a, q), [, w] = toRing(a, q); if (w > -FOOT + 2) continue; const d = wet_(a, q); if (d < 1.6 || hypot(a - ta, q - tq) < 14) continue; const n = wave(x, z, 0.055, 21); if (n < 0.50 + 0.22 * e) { if (e > 0.965) ST[i % 6].push([x, H(x, z), z, c * TAU, 0.5 + 1.2 * c * c]); continue; } B[n > 0.72 ? 2 : c < 0.6 ? 0 : 1].push([x, H(x, z) - 0.05, z, e * TAU, 0.45 + 1.0 * c * c]); }
    for (const [k, l] of B.entries()) if (l.length) for (const o of W.many(mesh(bush[k], M), l, { shadow: false })) o.name = 'bushes in the bowl'; for (const [i, l] of ST.entries()) if (l.length) W.many(slab(i, 10), l, { shadow: false }); } yield;
  const rock = shintai({ hour: wet ? 'rain' : 'brink', far: true }); rock.scale.setScalar(0.8); W.add(rock, C.x, C.z, { y: H(C.x, C.z) - 0.4 }); yield;

  // the edge: slabs heaped to both sides all along the crest, big ones below, smaller ones on them and in the gaps
  { const level = (x, z, k, most) => hypot(H(x + k, z) - H(x - k, z), H(x, z + k) - H(x, z - k)) / (2 * k) < most;
    const brink = (b, s) => { let d = 3.6; for (; d < 14; d += 0.7) { const q = L.bank(b, s * d); if (H(q.x, q.z) < -0.7) break; } return d; };
    const BIG = SLABS.map(() => []), SMALL = SLABS.map(() => []), set = (k, big, ...m) => (big ? BIG : SMALL)[k % SLABS.length].push(m);
    for (let b = B0 - 3; b < B1 + 4; b += 0.105) for (const s of [-1, 1]) { const swell = smooth((wave(b * 9, s * 50, 0.13, 1) - 0.3) * 2.2); if (r() > 0.16 + swell) continue; const q = L.bank(b, s * max(3.8, brink(b, s) + 0.9 - 2.6 * swell * r() - 1.2 * r())), k = (0.22 + 0.42 * r() ** 2.4) * (0.62 + 0.72 * swell); if (W.gap(q.x, q.z) < 2.3 + k * 1.25) continue; if (H(q.x, q.z) < -1.6) continue; if (k > 0.95 && !W.clear(q.x, q.z, { hw: k, H: k * 1.1, y: H(q.x, q.z) })) continue;
      const y = H(q.x, q.z), kind = floor(r() * 6); set(kind, k > 0.55, q.x, y + 0.16 * k, q.z, r() * TAU, k);
      for (let j = 0; j < (k > 0.6 ? 2 : k > 0.45 ? 1 : 0); j++) { const a = r() * TAU, l = k * (0.5 + 0.6 * r()), x = q.x + cos(a) * l, z = q.z + sin(a) * l, m = k * (0.42 + 0.3 * r()); if (W.gap(x, z) < 2.3 + m * 1.25 || H(x, z) < -2.2) continue; set(floor(r() * 6), m > 0.55, x, max(H(x, z) + 0.16 * m, y + k * (0.62 - 0.35 * l / k)), z, r() * TAU, m); } }
    // (the rubble: all along both edges a bank of round and broken stones, knee high here, waist high there, small ones in the gaps and trodden into the ground before it. Its own numbers: nothing else moves)
    const PILE = SLABS.map(() => []), GRIT = SLABS.map(() => []); if (!heath) { const q = rng(1207); for (let b = B0 - 3; b < B1 + 4; b += 0.034) for (const s of [-1, 1]) { const e = q(), c = q(), m = q(), t = q() * TAU, swell = smooth((wave(b * 5, s * 40, 0.21, 6) - 0.25) * 2), far = brink(b, s) + 0.7 - (0.5 + 2.3 * swell) * e ** 1.3, z = L.bank(b, s * max(3.7, far)), k = (0.13 + 0.30 * c ** 2.2) * (0.75 + 0.6 * swell) * (1.15 - 0.55 * e); if (m > 0.35 + 0.65 * swell || W.gap(z.x, z.z) < 2.3 + k * 1.3) continue; const y = H(z.x, z.z); if (y < -2.0) continue;
      PILE[floor(m * 97) % 3].push([z.x, y + k * (0.12 + 0.95 * swell * (1 - e) * (m * 7 % 1)), z.z, t, k]); }
      for (let i = 0; i < 90 * (B1 - B0); i++) { const b = B0 - 3 + q() * (B1 - B0 + 6), s = (q() < 0.5 ? -1 : 1) * (3.2 + 9 * q() ** 1.4), z = L.bank(b, s), k = 0.05 + 0.13 * q() ** 3, t = q() * TAU; if (W.gap(z.x, z.z) < 2.5 || !level(z.x, z.z, 0.4, 1.0)) continue; GRIT[i % 2].push([z.x, H(z.x, z.z) + 0.1 * k, z.z, t, k]); } }
    for (let i = 0; i < 6; i++) { if (PILE[i].length) for (const m of W.many(slab(i, 8), PILE[i], { shadow: false })) m.userData.hard = { name: 'stones at the edge' }; if (GRIT[i].length) for (const m of W.many(slab(i, 5), GRIT[i], { shadow: false })) m.userData.reach = 60; }
    // (over grass the edge is not a wall of heaped stone: a stone lies only where it can lie, and as deep as the ground falls away under it)
    const lie = (l) => heath ? l.filter(([x, , z, , k]) => level(x, z, 0.4 + 0.6 * k, 0.62)).map(([x, y, z, a, k]) => [x, y - 0.12 * k, z, a, k]) : l;
    const LOW = SLABS.map(() => []); for (let i = 0; i < 3200 * (B1 - B0) / 24; i++) { const b = B0 - 3 + r() * (B1 - B0 + 6), s = (r() < 0.5 ? -1 : 1) * (5 + 22 * r() ** 1.3), q = L.bank(b, s); if (wave(q.x, q.z, 0.2, 4) < 0.42) continue; const k = 0.14 + 0.62 * r() ** 4; if (W.gap(q.x, q.z) < 3 + k * 1.3 || !level(q.x, q.z, 0.5 + k, 1.1)) continue; LOW[i % 6].push([q.x, H(q.x, q.z) + 0.02 * k, q.z, r() * TAU, k]); }
    { for (let i = 0; i < 6; i++) { for (const m of W.many(slab(i, 16, !!heath), lie(BIG[i]))) m.userData.hard = { name: 'stones at the edge' }; for (const m of W.many(slab(i, 10, !!heath), lie(SMALL[i]))) m.userData.hard = { name: 'stones at the edge' }; if (heath) W.many(slab(i, 10, true), LOW[i].filter((_, j) => j % 4 === 0), { shadow: false }); else W.many(slab(i, 10), LOW[i].filter(o => o[4] > 0.32), { shadow: false }); }
      // (what is no larger than a fist or a head needs few faces, and is not looked for a hundred metres off)
      if (!heath) for (let i = 0; i < 3; i++) for (const m of W.many(slab(i, 6), [...LOW[i], ...LOW[i + 3]].filter(o => o[4] <= 0.32), { shadow: false })) m.userData.reach = 110; } } yield;

  // ---- what answers a tap: dust off the stone goes away with the wind, light runs out over the rock
  const air = motes(W, { colour: 0xffd9a0, seed: 4, size: 0.1, op: 0.7, drift: [0.9, 0.15, -0.5] }); if (wet) rain(W);
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: 0xffd9a8, power: 0.5, y: 0.08 }), p = q.ahead(2.4); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 20); }); }
  yield; return { L: midlineOf(L, t, u), H, C, sea, skyline, torn, crest: (s, w) => place(...fromRing(s, w)) };
}
// the middle of the way, in the song's beats again
const midlineOf = (L, t, u) => ({ mid: (b) => L.mid(u(b)), bank: (b, r) => L.bank(u(b), r), loc: (x, z) => { const q = L.loc(x, z); return { ...q, b: t(q.b) }; }, off: L.off });
