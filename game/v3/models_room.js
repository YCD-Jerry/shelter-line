// The larger things of her room, remade 2026-12-22 (Jerry: "some of the modelling is still very rough"): the desk and its
// chair, the reading chair with its lamp and table, the leafy plant, the telescope, the toys, the table lamp. Real joints,
// turned legs, seams, bent leaves; every still part of a thing is baked into one mesh per material, so the finer shapes
// cost fewer draws than the old ones did.
// world.js wraps these (its makeDeskCorner, makeReadingNook ... call them with its own helpers as L) and each returns the
// same { g, w, d, h, kind, react } as before, drawing as many numbers from r as the old one did (the layout hangs on that).
import * as THREE from 'three';
import { softCushion } from './zone_glass.js';
import { held } from './rewind.js';

const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const GEO = new Map(), geo = (k, f) => { if (!GEO.has(k)) GEO.set(k, f()); return GEO.get(k); };
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
// several placed geometries as one (indexed; position, normal, uv, and colour where asked)
function bake(parts, col = false) {
  const P = [], N = [], U = [], C = [], I = [], v = V(0, 0, 0), nm = new THREE.Matrix3();
  for (const [g, m = new THREE.Matrix4(), c = null] of parts) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, k = g.attributes.color, b = P.length / 3; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      if (col) { const q = c || [1, 1, 1]; C.push(q[0] * (k ? k.getX(i) : 1), q[1] * (k ? k.getY(i) : 1), q[2] * (k ? k.getZ(i) : 1)); } }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// (a profile may be given from either end: it is turned so that the skin faces out)
const out = (p) => { let a = 0; for (let i = 0; i < p.length - 1; i++) a += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1]; return a < 0 ? p.slice().reverse() : p; };
const lathe = (k, pts, seg = 20) => geo('l' + k, () => new THREE.LatheGeometry(out(pts).map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg));
const tube = (k, pts, r, seg = 20, rad = 7) => geo('t' + k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rad));
const disc = (k, R, h, seg = 28) => lathe('d' + k, [[0, h], [R * 0.985, h], [R, h * 0.8], [R, h * 0.2], [R * 0.985, 0], [0, 0]], seg);
// a turned leg: a foot, a long taper with a bead or two; stands at 0, height h, thickest radius r
const leg = (h, r) => lathe(`leg${h},${r}`, [[0, 0], [r * 0.62, 0], [r * 0.68, h * 0.03], [r * 0.52, h * 0.07], [r * 0.6, h * 0.12], [r * 0.95, h * 0.62], [r * 1.0, h * 0.72], [r * 0.7, h * 0.76], [r * 1.05, h * 0.79], [r * 1.05, h * 0.82], [r * 0.7, h * 0.85], [r, h * 0.89], [r, h]], 14);

// ---------------------------------------------------------------- the table lamp and the standing lamp's shade
// a pleated cloth shade, its folds showing at both rims; bands of tape round top and bottom
function shadeGeo(r0, r1, h, folds = 28) {
  return geo(`shade${r0},${r1},${h}`, () => { const seg = folds * 4, pos = [], uv = [], idx = [], ys = [0, 0.05, 0.5, 0.95, 1];
    ys.forEach((t, j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, f = 1 + 0.028 * Math.abs(Math.sin(i / 4 * Math.PI)) - (j === 0 || j === 4 ? 0 : 0.012), q = (r1 + (r0 - r1) * t) * f * (1 - 0.035 * Math.sin(t * Math.PI)); pos.push(Math.cos(a) * q, (t - 0.5) * h, Math.sin(a) * q); uv.push(i / seg, t); } });
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
}
export function lamp(L, r, scale) {
  const { mesh, mat, glow, tween, COL } = L, g = new THREE.Group(), brass = mat(COL.brass, { r: 0.32, m: 0.65 });
  const shadeM = mat(COL.cream, { unique: true, e: 0xffc58a, ei: 0, side: THREE.DoubleSide }), bulbM = mat(0xfff1d8, { unique: true, e: 0xffd9a0, ei: 0 });
  g.add(mesh(lathe('lampBody', [[0, 0.10], [0.24, 0.10], [0.30, 0.20], [0.33, 0.36], [0.30, 0.52], [0.20, 0.68], [0.11, 0.78], [0.10, 0.86], [0.15, 0.89], [0.15, 0.93], [0.06, 0.96]], 30), mat(COL.roseLight, { r: 0.28 })));       // glazed
  g.add(mesh(geo('lampBrass', () => bake([[lathe('lampFoot', [[0, 0], [0.40, 0], [0.42, 0.03], [0.41, 0.07], [0.32, 0.10], [0.27, 0.13], [0, 0.13]], 30)], [new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), M4(0, 1.12, 0)],
    [new THREE.TorusGeometry(0.365, 0.016, 6, 36), M4(0, 1.865, 0, Math.PI / 2)], [new THREE.TorusGeometry(0.625, 0.016, 6, 44), M4(0, 1.18, 0, Math.PI / 2)], [lathe('finial', [[0, 0], [0.035, 0], [0.025, 0.05], [0.055, 0.09], [0.05, 0.14], [0, 0.18]], 12), M4(0, 1.86, 0)],
    ...[0, 1, 2].map(i => [new THREE.CylinderGeometry(0.011, 0.011, 0.36, 5), M4(Math.cos(i * TAU / 3) * 0.18, 1.865, -Math.sin(i * TAU / 3) * 0.18, 0, i * TAU / 3, Math.PI / 2)])])), brass));
  const b = mesh(geo('bulb', () => new THREE.SphereGeometry(1, 14, 10)), bulbM, 0, 1.42, 0, false); b.scale.setScalar(0.16); g.add(b);
  g.add(mesh(shadeGeo(0.36, 0.62, 0.7), shadeM, 0, 1.52, 0));
  const halo = glow(0xffc98e, 4.2, 0); halo.position.y = 1.4; g.add(halo); g.scale.setScalar(scale);
  const st = held({ on: false });
  return { g, w: 1.4 * scale, d: 1.4 * scale, h: 1.9 * scale, kind: 'lamp', react() { const first = !st.on; st.on = true;
    tween(first ? 0.5 : 0.35, k => { const a = first ? 1 - (1 - k) ** 3 : 1 + 0.6 * Math.sin(Math.PI * k); shadeM.emissiveIntensity = 0.22 * a; bulbM.emissiveIntensity = 2.2 * a; halo.material.opacity = 0.6 * a; }); } };
}
export function lampHead(L, color) {      // a shade with a warm inside and a glow (the standing lamp, the desk lamp)
  const { mesh, mat, glow } = L, g = new THREE.Group(), shadeM = mat(color, { unique: true, e: 0xffc58a, ei: 0.12, side: THREE.DoubleSide });
  g.add(mesh(shadeGeo(0.3, 0.62, 0.62), shadeM)); g.add(mesh(geo('headRing', () => bake([[new THREE.TorusGeometry(0.306, 0.014, 6, 30), M4(0, 0.31, 0, Math.PI / 2)], [new THREE.TorusGeometry(0.628, 0.014, 6, 40), M4(0, -0.31, 0, Math.PI / 2)]])), mat(L.COL.brass, { r: 0.32, m: 0.65 }), 0, 0, 0, false));
  const bulb = mesh(geo('bulb', () => new THREE.SphereGeometry(1, 14, 10)), mat(0xfff1d8, { e: 0xffd9a0, ei: 2.0 }), 0, -0.12, 0, false); bulb.scale.setScalar(0.14); g.add(bulb);
  const halo = glow(0xffc98e, 3.2, 0.45); halo.position.y = -0.2; g.add(halo); g.userData = { shadeM, halo }; return g;
}

// ---------------------------------------------------------------- the chair: turned legs and rungs, a bowed back of spindles, a tied cushion
export function chair(L, cushion) {
  const { mesh, mat, rbox, COL } = L, g = new THREE.Group(), wood = mat(COL.woodMid, { r: 0.6 });
  g.add(mesh(geo('chairWood', () => { const P = [], lg = leg(1.52, 0.115), rod = (a, b, q) => { const d = V(...b).sub(V(...a)), l = d.length(), m = new THREE.Matrix4().compose(V(...a).addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, l, 1)); P.push([new THREE.CylinderGeometry(q * 0.8, q * 0.8, 1, 9, 1), m]); };
    for (const x of [-1, 1]) for (const z of [-1, 1]) P.push([lg, M4(x * 0.76, 0, z * 0.74, z * -0.07, 0, x * 0.07)]);
    for (const x of [-1, 1]) rod([x * 0.80, 0.52, -0.78], [x * 0.80, 0.52, 0.78], 0.055); rod([-0.8, 0.52, 0], [0.8, 0.52, 0], 0.055);
    P.push([rbox(1.84, 0.17, 1.8, 0.08), M4(0, 1.56, 0)]);
    const bow = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; bow.push([-Math.cos(a) * 0.80 * (1 - 0.06 * Math.sin(a)), 1.62 + 1.95 * Math.pow(Math.sin(a), 0.55), 0.78 + 0.34 * Math.pow(Math.sin(a), 0.6)]); }
    P.push([tube('chairBow', bow, 0.075, 40, 9)]);
    for (let i = -3; i <= 3; i++) { const x = i * 0.19, a = Math.acos(cl(-x / 0.77, -1, 1)), y = 1.62 + 1.93 * Math.pow(Math.sin(a), 0.55), z = 0.78 + 0.34 * Math.pow(Math.sin(a), 0.6); rod([x * 0.86, 1.62, 0.76], [x, y, z], 0.036); }
    return bake(P); }), wood));
  const c = mesh(softCushion(1.62, 0.34, 1.56), mat(cushion, { r: 0.95 }), 0, 1.78, -0.02); g.add(c);
  g.add(mesh(geo('chairTies', () => bake([-1, 1].flatMap(x => [[new THREE.TorusGeometry(0.09, 0.022, 5, 12), M4(x * 0.66, 1.80, 0.80, 0, 0.4 * x, 0.6 * x, 1, 0.6, 1)], [new THREE.CylinderGeometry(0.018, 0.024, 0.34, 5), M4(x * 0.72, 1.60, 0.88, 0.3, 0, 0.25 * x)]]))), mat(cushion, { r: 0.95 }), 0, 0, 0, false));
  return g;
}

// ---------------------------------------------------------------- the desk
export function deskCorner(L, r) {
  const { mesh, mat, rbox, rboxLite, COL, rug, makeBooks, flare } = L, g = new THREE.Group(), wood = mat(COL.woodMid, { r: 0.6 }), dark = mat(COL.woodDark, { r: 0.65 }), brass = mat(COL.brass, { r: 0.3, m: 0.7 }), paper = mat(COL.cream, { r: 0.9 });
  g.add(rug(6.4, 5.4, 1)); const desk = new THREE.Group(); desk.position.z = -1.0; g.add(desk);
  desk.add(mesh(geo('deskWood', () => bake([[rbox(4.7, 0.17, 2.3, 0.07), M4(0, 2.53, 0)], [rbox(4.4, 0.10, 2.05, 0.03), M4(0, 2.41, 0)], [rboxLite(1.42, 1.34, 1.9, 0.04), M4(1.36, 1.74, 0)], [rbox(1.5, 0.10, 1.98, 0.04), M4(1.36, 1.05, 0)]])), wood));
  desk.add(mesh(geo('deskDark', () => bake([...[-2.02, 2.02].flatMap(x => [-0.88, 0.88].map(z => [leg(2.38, 0.14), M4(x, 0, z)])), [rboxLite(2.6, 0.32, 0.07, 0.02), M4(-0.68, 2.22, 0.94)], [rboxLite(4.0, 0.9, 0.07, 0.02), M4(0, 1.95, -0.92)],
    ...[1.42, 2.04].flatMap(y => [[rboxLite(1.24, 0.56, 0.04, 0.015), M4(1.36, y, 0.95)]])])), dark));
  desk.add(mesh(geo('deskFront', () => bake([1.42, 2.04].map(y => [rbox(1.14, 0.46, 0.08, 0.035), M4(1.36, y, 0.975)]).concat([[rbox(1.1, 0.22, 0.06, 0.025), M4(-1.2, 2.22, 0.98)], [rbox(1.1, 0.22, 0.06, 0.025), M4(-0.02, 2.22, 0.98)]]))), mat(COL.cream, { r: 0.6 }), 0, 0, 0, false));
  const pull = tube('pull', [[-0.13, 0, 0], [-0.12, -0.01, 0.06], [0, -0.035, 0.085], [0.12, -0.01, 0.06], [0.13, 0, 0]], 0.02, 14, 6);
  desk.add(mesh(geo('deskPulls', () => bake([[pull, M4(1.36, 1.44, 1.01)], [pull, M4(1.36, 2.06, 1.01)], [pull, M4(-1.2, 2.24, 1.005, 0, 0, 0, 0.8)], [pull, M4(-0.02, 2.24, 1.005, 0, 0, 0, 0.8)]])), brass, 0, 0, 0, false));
  // her laptop: a thin shell, keys, the screen softly lit
  const lap = new THREE.Group(), shell = mat(0xd9d4cf, { r: 0.35, m: 0.35 }); lap.position.set(-0.7, 2.64, 0.1); lap.rotation.y = 0.15; desk.add(lap);
  lap.add(mesh(rbox(1.5, 0.07, 1.02, 0.03), shell, 0, 0.02, 0)); lap.add(mesh(geo('keys', () => bake([].concat(...[0, 1, 2, 3].map(j => Array.from({ length: 11 }, (_, i) => [new THREE.BoxGeometry(j === 3 && i > 2 && i < 8 ? 0.118 : 0.094, 0.018, 0.092), M4((i - 5) * 0.118, 0.06, -0.28 + j * 0.118)])), [[new THREE.BoxGeometry(0.42, 0.006, 0.24), M4(0, 0.057, 0.33)]]))), mat(0x5b5964, { r: 0.6 }), 0, 0, 0, false));
  const scr = new THREE.Group(); scr.position.set(0, 0.05, -0.5); scr.rotation.x = -0.28; lap.add(scr); scr.add(mesh(rbox(1.5, 0.98, 0.05, 0.03), shell, 0, 0.49, 0), mesh(new THREE.PlaneGeometry(1.38, 0.84), mat(0x2a3140, { unique: true, e: 0x9fd8ff, ei: 0.32 }), 0, 0.5, 0.0275, false));
  // the lamp on its sprung arm
  const arm = new THREE.Group(); arm.position.set(1.7, 2.62, -0.5); desk.add(arm);
  arm.add(mesh(geo('armFoot', () => bake([[lathe('armF', [[0, 0], [0.33, 0], [0.35, 0.03], [0.33, 0.08], [0.12, 0.12], [0.08, 0.18], [0, 0.18]], 26)]])), dark));
  arm.add(mesh(geo('armRods', () => { const bar = (x0, y0, x1, y1, o, q) => { const d = V(x1 - x0, y1 - y0, 0), l = d.length(); return [new THREE.CylinderGeometry(q, q, l, 7), new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, o), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))]; }, J = (x, y, q = 0.075) => [new THREE.CylinderGeometry(q, q, 0.17, 14), M4(x, y, 0, Math.PI / 2)];
    return bake([bar(0, 0.16, -0.42, 1.32, 0.045, 0.022), bar(0, 0.16, -0.42, 1.32, -0.045, 0.022), bar(-0.42, 1.32, -0.98, 1.72, 0.045, 0.02), bar(-0.42, 1.32, -0.98, 1.72, -0.045, 0.02), J(0, 0.18), J(-0.42, 1.32), J(-0.98, 1.72, 0.06)]); }), brass, 0, 0, 0, false));
  const head = lampHead(L, COL.sage); head.position.set(-1.02, 1.52, 0); head.rotation.z = -0.35; head.scale.setScalar(0.72); arm.add(head);
  const bk = makeBooks(r); bk.g.scale.setScalar(0.62); bk.g.position.set(0.85, 2.62, 0.35); desk.add(bk.g);
  // a mug of pencils, a cup, two loose sheets
  const mug = lathe('mug', [[0, 0.02], [0.15, 0.02], [0.17, 0], [0.18, 0.05], [0.18, 0.36], [0.165, 0.37], [0.155, 0.34], [0.15, 0.06], [0, 0.06]], 22), ear = geo('ear', () => new THREE.TorusGeometry(0.1, 0.024, 7, 16, Math.PI * 1.1).rotateZ(-Math.PI * 0.55));
  desk.add(mesh(geo('deskCups', () => bake([[mug, M4(0.28, 2.61, 0.72)], [ear, M4(0.46, 2.80, 0.72)], [mug, M4(-1.85, 2.61, -0.62, 0, 0, 0, 0.92, 1.1, 0.92)]])), mat(COL.roseLight, { r: 0.35 })));
  desk.add(mesh(geo('pencils', () => bake([[0.1, 0.05, 0.12, [0.86, 0.62, 0.26]], [-0.12, 0.09, -0.1, [0.46, 0.55, 0.66]], [0.04, -0.12, 0.16, [0.66, 0.42, 0.48]], [-0.06, -0.05, -0.16, [0.60, 0.66, 0.54]]].flatMap(([a, z, b, c]) => { const m = M4(-1.85 + a * 0.5, 3.02, -0.62 + z * 0.6, z * 1.4, 0, -a * 1.4); return [[new THREE.CylinderGeometry(0.026, 0.026, 0.72, 6), m, c], [new THREE.ConeGeometry(0.026, 0.08, 6), m.clone().multiply(M4(0, 0.40, 0)), [0.92, 0.80, 0.64]]]; }), true)), mat(0xffffff, { vc: true, r: 0.7 }), 0, 0, 0, false));
  for (const [x, z, a] of [[-1.75, 0.55, 0.4], [-1.6, 0.62, 0.12]]) { const s = mesh(geo('sheet', () => { const q = new THREE.PlaneGeometry(0.62, 0.84, 6, 6).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.05 * Math.max(0, p.getX(i) + p.getZ(i)) ** 2); q.computeVertexNormals(); return q; }), paper, x, 2.625 + a * 0.01, z, false); s.rotation.y = a; desk.add(s); }
  const ch = chair(L, r() < 0.5 ? COL.rose : COL.sage); ch.position.set(-0.4, 0, 1.15); ch.rotation.y = 0.25; g.add(ch);
  return { g, w: 5.2, d: 4.8, h: 3.4, kind: 'desk', react() { flare(head); bk.react(); } };
}

// ---------------------------------------------------------------- the reading chair: a wing chair with a buttoned back, its lamp, a round table with an open book
// the back: a cushion dimpled where the buttons pull it in, curved round the sitter
function buttonBack(w, h, d) {
  return geo('bback', () => { const g = softCushion(w, h, d).clone(), p = g.attributes.position, B = []; for (let j = 0; j < 3; j++) for (let i = 0; i < (j % 2 ? 2 : 3); i++) B.push([(i - (j % 2 ? 0.5 : 1)) * w * 0.27, (j - 1) * h * 0.24]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 0) { let q = 0; for (const [a, b] of B) q = Math.max(q, Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 0.022)); p.setZ(i, z - q * d * 0.30); } p.setZ(i, p.getZ(i) + 0.16 * (x / w * 2) ** 2); }
    g.computeVertexNormals(); g.userData.B = B; return g; });
}
export function readingNook(L, r) {
  const { mesh, mat, rbox, COL, rug, flare, tween, checkTex } = L, g = new THREE.Group(), c = r() < 0.6 ? COL.rose : COL.sage, cm = mat(c, { r: 0.92 }), dark = mat(COL.woodDark, { r: 0.55 }), brass = mat(COL.brass, { r: 0.32, m: 0.65 }), white = mat(COL.white, { r: 0.5 });
  g.add(rug(6.6, 4.6, 2, true)); const ch = new THREE.Group(); g.add(ch);
  const arch = (k, w, h, t, b) => geo('wing' + k, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.30); s.bezierCurveTo(w / 2, h * 0.52, -w * 0.08, h * 0.44, -w * 0.12, h * 0.66); s.bezierCurveTo(-w * 0.10, h * 0.95, -w * 0.2, h, -w * 0.34, h); s.lineTo(-w / 2, h * 0.96); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -t / 2); });
  ch.add(mesh(geo('armchair', () => bake([[rbox(2.75, 0.62, 2.45, 0.22), M4(0, 0.78, 0)],
    ...[-1, 1].map(s => [arch('a', 2.3, 2.75, 0.18, 0.12), M4(s * 1.28, 0.62, 0.02, 0, -Math.PI / 2, 0)]),
    ...[-1, 1].map(s => [lathe('roll', [[0, -1.02], [0.17, -1.02], [0.235, -0.95], [0.235, 0.95], [0.17, 1.02], [0, 1.02]], 18), M4(s * 1.30, 1.72, 0.22, Math.PI / 2)]),
    [rbox(2.5, 2.7, 0.42, 0.2), M4(0, 1.95, -1.08, -0.10)]])), cm));
  const bg = buttonBack(2.15, 1.95, 0.55), back = mesh(bg, cm, 0, 2.35, -0.72); back.rotation.x = -0.10; ch.add(back);
  back.add(mesh(geo('buttons', () => bake(bg.userData.B.map(([x, y]) => [new THREE.SphereGeometry(0.05, 10, 6), M4(x, y, 0.13 + 0.16 * (x / 1.075) ** 2, 0, 0, 0, 1, 1, 0.6)]))), mat(COL.blush, { r: 0.8 }), 0, 0, 0, false));
  ch.add(mesh(geo('armLegs', () => bake([-1.1, 1.1].flatMap(x => [-0.98, 1.0].map(z => [lathe('aleg', [[0, 0], [0.07, 0], [0.09, 0.04], [0.08, 0.1], [0.13, 0.34], [0.15, 0.5], [0, 0.5]], 14), M4(x, 0, z)])))), dark));
  const seat = mesh(softCushion(2.12, 0.52, 2.1), mat(COL.blush, { r: 0.95 }), 0, 1.32, 0.26); ch.add(seat);
  const pil = mesh(softCushion(1.05, 0.42, 1.05), mat(0xffffff, { map: checkTex(), r: 0.95 }), 0.42, 1.98, -0.12); pil.rotation.set(1.15, 0.25, 0.1); ch.add(pil);
  ch.rotation.y = 0.12;
  // the standing lamp
  const fl = new THREE.Group(); fl.position.set(-2.4, 0, -0.9); g.add(fl);
  fl.add(mesh(geo('standLamp', () => bake([[lathe('standF', [[0, 0], [0.5, 0], [0.52, 0.04], [0.5, 0.09], [0.2, 0.14], [0.08, 0.24], [0.05, 0.34], [0.045, 2.1], [0.09, 2.14], [0.09, 2.2], [0.045, 2.24], [0.04, 4.5], [0.07, 4.54], [0, 4.6]], 26)], [tube('chain', [[0.16, 4.45, 0], [0.165, 4.2, 0], [0.16, 3.95, 0]], 0.012, 8, 5)], [new THREE.SphereGeometry(0.035, 8, 6), M4(0.16, 3.93, 0)]])), brass));
  const head = lampHead(L, COL.cream); head.position.y = 4.6; head.scale.setScalar(1.35); fl.add(head);
  // the table on its turned foot; a cup and saucer, a book lying open
  const st = new THREE.Group(); st.position.set(2.3, 0, -0.5); g.add(st);
  st.add(mesh(lathe('sideTable', [[0, 0], [0.5, 0], [0.53, 0.04], [0.5, 0.09], [0.22, 0.15], [0.11, 0.28], [0.09, 0.5], [0.14, 0.74], [0.15, 0.86], [0.08, 0.98], [0.075, 1.4], [0.13, 1.54], [0.34, 1.64], [0.74, 1.655], [0.78, 1.69], [0.77, 1.74], [0.72, 1.752], [0.70, 1.735], [0, 1.735]], 34), white));
  st.add(mesh(geo('teacup', () => bake([[lathe('saucer', [[0, 0], [0.13, 0], [0.24, 0.035], [0.245, 0.045], [0.13, 0.02], [0, 0.02]], 24)], [lathe('cup', [[0, 0.03], [0.07, 0.03], [0.08, 0.05], [0.14, 0.11], [0.16, 0.2], [0.162, 0.23], [0.15, 0.23], [0.13, 0.12], [0, 0.07]], 22)], [geo('ear2', () => new THREE.TorusGeometry(0.055, 0.014, 6, 14, Math.PI * 1.1).rotateZ(-Math.PI * 0.55)), M4(0.165, 0.145, 0)]])), mat(COL.cream, { r: 0.35 }), 0.34, 1.74, 0.2));
  const tea = mesh(geo('tea', () => new THREE.CircleGeometry(0.148, 18).rotateX(-Math.PI / 2)), mat(0x9a5a34, { r: 0.2 }), 0.34, 1.95, 0.2, false); st.add(tea);
  const ob = new THREE.Group(); ob.position.set(-0.18, 1.745, -0.12); ob.rotation.y = 0.5; st.add(ob);
  ob.add(mesh(geo('openPages', () => { const q = new THREE.PlaneGeometry(0.98, 0.64, 24, 1).rotateX(-Math.PI / 2), p = q.attributes.position, parts = [];
    for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / 0.49; p.setY(i, 0.03 + 0.085 * Math.pow(Math.sin(Math.min(1, x * 1.04) * Math.PI), 0.6) * (1 - 0.45 * x)); } q.computeVertexNormals(); parts.push([q]);
    return bake(parts); }), mat(0xfaf3e4, { r: 0.9, side: THREE.DoubleSide }), 0, 0, 0, false), mesh(rbox(1.04, 0.03, 0.7, 0.012), mat(COL.slate, { r: 0.7 }), 0, 0.012, 0, false));
  return { g, w: 6.4, d: 3.8, h: 5.2, kind: 'nook', react() { flare(head); tween(0.4, k => { const sq = 1 - 0.25 * Math.exp(-7 * k) * Math.cos(12 * k); seat.scale.set(2 - sq, sq, 1); }); } };
}

// ---------------------------------------------------------------- the plant: a young rubber fig in a glazed pot
// a leaf: a broad oval blade on its own stalk, folded along the rib, its edge waving, bending over with its weight.
// Its colours: the rib pale, the blade darker toward it, a lighter rim; young leaves (young: 0..1) narrow, light, upright
function leafInto(A, base, az, el, len, wid, bend, tone, r) {
  const nu = 8, nv = 6, dir = V(Math.cos(az), 0, Math.sin(az)), side = V(-dir.z, 0, dir.x), b0 = A.p.length / 3, P = [], w0 = r() * 6.28;
  let y = 0, x = 0, a = el; const st = len / nu, stalk = len * 0.22;
  const bx = Math.cos(a) * stalk, by = Math.sin(a) * stalk; A.stalk.push([base.clone(), base.clone().addScaledVector(dir, bx).add(V(0, by, 0))]);
  for (let i = 0; i <= nu; i++) { const t = i / nu, w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.97)), 0.62) * (1 - 0.22 * t) * (t > 0.93 ? 0.55 : 1);
    for (let j = 0; j <= nv; j++) { const q = j / nv * 2 - 1, f = Math.abs(q), up = f * w * 0.42 * (1 - 0.35 * f) + 0.035 * len * Math.sin(t * 9 + w0 + q * 2) * f * f, lx = -Math.sin(a) * up, ly = Math.cos(a) * up;
      P.push(V(0, 0, 0).copy(base).addScaledVector(dir, bx + x + lx).addScaledVector(side, q * w * 0.5).add(V(0, by + y + ly, 0)));
      const k = f < 0.12 ? 1.32 : 0.80 + 0.24 * f + 0.10 * t, vein = 1 + 0.09 * Math.sin(t * 34 - f * 9); A.c.push(tone[0] * k * vein, tone[1] * k * vein, tone[2] * k * vein); A.u.push(j / nv, t); }
    x += Math.cos(a) * st; y += Math.sin(a) * st; a -= bend / nu * (0.5 + t); }
  const at = (i, j) => P[cl(i, 0, nu) * (nv + 1) + cl(j, 0, nv)], u = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = at(i, j); u.subVectors(at(i + 1, j), at(i - 1, j)); v.subVectors(at(i, j + 1), at(i, j - 1)); u.cross(v).normalize(); if (u.y < 0) u.negate(); A.p.push(p.x, p.y, p.z); A.n.push(u.x, u.y, u.z); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = b0 + i * (nv + 1) + j; A.i.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
}
function figGeo(k) {
  return geo('fig' + k, () => { const r = rngOf(700 + k * 31), A = { p: [], n: [], c: [], u: [], i: [], stalk: [] }, wood = [], TONE = [[0.17, 0.38, 0.12], [0.22, 0.46, 0.15], [0.13, 0.31, 0.12], [0.32, 0.54, 0.18]], n = 3 + (k % 2);
    for (let s = 0; s < n; s++) { const a0 = s / n * TAU + r() * 0.8, H = (s ? 1.9 : 3.0) + r() * 0.8, ln = 0.25 + r() * 0.35, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([Math.cos(a0) * (0.14 + ln * t * t * 1.5) + Math.sin(t * 4 + s) * 0.05, H * t, Math.sin(a0) * (0.14 + ln * t * t * 1.5)]); }
      const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); wood.push([new THREE.TubeGeometry(cv, 12, 0.045, 6)]);
      const m = Math.round(H * 3.4); for (let i = 0; i < m; i++) { const t = 0.24 + 0.76 * i / (m - 1), up = t * t, az = i * 2.4 + a0 + (r() - 0.5) * 0.5, l = (1.05 - 0.38 * up) * (0.85 + r() * 0.3); leafInto(A, cv.getPoint(t), az, 0.35 + 0.75 * up + r() * 0.2, l, l * (0.56 - 0.12 * up), 1.5 - 0.75 * up + r() * 0.3, TONE[Math.floor(r() * 4)].map(c => c * (0.92 + 0.35 * up)), r); } }
    for (const [a, b] of A.stalk) wood.push([new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.02, 4)]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.u, 2)); g.setIndex(A.i); g.computeBoundingSphere();
    return { leaves: g, wood: bake(wood) }; });
}
export function bigPlant(L, r) {
  const { mesh, mat, tween, COL } = L, g = new THREE.Group(), k = Math.floor(r() * 2) * 2; { const n0 = 3 + k / 2; for (let s = 0; s < n0; s++) { r(); r(); r(); const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) r(); } }     // (as many draws as the old one took)
  const F = figGeo((k + (Math.floor(Math.abs(Math.sin(++bigPlant.n * 12.9)) * 97) % 2)) % 4);
  g.add(mesh(lathe('pot', [[0, 0.06], [0.50, 0.06], [0.52, 0.10], [0.66, 0.5], [0.76, 1.0], [0.79, 1.26], [0.86, 1.28], [0.88, 1.33], [0.86, 1.42], [0.80, 1.44], [0.76, 1.40], [0.74, 1.12], [0, 1.12]], 36), mat(COL.cream, { r: 0.35 })));
  g.add(mesh(lathe('potBand', [[0.715, 0.76], [0.728, 0.77], [0.77, 1.0], [0.765, 1.02]], 36), mat(COL.roseLight, { r: 0.35 }), 0, 0, 0, false), mesh(lathe('potDish', [[0, 0], [0.72, 0], [0.84, 0.10], [0.86, 0.13], [0.82, 0.13], [0.70, 0.05], [0, 0.05]], 32), mat(0xb9785c, { r: 0.8 })));
  g.add(mesh(geo('soil', () => { const q = new THREE.SphereGeometry(0.76, 24, 8, 0, TAU, 0, 0.9), p = q.attributes.position, z = rngOf(9); for (let i = 0; i < p.count; i++) { const e = Math.hypot(p.getX(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * 1.26, 1.27 + 0.10 * (1 - (e / 0.6) ** 2) + (e < 0.55 ? (z() - 0.5) * 0.05 : 0), p.getZ(i) * 1.26); } q.computeVertexNormals(); return q; }), mat(0x4a372b, { r: 1 }), 0, 0, 0, false));
  const leaves = new THREE.Group(); leaves.position.y = 1.3; g.add(leaves); leaves.rotation.y = k * 1.3;
  leaves.add(mesh(F.leaves, mat(0xffffff, { vc: true, side: THREE.DoubleSide, r: 0.42 })), mesh(F.wood, mat(0x6d6a42, { r: 0.85 })));
  g.scale.setScalar(1.15);
  return { g, w: 3.0, d: 3.0, h: 5, kind: 'plant', react() { tween(0.6, k => { leaves.rotation.z = Math.sin(k * Math.PI * 3) * 0.05 * (1 - k); leaves.scale.setScalar(1 + 0.05 * Math.sin(Math.PI * k)); }); } };
}
bigPlant.n = 0;

// ---------------------------------------------------------------- toys on their rug: her lettered blocks, a wooden stacker, a ball
export function toyPile(L, r) {
  const { mesh, mat, rbox, tween, COL, rug, letterTex, blockDecalGeo, ballGeo } = L, g = new THREE.Group(), cols = [COL.roseLight, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush];
  g.add(rug(4.2, 4.2, 0, false));
  const block = (s, c, x, y, z, ry, k, rx = 0) => { const o = new THREE.Group(), b = mesh(rbox(0.75, 0.75, 0.75, 0.07), mat(c)); b.add(mesh(blockDecalGeo(), mat(c === COL.cream ? 0x9a6174 : 0xffffff, { map: letterTex(k), op: 1, dw: false }), 0, 0, 0, false)); o.add(b); o.scale.setScalar(s / 0.75); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); g.add(o); return o; };
  const SPOT = [[0.0, 1.15], [-1.0, 1.0], [-0.15, 0.0], [0.1, -1.25]]; for (let i = 0; i < 7; i++) { const s = 0.75 + r() * 0.3, x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.3, ry = r() * 1.5; if (i < 4) block(s * 0.88, cols[i], SPOT[i][0] + x, s * 0.44 + 0.06, SPOT[i][1] + z, ry, i + 4); }
  for (let k = 0; k < 3; k++) block(0.82, cols[(k + 2) % 6], -1.2 + k * 0.05, 0.47 + k * 0.82, -1.0, k * 0.3, k + 1);
  // rings on a peg, biggest below
  const st = new THREE.Group(); st.position.set(1.05, 0.06, -1.05); g.add(st); st.rotation.z = 0.03;
  st.add(mesh(lathe('peg', [[0, 0], [0.56, 0], [0.6, 0.05], [0.56, 0.12], [0.1, 0.14], [0.08, 1.35], [0, 1.4]], 26), mat(COL.woodMid, { r: 0.6 }))); let y = 0.27; [[0.5, COL.rose], [0.44, COL.ochre], [0.38, COL.sage], [0.32, COL.slate], [0.26, COL.blush]].forEach(([q, c]) => { const t = mesh(geo('ring' + q, () => new THREE.TorusGeometry(q - 0.12, 0.13, 12, 28).rotateX(Math.PI / 2)), mat(c, { r: 0.4 }), 0, y, 0); st.add(t); y += 0.235; });
  st.add(mesh(geo('pegTop', () => new THREE.SphereGeometry(0.17, 16, 12)), mat(COL.cream, { r: 0.4 }), 0, y + 0.06, 0));
  const ball = new THREE.Group(), R = 0.65; ball.position.set(1.1, R + 0.05, 0.9); g.add(ball); const bm = mesh(ballGeo(), mat(0xffffff, { vc: true, r: 0.45 })); bm.scale.setScalar(R / 0.55); bm.rotation.z = 0.5; ball.add(bm);
  return { g, w: 3.6, d: 3.6, h: 2.6, kind: 'toys', react() { tween(0.45, k => { ball.position.y = R + 0.05 + Math.sin(Math.PI * k) * 1.2; ball.rotation.x = k * 3; }); } };
}

// ---------------------------------------------------------------- the telescope: a brass refractor on a wooden tripod
export function telescope(L) {
  const { mesh, mat, glow, tween, COL, rug } = L, g = new THREE.Group(), wood = mat(COL.woodMid, { r: 0.55 }), brass = mat(COL.brass, { r: 0.24, m: 0.75 }), navy = mat(0x34406a, { r: 0.35, m: 0.2 });
  g.add(rug(4.4, 4.4, 2, true)); const hub = new THREE.Group(); hub.position.y = 2.9; g.add(hub);
  const foot = (i, y) => { const a = i * TAU / 3 + 0.3, d = 0.16 + (0 - y) * 0.36; return V(Math.sin(a) * d, y, Math.cos(a) * d); }, bar = (a, b, q, q2 = q, off = V(0, 0, 0)) => { const A = a.clone().add(off), d = b.clone().add(off).sub(A), l = d.length(); return [new THREE.CylinderGeometry(q2, q, l, 8), new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))]; };
  // each leg: two slim rails that take a sliding third between them, clamped with brass
  hub.add(mesh(geo('triWood', () => bake([0, 1, 2].flatMap(i => { const a = i * TAU / 3 + 0.3, s = V(Math.cos(a), 0, -Math.sin(a)); return [bar(foot(i, 0), foot(i, -1.75), 0.042, 0.042, s.clone().multiplyScalar(0.075)), bar(foot(i, 0), foot(i, -1.75), 0.042, 0.042, s.clone().multiplyScalar(-0.075)), bar(foot(i, -1.1), foot(i, -2.78), 0.045)]; }).concat([[disc('tray', 0.40, 0.05), M4(0, -1.35, 0)]]))), wood));
  hub.add(mesh(geo('triBrass', () => bake([0, 1, 2].flatMap(i => { const a = i * TAU / 3 + 0.3, p = foot(i, -1.72), q = foot(i, -2.78), t = foot(i, -1.32); return [[new THREE.BoxGeometry(0.27, 0.11, 0.13), M4(p.x, p.y, p.z, 0, a)], [new THREE.SphereGeometry(0.045, 8, 6), M4(p.x + Math.sin(a) * 0.1, p.y, p.z + Math.cos(a) * 0.1)], [new THREE.ConeGeometry(0.06, 0.2, 10), M4(q.x, q.y - 0.06, q.z, Math.PI)], bar(V(0, -1.32, 0), t, 0.018)]; })
    .concat([[lathe('hub', [[0, -0.16], [0.2, -0.16], [0.25, -0.12], [0.25, 0.02], [0.16, 0.06], [0.12, 0.10], [0, 0.10]], 22)]]))), brass));
  const tb = new THREE.Group(); tb.position.y = 0.42; tb.rotation.set(-0.62, 0.5, 0, 'YXZ'); hub.add(tb);
  const yoke = mesh(geo('yoke', () => { const U = [[-0.33, 0.02, 0], [-0.33, -0.16, 0], [-0.2, -0.31, 0], [0, -0.34, 0], [0.2, -0.31, 0], [0.33, -0.16, 0], [0.33, 0.02, 0]]; return bake([[tube('yk', U, 0.045, 24, 8)], ...[-1, 1].map(s => [new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), M4(s * 0.36, 0.02, 0, 0, 0, Math.PI / 2)])]); }), brass, 0, 0.42, 0); yoke.rotation.y = 0.5; hub.add(yoke);
  // the tube, pointing along -z: a dew cap, a long tapered barrel in blue leather, the draw tube and eyepiece
  const Q = M4(0, 0, 0, -Math.PI / 2), T = (k, p) => [lathe('sc' + k, p, 28), Q];       // (lathe y runs to -z)
  tb.add(mesh(geo('scopeNavy', () => bake([T('b', [[0.272, 1.12], [0.262, 0.4], [0.262, 0.2], [0.225, -0.95]])])), navy));
  tb.add(mesh(geo('scopeBrass', () => bake([T('cap', [[0.235, 1.72], [0.32, 1.72], [0.335, 1.69], [0.325, 1.64], [0.305, 1.62], [0.305, 1.16], [0.33, 1.14], [0.33, 1.08], [0.272, 1.06]]), T('mid', [[0.262, 0.40], [0.29, 0.38], [0.295, 0.30], [0.29, 0.22], [0.262, 0.20]]), T('end', [[0.225, -0.92], [0.25, -0.94], [0.25, -1.06], [0.16, -1.10], [0.125, -1.12], [0.12, -1.52], [0.145, -1.54], [0.145, -1.62], [0.085, -1.66], [0.08, -1.86], [0.12, -1.90], [0.125, -1.97], [0.07, -1.99], [0, -1.97]]),
    [new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), M4(0, -0.10, 1.0, 0, 0, Math.PI / 2)], ...[-1, 1].map(s => [new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14), M4(s * 0.22, -0.10, 1.0, 0, 0, Math.PI / 2)]),
    [lathe('find', [[0, -0.46], [0.045, -0.46], [0.05, -0.40], [0.035, -0.36], [0.035, 0.30], [0.06, 0.36], [0.06, 0.48], [0.045, 0.48], [0.045, 0.44], [0, 0.44]], 16), M4(0, 0.37, 0.45, -Math.PI / 2)], ...[0.25, 0.68].map(z => [new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), M4(0, 0.28, z)])])), brass));
  const lensM = mesh(geo('lens', () => new THREE.SphereGeometry(0.52, 20, 6, 0, TAU, 0, 0.5).rotateX(-Math.PI / 2).translate(0, 0, 0.46)), mat(0x9cc4ec, { r: 0.06, m: 0.2, e: 0x4a7ac0, ei: 0.4 }), 0, 0, -1.52, false); tb.add(lensM);
  const lens = glow(0xcfe6ff, 1.4, 0.0); lens.position.z = -1.75; tb.add(lens);
  // a stool with a cushion
  const st = new THREE.Group(); st.position.set(1.4, 0, 1.0); g.add(st);
  st.add(mesh(geo('stoolW', () => bake([[disc('stool', 0.52, 0.1), M4(0, 1.14, 0)], ...[0, 1, 2].map(i => { const a = i * TAU / 3; return [leg(1.16, 0.075), M4(Math.cos(a) * 0.40, 0, Math.sin(a) * 0.40, -Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12)]; }), [new THREE.TorusGeometry(0.33, 0.024, 6, 26), M4(0, 0.42, 0, Math.PI / 2)]])), wood));
  st.add(mesh(lathe('stoolC', [[0, 1.40], [0.25, 1.40], [0.43, 1.37], [0.52, 1.30], [0.52, 1.26], [0.46, 1.22], [0, 1.22]], 28), mat(COL.rose, { r: 0.92 })), mesh(geo('stoolB', () => new THREE.SphereGeometry(0.05, 10, 6)), mat(COL.blush), 0, 1.40, 0, false));
  const x0 = tb.rotation.x;
  return { g, w: 3.6, d: 3.6, h: 4.2, kind: 'scope', react() { tween(0.6, k => { tb.rotation.x = x0 - 0.12 * Math.sin(Math.PI * k); lens.material.opacity = 0.9 * Math.sin(Math.PI * k); }); } };
}

// ---------------------------------------------------------------- a flower in a pot: a closed bud that opens when its corner is tapped
export function flower(L, r) {
  const { mesh, mat, tween, COL } = L, g = new THREE.Group(), pc = r() < 0.5 ? COL.roseLight : 0xf3d9d2;
  g.add(mesh(lathe('fpot', [[0, 0.03], [0.27, 0.03], [0.30, 0], [0.32, 0.05], [0.40, 0.55], [0.45, 0.56], [0.465, 0.60], [0.465, 0.72], [0.44, 0.745], [0.40, 0.73], [0.38, 0.64], [0, 0.66]], 28), mat(COL.white, { r: 0.45 })), mesh(geo('fsoil', () => new THREE.SphereGeometry(0.39, 18, 5, 0, TAU, 0, 0.6).scale(1.72, 0.55, 1.72).translate(0, 0.51, 0)), mat(0x4a372b, { r: 1 }), 0, 0, 0, false));
  const green = mat(0x7d9a62, { r: 0.7, side: THREE.DoubleSide });
  const leaf = geo('fleaf', () => { const q = new THREE.PlaneGeometry(1, 1, 4, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i), w = 0.30 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.95)), 0.7), a = 1.15 - 1.25 * t; p.setXYZ(i, x * w, 0.78 * t * (1 - 0.32 * t * t), 0.62 * t * t + Math.abs(x) * w * 0.4 * Math.cos(a)); } q.computeVertexNormals(); return q; });
  g.add(mesh(geo('fgreen', () => bake([[tube('fstem', [[0, 0.68, 0], [0.03, 1.0, 0.02], [-0.02, 1.3, 0], [0, 1.56, 0]], 0.032, 12, 6)], [leaf, M4(0, 0.68, 0, 0, 0.5, 0)], [leaf, M4(0, 0.66, 0, 0, 2.5, 0, 0.9)], [leaf, M4(0, 0.70, 0, 0, 4.4, 0, 0.75)], [lathe('sepal', [[0, 0], [0.05, 0.01], [0.10, 0.06], [0.11, 0.09]], 12), M4(0, 1.52, 0)]])), green));
  const head = new THREE.Group(); head.position.y = 1.58; g.add(head);
  const petal = geo('petal', () => { const q = new THREE.PlaneGeometry(1, 1, 6, 7), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i), w = 0.36 * Math.pow(Math.sin(Math.PI * (0.10 + 0.80 * t)), 0.8); p.setXYZ(i, x * w, 0.44 * t * (1 - 0.06 * (2 * x) ** 2 * t), 0.10 * Math.sin(t * Math.PI) - 0.34 * w * (2 * x) ** 2 * 0.5 + 0.02 * Math.sin(x * 14) * t); } q.computeVertexNormals(); return q; });
  const pm = mat(pc, { r: 0.7, side: THREE.DoubleSide }), P = []; for (let k = 0; k < 10; k++) { const inner = k > 4, h = new THREE.Group(), p = mesh(petal, pm); h.rotation.order = 'YXZ'; h.rotation.y = k * TAU / 5 + (inner ? 0.63 : 0); p.position.z = 0.03; p.scale.setScalar(inner ? 0.82 : 1); h.add(p); head.add(h); P.push([h, inner ? -0.12 : -0.02, inner ? 0.75 : 1.2]); }
  const heart = mesh(geo('fheart', () => bake([[new THREE.SphereGeometry(0.085, 12, 8), M4(0, 0.05, 0, 0, 0, 0, 1, 0.7, 1)], ...Array.from({ length: 12 }, (_, i) => [new THREE.SphereGeometry(0.02, 6, 4), M4(Math.cos(i * TAU / 12) * 0.12, 0.12, Math.sin(i * TAU / 12) * 0.12)])])), mat(COL.ochre, { r: 0.8 }), 0, 0, 0, false); head.add(heart);
  const set = (k) => { for (const [h, a, b] of P) h.rotation.x = a + (b - a) * k; heart.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * k)); }; set(0); const st = held({ open: false });
  return { g, w: 1.0, d: 1.0, h: 1.8, kind: 'flower', react() { if (!st.open) { st.open = true; tween(0.55, k => set(1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2)); } } };      // (once open it stays open: no twitch on later taps)
}

// ---------------------------------------------------------------- her chest of drawers: a moulded top, panelled fronts, cup pulls, bracket feet
export function chest(L, r) {
  const { mesh, mat, rbox, rboxLite, tween, COL, makeBooks } = L, g = new THREE.Group(), W = 3.4, D = 1.9, H = 2.7, Z = D / 2 - 0.05, dark = mat(COL.woodDark, { r: 0.6 }), mid = mat(COL.woodMid, { r: 0.6 }), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
  g.add(mesh(geo('chestBody', () => bake([[rbox(W - 0.12, H - 0.32, D - 0.14, 0.05), M4(0, 0.30 + (H - 0.32) / 2, -0.02)], [rbox(W + 0.02, 0.15, D + 0.02, 0.06), M4(0, 0.32, 0)], [rbox(W + 0.06, 0.09, D + 0.06, 0.04), M4(0, H - 0.02, 0)],
    ...[-1, 1].flatMap(x => [-1, 1].map(z => [lathe('cfoot', [[0, 0], [0.10, 0], [0.14, 0.03], [0.16, 0.10], [0.12, 0.17], [0.09, 0.20], [0.15, 0.26], [0, 0.26]], 14), M4(x * (W / 2 - 0.22), 0, z * (D / 2 - 0.22))]))])), dark));
  g.add(mesh(rbox(W + 0.22, 0.13, D + 0.2, 0.06), mid, 0, H + 0.085, 0));
  const front = geo('chestFront', () => bake([[rbox(W - 0.36, 0.64, 0.12, 0.03)], [rbox(W - 0.62, 0.40, 0.08, 0.035), M4(0, 0, 0.055)]])), pulls = geo('chestPulls', () => bake([-0.85, 0.85].flatMap(x => [[lathe('rose2', [[0, 0], [0.10, 0], [0.10, 0.02], [0, 0.035]], 14), M4(x - 0.17, 0.02, 0.09, Math.PI / 2, 0, 0, 0.62)], [lathe('rose2', []), M4(x + 0.17, 0.02, 0.09, Math.PI / 2, 0, 0, 0.62)], [tube('bail', [[-0.17, 0.02, 0.02], [-0.16, -0.05, 0.05], [-0.08, -0.105, 0.06], [0.08, -0.105, 0.06], [0.16, -0.05, 0.05], [0.17, 0.02, 0.02]], 0.019, 18, 6), M4(x, 0, 0.09)]]).concat([[lathe('rose2', []), M4(0, 0.06, 0.09, Math.PI / 2, 0, 0, 0.5, 1, 0.75)]])));
  const box = geo('chestTray', () => { const B = rboxLite; return bake([[B(W - 0.6, 0.05, 1.0, 0.01), M4(0, -0.24, -0.55)], [B(0.06, 0.44, 1.0, 0.01), M4(-W / 2 + 0.33, -0.04, -0.55)], [B(0.06, 0.44, 1.0, 0.01), M4(W / 2 - 0.33, -0.04, -0.55)]]); });
  const dr = []; for (let i = 0; i < 3; i++) { const o = new THREE.Group(); o.position.set(0, 0.76 + i * 0.75, Z); o.add(mesh(front, mid), mesh(pulls, brass, 0, 0, 0, false), mesh(box, mat(0xa98a68, { r: 0.85 }), 0, 0, 0, false)); g.add(o); dr.push(o); }
  // something small on top
  const top = r() < 0.5 ? flower(L, r) : makeBooks(r); top.g.position.set((r() - 0.5) * 1.2, H + 0.15, 0); top.g.scale.setScalar(0.85); g.add(top.g); const st = held({ next: 0 });
  return { g, w: W, d: D, h: H + 0.15, kind: 'chest', react() { const o = dr[st.next++ % 3]; const out = o.userData.out = !o.userData.out; tween(0.3, k => { const e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; o.position.z = out ? Z + 0.55 * e : Z + 0.55 * (1 - e); }); top.react(); } };
}

// ---------------------------------------------------------------- a floor cushion: plump, a button drawn into the middle, piping round its seam
export function cushionGeo(w, h) {
  return geo(`plump${w},${h}`, () => { const g = softCushion(w, h, w).clone(), p = g.attributes.position, sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), pts = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, z = p.getZ(i) / w, q = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, p.getY(i) * (1 - 0.42 * Math.exp(-q * q / 0.010) - 0.05 * Math.exp(-q * q / 0.06) * (1 + Math.cos(a * 8)))); } g.computeVertexNormals();
    for (let i = 0; i < 48; i++) { const th = i / 48 * TAU, X = sg(Math.cos(th), 0.3), Z = sg(Math.sin(th), 0.3); pts.push(V(X * w / 2 * (1 - 0.05 * (1 - Z * Z)), 0, Z * w / 2 * (1 - 0.05 * (1 - X * X)))); }
    return bake([[g], [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 72, w * 0.014, 5, true), M4(), [0.80, 0.76, 0.78]], [new THREE.SphereGeometry(w * 0.036, 10, 6), M4(0, h * 0.315, 0, 0, 0, 0, 1, 0.5, 1), [0.72, 0.62, 0.66]]], true); });
}
