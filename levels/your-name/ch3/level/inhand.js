// She has fallen, and there is only her hand on the broken road, as near as if one's own face lay beside it. The line does not
// wait: it runs on over the stones in the asphalt, the fingers fall open before it, and it runs in. Three quick taps, three signs.
// Then out along her finger, and she is up and running (the next place).
//   yield* inhand(W, b0, b1, { opens: [from, to], signs: [beat, beat, beat], leaves })
import * as THREE from 'three';
import { palm } from 'places/palm.js';
import { P, posAt } from 'engine/path.js';
import { rng, smooth, clamp, lerp, wave } from 'places/land.js';
import { mesh, glow } from 'models/core.js';
import { ranges } from 'places/far.js';
import { way } from 'places/way.js';
import { stretch } from 'places/stretch.js';
import { corners } from 'places/land.js';
import { rockFinish } from 'models/rocks.js';

export const S = 240;            // so many times as big as it is
export function* inhand(W, b0, b1, { opens = [269.2, 271.8], signs = [272.666, 272.999, 273.332], leaves = 280 } = {}) {
  // where the hand lies: the first of the three corners is in the hollow of it, the long straight at the end runs along her finger
  const q0 = posAt(signs[0]), qf = posAt(276.5), O = { x: q0.x - 0.0475 * S, z: qf.z - 0.0290 * S }, loc = (p) => [(p.x - O.x) / S, (p.z - O.z) / S], line = []; for (const q of P) if (q.beat > signs[0] - 0.01 && q.beat < 276.01) line.push(loc(q)); line.unshift(loc(posAt(269))); line.push(loc(posAt(leaves + 0.6)));
  const h = palm({ whose: 'her', signs: true, way: line }), hand = new THREE.Group(); h.scale.multiplyScalar(S); hand.add(h); hand.name = 'her hand'; hand.userData.hangs = 'lies in the broken road'; W.add(hand, O.x, O.z, { y: 0 }); yield;
  // ---- the road, so near that its stones are as big as cushions. Under the hand it has given way
  const capsules = [[-0.02, 0, 0.105, 0, 0.044], [0.09, 0.029, 0.185, 0.029, 0.010], [0.09, 0.0095, 0.19, 0.005, 0.011], [0.09, -0.0105, 0.182, -0.022, 0.010], [0.09, -0.029, 0.160, -0.047, 0.010], [0.01, 0.027, 0.095, 0.068, 0.014], [0, 0, -0.075, 0.032, 0.034], [-0.075, 0.032, -0.30, 0.225, 0.052]].map(q => q.map(v => v * S));
  const toHand = (x, z) => { let d = 1e9; x -= O.x; z -= O.z; for (const [ax, az, bx, bz, r] of capsules) { const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t) - r); } return d; };
  // cracks run out from under it, branch, and go on out of the picture
  const r = rng(77), cracks = [], go = (x, z, a, len, w, deep) => { const n = Math.ceil(len / 3.4); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 1.05; const X = x + Math.cos(a) * 3.4, Z = z + Math.sin(a) * 3.4; cracks.push([x, z, X, Z, w * (1 - 0.8 * i / n), w * (1 - 0.8 * (i + 1) / n)]); if (deep && r() < 0.27) go(X, Z, a + (r() < 0.5 ? 1 : -1) * (0.6 + 0.6 * r()), len * 0.45, w * 0.55, deep - 1); x = X; z = Z; } };
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.35 * r(); go(O.x + (0.05 + 0.08 * Math.cos(a)) * S, O.z + 0.05 * Math.sin(a) * S, a, 46 + 40 * r(), 0.55 + 0.5 * r(), 2); }
  const cell = new Map(), key = (i, j) => i * 4096 + j; for (const c of cracks) { const lo = [Math.min(c[0], c[2]) - 5, Math.min(c[1], c[3]) - 5], hi = [Math.max(c[0], c[2]) + 5, Math.max(c[1], c[3]) + 5]; for (let i = Math.floor(lo[0] / 8); i <= Math.floor(hi[0] / 8); i++) for (let j = Math.floor(lo[1] / 8); j <= Math.floor(hi[1] / 8); j++) { const k = key(i, j); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(c); } } yield;
  const crack = (x, z) => { let m = 9; for (const [ax, az, bx, bz, w0, w1] of cell.get(key(Math.floor(x / 8), Math.floor(z / 8))) || []) { const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); m = Math.min(m, Math.hypot(x - ax - ux * t, z - az - uz * t) - lerp(w0, w1, t)); } return m; };
  const hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, stone = (x, z, R) => { const i0 = Math.floor(x / R), j0 = Math.floor(z / R); let a = 9, b = 9, id = 0; for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const d = Math.hypot(x / R - i - 0.15 - 0.7 * hash(i, j, 1), z / R - j - 0.15 - 0.7 * hash(i, j, 2)); if (d < a) { b = a; a = d; id = hash(i, j, 3); } else if (d < b) b = d; } return [b - a, id]; };
  const gap = (x, z) => W.gap(x, z), under = (x, z) => { const lx = (x - O.x) / S; return lx > -0.017 && lx < 0.2; };
  const G = (x, z) => { const d = toHand(x, z), free = under(x, z) && d < 1 ? 1 : smooth((gap(x, z) - 2.2 - 1.4 * wave(x, z, 0.4, 11)) / 2.2), [e, id] = stone(x, z, 2.1), k = crack(x + 0.6 * (wave(x, z, 0.9, 3) - 0.5), z + 0.6 * (wave(z, x, 0.9, 5) - 0.5)); return -0.05 + free * (0.10 + 0.42 * smooth(e / 0.34) * (0.35 + 0.65 * id) - 0.15 + 1.3 * (wave(x, z, 0.045, 7) - 0.45) - 1.5 * (1 - smooth(k / 0.5)) + 0.22 * Math.exp(-(((k - 0.9) / 0.8) ** 2)) - 2.0 * (1 - smooth((d + 0.6) / 3.2))); };
  { const x0 = O.x - 96, z0 = O.z - 74, w = 196, d = 150, st = 0.62, nx = Math.round(w / st), nz = Math.round(d / st), pos = [], col = [], ix = [], A = new THREE.Color(0x525a6c), B = new THREE.Color(0x7e8492), D = new THREE.Color(0x12151d), T = new THREE.Color(0x8a7f7c), c = new THREE.Color();
    for (let i = 0; i <= nx; i++) { for (let j = 0; j <= nz; j++) { const x = x0 + i * st, z = z0 + j * st, y = G(x, z), [e, id] = stone(x, z, 2.1), k = crack(x, z); pos.push(x - O.x, y, z - O.z); c.copy(A).lerp(id > 0.78 ? T : B, 0.15 + 0.75 * id); c.lerp(D, 0.70 * (1 - smooth(e / 0.16)) + 0.9 * (1 - smooth((k + 0.2) / 0.5)) * 1); c.lerp(D, 0.75 * (1 - smooth((toHand(x, z) + 0.4) / 3.0))); col.push(c.r, c.g, c.b); if (i && j) { const a = (i - 1) * (nz + 1) + j - 1, b = i * (nz + 1) + j - 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } } if (i % 40 === 39) yield; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = mesh(g, rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { dust: 0x6a7484, dustK: 0.1, crack: 0x141820, size: 3, bump: 0.7, low: 1 }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'the road, very near'; W.add(o, O.x, O.z); yield; }
  { const o = mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x343c4e, roughness: 1 }), 0, 0, 0, false); o.name = 'the road, further off'; W.add(o, O.x, O.z, { y: -3.2 }); }
  for (const o of ranges(W, O.x, O.z, -4, b0, [[290, 24, 0.6, 3], [350, 38, 0.42, 6]], b1)) o.rotation.y = Math.PI;
  way(W, b0 - 2, b1 + 1, { kind: 'asphalt', glow: 0.22, road: false });
  // ---- what happens
  const pt = [0, 1, 2].map(i => { const l = W.lamp(O.x + 0.078 * S, O.z + [-0.031, -0.0135, 0.003][i] * S, { colour: 0xffa860, reach: 16, k: 0.8, on: false }); return l; });
  signs.forEach((b, i) => W.at(b, () => pt[i].light(1.1)));
  W.each((b) => { h.userData.open(clamp((b - opens[0]) / (opens[1] - opens[0]))); const k = signs.map((s) => smooth((b - s) / 0.28)); h.userData.light(k); signs.forEach((s, i) => h.userData.sign(i, k[i] * Math.exp(-Math.max(0, b - s - 0.3) / 0.45), k[i])); });
  const lit = stretch(W, b0, b1, { colour: 0xffd8a8, power: 0.5 }); for (const q of corners(b0, b1)) W.onTap(q.beat, () => lit.go(q));
  yield; return { h, O };
}
