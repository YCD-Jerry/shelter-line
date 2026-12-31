// The sky of the key picture: two hours of the game's own sky (engine/skies.js), each drawn once as a picture laid flat (radians round us, radians up):
// the last gold light on the left, the night of the comet on the right. The comet here is drawn anew after the film's: a small bright head, and bands of light
// that open like a fan (white, cyan, aqua, violet, blue), one thin straight ray over it, short dashes, and the piece that has come away, red, with its sparks.
import * as THREE from 'three';
import { SKY, SKY_GLSL, skyUniforms, film } from 'engine/skies.js';

const COMET = `void skComet(vec3 d, float sharp, inout vec3 c, inout vec3 coL, inout float open) {
  float ca = skCs.x, sa = skCs.y, ce = skCs.z, se = skCs.w, h = dot(d, vec3(ca * ce, se, sa * ce)); if (h < 0.08) return;
  float sz = length(skCd); vec2 q = vec2(d.z * ca - d.x * sa, d.y * ce - (d.x * ca + d.z * sa) * se) / (h * sz), u = normalize(skCd), n = vec2(-u.y, u.x); float px = 0.0006 / sz, s = dot(q, u), w = dot(q, n), sp = max(s, 0.0), L = skCo.w, I = skCo.x; vec3 a = vec3(0.0);
  float e = w + 0.035 * sp * sp, W = 0.0045 + 0.25 * sp * (0.62 + 0.42 * sp), v = e / W, on = smoothstep(-0.002, 0.004, s), far = clamp(s / L, 0.0, 1.0), end = 1.0 - smoothstep(0.45, 1.0, far), near = exp(-sp * 2.2);
  // threads that run the whole length, as in brushed silk; and knots of light along them
  float f1 = texture2D(skN, vec2(v * 0.55 + 0.13, s * 0.10)).b, f2 = texture2D(skN, vec2(v * 1.7 + 0.4, s * 0.16 + 0.3)).b, f3 = texture2D(skN, vec2(v * 0.22, s * 0.30 + 0.7)).a, th = 0.45 + 1.1 * smoothstep(0.30, 0.72, f1 * 0.6 + f2 * 0.4), kn = 0.65 + 0.7 * f3;
  #define BANDC(at, wd) exp(-(v - (at)) * (v - (at)) / ((wd) * (wd)))
  float open_ = smoothstep(0.02, 0.22, s);
  a += vec3(0.02, 0.13, 0.78) * smoothstep(-0.95, -0.35, v) * smoothstep(0.62, 0.12, v) * th * 0.95;                                  // the blue it all lies in
  a += vec3(0.02, 0.10, 0.60) * exp(-abs(v - 0.1) * 2.6) * 0.40;                                                                       // and its glow
  a += vec3(0.62, 1.10, 1.45) * BANDC(0.10, 0.085) * (0.75 + 2.6 * near) * (0.75 + 0.5 * f2);                                            // the white one
  a += vec3(0.95, 1.20, 1.40) * BANDC(0.13, 0.03) * (0.8 + 2.6 * near);
  a += vec3(0.04, 0.42, 1.30) * BANDC(0.27, 0.10) * th * 0.95 + vec3(0.03, 0.62, 1.20) * BANDC(-0.08, 0.10) * th * 1.15;
  a += vec3(0.05, 0.95, 0.98) * BANDC(-0.24 - 0.03 * sin(s * 5.0), 0.055) * kn * open_ * 1.15;                                         // aqua
  a += vec3(0.50, 0.07, 0.86) * BANDC(-0.42 - 0.04 * sin(s * 4.0 + 1.0), 0.10) * th * kn * open_ * 1.25;                               // violet
  a += vec3(0.02, 0.36, 0.95) * BANDC(-0.62, 0.06) * th * open_ * 0.6 + vec3(0.32, 0.06, 0.70) * BANDC(-0.78, 0.08) * th * open_ * smoothstep(0.2, 0.6, s) * 0.7;
  if (sharp > 0.5) { vec2 g = vec2(q.x * u.x + q.y * u.y, w) * vec2(95.0, 150.0), i = floor(g), f = fract(g) - 0.5; float k = skHash(i + 5.0), r = length(f - (vec2(skHash(i + 1.7), skHash(i + 9.2)) - 0.5) * 0.6); a += mix(vec3(0.5, 0.9, 1.5), vec3(1.2, 0.7, 1.3), step(0.6, fract(k * 31.0))) * step(0.86, k) * smoothstep(0.17, 0.03, r) * smoothstep(-1.1, -0.2, v) * smoothstep(0.7, 0.2, v) * smoothstep(0.10, 0.4, s) * 1.3; }
  a *= on * end;
  // the thin straight ray over it
  { float A = 0.235; vec2 u2 = vec2(cos(A) * u.x - sin(A) * u.y, sin(A) * u.x + cos(A) * u.y); float x = dot(q, u2), y = abs(dot(q, vec2(-u2.y, u2.x))); a += vec3(0.05, 0.26, 1.35) * step(0.0, x) * (exp(-y / max(px * 1.2, 0.0014 + 0.002 * x)) * 1.5 + exp(-y / 0.010) * 0.16) * pow(1.0 - clamp(x / 0.62, 0.0, 1.0), 1.1); }
  // short dashes beside the tail, that keep its direction
  if (sharp > 0.5) for (int i = 0; i < 13; i++) { float k = float(i), h1 = skHash(vec2(k, 3.0)), h2 = skHash(vec2(k, 8.0)), up = k < 8.0 ? 1.0 : -1.0, x0 = 0.12 + 0.60 * h1, y0 = up > 0.0 ? 0.045 + x0 * (0.16 + 0.12 * h2) : -0.030 - x0 * (0.30 + 0.10 * h2), l = 0.05 + 0.09 * h2, an = up * (0.10 + 0.05 * h2); vec2 o = vec2(s - x0, w - y0), t = vec2(cos(an), sin(an)); float x = dot(o, t), y = abs(o.y * t.x - o.x * t.y); a += vec3(0.10, 0.42, 1.25) * smoothstep(0.0, 0.02, x) * smoothstep(l, l * 0.6, x) * exp(-y / max(px, 0.0012)) * 0.9; }
  // the head: small, hard, bright
  { float r = length(q); a += vec3(0.75, 1.25, 1.6) * (exp(-r * r / 0.000016) * 3.2 + exp(-r / 0.0075) * 1.1) + vec3(0.03, 0.24, 0.95) * exp(-r / 0.035) * 0.55; }
  coL = vec3(0.08, 0.40, 0.80) * I * exp(-abs(v) * 1.1) * smoothstep(-0.2, 0.15, s) * end * 0.9; open = 0.25 * I * on * exp(-abs(v) * 2.0) * end;
  // the piece that has come away: red sparks, and the thin line it drew, which leaves the tail and bends down to it
  { vec2 P = vec2(0.055, -0.215), o = vec2(s, w) - P; float r = length(o), t = clamp(o.x / 0.34, 0.0, 1.0), yc = 0.62 * o.x * (1.0 - 0.36 * t), sl = 0.62 * (1.0 - 0.72 * t), y = abs(o.y - yc) / sqrt(1.0 + sl * sl);
    a += step(0.0, o.x) * smoothstep(1.0, 0.7, t) * mix(vec3(1.5, 0.42, 0.40), vec3(0.10, 0.40, 1.25), smoothstep(0.0, 0.25, t)) * exp(-y / max(px, 0.0013)) * 1.25;
    a += vec3(2.6, 0.55, 0.38) * exp(-r * r / 0.00005) * 2.4 + vec3(1.2, 0.16, 0.14) * exp(-r / 0.014) * 0.9;
    if (sharp > 0.5) for (int i = 0; i < 46; i++) { float k = float(i), h1 = skHash(vec2(k, 21.0)), h2 = skHash(vec2(k, 37.0)), h3 = skHash(vec2(k, 51.0)), m = pow(h1, 0.7); vec2 p = mix(P, vec2(0.01, -0.03), m) + (vec2(h2, h3) - 0.5) * (0.035 + 0.07 * sin(m * 3.1)); float z = 0.0011 + 0.0016 * h3 * (1.0 - m); a += mix(vec3(2.6, 0.55, 0.40), vec3(0.45, 0.60, 1.5), smoothstep(0.35, 0.9, m)) * exp(-length(vec2(s, w) - p) / max(z, px)) * (0.4 + 0.9 * h2); } }
  c += a * I;
}
`;
const GLSL = SKY_GLSL.replace(/void skComet\([\s\S]*?(?=\/\/ Stars as they are)/, COMET);
if (!GLSL.includes('BANDC')) console.warn('left out: the comet');

export const setSky = (f, az, comet) => { // the game's sky at one hour; az: where its sun stands
  const q = film(f), c = Math.sqrt(Math.max(0, 1 - q.sunE * q.sunE)); for (const k of ['zen', 'mid', 'hor', 'lit', 'sh', 'sunC', 'far', 'foot', 'fleeceC']) SKY[k].value.copy(q[k]);
  SKY.sunV.value.set(Math.cos(az) * c, q.sunE, Math.sin(az) * c); SKY.amt.value.set(q.cum, q.high, q.star, q.disc); SKY.sq.value = q.squeeze; SKY.behind.value = q.behind; SKY.ho.value = q.heapAt; SKY.hw.value = q.heapWide; SKY.deck.value = q.deck; SKY.oo.value = q.overAt; SKY.column.value = q.column; SKY.beams.value = q.beams; SKY.t.value = 0; SKY.wind.value = 0;
  if (comet) { SKY.comet.value.set(comet.k ?? 1, 0, 0, comet.L ?? 1.7); SKY.cHead.value.set(comet.az, comet.el); SKY.cDir.value.set(...comet.dir); } else SKY.comet.value.set(0, 0, 0, 1);
};
// one hour, laid flat: R the renderer, wide (radians to either side of az0), high (radians up)
export function skyPicture(R, w, h, az0, wide, high, f, sunAz, comet) {
  setSky(f, sunAz, comet); const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...skyUniforms(), A: { value: new THREE.Vector3(az0, wide, high) } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: '#define SK_DOME\nvarying vec2 vUv; uniform vec3 A;' + GLSL + 'void main() { float a = A.x + (vUv.x * 2.0 - 1.0) * A.y, e = max(vUv.y * A.z, 0.0005); gl_FragColor = vec4(skyCol(vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)), 1.0), 1.0); }' });
  const S = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; S.add(q); R.setRenderTarget(t); R.render(S, c); R.setRenderTarget(null); return t.texture;
}
