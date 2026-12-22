// One sky for the whole level, and everything that shows it: the dome, the lake, the wet street, the panes of the towers and
// the sea of cloud all ask the same function, so an evening is the same evening wherever you look.
//
// What makes it that kind of sky (docs/story.md): it is never empty; clouds have flat feet and heaped tops, bright on the edge
// that faces the sun and blue in their own shade; the horizon is lighter than the top; the sun stands in front of us.
//
// A place gives its sky in its light (places.js, `film`): zen mid hor colours from top to horizon; lit, sh the clouds' light and
// shade; sunC the sun's colour, sunE how high it is drawn (0 on the horizon, 1 overhead); cum heaped clouds along the horizon
// 0..1, high the torn ones above, star, flare, band the pink belt over the horizon.
import * as THREE from 'three';
import { MIRROR, MIRROR_GLSL } from './mirror.js';
import { held, rng, glowTex, once, clamp, lerp } from 'models/core.js';

export const SKY = {
  zen: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, lit: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, sunC: { value: new THREE.Color() },
  sunV: { value: new THREE.Vector3(0.6, 0.3, 0.6) }, amt: { value: new THREE.Vector4(0.6, 0.5, 0, 0) },      // heaped, high, stars, sun disc
  sq: { value: 1 }, deck: { value: 0 }, t: { value: 0 }, noise: { value: null },
  // the comet: a how much of it is there, b how far it has split, c how far the piece has fallen (0..1), d the tail's length
  comet: { value: new THREE.Vector4(0, 0, 0, 1) }, cHead: { value: new THREE.Vector2(0.72, 0.34) }, cDir: { value: new THREE.Vector2(0.62, 0.52) },
};
const COLS = ['zen', 'mid', 'hor', 'lit', 'sh', 'sunC'];
export const film = (f) => { const o = { sunE: 0.4, squeeze: 1, cum: 0.6, high: 0.5, deck: 0, star: 0, disc: 1, flare: 0, ...f }; for (const k of COLS) o[k] = new THREE.Color(o[k] ?? 0xffffff); if (f.litK) o.lit.multiplyScalar(f.litK); return o; };
held(Object.values(SKY));

// soft noise that tiles: r clouds (four octaves), g heaps (round bumps), b fine, a coarse
function noiseTex() {
  return once('filmnoise', () => {
    const N = 256, D = new Uint8Array(N * N * 4), r = rng(77);
    const lat = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const X = x * n / N, Y = y * n / N, i = Math.floor(X), j = Math.floor(Y); let f = X - i, h = Y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = (p, q) => g[((q % n + n) % n) * n + (p % n + n) % n]; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - h) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * h; }; };
    const L = [4, 8, 16, 32, 64].map(lat), cells = (n) => { const p = []; for (let i = 0; i < n * n; i++) p.push([(i % n + r()) / n * N, (Math.floor(i / n) + r()) / n * N]); return (x, y) => { let d = 1e9; const c = N / n, ci = Math.floor(x / c), cj = Math.floor(y / c); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const i = ci + u, j = cj + v, q = p[((j % n + n) % n) * n + (i % n + n) % n], qx = q[0] + (i < 0 ? -N : i >= n ? N : 0), qy = q[1] + (j < 0 ? -N : j >= n ? N : 0); d = Math.min(d, Math.hypot(x - qx, y - qy)); } return Math.max(0, 1 - d / c); }; };
    const C = [6, 13, 27].map(cells);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const l = L.map(f => f(x, y)), i = (y * N + x) * 4; D[i] = 255 * (l[0] * 0.42 + l[1] * 0.28 + l[2] * 0.18 + l[3] * 0.12); D[i + 1] = 255 * clamp(C[0](x, y) * 0.62 + C[1](x, y) * 0.3 + C[2](x, y) * 0.16); D[i + 2] = 255 * (l[3] * 0.55 + l[4] * 0.45); D[i + 3] = 255 * (l[0] * 0.65 + l[1] * 0.35); }
    const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  });
}
SKY.noise.value = noiseTex();
export const skyUniforms = () => ({ skZen: SKY.zen, skMid: SKY.mid, skHor: SKY.hor, skLit: SKY.lit, skSh: SKY.sh, skSunC: SKY.sunC, skSunV: SKY.sunV, skAmt: SKY.amt, skT: SKY.t, skSq: SKY.sq, skDk: SKY.deck, skN: SKY.noise, skCo: SKY.comet, skCh: SKY.cHead, skCd: SKY.cDir });

export const SKY_GLSL = /* glsl */`
uniform vec3 skZen, skMid, skHor, skLit, skSh, skSunC, skSunV; uniform vec4 skAmt, skCo; uniform vec2 skCh, skCd; uniform float skT, skSq, skDk; uniform sampler2D skN;
float skHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// the heap of cloud along the horizon at (round, up): above 0 there is cloud
float skHeap(vec2 q) {
  float tall = texture2D(skN, vec2(q.x * 1.6, 0.13)).a * 0.7 + texture2D(skN, vec2(q.x * 4.3, 0.57)).r * 0.4;
  float top = 0.02 + 0.52 * skAmt.x * smoothstep(0.38, 0.86, tall);
  float b = texture2D(skN, vec2(q.x * 5.0, q.y * 2.1 + 0.2)).g * 0.62 + texture2D(skN, vec2(q.x * 11.0, q.y * 5.2)).g * 0.38;
  return (top - q.y) * 3.2 + (b - 0.5) * 0.55;
}
vec3 skyCol(vec3 d, float sharp) {
  float up = max(d.y, 0.0), sun = max(dot(d, skSunV), 0.0);
  float uq = up * skSq; vec3 c = mix(skHor, skMid, smoothstep(0.0, 0.26, uq)); c = mix(c, skZen, smoothstep(0.16, 0.8, uq));
  float s2 = sun * sun, s8 = s2 * s2; s8 *= s8;
  c += skSunC * (0.10 * s2 * s2 + 0.30 * s8 * s8) * skAmt.w;
  if (skAmt.z > 0.01 && sharp > 0.5) {
    vec2 g = vec2(atan(d.z, d.x) * 34.0, d.y * 46.0), i = floor(g), f = fract(g) - 0.5; float h = skHash(i), r = length(f - (vec2(skHash(i + 3.1), skHash(i + 7.7)) - 0.5) * 0.7);
    c += vec3(0.8, 0.88, 1.0) * skAmt.z * step(0.74, h) * (0.25 + 1.6 * fract(h * 57.0) * fract(h * 57.0)) * (1.0 - smoothstep(0.02, 0.075, r)) * smoothstep(0.02, 0.2, up);
  }
  // the comet, before the clouds: they pass in front of it, and take its light on their near sides (coL)
  vec3 coL = vec3(0.0); float open = 0.0;
  if (skCo.x > 0.001) {
    float az = atan(d.z, d.x); vec2 q = vec2(az, asin(clamp(d.y, -1.0, 1.0))) - skCh, u = normalize(skCd), v = vec2(-u.y, u.x) * sign(u.x);
    float s = dot(q, u), w = dot(q, v) - 0.11 * max(s, 0.0) * max(s, 0.0), L = skCo.w; coL = vec3(0.42, 0.74, 1.35) * skCo.x * exp(-abs(w) / (0.10 + 0.22 * clamp(s, 0.0, 1.0))) * smoothstep(-0.20, 0.05, s) * (1.0 - smoothstep(L * 0.5, L * 1.1, s));
    open = skCo.x * exp(-abs(w) / (0.035 + 0.16 * clamp(s, 0.0, 1.0))) * smoothstep(-0.14, -0.02, s) * (1.0 - smoothstep(L * 0.6, L, s));      // the clouds are thin where it passes
    if (s > -0.12) { float k = clamp(s / L, 0.0, 1.0), fan = 0.004 + 0.12 * k, on = smoothstep(-0.004, 0.004, s) * pow(1.0 - k, 1.4);
      float st = 0.7 + 0.5 * texture2D(skN, vec2(w / fan * 0.05 + 0.3, s * 0.12)).r;
      c += skCo.x * on * (vec3(0.25, 0.62, 1.5) * exp(-abs(w) / fan * 1.4) * st * 1.6 + vec3(1.2, 1.35, 1.5) * exp(-abs(w) / (0.0025 + 0.012 * k)) * exp(-k * 2.6) * 1.6);
      c += skCo.x * smoothstep(-0.10, 0.22, s) * pow(1.0 - k, 1.4) * (vec3(0.05, 0.16, 0.34) * exp(-abs(w) / (0.05 + 0.3 * k)) + vec3(0.10, 0.04, 0.22) * exp(-abs(w + 0.16 * k) / (0.04 + 0.22 * k))); float w2 = w + 0.13 * k + 0.008; c += skCo.x * on * vec3(0.72, 0.28, 1.0) * exp(-abs(w2) / (0.004 + 0.05 * k) * 1.6) * 0.8 * smoothstep(0.02, 0.3, k) * st; }
    c += skCo.x * vec3(0.9, 1.1, 1.4) * exp(-length(q) * 90.0) * 3.0;
    if (skCo.y > 0.001 || skCo.z > 0.388) for (int i = 0; i < 4; i++) {   // and splinters beside it, thin and blue
      float n = float(i), t = min(1.0, max(skCo.y, step(0.388, skCo.z)) * 1.6 - n * 0.2); if (t <= 0.0) continue; vec2 h = u * (0.10 + 0.17 * n) + v * (mod(n, 2.0) < 0.5 ? -1.0 : 0.7) * (0.045 + 0.02 * n) * t; float a = dot(q - h, u), b = dot(q - h, v) - 0.11 * max(a, 0.0) * max(a, 0.0), T = 0.16 + 0.05 * n;
      c += skCo.x * t * step(0.0, a) * pow(1.0 - clamp(a / T, 0.0, 1.0), 1.7) * vec3(0.55, 0.95, 1.7) * exp(-abs(b) / (0.0018 + 0.012 * max(a, 0.0))) * 1.3 + skCo.x * t * vec3(0.7, 1.0, 1.5) * exp(-length(q - h) * 220.0); }
    if (skCo.y > 0.001) {                               // the piece that broke off: red, and coming down
      vec2 h = vec2(0.09 * skCo.y, -0.03 * skCo.y) + vec2(0.46 * skCo.z, -0.03 * skCo.z - 0.11 * skCo.z * skCo.z), e = q - h, ru = normalize(mix(vec2(-0.7, 0.45), vec2(-0.80, 0.60), skCo.z)); float a = dot(e, ru), b = dot(e, vec2(-ru.y, ru.x)), T = 0.20 + 0.50 * skCo.z;
      if (a > -0.03) c += min(1.0, skCo.y * 3.0) * skCo.x * step(-0.002, a) * pow(1.0 - clamp(a / T, 0.0, 1.0), 1.6) * (vec3(1.9, 0.34, 0.16) * exp(-abs(b) / (0.007 + 0.045 * a)) + vec3(1.8, 1.1, 0.6) * exp(-abs(b) / (0.0028 + 0.007 * a))) * 2.0;
      open = max(open, skCo.x * exp(-dot(e, e) * 160.0)); c += min(1.0, skCo.y * 3.0) * skCo.x * vec3(1.9, 0.7, 0.35) * exp(-length(e) * (46.0 - 22.0 * skCo.z)) * 3.4; }
  }
  // torn clouds high up, drawn out by the wind
  if (skAmt.y > 0.01 && up > 0.015) {
    vec2 p = d.xz / (up + 0.13) * 0.105 + vec2(skT * 0.0012, skT * 0.0005); float n = texture2D(skN, p).r * 0.6 + texture2D(skN, p * vec2(2.7, 3.4) + 0.3).r * 0.28 + texture2D(skN, p * 8.0).b * 0.14, m = texture2D(skN, (p + skSunV.xz * 0.012) * vec2(1.0)).r * 0.6 + texture2D(skN, (p + skSunV.xz * 0.012) * vec2(2.7, 3.4) + 0.3).r * 0.42;
    float a = smoothstep(0.66 - 0.24 * skAmt.y, 0.80 - 0.16 * skAmt.y, n) * smoothstep(0.02, 0.16, up), l = clamp(0.62 + (n - m) * 5.0, 0.0, 1.0);
    c = mix(c, mix(skSh, skLit, l) + skSunC * s8 * 0.5 * (1.0 - a) + coL * (0.35 + 0.9 * l) * (1.3 - 0.6 * a), a * 0.92 * (1.0 - 0.7 * open));
  }
  // the deck: heavy flat-bottomed clouds that come over us, dark underneath, lit along the edge that faces the light
  if (skDk > 0.01 && up > 0.02) {
    vec2 p = d.xz / (up + 0.10) * 0.052 + vec2(skT * 0.0021, skT * 0.0009), g = normalize(skSunV.xz + 1e-3) * 0.016; if (skCo.x > 0.01) g = mix(g, normalize(vec2(cos(skCh.x), sin(skCh.x))) * 0.016, skCo.x);
    float n = texture2D(skN, p).r * 0.62 + texture2D(skN, p * 2.6 + 0.4).g * 0.26 + texture2D(skN, p * 6.3).g * 0.12, m = texture2D(skN, p + g).r * 0.62 + texture2D(skN, (p + g) * 2.6 + 0.4).g * 0.26 + texture2D(skN, (p + g) * 6.3).g * 0.12, k0 = 0.62 - 0.22 * skDk;
    float a = smoothstep(k0, k0 + 0.045, n) * smoothstep(0.03, 0.13, up), thick = smoothstep(k0 + 0.01, k0 + 0.20, n), l = clamp(0.35 + (n - m) * 7.0, 0.0, 1.0) * (1.0 - 0.6 * thick);
    vec3 k = mix(skSh * mix(1.0, 0.62, thick), skLit, l); k = mix(k, skHor, 0.45 * (1.0 - smoothstep(0.03, 0.22, up))); k += skSunC * s8 * 0.35 * (1.0 - thick) + coL * (0.10 + 1.1 * l + 0.5 * (1.0 - thick));
    c = mix(c, k, a * 0.96 * (1.0 - 0.85 * open));
  }
  // heaps along the horizon
  if (skAmt.x > 0.01) {
    vec2 q = vec2(atan(d.z, d.x) / 6.2832 + skT * 0.00012, d.y); float h = skHeap(q);
    if (h > -0.05) { float az = atan(skSunV.z, skSunV.x) / 6.2832, dir = clamp((az - q.x) * 8.0, -1.0, 1.0), e = skHeap(q + vec2(0.010 * dir, 0.030)), l = clamp(0.30 + (h - e) * 2.4, 0.0, 1.0);
      float a = smoothstep(0.0, 0.055, h) * smoothstep(-0.01, 0.05, d.y), rim = (1.0 - smoothstep(0.02, 0.2, h)) * (0.25 + 0.9 * s2);
      vec3 k = mix(skSh, skLit, l); k = mix(k, skHor, 0.62 * (1.0 - smoothstep(0.0, 0.16, d.y))); k += skSunC * rim * 0.55 + coL * (0.06 + 0.55 * l) + coL * rim * 1.1;
      c = mix(c, k, a * 0.97); }
  }
  c += skSunC * skAmt.w * (1.6 * smoothstep(0.9993, 0.9997, sun) + 0.5 * pow(sun, 420.0)) * 3.0;
  if (d.y < 0.0) c = mix(c, skHor, smoothstep(0.0, 0.03, -d.y));
  return max(c, 0.0);
}`;
// for a material of three's own: the same function as an extra line in its shader
export function withSky(m, glsl, key, uniforms = {}, where = '#include <opaque_fragment>') {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 skw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        skw = instanceMatrix * skw;
      #endif
      vSkW = (modelMatrix * skw).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkW;\n' + SKY_GLSL).replace(where, glsl + '\n' + where); };
  m.customProgramCacheKey = () => 'sky ' + key; return m;
}

export class FilmSky {
  constructor(W) {
    this.W = W; const m = W.sky; m.geometry = new THREE.SphereGeometry(400, 32, 20);
    m.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyUniforms(), vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 d;' + SKY_GLSL + 'void main() { gl_FragColor = vec4(skyCol(normalize(d), 1.0), 1.0); }' });
    // the sun in the lens: a row of soft spots across the picture, only while the sun is in it
    const g = this.flare = new THREE.Group(); g.userData.keep = true; g.frustumCulled = false; this.spots = [];
    for (const [k, s, c, o] of [[0, 0.62, 0xffe2b0, 0.55], [0, 1.7, 0xffb070, 0.2], [0.42, 0.10, 0x9fe8c8, 0.20], [0.62, 0.05, 0xffd0a0, 0.3], [0.8, 0.16, 0x8fb8ff, 0.15], [1.25, 0.09, 0xffa0c0, 0.22], [1.5, 0.26, 0x9fd8ff, 0.13], [1.85, 0.13, 0xffe0a0, 0.16]]) {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: k ? discTex() : glowTex(), color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false })); p.renderOrder = 40; p.frustumCulled = false; g.add(p); this.spots.push([p, k, s, o]); }
    W.scene.add(g); this.k = 0; const v = new THREE.Vector3(), q = new THREE.Vector3();
    W.before((r, cam) => {
      let on = 0; if (this.k > 0.01) { v.copy(SKY.sunV.value).multiplyScalar(300).add(cam.position).project(cam); on = v.z < 1 ? this.k * clamp((1.35 - Math.max(Math.abs(v.x), Math.abs(v.y))) / 0.4) : 0; }
      g.visible = on > 0.01; if (!g.visible) return; const h = Math.tan(cam.fov * Math.PI / 360) * 2;
      for (const [p, k, s, o] of this.spots) { q.set(v.x * (1 - k), v.y * (1 - k), 0.5).unproject(cam).sub(cam.position).normalize(); const f = 2 / Math.max(0.2, q.dot(cam.getWorldDirection(new THREE.Vector3()))); p.position.copy(cam.position).addScaledVector(q, f); p.scale.setScalar(s * h * 2); p.material.opacity = o * on * (k > 0.3 ? 0.12 : 1); }
    });
  }
  set(a, b, f, sx, sz, t, head) {
    for (const k of COLS) SKY[k].value.copy(a[k]).lerp(b[k], f); const m = (k) => lerp(a[k], b[k], f), e = m('sunE'), l = Math.hypot(sx, sz) || 1, c = Math.sqrt(Math.max(0, 1 - e * e));
    const A = Math.atan2(a.sunZ ?? sz, a.sunX ?? sx), B = Math.atan2(b.sunZ ?? sz, b.sunX ?? sx), az = lerp(A, B, f); SKY.sunV.value.set(Math.cos(az) * c, e, Math.sin(az) * c);
    SKY.amt.value.set(m('cum'), m('high'), m('star'), m('disc')); SKY.t.value = t; SKY.sq.value = m('squeeze'); SKY.deck.value = m('deck'); this.k = m('flare'); this.W.sky.position.set(head.x, -2, head.z);
  }
}
const discTex = () => once('discTex', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.35)'); r.addColorStop(0.8, 'rgba(255,255,255,.6)'); r.addColorStop(0.92, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); });

// ---------------------------------------------------------------- water: mostly the sky, seen from below
// o: deep, shallow colours; clear how much of the water's own colour shows from above; ripple size and height; edge(x, z) in vertex colours is not needed: the shore covers its rim
export function waterMat({ deep = 0x1c4a6a, clear = 0.45, ripple = 0.05, scale = 0.09, glint = 1, name = 'lake', extra = '', uniforms = {}, mirror = false } = {}) {
  const m = new THREE.ShaderMaterial({ clipping: true, fog: false, uniforms: { ...skyUniforms(), wDeep: { value: new THREE.Color(deep) }, wP: { value: new THREE.Vector4(clear, ripple, scale, glint) }, ...(mirror ? MIRROR : {}), ...uniforms },
    vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <common>\n#include <clipping_planes_pars_fragment>\nvarying vec3 vW; uniform vec3 wDeep; uniform vec4 wP;' + SKY_GLSL + (mirror ? MIRROR_GLSL : '') + `
      void main() {
        #include <clipping_planes_fragment>
        vec3 v = normalize(vW - cameraPosition); float far = length(vW - cameraPosition), soft = 1.0 / (1.0 + far * 0.02);
        vec2 p = vW.xz * wP.z; vec2 n = vec2(texture2D(skN, p + vec2(skT * 0.008, skT * 0.003)).r + texture2D(skN, p * 3.1 - vec2(skT * 0.011, 0.0)).b * 0.5, texture2D(skN, p.yx + vec2(0.37 - skT * 0.006, 0.0)).r + texture2D(skN, p.yx * 2.7 + skT * 0.009).b * 0.5) - 0.75;
        vec3 N = normalize(vec3(n.x * wP.y * 6.0 * soft, 1.0, n.y * wP.y * 6.0 * soft)), r = reflect(v, N); r.y = abs(r.y);
        float f = clamp(0.04 + 0.96 * pow(clamp(1.0 - max(dot(-v, N), 0.0), 0.0, 1.0), 3.0), 0.0, 1.0);
        vec3 s = skyCol(normalize(r), 0.0), c = mix(wDeep * (0.6 + 0.6 * (skMid + skHor) * 0.5), s, max(f, 1.0 - wP.x));
        c += skSunC * wP.w * pow(max(dot(normalize(r), skSunV), 0.0), 180.0) * 1.6 * skAmt.w;
        ${mirror ? 'c = mix(c, mirrored(vW, n * wP.y * 0.6 * soft, c), ' + mirror.toFixed(2) + ');' : ''} ${extra}
        gl_FragColor = vec4(mix(c, skHor, smoothstep(90.0, 330.0, far)), 1.0); }` }); m.name = name; return m;
}
export const water = (w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), waterMat(o)); m.name = 'water'; return m; };

// ---------------------------------------------------------------- a sea of cloud, seen from above: heaps that catch the sun
export function cloudSea(size = 640, { step = 5.5, high = 9, y0 = 0, hole = [0, 0, 0, 0] } = {}) {
  const n = Math.round(size / step), g = new THREE.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: { ...skyUniforms(), cH: { value: high }, cO: { value: new THREE.Vector4(...hole) } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vW; varying float vH; uniform sampler2D skN; uniform float skT, cH; uniform vec4 cO;
      float H(vec2 p) { p = p * 0.0042 + vec2(skT * 0.0011, 0.0); return texture2D(skN, p).g * 0.55 + texture2D(skN, p * 0.41 + 0.2).a * 0.6 + texture2D(skN, p * 2.9).g * 0.16; }
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vH = H(w.xz); w.y += (vH - 0.55) * cH; if (cO.z > 0.0) { float o = length((w.xz - cO.xy) / cO.z) + 0.10 * (vH - 0.5); w.y -= 34.0 * cO.w * (1.0 - smoothstep(0.52, 1.02, o)); } vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec3 vW; varying float vH; uniform float cH;` + SKY_GLSL + `
      float H(vec2 p) { p = p * 0.0042 + vec2(skT * 0.0011, 0.0); return texture2D(skN, p).g * 0.55 + texture2D(skN, p * 0.41 + 0.2).a * 0.6 + texture2D(skN, p * 2.9).g * 0.16 + texture2D(skN, p * 7.7).g * 0.05; }
      void main() {
        #include <clipping_planes_fragment>
        float far = length(vW - cameraPosition), h = H(vW.xz); vec2 s = normalize(skSunV.xz + 1e-4); float a = H(vW.xz + s * 3.2), b = H(vW.xz + s * 11.0);
        float l = clamp(0.42 + (h - a) * 3.4 + (h - b) * 2.0, 0.0, 1.0), top = smoothstep(0.35, 0.85, h);
        vec3 v = normalize(vW - cameraPosition); float back = pow(max(dot(v, normalize(vec3(skSunV.x, -0.12, skSunV.z))), 0.0), 6.0);
        vec3 c = mix(skSh * 0.92, skLit, l * (0.45 + 0.55 * top)); c += skSunC * back * (0.12 + 0.5 * l) * skAmt.w; c = mix(skSh * 0.7, c, smoothstep(0.12, 0.5, h));
        gl_FragColor = vec4(mix(c, skHor + skSunC * back * 0.12, smoothstep(60.0, 330.0, far)), 1.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'cloud sea'; o.position.y = y0; o.frustumCulled = false; return o;
}
// light that falls in broad beams from gaps in the cloud: a few leaning sheets, brightest at the top. dir: where the sun is
export function shafts(list, { colour = 0xfff0d0, op = 0.16, lean = [0.5, 0.5] } = {}) {
  const tex = once('shaft', () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), I = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = x / 63 * 2 - 1, k = Math.pow(Math.max(0, 1 - u * u), 1.6) * Math.pow(1 - y / 127, 0.8) * Math.min(1, y / 10); const i = (y * 64 + x) * 4; I.data[i] = I.data[i + 1] = I.data[i + 2] = 255; I.data[i + 3] = 255 * k; } g.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); });
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: tex, color: colour, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); g.name = 'light shafts';
  for (const [x, z, w, h] of list) { const P = [], T = [0, 0, 1, 0, 1, 1, 0, 1], dx = lean[0] * h, dz = lean[1] * h, rx = -0.7071 * w / 2, rz = 0.7071 * w / 2; P.push(x - rx, 0, z - rz, x + rx, 0, z + rz, x + rx * 0.8 + dx, h, z + rz * 0.8 + dz, x - rx * 0.8 + dx, h, z - rz * 0.8 + dz); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.renderOrder = 7; g.add(o); }
  return g;
}
// worn away in patches: what is left of paint or thread on a ground after years
export function withFade(m, much = 0.5) {
  m.onBeforeCompile = (s) => { s.uniforms.fN = SKY.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFw; uniform sampler2D fN;').replace('#include <color_fragment>', `#include <color_fragment>
      { float n = texture2D(fN, vFw.xz * 0.11).r * 0.6 + texture2D(fN, vFw.xz * 0.53).b * 0.4; diffuseColor.a *= smoothstep(${(much - 0.09).toFixed(3)}, ${(much + 0.07).toFixed(3)}, n); }`); };
  m.customProgramCacheKey = () => 'worn' + much; return m;
}
