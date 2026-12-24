// It comes apart: from the moment it is in two, red pieces rain out of the break, each with a short tail of its own, slowly, a long
// way off. They hang before the sky, so they are drawn without any haze.
//   shards(W, from, till, [which way, how high])      as in sky.js: radians from +x toward +z
import * as THREE from 'three';
import { posAt } from 'engine/path.js';
import { rng, smooth, clamp } from 'places/land.js';

export function shards(W, from, till, [az, el], n = 34) {
  const r = rng(77), D = 260, tail = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), c = tail.attributes.uv, col = []; for (let i = 0; i < c.count; i++) { const k = 1 - c.getY(i); col.push(k, k * k * 0.9, k * k * 0.8); } tail.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.6, 0.62, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), o = new THREE.InstancedMesh(tail, m, n), N = new THREE.Object3D(); o.name = 'red pieces'; o.userData.hangs = 'in the sky'; o.frustumCulled = false; o.renderOrder = 1; W.add(o, 0, 0);
  const S = Array.from({ length: n }, () => ({ at: from + 0.2 + 5.5 * r() ** 1.3, a: (r() - 0.5) * 0.17, v: 0.7 + 0.8 * r(), lean: (r() - 0.62) * 0.9, w: 0.5 + 1.2 * r() ** 2, l: 5 + 15 * r() }));
  W.each((b) => { const on = b > from && b < till; o.visible = on; if (!on) return; const p = posAt(b);
    S.forEach((s, i) => { const u = b - s.at, k = clamp(u / 1.2) * (1 - smooth((b - till + 1) / 1)), y = D * el + 6 - u * 2.6 * s.v, a = az + s.a * (0.35 + 0.65 * smooth(u / 6)) + s.lean * u * 0.004; N.position.set(p.x + D * Math.cos(a), Math.max(-20, y), p.z + D * Math.sin(a)); N.rotation.set(0, -a - Math.PI / 2, s.lean * 0.7, 'YXZ'); N.scale.set(s.w * (u > 0 ? 1 : 0), s.l * k, 1); N.updateMatrix(); o.setMatrixAt(i, N.matrix); }); o.instanceMatrix.needsUpdate = true; });
}
