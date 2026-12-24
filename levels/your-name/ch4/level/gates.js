// Out of the train: the platform she runs over, and the row of ticket gates at the end of it, green lamps on, under the board with
// the station's name. Everybody else has all the time in the world.
import * as THREE from 'three';
import { Kit, craft, box, rbox, mesh, once, rng, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { midline, PI } from 'places/land.js';
import { crowd } from 'places/people.js';
import { makeBench } from 'models/play.js';
import { makeVendingMachine } from 'models/street.js';

const GREEN = 0x3f9e57, glowing = (c) => once('gatelamp' + c, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5) }));
// one gate: a long low cabinet of steel, a green side, a glass flap folded away, the pad one touches, an arrow that shines
function gate() {
  const g = new THREE.Group(), k = new Kit(3); k.add(rbox(0.42, 1.5, 3.2, 0.1), 0xdfe5ea, METAL, 0, 0.78, 0); k.add(box(0.45, 0.62, 3.0, 0.03), GREEN, FLAT, 0, 0.86, 0); k.add(rbox(0.5, 0.1, 3.3, 0.04), 0x46525e, METAL, 0, 1.56, 0); k.add(box(0.36, 0.05, 0.62, 0.02), 0x1f3f8e, GLAZE, 0, 1.63, -1.1); k.add(box(0.06, 0.8, 0.5, 0.02), 0x9fc6d8, GLAZE, 0.26, 0.98, 0.5);
  g.add(craft(k.geo(0))); g.add(mesh(box(0.24, 0.24, 0.04, 0.01), glowing(0x58e07a), 0, 1.12, -1.62, false)); g.name = 'ticket gate'; return g;
}
const board = () => canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#f6f8f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f9e57'; c.fillRect(0, h - 44, w, 44); c.fillStyle = '#26313a'; c.textAlign = 'center'; c.font = '700 118px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif'; c.fillText('千駄ケ谷駅', w / 2, 128); c.font = '500 46px "Noto Sans CJK JP", "Hiragino Sans", sans-serif'; c.fillText('Sendagaya Station', w / 2, 192); });

export function gates(W, at, { from = at - 3 } = {}) {
  const L = midline(from, at + 4, { w: 3 }), m = L.bank(at, 0), r = rng(5), put = (q) => L.bank(at, q), P = []; for (let q = -23; q <= 23; q += 1.9) { const p = put(q); if (W.gap(p.x, p.z) < 2.9) continue; P.push([p.x, 0, p.z, m.ry]); }
  const g = gate(); W.many(g, P); for (const [x, , z] of P) W.solids?.add?.(new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 3.2).rotateY(m.ry).translate(x, 0.8, z)), W.cur, {});
  // the beam over them, on two posts outside, and the board
  const o = new THREE.Group(), k = new Kit(4); for (const s of [-1, 1]) k.add(box(0.7, 8.6, 0.7, 0.05), 0xe4e8e8, METAL, s * 24.6, 4.3, 0); k.add(box(50, 1.0, 1.0, 0.05), 0xe4e8e8, METAL, 0, 8.6, 0, { v: 0 }); k.add(box(50.2, 0.26, 1.1, 0.03), GREEN, FLAT, 0, 8.05, 0, { v: 0 }); o.add(craft(k.geo(0))); const s = mesh(new THREE.PlaneGeometry(13, 3.25).rotateY(PI), new THREE.MeshStandardMaterial({ map: board(), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.12 }), 9, 10.7, -0.6, false); s.material.emissiveMap = s.material.map; o.add(s); const back = new Kit(1); back.add(box(13.3, 3.5, 0.4, 0.04), 0x9aa6ac, METAL, 9, 10.7, -0.35); o.add(craft(back.geo(0))); o.name = 'station board'; W.add(o, m.x, m.z, { ry: m.ry });
  // who waits, who goes to work
  const F = []; for (let i = 0; i < 60 && F.length < 26; i++) { const b = from + r() * (at + 3 - from), q = (r() < 0.5 ? -1 : 1) * (6 + r() * 17), p = L.bank(b, q); if (W.gap(p.x, p.z) < 3 || Math.abs(b - at) < 0.35 || F.some(f => Math.hypot(f[0] - p.x, f[1] - p.z) < 1.6) || !W.clear(p.x, p.z, { hw: 0.7, H: 3.2 })) continue; F.push([p.x, p.z, m.ry + (r() < 0.7 ? 0 : PI) + (r() - 0.5) * 0.5, 0, 0.86]); } crowd(W, F, { seed: 12, coats: [0x2b3248, 0x4a4238, 0xe8e2d6, 0x6d7480, 0xb8574a] });
  for (const [b, q, v] of [[from + 0.3, -14, 0], [from + 0.3, 15, 1], [from + 1.5, -17, 2]]) { const p = L.bank(b, q); if (W.gap(p.x, p.z) < 3 || !W.clear(p.x, p.z, { hw: 1.4, H: 3 })) continue; W.add(v === 2 ? makeBench({ seed: 3 }) : makeVendingMachine({ variant: v, seed: v }), p.x, p.z, { ry: m.ry + PI, solid: true }); }
}
