// The second place: a garden in the morning. The taps open flowers, shake a bush; a swing moves
// in the wind of the line as it runs past; and once the line jumps, over a brook. The land is level where the line runs and
// rises into hills away from it, so the garden has an edge without a wall.
import * as THREE from 'three';
import { rng, tween, clamp, smooth, tileTex, mat, mesh } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeBoulder, makeRubble } from 'models/rocks.js';
import { makeSwing, makeBench, makePicnic } from 'models/play.js';
import { makePicketFence } from 'models/shrine.js';
import { P, posAt, beatNear, distToPath } from '../engine/path.js';

const PI = Math.PI, HOP = posAt(49.9);
// the brook crosses under the jump: its middle line, and how far a spot is from it
const bed = (x) => HOP.z + 0.9 * Math.sin((x - HOP.x) * 0.16) + Math.sign(x - HOP.x) * 0.0009 * Math.abs(x - HOP.x) ** 2.2;
const wet = (x, z) => Math.abs(z - bed(x));
export const land = (x, z) => { const d = distToPath(x, z, 30, 76), far = clamp((d - 11) / 34), wave = 0.5 + 0.5 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09); return far * far * (3.2 + 6.5 * wave) - 0.95 * (1 - smooth((wet(x, z) - 0.9) / 1.5)) * (1 - 0.6 * far); };

export function* garden(W) {
  const r = rng(23), x0 = 105, z0 = 78, w = 230, d = 230, put = (o, x, z, q = {}) => W.add(o, x, z, { y: land(x, z), ...q });
  // ---- the ground: one sheet, bent to the land, in soft patches of three greens
  const n = 104, G = new THREE.PlaneGeometry(w, d, n, n).rotateX(-PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = G.attributes.position, C = new Float32Array(p.count * 3), a = new THREE.Color(0x5f9448), b = new THREE.Color(0x7dab50), e = new THREE.Color(0xb8a878), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, land(x, z) - 0.02); c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.23 + Math.sin(z * 0.17) * 2)).lerp(e, 0.85 * (1 - smooth((wet(x, z) - 0.8) / 1.5))); c.toArray(C, i * 3); }
  G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.computeVertexNormals(); const gm = mat(0xffffff, { vc: 1, r: 1, unique: true }); gm.defines = { ...gm.defines, LOOK_GROUND: '' }; const ground = mesh(G, gm, 0, 0, 0, false); ground.name = 'ground'; W.add(ground); yield;
  // the brook: a ribbon of water with light running down it
  const wv = tileTex(256, 256, (g) => { g.fillStyle = '#79bccb'; g.fillRect(0, 0, 256, 256); const q = rng(3); for (let i = 0; i < 60; i++) { const y = q() * 256, L = 30 + q() * 90, x = q() * 256; g.strokeStyle = q() < 0.5 ? 'rgba(236,252,255,.42)' : 'rgba(58,132,158,.26)'; g.lineWidth = 1 + q() * 2.4; for (const X of [x, x - 256]) { g.beginPath(); g.moveTo(X, y); g.quadraticCurveTo(X + L / 2, y + (q() - 0.5) * 9, X + L, y); g.stroke(); } } });
  const N = 120, V = [], U = [], I = []; for (let i = 0; i <= N; i++) { const x = HOP.x - 70 + i * 140 / N; for (const s of [-1, 1]) { V.push(x, -0.42, bed(x) + s * 2.3); U.push(x / 7, s * 0.33); } if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); wg.setIndex(I); wg.computeVertexNormals(); const wm = mat(0xffffff, { map: wv, r: 0.12, unique: true }); wm.defines = { ...wm.defines, LOOK_GROUND: '' }; const water = mesh(wg, wm, 0, 0, 0, false); water.name = 'brook'; W.add(water); W.each((b, dt, t) => { wv.offset.x = -(t * 0.11) % 1; }); yield;
  for (let i = 0; i < 26; i++) { const x = HOP.x + (r() - 0.5) * 62, s = r() < 0.5 ? -1 : 1, z = bed(x) + s * (1.7 + r() * 0.9), k = r(); if (W.gap(x, z) < 1.1) continue; if (k < 0.55) { const o = makeBoulder({ size: 0.35 + r() * 0.55, lies: 'moss', seed: 1 + i % 5 }); put(o, x, z, { solid: true }); } else put(M.makeReeds({ seed: 1 + (i % 4), iris: k > 0.8 }), x, z); }
  for (const [x, k] of [[-9, 1], [7.5, 2], [15, 3], [-19, 4]]) W.add(M.makeLotus({ seed: k, scale: 0.8 }), HOP.x + x, bed(HOP.x + x), { y: -0.4 }); yield;

  // ---- the lawn: a few patches of real blades, set out again and again; thick by the way, thin farther out, none in the hills
  const S = 3.5, KIND = [[1, 36], [2, 36], [3, 36], [4, 14]], at = KIND.map(() => []);
  for (let x = x0 + 8; x < x0 + w; x += S) for (let z = z0 + 8; z < z0 + d; z += S) { const q = distToPath(x, z, 30, 76); if (q < 28 && wet(x, z) > 3.4 && beatNear(x, z) < 75) at[q < 13 ? Math.floor(r() * 3) : 3].push([x, z]); }
  KIND.forEach(([seed, thick], i) => {
    const src = M.makeLawn({ seed, width: 2.5, depth: 2.5, density: W.low ? thick * 0.5 : thick }).children[0], im = new THREE.InstancedMesh(src.geometry, src.material, at[i].length), m = new THREE.Matrix4(), t = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color(0.7, 0.86, 0.72), k = new THREE.Vector3(1.42, 1.25, 1.42);
    at[i].forEach(([x, z], j) => { im.setMatrixAt(j, m.compose(t.set(x, land(x, z), z), q.setFromAxisAngle(up, Math.floor(r() * 4) * PI / 2), k)); im.setColorAt(j, tint); }); im.name = 'lawn'; im.receiveShadow = true; im.computeBoundingSphere(); W.add(im);
  }); yield;

  // ---- what answers each tap: a bed of flowers just past the corner that opens, a bush that shakes, by turns
  const mark = W.side(36, 7.5, -0.8), KINDS = ['tulip', 'cosmos', 'daisy', 'bell', 'cosmos', 'spider'], corners = P.slice(1, -1).map((q, i) => [q, P[i].dir]).filter(([q]) => q.beat > 32);
  corners.forEach(([q, dir], i) => {
    const kind = KINDS[i % KINDS.length], L = [], m = 5 + (i % 3), ax = dir === 'A' ? 1 : 0; for (let j = 0; j < m; j++) { const f = 1.9 + r() * 1.7, s = (r() - 0.5) * 3.4, x = q.x + (ax ? f : s), z = q.z + (ax ? s : f); if (W.gap(x, z) < 1.15 || Math.hypot(x - mark.x, z - mark.z) < 2.5) continue; const o = M.makeFlowers({ kind: r() < 0.8 ? kind : 'daisy', seed: 1 + Math.floor(r() * 9), scale: 1.25 + r() * 0.5 }); put(o, x, z, { ry: r() * 6.3 }); L.push([o, f]); }
    const s = makeBoulder({ size: 0.7 + r() * 0.3, lies: 'moss', seed: 1 + i % 5 }), sx = q.x + (ax ? 3.1 : (r() - 0.5)), sz = q.z + (ax ? (r() - 0.5) : 3.1); if (W.gap(sx, sz) > 1.3 && Math.hypot(sx - mark.x, sz - mark.z) > 2.5) put(s, sx, sz, { solid: true });
    W.onTap(q.beat, () => { for (const [o, f] of L) tween(0.01, () => o.userData.react('tap', 1), (f - 1.9) * 0.09); });
  }); yield;

  // ---- the sets (b, ahead, to the right): trees with a bush and flowers at their feet, a bank of azalea, the swing
  const fl = (k, s, open = true) => M.makeFlowers({ kind: k, seed: s, open, scale: 1.4 }), y = land;
  const tree = (i) => [[M.makeTree({ seed: i, scale: 1.05 }), 0, 0, 0, [1.2, 1.2]], [M.makeBush({ seed: i }), 3.4, 1.4], [fl('daisy', i), 1.6, 2.2, 0, false], [fl('cosmos', i + 1), 2.5, 3.2, 0, false], [fl('daisy', i + 2), -1.6, 1.8, 0, false]];
  const bank = (i) => [[M.makeAzalea({ seed: i }), 0, 0], [M.makeAzalea({ seed: i + 1, scale: 0.75 }), 3.2, 0.9], [M.makeGrassTuft({ seed: i }), 1.8, 2.6, 0, false], [fl('bell', i), -1.9, 1.9, 0, false], [fl('bell', i + 3), -2.6, 1.2, 0, false]];
  const beds = (i) => [[M.makeGardenTree({ seed: i }), 0, 0, 0, [1, 1]], [fl('tulip', i), 1.6, 1.4, 0, false], [fl('tulip', i + 1), 2.4, 0.6, 0, false], [fl('tulip', i + 2), 0.8, 2.3, 0, false], [makeRubble({ seed: i, count: 5, width: 1.6, lies: 'moss' }), -1.9, 1.1]];
  const rest = (i) => [[M.makeTree({ seed: i, scale: 1.1 }), 0, -1.4, 0, [1.2, 1.2]], [makeBench({ seed: i }), 0.4, 1.6], [M.makePlanter({ seed: i }), 3.1, 1.5], [fl('daisy', i), -2.4, 1.9, 0, false], [fl('daisy', i + 1), -3, 1.1, 0, false]];
  const lunch = (i) => [[makePicnic({ seed: i, scale: 2.2 }), 0, 0], [M.makeGardenTree({ seed: i }), -3.4, -1.8, 0, [1, 1]], [fl('cosmos', i), 2.6, 1.2, 0, false], [fl('cosmos', i + 1), 3.1, 0.2, 0, false]];
  const edge = (i) => [[makePicketFence({ length: 6 }), 0, 0], [fl('spider', i), -1.8, 0.9, 0, false], [fl('tulip', i), 0.2, 0.9, 0, false], [fl('tulip', i + 1), 1, 0.8, 0, false], [M.makeBush({ seed: i, scale: 0.9 }), 2.2, -1.9]];
  const pink = (i) => [[M.makeCherry({ seed: i }), 0, 0, 0, [1.2, 1.2]], [M.makeAzalea({ seed: i, scale: 0.7 }), 3, 1.6], [fl('bell', i), 1.2, 2.4, 0, false], [fl('daisy', i), -1.8, 1.6, 0, false]];
  const SETS = [[edge, 30.8, 3, -7], [bank, 31, 3, 7], [beds, 32, 4, -9], [rest, 34.4, 5, 8], [bank, 35.4, 3, -6], [tree, 37, 6, -11], [tree, 37.4, 4, 11], [beds, 38.6, 5, 8], [bank, 40, 3, -6], [rest, 41.6, 6, -9], [pink, 42.4, 4, 12], [bank, 45, 3, -6], [tree, 46, 5, 12], [beds, 47.2, 4, -7], [tree, 51.4, 6, -12], [bank, 52.4, 3, 7], [lunch, 53.6, 5, -7], [pink, 55.4, 6, 10], [bank, 57, 2, -6], [rest, 58.6, 5, 8], [tree, 59.6, 6, -11], [bank, 61, 4, 7], [beds, 62.4, 4, -7], [pink, 64, 7, 8], [pink, 66, 7, -9], [beds, 67.4, 5, 7], [tree, 69.6, 6, -11], [tree, 72, 5, 9]];
  const sw = makeSwing({ seed: 2, scale: 1.15 }); W.group([[sw, 0, 0]], 43.6, 4, 6.5, { ry: -PI / 4, room: 0.9, y }); W.at(beatNear(sw.position.x, sw.position.z), () => sw.userData.react('tap', 1));
  let i = 0; for (const [make, b, f, s] of SETS) { W.group(make(++i), b, f, s, { ry: r() * 6.3, room: 1, y }); if (i % 3 === 0) yield; }
  // the wood on the hills, and drifts of small flowers: a few of one kind together, then nothing for a while. Nobody
  // touches these, so each kind is one thing set out many times
  const wood = [1, 2, 3, 4, 5].map(k => [k % 3 ? M.makeTree({ seed: k }) : M.makeBush({ seed: k, scale: 1.4 }), []]), small = ['daisy', 'cosmos', 'daisy', 'bell'].flatMap((kind, k) => [1, 2].map(q => [M.makeFlowers({ kind, seed: k * 2 + q, open: true }), []])), tuft = [M.makeGrassTuft({ seed: 1 }), []];
  for (let k = 0; k < 90; k++) { const b = 30 + r() * 46, s = r() < 0.5 ? -1 : 1, q = W.side(b, r() * 10, s * (17 + r() * 24)), h = land(q.x, q.z); if (wet(q.x, q.z) > 4 && W.gap(q.x, q.z) > 13 && W.clear(q.x, q.z, { hw: 3.5, H: 9, y: h })) wood[k % 5][1].push([q.x, h, q.z, r() * 6.3, 1 + r() * 0.5]); }
  for (let k = 0; k < 48; k++) { const b = 31 + r() * 40, s = r() < 0.5 ? -1 : 1, c = W.side(b, r() * 6, s * (3 + r() * 12)), n = 2 + Math.floor(r() * 5);
    for (let j = 0; j < n; j++) { const x = c.x + (r() - 0.5) * 4.5, z = c.z + (r() - 0.5) * 3; if (W.gap(x, z) > 1.3 && wet(x, z) > 2.2) (j < n - 1 ? small[(k % 4) * 2 + j % 2] : tuft)[1].push([x, land(x, z), z, r() * 6.3, 0.8 + r() * 0.6]); } }
  yield; for (const [o, at] of wood) W.many(o, at, { shadow: false }); for (const [o, at] of [...small, tuft]) W.many(o, at);
}
