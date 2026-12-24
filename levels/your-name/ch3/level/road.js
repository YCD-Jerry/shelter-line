// The road round the lake, by night: grey asphalt with a white line along each edge, a steel guard rail on the side of the water
// with an orange light on every post, on the other side a tall wall of concrete that holds the hill up, or the wooded hill itself;
// over the water the town, all its windows, or none of them.
//   const C = yield* lakeroad(W, b0, b1, { lake: 1, wall: true, town: 1e9, seed })      gives what country() gives
//     lake   which side the water is on: 1 right, -1 left     wall   true: concrete, false: the slope with its trees
//     town   the beat its lights go out (-1e9: dark already)  worn   [from, to]: beats in which the asphalt is cracked open
//     folk   [from, to]: people stand along the road and look up, some of them hold up a phone
import { THREE, country, edge, railing, beside, hard, posts, roofs, STONE, once, held, mesh, rng, smooth, clamp, lerp, wave, PI, TAU, tarmac, seesPast } from './vista.js';
import { corners } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';
import { wires } from 'places/city.js';
import { makeUtilityPole, makeCornerMirror } from 'models/street.js';
import { rockFinish } from 'models/rocks.js';
import { makeBush } from 'models/plants.js';

export function* lakeroad(W, b0, b1, { lake: s = 1, wall = true, town = 1e9, folk = null, seed = 6, wet = 0, colour = 0x59606c } = {}) {
  const LAKE = -9, FACE = 14.6;
  // the land: level under the road, down to the water at once, wooded hills on the far shore; on the near side up behind the wall
  const prof = (r, b, n, m) => { r *= s; if (r < 0) { const u = -r; return wall ? (u < FACE + 2.4 ? 0 : (6.4 + 1.6 * m) * smooth((u - FACE - 2.4) / 2.4) + 0.5 * Math.max(0, Math.min(u, 84) - FACE - 5) * (0.7 + 0.6 * n)) : (u < 19 ? 0 : 0.62 * Math.min(u - 19, 60) * smooth((u - 19) / 6) * (0.7 + 0.6 * n)); }
    return r < 10.5 ? 0 : -11 * smooth((r - 10.5) / (5 + 5 * m)) - 5 * smooth((r - 22) / 20) + 17.5 * smooth((r - 118 - 10 * n) / 18) + 44 * smooth((r - 150) / 62) * (0.35 + m); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, far: 200, step: 1.9, lawn: wall ? null : [6.5, 15], close: 3,
    tone: (r, b, c, y) => { if (Math.abs(r) < 9) c.lerp(STONE, 0.4); if (y < LAKE + 1.4) c.lerp(STONE, 0.6); },
    wood: [...(wall ? [['cedar', -s * (FACE + 6), -s * 34, 90, 12], ['cedar', -s * 30, -s * 70, 200, 14]] : [['cedar', -s * 15, -s * 30, 70, 13], ['broad', -s * 13, -s * 24, 34, 7], ['cedar', -s * 28, -s * 66, 230, 15]]), ['cedar', s * 156, s * 246, 900, 11, 0.9], ['cedar', s * 205, s * 251, 800, 7, 0.5]] }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield* tarmac(W, b0 - 4, b1 + 7, { out: 4.0, wet, colour }); yield;
  for (const e of [1, -1]) line(W, edge(b0 - 4, b1 + 7, e, 3.35, 1.2));
  let RAIL = [];
  // the rail: two ribs of white steel, an orange light on every other post
  { const E = edge(b0 - 4, b1 + 7, s, 4.4, 2.0); RAIL = E; railing(W, E, { heights: [0.62, 0.84], tall: 0.15, thick: 0.09, post: 0.98, colour: 0xe4eaf2 }); const m = new THREE.Matrix4(), on = E.filter((_, i) => i % 2 === 0), im = new THREE.InstancedMesh(once('raillight', () => new THREE.BoxGeometry(0.13, 0.13, 0.13)), once('raillightm', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.95, 0.22) })), on.length); on.forEach(([x, z], i) => im.setMatrixAt(i, m.makeTranslation(x, 1.05, z))); im.name = 'lights on the rail'; im.userData.hangs = 'on the posts'; im.computeBoundingSphere(); W.add(im); } yield;
  if (wall) concrete(W, L, b0 - 6, b1 + 8, -s, FACE); yield;
  // poles and wires on the side of the hill, a mirror on the bend
  { const run = []; for (let b = b0 + 1; b < b1 + 6; b += 7) { const q = L.bank(b, -s * (FACE - 2.4)), at = W.group([[makeUtilityPole({ seed: 1 }), 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.9, reach: 1.6, maybe: true }); if (at) run.push([at.x, 8.2, at.z]); } const w = []; for (let i = 1; i < run.length; i++) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) W.add(wires(w)); } yield;
  // over the water: the town
  { const l = [], q2 = rng(seed + 40), len = b1 - b0; for (let i = 0; i < 26 * len && l.length < 6.5 * len; i++) { const b = lerp(b0 - 10, b1 + 26, q2()), q = L.bank(b, s * (118 + 52 * q2() ** 1.35)), y = H(q.x, q.z); if (y < LAKE + 1 || y > LAKE + 34 || l.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 6.4)) continue; l.push([q.x, y - 0.4, q.z, q.ry + PI / 2 * Math.floor(q2() * 4) + 0.3 * (q2() - 0.5), 0.95 + 0.4 * q2()]); }
    if (l.length) roofs(W, l, { lit: town > -1e8, out: town, glow: 1.7 });
    // further up, one sees only their windows: single lights in the trees, thicker toward the water
    if (town > -1e8) { const im = new THREE.InstancedMesh(once('farlight', () => new THREE.BoxGeometry(0.8, 0.6, 0.8)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.4, 0.7), fog: false }), 620), m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < 620; i++) { const q = L.bank(lerp(b0 - 4, b1 + 34, q2()), s * (116 + 74 * q2() ** 1.5 + 8 * Math.sin(i))), y = Math.max(LAKE + 1, H(q.x, q.z)); im.setMatrixAt(i, m.makeTranslation(q.x, y + 2 + 9 * q2() * smooth((y - LAKE - 6) / 12), q.z)); im.setColorAt(i, c.set([0xffffff, 0xffd8a0, 0xc8e8ff][i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2])); } im.name = 'windows on the far shore'; im.userData.hangs = 'in the houses'; im.computeBoundingSphere(); W.add(im); W.each((b) => { im.visible = b < town; }); }
    // and what the water makes of them: a streak below each
    if (town > -1e8) { const m = new THREE.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: once('streak', streak) }), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m, l.length), n = new THREE.Object3D(); held(m);
      l.forEach(([x, , z], i) => { const p = L.loc(x, z), d = 15 + 13 * q2(), a = L.bank(p.b, s * (115 - d / 2)); n.position.set(a.x, LAKE + 0.12, a.z); n.rotation.set(0, a.ry + PI / 2, 0); n.scale.set(d, 1, 1.0 + q2()); n.updateMatrix(); im.setMatrixAt(i, n.matrix); }); im.name = 'lights in the lake'; im.renderOrder = 2; im.computeBoundingSphere(); W.add(im); W.each((b) => { im.visible = b < town + 0.3; }); } } yield;
  // people who have come out to look at it: along the rail and on the other side, in twos and threes, never in the way
  const off = (x, z) => { let d = 9; for (let i = 1; i < RAIL.length; i++) { const [a, b] = RAIL[i - 1], [c, e] = RAIL[i], l = Math.max(1e-6, (c - a) ** 2 + (e - b) ** 2), t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / l); d = Math.min(d, Math.hypot(a + (c - a) * t - x, b + (e - b) * t - z)); } return d; };      // (nobody stands in the rail: before it or behind it)
  if (folk) { const list = []; for (let b = folk[0]; b < folk[1]; b += 0.75) { const e = r() < 0.62 ? s : -s, q = beside(W, L, b, e, 6.0, 2.45, 10.4); if (!q || wave(b * 9, 3, 0.3, 4) < 0.42) continue; const n = 1 + Math.floor(r() * 2.6); for (let i = 0; i < n; i++) { const a = q.r + 0.5 * r(), p = [0, 0.3, -0.3, 0.6, -0.6, 0.9].map(d => L.bank(b + 0.21 * i, e * (a + d))).find(p => off(p.x, p.z) > 0.55 && W.gap(p.x, p.z) > 2.5); if (p && W.gap(p.x, p.z) > 2.2 && W.clear(p.x, p.z, { hw: 0.7, H: 3.1 })) list.push([p.x, p.z, p.ry + 0.7 * (r() - 0.5) + (r() < 0.2 ? PI * r() : 0), 0, (r() < 0.2 ? 0.58 : 0.8) + 0.1 * r()]); } }
    crowd(W, list, { seed: 5, wear: 'festival', fine: 30, do: ['photo', 'sky', 'photo', 'point', 'sky', 'talk', 'photo'] }); posts(W, list); } yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 90, op: 0.5, drift: [0.1, 0.06, 0.1] });
  const lit = stretch(W, b0, b1, { colour: 0xa8d0ff, power: 0.7 }); for (const q of corners(b0, b1)) { const p = q.ahead(2.6); W.onTap(q.beat, () => { lit.go(q); air.burst(p.x, 0.5, p.z, 10); }); }
  yield; return C;
}
function streak() { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d'), d = g.createImageData(64, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 64; x++) { const v = Math.sin(PI * (y + 0.5) / 16) ** 2 * (1 - x / 64) * (0.55 + 0.45 * Math.sin(x * 1.9 + Math.sin(x * 0.7) * 2)); const i = (y * 64 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * clamp(v); d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); }

// a white line along the edge of the road
function line(W, pts, w = 0.17) { const P = [], I = [], N = []; pts.forEach(([x, z, t], i) => { const c = Math.cos(t) * w / 2, q = Math.sin(t) * w / 2; P.push(x - c, 0, z + q, x + c, 0, z - q); N.push(0, 1, 0, 0, 1, 0); if (i) { const a = i * 2; I.push(a - 2, a, a - 1, a - 1, a, a + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = once('roadline', () => new THREE.MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), o = mesh(g, m, 0, 0, 0, false); o.name = 'white line'; W.add(o, 0, 0, { y: 0.02 }); }

// the wall: slabs poured side by side, leaning back, a joint between two of them, holes for the water with dark streaks below, moss on top
function concrete(W, L, b0, b1, s, u0) {
  const P = [], C = [], I = [], c = new THREE.Color(), GREY = new THREE.Color(0x7d848c), PALE = new THREE.Color(0x9aa0a2), WET = new THREE.Color(0x3f4850), MOSS = new THREE.Color(0x4c6246), st = 0.055, n = Math.ceil((b1 - b0) / st), row = 18, SLAB = 3.4;
  for (let i = 0; i <= n; i++) { const b = b0 + i * st, m = b * 5.82, k = Math.floor(m / SLAB), f = m / SLAB - k, top = 7.4 + 1.1 * wave(m, 0, 0.05, 3), joint = 1 - smooth(Math.min(f, 1 - f) / 0.045), shade = 0.86 + 0.24 * wave(k * 7.3, 2, 1, 4);
    for (let j = 0; j <= row; j++) { const t = j / row, y = -0.3 + t * (top + 0.3), rib = 0.05 * Math.max(0, Math.sin(f * PI * 14)), cap = t > 0.95 ? 0.22 : 0, q = L.bank(b, s * (u0 + 0.32 * y - rib - cap + 0.14 * joint)); P.push(q.x, y, q.z);
      const hole = Math.min(Math.abs(f - 0.3), Math.abs(f - 0.72)), drip = smooth((0.045 - hole) / 0.04) * smooth((0.66 - t) / 0.03), run = smooth((wave(m, 0, 2.3, 5) - 0.52) * 6) * smooth((t - 0.25) / 0.6);
      c.copy(GREY).lerp(PALE, 0.5 * wave(m, y * 2, 0.35, 1)).multiplyScalar(shade); c.lerp(WET, clamp(0.75 * drip + 0.6 * run + 0.35 * smooth((0.14 - t) / 0.14))).lerp(MOSS, clamp(0.85 * smooth((t - 0.88 + 0.12 * wave(m, 1, 0.8, 2)) / 0.08))).multiplyScalar(1 - 0.6 * joint); C.push(c.r, c.g, c.b); }
    if (i) for (let j = 0; j < row; j++) { const a = (i - 1) * (row + 1) + j, d = i * (row + 1) + j; if (s < 0) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), { dust: 0x6a7276, dustK: 0.12, crack: 0x23282e, size: 9, bump: 0.35, low: 0.8 }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'the concrete wall'; W.add(o);
  const l = [], r = rng(29); for (let b = b0; b < b1; b += 0.3) { if (wave(b * 6, 2, 0.4, 3) < 0.42) continue; const q = L.bank(b, s * (u0 + 3.2 + 1.0 * r())), k = 0.6 + 0.7 * r(); if (seesPast(q.x, q.z, 1.6 * k)) l.push([q.x, 7.0 + 0.6 * r(), q.z, r() * TAU, k]); } W.many(makeBush({ seed: 3 }), l, { shadow: false });
}
