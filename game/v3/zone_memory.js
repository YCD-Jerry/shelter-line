// The memories in the dark (beats 396.2 to 438.1; 2026-12-22). For 25 seconds this stretch had shown the same white
// cards with the same icons. Now it is the level looking back at itself, the way the reference levels end: on the dark
// water stand the places the line has come through, small, each on its own round island. Each is first only a drawing
// in light (as she draws worlds on her tablet), then it fills from the water up and is real, just before the line gets
// there. Between them paper lanterns float, as on the night when lanterns are set on the river for those who are gone:
// every tap lights the one it meets, the others take light as the line goes by, and all that lie behind stay lit.
// world.js calls memoryBuild(ctx) in finaleSet, memoryUpdate(F, ...) every frame, memoryTap(F, ...) on taps, and
// makeLantern(r, K) for the corners.
import * as THREE from 'three';
import { plain3 } from './pack.js';
import { collapse } from './zone_rooms.js';
import { rockFinish, crackGeo } from './zone_canyon.js';
import { held } from './rewind.js';

const G = new Map(), geo = (k, f) => { let g = G.get(k); if (!g) G.set(k, g = f()); return g; };
const LIT = new THREE.Color(1.25, 0.96, 0.66), DIM = new THREE.Color(0.24, 0.25, 0.46);

// ---------------------------------------------------------------- the lanterns
function paperTex(K) {       // four sheets of paper lit from inside, brighter low down where the candle is; ink on each: blossom, bear, rocket, star
  return geo('paper', () => K.canvasTex(512, 256, (g, W, H) => { for (let i = 0; i < 4; i++) { const x = i * 128, gr = g.createRadialGradient(x + 64, 176, 8, x + 64, 150, 150); gr.addColorStop(0, '#fff6dc'); gr.addColorStop(0.35, '#ffd494'); gr.addColorStop(0.8, '#e88a48'); gr.addColorStop(1, '#c0602e'); g.fillStyle = gr; g.fillRect(x, 0, 128, H);
      g.strokeStyle = 'rgba(120,60,24,.16)'; g.lineWidth = 2; for (let y = 22; y < H; y += 26) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 128, y); g.stroke(); }
      g.save(); g.translate(x + 64, 120); g.fillStyle = 'rgba(120,44,30,.72)'; g.strokeStyle = 'rgba(120,44,30,.72)'; g.lineWidth = 5; g.lineCap = 'round';
      if (i === 0) for (let k = 0; k < 5; k++) { g.save(); g.rotate(k / 5 * 6.283); g.beginPath(); g.ellipse(0, -19, 10, 15, 0, 0, 6.29); g.fill(); g.restore(); }
      if (i === 1) { for (const [a, b, R] of [[0, 4, 24], [-19, -18, 9], [19, -18, 9]]) { g.beginPath(); g.arc(a, b, R, 0, 6.29); g.fill(); } g.fillStyle = '#ffd494'; for (const a of [-9, 9]) { g.beginPath(); g.arc(a, 0, 3, 0, 6.29); g.fill(); } g.beginPath(); g.ellipse(0, 12, 8, 6, 0, 0, 6.29); g.fill(); }
      if (i === 2) { g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(16, -14, 12, 18); g.lineTo(-12, 18); g.quadraticCurveTo(-16, -14, 0, -36); g.fill(); g.beginPath(); g.moveTo(-12, 6); g.lineTo(-22, 26); g.lineTo(-8, 18); g.moveTo(12, 6); g.lineTo(22, 26); g.lineTo(8, 18); g.fill(); for (const a of [-6, 0, 6]) { g.beginPath(); g.moveTo(a, 24); g.lineTo(a, 34 - Math.abs(a)); g.stroke(); } }
      if (i === 3) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 - 1.571, q = k % 2 ? 11 : 27; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }
      g.restore(); } })); }
const paperGeo = () => geo('paperG', () => {      // four walls a little wider at the top, open above; u runs round the four sheets
  const pos = [], uv = [], nor = [], b = 0.36, t = 0.43, y0 = 0.14, y1 = 1.08, C = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let i = 0; i < 4; i++) { const [ax, az] = C[i], [bx, bz] = C[(i + 1) % 4], P = [[ax * b, y0, az * b, i / 4, 0], [bx * b, y0, bz * b, (i + 1) / 4, 0], [bx * t, y1, bz * t, (i + 1) / 4, 1], [ax * t, y1, az * t, i / 4, 1]];
    for (const q of [0, 1, 2, 0, 2, 3]) { pos.push(P[q][0], P[q][1], P[q][2]); uv.push(P[q][3], P[q][4]); nor.push((ax + bx) / 2, 0, (az + bz) / 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; });
const frameGeo = () => geo('frameG', () => {      // the raft and the four posts with the rims
  const L = [], box = (w, h, d, x, y, z) => L.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed());
  box(1.04, 0.1, 1.04, 0, 0.05, 0); for (const s of [-1, 1]) { box(0.84, 0.05, 0.05, 0, 0.14, s * 0.37); box(0.05, 0.05, 0.84, s * 0.37, 0.14, 0); box(0.95, 0.06, 0.05, 0, 1.09, s * 0.44); box(0.05, 0.06, 0.95, s * 0.44, 1.09, 0); for (const q of [-1, 1]) box(0.055, 1.0, 0.055, s * 0.4, 0.6, q * 0.4); }
  const pos = [], nor = []; for (const g of L) { pos.push(...g.attributes.position.array); nor.push(...plain3(g.attributes.normal)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; });
const paperMat = (K) => new THREE.MeshBasicMaterial({ map: paperTex(K), side: THREE.DoubleSide, toneMapped: false, color: DIM });
const poolGeo = () => geo('poolG', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
const poolMat = (K, o) => new THREE.MeshBasicMaterial({ map: K.glowTex(), color: 0xff9a48, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
// one lantern at a corner: it waits unlit; the tap lights it, and it stays lit
export function makeLantern(r, K) {
  const g = new THREE.Group(), b = new THREE.Group(), pm = paperMat(K), wood = K.mat(0x6a4634, { r: 0.8 }); g.add(b); b.rotation.y = (r() - 0.5) * 0.7;
  b.add(K.mesh(paperGeo(), pm, 0, 0, 0, false), K.mesh(frameGeo(), wood, 0, 0, 0, false));
  const pool = K.mesh(poolGeo(), poolMat(K, 0), 0, 0.03, 0, false); pool.scale.setScalar(6.5); pool.renderOrder = 3; g.add(pool); const gl = K.glow(0xffa858, 3.4, 0); gl.position.y = 0.7; g.add(gl);
  const st = held({ lit: 0 }); const set = (k, f = 0) => { pm.color.copy(DIM).lerp(LIT, k).multiplyScalar(1 + 0.5 * f); pool.material.opacity = 0.42 * k + 0.35 * f; gl.material.opacity = 0.5 * k + 0.4 * f; };
  return { g, w: 0.95, d: 0.95, h: 1.15, kind: 'lantern', react() { const from = st.lit; st.lit = 1; K.tween(0.7, k => { set(Math.max(from, Math.min(1, k * 4)), Math.exp(-5 * k)); b.position.y = -0.12 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k); b.rotation.z = 0.12 * Math.sin(k * 12) * (1 - k); }); } };
}

// ---------------------------------------------------------------- the islands
const plinthGeo = () => geo('plinth', () => new THREE.LatheGeometry([[0.001, 0], [4.3, 0], [4.5, -0.06], [4.56, -0.2], [4.4, -0.42], [3.7, -0.62], [0.001, -0.62]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 72));
const topGeo = () => geo('top', () => new THREE.CircleGeometry(4.28, 64).rotateX(-Math.PI / 2));
function groundTex(K, key, base, specks, stroke) { return geo('gt' + key, () => K.canvasTex(256, 256, (g, W) => { const r = K.rng(key.length * 77 + 5); g.fillStyle = base; g.fillRect(0, 0, W, W); for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 14 + r() * 46, gr = g.createRadialGradient(x, y, 0, x, y, R); const c = specks[Math.floor(r() * specks.length)]; gr.addColorStop(0, c + '55'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); } if (stroke) stroke(g, W, r); })); }
const ripples = (g, W) => { g.strokeStyle = 'rgba(150,80,50,.22)'; g.lineWidth = 2; for (let y = 8; y < W; y += 16) { g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + 4 * Math.sin(x / W * 12.566 + y * 0.05)); g.stroke(); } };
const frost = (g, W, r) => { g.lineCap = 'round'; for (let i = 0; i < 13; i++) { let x = r() * W, y = r() * W, a = r() * 6.28; g.strokeStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(70,96,190,.4)'; g.lineWidth = 0.8 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); } g.stroke(); } };
const planks = (g, W) => { g.strokeStyle = 'rgba(70,40,30,.35)'; g.lineWidth = 2; for (let y = 0; y < W; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y * 7) % 90; x < W; x += 90) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke(); } } };
const blades = (g, W, r) => { for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * W; g.strokeStyle = r() < 0.5 ? 'rgba(150,200,90,.5)' : 'rgba(50,110,50,.45)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4); g.stroke(); } };
const slabs = (g, W) => { g.strokeStyle = 'rgba(70,66,60,.5)'; g.lineWidth = 2; for (let y = 0; y < W; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = ((y / 32) % 2) * 24; x < W; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } };
// ---------------------------------------------------------------- the crystals of the cave
// (2026-12-22, Jerry: "this crystal could be mended". They had been flat blue blocks side by side.) One druse, grown out
// of one place in the rock: a tall one, great ones leaning away round it, ever smaller and lower toward the foot. Each is
// a six-sided prism of uneven faces, drawn in a little toward a long point; every face knows how far its edges are.
// colour: r how far along the crystal (0 root, 1 point), g how far from the face's edge (0-1), b which hue (0-3) and that face's shade
function crystalInto(A, root, dir, L, R, r) {
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, dir), n = 6, a0 = r() * 6.28, hue = Math.floor(r() * 4), v = new THREE.Vector3(), tp = Math.min(0.45, R * (1.9 + r() * 1.1) / L), an = [], rd = [];
  for (let i = 0; i < n; i++) { an.push(a0 + (i + (r() - 0.5) * 0.42) / n * 6.2832); rd.push(R * (0.86 + r() * 0.26)); }
  const at = (x, y, z) => { v.set(x, y, z).applyQuaternion(q).add(root); return [v.x, v.y, v.z]; }, yt = an.map(() => L * (1 - tp) * (0.94 + r() * 0.1)), apex = [(r() - 0.5) * R * 0.5, L, (r() - 0.5) * R * 0.5];
  let sh = 0; const put = (p, e) => { A.p.push(...at(...p)); A.c.push(Math.min(1, Math.max(0, p[1] / L)), e, (hue + 0.08 + 0.84 * sh) / 4); }, tri = (a, b, c) => { put(...a); put(...b); put(...c); }, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, P = (k, y, s) => [Math.cos(an[k]) * rd[k] * s, y, Math.sin(an[k]) * rd[k] * s], a = P(j, 0, 1), b = P(i, 0, 1), c = P(i, yt[i], 0.84), d = P(j, yt[j], 0.84);
    sh = r(); const w = Math.hypot(a[0] - b[0], a[2] - b[2]), k = Math.min(0.45, w * 0.5 / L), lo = mix(mix(a, b, 0.5), mix(c, d, 0.5), k), hi = mix(mix(c, d, 0.5), mix(a, b, 0.5), k);
    tri([a, 0], [b, 0], [lo, 1]); tri([b, 0], [c, 0], [hi, 1]); tri([b, 0], [hi, 1], [lo, 1]); tri([c, 0], [d, 0], [hi, 1]); tri([d, 0], [a, 0], [lo, 1]); tri([d, 0], [lo, 1], [hi, 1]); sh = r();
    const m = c.map((x, t) => (x + d[t] + apex[t]) / 3); tri([d, 0], [c, 0], [m, 1]); tri([c, 0], [apex, 0], [m, 1]); tri([apex, 0], [d, 0], [m, 1]); }
}
const crystalsGeo = (K, key, rows, H) => geo('crystals' + key, () => { const r = K.rng(key * 131 + 17), A = { p: [], c: [] }, d = new THREE.Vector3(), o = new THREE.Vector3();
  for (const [n, L0, L1, R0, lean, out] of rows) { const a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - 0.5) * 0.5) / n * 6.2832, t = lean * (0.8 + r() * 0.4), L = (L0 + (L1 - L0) * r()) * H; d.set(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)); o.set(Math.cos(a) * out * H, -0.04 * H, Math.sin(a) * out * H); crystalInto(A, o, d, L, R0 * H * (0.85 + r() * 0.35), r); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); g.computeVertexNormals(); return g; });
// deep violet where it leaves the rock, clear blue in the middle, nearly white at the point; light held in the root and
// along every edge; a little of what lies behind seen through it
const crystalMat = () => geo('crystalM', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.14, metalness: 0 });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCr, vCw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCr = color.rgb; vCw = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCr, vCw; vec3 crHue() { float q = floor(vCr.b * 4.0) / 3.0; return mix(vec3(0.52, 0.26, 1.0), vec3(0.12, 0.52, 1.0), smoothstep(0.0, 0.7, q)); } float crFace() { return clamp((fract(vCr.b * 4.0) - 0.08) / 0.84, 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `{ float t = clamp(vCr.r, 0.0, 1.0); vec3 h = crHue(); diffuseColor.rgb = mix(mix(vec3(0.13, 0.07, 0.42), h * 0.55, smoothstep(0.0, 0.5, t)), mix(h, vec3(1.0), 0.55), smoothstep(0.45, 1.0, t)) * mix(0.28, 0.8, crFace()); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float t = clamp(vCr.r, 0.0, 1.0), e = max(vCr.g, 0.0), fr = pow(clamp(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2), pw = max(fwidth(e), 0.001);
        float line = 1.0 - smoothstep(0.0, 0.02 + pw * 1.3, e), soft = exp(-e * 3.4), heart = exp(-(t - 0.26) * (t - 0.26) * 14.0) * smoothstep(0.0, 0.2, t), fc = mix(0.45, 1.3, crFace());
        float veil = smoothstep(0.35, 0.9, sin(vCw.x * 5.1 + vCw.y * 1.7 + vCr.b * 40.0) * sin(vCw.z * 4.3 - vCw.y * 2.3)) * (1.0 - t);      // clouds caught inside
        vec3 h = crHue(); totalEmissiveRadiance += mix(h, vec3(0.75, 0.35, 1.0), 0.45) * heart * 0.8 * fc + h * (0.2 * fc + 0.2 * soft + 0.4 * fr + 0.3 * veil) + mix(h, vec3(1.0), 0.5) * (line * 0.26 + 0.5 * fc * smoothstep(0.55, 1.0, t)); }`); };
  m.customProgramCacheKey = () => 'memCrystal'; return m; });
const iceRock = () => geo('iceRock', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0x6a6fc0, vertexColors: true, roughness: 0.85, emissive: 0x3350c8, emissiveIntensity: 0.3 }), { frost: 0.75, dust: 0xb8c4f0, dustK: 0.3, crack: 0x2a2450, size: 2.4 }));
function crystalIsle(K, put) {
  const c = (key, rows, H, x, z, ry) => put(K.mesh(crystalsGeo(K, key, rows, H), crystalMat(), 0, 0, 0), 1, x, z, 0.12, ry);
  c(1, [[1, 1, 1, 0.115, 0.05, 0], [4, 0.6, 0.8, 0.09, 0.3, 0.07], [7, 0.36, 0.54, 0.066, 0.62, 0.12], [9, 0.18, 0.3, 0.046, 0.9, 0.17], [12, 0.07, 0.15, 0.026, 0.7, 0.29]], 5.3, 0, -0.5, 0.4);
  c(2, [[1, 1, 1, 0.12, 0.2, 0], [4, 0.5, 0.75, 0.09, 0.5, 0.08], [6, 0.2, 0.4, 0.06, 0.9, 0.16]], 1.5, 2.55, 1.35, 1.2);
  c(3, [[1, 1, 1, 0.13, 0.16, 0], [3, 0.5, 0.75, 0.1, 0.5, 0.09], [5, 0.2, 0.4, 0.06, 0.95, 0.16]], 1.05, -2.5, 1.55, 0.3);
  // the split rock they grew out of, close round the foot, with snow on it; a few stones farther off
  for (const [k, s, h, x, z, a] of [[41, 1.3, 0.62, -1.35, -1.35, 0.3], [43, 1.15, 0.55, 1.35, -1.3, 1.9], [44, 1.05, 0.46, -1.45, 0.5, 4.0], [46, 1.15, 0.42, 1.15, 0.75, 2.7], [48, 0.85, 0.34, -0.1, 1.15, 0.4], [47, 0.5, 0.3, 3.0, 0.95, 0.9], [42, 0.42, 0.26, -2.9, 1.15, 5.1], [49, 0.34, 0.22, 2.5, -1.9, 1.3]]) put(K.mesh(crackGeo(k, 14), iceRock(), 0, 0, 0), [s, h * 1.25, s * 0.9], x, z, h * 0.3, a);
}
// what stands on each (M: the world's own makers; every thing is the very model the line has met before, small)
const KINDS = {
  room: { b: 401.6, glow: 0xffb45e, top: ['room', '#c89a78', ['#e0b890', '#a87858'], planks], make(M, r, put) { put(M.rug(4.6, 3.6, 1), 1, 0.2, 0.7, 0.03); put(M.bed(), 0.3, -0.5, -1.0, 0, 0); put(M.bear(), 0.62, 1.9, 1.1, 0, -0.35); put(M.lamp(r), 1.0, -2.6, 0.4); put(M.books(r), 0.6, 2.7, -0.9, 0, 0.5); put(M.cushion(r), 0.7, 0.3, 2.3, 0, 0.4); put(M.dome(4.1), 1, 0, 0); } },
  canyon: { b: 406.9, glow: 0xffb48a, top: ['sand', '#d89a74', ['#f0bc94', '#b87050'], ripples], make(M, r, put) { for (const [k, w, h, d, x, z, a] of [[11, 2.3, 3.4, 1.9, -2.2, -1.7, 0.2], [5, 1.7, 2.3, 1.6, -0.6, -2.7, 0.7], [8, 1.5, 1.5, 1.4, -3.1, 0.1, 0.4], [3, 1.9, 2.7, 1.7, 2.5, -1.9, -0.3], [14, 1.0, 0.9, 0.9, 3.2, -0.3, 0.5], [17, 0.8, 0.55, 0.7, 2.6, 1.5, 0.9]]) put(M.strata(k), [w, h, d], x, z, h * 0.5 - 0.06, a); put(M.tree(r), 0.3, 0.5, 0.2); for (const [s, x, z] of [[0.6, -2.0, 1.5], [0.45, -1.2, 2.3], [0.5, 1.7, 2.4]]) put(M.shrub(r), s, x, z); } },
  ice: { b: 411.9, glow: 0x8fa4ff, top: ['ice', '#b4d2ff', ['#ffffff', '#7f9cf0'], frost], make(M, r, put, K) { crystalIsle(K, put); } },
  oak: { b: 417.0, glow: 0xffd890, top: ['grass', '#78b45a', ['#8cc85c', '#4f8a40'], blades], make(M, r, put) { put(M.tree(r, true), 0.3, -1.1, -1.2); put(M.swing(r), 0.62, 1.7, 0.4, 0, 0.5); for (const [x, z, s] of [[-2.9, 1.1, 0.9], [-2.0, 2.2, 0.7], [3.2, -1.2, 0.8]]) put(M.stand(Math.floor(r() * 4)), [0.5 * s, 1.5 * s, 0.4 * s], x, z); for (const [x, z] of [[0.6, 2.6], [2.8, 1.9], [-0.7, 1.6]]) put(M.bloom(r), 0.8, x, z); } },
  sofa: { b: 421.9, glow: 0xffb060, top: ['room', '#c89a78', ['#e0b890', '#a87858'], planks], make(M, r, put) { put(M.rug(4.8, 3.4, 2, true), 1, 0, 0.8, 0.03); put(M.sofa(r), 1.0, 0, -0.9); put(M.bear(), 0.52, -0.45, -0.72, 0.72, 0.15); put(M.lamp(r), 1.15, 2.6, -1.2); put(M.table(r), 0.62, 1.7, 1.5); put(M.plant(r), 0.62, -2.9, -0.9); put(M.gift(r), 1.3, -1.7, 1.7); put(M.gift(r), 1.0, -0.8, 2.3); } },
  street: { b: 426.9, glow: 0x9fd0ff, top: ['road', '#77777c', ['#8c8c90', '#5c5c64'], null], make(M, r, put) { put(M.house(r), 0.52, -0.9, -1.1); put(M.pole(), 0.55, 2.0, -0.9); put(M.vending(r), 0.75, 1.7, 0.9, 0, -0.2); put(M.gtree(r), 0.55, -3.1, 0.9); put(M.cone(r), 0.7, 0.5, 2.3); put(M.planter(r), 0.7, -1.2, 2.0); } },
  shrine: { b: 431.8, glow: 0xffa8b8, top: ['slab', '#b8b0a2', ['#d0c8b8', '#7e9466'], slabs], make(M, r, put) { put(M.torii(r), 0.72, 0.2, 0.3); put(M.cherry(r), 0.62, -2.0, -1.6); put(M.toro(r), 0.95, 2.6, 0.9); put(M.toro(r), 0.95, -2.2, 1.6); put(M.rock(r), 0.7, 2.7, -1.3); } },
  pod: { b: 436.3, glow: 0x7ff0ff, top: ['steel', '#4c5866', ['#66788a', '#38424e'], slabs], make(M, r, put) { put(M.pod(r), 0.95, 0, -0.4); put(M.scaffold(r), 0.8, 2.6, -0.9, 0, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.52; put(M.beacon(r), 0.8, Math.cos(a) * 3.3, Math.sin(a) * 3.1); } put(M.crate(r), 0.6, -2.7, -0.6); } },
};
const LINEB = 5.6, FILLB = 3.6, FILLD = 1.9, TALL = 7;      // the drawing starts this long before; it fills this long before, over this long; and up to this high

export function memoryBuild(ctx) {
  const { world, r, Y, add, mids, PX, PZ, F, K, M, VOID, ISLE, distToPath, P, low } = ctx, end = world.endBeat - 1;
  const S = F.mem = { isl: [], t0: -99 };
  let side = 1;
  for (const name in KINDS) {
    const D = KINDS[name]; if (D.b > end) break;
    // where: beside the way, first on one side then on the other, its rim clear of the line, not between the camera and the line
    let at = null; for (const sd of [side, -side]) { for (let lat = 7.4; lat < 14 && !at; lat += 0.4) for (const db of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const m = mids(D.b + db, D.b + db + 0.5)[0]; if (!m) continue; const x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat;
        if (distToPath(P, x, z, D.b - 12, D.b + 12) < 6.0 || S.isl.some(q => Math.hypot(q.x - x, q.z - z) < 10.5) || world.boxes.some(q => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)) < 4.75) || !world.clearView(x, z, 3.4, 3.6, m.beat, 0, [], 2)) continue; at = { x, z, m, sd }; break; } if (at) break; }
    if (!at) continue; side = -at.sd;
    const { x, z, m } = at, g = new THREE.Group(), y = Y + 0.62, solid = new THREE.Group(); g.position.set(x, y, z);
    g.rotation.y = Math.atan2((m.x - x) * 0.08 - 0.75, (m.z - z) * 0.08 - 0.75);                             // its front to the camera, a little toward the way
    const [tk, base, specks, stroke] = D.top; solid.add(K.mesh(plinthGeo(), K.mat(0xd9cfe0, { r: 0.45 }), 0, 0, 0)); solid.add(K.mesh(topGeo(), geo('gm' + tk, () => new THREE.MeshStandardMaterial({ map: groundTex(K, tk, base, specks, stroke), roughness: 0.9 })), 0, 0.012, 0));
    D.make(M, r, (p, s, px, pz, py = 0, ry = 0) => { const o = p.g || p; if (Array.isArray(s)) o.scale.set(s[0], s[1], s[2]); else o.scale.multiplyScalar(s); o.position.set(px, py + (o.userData.lift || 0), pz); o.rotation.y += ry; solid.add(o); if (p.react && p.kind === 'lamp') p.react(); }, K);
    collapse(solid); g.add(solid); g.updateMatrixWorld(true);      // (nothing on it moves: one mesh per material)
    // the drawing: the edges of everything on it (what is too fine to outline, leaves, is dotted instead)
    const seg = [], dots = [], inv = g.matrixWorld.clone().invert(), v = new THREE.Vector3(), M4 = new THREE.Matrix4();
    solid.traverse(o => { if (!o.isMesh || o.isInstancedMesh || (o.material.blending === THREE.AdditiveBlending)) return; M4.multiplyMatrices(inv, o.matrixWorld); const n = (o.geometry.index || o.geometry.attributes.position).count / 3;
      if (n > 5000) { const p = o.geometry.attributes.position; for (let i = 0; i < (low ? 350 : 800); i++) { v.fromBufferAttribute(p, Math.floor(r() * p.count)).applyMatrix4(M4); dots.push(v.x, v.y, v.z); } return; }
      const e = geo('edge' + o.geometry.uuid, () => new THREE.EdgesGeometry(o.geometry, 26)).attributes.position; for (let i = 0; i < e.count; i++) { v.fromBufferAttribute(e, i).applyMatrix4(M4); seg.push(v.x, v.y, v.z); } });
    const lp = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1e3), fp = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1e3), lc = new THREE.Color(0xa8ecff).lerp(new THREE.Color(D.glow), 0.25);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const lm = new THREE.LineBasicMaterial({ color: lc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), lines = new THREE.LineSegments(lg, lm); g.add(lines);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dots.length ? dots : [0, -9, 0], 3)); const dm = new THREE.PointsMaterial({ color: lc, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), dotted = new THREE.Points(dg, dm); g.add(dotted);
    // the edge of the filling as it rises, a rim of light round the foot, and its light on the water
    const scan = K.mesh(geo('scan', () => new THREE.RingGeometry(3.4, 4.7, 64).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x9ff2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), 0, 0, 0, false); g.add(scan);
    const rim = K.mesh(geo('rim', () => new THREE.TorusGeometry(4.56, 0.045, 8, 96).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: D.glow, toneMapped: false, transparent: true, opacity: 0 }), 0, -0.2, 0, false); g.add(rim);
    const pool = K.mesh(poolGeo(), new THREE.MeshBasicMaterial({ map: K.glowTex(), color: D.glow, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, -0.58, 0, false); pool.scale.setScalar(21); pool.renderOrder = 2; g.add(pool);
    const light = K.glow(D.glow, 9, 0); light.position.y = 1.7; g.add(light);
    for (const [o, pl] of [[solid, fp], [lines, lp], [dotted, lp]]) { (o.userData.clip || (o.userData.clip = [])).push(pl); (world.clipObjs || (world.clipObjs = new Set())).add(o); }
    add('void', g, m.beat, LINEB + 0.6, false); world.boxes.push({ x0: x - 3.6, x1: x + 3.6, z0: z - 3.6, z1: z + 3.6 }); world.solids.add(g, { name: 'island', most: 0.4 });
    S.isl.push({ g, x, z, y, b: m.beat, solid, lm, dm, lp, fp, scan, rim, pool, light, warm: new THREE.Color(D.glow) });
  }
  // the lanterns afloat, in loose drifts: near the way few, further out more
  const n = low ? 70 : 150, Q = [], ms = mids(VOID - 0.5, Math.min(end, ISLE + 0.4)); if (!ms.length) return;
  for (let t = 0; t < n * 12 && Q.length < n; t++) { const m = ms[Math.floor(r() * ms.length)], sd = r() < 0.5 ? -1 : 1, lat = 2.6 + Math.pow(r(), 0.8) * 19, cx = m.x + PX * sd * lat, cz = m.z + PZ * sd * lat, k = 1 + Math.floor(r() * 4);
    for (let i = 0; i < k && Q.length < n; i++) { const x = cx + (r() - 0.5) * 4.4, z = cz + (r() - 0.5) * 4.4; if (distToPath(P, x, z) < 1.9 || Q.some(q => Math.hypot(q.x - x, q.z - z) < 1.7) || S.isl.some(q => Math.hypot(q.x - x, q.z - z) < 5.8) || world.boxes.some(b => x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8)) continue;
      Q.push({ ...world.solids.round(x, z, 0.42, { y: Y, name: 'lantern afloat' }), ph: r() * 6.28, a: r() * 6.28, s: 0.78 + r() * 0.36, b: m.beat - 1.2 - 6 * Math.pow(Math.max(0, m.beat - VOID) / (ISLE - VOID), 1.5) + r() * 2.6 + lat * 0.05, lit: 0, sp: 0.4 + r() * 0.5 }); } }
  const pm = paperMat(K); pm.color.setRGB(1, 1, 1); const im = new THREE.InstancedMesh(paperGeo(), pm, Q.length), fm = new THREE.InstancedMesh(frameGeo(), K.mat(0x6a4634, { r: 0.8 }), Q.length), pl = new THREE.InstancedMesh(poolGeo(), poolMat(K, 0.42), Q.length);
  pl.renderOrder = 3; for (const o of [im, fm, pl]) { o.frustumCulled = false; o.castShadow = false; for (let i = 0; i < Q.length; i++) o.setColorAt(i, DIM); add('void', o, VOID, 6, false); } for (let i = 0; i < Q.length; i++) fm.setColorAt(i, new THREE.Color(1, 1, 1));
  S.lan = { Q, im, fm, pl, y: Y };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), BLACK = new THREE.Color(0, 0, 0);
const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export function memoryUpdate(F, t, beat, dt) {
  const S = F.mem; if (!S) return; const tap = Math.exp(-Math.max(0, t - S.t0) * 3.2); let best = null, bd = 1e9;
  for (const I of S.isl) { if (!I.g.visible) continue; const u = beat - I.b, d = sm((u + LINEB) / 1.8), f = sm((u + FILLB) / FILLD), fade = 1 - sm((u + FILLB - 0.9) / 2.2), y = I.y;
    I.lp.constant = y - 0.7 + d * (TALL + 0.8); I.fp.constant = f >= 1 ? 1e3 : y - 0.75 + f * (TALL + 0.8); I.solid.visible = f > 0;
    I.lm.opacity = 0.8 * fade * (d > 0 ? 1 : 0); I.dm.opacity = 0.9 * fade; I.lm.visible = I.dm.visible = fade > 0.01;
    I.scan.position.y = -0.7 + f * (TALL + 0.8); I.scan.material.opacity = f > 0 && f < 1 ? 0.55 * (1 - f) : 0; I.scan.visible = f > 0 && f < 1;
    const near = Math.exp(-Math.pow((u - 0.5) / 5, 2)), k = f * (0.8 + 0.12 * Math.sin(t * 1.4 + I.x)); I.rim.material.opacity = 0.25 * d + 0.75 * f; I.pool.material.opacity = 0.1 * d + (0.42 + 0.3 * tap * near) * k; I.light.material.opacity = (0.16 + 0.2 * tap * near) * k;
    if (Math.abs(u) < bd) { bd = Math.abs(u); best = I; I.k = f; } }
  if (best && F.deep) F.deep.material.uniforms.uWarm.value.set(best.x, best.z, 0, 0.7 * best.k);
  const L = S.lan; if (!L || !L.im.visible) return;
  L.Q.forEach((q, i) => { const up = Math.sin(t * q.sp * 1.6 + q.ph) * 0.05, x = q.x + Math.sin(t * 0.13 * q.sp + q.ph) * 0.35, z = q.z + Math.cos(t * 0.11 * q.sp + q.ph) * 0.35; q.lit = sm((beat - q.b) / 0.9); const fl = q.lit * (0.94 + 0.06 * Math.sin(t * 7 + q.ph * 9)), near = tap * Math.exp(-Math.abs(beat - q.b - 1) / 3) * 0.35;
    _q.setFromEuler(_e.set(Math.sin(t * q.sp + q.ph) * 0.03, q.a + Math.sin(t * 0.1 + q.ph) * 0.4, Math.cos(t * q.sp * 0.8 + q.ph) * 0.03)); _m.compose(_v.set(x, L.y + up, z), _q, _s.setScalar(q.s)); L.im.setMatrixAt(i, _m); L.fm.setMatrixAt(i, _m); L.im.setColorAt(i, _c.copy(DIM).lerp(LIT, fl).multiplyScalar(1 + near));
    _m.compose(_v.set(x, L.y + 0.02, z), _q.identity(), _s.setScalar(6.2 * q.s)); L.pl.setMatrixAt(i, _m); L.pl.setColorAt(i, _c.setRGB(1, 1, 1).lerp(BLACK, 1 - fl)); });
  L.im.instanceMatrix.needsUpdate = L.fm.instanceMatrix.needsUpdate = L.pl.instanceMatrix.needsUpdate = L.im.instanceColor.needsUpdate = L.pl.instanceColor.needsUpdate = true;
}
export function memoryTap(F, t) { if (F.mem) F.mem.t0 = t; }
