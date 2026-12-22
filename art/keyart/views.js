import * as THREE from 'three';
// What stands where in the key picture, the camera and the light. The camera looks toward +x +z: +z runs to the right
// in the picture, +x to the left, both away from the eye.
const wide = {
  eye: [-45, 19.5, -36], look: [21, 6.6, 32.6], fov: 34, focus: 70,
  last: [[34.4, 49.0], [34.4, 70], [70, 70], [70, 155]], brook: 3.6, lens: 0.05,
  calm: [0.5, 0.88, 0.21, 0.085], skyScale: 2.9, pilW: 0.3, pilH: 3.0, cloud: 0.62, pillar: [70, 0, 157], mid: [16, 25], reach: 46,
  sun: [-0.74, 0.6, 0.36], sunC: 0xffd6a6, sunI: 3.4, sunSize: 0.045, skyI: 1.9, hemi: 0.35, ex: 1.0, bloom: 0.35, sat: 1.12, vig: 0.16,
  grass: 5200, spires: 230,
  room(P, K, r, { bulb, X, H, A }) {
    P.put(K.makeBed(), 3.3, 4.0, -Math.PI / 2, 0.56); P.put(K.makeReadingNook(r), 0.6, -5.0, 0.5, 0.74); P.put(K.makeBigPlant(r), 6.0, -6.3, 0, 0.5);
    P.put(K.makeBear(), -5.5, 5.0, 0.8, 0.74);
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
    for (let x = -7; x < 0.6; x += 1.32) for (let k = -1; k <= 1; k++) P.box(1.22, 0.1, 1.22, [0xe9e0d8, 0xdcd2ca, 0xf2ebe3][r() * 3 | 0], x, 0.0, 3.0 + k * 1.32, { r: 0.04 });
    P.put(K.makeTorii(r), -5.0, 3.0, Math.PI / 2, 1.18); P.put(K.makeShrineHall(r), 2.0, -2.4, -Math.PI / 2, 0.68);
    P.put(K.makeCherry(r, 1), 4.6, -5.4, 0, 1.12); P.put(K.makeCherry(r, 1), 6.2, 4.6, 2, 1.2);
    for (const [x, z] of [[-3.0, 0.2], [-3.0, 5.7]]) P.put(K.makeToro(r), x, z, 0, 0.85);
    for (const [x, z] of [[-6.3, 6.4], [1.8, 6.4], [-6.4, -0.6]]) P.put(K.makeAzalea(r, 0), x, z, r() * 3, 0.75);
  },
  crystals(P, K, r, W) { for (const [x, z, s] of [[4.4, 3.4, 3.0], [-4.4, 3.8, 1.7], [5.0, -4.0, 2.0], [-5.0, -4.6, 1.3], [5.8, 6.0, 1.6]]) P.put(W.makeIceCrystal(r), x, z, r() * 6, s); },
};
export const VIEWS = { wide };
