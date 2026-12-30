// The key picture of 《你的名字》 (2026-12-30), in the manner of the Shelter one (art/keyart): the four songs' places stand
// as small worlds in still water. The red line starts at the braiding stand, runs through the village, the maples and the shrine;
// the blue one comes out of Tokyo; they meet in the crater and go on side by side past the stairs to the gate in the water.
// The sky goes from the last light on the left through the night of the comet to the first light over Tokyo on the right.
// Built from the game's own models. It is no screenshot, and there is no picture of the film in it.
import * as THREE from 'three';
import { glowTex, rng, rbox } from 'models/core.js';
import { places } from './places.js';
import { VIEW as V } from './view.js';

const Q = new URLSearchParams(location.search), PW = +Q.get('w') || 1600, PH = +Q.get('h') || 900, SM = +Q.get('sm') || 2048;
const C = (h) => new THREE.Color(h), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(PW, PH, false); document.body.append(R.domElement);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.autoClear = true;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(V.fov, PW / PH, 2, 9000);

// ------------------------------------------------------------ places
const T = 15, PITCH = 16.8, SEA = -1.75;                       // a world's side, the way from one to the next, the water under the line's floor
const LW = 0.96;                                               // the line, a little wider than in the game: it has to carry the picture
const shadow = (g, cast = true) => { g.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } if (m.isSprite) m.visible = false; }); return g; };
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, ...o });
class Place { constructor(i, j) { this.g = new THREE.Group(); this.g.position.set(i * PITCH, 0, j * PITCH); S.add(this.g); }
  box(w, h, d, c, x, y, z, o = {}) { const m = new THREE.Mesh(o.r === 0 ? new THREE.BoxGeometry(w, h, d) : rbox(w, h, d, o.r ?? 0.1), c.isMaterial ? c : std(c, o.m)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.g.add(m); return m; }
  put(o, x, z, ry = 0, s = 1, y = 0) { const g = o.g || o; g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); shadow(g); this.g.add(g); return o; }
  mesh(g, m, x, y, z, s = 1, ry = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }
  // the slab: a pale foot in the water, the earth, the ground (its top at y 0)
  slab(top, earth, o = {}) { this.box(T + 0.5, 1.0, T + 0.5, 0xfff6f0, 0, SEA + 0.1, 0, { r: 0.16, m: { roughness: 0.6 } }); this.box(T, 1.2, T, earth, 0, -0.75, 0, { r: 0.1 }); return this.box(T, 0.34, T, top, 0, -0.17, 0, { r: 0.1, ...o }); } }
const scatter = (n, test, f) => { for (let i = 0, k = 0; k < n && i < n * 30; i++) { const x = (r() - 0.5) * (T - 0.7), z = (r() - 0.5) * (T - 0.7); if (test(x, z)) { f(x, z, k); k++; } } };
const r = rng(20261230);
// ------------------------------------------------------------ the line's way: (x, z), only ever +x or +z, as in the game
const WAY = V.red, WAY2 = V.blue;
const near1 = (W0, x, z, d) => { for (let i = 1; i < W0.length; i++) { const [a, b] = [W0[i - 1], W0[i]]; if (x > a[0] - d && x < b[0] + d && z > a[1] - d && z < b[1] + d) return true; } return false; };
const nearWay = (x, z, d) => near1(WAY, x, z, d) || near1(WAY2, x, z, d) || near1(V.after.red, x, z, d) || near1(V.after.blue, x, z, d);
const clear = (P, d) => (x, z) => !nearWay(P.g.position.x + x, P.g.position.z + z, d);
function lineOf(WY, m, LH = LW, LB = LW) { // one body: the outline of the way, raised
  const h = LB / 2, L = [], M = []; const n = WY.length;
  for (let i = 0; i < n; i++) { const p = WY[i], a = WY[Math.max(0, i - 1)], b = WY[Math.min(n - 1, i + 1)], dir = (u, v) => Math.abs(v[0] - u[0]) > 1e-6 ? 'x' : 'z', din = i ? dir(a, p) : null, dout = i < n - 1 ? dir(p, b) : null;
    if (!din) { dout === 'z' ? (L.push([p[0] + h, p[1] - h]), M.push([p[0] - h, p[1] - h])) : (L.push([p[0] - h, p[1] - h]), M.push([p[0] - h, p[1] + h])); }
    else if (!dout) { din === 'z' ? (L.push([p[0] + h, p[1] + h]), M.push([p[0] - h, p[1] + h])) : (L.push([p[0] + h, p[1] - h]), M.push([p[0] + h, p[1] + h])); }
    else { L.push([p[0] + h, p[1] - h]); M.push([p[0] - h, p[1] + h]); } }
  const sh = new THREE.Shape([...L, ...M.reverse()].map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: LH, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const line = new THREE.Mesh(g, m); line.position.y = 0.012; line.castShadow = line.receiveShadow = true; S.add(line);
}
const mk2 = (c, e, i) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: 0.95, envMapIntensity: 0 });
{ const a = mk2(V.redC, V.redE, V.redI), b = mk2(V.blueC, V.blueE, V.blueI); lineOf(WAY, a); lineOf(WAY2, b); lineOf(V.after.red, a, V.after.h, V.after.w); lineOf(V.after.blue, b, V.after.h, V.after.w); }
{ // what metal and glass have to mirror: the evening on one side, the morning on the other
  const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 v; void main() { vec3 d = normalize(v); float s = smoothstep(-0.8, 0.8, d.z - d.x); vec3 h = mix(vec3(1.2, 0.72, 0.62), vec3(0.95, 0.85, 1.0), s), z = vec3(0.40, 0.46, 0.95); gl_FragColor = vec4(d.y > 0.0 ? mix(h, z, pow(d.y, 0.6)) : mix(h, vec3(0.30, 0.26, 0.45), smoothstep(0.0, -0.3, d.y)), 1.0); }' }))); const G = new THREE.PMREMGenerator(R); S.environment = G.fromScene(e, 0.02).texture; S.environmentIntensity = V.env ?? 0.4; }
const GLOW = glowTex();
const dot = (g, x, y, z, c, size, k = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.position.set(x, y, z); g.add(s); return s; };
const bulb = (g, x, y, z, s = 0.1, c = 0xffd28a) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(2.6) })); m.position.set(x, y, z); g.add(m); dot(g, x, y, z, 0xffa860, s * 9, 0.4); };
await places({ THREE, S, V, Place, T, PITCH, SEA, r, rbox, std, shadow, clear, nearWay, scatter, dot, bulb, C, clamp, cam, WAY, WAY2 });
// ------------------------------------------------------------ the sky, the pillar, the water
const SK = { uCom: { value: new THREE.Vector4(...V.comet) }, uP: { value: new THREE.Vector3(...V.pillar) }, uEye: { value: new THREE.Vector3() }, uPil: { value: V.pil ?? 1 }, uStar: { value: 1 }, uRes: { value: new THREE.Vector2(PW, PH) }, uCalm: { value: new THREE.Vector4(...(V.calm || [0.5, 2, 0.1, 0.1])) }, uSS: { value: V.skyScale ?? 1 }, uPW: { value: V.pilW ?? 1 }, uPH: { value: V.pilH ?? 1.35 }, uCl: { value: V.cloud ?? 1 }, uAur: { value: V.aurora ?? 1 }, uAz: { value: new THREE.Vector2(Math.atan2(V.look[2] - V.eye[2], V.look[0] - V.eye[0]), Math.atan(Math.tan(V.fov * Math.PI / 360) * PW / PH)) }, uBand: { value: new THREE.Vector2(...V.band) } };
const SKYF = `
  uniform vec3 uP, uEye; uniform vec4 uCom; uniform vec2 uRes; uniform vec4 uCalm; uniform vec2 uAz, uBand; uniform float uPil, uStar, uSS, uPW, uPH, uCl, uAur;
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 7; i++) { s += a * vn(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.7; a *= 0.5; } return s; }
  float bank(float az, float base, float amp, float f, float sd) {      // the height of a bank of cumulus: round heads on round heads
    float x = az * f + sd, h = 0.0, a = 1.0; for (int i = 0; i < 5; i++) { float c = floor(x), m = 0.0; for (float k = -1.0; k <= 1.0; k++) { float q = c + k, o = q + 0.5 + 0.35 * (h21(vec2(q, sd + float(i))) - 0.5), w = 0.62, t = clamp(1.0 - pow((x - o) / w, 2.0), 0.0, 1.0); m = max(m, sqrt(t) * (0.35 + 0.65 * h21(vec2(q * 1.7, sd + 9.0 + float(i))))); } h += a * m; x = x * 2.17 + 1.3; a *= 0.44; }
    return base + amp * h * (0.18 + 1.0 * pow(vn(vec2(az * f * 0.55 + sd, 4.0)), 1.4)); }
  // one tail of the comet: from the head h along d (unit, in the sky's plane), L long, w0 wide at the head and w1 at its end, bent by b
  float tail(vec2 q, vec2 h, vec2 d, float L, float w0, float w1, float b, out float t) { vec2 v = q - h; t = dot(v, d) / L; float s = dot(v, vec2(-d.y, d.x)) - b * t * t * L, wd = mix(w0, w1, pow(clamp(t, 0.0, 1.0), 0.8)); return smoothstep(-0.002, 0.012, t) * smoothstep(1.0, 0.15, t) * exp(-s * s / (wd * wd)); }
  vec3 skyC(vec3 d) {
    float e = d.y, az = atan(d.z, d.x);
    float w = (az - uAz.x) / uAz.y, u = max(e, 0.0) * uSS, wb = w + 0.05 * sin(e * 14.0 + 1.0);      // w: -1 the picture's left edge, 1 its right
    float eve = smoothstep(uBand.x + 0.30, uBand.x - 0.34, wb), cos_ = smoothstep(uBand.y - 0.26, uBand.y + 0.32, wb), nor = clamp(1.0 - eve - cos_, 0.0, 1.0);
    // the last light: gold, rose, violet
    vec3 c1 = mix(vec3(1.25, 0.74, 0.36), vec3(1.05, 0.46, 0.40), smoothstep(0.0, 0.15, u)); c1 = mix(c1, vec3(0.66, 0.27, 0.56), smoothstep(0.10, 0.34, u)); c1 = mix(c1, vec3(0.24, 0.15, 0.52), smoothstep(0.28, 0.66, u)); c1 = mix(c1, vec3(0.08, 0.07, 0.32), smoothstep(0.55, 1.05, u));
    // the night of the comet
    vec3 c2 = mix(vec3(0.22, 0.30, 0.56), vec3(0.055, 0.12, 0.40), smoothstep(0.0, 0.30, u)); c2 = mix(c2, vec3(0.018, 0.035, 0.18), smoothstep(0.25, 0.9, u));
    { vec2 np = vec2(w * 1.5 + e * 2.2, e * 5.0 - w * 0.35); float n1 = fbm(np * 1.7 + 4.0), n2 = fbm(np * 4.0 + n1 * 2.0); c2 += vec3(0.10, 0.16, 0.46) * pow(smoothstep(0.38, 0.85, n1), 1.4) * (0.4 + 1.0 * n2) + vec3(0.30, 0.16, 0.42) * pow(smoothstep(0.50, 0.90, n2 * 0.6 + n1 * 0.4), 2.0); }
    // the first light over Tokyo
    vec3 c3 = mix(vec3(1.10, 0.68, 0.56), vec3(0.70, 0.52, 0.72), smoothstep(0.0, 0.15, u)); c3 = mix(c3, vec3(0.22, 0.40, 0.80), smoothstep(0.10, 0.42, u)); c3 = mix(c3, vec3(0.07, 0.20, 0.56), smoothstep(0.35, 0.9, u));
    vec3 hor = vec3(1.18, 0.68, 0.42) * eve + vec3(0.24, 0.32, 0.56) * nor + vec3(1.05, 0.68, 0.60) * cos_;
    vec3 c = c1 * eve + c2 * nor + c3 * cos_;
    vec2 sc = (gl_FragCoord.xy / uRes - uCalm.xy) / uCalm.zw; float calm = 1.0 - 0.93 * smoothstep(1.35, 0.8, length(sc));      // (calm: no stars where the name is set)
    float dens = 0.35 * eve * smoothstep(0.2, 0.6, u) + 1.0 * nor * smoothstep(0.03, 0.3, u) + 0.3 * cos_ * smoothstep(0.25, 0.7, u); vec2 sp = vec2(az * 60.0, e * 62.0) * 1.15;
    for (float k = 0.0; k < 4.0; k++) { vec2 q = sp * (1.0 + k * 0.85) + k * 17.0, i = floor(q), f = fract(q) - 0.5; float h = h21(i), m = step(1.0 - (0.15 + 0.06 * k) * dens, h), r0 = length(f - 0.3 * vec2(h21(i + 3.0) - 0.5, h21(i + 7.0) - 0.5)); float b = pow(h21(i + 11.0), 9.0); c += uStar * calm * m * (0.3 + 3.2 * b) * smoothstep((0.06 + 0.06 * b) * (1.0 + k * 0.25), 0.0, r0) * mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.84, 0.9), h21(i + 5.0)); }
    // the comet: a white head, a blue tail, a rose one beside it, and the piece that has come away
    { vec2 q = vec2(az - uAz.x, e), h = uCom.xy, dd = normalize(uCom.zw); float t, L = 0.42, dl = length(q - h);
      float a = tail(q, h, dd, L, 0.0018, 0.021, 0.16, t); float st = 0.65 + 0.7 * fbm(vec2(t * 3.0, dot(q - h, vec2(-dd.y, dd.x)) / (0.003 + 0.019 * max(t, 0.0)) * 1.6)); c += uPil * vec3(0.30, 0.62, 1.30) * a * 1.15 * st * st * exp(-t * 2.2);
      float g = tail(q, h, normalize(dd + vec2(-dd.y, dd.x) * 0.10), L * 0.8, 0.0016, 0.011, 0.20, t); c += uPil * vec3(1.15, 0.42, 0.85) * g * 0.7 * exp(-t * 1.4);
      float s = tail(q, h, dd, L * 0.55, 0.0016, 0.005, 0.10, t); c += uPil * vec3(1.3, 1.5, 1.7) * s * 1.6 * exp(-t * 2.5);
      c += uPil * (vec3(2.4, 2.6, 3.0) * exp(-dl * dl / 0.000009) * 1.6 + vec3(0.45, 0.75, 1.4) * exp(-dl / 0.0065) * 1.2 + vec3(0.16, 0.26, 0.60) * exp(-dl / 0.040) * 0.40);
      for (float k = 0.0; k < 3.0; k++) { vec2 h2 = h + vec2(-0.034 - 0.020 * k, -0.006 - 0.015 * k + 0.003 * k * k); vec2 d2 = normalize(dd * vec2(1.0, 0.80) + vec2(0.0, 0.05 * k)); float z = 1.0 - 0.28 * k, f = tail(q, h2, d2, 0.085 * z, 0.0010, 0.0030, 0.05, t), l2 = length(q - h2); c += uPil * (vec3(1.9, 0.62, 0.34) * f * 1.7 * exp(-t * 1.5) + vec3(3.0, 1.7, 1.1) * exp(-l2 * l2 / (0.0000030 * z)) + vec3(1.4, 0.40, 0.22) * exp(-l2 / 0.004) * 0.7 * z); } }
    // clouds: gold ones under the last light, tall white ones in the morning, a low sea of them between
    for (int i = 0; i < 3; i++) { float k = float(i), side = smoothstep(uBand.x + 0.50, uBand.x - 0.45, w) + 0.95 * smoothstep(uBand.y - 0.20, uBand.y + 0.45, w), top = bank(az, 0.006, uCl * (k < 0.5 ? 0.092 : k < 1.5 ? 0.058 : 0.028) * (0.10 + 0.90 * side), k < 0.5 ? 5.0 : k < 1.5 ? 7.5 : 11.0, 3.0 + k * 13.0), dd = top - e; if (e < -0.02) break;
      float m = smoothstep(0.0, 0.0022, dd), rim = exp(-max(dd, 0.0) * 70.0), tx = fbm(vec2(az * 26.0 + k * 5.0, e * 60.0)), mo = smoothstep(0.0, 0.5, w);
      vec3 sh = mix(mix(vec3(0.50, 0.24, 0.52), vec3(0.86, 0.38, 0.42), k * 0.5), mix(vec3(0.34, 0.36, 0.66), vec3(0.66, 0.50, 0.70), k * 0.5), mo), li = mix(vec3(1.38, 0.86, 0.50), vec3(1.25, 0.96, 0.90), mo);
      vec3 cl = mix(sh, li, clamp(rim * 0.9 + (tx - 0.45) * 0.9 + 0.06, 0.0, 1.0)); cl = mix(cl, hor, smoothstep(0.022, -0.004, e) * 0.8); cl *= mix(1.0, 0.45, nor); c = mix(c, cl, m * 0.94 * clamp(side * 1.3 + 0.25, 0.0, 1.0)); }
    // the mountains round the lake, one behind the other
    for (float k = 0.0; k < 3.0; k++) { float h = 0.002 + (0.060 - 0.018 * k) * (0.35 * vn(vec2(az * (7.0 + k * 6.0) + k * 7.0 + 2.0, 2.0)) + 0.5 * vn(vec2(az * (15.0 + k * 9.0) + 3.0, k))) * (0.85 + 0.15 * vn(vec2(az * 130.0, k))), rng_ = smoothstep(uBand.y + 0.05, uBand.y - 0.55, w), m = smoothstep(h * rng_ + 0.0010, h * rng_ - 0.0010, e) * smoothstep(0.0, 0.35, rng_); vec3 hc = mix(mix(vec3(0.10, 0.16, 0.40), vec3(0.040, 0.075, 0.22), k * 0.5), mix(vec3(0.44, 0.24, 0.50), vec3(0.20, 0.11, 0.34), k * 0.5), eve); c = mix(c, mix(hc, hor, smoothstep(0.020, -0.004, e) * (0.62 - 0.15 * k)), m); }
    return c; }`;
const eyeDir = `varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: SK, vertexShader: eyeDir, fragmentShader: SKYF + `varying vec3 vP; void main() { gl_FragColor = vec4(skyC(normalize(vP - uEye)), 1.0); }` })); sky.renderOrder = -100; sky.frustumCulled = false; S.add(sky);

const refl = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, depthBuffer: true }); const TM = new THREE.Matrix4(), vcam = new THREE.PerspectiveCamera();
const WU = { ...SK, tR: { value: refl.texture }, uTM: { value: TM }, uJ: { value: new THREE.Vector2() } };
const water = new THREE.Mesh(new THREE.CircleGeometry(8000, 160).rotateX(-Math.PI / 2).translate(V.eye[0], 0, V.eye[2]), new THREE.ShaderMaterial({ uniforms: WU, vertexShader: `uniform mat4 uTM; varying vec4 vS; varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vS = uTM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: SKYF + `uniform sampler2D tR; uniform vec2 uJ; varying vec4 vS; varying vec3 vP;
    float wv(vec2 p) { return fbm(p * vec2(0.55, 0.55)) * 0.6 + 0.4 * fbm(p * 1.9 + 7.0); }
    void main() { vec3 v = normalize(vP - cameraPosition); float dist = length(vP - cameraPosition), k = 1.0 / (1.0 + dist * 0.012);
      vec2 p = vP.xz; float e = 0.12, h = wv(p); vec2 n = vec2(wv(p + vec2(e, 0.0)) - h, wv(p + vec2(0.0, e)) - h) / e * 0.055 * k + uJ * 0.010;
      vec2 fw = normalize(v.xz), sd = vec2(-fw.y, fw.x); vec2 o = vec2(dot(n, sd), dot(n, fw));
      vec2 uv = vS.xy / vS.w + vec2(o.x * 0.30, o.y * 0.85) * (0.35 + 0.65 * k);
      vec3 c = texture2D(tR, clamp(uv, 0.001, 0.999)).rgb; float f = 0.02 + 0.98 * pow(1.0 - max(-v.y, 0.0), 5.0), F = mix(0.36, 1.0, smoothstep(0.0, 0.5, f));
      float w = (atan(v.z, v.x) - uAz.x) / uAz.y, dv = smoothstep(uBand.x + 0.5, uBand.x - 0.45, w), nt = smoothstep(uBand.y - 0.4, uBand.y + 0.4, w); vec3 deep = mix(mix(vec3(0.02, 0.095, 0.21), vec3(0.030, 0.028, 0.14), nt), vec3(0.075, 0.08, 0.34), dv), farC = mix(mix(vec3(0.03, 0.16, 0.24), vec3(0.06, 0.04, 0.18), nt), vec3(0.42, 0.22, 0.48), dv); deep = mix(deep, farC, smoothstep(50.0, 260.0, dist));
      c = mix(deep, c, F); c = mix(c, skyC(vec3(v.x, 0.004, v.z)), smoothstep(200.0, 800.0, dist) * 0.7);
      gl_FragColor = vec4(c, 1.0); }` })); water.position.y = SEA; S.add(water);

// ------------------------------------------------------------ light
const MID = new THREE.Vector3(V.mid[0], 0, V.mid[1]);
const mk = (size, soft) => { const L = new THREE.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.set(SM, SM); Object.assign(L.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 260 }); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.05; L.shadow.radius = soft; L.target.position.copy(MID); S.add(L, L.target); return L; };
const sun = mk(V.reach, 1), dome = mk(V.reach, 1), hemi = new THREE.HemisphereLight(0xb9a8e8, 0xd08c84, V.hemi ?? 0.35); S.add(hemi);
const hal = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
const sunDir = new THREE.Vector3(...V.sun).normalize(), up = new THREE.Vector3(0, 1, 0), sx = new THREE.Vector3().crossVectors(up, sunDir).normalize(), sy = new THREE.Vector3().crossVectors(sunDir, sx);
const cZen = C(V.zen || 0x8f8cf0), cHor = C(V.hor || 0xffa6a0), cBack = C(V.back || 0xa89cf0), pdir = new THREE.Vector3(V.pillar[0] - MID.x, 0, V.pillar[2] - MID.z).normalize();
function light(i, n) {
  const a = hal(i + 1, 2) * 6.2832, q = Math.sqrt(hal(i + 1, 3)) * (V.sunSize ?? 0.05), d = sunDir.clone().addScaledVector(sx, Math.cos(a) * q).addScaledVector(sy, Math.sin(a) * q).normalize();
  sun.position.copy(MID).addScaledVector(d, 130); sun.color.set(V.sunC); sun.intensity = V.sunI;
  const y = 0.04 + 0.96 * hal(i + 1, 5), az = 6.2832 * hal(i + 1, 7), c = Math.sqrt(1 - y * y), D = new THREE.Vector3(Math.cos(az) * c, y, Math.sin(az) * c); dome.position.copy(MID).addScaledVector(D, 130);
  const t = D.x * pdir.x + D.z * pdir.z; dome.color.copy(cBack).lerp(cHor, clamp(t * 0.5 + 0.5, 0, 1)).lerp(cZen, Math.pow(y, 0.8)); dome.intensity = V.skyI;
}

// ------------------------------------------------------------ the averaging
const FS = (frag, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv;' + frag });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); R.setRenderTarget(null); };
const one = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType }), acc = [0, 1].map(() => new THREE.WebGLRenderTarget(PW, PH, { type: THREE.FloatType, depthBuffer: false }));
const mAdd = FS('uniform sampler2D a, b; void main() { gl_FragColor = vec4(texture2D(a, vUv).rgb + min(texture2D(b, vUv).rgb, vec3(12.0)), 1.0); }', { a: { value: null }, b: { value: one.texture } });
const eye0 = new THREE.Vector3(...V.eye), look0 = new THREE.Vector3(...V.look); let cur = 0, N = 0;
function setCam(i) {
  const a = hal(i + 1, 11) * 6.2832, q = Math.sqrt(hal(i + 1, 13)) * (V.lens ?? 0.06); cam.position.copy(eye0); cam.up.set(0, 1, 0); cam.lookAt(look0); cam.updateMatrixWorld();
  const f = look0.clone().sub(eye0).normalize(), fp = eye0.clone().addScaledVector(f, V.focus), X = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  if (i >= 0) cam.position.addScaledVector(X, Math.cos(a) * q).addScaledVector(Y, Math.sin(a) * q); cam.lookAt(fp);
  cam.setViewOffset(PW, PH, i < 0 ? 0 : hal(i + 1, 2) - 0.5, i < 0 ? 0 : hal(i + 1, 3) - 0.5, PW, PH); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
}
for (const [x, y, z, c, i, d] of V.lamps || []) { const L = new THREE.PointLight(c, i, d, 1.6); L.position.set(x, y, z); S.add(L); }
const lits = []; S.traverse(o => { if (o.isSprite) lits.push(o); });
window.__sample = (i, n) => {
  light(i, n); setCam(i); SK.uEye.value.copy(cam.position); sky.position.copy(cam.position);
  // what the water shows: the same scene from under it (the planar mirror)
  const p = cam.position, f = new THREE.Vector3(); cam.getWorldDirection(f); vcam.position.set(p.x, 2 * SEA - p.y, p.z); vcam.up.set(0, -1, 0).applyQuaternion(new THREE.Quaternion()); const t = p.clone().add(f); vcam.lookAt(t.x, 2 * SEA - t.y, t.z);
  vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
  TM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  WU.uJ.value.set(hal(i + 1, 17) - 0.5, hal(i + 1, 19) - 0.5);
  const e0 = SK.uEye.value.clone(); SK.uStar.value = 0; SK.uEye.value.copy(vcam.position); sky.position.copy(vcam.position); water.visible = false; R.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -SEA)];
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; R.setRenderTarget(refl); R.render(S, vcam); R.clippingPlanes = [];
  SK.uEye.value.copy(e0); SK.uStar.value = 1; sky.position.copy(cam.position); water.visible = true; R.setRenderTarget(one); R.render(S, cam);
  mAdd.uniforms.a.value = acc[cur].texture; pass(mAdd, acc[1 - cur]); cur = 1 - cur; N++;
};
// ------------------------------------------------------------ developing it: glow, tone, colour
const B = (d) => new THREE.WebGLRenderTarget(Math.ceil(PW / d), Math.ceil(PH / d), { type: THREE.HalfFloatType, depthBuffer: false }), BL = [4, 8, 16, 32].map(d => [B(d), B(d)]);
const mDown = FS('uniform sampler2D a; uniform float s, th; uniform vec2 px; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += texture2D(a, vUv + (vec2(float(i), float(j)) - 1.5) * px).rgb; c *= s / 16.0; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + 0.7, l), 1.0); }', { a: { value: null }, s: { value: 1 }, th: { value: 0.95 }, px: { value: new THREE.Vector2() } });
const mBlur = FS('uniform sampler2D a; uniform vec2 d; void main() { vec3 c = vec3(0.0); float w = 0.0; for (float i = -10.0; i <= 10.0; i++) { float g = exp(-i * i / 40.0); c += g * texture2D(a, vUv + d * i).rgb; w += g; } gl_FragColor = vec4(c / w, 1.0); }', { a: { value: null }, d: { value: new THREE.Vector2() } });
const mEnd = FS(`uniform sampler2D a, b0, b1, b2, b3; uniform float s, ex, bl, sat, vig; uniform vec2 res;
  vec3 tone(vec3 x) { vec3 y = x * (1.0 + x / 7.0) / (1.0 + x * 0.55); return y * 1.30; }
  void main() { vec3 c = texture2D(a, vUv).rgb * s; c += bl * (texture2D(b0, vUv).rgb * 0.45 + texture2D(b1, vUv).rgb * 0.35 + texture2D(b2, vUv).rgb * 0.30 + texture2D(b3, vUv).rgb * 0.30);
    c = tone(c * ex); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, sat), 0.0);
    vec3 lo = vec3(0.012, 0.006, 0.035); c = c + lo * (1.0 - smoothstep(0.0, 0.35, l));
    vec2 q = (vUv - 0.5) * vec2(1.0, 1.0); c *= 1.0 - vig * smoothstep(0.25, 0.85, length(q));
    c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(c + n / 255.0, 1.0); }`, { a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, s: { value: 1 }, ex: { value: V.ex ?? 1 }, bl: { value: V.bloom ?? 0.35 }, sat: { value: V.sat ?? 1.1 }, vig: { value: V.vig ?? 0.18 }, res: { value: new THREE.Vector2(PW, PH) } });
window.__develop = (o = {}) => {
  for (const k in o) if (k !== "type") mEnd.uniforms[k].value = o[k];
  let src = acc[cur].texture, s = 1 / N, w = PW, h = PH;
  BL.forEach(([x, y], i) => { mDown.uniforms.a.value = src; mDown.uniforms.s.value = s; mDown.uniforms.th.value = i ? -1 : 0.95; mDown.uniforms.px.value.set(1 / w, 1 / h); pass(mDown, x);
    mBlur.uniforms.a.value = x.texture; mBlur.uniforms.d.value.set(1 / x.width, 0); pass(mBlur, y); mBlur.uniforms.a.value = y.texture; mBlur.uniforms.d.value.set(0, 1 / x.height); pass(mBlur, x); src = x.texture; s = 1; w = x.width; h = x.height; mEnd.uniforms['b' + i].value = x.texture; });
  mEnd.uniforms.a.value = acc[cur].texture; mEnd.uniforms.s.value = 1 / N; pass(mEnd, null); return R.domElement.toDataURL(o.type || 'image/png', 0.95);
};
window.__reset = () => { for (const t of acc) { R.setRenderTarget(t); R.setClearColor(0, 1); R.clear(); } R.setRenderTarget(null); N = 0; };
window.__info = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles });
window.__set = { S, V, sun, dome, hemi, cam, eye0, look0, sunDir, THREE };
R.info.autoReset = true; window.__reset(); window.__ready = true;
window.__wait = () => { const q = new Float32Array(4); R.readRenderTargetPixels(acc[cur], 0, 0, 1, 1, q); };
