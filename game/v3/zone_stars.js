// The flight (beats 456.5 to the end): an original ending. No ground to be seen: the line soars through open space
// on a plane only it knows. Stars at every depth, above and below, so the dark has distance and the flying is felt;
// near dust going by fast; veils of nebula far beneath, sliding slowly; a burst of sparks at each tap. Far ahead, from
// the first moment, a pyramid of light hangs in space, a second one inverted under it; it grows as the line comes,
// its door opens in light, and the line goes in and comes to rest in its heart.
// (2026-12-22, Jerry: the last part had become too crowded, the pyramid is to be as it first was, and the name a
// constellation of the sky's own stars.) So: the pyramid of light, the stars, the veils, a few small crystals; no more.
// world.js calls: flightBuild(ctx) inside finaleSet, flightUpdate(F, ...) every frame, flightTap(F, x, y, z).
import * as THREE from 'three';

const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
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
        float d = fb(q), e = fb(q * 2.3 + 3.0); float cloud = smoothstep(0.4, 0.8, d) * (0.5 + 0.7 * e);
        vec3 col = mix(mix(uA, uB, smoothstep(0.3, 0.7, fb(p * 0.5 + 9.0))), uC, smoothstep(0.6, 0.9, d) * 0.7);
        float far = 1.0 - smoothstep(180.0, 420.0, length(vW - cameraPosition));
        gl_FragColor = vec4(col * cloud * uG * far, 1.0); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m); o.frustumCulled = false; o.renderOrder = -5; return o;
}
// the pyramid: an upright one over an inverted one, edges of light, faces of faint glass with slow bands of light rising
function pyramid(B, H, H2) {
  const g = new THREE.Group(), top = [0, H, 0], bot = [0, -H2, 0], c = [[-B, 0, -B], [B, 0, -B], [B, 0, B], [-B, 0, B]];
  const tri = []; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; tri.push(...a, ...b, ...top, ...b, ...a, ...bot); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); fg.computeVertexNormals();
  { const n = tri.length / 9, bc = new Float32Array(n * 9); for (let i = 0; i < n; i++) bc.set([1, 0, 0, 0, 1, 0, 0, 0, 1], i * 9); fg.setAttribute('aB', new THREE.BufferAttribute(bc, 3)); }
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uT: { value: 0 }, uArr: { value: 0 }, uH: { value: H }, uIn: { value: 1 } },
    vertexShader: `attribute vec3 aB; varying vec3 vL, vN, vV, vB; void main() { vB = aB; vL = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uArr, uH, uIn; varying vec3 vL, vN, vV, vB;
      void main() { float fr = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.0), y = vL.y / uH;
        float band = pow(clamp(0.5 + 0.5 * sin(y * 26.0 - uT * 1.4), 0.0, 1.0), 6.0) * 0.5 + pow(clamp(0.5 + 0.5 * sin(y * 7.0 - uT * 0.5), 0.0, 1.0), 3.0) * 0.25;
        vec3 col = mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.9, 0.7), clamp(y * 0.5 + 0.5, 0.0, 1.0));
        float ed = clamp(min(vB.x, min(vB.y, vB.z)), 0.0, 1.0), rim = exp(-ed * 16.0) * 0.5 + exp(-ed * 60.0) * 0.6;          // light gathered along the edges
        float a = 0.012 + 0.1 * fr + band * (0.05 + 0.08 * uArr) + rim * (0.55 + 0.5 * uArr) + uArr * 0.02;
        gl_FragColor = vec4(col * clamp(a, 0.0, 1.6) * uIn, 1.0); }` });   // (clamped: on a real GPU one runaway pixel here went through the bloom as great black blocks)
  const faces = new THREE.Mesh(fg, fm); faces.frustumCulled = false; g.add(faces);
  const em = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false, fog: false }), up = new THREE.Vector3(0, 1, 0);
  const edge = (a, b, rad) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length(), e = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, L, 6), em);
    e.position.copy(A).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(up, d.normalize()); g.add(e); };
  for (let i = 0; i < 4; i++) { edge(c[i], c[(i + 1) % 4], 0.07); edge(c[i], top, 0.09); edge(c[i], bot, 0.06); }
  return { g, fm };
}
let GT = null;
const glowTex = () => { if (GT) return GT; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return GT = new THREE.CanvasTexture(cv); };
const glowSprite = (col, size, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s; };

// The signature (Jerry 2026-12-22: "a constellation made of a few of the background's own stars, twinkling", not
// something laid over the picture). Thirty stars of the sky at the right of the pyramid: they are there from the first
// moment of the flight, among all the others and no different from them. As the pyramid comes near they brighten one
// after another, each with a twinkle, and the thinnest of lines goes from star to star, as on a chart of the sky:
// Y C D J R Y. Then the lines fade and they are stars again. They stand still in the sky (it is infinitely far).
// Each letter: its stars [x, y] in a box 1 high, and the lines between them.
const CHART = {
  Y: [0.86, [[0, 1], [0.42, 0.52], [0.86, 0.96], [0.4, 0]], [[0, 1], [2, 1], [1, 3]]],
  C: [0.78, [[0.78, 0.86], [0.42, 1], [0.05, 0.7], [0, 0.32], [0.36, 0], [0.76, 0.12]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]],
  D: [0.78, [[0.02, 1], [0.52, 0.86], [0.78, 0.46], [0.5, 0.08], [0, 0]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]],
  J: [0.6, [[0.6, 1], [0.58, 0.34], [0.3, 0], [0, 0.22]], [[0, 1], [1, 2], [2, 3]]],
  R: [0.76, [[0.02, 1], [0.56, 0.94], [0.68, 0.68], [0.02, 0.48], [0, 0], [0.76, 0.02]], [[0, 1], [1, 2], [2, 3], [0, 3], [3, 4], [3, 5]]] };
const NAME = 'YCDJRY';
// where it stands: the way the camera looks at beat 478 (yaw, pitch) and how far from there, in degrees; and its width
// (Jerry 2026-12-22: on a phone, and in a window that is not full screen, a part of it was cut off.) x: its middle, h: half its
// width, both as parts of the distance ahead; el, er: how far the drifting camera carries it to the left and to the right while
// it is read; edge: half a picture's height at that camera. skyPlace makes it smaller, and moves it, until all of it stays inside
const PLACE = { wide: { yaw: 63.7, pitch: -20.7, y: 12, x: 0.315, h: 0.287, el: 0.08, er: 0.085, edge: 0.404 * 0.93 }, tall: { yaw: 52, pitch: -26.7, y: 25, x: 0.02, h: 0.27, el: 0.085, er: 0.045, edge: 0.7 * 0.94 } };
function constellation(px) {
  let rs = 20261222; const r = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296, S = [], L = [];      // stars [x, y, size, seed, when], lines [a, b, when]
  let x0 = 0, k = 0; const n = [...NAME].reduce((s, ch) => s + CHART[ch][1].length, 0);
  for (const ch of NAME) { const [w, P, E] = CHART[ch], at = S.length; for (const [x, y] of P) S.push([x0 + x + (r() - 0.5) * 0.09, y + (r() - 0.5) * 0.11, r() < 0.36 ? 1.35 + r() * 0.35 : 0.8 + r() * 0.3, r(), k++ / n]); for (const [a, b] of E) L.push([at + a, at + b]); x0 += w + 0.42; }
  const W = x0 - 0.42, X = (s) => (s[0] - W / 2) / W, Yy = (s) => (s[1] - 0.5) / W;
  const u = { uT: { value: 0 }, uK: { value: 0 }, uG: { value: 0 }, uF: { value: 1 }, uPx: px, uR: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() }, uSz: { value: 1 } };
  const far = `uniform vec3 uR, uU, uD; vec4 sky(vec2 q) { vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * (uD + uR * q.x + uU * q.y), 1.0); p.z = p.w * 0.99999; return p; }`;      // (a direction, not a place)
  const g = new THREE.Group(), pos = [], sd = []; for (const s of S) { pos.push(X(s), Yy(s), 0); sd.push(s[2], s[3], s[4]); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 3));
  const stars = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: `attribute vec3 aS; uniform float uT, uG, uPx, uSz; varying float vA, vB; varying vec3 vC; ${far}
      void main() { gl_Position = sky(position.xy);
        float t = uG * 1.35 - aS.z, on = smoothstep(0.0, 0.16, t), wake = on * exp(-max(t, 0.0) * 7.0);      // each in its turn, with one bright twinkle as it wakes
        float tw = 0.5 + 0.5 * sin(uT * (1.5 + aS.y * 2.4) + aS.y * 60.0), deep = mix(0.45, 0.42, on);
        vA = (mix(0.5, 0.95, on) + 0.9 * wake) * (1.0 - deep * (1.0 - tw)); vB = on * (0.35 + 0.65 * tw) + wake;
        gl_PointSize = max(uPx * uSz * aS.x * mix(0.0105, 0.034, on) * (1.0 + 0.5 * wake), 3.0);
        vC = aS.y < 0.3 ? vec3(1.0, 0.88, 0.74) : aS.y < 0.6 ? vec3(0.8, 0.87, 1.0) : aS.y < 0.8 ? vec3(1.0, 0.82, 0.92) : vec3(1.0); }`,
    fragmentShader: `uniform float uK; varying float vA, vB; varying vec3 vC;
      void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float d = length(q), on = clamp(vB, 0.0, 1.5), w = mix(6.0, 40.0, clamp(vB * 3.0, 0.0, 1.0));      // small and round among the others; awake, a clear point in a soft light, with four fine rays
        float a = exp(-d * d * w) + mix(0.3, 0.16, clamp(vB * 3.0, 0.0, 1.0)) * exp(-d * 4.0) + on * 0.4 * (exp(-abs(q.x) * 34.0) * exp(-abs(q.y) * 4.2) + exp(-abs(q.y) * 34.0) * exp(-abs(q.x) * 4.2));
        a *= 1.0 - smoothstep(0.65, 1.0, d); if (a * vA < 0.004) discard; gl_FragColor = vec4(clamp(vC * a * vA * uK * 1.5, 0.0, 3.0), 1.0); }` }));
  // the lines, each a hair of light that stops short of its stars
  const lp = [], ld = [], li = []; for (const [a, b] of L) { const A = S[a], B = S[b], ax = X(A), ay = Yy(A), bx = X(B), by = Yy(B), l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, i = lp.length / 3, t0 = Math.max(A[4], B[4]);
    for (const [e, sd2] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { const q = e ? 1 - 0.011 / l : 0.011 / l; lp.push(ax + (bx - ax) * q, ay + (by - ay) * q, sd2); ld.push(nx * sd2, ny * sd2, e, t0); } li.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('aL', new THREE.Float32BufferAttribute(ld, 4)); lg.setIndex(li);
  const lines = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: u,
    vertexShader: `attribute vec4 aL; uniform float uG; varying float vS, vE, vK; ${far} void main() { gl_Position = sky(position.xy + aL.xy * 0.0016); vS = position.z; vE = aL.z; vK = clamp((uG * 1.35 - aL.w - 0.04) / 0.16, 0.0, 1.0); }`,
    fragmentShader: `uniform float uK, uF; varying float vS, vE, vK; void main() { float a = max(1.0 - vS * vS, 0.0) * step(vE, vK) * step(0.001, vK); gl_FragColor = vec4(vec3(0.72, 0.8, 1.0) * a * 0.5 * uF * uK, 1.0); }` }));
  for (const o of [lines, stars]) { o.frustumCulled = false; o.renderOrder = -3; g.add(o); }
  g.userData.u = u; return g;
}
function skyPlace(u, asp) {
  const wide = asp > 1, P = wide ? PLACE.wide : PLACE.tall, m = P.edge * asp, h = Math.min(P.h, wide ? P.h * Math.max(0.5, m / 0.687) : m - (P.el + P.er) / 2), x = Math.max(Math.min(P.x, m - P.er - h), P.el + h - m), d = Math.PI / 180, ya = P.yaw * d, pi = P.pitch * d, F = new THREE.Vector3(Math.sin(ya) * Math.cos(pi), Math.sin(pi), Math.cos(ya) * Math.cos(pi)), R = new THREE.Vector3().crossVectors(F, new THREE.Vector3(0, 1, 0)).normalize(), U = new THREE.Vector3().crossVectors(R, F);
  const D = F.clone().addScaledVector(R, x).addScaledVector(U, Math.tan(P.y * d)), k = 2 * h / D.length(); D.normalize();
  const c = Math.cos(0.07), q = Math.sin(0.07), R2 = R.clone().multiplyScalar(c).addScaledVector(U, q); U.multiplyScalar(c).addScaledVector(R, -q); R.copy(R2);      // (a little aslant: nobody wrote it there)
  u.uD.value.copy(D); u.uR.value.copy(R).multiplyScalar(k); u.uU.value.copy(U).multiplyScalar(k); u.uSz.value = wide ? Math.sqrt(h / P.h) : 0.62;
}
function signUpdate(fl, t, beat, inK) {
  const s = fl.sign; if (!s) return; s.visible = inK > 0.02; if (!s.visible) return;
  const u = s.userData.u, asp = window.innerWidth / window.innerHeight; if (s.userData.asp !== asp) skyPlace(u, s.userData.asp = asp);
  u.uT.value = t; u.uK.value = inK; u.uG.value = Math.min(1, Math.max(0, (beat - 472.4) / 4.4)); u.uF.value = 1 - sm(481.4, 483.6, beat);
}
// ctx: { world, r, Y, add, mids, F, STARS, low }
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
  fl.neb = [nebula(1500, 3.1, [0x5a2a9a, 0xc0407a, 0xffb090], 0.5), nebula(1700, 17.7, [0x1a3a8a, 0x2a8a9a, 0xa080ff], 0.4)];
  fl.neb[0].position.set(mid.x, Y - 46, mid.z); fl.neb[1].position.set(mid.x, Y - 120, mid.z); for (const o of fl.neb) add(zn, o, STARS, 4, false);
  // the pyramid, hanging where the way ends; the line comes to rest in its heart
  { const B = 12, H = 19, H2 = 10, base = Y - 5.5, py = pyramid(B, H, H2); py.g.position.set(endP.x, base, endP.z); add(zn, py.g, STARS, 4, false);
    const core = glowSprite(0xffe2b0, 16, 0.5); core.position.set(endP.x, Y + 2.2, endP.z); add(zn, core, STARS, 4, false);
    const halo = glowSprite(0xffb070, 70, 0.08); halo.position.set(endP.x, Y + 3, endP.z); add(zn, halo, STARS, 4, false);
    // its door, where the way meets the near face: a tall frame of light, leaning with the face
    const hw = B * (1 - 5.5 / H), dg = new THREE.Group(), dm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.9, fog: false });
    const bar = (w, h, x, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), dm); o.position.set(x, y, 0); dg.add(o); };
    bar(0.1, 4.4, -1.3, 2.2); bar(0.1, 4.4, 1.3, 2.2); bar(2.7, 0.1, 0, 4.4);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); veil.position.y = 2.2; dg.add(veil);
    dg.position.set(endP.x - dir.x * (hw + 0.3), Y - 0.6, endP.z - dir.z * (hw + 0.3)); dg.rotation.y = Math.atan2(dir.x, dir.z); dg.rotation.order = 'YXZ'; dg.rotation.x = -Math.atan2(B, H);
    add(zn, dg, STARS, 4, false);
    fl.py = py; fl.core = core; fl.halo = halo; fl.door = { g: dg, veil }; fl.end = endP; fl.coreY = Y + 2.2;
    fl.sign = constellation(px); fl.sign.visible = false; add(zn, fl.sign, STARS, 4, false); }
  // small crystals adrift beside the way, each the pyramid's shape in little, turning slowly: the far thing's kin, near
  { fl.kin = []; const dx = dir.z, dz = -dir.x;
    for (let i = 0, tries = 0; i < 7 && tries < 200; tries++) { const m = M[Math.floor(r() * M.length)]; if (m.beat < STARS + 1 || m.beat > 479) continue; const sd = r() < 0.5 ? 1 : -1, lat = 9 + r() * 12, x = m.x + dx * sd * lat + (r() - 0.5) * 3, z = m.z + dz * sd * lat + (r() - 0.5) * 3;
      if (world.P && ctx.distToPath && ctx.distToPath(world.P, x, z) < 3.6) continue;
      const S = 0.35 + r() * 0.75, k = pyramid(S, S * 1.6, S * 0.9); k.g.position.set(x, Y - 6.5 + r() * 5.5, z); k.g.rotation.y = r() * 6.28; add(zn, k.g, STARS, 4, false);
      const gl = glowSprite(0xffd8a0, S * 3.2, 0.12); gl.position.copy(k.g.position).y += S * 0.4; add(zn, gl, STARS, 4, false);
      fl.kin.push({ g: k.g, fm: k.fm, gl, y: k.g.position.y, ph: r() * 6.28, sp: (r() < 0.5 ? 1 : -1) * (0.15 + r() * 0.3) }); i++; } }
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
  fl.far.material.uniforms.uK.value = inK; fl.dust.material.uniforms.uK.value = inK; fl.neb[0].material.uniforms.uG.value = 0.5 * inK; fl.neb[1].material.uniforms.uG.value = 0.4 * inK;
  fl.py.g.visible = fl.core.visible = fl.halo.visible = fl.door.g.visible = inK > 0.02;
  const arr = sm(478, 484.6, beat), inside = sm(483.2, 485.4, beat);
  fl.py.fm.uniforms.uT.value = t; fl.py.fm.uniforms.uArr.value = arr + inside * 0.8; fl.py.fm.uniforms.uIn.value = inK;
  fl.core.scale.setScalar(12 + 6 * arr + 16 * inside + Math.sin(t * 1.3) * 0.6); fl.core.material.opacity = (0.28 + 0.14 * arr + 0.3 * inside) * inK;
  fl.halo.material.opacity = (0.07 + 0.05 * arr + 0.1 * inside) * inK;
  for (const k of fl.kin) { k.g.rotation.y += 0.016 * k.sp; k.g.position.y = k.y + Math.sin(t * 0.5 + k.ph) * 0.35; k.fm.uniforms.uT.value = t + k.ph; k.fm.uniforms.uIn.value = inK * 0.85; k.gl.position.y = k.g.position.y; k.gl.material.opacity = 0.11 * inK * (0.8 + 0.2 * Math.sin(t * 1.1 + k.ph)); k.g.visible = inK > 0.02; }
  for (const c of fl.comets) { const u = ((t * c.sp + c.ph) % c.per) / c.per, q = Math.min(1, u * 3.2); c.o.visible = u < 0.32; if (c.o.visible) { c.o.position.set(c.x + c.dx * c.run * (q - 0.5), c.y, c.z + c.dz * c.run * (q - 0.5)); c.cm.uniforms.uK.value = Math.sin(Math.PI * q) * 0.9 * inK; } }
  signUpdate(fl, t, beat, inK);
  fl.door.veil.material.opacity = 0.14 + 0.3 * arr + 0.1 * Math.sin(t * 2.0);
}

// the sky of the flight: deep space, the Milky Way strong, no planet (the pyramid is where the eye goes)
export const FLIGHT_SK = [0x060416, 0x24124e, 1.3, 1.3, 0, 0xff90c0, 0, 0xe08aa8];
