// The town hall: the one modern building in a village of tiled roofs. Two storeys of plain concrete with bands of windows, a
// flat roof over the entrance, glass doors. On the night the power is cut it stands dark like everything else, until the
// doors open and the light of its own generator falls down the steps.
//   const h = hall({ lit })    h.userData.open(secs): the doors part and the light comes out     front along +z, 19 m wide
import * as THREE from 'three';
import { Kit, craft, box, rbox, mesh, glow, once, held, tween, ease, canvasTex, METAL, PAINT as FLAT } from 'models/core.js';
import { rng } from './land.js';

const sign = () => once('hallsign', () => canvasTex(512, 96, (g) => { g.fillStyle = '#d9d5ca'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#2a3140'; g.font = '600 64px "Noto Serif CJK JP", "Yu Mincho", "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('町　役　場', 256, 50); }));
export function hall({ seed = 3 } = {}) {
  const g = new THREE.Group(), k = new Kit(seed), r = rng(seed), C = 0xc9c3b6, D = 0xa9a294, W2 = 9.5, F1 = 3.7, H = 7.4; g.name = 'town hall';
  k.add(box(19, H, 9, 0.06), C, FLAT, 0, H / 2, -4.6); k.add(box(19.6, 0.5, 9.6, 0.05), D, FLAT, 0, H + 0.2, -4.6); k.add(box(19.3, 0.34, 0.5, 0.04), D, FLAT, 0, F1 + 0.1, 0.05);
  for (const x of [-9.4, -5.6, -2.35, 2.35, 5.6, 9.4]) k.add(box(0.42, H, 0.36, 0.04), D, FLAT, x, H / 2, 0.05);
  // the porch: a slab on two round posts, two steps, a planter on either side
  k.add(rbox(5.8, 0.34, 3.2, 0.06), 0xdcd7cb, FLAT, 0, F1 - 0.1, 1.6); for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.17, 0.17, F1 - 0.2, 14), 0xe2ddd2, FLAT, s * 2.45, F1 / 2 - 0.1, 2.8); k.add(rbox(1.9, 0.62, 0.9, 0.08), 0x9a9488, FLAT, s * 4.1, 0.31, 1.1); for (let i = 0; i < 7; i++) k.add(new THREE.IcosahedronGeometry(0.34 + r() * 0.16, 1), [0x3f6a44, 0x4c7a4a, 0x355c3e][i % 3], FLAT, s * 4.1 - 0.72 + i * 0.24, 0.78 + r() * 0.12, 1.05 + r() * 0.2); }
  k.add(box(5.4, 0.1, 3.0, 0.03), 0xb5afa3, FLAT, 0, 0.05, 1.5);
  // a clock on the front, a flagpole, tanks on the roof
  k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 28).rotateX(Math.PI / 2), 0xf4f1e8, FLAT, 0, 5.95, 0.16); for (const [a, l] of [[-0.5, 0.42], [1.35, 0.32]]) k.add(box(0.06, l, 0.03, 0.01).translate(0, l / 2 - 0.05, 0), 0x2a2f3a, FLAT, 0, 5.95, 0.26, { rz: a }); k.add(new THREE.CylinderGeometry(0.05, 0.07, 10, 8), 0xdfe3e8, METAL, 7.6, 5, 2.2); k.add(box(2.6, 1.5, 1.8, 0.08), D, FLAT, -5.5, H + 1.2, -5.2); k.add(new THREE.CylinderGeometry(0.75, 0.75, 1.7, 16), 0xb7c2cc, METAL, 5.2, H + 1.3, -5.6);
  const frame = (x, y, w, h) => { for (const s of [-1, 1]) { k.add(box(0.1, h, 0.12, 0.02), 0x6d747e, METAL, x + s * w / 2, y, 0.08); k.add(box(w, 0.1, 0.12, 0.02), 0x6d747e, METAL, x, y + s * h / 2, 0.08); } k.add(box(0.07, h, 0.1, 0.02), 0x6d747e, METAL, x, y, 0.08); };
  const glass = new THREE.MeshStandardMaterial({ color: 0x1b2740, roughness: 0.18, metalness: 0.3 }), P = []; for (const y of [1.95, 5.5]) for (const x of [-7.5, -4.0, 4.0, 7.5]) { frame(x, y, 2.8, 1.7); P.push([x, y, 2.8, 1.7]); }
  g.add(craft(k.geo(0.12)));
  for (const [x, y, w, h] of P) g.add(mesh(new THREE.PlaneGeometry(w, h), glass, x, y, 0.06, false));
  const s = mesh(new THREE.PlaneGeometry(3.6, 0.62), new THREE.MeshStandardMaterial({ map: sign(), roughness: 0.8 }), 0, F1 - 0.1, 3.22, false); g.add(s); for (const o of [s]) o.name = 'sign over the door';
  // the doors, and what is behind them
  const st = held({ on: false }), lightM = new THREE.MeshBasicMaterial({ color: 0x0c1222 }), day = new THREE.Color(2.3, 1.85, 1.25), dark = new THREE.Color(0x0c1222), inside = mesh(new THREE.PlaneGeometry(4.2, 3.0), lightM, 0, 1.6, 0.07, false); held(lightM.color); g.add(inside);
  const leaf = (x) => { const o = new THREE.Group(), q = new Kit(9); for (const e of [-1, 1]) { q.add(box(0.1, 3.0, 0.1, 0.02), 0x8a919b, METAL, e * 1.0, 1.55, 0); q.add(box(2.1, 0.12, 0.1, 0.02), 0x8a919b, METAL, 0, 1.55 + e * 1.45, 0); } q.add(box(0.06, 0.9, 0.12, 0.02), 0xe6eaee, METAL, -Math.sign(x) * 0.72, 1.5, 0.08); o.add(craft(q.geo(0))); const m = mesh(new THREE.PlaneGeometry(2.0, 2.9), once('hallglass', () => new THREE.MeshStandardMaterial({ color: 0x24324e, transparent: true, opacity: 0.55, roughness: 0.15 })), 0, 1.55, 0, false); o.add(m); o.position.set(x, 0, 0.2); g.add(o); return o; }, A = leaf(-1.05), B = leaf(1.05);
  const fan = glow(0xffc987, 11, 1); fan.position.set(0, 1.9, 1.4); fan.material.opacity = 0; g.add(fan);
  g.userData.open = (secs = 0.7) => { if (st.on) return; st.on = true; tween(secs, t => { const e = ease.out(t); A.position.x = -1.05 - 1.75 * e; B.position.x = 1.05 + 1.75 * e; lightM.color.copy(dark).lerp(day, Math.min(1, t * 1.6)); fan.material.opacity = 0.85 * e; }); };
  return g;
}
