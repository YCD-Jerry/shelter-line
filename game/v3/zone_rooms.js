// The rooms of bars 77-92 get walls (2026-12-22). Until now her room as a little girl, his desk of screens, the
// kitchen at Christmas and the hangar were each a bare floor with things dotted on it, whose ragged edge hung in the
// dark. The official levels' indoor places are rooms: a floor that ends at a wall, and the furniture along it. So here
// the floor of these four is cut to a plan of straight walls that steps along with the way (roomHalf, roomCut), and
// every step of the plan is a corner of a real room:
//   - on the far sides (+X, +Z: the ones that face the camera) a full wall: skirting, panelling, paper, a rail, and what
//     belongs on it (windows with the night in them, curtains, pictures, garlands, screens, columns);
//   - on the camera's sides only a low sill, as in a cut-open doll's house, so that nothing stands before the line;
//   - furniture backs onto the walls, and light from the windows lies on the floor.
// Everything of one stretch of wall is merged by material: a wall costs a handful of draw calls.
import * as THREE from 'three';

export const ROOMS = { 18: { zn: 'nurse', half: 8.2, H: 3.5 }, 19: { zn: 'lab', half: 7.4, H: 3.9 }, 20: { zn: 'home', half: 8.6, H: 3.5 }, 22: { zn: 'hangar', half: 9.0, H: 5.4 } };
export const roomHalf = (zone) => (ROOMS[zone] ? ROOMS[zone].half : 0);
// is (x, z) outside the room's plan? (the way widened by `half` along both axes: square corners, straight walls)
export function roomCut(P, x, z, beat, half) {
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (b.beat < beat - 7 || a.beat > beat + 7) continue;
    const dx = Math.max(Math.min(a.x, b.x) - x, 0, x - Math.max(a.x, b.x)), dz = Math.max(Math.min(a.z, b.z) - z, 0, z - Math.max(a.z, b.z)); if (Math.max(dx, dz) <= half) return false; }
  return true;
}

// which side of a room's end wall a cell is on: the end is square to the way, so near it the plane decides, not the nearest beat
export function roomSide(ends, bn, x, z) { for (const e of ends) if (Math.abs(bn - e.b) < 2.6) { const past = (e.A ? x - e.x : z - e.z) >= 0; return past ? Math.max(bn, e.b + 0.001) : Math.min(bn, e.b - 0.001); } return bn; }

// ---------------------------------------------------------------- collecting pieces into one mesh per material
class Bake {
  constructor() { this.by = new Map(); }
  add(g0, m, M) {
    const g = g0, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; let B = this.by.get(m); if (!B) this.by.set(m, B = { p: [], n: [], u: [], i: [] });          // (corners shared through an index: a rounded box is 5 times smaller so)
    const at = B.p.length / 3; if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) B.i.push(at + i);
    const v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
  }
  meshes(noShadow = new Set()) {
    const out = []; for (const [m, B] of this.by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); if (!m.isMeshStandardMaterial || m.map || m.emissiveMap || m.alphaMap || m.roughnessMap || m.normalMap || m.bumpMap) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setIndex(B.i); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, m); o.castShadow = !m.transparent && !m.isMeshBasicMaterial && !noShadow.has(m); o.receiveShadow = !m.isMeshBasicMaterial; if (m.userData.order) o.renderOrder = m.userData.order; out.push(o); } return out; }
}

// a piece of furniture that will not move again: its many little meshes become one per material (a rack or a tool cart is
// forty draw calls otherwise, twice with its shadow)
export function collapse(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  const walk = (o) => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && !o.children.length && o.matrixWorld.determinant() > 0 && !Object.keys(o.geometry.morphAttributes).length) {
      const names = Object.keys(o.geometry.attributes).sort(); if (names.every(a => a === 'position' || a === 'normal' || a === 'uv' || a === 'color') && names.includes('normal')) { const k = o.material.uuid + names + o.castShadow + o.receiveShadow + o.renderOrder; if (!by.has(k)) by.set(k, []); by.get(k).push(o); return; } }
    for (const c of o.children) walk(c); };
  for (const c of g.children) walk(c);
  for (const L of by.values()) { if (L.length < 2) continue; const names = Object.keys(L[0].geometry.attributes), out = {}, item = {}, ix = [], size = (o, a) => a === 'normal' ? 3 : o.geometry.attributes[a].itemSize;      // (a packed normal has a fourth, empty number: pack.js)
    for (const a of names) { out[a] = []; item[a] = size(L[0], a); } if (L.some(o => names.some(a => size(o, a) !== item[a]))) continue;
    for (const o of L) { const q = o.geometry, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(M);
      const at = out.position.length / 3; if (q.index) for (let i = 0; i < q.index.count; i++) ix.push(at + q.index.getX(i)); else for (let i = 0; i < q.attributes.position.count; i++) ix.push(at + i);
      for (const a of names) { const A = q.attributes[a]; for (let i = 0; i < A.count; i++) { if (a === 'position') { v.fromBufferAttribute(A, i).applyMatrix4(M); out[a].push(v.x, v.y, v.z); } else if (a === 'normal') { v.fromBufferAttribute(A, i).applyMatrix3(n3).normalize(); out[a].push(v.x, v.y, v.z); } else for (let c = 0; c < item[a]; c++) out[a].push(A.getComponent(i, c)); } } gone.push(o); }
    const G = new THREE.BufferGeometry(); for (const a of names) G.setAttribute(a, new THREE.Float32BufferAttribute(out[a], item[a])); G.setIndex(ix); const m = new THREE.Mesh(G, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; m.renderOrder = L[0].renderOrder; g.add(m); }
  for (const o of gone) o.parent.remove(o);
}

// ---------------------------------------------------------------- what is painted
const TX = {};
const tex = (K, key, w, h, draw, wrap = true) => TX[key] || (TX[key] = (() => { const t = K.canvasTex(w, h, draw); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
const star5 = (g, x, y, R, a0 = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = a0 + i / 10 * 6.2832, q = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
// her wallpaper: dusk blue with small gold stars and moons (one tile is 2 m)
const nursePaper = (K) => tex(K, 'npaper', 512, 512, (g, W) => { g.fillStyle = '#8f93cf'; g.fillRect(0, 0, W, W);
  for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x, 0, 32, W); }
  const D = [[64, 70, 15, 0], [190, 40, 8, 0], [320, 96, 20, 1], [440, 50, 9, 0], [120, 200, 9, 0], [250, 230, 15, 0], [400, 210, 8, 0], [480, 300, 14, 0], [60, 330, 20, 1], [180, 370, 8, 0], [310, 350, 9, 0], [400, 430, 16, 0], [110, 460, 10, 0], [250, 470, 8, 0]];
  for (const [x, y, R, moon] of D) { g.fillStyle = 'rgba(255,232,176,.95)'; if (moon) { g.beginPath(); g.arc(x, y, R, 0.5, 5.4); g.arc(x + R * 0.45, y - R * 0.1, R * 0.8, 5.1, 0.8, true); g.closePath(); g.fill(); } else star5(g, x, y, R, x); } });
// Christmas: a deep green paper, a finer pattern of pale sprigs between thin gold stripes
const homePaper = (K) => tex(K, 'hpaper', 512, 512, (g, W) => { g.fillStyle = '#3f7560'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(20,50,40,.22)'; g.fillRect(i * 128, 0, 64, W); g.fillStyle = 'rgba(240,205,130,.55)'; g.fillRect(i * 128, 0, 3, W); g.fillRect(i * 128 + 61, 0, 3, W);
    for (let j = 0; j < 4; j++) { const x = i * 128 + 96, y = j * 128 + (i % 2 ? 96 : 32); g.strokeStyle = 'rgba(214,232,206,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 26); g.quadraticCurveTo(x - 4, y, x, y - 24); g.stroke();
      g.fillStyle = 'rgba(214,232,206,.75)'; for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, yy = y - 14 + k * 7; g.save(); g.translate(x + s * 9, yy); g.rotate(s * 0.7); g.beginPath(); g.ellipse(0, 0, 9, 3.6, 0, 0, 6.29); g.fill(); g.restore(); }
      g.fillStyle = 'rgba(226,92,84,.95)'; for (const [dx, dy] of [[-4, -26], [5, -24], [0, -31]]) { g.beginPath(); g.arc(x + dx, y + dy, 4.2, 0, 6.29); g.fill(); } } } });
// his lab: dark panels, seams, a row of small vents
const labPaper = (K) => tex(K, 'lpaper', 512, 512, (g, W) => { g.fillStyle = '#26344c'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#2a3a54' : '#24324a'; g.fillRect(i * 256 + 4, j * 256 + 4, 248, 248); g.fillStyle = 'rgba(10,16,28,.8)'; for (let k = 0; k < 7; k++) g.fillRect(i * 256 + 170, j * 256 + 200 + k * 6, 60, 3);
    g.fillStyle = 'rgba(150,190,230,.35)'; for (const [a, b] of [[14, 14], [242, 14], [14, 242], [242, 242]]) { g.beginPath(); g.arc(i * 256 + a, j * 256 + b, 3, 0, 6.29); g.fill(); } } });
// the hangar: ribbed steel sheet, a little rust and dust toward its foot (one tile 2 m wide, 4 m tall)
const steelPaper = (K) => tex(K, 'spaper', 256, 512, (g, W, H) => { for (let x = 0; x < W; x++) { const s = 0.5 + 0.5 * Math.sin(x / W * Math.PI * 2 * 8), v = 92 + 62 * s; g.fillStyle = `rgb(${v * 0.92 | 0},${v | 0},${v * 1.1 | 0})`; g.fillRect(x, 0, 1, H); }
  g.fillStyle = 'rgba(18,24,34,.5)'; g.fillRect(0, 0, W, 4); g.fillRect(0, H / 2, W, 3);
  const r = K.rng(91); for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, L = 20 + r() * 90, gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, `rgba(${r() < 0.4 ? '150,96,60' : '30,36,46'},.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 6, L); } });
// the night outside a window: sky, a moon, stars, the roofs or snowy firs below
const nightView = (K, kind) => tex(K, 'view' + kind, 256, 320, (g, W, H) => { const r = K.rng(kind ? 77 : 33), gr = g.createLinearGradient(0, 0, 0, H);
  if (kind) { gr.addColorStop(0, '#22346e'); gr.addColorStop(0.7, '#6f86c8'); gr.addColorStop(1, '#c8cdf0'); } else { gr.addColorStop(0, '#1c2566'); gr.addColorStop(0.65, '#4a55b8'); gr.addColorStop(1, '#a58ad0'); } g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.12 ? 3 : 1.6; g.fillRect(r() * W, r() * H * 0.65, s, s); }
  const mg = g.createRadialGradient(176, 74, 10, 176, 74, 70); mg.addColorStop(0, 'rgba(255,246,214,.9)'); mg.addColorStop(0.3, 'rgba(255,240,200,.3)'); mg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = mg; g.fillRect(0, 0, W, H * 0.6); g.fillStyle = '#fff6da'; g.beginPath(); g.arc(176, 74, 24, 0, 6.29); g.fill();
  if (kind) { for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const x = i * 34 + r() * 20 - 10, y = 238 + k * 24, h = 70 - k * 8 + r() * 24; g.fillStyle = ['#5a74b0', '#3f5a90', '#e8eefc'][k]; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + 18, y); g.lineTo(x - 18, y); g.fill(); } g.fillStyle = '#f2f5ff'; g.fillRect(0, 284, W, 40);
    g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 2, 0, 6.29); g.fill(); } }
  else { g.fillStyle = '#2a2a66'; for (let i = 0; i < 7; i++) { const x = i * 42 - 10, w = 38 + r() * 14, y = 236 + r() * 34; g.fillRect(x, y, w, H); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + w / 2, y - 18 - r() * 10); g.lineTo(x + w + 5, y); g.fill(); }
    g.fillStyle = '#ffd890'; for (let i = 0; i < 12; i++) g.fillRect(8 + r() * 236, 272 + r() * 40, 7, 9); } }, false);
// light from a window lying on the floor: its panes, soft at their edges, fading as it goes from the wall
const paneLight = (K) => tex(K, 'pane', 128, 192, (g, W, H) => { g.clearRect(0, 0, W, H); g.filter = 'blur(3px)'; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { g.fillStyle = `rgba(255,255,255,${0.95 - j * 0.27})`; g.fillRect(10 + i * 56, 10 + j * 59, 50, 53); } g.filter = 'none'; }, false);
const softPool = (K) => tex(K, 'pool', 128, 128, (g, W) => { const gr = g.createRadialGradient(64, 0, 0, 64, 0, 124); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); const e = g.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.2, 'rgba(0,0,0,0)'); e.addColorStop(0.8, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'source-over'; }, false);
// a child's drawings and family pictures, in crayon (made up here: the house, the sun, two figures hand in hand, a bear, a rocket)
const crayon = (K, k) => tex(K, 'cray' + k, 160, 128, (g, W, H) => { const r = K.rng(500 + k); g.fillStyle = ['#fffaf0', '#f4fbff', '#fff6f8'][k % 3]; g.fillRect(0, 0, W, H); g.lineCap = 'round'; g.lineWidth = 4;
  const L = (c, ...p) => { g.strokeStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3) : g.moveTo(x, y))); g.stroke(); };
  g.strokeStyle = '#7cc46a'; for (let x = 4; x < W; x += 6) L('#7cc46a', [x, 118 + r() * 4], [x + 4, 104 + r() * 6]);
  const man = (x, h, c) => { g.fillStyle = '#f6cfa8'; g.beginPath(); g.arc(x, 112 - h, h * 0.2, 0, 6.29); g.fill(); L(c, [x, 112 - h * 0.8], [x, 112 - h * 0.35]); L(c, [x, 112 - h * 0.35], [x - 7, 112]); L(c, [x, 112 - h * 0.35], [x + 7, 112]); };
  if (k % 4 === 0) { man(66, 62, '#3a6ad8'); man(98, 40, '#e86a8a'); L('#e8a060', [66, 72], [82, 84], [98, 84]); g.fillStyle = '#ffd040'; g.beginPath(); g.arc(136, 24, 13, 0, 6.29); g.fill(); }
  if (k % 4 === 1) { L('#d84a4a', [34, 60], [76, 28], [118, 60]); L('#8a5a3a', [42, 60], [42, 110], [110, 110], [110, 60]); L('#3a8ad8', [66, 110], [66, 82], [86, 82], [86, 110]); }
  if (k % 4 === 2) { g.fillStyle = '#b98a5a'; for (const [x, y, R] of [[80, 74, 28], [58, 48, 10], [102, 48, 10]]) { g.beginPath(); g.arc(x, y, R, 0, 6.29); g.fill(); } g.fillStyle = '#3a2a2a'; for (const x of [70, 90]) { g.beginPath(); g.arc(x, 68, 3, 0, 6.29); g.fill(); } L('#3a2a2a', [72, 84], [80, 80], [88, 84]); }
  if (k % 4 === 3) { L('#6a7ad8', [80, 14], [96, 40], [96, 86], [64, 86], [64, 40], [80, 14]); L('#f08a3a', [70, 90], [74, 108]); L('#f0c03a', [80, 90], [80, 116]); L('#f08a3a', [90, 90], [86, 108]); g.fillStyle = '#ffd040'; for (let i = 0; i < 6; i++) star5(g, 14 + r() * 132, 10 + r() * 60, 5); } }, false);
// what is on his screens: the planet with its approach, orbits, a star chart, waves, the pod's plan, a relief map (no words)
const SCR = 8;
const screenArt = (K, k) => tex(K, 'scr' + k, 512, 288, (g, W, H) => { const r = K.rng(900 + k), c1 = '#8fe9ff', c2 = '#ffb46a', dim = 'rgba(120,205,255,.28)'; g.fillStyle = '#071a36'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(90,170,240,.13)'; g.lineWidth = 1; for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const ring = (x, y, a, b, rot, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 6.29); g.stroke(); }, dot = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, 6.29); g.fill(); };
  const bars = (x, y, n, w) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 4 === 1 ? 'rgba(255,190,120,.7)' : `rgba(150,220,255,${0.3 + r() * 0.45})`; g.fillRect(x, y + i * 11, w * (0.3 + 0.7 * r()), 4); } };
  if (k === 0) { const gr = g.createRadialGradient(230, 110, 10, 256, 144, 112); gr.addColorStop(0, '#ffc6a0'); gr.addColorStop(0.5, '#c8506a'); gr.addColorStop(1, '#3a1440'); g.fillStyle = gr; g.beginPath(); g.arc(256, 144, 104, 0, 6.29); g.fill(); g.save(); g.clip(); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(255,210,190,${0.12 + 0.1 * (i % 3)})`; g.lineWidth = 7; g.beginPath(); g.ellipse(256, 60 + i * 21, 120, 14, 0, 0, 3.15); g.stroke(); } g.restore();
    ring(256, 144, 124, 124, 0, dim); g.strokeStyle = c1; g.lineWidth = 2; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; g.beginPath(); g.moveTo(256 + Math.cos(a) * 128, 144 + Math.sin(a) * 128); g.lineTo(256 + Math.cos(a) * (i % 3 ? 133 : 139), 144 + Math.sin(a) * (i % 3 ? 133 : 139)); g.stroke(); } bars(18, 24, 9, 80); bars(420, 160, 9, 74); }
  if (k === 1) { dot(180, 160, 26, '#ffe2a8'); [[60, 24], [110, 46], [170, 72], [250, 104]].forEach(([a, b], i) => { ring(180, 160, a, b, -0.18, i === 3 ? c2 : dim, i === 3 ? 3 : 2); const t = 0.9 + i * 1.3; dot(180 + Math.cos(t) * a * 0.98 + Math.sin(t) * b * 0.18, 160 + Math.sin(t) * b - Math.cos(t) * a * 0.18, 5 + i * 2, i === 2 ? '#7fd0ff' : i === 3 ? '#ff6a5a' : '#cfe8ff'); }); bars(400, 20, 7, 90); }
  if (k === 2) { const S = Array.from({ length: 80 }, () => [r() * W, r() * H, r()]); for (const [x, y, v] of S) dot(x, y, 1 + v * v * 4, v > 0.85 ? '#fff2cc' : '#bfe6ff'); g.strokeStyle = 'rgba(143,233,255,.6)'; g.lineWidth = 1.6; const B = S.filter(s => s[2] > 0.72).sort((a, b) => a[0] - b[0]); g.beginPath(); B.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); ring(300, 130, 46, 46, 0, c2, 3); }
  if (k === 3) { for (let q = 0; q < 3; q++) { g.strokeStyle = [c1, c2, '#a0ffd0'][q]; g.lineWidth = 2.4; g.beginPath(); for (let x = 16; x < W - 16; x += 3) { const u = x / W; g.lineTo(x, 60 + q * 84 + Math.sin(u * 40 * (1 + q * 0.4)) * 26 * Math.exp(-Math.pow((u - 0.3 - q * 0.2) * 4, 2)) + (r() - 0.5) * 4); } g.stroke(); } }
  if (k === 4) { g.strokeStyle = c1; g.lineWidth = 2.4; g.beginPath(); g.moveTo(256, 26); g.bezierCurveTo(320, 60, 326, 150, 312, 214); g.lineTo(200, 214); g.bezierCurveTo(186, 150, 192, 60, 256, 26); g.stroke(); ring(256, 112, 27, 27, 0, c1); ring(256, 112, 19, 19, 0, dim); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 58, 176); g.lineTo(256 + s * 96, 236); g.lineTo(256 + s * 52, 218); g.stroke(); } g.strokeStyle = c2; g.lineWidth = 1.6; for (const [x, y, X, Y] of [[284, 112, 400, 70], [312, 200, 420, 206], [230, 60, 110, 44]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); dot(x, y, 4, c2); } bars(406, 60, 3, 86); bars(24, 40, 3, 80); }
  if (k === 5) { for (let q = 0; q < 9; q++) { g.strokeStyle = `rgba(143,233,255,${0.18 + q * 0.07})`; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, R = (128 - q * 13) * (1 + 0.16 * Math.sin(a * 3 + q * 0.3) + 0.08 * Math.sin(a * 5 + 2)); g.lineTo(250 + Math.cos(a) * R * 1.5, 144 + Math.sin(a) * R); } g.stroke(); } dot(258, 146, 6, c2); ring(258, 146, 16, 16, 0, c2); }
  if (k === 6) { for (let x = 0; x < 46; x++) for (let y = 0; y < 22; y++) { const v = Math.pow(0.5 + 0.5 * Math.sin(x * 0.32 + Math.sin(y * 0.5) * 2) * Math.cos(y * 0.36 + x * 0.05), 2); g.fillStyle = `rgba(${80 + v * 175 | 0},${120 + v * 90 | 0},${255 - v * 120 | 0},${0.15 + v * 0.75})`; g.fillRect(20 + x * 10.3, 20 + y * 11.4, 8.4, 9.4); } }
  if (k === 7) { bars(24, 22, 22, 210); bars(280, 22, 10, 200); g.fillStyle = 'rgba(143,233,255,.8)'; for (let i = 0; i < 16; i++) { const h = 14 + r() * 90; g.fillRect(284 + i * 13, 266 - h, 8, h); } } }, false);

// ---------------------------------------------------------------- the build
// ctx: { world, r, Y, add, placeAt, faceMid, K, makers, F, rooms } ; K: the world's small helpers
export function roomsBuild(ctx) {
  const { world, r, Y, add, placeAt, K, make, F } = ctx, G = world.grid, CELL = ctx.CELL, { mat, rbox, tween } = K;
  const FX = F.rooms = { flash: [], t0: -99, led: null };
  const plane = new THREE.PlaneGeometry(1, 1), box = (() => { const m = new Map(); return (w, h, d) => { const k = `${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`; if (!m.has(k)) m.set(k, new THREE.BoxGeometry(w, h, d)); return m.get(k); }; })();
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 12), sphG = new THREE.SphereGeometry(1, 12, 8);
  const add2 = (key, tx, c, op, order = 4) => MM[key] || (MM[key] = (() => { const m = new THREE.MeshBasicMaterial({ map: tx, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); m.userData.order = order; return m; })());
  const MM = {};
  const paper = (key, t) => MM[key] || (MM[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }));
  const lit = (key, t, ei) => MM[key] || (MM[key] = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: ei, roughness: 0.4 }));
  // a hanging curtain: a sheet in folds, gathered in at `tie` of its height
  const curtain = (() => { const m = new Map(); return (w, h, sd) => { const k = w + ',' + h + ',' + sd; if (m.has(k)) return m.get(k); const g = new THREE.PlaneGeometry(w, h, 28, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5, pinch = 1 - 0.42 * Math.exp(-Math.pow((v - 0.36) * 4.2, 2)); const e = sd > 0 ? 1 - (1 - u) * pinch : u * pinch; p.setX(i, (e - 0.5) * w); p.setZ(i, 0.07 * Math.sin(u * Math.PI * 9) * (0.6 + 0.4 * v) + 0.06); } g.computeVertexNormals(); m.set(k, g); return g; }; })();

  for (const zid of ctx.rooms) {
    const { zn, H } = ROOMS[zid], runs = [], low = [];
    const is = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < G.nz && G.on[i * G.nz + j] === 1, zoneAt = (i, j) => (is(i, j) ? G.zone[i * G.nz + j] : -1);
    // the room's far end: a wall square to the way with a doorway in it, the next place beyond
    const end = ctx.endOf(zn), E = end < world.endBeat - 2 ? world.posAt(end) : null, gapW = zn === 'hangar' ? 5.6 : 3.4;
    const doorWall = (i, j, ox, oz) => { if (!E || ox + oz < 0 || (E.dir === 'A' ? !ox : !oz)) return false; const zb = zoneAt(i + ox, j + oz); if (zb !== ctx.nextZone(zid)) return false;
      const lat = E.dir === 'A' ? G.z0 + (j + 0.5) * CELL - E.z - 0.8 : G.x0 + (i + 0.5) * CELL - E.x + 0.8; return Math.abs(lat) > gapW; };
    // the plan's edges, gathered into straight runs. dir: which way out is
    for (const [ox, oz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const N = ox ? G.nx : G.nz, L = ox ? G.nz : G.nx;
      for (let a = 0; a < N; a++) { let s = -1; for (let q = 0; q <= L; q++) { const i = ox ? a : q, j = ox ? q : a, edge = q < L && zoneAt(i, j) === zid && (!is(i + ox, j + oz) || doorWall(i, j, ox, oz));
        if (edge && s < 0) s = q; if (!edge && s >= 0) { const c = a + (ox + oz > 0 ? 1 : 0), m0 = s * CELL, m1 = q * CELL, R = { ox, oz, L: m1 - m0 };
          if (ox) { R.x = G.x0 + c * CELL; R.z = G.z0 + (m0 + m1) / 2; } else { R.z = G.z0 + c * CELL; R.x = G.x0 + (m0 + m1) / 2; }
          R.beat = K.beatNear(world.P, R.x, R.z); (ox + oz > 0 ? runs : low).push(R); s = -1; } } } }
    runs.sort((a, b) => a.beat - b.beat);
    const frameOf = (R) => { const g = new THREE.Matrix4().makeRotationY(R.oz ? Math.PI : -Math.PI / 2); g.setPosition(R.x, Y, R.z); return g; };   // local x along the wall, +z into the room
    // the sills on the camera's side
    { const B = new Bake(), sm = { nurse: mat(0xf2e6dc, { r: 0.6 }), lab: mat(0x2c3c56, { r: 0.4, m: 0.3 }), home: mat(0x8a5a3a, { r: 0.6 }), hangar: mat(0x4c5562, { r: 0.6, m: 0.3 }) }[zn];
      for (const R of low) { const M = new THREE.Matrix4().makeRotationY(R.ox ? Math.PI / 2 : 0); M.setPosition(R.x, Y, R.z); B.add(box(R.L + 0.24, 0.5, 0.24), sm, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0))); if (zn === 'lab') B.add(box(R.L, 0.04, 0.05), LED(), M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.3, 0))); }
      for (const o of B.meshes()) add(zn, o, ctx.cutOf(zn), 99, false); }
    function LED() { return MM.led || (MM.led = new THREE.MeshBasicMaterial({ color: 0x58d8ff, toneMapped: false })); }

    for (const R of runs) {
      const B = new Bake(), F0 = frameOf(R), L = R.L, T = new THREE.Matrix4(), S = new THREE.Matrix4(), Rm = new THREE.Matrix4(), E = new THREE.Euler();
      // put geometry g at (x, y, z) in the wall's own frame, scaled and turned
      const at = (g, m, x, y, z, sx = 1, sy = 1, sz = 1, a = 0, b = 0, c = 0) => { T.makeTranslation(x, y, z); Rm.makeRotationFromEuler(E.set(a, b, c)); S.makeScale(sx, sy, sz); B.add(g, m, F0.clone().multiply(T).multiply(Rm).multiply(S)); };
      const papered = (m, y0, y1, tw, th) => { const g = new THREE.PlaneGeometry(L, y1 - y0), u = g.attributes.uv, off = r(); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / tw + off, (y0 + u.getY(i) * (y1 - y0)) / th); at(g, m, 0, (y0 + y1) / 2, 0.02); };
      const slab = (m) => at(box(L + 0.24, H, 0.22), m, 0, H / 2 - 0.02, -0.12);
      const slots = []; { const n = Math.max(1, Math.round(L / (zn === 'hangar' ? 4.8 : 3.1))); for (let i = 0; i < n; i++) slots.push({ x: (i + 0.5) * L / n - L / 2, w: L / n, i }); }
      // a window: frame, bars, sill, the night in it, curtains, its light on the floor
      const windowAt = (x, w, h, y, view, fm, cm, lc) => { at(plane, lit('view' + view, nightView(K, view), 0.95), x, y, 0.035, w, h, 1);
        for (const s of [-1, 1]) at(rbox(0.12, h + 0.24, 0.14, 0.03), fm, x + s * (w / 2 + 0.05), y, 0.07); at(rbox(w + 0.34, 0.13, 0.16, 0.03), fm, x, y + h / 2 + 0.07, 0.08); at(rbox(w + 0.5, 0.1, 0.34, 0.03), fm, x, y - h / 2 - 0.05, 0.16);
        at(box(0.06, h, 0.06), fm, x, y, 0.06); for (const q of [-1, 1]) at(box(w, 0.05, 0.06), fm, x, y + q * h / 6, 0.06);
        if (cm) { const ry = y + h / 2 + 0.28; at(cylG, mat(0xc9a160, { r: 0.35, m: 0.7 }), x, ry, 0.2, 0.028, w + 1.0, 0.028, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { at(sphG, mat(0xc9a160, { r: 0.35, m: 0.7 }), x + s * (w / 2 + 0.52), ry, 0.2, 0.06, 0.06, 0.06); at(curtain(0.62, h + 0.62, s), cm, x + s * (w / 2 + 0.1), ry - (h + 0.62) / 2, 0.14); } }
        const lg = new THREE.PlaneGeometry(w * 1.05, 3.4), p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / 3.4; p.setXYZ(i, p.getX(i) * (1 + v * 0.25) + v * 1.1, 0.045, 0.7 + v * 3.4); } B.add(lg, add2('pane' + lc, paneLight(K), lc, 0.34), F0.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0))); };
      const picture = (x, y, w, h, t, fm, tilt = 0) => { at(rbox(w + 0.14, h + 0.14, 0.07, 0.025), fm, x, y, 0.06, 1, 1, 1, 0, 0, tilt); at(plane, lit('pic' + t.uuid, t, 0.22), x, y, 0.1, w, h, 1, 0, 0, tilt); };

      if (zn === 'nurse') {
        const wh = mat(0xf6ece2, { r: 0.55 }), pink = mat(0xf0a8b8, { r: 0.9, side: THREE.DoubleSide }); slab(wh); papered(paper('nursePaper', nursePaper(K)), 1.06, H, 2, 2);
        at(rbox(L, 0.22, 0.09, 0.03), wh, 0, 0.11, 0.06); at(rbox(L, 0.1, 0.12, 0.03), wh, 0, 1.06, 0.07); at(rbox(L + 0.2, 0.12, 0.34, 0.04), wh, 0, H, -0.08);
        const n = Math.max(1, Math.round(L / 0.8)); for (let i = 0; i < n; i++) at(rbox(L / n - 0.16, 0.6, 0.05, 0.02), mat(0xfff8ee, { r: 0.6 }), (i + 0.5) * L / n - L / 2, 0.6, 0.035);
        // little paper pennants along the rail, in her colours
        const cols = [0xffe08a, 0xf6b8cc, 0xa8d8f0, 0xfff4e0, 0xc8b8f0]; for (let i = 0, m = Math.round(L / 0.42); i < m; i++) { const x = (i + 0.5) * L / m - L / 2, sag = 0.12 * Math.abs(Math.sin((x / 1.7) * Math.PI)); at(penG(), mat(cols[i % 5], { r: 0.9, side: THREE.DoubleSide }), x, H - 0.16 - sag, 0.09); }
        slots.forEach((s, i) => { if ((i + runs.indexOf(R)) % 2 === 0) windowAt(s.x, 1.5, 1.55, 2.12, 0, wh, pink, 0x8ea0ff); else { picture(s.x - 0.42, 2.05, 0.72, 0.56, crayon(K, Math.floor(r() * 8)), mat(0xc79a52, { r: 0.6 }), 0.03); picture(s.x + 0.48, 2.35, 0.6, 0.48, crayon(K, Math.floor(r() * 8)), mat(0x9a6174, { r: 0.6 }), -0.04); picture(s.x + 0.5, 1.66, 0.6, 0.48, crayon(K, Math.floor(r() * 8)), wh, 0.05); } });
      }
      if (zn === 'home') {
        const wd = mat(0x9a6440, { r: 0.55 }), wdl = mat(0xb27a50, { r: 0.6 }), wh = mat(0xf4ece0, { r: 0.55 }), red = mat(0xc83a40, { r: 0.9, side: THREE.DoubleSide }), leaf = mat(0x3f8a56, { r: 0.9 }); slab(wd); papered(paper('homePaper', homePaper(K)), 1.12, H, 2, 2);
        at(rbox(L, 0.24, 0.1, 0.03), wd, 0, 0.12, 0.06); at(rbox(L, 0.11, 0.16, 0.03), wd, 0, 1.12, 0.08); at(rbox(L + 0.2, 0.14, 0.36, 0.04), wd, 0, H, -0.08);
        const n = Math.max(1, Math.round(L / 0.7)); for (let i = 0; i < n; i++) at(rbox(L / n - 0.14, 0.68, 0.06, 0.025), wdl, (i + 0.5) * L / n - L / 2, 0.66, 0.035);
        // a garland of fir looped along the top, little lights and red bows in it
        const loops = Math.max(1, Math.round(L / 1.7)), bulb = MM.bulb || (MM.bulb = new THREE.MeshBasicMaterial({ color: 0xffdc90, toneMapped: false }));
        for (let i = 0; i < loops * 11; i++) { const u = (i + 0.5) / 11, x = u * L / loops - L / 2, y = H - 0.2 - 0.34 * Math.sin((u % 1) * Math.PI); at(tuftG(), leaf, x, y, 0.12, 0.12 + r() * 0.03, 0.11, 0.12, r() * 3, r() * 3, r() * 3); if (i % 4 === 1) at(sphG, bulb, x, y - 0.07, 0.22, 0.045, 0.045, 0.045); }
        for (let i = 0; i <= loops; i++) { const x = Math.max(-L / 2 + 0.2, Math.min(L / 2 - 0.2, i * L / loops - L / 2)); for (const s of [-1, 1]) at(sphG, red, x + s * 0.1, H - 0.16, 0.2, 0.12, 0.075, 0.05, 0, 0, s * 0.35); at(sphG, red, x, H - 0.16, 0.23, 0.045, 0.045, 0.045); }
        slots.forEach((s, i) => { if ((i + runs.indexOf(R)) % 2 === 0) windowAt(s.x, 1.55, 1.5, 2.08, 1, wh, red, 0xa8b8ff); else { picture(s.x, 2.1, 1.0, 0.78, crayon(K, Math.floor(r() * 8)), mat(0xd0a860, { r: 0.35, m: 0.5 })); wreath(at, s.x + 0.95, 2.15, leaf, red); } });
      }
      if (zn === 'lab') {
        const dk = mat(0x1c2738, { r: 0.45, m: 0.35 }); slab(mat(0x2a3a54, { r: 0.5, m: 0.2 })); papered(paper('labPaper', labPaper(K)), 0, H, 2.4, 2.4);
        at(box(L, 0.2, 0.1), dk, 0, 0.1, 0.05); at(box(L, 0.05, 0.04), LED(), 0, 0.235, 0.07); at(rbox(L + 0.2, 0.16, 0.36, 0.03), dk, 0, H, -0.08); at(box(L, 0.05, 0.04), LED(), 0, H - 0.18, 0.05);
        // the wall is his screens: one wide one, smaller ones stacked beside it, each in its bezel, their light on the floor
        const cx = []; let x = -L / 2 + 0.35; while (x < L / 2 - 1.3) { const big = L / 2 - x > 4.0 && r() < 0.75, w = big ? 3.4 : 1.35; cx.push([x + w / 2, w, big]); x += w + 0.22; } const slack = (L / 2 - 0.35 - x + 0.22) / 2;
        for (const [x0, w, big] of cx) { const X = x0 + slack; if (big) { const k = Math.floor(r() * 3) === 0 ? 1 : Math.floor(r() * 3) === 1 ? 5 : r() < 0.5 ? 0 : 4; at(rbox(w + 0.14, 2.06, 0.12, 0.03), dk, X, 2.2, 0.07); at(plane, scr(k), X, 2.2, 0.14, w, 1.92, 1); }
          else for (const y of [1.55, 2.45, 3.15].slice(0, 3)) { const h = y > 3 ? 0.42 : 0.76; at(rbox(w + 0.1, h + 0.1, 0.12, 0.03), dk, X, y, 0.07); at(plane, scr(Math.floor(r() * SCR)), X, y, 0.14, w, h, 1); }
          at(plane, add2('labpool', softPool(K), 0x3f9aff, 0.5), X, 0.05, 2.1, w * 1.7, 4.0, 1, -Math.PI / 2); }
        // a cable tray along the wall under the screens
        at(box(L, 0.05, 0.3), dk, 0, 0.92, 0.17); for (let k = 0; k < 4; k++) at(cylG, mat([0x20262e, 0x2f5a8a, 0x20262e, 0x8a4a3a][k], { r: 0.6 }), 0, 0.98, 0.08 + k * 0.065, 0.028, L, 0.028, 0, 0, Math.PI / 2);
      }
      if (zn === 'hangar') {
        const beam = mat(0x5e6c80, { r: 0.55, m: 0.35 }), dk = mat(0x39424e, { r: 0.6, m: 0.3 }), conc = mat(0x7c7f84, { r: 0.95 }), lamp = MM.hlamp || (MM.hlamp = new THREE.MeshBasicMaterial({ color: 0xffdca0, toneMapped: false })); slab(dk); papered(paper('steel', steelPaper(K)), 0.9, H, 2, 4);
        at(box(L, 0.95, 0.3), conc, 0, 0.47, 0.02); at(plane, paper('haz', hazard(K)), 0, 0.82, 0.175, 1, 1, 1); { const g = new THREE.PlaneGeometry(L, 0.22), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L / 0.8); at(g, paper('haz', hazard(K)), 0, 0.8, 0.178); }
        for (const y of [H - 0.15, 3.3]) { at(box(L, 0.08, 0.34), beam, 0, y + 0.16, 0.12); at(box(L, 0.08, 0.34), beam, 0, y - 0.16, 0.12); at(box(L, 0.3, 0.07), beam, 0, y, 0.12); }
        slots.forEach((s, i) => { const x = s.x - s.w / 2; for (const X of i ? [x] : [x + 0.2]) col(X); if (i === slots.length - 1) col(L / 2 - 0.2);
          if (i % 2 === 0) { // a band of high windows, the moon through them, and their light on the floor
            const w = Math.min(3.2, s.w - 1.0); at(plane, lit('hview', nightView(K, 0), 0.8), s.x, 4.35, 0.05, w, 1.2, 1); for (let k = 0; k <= 4; k++) at(box(0.06, 1.24, 0.08), dk, s.x - w / 2 + k * w / 4, 4.35, 0.07); at(box(w, 0.06, 0.08), dk, s.x, 4.35, 0.07); for (const q of [-1, 1]) at(box(w + 0.14, 0.09, 0.12), dk, s.x, 4.35 + q * 0.63, 0.07);
            const lg = new THREE.PlaneGeometry(w, 5), p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const v = 0.5 - p.getY(k) / 5; p.setXYZ(k, p.getX(k) * (1 + v * 0.2) + v * 1.6, 0.05, 1.6 + v * 5); } B.add(lg, add2('paneH', paneLight(K), 0x7d9cff, 0.26), F0.clone().multiply(new THREE.Matrix4().makeTranslation(s.x, 0, 0))); }
          else { at(cylG, dk, s.x, 3.05, 0.34, 0.03, 0.6, 0.03, Math.PI / 2 - 0.3); at(coneG(), dk, s.x, 2.92, 0.62, 0.34, 0.26, 0.34); at(sphG, lamp, s.x, 2.8, 0.62, 0.12, 0.09, 0.12); at(plane, add2('hwash', softPool(K), 0xffa850, 0.7), s.x, 1.75, 0.2, 4.2, 2.4, 1); at(plane, add2('hfloor', softPool(K), 0xffa850, 0.45), s.x, 0.05, 2.4, 5.0, 4.4, 1, -Math.PI / 2); } });
        function col(X) { at(box(0.42, H, 0.07), beam, X, H / 2, 0.42); at(box(0.42, H, 0.07), beam, X, H / 2, 0.1); at(box(0.07, H, 0.34), beam, X, H / 2, 0.26); at(box(0.6, 0.12, 0.6), dk, X, 0.06, 0.28); for (const y of [1.2, 2.4]) for (const s2 of [-0.14, 0.14]) at(sphG, dk, X + s2, y, 0.47, 0.035, 0.035, 0.02); }
      }
      B.meshes().forEach((o, i) => { if (i) o.castShadow = false; add(zn, o, ctx.cutOf(zn), 99, false); });      // (only the wall itself, always laid first, throws a shadow)
      // furniture backs onto the wall
      const list = { nurse: ['toyshelf', 'chest', 'desk', 'bed', 'plant', 'tansu', 'nook'], home: ['counter', 'tansu', 'plant', 'fire', 'sofa', 'desk', 'nook'], lab: ['desk2', 'rack', null, 'desk2'], hangar: ['cart', 'rack', 'crates', 'bottles', 'drums'] }[zn];
      let x = -L / 2 + 0.3 + r() * 0.5; for (let q = 0; q < 14 && x < L / 2 - 0.5; q++) { const p = make(list[Math.floor(r() * list.length)]); if (!p) continue; if (x + p.w > L / 2 - 0.15) { x += 0.25; continue; }
        const v = new THREE.Vector3(x + p.w / 2, 0, p.d / 2 + (zn === 'hangar' ? 0.75 : 0.34)).applyMatrix4(F0), ok = placeAt(zn, p, v.x, v.z, R.oz ? Math.PI : -Math.PI / 2, R.beat, 99, { gap: 1.3 }); x += (ok ? p.w : 0.4) + 0.25 + r() * (zn === 'lab' ? 0.5 : 1.3); if (ok && p.onWall) p.onWall(); if (ok && !p.update) { collapse(p.g); p.react = null; } }
    }
  }
  // his chart of the heavens, thrown on the lab's floor from above, its circles turning; it flares with the taps
  if (ctx.rooms.includes(19)) { const b0 = ctx.cutOf('lab'), m0 = new THREE.MeshBasicMaterial({ map: orrery(K), color: 0x5fb8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); FX.maps = []; FX.mapM = m0;
    for (const [db, S, off] of [[1.2, 9, 2.4], [3.4, 11, -1.8], [6.0, 9.5, 1.6]]) { const p = world.posAt(b0 + db); if (b0 + db > world.endBeat - 2) break; const o = new THREE.Mesh(plane, m0), g = new THREE.Group(); o.rotation.x = -Math.PI / 2; o.scale.setScalar(S); o.renderOrder = 4; g.add(o); g.position.set(p.x - 0.707 * off, Y + 0.06, p.z + 0.707 * off); add('lab', g, b0 + db, 3.2, false); FX.maps.push(o); } }
  function scr(k) { const key = 'S' + k; if (!MM[key]) { MM[key] = new THREE.MeshBasicMaterial({ map: screenArt(K, k), toneMapped: false, color: 0xd8e6f0 }); FX.flash.push(MM[key]); } return MM[key]; }
  function penG() { return MM._pen || (MM._pen = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0, -0.34, 0.02, 0.17, 0, 0], 3)); g.computeVertexNormals(); return g; })()); }
  function tuftG() { return MM._tuft || (MM._tuft = new THREE.IcosahedronGeometry(1, 1)); }
  function coneG() { return MM._cone || (MM._cone = new THREE.CylinderGeometry(0.25, 1, 1, 18, 1, true)); }
  function wreath(at, x, y, leaf, red) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; at(tuftG(), leaf, x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.1, 0.12, 0.12, 0.09, a, a, 0); if (i % 3 === 0) at(sphG, red, x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.2, 0.04, 0.04, 0.04); } }
}
const hazard = (K) => tex(K, 'hazard', 64, 32, (g, W, H) => { g.fillStyle = '#e8b030'; g.fillRect(0, 0, W, H); g.fillStyle = '#22242a'; for (const x of [-32, 0, 32, 64]) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 16, H); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } });
const orrery = (K) => tex(K, 'orrery', 1024, 1024, (g, W) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.translate(W / 2, W / 2); const r = K.rng(515);
  const ring = (R, w, a, dash) => { g.strokeStyle = `rgba(190,230,255,${a})`; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.arc(0, 0, R, 0, 6.29); g.stroke(); g.setLineDash([]); };
  ring(490, 3, 0.8); ring(470, 2, 0.4); for (let i = 0; i < 180; i++) { const a = i / 180 * 6.2832, l = i % 15 ? 8 : 20; g.strokeStyle = 'rgba(190,230,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 470, Math.sin(a) * 470); g.lineTo(Math.cos(a) * (470 - l), Math.sin(a) * (470 - l)); g.stroke(); }
  for (const [R, q, a] of [[90, 9, 0.4], [150, 13, 2.2], [225, 18, 4.0], [310, 12, 5.4], [395, 24, 1.1]]) { ring(R, 2.5, 0.5, R > 300 ? [14, 10] : null); const x = Math.cos(a) * R, y = Math.sin(a) * R; g.fillStyle = '#e8f6ff'; g.beginPath(); g.arc(x, y, q, 0, 6.29); g.fill(); g.strokeStyle = 'rgba(190,230,255,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q + 9, 0, 6.29); g.stroke(); }
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 60); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, 'rgba(200,235,255,.8)'); gr.addColorStop(1, 'rgba(120,190,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 60, 0, 6.29); g.fill();
  g.strokeStyle = 'rgba(190,230,255,.45)'; for (let k = 0; k < 4; k++) { let a = r() * 6.28, R = 180 + r() * 230, x = Math.cos(a) * R, y = Math.sin(a) * R; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (r() - 0.5) * 130; y += (r() - 0.5) * 130; g.lineTo(x, y); g.fillStyle = '#d8f0ff'; g.fillRect(x - 4, y - 4, 8, 8); } g.stroke(); } }, false);
// the taps in his lab: every screen flares and settles
export function roomsTap(F, t) { if (F.rooms) F.rooms.t0 = t; }
export function roomsUpdate(F, t) { const X = F.rooms; if (!X) return; if (X.maps && X.maps.length && X.maps.some(o => o.parent.visible)) { X.maps.forEach((o, i) => { o.rotation.z = t * (i % 2 ? -0.07 : 0.07); }); X.mapM.opacity = 0.42 + 0.4 * Math.exp(-Math.max(0, t - X.t0) * 3); } if (!X.flash.length) return; const a = Math.exp(-Math.max(0, t - X.t0) * 4.5); if (a < 0.004 && X.calm) return; X.calm = a < 0.004; for (const m of X.flash) m.color.setRGB(0.84 + 0.45 * a, 0.9 + 0.45 * a, 0.94 + 0.5 * a); }
