// Under the slope, where the road comes down to the water: a stone quay without a rail, old boathouses standing in the lake on
// posts, wooden piers between them with boats tied up. Nobody has light here. One looks up from low down, and the comet comes
// out from behind one eave after another. A tap: the boat beside the corner rocks, and the wet stones light up along the way.
//   const C = yield* boats(W, b0, b1, { seed, at })      gives what country() gives
import { THREE, country, edge, hard, STONE, held, mesh, rng, smooth, clamp, wave, PI, tarmac, seesPast } from './vista.js';
import { Kit, box, craft, tween, once, sheet, WOOD, PAINT, METAL } from 'models/core.js';
import { Faces, wall, slope, ridge, band, win, wallMat, roofMat, paneMat } from 'places/homes.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';

const LAKE = -1.7, dead = () => once('panes without light', () => { const m = paneMat().clone(); m.emissiveIntensity = 0; m.color.set(0x4c5c78); return m; });
// x points out over the water; real metres, drawn SIZE times as big
const SIZE = 1.75, LONG = 6.4, WIDE = 3.9;
function boathouse(seed) {
  const g = once('boathouse' + seed, () => {
    const F = new Faces(), R = new Faces(), G = new Faces(), X = LONG / 2, Z = WIDE / 2, wood = [0xc0a68c, 0xa8988a, 0xccb092][seed % 3], dark = 0x6c5c50, tin = seed % 3 === 1, col = tin ? [0x7f9aa0, 0x9c6a52][seed & 1] : [0x8a94a2, 0x98a3b2][seed & 1], two = seed % 5 !== 1 && seed % 5 !== 3, up = two ? 4.35 + 0.2 * (seed % 2) : 2.7, over = 0.75, top = up + (Z + over) * 0.52;
    for (const s of [1, -1]) { const q = s > 0 ? [-X, Z, X, Z] : [X, -Z, -X, -Z]; wall(F, ...q, -0.1, up + 0.2, 'laps', wood, { hi: 0.6 }); for (let i = 0; i <= 3; i++) F.box(-X + i * LONG / 3, -0.1, s * (Z + 0.03), 0.14, up + 0.2, 0.1, dark); }
    const p = band('laps', WIDE), end = (x, s) => { const a = s > 0 ? [Z, -Z] : [-Z, Z]; wall(F, x, a[0], x, a[1], -0.1, up + 0.3, 'laps', wood, { hi: 0.8 }); F.tri([x, up + 0.3, a[0]], [x, up + 0.3, a[1]], [x, top - 0.12, 0], wood, [[p[0], p[1]], [p[2], p[1]], [(p[0] + p[2]) / 2, p[3]]]); };
    end(-X, -1); end(X, 1);
    // toward the road a sliding door on its iron rail, toward the water the dark mouth the boats go in by
    { const w = 1.7, z = 0.35 * (seed % 2 ? 1 : -1); F.box(-X - 0.05, 0, z, 0.08, 2.05, w, [0x5f7078, 0x6a5444, 0x7a6e62][seed % 3]); for (const d of [-0.5, 0, 0.5]) F.box(-X - 0.1, 0, z + d * w, 0.06, 2.05, 0.09, dark); F.box(-X - 0.1, 2.08, z, 0.1, 0.1, w * 1.7, 0x3a3c40); }
    // above it the room of those who lived with their boats: a window under the gable, a pent roof over the door
    if (two) { win(G, F, 'x', -X, 0, 3.05, 1.7, 0.95, dark, seed % 4); F.box(-X - 0.42, 2.42, 0, 0.9, 0.07, WIDE + 0.3, 0x54606c, { under: true }); for (const s of [1, -1]) win(G, F, 'z', s * Z, 0.4, 3.0, 1.5, 0.9, dark, 1 + seed % 3); }
    F.box(X + 0.02, -0.1, 0, 0.05, 2.1, WIDE * 0.72, 0x0a0d12); F.box(X + 0.08, 2.0, 0, 0.16, 0.16, WIDE * 0.8, dark);
    for (const s of [1, -1]) slope(R, F, { x0: -X - over * 0.8, x1: X + over, ridge: [top, 0], eave: [up, s * (Z + over)], kind: tin ? 'iron' : 'tile', col, sag: tin ? 0.02 : 0.08 });
    ridge(R, -X - over * 0.8, X + over, top - 0.04, 0, col, { h: tin ? 0.1 : 0.22, face: false });
    // the posts it stands on, and the beams along them
    for (let i = 0; i <= 3; i++) for (const s of [1, -1]) F.box(-X + 0.1 + i * (LONG - 0.2) / 3, -3.4, s * (Z - 0.1), 0.2, 3.35, 0.2, dark, { lo: 0.5 }); for (const s of [1, -1]) F.box(0, -0.3, s * (Z - 0.1), LONG + 0.3, 0.2, 0.22, dark);
    return { tin, g: [F, R, G].map(q => q.I.length ? q.geo().scale(SIZE, SIZE, SIZE) : null) }; });
  const o = new THREE.Group(); [wallMat(), roofMat(g.tin ? 'iron' : 'tile'), dead()].forEach((m, i) => { if (!g.g[i]) return; const q = mesh(g.g[i], m); q.name = ['boathouse walls', 'boathouse roof', 'boathouse panes'][i]; o.add(q); }); o.name = 'boathouse'; return o;
}
// a flat wooden boat, as they row on lakes: 7 m long here, bow toward +z
function boat(seed) {
  const k = new Kit(seed + 40), L = 3.6, half = (v) => 0.95 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.3) / 0.7), 2.2)), 0.8) * (0.78 + 0.22 * smooth(v / 0.3)), rise = (v) => 0.62 + 0.42 * Math.pow(v, 3), col = [0x6f7f86, 0x8a6a4c, 0x7c8a78][seed % 3];
  const skin = (inn) => sheet('hull' + inn, 10, 18, (u, v) => { const a = (inn ? 1 - u : u) * 2 - 1, w = half(v) * (inn ? 0.93 : 1), s = Math.sign(a) * Math.min(1, Math.abs(a) * 1.55), y = Math.abs(a) < 0.6 ? 0.06 * Math.abs(a) : (Math.abs(a) - 0.6) / 0.4; return [s * w * (0.72 + 0.28 * clamp(y)), rise(v) * clamp(y) + 0.25 * Math.pow(v, 5) + (inn ? 0.05 : 0), (v - 0.5) * 2 * L]; });
  k.add(skin(false), col, WOOD, 0, 0, 0, { g: 2 }); k.add(skin(true), 0xa08a70, WOOD, 0, 0, 0, { g: 2 }); k.add(box(1.5, 0.66, 0.08, 0.01), col, WOOD, 0, 0.33, -L); for (const z of [-1.9, 0, 1.6]) k.add(box(1.7 - 0.1 * Math.abs(z), 0.07, 0.42, 0.02), 0x9a8468, WOOD, 0, 0.44, z);
  for (const s of [1, -1]) k.add(box(0.07, 0.05, 4.2, 0.02), 0xb09878, WOOD, s * 0.32, 0.54, -0.3, { ry: s * 0.05 }); const o = craft(k.geo(0.25)); o.name = 'boat'; return o;
}

export function* boats(W, b0, b1, { seed = 6, at = null, folk = true } = {}) {
  const prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 9.5 ? 0 : 0.42 * Math.min(u - 9.5, 60) * smooth((u - 9.5) / 6) * (0.7 + 0.6 * n) + 0.5 * m * smooth((u - 9.5) / 3); } return r < 8.5 ? 0 : -5.4 * smooth((r - 8.5) / 2.4) - 5 * smooth((r - 26) / 26); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, at: at && { side: 1, ...at }, step: 1.7, lawn: [6.5, 16], rim: [3.6, 1e9], close: 2.6, tone: (r, b, c, y) => { if (Math.abs(r) < 8) c.lerp(STONE, 0.4); if (y < LAKE + 1) c.lerp(STONE, 0.75).multiplyScalar(0.7); },
    wood: [['cedar', -15, -34, 90, 13], ['broad', -11, -24, 26, 6], ['cedar', -30, -58, 170, 15]] }), { L, H, r } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield* tarmac(W, b0 - 4, b1 + 7, { out: 3.6, colour: 0x565c66 }); yield;
  // the quay: worn blocks along the edge, a wall under them down into the water, a bollard here and there
  const E = edge(b0 - 5, b1 + 8, 1, 4.3, 1.9), q = new Kit(14), o = E[Math.floor(E.length / 2)], grey = [0x8d9298, 0x7c828a, 0x999b9c];
  E.forEach(([x, z, t], i) => { q.add(box(0.95, 0.42, 1.96, 0.05), grey[i * 7 % 3], PAINT, x - o[0], 0.07, z - o[1], { ry: t, v: 0.2 }); q.add(box(0.7, 4.2, 2.0, 0.03), 0x5e666c, PAINT, x - o[0], -2.2, z - o[1], { ry: t, v: 0.16 }); if (i % 5 === 2) q.add(new THREE.CylinderGeometry(0.2, 0.15, 0.6, 12), 0x3a4048, METAL, x - o[0], 0.56, z - o[1]); });
  { const m = craft(q.geo(0)); m.name = 'the quay'; W.add(m, o[0], o[1]); hard(W, m); C.seen.push(m); } yield;
  // houses and piers in turn, uneven: two or three houses, a gap, a pier
  const out = ([x, z, t], d, a = 0) => ({ x: x - Math.cos(t) * d + Math.sin(t) * a, z: z + Math.sin(t) * d + Math.cos(t) * a, t }), near = (b) => { const m = L.mid(b); let k = 0, e = 1e9; E.forEach(([x, z], i) => { const d = Math.hypot(x - m.x, z - m.z); if (d < e) { e = d; k = i; } }); return E[k]; };
  const ROW = 'hhphhph-hhphh', len = (b1 - b0 + 9) * 5.82, moored = [], gazers = [], piers = [], r2 = rng(seed * 7 + 1); let s = 0, n = 0;
  // (each keeps clear of the ones before it: the shore bends, and out over the water they come nearer to each other)
  const stand = [], free = (x, z, R) => stand.every(q => Math.hypot(q.x - x, q.z - z) > q.R + R), room = (R, d) => { for (let k = 0; k < 40; k++, s += 0.5) { const e = near(b0 - 2 + s / 5.82); let all = true; for (let q = 1.5; q < d + 2.4 && all; q += 2.5) { const c = out(e, Math.min(q, d)); all = free(c.x, c.z, R); } if (all) return e; } return null; };
  const moor = (e, d, a, turn) => { const p = out(e, d, a); if (stand.every(q => q.pier || Math.hypot(q.x - p.x, q.z - p.z) > 7.4) && moored.every(([q]) => Math.hypot(q.x - p.x, q.z - p.z) > 5)) moored.push([p, turn]); };
  for (let i = 0; s < len; i++) { const w = ROW[i % ROW.length];
    if (w === '-') { s += 1.5 + 2.5 * r2(); continue; }
    // (the last of the row stand close together: at the change of place none is left over by itself)
    if (w === 'h' && s < (b1 - b0 + 3.4) * 5.82 && s > (b1 - b0 - 3) * 5.82) s = (b1 - b0 + 3.4) * 5.82;
    if (w === 'h') { const d = 1.8 + LONG * SIZE / 2 + 0.8 * r2(), e = room(4.75, d + LONG * SIZE / 2); if (!e) continue; const p = out(e, d), h = boathouse(n); W.add(h, p.x, p.z, { y: -0.15 - 0.3 * r2(), ry: Math.atan2(-Math.sin(p.t), -Math.cos(p.t)) + 0.03 * (r2() - 0.5) }); h.traverse(m => { if (m.isMesh) C.seen.push(m); }); hard(W, h); n++; for (let q = 1.5; q < d + LONG * SIZE / 2 + 1.2; q += 2.4) stand.push({ ...out(e, q), R: 4.75 }); s += 4; }
    else { const M = 21 + 5 * r2(), e = room(1.5, M), k = new Kit(60 + i); if (!e) continue; for (let j = 0; j < M / 0.42; j++) k.add(box(0.38, 0.09, 2.3 + 0.12 * k.r(), 0.015), 0x9a8c7c, WOOD, j * 0.42, 0.24, 0.06 * (k.r() - 0.5), { g: 2, v: 0.3 }); for (let j = 1; j < M; j += 3.4) for (const d of [-1.05, 1.05]) k.add(new THREE.CylinderGeometry(0.13, 0.15, 5.4 + 0.5 * k.r(), 8), 0x5a4c40, WOOD, j, -1.84, d); for (const d of [-0.9, 0.9]) k.add(box(M, 0.2, 0.16, 0.02), 0x6a5a4c, WOOD, M / 2, 0.08, d);
      const p = out(e, 0.75), m = craft(k.geo(0)); m.name = 'the pier'; W.add(m, p.x, p.z, { ry: Math.atan2(-Math.sin(p.t), -Math.cos(p.t)) }); C.seen.push(m); for (let q = 1; q < M; q += 2.5) stand.push({ ...out(e, q), R: 1.5, pier: true }); piers.push([e, M]); s += 1.5; }
    if (i % 4 === 3) yield; }
  // the boats lie beside the piers; those who came out here to see it stand at their ends
  for (const [e, M] of piers) { for (const [d, a, t] of [[8, 2.8, 0], [16.5, -2.8, PI], [19, 2.8, 0.1]]) moor(e, d, a, PI / 2 + t); for (const [d, a] of [[M - 1.6, 0.4], [M - 2.9, -0.5], [M * 0.55, 0.3]]) { const g = out(e, d, a); gazers.push([g.x, g.z, C.hit ? Math.atan2(C.hit[0] - g.x, C.hit[2] - g.z) : e[2], 0, 0, {}, 0.29]); } }
  for (let b = b0; b < b1 + 4; b += 1.7) moor(near(b), 18 + 5 * r2(), 0, 0.5 * (r2() - 0.5)); yield;
  const B = moored.map(([p, t], i) => { const b = boat(i); W.add(b, p.x, p.z, { y: LAKE - 0.16, ry: p.t + t + 0.24 * (r2() - 0.5) }); b.userData.hangs = 'on the water'; C.seen.push(b); return { b, st: held({ k: 0 }), f: r2() * 6 }; });
  W.each((b, dt, t) => { if (b < b0 - 14 || b > b1 + 4) return; for (const { b: o, st, f } of B) { o.rotation.z = 0.03 * Math.sin(t * 1.1 + f) + st.k * Math.sin(t * 5 + f); o.position.y = LAKE - 0.16 + 0.05 * Math.sin(t * 0.9 + f * 2); } }); yield;
  if (folk && gazers.length) crowd(W, gazers, { seed: 8, wear: 'festival', do: ['photo', 'sky', 'point', 'sky'] }); yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 90, op: 0.5, drift: [0.1, 0.06, 0.1] });
  for (const c of corners(b0, b1)) { const p = c.ahead(2.6), by = [...B].sort((a, d) => Math.hypot(a.b.position.x - c.x, a.b.position.z - c.z) - Math.hypot(d.b.position.x - c.x, d.b.position.z - c.z))[0]; W.onTap(c.beat, () => { air.burst(p.x, 0.5, p.z, 10); if (by) tween(1.8, t => { by.st.k = 0.09 * smooth(t * 8) * (1 - t) ** 1.5; }); }); }
  yield; return C;
}
