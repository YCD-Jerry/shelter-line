// Traffic lights as they stand at a kerb in Japan: a slender pale pole, on a long arm three lamps side by side in a flat grey case, green to the
// left; lower down the small ones for those who walk, a man in each. Cars and walkers never have green together. Twice life size like the people.
//
//   put(stoplight({ arm: 9, go: 2, walk: [PI / 2] }), u, s, 0, turn)      looks toward +z, at the cars it is for; its arm reaches out toward +x
//     arm    metres          go     0 green, 1 amber, 2 red          pole   its colour (0x9a9c97)
//     walk   which way each of the small lamps looks (turns round the pole): green when go is 2, otherwise red
//     name   a white plate over the arm with the crossing's name on it
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, tube, once, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';

const { PI, sin, cos } = Math, LIT = [0x35f0c4, 0xffc040, 0xff4433], OUT = [0x2c4a45, 0x4d4529, 0x4a2723], CASE = 0xb4b8b4, HOOD = 0x8f9490, H = 13.0, ARM = 10.9;
const flat = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), disc = (r) => once('lens ' + r, () => new THREE.CircleGeometry(r, 18)), stem = (a, b, h, n = 12) => once(`stem ${a},${b},${h}`, () => new THREE.CylinderGeometry(a, b, h, n));
// (the hood over a lens is seen from below too: a skin to either side)
const hood = (r, l) => once(`hood ${r},${l}`, () => { const one = (q, n) => { const g = new THREE.CylinderGeometry(q, q, l, 14, 1, true, PI * 0.42, PI * 1.16).rotateX(PI / 2); if (n) { g.index.array.reverse(); g.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); } return g; }, k = new Kit(1); k.add(one(r, 0), HOOD, METAL); k.add(one(r - 0.02, 1), 0x4d514e, FLAT); return k.geo(0); });
const lit = (c) => once('lamp that burns ' + c, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5) }));
const man = (go) => once('man in the lamp ' + go, () => canvasTex(96, 96, (g) => { g.fillStyle = '#07100e'; g.fillRect(0, 0, 96, 96); g.fillStyle = g.strokeStyle = go ? '#5dffd0' : '#ff5a44'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(50, 19, 9, 0, 7); g.fill(); g.lineWidth = 13; g.beginPath(); g.moveTo(48, 38); g.lineTo(47, 56); g.stroke(); g.lineWidth = 8; g.beginPath(); if (go) { g.moveTo(47, 58); g.lineTo(62, 84); g.moveTo(47, 58); g.lineTo(32, 84); g.moveTo(50, 38); g.lineTo(66, 54); g.moveTo(46, 38); g.lineTo(32, 54); } else { g.moveTo(43, 58); g.lineTo(43, 86); g.moveTo(53, 58); g.lineTo(53, 86); g.moveTo(38, 36); g.lineTo(37, 58); g.moveTo(58, 36); g.lineTo(59, 58); } g.stroke(); }));
const glass = (go) => once('lamp of the walkers ' + go, () => new THREE.MeshBasicMaterial({ map: man(go), color: new THREE.Color(1.35, 1.35, 1.35) }));
const plate = (t) => once('name plate ' + t, () => new THREE.MeshStandardMaterial({ roughness: 0.55, map: canvasTex(512, 116, (g, w, h) => { g.fillStyle = '#f6f8f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3f9c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 74px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif'; g.fillText(t, w / 2, h * 0.54, w * 0.92); }) }));

export const stoplight = ({ arm = 9, go = 2, walk = [], pole = 0x9a9c97, name = null } = {}) => once(`stoplight ${arm},${go},${walk},${pole},${name}`, () => {
  const o = new THREE.Group(), k = new Kit(3), lamp = (x, y, z, ry, g, m) => { const q = mesh(g, m, x, y, z, false); q.rotation.y = ry; o.add(q); }; o.name = 'traffic lights'; o.userData.hangs = 'on its pole';
  k.add(stem(0.17, 0.25, H), pole, METAL, 0, H / 2, 0); k.add(stem(0.30, 0.34, 1.0), pole, METAL, 0, 0.5, 0); k.add(once('cap of a pole', () => new THREE.SphereGeometry(0.175, 12, 6, 0, PI * 2, 0, PI / 2)), pole, METAL, 0, H, 0); k.add(flat(0.62, 1.15, 0.46), 0xc3c6c1, METAL, 0, 3.0, -0.38);
  k.add(tube([[0, ARM - 0.5, 0], [0.7, ARM + 0.12, 0], [arm * 0.5, ARM + 0.2, 0], [arm, ARM + 0.2, 0]], 0.10, 14, 8), pole, METAL); rod(k, [0, H - 0.5, 0], [arm * 0.62, ARM + 0.24, 0], 0.035, pole);
  // the three lamps: a flat case, hoods over them
  const cx = arm - 2.1, y = ARM - 0.72; k.add(box(3.72, 1.22, 0.30, 0.14), CASE, METAL, cx, y, 0.12); k.add(flat(3.4, 0.9, 0.12), 0xa2a6a2, METAL, cx, y, -0.08); for (const e of [-1, 1]) k.add(flat(0.12, 0.42, 0.12), pole, METAL, cx + e * 1.1, y + 0.72, 0.04);
  for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * 1.16; k.add(disc(0.46), 0x23272a, FLAT, x, y, 0.275); if (i !== go) k.add(disc(0.42), OUT[i], METAL, x, y, 0.285); else lamp(x, y, 0.29, 0, disc(0.42), lit(LIT[i])); k.add(hood(0.49, 0.62), 0xffffff, METAL, x, y, 0.56); }
  // the small ones, one over the other: red above, green below
  for (const t of walk) { const s = sin(t), c = cos(t), at = (a, b) => [c * a + s * b, -s * a + c * b], [x, z] = at(0, 0.62); k.add(box(0.94, 1.78, 0.42, 0.06), CASE, METAL, x, 5.5, z, { ry: t }); { const [a, b] = at(0, 0.28); k.add(flat(0.12, 0.12, 0.5), pole, METAL, a, 5.5, b, { ry: t }); }
    [[0.43, 0], [-0.43, 1]].forEach(([dy, g]) => { const on = (go === 2) === !!g, [a, b] = at(0, 0.842), [p, q] = at(0, 1.03); if (on) lamp(a, 5.5 + dy, b, t, flat2(), glass(g)); else k.add(flat2(), 0x161b1b, METAL, a, 5.5 + dy, b, { ry: t }); k.add(flat(0.86, 0.05, 0.42), HOOD, METAL, p, 5.5 + dy + 0.41, q, { ry: t }); }); }
  if (name) { k.add(flat(4.3, 1.0, 0.08), 0xdfe2df, METAL, cx - 0.1, ARM + 0.86, 0); lamp(cx - 0.1, ARM + 0.86, 0.05, 0, once('name plate', () => new THREE.PlaneGeometry(4.2, 0.95)), plate(name)); }
  o.add(craft(k.geo(0))); return o;
});
const flat2 = () => once('small lens', () => new THREE.PlaneGeometry(0.74, 0.74));
