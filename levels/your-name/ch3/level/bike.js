// The motorbike: the boy with the shaved head rides, she sits behind him and holds on. It comes past the line, keeps a few beats
// ahead in its own lane, its one lamp on the road before it, and at the end it is away.
//   rides(W, L, b0, b1, { r: -5, ahead: 3.4, H })
import * as THREE from 'three';
import { Kit, craft, box, ball, rod, glow, glowTex, once, held, smooth, clamp, lerp, METAL, PAINT, CLOTH } from 'models/core.js';

const wheel = (k, z) => { k.add(once('bikewheel', () => new THREE.TorusGeometry(0.27, 0.065, 9, 26).rotateY(Math.PI / 2)), 0x15161a, PAINT, 0, 0.335, z); k.add(once('bikerim', () => new THREE.TorusGeometry(0.205, 0.018, 5, 22).rotateY(Math.PI / 2)), 0x8e96a2, METAL, 0, 0.335, z); for (let i = 0; i < 5; i++) { const a = i * Math.PI / 5; rod(k, [0, 0.335 + 0.2 * Math.sin(a), z + 0.2 * Math.cos(a)], [0, 0.335 - 0.2 * Math.sin(a), z - 0.2 * Math.cos(a)], 0.011, 0x8e96a2); } k.add(once('bikehub', () => new THREE.CylinderGeometry(0.06, 0.06, 0.13, 12).rotateZ(Math.PI / 2)), 0x5a606c, METAL, 0, 0.335, z); };
export function motorbike() {
  const o = new THREE.Group(), k = new Kit(5), RED = 0x8c2430, BLACK = 0x1b1d22, STEEL = 0x9aa2ae;
  wheel(k, 0.66); wheel(k, -0.62);
  for (const s of [-1, 1]) { rod(k, [s * 0.085, 0.335, 0.66], [s * 0.10, 0.98, 0.40], 0.024, STEEL); rod(k, [s * 0.10, 0.33, -0.62], [s * 0.10, 0.42, 0.02], 0.026, 0x3a3e46); rod(k, [s * 0.12, 0.36, -0.58], [s * 0.13, 0.72, -0.40], 0.032, STEEL); rod(k, [s * 0.09, 0.98, 0.41], [s * 0.34, 1.06, 0.30], 0.016, 0x2a2d34); rod(k, [s * 0.24, 1.035, 0.335], [s * 0.36, 1.06, 0.29], 0.026, BLACK); rod(k, [s * 0.22, 1.05, 0.34], [s * 0.30, 1.24, 0.38], 0.008, 0x2a2d34); k.add(ball(10), 0x22252b, PAINT, s * 0.31, 1.27, 0.38, { sx: 0.075, sy: 0.05, sz: 0.02 }); }
  k.add(box(0.26, 0.24, 0.52, 0.10), RED, PAINT, 0, 0.83, 0.16, { rx: -0.10 }); k.add(box(0.24, 0.12, 0.74, 0.05), BLACK, CLOTH, 0, 0.80, -0.36, { rx: 0.04 }); k.add(box(0.20, 0.09, 0.30, 0.035), RED, PAINT, 0, 0.78, -0.74, { rx: 0.28 });
  k.add(box(0.28, 0.34, 0.40, 0.05), 0x4a4f59, METAL, 0, 0.47, 0.06); for (let i = 0; i < 4; i++) k.add(box(0.31, 0.022, 0.26, 0.008), 0x7c838f, METAL, 0, 0.52 + i * 0.045, 0.14);
  rod(k, [0.17, 0.36, 0.20], [0.19, 0.36, -0.40], 0.032, STEEL); rod(k, [0.19, 0.36, -0.40], [0.20, 0.44, -0.86], 0.05, STEEL);
  k.add(box(0.13, 0.02, 0.44, 0.01), RED, PAINT, 0, 0.64, 0.70, { rx: 0.12 }); k.add(box(0.15, 0.02, 0.36, 0.01), BLACK, PAINT, 0, 0.66, -0.80, { rx: -0.55 }); k.add(box(0.19, 0.12, 0.015, 0.005), 0xe8ece8, PAINT, 0, 0.60, -0.93, { rx: -0.2 });
  k.add(ball(16), 0x23262c, METAL, 0, 0.95, 0.52, { sx: 0.12, sy: 0.12, sz: 0.11 });
  // the two of them: he leans on the bars in a dark shirt, she has her arms round him, both in helmets
  const man = (z, lean, cloth, legs, helm, own) => { const hip = [0, 0.90, z], neck = [0, 1.43, z + lean]; k.add(once('ridertorso', () => { const g = new THREE.CapsuleGeometry(0.5, 0.9, 8, 18); return g; }), cloth, CLOTH, 0, (hip[1] + neck[1]) / 2, z + lean / 2, { sx: own ? 0.36 : 0.44, sy: 0.32, sz: 0.27, rx: Math.atan2(lean, 0.53) });
    for (const s of [-1, 1]) { k.add(ball(12), cloth, CLOTH, s * (own ? 0.155 : 0.19), 1.35, z + lean * 0.86, { s: own ? 0.078 : 0.095 }); const K = [s * 0.20, 0.78, z + 0.43], F = [s * 0.19, 0.40, z + 0.26 - (own ? 0.06 : 0)]; limb(k, [s * 0.10, 0.90, z + 0.02], K, 0.095, legs, own ? 0xe8b8a4 : legs); limb(k, K, F, 0.062, own ? 0x23242c : legs, own ? 0x23242c : legs); k.add(box(0.10, 0.09, 0.26, 0.035), own ? 0x4a2620 : 0x23262c, PAINT, F[0], 0.335, F[2] + 0.06);
      if (own) { limb(k, [s * 0.17, 1.34, z + lean * 0.9], [s * 0.25, 1.10, z + 0.20], 0.05, 0xf0f2f6, 0xf0f2f6); limb(k, [s * 0.25, 1.10, z + 0.20], [s * 0.07, 1.08, z + 0.52], 0.045, 0xf0f2f6, 0xe8b8a4); } else { limb(k, [s * 0.20, 1.36, z + lean * 0.9], [s * 0.33, 1.14, z + 0.32], 0.062, cloth, cloth); limb(k, [s * 0.33, 1.14, z + 0.32], [s * 0.30, 1.05, 0.31], 0.045, 0xd8a48e, 0xd8a48e); } }
    k.add(ball(12), 0xd8a48e, CLOTH, 0, 1.46, z + lean, { sx: 0.06, sy: 0.09, sz: 0.06 }); k.add(ball(22), helm, METAL, 0, 1.62, z + lean + 0.03, { sx: 0.155, sy: 0.165, sz: 0.18 }); k.add(box(0.27, 0.10, 0.10, 0.045), 0x1c1f26, METAL, 0, 1.60, z + lean + 0.165); k.add(box(0.312, 0.035, 0.34, 0.015), own ? 0xc8303a : 0xe0b43c, PAINT, 0, 1.655, z + lean + 0.02); };
  man(-0.14, 0.20, 0x39424e, 0x23272f, 0x2c3038, false); man(-0.50, 0.12, 0xc98838, 0x2a3044, 0xe8eaf0, true);
  { // her hair and her skirt, and the wind in both
    k.add(once('hairback', () => new THREE.CapsuleGeometry(0.5, 0.5, 6, 14)), 0x2a2028, CLOTH, 0, 1.47, -0.45, { sx: 0.25, sy: 0.14, sz: 0.13 }); k.add(box(0.36, 0.12, 0.34, 0.05), 0x2a3044, CLOTH, 0, 0.90, -0.44); }
  const m = craft(k.geo(0)); m.name = 'the motorbike'; o.add(m);
  const tail = new THREE.Mesh(box(0.17, 0.075, 0.03, 0.012), once('taillight', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.24, 0.16) }))); tail.position.set(0, 0.73, -0.905); o.add(tail); { const g = glow(0xff3020, 0.75, 0.75); g.position.set(0, 0.73, -0.96); o.add(g); }
  return o;
}
function limb(k, a, b, r, c1, c2) { rod(k, a, b, r, c1, CLOTH); k.add(ball(10), c1, CLOTH, ...a, { s: r * 1.02 }); k.add(ball(10), c2, CLOTH, ...b, { s: r * 1.02 }); }

export function rides(W, L, b0, b1, { r = -5, ahead = 3.4, size = 2.0, room = 2.2, H = () => 0 } = {}) {
  const o = motorbike(), sg = Math.sign(r); o.scale.setScalar(size); W.add(o); o.traverse(m => { m.frustumCulled = false; });
  // the lamp: what one sees of it from behind is a halo round the two of them, and a long bright field on the asphalt
  const halo = glow(0xfff2d4, 3.0, 0.9); halo.position.set(0, 1.12, 1.9); o.add(halo);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffecc4, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); beam.scale.set(4.2, 1, 9); beam.position.set(0, 0.03, 4.6); beam.name = 'the beam on the road'; beam.renderOrder = 3; o.add(beam);
  const out = (b) => { let a = Math.abs(r), q = L.bank(b, r); while (a < 12 && W.gap(q.x, q.z) < room) { a += 0.2; q = L.bank(b, sg * a); } return a; }, A = b0 - 6, N = Math.ceil((b1 + 24 - A) * 2), T = Array.from({ length: N + 1 }, (_, i) => out(A + i / 2)), wide = T.map((_, i) => { let m = 0; for (let d = -3; d <= 3; d++) m = Math.max(m, T[clamp(i + d, 0, N)]); return m; }), R = Array.from({ length: N + 1 }, (_, i) => { let v = 0; for (let d = -5; d <= 5; d++) v += wide[clamp(i + d, 0, N)]; return sg * v / 11; });
  const side = (b) => { const t = clamp((b - A) * 2, 0, N - 1e-3), i = Math.floor(t); return lerp(R[i], R[i + 1], t - i); }, at = (b) => L.bank(b, side(b));
  W.each((b) => { const on = b > b0 && b < b1; o.visible = on; if (!on) return; const u = b - b0, v = b1 - b, a = b + lerp(-4, ahead, smooth(u / 7)) + 15 * smooth((6 - v) / 6) ** 1.5, q = at(a), n = at(a + 0.5), m = at(a + 1.0), t0 = Math.atan2(n.x - q.x, n.z - q.z), t1 = Math.atan2(m.x - n.x, m.z - n.z); o.position.set(q.x, H(q.x, q.z) + 0.02, q.z); o.rotation.set(0, t0, clamp((t0 - t1) * 0.9, -0.3, 0.3), 'YXZ'); });
  return o;
}
