// The key picture of the game (2026-12-22, second version): the pink line runs from her room over small worlds that stand
// in still water (the canyon, the snow, the meadow); her father's amber line comes over the hill of red lilies and the
// bamboo pool; they meet under the cherries of the shrine and go on side by side to the pillar of light. The sky goes
// from the evening on the left through the northern lights to the stars on the right (Jerry 2026-12-22 12:47).
// Built from the game's own models. It is no screenshot: the worlds stand side by side here and nowhere in the level.
// Drawn many times with the sun, the sky's light, the lens and the pixel grid moved a little each time, and averaged:
// that gives the soft shadows, the shade in the corners, the smooth edges. See render.cjs.
import * as THREE from 'three';
import * as W from '../../game/v3/world.js';
import { curtainGeo, windowGeo, craft } from '../../game/v3/zone_morning.js';
import { rockFinish, groundFinish, cliffGeo, crackGeo, driftGeo } from '../../game/v3/zone_canyon.js';
import { snowFinish } from '../../game/v3/zone_snowland.js';
import { spireGeos } from '../../game/v3/zone_meadow.js';
import { arch, floatIslet } from '../../game/v3/zone_isle.js';
import { makeLantern } from '../../game/v3/zone_memory.js';
import { geos as hillGeos, leafM, plumeM, lilyM } from '../../game/v3/zone_launch.js';
import { pyramid } from '../../game/v3/zone_stars.js';
import { VIEWS } from './views.js';

const K = W.__makers, { rng, rbox } = W;
const Q = new URLSearchParams(location.search), PW = +Q.get('w') || 1600, PH = +Q.get('h') || 900, V = VIEWS[Q.get('v') || 'wide'], SM = +Q.get('sm') || 2048;
const C = (h) => new THREE.Color(h), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(PW, PH, false); document.body.append(R.domElement);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.autoClear = true;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(V.fov, PW / PH, 2, 9000);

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
const WAY = V.pink, WAY2 = V.amber;
const near1 = (W0, x, z, d) => { for (let i = 1; i < W0.length; i++) { const [a, b] = [W0[i - 1], W0[i]]; if (x > a[0] - d && x < b[0] + d && z > a[1] - d && z < b[1] + d) return true; } return false; };
const nearWay = (x, z, d) => near1(WAY, x, z, d) || near1(WAY2, x, z, d);
const clear = (P, d) => (x, z) => !nearWay(P.g.position.x + x, P.g.position.z + z, d);
function lineOf(WY, m) { // one body: the outline of the way, raised
  const h = LW / 2, L = [], M = []; const n = WY.length;
  for (let i = 0; i < n; i++) { const p = WY[i], a = WY[Math.max(0, i - 1)], b = WY[Math.min(n - 1, i + 1)], dir = (u, v) => Math.abs(v[0] - u[0]) > 1e-6 ? 'x' : 'z', din = i ? dir(a, p) : null, dout = i < n - 1 ? dir(p, b) : null;
    if (!din) { dout === 'z' ? (L.push([p[0] + h, p[1] - h]), M.push([p[0] - h, p[1] - h])) : (L.push([p[0] - h, p[1] - h]), M.push([p[0] - h, p[1] + h])); }
    else if (!dout) { din === 'z' ? (L.push([p[0] + h, p[1] + h]), M.push([p[0] - h, p[1] + h])) : (L.push([p[0] + h, p[1] - h]), M.push([p[0] + h, p[1] + h])); }
    else { L.push([p[0] + h, p[1] - h]); M.push([p[0] - h, p[1] + h]); } }
  const sh = new THREE.Shape([...L, ...M.reverse()].map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: LW, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const line = new THREE.Mesh(g, m); line.position.y = 0.012; line.castShadow = line.receiveShadow = true; S.add(line);
}
lineOf(WAY, new THREE.MeshStandardMaterial({ color: V.pinkC, emissive: V.pinkE, emissiveIntensity: V.pinkI, roughness: 0.5 }));
lineOf(WAY2, new THREE.MeshStandardMaterial({ color: V.amberC, emissive: V.amberE, emissiveIntensity: V.amberI, roughness: 0.5 }));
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

// ------------------------------------------------------------ 7. the hill of red lilies: it rises away from the amber line, so its flowers face the eye
{ const [hx, hz] = V.hill, B = 20, P = new Place(0, 0); P.g.position.set(hx, 0, hz);
  P.box(B + 0.5, 1.0, B + 0.5, 0xfff6f0, 0, SEA + 0.1, 0, { r: 0.16, m: { roughness: 0.6 } });
  const vn = (x, z) => { const h = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lx = WAY2[0][0] - hx;
  const H = (x, z) => sm(1.0, 12, x - lx) * (5.4 + 1.5 * Math.sin(z * 0.28 + 0.6)) + sm(1.2, 5, x - lx) * (vn(x * 0.4, z * 0.4) - 0.4) * 1.1 + sm(1.4, 5, lx - x) * 0.7 * vn(x * 0.5 + 9, z * 0.5);
  const n = 90, p = [], c = [], ix = [], col = new THREE.Color(), G = [C(0x3d3a3a), C(0x6d5148), C(0x4a5a3c)];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = (i / n - 0.5) * B, z = (j / n - 0.5) * B; p.push(x, H(x, z), z); const a = vn(x * 0.7, z * 0.7), b = vn(x * 2.6 + 4, z * 2.6); col.copy(G[2]).lerp(G[1], sm(0.35, 0.7, a)).lerp(G[0], b * 0.5); c.push(col.r, col.g, col.b); if (i < n && j < n) { const k = i * (n + 1) + j; ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); P.mesh(g, std(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0);
  // its cut sides: beds of earth, each a little darker or lighter
  { const q = [], k = [], t = [], bed = [0x5e3b44, 0x744a4a, 0x54343f, 0x835750, 0x67404a, 0x492d3a].map(C), rows = 26; const side = (f) => { for (let i = 0; i < n; i++) for (let m = 0; m < rows; m++) { const pt = (a, b) => { const [x, z] = f(a / n), y1 = H(x, z), y = -1.35 + (y1 + 1.35) * b / rows; return [x, y, z]; }, A = pt(i, m), D = pt(i + 1, m), E = pt(i + 1, m + 1), F = pt(i, m + 1), s0 = q.length / 3; q.push(...A, ...D, ...E, ...F); for (const [x, y, z] of [A, D, E, F]) { const w = y * 1.5 + 0.7 * vn((x + z) * 0.35, 2) + 0.12 * vn((x + z) * 2, y * 2); const o = bed[((Math.floor(w) % 6) + 6) % 6]; const e = 0.8 + 0.35 * vn((x - z) * 1.9, y * 3) ; k.push(o.r * e, o.g * e, o.b * e); } t.push(s0, s0 + 1, s0 + 2, s0, s0 + 2, s0 + 3); } };
    const h = B / 2 - 0.001; side(u => [-h, (0.5 - u) * B]); side(u => [(u - 0.5) * B, -h]); side(u => [h, (u - 0.5) * B]); side(u => [(0.5 - u) * B, h]);
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); e.setIndex(t); e.computeVertexNormals(); P.mesh(e, std(0xffffff, { vertexColors: true, side: 2, roughness: 0.95 }), 0, 0, 0); }
  const HG = hillGeos(r), free0 = clear(P, 0.9), free = (x, z) => free0(x, z) && !(x < lx && x > lx - 2.2 && z > WAY2[0][1] - hz - 1.5), M = new THREE.Matrix4(), qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const grow = (gs, m, N, ok, size, cast) => { const L = gs.map(() => []); for (let i = 0, k = 0; k < N && i < N * 30; i++) { const x = (r() - 0.5) * (B - 0.5), z = (r() - 0.5) * (B - 0.5); if (!free(x, z) || r() > ok(x, z)) continue; const s = size * (0.8 + 0.45 * r()); L[r() * gs.length | 0].push(M.compose(new THREE.Vector3(x, H(x, z) - 0.03, z), qt.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(s, s, s)).clone()); k++; }
    gs.forEach((q, i) => { const im = new THREE.InstancedMesh(q, m, L[i].length); L[i].forEach((a, j) => im.setMatrixAt(j, a)); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; P.g.add(im); }); };
  const drift = (x, z) => vn(x * 0.24 + 3.3, z * 0.24 + 1.1);
  grow(HG.grass, leafM(), 2600, () => 1, 1.0, false);
  grow(HG.susuki, plumeM(), V.susuki, (x, z) => sm(0.5, 0.36, drift(x, z)) * (0.25 + 0.75 * sm(2, 7, Math.abs(x - lx))), 1.25, true);
  { const lm = lilyM().clone(); lm.onBeforeCompile = lilyM().onBeforeCompile; lm.emissiveIntensity = 0.55; grow([HG.lily], lm, V.lilies, (x, z) => sm(0.40, 0.54, drift(x, z)), 1.75, true); }
  V.hilltop?.(P, K, r, W, H);
}
// ------------------------------------------------------------ 8. the bamboo pool
{ const P = new Place(2, 1); P.box(T + 0.5, 1.0, T + 0.5, 0xfff6f0, 0, SEA + 0.1, 0, { r: 0.16, m: { roughness: 0.6 } }); P.box(T, 1.2, T, 0x4b6a48, 0, -0.75, 0, { r: 0.1 }); const free = clear(P, 0.9);
  for (const [w, d, x, z] of [[T, 0.42, 0, T / 2 - 0.21], [T, 0.42, 0, 0.21 - T / 2], [0.42, T, T / 2 - 0.21, 0], [0.42, T, 0.21 - T / 2, 0]]) P.box(w, 0.36, d, 0x7fa05c, x, -0.14, z, { r: 0.08 });
  { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), q = g.createRadialGradient(420, 520, 40, 512, 512, 760); q.addColorStop(0, '#4fae8c'); q.addColorStop(0.45, '#2b8069'); q.addColorStop(1, '#0f4a45'); g.fillStyle = q; g.fillRect(0, 0, 1024, 1024);
    g.lineWidth = 2; for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 1024; for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(205,255,232,${0.16 - k * 0.045})`; g.beginPath(); g.ellipse(x, y, 16 + k * 17, 14 + k * 15, 0, 0, 7); g.stroke(); } } for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(190,255,225,${r() * 0.07})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 70, 4 + r() * 9, -0.75, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = P.mesh(new THREE.PlaneGeometry(T - 0.5, T - 0.5).rotateX(-Math.PI / 2), std(0xffffff, { map: t, roughness: 0.14, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 }), 0, -0.1, 0); m.castShadow = false; }
  const ct = W.bambooTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; const cg = new THREE.CylinderGeometry(0.62, 1, 1, 9, 4, true).translate(0, 0.5, 0), CC = [0x86b454, 0x9cc45e, 0x6e9c48, 0xb2cc6c].map(C), cu = [], cards = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (let i = 0; i < 1500 && cu.length < V.culms; i++) { const x = (r() - 0.5) * (T - 1.6), z = (r() - 0.5) * (T - 1.6); if (x < 3.0 + 1.5 * Math.sin(z * 0.6) || cu.some(o => Math.hypot(o.x - x, o.z - z) < 0.42)) continue; const h = 6.2 + r() * 3.6, a = r() * 6.28, l = 0.02 + r() * 0.07, rc = 0.1 + r() * 0.05;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, -0.2, z), q.setFromEuler(e.set(Math.cos(a) * l, r() * 6, Math.sin(a) * l)), new THREE.Vector3(rc, h, rc)); cu.push({ x, z, m, c: CC[r() * 4 | 0] });
    for (let k = 0; k < 11; k++) { const hy = 0.36 + 0.64 * (k + r()) / 11, pt = v.set(0, hy, 0).applyMatrix4(m).clone(), s = 1.25 + r() * 0.75; cards.push({ m: new THREE.Matrix4().compose(pt, q.setFromEuler(e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5, 'YXZ')), new THREE.Vector3(s, s, s)), c: 0.75 + 0.45 * hy }); } }
  const inst = (g, m, L, f) => { const im = new THREE.InstancedMesh(g, m, L.length); L.forEach((o, i) => { im.setMatrixAt(i, o.m); if (o.c !== undefined) im.setColorAt(i, f ? f(o.c) : o.c); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; P.g.add(im); return im; };
  inst(cg, std(0xffffff, { map: ct, roughness: 0.5 }), cu);
  { const p = [], n = [], c = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, el = 0.35 - 0.5 * ((i * 0.618) % 1), o = 0.10 + 0.34 * ((i * 0.37) % 1), L = 0.36 + 0.2 * ((i * 0.77) % 1), w = 0.034, dx = Math.cos(a), dz = Math.sin(a), y0 = 0.32 * (((i * 0.291) % 1) - 0.5), A = [dx * o, y0 + el * o, dz * o], T1 = [dx * (o + L * 0.85), y0 + el * o - L * 0.55, dz * (o + L * 0.85)], mid = A.map((q, k) => q + (T1[k] - q) * 0.4 + (k === 1 ? 0.05 : 0)), B1 = [mid[0] - dz * w, mid[1], mid[2] + dx * w], B2 = [mid[0] + dz * w, mid[1], mid[2] - dx * w], sh = 0.72 + 0.5 * ((i * 0.53) % 1);      // a bough: narrow blades hanging out from it
      for (const q of [A, B1, T1, A, T1, B2]) { p.push(...q); v.set(q[0], 0.55 + q[1], q[2]).normalize(); n.push(v.x, v.y, v.z); c.push(sh * 0.46, sh * 0.80, sh * 0.27); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); inst(g, std(0xffffff, { vertexColors: true, side: 2, roughness: 0.7, emissive: 0x86b840, emissiveIntensity: 0.14 }), cards, k => new THREE.Color(k, k, k)); }
  // pads and lotus: a few flowers open wide, standing over the water
  const pad = new THREE.CircleGeometry(1, 40, 0.22, Math.PI * 2 - 0.44).rotateX(-Math.PI / 2); { const p = pad.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, 0.05 * d * d * d); } pad.computeVertexNormals(); }
  const pm = std(0xffffff, { map: W.lilyPadTex(), roughness: 0.4, side: 2, emissive: 0x2c6a34, emissiveIntensity: 0.12 }), pt = W.lotusPetalTex(), LC = [[0xffffff, 0xffe0ea], [0xff8ab4, 0xff6c9e], [0xffd0e0, 0xff9cc0], [0xffb09a, 0xff9080]];
  for (const [x, z, s] of V.pads) P.mesh(pad, pm, x, -0.07, z, s, r() * 6.28);
  V.lotus.forEach(([x, z, s], i) => { const [a, b] = LC[i % 4], f = (c) => std(c, { map: pt, side: 2, roughness: 0.55, emissive: c, emissiveIntensity: 0.12 }), g = new THREE.Group(); for (const [n, l, w, u, c, y] of [[10, 0.44, 0.17, 0.5, a, 0], [9, 0.38, 0.16, 1.0, a, 0.02], [8, 0.29, 0.13, 1.8, b, 0.03]]) { const m = new THREE.Mesh(W.petalsGeoUV(n, l, w, u, 6), f(c)); m.position.y = y; m.rotation.y = n; g.add(m); } const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), std(0xffd24a, { emissive: 0xe0a020, emissiveIntensity: 0.5 })); m.position.y = 0.1; g.add(m); P.put(g, x, z, r() * 6, s, 0.05); });
  for (const [x, z, s] of V.greens) P.put(W.makeGreenCrystal(r), x, z, r() * 6, s, -0.15);
}
// ------------------------------------------------------------ 9. the lanterns on the dark water, lit
{ const P = new Place(0, 0), mat = (c, o = {}) => std(c, { roughness: o.r ?? 0.8 }), mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const LK = { mat, mesh, canvasTex, glowTex: W.glowTex, rng, glow: (c, s, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); q.scale.setScalar(s); return q; }, tween: (d, f) => f(1) };
  for (const [x, z, s] of V.lanterns) { const l = makeLantern(r, LK); l.react(); l.g.traverse(o => { if (o.isMesh && o.material.blending !== THREE.AdditiveBlending) o.castShadow = true; }); l.g.position.set(x, SEA + 0.02, z); l.g.rotation.y = r() * 1.2; l.g.scale.setScalar(s); P.g.add(l.g); }
}
V.extra?.(new Place(0, 0), K, r, W, { arch, floatIslet, pyramid, std, SEA, S, bulb, GLOW, snow: () => snowFinish(withWp(std(new THREE.Color(1.3, 1.34, 1.4), { roughness: 0.8, emissive: 0x86a8ff, emissiveIntensity: 0.12 }))) });

// petals from the cherries, carried off toward the light
{ const g = new THREE.CircleGeometry(0.14, 9); g.scale(1, 0.62, 1); const n = V.petals ?? 260, im = new THREE.InstancedMesh(g, std(0xffc2da, { side: 2, emissive: 0xff8fbe, emissiveIntensity: 0.35 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), [cx, cz] = [2 * PITCH + 1, 2 * PITCH - 2];
  for (let i = 0; i < n; i++) { const k = Math.pow(r(), 0.8) * 26, a = 0.35 * Math.sin(k * 0.3), x = cx + k * 0.12 + (r() - 0.5) * (4 + k * 0.35), z = cz + k + (r() - 0.5) * 4, y = 3.4 + k * 0.1 + 1.6 * Math.sin(k * 0.35 + 1) * a + (r() - 0.5) * (2.5 + k * 0.16); const s = 0.8 + r() * 0.9; im.setMatrixAt(i, M.compose(new THREE.Vector3(x, Math.max(0.3, y), z), q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(s, s, s))); }
  im.frustumCulled = false; S.add(im); }

// ------------------------------------------------------------ the sky, the pillar, the water
const SK = { uP: { value: new THREE.Vector3(...V.pillar) }, uEye: { value: new THREE.Vector3() }, uPil: { value: V.pil ?? 1 }, uStar: { value: 1 }, uRes: { value: new THREE.Vector2(PW, PH) }, uCalm: { value: new THREE.Vector4(...(V.calm || [0.5, 2, 0.1, 0.1])) }, uSS: { value: V.skyScale ?? 1 }, uPW: { value: V.pilW ?? 1 }, uPH: { value: V.pilH ?? 1.35 }, uCl: { value: V.cloud ?? 1 }, uAur: { value: V.aurora ?? 1 }, uAz: { value: new THREE.Vector2(Math.atan2(V.look[2] - V.eye[2], V.look[0] - V.eye[0]), Math.atan(Math.tan(V.fov * Math.PI / 360) * PW / PH)) }, uBand: { value: new THREE.Vector2(...V.band) } };
const SKYF = `
  uniform vec3 uP, uEye; uniform vec2 uRes; uniform vec4 uCalm; uniform vec2 uAz, uBand; uniform float uPil, uStar, uSS, uPW, uPH, uCl, uAur;
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 7; i++) { s += a * vn(p); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.7; a *= 0.5; } return s; }
  float bank(float az, float base, float amp, float f, float sd) {      // the height of a bank of cumulus: round heads on round heads
    float x = az * f + sd, h = 0.0, a = 1.0; for (int i = 0; i < 5; i++) { float c = floor(x), m = 0.0; for (float k = -1.0; k <= 1.0; k++) { float q = c + k, o = q + 0.5 + 0.35 * (h21(vec2(q, sd + float(i))) - 0.5), w = 0.62, t = clamp(1.0 - pow((x - o) / w, 2.0), 0.0, 1.0); m = max(m, sqrt(t) * (0.35 + 0.65 * h21(vec2(q * 1.7, sd + 9.0 + float(i))))); } h += a * m; x = x * 2.17 + 1.3; a *= 0.44; }
    return base + amp * h * (0.18 + 1.0 * pow(vn(vec2(az * f * 0.55 + sd, 4.0)), 1.4)); }
  float ray(float x, float sd) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h21(vec2(i, sd)), h21(vec2(i + 1.0, sd)), f); }
  // one curtain of the northern lights: w across the picture, e up; its hem winds, its rays stand up from the hem
  vec3 curtain(float w, float e, float sd, float y0, float H, float k) {
    float hem = y0 + 0.020 * sin(w * 5.5 + sd) + 0.010 * sin(w * 13.0 + sd * 2.3), v = (e - hem) / H; if (v < -0.05 || v > 1.0) return vec3(0.0);
    float x = w + 0.05 * sin(w * 9.0 + sd) + 0.035 * v * sin(w * 4.0 + sd), rays = 0.5 * ray(x * 42.0, sd) + 0.32 * ray(x * 110.0, sd + 1.0) + 0.18 * ray(x * 260.0, sd + 2.0); rays = 0.25 + 0.75 * smoothstep(0.2, 0.85, rays);
    float I = smoothstep(-0.02, 0.05, v) * (1.15 * exp(-v * 5.0) + 0.55 * exp(-v * 1.6) * smoothstep(1.0, 0.45, v)) * rays, band = 0.35 + 0.65 * smoothstep(0.25, 0.7, vn(vec2(w * 4.2 + sd, sd)));
    vec3 c = mix(vec3(0.10, 1.0, 0.36), vec3(0.02, 0.72, 0.50), smoothstep(0.02, 0.24, v)); c = mix(c, vec3(0.50, 0.24, 1.0), smoothstep(0.2, 0.46, v)); c = mix(c, vec3(1.0, 0.22, 0.62), smoothstep(0.42, 0.8, v)); return c * I * band * k; }
  vec3 skyC(vec3 d) {
    float e = d.y, az = atan(d.z, d.x); vec3 pd = uP - uEye; float paz = atan(pd.z, pd.x), da = az - paz;
    float w = (az - uAz.x) / uAz.y, u = max(e, 0.0) * uSS, wb = w + 0.05 * sin(e * 14.0 + 1.0);      // w: -1 the picture's left edge, 1 its right
    float eve = smoothstep(uBand.x + 0.26, uBand.x - 0.30, wb), cos_ = smoothstep(uBand.y - 0.24, uBand.y + 0.30, wb), nor = clamp(1.0 - eve - cos_, 0.0, 1.0);
    // the evening
    vec3 c1 = mix(vec3(1.10, 0.62, 0.46), vec3(0.98, 0.43, 0.54), smoothstep(0.0, 0.16, u)); c1 = mix(c1, vec3(0.62, 0.30, 0.68), smoothstep(0.10, 0.36, u)); c1 = mix(c1, vec3(0.20, 0.15, 0.50), smoothstep(0.3, 0.72, u)); c1 = mix(c1, vec3(0.07, 0.06, 0.27), smoothstep(0.6, 1.1, u));
    // the night under the northern lights
    vec3 c2 = mix(vec3(0.10, 0.32, 0.42), vec3(0.035, 0.10, 0.27), smoothstep(0.0, 0.32, u)); c2 = mix(c2, vec3(0.020, 0.030, 0.13), smoothstep(0.3, 0.9, u));
    // the stars of the last flight: blue and violet clouds of light in the dark
    vec2 np = vec2(w * 1.7, e * 4.4); float n1 = fbm(np * 1.5 + 2.0), n2 = fbm(np * 2.3 + vec2(n1 * 1.6, 9.0)), n3 = fbm(np * 5.0 + n2 * 2.0);
    vec3 c3 = mix(vec3(0.030, 0.026, 0.13), vec3(0.012, 0.012, 0.055), smoothstep(0.0, 0.7, u)); c3 += vec3(0.10, 0.12, 0.60) * pow(smoothstep(0.32, 0.82, n1), 1.5) * (0.5 + 0.9 * n3) + vec3(0.40, 0.075, 0.42) * pow(smoothstep(0.40, 0.90, n2), 1.7) * (0.4 + 0.9 * n3) + vec3(0.50, 0.46, 0.9) * pow(smoothstep(0.54, 0.85, n1 * 0.5 + n3 * 0.55), 2.0) * 0.8; c3 += vec3(0.16, 0.07, 0.24) * exp(-u * 5.0);
    vec3 hor = vec3(1.02, 0.60, 0.50) * eve + vec3(0.10, 0.34, 0.42) * nor + vec3(0.17, 0.10, 0.30) * cos_;
    vec3 c = c1 * eve + c2 * nor + c3 * cos_;
    vec2 sc = (gl_FragCoord.xy / uRes - uCalm.xy) / uCalm.zw; float calm = 1.0 - 0.93 * smoothstep(1.35, 0.8, length(sc));      // (calm: no stars where the name is set)
    c += (curtain(w, e, 2.0, 0.052, 0.20, 0.80) + curtain(w + 0.13, e, 5.2, 0.078, 0.17, 0.42) + curtain(w - 0.2, e, 8.4, 0.036, 0.15, 0.34)) * uAur * smoothstep(uBand.x - 0.30, uBand.x + 0.22, w) * smoothstep(uBand.y + 0.36, uBand.y - 0.16, w) * (0.55 + 0.45 * calm);
    // stars: few in the evening, crowds of them on the right
    float dens = 0.30 * eve * smoothstep(0.2, 0.6, u) + 0.65 * nor * smoothstep(0.05, 0.4, u) + 1.0 * cos_ * smoothstep(-0.01, 0.10, e); vec2 sp = vec2(az * 60.0, e * 62.0) * 1.15;
    for (float k = 0.0; k < 4.0; k++) { vec2 q = sp * (1.0 + k * 0.85) + k * 17.0, i = floor(q), f = fract(q) - 0.5; float h = h21(i), m = step(1.0 - (0.13 + 0.06 * k * cos_) * dens, h), r0 = length(f - 0.3 * vec2(h21(i + 3.0) - 0.5, h21(i + 7.0) - 0.5)); float b = pow(h21(i + 11.0), 9.0); c += uStar * calm * m * (0.3 + 3.2 * b) * smoothstep((0.06 + 0.06 * b) * (1.0 + k * 0.25), 0.0, r0) * mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.84, 0.9), h21(i + 5.0)); }
    // evening clouds on the left, thinning out toward the night; snow hills under the lights
    for (int i = 0; i < 3; i++) { float k = float(i), top = bank(az, 0.006, uCl * (k < 0.5 ? 0.088 : k < 1.5 ? 0.058 : 0.030) * (0.15 + 0.85 * smoothstep(uBand.x + 0.55, uBand.x - 0.5, w)), k < 0.5 ? 5.0 : k < 1.5 ? 7.5 : 11.0, 3.0 + k * 13.0), dd = top - e; if (e < -0.02) break;
      float m = smoothstep(0.0, 0.0022, dd), rim = exp(-max(dd, 0.0) * 70.0), tx = fbm(vec2(az * 26.0 + k * 5.0, e * 60.0));
      vec3 sh = mix(vec3(0.46, 0.25, 0.56), vec3(0.78, 0.36, 0.52), k * 0.5), li = vec3(1.20, 0.74, 0.60);
      vec3 cl = mix(sh, li, clamp(rim * 0.9 + (tx - 0.45) * 0.9 + 0.06, 0.0, 1.0)); cl = mix(cl, hor, smoothstep(0.022, -0.004, e) * 0.8); c = mix(c, cl, m * 0.94 * smoothstep(uBand.x + 0.42, uBand.x - 0.1, w)); }
    for (float k = 0.0; k < 2.0; k++) { float h = 0.004 + (0.052 - 0.024 * k) * vn(vec2(az * (9.0 + k * 8.0) + k * 7.0, 2.0)) * (0.7 + 0.3 * vn(vec2(az * 60.0, k))), m = smoothstep(h + 0.0012, h - 0.0012, e) * smoothstep(uBand.x - 0.1, uBand.x + 0.4, w); vec3 hc = mix(mix(vec3(0.055, 0.17, 0.26), vec3(0.025, 0.075, 0.15), k), mix(vec3(0.07, 0.045, 0.17), vec3(0.03, 0.02, 0.09), k), cos_); c = mix(c, mix(hc, hor, smoothstep(0.016, -0.004, e) * 0.55), m); }
    // the pillar and its light in the air
    float ds = length(pd.xz), pw = 2.0 * uPW / ds, s = abs(sin(da)) * step(0.0, cos(da)) + 9.0 * step(cos(da), 0.0), fall = exp(-u * uPH);
    c += uPil * (vec3(1.25, 1.18, 1.10) * 2.0 * smoothstep(pw, pw * 0.35, s) * fall + vec3(1.0, 0.66, 0.62) * 0.6 * exp(-s / (pw * 3.2)) * fall + vec3(1.0, 0.52, 0.46) * 0.20 * exp(-s * 6.5) * exp(-u * uPH * 1.6));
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
