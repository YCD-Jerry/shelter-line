// The key picture of the game (2026-12-22): one pink line runs from her room over a row of small worlds that stand in
// still water at dusk (the canyon, the snow, the meadow, the shrine, the crystals), toward the pillar of light.
// Built from the game's own models. It is no screenshot: the worlds stand side by side here and nowhere in the level.
// Drawn many times with the sun, the sky's light, the lens and the pixel grid moved a little each time, and averaged:
// that gives the soft shadows, the shade in the corners, the smooth edges. See render.cjs.
import * as THREE from 'three';
import * as W from '../../game/v3/world.js';
import { curtainGeo, windowGeo, craft } from '../../game/v3/zone_morning.js';
import { rockFinish, groundFinish, cliffGeo, crackGeo, driftGeo } from '../../game/v3/zone_canyon.js';
import { snowFinish } from '../../game/v3/zone_snowland.js';
import { spireGeos } from '../../game/v3/zone_meadow.js';
import { arch } from '../../game/v3/zone_isle.js';
import { VIEWS } from './views.js';

const K = W.__makers, { rng, rbox } = W;
const Q = new URLSearchParams(location.search), PW = +Q.get('w') || 1600, PH = +Q.get('h') || 900, V = VIEWS[Q.get('v') || 'wide'], SM = +Q.get('sm') || 2048;
const C = (h) => new THREE.Color(h), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(PW, PH, false); document.body.append(R.domElement);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.autoClear = true;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(V.fov, PW / PH, 1, 2000);

// ------------------------------------------------------------ places
const T = 15, PITCH = 16.8, SEA = -1.75;                       // a world's side, the way from one to the next, the water under the line's floor
const LW = 0.96;                                               // the line, a little wider than in the game: it has to carry the picture
const r = rng(20261222);
const shadow = (g, cast = true) => { g.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } if (m.isSprite) m.visible = false; }); return g; };
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, ...o });
const withWp = (m) => { const pre = m.onBeforeCompile, own = pre !== THREE.Material.prototype.onBeforeCompile;      // gives a material vWp, its place in the world (what waveMat does in the game)
  m.onBeforeCompile = (sh, q) => { if (own) pre.call(m, sh, q);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;'); }; m.customProgramCacheKey = () => 'wp'; return m; };
class Place { constructor(i, j) { this.g = new THREE.Group(); this.g.position.set(i * PITCH, 0, j * PITCH); S.add(this.g); }
  box(w, h, d, c, x, y, z, o = {}) { const m = new THREE.Mesh(o.r === 0 ? new THREE.BoxGeometry(w, h, d) : rbox(w, h, d, o.r ?? 0.1), c.isMaterial ? c : std(c, o.m)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.g.add(m); return m; }
  put(o, x, z, ry = 0, s = 1, y = 0) { const g = o.g || o; g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); shadow(g); this.g.add(g); return o; }
  mesh(g, m, x, y, z, s = 1, ry = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }
  // the slab: a pale foot in the water, the earth, the ground (its top at y 0)
  slab(top, earth, o = {}) { this.box(T + 0.5, 1.0, T + 0.5, 0xfff6f0, 0, SEA + 0.1, 0, { r: 0.16, m: { roughness: 0.6 } }); this.box(T, 1.2, T, earth, 0, -0.75, 0, { r: 0.1 }); return this.box(T, 0.34, T, top, 0, -0.17, 0, { r: 0.1, ...o }); } }
const scatter = (n, test, f) => { for (let i = 0, k = 0; k < n && i < n * 30; i++) { const x = (r() - 0.5) * (T - 0.7), z = (r() - 0.5) * (T - 0.7); if (test(x, z)) { f(x, z, k); k++; } } };

// ------------------------------------------------------------ the line's way: (x, z), only ever +x or +z, as in the game
const WAY = [[-4.6, -4.4], [-4.6, -0.6], [-1.9, -0.6], [-1.9, 14.2], [1.7, 14.2], [1.7, 29.6], [4.4, 29.6], [4.4, 34.6], [14.2, 34.6], [14.2, 36.6], [31.2, 36.6], [31.2, 49.0], ...V.last];
const nearWay = (x, z, d) => { for (let i = 1; i < WAY.length; i++) { const [a, b] = [WAY[i - 1], WAY[i]]; if (x > a[0] - d && x < b[0] + d && z > a[1] - d && z < b[1] + d) return true; } return false; };
const clear = (P, d) => (x, z) => !nearWay(P.g.position.x + x, P.g.position.z + z, d);
{ // one body: the outline of the way, raised
  const h = LW / 2, L = [], M = []; const n = WAY.length;
  for (let i = 0; i < n; i++) { const p = WAY[i], a = WAY[Math.max(0, i - 1)], b = WAY[Math.min(n - 1, i + 1)], dir = (u, v) => Math.abs(v[0] - u[0]) > 1e-6 ? 'x' : 'z', din = i ? dir(a, p) : null, dout = i < n - 1 ? dir(p, b) : null;
    if (!din) { dout === 'z' ? (L.push([p[0] + h, p[1] - h]), M.push([p[0] - h, p[1] - h])) : (L.push([p[0] - h, p[1] - h]), M.push([p[0] - h, p[1] + h])); }
    else if (!dout) { din === 'z' ? (L.push([p[0] + h, p[1] + h]), M.push([p[0] - h, p[1] + h])) : (L.push([p[0] + h, p[1] - h]), M.push([p[0] + h, p[1] + h])); }
    else if (din === 'z' && dout === 'x') { L.push([p[0] + h, p[1] - h]); M.push([p[0] - h, p[1] + h]); }
    else { L.push([p[0] + h, p[1] - h]); M.push([p[0] - h, p[1] + h]); } }
  const sh = new THREE.Shape([...L, ...M.reverse()].map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: LW, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const line = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xff7fb0, emissive: 0xff4f96, emissiveIntensity: 0.3, roughness: 0.5 })); line.position.y = 0.012; line.castShadow = line.receiveShadow = true; S.add(line);
}
const GLOW = W.glowTex(), lights = [];
const dot = (g, x, y, z, c, size, k = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.position.set(x, y, z); g.add(s); return s; };
const bulb = (g, x, y, z, s = 0.1, c = 0xffd28a) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(2.6) })); m.position.set(x, y, z); g.add(m); dot(g, x, y, z, 0xffa860, s * 9, 0.4); };

// ------------------------------------------------------------ 1. her room, one wall and the window
{ const P = new Place(0, 0), H = 6.4, A = T / 2; P.slab(0xd9a878, 0xe9c9bc);
  const cols = [0xdca674, 0xd39a68, 0xe3b184, 0xcf9362, 0xd8a16f]; for (let i = 0; i < 14; i++) { let z = -A; const w = T / 14; while (z < A - 0.01) { const L = Math.min(A - z, 2.6 + r() * 4.4); P.box(w - 0.035, 0.1, L - 0.035, cols[r() * 5 | 0], -A + (i + 0.5) * w, -0.035, z + L / 2, { r: 0, m: { roughness: 0.62 } }); z += L; } }
  const X = A - 0.16, wall = (z0, z1, y0, y1) => P.box(0.32, y1 - y0, z1 - z0, 0xf7d9d6, X, (y0 + y1) / 2, (z0 + z1) / 2, { r: 0 }), wz = -2.1, ww = 4.8;
  wall(-A, wz - ww / 2, 0, H); wall(wz + ww / 2, A, 0, H); wall(wz - ww / 2, wz + ww / 2, 0, 1.15); wall(wz - ww / 2, wz + ww / 2, 5.4, H);
  P.box(0.5, 0.24, T + 0.2, 0xffffff, X, H + 0.1, 0, { r: 0.07 }); P.box(0.12, 0.46, T, 0xffffff, X - 0.2, 0.25, 0, { r: 0.03 });
  { const w = craft(windowGeo(ww, 4.25)), g = new THREE.Group(), bb = new THREE.Box3().setFromObject(w); w.position.set(-(bb.min.x + bb.max.x) / 2, 1.15 - bb.min.y, 0); g.add(w);
    for (const s of [-1, 1]) { const c = craft(curtainGeo(5.2, s)), b = new THREE.Box3().setFromObject(c); c.scale.setScalar(0.94); c.position.set(s * 2.75 - (b.min.x + b.max.x) / 2, 0.4 - b.min.y * 0.94, 0.42); g.add(c); }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7, 10).rotateZ(Math.PI / 2), std(0xb98a4c, { metalness: 0.5, roughness: 0.4 })); rod.position.set(0, 5.45, 0.5); g.add(rod);
    g.rotation.y = -Math.PI / 2; g.position.set(X - 0.14, 0, wz); shadow(g); g.children.forEach((o, i) => { if (i === 1 || i === 2) { o.castShadow = false; o.material = o.material.clone(); o.material.side = 2; o.material.color.setRGB(1.5, 1.22, 1.2); } }); P.g.add(g); }
  V.room(P, K, r, { bulb, X, H, A, wz });
}
// ------------------------------------------------------------ 2. the canyon
{ const P = new Place(0, 1), g0 = P.slab(groundFinish(withWp(std(0xc86a40, { roughness: 0.95 }))), 0xa8502f); void g0;
  const rock = (c) => rockFinish(new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.92 }), { dust: 0xe39a68, dustK: 0.4, gain: 1.15 });
  const A = rock(0xc4522f), B = rock(0xd0653a), D = rock(0xb8482c);
  for (const [w, h, d, x, z, ry, s, m] of V.cliffs) P.mesh(cliffGeo(w, h, d, s), m === 1 ? B : A, x, -0.05, z, 1, ry);
  const cr = [crackGeo(3), crackGeo(8), crackGeo(15), crackGeo(21)];
  for (const [x, z, s] of V.boulders) P.mesh(cr[r() * 4 | 0], r() < 0.5 ? B : D, x, s * 0.42, z, [s * (0.9 + r() * 0.4), s, s * (0.9 + r() * 0.3)], r() * 6);
  scatter(26, clear(P, 1.0), (x, z) => { const s = 0.1 + r() * r() * 0.34; P.mesh(cr[r() * 4 | 0], r() < 0.5 ? B : D, x, s * 0.4, z, s, r() * 6); });
  for (const [x, z, s] of V.shrubs) P.put(W.makeShrub(r), x, z, r() * 6, s);
  { // a brook across it, over the edge into the sea
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0); for (const [t, c] of [[0, '#d8fbff'], [0.05, '#8fe9f4'], [0.14, '#3fcbe8'], [0.32, '#1ea6e0'], [0.5, '#1489d2'], [0.68, '#1ea6e0'], [0.86, '#3fcbe8'], [0.95, '#8fe9f4'], [1, '#d8fbff']]) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 1024);
    g.lineCap = 'round'; for (let i = 0; i < 260; i++) { const x = 14 + r() * 228, y = r() * 1024, L = 14 + r() * 90; g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.5})`; g.lineWidth = 1 + r() * 3.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (r() - 0.5) * 16, y + L * 0.3, x + (r() - 0.5) * 16, y + L * 0.7, x + (r() - 0.5) * 8, y + L); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const mt = (e) => std(0xffffff, { map: t, roughness: 0.16, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: e, side: 2 }), N = 60, A2 = T / 2 + 0.02, pos = [], uv = [], ix = [], mid = (x) => V.brook + 0.8 * Math.sin(x * 0.55 + 1) + 0.25 * Math.sin(x * 1.5), hw = (x) => 0.95 + 0.22 * Math.sin(x * 1.1 + 2) + 0.1 * Math.sin(x * 3.1);
    for (let i = 0; i <= N; i++) { const x = A2 - i / N * 2 * A2; for (const q of [0, 1]) { pos.push(x, 0.035, mid(x) + (q ? 1 : -1) * hw(x)); uv.push(q, -i / N * 2.2); } if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const G = (p, u, i) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(i); q.computeVertexNormals(); return q; };
    const m = P.mesh(G(pos, uv, ix), mt(0.34), 0, 0, 0); m.castShadow = false; if (m.geometry.attributes.normal.getY(0) < 0) { const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, 1); }
    // the fall: a sheet that thins into threads, its edges ragged
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512; const f = fc.getContext('2d'); for (let i = 0; i < 520; i++) { const u = (r() + r() + r()) / 3, x = 26 + u * 460 + (r() - 0.5) * 60, y0 = r() < 0.6 ? 0 : r() * 300, L = 200 + r() * 420, q = f.createLinearGradient(0, y0, 0, y0 + L), cc = ['120,226,244', '255,255,255', '64,190,236', '214,248,255'][r() * 4 | 0], o = 0.35 + r() * 0.5; q.addColorStop(0, `rgba(${cc},${o})`); q.addColorStop(0.7, `rgba(${cc},${o * 0.8})`); q.addColorStop(1, `rgba(${cc},0)`); f.fillStyle = q; f.fillRect(x, y0, 2 + r() * r() * 16, L); }
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8; const fallM = std(0xffffff, { map: ft, transparent: true, side: 2, roughness: 0.3, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.4, depthWrite: false });
    const zc = mid(-A2), w2 = hw(-A2); for (const [o, k0] of [[0, 1], [0.1, 0.9]]) { const p2 = [], u2 = [], i2 = []; for (let i = 0; i <= 16; i++) { const k = i / 16, y = 0.04 - k * k * (0.04 - SEA + 0.05), x = -A2 + 0.25 - (0.95 + o) * k; for (const q of [0, 1]) { p2.push(x, y + 0.01, zc + (q ? 1 : -1) * w2 * k0 * (1 + 0.06 * k)); u2.push(q ? 1 - o : o, 1 - k); } if (i < 16) { const j = i * 2; i2.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } P.mesh(G(p2, u2, i2), fallM, 0, 0, 0).castShadow = false; }
    const fm = std(0xffffff, { roughness: 1, emissive: 0xbfe6ff, emissiveIntensity: 0.25 }); for (let i = 0; i < 90; i++) { const q = r(), s0 = 0.06 + r() * 0.13; P.mesh(new THREE.IcosahedronGeometry(1, 2), fm, -A2 - 0.62 - r() * r() * 0.6, SEA + 0.0, zc + (r() - 0.5) * 2.5 * w2, [s0, s0 * 0.6, s0], q * 6); }
    for (let i = 0; i < 44; i++) { const x = (r() - 0.5) * (T - 1), sd = r() < 0.5 ? -1 : 1, s0 = 0.12 + r() * r() * 0.32; P.mesh(cr[r() * 4 | 0], r() < 0.5 ? B : D, x, s0 * 0.3, mid(x) + sd * (hw(x) + s0 * 0.5), s0, r() * 6); }
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * (T - 2), sd = r() < 0.5 ? -1 : 1, z = mid(x) + sd * (hw(x) + 0.75); if (clear(P, 0.9)(x, z)) P.put(W.makeShrub(r), x, z, r() * 6, 0.2 + r() * 0.16); }
  }
}
// ------------------------------------------------------------ 3. the snow
{ const P = new Place(0, 2), sm = snowFinish(withWp(std(new THREE.Color(1.3, 1.34, 1.4), { roughness: 0.8, emissive: 0x86a8ff, emissiveIntensity: 0.12 }))); P.slab(sm, 0xa9cdf2);
  const dm = snowFinish(withWp(std(new THREE.Color(1.3, 1.34, 1.4), { roughness: 0.8, vertexColors: true, transparent: true, emissive: 0x86a8ff, emissiveIntensity: 0.12 })));
  for (const [x, z, s, h] of V.drifts) { const o = P.mesh(driftGeo(3 + (x * 7 | 0)), dm, x, -0.03, z, [s, h, s], r() * 6); o.castShadow = true; }
  for (const [x, z, s] of V.pines) P.put(K.makePine(r, 1), x, z, 0, s, -0.05);
  for (const [x, z, s] of V.snowrocks) P.put(W.makeSnowRock(r), x, z, r() * 6, s, -0.05);
  for (const [x, z, s] of V.ice) P.put(W.makeCrystal(r), x, z, r() * 6, s, -0.05);
}
// ------------------------------------------------------------ 4. the meadow
{ const P = new Place(1, 2); P.slab(0x86bf4e, 0x9a6b45); const free = clear(P, 0.75);
  { const N = V.grass, bg = new THREE.BufferGeometry(), p = [], c = []; // a tuft of nine blades
    for (let i = 0; i < 9; i++) { const a = i * 2.4, R0 = 0.05 + 0.02 * i, w = 0.03, h = 0.2 + 0.13 * ((i * 0.618) % 1), lx = Math.cos(a) * 0.12, lz = Math.sin(a) * 0.12, x = Math.cos(a) * R0, z = Math.sin(a) * R0, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
      const q = [[x - sx, 0, z - sz], [x + sx, 0, z + sz], [x + lx * 0.5 + sx * 0.7, h * 0.6, z + lz * 0.5 + sz * 0.7], [x + lx * 0.5 - sx * 0.7, h * 0.6, z + lz * 0.5 - sz * 0.7], [x + lx * 1.3, h, z + lz * 1.3]];
      for (const [e, f, g] of [[0, 1, 2], [0, 2, 3], [3, 2, 4]]) for (const k of [e, f, g]) { p.push(...q[k]); const t = [0.86, 0.86, 1.02, 1.02, 1.22][k]; c.push(t, t, t * 0.92); } }
    bg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const im = new THREE.InstancedMesh(bg, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 1, emissive: 0x6aa030, emissiveIntensity: 0.12 }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), G = [C(0x7fbf45), C(0x95cf55), C(0x6cae40), C(0xa9d860)];
    scatter(N, free, (x, z, k) => { const pat = Math.sin(x * 0.9 + 1) * Math.cos(z * 0.8) * 0.5 + 0.5, s = (0.7 + r() * 0.6) * (0.75 + 0.5 * pat); im.setMatrixAt(k, M.compose(new THREE.Vector3(x, -0.02, z), q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(s, s, s))); im.setColorAt(k, G[r() * 4 | 0].clone().multiplyScalar(0.9 + 0.2 * pat)); });
    im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; P.g.add(im); }
  { const { stalk, bloom } = spireGeos(), n = V.spires, a = new THREE.InstancedMesh(stalk, std(0xffffff, { vertexColors: true, side: 2 }), n), b = new THREE.InstancedMesh(bloom, std(0xffffff, { vertexColors: true, side: 2 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), fam = [0xff8fc0, 0xffffff, 0xb58cff, 0xffb0d6, 0x8f7bff].map(C);
    scatter(n, (x, z) => free(x, z) && Math.sin(x * 0.8 + 2.2) + Math.cos(z * 0.9 + x * 0.3) > 0.55, (x, z, k) => { const s = 0.75 + r() * 0.6; M.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25)), new THREE.Vector3(s, s, s)); a.setMatrixAt(k, M); b.setMatrixAt(k, M); b.setColorAt(k, fam[clamp(Math.floor((Math.sin(x * 0.7) * 0.5 + 0.5) * 5 + (r() - 0.5)), 0, 4)]); });
    for (const o of [a, b]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; P.g.add(o); } }
  V.meadow(P, K, r, W);
}
// ------------------------------------------------------------ 5. the shrine under the cherries
{ const P = new Place(2, 2); P.slab(0xa9c46c, 0x96705a); V.shrine(P, K, r, W, { bulb, clear: clear(P, 0.9), scatter, std, C }); }
// ------------------------------------------------------------ 6. the crystals
{ const P = new Place(2, 3); P.slab(0x7a62c8, 0x4e3c96, { m: { roughness: 0.35 } }); V.crystals(P, K, r, W, { clear: clear(P, 0.9), scatter, std }); }

// petals from the cherries, carried off toward the light
{ const g = new THREE.CircleGeometry(0.14, 9); g.scale(1, 0.62, 1); const n = V.petals ?? 260, im = new THREE.InstancedMesh(g, std(0xffc2da, { side: 2, emissive: 0xff8fbe, emissiveIntensity: 0.35 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), [cx, cz] = [2 * PITCH - 3.5, 2 * PITCH - 5];
  for (let i = 0; i < n; i++) { const k = Math.pow(r(), 0.8) * 26, a = 0.35 * Math.sin(k * 0.3), x = cx + k * 0.12 + (r() - 0.5) * (4 + k * 0.35), z = cz + k + (r() - 0.5) * 4, y = 3.4 + k * 0.1 + 1.6 * Math.sin(k * 0.35 + 1) * a + (r() - 0.5) * (2.5 + k * 0.16); const s = 0.8 + r() * 0.9; im.setMatrixAt(i, M.compose(new THREE.Vector3(x, Math.max(0.3, y), z), q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(s, s, s))); }
  im.frustumCulled = false; S.add(im); }

// ------------------------------------------------------------ the sky, the pillar, the water
const SK = { uP: { value: new THREE.Vector3(...V.pillar) }, uEye: { value: new THREE.Vector3() }, uPil: { value: V.pil ?? 1 }, uStar: { value: 1 }, uRes: { value: new THREE.Vector2(PW, PH) }, uCalm: { value: new THREE.Vector4(...(V.calm || [0.5, 2, 0.1, 0.1])) }, uSS: { value: V.skyScale ?? 1 }, uPW: { value: V.pilW ?? 1 }, uPH: { value: V.pilH ?? 1.35 }, uCl: { value: V.cloud ?? 1 } };
const SKYF = `
  uniform vec3 uP, uEye; uniform vec2 uRes; uniform vec4 uCalm; uniform float uPil, uStar, uSS, uPW, uPH, uCl;
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 7; i++) { s += a * vn(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.7; a *= 0.5; } return s; }
  float bank(float az, float base, float amp, float f, float sd) {      // the height of a bank of cumulus: round heads on round heads
    float x = az * f + sd, h = 0.0, a = 1.0; for (int i = 0; i < 5; i++) { float c = floor(x), m = 0.0; for (float k = -1.0; k <= 1.0; k++) { float q = c + k, o = q + 0.5 + 0.35 * (h21(vec2(q, sd + float(i))) - 0.5), w = 0.62, t = clamp(1.0 - pow((x - o) / w, 2.0), 0.0, 1.0); m = max(m, sqrt(t) * (0.35 + 0.65 * h21(vec2(q * 1.7, sd + 9.0 + float(i))))); } h += a * m; x = x * 2.17 + 1.3; a *= 0.44; }
    return base + amp * h * (0.18 + 1.0 * pow(vn(vec2(az * f * 0.55 + sd, 4.0)), 1.4)); }
  vec3 skyC(vec3 d) {
    float e = d.y, az = atan(d.z, d.x); vec3 pd = uP - uEye; float paz = atan(pd.z, pd.x), da = az - paz;
    float near = exp(-da * da * 2.2), u = max(e, 0.0) * uSS;
    vec3 hor = mix(vec3(0.92, 0.44, 0.47), vec3(1.02, 0.66, 0.50), near);
    vec3 c = mix(hor, vec3(0.93, 0.40, 0.56), smoothstep(0.0, 0.13, u));
    c = mix(c, vec3(0.50, 0.26, 0.66), smoothstep(0.08, 0.27, u)); c = mix(c, vec3(0.145, 0.125, 0.47), smoothstep(0.2, 0.47, u)); c = mix(c, vec3(0.045, 0.045, 0.22), smoothstep(0.4, 0.85, u));
    // stars, few and clear, more of them higher up; a faint band of light among them
    vec2 sp = vec2(az * 60.0, e * 62.0) * 1.25; float up = smoothstep(0.14, 0.42, u); vec2 sc = (gl_FragCoord.xy / uRes - uCalm.xy) / uCalm.zw; float calm = 1.0 - 0.93 * smoothstep(1.35, 0.8, length(sc));      // (calm: no stars where the name is set)
    for (float k = 0.0; k < 2.0; k++) { vec2 q = sp * (1.0 + k * 1.3) + k * 17.0, i = floor(q), f = fract(q) - 0.5; float h = h21(i), m = step(0.86 - 0.05 * up, h), r0 = length(f - 0.3 * vec2(h21(i + 3.0) - 0.5, h21(i + 7.0) - 0.5)); float b = pow(h21(i + 11.0), 4.0); c += uStar * calm * up * m * (0.25 + 2.6 * b) * smoothstep(0.075 + 0.05 * b, 0.0, r0) * mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.9), h21(i + 5.0)); }
    float mw = fbm(vec2(az * 3.0 + e * 2.0, e * 5.0 - az * 1.2)); c += vec3(0.30, 0.16, 0.42) * smoothstep(0.45, 0.8, mw) * up * 0.55;
    // three banks of cloud on the horizon, lit from where the pillar stands
    for (int i = 0; i < 3; i++) { float k = float(i), top = bank(az, 0.012, uCl * (k < 0.5 ? 0.088 : k < 1.5 ? 0.058 : 0.030), k < 0.5 ? 5.0 : k < 1.5 ? 7.5 : 11.0, 3.0 + k * 13.0), dd = top - e; if (e < -0.02) break;
      float m = smoothstep(0.0, 0.0022, dd), rim = exp(-max(dd, 0.0) * 70.0), tx = fbm(vec2(az * 26.0 + k * 5.0, e * 60.0));
      vec3 sh = mix(vec3(0.40, 0.23, 0.56), vec3(0.70, 0.34, 0.54), k * 0.5), li = mix(vec3(1.02, 0.56, 0.58), vec3(1.22, 0.84, 0.66), near);
      vec3 cl = mix(sh, li, clamp(rim * 0.9 + (tx - 0.45) * 0.9 + 0.06, 0.0, 1.0)); cl = mix(cl, hor, smoothstep(0.022, -0.004, e) * 0.8); c = mix(c, cl, m * 0.94); }
    // the pillar and its light in the air
    float ds = length(pd.xz), w = 2.0 * uPW / ds, s = abs(sin(da)) * step(0.0, cos(da)) + 9.0 * step(cos(da), 0.0), fall = exp(-u * uPH);
    c += uPil * (vec3(1.25, 1.18, 1.10) * 2.0 * smoothstep(w, w * 0.35, s) * fall + vec3(1.0, 0.66, 0.62) * 0.6 * exp(-s / (w * 3.2)) * fall + vec3(1.0, 0.52, 0.46) * 0.20 * exp(-s * 6.5) * exp(-u * uPH * 1.6));
    return c; }`;
const eyeDir = `varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: SK, vertexShader: eyeDir, fragmentShader: SKYF + `varying vec3 vP; void main() { gl_FragColor = vec4(skyC(normalize(vP - uEye)), 1.0); }` })); sky.renderOrder = -100; sky.frustumCulled = false; S.add(sky);

const refl = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, depthBuffer: true }); const TM = new THREE.Matrix4(), vcam = new THREE.PerspectiveCamera();
const WU = { ...SK, tR: { value: refl.texture }, uTM: { value: TM }, uJ: { value: new THREE.Vector2() } };
const water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: WU, vertexShader: `uniform mat4 uTM; varying vec4 vS; varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vS = uTM * vec4(vP, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: SKYF + `uniform sampler2D tR; uniform vec2 uJ; varying vec4 vS; varying vec3 vP;
    float wv(vec2 p) { return fbm(p * vec2(0.55, 0.55)) * 0.6 + 0.4 * fbm(p * 1.9 + 7.0); }
    void main() { vec3 v = normalize(vP - cameraPosition); float dist = length(vP - cameraPosition), k = 1.0 / (1.0 + dist * 0.012);
      vec2 p = vP.xz; float e = 0.12, h = wv(p); vec2 n = vec2(wv(p + vec2(e, 0.0)) - h, wv(p + vec2(0.0, e)) - h) / e * 0.055 * k + uJ * 0.010;
      vec2 fw = normalize(v.xz), sd = vec2(-fw.y, fw.x); vec2 o = vec2(dot(n, sd), dot(n, fw));
      vec2 uv = vS.xy / vS.w + vec2(o.x * 0.30, o.y * 0.85) * (0.35 + 0.65 * k);
      vec3 c = texture2D(tR, clamp(uv, 0.001, 0.999)).rgb; float f = 0.02 + 0.98 * pow(1.0 - max(-v.y, 0.0), 5.0), F = mix(0.36, 1.0, smoothstep(0.0, 0.5, f));
      vec3 deep = mix(vec3(0.035, 0.075, 0.33), vec3(0.36, 0.20, 0.50), smoothstep(50.0, 260.0, dist));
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
