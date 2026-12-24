// The night of the comet, from a roof in Tokyo: a flat roof with an iron railing round it, the hut with its aerial on the
// right, tubs of green at the railing on the left, and beyond it all the city, violet with its own light. The sky is what one
// looks at: seven tenths of the picture.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rbox, tube, once, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { corners, posAt, rng, lerp, PI, TAU } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { towers, wires, PAVING } from 'places/city.js';
import { way } from 'places/way.js';

// The roof itself: every square of it that has the way nearer than `room` metres. The outline comes out in steps, as houses
// that were built on have it. Gives back the squares and the edges: { x, z, ry, l } with the outside at +z of the edge
export function steppedRoof(b0, b1, { cell = 7.2, room = 5.4 } = {}) {
  const has = new Set(), key = (i, j) => i + ',' + j, cells = [], edges = [];
  for (let b = b0; b <= b1; b += 0.1) { const p = posAt(b); for (let i = Math.floor((p.x - room) / cell); i <= Math.floor((p.x + room) / cell); i++) for (let j = Math.floor((p.z - room) / cell); j <= Math.floor((p.z + room) / cell); j++) has.add(key(i, j)); }
  for (const k of has) { const [i, j] = k.split(',').map(Number); cells.push([(i + 0.5) * cell, (j + 0.5) * cell]); for (const [di, dj, ry] of [[1, 0, PI / 2], [-1, 0, -PI / 2], [0, 1, 0], [0, -1, PI]]) if (!has.has(key(i + di, j + dj))) edges.push({ x: (i + 0.5 + di / 2) * cell, z: (j + 0.5 + dj / 2) * cell, ry, front: di + dj > 0 }); }
  return { cells, edges, cell };
}
const ROOF = '{ vec2 q = p / 3.6, f = fract(q), e = min(f, 1.0 - f) * 3.6; float n = gN(p * 0.5) * 0.5 + gN(p * 2.1) * 0.3 + gN(p * 9.0) * 0.2; c *= 0.78 + 0.40 * n; c *= 1.0 - 0.45 * gLine(min(e.x, e.y), 0.05); c *= 1.0 - 0.25 * smoothstep(0.55, 0.75, gN(p * 0.23 + 5.0)); rough = 0.7; }';
// a comb of an aerial on a pole: a boom with rods across it, longer to the back
function aerial(k, x, y, z, h) { k.add(box(0.09, h, 0.09, 0.01), 0x39414f, METAL, x, y + h / 2, z); for (const [t, L, dir] of [[0.97, 2.2, 0.4], [0.80, 1.7, 1.5]]) { const c = Math.cos(dir), s = Math.sin(dir), Y = y + h * t; k.add(box(L, 0.05, 0.05, 0.005), 0x39414f, METAL, x, Y, z, { ry: dir }); for (let i = 0; i <= 9; i++) { const u = (i / 9 - 0.5) * L; k.add(box(0.035, 0.035, 1.5 - i * 0.09, 0.004), 0x39414f, METAL, x + u * c, Y, z - u * s, { ry: dir }); } } }
const hut = () => once('roof hut', () => {
  const k = new Kit(9), W = 7.6, D = 6.0, H = 4.6, wall = 0x59616f, dark = 0x343b49;
  k.add(box(W, H, D, 0.04), wall, FLAT, 0, H / 2, 0); k.add(box(W + 1.6, 0.34, D + 1.6, 0.03), 0x6b7382, FLAT, 0, H + 0.17, 0); k.add(box(W + 0.4, 0.5, D + 0.4, 0.03), dark, FLAT, 0, H + 0.55, 0);
  for (const y of [1.55, 3.1]) k.add(box(W + 0.02, 0.05, D + 0.02, 0.002), 0x49515f, FLAT, 0, y, 0);
  // the door with its frame and handle, a lamp over it, a small window, a meter box and pipes that go up the corner
  const F = -D / 2 - 0.02; k.add(box(1.9, 3.0, 0.14, 0.02), 0x2a303c, FLAT, -1.6, 1.5, F); k.add(box(1.6, 2.8, 0.12, 0.02), 0x4b5a5a, METAL, -1.6, 1.42, F - 0.06); k.add(box(0.08, 0.34, 0.10, 0.02), 0xb8c0c8, METAL, -1.0, 1.4, F - 0.17); for (let i = 0; i < 5; i++) k.add(box(0.9, 0.05, 0.05, 0.004), 0x3a4646, FLAT, -1.6, 0.35 + i * 0.13, F - 0.13);
  k.add(box(1.5, 0.9, 0.10, 0.02), 0x222833, METAL, 1.7, 2.9, F); k.add(box(0.7, 1.0, 0.34, 0.03), 0x7a8290, METAL, 0.45, 1.7, F - 0.1); for (const x of [2.9, 3.15, 3.4]) k.add(new THREE.CylinderGeometry(0.06, 0.06, H, 8), 0x808894, METAL, x, H / 2, F - 0.1); k.add(box(2.6, 0.10, 0.9, 0.01), 0x59616f, FLAT, -1.6, 3.35, F - 0.4);
  // on top: the tank on its legs, two machines, the aerials
  for (const [x, z] of [[1.4, -1.0], [3.0, -1.0], [1.4, 1.0], [3.0, 1.0]]) k.add(box(0.12, 1.1, 0.12, 0.01), 0x39414f, METAL, x, H + 1.2, z); k.add(new THREE.CylinderGeometry(1.25, 1.25, 1.9, 22), 0x8a93a2, METAL, 2.2, H + 2.7, 0); for (const y of [2.1, 2.7, 3.3]) k.add(new THREE.TorusGeometry(1.26, 0.035, 6, 24).rotateX(PI / 2), 0x6a7382, METAL, 2.2, H + y, 0); k.add(new THREE.ConeGeometry(1.3, 0.4, 22), 0x78818f, METAL, 2.2, H + 3.85, 0);
  for (const x of [-3.0, -1.5]) { k.add(rbox(1.2, 1.0, 0.8, 0.05), 0x9aa2ae, METAL, x, H + 1.3, 1.4); k.add(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18).rotateX(PI / 2), 0x3a424e, METAL, x, H + 1.3, 0.98); }
  aerial(k, -3.2, H + 0.4, -1.8, 5.4); aerial(k, -0.2, H + 0.4, 1.6, 3.6);
  const g = new THREE.Group(), o = craft(k.geo(0)); g.add(o); const l = mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.1) }), -1.6, 3.15, F - 0.35, false); g.add(l); g.name = 'the hut'; return g;
});
const railing = (cell) => once('roof railing' + cell, () => { const k = new Kit(3), H = 2.0, c = 0x2b3240; k.add(box(cell, 0.5, 0.36, 0.03), 0x5d6676, FLAT, 0, 0.25, 0); k.add(box(cell, 0.13, 0.13, 0.01), c, METAL, 0, H, 0); k.add(box(cell, 0.08, 0.08, 0.01), c, METAL, 0, 0.66, 0); const n = Math.round(cell / 0.36); for (let i = 0; i < n; i++) k.add(box(0.06, H - 0.6, 0.06, 0.005), c, METAL, (i + 0.5) / n * cell - cell / 2, (H + 0.6) / 2, 0); for (const x of [-cell / 2, 0]) k.add(box(0.15, H, 0.15, 0.01), c, METAL, x, H / 2, 0); const o = craft(k.geo(0)); o.name = 'railing'; return o; });

const HUT = -PI * 0.28;
export function* roof(W, B0, B1, { door = 5, seed = 4 } = {}) {
  const r = rng(seed), R = steppedRoof(B0 - 1.6, B1 + 2.2), C = R.cell;
  { const g = new THREE.InstancedMesh(once('roofcell', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), groundMat(ROOF, { colour: 0x6d7689, name: 'roof' }), R.cells.length), m = new THREE.Matrix4(); R.cells.forEach(([x, z], i) => g.setMatrixAt(i, m.makeScale(C, 1, C).setPosition(x, 0, z))); g.receiveShadow = true; g.name = 'roof'; g.computeBoundingSphere(); W.add(g); }
  { const g = new THREE.InstancedMesh(once('roofwall', () => new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)), new THREE.MeshStandardMaterial({ color: 0x4a5266, roughness: 0.9 }), R.edges.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); R.edges.forEach((e, i) => g.setMatrixAt(i, m.compose(new THREE.Vector3(e.x, 0, e.z), q.setFromAxisAngle(up, e.ry), new THREE.Vector3(C, 40, 1)))); g.name = 'house below'; g.computeBoundingSphere(); W.add(g); }
  // the hut on the right of the way; the railing stops at its walls
  let H0 = null; for (const [b, s] of [[door, 13.5], [door, 15], [door + 1, 14], [door - 1, 15], [door + 2, 15.5]]) { const p = W.side(b, 3, s); if (W.gap(p.x, p.z) > 6.4) { H0 = p; W.add(hut(), p.x, p.z, { ry: HUT, solid: true }); break; } }
  { const c = Math.cos(HUT), s = Math.sin(HUT), inHut = (x, z) => { if (!H0) return false; const X = x - H0.x, Z = z - H0.z, u = X * c - Z * s, v = X * s + Z * c; return Math.abs(u) < 4.1 && v > -3.8 && v < 3.3; }, whole = [], N = 36;
    for (const e of R.edges) { const ex = Math.cos(e.ry), ez = -Math.sin(e.ry), free = Array.from({ length: N }, (_, i) => { const u = ((i + 0.5) / N - 0.5) * C; return !inHut(e.x + ex * u, e.z + ez * u); }); if (free.every(Boolean)) { whole.push([e.x, 0, e.z, e.ry]); continue; }
      for (let i = 0; i < N; i++) if (free[i] && !free[i - 1]) { let j = i; while (free[j]) j++; const l = (j - i) / N * C, u = ((i + j) / 2 / N - 0.5) * C; if (l < 0.9) continue; const o = railing(C).clone(); W.add(o, e.x + ex * u, e.z + ez * u, { ry: e.ry }); o.scale.x = l / C; } }
    for (const o of W.many(railing(C), whole)) o.userData.hard = { name: 'the railing', y: 1 }; }
  way(W, B0, B1 + 1, { kind: 'stone', tint: 0x7f8aa2, line: 0xd2def4, glow: 0.12 }); yield;
  // ---- tubs and boxes with green along the railing, clear of its corners and of each other
  { const tub = () => { const k = new Kit(5); k.add(rbox(1.5, 0.7, 0.8, 0.05), 0x5b5148, FLAT, 0, 0.35, 0); return craft(k.geo(0)); }, tubs = [], green = [], E = R.edges.filter(() => r() < 0.34); for (const e of E) for (let i = 0; i < 3; i++) { const u = (r() - 0.5) * C * 0.66, x = e.x + Math.cos(e.ry) * u - Math.sin(e.ry) * 0.9, z = e.z - Math.sin(e.ry) * u - Math.cos(e.ry) * 0.9; if (W.gap(x, z) < 2.7 || !W.clear(x, z, { hw: 0.9, H: 2 })) continue; if (tubs.some(q => Math.hypot(q[0] - x, q[2] - z) < 1.75)) { r(); r(); continue; } tubs.push([x, 0, z, e.ry]); green.push([x, 0.55, z, r() * TAU, 0.42 + r() * 0.24]); } W.many(tub(), tubs); W.many(M.makeBush({ seed: 2 }), green); } yield;
  // ---- the city: low houses close below, then higher and higher, the towers of the west in a cluster in the middle of the
  // picture and one with a spire; red lamps on the roofs, coloured boards between them
  const O = posAt(lerp(B0, B1, 0.35)), at = (a, d) => ({ x: O.x + Math.cos(a) * d, z: O.z + Math.sin(a) * d }), MID = 0.86, N = [], DOWN = -40;
  const far = (a, d, w, h) => { const p = at(a, d); N.push([p.x, p.z, w, w * (0.7 + r() * 0.6), h, a + (r() - 0.5) * 0.5, DOWN]); };
  for (let i = 0; i < 230; i++) { const a = MID + (r() - 0.5) * 2.7, d = 96 + r() ** 1.3 * 150; far(a, d, 9 + r() * 9, 15 + r() * 14 + d * 0.035); }
  for (let i = 0; i < 90; i++) far(MID + (r() - 0.5) * 2.6, 250 + r() * 120, 12 + r() * 12, 34 + r() * 26);
  for (const [a, d, w, h] of [[-0.20, 330, 20, 88], [-0.14, 350, 24, 104], [-0.09, 322, 17, 82], [-0.04, 356, 22, 118], [0.02, 340, 26, 96], [0.07, 366, 20, 124], [0.115, 330, 18, 90], [0.17, 352, 24, 108], [0.26, 340, 20, 78], [-0.34, 340, 22, 74], [0.42, 330, 26, 80], [-0.52, 330, 20, 70], [0.60, 340, 22, 72]]) far(MID + a, d, w, h);
  towers(W, N, { lit: 0.66, seed, tone: 0.34, shadow: false, name: 'the city' }); yield;
  { const own = [], a = MID - 0.285, p = at(a, 318); [[17, 0, 66], [13, 66, 14], [9.5, 80, 11], [6, 91, 9], [3.2, 100, 8]].forEach(([w, y, h], i) => own.push([p.x, DOWN + y, p.z, w, h, w, a, 0xcfd6e4, i * 7 + 3, i ? 1 : 0])); towers(W, [], { list: own, lit: 0.6, seed: 3, tone: 0.55, shadow: false, name: 'the one with the spire' }); W.add(mesh(new THREE.CylinderGeometry(0.15, 0.9, 22, 8), new THREE.MeshStandardMaterial({ color: 0x9aa6c8 }), 0, 0, 0, false), p.x, p.z, { y: DOWN + 119 }); }
  // (its own light over it: soft heaps of rose and violet between the houses, and the lamps of the streets)
  { const dot = once('cityglow', () => canvasTex(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.25, 'rgba(255,255,255,.4)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }));
    const pts = (n, size, op, fn, name) => { const V = [], K = []; for (let i = 0; i < n; i++) { const [a, d, y, c] = fn(i), p = at(a, d); V.push(p.x, y, p.z); K.push(c.r, c.g, c.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); o.name = name; W.add(o); return o; }, c = new THREE.Color();
    pts(60, 80, 0.10, (i) => [MID + (r() - 0.5) * (i < 40 ? 0.7 : 1.9), 215 + r() * 90, DOWN + 18 + r() * 26, c.setHSL(0.80 + r() * 0.14, 0.75, 0.55).clone()], 'its glow');
    pts(900, 2.6, 0.95, () => { const h = r(); return [MID + (r() - 0.5) * 2.4, 90 + r() * 230, DOWN + 3 + r() * 24, (h < 0.5 ? c.setHSL(0.09, 0.9, 0.62) : h < 0.72 ? c.setHSL(0.88, 0.9, 0.6) : h < 0.86 ? c.setHSL(0.55, 0.8, 0.6) : c.setHSL(0.12, 0.5, 0.8)).clone()]; }, 'its lamps');
    pts(60, 4.6, 0.95, (i) => { const q = N[(i * 7) % N.length]; const dx = q[0] - O.x, dz = q[1] - O.z; return [Math.atan2(dz, dx), Math.hypot(dx, dz) - 3, DOWN + q[4] + 1.5, c.setRGB(1, 0.16, 0.18).clone()]; }, 'red lamps on the roofs'); }
  // wires from the aerials to the next house
  { const p = W.side(door, 3, 14), q = W.side(door - 4, 12, -34); W.add(wires([[[p.x, 9, p.z], [q.x, 6, q.z]], [[p.x, 8.2, p.z], [q.x + 3, 5.4, q.z]]], { colour: 0x1a2030 }), 0, 0); }
  // ---- the answers: rings of cold light on the roof, sparks go up; whenever a corner lies near the railing it rings along it
  const lit = stretch(W, B0, B1, { colour: 0xc8ecff, power: 0.85 });
  for (const q of corners(B0 + 0.1, B1)) { W.onTap(q.beat, () => lit.go(q)); }
  yield; return { at, edges: R.edges };
}

// his balcony by day (p_flight.js): the same roof small, its railing painted brown; open(x, z): where the rail has a gap
export function* balcony(W, b0, b1, { open = () => false } = {}) {
  const R = steppedRoof(b0, b1, { room: 4.0, cell: 6 }), C = R.cell, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const g = new THREE.InstancedMesh(once('roofcell', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), groundMat(ROOF, { colour: 0xb8b4b0, name: 'balcony' }), R.cells.length); R.cells.forEach(([x, z], i) => g.setMatrixAt(i, m.makeScale(C, 1, C).setPosition(x, 0, z))); g.receiveShadow = true; g.name = 'balcony'; g.computeBoundingSphere(); W.add(g);
  const w = new THREE.InstancedMesh(once('roofwall', () => new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)), new THREE.MeshStandardMaterial({ color: 0xc8c4be, roughness: 0.9 }), R.edges.length); R.edges.forEach((e, i) => w.setMatrixAt(i, m.compose(new THREE.Vector3(e.x, 0, e.z), q.setFromAxisAngle(up, e.ry), new THREE.Vector3(C, 80, 1)))); w.name = 'house below'; w.computeBoundingSphere(); W.add(w);
  const rail = once('brownrail', () => { const k = new Kit(3), H = 2.1, c = 0x6a3a30; k.add(box(C, 0.14, 0.18, 0.02), c, METAL, 0, H, 0); k.add(box(C, 0.08, 0.08, 0.01), c, METAL, 0, 0.36, 0); for (let i = 0; i < 15; i++) k.add(box(0.07, H - 0.3, 0.07, 0.005), c, METAL, (i + 0.5) / 15 * C - C / 2, (H + 0.36) / 2, 0); for (const x of [-C / 2, 0, C / 2]) k.add(box(0.15, H, 0.15, 0.01), c, METAL, x, H / 2, 0); const o = craft(k.geo(0)); o.name = 'railing'; return o; });
  const E = R.edges.filter(e => ![-0.5, -0.25, 0, 0.25, 0.5].some(t => open(e.x + Math.cos(e.ry) * C * t, e.z - Math.sin(e.ry) * C * t))); for (const o of W.many(rail, E.map(e => [e.x, 0, e.z, e.ry]))) o.userData.hard = { name: 'the railing', y: 1 };
  const green = []; for (const e of E) if ((e.x * 7 + e.z * 3) % 5 < 2) green.push([e.x - Math.sin(e.ry) * 0.8, 0, e.z - Math.cos(e.ry) * 0.8, e.ry, 0.4]); W.many(M.makeBush({ seed: 3 }), green); yield;
}
