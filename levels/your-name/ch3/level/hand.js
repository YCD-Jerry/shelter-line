// She has fallen. The road is broken open under her, and she opens her hand: three signs written on it with a pen. The hand comes
// up before our eyes the way she holds it up to her own, and it is the only warm thing in all this blue.
//   cracked(W, beat, R)                the asphalt round the line, broken
//   herPalm(W, { from, to, seen })     beats: it comes, it goes; `seen` is the beat whose view it is made for
import * as THREE from 'three';
import { glow, once, ease } from 'models/core.js';
import { Ink, loft, limb, V } from 'places/ink.js';
import { HER } from 'places/duo.js';
import { poseAt, focusAt } from 'engine/camera.js';
import { posAt } from 'engine/path.js';
import { rng, smooth, clamp, lerp, wave } from 'places/land.js';
import { motes } from 'places/air.js';

// ---- the hand, palm up along -z.. +y: wrist at the origin, fingers up, the palm toward +z, its thumb on the left
// [root across, root along, length, thickness, lean, bend of the joints]; a little curled, as a hand is that one looks into
const FINGERS = [[0.0290, 0.090, 0.0850, 0.0092, -0.07, [0.22, 0.34, 0.24]], [0.0095, 0.096, 0.0945, 0.0094, 0.02, [0.18, 0.34, 0.26]], [-0.0105, 0.092, 0.0885, 0.0090, 0.12, [0.24, 0.38, 0.28]], [-0.0285, 0.080, 0.0705, 0.0081, 0.26, [0.32, 0.42, 0.28]]];
// the three signs, every stroke a row of points in a square, 0..1 across and down
const SIGNS = [
  [[[0.08, 0.24], [0.5, 0.21], [0.94, 0.20]], [[0.57, 0.02], [0.58, 0.3], [0.57, 0.55], [0.46, 0.66], [0.36, 0.56], [0.45, 0.45], [0.58, 0.52], [0.58, 0.74], [0.38, 0.98]]],
  [[[0.16, 0.24], [0.5, 0.20], [0.84, 0.13]], [[0.14, 0.44], [0.5, 0.40], [0.88, 0.32]], [[0.40, 0.02], [0.54, 0.34], [0.74, 0.64]], [[0.30, 0.66], [0.27, 0.84], [0.46, 0.95], [0.74, 0.93]]],
  [[[0.06, 0.28], [0.34, 0.26], [0.60, 0.20]], [[0.36, 0.03], [0.28, 0.5], [0.08, 0.96]], [[0.50, 0.50], [0.68, 0.46], [0.88, 0.47]], [[0.48, 0.72], [0.54, 0.90], [0.92, 0.90]], [[0.72, 0.05], [0.79, 0.19]], [[0.87, 0.00], [0.94, 0.14]]]];
const SKIN = [0xc99684, 0xf6d2bd], CREASE = 0xb07860, PEN = 0x2a2226;
function hand() {
  const b = new Ink(), at = (f, s, u) => V(-s, f, u), row = ([f, w, h, s = 0, u = 0]) => ({ c: at(f, s, u), x: V(-w, 0, 0), z: V(0, 0, h), e: 2.5 });
  const arm = limb([V(0.012, -0.30, -0.045), V(0.006, -0.15, -0.02), V(0, -0.004, 0)], [[0, 0.036, 0.034], [0.6, 0.028, 0.026], [1, 0.0218, 0.0172]], V(0, 0, 1), 12); b.surf(arm, 18, 10, { col: SKIN });
  b.surf(limb([V(0.014, -0.34, -0.05), V(0.008, -0.17, -0.024), V(0.003, -0.075, -0.008)], [[0, 0.060, 0.056], [0.7, 0.048, 0.044], [0.96, 0.041, 0.037], [1, 0.036, 0.032]], V(0, 0, 1), 12), 20, 10, { col: [0xaebfd6, 0xf2f6fa] });
  const pal = loft([[-0.012, 0.0215, 0.0170], [0.006, 0.0240, 0.0170, 0.001], [0.026, 0.0345, 0.0175, 0.004], [0.048, 0.0405, 0.0140, 0.003], [0.070, 0.0410, 0.0115], [0.088, 0.0395, 0.0100, -0.001], [0.099, 0.0350, 0.0070, -0.002], [0.102, 0.026, 0.002, -0.002]].map(row)); b.surf(pal, 22, 18, { col: SKIN });
  const L = (P, w) => b.line(pal, P, w, { col: CREASE, n: 14, lift: 0.0007 }); L([[0.165, 0.72], [0.215, 0.66], [0.262, 0.56], [0.268, 0.24]], 0.0012); L([[0.355, 0.74], [0.28, 0.775], [0.225, 0.84]], 0.0011); L([[0.13, 0.10], [0.25, 0.085], [0.37, 0.10]], 0.0012);
  for (const [s, f, l, r, lean, c] of FINGERS) { const way = V(Math.sin(lean), Math.cos(lean), 0), ax = V(1, 0, 0).applyAxisAngle(V(0, 0, 1), -lean); let v = way.clone(), p = at(f - 0.012, s, 0); const P = [p.clone()]; c.forEach((k, j) => { v.applyAxisAngle(ax, k); p = p.clone().addScaledVector(v, l * [0.46, 0.30, 0.24][j] + (j ? 0 : 0.012)); P.push(p); });
    const g = limb(P, [[0, r * 1.04, r * 0.92], [0.3, r * 0.96, r * 0.9], [0.5, r, r * 0.92], [0.62, r * 0.9, r * 0.86], [0.76, r * 0.92, r * 0.86], [0.9, r * 0.84, r * 0.78], [0.965, r * 0.58, r * 0.54], [1, r * 0.1, r * 0.1]], V(0, 0, 1), 16); b.surf(g, 10, 16, { col: SKIN }); for (const t of [0.17, 0.49]) b.line(g, [[0.10, t], [0.25, t - 0.012], [0.40, t]], 0.0010, { col: CREASE, n: 6, lift: 0.0005 }); }
  const t = limb([at(0.012, 0.016, 0.003), at(0.034, 0.036, 0.009), at(0.056, 0.058, 0.014), at(0.076, 0.072, 0.018), at(0.095, 0.080, 0.024)], [[0, 0.0125, 0.0120], [0.28, 0.0165, 0.0135], [0.55, 0.0108, 0.0104], [0.7, 0.0112, 0.0100], [0.88, 0.0098, 0.0082], [0.965, 0.0062, 0.0054], [1, 0.001, 0.001]], V(0, 0, 1), 18); b.surf(t, 12, 18, { col: SKIN });
  // the scrape on the ball of the thumb, and the writing: laid on the palm from straight in front
  const face = (x, y) => { let lo = 0.02, hi = 0.48, best = V(), v = clamp((y + 0.012) / 0.114, 0.05, 0.97); for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2, p = pal(m, v); if (p.x > x) hi = m; else lo = m; best = p; } let d = best.y - y; v = clamp(v - d / 0.114, 0.05, 0.97); return [(lo + hi) / 2, v]; };
  const ends = pal(0.02, 0.5).x > pal(0.48, 0.5).x, on = (x, y) => { const [u, v] = face(ends ? -x : x, y); return ends ? [0.5 - u, v] : [u, v]; };
  SIGNS.forEach((S, i) => S.forEach(P => { const dense = P.map(([x, y]) => on(-0.0325 + 0.0225 * i + 0.0195 * x, 0.082 - 0.0235 * y - 0.0015 * i)); b.line(pal, dense, 0.0019, { col: PEN, n: P.length > 4 ? 30 : 12, lift: 0.0011, blunt: true }); }));
  for (const [x, y, w] of [[-0.012, 0.024, 0.0022], [-0.004, 0.018, 0.0017], [-0.016, 0.016, 0.0014]]) b.line(pal, [on(x, y), on(x + 0.008, y + 0.004), on(x + 0.015, y + 0.005)], w, { col: 0xb8453c, n: 8, lift: 0.0009 });
  // (it glows by itself, as if the writing were warm: everything else here is lit by the night)
  const n = b.J.length ? b.C.length / 3 : 0; for (let i = 0; i < n; i++) for (const A of [b.C, b.L]) { A[i * 3] *= 4.8; A[i * 3 + 1] *= 3.1; A[i * 3 + 2] *= 2.0; }
  return b.figure('her open hand');
}
export function herPalm(W, { from, to, seen, x = 0.70, y = 0.62, size = 0.62, dist = 3.2 }) {
  const c = poseAt(focusAt(seen, false), 0, seen, false), d = [0, 1, 2].map(i => c.t[i] - c.p[i]), l = Math.hypot(...d), f = new THREE.Vector3(...d).divideScalar(l), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f), T = Math.tan(c.fov * Math.PI / 360) * dist;
  const o = new THREE.Group(), h = hand(), s = size * 2 * T / 0.20; h.scale.setScalar(s); h.rotation.set(-0.16, 0.10, -0.13); o.add(h); const g = glow(0xffa860, 4.4 * T, 0), core = glow(0xffd9a0, 2.0 * T, 0); for (const q of [g, core]) { q.name = 'the warmth of it'; q.position.set(0, 0.055 * s, -0.12 * s); q.material.fog = false; o.add(q); } o.userData.hangs = 'from her arm'; h.traverse(m => { m.frustumCulled = false; m.castShadow = false; });
  const P = new THREE.Vector3(...c.p).addScaledVector(f, dist).addScaledVector(r, (2 * x - 1) * T * 16 / 9).addScaledVector(u, (1 - 2 * y) * T), M = new THREE.Matrix4().makeBasis(r, u, f.clone().negate()); W.add(o, P.x, P.z, { y: P.y }); o.quaternion.setFromRotationMatrix(M);
  const p0 = posAt(seen), lamp = W.lamp(p0.x + 1.6, p0.z + 1.6, { colour: 0xffa860, reach: 8, k: 0.9, on: false });
  W.at(from + 0.8, () => lamp.light(1.2));
  W.each((b) => { const a = ease.out(clamp((b - from) / 1.5)), e = smooth((b - to) / 1.1), k = a * (1 - e); o.visible = b > from && b < to + 1.2; if (!o.visible) return; g.material.opacity = 0.34 * k; core.material.opacity = 0.30 * k; o.userData.k = k; });
  // before our own eyes: it goes with the camera, and on an upright phone it stands smaller and lower, the sleeve running out of the picture
  const low = new THREE.Vector3(), at = new THREE.Vector3();
  W.before((_, cam) => { if (!o.visible) return; const p = cam.aspect < 1, t = Math.tan(cam.fov * Math.PI / 360) * dist, z = p ? 0.60 : 1, X = p ? 0.60 : x, Y = p ? 0.70 : y; at.set((2 * X - 1) * t * cam.aspect, (1 - 2 * Y) * t, -dist); low.copy(at); low.y -= 2.4 * t; low.lerp(at, o.userData.k); o.position.copy(low).applyQuaternion(cam.quaternion).add(cam.position); o.quaternion.copy(cam.quaternion); o.scale.setScalar(z * t / T); o.updateMatrixWorld(true); });
  return o;
}

// ---- the asphalt: cracks that run out from where she fell, branch, and join; between them pieces that stand a little askew
export function cracked(W, beat, R = 13) {
  const c = posAt(beat), r = rng(41), P = [], C = [], I = [], seg = (a, b, w0, w1) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, i = P.length / 3; for (const [p, w] of [[a, w0], [b, w1]]) for (const s of [-1, 1]) P.push(p[0] + nx * s * w, 0, p[1] + nz * s * w); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); };
  // broken slabs: the sides of a comb whose corners are pushed about, wide open in the middle, fine and with gaps toward the edge; every side is jagged. Only the road breaks, not the grass
  const A = 1.35, node = new Map(), at = (x, z) => { const k = Math.round(x * 50) + ',' + Math.round(z * 50); let n = node.get(k); if (!n) node.set(k, n = [x + (r() - 0.5) * A * 0.95, z + (r() - 0.5) * A * 0.95]); return n; }, N = Math.ceil(R / A), road = (p) => Math.abs((p[1] - p[0]) * Math.SQRT1_2) < 5.6;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const x = A * 1.5 * i, z = A * Math.sqrt(3) * (j + (i & 1) * 0.5), v = (k) => at(x + A * Math.cos(k * Math.PI / 3), z + A * Math.sin(k * Math.PI / 3));
    for (let k = 0; k < 3; k++) { const a = v(k), b = v(k + 1), d = Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) / R, luck = r(), wide = r(); if (d > 1 || luck < 0.75 * d * d || !road(a) || !road(b)) continue; const w = (0.018 + 0.085 * (1 - d) ** 1.6) * (0.5 + 0.8 * wide), n = 5, l = Math.hypot(b[0] - a[0], b[1] - a[1]); let q = a, w0 = w;
      for (let t = 1; t <= n; t++) { const f = t / n, e = t < n ? 0.11 * l : 0, p = [a[0] + (b[0] - a[0]) * f + (r() - 0.5) * e, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * e], w1 = w * (0.55 + 0.9 * r()); seg(q, p, w0, w1); q = p; w0 = w1; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x070a10, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); o.name = 'cracks in the road'; W.add(o, c.x + 0.6, c.z + 0.6, { y: 0.03 }); return o;
}
