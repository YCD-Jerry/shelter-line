// Tokyo at the end of a day: a footbridge across the street, dark against the sky, the first stars over it and the last sun
// between the towers under it. Somebody walks over, on the way home. Nobody she knows; nobody he will remember.
import * as THREE from 'three';
import { Kit, craft, box, mesh, canvasTex, once, METAL, PAINT as FLAT, clamp } from 'models/core.js';
import { towers } from 'places/city.js';
import { midline, PI } from 'places/land.js';
import { crowd } from 'places/people.js';

const LOW = 6.6, HALF = 21, WIDE = 3.4;
const board = () => once('waysign', () => canvasTex(512, 460, (g, w, h) => { g.fillStyle = '#1f4f9c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#eef4ff'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#eef4ff'; const bar = (x, y, a, b) => g.fillRect(x, y, a, b);
  bar(244, 150, 24, 210); bar(110, 300, 292, 24); const tip = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x + dx * 44, y + dy * 44); g.lineTo(x - dy * 30, y + dx * 30); g.lineTo(x + dy * 30, y - dx * 30); g.fill(); }; tip(256, 152, 0, -1); tip(110, 312, -1, 0); tip(402, 312, 1, 0);
  g.font = '600 50px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif'; g.textAlign = 'center'; g.fillText('新宿', 160, 92); g.fillText('四ツ谷', 360, 92); g.fillText('青山', 118, 250); g.fillText('渋谷', 398, 250); g.font = '500 24px sans-serif'; g.fillText('Shinjuku', 160, 124); g.fillText('Yotsuya', 360, 124); g.fillText('Aoyama', 118, 280); g.fillText('Shibuya', 398, 280); }));

export function* bridge(W, b, { walk = [50, 62] } = {}) {
  const L = midline(b - 6, b + 6, { w: 5 }), q = L.bank(b, 0), ry = q.ry + 0.13, k = new Kit(3), STEEL = 0x33425c, DARK = 0x26324a, RAIL = 0x8c6a70;
  k.add(box(2 * HALF, 1.35, 0.3, 0.02), STEEL, METAL, 0, LOW + 0.68, -WIDE / 2); k.add(box(2 * HALF, 1.35, 0.3, 0.02), STEEL, METAL, 0, LOW + 0.68, WIDE / 2); k.add(box(2 * HALF, 0.2, WIDE, 0.02), DARK, METAL, 0, LOW + 0.95, 0);
  for (const s of [-1, 1]) { for (const y of [0.14, 1.28]) k.add(box(2 * HALF, 0.16, 0.44, 0.02), DARK, METAL, 0, LOW + y - 0.06, s * WIDE / 2); for (let i = 0; i <= 21; i++) k.add(box(0.12, 1.1, 0.34, 0.01), DARK, METAL, -HALF + i * 2, LOW + 0.68, s * WIDE / 2); }
  for (let i = 0; i <= 10; i++) k.add(box(0.2, 0.24, WIDE, 0.01), DARK, METAL, -HALF + i * 4.2, LOW + 0.72, 0);
  for (const s of [-1, 1]) { const z = s * (WIDE / 2 - 0.02), y = LOW + 1.4; k.add(box(2 * HALF, 0.11, 0.13, 0.02), RAIL, METAL, 0, y + 1.22, z); k.add(box(2 * HALF, 0.07, 0.08, 0.01), RAIL, METAL, 0, y + 0.18, z); for (let i = 0; i <= 14; i++) k.add(box(0.13, 1.3, 0.13, 0.01), RAIL, METAL, -HALF + i * 3, y + 0.6, z); for (let i = 0; i < 168; i++) if (i % 12) k.add(new THREE.BoxGeometry(0.045, 1.0, 0.045), RAIL, METAL, -HALF + i * 0.25, y + 0.7, z); }
  for (const s of [-1, 1]) k.add(box(0.8, LOW, 0.8, 0.05), DARK, METAL, s * 12.6, LOW / 2, 0);
  const o = craft(k.geo(0.1)); o.name = 'footbridge'; W.add(o, q.x, q.z, { ry });
  const at = (x, z) => [q.x + Math.cos(ry) * x + Math.sin(ry) * z, q.z - Math.sin(ry) * x + Math.cos(ry) * z];
  { const s = mesh(new THREE.PlaneGeometry(3.6, 3.2), new THREE.MeshStandardMaterial({ map: board(), roughness: 0.6, side: THREE.DoubleSide }), 0, 0, 0, false); s.name = 'way sign'; s.userData.hangs = 'on the footbridge'; W.add(s, ...at(-6.4, -WIDE / 2 - 0.3), { y: LOW + 1.0, ry: ry + PI }); } yield;
  // the one who walks over
  { const p = new THREE.Group(); crowd({ add: (m) => p.add(m) }, [[0, 0, 0, 0, 0.9]], { seed: 4, coats: [0x24304a] }); p.name = 'somebody on the footbridge'; W.add(p, q.x, q.z, { ry: ry - PI / 2 }); const y = LOW + 1.05; W.each((c) => { const t = clamp((c - walk[0]) / (walk[1] - walk[0])), [X, Z] = at(9 - 15 * t, -0.4); p.position.set(X, y + 0.04 * Math.abs(Math.sin(c * PI)), Z); }); }
  // towers far behind it, lit from behind, apart from each other so that the sun has room between them
  towers(W, [[-74, 190, 17, 24], [-52, 200, 16, 32], [-30, 186, 15, 21], [-15, 210, 13, 27], [17, 205, 16, 38], [36, 190, 18, 24], [60, 196, 20, 30], [84, 200, 24, 26]].map(([x, z, w, h]) => [...at(x, z), w, w * 0.8, h, ry]), { lit: 0.12, seed: 3, name: 'towers behind the footbridge', shadow: false }); yield;
}
