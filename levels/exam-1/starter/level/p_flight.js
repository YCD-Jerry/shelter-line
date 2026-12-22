// From the mountain to the city in one breath: the line runs straight on a railway high over the land, and the land goes by
// underneath: rice, then roofs, then towers. Bright: sky and cloud. Quiet: the viaduct. The land is not a place to look
// round in, it is speed.
import * as THREE from 'three';
import { Kit, craft, box, mesh, once, METAL, WOOD, PAINT as FLAT, tube, clamp, held } from 'models/core.js';
import { SKY_GLSL, skyUniforms, cloudSea, SKY } from './sky.js';
import { corners, ring, rng, posAt, midline, PI, TAU, wave, smooth, lerp } from './land.js';
import { train, wires } from './city.js';
import { motes } from './air.js';

const B0 = 32, B1 = 40, DEEP = -27;
// how far the land has gone by at beat b, in metres: it gathers speed, and is at rest when the city comes
const gone = (b) => { const t = clamp((b - 31) / 10); return 900 * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) ; };
// the railway itself goes by a third as fast as the land, or the posts would flicker; 0..1 is how much it is a blur
const RUN = (b) => gone(b) / 3, blur = (b) => { const t = clamp((b - 31) / 10); return smooth(clamp((Math.min(t, 1 - t) - 0.12) / 0.2)); };
const LANDF = `varying vec3 vW; uniform float go; 
  #include <clipping_planes_pars_fragment>
  ` + SKY_GLSL + `
  vec3 land(vec2 p, float far) {
    float kind = p.x / 900.0 + 0.10 * (texture2D(skN, p * 0.0021).r - 0.5) * 2.0; vec2 q = p / vec2(26.0, 17.0); q.x += 0.35 * floor(q.y); vec2 id = floor(q), f = fract(q), e = min(f, 1.0 - f) * vec2(26.0, 17.0); float h = skHash(id), n = texture2D(skN, p * 0.03).r;
    vec3 rice = mix(vec3(0.16, 0.40, 0.10), vec3(0.42, 0.60, 0.16), h); rice = mix(rice, skMid * 0.85, step(0.8, h) * 0.75); rice *= 0.8 + 0.4 * n; rice = mix(vec3(0.50, 0.52, 0.36), rice, smoothstep(0.7, 1.1, min(e.x, e.y)));
    float wood = smoothstep(0.52, 0.56, texture2D(skN, p * 0.006).r + 0.06 * n); rice = mix(rice, vec3(0.06, 0.20, 0.10) * (0.7 + 0.9 * texture2D(skN, p * 0.09).g), wood);
    vec2 u = p / vec2(9.0, 8.0), uf = fract(u), ue = min(uf, 1.0 - uf); float uh = skHash(floor(u) + 9.0); vec3 roof = mix(vec3(0.24, 0.30, 0.42), mix(vec3(0.50, 0.30, 0.26), vec3(0.62, 0.64, 0.68), step(0.6, uh)), step(0.4, uh)); roof *= uf.y > 0.5 ? 1.15 : 0.75; vec3 town = mix(vec3(0.44, 0.47, 0.50), roof, smoothstep(0.10, 0.13, min(ue.x, ue.y))); town = mix(town, vec3(0.16, 0.36, 0.14), step(0.86, uh));
    vec2 c = p / vec2(34.0, 30.0), cf = fract(c), ce = min(cf, 1.0 - cf); float ch = skHash(floor(c) + 4.0); vec3 city = mix(vec3(0.36, 0.40, 0.46), mix(vec3(0.62, 0.66, 0.72), vec3(0.44, 0.54, 0.66), ch), smoothstep(0.12, 0.13, min(ce.x, ce.y))); city *= 0.85 + 0.3 * skHash(floor(p / 5.0));
    vec3 col = mix(rice, town, smoothstep(0.30, 0.42, kind + 0.06 * (h - 0.5))); col = mix(col, city, smoothstep(0.62, 0.72, kind));
    float river = abs(p.x - 330.0 - 40.0 * sin(p.y * 0.012)) - 17.0; col = mix(col, skHor * 0.9, 1.0 - smoothstep(-1.0, 1.0, river)); return col;
  }
  void main() {
  #include <clipping_planes_fragment>
    float far = length(vW - cameraPosition); vec2 p = vec2(vW.x + go - 144.0, vW.z); vec3 c = land(p, far) * (0.62 + 0.55 * (1.0 - 0.45 * smoothstep(0.55, 0.62, texture2D(skN, p * 0.0036 + 0.2).r)));
    gl_FragColor = vec4(mix(c, skHor, smoothstep(170.0, 1150.0, far) * 0.95), 1.0); }`;
// what stands up from the land and goes by with it: farm roofs, then blocks, then towers
function goers(W, go, z0) {
  const r = rng(8), n = 900, g0 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), A = new Float32Array(n * 4), S = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const X = r() * 1500, k = X / 1100, far = Math.pow(r(), 0.9) * 330, s = r() < 0.5 ? -1 : 1, city = smooth((k - 0.5) / 0.16); A.set([X, z0 + s * (17 + far), r(), city], i * 4); if (i % 4 === 0) { // the near row: right under the parapet, tops as high as the deck and over it on the side away from us
      const side = i % 8 ? 1 : -1, d = city > 0.5 ? 9 : 5; A.set([X, z0 + side * (12.5 + d / 2 + r() * 5), r(), city], i * 4); S.set([city > 0.5 ? 8 + r() * 9 : 5 + r() * 3, city > 0.5 ? (side < 0 ? 28 + r() * 16 : 22 + r() * 7) : 18 + r() * 9, d], i * 3); continue; }
    const w = city > 0.5 ? 9 + r() * 12 : 4 + r() * 4; S.set([w, city > 0.5 ? 14 + Math.pow(r(), 1.7) * 44 * (far > 30 ? 1.7 : 0.8) : 3 + r() * 3, city > 0.5 ? 9 + r() * 10 : 4 + r() * 3], i * 3); }
  // (one mesh, not instances: they move in the shader, and what decides what is drawn goes by where a thing was put)
  const g = new THREE.BufferGeometry(), m0 = g0.attributes.position.count, P = [], N = [], I = [], a4 = [], s3 = []; for (let i = 0; i < n; i++) { for (let j = 0; j < m0; j++) { P.push(g0.attributes.position.getX(j), g0.attributes.position.getY(j), g0.attributes.position.getZ(j)); N.push(g0.attributes.normal.getX(j), g0.attributes.normal.getY(j), g0.attributes.normal.getZ(j)); a4.push(...A.subarray(i * 4, i * 4 + 4)); s3.push(...S.subarray(i * 3, i * 3 + 3)); } for (const q of g0.index.array) I.push(q + i * m0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a4, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s3, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(150, 0, z0), 1e5);
  const m = new THREE.ShaderMaterial({ clipping: true, uniforms: { ...skyUniforms(), go }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 aA; attribute vec3 aS; uniform float go; varying vec3 vW, vN, vL; varying vec2 vH; varying float vC; void main() { float cedar = step(aA.w, 0.5) * step(10.0, aS.y); vec3 q = position * aS; q.xz *= mix(1.0, 1.15 - 1.12 * position.y, cedar); vC = cedar; q.x += 144.0 + aA.x - go; q.y += ${DEEP.toFixed(1)}; q.z += aA.y; vW = q; vN = normal; vL = position * aS; vH = aA.zw; vec4 mvPosition = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <clipping_planes_pars_fragment>
      varying vec3 vW, vN, vL; varying vec2 vH; varying float vC;` + SKY_GLSL + `
      void main() {
      #include <clipping_planes_fragment>
      float far = length(vW - cameraPosition), city = vH.y; vec3 base = mix(mix(vec3(0.30, 0.36, 0.48), vec3(0.58, 0.32, 0.24), step(0.5, vH.x)), mix(vec3(0.66, 0.70, 0.76), vec3(0.26, 0.38, 0.54), vH.x), city); if (vC > 0.5) { float q = texture2D(skN, vec2(vL.x + vL.z, vL.y * 0.8) * 0.16).g; base = mix(vec3(0.05, 0.17, 0.10), vec3(0.20, 0.42, 0.16), smoothstep(0.35, 0.7, q)); } float l = 0.55 + 0.6 * max(0.0, dot(vN, normalize(skSunV * vec3(1.0, 1.6, 1.0)))) + 0.15 * vN.y; vec3 c = base * mix(skSh * 1.3, vec3(1.15), l);
      if (city > 0.5 && vN.y < 0.5) { float along = abs(vN.x) > 0.5 ? vL.z : vL.x; vec2 f = fract(vec2(along / 3.0, vL.y / 3.2)); float old = step(0.45, fract(vH.x * 7.3)), gl = mix(step(0.10, f.x) * step(0.20, f.y), step(0.30, f.x) * step(0.42, f.y) * step(f.y, 0.90), old); vec3 r = reflect(normalize(vW - cameraPosition), vN); r.y = abs(r.y); r = normalize(r); float sh = 0.5 + 0.5 * dot(vN, skSunV), nr = 1.0 - smoothstep(120.0, 420.0, far), id = skHash(floor(vec2(along / 3.0, vL.y / 3.2)) + vH.x * 90.0); c = mix(c, vec3(0.80, 0.76, 0.70) * (0.75 + 0.4 * fract(vH.x * 31.0)) * mix(skSh, vec3(1.0), 0.6), old); c *= mix(vec3(0.60, 0.66, 0.80), vec3(1.12, 1.06, 0.98), smoothstep(0.3, 0.8, sh)); vec3 g = mix(skHor, skMid, 0.55 + 0.4 * r.y); g = mix(g, vec3(dot(g, vec3(0.34))), 0.55) * vec3(0.50, 0.60, 0.72) * (0.5 + 0.6 * sh) * (0.80 + 0.40 * id); c = mix(c, g, gl * (0.35 + 0.5 * nr)); }
      gl_FragColor = vec4(mix(c, mix(skHor, skMid, 0.22 * city * smoothstep(0.0, 60.0, vL.y)), smoothstep(170.0, 1150.0, far) * 0.92), 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'land going by'; W.add(o); return o;
}
export function* flight(W) {
  const go = { value: 0 }, sp = { value: 0 }; held(go); held(sp); W.each((b) => { go.value = gone(b); sp.value = blur(b); }); const p0 = posAt(33), p1 = posAt(41), z = p1.z, r = rng(32);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-PI / 2), new THREE.ShaderMaterial({ clipping: true, uniforms: { ...skyUniforms(), go }, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = viewMatrix * vec4(vW, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <common>\n' + LANDF })); land.name = 'land'; W.add(land, 200, z, { y: DEEP }); land.userData.clip = land.userData.clip.slice(1);        // (it lies there before the front comes: it is so deep that behind the front one would else see the sky)
  goers(W, go, z); yield;
  // ---- the viaduct: a deck as wide as four tracks, a parapet, posts with the wires over it. It is the only thing that stands still
  const X0 = p0.x - 60, X1 = p1.x + 130, len = X1 - X0, mx = (X0 + X1) / 2, hw = 9.5, k = new Kit(3); k.add(box(len, 1.5, hw * 2, 0.05), 0xb8bec6, FLAT, 0, -0.76, 0); for (const s of [-1, 1]) { k.add(box(len, 1.3, 0.36, 0.05), 0xd4d9de, FLAT, 0, 0.55, s * hw); k.add(box(len, 0.16, 0.6, 0.04), 0xe4e8ec, FLAT, 0, 1.25, s * hw); }
  const deck = craft(k.geo(0)); deck.name = 'viaduct'; W.add(deck, mx, z);
  const bal = mesh(new THREE.PlaneGeometry(len, hw * 2 - 0.5).rotateX(-PI / 2), once('ballast', () => { const m = new THREE.MeshStandardMaterial({ color: 0x8b8a88, roughness: 1 }); m.onBeforeCompile = (s) => { s.uniforms.fN = SKY.noise; s.uniforms.go = go; s.uniforms.sp = sp; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = (modelMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; uniform sampler2D fN; uniform float go, sp;').replace('#include <color_fragment>', `#include <color_fragment>\n float g = mix(texture2D(fN, vB.xz * 0.9).g, texture2D(fN, vec2((vB.x + go / 3.0) * 0.012, vB.z * 0.55)).g, sp); { float z = vB.z - (${z.toFixed(2)}), t = min(abs(z), min(abs(z - 4.6), abs(z + 4.6))); diffuseColor.rgb *= 1.0 + sp * 0.18 * (1.0 - smoothstep(1.6, 1.9, t)); } diffuseColor.rgb *= 0.55 + 0.9 * g + 0.25 * (texture2D(fN, vB.xz * 0.05).r - 0.5);`); }; m.customProgramCacheKey = () => 'ballast'; return m; }), 0, 0, 0, false); bal.name = 'ballast'; W.add(bal, mx, z, { y: 0.0 }); yield;
  const sl = new Kit(4); sl.add(box(0.36, 0.14, 3.6, 0.03), 0x9a948c, WOOD); const S = sl.geo(0), nS = Math.floor(len / 0.95), I = [-4.6, 0, 4.6], im = new THREE.InstancedMesh(S, craft(S).material, nS * 3), M = new THREE.Matrix4(); for (let t = 0; t < 3; t++) for (let i = 0; i < nS; i++) im.setMatrixAt(t * nS + i, M.makeTranslation(X0 + i * 0.95, 0.03, z + I[t])); im.name = 'sleepers'; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im); W.each(() => { im.position.y = -0.16 * sp.value; im.updateMatrix(); im.updateMatrixWorld(true); });
  const rail = new Kit(5); for (const t of I) for (const s of [-1.2, 1.2]) { rail.add(box(len, 0.05, 0.2, 0.01), 0x8a5a44, METAL, 0, 0.11, t + s); rail.add(box(len, 0.07, 0.1, 0.02), 0xdfe8f2, METAL, 0, 0.17, t + s); } const rl = craft(rail.geo(0)); rl.name = 'rails'; rl.castShadow = false; W.add(rl, mx, z); yield;
  const post = new Kit(6); for (const s of [-1, 1]) { post.add(box(0.26, 9.4, 0.26, 0.04), 0xd3dbe4, METAL, 0, 4.4, s * (hw + 0.5)); } const arm = new Kit(7); for (const s of [-1, 1]) { arm.add(box(0.1, 0.12, 5.9, 0.02), 0xd3dbe4, METAL, 0, 8.4, s * (hw - 2.4)); arm.add(tube([[0, 9.0, s * (hw + 0.5)], [0, 8.46, s * 4.9]], 0.035, 3, 5), 0xd3dbe4, METAL); } for (const t of [-4.6, 4.6]) { arm.add(box(0.06, 1.4, 0.06, 0.02), 0x8f9aa8, METAL, 0, 7.8, t); arm.add(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 8), 0xeef2f4, METAL, 0, 7.6, t); }
  const at = []; for (let x = X0 + 8; x < X1; x += 25) at.push(x); const pg = craft(post.geo(0)); pg.name = 'railway posts'; const ar = craft(arm.geo(0)); ar.name = 'railway arms'; const arms = W.many(ar, at.map(x => [x, 0, z])); W.before((_, cam) => { for (const o of [arms].flat()) o.layers.mask = cam.aspect < 1 ? 0 : 1; });        // (held upright one looks down through them, and they lay across the line)
  const mv = [W.many(pg, at.map(x => [x, 0, z])), arms, W.add(wires([-4.6, 4.6].flatMap(t => [at.map(x => [x, 7.1, z + t]), at.map(x => [x, 8.3, z + t])]), { sag: 0.5, w: 0.022 }))]; W.each((b) => { const x = -(RUN(b) % 25); for (const o of mv.flat()) { const q = o.isObject3D ? o : o?.o; if (!q) continue; q.position.x = x; q.updateMatrix(); q.updateMatrixWorld(true); } }); yield;
  // a train comes the other way, close, and is gone
  const T = train({ cars: 5 }); T.rotation.y = -PI / 2; W.add(T, 0, z + 4.6, { ry: -PI / 2, y: 0.1 }); W.each((b) => { T.visible = b > 34.4 && b < 39.6; T.position.x = p1.x + 20 - (b - 36) * 62; });
  // rags of cloud at the height of the deck: far off they hardly move, close by they are torn past
  { const n = 46, P = [], U = [], A = [], ix = [], R5 = rng(77); for (let i = 0; i < n; i++) { const s = R5() < 0.5 ? -1 : 1, d = 22 + Math.pow(R5(), 1.3) * 190, x = R5() * 620, y = -16 + R5() * 15, w = 16 + R5() * 26, h = w * (0.28 + R5() * 0.14), sd = R5(); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x, y, s * d); U.push(u, v); A.push(w, h, sd); } const k = i * 4; ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(ix); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, uniforms: { ...skyUniforms(), go, x0: { value: p0.x - 160 } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec3 aW; uniform float go, x0; varying vec2 vU; varying float vS, vD; void main() { vU = uv; vS = aW.z; vec3 q = position; q.x = x0 + mod(q.x - go * 0.9, 620.0); q.z += ${z.toFixed(1)}; vec3 r = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]); q += normalize(r) * (uv.x - 0.5) * aW.x + vec3(0.0, (uv.y - 0.5) * aW.y, 0.0); vec4 mvPosition = viewMatrix * vec4(q, 1.0); vD = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec2 vU; varying float vS, vD;` + SKY_GLSL + `
      void main() {
      #include <clipping_planes_fragment>
      vec2 p = vU - 0.5; float n = texture2D(skN, vec2(vU.x * 0.32 + vS * 7.0, vU.y * 0.14 + vS * 3.0)).g * 0.6 + texture2D(skN, vec2(vU.x * 0.9 + vS, vU.y * 0.4)).g * 0.4, d = 1.0 - length(p * vec2(2.0, 2.2 + step(p.y, 0.0) * 1.6)), a = smoothstep(0.05, 0.55, d + (n - 0.5) * 0.9) * smoothstep(8.0, 26.0, vD); vec3 c = mix(skSh * 1.05, skLit, smoothstep(0.2, 0.75, vU.y + (n - 0.5) * 0.7)); gl_FragColor = vec4(c, a * 0.85); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'clouds going by'; o.renderOrder = 3; W.add(o); }
  const air = motes(W, { colour: 0xffffff, seed: 3, size: 0.09, drift: [-16, 0.2, 0.5], op: 0.6 });
  for (const q of corners(B0, B1 + 0.5)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffffff, power: 0.5, y: 0.2 }); W.onTap(q.beat, () => { o.go(); air.burst(q.x, 0.6, q.z, 24); }); }
}
