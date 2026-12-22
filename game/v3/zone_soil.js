// Bars 12-16, the world building itself (2026-12-22). In the film (bars 12.3-15.2) her drawing becomes land: thousands
// of thin slabs of weathered khaki stone stream through the air and pack into great stepped masses, over a plateau of
// the same stone, with the cloud far below. Until now each of our masses was a few dozen big plain slabs, and the
// ground was flat square tiles. Here:
//   - every mass keeps its plan (world.js soilSet: where it stands, how high, when it is built), and its big slabs are
//     now only the dark core: a skin of small stones flies in and packs over each of them, course by course;
//   - the ground is stone plates of many sizes, flat by the way and stepping up and down away from it, its rim a broken
//     cliff with pieces hanging off into the air;
//   - far islands of the same stone stand up out of a sea of cloud under everything (the glass room's too);
//   - a tap sends a ring out through the ground: the plates away from the line lift as it goes under them.
// All the movement is in the vertex shader (each stone knows when it lands and where it comes from), so a few thousand
// of them cost nothing per frame in script.
import * as THREE from 'three';
import { held } from './rewind.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SOILU = {
  uSb: { value: -99 },                       // the beat
  uSBleach: { value: 0 },                    // 0 khaki, 1 cream (bar 15)
  uSTap: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -99)), n: 0 },   // the last three taps: x, z, beat
  uStone: { value: null },
};
held(SOILU);
export function soilTap(x, z, beat) { SOILU.uSTap.value[SOILU.uSTap.n++ % 3].set(x, z, beat); }

// ---------------------------------------------------------------- weathered stone, one tile of 3.2 m: fine level strata,
// stains running down, pits and lichen; it wraps round at its edges
function stoneTex() {
  const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d'), im = g.createImageData(W, W), d = im.data;
  const T = new Float32Array(4096); { let s = 77; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; T[i] = s / 2147483647; } }
  const n = (x, y, px, py, k) => {            // value noise that repeats every px by py cells over the tile
    x *= px / W; y *= py / W; const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
    const a = T[((i % px) + (j % py) * 97 + k * 131) & 4095], b = T[(((i + 1) % px) + (j % py) * 97 + k * 131) & 4095], c = T[((i % px) + ((j + 1) % py) * 97 + k * 131) & 4095], e = T[(((i + 1) % px) + ((j + 1) % py) * 97 + k * 131) & 4095];
    return a + (b - a) * f + (c - a) * h + (a - b - c + e) * f * h;
  };
  for (let y = 0, q = 0; y < W; y++) for (let x = 0; x < W; x++, q += 4) {
    const wx = x + 14 * n(x, y, 6, 6, 1), wy = y + 10 * n(x, y, 5, 5, 2);
    const strata = n(wx, wy, 4, 38, 3) * 0.6 + n(wx, wy, 7, 86, 4) * 0.4, stain = n(wx, wy, 34, 4, 5), blot = n(x, y, 7, 7, 6) * 0.6 + n(x, y, 15, 15, 7) * 0.4, fine = n(x, y, 120, 120, 8), lich = n(x, y, 22, 22, 9);
    let v = 0.76 + 0.34 * (blot - 0.5) + 0.07 * (fine - 0.5) + 0.08 * (n(wx, wy, 26, 30, 11) - 0.5);
    let bed = 0.62 + 0.42 * (strata - 0.5) + 0.62 * (stain - 0.5); if (strata < 0.22) bed -= (0.22 - strata) * 1.6;     // (alpha: beds and stains, for the upright faces only: on a top the two together look woven)
    const pit = n(x, y, 70, 70, 10); if (pit > 0.86) v -= (pit - 0.86) * 1.0;
    const ochre = clamp((blot - 0.52) * 3, 0, 1), green = clamp((lich - 0.66) * 4, 0, 1) * 0.5;
    d[q] = 255 * clamp(v * (1.04 + 0.05 * ochre - 0.12 * green), 0, 1); d[q + 1] = 255 * clamp(v * (0.99 - 0.01 * ochre - 0.01 * green), 0, 1); d[q + 2] = 255 * clamp(v * (0.91 - 0.12 * ochre - 0.14 * green), 0, 1); d[q + 3] = 255 * clamp(bed, 0.05, 1);
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}

// ---------------------------------------------------------------- one stone: aS its size, aFrom where it flies in from
// (and a seed), aOut the way it breathes (and how long it flies), aRot its tumble (and the beat it lands)
const V_HEAD = `
attribute vec3 aS; attribute vec4 aFrom; attribute vec4 aOut; attribute vec4 aRot;
uniform float uSb; uniform vec3 uSTap[3];
varying vec3 vSp, vSn, vSs; varying float vSg, vSd;
mat3 sRot(vec3 e) { vec3 c = cos(e), s = sin(e);
  return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z - c.x*s.z, s.x*s.y*s.z + c.x*c.z, s.x*c.y, c.x*s.y*c.z + s.x*s.z, c.x*s.y*s.z - s.x*c.z, c.x*c.y); }`;
const V_CALC = `
  float sU = clamp((uSb - (aRot.w - aOut.w)) / aOut.w, 0.0, 1.0), sA = (1.0 - sU) * (1.0 - sU) * (1.0 - sU);
  mat3 sR = sRot(aRot.xyz * sA);
  float sAge = uSb - aRot.w;
  vec3 sOff = aFrom.xyz * sA + vec3(aFrom.z, 1.6, -aFrom.x) * (0.22 * sin(3.14159 * sqrt(sU)) * sA);`;
const V_POS = `
  vSp = position * aS; vSs = aS; vSd = aFrom.w;
  vec3 transformed = sR * (vSp * smoothstep(0.0, 0.22, sU)) + sOff;
  vSg = sU <= 0.0 ? 0.0 : (sAge < 0.0 ? 0.25 * smoothstep(0.55, 1.0, sU) : exp(-sAge * 4.5));
  #ifdef SOIL_SWARM
    // the loose ones: a flock circling the mass while it builds (aFrom: how far out, how it bobs; aOut.w: how long it lasts)
    float wT = clamp((uSb - aRot.w) / aOut.w, 0.0, 1.0), wA = aRot.y + uSb * aRot.z, wR = aFrom.x * (1.25 - 0.35 * wT);
    vec3 wP = vec3(cos(wA) * wR, aFrom.y * sin(uSb * 0.7 + aFrom.w * 6.28) + aFrom.z * wT, sin(wA) * wR * 0.8);
    float wH = atan(cos(wA), sin(wA)); sR = sRot(vec3(0.25 * sin(uSb * 1.3 + aFrom.w * 9.0), 0.0, aRot.x)); mat3 wY = mat3(cos(wH), 0.0, -sin(wH), 0.0, 1.0, 0.0, sin(wH), 0.0, cos(wH));
    transformed = wY * (sR * vSp) * (smoothstep(0.0, 0.15, wT) * (1.0 - smoothstep(0.75, 1.0, wT))) + wP; vSg = 0.0;
  #else
  if (sAge > 0.0) {
    float sB = fract(uSb * 0.25 + aFrom.w), sP = smoothstep(0.0, 0.05, sB) * (1.0 - smoothstep(0.12, 0.3, sB));   // once in four beats it eases out of the wall and back
    transformed += aOut.xyz * sP;
    #ifdef SOIL_GROUND
      vec3 sO = instanceMatrix[3].xyz;
      for (int i = 0; i < 3; i++) {
        float sT = uSb - uSTap[i].z, sD = distance(sO.xz, uSTap[i].xy);
        float sW = (sD - sT * 9.0) / 1.7, sH = exp(-sW * sW) * step(0.0, sT) * exp(-sT * 0.75);
        transformed.y += sH * aOut.y * 0.55; vSg = max(vSg, sH * 0.5 * min(1.0, aOut.y));
      }
    #endif
  }
  #endif`;
// (a swarm's stones are lit as if they lay level: at their size no one can tell)
function depthMat(ground) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  if (ground) m.defines = { SOIL_GROUND: 1 };
  m.onBeforeCompile = (sh) => { sh.uniforms.uSb = SOILU.uSb; sh.uniforms.uSTap = SOILU.uSTap;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + V_HEAD).replace('#include <begin_vertex>', V_CALC + V_POS); };
  m.customProgramCacheKey = () => 'soilDepth' + (ground ? 'G' : ''); return m;
}
const F_HEAD = `
uniform sampler2D uStone; uniform float uSBleach;
varying vec3 vSp, vSn, vSs; varying float vSg, vSd;`;
const F_COLOR = `
  {
    vec3 sN = abs(vSn), sE = vSs * 0.5 - abs(vSp);                     // how far from the stone's edges, in metres
    bool sTop = sN.y > 0.5, sX = sN.x > 0.5;
    vec2 sUv = sTop ? vSp.xz : sX ? vSp.zy : vSp.xy, sEd = sTop ? sE.xz : sX ? sE.zy : sE.xy;
    if (sTop && fract(vSd * 7.3) > 0.5) sUv = sUv.yx;
    vec4 sTx = texture2D(uStone, sUv * 0.3125 + vec2(vSd * 7.31, fract(vSd * 13.7))); vec3 sT = sTx.rgb;
    float sTone = 1.0;
    #ifdef SOIL_GROUND
      if (sTop) {                                                        // a plate is itself laid of long stones
        float sRow = floor(sUv.y / 0.56 + vSd * 9.0), sLen = 0.9 + 1.3 * fract(sin(sRow * 12.9898 + vSd * 78.2) * 43758.5);
        float sXx = sUv.x / sLen + fract(sin(sRow * 39.3 + vSd * 11.1) * 9137.1), sCol = floor(sXx);
        float sH = fract(sin(dot(vec3(sRow, sCol, vSd * 51.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float sFy = fract(sUv.y / 0.56 + vSd * 9.0) * 0.56, sFx = fract(sXx) * sLen;
        float sJ = min(min(sFy, 0.56 - sFy), min(sFx, sLen - sFx));
        sTone = (0.9 + 0.17 * sH) * mix(0.8, 1.0, smoothstep(0.0, 0.035, sJ));
      }
    #endif
    float sMin = min(sEd.x, sEd.y);
    float sChip = (1.0 - smoothstep(0.0, 0.055, sMin - 0.03 * (sT.g - 0.5))) * step(0.12, min(vSs.x, vSs.y) );
    vec3 sC = sT * 1.85 * sTone;
    sC *= sTop ? 1.0 + 0.16 * sChip : (0.80 + 0.26 * smoothstep(-0.5, 0.5, vSp.y / max(vSs.y, 0.05))) + 0.12 * sChip;
    if (!sTop) sC *= 0.50 + 0.80 * sTx.a;
    #ifdef SOIL_GROUND
      if (!sTop) {                                                       // its side: beds of stone, each set a little in or out
        float sBy = (vSs.y * 0.5 - vSp.y) / 0.24 + 0.25 * sin(sUv.x * 0.9 + vSd * 40.0), sBr = floor(sBy), sBf = fract(sBy);
        sC *= (0.80 + 0.32 * fract(sin(sBr * 17.3 + floor(sUv.x / 1.1 + sBr * 0.37) * 5.1 + vSd * 61.0) * 4375.5)) * mix(0.55, 1.0, smoothstep(0.0, 0.16, min(sBf, 1.0 - sBf)));
      }
      if (sTop) sC *= mix(0.60, 1.0, smoothstep(0.0, 0.07, sMin));      // the joint between plates
    #endif
    diffuseColor.rgb *= sC;
    float sL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.92, 0.77) * (0.30 + 1.0 * sqrt(max(sL, 0.0))), uSBleach * 0.84);
  }`;
const MAT = {};
function stoneMat(ground, swarm) {
  const k = ground ? 'g' : swarm ? 's' : 'm'; if (MAT[k]) return MAT[k];
  if (!SOILU.uStone.value) SOILU.uStone.value = stoneTex();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 });
  if (ground) m.defines = { ...m.defines, SOIL_GROUND: 1 };
  if (swarm) m.defines = { ...m.defines, SOIL_SWARM: 1 };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SOILU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + V_HEAD)
      .replace('#include <beginnormal_vertex>', V_CALC + '\n vec3 objectNormal = sR * normal; vSn = normal;')
      .replace('#include <begin_vertex>', V_POS);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + F_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>' + F_COLOR)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 sq = vSs * 0.5 - abs(vSp), sm = abs(vSn); float sd = sm.y > 0.5 ? min(sq.x, sq.z) : sm.x > 0.5 ? min(sq.z, sq.y) : min(sq.x, sq.y); totalEmissiveRadiance += vec3(0.30, 0.85, 1.0) * (vSg * (0.07 + 0.85 * exp(-max(sd, 0.0) * 22.0))); }');
  };
  m.customProgramCacheKey = () => 'soilStone' + k;
  return MAT[k] = m;
}
const box = () => box.g || (box.g = new THREE.BoxGeometry(1, 1, 1));
// list: { x, y (its middle), z, w, h, d, col, land, fly, from: [x,y,z], rot: [x,y,z], out: [x,y,z], seed }
export function stones(list, { ground = false, shadow = true, swarm = false } = {}) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), b = box(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal); g.setAttribute('uv', b.attributes.uv);
  const S = new Float32Array(n * 3), F = new Float32Array(n * 4), O = new Float32Array(n * 4), R = new Float32Array(n * 4);
  const im = new THREE.InstancedMesh(g, stoneMat(ground, swarm), n), M = new THREE.Matrix4(), c = new THREE.Color(), bb = new THREE.Box3(), v = new THREE.Vector3();
  list.forEach((o, i) => {
    S.set([o.w, o.h, o.d], i * 3); F.set([o.from[0], o.from[1], o.from[2], o.seed], i * 4); O.set([...(o.out || [0, 0, 0]), o.fly || 1], i * 4); R.set([...(o.rot || [0, 0, 0]), o.land], i * 4);
    im.setMatrixAt(i, M.makeTranslation(o.x, o.y, o.z)); im.setColorAt(i, c.set(o.col).multiplyScalar(o.k ?? 1)); bb.expandByPoint(v.set(o.x, o.y, o.z));
  });
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 3)); g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(F, 4)); g.setAttribute('aOut', new THREE.InstancedBufferAttribute(O, 4)); g.setAttribute('aRot', new THREE.InstancedBufferAttribute(R, 4));
  bb.getBoundingSphere(im.boundingSphere = new THREE.Sphere()); im.boundingSphere.radius += 26;      // (they fly in from as far as that)
  im.castShadow = shadow; im.receiveShadow = true; if (shadow) im.customDepthMaterial = depthMat(ground);
  return im;
}

// ---------------------------------------------------------------- the skin of small stones over a mass's big slabs
// cores: { x, y (its foot), z, w, h, d, land, from: [x,y,z] }; k: how big the stones are
export const KHAKI = [0xa09468, 0xb0a474, 0x8f845c, 0xbeb285, 0x847a54, 0xc6ba8c, 0x988f6a, 0xae9b68];
const GROUND = [0xb8af8c, 0xc5bc9a, 0xaea582, 0xcfc6a6, 0xbdb492, 0xbbad86];
export function skinOf(cores, r, { k = 1, low = false, breathe = 1, dark = 0.34 } = {}) {
  const out = [], q = (low ? 1.45 : 1) * k, E = 1e-3;
  const solid = (x, y, z) => cores.some(c => Math.abs(x - c.x) < c.w / 2 - E && Math.abs(z - c.z) < c.d / 2 - E && y > c.y + E && y < c.y + c.h - E);
  for (const c of cores) {
    const jog = () => [c.from[0] + (r() - 0.5) * 7, c.from[1] + (r() - 0.3) * 4, c.from[2] + (r() - 0.5) * 7], tum = () => [(r() - 0.5) * 5, (r() - 0.5) * 7, (r() - 0.5) * 5];
    out.push({ x: c.x, y: c.y + c.h / 2, z: c.z, w: c.w * 0.97, h: c.h * 1.01, d: c.d * 0.97, col: KHAKI[4], k: dark, land: c.land, fly: 1, from: c.from, rot: [0, 0, 0], seed: r() });
    const nc = Math.max(1, Math.round(c.h / (0.27 * q))), hh = c.h / nc, tone = 0.86 + r() * 0.2;
    for (let i = 0; i < nc; i++) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const L = nx ? c.d : c.w, D = nx ? c.w : c.d, y = c.y + (i + 0.5) * hh;
      let u = -L / 2 - r() * 0.2 * q;
      while (u < L / 2 - 0.1 * q) {
        const len = (0.42 + r() * r() * 1.15) * q, mid = Math.min(u + len / 2, L / 2 - 0.02), gone = r() < 0.05;
        const pr = (r() * r() * 0.3 - 0.03) * q, dp = 0.42 * q, a = D / 2 + pr - dp / 2;
        const x = c.x + (nx ? nx * a : mid), z = c.z + (nz ? nz * a : mid); u += len;
        if (gone || solid(c.x + (nx ? nx * (D / 2 + 0.16 * q) : mid), y, c.z + (nz ? nz * (D / 2 + 0.16 * q) : mid))) continue;
        const am = r() < 0.22 ? 0.3 * q * breathe : 0, f = jog(), hj = hh * (0.93 + r() * 0.16);
        out.push({ x, y, z, w: nx ? dp : len * 0.985, h: hj, d: nx ? len * 0.985 : dp, col: KHAKI[Math.floor(r() * KHAKI.length)], k: tone * (0.78 + r() * 0.42), land: c.land + r() * 0.5, fly: 0.9 + r() * 0.7, from: f, rot: tum(), out: [nx * am, 0, nz * am], seed: r() });
      }
    }
    // its top, where nothing lies on it: flags of stone, no two at one height
    const nx = Math.max(1, Math.round(c.w / (0.85 * q))), nz = Math.max(1, Math.round(c.d / (0.62 * q)));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = c.x - c.w / 2 + (i + 0.5) * c.w / nx, z = c.z - c.d / 2 + (j + 0.5) * c.d / nz, y = c.y + c.h;
      if (solid(x, y + 0.1 * q, z)) continue;
      const h = (0.12 + r() * r() * 0.34) * q;
      out.push({ x: x + (r() - 0.5) * 0.12 * q, y: y + h / 2 - 0.07 * q, z: z + (r() - 0.5) * 0.12 * q, w: c.w / nx * (0.9 + r() * 0.2), h, d: c.d / nz * (0.9 + r() * 0.2), col: KHAKI[Math.floor(r() * KHAKI.length)], k: tone * (0.95 + r() * 0.32), land: c.land + 0.25 + r() * 0.5, fly: 0.9 + r() * 0.7, from: jog(), rot: tum(), out: [0, r() < 0.2 ? 0.16 * q * breathe : 0, 0], seed: r() });
    }
  }
  return out;
}

// a flock of loose stones round a mass at (x, z), rad across, H high, from beat a to beat b
export function flockOf(x, y, z, rad, H, a, b, r, n = 90) {
  return Array.from({ length: n }, () => { const L = 0.16 + r() * r() * 0.7, y0 = y + 0.6 + r() * (H + 1.6), t = a + r() * 1.2;
    return { x, y: y0, z, w: L, h: 0.05 + r() * 0.09, d: L * (0.35 + r() * 0.4), col: KHAKI[Math.floor(r() * KHAKI.length)], k: 0.9 + r() * 0.3, land: t, fly: b - t + r() * 1.5,
      from: [rad * (1.0 + r() * r() * 0.8), 0.15 + r() * 0.5, r() * 1.4], rot: [(r() - 0.5) * 0.8, r() * 6.283, (0.35 + r() * 0.5)], seed: r() }; });
}

// ---------------------------------------------------------------- the ground: plates of one to six cells
// cells: [{ x, z }] on a grid of C metres; way(x, z): distance to the line's way; landAt(x, z): the beat it is laid;
// busy(x, z, rx, rz): something stands there (it stays level); beatOf(x, z): how far along the section it is, 0..1
export function groundOf(cells, C, r, { way, landAt, busy, low = false }) {
  const key = (i, j) => i + ',' + j, at = new Map(), out = [];
  for (const c of cells) at.set(key(Math.round(c.x / C - 0.5), Math.round(c.z / C - 0.5)), c);
  const ox = cells[0].x / C - 0.5 - Math.round(cells[0].x / C - 0.5), oz = cells[0].z / C - 0.5 - Math.round(cells[0].z / C - 0.5);
  const free = new Set(at.keys()), SH = [[3, 2], [2, 2], [2, 3], [3, 1], [1, 3], [2, 1], [1, 2], [1, 1]];
  const hn = (x, z) => { const s = Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17 - 0.6) + 0.6 * Math.sin(x * 0.43 - z * 0.37); return s; };
  for (const id of at.keys()) {
    if (!free.has(id)) continue;
    const [i, j] = id.split(',').map(Number), s0 = Math.floor(r() * 5);
    let w = 1, d = 1;
    for (let t = s0; t < SH.length; t++) { const [a, b] = SH[t]; let ok = true; for (let p = 0; p < a && ok; p++) for (let q = 0; q < b && ok; q++) if (!free.has(key(i + p, j + q))) ok = false; if (ok) { w = a; d = b; break; } }
    for (let p = 0; p < w; p++) for (let q = 0; q < d; q++) free.delete(key(i + p, j + q));
    const x = (i + ox + 0.5 + (w - 1) / 2) * C, z = (j + oz + 0.5 + (d - 1) / 2) * C, far = way(x, z) - Math.max(w, d) * C / 2;
    let rim = 0; for (let p = -1; p <= w; p++) for (let q = -1; q <= d; q++) if (!at.has(key(i + p, j + q))) rim++;
    let y = -0.012 - r() * 0.02;
    if (far > 2.6 && !busy(x, z, w * C / 2, d * C / 2)) {
      const m = clamp((far - 2.6) / 5, 0, 1), s = Math.round((hn(x, z) + (r() - 0.5) * 0.9) * 3) / 3;
      y += s > 0 ? s * 0.42 * m : s * 0.26 * m;
      if (rim) y -= r() * 0.7;
    }
    const land = landAt(x, z) - 0.2 + r() * 0.35, tone = 1.0 + (r() - 0.5) * 0.18, amp = clamp((far - 1.2) / 3, 0, 1);
    const th = rim ? 0.55 + r() * 0.5 : 0.9 + Math.max(0, y);
    out.push({ x, y: y - th / 2, z, w: w * C - 0.03, h: th, d: d * C - 0.03, col: GROUND[Math.floor(r() * GROUND.length)], k: tone, land, fly: 1.1, from: [(r() - 0.5) * 3, -7 - r() * 5, (r() - 0.5) * 3], rot: [(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7], out: [0, amp, 0], seed: r() });
    if (rim) {                                 // the broken edge: courses going down under it, and pieces that have come away
      let yy = y - th;
      for (let t = 0, m = 2 + Math.floor(r() * (low ? 2 : 4)); t < m; t++) {
        const f = 1 - t * 0.13 - r() * 0.18, hh = 0.4 + r() * 0.9;
        out.push({ x: x + (r() - 0.5) * 0.9, y: yy - hh / 2, z: z + (r() - 0.5) * 0.9, w: w * C * f, h: hh, d: d * C * f, col: KHAKI[Math.floor(r() * KHAKI.length)], k: 0.9 - t * 0.1, land: land + 0.2, fly: 1.1, from: [0, -8, 0], out: [0, amp, 0], seed: r() }); yy -= hh * 0.96;
      }
      for (let t = 0; t < 2; t++) if (r() < (low ? 0.35 : 0.75)) {
        const a = r() * 6.283, R = 2 + r() * 7, xx = x + Math.cos(a) * R, zz = z + Math.sin(a) * R; if (at.has(key(Math.round(xx / C - 0.5), Math.round(zz / C - 0.5)))) continue;
        const s = 0.35 + r() * r() * 1.5; out.push({ x: xx, y: -0.6 - r() * 5.5, z: zz, w: s * (1 + r()), h: s * (0.25 + r() * 0.3), d: s * (0.6 + r() * 0.8), col: KHAKI[Math.floor(r() * KHAKI.length)], k: 1.1, land: land + 0.4, fly: 1.4, from: [Math.cos(a) * 6, -9, Math.sin(a) * 6], rot: [1, 2, 1], out: [0, 0.5, 0], seed: r() });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- the sea of cloud under the glass room and the plateau:
// high white backs, blue hollows, drifting; over to the sky's own colour far out
export function daySea() {
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { uT: { value: 0 }, uFar: { value: new THREE.Color(0xc4daeb) }, uW: { value: 0 } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uW; uniform vec3 uFar; varying vec3 vW;
      float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 3.1) + 0.14 * n1(p * 4.1 - 1.7) + 0.09 * n1(p * 8.3 + 5.2); }
      void main() {
        vec2 p = vW.xz * 0.034 + vec2(uT * 0.02, -uT * 0.012); p += 0.7 * vec2(n1(p * 0.6), n1(p * 0.6 + 7.0));
        float a = fb(p), b = fb(p + vec2(0.16, -0.12));                       // the light comes from one side: b is the cloud a little toward it
        float c = smoothstep(0.34, 0.66, a), lit = clamp(0.62 + (a - b) * 4.2, 0.0, 1.0);
        vec3 deep = vec3(0.26, 0.46, 0.74), cloud = mix(vec3(0.56, 0.62, 0.82), vec3(1.0, 0.985, 0.95), lit);
        vec3 col = mix(deep, cloud, c);
        col = pow(col, vec3(2.2));
        float d = length(vW.xz - cameraPosition.xz);
        col = mix(col, uFar, max(uW, smoothstep(45.0, 190.0, d)));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), m); o.position.y = -24; o.visible = false; o.renderOrder = -5; o.name = 'daySea'; return o;
}

// ---------------------------------------------------------------- a cairn of the same stone at a corner: rough courses, the
// top ones loose. Tapped, they jump up one after another, turn over in the air and drop back into place
const PLAIN = {};
function plainStoneMat(col) {
  if (PLAIN[col]) return PLAIN[col];
  if (!SOILU.uStone.value) SOILU.uStone.value = stoneTex();
  const m = new THREE.MeshStandardMaterial({ color: col, map: SOILU.uStone.value, vertexColors: true, roughness: 0.94 });
  return PLAIN[col] = m;
}
export function makeCairn(r, n, beat, tween, ease) {
  const g = new THREE.Group(), blocks = [], pale = clamp((beat - 53) / 5, 0, 1);
  const cols = pale > 0.5 ? [0xb0987a, 0xc4a987, 0x9e8669] : [0x9c9064, 0xb2a676, 0x8c8159];
  const add = (x, y, z, w, h, d, ry, loose) => {
    const b = new THREE.BoxGeometry(w, h, d), p = b.attributes.position, N = b.attributes.normal, uv = b.attributes.uv, c = new Float32Array(p.count * 3), o = r() * 3, sh = 1.35 + r() * 0.5;
    for (let i = 0; i < p.count; i++) { const t = Math.abs(N.getY(i)) > 0.5; uv.setXY(i, ((t ? p.getX(i) : Math.abs(N.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) + o) * 0.3125, ((t ? p.getZ(i) : p.getY(i)) + o * 2) * 0.3125); const v = sh * (t ? 1 : 0.78 + 0.2 * (p.getY(i) / h + 0.5)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
    b.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(b, plainStoneMat(cols[Math.floor(r() * cols.length)])); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); if (loose) blocks.push(m); return m;
  };
  // two or three short piles leaning on each other, each of a few level courses, none of them a neat step pyramid
  let top = 0; const np = 1 + n, a0 = r() * 6.28;
  for (let q = 0; q < np; q++) {
    const big = q === 0, a = a0 + q * 2.2 + r() * 0.6, R = big ? 0.1 : 0.46 + r() * 0.12, px = Math.cos(a) * R, pz = Math.sin(a) * R, w0 = big ? 0.95 + r() * 0.2 : 0.6 + r() * 0.2, d0 = w0 * (0.7 + r() * 0.35), Hq = big ? 0.75 + n * 0.22 + r() * 0.15 : 0.3 + r() * 0.35;
    let y = 0, ex = 0, ez = 0; const ry = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.25;
    while (y < Hq) { const h = 0.12 + r() * 0.15, f = 0.82 + r() * 0.3; ex += (r() - 0.5) * 0.1; ez += (r() - 0.5) * 0.1; add(px + ex, y, pz + ez, w0 * f, h, d0 * (0.82 + r() * 0.3), ry + (r() - 0.5) * 0.16, y + h > Hq * (big ? 0.55 : 0.7)); y += h; }
    top = Math.max(top, y);
  }
  const y = top;
  for (let i = 0; i < 3; i++) { const a = r() * 6.28; add(Math.cos(a) * (0.75 + r() * 0.15), -0.02, Math.sin(a) * (0.75 + r() * 0.15), 0.2 + r() * 0.24, 0.1 + r() * 0.1, 0.16 + r() * 0.2, r() * 3, false); }    // chips at its foot
  return { g, w: 1.5, d: 1.5, h: y, kind: 'cairn', react() {
    blocks.forEach((b, i) => { const y0 = b.userData.y0 ?? (b.userData.y0 = b.position.y), r0 = b.userData.r0 ?? (b.userData.r0 = b.rotation.y), up = 0.35 + 0.95 * (i + 1) / blocks.length, s = i % 2 ? 1 : -1;
      tween(0.34 + 0.03 * i, k => { b.position.y = y0 + Math.sin(Math.PI * k) * up; b.rotation.y = r0 + s * ease.inOut(k) * Math.PI; b.rotation.z = Math.sin(Math.PI * k) * 0.3 * s; }, 0); });
  } };
}
