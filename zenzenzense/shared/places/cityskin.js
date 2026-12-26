// The skin of a big city by day and by night: one material for everything a street front is made of, and the mesher that puts it
// together. A whole house is one mesh, whatever is on it.
//
//   const k = new Skin();  k.on(ry, out)            draw on the side that looks along ry, `out` metres from the middle: a across, y up, o out of the wall
//     k.box(a, y, o, w, h, d, colour, kind)         a box from y up, its back at o
//     k.pane(a, y, o, w, h, colour, WINDOW|SHOP)    glass, seen into
//     k.pic(a, y, o, w, h, AD(3), power)            a piece of one of the pictures in tex/ (their list: src/ads.html)
//     k.led(a, y, o, w, h, n)                       a screen: runs through the wide pictures, starting with n; uCut + 1 cuts to the next
//     k.add(shape, a, y, o, colour, { rx, ry, rz, s | sx, sy, sz, kind })     any other shape (a ball, a tube, a turned post). Instead of a kind: pic: [AD(3), power], a picture laid round it by its own uv; own: [K, u, v], all of it
//                                                   one spot of a picture; K: [WINDOW, seed, w, h] glass, its lower left corner at the shape's own 0
//     k.pane(a, y, o, w, h, OFFICE, floor)          an office high up: `floor` names a run of rooms whose lamps go on and off together
//   k.mesh('name', skinMat(sun, { night, on }))     sun: sunMap(...), or sunRun(...) where the sun moves; night, on, glow (how bright the pictures shine, 1): numbers, or { value } for a place where the hours pass
//     climb   how much of the street's own light climbs up the walls by night (0; a number or { value })
//     warm    how many of the rooms have warm lamps, the others white (0.30)
//     under   how bright the horizon lights whatever looks down (0): much while the sun is low, little at noon
//     ride    true for a thing that travels with the line: its dirt and its joints are then laid out on itself, not in the world
//     own     a place's own two or three pictures (picture('center') and so on), for signs nobody else has: px(3, x, y, w, h) and px(4, ...) are pieces of them
//     sheer   true: real glass, for panes before a real room (lookin.js): k.pane(a, y, o, w, h, GLASS), and nothing else in that Skin
//
// Why it does not look like boxes: no face is one colour. Glass holds the sky and the roofs across the street, and behind it are
// rooms with lamps, blinds and shelves; walls have joints, tiles and thirty years of rain; whatever is set back has the
// shadow of what stands before it, worked out from the sun, near or far.
import * as THREE from 'three';
import { mesh, once, PAINT as FLAT } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { LOOKCFG } from '../engine/look.js';

export const PLAIN = 0, TILE = 1, PANEL = 2, WINDOW = 3, PICTURE = 4, SHOP = 5, LOUVRE = 6, LED = 7, CAFE = 8, OFFICE = 9, RIB = 10, GLASS = 11;
// ---------------------------------------------------------------- the pictures
export const picture = async (n) => { try { const b = await (await fetch(new URL(`./tex/${n}.webp`, import.meta.url))).blob(), i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; } catch (e) { console.warn('no picture ' + n, e); const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); t.needsUpdate = true; return t; } };
const T = typeof window === 'undefined' ? [null, null, null] : await Promise.all(['ads1', 'ads2', 'signs'].map(picture));
// Pictures laid upon one another, so that a material asks the card for one and not for six: a card under Windows gives a shader sixteen pictures and no more, and a wall that wants
// eighteen is simply not drawn (Jerry's Shibuya, 2026-12-26: a street without houses, and the people of its cafe in the air). t: the pile; at: in which layer each of L lies. tools/samplers.cjs counts them
const PILES = new Map();
function stack(L) {
  const all = [...new Set(L.filter(Boolean))], key = all.map((t) => t.uuid).join(), at = () => new THREE.Vector3(...[0, 1, 2].map((i) => Math.max(0, all.indexOf(L[i])))); if (PILES.has(key)) return { t: PILES.get(key), at: at() };
  const n = LOOKCFG.phone ? 512 : 1024, D = new Uint8Array(n * n * 4 * all.length), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; g.imageSmoothingQuality = 'high';
  all.forEach((t, i) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, n, n); if (t.isCanvasTexture) { g.setTransform(1, 0, 0, -1, 0, n); g.drawImage(t.image, 0, 0, n, n); } D.set(g.getImageData(0, 0, n, n).data, i * n * n * 4); });      // (upside down, as the card counts from below)
  const t = new THREE.DataArrayTexture(D, n, n, all.length); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.userData.whole = true; t.needsUpdate = true; PILES.set(key, t); return { t, at: at() };
}
export const px = (t, x, y, w, h) => [t, (x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024];
export const WIDE = (n) => px(Math.floor(n % 8 / 4), n % 2 * 512, Math.floor(n % 4 / 2) * 288, 512, 288);                   // 8 wide ones, 16 : 9
export const TALL = (n) => px(Math.floor(n % 8 / 4), n % 4 * 256, 576, 256, 448);                                           // 8 upright ones, 4 : 7
export const BANNER = (n) => px(2, n % 8 * 128, 0, 128, 512);                                                               // 8 signs written downward, 1 : 4
export const PLATE = (n) => px(2, n % 4 * 256, 512 + Math.floor(n % 24 / 4) * 64, 256, 64);                                 // 24 tenants, 4 : 1
export const BOARD = (n) => px(2, n % 2 * 512, 896 + Math.floor(n % 4 / 2) * 64, 512, 64);                                  // 4 boards over a shop, 8 : 1

// ---------------------------------------------------------------- the shade of the houses, for the whole place at once
// Every house is an upright block, so all shade over a spot ends at one height: this keeps that height for every spot of
// the place (r, 0..MAXH), and how near a wall is (g). One look-up, sharp at any distance, where a shadow map ends after 30 m.
const MAXH = 96;
// (y0: where that ground lies; a block's h is counted from there)
// leaves: the crowns of trees, [x, z, how wide, how high]: under them the ground is dappled
// (beside the shade the height goes on below nothing, as steeply as it rises within: so the edge lies between two dots of the map where it should, and has no steps)
export function sunMap(blocks, sun, { x0, z0, size, n = 512, y0 = 0, leaves = [] }) {
  const D = new Uint16Array(n * n * 4), hf = THREE.DataUtils.toHalfFloat, H = new Float32Array(n * n).fill(-6), A = new Float32Array(n * n), F = new Float32Array(leaves.length ? n * n : 0), hl = Math.hypot(sun.x, sun.z), sx = sun.x / hl, sz = sun.z / hl, slope = sun.y / hl, px_ = size / n;
  for (const { x, z, w, d, ry = 0, h } of blocks) { const c = Math.cos(ry), s = Math.sin(ry), R = Math.hypot(w, d) / 2 + 6, reach = h / slope, X = [x - R, x + R, x - sx * reach - R, x - sx * reach + R], Z = [z - R, z + R, z - sz * reach - R, z - sz * reach + R], i0 = Math.max(0, Math.floor((Math.min(...X) - x0) / px_)), i1 = Math.min(n - 1, Math.ceil((Math.max(...X) - x0) / px_)), j0 = Math.max(0, Math.floor((Math.min(...Z) - z0) / px_)), j1 = Math.min(n - 1, Math.ceil((Math.max(...Z) - z0) / px_)), dx = c * sx - s * sz, dz = s * sx + c * sz;
    const w2 = w / 2, d2 = d / 2, vx = Math.abs(dx) < 1e-6 ? 1e-6 : dx, vz = Math.abs(dz) < 1e-6 ? 1e-6 : dz;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const wx = x0 + (i + 0.5) * px_ - x, wz = z0 + (j + 0.5) * px_ - z, lx = c * wx - s * wz, lz = s * wx + c * wz, o = j * n + i, ax = Math.max(0, Math.abs(lx) - w2), az = Math.max(0, Math.abs(lz) - d2), q2 = ax * ax + az * az; if (q2 < 64) { const v = Math.exp(-Math.sqrt(q2) / 2.2); if (v > A[o]) A[o] = v; }
      const a = (-w2 - lx) / vx, b = (w2 - lx) / vx, e = (-d2 - lz) / vz, f = (d2 - lz) / vz, t0 = Math.max(0, Math.min(a, b), Math.min(e, f)), t1 = Math.min(1e9, Math.max(a, b), Math.max(e, f)); const deep = (t1 - t0) * 6, up = h - t0 * slope; H[o] = Math.max(H[o], deep > 9 ? up : Math.min(up, deep)); } }
  for (const [x, z, R, h] of leaves) { const X = x - sx * h / slope, Z = z - sz * h / slope, L = R / Math.min(1, slope) , at = (v, o) => Math.round((v - o) / px_), hash = (a, b) => { const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return t - Math.floor(t); }, noise = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }; for (let j = Math.max(0, at(Z - L, z0)); j <= Math.min(n - 1, at(Z + L, z0)); j++) for (let i = Math.max(0, at(X - L, x0)); i <= Math.min(n - 1, at(X + L, x0)); i++) { const a = x0 + (i + 0.5) * px_ - X, b = z0 + (j + 0.5) * px_ - Z, q = Math.hypot((a * sx + b * sz) * slope, a * sz - b * sx) / R; if (q > 1.1) continue; const t = 0.55 * noise((x + a) * 0.36, (z + b) * 0.36) + 0.45 * noise(a * 1.25 + 7, b * 1.25) - 0.40 - 0.30 * q * q; if (t > -0.06) F[j * n + i] = Math.max(F[j * n + i], Math.min(1, (t + 0.06) / 0.13)); } }
  for (let o = 0; o < n * n; o++) { D[o * 4] = hf(Math.min(1, H[o] / MAXH)); D[o * 4 + 1] = hf(Math.min(1, A[o])); if (leaves.length) D[o * 4 + 2] = hf(F[o]); D[o * 4 + 3] = hf(1); }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { smT: { value: t }, smO: { value: new THREE.Vector4(x0, z0, size, 1) }, smY: { value: y0 } };
}
const NOSUN = () => once('nosun', () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return { smT: { value: t }, smO: { value: new THREE.Vector4(0, 0, 1, 0) }, smY: { value: 0 } }; });
export const SUN_GLSL = `uniform sampler2D smT; uniform vec4 smO; uniform float smY; vec2 sunAt(vec3 w, vec3 n) { vec2 u = (w.xz + n.xz * 0.9 - smO.xy) / smO.z; vec3 q = smO.w < 0.5 || u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0 ? vec3(0.0) : texture2D(smT, u).rgb; float h = q.r * ${MAXH}.0, y = w.y - smY; return vec2((h < 0.12 ? 1.0 : smoothstep(h - 0.3, h + 0.5, y)) * (1.0 - 0.86 * q.b * (1.0 - smoothstep(3.0, 6.0, y))), q.g); }`;
// The same where the hours pass while one looks on: no picture, every dot asks the houses themselves, so the shade goes round with
// the light. For a dozen large houses at most. sun: W.sun, the light of the place; W.each(R.turn) keeps it up to date
export function sunRun(blocks, sun, { y0 = 0 } = {}) {
  const n = blocks.length, A = blocks.map(({ x, z, w, d }) => new THREE.Vector4(x, z, w / 2, d / 2)), B = blocks.map(({ ry = 0, h }) => new THREE.Vector3(Math.cos(ry), Math.sin(ry), h)), L = new THREE.Vector3(0.6, 0.5, 0.6), turn = () => { L.copy(sun.position).sub(sun.target.position).normalize(); };
  const R = { smA: { value: A }, smB: { value: B }, smL: { value: L }, smY: { value: y0 } }, hide = (k, value) => Object.defineProperty(R, k, { value }); hide('turn', turn); hide('key', ' run' + n); hide('glsl', `uniform vec4 smA[${n}]; uniform vec3 smB[${n}]; uniform vec3 smL; uniform float smY;
  vec2 sunAt(vec3 w, vec3 n) { vec2 p = w.xz + n.xz * 0.9, d = normalize(smL.xz + vec2(1e-4, 0.0)); float slope = smL.y / max(length(smL.xz), 0.05), y = w.y - smY, lit = 1.0, near = 0.0;
    for (int i = 0; i < ${n}; i++) { vec2 r = p - smA[i].xy, c = smB[i].xy, h = smA[i].zw, l = vec2(c.x * r.x - c.y * r.y, c.y * r.x + c.x * r.y), v = vec2(c.x * d.x - c.y * d.y, c.y * d.x + c.x * d.y); v += vec2(1e-4) * (step(0.0, v) * 2.0 - 1.0); vec2 a = (-h - l) / v, b = (h - l) / v, lo = min(a, b), hi = max(a, b); float t0 = max(max(lo.x, lo.y), 0.0), t1 = min(hi.x, hi.y), soft = 0.4 + 0.012 * t0;
      lit = min(lit, 1.0 - smoothstep(0.0, 1.0 + 0.01 * t0, t1 - t0) * smoothstep(-soft, soft, smB[i].z - y - t0 * slope)); near = max(near, exp(-length(max(abs(l) - h, 0.0)) / 2.2)); }
    return vec2(lit, near); }`); return R;
}
const sunGlsl = (sun) => sun?.glsl || SUN_GLSL;
// gives any ground (engine/ground.js) the houses' shade, and the dusk at the foot of their walls. A map of its own per place: `name` tells them apart
export function shaded(m, sun, name) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { old.call(this, s, r); Object.assign(s.uniforms, sun || NOSUN()); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + sunGlsl(sun)).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { vec2 sm = sunAt(vGp, vec3(0.0)); reflectedLight.directDiffuse *= sm.x; reflectedLight.directSpecular *= sm.x; reflectedLight.indirectDiffuse *= 1.0 - 0.5 * sm.y; }'); }; m.customProgramCacheKey = () => key + ' sun' + (sun?.key || ''); return m;
}

// ---------------------------------------------------------------- the material
const HEAD = (sun) => `varying vec3 vCw, vCn, vCp, vCq; flat varying vec3 vCi; flat varying vec4 vCk; varying vec2 vCu; uniform highp sampler2DArray cT;
  #ifdef OWN
  uniform highp sampler2DArray cTo; uniform vec3 cTl;
  #endif
  uniform float cCut, cNight, cOn, cBeat, cGlow, cClimb, cWarm, cUnder;
  ${sunGlsl(sun)}
  float cH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + vec2(1, 1)), f.x), f.y); }
  float cL(float d, float w, float e) { return 1.0 - smoothstep(w * 0.5, w * 0.5 + max(e, 0.004) * 1.4, abs(d)); }
  vec3 cPic(float t, vec2 u, vec2 dx, vec2 dy) {
  #ifdef OWN
    if (t > 2.5) return textureGrad(cTo, vec3(u, t < 3.5 ? cTl.x : t < 4.5 ? cTl.y : cTl.z), dx, dy).rgb;
  #endif
    return textureGrad(cT, vec3(u, floor(t + 0.5)), dx, dy).rgb; }
  #ifndef RIDE
  #define vCp vCw
  #define vCq vCn
  #endif
  float cSun = 1.0; vec3 cAdd = vec3(0.0), cOver = vec3(0.0); float cOverK = 0.0, cRough = 0.85;
  float cLow = 0.0, cLowS = 0.0; vec3 cLowC = vec3(0.0);      // at a low sun: how much of the bright quarter of the sky a wall sees, how low the sun is, the colour of that light`;
// what a pane shows. q metres in from its lower left corner, s its size; t the view as (across, up, in)
const PANES = `
  vec3 cSkyIn(vec3 r) { float az = atan(r.z, r.x) * 7.0, id = floor(az), f = fract(az), h = 0.16 + 0.42 * cH(vec2(id, 3.0)) * step(0.12, f), up = max(r.y, 0.0);        // the roofs across the street
    vec3 sk = mix(mix(skHor, skMid, smoothstep(0.0, 0.35, up)), skZen, smoothstep(0.3, 1.0, up)); float free_ = smoothstep(h - 0.012, h + 0.012, up); if (free_ > 0.0) sk = mix(sk, skyCol(normalize(vec3(r.x, max(r.y, 0.03), r.z)), 0.0), 0.65);      // (the clouds are only worked out where no house stands in the pane)
    vec3 b = mix(skSh, skMid, 0.35) * mix(0.34, 0.62, cH(vec2(id, 9.0))); vec2 g = vec2(f * 9.0, up * 60.0); b *= 1.0 - 0.35 * step(0.45, fract(g.x)) * step(0.4, fract(g.y)); return mix(b, sk, free_); }
  vec3 cPane(vec2 q, vec2 s, vec3 t, vec3 n, vec3 v, float id, bool shop, bool cafe, float sun) {
    vec3 nn = normalize(n + vec3(cH(vec2(id, 1.0)) - 0.5, (cH(vec2(id, 2.0)) - 0.5) * 0.6, cH(vec2(id, 4.0)) - 0.5) * 0.035), r = reflect(v, nn); vec3 sk = cSkyIn(r); float fr = pow(clamp(1.0 - max(dot(-v, nn), 0.0), 0.0, 1.0), 2.5), D = shop ? 5.0 : 6.5, a = cH(vec2(id, 5.0)), c = cH(vec2(id, 7.0)), k = max(t.z, 0.12); vec3 col;
    vec2 back = q + t.xy / k * D; float ceil_ = t.y > 0.0 ? (s.y - q.y) / t.y * k : 1e3, floor_ = t.y < 0.0 ? -q.y / t.y * k : 1e3, on = mix(step(0.62, a), step(0.35, a), cNight);
    #ifdef HOURS
      on = step(1.0 - a, cOn);
    #endif
    if (shop) { // shelves full of things, warm, a row of lamps over them
      vec3 light = mix(vec3(1.0, 0.80, 0.55), vec3(1.0, 0.96, 0.88), step(0.5, c)); if (min(ceil_, floor_) < D) { float z = min(ceil_, floor_); vec2 p = q + t.xy / k * z; col = ceil_ < floor_ ? light * (0.35 + 1.6 * step(0.40, fract(z * 0.7)) * step(0.55, fract(p.x * 0.55))) : vec3(0.42, 0.34, 0.27) * (0.6 + 0.5 * cN(vec2(p.x, z) * 2.0)); }
      else { float sort = cafe ? 3.0 : floor(cH(vec2(id, 21.0)) * 2.99); col = light * vec3(0.50, 0.42, 0.35) * (0.7 + 0.3 * smoothstep(0.0, 4.0, back.y));
        if (sort < 0.5) { vec2 g = vec2(back.x / 1.15, back.y / 0.95), i2 = floor(g), f = fract(g); float h1 = cH(i2 + id), w = fract(f.x * (3.0 + floor(4.0 * h1))); vec3 th = mix(mix(vec3(0.62, 0.30, 0.24), vec3(0.78, 0.70, 0.52), step(0.35, h1)), mix(vec3(0.30, 0.40, 0.48), vec3(0.82, 0.80, 0.74), step(0.78, h1)), step(0.6, h1)); col = mix(col * 0.75, th * light * 0.8, step(f.y, 0.55 + 0.3 * h1) * step(0.10, w) * step(0.04, f.x)); col *= 0.6 + 0.4 * smoothstep(0.0, 0.10, f.y); }        // shelves
        else if (sort < 1.5) { float x = back.x / 1.7, ix = floor(x), hx = cH(vec2(ix, id)), hy = cH(vec2(ix, id + 3.0)), y = back.y; vec2 b = vec2((fract(x) - 0.5) * 1.7, y); float ax = abs(b.x), skirt = step(hy, 0.5), form = mix(0.78, 1.06, smoothstep(-0.32, 0.30, b.x));
          float w1 = y > 2.62 ? 0.37 * sqrt(max(0.0, 1.0 - pow((y - 2.62) / 0.24, 2.0))) : mix(0.26, 0.37, smoothstep(2.08, 2.62, y)) + 0.07 * smoothstep(2.08, 1.70, y), w2 = skirt > 0.5 ? mix(0.50, 0.27, clamp((y - 0.95) / 0.85, 0.0, 1.0)) : 0.30; vec3 pale = vec3(0.88, 0.84, 0.78), t1 = hx < 0.40 ? vec3(0.92, 0.90, 0.85) : hx < 0.55 ? vec3(0.20, 0.26, 0.42) : hx < 0.70 ? vec3(0.78, 0.36, 0.28) : hx < 0.85 ? vec3(0.44, 0.52, 0.40) : vec3(0.88, 0.68, 0.34), t2 = fract(hy * 7.0) < 0.4 ? vec3(0.17, 0.19, 0.25) : fract(hy * 7.0) < 0.7 ? vec3(0.55, 0.45, 0.34) : vec3(0.80, 0.78, 0.74);
          float there = step(0.25, hx), head = max(1.0 - smoothstep(0.94, 1.06, length((b - vec2(0.0, 3.14)) / vec2(0.165, 0.225))), step(ax, 0.075) * step(y, 3.0) * step(2.6, y)), leg = step(0.055, ax) * step(ax, 0.16) * step(0.1, y) * step(y, 1.0), low = step(ax, w2) * step(y, 1.86) * (skirt > 0.5 ? step(0.95, y) : step(0.14, y) * step(0.03 + 0.05 * (1.86 - y), ax));
          col *= 1.25; col = mix(col, pale * form, max(head, leg) * there); col = mix(col, t2 * form, low * there); col = mix(col, t1 * form, step(ax, w1) * step(1.68, y) * step(y, 2.86) * there); col = mix(col, vec3(0.9), step(y, 0.12) * step(ax, 0.5) * there); }        // clothes on dolls
        else if (sort < 2.5) { col *= 0.8; float band = step(2.9, back.y) * step(back.y, 4.0); vec2 g = vec2(back.x / 1.3, 0.0); col = mix(col, mix(vec3(0.95, 0.90, 0.80), vec3(0.9, 0.55, 0.3), step(0.5, cH(vec2(floor(g.x), id)))) * (0.8 + 0.2 * step(0.3, fract(back.y * 5.0))), band * step(0.08, fract(g.x))); col = mix(col, vec3(0.30, 0.20, 0.14), step(back.y, 1.6)); }        // a counter under a lit menu
        else { col = mix(vec3(0.40, 0.24, 0.14), vec3(0.78, 0.52, 0.30), smoothstep(0.0, 3.6, back.y)); col = mix(col, vec3(0.20, 0.13, 0.10), step(0.9, fract(back.x / 2.2)) * 0.6); }
        if (sort < 2.5) col = mix(col, light * 0.95, step(4.3, back.y)); }
      if (cafe) { // near the glass a long counter with people at it: shoulders, neck, a head with short or long hair, a cup; lamps hang over them
        vec2 p1 = q + t.xy / k * 0.9; float x = p1.x / 1.25 + id, ix = floor(x), h1 = cH(vec2(ix, 5.0)), h2 = cH(vec2(ix, 8.0)), h3 = cH(vec2(ix, 13.0)), on2 = step(0.24, h1), long_ = step(0.55, fract(h1 * 9.0)); vec2 b = vec2((fract(x) - 0.5) * 1.25 - 0.12 * (h1 - 0.5), p1.y - 0.35 - 0.16 * h2), hp = b - vec2(0.12 * (h3 - 0.5), 1.72 - 0.09 * step(0.7, h3));
        float ax = abs(b.x), w1 = max(b.y < 1.12 ? mix(0.48, 0.38, clamp((b.y - 0.35) / 0.77, 0.0, 1.0)) : 0.38 * sqrt(max(0.0, 1.0 - pow((b.y - 1.12) / 0.34, 2.0))), 0.085 * step(b.y, 1.60)), sh = 1.0 - smoothstep(w1 - 0.02, w1 + 0.02, ax), hd = 1.0 - smoothstep(0.94, 1.06, length(hp / vec2(0.180, 0.230))), mane = 1.0 - smoothstep(0.95, 1.05, length((hp + vec2(0.0, 0.15 * long_ - 0.03)) / vec2(0.222, mix(0.245, 0.42, long_)))), brow = smoothstep(0.05, 0.08, hp.y + 0.10 * abs(hp.x + 0.08) - 0.02 * h2), form = mix(0.74, 1.04, smoothstep(-0.34, 0.30, b.x));
        vec3 cl = h2 < 0.3 ? vec3(0.86, 0.85, 0.82) : h2 < 0.55 ? vec3(0.20, 0.25, 0.38) : h2 < 0.8 ? vec3(0.52, 0.27, 0.23) : vec3(0.62, 0.66, 0.60), hair = mix(vec3(0.085, 0.065, 0.065), vec3(0.27, 0.16, 0.10), step(0.62, h3)), skin = vec3(0.86, 0.65, 0.53);
        col = mix(col, hair, mane * on2); col = mix(col, mix(cl * 0.80, skin * 0.82, step(1.42, b.y)) * form, sh * on2); col = mix(col, skin * mix(0.86, 1.04, smoothstep(-0.14, 0.14, hp.x)), hd * on2); col = mix(col, hair, mane * brow * on2); col = mix(col, vec3(0.30, 0.18, 0.11), step(p1.y, 0.72)); vec2 cup = vec2((fract(x) - 0.88) * 1.25, p1.y - 0.81); col = mix(col, vec3(0.90, 0.89, 0.86), step(abs(cup.x), 0.06) * step(abs(cup.y), 0.10) * step(0.4, h3)); vec2 lp = vec2((fract(q.x / 1.9 + t.x / k * 0.8) - 0.5) * 1.9, q.y + t.y / k * 1.5 - (s.y - 0.75)); col += vec3(1.3, 0.9, 0.5) * (1.0 - smoothstep(0.12, 0.17, length(lp))) + vec3(0.5, 0.3, 0.12) * exp(-dot(lp, lp) * 5.0); }
      col *= mix(0.62, 1.15, cNight); fr = 0.10 + 0.75 * fr; }
    else { // an office, a class, somebody's shop upstairs: lamps along the ceiling, half a blind, boxes on the sill
      vec3 light = mix(vec3(0.95, 1.0, 1.02), vec3(1.05, 0.80, 0.50), step(0.6, c)); col = vec3(0.055, 0.070, 0.095) + 0.03 * cH(floor(back * 0.7) + id); if (ceil_ < D) { vec2 p = q + t.xy / k * ceil_; float tube_ = step(0.42, fract(p.x * 0.42)) * step(fract(p.x * 0.42), 0.62) * step(0.25, fract(ceil_ * 0.36)); col = vec3(0.16, 0.18, 0.21) + light * on * (0.25 + 1.6 * tube_); } else if (floor_ < D) col = vec3(0.06, 0.065, 0.075); else col += light * on * 0.26 * smoothstep(-1.0, 3.5, back.y);
      if (c < 0.42) { float drop = s.y * (0.12 + 0.85 * cH(vec2(id, 11.0))); float in_ = step(s.y - drop, q.y); vec3 bl = mix(vec3(0.74, 0.75, 0.74), vec3(0.80, 0.74, 0.62), a) * (0.80 + 0.20 * step(0.3, fract(q.y / 0.17))) * (0.34 + 0.55 * sun); col = mix(col, bl, in_); }
      else if (c > 0.86) { float w = abs(q.x / s.x - 0.5) * 2.0; col = mix(col, vec3(0.78, 0.76, 0.70) * (0.75 + 0.25 * sin(q.x * 17.0)) * (0.34 + 0.55 * sun), step(0.45 + 0.3 * a, w)); }
      col = mix(col, vec3(0.30, 0.27, 0.24) * (0.4 + 0.6 * sun), step(q.y, 0.5 * cH(vec2(floor(q.x * 1.3), id)) - 0.12)); fr = 0.30 + 0.66 * fr; }
    return mix(col, sk * mix(vec3(0.80, 0.90, 1.0), vec3(1.0), 0.4), clamp(fr, 0.0, 0.94)); }
  // An office high up, looked at from the street: one sees the lamps along its ceiling, blinds let down to one height through a whole room.
  // run: which room; its lamps burn while cOn is above its own number, so they go out one after the other. id: this pane of it; y: how high it hangs; e: metres to a dot
  vec3 cOffice(vec2 q, vec2 s, vec3 t, vec3 n, vec3 v, float run, float id, float y, float sun, float e, vec3 tint) {
    float p = run * 0.73 + id * 1.31, fine = 1.0 - smoothstep(0.12, 0.50, e), a = cH(vec2(run, 5.0)), c = cH(vec2(run, 7.0)), b = cH(vec2(p, 11.0)), up1 = clamp(q.y / s.y, 0.0, 1.0);
    // the sky in it, broken up as no two panes hang alike; other towers stand in that sky
    vec3 nn = normalize(n + vec3(cH(vec2(p, 1.0)) - 0.5, (cH(vec2(p, 2.0)) - 0.5) * 0.7, cH(vec2(p, 4.0)) - 0.5) * 0.034), r = reflect(v, nn); float up = max(r.y, 0.0), az = atan(r.z, r.x) * 5.0 + 1.7, i = floor(az), f = az - i, h = (0.14 + 0.78 * cH(vec2(i, 3.0)) * step(0.42, cH(vec2(i, 6.0)))) * step(0.14, f) * exp(-y / 260.0);
    vec3 sk = mix(mix(skHor, skMid, smoothstep(0.0, 0.35, up)), skZen, smoothstep(0.3, 1.0, up)); float free_ = smoothstep(h - 0.012, h + 0.012, up); if (free_ > 0.0) sk = mix(sk, skyCol(normalize(vec3(r.x, max(r.y, 0.03), r.z)), 0.0), 0.7); vec3 far_ = mix(skSh, skMid, 0.4) * mix(0.32, 0.55, cH(vec2(i, 9.0))) * (1.0 - 0.25 * step(0.5, fract(up * 46.0)) * fine); sk = mix(far_, sk, free_) * tint;
    float mir = smoothstep(0.08, 0.40, cLow); sk = mix(sk * mix(1.0, 0.40, cLowS), cLowC * mix(0.70, 1.35, cH(vec2(p, 21.0))), 0.85 * mir);      // (a wall that looks toward the sunrise: every pane of it shines)
    // the room behind it
    float k = max(t.z, 0.10), ceil_ = t.y > 0.0 ? (s.y + 0.15 - q.y) / t.y * k : 1e3, on = max(step(a, cOn), max(step(cH(vec2(p, 15.0)), cOn * 0.05), step(run, 0.5))); vec3 day = mix(skMid, skHor, 0.45), lamp = mix(vec3(0.84, 0.95, 1.04), vec3(1.14, 0.84, 0.52), step(run < 0.5 ? 0.0 : 1.0 - cWarm, c)), room = day * vec3(0.10, 0.12, 0.15) + mix(skZen, skMid, 0.5) * 0.05;
    if (ceil_ < 9.0) { float x = q.x + t.x / k * ceil_, z = ceil_ * 0.40, row_ = step(0.34, fract(z)) * step(fract(z), 0.47) * step(0.10, fract(x / 1.5 + c)); room = mix(room, day * 0.26, exp(-ceil_ * 0.5)) + lamp * on * (0.30 + 2.1 * mix(0.12, row_, fine)); }
    else { float w = q.y + t.y / k * 9.0; room += lamp * on * (0.24 + 0.16 * smoothstep(0.0, 4.0, w)) * (0.82 + 0.30 * step(0.4, cH(vec2(floor((q.x + t.x / k * 9.0) * 0.5), run)))); }
    if (run < 0.5) { // the hall at the foot: lamps let into its ceiling, far behind a wall of stone with light washing over it, and in that the doors of the lifts
      vec3 warm = vec3(1.16, 0.88, 0.60) * mix(0.55, 1.0, cNight); if (ceil_ < 12.0) { vec2 g = vec2(q.x + t.x / k * ceil_, ceil_) / 2.4; room = warm * vec3(0.44, 0.42, 0.40) * (0.75 + 0.05 * ceil_) + warm * 2.6 * fine * (1.0 - smoothstep(0.09, 0.15, length(fract(g) - 0.5))); }
      else { vec2 w = vec2(q.x, q.y + 0.7) + t.xy / k * 12.0; float lift = step(0.60, fract(w.x / 7.5)) * step(w.y, 5.0), line_ = step(0.02, fract(w.x / 1.9)) * step(0.02, fract(w.y / 2.6)); room = w.y < 0.0 ? warm * vec3(0.20, 0.18, 0.17) : warm * mix(vec3(0.58, 0.49, 0.41), vec3(0.17, 0.15, 0.15), lift) * (0.42 + 0.075 * clamp(w.y, 0.0, 9.0)) * (0.90 + 0.10 * line_); } }
    float down = step(cH(vec2(run, 13.0)), 0.46) * step(0.12, b) * step(0.5, run), drop = s.y * min(1.0, 0.16 + 0.62 * cH(vec2(run, 17.0)) + 0.30 * step(0.86, b)), in_ = down * smoothstep(-0.02, 0.02, q.y - s.y + drop); vec3 bl = (day * 0.40 + vec3(0.62) * sun) * vec3(0.92, 0.92, 0.88) * mix(1.0, 0.82 + 0.26 * step(0.4, fract(q.y / 0.22)), fine) + lamp * on * 0.42; room = mix(room, bl, in_);
    float fr = 0.30 + 0.70 * pow(clamp(1.0 + dot(v, nn), 0.0, 1.0), 2.6); fr *= mix(1.0, 0.45, on * (1.0 - 0.8 * smoothstep(0.10, 0.40, dot(skMid, vec3(0.3333))))) * mix(1.0, 0.6, in_); fr = mix(fr, 0.92, mir);
    vec3 col = mix(room, sk, clamp(fr, 0.0, 0.95)); col *= mix(1.20, 0.72, smoothstep(0.0, 1.0, up1)); vec2 m = min(q, s - q); return col * mix(0.42, 1.0, smoothstep(0.03, 0.05 + e, min(m.x, m.y))) * mix(1.0, 0.30, mir * smoothstep(0.60, 0.68, up1)); }`;
const PAINT = `
  #ifdef RIDE
    diffuseColor.rgb = diffuse * vColor.rgb;        // (the grain of the paint, look.js, lies still in the world: on a thing that travels it would crawl)
  #endif
  { float kd = floor(vCk.x + 0.5); vec2 e2 = fwidth(vCu); float e = max(e2.x, e2.y), fine = 1.0 - smoothstep(0.05, 0.30, e); vec3 n0 = normalize(vCn), v = normalize(vCw - cameraPosition), ac = normalize(vec3(n0.z, 0.0, -n0.x) + vec3(1e-5, 0.0, 0.0)); vec2 sm = sunAt(vCw, n0); cSun = sm.x; float seed = vCk.y + floor(vCi.x * 3.1) * 1.7;
    #ifdef UNDER
    { vec2 s2 = skSunV.xz / max(length(skSunV.xz), 0.01), gl = normalize(vCw.xz - cameraPosition.xz); cLowS = 1.0 - smoothstep(0.08, 0.42, skSunV.y);
      cLow = cLowS * smoothstep(-0.35, 1.0, dot(n0.xz, vec2(s2.x * 0.588 + s2.y * 0.809, s2.y * 0.588 - s2.x * 0.809)));      // (its middle lies well to the left of the sun, so that a corner has a bright side and a dark one)
      cLowC = skHor * mix(vec3(0.62, 0.92, 1.02), vec3(1.02, 0.70, 0.98), exp(-110.0 * (1.0 - dot(gl, s2)))); }      // (rosy near the sunrise, greener away from it)
    #endif
    vec3 aq = normalize(vec3(vCq.z, 0.0, -vCq.x) + vec3(1e-5, 0.0, 0.0)), sl = vec3(dot(skSunV, ac), skSunV.y, dot(skSunV, n0)); vec2 dx = dFdx(vCu), dy = dFdy(vCu);
    #ifdef SHEER
      { float id = vCk.y * 7.31, w1 = fract((vCu.x * 0.72 + vCu.y) / 7.0 + cH(vec2(id, 6.0))), band = smoothstep(0.30, 0.31, w1) * (1.0 - smoothstep(0.52, 0.53, w1)) + smoothstep(0.58, 0.59, w1) * (1.0 - smoothstep(0.63, 0.64, w1)); vec3 nn = normalize(n0 + vec3(cH(vec2(id, 1.0)) - 0.5, (cH(vec2(id, 2.0)) - 0.5) * 0.6, cH(vec2(id, 4.0)) - 0.5) * 0.035); float fr = pow(clamp(1.0 - max(dot(-v, nn), 0.0), 0.0, 1.0), 2.5);
        cOver = cSkyIn(reflect(v, nn)) * mix(vec3(0.80, 0.90, 1.0), vec3(1.0), 0.4); cOverK = 1.0; cRough = 0.2; diffuseColor.a = clamp(0.07 + 0.75 * fr + 0.07 * band * (1.0 - 0.6 * cNight), 0.0, 0.92); }
    #else
    if (kd < 2.5 || (kd > 5.5 && kd < 6.5) || kd > 9.5) { vec3 c = diffuseColor.rgb; vec2 w = vCk.w > 0.5 ? vec2(vCu.x, vCw.y) : vec2(dot(vCp, aq) + dot(vCi, vec3(3.0)), vCw.y); bool side = n0.y < 0.5;
      if (kd > 0.5 && kd < 1.5 && side) { vec2 g = vCu / vec2(0.46, 0.23); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g), m = min(f, 1.0 - f) * vec2(0.46, 0.23); c *= 1.0 + fine * (0.16 * (cH(floor(g)) - 0.5) - 0.24 * (1.0 - smoothstep(0.006, 0.03, min(m.x, m.y)))); cRough = 0.55; }
      if (kd > 1.5 && kd < 2.5 && side) { vec2 g = vCu / vec2(2.4, 2.6), f = fract(g), m = min(f, 1.0 - f) * vec2(2.4, 2.6); float l = max(cL(m.x, 0.05, e), cL(m.y, 0.05, e)); c *= (0.95 + 0.09 * cH(floor(g) + seed)) * (1.0 - 0.45 * l * (1.0 - smoothstep(0.1, 0.5, e))); }
      if (kd > 9.5) { float f = fract(vCu.x / 0.19), a = 1.0 - smoothstep(0.03, 0.13, e), j = fract(vCu.x / 4.8) * 4.8; c *= mix(0.88, 0.68 + 0.38 * smoothstep(0.0, 0.34, f) * (1.0 - smoothstep(0.66, 1.0, f)), a); c *= 1.0 - 0.55 * cL(min(j, 4.8 - j), 0.07, e); }
      else if (kd > 5.5) { float f = fract(vCu.y / 0.26); c *= mix(0.72, 0.42 + 0.75 * f, 1.0 - smoothstep(0.03, 0.14, e)); }
      if (side) { float run = cN(vec2(w.x * 1.9, w.y * 0.10)) * 0.55 + cN(vec2(w.x * 6.5, w.y * 0.22 + 9.0)) * 0.45, big = cN(w * 0.16 + seed); float dirt = smoothstep(0.50, 0.86, run) * 0.55 + 0.25 * smoothstep(0.55, 0.9, big) + 0.35 * smoothstep(2.6, 0.0, vCw.y - smY); c = mix(c, c * vec3(0.50, 0.51, 0.53) + vec3(0.012, 0.010, 0.006), clamp(dirt, 0.0, 1.0) * 0.72 * vCk.z); }
      else if (n0.y > 0.5) c *= 0.74 + 0.34 * cN(vCp.xz * 0.7) * (0.6 + 0.8 * cN(vCp.xz * 3.1));
      // lamps let into it at even steps (the seed says how far apart, the first 1.2 along) light what is round them: how much, over 1 in the fourth number
      if (vCk.w > 1.0) { float dl = (fract((vCu.x - 1.2) / vCk.y + 0.5) - 0.5) * vCk.y; cAdd = c * vec3(1.0, 0.72, 0.44) * (vCk.w - 1.0) * (0.10 + exp(-dl * dl / 4.5)) * exp(-1.1 * max(vCu.y, 0.0)) * cNight; }
      #ifdef CLIMB
      else cAdd = c * vec3(0.92, 1.0, 0.90) * cClimb * exp(-max(vCw.y - smY, 0.0) / 34.0) * (0.55 + 0.45 * max(0.0, -n0.y) + 0.25 * abs(n0.z));
      #endif
      #ifdef UNDER
      vec2 gl = normalize(vCw.xz - cameraPosition.xz); float mid_ = smoothstep(0.84, 0.995, dot(gl, skSunV.xz) / max(length(skSunV.xz), 0.01));
      cAdd += c * skHor * cUnder * (mix(vec3(0.04), mix(vec3(0.42, 0.62, 0.98), vec3(1.25, 1.18, 1.12), mid_), cLowS) * smoothstep(0.15, 0.7, -n0.y));
      cAdd += c * cLowC * cUnder * 2.3 * cLow * (1.0 - abs(n0.y));
      #endif
      diffuseColor.rgb = c; }
    else if (kd > 8.5) { vec2 s = vCk.zw, q = vCu; float at_ = floor(vCi.x * 3.1) * 1.7, run = floor(vCk.y), id = floor(fract(vCk.y) * 64.0);
      if (sl.z > 0.02) { vec2 off = sl.xy / sl.z * 0.42; float e3 = 0.03 + e; cSun *= smoothstep(-e3, e3, s.y - off.y - q.y) * (off.x > 0.0 ? smoothstep(-e3, e3, s.x - off.x - q.x) : smoothstep(-e3, e3, q.x + off.x)); } else cSun = 0.0;
      cOver = cOffice(q, s, vec3(dot(v, ac), v.y, -dot(v, n0)), n0, v, run < 0.5 ? 0.0 : run + at_, id, vCw.y - smY, cSun, e, diffuseColor.rgb) * (1.0 + 0.14 * cSun); cOverK = 1.0; cRough = 0.2; }
    else if (kd < 3.5 || (kd > 4.5 && kd < 5.5) || kd > 7.5) { bool shop = kd > 4.0; vec2 s = vCk.zw, q = vCu; vec3 t = vec3(dot(v, ac), v.y, -dot(v, n0));
      if (sl.z > 0.02) { float deep = kd > 7.5 ? 0.5 : shop ? 1.5 : 0.42; vec2 off = sl.xy / sl.z * deep; float e3 = 0.03 + e; cSun *= smoothstep(-e3, e3, s.y - off.y - q.y) * (off.x > 0.0 ? smoothstep(-e3, e3, s.x - off.x - q.x) : smoothstep(-e3, e3, q.x + off.x)); } else cSun = 0.0;
      cOver = cPane(q, s, t, n0, v, seed * 7.31, shop, kd > 7.5, cSun); cOver *= 1.0 + 0.14 * cSun; cOverK = 1.0; cRough = 0.2; }
    else if (kd < 4.5) { vec3 c = cPic(vCk.z, vCu, dx, dy) * vColor.rgb; diffuseColor.rgb = c * (0.93 + 0.07 * cN(vCw.xy * 0.8 + vCw.z)); cAdd = c * vCk.w * cGlow; cRough = 0.55; }
    else { float n = vCk.y + cCut, fr_ = fract(n + 0.001), i0 = floor(n + 0.001), go = step(vCu.x, smoothstep(0.0, 1.0, fr_)) * step(0.004, fr_), i = mod(i0 + go, 8.0); vec2 u = vCu, z = (u - 0.5) * (0.97 - 0.05 * (0.5 + 0.5 * sin(cBeat * 0.2 + i))) + 0.5; vec2 o = vec2(mod(i, 2.0) * 0.5, 1.0 - 0.28125 * (floor(mod(i, 4.0) / 2.0) + 1.0)), sc = vec2(0.5, 0.28125); vec3 c = cPic(floor(i / 4.0), o + clamp(z, 0.004, 0.996) * sc, dx * sc, dy * sc);
      vec2 g = fract(vCu * vCk.zw / 0.16) - 0.5; float dot_ = 1.0 - smoothstep(0.02, 0.09, e * 0.0 + max(length(dFdx(vCu * vCk.zw)), length(dFdy(vCu * vCk.zw)))); c *= mix(1.0, 1.35 * (1.0 - smoothstep(0.25, 0.5, length(g))), dot_ * 0.6);
      vec2 b = fract(vCu * vCk.zw / 2.56), m = min(b, 1.0 - b); c *= 1.0 - 0.10 * (1.0 - smoothstep(0.004, 0.02, min(m.x, m.y))); vec3 r = reflect(v, n0); cOver = c * c * mix(1.18, 1.5, cNight) + c * 0.12 + 0.04 * cSkyIn(r); cOverK = 1.0; }
    #endif
  }`;
const NIGHT = { value: 0 }, CUT = { value: 0 }, BEAT = { value: 0 };
const uniform = (v) => typeof v === 'object' ? v : { value: v };
export const skinMat = (sun = null, { night = 0, on = 0.62 * (night.value ?? night), cut = CUT, beat = BEAT, glow = 1, climb = 0, warm = 0.30, under = 0, ride = false, own = null, sheer = false, name = 'day' } = {}) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), hours = typeof on === 'object'; const D = { ...(hours ? { HOURS: '' } : {}), ...(climb ? { CLIMB: '' } : {}), ...(under ? { UNDER: '' } : {}), ...(ride ? { RIDE: '' } : {}), ...(own ? { OWN: '' } : {}), ...(sheer ? { SHEER: '' } : {}) }; if (Object.keys(D).length) m.defines = { ...m.defines, ...D }; m.customProgramCacheKey = () => 'cityskin' + (sun?.key || '') + Object.keys(D).join(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), sun || NOSUN(), { cT: { value: stack(T).t }, ...(own ? { cTo: { value: stack(own).t }, cTl: { value: stack(own).at } } : {}), cCut: cut, cBeat: beat, cNight: uniform(night), cOn: uniform(on), cGlow: uniform(glow), cClimb: uniform(climb), cWarm: uniform(warm), cUnder: uniform(under) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; attribute vec2 aU; varying vec3 vCw, vCn, vCp, vCq; flat varying vec3 vCi; flat varying vec4 vCk; varying vec2 vCu;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 cm = modelMatrix;
      #ifdef USE_INSTANCING
        cm = modelMatrix * instanceMatrix;
      #endif
      vCw = (cm * vec4(position, 1.0)).xyz; vCn = mat3(cm) * normal; vCi = cm[3].xyz; vCk = aK; vCu = aU;
      #ifdef RIDE
        cm = mat4(1.0);
        #ifdef USE_INSTANCING
          cm = instanceMatrix;
        #endif
        vCp = (cm * vec4(position, 1.0)).xyz; vCq = mat3(cm) * normal; vCi = cm[3].xyz;
      #endif
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKY_GLSL + HEAD(sun) + PANES).replace('#include <color_fragment>', '#include <color_fragment>\n' + PAINT).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cRough;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= cSun; reflectedLight.directSpecular *= cSun;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, cOver, cOverK) + cAdd;\n#include <opaque_fragment>'); };
  if (sheer) { m.transparent = true; m.depthWrite = false; } m.name = (sheer ? 'glass ' : 'cityskin ') + name; return m;
};

// ---------------------------------------------------------------- the mesher
const _c = new THREE.Color(), _M = new THREE.Matrix4(), _N = new THREE.Matrix3(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export class Skin {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.U = []; this.I = []; this.seed = 1; this.dirt = 1; this.on(0, 0); }
  on(ry, out, x = 0, z = 0) { this.c = Math.cos(ry); this.s = Math.sin(ry); this.o = out; this.x = x; this.z = z; return this; }
  v(a, y, o, na, ny, no, C, t, K, u, w) { o += this.o; const { c, s } = this; this.P.push(this.x + c * a + s * o, y, this.z - s * a + c * o); this.N.push(c * na + s * no, ny, -s * na + c * no); this.C.push(C.r * t, C.g * t, C.b * t); this.K.push(...K); this.U.push(u, w); }
  q(pts, n, C, t, K, uv) { const b = this.P.length / 3; pts.forEach((p, i) => this.v(...p, ...n, C, Array.isArray(t) ? t[i] : t, K, ...uv[i])); this.I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  // o: how far its back is out of the wall; the back is left out. ao: how much darker below than above
  box(a, y, o, w, h, d, col, kind = PLAIN, { ao = 0.12, back = false, dirt = this.dirt } = {}) {
    const x0 = a - w / 2, x1 = a + w / 2, y1 = y + h, o1 = o + d, C = _c.set(col).clone(), K = [kind, this.seed, dirt, 0], lo = 1 - ao;
    this.q([[x0, y, o1], [x1, y, o1], [x1, y1, o1], [x0, y1, o1]], [0, 0, 1], C, [lo, lo, 1, 1], K, [[x0, y], [x1, y], [x1, y1], [x0, y1]]);
    this.q([[x1, y, o1], [x1, y, o], [x1, y1, o], [x1, y1, o1]], [1, 0, 0], C, [lo, lo, 1, 1], K, [[0, y], [d, y], [d, y1], [0, y1]]); this.q([[x0, y, o], [x0, y, o1], [x0, y1, o1], [x0, y1, o]], [-1, 0, 0], C, [lo, lo, 1, 1], K, [[0, y], [d, y], [d, y1], [0, y1]]);
    this.q([[x0, y1, o1], [x1, y1, o1], [x1, y1, o], [x0, y1, o]], [0, 1, 0], C, 1, K, [[x0, 0], [x1, 0], [x1, d], [x0, d]]); if (y > 0.05) this.q([[x0, y, o], [x1, y, o], [x1, y, o1], [x0, y, o1]], [0, -1, 0], C, 0.62, K, [[x0, 0], [x1, 0], [x1, d], [x0, d]]);
    if (back) this.q([[x1, y, o], [x0, y, o], [x0, y1, o], [x1, y1, o]], [0, 0, -1], C, [lo, lo, 1, 1], K, [[x0, y], [x1, y], [x1, y1], [x0, y1]]); return this;
  }
  flat(a, y, o, w, h, K, uv, C = _c.set(0xffffff)) { const x0 = a - w / 2, x1 = a + w / 2; this.q([[x0, y, o], [x1, y, o], [x1, y + h, o], [x0, y + h, o]], [0, 0, 1], C, 1, K, uv); return this; }
  pane(a, y, o, w, h, kind = WINDOW, run = null, tint = 0xffffff) { this.seed = (this.seed * 16807 + 11) % 9973 * 0.37 % 97 + 1; return this.flat(a, y, o, w, h, [kind, run === null ? this.seed : Math.floor(run) + (Math.floor(this.seed * 13) % 64 + 0.3) / 64, w, h], [[0, 0], [w, 0], [w, h], [0, h]], _c.set(tint)); }
  pic(a, y, o, w, h, [t, u0, v0, u1, v1], power = 0.1) { return this.flat(a, y, o, w, h, [PICTURE, 0, t, power], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); }
  led(a, y, o, w, h, n = 0) { return this.flat(a, y, o, w, h, [LED, n, w, h], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  add(g, a, y, o, col, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, kind = PLAIN, dirt = this.dirt, own = null, pic = null, K = own ? own[0] : pic ? [PICTURE, 0, pic[0][0], pic[1]] : [kind, this.seed, dirt, 0] } = {}) {
    const { c, s: n, x, z } = this, p = g.attributes.position, q = g.attributes.normal, w = pic && g.attributes.uv, C = _c.set(col).clone(), b = this.P.length / 3, uv = (i) => own ? own.slice(1) : pic ? [pic[0][1] + (pic[0][3] - pic[0][1]) * w.getX(i), pic[0][2] + (pic[0][4] - pic[0][2]) * w.getY(i)] : [p.getX(i) * sx, p.getY(i) * sy]; _M.compose(_v.set(a, y, o + this.o), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz)); _N.getNormalMatrix(_M);
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(_M); this.P.push(x + c * _v.x + n * _v.z, _v.y, z - n * _v.x + c * _v.z); this.U.push(...uv(i)); _v.fromBufferAttribute(q, i).applyMatrix3(_N).normalize(); this.N.push(c * _v.x + n * _v.z, _v.y, -n * _v.x + c * _v.z); this.C.push(C.r, C.g, C.b); this.K.push(...K); }
    const I = g.index, m = I ? I.count : p.count; for (let i = 0; i < m; i++) this.I.push(b + (I ? I.getX(i) : i)); return this;
  }
  // the same things bent round a corner of radius R whose middle is this frame's own: a is an angle here
  bend(f, a0, a1, n) { const { c, s, o, x, z } = this, ry = Math.atan2(s, c); for (let i = 0; i < n; i++) { const m = a0 + (a1 - a0) * (i + 0.5) / n; this.on(ry + m, o, x, z); f(i, 2 * o * Math.tan((a1 - a0) / n / 2)); } this.c = c; this.s = s; return this; }
  // (then it lets go of what it was made from: a street of houses, each kept by whatever still moves on it, held 270 MB of plain numbers to the end of the chapter)
  geo() { if (this.made && !this.P.length) return this.made; const g = this.made = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('color', F(this.C, 3)); g.setAttribute('aK', F(this.K, 4)); g.setAttribute('aU', F(this.U, 2)); g.setIndex(this.I); g.computeBoundingSphere(); this.P = []; this.N = []; this.C = []; this.K = []; this.U = []; this.I = []; return g; }
  mesh(name, m) { const o = mesh(this.geo(), m); o.name = name; return o; }
}
