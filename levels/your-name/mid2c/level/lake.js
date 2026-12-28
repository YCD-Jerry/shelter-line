// The one Itomori (places/itomori.js, vale.js) as it is seen from the top of its mountain: small and far below, through a round
// opening in the clouds. The same land, the same place, twice: with one round lake, and three years later with two that run together.
//   const L = yield* below(W, { x, z, look, y, k, from, to })      (x, z): where the middle of the old lake lies    look: radians, the way one looks at it
//                                                                y: how high the water lies    k: how much smaller than life
//   L.show(which)     0 none, 1 before, 2 after
import { MAP, ground, survey } from 'places/itomori.js';
import { vale } from 'places/vale.js';
import { Wood, woodMat, inThisAir, CEDAR, BROAD } from 'places/grove.js';
import { puffs } from 'engine/cloudsea.js';
import { rng } from 'places/land.js';
import * as THREE from 'three';

const { cos, sin, atan2, hypot, min, max } = Math, smooth = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, TOP = MAP.peaks[0], K = MAP.lake;
// Seen as flat as from up here two rounds that run together look like one long water: where they meet, a wooded head of land reaches in from
// either shore, so that one can count them
function heads(air) {
  const Q = MAP.second, ds = Q.s - K.s, dr = Q.r - K.r, d = hypot(ds, dr), a = (d * d + K.R ** 2 - Q.R ** 2) / (2 * d), h = Math.sqrt(K.R ** 2 - a * a), us = ds / d, ur = dr / d, wood = new Wood(400, 36), c = new THREE.Color(), out = []; let n = 5; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const high = (t) => 26 * smooth((1 - t) * 1.5) - 3, LONG = 205, WIDE = 92;
  for (const e of [-1, 1]) { const s0 = K.s + us * a - ur * e * (h + 40), r0 = K.r + ur * a + us * e * (h + 40), P = [], I = [], N = 24, M = 8;      // (long toward the middle, narrow along the shore)
    const at = (t, w) => [s0 + us * cos(w) * t * WIDE + ur * e * sin(w) * t * LONG, r0 + ur * cos(w) * t * WIDE - us * e * sin(w) * t * LONG];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = j / M, w = i / N * Math.PI * 2, q = at(t * (1 + 0.08 * sin(w * 5)), w); P.push(q[0], K.y + high(t), q[1]); if (j < M && i < N) { const o = j * (N + 1) + i; I.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a5a38, roughness: 1, side: THREE.DoubleSide })); m.name = 'a head of land'; out.push(inThisAir(m, air));
    for (let i = 0; i < 260; i++) { const t = Math.sqrt(r()) * 0.9, q = at(t, r() * 7), ced = r() < 0.5; wood.add((ced ? CEDAR : BROAD) + Math.floor(r() * 4), q[0], K.y + high(t) - 0.5, q[1], (ced ? 26 : 19) * (0.75 + 0.4 * r()), c.set(ced ? 0x2f6d48 : 0x5f9c3e), { seed: r() }); } }
  out.push(wood.group(air, { mat: woodMat(air, 36) })); return out;
}
export function* below(W, { x, z, look, y = -42, k = 0.2, from, to }) {
  yield* survey(); const out = [];
  // on the map one looks from the mountain with the hollow in its head to the lake
  const ms = K.s - TOP[0], mr = K.r - TOP[1], far = hypot(ms, mr), a = look - atan2(mr, ms), fx = cos(a), fz = sin(a), y0 = K.y - y; let air;
  for (const gone of [false, true]) {
    const rigid = (s, r) => ({ x: x + k * ((s - K.s) * fx - (r - K.r) * fz), z: z + k * ((s - K.s) * fz + (r - K.r) * fx), ry: atan2(fx, fz) }), off = () => 200, F = { gone, y0, B0: 0, B1: 0, L: { off }, beat: () => -1e9, rigid, map: (X, Z) => [X, Z, { d: 200, r: 0, b: -1e9 }], at: rigid, on: () => false, yaw: atan2(-fz, fx), origin: rigid(0, 0), h: (s, r) => ground(s, r, gone) - y0 };
    const V = yield* vale(W, F, { warm: true, span: [from, to], clear: 110, thin: 0.35, air: { reach: 420, deep: 20, mist: 0.5, shade: 0 }, open: () => false });
    air = V.air; const G = V.group; G.scale.setScalar(k); G.position.y = y - k * K.y; for (const [i, o] of [V.lake, V.second].entries()) if (o) { o.scale.set(k, 1, k); o.position.y = y - i * 0.02; }
    if (gone) G.add(...heads(V.air));
    // the mountain we stand on, and what lies between it and the lake, is not there a second time: the land goes down to the shore
    const near = (s, r) => { const d = ((s - K.s) * ms + (r - K.r) * mr) / far; return smooth((-d - K.R * 0.75) / 260); }, low = (s, r, h) => { const u = max(0, h - K.y - 12), v = u * (1 - 0.55 * smooth(u / 90)); return h - u + v * (1 - near(s, r)); };      // (and the hills round it are lower, or they would stand over the clouds)
    const seen = new Set(); G.traverse(o => { if (!o.isMesh) return; const g = o.geometry; if (seen.has(g)) return; seen.add(g);
      for (const n of o.isMesh && g.isInstancedBufferGeometry ? ['aP'] : ['position']) { const p = g.attributes[n]; if (!p) continue; for (let i = 0; i < p.count; i++) { const s = p.getX(i), r = p.getZ(i); p.setY(i, n === 'aP' ? p.getY(i) - max(0, ground(s, r, gone) - low(s, r, ground(s, r, gone))) : low(s, r, p.getY(i))); } p.needsUpdate = true; }
      if (o.material.defines?.HIGHEST && !o.material.userData.small) { o.material.userData.small = true; o.material.defines.HIGHEST = (o.material.defines.HIGHEST * k * 0.7).toFixed(2); } });
    G.name = gone ? 'the town far below, two lakes' : 'the town far below'; out.push([G, V.lake, V.second].filter(Boolean)); yield;
  }
  const base = new THREE.Mesh(new THREE.CircleGeometry(520, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x35582f, roughness: 1 })); base.name = 'the land under the clouds'; inThisAir(base, air); W.add(base, x, z, { y: y - 1.2 }); out[0].push(base); out[1].push(base);
  const show = (n) => { for (const l of out) for (const o of l) o.visible = false; if (n) for (const o of out[n - 1]) o.visible = true; }; show(0); return { show };
}
// The clouds outside of a rim open, and there it lies.      yield* opening(W, R, { rim, from, to, which })      R: what rim() gave back, made with sea: { edge: 60 }
//   rim(f, y, l): metres along the edge and to its left, from the place where one looks out (plan.js)      which(beat): 0 the clouds are closed, 1 before, 2 after
export function* opening(W, R, { rim, from, to, which }) {
  const [x, , z] = rim(-58, 0, 335), [hx, , hz] = rim(6, 0, 262), hole = R.sea.userData.hole, lake = yield* below(W, { x, z, look: -Math.PI / 4, y: -60, k: 0.25, from, to }); hole.set(hx, hz, 258, 0);
  // (on the right the land has a straight end: heaps of cloud lie on it)
  const r = rng(12), lie = puffs(Array.from({ length: 16 }, (_, i) => ({ x: x - 190 + i * 27 + 14 * r(), y: -40 + 9 * r(), z: z + 262 + 26 * r(), size: 34 + 44 * r() ** 2, kind: Math.floor(r() * 4), flip: r() < 0.5 })), { near: [20, 45], name: 'cloud where the land ends' }); lie.renderOrder = -4.8; W.add(lie);
  W.each((b) => { const n = which(b); lake.show(n); hole.w = n ? 1 : 0; lie.visible = n > 0; R.torn.visible = !n; }); yield;
}
