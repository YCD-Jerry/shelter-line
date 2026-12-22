// Stones: a boulder, a heap, a cairn, a cliff, a standing stone; drifts of snow.
// What makes them stone: flat faces meeting in soft edges (never a jittered ball), a drawn texture laid on from three sides
// with its own relief, and something lying on what faces the sky (moss, sand, snow).
import * as THREE from 'three';
import { clamp, lerp, once, model, mesh, tween, ease, rngOf, paint, Strips, strips } from './core.js';

const rnd = (seed) => { let s = (seed * 7919 + 17) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------------------------------------------------------------- the texture, 4 m across, repeating
// R: how light the split face is; G: its height (the clefts are low); B: blotches for tops and ground; A: fine grit (height)
let ROCKT = null, ROCKN = null;
function rockTex() {
  if (ROCKT) return ROCKT;
  const W = 512, d = new Uint8Array(W * W * 4), T = new Float32Array(8192); { const r = rnd(41); for (let i = 0; i < 8192; i++) T[i] = r(); }
  const vn = (x, y, px, py, k) => {
    x *= px / W; y *= py / W; const i = Math.floor(x), j = Math.floor(y); let f = x - i, h = y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
    const q = (a, b) => T[(((a % px) + px) % px + (((b % py) + py) % py) * 131 + k * 577) & 8191];
    const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), e = q(i + 1, j + 1); return a + (b - a) * f + (c - a) * h + (a - b - c + e) * f * h; };
  // a tile split into px by py slabs of uneven outline: [distance to the nearest edge (0 on it), the slab's own number]
  const cell = (x, y, px, py, k) => {
    x *= px / W; y *= py / W; const i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ci = ((i + a) % px + px) % px, cj = ((j + b) % py + py) % py, h = (ci + cj * 57 + k * 311) & 4095;
      const dx = i + a + 0.5 + (T[h] - 0.5) * 0.8 - x, dy = j + b + 0.5 + (T[h + 4096 & 8191] - 0.5) * 0.8 - y, D = Math.abs(dx) * 0.8 + Math.sqrt(dx * dx + dy * dy) * 0.55;
      if (D < d1) { d2 = d1; d1 = D; id = h; } else if (D < d2) d2 = D; }
    return [d2 - d1, T[(id * 7 + 13) & 8191]]; };
  for (let y = 0, o = 0; y < W; y++) for (let x = 0; x < W; x++, o += 4) {
    const wx = x + 26 * (vn(x, y, 5, 3, 1) - 0.5) + 9 * (vn(x, y, 17, 13, 2) - 0.5), wy = y + 30 * (vn(x, y, 4, 4, 3) - 0.5);
    const [e1, i1] = cell(wx, wy, 5, 2, 1), [e2, i2] = cell(wx + 6 * (vn(x, y, 30, 24, 9) - 0.5), wy, 13, 4, 2);
    const c1 = clamp(e1 / 0.09, 0, 1), c2 = clamp(e2 / 0.12, 0, 1), bed = vn(wx, wy, 3, 26, 4) * 0.6 + vn(wx, wy, 5, 60, 5) * 0.4, run = vn(wx, wy, 40, 3, 6), grit = vn(x, y, 128, 128, 7), mid = vn(x, y, 36, 36, 8);
    const face = 0.5 + 0.34 * (i1 - 0.5) + 0.26 * (i2 - 0.5) + 0.3 * (run - 0.5) + 0.2 * (bed - 0.5) + 0.1 * (grit - 0.5);
    d[o] = 255 * clamp(face * (0.45 + 0.55 * c1) * (0.72 + 0.28 * c2), 0, 1);
    d[o + 1] = 255 * clamp(0.18 + 0.42 * Math.sqrt(c1) + 0.16 * c2 + 0.16 * i1 + 0.1 * i2 + 0.07 * (bed - 0.5) + 0.05 * (mid - 0.5), 0, 1);
    const blot = vn(x, y, 5, 5, 10) * 0.5 + vn(x, y, 12, 12, 11) * 0.3 + vn(x, y, 40, 40, 12) * 0.2;
    d[o + 2] = 255 * clamp(0.5 + 1.1 * (blot - 0.5) + 0.12 * (grit - 0.5), 0, 1);
    d[o + 3] = 255 * clamp(0.5 + 0.5 * (mid - 0.5) + 0.35 * (grit - 0.5), 0, 1);
  }
  // the slopes of those heights (RG: the split face's, along u and v; BA: the top's), so the light can be worked out
  // without screen derivatives (those broke into dashes along every cleft)
  const n = new Uint8Array(W * W * 4), at = (x, y) => (((y + W) % W) * W + (x + W) % W) * 4, top = (o) => 0.35 * d[o + 1] + 0.4 * d[o + 3];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const o = at(x, y), l = at(x - 1, y), r = at(x + 1, y), u = at(x, y + 1), b = at(x, y - 1), q = (v) => 255 * clamp(0.5 + v / 90, 0, 1);
    n[o] = q(d[r + 1] - d[l + 1]); n[o + 1] = q(d[u + 1] - d[b + 1]); n[o + 2] = q(top(r) - top(l)); n[o + 3] = q(top(u) - top(b)); }
  const mk = (d) => { const t = new THREE.DataTexture(d, W, W, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  ROCKN = mk(n); return ROCKT = mk(d);
}

// low: how squat the slabs in the texture are (1 tall ones; too tall and stone reads as bark)
// frost: 0 none; 1 snow lying on everything that faces up, its edge broken by the rock's own relief
export function rockFinish(m, { dust = 0xd08a5e, dustK = 0.55, frost = 0, bump = 1.5, size = 4, crack = 0x3a1a1c, gain = 1, low = 1.6 } = {}) {
  const C = new THREE.Color(paint(dust)), D = new THREE.Color(paint(crack)); 
  m.customProgramCacheKey = () => 'rock' + [C.getHex(), dustK, frost, bump, size, D.getHex(), gain, low].join(); m.onBeforeCompile = (sh) => {
    sh.uniforms.uRockT = { value: rockTex() }; sh.uniforms.uRockN = { value: ROCKN };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp, vRn; varying mat3 vRm;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat4 rM = modelMatrix;
          #ifdef USE_INSTANCING
            rM = modelMatrix * instanceMatrix;
          #endif
          vec3 rS = vec3(length(rM[0].xyz), length(rM[1].xyz), length(rM[2].xyz));
          vRp = position * rS + vec3(fract(rM[3].x * 0.137) * 4.0, 0.0, fract(rM[3].z * 0.219) * 4.0); vRn = normal / rS; mat4 rV = viewMatrix * rM; vRm = mat3(rV[0].xyz / rS.x, rV[1].xyz / rS.y, rV[2].xyz / rS.z); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRp, vRn; varying mat3 vRm; uniform sampler2D uRockT, uRockN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rkH = 0.5, rkB = 0.0, rkF = 0.0; vec3 rkD = vec3(0.0);
        { vec3 rn = normalize(vRn), rw = pow(abs(rn), vec3(6.0)); rw /= rw.x + rw.y + rw.z; vec3 rp = vRp / ${size.toFixed(2)}; vec2 rl = vec2(1.0, ${low.toFixed(2)});
          vec4 rx = texture2D(uRockT, rp.zy * rl), rz = texture2D(uRockT, rp.xy * rl + 0.37), ry = texture2D(uRockT, rp.xz * 0.8);
          float rt = rx.r * rw.x + rz.r * rw.z + mix(ry.b, ry.r, 0.35) * rw.y, big = texture2D(uRockT, vRp.xz * 0.043 + vRp.y * 0.031).b;
          rkH = (rx.g + 0.25 * rx.a) * rw.x + (rz.g + 0.25 * rz.a) * rw.z + (0.5 + 0.35 * ry.g + 0.4 * ry.a) * rw.y;
          vec4 nx = texture2D(uRockN, rp.zy * rl) - 0.5, nz = texture2D(uRockN, rp.xy * rl + 0.37) - 0.5, ny = texture2D(uRockN, rp.xz * 0.8) - 0.5;
          rkD = vRm * -(vec3(0.0, nx.g, nx.r) * rw.x + vec3(nz.r, nz.g, 0.0) * rw.z + vec3(ny.b, 0.0, ny.a) * rw.y);
          float cl = 1.0 - smoothstep(0.2, 0.62, rkH), up = smoothstep(0.5, 0.9, rn.y);
          vec3 c = diffuseColor.rgb * (0.42 + 1.18 * rt) * ${gain.toFixed(2)} * (0.86 + 0.3 * big);
          c *= mix(vec3(1.0), vec3(1.14, 0.98, 0.84), smoothstep(0.5, 0.75, rt));                        // the light slabs are warmer
          c = mix(c, c * 0.5 + vec3(${D.r.toFixed(4)}, ${D.g.toFixed(4)}, ${D.b.toFixed(4)}) * 0.5, cl * 0.85 * (1.0 - rw.y * 0.5));
          c = mix(c, vec3(${C.r.toFixed(4)}, ${C.g.toFixed(4)}, ${C.b.toFixed(4)}) * (0.72 + 0.5 * ry.b), up * ${dustK.toFixed(2)} * smoothstep(0.25, 0.6, ry.b + 0.2 * rkH));
          rkB = ${bump.toFixed(2)};
          ${frost ? `float fq = rn.y + (ry.b - 0.5) * 0.7 + (rkH - 0.55) * 0.5; rkF = smoothstep(0.50, 0.62, fq) * ${frost.toFixed(2)};
          float rime = smoothstep(0.1, 0.6, fq) * (0.25 + 0.5 * ry.a); c = mix(c, vec3(0.30, 0.46, 0.72), rime * 0.45);
          c = mix(c, mix(vec3(0.52, 0.68, 0.92), vec3(0.80, 0.88, 0.98), smoothstep(0.55, 0.95, fq)) * (0.92 + 0.16 * ry.b), rkF);
          rkD *= 1.0 - 0.8 * rkF;` : ''}
          diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + '\n  normal = normalize(normal + rkD * rkB);');
  };
  return m;
}
// ---------------------------------------------------------------- shapes
// normals of a soup of triangles: smooth where faces meet gently, sharp over an edge steeper than `deg`
export function crease(g, deg) {
  const P = g.attributes.position.array, n = P.length / 9, F = new Float32Array(n * 3), N = new Float32Array(P.length), at = new Map(), cos = Math.cos(deg * Math.PI / 180);
  for (let i = 0; i < n; i++) { const o = i * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
    F[i * 3] = ay * bz - az * by; F[i * 3 + 1] = az * bx - ax * bz; F[i * 3 + 2] = ax * by - ay * bx;
    for (let k = 0; k < 3; k++) { const q = o + k * 3, key = Math.round(P[q] * 500) + ',' + Math.round(P[q + 1] * 500) + ',' + Math.round(P[q + 2] * 500); let L = at.get(key); if (!L) at.set(key, L = []); L.push(i, q); } }
  const len = (i) => Math.hypot(F[i * 3], F[i * 3 + 1], F[i * 3 + 2]) || 1e-9;
  for (const L of at.values()) for (let a = 0; a < L.length; a += 2) { const i = L[a], q = L[a + 1], li = len(i); let x = 0, y = 0, z = 0;
    for (let b = 0; b < L.length; b += 2) { const j = L[b]; if ((F[i * 3] * F[j * 3] + F[i * 3 + 1] * F[j * 3 + 1] + F[i * 3 + 2] * F[j * 3 + 2]) / (li * len(j)) >= cos) { x += F[j * 3]; y += F[j * 3 + 1]; z += F[j * 3 + 2]; } }
    const l = Math.hypot(x, y, z) || 1; N[q] = x / l; N[q + 1] = y / l; N[q + 2] = z / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
// A cliff, W by D at the foot and H tall, its foot at y 0: tall slabs side by side round a rounded block, each standing
// a little further out or in than its neighbours, split across at its own heights, ending at its own height; a dark
// cleft between them; the whole steps back once or twice on the way up; one level crown for all the slabs.
// step: how fine; 1 up close, 2 far off. Light and colour are kept in bytes: a phone's memory
export function cliffGeo(W, H, D, seed, step = 1) {
  const r = rnd(seed), M = 240, C = [], pow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i <= M; i++) { const a = i / M * Math.PI * 2; C.push([pow(Math.cos(a), 0.55) * W / 2, pow(Math.sin(a), 0.55) * D / 2]); }
  const S = [0]; for (let i = 1; i <= M; i++) S.push(S[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
  const L = S[M], at = (s) => { s = ((s % L) + L) % L; let lo = 0, hi = M; while (hi - lo > 1) { const m = lo + hi >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const k = (s - S[lo]) / (S[hi] - S[lo] || 1), x = C[lo][0] + (C[hi][0] - C[lo][0]) * k, z = C[lo][1] + (C[hi][1] - C[lo][1]) * k, tx = C[hi][0] - C[lo][0], tz = C[hi][1] - C[lo][1], l = Math.hypot(tx, tz) || 1; return [x, z, tz / l, -tx / l]; };
  const cols = []; for (let s = 0; s < L - 0.7;) { let w = 0.7 + r() * r() * 2.4; if (s + w > L - 0.7) w = L - s; cols.push({ s, w }); s += w; }
  const steps = []; for (let i = 0, n = 1 + Math.round(H / 7); i < n; i++) steps.push({ y: H * (0.25 + 0.6 * (i + r() * 0.8) / n), d: 0.25 + r() * 0.55 });
  let run = r() - 0.5;
  for (const c of cols) { run = run * 0.45 + (r() - 0.5) * 0.9; c.out = run; c.top = H * (1 - 0.2 * r() * r()) - (r() < 0.2 ? H * 0.12 : 0); c.tone = 0.8 + r() * 0.36; c.lean = (r() - 0.5) * 0.25; c.sy = steps.map(q => q.y + (r() - 0.5) * 1.6);
    c.cut = []; for (let y = 0.8 + r() * 2; y < c.top - 0.5; y += 1 + r() * 3.4) c.cut.push({ y, d: (r() - 0.5) * 0.34, t: (r() - 0.5) * 0.2 }); }
  const NV = Math.max(8, Math.round(H / (0.62 * step))), ring = [];                                     // points round the cliff: the cleft, then the slab's face
  for (const c of cols) { const n = Math.max(1, Math.round((c.w - 0.3) / (0.55 * step))); ring.push({ c, s: c.s, cleft: 1 }); for (let i = 0; i <= n; i++) ring.push({ c, s: c.s + 0.13 + (c.w - 0.26) * i / n, cleft: 0, bow: Math.sin(Math.PI * i / n) }); }
  const V = [], K = [], h3 = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233 + seed) * 43758.5453; return q - Math.floor(q); };
  const TOP = [[0.94, 0.3], [0.86, 1], [0.6, 1], [0.3, 1]], rows = NV + 1 + TOP.length, crown = (x, z) => H * 0.97 + 0.3 * Math.sin(x * 0.9 + seed) * Math.cos(z * 1.1) + 0.12 * Math.sin(x * 2.3 + z * 1.7);
  ring.forEach((p, i) => { const { c } = p, [x, z, nx, nz] = at(p.s), prev = cols[(cols.indexOf(c) + cols.length - 1) % cols.length], top = p.cleft ? Math.min(c.top, prev.top) - 0.3 : c.top + 0.12 * h3(i, 7);
    for (let j = 0; j <= NV; j++) { const y = top * j / NV; let o = p.cleft ? Math.min(c.out, prev.out) - 0.42 : c.out + 0.1 * p.bow + c.lean * y / H, t = c.tone;
      if (!p.cleft) for (const q of c.cut) if (y > q.y) { o += q.d; t += q.t * 0.6; }
      steps.forEach((q, k) => { const e = clamp((y - c.sy[k]) / 0.5, 0, 1); o -= q.d * e; });
      o += 0.4 * Math.pow(clamp(1 - y / (H * 0.16), 0, 1), 2) + (h3(i, j) - 0.5) * 0.13; o = Math.max(o, -Math.min(W, D) * 0.3);
      V.push([x + nx * o, y, z + nz * o]); const k = (p.cleft ? 0.46 : t) * (0.78 + 0.24 * clamp(y / (H * 0.4), 0, 1)); K.push([k, k * (p.cleft ? 0.9 : 0.97), k * (p.cleft ? 0.98 : 0.94)]); }
    const e = V[V.length - 1]; for (const [f, k] of TOP) { const X = e[0] * f, Z = e[2] * f; V.push([X, top + (crown(X, Z) - top) * k, Z]); K.push([1.04, 1.0, 0.95]); } });
  V.push([0, crown(0, 0), 0]); K.push([1.06, 1.02, 0.96]);
  const pos = [], col = [], n = ring.length, tri = (a, b, c) => { for (const q of [a, b, c]) { pos.push(...V[q]); col.push(...K[q]); } };
  for (let i = 0; i < n; i++) { const a = i * rows, b = (i + 1) % n * rows; for (let j = 0; j < rows - 1; j++) { tri(a + j, a + j + 1, b + j); tri(b + j, a + j + 1, b + j + 1); } tri(a + rows - 1, V.length - 1, b + rows - 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return pack(crease(g, 38));
}
function pack(g) {
  const N = g.attributes.normal, C = g.attributes.color, n = N.count, a = new Int8Array(n * 4), c = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = Math.round(N.getX(i) * 127); a[i * 4 + 1] = Math.round(N.getY(i) * 127); a[i * 4 + 2] = Math.round(N.getZ(i) * 127);
    c[i * 4] = clamp(C.getX(i), 0, 1) * 255; c[i * 4 + 1] = clamp(C.getY(i), 0, 1) * 255; c[i * 4 + 2] = clamp(C.getZ(i), 0, 1) * 255; c[i * 4 + 3] = 255; }
  g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); return g;
}
// A boulder broken along its joints and worn: flat faces meeting in soft edges; about 2 across, y -0.7..0.8. It is a dozen
// planes blended into one surface (a high power of the distances), so its normals are worked out from the planes, not from
// the triangles: that is what keeps the edges clean at a few hundred triangles
export function planesGeo(pl, segs, rows, wear, fl = 1) {
  const g = new THREE.SphereGeometry(1, segs, rows), P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let s = 0, best = -9, id = 0; v.set(0, 0, 0);
    pl.forEach((q, k) => { const d = (x * q[0] + y * q[1] + z * q[2]) / q[3]; if (d > best) { best = d; id = k; } if (d > 0) { s += Math.pow(d, wear); const w = Math.pow(d, wear - 1) / q[3]; v.x += q[0] * w; v.y += q[1] * w / fl; v.z += q[2] * w; } });
    const R = Math.pow(s, -1 / wear); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, x * R, y * R * fl, z * R);
    const t = (0.62 + 0.42 * clamp(y * R * 0.6 + 0.5, 0, 1)) * (0.94 + 0.12 * ((id * 0.618) % 1)); C[i * 3] = t; C[i * 3 + 1] = t * 0.98; C[i * 3 + 2] = t * 0.96; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g;
}
export function crackGeo(seed, segs = 24, wear = 15) {
  const r = rnd(seed), pl = [], n = 9 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r() * 0.9, q = Math.sqrt(1 - y * y); pl.push([Math.cos(a) * q, y * 0.95 + (r() - 0.5) * 0.3, Math.sin(a) * q, 0.68 + r() * 0.3]); }
  pl.push([0, 1, 0, 0.72 + r() * 0.12], [0, -1, 0, 0.75]); return planesGeo(pl, segs, Math.round(segs * 0.62), wear, 0.82);
}

// a drift of snow, 1 across the radius, about 0.5 high; crest 1: a long slope to a curved edge and a short steep fall behind it
export function driftGeo(seed, crest = 0) {
  const r = rnd(seed), NA = crest ? 52 : 36, NR = crest ? 18 : 10, pos = [0, 0, 0], idx = [], col = [1, 1, 1, 1], w = [r() * 6.28, r() * 6.28, r() * 6.28], H = (x, z) => { const xx = x + 0.28 * (1 - x * x - z * z), d = Math.min(1, x * x + z * z), n = 1 + 0.22 * Math.sin(x * 3.4 + w[0]) * Math.cos(z * 2.9 + w[1]) + 0.1 * Math.sin(xx * 6 + z * 4 + w[2]);
    if (crest) { const s3 = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, c = 0.34 - 0.75 * z * z + 0.10 * Math.sin(z * 4 + w[0]), up = Math.pow(clamp((x + 1.05) / (c + 1.05), 0, 1), 1.5), dn = 1 - 0.86 * s3((x - c) / 0.34);
      return 0.66 * Math.pow(1 - d, 0.95) * (x < c ? up : dn) * (0.9 + 0.1 * n) - 0.02; }
    return 0.62 * Math.pow(1 - d, 1.7) * n * (1 + 0.55 * xx) - 0.02; };
  pos[1] = H(0, 0); for (let i = 1; i <= NR; i++) for (let j = 0; j < NA; j++) { const a = j / NA * 6.2832, q = i / NR, e = 1 + 0.14 * Math.sin(a * 2 + w[0]) + 0.08 * Math.sin(a * 3 + w[1]), x = Math.cos(a) * q, z = Math.sin(a) * q; pos.push(x * e * 1.25, H(x, z), z * e); const k = clamp((1 - q) / 0.45, 0, 1); 
    if (crest) { const e2 = 0.02, sx = (H(x + e2, z) - H(x - e2, z)) / (2 * e2), lee = clamp(-sx * 0.95 - 0.05, 0, 1), top = clamp(H(x, z) * 1.6, 0, 1); col.push(0.82 + 0.26 * top - 0.42 * lee, 0.86 + 0.22 * top - 0.30 * lee, 0.95 + 0.12 * top - 0.12 * lee, clamp(k * 1.6, 0, 1)); }
    else col.push(1, 1, 1, k * k * (3 - 2 * k)); }
  for (let j = 0; j < NA; j++) { const n = (j + 1) % NA; idx.push(0, 1 + n, 1 + j); for (let i = 0; i < NR - 1; i++) { const a = 1 + i * NA + j, b = 1 + i * NA + n; idx.push(a, b, a + NA, b, b + NA, a + NA); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a standing stone, about 1 by 1 by 1, its foot at y 0: a few long faces leaning in a little, a top broken aslant
export function menhirGeo(seed) {
  const r = rnd(seed), pl = [], n = 5 + Math.floor(r() * 2), a0 = r() * 6, tilt = r() * 6;
  for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - 0.5) * 0.5) / n * 6.2832; pl.push([Math.cos(a), 0.05 + r() * 0.16, Math.sin(a), 0.4 + r() * 0.12]); }
  pl.push([Math.cos(tilt) * 0.5, 0.8, Math.sin(tilt) * 0.5, 0.8], [-Math.cos(tilt) * 0.85, 0.7, -Math.sin(tilt) * 0.85, 0.86], [0, -1, 0, 0.1]);
  const g = planesGeo(pl, 30, 34, 18); g.computeBoundingBox(); const b = g.boundingBox; return g.translate(0, -b.min.y, 0).scale(1, 1 / (b.max.y - b.min.y), 1);
}

// ---------------------------------------------------------------- the makers
const STONE = [0x9a958a, 0x8a877e, 0xa6a094, 0x928c84];
// lies: what lies on top, 'moss' | 'sand' | 'snow' | 'bare'
const DUST = { moss: [0x5f7c3a, 0.72], sand: [0xd8b48a, 0.4], bare: [0xb8b0a0, 0.25], snow: [0x35557f, 0.3] };
const stoneMat = (i, lies, size = 2.4) => once(['stone', i, lies, size], () => rockFinish(new THREE.MeshStandardMaterial({ color: paint(STONE[i % 4]), vertexColors: true, roughness: 0.96 }),
  { dust: DUST[lies][0], dustK: DUST[lies][1], frost: lies === 'snow' ? 1 : 0, crack: 0x2c2a24, bump: 1.1, size, gain: lies === 'snow' ? 1.2 : 1 }));
const STONEC = { stone: STONE, moss: 0x5f7c3a, crack: 0x2c2a24 };
const boulder = (r, lies, size, seed) => { const m = mesh(once('boulder' + seed % 6, () => crackGeo(71 + (seed % 6) * 5)), stoneMat(seed % 4, lies)); m.scale.setScalar(size); m.position.y = size * 0.44; m.rotation.y = r() * 6; return m; };
const hop = (o, h = 0.35) => { const y = o.position.y; return (kind, s = 1) => tween(0.42, k => { o.position.y = y + Math.sin(Math.PI * k) * h * s; o.rotation.z = Math.sin(Math.PI * k) * 0.1; }); };
// a tuft at the foot: a stone sits in the ground, it is not put on it
const footGrass = (seed, R) => mesh(once('footg' + seed + R, () => { const r = rngOf(seed * 31 + 5), S = new Strips(); for (let i = 0; i < 5; i++) { const a = r() * 6.28, x = Math.cos(a) * R * (0.92 + r() * 0.16), z = Math.sin(a) * R * (0.92 + r() * 0.16); for (let j = 0; j < 9; j++) { const b = r() * 6.28, h = 0.22 + r() * 0.34, q = 0.05 + r() * 0.16; S.strip([[x, 0, z], [x + Math.cos(b) * q * 0.4, h * 0.6, z + Math.sin(b) * q * 0.4], [x + Math.cos(b) * q, h, z + Math.sin(b) * q]], (t) => 0.05 * (1 - t * 0.9), [Math.sin(b), 0, -Math.cos(b)], 0x4d7c34, 0xa6cc62); } } return S.geo(); }), strips(), 0, 0, 0, false);

export const makeBoulder = model('boulder', { colors: STONEC, tags: ['stone', 'outdoor'] }, (o, r) => {
  const s = o.size ?? 1.2, lies = o.lies ?? 'moss', k = o.seed ?? 1, g = new THREE.Group(), a = boulder(r, lies, s, k), b = boulder(r, lies, s * 0.42, k + 2), q = r() * 0.8 + 0.3; b.position.set(Math.cos(q) * s * 1.02, s * 0.14, Math.sin(q) * s * 1.02); g.add(a, b);
  if (lies === 'moss') g.add(footGrass(k, s)); return { g, react: hop(a, 0.3 * s) }; });
// a heap: big ones first, small ones where the big ones leave room
export const makeRubble = model('rubble', { colors: STONEC, tags: ['stone', 'outdoor', 'small'] }, (o, r) => { const g = new THREE.Group(), n = o.count ?? 9, W = o.width ?? 3, P = []; const lies = o.lies ?? 'bare';
  for (let i = 0; i < n; i++) { const s = (i < 2 ? 0.55 : i < 5 ? 0.34 : 0.15 + r() * 0.1) * (0.85 + r() * 0.3); let x = 0, z = 0; for (let t = 0; t < 30; t++) { const a = r() * 6.28, d = Math.sqrt(r()) * W / 2 * (i < 2 ? 0.35 : 1); x = Math.cos(a) * d; z = Math.sin(a) * d * 0.7; if (P.every(p => Math.hypot(p[0] - x, p[1] - z) > (p[2] + s) * 0.86)) break; } P.push([x, z, s]); const m = boulder(r, lies, s, i + (o.seed ?? 1)); m.position.set(x, s * 0.3, z); m.rotation.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); g.add(m); }
  return { g, react(kind, s = 1) { g.children.forEach((m, i) => { const y = m.userData.y ??= m.position.y; tween(0.4 + 0.03 * i, k => { m.position.y = y + Math.sin(Math.PI * k) * 0.5 * s * (1 - P[i][2]); }); }); } }; });
// stones laid by hand, each smaller than the one under it; tapped, they jump one after another and land in place again
export const makeCairn = model('cairn', { colors: STONEC, tags: ['stone', 'outdoor', 'small'] }, (o, r) => { const g = new THREE.Group(), n = o.count ?? 6, up = []; let y = 0;
  for (let i = 0; i < n; i++) { const s = 0.62 * Math.pow(0.8, i) * (0.92 + r() * 0.16), h = s * (0.42 + r() * 0.14), G = once('cairn' + (i + (o.seed ?? 1)) % 6, () => { const q = crackGeo(71 + ((i + (o.seed ?? 1)) % 6) * 5, 20); q.computeBoundingBox(); const b = q.boundingBox; q.translate(0, -b.min.y, 0).scale(1, 1 / (b.max.y - b.min.y), 1); return q; });
    const m = mesh(G, stoneMat(i + (o.seed ?? 1), i ? 'bare' : o.lies ?? 'moss'), (r() - 0.5) * s * 0.16, y - 0.02, (r() - 0.5) * s * 0.16); m.scale.set(s, h * 1.18, s * (0.82 + r() * 0.15)); m.rotation.set(0, r() * 6, 0); g.add(m); m.userData.y0 = m.position.y; if (i) up.push(m); y += h; }
  g.add(footGrass((o.seed ?? 1) + 40, 0.6));
  return { g, react(kind, s = 1) { up.forEach((m, i) => { const r0 = m.rotation.y; tween(0.34 + 0.04 * i, k => { m.position.y = m.userData.y0 + Math.sin(Math.PI * k) * (0.2 + 0.7 * (i + 1) / up.length) * s; m.rotation.y = r0 + (i % 2 ? 1 : -1) * ease.inOut(k) * Math.PI; }); }); } }; });
export const makeStandingStone = model('standingStone', { colors: STONEC, tags: ['stone', 'outdoor', 'tall'] }, (o) => { const k = o.seed ?? 1, g = new THREE.Group(), m = mesh(once('menhir' + k, () => menhirGeo(760 + k)), stoneMat(k, o.lies ?? 'moss', 5.5));
  m.scale.set(o.width ?? 2.2, o.height ?? 5.5, o.depth ?? 1.4); m.rotation.z = Math.sin(k * 3.1) * 0.05; m.position.y = -0.1; g.add(m, footGrass(k + 80, 1.0)); return g; });
// blocks fallen from it lie at its foot: a cliff that meets the ground in a clean line looks like a box
export const makeCliff = model('cliff', { colors: { stone: 0xc07a56, sand: 0xd08a5e, crack: 0x3a1a1c }, tags: ['stone', 'outdoor', 'large'] }, (o, r) => { const W = o.width ?? 9, H = o.height ?? 10, D = o.depth ?? 6, k = o.seed ?? 1, snow = o.lies === 'snow';
  const m = once('cliffM' + snow, () => rockFinish(new THREE.MeshStandardMaterial({ color: paint(snow ? 0x7c8cb0 : 0xc07a56), vertexColors: true, roughness: 0.95 }), snow ? { frost: 1, dust: 0x35557f, dustK: 0.3, crack: 0x0c1630 } : { size: 5 })), g = new THREE.Group();
  g.add(mesh(once(['cliff', W, H, D, k], () => cliffGeo(W, H, D, 300 + k, o.step ?? 1)), m));
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, s = 0.3 + r() * r() * 1.1, q = Math.pow(Math.abs(Math.cos(a)), 0.55) * Math.sign(Math.cos(a)), u = Math.pow(Math.abs(Math.sin(a)), 0.55) * Math.sign(Math.sin(a)), b = mesh(once('boulder' + i % 6, () => crackGeo(71 + (i % 6) * 5)), m, q * (W / 2 + s * 0.7), s * 0.3, u * (D / 2 + s * 0.7)); b.scale.setScalar(s); b.rotation.set(r() * 0.5, r() * 6, r() * 0.5); g.add(b); }
  return g; });
// a drift has no edge: its rim fades into the snow it lies on (alpha in the corners), so lay it on ground of its own colour
export const makeSnowDrift = model('snowDrift', { colors: { snow: 0xeef4ff }, tags: ['snow', 'outdoor', 'winter'] }, (o) => { const s = o.size ?? 2, k = o.seed ?? 1, m = mesh(once('drift' + k % 5 + !!o.crest, () => driftGeo(k % 5 + 3, o.crest ? 1 : 0)), once('driftM', () => new THREE.MeshStandardMaterial({ color: paint(0xeef4ff), vertexColors: true, roughness: 0.6, transparent: true, depthWrite: false })), 0, 0, 0, false); m.scale.setScalar(s); return m; });
