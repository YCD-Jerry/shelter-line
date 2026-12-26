// The door between two chapters. One ends in front of it, shut; the next begins with the same door opening. It stands across
// the way, on whichever stretch it is put, and gives itself no place of its own: what is round it belongs to the chapter.
//
//   const d = door(W, { at, kind: 'paper', open, ahead: 0 })
//     at      the beat at which the line would be in the doorway    ahead  metres further on than that
//     kind    'paper'  sliding doors of a house, light behind the paper          (chapter 1 ends, 2 begins)
//             'stone'  a cleft in the split rock (shintai.js) under a straw rope, two slabs in it, roots over it   (in front of the tree: crater's `mouth`)
//             'train'  the side of a lit carriage and its doors                  (in chapter 4)
//     open    the beat it starts to open; leave it out and it stays shut
//     past    false: it stays standing once the line is through. By default it sinks away, or it would hide the line from the camera
//     glow    the beat from which light gathers behind it, to give the wait something to look at (open - 4)
//   Gives back { x, z, ry, react(), open(secs) }. Nothing of it stands within 2.4 m of the middle of the way once it is open.
import * as THREE from 'three';
import { mesh, once, held, tween, ease, Kit, craft, box, tube, rbox, canvasTex, METAL, WOOD, CLOTH, PAPER, PAINT as FLAT } from 'models/core.js';
import { Acc, sprigs, leafMat, barkMat, makeGrassTuft } from 'models/plants.js';
import { blocks, hewn, topOf, limb, join, STONE, LEAF } from './shintai.js';
import { doors, wallLeaves } from './house.js';
import { posAt } from '../engine/path.js';
import { ring, rng, clamp, smooth, PI } from './land.js';

const sheen = () => once('doorsheen', () => canvasTex(128, 128, (g, w, h) => { const l = g.createRadialGradient(w / 2, h * 0.55, 2, w / 2, h * 0.55, w * 0.5); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(0.45, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); }));

// The cleft: two blocks upright, a third fallen across them, a fourth behind, so that it is dark inside. The same rock as the
// one with the tree, hewn the same way; the tree's roots come over the top and hang down before the opening
const CLEFT = blocks([
  { at: [-4.85, 2.7, -0.3], turn: [0.05, 0.10], seg: 38, pl: [[0.08, 1, 0, 3.55], [0, -1, 0, 3.4], [1, 0.0, 0, 2.0], [-1, 0.24, 0.1, 2.0], [0.06, 0.12, 1, 2.5], [0, 0, -1, 2.8], [-0.7, 0.3, 0.7, 2.3], [0.62, 0.0, 0.8, 2.85], [-0.5, 0.8, 0.4, 2.9]] },
  { at: [4.95, 2.2, -0.5], turn: [-0.05, -0.16], seg: 38, pl: [[-0.05, 1, 0.05, 3.2], [0, -1, 0, 3.0], [-1, 0.0, 0, 2.05], [1, 0.3, 0.1, 2.2], [-0.1, 0.16, 1, 2.55], [0, 0, -1, 2.8], [0.72, 0.25, 0.66, 2.4], [-0.66, 0.0, 0.76, 2.95], [0.6, 0.75, 0.3, 2.6]] },
  { at: [0.15, 6.62, -0.45], turn: [-0.13, 0.05], seg: 46, pl: [[0.07, 1, -0.05, 1.22], [0, -1, 0, 1.08], [1, 0.45, 0.1, 6.6], [-1, -0.25, 0.12, 6.9], [-0.05, 0.10, 1, 2.95], [0, 0, -1, 2.9], [0.8, 0.2, 0.6, 6.0], [-0.72, 0.15, 0.7, 5.7], [0.20, 0.80, 0.56, 2.62], [-0.10, -0.62, 0.78, 2.80], [0.55, 0.85, -0.15, 4.0]] },
  { at: [-1.9, 8.05, -1.5], turn: [-0.05, 0.35], seg: 28, pl: [[0.05, 1, 0.1, 0.78], [0, -1, 0, 0.9], [1, 0.4, 0, 3.0], [-1, 0.2, 0.1, 3.3], [0, 0.35, 1, 1.75], [0, 0.1, -1, 1.9], [0.6, 0.5, 0.6, 2.2], [-0.6, 0.5, 0.6, 2.5]] },
  { at: [-8.0, 0.9, 0.5], turn: [0.12, 0.45], seg: 28, pl: [[-0.1, 1, 0.1, 1.75], [0, -1, 0, 1.6], [1, 0.1, 0, 2.0], [-1, 0.35, 0, 2.3], [0, 0.25, 1, 1.8], [0, 0, -1, 2.0], [-0.6, 0.6, 0.5, 2.0], [0.4, 0.6, 0.7, 2.1]] },
  { at: [8.4, 0.6, 0.1], turn: [-0.16, -0.35], seg: 28, pl: [[0.1, 1, 0.1, 1.45], [0, -1, 0, 1.4], [1, 0.4, 0, 2.4], [-1, 0.1, 0, 2.2], [0, 0.3, 1, 1.7], [0, 0, -1, 2.0], [0.6, 0.6, 0.5, 1.9], [-0.4, 0.6, 0.7, 2.0]] },
  { at: [0.2, 3.1, -4.6], turn: [0.03, 0.05], seg: 38, pl: [[0.1, 1, 0.1, 3.9], [0, -1, 0, 3.6], [1, 0.2, 0, 6.4], [-1, 0.2, 0, 6.2], [0, 0.0, 1, 1.7], [0, 0.2, -1, 2.0], [0.7, 0.6, -0.3, 5.2], [-0.7, 0.6, -0.3, 5.0]] },
  { at: [0, -0.42, -0.9], turn: [0, 0.03], seg: 20, pl: [[0, 1, 0, 0.47], [0, -1, 0, 0.5], [1, 0, 0, 3.6], [-1, 0, 0, 3.6], [0, 0, 1, 1.9], [0, 0, -1, 3.0]] },
]), INSIDE = (p) => 0.95 * smooth((3.3 - Math.abs(p.x)) / 0.55) * smooth((6.2 - p.y) / 0.7) * smooth((1.3 - p.z) / 2.4);
const LEAVES = Object.fromEntries([-1, 1].map(s => [s, blocks([{ at: [s * 1.44, 2.7, 0.1], turn: [s * 0.012, 0], seg: 30, pl: [[s * 0.06, 1, 0, 2.95], [0, -1, 0, 2.85], [-s, s * 0.02, 0, 1.42], [s, 0, 0, 1.6], [0.03, 0.02, 1, 0.42], [0, 0, -1, 0.42], [-s * 0.7, 0, 0.72, 1.18], [s * 0.6, 0.5, 0.6, 2.2], [0.1, 0.72, 0.68, 2.25], [0.1, -0.6, 0.8, 1.86]] }])[0]]));
const cleft = () => once('stonecleft', () => { const r = rng(212), wood = new Acc(), green = new Acc(), V = (x, y, z) => new THREE.Vector3(x, y, z), top = (x, z, f) => topOf(x, z, f, CLEFT);
  // roots: from the back over the top, down the front, along the uprights to the ground; over the opening they end in the air
  for (const [x0, a0, thick, free] of [[-5.6, 1.75, 0.34, 0], [-3.9, 1.60, 0.52, 0], [-2.0, 1.45, 0.30, 1.5], [-0.4, 1.65, 0.24, 2.3], [1.3, 1.35, 0.34, 1.2], [2.6, 1.20, 0.26, 2.6], [4.3, 1.45, 0.50, 0], [6.0, 1.30, 0.30, 0]]) { let x = x0, z = -4.2, y = top(x, z, 10) + 0.1, a = a0, turn = 0.12 * (r() < 0.5 ? -1 : 1), hung = 0; const pts = [V(x - 0.3, y - 0.2, z - 0.5)];
    for (let s = 0; s < 60 && y > -0.2; s++) { const h = top(x, z, Math.min(10, y + 0.6)) + thick * 0.28; if (h > y - 0.8) { y = h; pts.push(V(x, y, z)); a += turn + (r() - 0.5) * 0.36; if (r() < 0.35) turn = -turn; a = clamp(a, 0.9, 2.25); if (y < 0.4) { pts.push(V(x + Math.cos(a) * 0.4, -0.5, z + Math.sin(a) * 0.4)); break; } x += Math.cos(a) * 0.5; if (!free && z > 0) x = Math.sign(x0) * Math.max(3.35, Math.abs(x)); z += Math.sin(a) * 0.5; } else { if (free && y < 5.6) { hung += 0.5; if (hung > free) break; } y -= 0.5; x += (r() - 0.5) * 0.16 + (free ? 0 : Math.sign(x0) * 0.05); pts.push(V(x, y, z - 0.36 + thick * 0.35)); } }
    if (pts.length > 3) limb(wood, pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1), (t) => thick * (0.95 - 0.45 * t) * (free ? 1 - 0.8 * t * t : 1) + 0.03, { n: 8, per: 4, rib: 0.13, ph: x0, u: 2, lit: 0.92 });
    // small leaves where it goes over the edge
    const e = pts[Math.min(pts.length - 1, 5 + Math.floor(r() * 4))], c = V(e.x, e.y + 0.1, e.z); sprigs(green, c, 0.62, V(c.x, c.y - 0.3, c.z - 0.3), V(0.9, 0.8, 0.9), () => 0.82 + 0.3 * r(), r, 0.4, 20, 0.62); }
  for (let i = 0; i < 9; i++) { const x = -6.5 + 13 * r(), z = -0.8 + 2.6 * r(), y = top(x, z, 10); sprigs(green, V(x, y + 0.05, z), 0.6, V(x, y - 0.5, z), V(0.9, 0.7, 0.9), () => 0.78 + 0.34 * r(), r, 0.4, 16, 0.58); }
  return { rock: join(CLEFT.map((b, k) => hewn(b, k, 1, INSIDE))), leaf: Object.fromEntries([-1, 1].map(s => [s, hewn(LEAVES[s], s + 3, 1, (p) => 0.55 * smooth((0.16 - Math.abs(p.x)) / 0.16))])), wood: wood.geo(), green: green.geo(true) }; });

const KINDS = {
  paper() {
    const g = new THREE.Group(), d = doors({ width: 7.6, height: 5.2 }); g.add(d);
    for (const s of [-1, 1]) { const w = wallLeaves(2, 5.2); w.position.x = s * (3.8 + 0.4 + 1.9); g.add(w); }
    const k = new Kit(3); k.add(box(16.6, 0.5, 0.7, 0.05), 0x4a3226, WOOD, 0, 5.75, 0); k.add(box(16.2, 0.9, 0.3, 0.02), 0xeadcc0, FLAT, 0, 6.4, 0); k.add(box(16.8, 0.3, 0.8, 0.04), 0x4a3226, WOOD, 0, 7.0, 0); g.add(craft(k.geo(0.1)));
    return { g, w: 8, h: 5.6, light: 0xffe2b0, wide: 7, set: (e) => { if (e > 0) d.userData.react(); } };
  },
  stone() {
    const g = new THREE.Group(), T = cleft(), stone = mesh(T.rock, STONE()), wood = mesh(T.wood, barkMat(0xb5a68e)), green = mesh(T.green, leafMat(LEAF.summer, 'small', { seed: 5, wind: [0.05, 9] })); wood.name = 'roots over the door'; green.name = 'leaves over the door'; g.add(stone, wood, green);
    const slab = [-1, 1].map(s => { const m = mesh(T.leaf[s], STONE()); m.name = 'stone door'; g.add(m); return m; });
    for (const [x, z, k] of [[-6.4, 3.0, 1], [-9.7, 2.5, 2], [6.9, 2.7, 3], [9.9, 2.3, 1], [-3.5, 3.1, 2], [3.7, 2.9, 1]]) { const q = makeGrassTuft({ seed: k }); q.position.set(x, 0, z); q.scale.setScalar(1.1 + 0.2 * k); g.add(q); }
    // the straw rope across the lintel, white paper hanging from it
    const k = new Kit(9), sag = (u) => { const e = Math.max(0, Math.abs(u) - 1); return [u * 4.7 - 3 * Math.sign(u) * e, 6.22 - 0.62 * u - 0.75 * (1 - u * u), 2.9 + 0.12 * (1 - u * u) - 5 * e]; }; for (const o of [0, 1, 2]) k.add(tube(Array.from({ length: 40 }, (_, i) => { const u = i / 39 * 2.5 - 1.25, p = sag(u), a = i * 0.75 + o * 2.09, e = 0.07 + 0.07 * Math.max(0, 1 - u * u); return [p[0], p[1] + e * Math.cos(a), p[2] + e * Math.sin(a)]; }), 0.15, 70, 6), 0xd8bc7c, CLOTH); g.add(craft(k.geo(0.1)));
    const z = new Kit(4); for (const u of [-0.70, -0.25, 0.25, 0.70]) { const p = sag(u); for (let i = 0; i < 4; i++) z.add(box(0.34, 0.42, 0.03, 0.004), 0xfaf8f2, PAPER, p[0] + (i % 2 ? 0.17 : -0.07), p[1] - 0.42 - i * 0.36, p[2] + 0.06); } g.add(craft(z.geo(0)));
    return { g, w: 6, h: 6.2, light: 0xffc890, faint: 0.35, wide: 5, set: (e) => slab.forEach((m, i) => { const s = i ? 1 : -1; m.position.x = s * 2.95 * e; m.position.y = -0.12 * Math.abs(Math.sin(e * 40)) * (1 - e); }) };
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
  const p = posAt(at), A = posAt(at - 0.02).dir === 'A', x = p.x + (A ? ahead : 0), z = p.z + (A ? 0 : ahead), ry = A ? -PI / 2 : PI, D = KINDS[kind](), g = new THREE.Group(); g.add(D.g); g.name = kind + ' door'; D.g.traverse(m => { if (m.isMesh && !m.name) m.name = kind + ' door'; });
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
