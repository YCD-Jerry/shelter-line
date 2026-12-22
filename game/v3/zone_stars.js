// The flight (beats 456.5 to the end): an original ending. No ground to be seen: the line soars through open space
// on a plane only it knows. Stars at every depth, above and below, so the dark has distance and the flying is felt;
// near dust going by fast; veils of nebula far beneath, sliding slowly; a burst of sparks at each tap. Far ahead, from
// the first moment, a pyramid of light hangs in space, a second one inverted under it; it grows as the line comes,
// its door opens in light, and the line goes in and comes to rest in its heart.
// (2026-12-22) What the mirror left behind drifts here too: its rings of stone, whole now, and the line flies through
// two great ones; islets torn loose with a cherry still in flower; a galaxy turning far under. The pyramid is built of
// floating courses of lit crystal round a hollow heart; as the line comes in they lift and draw apart.
// world.js calls: flightBuild(ctx) inside finaleSet, flightUpdate(F, ...) every frame, flightTap(F, x, y, z).
import * as THREE from 'three';
import { arch, floatIslet } from './zone_isle.js';

const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const cl01 = (x) => Math.min(1, Math.max(0, x));
function starPoints(pos, seed, px) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uPx: px, uK: { value: 1 } },
    vertexShader: `attribute vec3 aS; uniform float uT, uPx; varying float vA; varying vec3 vC;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float px = min(uPx * aS.x / max(-mv.z, 0.1), uPx * 0.02); gl_PointSize = max(px, 3.0);   // (never a great white disc when one drifts past the camera)
        vA = (0.55 + 0.45 * sin(uT * (0.8 + aS.y * 2.0) + aS.y * 60.0)) * min(1.0, px * px / 9.0 + 0.16);     // (never under three pixels: a point of one or two is a square; a far star is dimmer instead)
        vC = aS.z < 0.25 ? vec3(1.0, 0.86, 0.72) : aS.z < 0.5 ? vec3(0.78, 0.84, 1.0) : aS.z < 0.72 ? vec3(1.0, 0.78, 0.92) : vec3(1.0); }`,
    fragmentShader: `uniform float uK; varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = (exp(-d * d * 6.0) + 0.3 * exp(-d * 3.0)) * (1.0 - smoothstep(0.65, 1.0, d)); if (a < 0.004) discard; gl_FragColor = vec4(max(vC * a * vA * uK, 0.0), 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.onBeforeRender = (rn) => { const t = rn.getRenderTarget(); px.value = t ? t.height : rn.domElement.height; }; return p;
}
function nebula(size, seedv, cols, gain) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(cols[0]) }, uB: { value: new THREE.Color(cols[1]) }, uC: { value: new THREE.Color(cols[2]) }, uG: { value: gain }, uSeed: { value: seedv } },
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uA, uB, uC; uniform float uT, uG, uSeed; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n1(p); p = p * 2.07 + 11.3; a *= 0.5; } return s; }
      void main() { vec2 p = vW.xz * 0.012 + uSeed; vec2 q = p + 0.9 * vec2(fb(p * 0.7 + uT * 0.004), fb(p * 0.7 + 5.0 - uT * 0.003));
        float d = fb(q), e = fb(q * 2.3 + 3.0), rg = 1.0 - abs(2.0 * fb(q * 1.6 - 4.0) - 1.0), lane = smoothstep(0.35, 0.62, fb(q * 3.1 + 21.0));      // threads of brighter gas, lanes of dust
        float cloud = smoothstep(0.42, 0.82, d) * (0.35 + 0.6 * e + 0.9 * pow(clamp(rg, 0.0, 1.0), 6.0)) * (0.35 + 0.65 * lane);
        vec3 col = mix(mix(uA, uB, smoothstep(0.3, 0.7, fb(p * 0.5 + 9.0))), uC, smoothstep(0.6, 0.9, d) * 0.7);
        float far = 1.0 - smoothstep(180.0, 420.0, length(vW - cameraPosition));
        gl_FragColor = vec4(col * cloud * uG * far, 1.0); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m); o.frustumCulled = false; o.renderOrder = -5; return o;
}
// ------------------------------------------------------------------ crystal
// a course of lit crystal: glass that darkens where it is thick, its edges holding light, a pattern cut into its outer
// faces, and the glow of the heart on every face that looks inward. aU: across the face and up it (0-1); aW: the face's
// width and height in metres; aIn: 1 on what looks at the heart
const crystalMat = (o = {}) => new THREE.ShaderMaterial({ transparent: true, fog: false, side: THREE.FrontSide, uniforms: { uT: { value: 0 }, uIn: { value: 1 }, uArr: { value: 0 }, uA: { value: 1 }, uSeed: { value: o.seed || 0 }, uC0: { value: new THREE.Color(o.c0 ?? 0x5a2440) }, uC1: { value: new THREE.Color(o.c1 ?? 0xff9c5a) }, uC2: { value: new THREE.Color(o.c2 ?? 0xffe2ae) }, uCut: { value: o.cut ?? 1 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uHd: { value: new THREE.Vector3(0, 0, 1) } },
  vertexShader: `attribute vec2 aU, aW; attribute float aIn; varying vec2 vU, vS; varying float vI, vY; varying vec3 vN, vW; void main() { vU = aU; vS = aW; vI = aIn; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vY = position.y; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT, uIn, uArr, uA, uSeed, uCut; uniform vec3 uC0, uC1, uC2, uHd; uniform vec4 uHole; varying vec2 vU, vS; varying float vI, vY; varying vec3 vN, vW;
    float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      if (uHole.w > 0.0) { vec3 q = vW - uHole.xyz; float al = dot(q, uHd); if (al < 0.0 && length(q - uHd * al) < uHole.w) discard; }      // the door
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float nv = clamp(abs(dot(N, V)), 0.0, 1.0), fr = pow(1.0 - nv, 2.5);
      vec2 e2 = min(vU, 1.0 - vU) * vS; float e = max(min(e2.x, e2.y), 0.0), px = max(fwidth(e), 0.0005);
      float rim = exp(-e * 9.0) * 0.45 + (1.0 - smoothstep(0.02, 0.02 + px * 1.5 + 0.02, e));                               // the edge: a bright line and the light it throws into the glass
      vec2 g = vU * vS; float n = max(floor(vS.x / (vS.y * 0.62) + 0.5), 1.0), cw = vS.x / n, gx = vU.x * n, id = floor(gx), pw = max(fwidth(g.x), 0.0008) * 1.4; vec2 c = vec2((fract(gx) - 0.5) * cw, g.y - vS.y * 0.5);      // its outer face: a row of lozenges between fluted pilasters, a fine line above and below
      float loz = abs(c.x) * 1.35 + abs(c.y) - vS.y * 0.235, ln = min(abs(loz) - 0.006, abs(abs(c.y) - vS.y * 0.36) - 0.006); ln = min(ln, max(abs(abs(abs(c.x) - cw * 0.5) - 0.05) - 0.005, abs(c.y) - vS.y * 0.3));
      float cut = (1.0 - smoothstep(0.0, pw, ln)) * uCut * step(vI, 0.5) * clamp(0.05 / pw, 0.15, 1.0), gem = (1.0 - smoothstep(-vS.y * 0.07 - pw, -vS.y * 0.07 + pw, loz + vS.y * 0.02)) * uCut * step(vI, 0.5);
      float run = 0.3 + 0.7 * pow(clamp(0.5 + 0.5 * sin((id + 0.5) * cw * 0.5 - uT * 1.5 + uSeed * 1.9), 0.0, 1.0), 5.0);                                             // light goes round it, stone by stone
      vec3 L = normalize(vec3(-0.45, 0.7, -0.55)); float lit = 0.5 + 0.5 * clamp(dot(N, L), -1.0, 1.0), deep = pow(clamp(vU.y, 0.0, 1.0), 2.2);
      vec3 body = mix(uC0, uC1, clamp(0.05 + 0.3 * deep * lit + 0.5 * fr + 0.12 * uArr + (1.0 - uCut) * (0.2 + 0.45 * lit * lit), 0.0, 1.0)) * (0.45 + 0.85 * lit);
      vec3 col = body + uC2 * (rim * (0.42 + 0.3 * uArr) + cut * 0.26) + mix(uC1, uC2, 0.4) * gem * run * (0.75 + 0.5 * uArr) + uC1 * fr * 0.3;
      vec3 inn = mix(uC1 * 0.75 + uC2 * 0.12, uC0 * 0.8, 0.55 * vU.y) * (0.55 + 0.5 * lit) + uC2 * rim * 0.4; col = mix(col, inn, vI);
      gl_FragColor = vec4(clamp(col, 0.0, 3.0) * uIn, clamp((0.86 + 0.14 * fr) * uA, 0.0, 1.0) * smoothstep(0.0, 0.5, uIn)); }` });
// faces one by one, each with its own size, so that the shader can find the edges
class Facets { constructor() { this.p = []; this.n = []; this.u = []; this.w = []; this.k = []; this.i = []; }
  quad(a, b, c, d, inn = 0) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C2 = new THREE.Vector3(...c), D = new THREE.Vector3(...d), n = B.clone().sub(A).cross(D.clone().sub(A)); if (n.lengthSq() < 1e-9) n.copy(C2.clone().sub(B).cross(D.clone().sub(B))); n.normalize(); const at = this.p.length / 3, W = Math.max(A.distanceTo(B), D.distanceTo(C2)), H = A.clone().add(B).distanceTo(C2.clone().add(D)) / 2;
    for (const [q, u, v] of [[A, 0, 0], [B, 1, 0], [C2, 1, 1], [D, 0, 1]]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.w.push(W, H); this.k.push(inn); } this.i.push(at, at + 1, at + 2, at, at + 2, at + 3); return this; }
  geo() { const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', this.p, 3); F('normal', this.n, 3); F('aU', this.u, 2); F('aW', this.w, 2); F('aIn', this.k, 1); g.setIndex(this.i); return g; } }
const ringOf = (h, y) => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]];
// a square course: half-widths at its foot and head, hollow by t
function course(h0, h1, y0, y1, t) { const f = new Facets(), A = ringOf(h0, y0), B = ringOf(h1, y1), a = ringOf(Math.max(h0 - t, 0.02), y0), b = ringOf(Math.max(h1 - t, 0.02), y1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad(A[i], A[j], B[j], B[i]); f.quad(B[i], B[j], b[j], b[i]); f.quad(a[j], a[i], b[i], b[j], 1); f.quad(a[i], a[j], A[j], A[i]); } return f.geo(); }
// the pyramid: nine courses that stand clear of one another round a hollow heart, a capstone afloat over them; five
// more hanging under it, tip down
function pyramid(B, H, H2) {
  const g = new THREE.Group(), T = [], N = 9, M2 = 5, add = (geo, y, k, seed, o) => { const m = crystalMat({ seed, ...o }), q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.position.y = y; g.add(q); T.push({ q, m, y, k }); };
  const at = (y) => B * (1 - y / H), hs = []; { let y = 0; for (let i = 0; i < N; i++) { const h = H * 0.86 * (0.155 - 0.0112 * i) / 0.95; hs.push([y, y + h * 0.9]); y += h; } }
  hs.forEach(([y0, y1], i) => add(course(at(y0) + (i % 2 ? 0 : 0.16), at(y1) + (i % 2 ? 0 : 0.16), 0, y1 - y0, Math.max(0.5, 1.3 - i * 0.09)), y0, i + 1, i));
  { const y0 = hs[N - 1][1] + H * 0.035, h = at(y0), f = new Facets(), A = ringOf(h, 0), t = [0, H - y0, 0]; for (let i = 0; i < 4; i++) { f.quad(A[i], A[(i + 1) % 4], t, t); } f.quad(A[3], A[2], A[1], A[0]); add(f.geo(), y0, N + 1.6, 77, { c0: 0xff9a5a, c1: 0xffd49a, c2: 0xffffff, cut: 0 }); }
  for (let i = 0; i < M2; i++) { const y0 = H2 * (0.05 + i * 0.17), y1 = y0 + H2 * 0.145, w = (y) => (B - 0.9) * (1 - y / H2); add(course(w(y1), w(y0), 0, y1 - y0, 1.0), -y1, -(i + 1), 20 + i, { c0: 0x241250, c1: 0xc86a9a, c2: 0xffc8b0 }); }
  { const f = new Facets(), h = (B - 0.9) * (1 - 0.93), A = ringOf(h, 0), t = [0, -H2 * 0.16, 0]; for (let i = 0; i < 4; i++) f.quad(A[(i + 1) % 4], A[i], t, t); f.quad(...A); add(f.geo(), -H2 * 0.94, -6.4, 88, { c0: 0xc05a90, c1: 0xffa8a8, c2: 0xffffff, cut: 0 }); }
  return { g, T };
}
// a crystal: a prism with a point at each end, six- or eight-sided, no two faces the same width
function shardGeo(seed) { let a0 = seed * 7919 + 11; const r = () => (a0 = (a0 * 16807) % 2147483647) / 2147483647, n = r() < 0.6 ? 6 : 5, f = new Facets(), an = []; let s = 0; for (let i = 0; i < n; i++) { an.push(s); s += 0.7 + r() * 0.6; } const P = an.map(a => a / s * 6.283), h0 = -0.45 - r() * 0.25, h1 = 0.5 + r() * 0.35, tp = [(r() - 0.5) * 0.12, h1 + 0.5 + r() * 0.3, (r() - 0.5) * 0.12], bt = [(r() - 0.5) * 0.1, h0 - 0.4 - r() * 0.2, (r() - 0.5) * 0.1], y1 = P.map(() => h1 + (r() - 0.5) * 0.22), y0 = P.map(() => h0 + (r() - 0.5) * 0.2), R = 0.34;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = (k, y, q = 1) => [Math.cos(-P[k]) * R * q, y[k], Math.sin(-P[k]) * R * q]; f.quad(c(i, y0), c(j, y0), c(j, y1, 0.9), c(i, y1, 0.9)); f.quad(c(i, y1, 0.9), c(j, y1, 0.9), tp, tp); f.quad(c(j, y0), c(i, y0), bt, bt); } return f.geo(); }
// a galaxy seen from above and a little aside: a warm heart, two great arms and their spurs, dust along their inner edge
function galaxy(R) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uG: { value: 0 } },
    vertexShader: `varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT, uG; varying vec2 vP;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n1(p); p = p * 2.1 + 5.3; a *= 0.5; } return s; }
      void main() { float r = length(vP); if (r > 1.0) discard; float lr = log(max(r, 0.02)), th = atan(vP.y, vP.x) + uT * 0.02; vec2 w = vec2(cos(th - lr * 2.6), sin(th - lr * 2.6));           // unwound along the arms, so that the noise runs with them
        float tw = fb(w * 2.2 + r * 5.0) - 0.5, arm = 0.5 + 0.5 * cos(2.0 * (th - lr * 2.6) + tw * 2.4), a2 = 0.5 + 0.5 * cos(5.0 * (th - lr * 2.1) + tw * 5.0);
        float disc = exp(-r * 3.1) * (1.0 - smoothstep(0.72, 1.0, r)), arms = pow(clamp(arm, 0.0, 1.0), 2.6) * (0.55 + 0.9 * fb(w * 5.0 + r * 13.0)) + 0.18 * a2;
        float dust = smoothstep(0.45, 0.75, fb(w * 7.0 + r * 9.0 + 3.0)) * smoothstep(0.35, 0.8, arm), core = exp(-r * r * 70.0) * 1.1 + exp(-r * 9.0) * 0.55;
        vec3 col = mix(vec3(1.0, 0.56, 0.42), vec3(0.34, 0.42, 1.0), smoothstep(0.1, 0.5, r)) * disc * arms * 2.3 * (1.0 - 0.6 * dust) + vec3(1.0, 0.3, 0.55) * pow(clamp(fb(w * 9.0 + r * 21.0), 0.0, 1.0), 5.0) * arm * disc * 6.0;
        vec2 g = vP * 130.0, gi = floor(g); float st = step(0.93, h1(gi)) * exp(-dot(fract(g) - 0.5, fract(g) - 0.5) * 26.0) * (0.25 + arms) * exp(-r * 1.6);
        col += vec3(1.0, 0.76, 0.5) * core + vec3(0.9, 0.93, 1.0) * st * 1.3; gl_FragColor = vec4(clamp(col, 0.0, 2.0) * uG, 1.0); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2), m); o.frustumCulled = false; o.renderOrder = -4; return o;
}
let GT = null;
const glowTex = () => { if (GT) return GT; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return GT = new THREE.CanvasTexture(cv); };
const glowSprite = (col, size, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; };

// ctx: { world, r, Y, add, mids, F, STARS, low }
// The signature (Jerry 2026-12-21 13:15; written out by hand 2026-12-22): as the line nears the pyramid, stars come in
// from all over the sky and settle along the author's handle, and as they settle the strokes between them light up, from
// the @ to the last y and back along the flourish under it, as if a pen of light wrote it. It holds for six beats, then
// goes to stars again that stream into the pyramid's heart ahead of the line. It hangs at a fixed place in the picture,
// clear of the line and of the pyramid, and the sky just behind it is darkened so that nothing competes with it.
// Each letter: its strokes as paths (y down, baseline 0, x-height 62) and where the next begins.
const GLYPH = {
  '@': [112, 'M 67 -44 C 60 -56 42 -54 35 -40 C 28 -24 35 -8 48 -9 C 60 -10 66 -26 69 -50 C 64 -24 66 -9 79 -10 C 95 -12 102 -40 90 -62 C 76 -88 36 -90 15 -64 C -8 -34 2 8 36 17 C 52 21 68 17 80 8'],
  y: [68, 'M 4 -60 C 2 -34 4 -4 24 -4 C 41 -4 50 -28 52 -60', 'M 52 -60 C 51 -26 52 4 43 22 C 35 38 13 38 8 22'],
  c: [66, 'M 53 -49 C 42 -67 5 -65 3 -29 C 2 4 40 8 56 -13'],
  d: [82, 'M 55 -44 C 45 -67 5 -65 3 -28 C 2 6 45 7 56 -30', 'M 61 -106 C 58 -72 54 -34 57 -13 C 59 0 68 0 74 -7'],
  j: [50, 'M 27 -60 C 28 -22 30 6 21 23 C 12 38 -8 36 -11 21', 'M 28.5 -87 L 29 -86'],
  r: [58, 'M 5 -60 C 9 -42 9 -20 8 0', 'M 9 -30 C 13 -52 30 -68 47 -55'] };
const SIGN = '@ycdjry', FLOURISH = 'M 454 20 C 440 62 400 62 330 56 C 230 47 130 47 44 62';
function signMake(px) {
  const X0 = -56, Y0 = -140, TW = 628, TH = 250, S = 3.3, cv = document.createElement('canvas'); cv.width = Math.round(TW * S); cv.height = Math.round(TH * S);
  const strokes = []; let x = 0; for (const ch of SIGN) { const [w, ...ps] = GLYPH[ch]; for (const p of ps) strokes.push([p, x, 1]); x += w; } const fl = strokes.length; strokes.push([FLOURISH, 0, 0.5]);
  const sk = 0.16, x2 = cv.getContext('2d'), draw = (lw, style, blur, from = 0, to = fl) => { x2.save(); x2.lineCap = x2.lineJoin = 'round'; x2.strokeStyle = style; if (blur) x2.filter = `blur(${blur}px)`; for (const [p, ox, k] of strokes.slice(from, to)) { x2.setTransform(S, 0, -sk * S, S, (ox - X0) * S, -Y0 * S); x2.lineWidth = lw * k * (p.length < 24 ? 1.5 : 1); x2.stroke(new Path2D(p)); } x2.restore(); };
  x2.globalCompositeOperation = 'lighter'; x2.fillStyle = '#000'; x2.fillRect(0, 0, cv.width, cv.height);
  // red: the letters' strokes; green: the glow round them; blue: the flourish, its glow in the lower half of the scale (a
  // browser without blur in its canvas only draws the glow with a hard edge, narrow and faint)
  draw(5.6, '#f00', 0.6); draw(11, x2.filter === undefined ? '#040' : '#0f0', 13); draw(16, '#007', 9, fl, fl + 1); draw(6.4, '#00f', 0.6, fl, fl + 1);
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const g = new THREE.Group(), W = TW, u = { uT: { value: 0 }, uG: { value: 0 }, uL: { value: 0 }, uMap: { value: tex }, uSz: { value: 1 }, uPx: px, uSink: { value: new THREE.Vector3() } };
  const cx = X0 + TW / 2, cy = Y0 + TH / 2, H = TH / TW;
  // the darkened sky behind
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, H * 2.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, uniforms: u, vertexShader: `varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uG, uL; varying vec2 vU; void main() { float d = length(vU * vec2(1.0, 0.95)); gl_FragColor = vec4(0.012, 0.008, 0.05, (1.0 - smoothstep(0.35, 1.0, d)) * 0.8 * smoothstep(0.1, 0.8, uG) * (1.0 - uL)); }` })); back.renderOrder = 5;
  // the writing
  const ink = new THREE.Mesh(new THREE.PlaneGeometry(1, H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u, vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uT, uG, uL; varying vec2 vU; void main() { vec3 t = texture2D(uMap, vU).rgb; float pen = uG * 1.75 - 0.12, on = 1.0 - smoothstep(pen - 0.1, pen, vU.x), xf = 1.55 - vU.x * 0.55, onF = 1.0 - smoothstep(pen - 0.1, pen, xf);
        float wr = step(0.02, uG) * (1.0 - step(0.999, uG)), tip = exp(-(vU.x - pen + 0.05) * (vU.x - pen + 0.05) * 900.0) * wr, core = t.r * on + smoothstep(0.55, 0.95, t.b) * onF, glw = t.g * on + min(t.b, 0.5) * 0.9 * onF;
        float sh = exp(-pow(abs(fract(vU.x * 0.6 - uT * 0.16) - 0.5) * 9.0, 2.0));                                      // a gleam that goes along it now and then
        vec3 c = mix(vec3(1.0, 0.3, 0.66), vec3(1.0, 0.55, 0.26), vU.x); float off = 1.0 - smoothstep(0.0, 0.45, uL);      // rose at the @, gold at the last y
        gl_FragColor = vec4(clamp((mix(c, vec3(1.0, 0.97, 0.94), 0.86) * core * (0.95 + 0.5 * sh + tip) + c * glw * 0.62 * (1.0 + 0.5 * sh)) * off, 0.0, 2.5), 1.0); }` })); ink.renderOrder = 6;
  // the stars along it: a bright one where a stroke begins and ends and at its bends, small ones evenly between
  let rs = 20261221; const r = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296, P = [], sv = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [p, ox, k] of strokes) { sv.setAttribute('d', p); const L = sv.getTotalLength(), put = (d, node) => { const q = sv.getPointAtLength(d); P.push([(q.x + ox - sk * q.y - cx) / W, -(q.y - cy) / W, node, k]); };
    if (L < 4) { put(0, 1); continue; } const nn = Math.max(1, Math.round(L / 62)); for (let i = 0; i <= nn; i++) if (k === 1 || i === nn) put(L * i / nn, 1); for (let d = 7; d < L - 4; d += k === 1 ? 7 : 12) put(d + (r() - 0.5) * 3, 0); }
  const n = P.length, pos = new Float32Array(n * 3), st = new Float32Array(n * 3), sd = new Float32Array(n * 4);
  P.forEach(([X, Yy, node, k], i) => { pos[i * 3] = X; pos[i * 3 + 1] = Yy; const a = r() * 6.283, d = 0.9 + r() * 1.6; st[i * 3] = Math.cos(a) * d; st[i * 3 + 1] = Math.sin(a) * d * 0.7 + 0.25; st[i * 3 + 2] = (r() - 0.5) * 1.6;
    sd[i * 4] = node ? 0.03 + r() * 0.012 : 0.0085 + r() * 0.004; sd[i * 4 + 1] = r(); sd[i * 4 + 2] = (k === 1 ? (X + 0.5) * 0.42 : 0.42 + (0.5 - X) * 0.12) + r() * 0.1; sd[i * 4 + 3] = r(); });
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('aFrom', new THREE.BufferAttribute(st, 3)); ge.setAttribute('aS', new THREE.BufferAttribute(sd, 4));
  const pts = new THREE.Points(ge, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: `attribute vec3 aFrom; attribute vec4 aS; uniform float uT, uPx, uG, uL, uSz; uniform vec3 uSink; varying float vA; varying vec3 vC; varying float vN;
      void main() {
        float g = smoothstep(aS.z, aS.z + 0.35, uG); g = 1.0 - (1.0 - g) * (1.0 - g);          // each star in its turn, left to right, easing in
        float l = smoothstep(aS.w * 0.55, aS.w * 0.55 + 0.45, uL); l = l * l;                     // and away into the pyramid's heart, in no order
        vec3 p = mix(mix(aFrom, position, g), uSink, l);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float tw = 0.72 + 0.28 * sin(uT * (1.2 + aS.y * 2.6) + aS.y * 60.0); vN = step(0.02, aS.x);
        float flying = max(1.0 - g, l); gl_PointSize = max(uPx * uSz * mix(aS.x, 0.02, flying * (1.0 - vN)) * (1.0 - 0.5 * l), 3.0);
        vA = tw * smoothstep(0.0, 0.25, g) * (1.0 - smoothstep(0.75, 1.0, l)) * mix(vN > 0.5 ? 0.85 : 0.4, 0.8, flying);
        vC = aS.y < 0.35 ? vec3(1.0, 0.88, 0.74) : aS.y < 0.6 ? vec3(0.86, 0.9, 1.0) : aS.y < 0.8 ? vec3(1.0, 0.82, 0.92) : vec3(1.0); }`,
    fragmentShader: `varying float vA; varying vec3 vC; varying float vN;
      void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float d = length(q);
        float a = exp(-d * d * (vN > 0.5 ? 34.0 : 7.0)) + 0.16 * exp(-d * 4.0);
        a += vN * 0.6 * (exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 3.4) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 3.4));   // the brighter ones have a small cross of rays
        a *= 1.0 - smoothstep(0.7, 1.0, d); if (a * vA < 0.004) discard; gl_FragColor = vec4(clamp(vC * a * vA * (1.4 + 0.8 * vN), 0.0, 3.0), 1.0); }` })); pts.renderOrder = 7;
  for (const o of [back, ink, pts]) { o.frustumCulled = false; g.add(o); }
  g.userData.u = u; g.userData.hook = back; return g;
}
function signUpdate(fl, t, beat) {
  const s = fl.sign; if (!s) return; const G = cl01((beat - 471.2) / 5.0), L = sm(481.6, 484.6, beat);
  s.visible = G > 0.001 && L < 0.999; if (!s.visible) return;
  const u = s.userData.u; u.uT.value = t; u.uG.value = G; u.uL.value = L;
  if (!s.userData.hooked) { s.userData.hooked = true;          // placed from the camera that is drawing it (world.js only knows where the camera is, not where it looks)
    s.userData.hook.onBeforeRender = (rn, sc, cam) => { if (!cam.isPerspectiveCamera) return;
      const D = 60, hh = D * Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect, wide = cam.aspect > 1, T = u.uT.value;
      const w = wide ? Math.min(hw * 0.88, hh * 1.75) : hw * 1.72;                     // its width: a little under half of a wide picture, most of a tall one
      s.position.set(wide ? hw - w * 0.5 - hw * 0.07 : 0, (wide ? hh * 0.5 : hh * 0.6) + Math.sin(T * 0.4) * 0.25, -D).applyMatrix4(cam.matrixWorld);
      s.quaternion.setFromRotationMatrix(cam.matrixWorld); s.scale.setScalar(w); s.updateMatrixWorld(true); u.uSz.value = wide ? 1 : 0.62;
      u.uSink.value.set(fl.end.x, fl.coreY, fl.end.z); s.worldToLocal(u.uSink.value); }; }
}
export function flightBuild(ctx) {
  const { world, r, Y, add, mids, F, STARS, low } = ctx, zn = 'stars', px = { value: window.innerHeight }, M = mids(STARS - 2, 9999), fl = F.flight = { tapI: 0, b0: STARS };
  if (!M.length) return;
  const endP = world.posAt(485.5), preP = world.posAt(483.5), dir = new THREE.Vector3(endP.x - preP.x, 0, endP.z - preP.z).normalize();
  // stars at every depth round the whole way (and beyond its end), and a shell of fine dust close by
  { const n = low ? 1500 : 3600, pos = new Float32Array(n * 3), sd = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const m = M[Math.floor(r() * M.length)], a = r() * 6.28, d = 7 + Math.pow(r(), 0.7) * 150, up = r() < 0.62;
      pos[i * 3] = m.x + Math.cos(a) * d + dir.x * r() * 60; pos[i * 3 + 1] = Y + (up ? -(3 + Math.pow(r(), 1.3) * 110) : 4 + r() * 60); pos[i * 3 + 2] = m.z + Math.sin(a) * d + dir.z * r() * 60;
      sd[i * 3] = 0.16 + Math.pow(r(), 3) * 1.1; sd[i * 3 + 1] = r(); sd[i * 3 + 2] = r(); }
    fl.far = starPoints(pos, sd, px); add(zn, fl.far, STARS, 4, false); }
  { const n = low ? 500 : 1300, pos = new Float32Array(n * 3), sd = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const m = M[Math.floor(r() * M.length)], a = r() * 6.28, d = 1.8 + r() * 16;
      pos[i * 3] = m.x + Math.cos(a) * d; pos[i * 3 + 1] = Y - 9 + r() * 13; pos[i * 3 + 2] = m.z + Math.sin(a) * d; sd[i * 3] = 0.05 + r() * 0.07; sd[i * 3 + 1] = r(); sd[i * 3 + 2] = r(); }
    fl.dust = starPoints(pos, sd, px); add(zn, fl.dust, STARS, 4, false); }
  // veils of nebula far beneath, two sheets at two depths
  const mid = world.posAt((STARS + 485) / 2);
  fl.neb = [nebula(1500, 3.1, [0x4a2496, 0xb83078, 0xff7a96], 0.5), nebula(1700, 17.7, [0x16248a, 0x1a58a8, 0x6a48f0], 0.4)];
  fl.neb[0].position.set(mid.x, Y - 46, mid.z); fl.neb[1].position.set(mid.x, Y - 120, mid.z); for (const o of fl.neb) add(zn, o, STARS, 4, false);
  // the pyramid, hanging where the way ends; the line comes to rest in its heart
  { const B = 12, H = 19, H2 = 10, base = Y - 5.5, py = pyramid(B, H, H2); py.g.position.set(endP.x, base, endP.z); add(zn, py.g, STARS, 4, false);
    const core = glowSprite(0xffe2b0, 16, 0.5); core.position.set(endP.x, Y + 2.2, endP.z); add(zn, core, STARS, 4, false);
    const halo = glowSprite(0xffb070, 70, 0.08); halo.position.set(endP.x, Y + 3, endP.z); add(zn, halo, STARS, 4, false);
    // its door, where the way meets the near face: the last of the rings, a veil of light in it
    const hw = B * (1 - 6.2 / H), RD = 2.7, dg = arch(301, RD, { w: 0.5, D: 0.9, whole: true, vine: 0 }), hole = new THREE.Vector4(endP.x, Y + 0.7, endP.z, RD + 0.1);
    const veil = new THREE.Mesh(new THREE.CircleGeometry(RD - 0.2, 48), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffe0b0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); dg.add(veil);
    dg.position.set(endP.x - dir.x * (hw + 0.5), Y + 0.7, endP.z - dir.z * (hw + 0.5)); dg.rotation.y = Math.atan2(dir.x, dir.z);
    add(zn, dg, STARS, 4, false); for (const c of py.T) { c.m.uniforms.uHole.value.copy(hole); c.m.uniforms.uHd.value.copy(dir); }
    fl.py = py; fl.core = core; fl.halo = halo; fl.door = { g: dg, veil }; fl.end = endP; fl.coreY = Y + 2.2;
    fl.sign = signMake(px); fl.sign.visible = false; add(zn, fl.sign, STARS, 4, false); }
  // what came with it from the mirror. Two great rings of stone, whole, that the line flies through once its last turn
  // is behind it (their gold lights as it goes by); a few broken ones, and islets with a cherry on them, off to the sides
  { fl.rings = []; for (const [b, R, tl] of [[465.2, 23, 0.05], [469.0, 25, -0.05]]) { const p = world.posAt(b), g = arch(310 + Math.round(b), R, { w: 1.9, D: 2.2, whole: true, vine: 0 }); g.position.set(p.x, Y + 1.5, p.z); g.rotation.set(tl, Math.atan2(dir.x, dir.z), 0, 'YXZ'); add(zn, g, STARS, 4, false); fl.rings.push({ g, b, R, gold: g.userData.gold }); }
    fl.adrift = []; const at = (b, sd, lat, dy) => { const p = world.posAt(b), p0 = world.posAt(b - 3), q0 = world.posAt(b + 3), q = { x: p.x + q0.x - p0.x, z: p.z + q0.z - p0.z }, l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return [p.x + (q.z - p.z) / l * sd * lat, Y + dy, p.z - (q.x - p.x) / l * sd * lat]; }, put = (g, p, tilt) => { g.position.set(...p); g.rotation.set((r() - 0.5) * tilt, r() * 6.28, (r() - 0.5) * tilt); add(zn, g, STARS, 4, false); fl.adrift.push({ g, y: p[1], ph: r() * 6.28, ry: g.rotation.y, sp: (r() - 0.5) * 0.05 }); };
    const ic = { spray: ctx.spray, leaf: ctx.leaf, low };
    put(floatIslet(3, 2.6, 0.9, ic, 3.6), at(460.4, -1, 9.5, -5.5), 0.12); put(floatIslet(5, 1.5, 0.6, ic, 0), at(462.2, 1, 9, -4.5), 0.3); put(floatIslet(2, 2.9, 1.0, ic, 4.0), at(468.2, 1, 12.5, -7), 0.14); put(floatIslet(6, 1.7, 0.6, ic, 2.6), at(473.5, -1, 12, -6.5), 0.2); put(floatIslet(4, 1.2, 0.5, ic, 0), at(477, 1, 10, -6), 0.3);
    put(arch(321, 3.4, { whole: true, w: 0.42, D: 0.7, gap: [0.6, 1.9], ctx: ic, vine: 0 }), at(459, 1, 9, -4.5), 1.2); put(arch(322, 2.6, { whole: true, w: 0.36, D: 0.6, vine: 0 }), at(465.6, -1, 13, -7), 1.6); put(arch(323, 4.2, { whole: true, w: 0.5, D: 0.8, gap: [3.6, 4.9], vine: 0 }), at(475.5, 1, 14, -9), 1.4); }
  // crystals adrift beside the way, singly and in twos and threes, turning slowly: rose, gold, blue
  { fl.kin = []; const dx = dir.z, dz = -dir.x, CP = [[0x5a1e5c, 0xff8ab8, 0xffe4f0], [0x5c2c1e, 0xffb46a, 0xfff2d0], [0x1c2a72, 0x7ab4ff, 0xe8f6ff], [0x34206e, 0xb48cff, 0xf4e8ff]];
    for (let i = 0, tries = 0; i < (low ? 14 : 20) && tries < 260; tries++) { const m = M[Math.floor(r() * M.length)]; if (m.beat < STARS + 1 || m.beat > 480) continue; const sd = r() < 0.5 ? 1 : -1, lat = 4.5 + r() * 11, x = m.x + dx * sd * lat + (r() - 0.5) * 3, z = m.z + dz * sd * lat + (r() - 0.5) * 3;
      if (world.P && ctx.distToPath && ctx.distToPath(world.P, x, z) < 3.6 || fl.adrift.some(o => Math.hypot(o.g.position.x - x, o.g.position.z - z) < 5)) continue;
      const c = CP[Math.floor(r() * 4)], mt = crystalMat({ seed: i, cut: 0, c0: c[0], c1: c[1], c2: c[2] }), S = 0.55 + r() * 1.1, g = new THREE.Group(), n = r() < 0.45 ? 1 : 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) { const q = new THREE.Mesh(shardGeo(1 + Math.floor(r() * 8)), mt), s2 = S * (k ? 0.45 + r() * 0.25 : 1); q.scale.setScalar(s2); q.position.set(k ? (k === 1 ? 0.55 : -0.5) * S : 0, k ? -0.25 * S * r() : 0, k ? (r() - 0.5) * 0.5 * S : 0); q.rotation.set((r() - 0.5) * 0.5, r() * 6, (k === 1 ? -0.5 : k ? 0.55 : 0.1) + (r() - 0.5) * 0.2); g.add(q); }
      g.position.set(x, Y - 6.5 + r() * 5.5, z); g.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); add(zn, g, STARS, 4, false);
      const gl = glowSprite(c[1], S * 3.4, 0.1); gl.position.copy(g.position); add(zn, gl, STARS, 4, false);
      fl.kin.push({ g, fm: mt, gl, y: g.position.y, ph: r() * 6.28, sp: (r() < 0.5 ? 1 : -1) * (0.15 + r() * 0.3) }); i++; } }
  // the galaxy, far under the middle of the way
  { const p = world.posAt(468); fl.gal = galaxy(95); fl.gal.position.set(p.x + dir.x * 30, Y - 74, p.z + dir.z * 30); fl.gal.rotation.set(0.24, 0, -0.18); add(zn, fl.gal, STARS, 4, false); }
  // comets: long threads of light crossing far under the line and far out, now and then
  { fl.comets = []; const cg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(-0.5, 0, 0);
    for (let i = 0; i < 9; i++) { const m = M[Math.floor(r() * M.length)], a = r() * 6.28, L = 14 + r() * 22;
      const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 0 } },
        vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uK; varying vec2 vU; void main() { float w = 1.0 - abs(vU.y - 0.5) * 2.0, h = pow(clamp(vU.x, 0.0, 1.0), 3.0); w = clamp(w, 0.0, 1.0); float a = pow(w, 4.0) * h + pow(w, 14.0) * smoothstep(0.9, 1.0, vU.x) * 2.0; gl_FragColor = vec4(mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.95, 0.85), h) * a * uK, 1.0); }` });
      const o = new THREE.Mesh(cg, cm); o.scale.set(L, 1, 0.5 + r() * 0.5); o.rotation.y = -a; o.frustumCulled = false; add(zn, o, STARS, 4, false);
      fl.comets.push({ o, cm, x: m.x + (r() - 0.5) * 120, y: Y - 8 - r() * 30, z: m.z + (r() - 0.5) * 120, dx: Math.cos(a), dz: Math.sin(a), run: 130 + r() * 90, per: 5 + r() * 7, ph: r() * 12, sp: 0.55 + r() * 0.5 }); } }
  // sparks for the taps: a ring thrown out from the corner
  { const NB = 10, NP = 28, n = NB * NP, pos = new Float32Array(n * 3), dv = new Float32Array(n * 3), t0 = new Float32Array(n).fill(-99);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dv, 3)); g.setAttribute('aT', new THREE.BufferAttribute(t0, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uPx: px },
      vertexShader: `attribute vec3 aD; attribute float aT; uniform float uT, uPx; varying float vA;
        void main() { float t = uT - aT; vec3 p = position + aD * (1.0 - exp(-t * 2.2)) * 2.6; vA = t < 0.0 || t > 1.6 ? 0.0 : exp(-t * 2.4);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * 0.16 / -mv.z, uPx * 0.014); vA *= smoothstep(1.2, 4.5, -mv.z); }`,   // (one flying at the lens is a small spark that fades, never a white blot)
      fragmentShader: `varying float vA; void main() { if (vA < 0.01) discard; float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 5.0); gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * max(a * vA, 0.0) * 1.4, 1.0); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; add(zn, pts, STARS, 4, false); fl.sparks = { pts, NB, NP, r }; }
}
export function flightTap(F, x, y, z) {
  const fl = F.flight; if (!fl || !fl.sparks) return; const { pts, NB, NP, r } = fl.sparks, g = pts.geometry, b = fl.tapI++ % NB, t = pts.material.uniforms.uT.value;
  for (let i = 0; i < NP; i++) { const k = b * NP + i, a = i / NP * 6.283 + r() * 0.2, s = 0.6 + r() * 0.8;
    g.attributes.position.setXYZ(k, x, y + 0.3, z); g.attributes.aD.setXYZ(k, Math.cos(a) * s, (r() - 0.35) * 0.9, Math.sin(a) * s); g.attributes.aT.setX(k, t); }
  g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = g.attributes.aT.needsUpdate = true;
}
export function flightUpdate(F, t, beat) {
  const fl = F.flight; if (!fl || !fl.far || !fl.far.visible) { if (fl && fl.sign) fl.sign.visible = false; return; }
  fl.far.material.uniforms.uT.value = t; fl.dust.material.uniforms.uT.value = t; for (const o of fl.neb) o.material.uniforms.uT.value = t; fl.sparks.pts.material.uniforms.uT.value = t;
  const inK = sm(fl.b0 - 0.2, fl.b0 + 1.6, beat);                    // it all comes up out of the dark as the water goes (nothing of it shows over the mirror)
  fl.far.material.uniforms.uK.value = inK; fl.dust.material.uniforms.uK.value = inK; fl.neb[0].material.uniforms.uG.value = 0.38 * inK; fl.neb[1].material.uniforms.uG.value = 0.25 * inK;
  fl.py.g.visible = fl.core.visible = fl.halo.visible = fl.door.g.visible = inK > 0.02;
  const arr = sm(478, 484.6, beat), inside = sm(483.2, 485.4, beat);
  const open = sm(480.6, 485.2, beat);
  for (const c of fl.py.T) { const u = c.m.uniforms, br = 0.5 + 0.5 * Math.sin(t * 0.8 - c.k * 0.7); u.uT.value = t; u.uIn.value = inK; u.uArr.value = arr * (0.6 + 0.4 * br); const up = c.k > 3 ? c.k - 3 : c.k < 0 ? c.k * 0.5 : 0;
    c.q.position.y = c.y + up * (0.05 * br + open * 0.95); c.q.scale.x = c.q.scale.z = 1 + open * (c.k > 3 ? 0.16 * up : 0.05); c.q.rotation.y = c.k > 9 ? t * 0.25 : 0; u.uA.value = c.k > 3 ? 1 - 0.45 * inside : 1; }
  fl.gal.material.uniforms.uT.value = t; fl.gal.material.uniforms.uG.value = 0.8 * inK;
  for (const q of fl.rings) { const d = beat - q.b; q.gold.emissiveIntensity = 0.5 + 2.6 * (d < 0 ? Math.max(0, 1 + d * 0.8) : Math.exp(-d * 0.7)); q.g.visible = inK > 0.02 && beat < q.b + 5; }
  for (const a of fl.adrift) { a.g.position.y = a.y + Math.sin(t * 0.45 + a.ph) * 0.3; a.g.rotation.y = a.ry + t * a.sp; a.g.visible = inK > 0.02; }
  fl.core.scale.setScalar(9 + 4 * arr + 4 * inside + Math.sin(t * 1.3) * 0.6); fl.core.material.opacity = (0.3 + 0.14 * arr) * (1 - 0.4 * inside) * inK;
  fl.halo.material.opacity = (0.07 + 0.03 * arr) * (1 - 0.85 * inside) * inK;
  for (const k of fl.kin) { k.g.rotation.y += 0.016 * k.sp; k.g.position.y = k.y + Math.sin(t * 0.5 + k.ph) * 0.35; k.fm.uniforms.uT.value = t + k.ph; k.fm.uniforms.uIn.value = inK; k.gl.position.y = k.g.position.y; k.gl.material.opacity = 0.11 * inK * (0.8 + 0.2 * Math.sin(t * 1.1 + k.ph)); k.g.visible = inK > 0.02; }
  for (const c of fl.comets) { const u = ((t * c.sp + c.ph) % c.per) / c.per, q = Math.min(1, u * 3.2); c.o.visible = u < 0.32; if (c.o.visible) { c.o.position.set(c.x + c.dx * c.run * (q - 0.5), c.y, c.z + c.dz * c.run * (q - 0.5)); c.cm.uniforms.uK.value = Math.sin(Math.PI * q) * 0.9 * inK; } }
  signUpdate(fl, t, beat);
  fl.door.veil.material.opacity = (0.34 + 0.3 * arr) * (1 - 0.7 * inside) + 0.1 * Math.sin(t * 2.0);
}

// the sky of the flight: deep space, the Milky Way strong, no planet (the pyramid is where the eye goes)
export const FLIGHT_SK = [0x060416, 0x24124e, 1.3, 1.3, 0, 0xff90c0, 0, 0xe08aa8];
