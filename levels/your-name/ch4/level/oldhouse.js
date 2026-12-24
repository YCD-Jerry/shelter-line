// A house of her town, as they stood on the slope over the lake: a stone foot, dark posts with white plaster between them, paper doors with
// the light on behind, a veranda, and two roofs of round grey tiles. Its front looks toward +z. Two meshes: the house, and what shines in it
import * as THREE from 'three';
import { Kit, craft, box, once, WOOD, PAINT as FLAT } from 'models/core.js';

const PLASTER = 0xf3eadb, BEAM = 0x4a3226, BOARD = 0x6b4a34, TILE = 0x66717f, RIDGE = 0x4d5763, STONE = 0xa9a294, PAPER = 0xffe2ac;
// one slope of a roof: a board, and the tiles on it, row beside row from the ridge down. w along the ridge, l down the slope
function slope(k, w, l, x, y, z, a, back) {
  const g = once(`oldroof${w},${l}`, () => { const n = Math.round(w / 0.36), q = new Kit(1); q.add(box(w, 0.12, l, 0.02), RIDGE, FLAT, 0, 0, l / 2); for (let i = 0; i < n; i++) q.add(new THREE.CylinderGeometry(0.115, 0.115, l, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0), i % 2 ? TILE : 0x707b89, FLAT, -w / 2 + (i + 0.5) * w / n, 0.07, l / 2); for (let j = 1; j * 0.62 < l; j++) q.add(box(w, 0.05, 0.07, 0.01), 0x56606d, FLAT, 0, 0.09, j * 0.62); for (let i = 0; i < n; i++) q.add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 8).rotateX(Math.PI / 2), 0x7d8896, FLAT, -w / 2 + (i + 0.5) * w / n, 0.06, l + 0.03); return q.geo(0.06); });
  const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(back ? Math.PI : 0)).multiply(new THREE.Matrix4().makeRotationX(a)); k.push(g, m);
}
// a paper door or window: the light behind it, and the lattice before it
function paper(L, k, w, h, x, y, z, ry = 0, nx = 3, ny = 5) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, v, d) => [x + c * u + s * d, y + v, z - s * u + c * d]; L.add(box(w, h, 0.05, 0.01), PAPER, FLAT, ...at(0, 0, 0), { ry });
  for (let i = 0; i <= nx; i++) k.add(box(i % nx ? 0.045 : 0.12, h, 0.08, 0.01), BEAM, WOOD, ...at(-w / 2 + i * w / nx, 0, 0.04), { ry }); for (let j = 0; j <= ny; j++) k.add(box(w, j % ny ? 0.04 : 0.12, 0.08, 0.01), BEAM, WOOD, ...at(0, -h / 2 + j * h / ny, 0.04), { ry });
}
export function oldHouse({ seed = 1, floors = 2 } = {}) {
  const geo = once(`oldhouse${seed},${floors}`, () => {
    const k = new Kit(seed), L = new Kit(seed + 5), roofs = [], R = { push: (g, m) => roofs.push([g, m]) }, W = 9, D = 6, H = 3.1, W2 = 6.4, D2 = 4.4, H2 = 2.2;
    k.add(box(W + 0.5, 0.6, D + 0.5, 0.05), STONE, FLAT, 0, 0.3, 0); k.add(box(W, H, D, 0.02), PLASTER, FLAT, 0, 0.6 + H / 2, 0); k.add(box(W + 0.06, 0.95, D + 0.06, 0.02), BOARD, WOOD, 0, 1.05, 0); for (let i = 0; i < 6; i++) k.add(box(W + 0.1, 0.03, D + 0.1, 0.005), BEAM, WOOD, 0, 0.68 + i * 0.16, 0);
    const posts = (w, d, y, h) => { for (let i = 0; i <= Math.round(w / 1.6); i++) for (const s of [-1, 1]) k.add(box(0.17, h, 0.1, 0.02), BEAM, WOOD, -w / 2 + i * w / Math.round(w / 1.6), y + h / 2, s * (d / 2 + 0.03)); for (let i = 0; i <= Math.round(d / 1.5); i++) for (const s of [-1, 1]) k.add(box(0.1, h, 0.17, 0.02), BEAM, WOOD, s * (w / 2 + 0.03), y + h / 2, -d / 2 + i * d / Math.round(d / 1.5)); for (const v of [0.08, h - 0.1]) k.add(box(w + 0.16, 0.16, d + 0.16, 0.02), BEAM, WOOD, 0, y + v, 0); };
    posts(W, D, 0.6, H); for (let i = 0; i < 4; i++) paper(L, k, 1.6, 2.2, -2.7 + i * 1.75, 1.85, D / 2 + 0.1); for (const s of [-1, 1]) paper(L, k, 1.7, 1.2, s * (W / 2 + 0.09), 2.35, -0.6 * s, s * Math.PI / 2, 5, 3);
    k.add(box(7.6, 0.12, 1.25, 0.02), 0x8a6242, WOOD, -0.1, 0.66, D / 2 + 0.7); for (let i = 0; i < 5; i++) { k.add(box(0.13, 0.6, 0.13, 0.02), BEAM, WOOD, -3.7 + i * 1.8, 0.3, D / 2 + 1.2); k.add(box(0.13, 2.75, 0.13, 0.02), BEAM, WOOD, -3.7 + i * 1.8, 2.0, D / 2 + 1.25); } k.add(box(1.5, 0.3, 0.6, 0.06), STONE, FLAT, 0, 0.15, D / 2 + 1.7);
    L.add(new THREE.SphereGeometry(0.2, 10, 8), PAPER, FLAT, 3.1, 2.7, D / 2 + 0.85, { sy: 1.4 });                                             // the lamp over the veranda
    const top = 0.6 + H; if (floors > 1) { for (const [w, l, x, z, back] of [[W + 1.6, 2.5, 0, D2 / 2 - 0.1, false], [W + 1.6, 2.0, 0, -D2 / 2 + 0.1, true]]) slope(R, w, l, x, top + 0.95, z, 0.40, back); k.add(box(W2, H2, D2, 0.02), PLASTER, FLAT, 0, top + 0.5 + H2 / 2, 0); posts(W2, D2, top + 0.5, H2); for (const x of [-1.6, 1.6]) paper(L, k, 2.6, 1.1, x, top + 1.75, D2 / 2 + 0.1, 0, 9, 1); for (const s of [-1, 1]) paper(L, k, 1.5, 0.9, s * (W2 / 2 + 0.09), top + 1.75, 0, s * Math.PI / 2, 5, 2); for (const s of [-1, 1]) k.add(box((W - W2) / 2, 1.0, D2, 0.02), PLASTER, FLAT, s * (W + W2) / 4, top + 0.45, 0); }
    const w = floors > 1 ? W2 : W, d = floors > 1 ? D2 : D, y = floors > 1 ? top + 0.5 + H2 : top, A = 0.60, run = d / 2 + 0.95, l = run / Math.cos(A), h = Math.tan(A) * d / 2; for (const back of [false, true]) slope(R, w + 1.7, l, 0, y + h + 0.1, 0, A, back);
    k.add(box(w + 1.9, 0.34, 0.42, 0.08), RIDGE, FLAT, 0, y + h + 0.3, 0); for (const s of [-1, 1]) { k.add(box(0.3, 0.75, 0.6, 0.1), RIDGE, FLAT, s * (w / 2 + 0.95), y + h + 0.42, 0); const sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }).rotateY(Math.PI / 2), PLASTER, FLAT, s * w / 2 - 0.06, y, 0); k.add(box(0.16, h, 0.18, 0.02), BEAM, WOOD, s * (w / 2 + 0.08), y + h / 2, 0); k.add(box(0.16, 0.16, d * 0.55, 0.02), BEAM, WOOD, s * (w / 2 + 0.08), y + h * 0.42, 0); }
    return { body: k.geo(0.1), light: L.geo(0), roofs };
  });
  const g = new THREE.Group(); g.add(craft(geo.body)); for (const [q, m] of geo.roofs) { const o = craft(q); o.applyMatrix4(m); g.add(o); } const l = craft(geo.light); l.name = 'light'; g.add(l); g.name = 'old house'; return g;
}
