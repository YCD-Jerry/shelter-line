// The meadow's look (beats 128 to 192): the grass as a living field instead of one flat green, and its night.
// Day: broad drifts of tone in the grass (sunlit yellow-green, lush deep green, cool clover), and the wind seen
// crossing it in soft bands of light. Night (from beat 176): moonlight instead of an orange dusk, so the grass goes
// blue-green and the amber lamps carry the warmth; fireflies rise over the field, and gather and flare at each tap.
// world.js calls: meadowGrass(sh, 'vWxz') inside the grass materials, meadowLook(beat, t) every frame,
// firefliesBuild(ctx) in meadowSet, firefliesTap(x, z).
import * as THREE from 'three';
import { held, known } from './rewind.js';

export const MEADOW_U = { t: { value: 0 }, n: { value: 0 } };
// night palette (replaces the orange dusk keys at 177.5 and 189.6)
export const MEADOW_NIGHT = { sun: [0xc4d6ff, 1.7, -10, 14], hs: 0x6a7ed0, hg: 0x121c30, hi: 0.78, bg: 0x121a3c, cloud: [0x3a4468, 0.3], ex: 1.06, bloom: 0.95, aces: 0.3, sat: 1.08, fog: [26, 120] };
// inject after the map: v = name of a varying holding world x, z
export function meadowGrass(sh, v) {
  sh.uniforms.uMT = MEADOW_U.t; sh.uniforms.uMN = MEADOW_U.n;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uMT, uMN;
    float mdH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float mdN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mdH(i), mdH(i + vec2(1, 0)), f.x), mix(mdH(i + vec2(0, 1)), mdH(i + vec2(1, 1)), f.x), f.y); }
    float mdF(vec2 p) { return 0.5 * mdN(p) + 0.3 * mdN(p * 2.1 + 3.0) + 0.2 * mdN(p * 4.3 + 9.0); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
    { vec2 mp = ${v}; float a = mdF(mp * 0.045), b = mdF(mp * 0.13 + 5.0);
      vec3 tone = mix(vec3(0.7, 0.9, 0.7), vec3(1.17, 1.1, 0.76), smoothstep(0.3, 0.7, a));           // lush hollows, sunlit rises
      tone = mix(tone, vec3(0.78, 0.98, 0.9), smoothstep(0.6, 0.78, b) * 0.6);                             // cool drifts of clover
      float w = sin(dot(mp, vec2(0.17, 0.11)) + mdF(mp * 0.06 + uMT * 0.05) * 7.0 - uMT * 1.5);            // the wind crossing the field
      float sheen = smoothstep(0.55, 1.0, w) * (0.5 + 0.5 * mdN(mp * 0.4));
      diffuseColor.rgb *= tone * (1.0 + 0.3 * sheen * (1.0 - 0.6 * uMN));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.98, 1.2), uMN); }`);
}
let FF = null;
// ctx: { root, mids (midline points with beat, x, z), yOf(beat), PX, PZ, r, b0, b1, low }
export function firefliesBuild(ctx) {
  const { root, mids, yOf, PX, PZ, r, low } = ctx, N = low ? 160 : 380, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  if (!mids.length) return null;
  for (let i = 0; i < N; i++) { const m = mids[Math.floor(r() * mids.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.2 + r() * r() * 16;
    pos[i * 3] = m.x + PX * sd * lat + (r() - 0.5) * 3; pos[i * 3 + 1] = yOf(m.beat) + 0.25 + r() * r() * 2.4; pos[i * 3 + 2] = m.z + PZ * sd * lat + (r() - 0.5) * 3;
    seed[i * 3] = r() * 6.28; seed[i * 3 + 1] = 0.5 + r(); seed[i * 3 + 2] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aS; uniform float uT, uK, uPx; uniform vec4 uTap; varying float vA;
      void main() { vec3 p = position; float ph = aS.x, sp = aS.y;
        p.x += sin(uT * 0.5 * sp + ph) * 0.7 + sin(uT * 1.3 + ph * 3.0) * 0.15; p.z += cos(uT * 0.42 * sp + ph * 1.7) * 0.7; p.y += sin(uT * 0.8 * sp + ph * 2.3) * 0.3;
        float ta = uT - uTap.z, d = length(p.xz - uTap.xy), near = exp(-d * d / 40.0) * exp(-ta * 0.9) * step(0.0, ta);   // a tap: those near it lift and flare
        p.y += near * (1.2 + aS.z) * (1.0 - exp(-ta * 3.0));
        float blink = smoothstep(0.1, 0.9, sin(uT * (1.1 + sp) + ph * 5.0) * 0.5 + 0.5);
        vA = uK * (0.25 + 0.75 * blink + 1.5 * near);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * (0.27 + 0.16 * aS.z + 0.2 * near) / -mv.z, uPx * 0.03); }`,
    fragmentShader: `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; float a = exp(-d * d * 5.0) + 0.35 * exp(-d * 2.5); if (a < 0.02) discard;
        gl_FragColor = vec4(mix(vec3(0.75, 1.0, 0.35), vec3(1.0, 0.95, 0.6), exp(-d * d * 14.0)) * a * vA, 1.0); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; root.add(pts);
  return FF = { pts, m, b0: ctx.b0, b1: ctx.b1 };
}
export function firefliesTap(x, z) { if (FF && FF.pts.visible) FF.m.uniforms.uTap.value.set(x, z, FF.m.uniforms.uT.value, 0); }
// every frame: time, how far into the night (0..1), the fireflies
export function meadowLook(beat, t, night0, dark, pxH) {
  MEADOW_U.t.value = t; const k = Math.min(1, Math.max(0, (beat - night0) / 1.5)) * (beat < dark + 2 ? 1 : 0); MEADOW_U.n.value = k * k * (3 - 2 * k);
  if (FF) { const on = beat > FF.b0 - 0.5 && beat < FF.b1 + 0.4; FF.pts.visible = on;
    if (on) { const u = FF.m.uniforms; u.uT.value = t; u.uPx.value = pxH; u.uK.value = Math.min(1, Math.max(0, (beat - FF.b0 + 0.5) / 2.5)) * Math.min(1, Math.max(0, (FF.b1 + 0.4 - beat) / 0.5)); } }
}

// ---------------------------------------------------------------------------------------------------------------
// The day's detail. Drifts of tall flowers: spires that grow in loose colonies where a slow field of noise is high,
// one colour to a colony (violet, rose, white, gold), thinning at the edges, never close to the way. world.js plants
// them with its own instancing (so they take the build wave, the wind and the light like everything else there).
const dH = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const dN = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, w = z - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
  return (dH(i, j) * (1 - u) + dH(i + 1, j) * u) * (1 - w) + (dH(i, j + 1) * (1 - u) + dH(i + 1, j + 1) * u) * w; };
const dF = (x, z) => 0.55 * dN(x, z) + 0.3 * dN(x * 2.3 + 7, z * 2.3 + 3) + 0.15 * dN(x * 5.1 + 1, z * 5.1 + 9);
const SPIRE = [[0x8f7dff, 0xa893ff, 0x6f66e8], [0xff8fc0, 0xffa9cf, 0xf0699f], [0xffffff, 0xfff4fb, 0xf2ecff], [0xffd24f, 0xffe27a, 0xffb93a]];
// ctx: { cells [{x, z, bn}], gyAt(x, z), dist(x, z, bn), half, r, low, b0, b1 } -> [{ x, z, gy, s, ry, col, lx, lz }]
export function driftPlan(ctx) {
  const { cells, gyAt, dist, half, r, low } = ctx, out = [], MAX = low ? 1400 : 3600;
  for (const c of cells) {
    if (c.bn < ctx.b0 || c.bn > ctx.b1) continue;
    const f = dF(c.x * 0.085 + 11, c.z * 0.085 + 4); if (f < 0.5) { r(); continue; }
    const dens = Math.min(1, (f - 0.5) / 0.08), fam = SPIRE[Math.floor(dF(c.x * 0.03 + 40, c.z * 0.03 + 17) * 9.99) % 4];
    for (let i = 0, n = low ? 2 : 3; i < n; i++) {
      if (r() > dens * 0.9) continue;
      const x = c.x + (r() - 0.5) * 1.6, z = c.z + (r() - 0.5) * 1.6, d = dist(x, z, c.bn), gy = gyAt(x, z);
      if (gy == null || d < half + 1.7 || d > 17) continue;
      const near = Math.min(1, (d - half - 1.7) / 3.2);                       // short by the way, full height further out
      out.push({ x, z, gy, ry: r() * 6.28, s: (0.85 + r() * 0.6) * (0.55 + 0.45 * near), col: fam[Math.floor(r() * 3)], lx: (r() - 0.5) * 0.22, lz: (r() - 0.5) * 0.22 });
    }
  }
  while (out.length > MAX) out.splice(Math.floor(r() * out.length), 1);
  return out;
}
// one spire, 1 m tall: a stalk with long narrow leaves in a rosette and up the stem (vertex colours, greens), and the
// blossoms apart (white, tinted per plant): open five-lipped bells below, hanging a little, buds above, a green-white tip
export function spireGeos() {
  const stalk = [], sc = [], bl = [], bc = [], G = new THREE.Color();
  const tri = (P, C, a, b, c, ka, kb, kc) => { P.push(...a, ...b, ...c); for (const k of [ka, kb, kc]) k.isColor ? C.push(k.r, k.g, k.b) : C.push(k, k, k); };
  const g0 = new THREE.Color(0x4d7f36), g1 = new THREE.Color(0x86bb55), g2 = new THREE.Color(0xa6d070);
  for (let k = 0; k < 3; k++) { const a0 = k * 2.094, a1 = a0 + 2.094, w = 0.018; tri(stalk, sc, [Math.cos(a0) * w, 0, Math.sin(a0) * w], [Math.cos(a1) * w, 0, Math.sin(a1) * w], [0, 1, 0], g0, g0, g1); }
  for (let k = 0; k < 9; k++) { const low = k < 5, a = k * 2.4 + 0.3, y = low ? 0.01 : 0.1 + (k - 5) * 0.07, L = low ? 0.3 : 0.2 - (k - 5) * 0.025, W = low ? 0.034 : 0.024, c = Math.cos(a), s = Math.sin(a);     // leaves arch up and over
    const at = (t, sd) => [c * L * t - s * W * sd, y + (low ? 0.2 : 0.13) * Math.sin(t * 2.3), s * L * t + c * W * sd], m0 = at(0.45, -1), m1 = at(0.45, 1), tip = at(1, 0);
    tri(stalk, sc, at(0, 0), m0, m1, g0, g1, g1); tri(stalk, sc, m1, m0, tip, g1, g1, g2); }
  for (let i = 0; i < 17; i++) { const t = i / 16, y = 0.34 + Math.pow(t, 0.92) * 0.62, a = i * 2.4, out = 0.028 * (1 - t * 0.7), D = 0.105 * (1 - t * 0.62), R = 0.052 * (1 - t * 0.6), c = Math.cos(a), s = Math.sin(a), sh = 0.78 + 0.24 * t;
    const o = [c * out, y + D * 0.22, s * out], dir = [c * 0.86, -0.5 + t * 0.9, s * 0.86], up = [-dir[1] * c, 0.86, -dir[1] * s], sd = [-s, 0, c];
    const n = t > 0.62 ? 3 : 5, open = t > 0.62 ? 0.55 : 1, lip = []; for (let k = 0; k < n; k++) { const b = k / n * 6.283 + a, e = R * open; lip.push([0, 1, 2].map(q => o[q] + dir[q] * D + (up[q] * Math.cos(b) + sd[q] * Math.sin(b)) * e)); }
    for (let k = 0; k < n; k++) { const l = 1.0 + 0.12 * Math.cos(k / n * 6.283 + a); tri(bl, bc, o, lip[k], lip[(k + 1) % n], sh * 0.66, sh * l, sh * l); }
    if (n === 5) { const th = [0, 1, 2].map(q => o[q] + dir[q] * D * 0.6); for (let k = 0; k < 5; k += 2) tri(bl, bc, th, lip[(k + 1) % 5], lip[k], sh * 0.5, sh * 0.95, sh * 0.95); } }      // the darker throat
  const mk = (P, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  return { stalk: mk(stalk, sc), bloom: mk(bl, bc) };
}
// a dandelion clock, radius about 0.1: a seed head of fine stars standing off a small brown heart (was a white ball)
export function clockGeo() {
  const P = [], C = [], N = [], put = (v, k, n) => { P.push(...v); C.push(k[0], k[1], k[2]); N.push(...n); }, W = [1, 1, 1], B = [0.5, 0.42, 0.3], up = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const n = 46; for (let i = 0; i < n; i++) { const y = 1 - 1.86 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), th = i * 2.39996; d.set(Math.cos(th) * q, y, Math.sin(th) * q); up.set(0.3, 1, 0.2).normalize(); a.crossVectors(d, up).normalize(); b.crossVectors(d, a);
    const R = 0.1 * (0.94 + 0.12 * ((i * 0.618) % 1)), S = 0.026, nn = [d.x * 0.6, 0.8 * 0.6 + d.y * 0.4, d.z * 0.6], at = (u, v, r) => [d.x * r + a.x * u + b.x * v, d.y * r + a.y * u + b.y * v, d.z * r + a.z * u + b.z * v];
    for (let k = 0; k < 3; k++) { const e = k * 2.094 + i, w = 0.42; put(at(0, 0, R * 0.9), W, nn); put(at(Math.cos(e - w) * S, Math.sin(e - w) * S, R), W, nn); put(at(Math.cos(e + w) * S, Math.sin(e + w) * S, R), W, nn); }      // the parachute, three rays
    put([0, 0, 0], B, nn); put(at(0.0022, 0, R * 0.9), W, nn); put(at(-0.0022, 0, R * 0.9), W, nn); }                                                                // its thread
  const h = new THREE.IcosahedronGeometry(0.026, 0), hp = h.attributes.position, hn = h.attributes.normal; for (let i = 0; i < hp.count; i++) put([hp.getX(i), hp.getY(i), hp.getZ(i)], B, [hn.getX(i), hn.getY(i), hn.getZ(i)]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// a standing stone, 1 by 1 by 1, its foot at y 0: a slab split from the rock, its faces a little hollowed, its long edges
// worn round, ledges where the beds of the stone part; flat: a level top for the line to run on, else a broken, slanting one
export function menhirGeo(seed, flat = false) {
  const NA = 40, NR = 16, pos = [], col = [], idx = [], h = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233 + seed * 3.7) * 43758.5453; return q - Math.floor(q); }, pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const beds = [0, 1, 2, 3].map(i => ({ y: 0.16 + i * 0.22 + 0.1 * h(i, 1), d: (h(i, 2) - 0.5) * 0.09, x: (h(i, 3) - 0.5) * 0.05 })), slant = flat ? 0 : (h(5, 5) - 0.5) * 0.36, topAt = (x, z) => 1 + slant * x + (flat ? 0 : 0.05 * Math.sin(x * 9 + seed) * Math.cos(z * 7));
  const cut = [0, 1].map(i => ({ a: h(i, 7) * 6.283, d: 0.5 + 0.1 * h(i, 8), y: 0.45 + 0.4 * h(i, 9) }));        // a corner or two broken off high up
  for (let j = 0; j <= NR; j++) { const v = j / NR; for (let i = 0; i < NA; i++) { const a = i / NA * 6.28319, c = Math.cos(a), s = Math.sin(a); let x = pw(c, 0.42) * 0.5, z = pw(s, 0.42) * 0.5;
      let f = (flat ? 1.05 - 0.09 * v : 1.02 - 0.2 * v * v - 0.03 * v) + 0.035 * Math.sin(a * 3 + seed + v * 4) + 0.03 * Math.sin(a * 5 + v * 9 + seed * 2) + 0.025 * (h(i, j) - 0.5) + 0.1 * Math.pow(1 - v, 6), ox = 0;
      for (const b of beds) if (v > b.y) { f += b.d * (flat ? 0.5 : 1); ox += b.x * (flat ? 0.4 : 1); }
      x = x * f + ox; z *= f; if (!flat) for (const q of cut) { const k = Math.cos(q.a) * x + Math.sin(q.a) * z - (q.d - 0.35 * Math.max(0, v - q.y)); if (k > 0) { x -= Math.cos(q.a) * k; z -= Math.sin(q.a) * k; } }
      let y = v * (j === NR ? 0.985 : 1) * topAt(x, z); pos.push(x, y, z); const seam = Math.min(...beds.map(b => Math.abs(v - b.y))) < 0.03 ? 0.84 : 1, k = (0.6 + 0.42 * Math.min(1, v * 2.2)) * seam * (0.94 + 0.12 * h(i >> 2, j >> 1)); col.push(k, k * 0.985, k * 0.95); } }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const n = (i + 1) % NA, a = j * NA + i, b = j * NA + n; idx.push(a, a + NA, b, b, a + NA, b + NA); }
  let base = NR * NA; for (const [f, dy] of [[0.94, 0.012], [0.5, 0.015]]) { const o = pos.length / 3; for (let i = 0; i < NA; i++) { const x = pos[(NR * NA + i) * 3] * f, z = pos[(NR * NA + i) * 3 + 2] * f; pos.push(x, (0.985 + dy) * topAt(x, z), z); col.push(1.04, 1.03, 0.99); }
    for (let i = 0; i < NA; i++) { const n = (i + 1) % NA; idx.push(base + i, o + i, base + n, base + n, o + i, o + n); } base = o; }
  const o = pos.length / 3; pos.push(0, topAt(0, 0), 0); col.push(1.04, 1.03, 0.99); for (let i = 0; i < NA; i++) idx.push(base + i, o, base + (i + 1) % NA);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Butterflies over the day meadow (they settle as the night comes), and seed-down drifting on the wind in the sun.
// A tap sends those near it up and away.
let LIFE = null;
const BFLY = [0xffffff, 0xfff3a8, 0x9fd0ff, 0xffb45e, 0xffc3dd, 0xfffbe0];
// ctx: { root, mids, yOf(beat), PX, PZ, r, low, b0, b1 }
export function meadowLifeBuild(ctx) {
  const { root, mids, yOf, PX, PZ, r, low } = ctx; if (!mids.length) return null;
  const N = low ? 40 : 96, g = new THREE.InstancedBufferGeometry();
  // two wings, each a fore and a hind lobe; x = out from the body (sign = side), z = along it
  const W = [], U = [];
  for (const sd of [-1, 1]) { const q = (x, z) => { W.push(sd * x, 0, z); U.push(sd, x); };
    q(0, 0.02); q(1, 0.55); q(0.9, -0.05); q(0, 0.02); q(0.9, -0.05); q(0, -0.12);        // fore wing
    q(0, -0.1); q(0.72, -0.2); q(0.45, -0.62); q(0, -0.1); q(0.45, -0.62); q(0, -0.34); }  // hind wing
  g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 2));
  const aP = new Float32Array(N * 4), aS = new Float32Array(N * 4), aC = new Float32Array(N * 3), col = new THREE.Color();
  for (let i = 0; i < N; i++) { const m = mids[Math.floor(r() * mids.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.6 + r() * r() * 9;
    aP[i * 4] = m.x + PX * sd * lat + (r() - 0.5) * 4; aP[i * 4 + 1] = yOf(m.beat) + 0.45 + r() * 1.1; aP[i * 4 + 2] = m.z + PZ * sd * lat + (r() - 0.5) * 4; aP[i * 4 + 3] = m.beat;
    aS[i * 4] = r() * 6.28; aS[i * 4 + 1] = 0.6 + r() * 0.8; aS[i * 4 + 2] = 0.2 + r() * 0.12; aS[i * 4 + 3] = r();
    col.set(BFLY[Math.floor(r() * BFLY.length)]).convertSRGBToLinear(); aC[i * 3] = col.r; aC[i * 3 + 1] = col.g; aC[i * 3 + 2] = col.b; }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 3));
  g.instanceCount = N;
  const uni = { uT: { value: 0 }, uK: { value: 0 }, uBeat: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) }, uN: MEADOW_U.n };
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: uni,
    vertexShader: `attribute vec4 aP, aS; attribute vec3 aC; attribute vec2 aU; uniform float uT, uK, uBeat; uniform vec4 uTap; varying vec3 vC; varying vec2 vU;
      void main() { float ph = aS.x, sp = aS.y, t = uT * 0.38 * sp;
        vec3 c = aP.xyz; vec2 w = vec2(sin(t + ph) * 1.7 + sin(t * 2.3 + ph * 2.0) * 0.6, cos(t * 0.83 + ph * 1.7) * 1.7 + sin(t * 1.9 + ph) * 0.5);
        vec2 dw = vec2(cos(t + ph) * 1.7 + cos(t * 2.3 + ph * 2.0) * 1.38, -sin(t * 0.83 + ph * 1.7) * 1.41 + cos(t * 1.9 + ph) * 0.95);   // its heading
        c.xz += w; c.y += sin(uT * 2.6 * sp + ph * 3.0) * 0.16 + sin(uT * 0.5 + ph) * 0.25;
        float ta = uT - uTap.z, d = length(c.xz - uTap.xy), near = exp(-d * d / 30.0) * exp(-ta * 0.7) * step(0.0, ta), up = near * (1.0 - exp(-ta * 4.0));
        c.y += up * (1.3 + aS.w); c.xz += normalize(c.xz - uTap.xy + 0.001) * up * 1.6;
        float settle = 1.0 - uK; c.y -= settle * 0.5;
        float fl = sin(uT * (13.0 + 5.0 * aS.w + 14.0 * near) + ph * 7.0), a = 0.25 + 0.95 * fl;       // wings beat
        vec3 l = vec3(abs(position.x) * cos(a) * aU.x, abs(position.x) * sin(a), position.z) * aS.z * uK * smoothstep(aP.w - 7.0, aP.w - 5.5, uBeat);
        vec2 h = normalize(dw); vec3 p = c + vec3(l.x * h.y + l.z * h.x, l.y, -l.x * h.x + l.z * h.y);
        vC = aC * (0.82 + 0.18 * fl); vU = aU;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uN; varying vec3 vC; varying vec2 vU;
      void main() { float edge = smoothstep(0.62, 0.98, vU.y); vec3 c = mix(vC, vC * vec3(0.28, 0.22, 0.3), edge * 0.85);
        c = mix(c, vec3(0.2, 0.16, 0.14), smoothstep(0.1, 0.0, vU.y));
        gl_FragColor = vec4(c * mix(1.0, 0.35, uN), 1.0); }` });
  const bf = new THREE.Mesh(g, bm); bf.frustumCulled = false; bf.visible = false; root.add(bf);
  // seed-down
  const M = low ? 140 : 320, pp = new Float32Array(M * 3), ps = new Float32Array(M * 4);
  for (let i = 0; i < M; i++) { const m = mids[Math.floor(r() * mids.length)], sd = r() < 0.5 ? 1 : -1, lat = r() * 13;
    pp[i * 3] = m.x + PX * sd * lat + (r() - 0.5) * 5; pp[i * 3 + 1] = yOf(m.beat) + 0.3 + r() * 2.6; pp[i * 3 + 2] = m.z + PZ * sd * lat + (r() - 0.5) * 5;
    ps[i * 4] = r() * 6.28; ps[i * 4 + 1] = 0.5 + r(); ps[i * 4 + 2] = r(); ps[i * 4 + 3] = m.beat; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(ps, 4));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: uni.uT, uK: uni.uK, uBeat: uni.uBeat, uPx: { value: 1 } },
    vertexShader: `attribute vec4 aS; uniform float uT, uK, uBeat, uPx; varying float vA;
      void main() { vec3 p = position; float ph = aS.x, sp = aS.y, cyc = fract(uT * 0.05 * sp + aS.z);
        p.x += (cyc - 0.5) * 9.0 + sin(uT * 0.7 + ph) * 0.3; p.z += (cyc - 0.5) * 5.0 + cos(uT * 0.6 + ph * 2.0) * 0.3; p.y += sin(cyc * 6.28 + ph) * 0.5 + sin(uT * 1.1 + ph * 3.0) * 0.08;
        vA = uK * sin(cyc * 3.1416) * (0.45 + 0.4 * aS.z) * smoothstep(aS.w - 7.0, aS.w - 5.5, uBeat);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * (0.09 + 0.06 * aS.z) / -mv.z, uPx * 0.012); }`,
    fragmentShader: `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0, a = smoothstep(1.0, 0.25, d) * vA; if (a < 0.02) discard;
        gl_FragColor = vec4(vec3(1.0, 0.99, 0.93), a); }` });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 4; root.add(pts);
  return LIFE = { bf, pts, uni, pm, b0: ctx.b0, b1: ctx.b1 };
}
export function meadowTap(x, z) { if (LIFE && LIFE.bf.visible) LIFE.uni.uTap.value.set(x, z, LIFE.uni.uT.value, 0); }
export function meadowLifeUpdate(beat, t, pxH) {
  if (!LIFE) return; const on = beat > LIFE.b0 + 0.8 && beat < LIFE.b1 + 2.2; LIFE.bf.visible = LIFE.pts.visible = on; if (!on) return;
  const k = Math.min(1, Math.max(0, (beat - LIFE.b0 - 0.8) / 1.5)) * Math.min(1, Math.max(0, (LIFE.b1 + 2 - beat) / 3));
  LIFE.uni.uT.value = t; LIFE.uni.uK.value = k * k * (3 - 2 * k); LIFE.uni.uBeat.value = beat; LIFE.pm.uniforms.uPx.value = pxH;
}

// The night's sky over the meadow: deep blue overhead, a pale glow along the horizon, stars, and a low moon ahead with
// its halo (the moonlight on the grass comes from it). A dome that keeps round the camera; it comes in with the night.
let NS = null;
// ctx: { root, ax, az (unit heading of the way through the night), b0, b1 }
export function nightSkyBuild(ctx) {
  const mdir = new THREE.Vector3(ctx.ax * 0.93 - ctx.az * 0.36, 0.115, ctx.az * 0.93 + ctx.ax * 0.36).normalize();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uK: { value: 0 }, uT: MEADOW_U.t, uMoon: { value: mdir } },
    vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uK, uT; uniform vec3 uMoon; varying vec3 vD;
      float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = h3(vec3(i, 1.0)), b = h3(vec3(i + vec2(1, 0), 1.0)), c = h3(vec3(i + vec2(0, 1), 1.0)), d = h3(vec3(i + vec2(1, 1), 1.0)); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
      void main() { vec3 d = normalize(vD); float h = d.y, md = max(dot(d, uMoon), 0.0), ang = acos(min(md, 1.0));
        vec3 col = mix(vec3(0.13, 0.22, 0.42), vec3(0.022, 0.035, 0.11), smoothstep(0.0, 0.42, h));           // glow at the horizon, deep above
        col += vec3(0.1, 0.16, 0.26) * exp(-max(h, 0.0) * 14.0) * (0.35 + 0.65 * pow(md, 6.0));               // brighter under the moon
        vec3 g = d * 150.0, c = floor(g); float s = h3(c), on = step(0.972, s);                                 // stars, fewer and fainter near the moon and the horizon
        float sd = length(fract(g) - 0.5), tw = 0.6 + 0.4 * sin(uT * (1.0 + s * 37.0 - 35.0 * 0.972) + s * 90.0);
        col += vec3(0.85, 0.9, 1.0) * on * exp(-sd * sd * 60.0) * tw * (0.4 + 0.6 * h3(c + 3.0)) * smoothstep(0.02, 0.2, h) * (1.0 - 0.8 * exp(-ang * 5.0));
        float disc = smoothstep(0.047, 0.043, ang), mare = n2(d.xz * 60.0 + d.y * 40.0) * 0.5 + n2(d.zy * 130.0) * 0.25;
        col += vec3(0.5, 0.56, 0.75) * (exp(-ang * 9.0) * 0.5 + exp(-ang * 34.0) * 0.6);                       // the halo
        col = mix(col, vec3(1.0, 0.98, 0.94) * (1.0 - 0.2 * mare), disc);
        float cl = smoothstep(0.5, 0.85, n2(d.xz / (abs(h) + 0.25) * 2.2 + uT * 0.01)) * exp(-abs(h - 0.1) * 9.0);   // a few thin clouds low down, lit by the moon
        col += vec3(0.1, 0.13, 0.22) * cl * (0.5 + 1.5 * pow(md, 4.0));
        if (h < 0.0) {                                                                                         // below the horizon (the camera looks down past the hill's edge): a sea of cloud under the moon
          vec2 q = d.xz / (0.12 - h) * 3.0; float az = pow(max(dot(normalize(d.xz + 1e-4), normalize(uMoon.xz)), 0.0), 3.0);
          float f = 0.55 * n2(q + uT * 0.012) + 0.3 * n2(q * 2.3 + 4.0 - uT * 0.02) + 0.15 * n2(q * 5.1 + 9.0);
          float top = smoothstep(0.38, 0.72, f), dp = smoothstep(0.0, -0.75, h);
          vec3 sea = mix(vec3(0.01, 0.018, 0.055), vec3(0.055, 0.09, 0.2) + vec3(0.07, 0.075, 0.07) * az, top * (1.0 - 0.55 * dp));
          sea += vec3(0.03, 0.05, 0.1) * exp(h * 9.0);
          col = mix(col, sea, smoothstep(0.0, -0.05, h)); }
        gl_FragColor = vec4(max(col, 0.0), uK); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(430, 40, 20), m); o.renderOrder = -10; o.frustumCulled = false; o.visible = false; ctx.root.add(o);
  return NS = { o, m, b0: ctx.b0, b1: ctx.b1 };
}
export function nightSkyUpdate(beat, cam) {
  if (!NS) return; const k = Math.min(1, Math.max(0, (beat - NS.b0) / 1.6)) * Math.min(1, Math.max(0, (NS.b1 + 0.2 - beat) / 0.7)), on = k > 0.002;
  NS.o.visible = on; if (!on) return; NS.m.uniforms.uK.value = k * k * (3 - 2 * k); if (cam) NS.o.position.copy(cam);
}
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [FF, LIFE, NS]); held([MEADOW_U]);
