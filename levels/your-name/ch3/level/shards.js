// It comes apart: from the moment it is in two, red pieces rain out of the break, each with a short tail of its own, slowly, a long
// way off. They hang before the sky, so they are drawn without any haze.
//   shards(W, from, till, [which way, how high])      as in sky.js: radians from +x toward +z
import * as THREE from 'three';
import { posAt } from 'engine/path.js';
import { rng, smooth } from 'places/land.js';

export function shards(W, from, till, [az, el], n = 90) {
  const r = rng(77), D = 260, tail = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), c = tail.attributes.uv, col = []; for (let i = 0; i < c.count; i++) { const k = 1 - c.getY(i); col.push(k, k * k * 0.9, k * k * 0.8); } tail.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.6, 0.62, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), o = new THREE.InstancedMesh(tail, m, n), N = new THREE.Object3D(); o.name = 'red pieces'; o.userData.hangs = 'in the sky'; o.frustumCulled = false; o.renderOrder = 1; W.add(o, 0, 0);
  // each goes its own way out of the break, most of them down; its tail points back to where it came from
  const S = Array.from({ length: n }, () => { const w = (r() + r() - 1) * 1.35; return { at: from + 0.3 + 7 * r() ** 1.6, x: Math.sin(w), y: -Math.cos(w), v: 2.2 + 6.5 * r() ** 1.5, w: 0.35 + 0.9 * r() ** 3, l: 2.5 + 6 * r(), k: r() }; });
  W.each((b) => { const on = b > from && b < till; o.visible = on; if (!on) return; const p = posAt(b), end = 1 - smooth(b - till + 1), sx = -Math.sin(az), sz = Math.cos(az), X = p.x + D * Math.cos(az), Z = p.z + D * Math.sin(az), Y = D * el;
    S.forEach((s, i) => { const u = Math.max(0, b - s.at), d = s.v * u ** 0.8, a = s.x * d, y = s.y * d - 0.10 * u * u, f = smooth(u / 0.8) * (1 - 0.8 * smooth((u - 5 - 4 * s.k) / 3)) * end; N.position.set(X + sx * a, Math.max(-20, Y + y), Z + sz * a); N.rotation.set(0, -az - Math.PI / 2, Math.atan2(s.x, -s.y), 'YXZ'); N.scale.set(s.w * f, Math.max(0.01, s.l * f), 1); N.updateMatrix(); o.setMatrixAt(i, N.matrix); }); o.instanceMatrix.needsUpdate = true; });
}
