// The door between two chapters. One ends in front of it, shut; the next begins with the same door opening. It stands across
// the way, on whichever stretch it is put, and gives itself no place of its own: what is round it belongs to the chapter.
//
//   const d = door(W, { at, kind: 'paper', open, ahead: 0 })
//     at      the beat at which the line would be in the doorway    ahead  metres further on than that
//     kind    'paper'  sliding doors of a house, light behind the paper          (chapter 1 ends, 2 begins)
//             'stone'  a cleft in the rock under a straw rope, two slabs in it   (chapter 2 ends, 3 begins)
//             'train'  the side of a lit carriage and its doors                  (in chapter 4)
//     open    the beat it starts to open; leave it out and it stays shut
//     past    false: it stays standing once the line is through. By default it sinks away, or it would hide the line from the camera
//     glow    the beat from which light gathers behind it, to give the wait something to look at (open - 4)
//   Gives back { x, z, ry, react(), open(secs) }. Nothing of it stands within 2.4 m of the middle of the way once it is open.
import * as THREE from 'three';
import { mesh, once, held, tween, ease, Kit, craft, box, tube, rbox, canvasTex, METAL, WOOD, CLOTH, PAPER, PAINT as FLAT } from 'models/core.js';
import { cliffGeo, crackGeo, rockFinish } from 'models/rocks.js';
import { doors, wallLeaves } from './house.js';
import { posAt } from '../engine/path.js';
import { ring, rng, PI } from './land.js';

const ROCK = () => once('doorrock', () => rockFinish(new THREE.MeshStandardMaterial({ color: 0x8e8478, vertexColors: true, roughness: 0.96 }), { dust: 0x5f7c3a, dustK: 0.6, crack: 0x2c2a24, bump: 1.2, size: 3 }));
const sheen = () => once('doorsheen', () => canvasTex(128, 128, (g, w, h) => { const l = g.createRadialGradient(w / 2, h * 0.55, 2, w / 2, h * 0.55, w * 0.5); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.45, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));

const KINDS = {
  paper() {
    const g = new THREE.Group(), d = doors({ width: 7.6, height: 5.2 }); g.add(d);
    for (const s of [-1, 1]) { const w = wallLeaves(2, 5.2); w.position.x = s * (3.8 + 0.4 + 1.9); g.add(w); }
    const k = new Kit(3); k.add(box(16.6, 0.5, 0.7, 0.05), 0x4a3226, WOOD, 0, 5.75, 0); k.add(box(16.2, 0.9, 0.3, 0.02), 0xeadcc0, FLAT, 0, 6.4, 0); k.add(box(16.8, 0.3, 0.8, 0.04), 0x4a3226, WOOD, 0, 7.0, 0); g.add(craft(k.geo(0.1)));
    return { g, w: 8, h: 5.6, light: 0xffe2b0, wide: 7, set: (e) => { if (e > 0) d.userData.react(); } };
  },
  stone(shut) {
    const g = new THREE.Group(), r = rng(12), rocks = [[-6.2, 0, 3.7, 1.5], [6.4, -0.2, 3.9, 1.6], [-10.4, -1, 3.4, 1.0], [10.8, -0.8, 3.2, 1.1], [-8.2, -3, 3.4, 1.9], [8.4, -3.2, 3.6, 1.8], [-3.9, -5.2, 3.6, 2.2], [4.1, -5.4, 3.6, 2.3], [0, -6.4, 4.2, 2.5]].slice(0, shut ? 9 : 4);
    for (const [x, z, s, up] of rocks) { const m = mesh(once('doorrockg' + (Math.abs(Math.round(x * 3)) % 5), () => crackGeo(71 + (Math.abs(Math.round(x * 3)) % 5) * 7, 26, 11)), ROCK()); m.scale.set(s, s * up, s); m.position.set(x, s * up * 0.5, z); m.rotation.y = r() * 6; g.add(m); }
    const top = mesh(once('doorlintel', () => crackGeo(94, 30, 9)), ROCK()); top.scale.set(6.6, 2.2, 3.0); top.position.set(0, 7.6, -1.2); g.add(top);
    const inside = mesh(new THREE.PlaneGeometry(9, 8), once('doordark', () => new THREE.MeshBasicMaterial({ color: 0x05060a, fog: false })), 0, 3.6, -1.9, false); g.add(inside);
    const slab = [-1, 1].map(s => { const m = mesh(once('doorslab' + s, () => cliffGeo(3.3, 7.2, 1.2, s + 6, 0.5)), ROCK()); m.position.set(s * 1.55, -0.2, 0.1); m.name = 'stone door'; g.add(m); return m; });
    // the straw rope over it, white paper hanging from the rope
    const k = new Kit(9), sag = (u) => [u * 4.3, 6.5 - 0.7 * (1 - u * u), 1.55 + 0.25 * (1 - u * u)]; for (const o of [0, 1, 2]) k.add(tube(Array.from({ length: 34 }, (_, i) => { const u = i / 33 * 2 - 1, p = sag(u), a = i * 0.75 + o * 2.09; return [p[0], p[1] + 0.13 * Math.cos(a), p[2] + 0.13 * Math.sin(a)]; }), 0.15, 60, 7), 0xd8bc7c, CLOTH); g.add(craft(k.geo(0.1)));
    const z = new Kit(4); for (const u of [-0.72, -0.26, 0.26, 0.72]) { const p = sag(u); for (let i = 0; i < 4; i++) z.add(box(0.34, 0.42, 0.03, 0.004), 0xfaf8f2, PAPER, p[0] + (i % 2 ? 0.17 : -0.07), p[1] - 0.42 - i * 0.36, p[2] + 0.06); } g.add(craft(z.geo(0)));
    return { g, w: 6, h: 6.2, light: 0xffc890, faint: 0.35, wide: 5, set: (e) => { slab.forEach((m, i) => { const s = i ? 1 : -1; m.position.x = s * (1.55 + 3.1 * e); m.position.y = -0.2 - 0.12 * Math.sin(e * 40) * (1 - e); }); inside.visible = e < 0.02; } };
  },
  train() {
    const g = new THREE.Group(), k = new Kit(5), glass = new Kit(6), W2 = 2.4, H = 5.0, WH = 0xeef1f4, BL = 0x2f7fe8;
    for (const s of [-1, 1]) { const c = s * (W2 + 4.2); k.add(rbox(8.4, 1.7, 0.5, 0.06), WH, METAL, c, 0.95, 0); k.add(rbox(8.4, 1.5, 0.5, 0.06), WH, METAL, c, 5.0, 0); for (let i = 0; i <= 3; i++) k.add(box(0.42, 2.7, 0.5, 0.04), WH, METAL, c - 4.0 + i * 2.68, 3.05, 0); k.add(box(8.4, 0.34, 0.54, 0.01), BL, METAL, c, 1.5, 0); glass.add(box(8.2, 2.6, 0.1, 0), 0xffe6b4, FLAT, c, 3.05, -0.06); }
    k.add(rbox(4.9, 1.0, 0.5, 0.06), WH, METAL, 0, 5.25, 0); k.add(rbox(21.6, 0.5, 1.2, 0.1), 0xb8c0ca, METAL, 0, 5.95, -0.3); k.add(box(21.4, 0.24, 0.7, 0.02), 0x4a5260, METAL, 0, 0.1, -0.1); g.add(craft(k.geo(0.15)));
    const lm = once('carriagelight', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.05, 0.76) })); g.add(mesh(glass.geo(0), lm, 0, 0, 0, false));
    const L = [-1, 1].map(s => { const q = new THREE.Group(), a = new Kit(7), b = new Kit(8); for (const x of [-0.98, 0.98]) a.add(box(0.44, 4.6, 0.16, 0.03), 0xdfe4ea, METAL, x, 2.4, 0); a.add(box(2.4, 1.5, 0.16, 0.03), 0xdfe4ea, METAL, 0, 0.85, 0); a.add(box(2.4, 0.5, 0.16, 0.03), 0xdfe4ea, METAL, 0, 4.5, 0); a.add(box(2.4, 0.34, 0.18, 0.01), BL, METAL, 0, 1.5, 0); b.add(box(1.6, 2.8, 0.06, 0), 0xffe6b4, FLAT, 0, 2.95, 0); q.add(craft(a.geo(0.1)), mesh(b.geo(0), lm, 0, 0, 0, false)); q.position.set(s * 1.2, 0, 0.1); g.add(q); return q; });
    return { g, w: 5, h: 5, light: 0xffe6b4, wide: 4.6, set: (e) => L.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (1.2 + 2.3 * e); q.position.z = 0.1 - 0.42 * Math.min(1, e * 6); }) };
  },
};

export function door(W, { at, kind = 'paper', open = null, ahead = 0, past = true, glow = open === null ? null : open - 4, secs = kind === 'stone' ? 2.4 : 0.9 } = {}) {
  const p = posAt(at), A = posAt(at - 0.02).dir === 'A', x = p.x + (A ? ahead : 0), z = p.z + (A ? 0 : ahead), ry = A ? -PI / 2 : PI, D = KINDS[kind](open === null), g = new THREE.Group(); g.add(D.g); g.name = kind + ' door'; D.g.traverse(m => { if (m.isMesh && !m.name) m.name = kind + ' door'; });
  // light on the near side: first a shine through the paper or the joint, then a path of it over the ground, out of the open door
  const lamp = (geo) => { const m = new THREE.MeshBasicMaterial({ map: sheen(), color: D.light, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), o = mesh(geo, m, 0, 0, 0, false); o.name = 'light through the door'; o.renderOrder = 4; g.add(o); return m; };
  const face = lamp(new THREE.PlaneGeometry(D.w * 1.5, D.h * 1.5).translate(0, D.h * 0.5, 0.75)), floor = lamp(new THREE.PlaneGeometry(D.wide, 9).rotateX(-PI / 2).translate(0, 0.07, 3.2));
  W.add(g, x, z, { ry }); const st = held({ e: 0, on: false }), o = ring(W, x, z, { R: 9, colour: D.light, power: 0.5, y: 0.08 });
  const go = (s = secs) => { if (st.on) return; st.on = true; o.go(); tween(s, t => { st.e = ease.inOut(t); D.set(st.e); }); };
  W.each((b) => { const w = glow === null ? 0 : Math.min(1, Math.max(0, (b - glow) / 4)); face.opacity = 0.42 * (D.faint || 1) * w * w * (1 - 0.75 * st.e); floor.opacity = 0.5 * st.e + 0.12 * w; });
  if (open !== null) W.at(open, () => go());
  if (open !== null && past) W.at(at + 0.12, () => tween(0.5, t => { g.position.y = -(D.h + 6) * t * t; g.visible = t < 1; }));
  g.userData.react = () => go(); return { x, z, ry, o: g, open: go, react: () => go(), st };
}
