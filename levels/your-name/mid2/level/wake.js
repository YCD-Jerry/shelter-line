// The end of that day: he wakes in his own bed, in his own city. Behind him a drawn curtain with the morning in it. He sits quite
// still; then a tear runs down and drops, and he does not know why. Five seconds, nothing else moves.
import * as THREE from 'three';
import { once, canvasTex, mesh, held } from 'models/core.js';
import { acts } from 'places/acts.js';
import { light } from 'places/lights.js';
import { T, BED, bed } from './plan.js';

const [A0, AF] = light.noon;
// all the light there is comes through the cloth behind him: a clear edge round his hair and shoulders, his face in soft blue shade
export const MORNING = [{ ...A0, con: 1.1, exposure: 1.02, sat: 1.0, bloom: 0.7, sun: { colour: 0xfff0d4, k: 4.6, x: 14, z: 26, y: 22 }, sky: 0xb4c4e4, ground: 0xc8c0c4, hemi: 1.5, fog: [200, 900] }, { ...AF, shade: [0.86, 0.90, 1.08], lift: 0.2, leak: 0.16, rim: [1, 0.96, 0.86], rimK: 0.9 }];

// the cloth, painted: folds from top to bottom, the frame of the window as a soft shadow behind it, brightest in the middle
const cloth = () => once('mid2 curtain', () => canvasTex(1024, 640, (g, w, h) => {
  g.fillStyle = '#dfe6ee'; g.fillRect(0, 0, w, h); const sun = g.createRadialGradient(w * 0.60, h * 0.42, 20, w * 0.60, h * 0.42, w * 0.62); sun.addColorStop(0, 'rgba(255,250,232,1)'); sun.addColorStop(0.45, 'rgba(255,246,226,.75)'); sun.addColorStop(1, 'rgba(190,206,228,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  g.filter = 'blur(7px)'; g.fillStyle = 'rgba(128,146,178,.38)'; for (const x of [0.06, 0.49, 0.93]) g.fillRect(w * x, 0, 24, h); g.fillRect(0, h * 0.80, w, 22); g.fillStyle = 'rgba(128,146,178,.5)'; g.fillRect(0, h * 0.9, w, h * 0.1);
  g.filter = 'blur(2.5px)'; let x = -10, s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (x < w) { const b = 14 + r() * 30, l = g.createLinearGradient(x, 0, x + b, 0), k = 0.10 + 0.14 * r(); l.addColorStop(0, `rgba(116,134,170,${k})`); l.addColorStop(0.35, 'rgba(255,255,255,.16)'); l.addColorStop(0.8, 'rgba(150,166,196,0)'); l.addColorStop(1, `rgba(116,134,170,${k * 0.7})`); g.fillStyle = l; g.fillRect(x, 0, b, h); x += b; }
  g.filter = 'none'; }));

export function* wake(W) {
  const at = (o, x, y, z) => { const q = bed(x, y, z); return W.add(o, q[0], q[2], { y: q[1] }); }, flat = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false });
  // the window with its curtain, the wall on either side, the ceiling out of sight
  { const m = new THREE.MeshBasicMaterial({ map: cloth(), fog: false, color: new THREE.Color(1.5, 1.42, 1.3) }), g = new THREE.PlaneGeometry(9.6, 6.0, 90, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 9 + Math.sin(p.getX(i) * 3))); const o = mesh(g, m, 0, 0, 0, false); o.rotation.y = Math.PI; o.name = 'the drawn curtain'; const G = new THREE.Group(); G.add(o); at(G, -0.4, 2.5, 3.6);
    W.each((b, dt, t) => { if (b > T.wake - 1) G.rotation.y = 0.006 * Math.sin(t * 0.6); }); }
  at(mesh(new THREE.PlaneGeometry(60, 40).rotateY(Math.PI), flat(0x8f9dba), 0, 0, 0, false), 0, 0, 4.4).name = 'the wall of the room'; yield;
  // the bed: a pillow behind him, the blanket over his knees in a few large folds
  const linen = new THREE.MeshStandardMaterial({ color: 0xe6ebf4, roughness: 0.95 }), quilt = new THREE.MeshStandardMaterial({ color: 0xc9d4ea, roughness: 0.95 });
  { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (v) => Math.sign(v) * Math.abs(v) ** 0.55; p.setXYZ(i, q(x) * 0.95, y * 0.34 * (0.8 + 0.2 * Math.cos(x * 5 + z * 3)), q(z) * 0.5); } g.computeVertexNormals(); const o = mesh(g, linen); o.name = 'pillow'; at(o, 0.75, 1.2, 1.5); }
  { const g = new THREE.PlaneGeometry(9, 6, 160, 110).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 2.4, knee = 0.46 * Math.exp(-((x / 0.85) ** 2) - ((z + 0.95) / 0.75) ** 2), fold = Math.sin(x * 3.1 + 1.6 * Math.sin(z * 1.7 + x)) * 0.05 + Math.sin(z * 4.3 + 2.2 * Math.sin(x * 1.3)) * 0.035, lap = 0.18 * Math.exp(-((x / 1.0) ** 2) - ((z - 0.1) / 0.5) ** 2); p.setY(i, 0.95 + knee + lap + fold); } g.translate(0, 0, -2.4); g.computeVertexNormals(); const o = mesh(g, quilt); o.name = 'blanket'; at(o, 0, 0, 0); } yield;
  // he sits up, his arms in his lap; the head sinks a little when he feels it
  const him = acts('him', { look: 'sleep', id: 'wakes', beat: 1, keys: [[0, { lean: 0.10, head: [0.10, 0.10, 0.05] }, 'wide'], [T.tear - 0.5, { lean: 0.13, head: [0.26, 0.16, 0.07] }, 'tears', 1.2]] }); him.scale.setScalar(BED.k); at(him, 0, BED.hip, 0.35); him.rotation.y = Math.PI - 0.32; W.each((b) => { if (b > T.wake - 1) him.userData.play(b); }); yield;
  // the drop
  { const o = held(mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.9 }), 0, 0, 0, false)); o.name = 'a tear'; o.visible = false; at(o, 0, 0, 0); W.each((b) => { const t = b - T.tear - 1.3; o.visible = t > 0 && t < 0.62; if (!o.visible) return; const q = bed(BED.chin[0], BED.chin[1] - 3.4 * t * t, BED.chin[2]); o.position.set(...q); o.scale.set(0.016, 0.026, 0.016); }); }
}
