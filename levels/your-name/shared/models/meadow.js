// The grass of a Japanese hillside, river bank or field path, after the plants that really stand there: close low turf beside the way, knee-high grass with
// foxtail and mugwort in it, and susuki, taller than a child, with the silver plumes of autumn. Every tuft is a picture of some hundred leaves (places/tex/src/meadow.html),
// two triangles that turn toward us; the gusts that run over the whole land lay it over and show its paler side.
//
//   sow(W, { x0, z0, w, d, keep, tone, h, ... })        a whole meadow; grass() of places/land.js calls it
//     x0, z0, w, d   the ground it may stand on (metres of the world)      keep(x, z)   0: nothing grows here, 1, 2, 3: which of `kinds`
//     kinds          'turf' (to the ankle), 'low' (to the knee), 'tall' (to the chest), each also as [kind, how high: 1]
//     tone(x, z, c)  puts the ground's colour there into c: the grass takes it on          h(x, z)      how high the ground is
//     season         'summer', 'autumn' (plumes, straw in between), 'spring' (white silk of chigaya)
//     S: metres from one clump to the next; reach: from how many metres on there is none; size: how large a metre is (LIFE, among people); sway: 0 .. 1; bright: 1.5 where the light is low
//     silk: [1, 0.8, 0.52] plumes of gold (against a low sun) instead of silver ones
//     edge: 1.2 a closer row of turf, as many metres wide, along whatever keep() leaves out (paving, a wall)
//     flowers        { himejoon: 0.4, ... }  what blooms in it, in drifts, and how much of the ground each may take (0 .. 1). By season: spring: dandelion, clover; summer: himejoon (white,
//                    along every road), nadeshiko, clover; autumn: cosmos, nokongiku, kikyo, waremoko (dark red: by day only, at night its heads are black dots), higanbana (red, late in September)
// Where something tall would hide the line, or the way just ahead of it, lower grass grows (W.clear). Every tap sends a breath of wind through it, outward from the corner.
//   W.add(posy('cosmos', { seed: 1, size: LIFE * fits(W, 'cosmos', x, z, y) }), x, z, { y })      a handful of one flower, as wide as one's arms, no higher than the line allows (fits). closed: 0.45 it is still low in the grass and comes up with userData.react()
import * as THREE from 'three';
import { once, held, tween, ease } from './core.js';
import { pictures, cutout, filled } from '../places/pictures.js';
import { LIFE } from '../places/size.js';
import { P, beatNear } from '../engine/path.js';
import { poseAt, focusAt } from '../engine/camera.js';
import { leafMaterial, likeness, turned, levels, pile, puff, GREENS, rng, clamp, lerp, smooth, floor, round, min, max, sin, cos, TAU } from './leaves.js';

const [SHEET, SHEET_N, BLOOMS, BLOOMS_N] = await pictures(['meadow', 'meadow_n', 'wildflowers', 'wildflowers_n']);
const GRASS = filled(SHEET, 4, 4), BLOWS = filled(BLOOMS, 4, 4);
// [left, bottom, wide, high] in parts of the sheet, metres high
const CELL = Object.fromEntries([['susuki', 0, 0.5], ['plume', 1, 0.5], ['fine', 2, 0.5], ['chigaya', 3, 0.5], ['low', 0, 0.25], ['low2', 1, 0.25], ['tails', 2, 0.25], ['dry', 3, 0.25], ['turf', 0, 0], ['turf2', 1, 0], ['mugwort', 2, 0], ['lush', 3, 0]].map(([k, i, y]) => [k, [i / 4, y, 0.25, y === 0.5 ? 0.5 : 0.25, y === 0.5 ? 1.2 : 0.6]]));
// what grows together: the first ones are what is left of it from afar
const MIX = {
  summer: { turf: ['turf', 'turf2', 'turf', 'turf2', 'turf', 'low', 'turf2', 'turf'], low: ['low2', 'low', 'lush', 'tails', 'low', 'mugwort', 'low2', 'lush'], tall: ['susuki', 'lush', 'fine', 'susuki', 'low2', 'susuki', 'lush', 'fine'] },
  autumn: { turf: ['turf', 'turf2', 'turf', 'turf2', 'turf', 'dry', 'turf2', 'turf'], low: ['low2', 'dry', 'low', 'tails', 'lush', 'low', 'dry', 'tails'], tall: ['plume', 'susuki', 'dry', 'plume', 'susuki', 'fine', 'low2', 'lush'] },
  spring: { turf: ['turf', 'turf2', 'turf', 'turf2', 'low', 'turf', 'turf2', 'turf'], low: ['low', 'low2', 'chigaya', 'lush', 'low', 'low2', 'mugwort', 'low'], tall: ['chigaya', 'lush', 'susuki', 'fine', 'chigaya', 'low2', 'lush', 'susuki'] },
};
// [column, bottom, high] in the sheet of flowers, one picture or two; petals: where each plant's lie on the scale of petals (PETAL below); top: how high it blooms, in metres
const BLOOM = {
  himejoon: { cells: [[0, 0.5, 1.2]], top: 0.98, petals: [0, 0, 0, 0.25] }, cosmos: { cells: [[1, 0.5, 1.2]], top: 1.05, petals: [1.8, 1, 0, 2.1, 1.5, 2.5] }, nadeshiko: { cells: [[2, 0.5, 1.2]], top: 0.68, petals: [1.7, 1.4, 1.9] }, kikyo: { cells: [[3, 0.5, 1.2]], top: 0.82, petals: [4, 4, 4.3] },
  nokongiku: { cells: [[0, 0, 1.2]], top: 0.76, petals: [5, 4.75, 5] }, higanbana: { cells: [[1, 0.25, 0.6], [1, 0, 0.6]], top: 0.55, petals: [6] }, waremoko: { cells: [[2, 0, 1.2]], top: 0.98, petals: [3] }, clover: { cells: [[3, 0.25, 0.6]], top: 0.22, petals: [0, 0.3] }, dandelion: { cells: [[3, 0, 0.6]], top: 0.24, petals: [0] },
};
const STRAW = 'vec3(0.460, 0.370, 0.170)';
const sheet = (name, im, n) => once(name, () => { const c = (im) => ({ xs: [0, 0.25, 0.5, 0.75, 1].map(x => x * im.width), ys: [0, 0.25, 0.5, 1].map(y => y * im.height) }); return [cutout(im, c(im)), cutout(n, { ...c(n), solid: true })]; }), MOONED = (v, k) => `${v} = mix(${v}, dot(${v}, vec3(0.299, 0.587, 0.114)) * vec3(0.78, 0.98, 1.18), ${k} * uMpMoon);`;
const MEADOW = {
  ...GREENS, name: 'meadow', grid: () => [4, 1], wood: STRAW, hues: GREENS.hues + ' uniform vec3 uMpSilk;',
  pictures: () => sheet('meadow sheet', SHEET, SHEET_N),
  dim: 'vec3(0.30, 0.36, 0.32)', shade: '0.90',
  // (a meadow is lit from above, as a whole; silk and straw keep a colour of their own, whatever the ground's is)
  tree() { return `mpNw = normalize(mpNw * vec3(0.8, 0.4, 0.8) + vec3(0.0, 0.85, 0.0)); mpWood = 0.0; float straw = smoothstep(0.51, 0.59, mpA.r), silk = smoothstep(0.71, 0.80, mpA.r), pale = smoothstep(0.84, 0.98, mpA.r); mpA.r = min(mpA.r, 0.5); ${GREENS.tree.call(this, 'spray').replaceAll('vMp.y', 'mix(vMp.y, 0.52, 0.7 * mpDown)')}
        { vec3 un = mix(vec3(1.0), 1.0 / max(diffuse * vColor, vec3(0.04)), straw), s = mix(${STRAW} * (0.8 + 0.4 * vMp.y), mix(vec3(0.560, 0.480, 0.420), vec3(0.880, 0.830, 0.760), pale) * uMpSilk, silk); ${MOONED('s', '0.80')}
          diffuseColor.rgb = mix(diffuseColor.rgb, s, straw) * un; mpGlow = mix(mpGlow, mix(s * 1.25, vec3(1.060, 0.960, 0.820) * uMpSilk, silk), straw) * un; mpDeep = mix(mpDeep, s * mix(vec3(0.42, 0.42, 0.44), vec3(0.50, 0.54, 0.70), silk), straw) * un; mpLitC = mix(mpLitC, s * 1.12 + 0.01, straw) * un; }`; },
};
// its flowers: petals 0 white, 1 pale pink, 2 pink, 3 a red nearly black, 4 the blue of kikyo, 5 pale violet, 6 scarlet; each strip has one of them
const FLOWERS = {
  ...MEADOW, name: 'wild flowers', heads: true, pictures: () => sheet('wild flower sheet', BLOOMS, BLOOMS_N),
  hues: GREENS.hues + ` const vec3 PETAL[7] = vec3[7](vec3(0.880, 0.890, 0.930), vec3(0.920, 0.600, 0.770), vec3(0.880, 0.250, 0.530), vec3(0.300, 0.020, 0.070), vec3(0.250, 0.180, 0.720), vec3(0.600, 0.530, 0.880), vec3(0.820, 0.036, 0.022)); vec3 mpPetal(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(PETAL[i], PETAL[i + 1], h - float(i)); }`,
  tree() { return `mpNw = normalize(mpNw * vec3(0.8, 0.5, 0.8) + vec3(0.0, 0.70, 0.0)); mpWood = 0.0; float pet = smoothstep(0.46, 0.53, mpA.r), heart = smoothstep(0.88, 0.92, mpA.r), tp = smoothstep(0.54, 0.84, mpA.r), deep = clamp((mpA.r - 0.94) / 0.06, 0.0, 1.0); mpA.r = min(mpA.r, 0.45); ${GREENS.tree.call(this, 'spray').replaceAll('vMp.y', '0.5')}
        { vec3 un = mix(vec3(1.0), 1.0 / max(diffuse * vColor, vec3(0.04)), pet), s = mpPetal(vMp.y); s = mix(mix(s * s, s, 0.35), s, tp); s = mix(s, mix(vec3(0.930, 0.640, 0.045), vec3(0.560, 0.250, 0.020), deep), heart); ${MOONED('s', '0.62')}
          float day = mix(1.32, 0.80, uMpMoon); diffuseColor.rgb = mix(diffuseColor.rgb, s * day, pet) * un; mpGlow = mix(mpGlow, s * day, pet) * un; mpDeep = mix(mpDeep, s * vec3(0.60, 0.60, 0.67) * mix(1.0, 0.6, uMpMoon), pet) * un; mpLitC = mix(mpLitC, s * day * 1.04, pet) * un; mpThin = mix(mpThin, 0.9, pet); }`; },
};

// one clump, `room` metres across, in three versions: all its tufts, fewer and wider ones, two. seed; mix: a row of MIX; size: units to a metre
const STEP = [8, 4, 2], WIDE = [1, 1.35, 1.8], FAR = [14, 30, 1e9];
// (cells: what stands in it; hues: null, or the petals of each tuft)
function clump(key, seed, cells, hues, room, size, on = GRASS) {
  return once(['clump of grass', key, seed, room, size].join(), () => { const cut = [], G = pile(STEP.map((n, l) => { const r = rng(seed * 71 + 13), P = [], U = [], C = [], M = [], I = [], a0 = r(), b0 = r();
    for (let i = 0; i < STEP[0]; i++) { const x = ((a0 + 0.7549 * i) % 1 - 0.5 + 0.14 * (r() - 0.5)) * room, z = ((b0 + 0.5698 * i) % 1 - 0.5 + 0.14 * (r() - 0.5)) * room, [u, v, uw, vh, high] = cells[(i + seed) % (cells.length > 2 && (l || i < 2) ? 2 : cells.length)], k = size * (0.82 + 0.36 * r()), H = high * k * lerp(0.92, 1.08, r()), half = 0.3 * k * (hues ? 1 : WIDE[l]), h0 = r(), hue = hues ? hues[floor(h0 * hues.length)] : clamp(0.5 + 0.9 * (h0 - 0.5)), flip = r() < 0.5, lean = r(); if (i >= n) continue;
      const q = (round(clamp(half) * 255) * 256 + round(lean * 255)) / 65535, e = 0.006, o = P.length / 3, [l0, r0, , t0] = on(u, v, uw, vh), t = clamp((t0 - e) / (1 - 2 * e)); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(x, b * H, z); cut.push(x, b * t * H, z); M.push(x, 0, z); U.push(u + uw * clamp((flip ? 1 - a : a) ? r0 : l0, e, 1 - e), v + vh * lerp(e, 1 - e, b * t)); C.push(lerp(0.30, 1, b * t), hue, q); }       // (no card is larger than what is on it: pictures.js, filled)
      I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['uv', U, 2], ['color', C, 3], ['aMid', M, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 0.6; return [g, FAR[l]]; }));
    G.setAttribute('position', new THREE.Float32BufferAttribute(cut, 3)); return G; });      // (the ball round it, and with it from where on which version is drawn, is that of the whole cards)
}

const m0 = new THREE.Vector3(), TOP = { turf: 0.45, low: 0.95, tall: 2.3 }, LESS = { tall: 'low', low: 'turf' }, IN_BLOOM = { spring: { dandelion: 0.3, clover: 0.3 }, summer: { himejoon: 0.30, nadeshiko: 0.14, clover: 0.20 }, autumn: { cosmos: 0.18, nokongiku: 0.22, waremoko: 0.16, kikyo: 0.05 } };        // (TOP: how high it stands, in the world)
const hash = (i, j, s) => { const q = sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - floor(q); }, patch = (x, z, wide, s) => { x = x / wide + 100; z = z / wide + 100; const i = floor(x), j = floor(z), a = smooth(x - i), b = smooth(z - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), a), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); };       // (0 .. 1, in patches so many metres across)
export function sow(W, { x0, z0, w, d, S = 1.5, keep, tone, h = () => 0, kinds = ['turf', 'low', 'tall'], season = 'summer', flowers = IN_BLOOM[season], reach = 46, size = LIFE, seed = 5, sway = 1, own = 0.10, bright = 1, silk = [1, 1, 1], edge = 0, name = 'meadow' }) {
  const r = rng(seed), K = kinds.map(k => [k, 1].flat().slice(0, 2)), F = Object.entries(flowers || {}), grass = {}, bloom = {}, c = new THREE.Color(), mean = new THREE.Color(0, 0, 0), m = new THREE.Matrix4(), e = 0.6, big = size / LIFE; let N = 0; if (W.low) S *= 1.35;
  for (let x = x0; x < x0 + w; x += S) for (let z = z0; z < z0 + d; z += S) { const px = x + (r() - 0.5) * S * 0.7, pz = z + (r() - 0.5) * S * 0.7, n0 = keep(px, pz), n = floor(n0); if (!n) continue; const y = h(px, pz), gap = W.gap(px, pz), free = (H) => W.clear(px, pz, { hw: S * 0.6, H: H * big, y }); let [kind, high] = K[min(K.length, n) - 1];
    tone(px, pz, c, y); mean.add(c); N++; const slope = [(h(px + e, pz) - h(px - e, pz)) / (2 * e), (h(px, pz + e) - h(px, pz - e)) / (2 * e)], put = (all, k, tall) => (all[k] || (all[k] = [])).push([px, y, pz, r() * TAU, tall * (0.80 + 0.45 * r()), c.r, c.g, c.b, ...slope]);
    while (LESS[kind] && !free(TOP[kind] * high)) kind = LESS[kind]; if (kind === 'turf' && !W.clear(px, pz, { hw: 0.3, H: 0.3 * big, y })) continue;      // (on a bank even turf can stand before the line)
    put(grass, kind + floor(r() * 2), high * lerp(0.45, 1, smooth((gap - 0.9) / 2.6)));      // (beside the way it is trodden down)
    F.forEach(([f, much], i) => { const q = patch(px, pz, 8, seed + i * 5.7) - lerp(0.86, 0.36, much); if (r() < q * 5 && r() < 0.62 && n === n0 && gap > 1.6 && free(BLOOM[f].top * LIFE)) put(bloom, f, 0.86); }); }
  // (no bare hole in it where one sees it from near: short turf wherever the next tuft is more than a step off, and grass all round)
  { const cell = new Map(), key = (x, z) => floor((x - x0) / S) * 4096 + floor((z - z0) / S), note = (x, z) => { const k = key(x, z); cell.has(k) ? cell.get(k).push([x, z]) : cell.set(k, [[x, z]]); }, ROUND = [-4097, -4096, -4095, -1, 1, 4095, 4096, 4097], r2 = rng(seed + 991);
    for (const list of Object.values(grass)) list.forEach(([x, , z]) => note(x, z)); const full = new Set(cell.keys()), look = new Set(full); for (const k of full) for (const d of ROUND) look.add(k + d);
    for (const k of look) { if (ROUND.reduce((n, d) => n + full.has(k + d), 0) < 6) continue; const i = floor(k / 4096), j = k - i * 4096; for (let n = 0; n < 6; n++) { const x = x0 + (i + 0.25 + 0.5 * (n % 2)) * S, z = z0 + (j + 0.17 + 0.33 * floor(n / 2)) * S;
      if ([0, ...ROUND].some(d => (cell.get(k + d) || []).some(([a, b]) => Math.hypot(a - x, b - z) < S * 0.58)) || !keep(x, z) || W.gap(x, z) > 13) continue; const y = h(x, z); if (!W.clear(x, z, { hw: 0.5, H: TOP.turf * 1.2 * big, y })) continue;
      tone(x, z, c, y); note(x, z); (grass['turf' + floor(r2() * 2)] ||= []).push([x, y, z, r2() * TAU, 0.85 + 0.35 * r2(), c.r, c.g, c.b, (h(x + e, z) - h(x - e, z)) / (2 * e), (h(x, z + e) - h(x, z - e)) / (2 * e)]); } } }
  // (along a paved floor it stands closer: a row of turf, right up to the stone)
  if (edge) for (let x = x0, s = S * 0.55; x < x0 + w; x += s) for (let z = z0; z < z0 + d; z += s) { const px = x + (r() - 0.5) * s * 0.6, pz = z + (r() - 0.5) * s * 0.6; if (!keep(px, pz) || ![[edge, 0], [-edge, 0], [0, edge], [0, -edge]].some(([a, b]) => !keep(px + a, pz + b))) continue; const y = h(px, pz); tone(px, pz, c, y); (grass['turf' + floor(r() * 2)] ||= []).push([px, y, pz, r() * TAU, 0.45 + 0.4 * r(), c.r, c.g, c.b, (h(px + e, pz) - h(px - e, pz)) / (2 * e), (h(px, pz + e) - h(px, pz - e)) / (2 * e)]); }
  if (!N) return []; mean.multiplyScalar(1 / N); const L = mean.r > 1.35 * mean.g ? turned(mean) : likeness(mean), M = mean.toArray(), o = { kind: 'tuft', hue: L.hue, sway, high: W.low ? reach * 0.75 : reach }, all = [];
  const plant = (geo, mat, list, what) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, t, k, R, G, B, gx, gz], j) => { const cs = cos(t), sn = sin(t); im.setMatrixAt(j, m.set(cs, 0, sn, x, gx * cs - gz * sn, k, gx * sn + gz * cs, y - 0.04, -sn, 0, cs, z, 0, 0, 0, 1)); im.setColorAt(j, c.setRGB(...[R, G, B].map((v, i) => clamp(v / max(1e-4, M[i]), 0.55, 1.8) * L.light[i] * 1.45 * bright))); });
    im.name = name + ', ' + what; im.userData.reach = reach + 4; im.receiveShadow = true; im.computeBoundingSphere(); W.add(levels(im)); all.push([im, list, what in BLOOM]); };
  for (const [v, list] of Object.entries(grass)) { const k = v.slice(0, -1); plant(clump(season + k, 1 + +v.slice(-1), MIX[season][k].map(q => CELL[q]), null, S * 1.15, size), leafMaterial(MEADOW, { ...o, own, silk, ...(k === 'turf' && { close: 0.4, light: 1.2 }) }), list, k); }        // (short turf hides little under it)
  for (const [f, list] of Object.entries(bloom)) plant(bunch(f, 3, S * 1.1, size), leafMaterial(FLOWERS, { ...o, own: own / 2 }), list, f);
  for (const q of P.slice(1, -1)) if (q.x > x0 && q.x < x0 + w && q.z > z0 && q.z < z0 + d && at(keep, q)) W.onTap(q.beat, () => puff(q.x, q.z));
  // where somebody stands the grass is trodden down, and nothing tall between them and the eye; none on a percent sign, none in a house
  W.late.push(() => { const T = (W.taken || []).filter(t => t.hw > 1 && t.hd > 1), inside = (x, z) => on(T, x, z, 0.2), X = trodden(W).filter(([x, z]) => x > x0 - 6 && x < x0 + w + 6 && z > z0 - 6 && z < z0 + d + 6); if (!X.length && !T.length) return;
    for (const [im, list, blooms] of all) { let any = false; list.forEach(([x, , z], j) => { const k = inside(x, z) ? 0 : left(X, x, z, blooms); if (k > 0.999) return; im.getMatrixAt(j, m); if (k < 0.05) m.scale(m0.set(0, 0, 0)); else for (let i = 4; i < 7; i++) m.elements[i] *= k; im.setMatrixAt(j, m); any = true; }); if (any) im.instanceMatrix.needsUpdate = true; } });
  return all.map(([im]) => im);
}
// everybody who stands in the world, as stretches of ground from their feet toward the eye (it comes along the way: from four places), and the percent signs: [x, z, dx, dz, how long, how much of the height is left there, how far round about]
const LAID = new WeakMap(), v0 = new THREE.Vector3();
function trodden(W) {
  if (LAID.has(W)) return LAID.get(W); const S = [], X = []; for (const o of W.root.children) { let on = false; o.traverse(q => { on = on || /^(taki|mitsuha|person)$/.test(q.name); }); if (on) S.push([o.position.x, o.position.z]); } for (const q of W.taken || []) if (q.H > 5) S.push([q.x, q.z]);
  for (const [x, z] of S) for (const back of [4, 3, 2, 1]) { const b = beatNear(x, z) - back, p = poseAt(focusAt(b, false), 0, b, false).p, d = Math.hypot(p[0] - x, p[2] - z) || 1; X.push([x, z, (p[0] - x) / d, (p[2] - z) / d, 4, 0.42]); }
  // (a tuft is a step and a half wide: none within 1.8 m of the middle of the words, and low ones between them and the eye, which looks along the ground)
  for (const { g } of W.signs.list) { g.updateMatrixWorld(); const l = (g.geometry.userData.w || 3) / 2 - 0.25, b = beatNear(g.position.x, g.position.z) - 1.5, p = poseAt(focusAt(b, false), 0, b, false).p, d = Math.hypot(p[0] - g.position.x, p[2] - g.position.z) || 1, dx = (p[0] - g.position.x) / d, dz = (p[2] - g.position.z) / d; for (const a of [-1, -0.5, 0, 0.5, 1]) { g.localToWorld(v0.set(a * l, 0, 0)); X.push([v0.x, v0.z, 0, 0, 0, 0, 1.8], [v0.x, v0.z, dx, dz, 3.2, 0.3, 1.0]); } }
  LAID.set(W, X); return X;
}
const left = (X, x, z, blooms) => { let k = 1; for (const [a, b, dx, dz, l, low, R = 0.8] of X) { const t = clamp((x - a) * dx + (z - b) * dz, 0, l), q = Math.hypot(x - a - dx * t, z - b - dz * t); k = min(k, blooms ? (q < 1.9 ? 0 : 1) : lerp(low, 1, smooth((q - R) / 1.4))); } return k; };
// (W.late.push(() => clearing(W, posies)): takes away those which would stand before somebody)
export const clearing = (W, all) => { for (const o of all) if (left(trodden(W), o.position.x, o.position.z, true) < 1) o.removeFromParent(); };
// is this spot under, or closer than so many metres to, one of the things that stand here?
const on = (T, x, z, room) => (T || []).some(t => Math.abs(t.c * (x - t.x) - t.s * (z - t.z)) < t.hw + room && Math.abs(t.s * (x - t.x) + t.c * (z - t.z)) < t.hd + room);
// how large such a handful may stand there, 1, 0.7 or half as high, so that it hides neither the line nor the way before it, and goes through nothing; 0: not at all
export const fits = (W, f, x, z, y = 0, k0 = 1) => on(W.taken, x, z, 0.7) ? 0 : [1, 0.7, 0.5].find(k => W.clear(x, z, { hw: 0.6, H: BLOOM[f].top * LIFE * k0 * k, y })) || 0;
const at = (keep, q) => [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([x, z]) => keep(q.x + x, q.z + z));
function bunch(f, seed, room, size) { const { cells, petals } = BLOOM[f]; return clump(f, seed, cells.map(([i, y, high]) => [i / 4, y, 0.25, high > 1 ? 0.5 : 0.25, high]), petals.map(p => p / 6), room, size, BLOWS); }
export function posy(f, { seed = 1, room = 1.6, size = LIFE, hue = 0.33, light = 1.3, closed = 1, sway = 1 } = {}) {
  const o = levels(new THREE.Mesh(bunch(f, seed, room, size), leafMaterial(FLOWERS, { kind: 'tuft', hue, own: 0, sway, high: 60, light }))), st = held({ up: closed }); o.scale.y = closed; o.receiveShadow = true; o.name = f; o.userData.react = () => { if (st.up >= 1) return; st.up = 1; tween(0.9, (k) => { o.scale.y = lerp(closed, 1, ease.back(k)); }); }; return o;
}
