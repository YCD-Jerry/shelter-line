// The glass room (bars 6 to 12, the film's bars 6.1-12.2). Her room breaks into square pixels, and what is left is a
// room of glass in a pale aqua sky: a floor of dark-framed glass panes with the sky lying in it, a slim dark metal frame,
// and her own things: the iron bed with its brass knobs and coral quilt, the grey-brown drawers with books and dark
// bottles on top, a low glass table, piles of printed cushions.
// world.js calls: glassFloor(material) for the planks of her room and of the dome (they turn to glass as a front of pixels
// runs out over them), glassUpdate(beat, t) every frame, glassTap(x, z) on every tap there, and the make... builders
// (each returns { g, w, d, h, kind, react } like world.js's own; lib = world.js's mesh, mat, rbox, rboxLite, pillowGeo, tween).
import * as THREE from 'three';
import { held } from './rewind.js';

const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texOf = (w, h, draw, srgb = true) => { const t = new THREE.CanvasTexture(canvas(w, h, draw)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const GEO = new Map(), geo = (k, f) => { if (!GEO.has(k)) GEO.set(k, f()); return GEO.get(k); };

// ---------------------------------------------------------------- the floor
// clouds, tiling: r soft banks, g finer wisps, b a coarse pixel noise for the streaks of light
let CLOUD = null;
function cloudTex() {
  if (CLOUD) return CLOUD;
  const N = 256, r = rngOf(411), D = new Uint8Array(N * N * 4), lat = {};
  const L = (n) => lat[n] || (lat[n] = Float32Array.from({ length: n * n }, () => r()));
  const val = (x, y, n) => { const g = L(n), fx = x / N * n, fy = y / N * n, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j), a = (p, q) => g[((p % n) + n) % n + (((q % n) + n) % n) * n];
    return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4;
    const a = val(x, y, 4) * 0.5 + val(x, y, 8) * 0.27 + val(x, y, 16) * 0.14 + val(x, y, 32) * 0.09, b = val(x, y, 8) * 0.4 + val(x, y, 16) * 0.3 + val(x, y, 32) * 0.2 + val(x, y, 64) * 0.1;
    D[o] = a * 255; D[o + 1] = b * 255; D[o + 2] = L(64)[(x >> 2) + (y >> 2) * 64] * 255; D[o + 3] = 255; }
  CLOUD = new THREE.DataTexture(D, N, N); CLOUD.wrapS = CLOUD.wrapT = THREE.RepeatWrapping; CLOUD.magFilter = THREE.LinearFilter; CLOUD.minFilter = THREE.LinearMipmapLinearFilter; CLOUD.generateMipmaps = true; CLOUD.needsUpdate = true;
  return CLOUD;
}
const NT = 6;
const U = { uGFront: { value: new THREE.Vector4(0, 0, -1, 0) }, uGT: { value: 0 }, uGTap: { value: Array.from({ length: NT }, () => new THREE.Vector4(0, 0, -99, 0)), n: 0 } }; held(U);
export function glassFloor(m) {
  const pre = m.onBeforeCompile, own = pre !== THREE.Material.prototype.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, rr) => { if (own) pre.call(m, sh, rr);
    Object.assign(sh.uniforms, U, { uGCloud: { value: cloudTex() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <project_vertex>', '#include <project_vertex>\n  vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGW; uniform vec4 uGFront; uniform float uGT; uniform vec4 uGTap[${NT}]; uniform sampler2D uGCloud;
      float gHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 gSky(vec2 q, float t) {      // the pale aqua sky and its clouds, laid out flat
        float a = texture2D(uGCloud, q / 118.0 + vec2(t * 0.0022, t * 0.0011)).r, b = texture2D(uGCloud, q / 43.0 + vec2(-t * 0.0016, t * 0.0030)).g;
        float c = smoothstep(0.42, 0.68, a * 0.68 + b * 0.32);
        return mix(mix(vec3(0.255, 0.560, 0.660), vec3(0.420, 0.735, 0.790), smoothstep(0.30, 0.52, a)), vec3(0.930, 0.985, 0.985), c * 0.92); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gGlow = vec3(0.0); float gK = 0.0;
      if (uGFront.w > 0.5) {
        vec2 gc = floor(vGW.xz / 0.6); float gh = gHash(gc), ge = uGFront.z - length((gc + 0.5) * 0.6 - uGFront.xy) - gh * 4.5; gK = step(0.0, ge);
        if (gK > 0.5) {
          vec3 V = normalize(vGW - cameraPosition); float ry = clamp(-V.y, 0.08, 1.0); vec2 h = V.xz / ry;
          // the sky lying in the glass, and fainter, deeper, the sky under it
          vec3 up = gSky(vGW.xz + h * 26.0, uGT), dn = gSky(vGW.xz * 1.25 + h * 9.0 + 60.0, -uGT * 0.7) * vec3(0.62, 0.80, 0.88);
          // the film's sky is a picture on a screen: columns of light run down out of the clouds, in square steps
          float az = V.x - V.z, col = floor(az * 74.0), sk = gHash(vec2(col, 3.0)), run = gHash(vec2(col, floor(ry * 26.0 + sk * 9.0 + uGT * 0.35 * (0.4 + sk))));
          float st = step(0.86, sk) * (0.25 + 0.5 * step(0.55, run)) + step(0.985, gHash(vec2(col, floor(ry * 74.0)))) * 0.45;
          up += vec3(0.30, 0.36, 0.36) * st * smoothstep(0.98, 0.5, ry);
          float fr = 0.40 + 0.52 * pow(1.0 - ry, 1.6);
          vec3 c = mix(dn, up, fr);
          // panes 7.2 m wide (a beat) in a dark frame, a bright bevel inside it; no two panes quite alike
          vec2 pq = (vGW.xz - 0.9) / 7.2, pc = floor(pq), pf = abs(fract(pq) - 0.5) * 7.2, fw = max(fwidth(vGW.xz) * 0.75, vec2(0.002));
          float ph = gHash(pc); c *= 0.955 + 0.09 * ph;
          vec2 d = 3.6 - pf; vec2 bar = 1.0 - smoothstep(vec2(0.045), vec2(0.045) + fw, d), bev = (1.0 - smoothstep(vec2(0.11), vec2(0.11) + fw, d));
          float bw = 0.045 / max(max(fw.x, fw.y), 0.045); bw = clamp(bw * 1.6, 0.25, 1.0);
          c = mix(c, vec3(0.96, 1.0, 1.0), max(bev.x, bev.y) * 0.35 * bw); c = mix(c, vec3(0.105, 0.150, 0.190), max(bar.x, bar.y) * 0.78 * bw);
          // a tap: its pane lights, and the light goes out from pane to pane
          for (int i = 0; i < ${NT}; i++) { float a = uGT - uGTap[i].z; if (a >= 0.0 && a < 2.6) { float r = length((pc + 0.5) * 7.2 + 0.9 - uGTap[i].xy), w = a * 11.0 - r;
            float e = smoothstep(0.0, 1.5, w) * exp(-max(w, 0.0) * 0.42) * exp(-a * 1.1) * exp(-r * 0.07); gGlow += mix(vec3(1.0, 0.62, 0.74), vec3(0.62, 0.95, 1.0), clamp(r / 9.0, 0.0, 1.0)) * e * 0.55 * (0.65 + 0.7 * ph); } }
          // the edge of the change: a band of lit square pixels, some of them only outlines
          float ed = exp(-ge * 0.75); vec2 cf = abs(fract(vGW.xz / 0.6) - 0.5); float ol = step(0.36, max(cf.x, cf.y));
          gGlow += mix(vec3(0.45, 0.95, 0.98), vec3(1.0), gh) * ed * mix(ol, 1.0, step(0.45, gh));
          c *= 1.0 - 0.55 * ed * (1.0 - ol) * step(gh, 0.2);
          diffuseColor.rgb = c * 0.50; gGlow += c * 0.46;
          diffuseColor.a = mix(0.56, 1.0, max(max(bar.x, bar.y) * bw, ed));       // her things are mirrored under the floor (world.js mirrorSet) and show faintly in the glass
        } }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.34, gK);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += min(gGlow, vec3(1.6));'); };
  m.transparent = true;
  m.customProgramCacheKey = () => (own ? pk.call(m) : '') + 'glassfloor'; m.needsUpdate = true; return m;
}
export function glassTap(x, z) { U.uGTap.value[U.uGTap.n++ % NT].set(x, z, U.uGT.value, 0); }
// (x, z): where the front starts; b0: the beat it starts, going 13 m a beat
export function glassUpdate(beat, t, x, z, b0) {
  U.uGT.value = t % 3600; const k = beat - b0; U.uGFront.value.set(x, z, k * k * 6 + k * 9, k > 0 ? 1 : 0);
}
export function glassReset() { U.uGTap.n = 0; for (const v of U.uGTap.value) v.z = -99; }

// ---------------------------------------------------------------- cloth
const CORAL = '#d98c86', PINK = '#e8a3ad', HOT = '#dd5f86';
let CLOTHS = null;
// the film's cushions: big soft pink blobs on white, a pink and cream check, plain rose with fine stripes
export function cushionTex(k) {
  CLOTHS = CLOTHS || [
    texOf(512, 256, (g, W, H) => { const r = rngOf(31); g.fillStyle = '#fbf3f1'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, R = 13 + r() * 20; g.fillStyle = r() < 0.75 ? '#e8839c' : '#f0b3bd';
        for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.beginPath(); for (let a = 0; a <= 40; a++) { const t = a / 40 * 6.2832, q = R * (1 + 0.22 * Math.sin(t * 3 + i) + 0.13 * Math.sin(t * 5 + i * 2)); g[a ? 'lineTo' : 'moveTo'](x + ox + Math.cos(t) * q, y + oy + Math.sin(t) * q); } g.fill(); } } weave(g, W, H); }),
    texOf(512, 256, (g, W, H) => { g.fillStyle = '#f8ebe2'; g.fillRect(0, 0, W, H); const S = 32; g.fillStyle = 'rgba(217,120,130,.62)'; for (let i = 0; i < W / S; i += 2) g.fillRect(i * S, 0, S, H); for (let j = 0; j < H / S; j += 2) g.fillRect(0, j * S, W, S); weave(g, W, H); }),
    texOf(512, 256, (g, W, H) => { g.fillStyle = HOT; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,226,232,.55)'; for (let i = 0; i < W; i += 16) g.fillRect(i, 0, 3, H); weave(g, W, H); }),
    texOf(256, 256, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); weave(g, W, H); })];
  return CLOTHS[k];
}
function weave(g, W, H) { const r = rngOf(8); for (let i = 0; i < W; i += 2) { g.fillStyle = `rgba(90,40,50,${0.02 + r() * 0.035})`; g.fillRect(i, 0, 1, H); } for (let j = 0; j < H; j += 2) { g.fillStyle = `rgba(90,40,50,${0.02 + r() * 0.035})`; g.fillRect(0, j, W, 1); } }
// a soft cushion with a piped seam, tucked at the corners; the cloth's print lies flat on it
export function softCushion(w, h, d) {
  return geo(`cu${w},${h},${d}`, () => { const NU = 30, NV = 18, pos = [], uv = [], idx = [], sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const th = (i % NU) / NU * 6.283185307, ph = (j / NV - 0.5) * Math.PI, cp = Math.pow(Math.max(0, Math.cos(ph)), 0.5), X = cp * sg(Math.cos(th), 0.3), Z = cp * sg(Math.sin(th), 0.3);
      const q = (1 - 0.62 * Math.pow(Math.abs(X), 2.6)) * (1 - 0.62 * Math.pow(Math.abs(Z), 2.6)), cr = 0.03 * Math.sin(X * 9 + Z * 4) * Math.abs(X * Z);
      pos.push(X * w / 2 * (1 - 0.05 * (1 - Z * Z)), (Math.sin(ph) * q + cr) * h / 2, Z * d / 2 * (1 - 0.05 * (1 - X * X))); uv.push(X * 0.5 + 0.5, (Z * 0.5 + 0.5)); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); 
    const n = g.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g; });
}
const clothMat = (lib, k, c = 0xffffff) => lib.mat(c, { map: cushionTex(k), r: 0.95 });
function cushion(lib, k, w, h, d, c) { const o = lib.mesh(softCushion(w, h, d), clothMat(lib, k, c)); return o; }

// a quilt over a mattress: it lies in soft folds, hangs over both sides and the foot, its edge uneven; thrown back at the top
function quiltGeo(L, W, drop, seed) {
  const r = rngOf(seed), nu = 64, nv = 72, pos = [], uv = [], idx = [], F = Array.from({ length: 9 }, () => ({ a: r() * 6.28, kx: 0.5 + r() * 1.6, kz: 0.6 + r() * 1.9, p: r() * 6.28, h: 0.03 + r() * 0.05 }));
  const cross = W + drop * 2, rad = 0.45;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, s = (j / nv - 0.5) * cross, side = Math.abs(s) - W / 2 + rad, sg = Math.sign(s);
    let x = -L / 2 + u * (L + 0.75), y = 0, z = s;
    const wob = 0.12 * Math.sin(u * 17 + sg) + 0.08 * Math.sin(u * 31 + 2 * sg);
    if (side > 0) { const q = Math.min(side / (rad * 1.57), 1), over = Math.max(0, side - rad * 1.57); z = sg * (W / 2 - rad + Math.sin(q * 1.57) * rad + 0.10 * Math.sin(x * 4.6 + sg * 2) * Math.min(1, over * 1.5) + over * 0.10); y = -(1 - Math.cos(q * 1.57)) * rad - over * (1 + wob * 0.5); }
    const foot = x - L / 2 + 0.2; if (foot > 0) { const q = Math.min(foot / 0.5, 1); x = L / 2 - 0.2 + Math.sin(q * 1.57) * 0.42; y -= (1 - Math.cos(q * 1.57)) * 0.5 + Math.max(0, foot - 0.5) * 1.6; }
    let f = 0; for (const w of F) f += w.h * Math.pow(Math.max(0, 1 - Math.abs(Math.sin((x * w.kx + z * w.kz) * 0.75 + w.p))), 2.2);
    y += f * (side > 0 ? Math.max(0.15, 1 - side) : 1) * 1.7 + 0.10 * Math.sin(x * 0.9) * Math.cos(z * 1.1);
    pos.push(x, y, z); uv.push(u * 3, j / nv * 3); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1; idx.push(a, b, c, b, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (k, pts, seg = 18) => geo('l' + k, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
const rod = (lib, m, a, b, r, seg = 8) => { const d = new THREE.Vector3().subVectors(b, a), o = lib.mesh(geo('rod' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg)), m); o.scale.set(r, d.length(), r); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tubeG = (key, pts, r, seg = 24) => geo(key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 7));

// her bed: dark iron with turned brass knobs and collars, white bedding, a coral quilt thrown back, printed cushions
export function makeBrassBed(r, lib) {
  const { mesh, mat, rbox, tween } = lib, g = new THREE.Group(), L = 8.2, W = 5.4, iron = mat(0x23262c, { r: 0.38, m: 0.55 }), brass = mat(0xd8a84c, { r: 0.26, m: 0.75, e: 0x5a3a10, ei: 0.35 });
  const knob = lathe('knob', [[0.001, 0.56], [0.10, 0.54], [0.17, 0.46], [0.19, 0.36], [0.16, 0.25], [0.08, 0.18], [0.075, 0.13], [0.15, 0.10], [0.16, 0.05], [0.12, 0]], 18), collar = lathe('collar', [[0.10, -0.09], [0.15, -0.05], [0.16, 0], [0.15, 0.05], [0.10, 0.09]], 16);
  g.add(mesh(rbox(L - 0.1, 0.30, W - 0.55, 0.08), iron, 0, 0.72, 0));
  g.add(mesh(rbox(L - 0.25, 0.75, W - 0.2, 0.3), clothMat(lib, 3, 0xf7f3f2), 0, 1.22, 0));
  for (const [x, H, n] of [[-L / 2, 3.7, 9], [L / 2 + 0.25, 2.5, 9]]) {
    for (const s of [-1, 1]) { const z = s * W / 2; g.add(rod(lib, iron, V3(x, 0, z), V3(x, H, z), 0.10, 10)); g.add(mesh(knob, brass, x, H, z)); for (const y of [H * 0.52, H - 0.12]) g.add(mesh(collar, brass, x, y, z, false)); g.add(mesh(collar, iron, x, 0.1, z, false)); }
    const lo = H * 0.52, arch = 0.42;
    g.add(mesh(tubeG(`arch${H}`, Array.from({ length: 9 }, (_, i) => V3(0, Math.sin(i / 8 * Math.PI) * arch, (i / 8 - 0.5) * W)), 0.075), iron, x, H - 0.12, 0));
    g.add(rod(lib, iron, V3(x, lo, -W / 2), V3(x, lo, W / 2), 0.06));
    for (let i = 1; i < n; i++) { const k = i / n, z = (k - 0.5) * W, y1 = H - 0.12 + Math.sin(k * Math.PI) * arch; g.add(rod(lib, iron, V3(x, lo, z), V3(x, y1, z), 0.035, 6)); if (i % 2) g.add(Object.assign(mesh(collar, brass, x, (lo + y1) / 2, z, false), {})); }
  }
  g.children.forEach(o => { if (o.geometry === collar && Math.abs(o.position.z) < W / 2 - 0.05) o.scale.set(0.5, 0.8, 0.5); });
  const quilt = mesh(geo('quilt', () => quiltGeo(L * 0.70, W - 0.1, 1.0, 77)), lib.mat(0xd78a84, { map: cushionTex(3), r: 0.92, side: THREE.DoubleSide }), L * 0.16, 1.78, 0); g.add(quilt);
  const fold = mesh(softCushion(1.5, 0.62, W + 0.5), clothMat(lib, 3, 0xf2c9c2), L * 0.16 - L * 0.35 + 0.35, 1.86, 0); g.add(fold);
  const cs = []; const put = (k, w, h, d, x, y, z, rz, ry, c) => { const o = cushion(lib, k, w, h, d, c); o.position.set(x, y, z); o.rotation.set(0, ry, rz, 'YXZ'); g.add(o); cs.push(o); };
  put(3, 1.5, 0.8, 2.4, -L / 2 + 0.85, 2.05, -1.35, 0.75, 0.05, 0xffffff); put(3, 1.5, 0.8, 2.4, -L / 2 + 0.85, 2.05, 1.35, 0.8, -0.04, 0xffffff);
  put(2, 1.5, 0.6, 1.5, -L / 2 + 1.55, 2.2, -1.75, 0.95, 0.2); put(0, 1.7, 0.7, 1.7, -L / 2 + 1.7, 2.22, 0.05, 0.9, -0.1); put(1, 1.4, 0.6, 1.4, -L / 2 + 1.6, 2.15, 1.75, 0.9, -0.3);
  return { g, w: L + 0.8, d: W + 0.6, h: 4.2, kind: 'bed', react() { tween(0.7, k => { const a = Math.exp(-5 * k) * Math.sin(13 * k); quilt.scale.y = 1 + 0.10 * a; fold.scale.y = 1 + 0.12 * a; cs.forEach((o, i) => { o.position.y += 0; o.scale.setScalar(1 + 0.05 * a * (i % 2 ? 1 : -1)); }); }); } };
}
// the grey-brown drawers: panelled fronts, brass label frames; a flat pile of old books and three dark bottles on top
export function makeDrawers(r, lib) {
  const { mesh, mat, rbox, rboxLite, tween } = lib, g = new THREE.Group(), W = 4.4, D = 1.9, H = 2.5, wood = mat(0xb3a08a, { r: 0.7, e: 0x4a3f33, ei: 0.6 }), dark = mat(0x86766a, { r: 0.75, e: 0x2c251e, ei: 0.5 }), face = mat(0xc4b39b, { r: 0.68, e: 0x56493a, ei: 0.6 }), brass = mat(0xd8a84c, { r: 0.3, m: 0.7 });
  g.add(mesh(rbox(W, H - 0.35, D, 0.06), wood, 0, 0.22 + (H - 0.35) / 2, 0), mesh(rbox(W + 0.3, 0.16, D + 0.25, 0.06), dark, 0, H - 0.05, 0), mesh(rbox(W + 0.16, 0.24, D + 0.12, 0.05), dark, 0, 0.12, 0));
  const dr = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const o = new THREE.Group(), w = W / 2 - 0.2, h = 0.62; o.position.set((j - 0.5) * (W / 2 - 0.04), 0.62 + i * 0.7, D / 2); g.add(o); dr.push(o);
    o.add(mesh(rboxLite(w, h, 0.14, 0.03), dark), mesh(rboxLite(w - 0.16, h - 0.16, 0.18, 0.03), face), mesh(rboxLite(0.52, 0.24, 0.05, 0.02), brass, 0, 0.05, 0.1, false), mesh(rboxLite(0.42, 0.15, 0.06, 0.01), mat(0xf5ecd8), 0, 0.05, 0.105, false));
    const pull = mesh(geo('cup', () => new THREE.SphereGeometry(0.12, 12, 6, 0, 6.283, 0, 1.57).scale(1.5, 0.8, 1)), brass, 0, -0.16, 0.09, false); o.add(pull); }
  const top = H + 0.03, cov = [0x8c3b36, 0x3a3f55, 0xb06a3c, 0x5a2f3a]; let y = top;
  for (let i = 0; i < 4; i++) { const w = 1.35 - i * 0.05, b = mesh(rboxLite(w, 0.2, 0.95, 0.03), mat(cov[i]), -1.2 + (r() - 0.5) * 0.12, y + 0.1, 0.05); b.rotation.y = (r() - 0.5) * 0.4; b.add(mesh(rboxLite(w - 0.04, 0.13, 0.95, 0.01), mat(0xf1e6cf), 0.05, 0, 0.03, false)); g.add(b); y += 0.2; }
  const bot = lathe('bottle', [[0.001, 0], [0.22, 0], [0.26, 0.05], [0.26, 0.36], [0.2, 0.47], [0.09, 0.53], [0.08, 0.66], [0.12, 0.67], [0.12, 0.73], [0.001, 0.73]], 18), gl = mat(0x2a2326, { r: 0.12, m: 0.1 });
  for (let i = 0; i < 4; i++) { const b = mesh(bot, gl, 0.35 + i * 0.5, top, (r() - 0.5) * 0.3); b.scale.setScalar(0.85 + r() * 0.3); g.add(b); b.add(mesh(rboxLite(0.03, 0.2, 0.2, 0.01), mat(0xe9d9b8), 0, 0.2, 0.25, false)); }
  const st = held({ n: 0 });
  return { g, w: W + 0.4, d: D + 0.5, h: H + 0.9, kind: 'chest', react() { const o = dr[(st.n++ * 3 + 2) % 6], out = o.userData.out = !o.userData.out; tween(0.35, k => { const e = 1 - (1 - k) ** 3 * Math.cos(k * 6); o.position.z = D / 2 + 0.6 * (out ? e : 1 - e); }); } };
}
// a low table, its top one sheet of glass in a dark frame; a jar on it, her tablet and pen
export function makeGlassTable(r, lib, bear = null, tablet = null) {
  const { mesh, mat, rboxLite, tween } = lib, g = new THREE.Group(), W = 4.6, D = 2.5, H = 1.15, iron = mat(0x23262c, { r: 0.38, m: 0.55 });
  for (const s of [-1, 1]) { g.add(mesh(rboxLite(W, 0.13, 0.13, 0.03), iron, 0, H, s * (D / 2 - 0.06)), mesh(rboxLite(0.13, 0.13, D, 0.03), iron, s * (W / 2 - 0.06), H, 0), mesh(rboxLite(W - 0.3, 0.07, 0.07, 0.02), iron, 0, 0.3, s * (D / 2 - 0.1)));
    for (const q of [-1, 1]) g.add(mesh(rboxLite(0.13, H, 0.13, 0.03), iron, s * (W / 2 - 0.06), H / 2, q * (D / 2 - 0.06))); }
  const top = mesh(rboxLite(W - 0.2, 0.05, D - 0.2, 0.02), mat(0xa8e4ec, { op: 0.42, r: 0.08, e: 0x6ac8d8, ei: 0.25, dw: false }), 0, H + 0.03, 0, false); g.add(top);
  const shelf = mesh(rboxLite(W - 0.4, 0.06, D - 0.35, 0.02), mat(0x3a4048, { r: 0.6 }), 0, 0.33, 0); g.add(shelf);
  const jarG = lathe('jar', [[0.001, 0], [0.24, 0], [0.27, 0.04], [0.27, 0.42], [0.22, 0.5], [0.2, 0.56]], 18); g.add(mesh(jarG, mat(0xe8fbff, { op: 0.4, r: 0.08, dw: false, side: THREE.DoubleSide }), W / 2 - 0.6, H + 0.07, -0.5, false));
  g.add(mesh(geo('ink', () => new THREE.CylinderGeometry(0.24, 0.22, 0.24, 16)), mat(0x4a5f86, { r: 0.4 }), W / 2 - 0.6, H + 0.2, -0.5, false));
  if (tablet) { tablet.position.set(0.35, H + 0.1, 0.25); g.add(tablet); }
  if (bear) { bear.g.position.set(-W / 2 + 1.05, H + 0.06, 0); bear.g.rotation.y = 0.3; g.add(bear.g); }
  return { g, w: W + 0.2, d: D + 0.2, h: H + 1.6, kind: 'table', react() { if (bear) bear.react(); else tween(0.5, k => { top.material.emissiveIntensity = 0.25 + Math.exp(-5 * k); }); } };
}
// a nest of big cushions on a round knitted rug
export function makeCushionNest(r, lib) {
  const { mesh, mat, tween } = lib, g = new THREE.Group(), R = 2.7;
  g.add(mesh(geo('nestrug', () => new THREE.LatheGeometry([[0.001, 0.07], [0.6, 0.085], [1.2, 0.07], [1.8, 0.085], [2.4, 0.07], [2.65, 0.05], [2.7, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 48)), mat(0xf4e9e4, { map: cushionTex(3), r: 1 }), 0, 0, 0, false));
  const cs = [], put = (k, s, x, z, y, ry, tx, c) => { const o = cushion(lib, k, 1.9 * s, 0.85 * s, 1.9 * s, c); o.position.set(x, y, z); o.rotation.set(tx, ry, 0, 'YXZ'); g.add(o); cs.push([o, y]); };
  put(0, 1.05, -0.95, -0.3, 0.42, 0.3, 0); put(2, 0.95, 0.85, -0.75, 0.42, -0.4, 0); put(1, 0.85, 0.7, 0.95, 0.4, 0.7, 0); put(3, 0.95, -0.2, -0.85, 1.0, 0.2, -0.85, 0xffffff); put(3, 0.8, -0.85, 1.05, 0.38, 0.9, 0, 0xd98c86);
  return { g, w: R * 2, d: R * 2, h: 1.7, kind: 'cushion', react() { tween(0.6, k => { const a = Math.exp(-5 * k) * Math.cos(12 * k); cs.forEach(([o, y], i) => { const s = 1 - 0.22 * a * (i % 2 ? 0.7 : 1); o.scale.set(2 - s, s, 2 - s); }); }); } };
}

// what lies in the floor: a copy of a thing standing on it, to be put under a parent turned upside down (scale y -1).
// Its light is that of the thing above, not of a thing hanging below
const MIR = new Map();
export function mirrorMat(m) {
  if (MIR.has(m)) return MIR.get(m);
  const q = new THREE.MeshStandardMaterial({ color: m.color, map: m.map || null, roughness: 0.9, metalness: 0, vertexColors: m.vertexColors, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity });
  q.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec3 wn = (vec4(normal, 0.0) * viewMatrix).xyz; normal = normalize((viewMatrix * vec4(wn.x, -wn.y, wn.z, 0.0)).xyz + vec3(0.0, 0.0, 1e-5)); }`); };
  q.customProgramCacheKey = () => 'glassmirror'; MIR.set(m, q); return q;
}
export function mirrorOf(g, pairs = null) {      // the solid parts of g, copied; pairs: filled with [part, its copy], to keep moving things alike
  const c = g.clone(true), bad = [];
  if (pairs) { const walk = (a, q) => { pairs.push([a, q]); a.children.forEach((ch, i) => walk(ch, q.children[i])); }; walk(g, c); }
  c.traverse(o => { if (o === c || o.isGroup) return; if (!o.isMesh || !o.material || Array.isArray(o.material) || o.material.transparent || !o.material.isMeshStandardMaterial) bad.push(o); else { o.material = mirrorMat(o.material); o.castShadow = o.receiveShadow = false; } });
  for (const o of bad) if (o.parent) o.parent.remove(o);
  return c;
}
