// The flight (beats 456.5 to the end): an original ending. No ground to be seen: the line soars through open space
// on a plane only it knows. Stars at every depth, above and below, so the dark has distance and the flying is felt;
// near dust going by fast; veils of nebula far beneath, sliding slowly; a burst of sparks at each tap. Far ahead, from
// the first moment, a pyramid of light hangs in space, a second one inverted under it; it grows as the line comes,
// its door opens in light, and the line goes in and comes to rest in its heart.
// world.js calls: flightBuild(ctx) inside finaleSet, flightUpdate(F, ...) every frame, flightTap(F, x, y, z).
import * as THREE from 'three';

const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function starPoints(pos, seed, px) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uPx: { value: px }, uK: { value: 1 } },
    vertexShader: `attribute vec3 aS; uniform float uT, uPx; varying float vA; varying vec3 vC;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float px = min(uPx * aS.x / -mv.z, uPx * 0.02); gl_PointSize = max(px, 1.6);   // (never a great white disc when one drifts past the camera)
        vA = (0.55 + 0.45 * sin(uT * (0.8 + aS.y * 2.0) + aS.y * 60.0)) * min(1.0, px / 1.6 + 0.35);
        vC = aS.z < 0.25 ? vec3(1.0, 0.86, 0.72) : aS.z < 0.5 ? vec3(0.78, 0.84, 1.0) : aS.z < 0.72 ? vec3(1.0, 0.78, 0.92) : vec3(1.0); }`,
    fragmentShader: `uniform float uK; varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 6.0) + 0.3 * exp(-d * 3.0); if (a < 0.03) discard; gl_FragColor = vec4(max(vC * a * vA * uK, 0.0), 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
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

// ctx: { world, r, Y, add, mids, F, STARS, low }
// The signature (Jerry 2026-12-21 13:15): as the line nears the pyramid, stars come in from all over the sky and
// settle into the author's handle, a constellation in the open sky beside the pyramid; it holds for six beats, then
// its stars stream into the pyramid's heart ahead of the line. It hangs at a fixed place in the picture (the sky is
// far: it does not slide as the line flies), clear of the line and of the pyramid.
const SIGN = '@ycdjry';
function signPoints(px) {
  const arc = (cx, cy, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, i % 3 === 0 || i === n]); } return o; };
  const G = {
    '@': { w: 1.0, s: [arc(0.5, 0.31, 0.19, 0, 360, 12), [[0.69, 0.5], [0.69, 0.2], [0.76, 0.12], [0.86, 0.14]].concat(arc(0.5, 0.31, 0.48, -6, 312, 22))] },
    y: { w: 0.6, s: [[[0, 0.62], [0.3, 0.02]], [[0.6, 0.62], [0.3, 0.02], [0.2, -0.2], [0.1, -0.3], [-0.02, -0.3]]] },
    c: { w: 0.56, s: [arc(0.31, 0.31, 0.31, 50, 310, 12)] },
    d: { w: 0.66, s: [arc(0.31, 0.31, 0.31, 0, 360, 15), [[0.62, 1.0], [0.62, 0]]] },
    j: { w: 0.36, s: [[[0.22, 0.62], [0.22, -0.12], [0.16, -0.26], [0.04, -0.31], [-0.06, -0.28]], [[0.22, 0.88]]] },
    r: { w: 0.46, s: [[[0, 0.62], [0, 0]], [[0, 0.42], [0.1, 0.56], [0.24, 0.62], [0.4, 0.58]]] } };
  let rs = 20261221; const r = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296;
  const P = []; let x0 = 0;                                  // [x, y, node]
  for (const ch of SIGN) { const g = G[ch];
    for (const st of g.s) {
      if (st.length === 1) { P.push([x0 + st[0][0], st[0][1], 1]); continue; }
      for (let i = 0; i < st.length; i++) { const a = st[i]; if (a[2] !== false) P.push([x0 + a[0], a[1], 1]);
        if (i < st.length - 1) { const b = st[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.034));
          for (let k = 1; k < n + (b[2] === false ? 1 : 0); k++) { const u = k / n; P.push([x0 + a[0] + (b[0] - a[0]) * u + (r() - 0.5) * 0.016, a[1] + (b[1] - a[1]) * u + (r() - 0.5) * 0.016, 0]); } } } }
    x0 += g.w + 0.17; }
  const W = x0 - 0.17, n = P.length, pos = new Float32Array(n * 3), st = new Float32Array(n * 3), sd = new Float32Array(n * 4);
  P.forEach(([x, y, node], i) => { pos[i * 3] = (x - W / 2) / W; pos[i * 3 + 1] = (y - 0.33) / W; pos[i * 3 + 2] = 0;
    const a = r() * 6.283, d = 0.9 + r() * 1.6; st[i * 3] = Math.cos(a) * d; st[i * 3 + 1] = Math.sin(a) * d * 0.7 + 0.25; st[i * 3 + 2] = (r() - 0.5) * 1.6;
    sd[i * 4] = node ? 0.017 + r() * 0.005 : 0.0078 + r() * 0.003; sd[i * 4 + 1] = r(); sd[i * 4 + 2] = (x / W) * 0.45 + r() * 0.2; sd[i * 4 + 3] = r(); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aFrom', new THREE.BufferAttribute(st, 3)); g.setAttribute('aS', new THREE.BufferAttribute(sd, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uT: { value: 0 }, uPx: { value: px }, uG: { value: 0 }, uL: { value: 0 }, uSz: { value: 1 }, uSink: { value: new THREE.Vector3() } },
    vertexShader: `attribute vec3 aFrom; attribute vec4 aS; uniform float uT, uPx, uG, uL, uSz; uniform vec3 uSink; varying float vA; varying vec3 vC; varying float vN;
      void main() {
        float g = smoothstep(aS.z, aS.z + 0.35, uG); g = 1.0 - (1.0 - g) * (1.0 - g);          // each star in its turn, left to right, easing in
        float l = smoothstep(aS.w * 0.55, aS.w * 0.55 + 0.45, uL); l = l * l;                     // and away into the pyramid's heart, in no order
        vec3 p = mix(aFrom, position, g); p.xy += 0.004 * vec2(sin(uT * 0.7 + aS.y * 40.0), cos(uT * 0.6 + aS.y * 23.0)) * g;
        p = mix(p, uSink, l);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float tw = 0.72 + 0.28 * sin(uT * (1.2 + aS.y * 2.6) + aS.y * 60.0);
        vN = step(0.014, aS.x); gl_PointSize = max(uPx * uSz * aS.x * (1.0 + 1.6 * (1.0 - g)) * (1.0 - 0.6 * l), 1.8);
        vA = tw * smoothstep(0.0, 0.25, g) * (1.0 - smoothstep(0.75, 1.0, l)) * (0.55 + 0.45 * g);
        vC = aS.y < 0.3 ? vec3(1.0, 0.88, 0.74) : aS.y < 0.6 ? vec3(0.82, 0.88, 1.0) : aS.y < 0.8 ? vec3(1.0, 0.8, 0.92) : vec3(1.0); }`,
    fragmentShader: `varying float vA; varying vec3 vC; varying float vN;
      void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float d = length(q);
        float a = exp(-d * d * 7.0) + 0.25 * exp(-d * 3.0);
        a += vN * 0.5 * (exp(-abs(q.x) * 14.0) * exp(-abs(q.y) * 2.6) + exp(-abs(q.y) * 14.0) * exp(-abs(q.x) * 2.6));   // the brighter ones have a small cross of rays
        if (a * vA < 0.02) discard; gl_FragColor = vec4(max(vC * a * vA, 0.0) * (1.5 + 1.3 * vN), 1.0); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; return p;
}
function signUpdate(fl, t, beat) {
  const s = fl.sign; if (!s) return; const G = sm(471.4, 475.6, beat), L = sm(481.6, 484.6, beat);
  s.visible = G > 0.001 && L < 0.999; if (!s.visible) return;
  const u = s.material.uniforms; u.uT.value = t; u.uG.value = G; u.uL.value = L;
  if (!s.userData.hooked) { s.userData.hooked = true;          // placed from the camera that is drawing it (world.js only knows where the camera is, not where it looks)
    s.onBeforeRender = (rn, sc, cam) => { if (!cam.isPerspectiveCamera) return;
      const D = 60, hh = D * Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect, wide = cam.aspect > 1, T = s.material.uniforms.uT.value;
      const w = wide ? hw * 0.8 : hw * 1.5;                     // its width: two fifths of a wide picture, three quarters of a tall one
      s.position.set(wide ? hw * 0.5 : 0, (wide ? hh * 0.52 : hh * 0.62) + Math.sin(T * 0.4) * 0.25, -D).applyMatrix4(cam.matrixWorld);
      s.quaternion.setFromRotationMatrix(cam.matrixWorld); s.scale.setScalar(w); s.updateMatrixWorld(true); u.uSz.value = wide ? 1 : 0.7;
      u.uSink.value.set(fl.end.x, fl.coreY, fl.end.z); s.worldToLocal(u.uSink.value); }; }
}
export function flightBuild(ctx) {
  const { world, r, Y, add, mids, F, STARS, low } = ctx, zn = 'stars', px = window.innerHeight, M = mids(STARS - 2, 9999), fl = F.flight = { tapI: 0, b0: STARS };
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
    fl.sign = signPoints(px); fl.sign.visible = false; add(zn, fl.sign, STARS, 4, false); }
  // small crystals adrift beside the way, each the pyramid's shape in little, turning slowly: the far thing's kin, near
  { fl.kin = []; const dx = dir.z, dz = -dir.x;
    for (let i = 0, tries = 0; i < 16 && tries < 200; tries++) { const m = M[Math.floor(r() * M.length)]; if (m.beat < STARS + 1 || m.beat > 479) continue; const sd = r() < 0.5 ? 1 : -1, lat = 4.5 + r() * 11, x = m.x + dx * sd * lat + (r() - 0.5) * 3, z = m.z + dz * sd * lat + (r() - 0.5) * 3;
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
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uT: { value: 0 }, uPx: { value: px } },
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
  signUpdate(fl, t, beat);
  fl.door.veil.material.opacity = 0.14 + 0.3 * arr + 0.1 * Math.sin(t * 2.0);
}

// the sky of the flight: deep space, the Milky Way strong, no planet (the pyramid is where the eye goes)
export const FLIGHT_SK = [0x060416, 0x24124e, 1.3, 1.3, 0, 0xff90c0, 0, 0xe08aa8];
