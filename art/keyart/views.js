import * as THREE from 'three';
// What stands where in the key picture, the camera and the light. The camera looks toward +x +z: +z runs to the right
// in the picture, +x to the left, both away from the eye.
const turn = (eye, yaw, pitch, L = 80) => { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; return [eye[0] + Math.cos(y) * Math.cos(p) * L, eye[1] - Math.sin(p) * L, eye[2] + Math.sin(y) * Math.cos(p) * L]; };      // yaw: 0 along +x, 90 along +z
const EYE = [-61.6, 34, -58.6];
const wide = {
  eye: EYE, look: turn(EYE, 45.4, 9.35), fov: 34.5, focus: 104, lens: 0.05,
  // the two ways, (x, z), only ever +x or +z, as in the game: hers from the room, her father's over the hill of lilies
  pink: [[-4.6, -4.4], [-4.6, -0.6], [-1.9, -0.6], [-1.9, 14.2], [1.7, 14.2], [1.7, 29.6], [4.4, 29.6], [4.4, 34.6], [14.2, 34.6], [14.2, 36.6], [32, 36.6], [32, 72], [74, 72], [74, 160]],
  amber: [[33.6, -9.5], [33.6, 70.4], [75.6, 70.4], [75.6, 160]],
  pinkC: 0xffa9ca, pinkE: 0xff7db0, pinkI: 0.34, amberC: 0xffbe62, amberE: 0xff9a30, amberI: 0.3,
  hill: [36, -3], lilies: 430, susuki: 105, culms: 62,
  pads: [[-3.2, -2.6, 0.95], [-4.6, -1.6, 0.7], [-2.2, 3.4, 0.8], [-5.0, 4.4, 1.0], [-5.6, -5.4, 0.8], [1.9, 1.2, 0.7], [-3.6, 5.6, 0.6], [2.0, -4.6, 0.75], [-2.0, -5.8, 0.6]],
  lotus: [[-3.9, -3.6, 2.1], [-4.0, 3.2, 2.3], [-2.4, 0.6, 1.7], [1.7, -2.4, 1.8], [-6.0, 1.0, 1.7]], greens: [[-5.4, -2.6, 0.62], [-5.6, 6.0, 0.8], [2.2, 5.4, 0.9]],
  lanterns: [[12, 6, 1.15], [15.5, 10.5, 1.3], [13, 14.5, 1.1], [19.5, 6.5, 1.2], [20.5, 13.5, 1.15], [16, 19.5, 1.2], [21, 20, 1.1], [17.5, 1, 1.25], [14, -5, 1.2], [20.5, -4.5, 1.1], [18, -11, 1.3], [12.5, -14, 1.15]],
  band: [-0.30, 0.42], aurora: 1.0, lamps: [[2, 9, 38, 0x3affb4, 22, 30], [40, 9, 60, 0x9a7bff, 26, 32]],
  extra(P, K, r, W, { arch, floatIslet, pyramid, SEA, S, std, bulb, GLOW, snow }) {
    const sh = (g) => { g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; if (o.isSprite) o.visible = false; }); return g; }, halo = (x, y, z, c, s, k) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, opacity: k, depthWrite: false, blending: THREE.AdditiveBlending })); q.position.set(x, y, z); q.scale.setScalar(s); P.g.add(q); };
    // a corner of her street at dusk, the windows lit
    { const [cx, cz] = this.street, box = (w, h, d, c, x, y, z, m) => P.box(w, h, d, c, cx + x, y, cz + z, { r: 0.06, m }), at = (o, x, z, ry, k) => { const g = sh(o.g || o); g.position.set(cx + x, 0.1, cz + z); g.rotation.y = ry; g.scale.setScalar(k); P.g.add(g); return g; };
      box(13.5, 1.0, 13.5, 0xfff6f0, 0, SEA + 0.1, 0, { roughness: 0.6 }); box(13, 1.4, 13, 0x4a4a62, 0, -0.65, 0); box(13, 0.12, 13, 0x5a5c70, 0, 0.03, 0); box(7.6, 0.24, 13, 0xb9b4b8, 2.7, 0.08, 0);
      for (let i = 0; i < 5; i++) box(0.22, 0.02, 1.5, 0xf6f0e6, -3.8, 0.1, -5.2 + i * 2.6); for (let i = 0; i < 4; i++) box(3.8, 0.02, 0.44, 0xf6f0e6, -3.9, 0.105, 4.0 + i * 0.75);
      for (const [x, z, w, d, two] of [[3.4, 3.1, 6.6, 6, true], [3.4, -3.3, 6.2, 6, false]]) { const g = at(W.makeHouse(r, w, d, two), x, z, -Math.PI / 2, 0.78); g.traverse(o => { if (!o.isMesh) return; const f = (m) => { if (!(m.emissiveMap && m.roughness < 0.2)) return m; const n = m.clone(); n.color.set(0xffc890); n.emissive = new THREE.Color(0xff9c44); n.emissiveMap = null; n.emissiveIntensity = 0.95; return n; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); }); }
      at(W.makePole(r), -0.75, 0.2, 0, 0.72); at(W.makeVending(r), 0.2, -0.3, -Math.PI / 2, 0.95); at(K.makeCherry(r, 1), -0.2, 5.4, 1, 0.66); at(W.makePlanter(r), 0.0, -4.4, -Math.PI / 2, 0.8);
      halo(cx - 0.6, 1.2, cz - 0.3, 0xdfeaff, 3.4, 0.35); }
    // Christmas: a round island of snow, far off on the left, its tree lit
    { const [cx, cz, k] = this.xmas, disc = (R, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.02, h, 72), m); o.position.set(cx, y, cz); o.castShadow = o.receiveShadow = true; P.g.add(o); }; disc(6.4 * k, 1.0, SEA + 0.1, std(0xfff6f0, { roughness: 0.6 })); disc(6.1 * k, 1.6, -0.75, std(0xa9cdf2)); disc(6.1 * k, 0.4, 0.1, snow());
      const T = sh(W.__makers.makeXmasTree(r).g); T.position.set(cx, 0.3, cz); T.rotation.y = 0.6; T.scale.setScalar(1.55 * k); P.g.add(T); for (const [a, b, c] of [[-3.6, 2.2, 0.8], [3.6, -2.4, 0.95], [2.6, 3.2, 0.6]]) { const g = sh(K.makePine(r, 1).g); g.position.set(cx + a * k, 0.2, cz + b * k); g.scale.setScalar(c * k); P.g.add(g); }
      for (let i = 0; i < 46; i++) { const y = 0.12 + 0.82 * i / 46, a = i * 2.4, R = 1.9 * (1 - y) + 0.12; bulb(P.g, cx + Math.cos(a) * R * 1.72 * k, 0.3 + y * 5.6 * 1.6 * k, cz + Math.sin(a) * R * 1.72 * k, 0.11 * k, [0xffd28a, 0xffb0a0, 0xffe6b0][i % 3]); }
      halo(cx, 9.0 * k, cz, 0xffe6a0, 6 * k, 0.9); halo(cx, 4.5 * k, cz, 0xffb060, 17 * k, 0.32); }
    // the ships going up from the evening, each with its trail of light
    for (const [az, dist, H, bend] of this.ships) { const a = az * Math.PI / 180, x0 = this.eye[0] + Math.cos(a) * dist, z0 = this.eye[2] + Math.sin(a) * dist, sx = -Math.sin(a), sz = Math.cos(a), n = 60, p = [], c = [], ix = [];
      for (let i = 0; i <= n; i++) { const t = i / n, y = t * H, o = bend * H * t * t, w = 1.5 * (0.35 + 0.65 * (1 - t)) , f = Math.pow(t, 1.7) * 1.5 + 0.05 * t; for (const q of [-1, 0, 1]) { p.push(x0 + sx * (o + q * w), y, z0 + sz * (o + q * w)); const k = q ? 0 : f; c.push(k, k * 0.74, k * 0.5); } if (i < n) { const j = i * 3; for (const m of [0, 1]) ix.push(j + m, j + m + 1, j + m + 3, j + m + 1, j + m + 4, j + m + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); o.frustumCulled = false; P.g.add(o);
      halo(x0 + sx * bend * H, H, z0 + sz * bend * H, 0xffe2b8, 17, 1); halo(x0 + sx * bend * H, H, z0 + sz * bend * H, 0xffffff, 6, 1); }
    // white birds over the water, each at its own beat of the wing
    { const [bx, by, bz, n, k] = this.birds, pos = [], tri = (...q) => { for (const v of q) pos.push(...v); }, m = std(0xffffff, { side: 2, roughness: 0.9, emissive: 0xdfe2ff, emissiveIntensity: 0.35 });
      for (let i = 0; i < n; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, c = [bx + (-row * 0.55 + sd * row * 1.5 + (r() - 0.5) * 0.9) * k, by + (row * (sd > 0 ? 0.8 : -0.5) + (r() - 0.5) * 0.7) * k, bz + (-row * 1.5 - sd * row * 0.55 + (r() - 0.5) * 0.9) * k], f = Math.sin(r() * 6.28), G = (u, v, w) => [c[0] + (w * 0.94 + u * 0.34) * k, c[1] + v * k, c[2] + (u * 0.94 - w * 0.34) * k];      // u: ahead (+z, to the right), w: out along the wing
        const B = [[0.62, 0.05, 0], [0.34, 0.05, 0.05], [0.0, 0.0, 0.1], [-0.3, 0, 0.05], [-0.55, 0.0, 0.12]]; for (let j = 0; j < 4; j++) for (const s of [1, -1]) { const a = B[j], b = B[j + 1]; for (const h of [0.07, -0.07]) tri(G(a[0], a[1], a[2] * s), G(b[0], b[1], b[2] * s), G((a[0] + b[0]) / 2, a[1] + h * (j && j < 3 ? 1 : 0.4), 0)); tri(G(a[0], a[1], a[2] * s), G(b[0], b[1], b[2] * s), G(b[0], b[1] + (j < 2 ? 0.07 : 0.02), 0)); tri(G(a[0], a[1], a[2] * s), G(b[0], b[1] + (j < 2 ? 0.07 : 0.02), 0), G(a[0], a[1] + (j > 0 && j < 3 ? 0.07 : 0.01), 0)); }
        for (const s of [1, -1]) { const st = []; for (let j = 0; j <= 6; j++) { const t = j / 6, y = 0.05 + 0.42 * t * (0.35 + 0.75 * f) + (t > 0.45 ? (t - 0.45) * -0.7 * (0.6 + 0.4 * f) : 0), ch = 0.30 * (1 - 0.8 * t * t) + 0.02, fr = 0.16 + 0.14 * Math.sin(t * 3) - 0.3 * t * t; st.push([G(fr, y, s * t * 1.15), G(fr - ch, y - 0.02, s * t * 1.15)]); } for (let j = 0; j < 6; j++) { const [A, C] = st[j], [D, E] = st[j + 1]; tri(A, D, E); tri(A, E, C); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.frustumCulled = false; P.g.add(o); }

    const I = floatIslet(11, 5.2, 1.3, {}, 0); I.position.set(6, SEA - 0.1, 75); I.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); P.g.add(I);
    const c = K.makeCherry(r, 1); P.put(c, 7.5, 76.5, 1, 1.35, SEA + 1.2);
    const a = arch(31, 8.2, { D: 1.0, w: 0.6 }); a.position.set(9.5, SEA, 78.5); a.rotation.y = Math.PI / 4 - 0.25; a.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); P.g.add(a);
    const y = pyramid(10, 13, 13).g; y.position.set(63.5, 62, 282); y.rotation.y = 0.5; P.g.add(y);
  },
  street: [-19, 43.5], xmas: [140, 27, 1.5], ships: [[19, 620, 100, 0.10], [25.6, 700, 80, 0.12], [28.6, 660, 38, 0.10]], birds: [88, 15, 58, 9, 2.7],
  brook: 3.6, calm: [0.5, 0.9, 0.24, 0.085], skyScale: 4.0, pilW: 0.34, pilH: 2.2, cloud: 0.62, pillar: [75, 0, 162], mid: [22, 22], reach: 58,
  sun: [-0.42, 0.62, -0.66], sunC: 0xffd2a6, sunI: 3.2, sunSize: 0.045, skyI: 1.8, hemi: 0.35, ex: 1.0, bloom: 0.35, sat: 1.12, vig: 0.16,
  grass: 5200, spires: 230,
  room(P, K, r, { bulb, X, H, A }) {
    P.put(K.makeBed(), 3.3, 4.0, -Math.PI / 2, 0.56); P.put(K.makeReadingNook(r), 0.6, -5.0, 0.5, 0.74); P.put(K.makeBigPlant(r), 6.0, -6.3, 0, 0.5);
    P.put(K.makeBear(), -5.5, 5.0, -2.1, 0.74);
    for (const [x, z, s, a] of [[-0.2, 2.2, 0.66, 2], [3.2, -1.6, 0.7, 1]]) P.put(K.makeBooks(r), x, z, a, s);
    P.put(K.makeCushion(r), -5.2, -3.4, 0.5, 0.75);
    for (let i = 1; i < 15; i++) { const t = i / 15, z = -A + 0.3 + t * (2 * A - 0.6); bulb(P.g, X - 0.3, 6.0 - 0.75 * 4 * t * (1 - t), z, 0.085); }
    // three little pictures: a hill with a tree, the northern lights, a gate of light
    const paint = (f, w, h) => { const c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w); f(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const sky = (g, W, H, a, b) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); }, hill = (g, W, H, y, a, c, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * (y - a * Math.sin(x / W * 4 + p))); g.lineTo(W, H); g.fill(); }, disc = (g, x, y, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
    const ART = [(g, W, H) => { sky(g, W, H, '#7ec8ea', '#fff0cf'); disc(g, W * 0.76, H * 0.3, H * 0.12, '#fff7da'); hill(g, W, H, 0.66, 0.1, '#8fcf7a', 0.4); hill(g, W, H, 0.82, 0.08, '#5fae62', 2); g.fillStyle = '#7a5a48'; g.fillRect(W * 0.3, H * 0.42, W * 0.025, H * 0.3); disc(g, W * 0.31, H * 0.38, H * 0.17, '#3f9458'); disc(g, W * 0.25, H * 0.44, H * 0.11, '#4aa463'); },
      (g, W, H) => { sky(g, W, H, '#161a4c', '#2b5c86'); for (let i = 0; i < 130; i++) { const x = i / 130 * W, y = H * (0.42 + 0.1 * Math.sin(i * 0.07)), q = g.createLinearGradient(0, y - H * 0.34, 0, y); q.addColorStop(0, 'rgba(120,90,255,0)'); q.addColorStop(1, 'rgba(110,255,190,.75)'); g.fillStyle = q; g.fillRect(x, y - H * 0.34, W / 130 + 1, H * 0.34); } hill(g, W, H, 0.74, 0.05, '#dfe9ff', 1); hill(g, W, H, 0.88, 0.05, '#ffffff', 3); },
      (g, W, H) => { sky(g, W, H, '#5b4bb8', '#ff9fa8'); hill(g, W, H, 0.78, 0.03, '#4a3a8e', 1); g.fillStyle = '#fff3dd'; g.fillRect(W * 0.6, 0, W * 0.03, H * 0.76); disc(g, W * 0.615, H * 0.75, H * 0.05, '#ffffff'); }];
    [[2.6, 3.9, 1.5, 1.1], [4.4, 4.1, 1.0, 1.35], [6.0, 3.8, 1.2, 0.95]].forEach(([z, y, w, h], i) => { P.box(0.12, h, w, 0xfffaf2, X - 0.2, y, z, { r: 0.02 }); const m = P.mesh(new THREE.PlaneGeometry(w - 0.26, h - 0.26), new THREE.MeshStandardMaterial({ map: paint(ART[i], w - 0.26, h - 0.26), roughness: 0.8 }), X - 0.275, y, z, 1, -Math.PI / 2); m.castShadow = false; });
    P.put(K.makeToyPile(r), -5.8, -0.6, -2.2, 0.6);
  },
  cliffs: [[4.2, 6.4, 3.6, 5.2, -5.0, 0.1, 11, 0], [3.4, 4.2, 3.2, 5.6, -0.8, 0.3, 23, 1], [2.6, 2.6, 2.6, 5.8, 2.4, 0.2, 37, 0]],
  boulders: [[-5.6, 6.0, 0.95], [-4.2, 0.4, 1.15], [2.2, -5.9, 0.9], [-5.6, -4.6, 0.9], [4.4, 6.4, 0.6]],
  shrubs: [[-5.9, 1.2, 0.55], [3.6, 5.6, 0.5]],
  drifts: [[-3.5, 4.6, 3.6, 1.5], [5.2, -4.6, 3.0, 1.6], [-5, -5, 2.6, 1.1]],
  pines: [[-4.8, 4.9, 1.35], [-2.4, 6.1, 0.85], [-6.3, 2.6, 0.7], [5.8, -5.4, 1.15], [6.1, -2.8, 0.72], [-6.2, -2.6, 0.5]],
  snowrocks: [[-2.2, 1.6, 0.8], [1.2, 5.8, 0.7]], ice: [[-5.4, 1.2, 0.6], [-3.6, -5.2, 0.6]],
  meadow(P, K, r, W) {
    P.put(K.makeTree(r, true, undefined, true), -4.0, 5.2, 0.6, 0.5); P.put(K.makeSwingSet(r), 1.6, -3.6, 0.5, 1.15);
    for (const [x, z, s] of [[-6, 5.6, 0.42], [-4.6, 6.4, 0.34], [6.4, -5.8, 0.4], [0.4, -6.2, 0.36]]) P.put(K.makeMeadowBush(r, [0xffffff, 0xffc4d8]), x, z, r() * 3, s);
  },
  shrine(P, K, r, W, { bulb, clear, scatter, std, C }) {
    const st = (x, z) => P.box(1.22, 0.1, 1.22, [0xe9e0d8, 0xdcd2ca, 0xf2ebe3][r() * 3 | 0], x, 0.0, z, { r: 0.04 });
    for (let x = -7.4 + 0.7; x < -2.6; x += 1.32) for (let k = -1; k <= 1; k++) st(x, 3.0 + k * 1.32); for (let z = -6.8; z < 7; z += 1.32) for (let k = -1; k <= 1; k++) st(-0.8 + k * 1.32, z);
    P.put(K.makeTorii(r), -0.8, 5.9, 0, 1.3); P.put(K.makeShrineHall(r), 4.7, 1.0, -Math.PI / 2, 0.7);
    P.put(K.makeCherry(r, 1), 4.8, -5.0, 0, 1.15); P.put(K.makeCherry(r, 1), 5.6, 6.2, 2, 1.1);
    for (const [x, z] of [[2.0, -1.8], [-3.6, 0.4], [2.0, 4.4]]) P.put(K.makeToro(r), x, z, 0, 0.85);
    for (const [x, z] of [[-6.3, 6.4], [-3.4, 6.5], [-6.4, -0.6], [-5.9, -5.8], [-4.4, -6.4]]) P.put(K.makeAzalea(r, 0), x, z, r() * 3, 0.75);
  },
  crystals(P, K, r, W) { for (const [x, z, s] of [[4.4, 3.4, 3.0], [-4.4, 3.8, 1.7], [5.0, -4.0, 2.0], [-5.0, -4.6, 1.3], [5.8, 6.0, 1.6]]) P.put(W.makeIceCrystal(r), x, z, r() * 6, s); },
};
export const VIEWS = { wide };
