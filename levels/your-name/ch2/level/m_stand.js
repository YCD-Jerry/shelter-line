// (a copy of chapter 1's, level/m_stand.js)
// The round stand (marudai) a cord is braided on, as it stands in the light of the paper doors: a thick round board on four
// square dark red legs, a square foot; threads run from the hole in the middle out over the edge like the rays of a wheel, and
// from each hangs a small weight, all at one height. The finished cord comes down through the middle and goes off over the floor.
// react(): the weights change places, one step of the braid
import * as THREE from 'three';
import { mesh, tween, ease, held, Kit, craft, box, tube, lathe, WOOD, CLOTH } from 'models/core.js';

const WINE = 0x5c1f26, EDGE = 0x7a2c2e, TOP = 0xc98a5a, N = 20, H = 2.0, R = 0.86;
const THREAD = [0xf4ead2, 0xe8502c, 0xf4ead2, 0xf07a3c, 0xf4ead2, 0xd8322a, 0xf07a3c], REEL = [[0xf2ece0, 0x2f3f78], [0xc8322c, 0xf2ece0], [0x2f3f78, 0xf2ece0], [0xf2ece0, 0xc8322c]];
export function stand() {
  const g = new THREE.Group(), k = new Kit(3);
  k.add(lathe([[0.15, H - 0.3], [R - 0.08, H - 0.3], [R, H - 0.24], [R, H - 0.05], [R - 0.03, H - 0.01]], 48), EDGE, WOOD); k.add(lathe([[0.15, H - 0.3], [0.15, H], [R - 0.03, H - 0.01]].reverse(), 48), TOP, WOOD);
  k.add(box(1.5, 0.12, 1.5, 0.03), WINE, WOOD, 0, 0.06, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(box(0.17, H - 0.36, 0.17, 0.02), WINE, WOOD, x * 0.46, H / 2 - 0.06, z * 0.46);
  k.add(tube([[0, H + 0.03, 0], [0, 1.5, 0], [0.02, 1.0, 0.02]], 0.055, 14, 8), 0xe03a26, CLOTH); k.add(lathe([[0, 0.62], [0.13, 0.68], [0.17, 0.8], [0.12, 0.95], [0.04, 1.02]], 16), 0x34407e, CLOTH); k.add(lathe([[0.125, 0.66], [0.185, 0.78], [0.165, 0.86]], 16), 0xc8322c, CLOTH);
  g.add(craft(k.geo(0.12)));
  const T = Array.from({ length: N }, (_, i) => { const h = new THREE.Group(), q = new Kit(i + 2), y = H - 0.62, [a, b] = REEL[i % 4]; q.add(tube([[0.05, H + 0.02, 0], [0.45, H + 0.025, 0], [R - 0.02, H + 0.015, 0], [R + 0.035, H - 0.05, 0], [R + 0.04, y, 0]], 0.017, 18, 5), THREAD[i % THREAD.length], CLOTH);
    const w = new THREE.CylinderGeometry(0.075, 0.075, 0.08, 14).rotateX(Math.PI / 2), e = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14).rotateX(Math.PI / 2); q.add(w, b, CLOTH, R + 0.05, y - 0.05, 0); for (const s of [-1, 1]) q.add(e, a, WOOD, R + 0.05, y - 0.05, s * 0.06);
    h.add(craft(q.geo(0))); h.rotation.y = i / N * Math.PI * 2; g.add(h); return h; });
  const st = held({ n: 0, a: T.map((_, i) => i / N * Math.PI * 2) }); g.name = 'braiding stand';
  g.userData.react = () => { const n = st.n++; T.forEach((h, i) => { const from = st.a[i], to = from + ((i + n) % 2 ? 1 : -1) * Math.PI * 2 / N; st.a[i] = to; tween(0.45, t => { h.rotation.y = from + (to - from) * ease.inOut(t); h.position.y = ((i + n) % 2 ? 0.12 : 0) * Math.sin(Math.PI * t); }); }); };
  return g;
}
