// The ground round old houses in the country, as people keep it: stones to the door, pots beside it, crates and a bicycle by the wall, and
// between the houses kitchen gardens, rice hung up to dry, a small truck, a persimmon tree, a shed. The models: models/farmyard.js.
// Everything has its own random numbers, so that nothing that was there before moves; ask for it last, when all else stands.
//
//   yield* doors(W, homes, { room: 3.5, seed })             before each house: homes [{ x, z, y, ry, o }], o: the house (homestead), ry: how it is turned
//   yield* lots(W, [{ x, z, ry }, ...], { room: 3.5, H, seed, day, flat, what })     on every spot what finds room there; ry: its +z looks to the way
//       room   metres that stay free beside the way       H(x, z)  the ground       flat  how uneven it may be under one thing (0.35 m)
//       day    washing hangs outside                       what     which sets, in turn (SETS)      keep   places like those they give back, on which nothing is to stand
//       not    (x, z) => true where nothing may lie or stand      most  how often each set may come, { garden: 2, ... }
//       sight  metres from which on they are drawn, for a night in which nobody would see them further off (small things always go at 72 m)
//     both give back the places they took, [{ x, z, c, s, hw, hd }, ...]: mown(meshes, places) takes the grass away there, taken(places, x, z, room) asks
//   stairs(W, homes, foot, { room })      a stair of stone up the wall before each house; gives back the places too
//   panes(W, homes, { reach, k })      -> [(seconds) => ...]     for each house the light that falls out of its windows onto the ground before it; dark until it is called (on: lit from the start)
import * as THREE from 'three';
import { Kit, craft, once, PAINT } from 'models/core.js';
import { bed, rack, paddy, truck, persimmon, fence, steps, tank, crates, tub, washing, stand, stair } from 'models/farmyard.js';
import { pots } from 'models/lanehouse.js';
import { potted } from 'models/broad.js';
import { homestead } from './homes.js';
import { bicycle } from './kerbside.js';
import { rng, PI } from './land.js';

const { cos, sin, abs, max, min, hypot, floor } = Math, BOX = new THREE.Box3(), V = new THREE.Vector3();
// how large a thing is, standing as it was made
const size = (o) => o.userData.lies ?? (o.userData.lies = (o.updateMatrixWorld(true), BOX.setFromObject(o, true), { hw: max(-BOX.min.x, BOX.max.x), hd: max(-BOX.min.z, BOX.max.z), H: BOX.max.y, low: max(0, BOX.min.y) }));
const copy = (o) => { const q = o.clone(); q.userData = { ...o.userData }; return q; };
export const taken = (L, x, z, m = 0) => { for (let i = 0; i < L.length; i++) { const t = L[i], a = x - t.x, b = z - t.z; if (abs(t.c * a - t.s * b) < t.hw + m && abs(t.s * a + t.c * b) < t.hd + m) return true; } return false; };
// the same for a list that is asked thousands of times and does not change meanwhile: (x, z) => is something there? It knows what stands in each four metres of the ground
const among = (L, m) => { const G = new Map(), C = 4, key = (i, j) => i * 65536 + j; for (const t of L) { const r = hypot(t.hw + m, t.hd + m); for (let i = floor((t.x - r) / C); i <= floor((t.x + r) / C); i++) for (let j = floor((t.z - r) / C); j <= floor((t.z + r) / C); j++) { const k = key(i, j), l = G.get(k); l ? l.push(t) : G.set(k, [t]); } } return (x, z) => { const l = G.get(key(floor(x / C), floor(z / C))); return l !== undefined && taken(l, x, z, m); }; };
// grass that was sown before a yard was laid out there
export function mown(meshes, L, m = 0.25) { const there = among(L, m), M = new THREE.Matrix4(), none = new THREE.Matrix4(); for (const o of meshes) { if (!o.isInstancedMesh) continue; let any = false; o.updateMatrixWorld(true); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (!there(V.x, V.z)) continue; const e = M.elements; o.setMatrixAt(i, none.makeScale(0, 0, 0).setPosition(e[12], e[13] - 40, e[14])); any = true; } if (any) o.instanceMatrix.needsUpdate = true; } }

// ---------------------------------------------------------------- before the door
// flowers in pots in a row, their wall behind them at z 0
const potRow = (i) => once('yard pots' + i, () => { const k = new Kit(i + 3), r = rng(i * 77 + 5), green = [], g = new THREE.Group(); pots(k, -1.5, 1.4, { r, green }); const o = craft(k.geo(0.2, 0.5)), p = potted(green, { seed: 3 + i }); o.name = 'pots'; g.add(o, p); g.rotation.y = PI; const q = new THREE.Group(); q.add(g); q.name = 'pots'; return q; });
export function* doors(W, homes, { room = 3.5, seed = 3, not = () => false } = {}) {
  const r = rng(seed * 131 + 7), stones = [[], [], []], out = []; let i = 0;
  for (const h of homes) { const n = i++, [w, , d] = h.o.userData.size, door = h.o.userData.door, a = r(), b = r(), e = r(); if (!door) continue; const c = cos(h.ry), s = sin(h.ry), at = (x, z) => [h.x + c * x + s * z, h.z - s * x + c * z], y = h.y ?? 0, wall = door[1] - 1.3;
    // the stones: from the step before the door out to the road
    let last = 0; for (let z = door[1] + 0.35, j = 0; j < 9; j++, z += 1.02) { const [X, Z] = at(door[0] + (j % 2 ? 0.17 : -0.17) + (r() - 0.5) * 0.12, z); if (W.gap(X, Z) < room - 0.75 || not(X, Z)) break; stones[(n + j) % 3].push([X, y + 0.01, Z, r() * 6, 0.92 + 0.2 * r()]); last = z; }
    if (last) { const [X, Z] = at(door[0], (door[1] + last) / 2); out.push({ x: X, z: Z, c, s, hw: 0.5, hd: (last - door[1]) / 2 + 0.6 }); }
    // on both sides of the door, close to the wall: pots here, there a bicycle, crates or the tank for the stoves
    const put = (o, x, z, ry, far) => { const [X, Z] = at(x, z), q = size(o), t = { x: X, z: Z, ry: h.ry + ry, c: cos(h.ry + ry), s: sin(h.ry + ry), ...q }; for (const u of [-1, 1]) for (const v of [-1, 1]) { const px = X + t.c * u * q.hw + t.s * v * q.hd, pz = Z - t.s * u * q.hw + t.c * v * q.hd; if (W.gap(px, pz) < far || not(px, pz)) return false; if ((W.taken || []).some(k => k.o !== h.o && k.H > 0.15 && abs(k.c * (px - k.x) - k.s * (pz - k.z)) < k.hw + 0.2 && abs(k.s * (px - k.x) + k.c * (pz - k.z)) < k.hd + 0.2)) return false; } const c0 = copy(o); c0.userData.reach = 72; W.add(c0, X, Z, { ry: t.ry, y, solid: true }); out.push(t); return true; };
    // (a low house has its veranda beside the door: the pots stand before its far half. A long one has a lattice that stands out of the wall, and firewood stacked on the other side: what is there stands before them. Nobody grows flowers at a storehouse, and its thick doors stand open where crates would lie)
    const kind = h.o.userData.kind, side = door[0] > 0 ? -1 : 1, store = kind === 'store', deck = kind === 'low', wood = kind === 'long' ? 0.62 : 0; if (!store) put(potRow(n % 3), door[0] + side * (deck ? 6.7 : 3.1), wall + (deck ? 1.5 : kind === 'long' ? 0.32 : 0.1), 0, room - 1);
    if (a < 0.45) put(bicycle([0x3f7f9a, 0xc04438, 0xd8d5cb][n % 3]), door[0] - side * (store ? 3.7 : 3.1), wall + 0.6 + wood, PI / 2 + 0.06, room - 0.6); else if (b < 0.7 && !store) put(crates(n % 3), door[0] - side * 2.9, wall + 0.05 + wood, 0, room - 0.8);
    if (n % 4 === 3) yield; }
  stones.forEach((l, j) => { if (l.length) W.many(steps(j), l, { shadow: false }); }); return out;
}

// ---------------------------------------------------------------- between the houses
// what goes together: [thing, x, z, turn], +z toward the way
const line = (n, z, open = -1) => Array.from({ length: n }, (_, i) => i === open ? null : [fence(1 + i % 2), (i - (n - 1) / 2) * 2.4, z, 0]).filter(Boolean);
export const SETS = {
  garden: () => [[bed('cabbage', 1), -2.65, 0, 0], [bed('beans', 1), 2.65, 0, 0], ...line(4, 3.95, 2)],
  beds: () => [[bed('radish', 2), 0, 0, PI / 2], ...line(3, 2.95)],
  rice: () => [[rack(3, 1), 0, 0, 0]],
  rice2: () => [[rack(2, 2), 0, 0.9, 0], [rack(2, 3), 0.5, -1.5, 0]],
  field: () => [[paddy(), 0, 0, 0], [rack(3, 1), 0.4, -1.3, 0.05]], field2: () => [[paddy(9.6, 7.4, 2), 0, 0, 0], [rack(2, 2), -1.2, 0.8, 0.1]],
  truck: () => [[truck(), 0, 0, PI / 2 + 0.06]],
  parked: () => [[truck(0xb9c4c8, 0), 0, 0, 0.12]],
  tree: () => [[persimmon(1), 0, 0, 0], [crates(0), 1.9, 1.3, 0.4]],
  tree2: () => [[persimmon(2), 0, 0, 1]],
  shed: () => [[homestead({ kind: 'shed', seed: 1 }), 0, 0, 0], [crates(1), 4.05, -0.4, 0], [tank(), -2.9, -1.4, 0]],
  bed: () => [[bed('leek', 2), 0, 0, 0]],
  washing: () => [[washing(0), 0, 0, 0]], washing2: () => [[washing(1), 0, 0, 0]],
  tub: () => [[tub(), 0, 0, 0]],
  stand: () => [[stand(0), 0, 0, 0]] };
const ORDER = ['garden', 'field', 'truck', 'tree', 'beds', 'rice', 'shed', 'bed', 'tree2', 'field2', 'parked', 'rice2'], MOST = { truck: 1, parked: 1, shed: 1, stand: 1, rice: 1, rice2: 1, tree: 2, tree2: 2, washing: 1, washing2: 1, tub: 1 };
export function* lots(W, spots, { room = 3.5, H = () => 0, seed = 5, day = false, flat = 0.35, reach = 3.2, keep = [], not = () => false, most = MOST, sight = 0, what = day ? ['garden', 'washing', 'field', 'truck', 'tree', 'beds', 'rice', 'washing2', 'shed', 'tree2', 'bed', 'field2', 'parked'] : ORDER, tries = 6, name = '' } = {}) {
  const T = W.taken || (W.taken = []), out = [], used = {}, left = [...what], kept = among(keep, 0.25);
  // (round a spot, the nearest place first: the first that will do is the one)
  const round = []; for (let i = -reach; i <= reach; i += 0.55) for (let j = -reach; j <= reach; j += 0.55) { const d = i * i + j * j; if (d <= reach * reach) round.push([i, j, d]); } round.sort((a, b) => a[2] - b[2]);
  for (const p of spots) { let done = null; const ry = p.ry, c = cos(ry), s = sin(ry);
    // (what has waited longest comes first; what doesn't fit here waits for the next spot)
    for (let t = 0; t < min(tries, left.length) && !done; t++) { const key = left[t], L = SETS[key]().map(([o, x, z, a = 0]) => ({ o, dx: c * x + s * z, dz: -s * x + c * z, ry: ry + a, ...size(o) })); let best = null;
      const level = (q, x, z) => { const a = cos(q.ry), b = sin(q.ry), h = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => H(x + a * u * q.hw + b * v * q.hd, z - b * u * q.hw + a * v * q.hd)); q.y = min(...h) * 0.5 + h[0] * 0.5; return max(...h) - min(...h) < flat; };
      const meets = (q, x, z) => { const a = cos(q.ry), b = sin(q.ry), u = max(2, Math.ceil(q.hw)), v = max(2, Math.ceil(q.hd)); for (let i = -u; i <= u; i++) for (let j = -v; j <= v; j++) { const X = x + a * i / u * q.hw + b * j / v * q.hd, Z = z - b * i / u * q.hw + a * j / v * q.hd; if (kept(X, Z) || taken(out, X, Z, 0.25) || not(X, Z)) return true; } return false; };
      for (const [i, j] of round) { const X = p.x + i, Z = p.z + j; if (L.every(q => level(q, X + q.dx, Z + q.dz) && !meets(q, X + q.dx, Z + q.dz) && W.fits(q, X + q.dx, Z + q.dz, room, T))) { best = [X, Z]; break; } }
      if (!best) continue; done = key; left.splice(t, 1); used[key] = (used[key] || 0) + 1; if (used[key] < (most[key] ?? 4)) left.push(key);
      for (const q of L) { const x = best[0] + q.dx, z = best[1] + q.dz; level(q, x, z); const o = copy(q.o); if (sight || q.H < 1.3 && q.hw < 1.6) o.userData.reach = sight || 72; W.add(o, x, z, { ry: q.ry, y: q.y - 0.02, solid: true }); const t = { x, z, c: cos(q.ry), s: sin(q.ry), hw: q.hw, hd: q.hd, H: q.H, low: q.low, place: W.cur, o }; T.push(t); out.push(/tree/.test(o.name) ? { ...t, hw: 0.7, hd: 0.7 } : t); } }
    yield; }
  if (globalThis.__yards) console.log('@yards', name, JSON.stringify(used), spots.length); return out;
}

// ---------------------------------------------------------------- up to a house that stands above a wall
// a stair of stone along the wall's foot, its upper end beside the stones that lead to the door. foot(h) -> { x, z, ry }: the middle of the stair at the foot of the wall for house h, ry as for lots(), or null
export function stairs(W, homes, foot, { room = 2.2 } = {}) { const T = W.taken || (W.taken = []), out = []; homes.forEach((h, i) => { const p = foot(h); if (!p) return; const q = { hw: 1.95, hd: 0.8, H: 2.7, low: 0, ry: p.ry, y: 0 }, c = cos(p.ry), s = sin(p.ry), x = p.x + s * 0.4, z = p.z + c * 0.4; if (!W.fits(q, x, z, room, T)) return; W.add(copy(stair(1 + i % 2)), p.x, p.z, { ry: p.ry, solid: true }); const t = { x, z, c, s, hw: 1.95, hd: 0.9, H: 2.7, low: 0, place: W.cur }; T.push(t); out.push(t); }); return out; }

// ---------------------------------------------------------------- light out of the windows
export const panes = (W, homes, { reach = 3.3, k = 0.9, colour = 0xffac5c, on = false } = {}) => homes.map(h => { const [w, , d] = h.o.userData.size, c = cos(h.ry), s = sin(h.ry), L = (w > 9 ? [-0.23, 0.23] : [0]).map(u => { const x = u * w, z = d / 2 + 0.35; return W.lamp(h.x + c * x + s * z, h.z - s * x + c * z, { colour, reach, k, on }); }); return (secs) => L.forEach(l => l.light(secs)); });
