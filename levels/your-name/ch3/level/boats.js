// Under the slope, where the road comes down to the water: a stone quay without a rail, the old houses that keep a boat below and
// their people above, their backs on posts in the lake; piers between them, boats tied up, nets hung out to dry. Along the quay the
// wooden lamps with their small roofs, dark like every window: there is no light here since the power went. One looks up from low down,
// and the comet comes out from behind one eave after another; it lies in the water between the houses. A tap: the boat that lies ahead
// rocks, rings run out from it, and the glass floats by the nearest door swing.
//   const C = yield* boats(W, b0, b1, { seed, at })      gives what country() gives
import { THREE, country, edge, eyes, hard, STONE, held, mesh, rng, smooth, clamp, PI, tarmac, DEW } from './vista.js';
import { Kit, box, craft, tween, once, tube, WOOD, PAINT, CLOTH } from 'models/core.js';
import { homestead, paneMat } from 'places/homes.js';
import { lampPost, nets, floats, boxes, oars, buoys, coil, bollard, drying, rowboat } from 'models/shore.js';
import { reflects } from 'engine/mirror.js';
import { MAP } from 'places/itomori.js';
import { corners } from 'places/land.js';
import { way } from 'places/way.js';
import { motes } from 'places/air.js';
import { crowd } from 'places/folk.js';

const LAKE = -1.7, { cos, sin, atan2, hypot, floor, max, min } = Math;
const dead = () => once('panes without light', () => { const p = paneMat(), m = p.clone(); m.onBeforeCompile = p.onBeforeCompile; m.customProgramCacheKey = () => 'homes pane, dark'; m.emissiveIntensity = 0; m.color.set(0x6e6456); return m; });      // (the night's light is blue enough: glass as blue as that looked lit)
// A house by the water (homes.js), 11.2 m deep and 6.8 wide; its front looks along +z, 5.6 m from its middle. Two of five have no upper room: over them the sky is free
const LONG = 11.2, HALF = 5.6, WIDE = 4.75, ONE = [1, 3], SEEDS = [2, 1, 5, 2, 4, 6, 4, 1, 2, 5];
const house = (n) => { const o = homestead({ kind: ONE.includes(n % 5) ? 'slip' : 'boat', seed: SEEDS[n % SEEDS.length] }); o.traverse(m => { if (m.name === 'house panes') m.material = dead(); }); o.name = 'boathouse'; return o; };
// what stands before it, a set for each: [what, x (+: the side of its window, -: of its door), metres out from the wall, turn, metres up, w].
// Between the step before the door and the corner post there are 1.8 m on the side of the window, 0.7 on the other. (w: how much further to its own right it reaches than to its left)
const SETS = [[[() => oars(0), 2.62, 0.08], [() => coil(0), -3.3, 0.5, PI]], [[() => boxes(0), 2.2, 0.05, 0, 0, 1.2], [() => floats(0), 3.32, 0.45, 0, 0.32]], [[() => drying(0), 2.95, 0.70, 0.04], [() => floats(1), -3.3, 0.45, 0, 0.32]],
  [[() => boxes(1), 2.2, 0.05, 0, 0, 1.2], [() => coil(1), -3.3, 0.5, 2.6]], [[() => floats(2), 3.32, 0.45, 0, 0.32], [() => buoys(1), 2.48, 0.1]]];

// rings that run out over the water from where a boat rocks: four crests, one after the other, each lower than the one before
const RING = 9; const ringMat = () => { const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, uniforms: { uT: { value: 1 }, uC: { value: new THREE.Color(0x9cc8f4) } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vP; void main() { vP = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `#include <clipping_planes_pars_fragment>\nuniform float uT; uniform vec3 uC; varying vec2 vP; void main() {\n#include <clipping_planes_fragment>\n vec2 q = vP; q.y *= mix(0.62, 1.0, uT); float l = length(q), f = 1.4 + ${(RING - 1.6).toFixed(1)} * (1.0 - (1.0 - uT) * (1.0 - uT)), k = (f - l) / 1.15, w = fwidth(k) + 0.10, a = k > -0.4 && k < 3.6 ? smoothstep(0.26 + w, 0.12, abs(fract(k + 0.5) - 0.5)) * exp(-0.55 * max(k, 0.0)) : 0.0; a *= (1.0 - uT) * smoothstep(1.0, 1.7, l); if (a < 0.004) discard; gl_FragColor = vec4(uC, a * 0.42); }` }); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -2; return m; };

export function* boats(W, b0, b1, { seed = 6, at = null, folk = true } = {}) {
  const prof = (r, b, n, m) => { if (r < 0) { const u = -r; return u < 9.5 ? 0 : 0.42 * min(u - 9.5, 60) * smooth((u - 9.5) / 6) * (0.7 + 0.6 * n) + 0.5 * m * smooth((u - 9.5) / 3); } return r < 8.5 ? 0 : -5.4 * smooth((r - 8.5) / 2.4) - 5 * smooth((r - 26) / 26); };
  const C = yield* country(W, b0, b1, { prof, lake: LAKE, seed, at: at && { side: 1, ...at }, step: 1.7, lawn: [6.5, 16], rim: [3.6, 1e9], close: 2.6, tone: (r, b, c, y) => { if (Math.abs(r) < 8) c.lerp(STONE, 0.4); if (y < LAKE + 1) c.lerp(STONE, 0.75).multiplyScalar(0.7); },
    wood: [['cedar', -15, -34, 90, 13], ['broad', -11, -24, 26, 6], ['cedar', -30, -58, 170, 15]] }), { L, H } = C;
  way(W, b0 - 2.5, b1 + 6, { kind: 'asphalt', glow: 0.16 }); yield* tarmac(W, b0 - 4, b1 + 7, { out: 3.6, colour: 0x565c66, dew: DEW }); yield;
  // the quay: worn blocks along the edge, a wall under them down into the water
  const E = edge(b0 - 5, b1 + 8, 1, 4.3, 1.9), q = new Kit(14), o = E[floor(E.length / 2)], grey = [0x878c94, 0x777d87, 0x92959a], seen = [], see = (m) => { seen.push(m); return m; };
  E.forEach(([x, z, t], i) => { q.add(box(0.95, 0.42, 1.98, 0.05), grey[i * 7 % 3], PAINT, x - o[0], 0.07 + 0.02 * (i * 5 % 3 - 1), z - o[1], { ry: t, v: 0.2 }); q.add(box(0.7, 4.5, 2.04, 0.03), 0x5e666c, PAINT, x - o[0], -2.05, z - o[1], { ry: t, v: 0.16 }); });
  { const m = craft(q.geo(0)); m.name = 'the quay'; W.add(m, o[0], o[1]); hard(W, m); see(m); } yield;
  // houses and piers in turn, uneven: two or three houses, a gap, a pier
  const out = ([x, z, t], d, a = 0) => ({ x: x - cos(t) * d + sin(t) * a, z: z + sin(t) * d + cos(t) * a, t }), near = (b) => { const m = L.mid(b); let k = 0, e = 1e9; E.forEach(([x, z], i) => { const d = hypot(x - m.x, z - m.z); if (d < e) { e = d; k = i; } }); return E[k]; };
  const ROW = 'hhphhph-hhphh', len = (b1 - b0 + 9) * 5.82, moored = [], gazers = [], piers = [], homes = [], hung = [], r2 = rng(seed * 7 + 1); let s = 0, n = 0;
  // (each keeps clear of the ones before it: the shore bends, and out over the water they come nearer to each other)
  const stand = [], free = (x, z, R) => stand.every(q => hypot(q.x - x, q.z - z) > q.R + R), room = (R, d) => { for (let k = 0; k < 40; k++, s += 0.5) { const e = near(b0 - 2 + s / 5.82); let all = true; for (let q = 1.5; q < d + 2.4 && all; q += 2.5) { const c = out(e, min(q, d)); all = free(c.x, c.z, R); } if (all) return e; } return null; };
  const moor = (e, d, a, turn, tied = 0) => { const p = out(e, d, a); if (stand.every(q => q.pier || hypot(q.x - p.x, q.z - p.z) > 7.4) && moored.every(([q]) => hypot(q.x - p.x, q.z - p.z) > 5)) moored.push([p, turn, tied && [e, a]]); };
  // things on the quay, on a pier, before a house: at (x, z) of whoever they belong to, turned with it
  const put = (it, { x, z, ry }, a, b, turn = 0, y = 0) => { const m = it().clone(), X = x + cos(ry) * a + sin(ry) * b, Z = z - sin(ry) * a + cos(ry) * b; W.add(m, X, Z, { y, ry: ry + turn }); hard(W, m); return see(m); };
  for (let i = 0; s < len; i++) { const w = ROW[i % ROW.length];
    if (w === '-') { s += 1.5 + 2.5 * r2(); continue; }
    // (the last of the row stand close together: at the change of place none is left over by itself)
    if (w === 'h' && s < (b1 - b0 + 3.4) * 5.82 && s > (b1 - b0 - 3) * 5.82) s = (b1 - b0 + 3.4) * 5.82;
    if (w === 'h') { const d = 1.8 + HALF + 0.8 * r2(), e = room(WIDE, d + HALF); if (!e) continue; const p = out(e, d), h = house(n), y = 0.03 + 0.1 * r2(), ry = atan2(cos(p.t), -sin(p.t)) + 0.03 * (r2() - 0.5), me = { x: p.x, z: p.z, ry, y }; W.add(h, p.x, p.z, { y, ry }); hard(W, h); see(h); homes.push(me); n++;
      const k = -Math.sign(h.userData.door[0]); for (const [it, a, b, turn = 0, up = 0, w = 0] of SETS[(n - 1) % SETS.length]) { const m = put(it, me, a * k - (k < 0 ? w : 0), HALF + 0.07 + b, turn, up); if (up) { m.geometry = once('hung' + m.geometry.uuid, () => m.geometry.clone().translate(0, -2.9, 0)); m.position.y += 2.9; hung.push({ m, st: held({ k: 0 }), f: n * 1.7 }); } }
      for (let q = 1.5; q < d + HALF + 1.2; q += 2.4) stand.push({ ...out(e, q), R: WIDE }); s += 4; }
    else { const M = 21 + 5 * r2(), e = room(1.5, M), k = new Kit(60 + i); if (!e) continue; for (let j = 0; j < M / 0.42; j++) k.add(box(0.38, 0.09, 2.3 + 0.12 * k.r(), 0.015), 0x9a8c7c, WOOD, j * 0.42, 0.24, 0.06 * (k.r() - 0.5), { g: 2, v: 0.3 }); for (let j = 1; j < M; j += 3.4) for (const d of [-1.05, 1.05]) k.add(new THREE.CylinderGeometry(0.13, 0.15, 5.4 + 0.5 * k.r(), 8), 0x5a4c40, WOOD, j, -1.84, d); for (const d of [-0.9, 0.9]) k.add(box(M, 0.2, 0.16, 0.02), 0x6a5a4c, WOOD, M / 2, 0.08, d);
      const p = out(e, 0.75), ry = atan2(-sin(p.t), -cos(p.t)), m = craft(k.geo(0)); m.name = 'the pier'; W.add(m, p.x, p.z, { ry }); see(m); for (let q = 1; q < M; q += 2.5) stand.push({ ...out(e, q), R: 1.5, pier: true }); piers.push([e, M, { x: p.x, z: p.z, ry }]); s += 1.5; }
    if (i % 4 === 3) yield; }
  // on each pier a rack of nets, crates by it; the boats lie beside it, tied to the bollards at its foot; those who came out here to see it stand at its end
  piers.forEach(([e, M, me], i) => { put(() => nets(i), me, 5.0, 0.42, 0, 0.29); put(() => boxes(i + 1), me, 8.6, 0.5, 0, 0.29); put(() => coil(i), me, 1.3, 0.55, 2, 0.29); if (i % 2) put(() => buoys(0), me, 9.9, -1.0, 0, 0.29);
    for (const a of [-2.1, 2.1]) { const p = out(e, 0, a); const k = bollard().clone(); W.add(k, p.x, p.z, { y: 0.26, ry: p.t }); hard(W, k); see(k); }
    for (const [d, a, t, tied] of [[8, 2.8, 0, 1], [16.5, -2.8, PI], [19, 2.8, 0.1]]) moor(e, d, a, PI / 2 + t, tied); for (const [d, a] of [[M - 1.6, 0.4], [M - 2.9, -0.5], [M * 0.6, 0.3]]) { const g = out(e, d, a); gazers.push([g.x, g.z, C.hit ? atan2(C.hit[0] - g.x, C.hit[2] - g.z) : e[2], 0, 0, {}, 0.29]); } });
  for (let b = b0; b < b1 + 4; b += 1.7) moor(near(b), 18 + 5 * r2(), 0, 0.5 * (r2() - 0.5)); yield;
  // the lamps, where no house stands in their way: their small roofs show one the gable as one comes, the box hangs on the side of the road
  { const inside = (x, z, m) => homes.some(h => { const c = cos(h.ry), s = sin(h.ry), u = c * (x - h.x) - s * (z - h.z), v = s * (x - h.x) + c * (z - h.z); return Math.abs(u) < 4.0 + m && v < HALF + 1.5 + m && v > -HALF; }); let last = null; for (const [x, z, t] of E) { const p = out([x, z, t], 0.72); if (last && hypot(p.x - last.x, p.z - last.z) < 8 || inside(p.x, p.z, 0.35) || piers.some(([e]) => hypot(e[0] - x, e[1] - z) < 2.6) || !W.clear(p.x, p.z, { hw: 0.9, H: 4.8 })) continue; last = p; const l = lampPost().clone(); W.add(l, p.x, p.z, { ry: t }); hard(W, l); see(l); } }
  const B = moored.map(([p, t, tied], i) => { const b = rowboat(i % 4).clone(), turn = 0.24 * (r2() - 0.5) * (tied ? 0.3 : 1), ry = p.t + t + turn; W.add(b, p.x, p.z, { y: LAKE - 0.2, ry }); b.userData.hangs = 'on the water'; see(b);
    if (tied) { const [ex, ey, ez] = rowboat.eye, [e, a] = tied, f = out(e, 0, a > 0 ? 2.1 : -2.1), g = [p.x + cos(ry) * ex + sin(ry) * ez - f.x, LAKE - 0.2 + ey, p.z - sin(ry) * ex + cos(ry) * ez - f.z], l = mesh(tube([[0, 0.55, 0], [g[0] * 0.3, 0.55 + (g[1] - 0.55) * 0.3 - 0.36, g[2] * 0.3], [g[0] * 0.65, 0.55 + (g[1] - 0.55) * 0.65 - 0.40, g[2] * 0.65], g], 0.03, 18, 4), once('mooring', () => new THREE.MeshStandardMaterial({ color: 0xb8a67e, roughness: 1 })), 0, 0, 0, false); l.name = 'mooring rope'; l.userData.hangs = 'from the bollard'; W.add(l, f.x, f.z); }
    return { b, st: held({ k: 0 }), f: r2() * 6 }; });
  W.each((b, dt, t) => { if (b < b0 - 14 || b > b1 + 4) return; for (const { b: o, st, f } of B) { o.rotation.z = 0.03 * sin(t * 1.1 + f) + st.k * sin(t * 5 + f); o.position.y = LAKE - 0.2 + 0.05 * sin(t * 0.9 + f * 2); } for (const { m, st, f } of hung) { m.rotation.z = 0.03 * sin(t * 1.3 + f) + st.k * sin(t * 6 + f); m.rotation.x = st.k * 0.6 * sin(t * 5.1 + f); } }); yield;
  if (C.F) reflects(W, seen, b0, b1, MAP.lake.y - C.F.y0); else C.seen.push(...seen);      // (the houses stand in the water upside down, the comet between them)
  if (folk && gazers.length) crowd(W, gazers, { seed: 8, wear: 'festival', do: ['photo', 'sky', 'point', 'sky'] }); yield;
  const air = motes(W, { colour: 0xa8d0ff, seed: 9, size: 0.09, n: 90, op: 0.5, drift: [0.1, 0.06, 0.1] });
  const plane = new THREE.PlaneGeometry(RING * 2, RING * 2).rotateX(-PI / 2), rings = Array.from({ length: 7 }, () => { const m = mesh(plane, ringMat(), 0, 0, 0, false); m.receiveShadow = false; m.name = 'rings on the water'; m.userData.hangs = 'on the water'; W.add(m, B[0]?.b.position.x ?? 0, B[0]?.b.position.z ?? 0, { y: LAKE + 0.03 }); m.visible = false; return m; });
  // whatever answers must lie where one looks: the nearest of them before the camera, not hidden at its edge
  const ahead = (list, b, far, tall) => { const { p, t } = eyes(b, tall), dx = t[0] - p[0], dz = t[2] - p[2], n = hypot(dx, dz) || 1; let best = null, e = far; for (const q of list) { const x = q.at.x - p[0], z = q.at.z - p[2], l = hypot(x, z), f = (x * dx + z * dz) / (l * n); if (f > (tall ? 0.965 : 0.88) && l > 9 && l < e) { e = l; best = q; } } return best; };
  const BO = B.map(q => ({ ...q, at: q.b.position })), HU = hung.map(q => ({ ...q, at: q.m.position })); let turn = 0;
  for (const c of corners(b0, b1)) { const p = c.ahead(2.6), by2 = [false, true].map(q => ahead(BO, c.beat + 0.5, 60, q)), sw2 = [false, true].map(q => ahead(HU, c.beat + 0.5, 34, q)), R = rings[turn++ % rings.length]; W.onTap(c.beat, () => { const up = +(innerHeight > innerWidth), by = by2[up], sw = sw2[up]; air.burst(p.x, 0.5, p.z, 10); if (sw) tween(1.6, t => { sw.st.k = 0.17 * smooth(t * 8) * (1 - t) ** 1.5; }); if (!by) return; tween(1.8, t => { by.st.k = 0.11 * smooth(t * 8) * (1 - t) ** 1.5; }); R.position.set(by.at.x, LAKE + 0.03, by.at.z); R.rotation.y = by.b.rotation.y + PI / 2; tween(2.2, t => { R.visible = t < 1; R.material.uniforms.uT.value = t; }); }); }
  yield; return C;
}
