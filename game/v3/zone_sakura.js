// Bars 70.7-71.7: the garden under the cherries. (2026-12-22, round 22 pass 2)
// gardenGate(H): the gate at its end, as carpenters make one: two round-edged posts on stone feet, a heavy cross beam run
// through them and pinned, a gabled roof of grey tiles laid in courses (the rounds over the hollows), a ridge with its end
// tiles, rafters under the eaves, both lattice doors standing open. The opening is full of white light (world.js).
import * as THREE from 'three';
import { join, TR } from './zone_bath.js';

// one side of a tiled roof: W along the ridge, L down the slope, its foot turning up a little; courses overlap
function tileSlope(W, L, pitch) {
  const T = 0.36, n = Math.round(W / T), seg = 5, nc = Math.round(L / 0.36), pos = [], idx = [], nx = n * seg + 1, rows = [];
  for (let c = 0; c < nc; c++) rows.push([c / nc, 0], [(c + 0.999) / nc, 0.055]);      // (each course lifts at its foot, over the next)
  for (const [t, up] of rows) for (let i = 0; i < nx; i++) { const x = -W / 2 + W * i / (nx - 1), a = (i / seg) % 1, rnd = a < 0.5 ? Math.sin(a * 2 * Math.PI) * 0.085 : -Math.sin((a - 0.5) * 2 * Math.PI) * 0.03;
    const s = t * L, curve = 0.16 * t * t + 0.10 * Math.pow(Math.abs(x) / (W / 2), 6); pos.push(x, -s * Math.sin(pitch) + rnd + up + curve, s * Math.cos(pitch)); }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function gardenGate(H, HW, HG) {      // H: { mat, mesh, rbox, cyl }; HW half the opening, HG the beam's height
  const { mat, mesh, cyl } = H, rbox = (w, h, d, r) => Math.min(w, h, d) > 0.21 ? H.rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), g = new THREE.Group(), W = 2 * HW + 2.6, L = 1.75, P = 0.5, wd = mat(0x5a3d2c, { r: 0.72 }), dk = mat(0x3d2a20, { r: 0.75 }), tl = mat(0x6d727c, { r: 0.38 }), st = mat(0x9c978b, { r: 0.95 }), y0 = HG + 0.95;
  const wood = [], dark = [], tile = [], stone = [], B = (l, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.03) => l.push([rbox(w, h, d, r), TR(x, y, z, rx, ry, rz)]);
  for (const s of [-1, 1]) {
    B(wood, 0.44, HG + 0.5, 0.44, s * HW, (HG + 0.5) / 2 + 0.2, 0, 0, 0, 0, 0.07); stone.push([new THREE.CylinderGeometry(0.42, 0.52, 0.32, 14), TR(s * HW, 0.14, 0)]);
    B(wood, 0.26, HG - 0.4, 0.26, s * HW, (HG - 0.4) / 2, -1.25, 0, 0, 0, 0.05); stone.push([new THREE.CylinderGeometry(0.28, 0.35, 0.24, 12), TR(s * HW, 0.1, -1.25)]); B(wood, 0.16, 0.24, 1.7, s * HW, HG - 1.0, -0.6); B(wood, 0.14, 0.2, 1.5, s * HW, 1.0, -0.62);      // the stay post behind
    B(dark, 0.5, 0.13, 0.5, s * HW, HG - 0.2, 0); B(dark, 0.12, 0.5, 0.12, s * (HW + 0.62), HG - 0.62, 0, 0, 0, 0, 0.02);                                                     // the pin outside
    B(wood, 0.34, 0.24, 2.7, s * HW, HG + 0.34, -0.0, 0, 0, 0, 0.05); B(wood, 0.24, 0.62, 0.24, s * HW, HG + 0.62, 0);                                                              // the bracket and king post
    // a door leaf, open: frame, rails, a lattice above, boards below
    const a = s > 0 ? Math.PI - 0.32 : 0.32, hx = s * (HW - 0.24), LW = HW * 0.62, at = (l, w, h, d, u, y, r = 0.02) => l.push([rbox(w, h, d, r), new THREE.Matrix4().makeTranslation(hx, 0, -0.12).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 + (s > 0 ? 0.28 : -0.28))).multiply(new THREE.Matrix4().makeTranslation(u, y, 0))]); void a;
    for (const u of [0.06, LW - 0.06]) at(wood, 0.13, 3.1, 0.12, u, 1.75); for (const y of [0.26, 1.35, 3.24]) at(wood, LW, 0.14, 0.12, LW / 2, y); for (let k = 1; k < 5; k++) at(dark, LW / 5 - 0.03, 1.0, 0.04, LW * (k - 0.5) / 4.0, 0.8, 0.01); for (let k = 1; k < 8; k++) at(dark, 0.045, 1.85, 0.05, LW * k / 8, 2.3, 0.01); for (const y of [1.8, 2.3, 2.8]) at(dark, LW, 0.045, 0.05, LW / 2, y, 0.01);
  }
  B(wood, 2 * HW + 1.9, 0.46, 0.4, 0, HG - 0.62, 0, 0, 0, 0, 0.07); B(wood, 2 * HW + 0.9, 0.22, 0.26, 0, HG + 0.12, 0); for (const z of [-1.1, 1.1]) B(wood, W - 0.5, 0.2, 0.22, 0, HG + 0.52, z); B(wood, W - 0.4, 0.24, 0.24, 0, y0 - 0.12, 0);
  for (let i = 0; i <= 24; i++) for (const s of [-1, 1]) dark.push([rbox(0.08, 0.1, L + 0.06, 0.015), TR(-W / 2 + 0.25 + (W - 0.5) * i / 24, y0 - 0.10 - Math.sin(P) * L / 2, s * Math.cos(P) * L / 2, s * P)]);
  for (const s of [-1, 1]) { const b = rbox(W - 0.1, 0.05, L, 0.01); wood.push([b, TR(0, y0 - 0.02 - Math.sin(P) * L / 2, s * Math.cos(P) * L / 2, s * P)]);
    for (const e of [-1, 1]) wood.push([rbox(0.09, 0.3, L + 0.12, 0.03), TR(e * (W / 2 - 0.05), y0 - 0.1 - Math.sin(P) * L / 2, s * Math.cos(P) * L / 2, s * P)]);      // the barge boards
    tile.push([tileSlope(W, L + 0.12, P), new THREE.Matrix4().makeTranslation(0, y0 + 0.06, 0).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI))]);
    for (let i = 0; i < Math.round(W / 0.36); i++) tile.push([new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12), TR(s * (-W / 2 + 0.09 + i * 0.36 * W / (Math.round(W / 0.36) * 0.36)), y0 + 0.31 - Math.sin(P) * (L + 0.12), s * (Math.cos(P) * (L + 0.12)), Math.PI / 2)]); }      // round end tiles along the eave
  for (const [h, d, y] of [[0.1, 0.42, 0.1], [0.09, 0.36, 0.2], [0.09, 0.3, 0.3]]) tile.push([rbox(W + 0.06, h, d, 0.02), TR(0, y0 + y, 0)]); tile.push([new THREE.CylinderGeometry(0.13, 0.13, W + 0.16, 14), TR(0, y0 + 0.4, 0, 0, 0, Math.PI / 2)]);
  for (const s of [-1, 1]) { tile.push([new THREE.CylinderGeometry(0.34, 0.4, 0.12, 6), TR(s * (W / 2 + 0.08), y0 + 0.3, 0, 0, 0, Math.PI / 2)]); tile.push([new THREE.CylinderGeometry(0.15, 0.15, 0.16, 16), TR(s * (W / 2 + 0.12), y0 + 0.32, 0, 0, 0, Math.PI / 2)]); tile.push([new THREE.ConeGeometry(0.1, 0.34, 8), TR(s * (W / 2 + 0.05), y0 + 0.66, 0)]); }
  tl.side = THREE.DoubleSide; const roof = mesh(join(tile), tl); roof.castShadow = false;      // (the boards under the tiles cast the roof's shadow)
  g.add(mesh(join(wood), wd), mesh(join(dark), dk), roof, mesh(join(stone), st));
  return g;
}
// a street planter: a cast trough with a lip and feet, a heap of small box leaves, flowers on stems standing out of it
export function flowerTrough(H, leavesGeo, leafM, r) {
  const { mat, mesh, rbox, sphere } = H, g = new THREE.Group(), con = mat(0xc4bdb0, { r: 0.9 }), W = 1.4, D = 0.55;
  const parts = [[rbox(W - 0.06, 0.4, D - 0.06, 0.04), TR(0, 0.27, 0)], [rbox(W + 0.02, 0.1, D + 0.02, 0.03), TR(0, 0.47, 0)], [rbox(W - 0.14, 0.05, 0.02, 0.008), TR(0, 0.33, D / 2 - 0.025)], [rbox(W - 0.14, 0.05, 0.02, 0.008), TR(0, 0.33, -D / 2 + 0.025)]]; for (const s of [-1, 1]) parts.push([rbox(0.2, 0.1, D - 0.1, 0.02), TR(s * 0.48, 0.05, 0)]);
  g.add(mesh(join(parts), con)); const soil = mesh(rbox(W - 0.12, 0.04, D - 0.12, 0.01), mat(0x4a3a2e, { r: 1 }), 0, 0.51, 0, false); g.add(soil);
  for (let k = 0; k < 3; k++) { const l = mesh(leavesGeo(k), leafM, -0.44 + k * 0.44, 0.42, (r() - 0.5) * 0.06); l.rotation.y = r() * 6.28; l.scale.set(0.52, 0.42 + r() * 0.1, 0.4); g.add(l); }
  const C = [0xf08aac, 0xfff4f4, 0xf7cf4e, 0xe86a7c], c0 = Math.floor(r() * 4), stems = [], pet = [[], []], eye = [];
  for (let i = 0; i < 13; i++) { const x = (r() - 0.5) * (W - 0.2), z = (r() - 0.5) * (D + 0.05), h = 0.82 + r() * 0.24, rx = (r() - 0.5) * 0.8, rz = (r() - 0.5) * 0.8, M = TR(x, h, z, rx, 0, rz); stems.push([new THREE.CylinderGeometry(0.012, 0.012, 0.36, 4), TR(x, h - 0.18, z)]); eye.push([new THREE.SphereGeometry(0.028, 8, 6), M.clone().multiply(TR(0, 0.02, 0))]);
    for (let k = 0; k < 6; k++) pet[i % 2].push([petalG(), M.clone().multiply(TR(0, 0, 0, 0, k * 1.047, 0))]); }
  g.add(mesh(join(stems), mat(0x5a8a48, { r: 0.8 }), 0, 0, 0, false), mesh(join(eye), mat(0xf2b63a, { r: 0.7 }), 0, 0, 0, false)); pet.forEach((p, i) => { const m = mat(C[(c0 + i) % 4], { r: 0.7, side: THREE.DoubleSide }); g.add(mesh(join(p), m)); }); void sphere;
  return g;
}
let PG = null; function petalG() { return PG || (PG = (() => { const g = new THREE.CircleGeometry(1, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 0.038, 0.012 + 0.02 * y * y, 0.058 + y * 0.05); } g.computeVertexNormals(); return g; })()); }
