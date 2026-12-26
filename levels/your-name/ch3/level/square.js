// The long way up to the town hall: flagstones between two rows of golden trees, nobody there, every house below it dark; at the
// end of it the one building that still has light. From the first beat one sees where she is going. At `open` its doors part.
import { THREE, country, beside, hard, roofs, STONE, once, mesh, glow, smooth, clamp, lerp, wave, rng, PI } from './vista.js';
import { corners, midline, grass } from 'places/land.js';
import { offRoad } from 'engine/road.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { hall } from 'places/hall.js';
import { PAVING } from 'places/city.js';
import { makeTree } from 'models/plants.js';
import { Kit, craft, box, rbox, PAINT, METAL, held, tween, ease } from 'models/core.js';
import { tarmac, inFront, thicket } from './vista.js';
import { dryWall } from 'places/drystone.js';

// its windows with light in them, from its own engine
export function lights(h) { const l = []; for (const y of [1.95, 5.5]) for (const x of [-7.5, -4.0, 4.0, 7.5]) l.push([x, y]); const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.7, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.7), fog: false }), l.length), n = new THREE.Object3D(); l.forEach(([x, y], i) => { n.position.set(x, y, 0.075); n.updateMatrix(); im.setMatrixAt(i, n.matrix); }); im.name = 'its windows'; h.add(im); }

export function* square(W, b0, b1, { seed = 11, open = 1e9, stop = b1, at = null } = {}) {
  // (to the right the town lies open, down to where the piece will fall: no wood stands before that)
  const E = [midline(b0, b1, { w: 5 }).mid(b0 - 4), midline(b0, b1, { w: 5 }).mid(b1 + 4)], rightOf = (x, z) => (z - E[0].z) * (E[1].x - E[0].x) - (x - E[0].x) * (E[1].z - E[0].z);
  const LAKE = -24, prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 14 ? 0 : 1.6 * smooth((u - 14) / 0.6) + 0.34 * Math.max(0, Math.min(u, 74) - 18) * (0.7 + 0.6 * n); } return r < 14 ? 0 : -1.2 * smooth((r - 14) / 0.8) - 0.3 * Math.min(r - 14, 46) * (0.8 + 0.4 * n) - 14 * smooth((r - 58) / 24) + 46 * smooth((r - 175) / 60) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, at: at && { ...at, vale: { open: (x, z) => rightOf(x, z) > 0 && rightOf(x, z) < 88 * Math.hypot(E[1].x - E[0].x, E[1].z - E[0].z) } }, seed, far: 190, step: 2, lawn: [13, 24], tone: (r, b, c) => { if (b > stop + 2 && Math.abs(r) < 15.4) c.lerp(STONE, 0.8 * smooth((b - stop - 2) / 2)); },
    wood: [['maple', -16, -22, 40, 8], ['broad', -17, -60, 170, 8], ['cedar', -26, -75, 170, 13], ['cedar', 178, 245, 1000, 11, 0.9], ['cedar', 213, 251, 900, 7, 0.5]] }), { L, H, r } = C;
  C.seen.push(...thicket(W, H, [1140, 1226, 1246, 1306], 6, 8, (x, z) => H(x, z) > 2.5 && L.off(x, z) > 40));      // (the slope over the lower town, bare since the woods leave the view of the hall open)
  yield* tarmac(W, b0 - 3, b1 + 5, { out: 4.2, colour: 0x646872, paint: PAVING, name: 'the square' }); way(W, b0 - 2.5, b1 + 3, { kind: 'stone', glow: 0.18, tint: 0x6c6764 }); yield;
  // The nearer the end, the closer it gets: old stone walls on both sides, from bar to bar higher and nearer to the way, and the golden
  // trees behind them lean over it. Only before the door is there room again. (No tree stands before the one lit house)
  { const door = L.mid(stop + 11); const D = (b) => lerp(8.4, 3.9, smooth((b - b0 - 4) / (open - b0 - 10))), T = [[], []], WALLS = [1.3, 2.3, 3.4].map(() => []), st = 0.25;
    for (const s of [-1, 1]) { const A = []; for (let b = b0 - 3; b < open - 0.5; b += st) A.push(beside(W, L, b, s, 2.5, D(b), 20)?.r ?? 20);
      const top = A.map((_, i) => Math.max(...A.slice(Math.max(0, i - 7), i + 8))), R = top.map((_, i) => { const q = top.slice(Math.max(0, i - 7), i + 8); return q.reduce((x, y) => x + y) / q.length; });
      const P = R.map((r, i) => L.bank(b0 - 3 + i * st, s * r)); let last = P[0], tree = s > 0 ? 8 : 2;
      for (let i = 1; i < P.length; i++) { const q = P[i], d = Math.hypot(q.x - last.x, q.z - last.z); if (d < 4.5) continue; const b = b0 - 3 + i * st, n = Math.min(2, Math.floor(3 * clamp((b - b0 - 5) / (open - b0 - 8)))), ry = Math.atan2(-(q.z - last.z), q.x - last.x), x = (q.x + last.x) / 2, z = (q.z + last.z) / 2; last = q; if (d > 9) continue;
        if (W.gap(x, z) > 2.7) for (let j = n; j >= 0; j--) if (W.clear(x, z, { hw: 2.4, H: [1.4, 2.4, 3.5][j] })) { WALLS[j].push([x, -0.15, z, ry, 1]); break; }
        tree += d; if (tree < 12.5) continue; const e = L.bank(b, s * (R[i] + 3.3)), k = 1.05 + 0.3 * r(); if (W.gap(e.x, e.z) < 4 || !W.clear(e.x, e.z, { hw: 2.4 * k, H: 10 * k }) || inFront(e.x, e.z, 7, door, 426, 456)) continue; tree = 0; T[T[0].length > T[1].length ? 1 : 0].push([e.x, 0, e.z, r() * 6, k]); } }
    T.forEach((l, i) => W.many(makeTree({ style: 'wild', seed: 2 + 2 * i, height: 9.5, hue: 0.88, far: true }), l));
    // (their shadow is thrown by a plain block inside the stones: it looks the same and costs next to nothing)
    WALLS.forEach((l, i) => { const h = [1.3, 2.3, 3.4][i]; if (!l.length) return; hard(W, W.many(dryWall({ L: 5.0, h, t: 0.8, size: 1.15, round: 0.3, moss: 0.3, grass: 0, seed: 5 + i }), l, { shadow: false })); W.many(mesh(new THREE.BoxGeometry(4.96, h - 0.08, 0.6), new THREE.MeshStandardMaterial({ color: 0x2a2723, roughness: 1 }), 0, h / 2 - 0.06, 0), l); });
    // the flagstones lie in grass: turf up to the walls, and beyond the one on the hill's side it grows knee-high toward the wood
    const stones = (x, z) => WALLS.some(l => l.some(([X, , Z, ry]) => { const dx = x - X, dz = z - Z, c = Math.cos(ry), s = Math.sin(ry); return Math.abs(dx * c - dz * s) < 2.7 && Math.abs(dx * s + dz * c) < 0.75; }));
    const M0 = L.mid(b0 - 3), M1 = L.mid(stop + 5), dark = new THREE.Color(0x2f4c3e), moss = new THREE.Color(0x4c6b44), x0 = Math.min(M0.x, M1.x) - 16, z0 = Math.min(M0.z, M1.z) - 16;
    grass(W, { x0, z0, w: Math.max(M0.x, M1.x) + 16 - x0, d: Math.max(M0.z, M1.z) + 16 - z0, S: 1.6, reach: 60, season: 'autumn', h: H, flowers: { nokongiku: 0.12, himejoon: 0.10 }, tone: (x, z, c) => c.copy(dark).lerp(moss, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)), name: 'the green', keep: (x, z) => {
      const e = offRoad(x, z) - 4.2; if (e < 0.25 || e > 12) return 0; const q = L.loc(x, z); if (Math.abs(q.r) > 13.6 || q.b < b0 - 2.5 || q.b > stop + 3.5 || stones(x, z)) return 0; const n = wave(x, z, 0.21, 8); return q.r > 0 || e < 1.2 ? 1 : n > 0.62 && q.r < -10 ? 3 : n + 0.06 * (-q.r - 7) > 0.46 ? 2 : 1; } }); } yield;
  // the dark roofs under the wall on the right
  { const T = []; for (let i = 0; i < 500 && T.length < 80; i++) { const q = L.bank(b0 - 8 + r() * (b1 - b0 + 24), 21 + 34 * r()), y = H(q.x, q.z); if (T.some(t => Math.hypot(t[0] - q.x, t[2] - q.z) < 10) || !W.clear(q.x, q.z, { hw: 4, H: 5, y })) continue; T.push([q.x, y - 0.3, q.z, q.ry + (r() < 0.5 ? 0 : PI / 2), 1]); } C.seen.push(...roofs(W, T, { lit: false })); } yield;
  // the town hall, straight ahead: its windows are lit from its own engine; the light in the door comes when somebody opens it
  const m = L.mid(stop + 11), h = hall({ seed: 3 }), k = 2.5, ry = Math.atan2(-m.dx, -m.dz); h.scale.setScalar(k); h.userData.hangs = 'on its base'; W.add(h, m.x, m.z, { ry, y: 0 });
  { lights(h);
    const st = [0, 1, 2, 3, 4].map(i => { const q = L.mid(stop + 9.4 - i * 2.4); return W.lamp(q.x, q.z, { colour: 0xff7a3a, reach: 15 - i, k: 1.5 - 0.2 * i, on: i === 0 }); }), g = glow(0xff6a2c, 34, 1), q = L.mid(stop + 10.4), s = held({ k: 0 }); g.name = 'the light from its door'; g.material.opacity = 0; g.material.fog = false; W.add(g, q.x, q.z, { y: 4 });
    // behind the doors it is red as a fire: before that she stands, only an outline
    const fire = new THREE.MeshBasicMaterial({ color: 0x0c1222, fog: false }), was = new THREE.Color(0x0c1222), red = new THREE.Color(1.7, 0.36, 0.10); held(fire.color); h.traverse(q => { if (q.isSprite) q.material.color.set(0xff5a24); }); h.add(mesh(new THREE.PlaneGeometry(4.2, 3.0), fire, 0, 1.6, 0.10, false)); W.at(open, () => tween(1.2, t => { fire.color.copy(was).lerp(red, ease.out(t)); }));
    W.at(open, () => { h.userData.open(2.4); st.forEach((l, i) => l.light(1.4 + 0.5 * i)); tween(2.6, t => { g.material.opacity = 0.7 * ease.out(t); }); }); } yield;
  const air = motes(W, { colour: 0xffd070, seed: 5, size: 0.12, n: 140, drift: [0.25, -0.35, 0.15] });
  for (const q of corners(b0, b1)) { const p = q.ahead(2.6); W.onTap(q.beat, () => air.burst(p.x, 0.8, p.z, 14)); }
  yield; return { ...C, hall: h };
}
