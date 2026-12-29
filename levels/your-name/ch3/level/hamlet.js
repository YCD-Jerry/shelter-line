// The upper hamlet with its power gone: a narrow lane between old houses, their eaves over the way, every window dark. With
// every tap a house wakes: its windows light up; the paper lamps by the way burn before the line gets there; people come out and go up.
//   const C = yield* hamlet(W, b0, b1, { seed, at, steep, top })
//     steep   how many degrees the lane climbs. The way itself is always level (the line runs on y = 0), so everything that
//             stands upright leans forward instead, and the land beside it sinks away: that is how a steep street looks from in it
//     top     the beat over which the town hall stands, high above the last roofs, with light in its windows
import { THREE, country, hard, STONE, DARK, MOSS, held, mesh, glow, rng, smooth, clamp, lerp, wave, PI, tarmac, DEW, seesPast } from './vista.js';
import { Kit, box, craft, tween, ease, once, WOOD, PAINT, METAL } from 'models/core.js';
import { CHART } from 'engine/chart.js';
import { posAt, beatOf } from 'engine/path.js';
import { homestead } from 'places/homes.js';
import { corners, midline, grass } from 'places/land.js';
import { matsu, conifers } from 'places/conifers.js';
import { broad, broads } from 'models/broad.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { wires } from 'places/city.js';
import { hall } from 'places/hall.js';
import { paleSteps } from 'places/drystone.js';
import { footing } from 'places/rubble.js';
import { paintedTree } from 'places/woods.js';
import { makeUtilityPole } from 'models/street.js';
import { doors, lots, mown, panes } from 'places/dooryard.js';

const WARM = 0xffa452, AX = new THREE.Vector3(), Q = new THREE.Quaternion();
// a paper lamp on a post, as they stand beside a door: its paper has a material of its own
const andon = (seed) => { const k = new Kit(seed + 9); k.add(box(0.5, 0.16, 0.5, 0.03), 0x7d8086, PAINT, 0, 0.08, 0); k.add(box(0.14, 1.5, 0.14, 0.02), 0x4a3a30, WOOD, 0, 0.85, 0); for (const y of [1.55, 2.33]) k.add(box(0.56, 0.07, 0.56, 0.015), 0x3c302a, WOOD, 0, y, 0); for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) k.add(box(0.05, 0.75, 0.05, 0.01), 0x3c302a, WOOD, x, 1.94, z); k.add(new THREE.ConeGeometry(0.52, 0.26, 4).rotateY(PI / 4), 0x343a44, PAINT, 0, 2.5, 0); const o = craft(k.geo(0.15)); o.name = 'paper lamp';
  const p = mesh(once('andon paper', () => new THREE.BoxGeometry(0.44, 0.72, 0.44)), new THREE.MeshBasicMaterial({ color: 0x3a4458 }), 0, 1.94, 0, false); o.add(p); return [o, p]; };

// the hill under the town hall: three walls of old stone one above the other, bushes along them, and a long stair up the middle
function terraces(W, m, y) {
  const ry = Math.atan2(-m.dx, -m.dz), c = Math.cos(ry), s = Math.sin(ry), at = (x, z) => [m.x + c * x + s * z, m.z - s * x + c * z], n = 4, h = y / n, walls = [[], []], green = [], r = rng(31), k = new Kit(3);
  for (let i = 0; i < n; i++) { const z = 7 + (n - 1 - i) * 5.6; for (const e of [-1, 1]) { const [X, Z] = at(e * 21.4, z); walls[(i + (e > 0)) % 2].push([X, (i + 1) * h + 0.3, Z, ry, 1]); } k.add(box(82, h + (i ? 0 : 14), 40, 0.1), 0x3c4a40, PAINT, 0, i * h + h / 2 - 0.12 - (i ? 0 : 7), z - 20.4); for (let x = -38; x < 38; x += 1.3 + 1.6 * r()) if (Math.abs(x) > 5) { const [X, Z] = at(x, z - 1.8 - 1.2 * r()); green.push([X, (i + 1) * h - 0.3, Z, r() * 6, 0.8 + 0.6 * r()]); } }
  const o = craft(k.geo(0)); o.name = 'the hill of the town hall'; W.add(o, m.x, m.z, { ry }); walls.forEach((l, i) => { const w = footing({ w: 37, d: 1.1, h: h + 0.7, size: 1.9, seed: 5 + i, night: true }); w.name = 'stone wall'; W.many(w, l, { shadow: false }); }); W.many(paintedTree('broad', 3, 2.6), green, { shadow: false });
  const st = Math.round(y / 0.42), q = paleSteps({ n: st, w: 6, rise: y / st, tread: 22.4 / st, moss: 0.2, seed: 4 }), [X, Z] = at(0, 29.4); q.name = 'steps of the town hall'; W.add(q, X, Z, { ry });
}

// old pines by the water, each leaning its own way
const pines = (W, l) => [0, 1].flatMap(i => conifers(W, matsu({ seed: 6 + i, height: 8.6, kind: 'black', lean: 0.7, wide: 4.6, bole: 0.36 }), l.filter((_, j) => j % 2 === i).map(([x, y, z, , s], j) => [x, y, z, 2.1 * j + 1.3 * i, s]), { hard: false }).map(m => { m.castShadow = false; return m; }));

// do two houses stand in each other, seen from above: { x, z, c, s: how it is turned, hw, hd: half as wide, half as deep }
const into = (a, b, room = 0.4) => { const X = b.x - a.x, Z = b.z - a.z, half = (o, x, z) => o.hw * Math.abs(o.c * x - o.s * z) + o.hd * Math.abs(o.s * x + o.c * z); return [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]].every(([x, z]) => Math.abs(X * x + Z * z) < half(a, x, z) + half(b, x, z) + room); };

// the percent signs beside this stretch of the way: b, when the line comes by there; at(f, r), the ground so many metres ahead and to the right of the word's middle.
// What lies between seven metres before it and three behind it is kept clear, or one can't read it from the lens
export const signsBy = (b0, b1) => CHART.signs.flatMap(({ percent, at: q = beatOf(percent), forward, right }) => {
  const a = posAt(q), s = Math.SQRT1_2, at = (f, r) => ({ x: a.x + s * (forward + f - right - r), z: a.z + s * (forward + f + right + r) }), on = a.x + a.z + 2 * s * forward;
  let b = b0; while (b < b1 && posAt(b).x + posAt(b).z < on) b += 0.1; return b === b0 || b >= b1 ? [] : [{ b, at }];
});
export function* hamlet(W, b0, b1, { seed = 6, at = null, steep = 0, top = null } = {}) {
  const M = midline(b0, b1, { w: 5 }), T = top === null ? null : M.mid(top), LAKE = -9, tan = Math.tan(steep * PI / 180), sink = (b) => tan * 5.82 * clamp(b - b0 + 2, 0, b1 - b0 + 14);
  const prof = (r, b, n, m) => r < 0 ? (-r < 8.6 ? 0 : 1.5 * smooth((-r - 8.6) / 0.8) + 0.4 * Math.max(0, Math.min(-r, 80) - 20) * (0.7 + 0.6 * n) - 0.35 * sink(b) * smooth((-r - 22) / 20)) : r < 9 ? 0 : -Math.min(6.6, 1.0 + 0.4 * sink(b)) * smooth((r - 9) / 7) - 9 * smooth((r - 30) / 14) - 5 * smooth((r - 44) / 16);
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, at: at && { side: 1, ...at, vale: { open: (x, z) => { if (M.off(x, z) < 27) return true; if (!T) return false; const u = (x - T.x) * T.dx + (z - T.z) * T.dz, v = Math.abs((x - T.x) * T.dz - (z - T.z) * T.dx); return u > -75 && u < 40 && v < 40; } } }, step: 1.7, lawn: [6.5, 16, 0, 56, 1.2], rim: [2.9, 2.9], close: 2.6, firm: true, tone: (r, b, c) => { if (Math.abs(r) < 8.6) c.lerp(STONE, 0.45); }, wood: [['cedar', -24, -40, 90, 13], ['broad', -20, -30, 30, 7], ['cedar', -34, -58, 150, 15], ['broad', 24, 40, 14, 6, 1, pines]] }), { L, H, r } = C;
  const END = b1 + 14;      // (one sees further than a place is long)
  way(W, b0 - 2.5, END, { kind: 'stone', glow: 0.16, tint: 0xa19c91 }); yield* tarmac(W, b0 - 4, END + 1, { out: 2.9, colour: 0x4e545e, dew: DEW }); yield;
  // whatever stands beside a steep street stands upright: seen from the street it leans
  const upright = (o, b) => { if (!steep) return o; const m = L.mid(b); AX.set(-m.dz, 0, m.dx).normalize(); o.quaternion.premultiply(Q.setFromAxisAngle(AX, -steep * PI / 180)); return o; };
  // the houses, as near to the way as it lets them; between two of them now and then the dark lake
  const KIND = ['long', 'low', 'store', 'long', 'iron', 'low', 'long', 'store'], HOMES = [], taken = [];
  for (const s of [-1, 1]) { let i = s > 0 ? 3 : 0; for (let b = b0 - 1 + (s > 0 ? 0.9 : 0); b < END;) { const o = homestead({ kind: KIND[i % 8], seed: seed + i * 3 % 7, plain: b > b1 + 3 }), [w, , d] = o.userData.size, step = (w + 1.2 + 2 * r()) / 5.82, mid = b + step / 2; let put = null;
      for (let a = 6.4 + d / 2; a < 21 && !put; a += 0.6) { const q = L.bank(mid, s * a), ry = q.ry - s * -PI / 2; if (W.clear(q.x, q.z, { hw: w / 2, hd: d / 2, H: o.userData.size[1], ry }) && W.gap(q.x, q.z) > d / 2 + 2.6 && !taken.some(t => into(t, { x: q.x, z: q.z, c: Math.cos(ry), s: Math.sin(ry), hw: w / 2, hd: d / 2 }))) put = [q, ry, a]; }
      if (put && (s < 0 || i % 4 !== 1)) { const [q, ry] = put, h = o; W.add(h, q.x, q.z, { ry, y: Math.max(-0.5, Math.min(0.9, H(q.x, q.z))) }); { const t = { x: q.x, z: q.z, c: Math.cos(ry), s: Math.sin(ry), hw: w / 2, hd: d / 2, H: o.userData.size[1], low: 0, place: W.cur, o: h }; taken.push(t); (W.taken || (W.taken = [])).push(t); } let pane = null; h.traverse(m => { if (m.name === 'house panes') { m.material = pane = m.material.clone(); } if (m.isMesh) C.seen.push(m); }); { // (where the land falls away under it, it stands on a base of stone)
          let low = 1e9; for (const u of [-0.42, 0.42]) for (const v of [-0.36, 0.36]) low = Math.min(low, H(q.x + Math.cos(ry) * u * w + Math.sin(ry) * v * d, q.z - Math.sin(ry) * u * w + Math.cos(ry) * v * d)); const deep = h.position.y - low; if (deep > 0.6) { const k = new Kit(70 + i), y = deep + 1; k.add(box(w * 0.86 - 0.3, y, d * 0.74 - 0.3, 0.05), 0x3a4048, PAINT, 0, -y / 2 - 0.2, -0.03 * d); const o = craft(k.geo(0)), f = footing({ w: w * 0.86, d: d * 0.74, h: y, seed: 40 + i, night: true }); o.name = 'base of the house'; h.add(o); f.position.set(0, -0.16, -0.03 * d); h.add(f); } }
        upright(h, mid); hard(W, h); HOMES.push({ q, b: mid, pane, on: held({ k: 0 }), o: h, x: q.x, z: q.z, y: h.position.y, ry, s, kind: KIND[i % 8] }); }
      b += step; i++; if (i % 3 === 0) yield; } }
  for (const h of HOMES) if (h.pane) { h.e = 1.5; h.pane.emissive = new THREE.Color(0xffb866); h.c = h.pane.color.clone(); h.show = (k) => { h.on.k = k; }; } W.each((b) => { if (b < b0 - 8 || b > b1 + 4) return; for (const h of HOMES) if (h.pane) { h.pane.emissiveIntensity = h.e * h.on.k; h.pane.color.copy(h.c).multiplyScalar(0.3 + 0.7 * h.on.k); } });
  // (the wood was there before the houses: a tree whose boughs would stand in one of them goes)
  { const m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0); for (const o of C.seen) if (o.isInstancedMesh) { let any = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const x = m.elements[12], z = m.elements[14], R = 1.2 + 2.2 * m.getMaxScaleOnAxis(); if (taken.some(t => { const u = x - t.x, v = z - t.z; return Math.abs(u * t.c - v * t.s) < t.hw + R && Math.abs(u * t.s + v * t.c) < t.hd + R; })) { none.setPosition(x, -60, z); o.setMatrixAt(i, none); any = true; } } if (any) o.instanceMatrix.needsUpdate = true; } } yield;
  // the bank behind the houses on the lake's side: autumn grass, silver grass further down, to the water's edge
  { const A = L.mid(b0 - 9), E = L.mid(b1 + 8), x0 = Math.min(A.x, E.x) - 44, z0 = Math.min(A.z, E.z) - 44; grass(W, { x0, z0, w: Math.max(A.x, E.x) + 44 - x0, d: Math.max(A.z, E.z) + 44 - z0, S: 1.9, reach: 64, season: 'autumn', seed: 8, h: H, flowers: { nokongiku: 0.10 }, tone: (x, z, c) => c.copy(DARK).lerp(MOSS, smooth((wave(x, z, 0.17, 4) - 0.35) * 3)), name: 'the bank by the lake', keep: (x, z) => {
    const q = L.loc(x, z); if (q.r < 15.6 || q.r > 42 || q.b < b0 - 9 || q.b > b1 + 7 || H(x, z) < LAKE + 0.3) return 0; const n = wave(x, z, 0.16, 5); return q.r > 21 && n > 0.46 ? 3 : n < 0.3 ? 1 : 2; } }); } yield;
  // on the other side the land steps up a little: shrubs and ferny heaps along that step
  const shrubs = []; { const q = rng(seed * 7 + 2), S = [[], []], put = shrubs; for (let i = 0; i < 700 && put.length < 90; i++) { const b = lerp(b0 - 6, b1 + 6, q()), k = 0.55 + 0.75 * q() ** 2, p = L.bank(b, -(9.1 + 0.9 * q())); if (wave(b * 5.82, 3, 0.1, 6) < 0.40 || put.some(o => Math.hypot(o[0] - p.x, o[1] - p.z) < (o[2] + k) * 0.7) || taken.some(t => { const u = p.x - t.x, v = p.z - t.z; return Math.abs(u * t.c - v * t.s) < t.hw + k && Math.abs(u * t.s + v * t.c) < t.hd + k; })) continue; const y = H(p.x, p.z);
    if (W.gap(p.x, p.z) < 3.4 + k || !W.clear(p.x, p.z, { hw: k, H: 1.2 * k, y })) continue; put.push([p.x, p.z, k]); S[put.length % 2].push([p.x, y - 0.15, p.z, q() * 6.28, k]); }
    S.forEach((l, i) => { if (l.length) broads(W, broad({ kind: 'bush', seed: 3 + i, coarse: true, limbs: false, clump: 0.36, leaf: 0.78, clouds: 7, hue: 0.16 + 0.1 * i, own: 0.18 }), l, { shadow: false, hard: false }); }); } yield;
  // poles and wires, going up with the lane
  { const run = []; for (let b = b0 + (top === null ? 3.4 : 1); b < b1 + 6; b += 6) { const q = L.bank(b, 6.2), pole = makeUtilityPole({ seed: 1 }), a = W.group([[pole, 0, 0, 0]], 0, 0, 0, { spot: q, ry: q.ry + PI / 2, room: 0.8, reach: 1.6, maybe: true }); if (a) { upright(pole, b); run.push([a.x, 8.2, a.z]); } } 
    // (no wire where it would go through a roof)
    const free = (p, q) => { for (let k = 0.02; k < 1; k += 0.04) { const x = lerp(p[0], q[0], k), z = lerp(p[2], q[2], k), y = lerp(p[1], q[1], k) - 1.2; if (taken.some(t => { const u = x - t.x, v = z - t.z; return Math.abs(u * t.c - v * t.s) < t.hw + 1.1 && Math.abs(u * t.s + v * t.c) < t.hd + 1.1 && y < t.o.position.y + t.H + 0.3; })) return false; } return true; };
    const w = []; for (let i = 1; i < run.length; i++) if (free(run[i - 1], run[i])) for (const d of [0, 0.5]) w.push([[run[i - 1][0], run[i - 1][1] - d, run[i - 1][2]], [run[i][0], run[i][1] - d, run[i][2]]]); if (w.length) W.add(wires(w)); } yield;
  if (top !== null) { const n0 = W.root.children.length, m = T, h = hall({ seed: 3, bays: 9, floors: 3, lit: 0.9, waits: 0.5, time: [8, 20] }), y = 21; h.scale.setScalar(1.4); h.userData.hangs = 'on the hill'; W.add(h, m.x, m.z, { ry: Math.atan2(-m.dx, -m.dz), y }); terraces(W, m, y); const g = glow(0xffb468, 46, 0.32); g.material.fog = false; g.name = 'light over the hall'; W.add(g, m.x, m.z, { y: y + 9 }); C.top = h;
    // where the next place comes, its windows go out, and it leaves as a whole: a house of this size cut open shows that there is nothing in it
    const all = W.root.children.slice(n0);
    W.each((b) => { const u = smooth((b - b1 + 0.5) / 0.75); h.userData.light(0.9 * (1 - u)); g.material.opacity = 0.32 * (1 - u); for (const o of all) o.visible = b < b1 + 0.4; }); } yield;
  for (const { at } of signsBy(b0, b1)) (W.taken ||= []).push({ ...at(-2, 0), c: Math.SQRT1_2, s: Math.SQRT1_2, hw: 3, hd: 5, H: 3, place: W.cur });      // (no lamp stands before the word)
  // the lamp by the corner; a tap: the windows of whoever sleeps nearest
  const air = motes(W, { colour: 0xffc890, seed: 9, size: 0.09, n: 110, op: 0.7, drift: [0.1, 0.35, 0.1] });
  corners(b0, b1).forEach((c, i) => { const p = c.ahead(3.0), [o, paper] = andon(i % 4), a = W.group([[o, 0, 0, i * 0.7]], 0, 0, 0, { spot: p, room: 0.8, reach: 2.4, maybe: true }), g = a ? glow(WARM, 3.4, 0) : null; if (g) { g.name = 'its light'; W.add(g, a.x, a.z, { y: 1.95 }); }
    const h = HOMES.filter(h => h.pane && !h.told && h.b > c.beat - 0.8 && h.b < c.beat + 5).sort((u, v) => Math.hypot(u.q.x - c.x, u.q.z - c.z) - Math.hypot(v.q.x - c.x, v.q.z - c.z))[0]; if (h) h.told = true; const off = paper.material.color.clone(), full = new THREE.Color(2.3, 1.35, 0.6);
    // (the lamp comes on slowly, before the line is there: its light lies on the road, and that never changes at a tap)
    W.each((b) => { if (b < b0 - 8 || b > b1 + 4) return; const k = smooth((b - c.beat + 3.4) / 2.6); paper.material.color.copy(off).lerp(full, k); if (g) g.material.opacity = 0.75 * k; });
    W.onTap(c.beat, () => { air.burst(p.x, 1.4, p.z, 12); if (h) tween(0.7, t => { h.show(ease.out(t)); }, 0.12); if (h?.out) h.out(0.8); }); });
  // what people keep round their houses: stones to the door, gardens, a truck, rice hung up to dry; and the light that falls out of the windows, never as far as the way
  { const near = HOMES.filter(h => h.b < b1 + 4), spots = []; panes(W, near, { reach: 3.2, k: 1.9 }).forEach((f, i) => { near[i].out = f; });
    const kept = yield* doors(W, near.map(h => ({ ...h, y: Math.max(0, h.y) })), { room: 3.5, seed }), at = (b, a) => { const q = L.bank(b, a), s = Math.sign(a); spots.push({ x: q.x, z: q.z, ry: q.ry - s * -PI / 2 }); };
    for (let b = b0 - 1.5, i = 0; b < b1 + 4.5; b += 1.05, i++) { at(b, i % 2 ? 6.4 : -6.2); at(b, i % 2 ? -13.6 : 8.2); }
    kept.push(...yield* lots(W, spots, { room: 3.5, H, seed, reach: 2.5, keep: [...kept, ...shrubs.map(([x, z, k]) => ({ x, z, c: 1, s: 0, hw: k * 0.7, hd: k * 0.7 }))], name: 'hamlet' + b0 })); mown(W.root.children.filter(o => o.isInstancedMesh && /meadow|bank by the lake/.test(o.name)), kept); }
  yield; return C;
}
