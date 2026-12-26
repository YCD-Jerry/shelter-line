// The last stretch before the stairs: no longer a street of shops. A lane along the side of the hill, as they climb it at the end of
// the film: on the right the old stone walls of the gardens, step by step higher, blossom and roofs over them; on the left a white
// rail, and behind it nothing but the city, a long way down, and the sky. Then it opens into the square at the foot of the stairs.
import * as THREE from 'three';
import { mesh, rng, Kit, craft, box, METAL, PAINT as FLAT } from 'models/core.js';
import { cherry, farCherry } from 'models/cherry.js';
import { broad, farBroad } from 'models/broad.js';
import { plantOut } from 'models/leaves.js';
import { makeHouse } from 'models/street.js';
import { midline, PI, TAU, S2 } from 'places/land.js';
import { towers } from 'places/city.js';
import { band, bar } from './band.js';

const RAIL = -12.5, WALL = 12.6, DEEP = -10, M = new THREE.Matrix4(), C = new THREE.Color();
const TONES = [0xcfc8b8, 0xbdb6a6, 0xd9d2c2, 0xaea99b];
// a wall of old stones, laid in courses. runs: [[x, z], [x, z], y0, y1]: from one point to the other, its face to the left of that direction
function stones(W, runs, name = 'stone wall') {
  const r = rng(17), at = [], col = []; for (const [a, b, y0, y1] of runs) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, ry = Math.atan2(-dz, dx); for (let y = y0, k = 0; y < y1 - 0.2; y += 0.84, k++) for (let x = (k % 2) * 0.75 - 0.75; x < l; x += 1.5) { const t = Math.min(l, Math.max(0, x + 0.75)), g = (y - y0) * 0.05 + r() * 0.07; at.push(new THREE.Matrix4().makeRotationY(ry).setPosition(a[0] + dx * t + dz * g, y + 0.42, a[1] + dz * t - dx * g)); col.push(TONES[Math.floor(r() * 4)]); } }
  const g = new THREE.BoxGeometry(1.45, 0.79, 0.7), o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), at.length); at.forEach((m, i) => { o.setMatrixAt(i, m); o.setColorAt(i, C.set(col[i])); }); o.name = name; o.castShadow = false; o.receiveShadow = true; o.computeBoundingSphere(); W.add(o); return o;
}

// wraps the stairs of places/tokyo.js: what they bring for a street (its row of shops, its left side, the ground under it) goes, the hill comes.
// edge: the beat at which the drop on the left ends and the square begins
export function* slope(W, build, B0, B1, { edge = B1 - 3.4 } = {}) {
  const was = new Set(); W.scene.traverse(o => { was.add(o); }); const S = yield* build, L = midline(B0, B1, { w: 2 }), a = B0 - 10, r = rng(44), mine = [];
  W.scene.traverse(o => { if (!was.has(o) && o.isMesh) mine.push(o); }); const street = mine.find(o => o.name === 'street'), left = mine.find(o => o.name === 'pavement');
  // ---- the rows of shops and the towers on the left are taken out
  for (const o of mine) { const shop = /shop|gable/.test(o.name + (o.parent?.name || '')), tower = /tower|tall one/.test(o.name); if (!shop && !tower) continue; if (!o.isInstancedMesh) { if (shop) o.visible = false; continue; }
    let n = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const q = L.loc(M.elements[12], M.elements[14]); if (shop || (q.r < 10 && q.b < B1 + 8) || Math.abs(q.r) < 60) continue; o.setMatrixAt(n, M); if (o.instanceColor) { o.getColorAt(i, C); o.setColorAt(n, C); } for (const k in o.geometry.attributes) { const A = o.geometry.attributes[k]; if (A.isInstancedBufferAttribute) for (let c = 0; c < A.itemSize; c++) A.setComponent(n, c, A.getComponent(i, c)); } n++; } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }
  // ---- its cherry trees too: others come in their places (below), each as large as the sight of the way allows
  const HUE = 0.02, SEEDS = [1, 5, 9, 2], CH0 = [], fit = (x, y, z, want, least) => { for (let s = want; s >= least; s *= 0.93) if (W.clear(x, z, { hw: 4.1 * s, H: 7.4 * s, y, low: 2.3 * s })) return s; return 0; };
  { const old = new Map(); for (const o of mine) if (o.isInstancedMesh && o.name === 'cherry') { if (!o.userData.double) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const e = M.elements, x = e[12], y = e[13], z = e[14]; old.set(x.toFixed(2) + ' ' + z.toFixed(2), [x, y, z, Math.atan2(-e[2], e[0]), Math.hypot(e[0], e[2])]); } o.removeFromParent(); W.clips.delete(o); }
    for (const [x, y, z, ry, k] of old.values()) CH0.push([x, y, z, ry, fit(x, y, z, 1.02 * k, 0.62) || 0.62]); } yield;
  { const q = L.bank(B1 + 21 * 8.226 / 8.571, -34); for (const o of W.root.children) if (!was.has(o) && Math.hypot(o.position.x - q.x, o.position.z - q.z) < 6) o.visible = false; } yield;
  // ---- the ground: the lane as far as its rail; from `edge` on the square, wide
  const m = L.mid(edge), ry = Math.atan2(m.dx, m.dz), road = street.material, slab = left.material; street.visible = left.visible = false;
  band(W, L, a, edge, [[RAIL - 0.4, 0], [90, 0]], road, { name: 'street' }); { const g = mesh(new THREE.PlaneGeometry(420, 200).rotateX(-PI / 2).translate(0, 0, 100), road, 0, 0, 0, false); g.name = 'street'; g.receiveShadow = true; W.add(g, m.x, m.z, { ry }); }
  band(W, L, a, edge, [[RAIL - 0.4, 0.24], [-9.35, 0.24], [-9, 0.2], [-9, 0]], slab, { name: 'pavement' }); band(W, L, edge, B1 + 14, [[-60, 0.24], [-9.35, 0.24], [-9, 0.2], [-9, 0]], slab, { name: 'pavement' });
  // ---- the rail: white, a round bar on top, a thinner one under it; it turns the corner with the edge of the square
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f2, roughness: 0.5 }), kerb = new THREE.MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.9 }); band(W, L, a, edge, bar(RAIL - 0.15, 0.36, 0.5, 0.3), kerb, { name: 'kerb' }); band(W, L, a, edge, bar(RAIL - 0.15, 1.55, 0.16, 0.14), white, { name: 'railing', solid: true, shadow: true }); band(W, L, a, edge, bar(RAIL - 0.15, 1.0, 0.09, 0.08), white, { name: 'railing' });
  { const k = new Kit(2); k.add(box(0.12, 1.3, 0.12, 0.02), 0xf2f4f2, METAL, 0, 0.9, 0); const g = new THREE.Group(), P = []; g.add(craft(k.geo(0))); g.name = 'uprights'; for (let b = a; b < edge; b += 0.3) { const q = L.bank(b, RAIL - 0.15); P.push([q.x, 0, q.z, q.ry]); } W.many(g, P, { shadow: false });
    const e = new Kit(3), w = 70, x = -RAIL + w / 2; for (const [y, h, d] of [[1.55, 0.14, 0.16], [1.0, 0.08, 0.09]]) e.add(box(w, h, d, 0.02), 0xf2f4f2, METAL, x, y, 0); for (let i = 0; i <= w / 2.4; i++) e.add(box(0.12, 1.3, 0.12, 0.02), 0xf2f4f2, METAL, -RAIL + i * 2.4, 0.9, 0); e.add(box(w, 0.5, 0.9, 0.05), 0xd6d2c8, FLAT, x, 0.1, 0); const o = craft(e.geo(0)); o.name = 'railing'; W.add(o, m.x, m.z, { ry }); } yield;
  // ---- the stones: under the square, looking at us over the drop; and along the right side, a step higher every few beats, up to the height of the hill
  const p = (b, q) => { const k = L.bank(b, q); return [k.x, k.z]; }, runs = [[p(edge, RAIL), p(edge, -86), DEEP, 0]], steps = [[a, B0 + 2.4, 2.7], [B0 + 2.4, B0 + 9.4, 4.4], [B0 + 9.4, B1 - 6.5, 5.9]], lawn = new THREE.MeshStandardMaterial({ color: 0x9fbf68, roughness: 1 });
  for (const [b0, b1, h] of steps) { for (let b = b0; b < b1 - 0.05; b += 1.2) runs.push([p(Math.min(b1, b + 1.2), WALL), p(b, WALL), 0, h]); band(W, L, b0, b1, [[WALL - 0.45, h - 0.25], [WALL - 0.45, h + 0.08], [WALL + 0.6, h + 0.08], [WALL + 0.6, h]], kerb, { name: 'coping' }); band(W, L, b0, b1, [[WALL + 0.6, h], [70, h]], lawn, { name: 'garden' }); runs.push([p(b0, WALL + 14), p(b0, WALL), 0, h]); } stones(W, runs); yield;
  // ---- over the wall: green that hangs down, blossom that leans out, and the houses of the people who live here
  const top = (b) => steps.find(s => b < s[1])?.[2] ?? 5.9, G = [[], []], T = [], H = [[], [], []];
  for (let b = a + 1; b < B1 - 7; b += 0.6) { const q = L.bank(b, WALL + 0.9 + r() * 1.3); if (r() < 0.72) G[r() < 0.8 ? 0 : 1].push([q.x, top(b) - 0.05, q.z, r() * TAU, 0.7 + r() * 0.6]); }
  for (let b = a + 2; b < B1 - 7.5; b += 2.7 + r()) { const q = L.bank(b, WALL + 2.6 + r()), k = 1.0 + r() * 0.3; if (W.clear(q.x, q.z, { hw: 3.6 * k, H: 5.7 * k, y: top(b) })) T.push([q.x, top(b), q.z, r() * TAU, k]); }
  // (eaves and all a house is 9.6 wide at size 1: each is made to fit beside the one before it, and left out where there is no room)
  for (const q0 of [WALL + 9, WALL + 23]) { let was = null; for (let b = a + r(); b < B1 - 8; b += 2.0 + r() * 0.5) { const q = L.bank(b, q0 + r() * 1.5), l = H[Math.floor(r() * 3)], want = 1.2 + r() * 0.2, k = was ? Math.min(want, (Math.hypot(q.x - was[0], q.z - was[1]) - 0.5) / 4.8 - was[2]) : want; if (k < 0.92) continue; was = [q.x, q.z, k]; l.push([q.x, top(b), q.z, q.ry + PI / 2, k]); } }
  const by = (l, n, k = 1) => Array.from({ length: n }, (_, j) => l.filter((_, i) => i % n === j).map(([x, y, z, ry, s]) => [x, y, z, ry, s * k])), plant = (list, shapes, k, o) => by(list, shapes.length, k).flatMap((l, j) => l.length ? plantOut(W, shapes[j], l, { shadow: false, hard: false, ...o }) : []);      // (a few shapes by turns)
  plant(G[0], [broad({ kind: 'bush', seed: 1, hue: 0.24 }), broad({ kind: 'bush', seed: 4, hue: 0.17 })], 1.35); plant(G[1], [broad({ kind: 'bush', seed: 3, hue: 0.33 })], 1.3); yield;
  // ---- the cherry trees: those of the street, one here and there on the garden wall, and more of them, a few together, then a gap: on the wall, along the rail, and on the slope below
  // it, where one looks down on their crowns. (Draws of their own: nothing else moves)
  { const q2 = rng(91), more = (step, side, y, want, least, room, off = 0) => { for (let b = a + off; b < edge - 1; b += step * (0.75 + 0.5 * q2())) { const q = L.bank(b, side(q2())), t = q2() * TAU, w = want * (0.86 + 0.28 * q2()), h = y(b); if (h === 0.24 && W.gap(q.x, q.z) < 4 || CH0.some((c) => Math.hypot(c[0] - q.x, c[2] - q.z) < room * (Math.abs(c[1] - h) < 3 ? 1 : 0.55))) continue; const s = fit(q.x, h, q.z, w, least); if (s) CH0.push([q.x, h, q.z, t, s]); } };
    for (const [x, y, z, ry, k] of T) { const s = fit(x, y, z, 1.1 * k, 0.7); if (s) CH0.push([x, y, z, ry, s]); }
    more(1.1, (v) => WALL + 2.7 + 2.6 * v, top, 1.12, 0.78, 8.5); more(1.3, (v) => -11.2 - 0.5 * v, () => 0.24, 0.92, 0.70, 9.5, 0.6); more(0.9, (v) => -18.6 - 4.5 * v, () => DEEP, 1.62, 1.2, 9.0, 0.3);
    S.seen.push(...plant(CH0, SEEDS.map((seed) => cherry({ seed, hue: HUE })), 1, { shadow: true, apart: true }), W.sun, W.sun.target, W.hemi); } yield;      // (the sun and the light of the sky too: what the wet street mirrors is lit as it is)
  // ---- the city below: roofs first, crooked and close, blossom between them; then flat blocks to the edge of the sky, a few towers, each by itself
  const c = L.bank(B0 + 4, -140), low = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0xa9aca6, roughness: 1 }), 0, 0, 0, false); low.name = 'the city below'; W.add(low, c.x, c.z, { y: DEEP });
  const e = L.mid(B0 + 4), f = (on, right) => [e.x + S2 * (on - right), e.z + S2 * (on + right)], below = (on, right) => right < RAIL - 9 && on < (edge - B0 - 4) * 6.06 - 6 || right < -96, TR = [], F = [];
  for (let on = -30; on < 150; on += 15) for (let q = -27; q > -120; q -= 14) { const x = on + (r() - 0.5) * 3 + (q * 0.13), y = q + (r() - 0.5) * 3; if (!below(x, y)) continue; const [X, Z] = f(x, y); if (r() < 0.12) TR.push([X, DEEP, Z, r() * TAU, 1.2 + r() * 0.4]); else H[Math.floor(r() * 3)].push([X, DEEP, Z, PI / 4 + Math.floor(r() * 4) * PI / 2 + (r() - 0.5) * 0.2, 1.15 + r() * 0.35]); }
  H.forEach((list, i) => { for (const far of [false, true]) W.many(makeHouse({ seed: 2 + i, floors: 1 + (i > 0), far }), list.filter(([x, , z]) => Math.abs(L.loc(x, z).r) > 32 === far), { shadow: false }); });      // (those close by the lane whole, the others the light one)
  plant(TR.filter((_, i) => i % 2), [9, 1].map((seed) => cherry({ seed, hue: HUE })), 0.86, { light: true }); plant(TR.filter((_, i) => !(i % 2)), [broad({ kind: 'oak', seed: 2, hue: 0.2 })], 0.76, { light: true }); yield;
  for (let i = 0; i < 420; i++) { const d = 90 + 330 * r() ** 0.8, t = -0.25 - r() * 1.25, x = Math.cos(t) * d, y = Math.sin(t) * d; if (!below(x, y) || y > -96 && x < 150) continue; const [X, Z] = f(x, y), w = 8 + r() * 10; F.push([X, Z, w, w * (0.7 + r() * 0.6), 5 + r() * 7 + (r() < 0.1 ? 10 : 0), PI / 4 + (r() - 0.5) * 0.4, DEEP]); }
  for (let i = 0; i < 46; i++) { const [X, Z] = f(60 + r() * 260, 120 + r() * 190), w = 11 + r() * 9; F.push([X, Z, w, w * (0.8 + r() * 0.4), 14 + r() * 22 + (r() < 0.2 ? 34 : 0), PI / 4, 0]); }
  towers(W, F, { lit: 0.03, seed: 9, name: 'roofs', shadow: false }); yield;
  // ---- at the end one looks across the foot of the stairs from the right (level.js): what grows and stands on that line goes
  { const o = S.up(0, 0); for (const m of mine) { if (!m.isInstancedMesh || !/^(bush|tree)/.test(m.name)) continue; let n = 0; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const x = M.elements[12] - o.x, z = M.elements[14] - o.z, into = (x + z) * S2, right = (z - x) * S2; if (into > -9 && into < -0.8 && right > 5 && right < 27) continue; m.setMatrixAt(n++, M); } if (n < m.count) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } }
    for (const q of W.root.children) if (!was.has(q) && !q.isInstancedMesh && /pole|mirror/i.test(q.name)) { const x = q.position.x - o.x, z = q.position.z - o.z, into = (x + z) * S2, right = (z - x) * S2; if (into > -9 && into < 0 && right > 5 && right < 27) q.visible = false; } }
  // ---- the hill on both sides of the stairs is lived in: houses on every ledge as far as one sees, trees between them, no bare wall
  { const J = [[], [], []], K = [[], []], CH = [], put = (l, y, i, s = 1.15) => { const q = S.up(i, l); J[Math.floor(r() * 3)].push([q.x, y, q.z, PI / 4 + PI + (r() - 0.5) * 0.12, s]); }, green = (l, y, i, s) => { const q = S.up(i, l); (r() < 0.24 ? CH : K[Math.floor(r() * 2)]).push([q.x, y, q.z, r() * TAU, s]); };
    for (const [y, i, a0, a1, step] of [[0, 0.6, 33, 82, 10.5], [5.2, 7, 31, 82, 11.5], [10.2, 15, 25, 82, 12], [S.HT, 26, 36, 84, 12.5], [0, 7.4, -57, -84, 10.5], [10.6, 18.2, -45, -84, 11.5], [S.HT, 27, -44, -84, 12.5]]) { const d = Math.sign(a1); for (let l = a0; Math.abs(l) < Math.abs(a1); l += d * step * (0.94 + r() * 0.12)) { put(l, y, i, 1.1 + r() * 0.15); green(l + d * step * 0.5, y, i - 2.2 - r(), 0.8 + r() * 0.35); if (r() < 0.6) green(l + d * step * 0.42, y, i + 2.5, 1 + r() * 0.3); } }
    J.forEach((list, i) => W.many(makeHouse({ seed: 3 + i, floors: 1 + (i > 0), far: true }), list, { shadow: false })); plant(K[0], [broad({ kind: 'oak', seed: 2, hue: 0.2 }), farBroad('oak', undefined, { hue: 0.22 })], 0.86, { light: true }); plant(K[1], [farBroad('keyaki', undefined, { hue: 0.42 }), farBroad('garden', undefined, { hue: 0.3 })], 0.8); plant(CH, [cherry({ seed: 1, hue: HUE }), cherry({ seed: 5, hue: HUE }), farCherry(2, undefined, { hue: HUE })], 0.96, { light: true }); }
  return S;
}
