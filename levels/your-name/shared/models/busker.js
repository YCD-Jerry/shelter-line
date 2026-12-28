// What a street musician brings with him, life-size: y = 0 the ground, he stands at the origin and looks toward +z, x is his own left.
//
//   guitar()       a steel-string guitar with its strap, as it hangs before him while he plays (the pose 'strum' of places/busker.js has its hands there)
//   micStand()     a tripod with a boom: the microphone is before his mouth
//   smallAmp()     a loudspeaker as large as a satchel, its front +z
//   openCase()     the case of the guitar, open on the ground: red plush, coins, two notes, a few records of his own; it looks toward +z
//   nameBoard({ name, lines })   a board on two feet with what he has written on it, its front +z
import * as THREE from 'three';
import { Kit, craft, box, once, tube, lathe, rod, canvasTex, mesh, METAL, GLAZE, WOOD, CLOTH, PAINT as FLAT } from './core.js';

const { sin, cos, PI, max } = Math, D = PI / 180, HAND = '"Klee One","Yu Kyokasho","Hiragino Maru Gothic ProN","Noto Sans CJK JP","Noto Sans JP",sans-serif';

// ---------------------------------------------------------------- the guitar, lying along x: the end of its body at 0, the neck toward +x, its face +z
// half of its width at so many metres along it: a round lower bout, a waist, a smaller upper one
const BOUT = [[0, 0.012], [0.012, 0.090], [0.045, 0.158], [0.100, 0.196], [0.155, 0.200], [0.215, 0.172], [0.275, 0.138], [0.320, 0.132], [0.375, 0.143], [0.425, 0.143], [0.465, 0.118], [0.487, 0.070], [0.492, 0.028]], LONG = 0.492, DEEP = 0.105, HOLE = 0.342;
const outline = (grow = 0, n = 44) => { const c = new THREE.CatmullRomCurve3(BOUT.map(([x, w]) => new THREE.Vector3(x, w, 0)), false, 'centripetal').getPoints(n), s = new THREE.Shape(), g = (p, e) => [LONG / 2 + (p.x - LONG / 2) * (1 + grow / (LONG / 2)), e * (p.y + grow)]; c.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...g(p, 1))); for (const p of [...c].reverse()) s.lineTo(...g(p, -1)); s.closePath(); return s; };
// how he holds it: the hole of its body before his belly, the neck up to his left and a little ahead
export const HELD = { at: [-0.015, 1.050, 0.222], up: 21 * D, ahead: 7 * D, back: -9 * D };
// a spot on it, u metres along it, v up across it, w before its face, in his own measure
export const onGuitar = (() => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...HELD.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(HELD.back, -HELD.ahead, HELD.up, 'YXZ')), new THREE.Vector3(1, 1, 1)); return (u, v = 0, w = 0) => new THREE.Vector3(u - HOLE, v, w + DEEP / 2).applyMatrix4(m).toArray(); })();

export const guitar = () => once('a guitar', () => {
  const G = new THREE.Group(), g = new THREE.Group(), k = new Kit(3), z = DEEP / 2, TOP = 0xd99f55, SIDE = 0x6a2f19, DARK = 0x24150f, CREAM = 0xefe3c4;
  k.add(new THREE.ExtrudeGeometry(outline(), { depth: DEEP, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -z), SIDE, GLAZE, 0, 0, 0, { g: 1 }); k.add(new THREE.ExtrudeGeometry(outline(0.003), { depth: 0.008, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, z - 0.008), CREAM, GLAZE); k.add(new THREE.ShapeGeometry(outline(-0.003), 1), TOP, WOOD, 0, 0, z + 0.0016, { g: 1, v: 0.10 });
  // the hole and the ring round it, a dark plate where the hand strikes, the bridge
  k.add(new THREE.CircleGeometry(0.063, 28), 0x3c2417, FLAT, HOLE, 0, z + 0.0026); k.add(new THREE.CircleGeometry(0.056, 28), CREAM, FLAT, HOLE, 0, z + 0.0032); k.add(new THREE.CircleGeometry(0.050, 28), 0x120a07, FLAT, HOLE, 0, z + 0.0038); k.add(new THREE.CircleGeometry(0.058, 20).scale(1.25, 0.72, 1), 0x34130d, GLAZE, HOLE - 0.055, -0.088, z + 0.0028, { rz: 0.5 });
  k.add(box(0.030, 0.158, 0.012, 0.004), DARK, WOOD, 0.158, 0, z + 0.006); k.add(box(0.004, 0.076, 0.005, 0.001), CREAM, FLAT, 0.166, 0, z + 0.013);
  // neck, board, frets, head with its six pegs
  k.add(box(0.395, 0.050, 0.026, 0.010), 0x7a4526, WOOD, LONG + 0.180, 0, z - 0.012); k.add(box(0.470, 0.053, 0.009, 0.002), DARK, WOOD, HOLE + 0.055 + 0.235, 0, z + 0.006); for (let i = 1; i < 15; i++) { const u = 0.862 - 0.650 * (1 - 2 ** (-i / 12)); k.add(new THREE.BoxGeometry(0.0022, 0.051, 0.0025), 0xc9c4b6, METAL, u, 0, z + 0.0115); if ([3, 5, 7, 9, 12].includes(i)) k.add(new THREE.CircleGeometry(0.0042, 8), CREAM, FLAT, u + 0.013, 0, z + 0.0109); }
  k.at(0.862, 0, z - 0.004, { ry: 0.22 }, () => { k.add(box(0.172, 0.070, 0.016, 0.005), SIDE, GLAZE, 0.092, 0, 0); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = 0.040 + i * 0.048; k.add(lathe([[0, 0], [0.005, 0], [0.005, 0.018], [0, 0.019]], 8), 0xd8d3c6, METAL, u, e * 0.020, 0.008, { rx: PI / 2 }); k.add(box(0.012, 0.020, 0.012, 0.004), 0xe7dfca, GLAZE, u, e * 0.050, -0.004); } });
  for (let i = 0; i < 6; i++) { const y = (i - 2.5) * 0.0105, e = (i - 2.5) * 0.0074; rod(k, [0.164, y, z + 0.0155], [0.862, e, z + 0.0135], i > 2 ? 0.0009 : 0.0014, i > 2 ? 0xe8e4d8 : 0xc79a5a); }
  const o = craft(k.geo(0.02, 1)); g.add(o); g.position.set(...onGuitar(0, 0, -z)); g.rotation.set(HELD.back, -HELD.ahead, HELD.up, 'YXZ'); G.add(g);
  // the strap: from the upper bout over his left shoulder, down his back to the end of the body
  { const s = new Kit(4), a = onGuitar(0.455, 0.105, -z), b = onGuitar(0.004, 0.01, -z), P = [a, [0.166, 1.300, 0.180], [0.150, 1.440, 0.106], [0.128, 1.484, -0.006], [0.098, 1.410, -0.124], [-0.030, 1.235, -0.162], [-0.200, 1.080, -0.098], [-0.255, 1.010, 0.040], b], c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), n = 40, V = [], I = [], up = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Vector3(), out = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); c.getTangentAt(i / n, t); out.set(q.x * 0.4, q.y > 1.40 ? 1.2 * (q.y - 1.36) / 0.1 : 0.0, q.z).normalize(); up.crossVectors(t, out).normalize(); for (const e of [-1, 1]) V.push(q.x + up.x * 0.024 * e, q.y + up.y * 0.024 * e, q.z + up.z * 0.024 * e); if (i < n) { const j = i * 2; I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2, j + 2, j + 1, j, j + 2, j + 3, j + 1); } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); e.setIndex(I); const w = e.toNonIndexed(); w.computeVertexNormals(); w.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(w.attributes.position.count * 2), 2)); s.add(w, 0x7a2f2a, CLOTH); G.add(craft(s.geo(0))); }
  G.name = 'guitar'; G.userData.joins = true; return G;
});

export const micStand = () => once('stand for a microphone', () => {
  const k = new Kit(5), B = 0x1d1f22, x = 0.30, z = 0.62, foot = 0.31; for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + 0.5; rod(k, [x, 0.20, z], [x + sin(a) * foot, 0.012, z + cos(a) * foot], 0.011, B); k.add(new THREE.SphereGeometry(0.016, 8, 6), B, FLAT, x + sin(a) * foot, 0.016, z + cos(a) * foot); }
  rod(k, [x, 0.12, z], [x, 1.22, z], 0.013, B); k.add(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), B, METAL, x, 0.86, z); k.add(new THREE.SphereGeometry(0.026, 10, 8), B, METAL, x, 1.22, z); rod(k, [x + 0.10, 1.10, z + 0.12], [0.030, 1.470, 0.330], 0.009, B); k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 9), B, METAL, x + 0.10, 1.10, z + 0.12);
  k.add(new THREE.CylinderGeometry(0.017, 0.012, 0.13, 10), 0x2a2c30, METAL, 0.018, 1.492, 0.300, { rx: -1.15 }); k.add(new THREE.SphereGeometry(0.029, 12, 9), 0xa9adb0, METAL, 0.008, 1.522, 0.232); const o = craft(k.geo(0)); o.name = 'microphone'; return o;
});

export const smallAmp = () => once('small amplifier', () => {
  const k = new Kit(6), W = 0.40, H = 0.36, T = 0.22; k.add(box(W, H, T, 0.018), 0x23221f, CLOTH, 0, H / 2 + 0.014, 0, { rx: -0.10 }); k.at(0, H / 2 + 0.014, 0, { rx: -0.10 }, () => { k.add(box(W - 0.05, H - 0.115, 0.012, 0.004), 0x8d7a5c, CLOTH, 0, -0.030, T / 2 + 0.002, { v: 0.1 }); for (const e of [-1, 1]) k.add(box(W - 0.04, 0.007, 0.010, 0.002), 0xe6dcc0, FLAT, 0, -0.030 + e * (H - 0.115) / 2, T / 2 + 0.006); k.add(box(W - 0.05, 0.062, 0.012, 0.004), 0xc6a75c, METAL, 0, H / 2 - 0.050, T / 2 + 0.002); for (let i = 0; i < 6; i++) k.add(lathe([[0, 0], [0.012, 0], [0.010, 0.018], [0, 0.019]], 10), 0x1b1b1c, FLAT, -0.13 + i * 0.045, H / 2 - 0.050, T / 2 + 0.008, { rx: PI / 2 }); k.add(new THREE.SphereGeometry(0.007, 8, 6), 0xff4030, GLAZE, 0.155, H / 2 - 0.050, T / 2 + 0.010); k.add(tube([[-0.075, H / 2, 0], [-0.065, H / 2 + 0.030, 0], [0.065, H / 2 + 0.030, 0], [0.075, H / 2, 0]], 0.010, 14, 6), 0x2c2a28, CLOTH); });
  for (const e of [-1, 1]) for (const f of [-1, 1]) k.add(new THREE.CylinderGeometry(0.014, 0.016, 0.020, 8), 0x151515, FLAT, e * (W / 2 - 0.04), 0.010, f * (T / 2 - 0.035)); const o = craft(k.geo(0.12, 0.5)); o.name = 'amplifier'; return o;
});

export const openCase = () => once('open guitar case', () => {
  // (the shape of the guitar, as wide as the case is cut: lying along x)
  const k = new Kit(7), shape = (e) => { const s = new THREE.Shape(), P = [[-0.02, 0.10], [0.02, 0.185], [0.10, 0.225], [0.20, 0.215], [0.30, 0.175], [0.42, 0.170], [0.50, 0.140], [0.56, 0.085], [0.88, 0.075], [1.03, 0.075], [1.055, 0.055]]; P.forEach(([u, w], i) => s[i ? 'lineTo' : 'moveTo'](u - 0.52, w + e)); for (const [u, w] of [...P].reverse()) s.lineTo(u - 0.52, -w - e); s.closePath(); return s; }, BLACK = 0x1f1e20, PLUSH = 0x7d1f2b;
  const tray = (y, tilt, h) => k.at(0, y, 0, { rx: tilt }, () => { k.add(new THREE.ExtrudeGeometry(shape(0.014), { depth: h, bevelEnabled: false }).rotateX(-PI / 2), BLACK, CLOTH, 0, 0, 0, { g: 1 }); k.add(new THREE.ShapeGeometry(shape(0.012)).rotateX(-PI / 2), 0xb98f45, METAL, 0, h + 0.001, 0); k.add(new THREE.ShapeGeometry(shape(-0.004)).rotateX(-PI / 2), PLUSH, CLOTH, 0, h + 0.003, 0, { v: 0.12 }); });
  tray(0, 0, 0.085); k.at(0, 0.085, -0.240, { rx: 1.20 }, () => { k.add(new THREE.ExtrudeGeometry(shape(0.014), { depth: 0.045, bevelEnabled: false }).rotateX(-PI / 2).translate(0, 0, -0.235), BLACK, CLOTH, 0, -0.045, 0); k.add(new THREE.ShapeGeometry(shape(0.012)).rotateX(-PI / 2).translate(0, 0, -0.235), 0xb98f45, METAL, 0, 0.001, 0); k.add(new THREE.ShapeGeometry(shape(-0.004)).rotateX(-PI / 2).translate(0, 0, -0.235), PLUSH, CLOTH, 0, 0.003, 0, { v: 0.12 }); });
  // what people have put into it; his own records, leaning in the narrow end
  for (let i = 0; i < 26; i++) { const u = -0.44 + 0.46 * k.r(), v = (k.r() - 0.5) * 0.28, c = [0xd9b45a, 0xcfd2d4, 0xb9713c, 0xd8dadb][Math.floor(k.r() * 4)]; k.add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.003, 10), c, METAL, u, 0.0905 + 0.002 * k.r(), v, { rx: (k.r() - 0.5) * 0.3 }); } for (const [u, v, a, c] of [[-0.30, 0.07, 0.4, 0xb9c6b4], [-0.16, -0.06, -0.7, 0xc9b7a4]]) k.add(new THREE.BoxGeometry(0.150, 0.0015, 0.074), c, FLAT, u, 0.092, v, { ry: a, rz: 0.03 });
  for (let i = 0; i < 6; i++) k.add(box(0.012, 0.125, 0.125, 0.002), [0xe9e6de, 0x5c8fb8, 0xe9e6de, 0xe0a24a, 0x5c8fb8, 0xe9e6de][i], FLAT, 0.10 + i * 0.022, 0.150, 0, { rz: -0.35 }); const o = craft(k.geo(0.05, 0.3)); o.name = 'open guitar case'; return o;
});

export const nameBoard = ({ name = 'ひなた', lines = ['新しい曲ができました', 'CD  ¥1,000'] } = {}) => once(`board of ${name}`, () => {
  const G = new THREE.Group(), k = new Kit(8), W = 0.46, H = 0.62, y = 0.10; k.at(0, y, 0, { rx: -0.20 }, () => { k.add(box(W + 0.03, H + 0.03, 0.018, 0.004), 0x9a6f42, WOOD, 0, H / 2, 0); for (const e of [-1, 1]) k.add(box(0.022, H + 0.14, 0.022, 0.004), 0x9a6f42, WOOD, e * W / 2, H / 2 - 0.05, -0.004); }); for (const e of [-1, 1]) rod(k, [e * W / 2, y + H * 0.72, -H * 0.72 * 0.2], [e * W / 2, 0.01, -0.34], 0.010, 0x9a6f42, WOOD); G.add(craft(k.geo(0.05, 0.4)));
  const t = canvasTex(368, 496, (g, w, h) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b64a'; g.beginPath(); g.arc(w / 2, 104, 54, 0, 7); g.fill(); g.strokeStyle = '#f2b64a'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.beginPath(); g.moveTo(w / 2 + cos(a) * 68, 104 + sin(a) * 68); g.lineTo(w / 2 + cos(a) * (i % 2 ? 84 : 92), 104 + sin(a) * (i % 2 ? 84 : 92)); g.stroke(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b3a55'; g.font = `700 ${max(60, 330 / max(3, name.length))}px ${HAND}`; g.fillText(name, w / 2, 268, w * 0.9); g.fillStyle = '#51607a'; g.font = `600 31px ${HAND}`; lines.forEach((l, i) => g.fillText(l, w / 2, 372 + i * 52, w * 0.92)); });
  const p = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, y + H / 2 * cos(0.2) + 0.010 * sin(0.2), -H / 2 * sin(0.2) + 0.010, false); p.rotation.x = -0.20; p.receiveShadow = true; G.add(p); G.name = 'board with his name'; return G;
});
