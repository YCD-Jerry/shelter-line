// Cherry trees in full flower, before their leaves are out: the Somei Yoshino of Japan's streets, slopes and river banks. Near ones with every flower to be
// seen, a light version for the middle distance, pictures for far off, and a bough that hangs into the picture before the lens.
//
// The stem is short, thick and nearly black, and forks low; a few long, crooked limbs rise from it, spread, lie level and bend down at their ends, so that the
// crown is wider than high. All along the boughs, on short spurs, sit the flowers: what one sees are not leaves on a tree but clouds round dark wood, one
// beside the other, with the sky between them. So the boughs are grown first, limb, bough and twig, and every twig is wrapped in sprays that were grown
// flower by flower (places/tex/src/cherry.html); from further off each twig carries one whole cloud that turns to us. A petal is nearly white and lets the
// light through: a cloud against the sun glows, and in the shade it takes the violet of the sky. In real metres (among people: scale LIFE, size.js).
//
//   W.add(cherry({ seed: 1 }), x, z, { y, s: LIFE, solid: [0.5, 0.5] })
//     height, wide (how far it reaches from its middle, metres), bole (0..1: where it forks), limbs (how many), rich (0.5 thin .. 1), hue (0 white .. 0.1 a breath of pink .. 0.3 pink)
//     near     metres from the camera up to which every spray is drawn
//   cherries(W, cherry({ ... }), [[x, y, z, turn, scale], ...], { shadow, hard })      many of one shape
//   farCherry(n, height, { hue, close })      one picture, two triangles, from some forty metres on; W.many(..., { shadow: false })
//   cherryBough({ seed, reach, droop, slope, hue })      one bough by itself, for the upper edge of a picture (it grows along +x); soft: true: out of focus, right before the lens
import * as THREE from 'three';
import { once, mesh } from './core.js';
import { pictures, cutout, surface, filled } from '../places/pictures.js';
import { Leaves, Wood, settle, pile, levels, plantOut, leafMaterial, outOfFocus, softSprays, DEPTH, rng, V3, TAU, PI, UP, clamp, lerp, smooth, sin, cos, min, max, round, sqrt, hypot, floor, abs, atan2 } from './leaves.js';

const [SHEET, SHEET_N, BARK, BARK_N, STAND, STAND_N] = await pictures(['cherry', 'cherry_n', 'bark_sakura', 'bark_sakura_n', 'cherrys', 'cherrys_n']);
// whole trees seen from the side, for those far off (tex/src/stands.html): at: where they stand in the picture (dots); high: how many metres of each it shows
export const STANDS = { w: 2016, h: 440, at: [0, 672, 1344, 2016], high: [8.6, 8.6, 8.6], of: [1, 5, 9].map(seed => ['cherry', { seed, near: 1e9 }]) };
// a cell of the sheet: [left, bottom, wide, high] in parts of it, and how many metres it shows
const FULL = [0, 0.5, 0.5, 0.5, 0.52], LOOSE = [0.5, 0.5, 0.5, 0.5, 0.52], CLOUD = [[0, 0, 0.5, 0.5, 1.06], [0.5, 0, 0.5, 0.5, 1.06]], FILLED = filled(SHEET, 2, 2);

// from white over a breath of pink to the pink of a bud, the red of calyx and stalk, and bark: in the light, and in the shade of other flowers
const BLOSSOM = {
  name: 'blossom', grid: () => [2, 2], clouds: true, lean: '(vMpUv.y > 0.5 ? 0.55 : 1.0)',
  hues: /* glsl */`
const vec3 MPL[7] = vec3[7](vec3(0.95, 0.905, 0.915), vec3(0.94, 0.83, 0.865), vec3(0.90, 0.68, 0.755), vec3(0.84, 0.44, 0.57), vec3(0.72, 0.22, 0.36), vec3(0.52, 0.150, 0.20), vec3(0.080, 0.042, 0.040));
const vec3 MPD[7] = vec3[7](vec3(0.60, 0.545, 0.71), vec3(0.59, 0.50, 0.68), vec3(0.55, 0.40, 0.60), vec3(0.50, 0.26, 0.46), vec3(0.36, 0.12, 0.25), vec3(0.28, 0.090, 0.160), vec3(0.036, 0.022, 0.026));
vec3 mpHue(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPL[i], MPL[i + 1], h - float(i)); }
vec3 mpDim(float h) { h = clamp(h, 0.0, 0.9999) * 6.0; int i = int(h); return mix(MPD[i], MPD[i + 1], h - float(i)); }`,
  pictures: (kind) => kind === 'soft' ? [outOfFocus('cherry', SHEET), null] : kind === 'stand' ? once('cherry stands', () => { const c = (im) => ({ xs: STANDS.at.map(x => x / STANDS.w * im.width), ys: [0, im.height], least: 3 }); return [cutout(STAND, c(STAND)), cutout(STAND_N, { ...c(STAND_N), solid: true })]; }) : once('cherry sprays', () => { const c = (im) => ({ xs: [0, 0.5, 1].map(x => x * im.width), ys: [0, 0.5, 1].map(y => y * im.height) }); return [cutout(SHEET, c(SHEET)), cutout(SHEET_N, { ...c(SHEET_N), solid: true })]; }),
  // (petals pass the light on from one to the next: no flower is dark, and what has gone through many is violet and rose)
  dim: 'vec3(0.42, 0.34, 0.47)', through: ['vec3(0.86, 0.66, 0.76)', 'vec3(1.04, 0.92, 0.95)'], behind: 'vec3(0.44, 0.33, 0.45)', within: ['vec3(0.62, 0.48, 0.72)', 'vec3(0.98, 0.86, 0.94)'], shade: '0.96', far: 'vec3(0.66, 0.58, 0.74)', bulge: '0.7',
  tree: (kind) => `float mpHu = uMpHue + vMp.z + ${kind === 'stand' ? '(mpA.r - 0.14)' : '(vMp.y - 0.5) * 0.30 + (mpA.r - 0.14) * 0.95'} + 0.05 * (1.0 - mpSky); diffuseColor = vec4(mix(mpHue(mpHu), vec3(0.062, 0.040, 0.040), mpWood), mpAl); mpGlow = mpHue(mpHu + 0.04) * vec3(1.06, 0.96, 0.98); mpDeep = mix(mpDim(mpHu + 0.03), diffuseColor.rgb, mpWood); mpLitC = mpHue(mpHu - 0.09) * 1.26 + vec3(0.02);`,
  soft: 'float mpHu = uMpHue + (vMp.y - 0.5) * 0.30 + (mpA.r - 0.14) * 0.80; diffuseColor = vec4(mix(mpHue(mpHu), vec3(0.085, 0.050, 0.052), mpWood), mpA.a); mpGlow = mpHue(mpHu + 0.04) * vec3(1.06, 0.96, 0.98); mpDeep = mix(mpDim(mpHu + 0.03), diffuseColor.rgb, mpWood); mpLitC = mpHue(mpHu - 0.09) * 1.26 + vec3(0.02);',
  veil: 'outgoingLight *= vec3(1.04, 1.0, 1.10) * (0.62 + 0.60 * uMpSoft.x) * (0.70 + 0.46 * mpA.g);',
};
const barkMat = () => once('cherry bark', () => { const m = new THREE.MeshStandardMaterial({ color: 0xb0a8aa, map: surface(BARK, { colour: true }), normalMap: surface(BARK_N), normalScale: new THREE.Vector2(1.3, 1.3), vertexColors: true, roughness: 0.9 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aThin;').replace('#include <begin_vertex>', `vec3 transformed = position;
    { mat4 mpM = modelMatrix;
      #ifdef USE_INSTANCING
        mpM = modelMatrix * instanceMatrix;
      #endif
      transformed -= normal * aThin * smoothstep(3.1, 1.9, distance((mpM * vec4(position, 1.0)).xyz, cameraPosition)); }`);
  s.fragmentShader = '#define LOOK_ROCK\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float mpSun = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.01), mpSide = 0.5;\n #if NUM_DIR_LIGHTS > 0\n mpSide += 0.5 * dot(normalize(vNormal), directionalLights[0].direction);\n #endif\n reflectedLight.indirectDiffuse *= mix(vec3(28.0, 23.5, 22.5) * (0.40 + 1.0 * mpSide * mpSide), vec3(5.0, 4.2, 4.8), smoothstep(0.02, 0.30, mpSun)); }'); }; m.customProgramCacheKey = () => 'cherry bark'; return m; });       // (among blossom light comes from all sides, off petals above and below, most of it from where the sun stands: a trunk in the shade is violet and round, not a black bar)

// ---------------------------------------------------------------- how it grows: a whole tree, or one bough by itself
// grow: a path that sets out from p toward w (round the stem) at the slant e0, goes over to e1 and bends down by `sag` at its end; crooked, as a cherry is
const grow = (r, p, w, e0, e1, L, sag, kink, step) => { const n = max(2, round(L / step)), P = [p.clone()], z1 = r() * 6, z2 = r() * 6; let q = p.clone(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, e = lerp(e0, e1, smooth(t / 0.62)) - sag * smooth((t - 0.45) / 0.55) + 0.7 * kink * sin(t * L * 2.1 + z2) * min(1, t * 4), a = w + kink * (sin(t * L * 1.7 + z1) - sin(z1)) * min(1, t * 4) + 0.35 * kink * (i & 1 ? 1 : -1); q = q.clone().add(V3(cos(a) * cos(e), sin(e), sin(a) * cos(e)).multiplyScalar(L / n)); P.push(q); } return P; };
const on = (P, t) => { const x = clamp(t) * (P.length - 1), i = min(P.length - 2, floor(x)); return V3().lerpVectors(P[i], P[i + 1], x - i); }, dir = (P, t) => { const i = min(P.length - 2, floor(clamp(t) * (P.length - 1))); return V3().subVectors(P[i + 1], P[i]).normalize(); };
const bough = (B, P, order, r0, r1, L, from = 0) => { const b = { P, order, L, from, R: (t) => lerp(r0, r1, clamp(t) ** 0.8) }; B.push(b); return b; };
const twigsOn = (r, B, b) => { const k = max(1, round(b.L / 0.38)); let s = r() < 0.5 ? 1 : -1; for (let j = 0; j < k; j++) { const t = lerp(0.22, 0.95, (j + 0.7 * r()) / k), q = on(b.P, t), f = dir(b.P, t), l = (0.30 + 0.26 * b.L * (1 - t)) * (0.75 + 0.5 * r()); s = -s; bough(B, grow(r, q, atan2(f.z, f.x) + s * (0.60 + 0.5 * r()), 0.55 * (r() - 0.25), -0.10, l, 0.45, 0.34, 0.17), 2, 0.0075, 0.0035, l); } }, thick = (m, t, l) => min(m.R(t) * 0.62, 0.012 + 0.012 * l);
// the flowers of one bough: sprays all round it that point outward and on, like the hairs of a brush
function flowers(S, b, r, rich) {
  const x = V3(), z = V3(), n = V3(), e = V3(), from = b.from, l = b.L * (1 - from), hu = 0.5 + 0.24 * (r() - 0.5), many = round(l * [12, 12, 14][b.order] * rich) + (b.order === 2 ? 2 : 1);
  for (let k = 0; k < many; k++) { const t = lerp(from, 1, (k + r()) / many), p = on(b.P, t), d = dir(b.P, t); x.crossVectors(d, abs(d.y) > 0.95 ? V3(1, 0, 0) : UP).normalize(); z.crossVectors(x, d); const f = (k * 2.4 + 0.9 * (r() - 0.5)) % TAU; n.copy(z).multiplyScalar(cos(f)).addScaledVector(x, sin(f)); const end = k === many - 1; e.copy(d).multiplyScalar(end ? 1 : 0.35 + 0.65 * r()).addScaledVector(n, end ? 0.1 : 0.85).add(V3(0, 0.05, 0)).normalize(); const len = 0.52 * (0.62 + 0.42 * r()), q = p.clone().addScaledVector(n, 0.01), turn = f > PI ? f - TAU : f, roll = abs(turn) < PI / 2 ? turn : turn - Math.sign(turn) * PI;
    S.add([q.clone().addScaledVector(e, -0.05 * len), q.clone().addScaledVector(e, 0.95 * len)], r() < (t > 0.75 ? 0.45 : 0.15) ? LOOSE : FULL, len / 2, clamp(-roll + 0.5 * (r() - 0.5), -1.45, 1.45), clamp(hu + 0.24 * (r() - 0.5)), r() < 0.5); } return hu;
}

export function cherry(o = {}) {
  const { seed = 1, height: H = 7.5, bole = 0.21, limbs = 5, rich = 1, hue = 0.10, near = 11, own = 0.05, shade = true } = o, wide = o.wide ?? H * 0.74, girth = o.girth ?? 0.04 + H * 0.027;
  const G = once(['cherry', seed, H, wide, bole, limbs, rich, girth, near].join(), () => {
    const r = rng(seed * 23 + 9), n1 = r() * 6, n2 = r() * 6, foot = H * bole, tilt = V3((r() - 0.5) * 0.36, 1, (r() - 0.5) * 0.36).normalize(), F = V3().copy(tilt).multiplyScalar(foot), B = [];
    // ---- the boughs
    const add = (...a) => bough(B, ...a), a0 = r() * TAU, main = [];
    // (the outline: a wide dome, flat below, with lumps. What would grow out of it is cut shorter)
    const reach = (a, y) => wide * sqrt(max(0, 1 - (max(0, y - 0.42 * H) / (0.58 * H)) ** 2)) * (1 + 0.09 * sin(a * 2 + n1) + 0.06 * sin(a * 3 + n2)), rim = (a, y, k) => V3(cos(a) * k * reach(a, y), y, sin(a) * k * reach(a, y)), room = (p, w, e, l) => { for (let k = 0; k < 6; k++) { const x = p.x + cos(w) * cos(e) * l, z = p.z + sin(w) * cos(e) * l; if (hypot(x, z) < reach(atan2(z, x), p.y + sin(e) * l)) return l; l *= 0.80; } return l; };
    // limbs: the long low ones that make its width, one that goes on up, and between them the other half of each fork, some high, some less
    const limb = (w, T, e0, e1, sag, g, from, s = null) => { const out = V3(cos(w), 0, sin(w)), at = s || V3().copy(F).addScaledVector(out, girth * 0.42), L = at.distanceTo(T) * 1.08, P = grow(r, at, w, e0, e1, L, sag, 0.24, 0.36), n = P.length - 1, d = V3().subVectors(T, P[n]); P.forEach((p, k) => p.addScaledVector(d, (k / n) ** 1.3)); if (!s) P.unshift(V3().copy(at).addScaledVector(tilt, -1.5 * girth).addScaledVector(out, -0.10 * girth)); const b = add(P, 0, g, 0.014, L, from); main.push(b); return b; };
    limb(a0 + r() * TAU, rim(r() * TAU, H * 0.93, 0.40), 1.30, 0.80, 0.20, girth * 0.58, 0.45);
    for (let i = 0; i < limbs; i++) { const w = a0 + (i + 0.45 * (r() - 0.5)) / limbs * TAU, b = limb(w, rim(w, H * (0.37 + 0.15 * r()), 0.90 + 0.08 * r()), 0.88 + 0.20 * r(), 0.12 + 0.20 * r(), 0.40 + 0.30 * r(), girth * (0.48 + 0.08 * r()), 0.42), t = 0.14 + 0.12 * r(), s = on(b.P, t), w2 = w + (i & 1 ? 1 : -1) * (0.50 + 0.25 * r()); limb(w2, rim(w2, H * (i % 2 ? 0.80 : 0.63) + 0.06 * H * r(), 0.88), i % 2 ? 1.30 : 1.12, i % 2 ? 0.70 : 0.42, 0.30, b.R(t) * 0.78, 0.25, s); }
    // boughs to both sides of a limb, and some that rise from it and close the crown above; twigs on those
    const twigs = (b) => twigsOn(r, B, b);
    for (const m of main) { const n = round(m.L * 0.70 / 0.56); let side = r() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) { const t = lerp(0.34, 0.97, (i + 0.6 * r()) / n), p = on(m.P, t), d = dir(m.P, t), a = atan2(d.z, d.x), up = i % 3 === 2; side = -side; const w = a + (up ? (r() - 0.5) * 1.6 : side * (0.62 + 0.45 * r())), e = up ? 1.05 : 0.45 + 0.35 * r(), l = room(p, w, e * 0.6, (0.66 + 0.34 * m.L * (1 - t) ** 0.8) * (0.75 + 0.5 * r()) * (up ? 0.80 : 1)); twigs(add(grow(r, p, w, e, up ? 0.45 : 0.02 + 0.2 * r(), l, 0.35 + 0.35 * r(), 0.30, 0.26), 1, thick(m, t, l), 0.006, l, 0.12)); } }
    // where the dome still has a hole a bough grows into it, from the nearest wood below
    const have = []; const note = (b) => { for (let i = 1; i < b.P.length; i++) have.push([b.P[i], b, i / (b.P.length - 1)]); }; for (const b of B) if (b.order < 2) note(b);
    for (let i = 0; i < 26; i++) { let best = null, far = 0.62 + 0.02 * H; for (let k = 0; k < 70; k++) { const y = H * lerp(0.36, 0.93, r()), c = rim(r() * TAU, y, 0.92 * sqrt(lerp(0.06, 1, r()))); let d = 9e9; for (const [p] of have) { const q = p.distanceToSquared(c); if (q < d) d = q; } d = sqrt(d); if (d > far) { far = d; best = c; } } if (!best) break;
      let from = null, s0 = 9e9; for (const h of have) { const d = h[0].distanceTo(best), s = d + 1.4 * max(0, h[0].y - best.y + 0.45 * d); if (s < s0) { s0 = s; from = h; } } const [p, m, t] = from, d = p.distanceTo(best), P = grow(r, p, atan2(best.z - p.z, best.x - p.x), 0.95, 0.30, d * 1.06, 0.30, 0.26, 0.26), n = P.length - 1, q = V3().subVectors(best, P[n]); P.forEach((p, k) => p.addScaledVector(q, k / n)); const b = add(P, 1, thick(m, t, d), 0.006, d, 0.15); twigs(b); note(b); }
    // ---- the wood
    const bk = (l = 1) => (a, k, w) => { const low = 0.55 + 0.45 * smooth((w.y + 0.05) / 0.7), c = low * l * (0.92 + 0.10 * sin(a * 3 + w.y * 2 + n1)); return [c, c, c]; };
    const wood = (coarse) => { const K = new Wood(), Y = coarse ? [-0.6, 0.02, 0.3, foot * 0.7, foot, foot + girth * 1.0] : [-0.6, -0.06, 0.08, 0.22, 0.45, 0.8, foot * 0.72, foot * 0.9, foot, foot + girth * 0.6, foot + girth * 1.1, foot + girth * 1.45].filter((y, i, l) => !i || y > l[i - 1] + 0.04), ribs = 4 + floor(r() * 0 + n2 / 2.5);
      K.stem(Y.map(y => V3().copy(tilt).multiplyScalar(y).add(V3(0.05 * sin(y * 2.2 + n1), 0, 0.05 * sin(y * 2.6 + n2)).multiplyScalar(clamp(y / foot) * (1 - clamp(y / foot)) * 4))), Y.map(y => girth * (0.98 + 0.30 * Math.exp(-max(0, y) / 0.35) + 0.16 * smooth((y / foot - 0.55) / 0.45) + 0.05 * sin(y * 5 + n2)) * sqrt(max(0.004, 1 - (max(0, y - foot) / (1.5 * girth)) ** 2))), { sides: coarse ? 7 : 16, turns: max(1, round(TAU * girth / 0.8)), v0: n2, swell: (a, k) => { const y = max(0, Y[k]); return 1 + (coarse ? 0.28 : 0.55 * (0.5 + 0.5 * cos(a * ribs + n1 + 0.8 * sin(a + n2)))) * Math.exp(-y / 0.24) + (coarse ? 0 : 0.11 * sin(a * 2 + n2 + y * 1.4) + 0.06 * sin(a * 5 + y * 3) + 0.05 * sin(a * 3 - y * 4 + n1)); }, tint: bk() });
      for (const b of B) { if (coarse && (b.order === 2 || b.order === 1 && b.R(0) < 0.021)) continue; const t = b.P.map((_, i, l) => i / (l.length - 1)), at = t.map((_, i) => i).filter(i => !coarse || (i % (b.order ? 4 : 3) === 0 || i === t.length - 1) && (i < 4 || b.R(t[i]) > 0.030)), P = at.map(i => b.P[i]); if (P.length < 2) continue; K.stem(P, at.map(i => b.R(t[i])), { sides: coarse ? (b.order ? 3 : 4) : b.order === 0 ? 9 : b.order === 1 ? 5 : 3, turns: b.order ? 0.5 : 1, v0: b.L * 3.1, tint: bk(b.order ? 0.8 : 0.95), thin: true }); } return K; };
    // ---- the flowers: round every twig and bough sprays that point outward and on, like the hairs of a brush; from further off a cloud each
    const S = new Leaves(FILLED), C = new Leaves(FILLED), top = max(...B.map(b => b.P[b.P.length - 1].y)) + 0.3, x = V3(), z = V3(), n = V3(), e = V3();
    B.forEach((b, i) => { const from = b.from, l = b.L * (1 - from), hu = flowers(S, b, rng(seed * 991 + i), rich);
      const r2 = rng(seed * 991 + i + 7e5), m = b.order === 2 && i % 3 === 0 ? 0 : max(1, round(l / 0.62 * rich)); for (let k = 0; k < m; k++) { const t = lerp(from, 1, (k + 0.3 + 0.4 * r2()) / m), p = on(b.P, t), d = dir(b.P, t); n.set(p.x, 0.6 * (p.y - H * 0.42), p.z).normalize(); if (r2() < 0.5) d.negate(); C.puff(p.add(V3((r2() - 0.5) * 0.14, (r2() - 0.4) * 0.14 + [0.24, 0.10, 0][b.order], (r2() - 0.5) * 0.14)), d, n, CLOUD[floor(r2() * 2)], b.order === 2 ? 0.34 + 0.12 * r2() + 0.16 * b.L : 0.44 + 0.14 * r2(), clamp(hu + 0.12 * (r2() - 0.5)), r2() < 0.5); } });
    settle([S], { top, foot: H * 0.3, red: -0.10, dark: 0.10 }); settle([C], { top, foot: H * 0.3, red: -0.10, dark: 0.10 }); { const N = C.mid.length; C.mark = C.i.length; const r3 = rng(seed + 5); for (let i = 0; i < N; i += 3) { const o = i * 16; C.puff(C.mid[i], V3(C.x[o], C.x[o + 1], C.x[o + 2]).normalize(), UP, CLOUD[i & 1], min(0.95, C.size[i][0] * 1.45), 0.5, r3() < 0.5); } }
    return { leaves: pile([[S.geo(0.4), near], [C.geo(0.6), 1e9]]), wood: pile([[wood(false).geo(), near + 6], [wood(true).geo(), 1e9]]), count: [B.length, S.mid.length, C.mid.length] };
  });
  const g = new THREE.Group(), m = leafMaterial(BLOSSOM, { hue, own, tip: 0.7 }), w = levels(mesh(G.wood, barkMat())), l = levels(mesh(G.leaves, m)); w.name = 'stem'; l.name = 'crown'; l.receiveShadow = shade; l.customDepthMaterial = DEPTH.get(m); g.add(w, l); g.name = 'cherry tree'; g.userData.count = G.count; return g;
}
// one bough by itself, for the upper edge of a picture; its tree stands out of sight. From its origin it grows along +x, `reach` metres, first level (slope: down from the start, so many radians), and hangs down at its end by `droop` of that
// soft: true: as the lens sees it when it hangs quite near, two or three metres off, and one looks past it: a wash of petals. sun: how much of the light is on it; until: it is there only when nearer than so many metres
export function cherryBough({ seed = 1, reach = 2.4, droop = 0.30, slope = 0, hue = 0.06, own = 0.04, rich = 1, soft = false, sun = 0.8, until = 9 } = {}) {
  if (soft) { const o = new THREE.Group(), m = mesh(softSprays('cherry', [FULL, LOOSE], { seed, reach, droop, rich }), leafMaterial(BLOSSOM, { kind: 'soft', hue, own: 0, tip: 1.0, sun, until }), 0, 0, 0, false); m.receiveShadow = false; m.renderOrder = 6; m.name = 'soft bough'; o.add(m); o.name = 'cherry bough'; o.userData.tip = [reach, -droop * reach, 0]; return o; }
  const G = once(['cherry bough', seed, reach, droop, slope, rich].join(), () => {
    const r = rng(seed * 37 + 11), B = [], K = new Wood(), S = new Leaves(FILLED), P = grow(r, V3(), 0, 0.14 - slope, -0.04 - 0.6 * slope, reach, droop * 1.7, 0.26, 0.24), m = bough(B, P, 0, 0.012 + 0.012 * reach, 0.007, reach, 0.16); twigsOn(r, B, m); let side = r() < 0.5 ? 1 : -1; const n = round(reach / 0.36);
    for (let i = 0; i < n; i++) { const t = lerp(0.12, 0.93, (i + 0.6 * r()) / n), p = on(P, t), d = dir(P, t), l = (0.38 + 0.30 * reach * (1 - t) ** 0.8) * (0.7 + 0.6 * r()); side = -side; twigsOn(r, B, bough(B, grow(r, p, atan2(d.z, d.x) + side * (0.50 + 0.55 * r()), 0.34 * (r() - 0.25), -0.12, l, droop * (0.9 + r()), 0.30, 0.22), 1, thick(m, t, l), 0.006, l, 0.10)); }
    B.forEach((b, i) => { const T = b.P.map((_, i, l) => i / (l.length - 1)), c = b.order ? 0.8 : 0.95; K.stem(b.P, T.map(b.R), { sides: [9, 5, 3][b.order], turns: b.order ? 0.5 : 1, v0: b.L * 3.1, tint: () => [c, c, c], thin: true }); flowers(S, b, rng(seed * 991 + i + 3e5), rich); });
    settle([S], { top: 0.4 * reach, foot: -0.8 * reach, red: -0.10, dark: 0.10 }); return { wood: K.geo(), leaves: S.geo(0.4), tip: on(P, 1).toArray() }; });
  const g = new THREE.Group(), m = leafMaterial(BLOSSOM, { hue, own, tip: 0.7 }), w = mesh(G.wood, barkMat()), l = mesh(G.leaves, m); w.name = 'stem'; l.name = 'crown'; l.receiveShadow = true; l.customDepthMaterial = DEPTH.get(m); g.add(w, l); g.name = 'cherry bough'; g.userData.tip = G.tip; return g;
}
// places: [[x, y, z, turn, scale], ...]. shadow: they throw one; hard: their stems can be crashed into
export const cherries = plantOut;
// further than that: one picture each, two triangles. which 0..2: one of three trees
export function farCherry(which = 0, height = 7.5, { hue = 0.10, close = 0.4 } = {}) {
  const c = which % 3, k = height / 7.5, h = STANDS.high[c] * k, w = h * (STANDS.at[c + 1] - STANDS.at[c]) / STANDS.h, e = 0.004;
  // (it begins just at the ground: the whole picture has one depth, and what it showed of the stem below would lie on the slope before it)
  const g = once(['farcherry', c, height].join(), () => { const g = new THREE.PlaneGeometry(w, h - 0.32 * k).translate(0, h / 2 - 0.24 * k, 0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, lerp(STANDS.at[c], STANDS.at[c + 1], lerp(e, 1 - e, u.getX(i))) / STANDS.w, u.getY(i) || 0.32 * k / h); g.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1], 3)); g.computeBoundingSphere(); g.boundingSphere.radius += w; return g; });
  const o = new THREE.Group(), m = mesh(g, leafMaterial(BLOSSOM, { kind: 'stand', hue, own: 0.06, close }), 0, 0, 0, false); m.receiveShadow = false; m.name = 'far cherry'; o.add(m); o.name = 'far cherry'; return o;
}
