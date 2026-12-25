// Ome-kaido west of Shinjuku's station, where the footbridge goes over it, on a wet night in winter: four wide arms of road between the government's own plots (real/shintoshin-ground.js), lamps
// with bent necks along them, clipped hedges down their middle, bare zelkovas; cars before a red light and cars that drive; a row of small houses with their shops still open, a school all of
// glass, a department store. One sees it over the rail of the bridge (shintoshin.js), never nearer than ten metres, so all of it is light: what the lamps throw on the ground is one picture,
// what they draw on the wet is one mesh (Strokes in damp.js), all cars of a kind are one.
//
//   const street = yield* omekaido(W, F, { y, glow, plot, dress })       F: the deck's frame; y: how high the road lies; glow: Glows (rails.js), some 200 places of it are used;
//                                 plot(outline): the survey's numbers as [u, s] on the deck; dress(object): puts the night's air on it (airy in snow.js); under(u, s, m): does the bridge pass over this spot or nearer than m metres to it?
//     street.list     what the wet deck shows of it          street.near(u, s)     is this the strip where the row of houses stands (then the survey's own house has to go)
import * as THREE from 'three';
import { Kit, craft, mesh, once, held, METAL, PAINT as FLAT } from 'models/core.js';
import { groundMat } from '../engine/ground.js';
import { rng, PI } from './land.js';
import { sign } from './tokyoparts.js';
import { ROAD, SLABS, house } from './streetside.js';
import { damp, Strokes } from './damp.js';
import { farCar } from './rails.js';
import { cityBus } from './citybus.js';
import { stoplight } from './kerbside.js';
import { hedge } from './hedge.js';
import { bareKeyaki, winterTree, underSnow } from './snow.js';
import { Skin, skinMat, PLAIN, TILE, PANEL, SHOP, OFFICE, LOUVRE, WIDE, TALL, BANNER } from './cityskin.js';
import { highrise } from './highrise.js';
import { land, isles } from './real/shintoshin-ground.js';

const { min, max, abs, sin, cos, atan2, hypot, round, floor, exp } = Math, AMBER = 0xffb45a, KERB = 0.26;
// the middle of each arm, from the crossing outward: to the west, to the north, to the station, to the south
const WEST = [[92, 62], [76, 88], [28, 187], [-29, 274], [-70, 348]], NORTH = [[84, 11], [63, -60], [56, -137], [71, -256]], STATION = [[134, 28], [176, 0], [315, -90], [397, -113]], SOUTH = [[128, 70], [141, 83], [214, 121], [328, 187]];
// where houses of our own stand along the north side of the western arm: the kerb there
const ROW = [[49.6, 77], [46.6, 116], [33.5, 148.7], [-47, 274]];

// a way through points: at(d) => [u, s, and which way it runs there], d metres along it
function track(P, step = 3) { const c = new THREE.CatmullRomCurve3(P.map(([u, s]) => new THREE.Vector3(u, 0, s)), false, 'centripetal'), n = round(c.getLength() / step), Q = c.getSpacedPoints(n), L = c.getLength(); return { L, at(d) { const f = min(n - 1e-6, max(0, d / L * n)), i = floor(f), a = Q[i], b = Q[i + 1], l = hypot(b.x - a.x, b.z - a.z), t = f - i, e = Q[min(n, i + 2)], du = b.x - a.x + (e.x - b.x) * t, ds = b.z - a.z + (e.z - b.z) * t, m = hypot(du, ds) || l; return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, du / m, ds / m]; } }; }
const off = ([u, s, hu, hs], left) => [u + hs * left, s - hu * left, hu, hs], turn = (hu, hs) => atan2(-hs, hu);

// ---------------------------------------------------------------- the light on the ground: the sum of all lamps, one picture for the whole crossing
const BOX = [-190, -300, 660], SIZE = 256;
class Pools {
  constructor() { this.L = []; this.D = new Float32Array(SIZE * SIZE * 3); this.t = new THREE.DataTexture(new Uint8Array(SIZE * SIZE * 4), SIZE, SIZE); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; }
  add(u, s, R, colour, k = 1) { const c = new THREE.Color(colour), e = BOX[2] / SIZE, x0 = (u - BOX[0]) / e, y0 = (s - BOX[1]) / e, n = 2.6 * R / e; for (let y = max(0, floor(y0 - n)); y <= min(SIZE - 1, y0 + n); y++) for (let x = max(0, floor(x0 - n)); x <= min(SIZE - 1, x0 + n); x++) { const q = hypot(x - x0, y - y0) * e / R, l = k * max(0, 1 / (1 + q * q * 1.6) ** 2 - 0.007), i = (y * SIZE + x) * 3; this.D[i] += c.r * l; this.D[i + 1] += c.g * l; this.D[i + 2] += c.b * l; } }
  done() { const A = this.t.image.data; for (let i = 0; i < SIZE * SIZE; i++) { for (let j = 0; j < 3; j++) A[i * 4 + j] = 255 * (1 - exp(-this.D[i * 3 + j] * 0.9)); A[i * 4 + 3] = 255; } this.t.needsUpdate = true; }
}
const LIT = `{ vec2 w0 = vGp.xz - okO.xy, q = vec2(dot(w0, okO.zw), dot(w0, vec2(-okO.w, okO.z))); c *= okB + okK * texture2D(okT, (q - vec2(${BOX[0]}.0, ${BOX[1]}.0)) / ${BOX[2]}.0).rgb; }`;
// snow where hardly anybody walks, thin, melting at its edges
const SNOW = `{ float n = gN(p * 0.10) * 0.56 + gN(p * 0.31 + 40.0) * 0.30 + gN(p * 1.7) * 0.14, l = smoothstep(0.40, 0.62, n); c = mix(c, vec3(0.30, 0.325, 0.345) * (0.88 + 0.2 * gN(p * 3.0)), l * okS); rough = mix(rough, 0.95, l); }`;

export function* omekaido(W, { at, put, RY }, { y: AV, glow, plot, dress, under, seed = 23 }) {
  const r = rng(seed), o0 = at(0, 0), pools = new Pools(), list = [], okO = { value: new THREE.Vector4(o0.x, o0.z, sin(RY), cos(RY)) }, okT = { value: pools.t }, strokes = new Strokes(W, 260, AV);
  const mat = (paint, colour, name, k, snow = 0, base = 1.1) => groundMat(paint + (snow ? SNOW : '') + LIT, { colour, name: 'omekaido ' + name, uniforms: { okO, okT, okK: { value: k }, okS: { value: snow }, okB: { value: base } }, tools: 'uniform vec4 okO; uniform sampler2D okT; uniform float okK, okS, okB;' });
  const lamp = (u, s, y, R, colour, k, size = 0, wide = 0) => { const q = at(u, s); pools.add(u, s, R, colour, k); if (size) { glow.next()(q.x, AV + y, q.z, size * 0.24, 0xffdca0, 1.7); glow.next()(q.x, AV + y, q.z, size, colour, 0.5); } if (wide) strokes.next()(q.x, AV + y, q.z, wide, colour, 1.0); };

  // ---- the ground: one wet sheet of road, the plots raised over it, kerbs, islands
  const wet = held({ value: 0.85 }), road = damp(mat(ROAD, 0x4d525b, 'road', 6.0), wet, { mirror: false }), slabs = mat(SLABS, 0x666d70, 'plots', 4.6, 0.8, 1.35), sheet = (y, rings, m, name) => { const V = rings.map((q) => q.map(([u, s]) => new THREE.Vector2(u, s))), T = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)), P = [], I = []; for (const [u, s] of rings.flat()) { const q = at(u, s); P.push(q.x, y, q.z); } for (const [a, b, c] of T) { const f = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) > 0; I.push(a, f ? b : c, f ? c : b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); };
  const flat = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), k = new Kit(3), kerb = (a, b, w, h, col) => { const du = b[0] - a[0], ds = b[1] - a[1]; k.add(flat(w, h, 1), col, FLAT, -(a[1] + b[1]) / 2, h / 2, (a[0] + b[0]) / 2, { ry: atan2(-ds, du), sz: hypot(du, ds) + 0.2 }); };
  sheet(AV, [[[-500, -700], [900, -700], [900, 1300], [-500, 1300]]], road, 'street'); for (const P of land) { const R = P.map(plot); sheet(AV + KERB, R, slabs, 'pavement'); for (const L of R) L.forEach((a, i) => { const b = L[(i + 1) % L.length]; if (hypot(a[0] - 120, a[1] - 60) < 330) kerb(a, b, 0.5, KERB + 0.03, 0x8f949b); }); }
  const green = mat('c *= 0.7 + 0.5 * gN(p * 1.3);', 0x3a4438, 'islands', 3.0, 0.9, 1.7); for (const P of isles) { const L = plot(P[0]); sheet(AV + 0.42, [L], green, 'island'); L.forEach((a, i) => kerb(a, L[(i + 1) % L.length], 0.4, 0.46, 0x9a9fa6)); }
  { const o = craft(k.geo(0)); o.name = 'kerbs'; o.castShadow = false; put(dress(o), 0, 0, AV); } yield;

  // ---- paint on the road: the lanes, where to stop, two ways across, the hatching before an island
  { const L = [], P = [], I = [], one = (u, s, w, d, hu, hs) => L.push([u, s, w, d, hu, hs]), arm = (Q, w, from, lanes, till = 1e9) => { const T = track(Q); for (let d = from + 14; d < min(T.L - 4, till); d += 9.5) for (const e of [-1, 1]) for (let j = 1; j < lanes; j++) { const [u, s, hu, hs] = off(T.at(d), e * (1.6 + (w - 1.6) / lanes * j)); one(u, s, 0.26, 5.2, hu, hs); } for (let d = from; d < min(T.L - 4, till); d += 6) for (const e of [-1, 1]) for (const x of [w - 0.7]) { const [u, s, hu, hs] = off(T.at(d + 3), e * x); one(u, s, 0.24, 6.1, hu, hs); }
      { const [u, s, hu, hs] = off(T.at(from + 11.5), -w / 2); one(u, s, w - 1.4, 0.8, hu, hs); } for (let x = -w + 1.6; x < w - 1; x += 1.9) { const [u, s, hu, hs] = off(T.at(from + 5), x); one(u, s, 0.95, 7.4, hu, hs); } return T; };
    arm(WEST, 16, 22, 3); arm(SOUTH, 15, 14, 2); arm(NORTH, 24, 56, 3); arm(STATION, 18, 72, 3, 260);
    { const T = track(STATION), c = cos(0.85), n = sin(0.85); for (let i = 0; i < 12; i++) { const [u, s, hu, hs] = T.at(48 + i * 1.7), w = 1.0 + i * 0.36; for (const e of [-1, 1]) { const a = hu * c + e * hs * n, b = hs * c - e * hu * n; one(u + a * w / 2, s + b * w / 2, 0.34, w, a, b); } } }
    for (const [u, s, w, d, hu, hs] of L) { const b = P.length / 3, m = hypot(hu, hs), a = hu / m, c = hs / m; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = at(u + a * z * d / 2 + c * x * w / 2, s + c * z * d / 2 - a * x * w / 2); P.push(q.x, AV + 0.035, q.z); } const f = (P[b * 3 + 5] - P[b * 3 + 2]) * (P[b * 3 + 6] - P[b * 3]) - (P[b * 3 + 3] - P[b * 3]) * (P[b * 3 + 8] - P[b * 3 + 2]) > 0; I.push(...(f ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const m = mat('{ float w = gN(p * 2.3) * 0.5 + gN(p * 7.7) * 0.5; c *= 0.50 + 0.55 * smoothstep(0.25, 0.55, w); rough = 0.6; }', 0x9aa0a8, 'paint', 5.0); m.polygonOffset = true; m.polygonOffsetFactor = -2; const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = 'road paint'; W.add(o); } yield;

  // ---- lamps along both kerbs, and trees between them
  { const post = once('lamp of ome-kaido', () => { const q = new Kit(5), c = 0xb9b8ae, L = [[0, 0, 0], [0, 6, 0], [0, 10.6, 0], [0, 12.6, 0.4], [0, 13.7, 1.6], [0, 14.0, 3.6]].map((p) => new THREE.Vector3(...p)); q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 14, 0.13, 6), c, METAL); q.add(new THREE.CylinderGeometry(0.22, 0.26, 2.4, 8), c, METAL, 0, 1.2, 0); q.add(flat(0.6, 0.24, 1.5), c, METAL, 0, 13.98, 4.1); q.add(flat(0.46, 0.06, 1.2), 0xffe2b0, METAL, 0, 13.84, 4.1); const o = craft(q.geo(0)); o.name = 'street lamp'; return o; });
    const posts = [], trees = [], along = (Q, w, from, step, sides = [-1, 1]) => { const T = track(Q); for (let d = from, i = 0; d < T.L - 6; d += step, i++) for (const e of sides) { const p = T.at(d + (e > 0 ? step * 0.5 : 0)), [u, s, hu, hs] = off(p, e * (w + 1.6)), nu = -hs * e, ns = hu * e, q = at(u, s); if (under(u, s, 1.5) || under(u + nu * 4, s + ns * 4, 1.5)) continue; posts.push([q.x, AV + KERB, q.z, RY + turn(nu, ns)]); lamp(u + nu * 4.1, s + ns * 4.1, 13.9, 15, AMBER, 1.0, 11, 1.1); if (d < 190) { const [a, b] = off(T.at(d + step * (e > 0 ? 0 : 0.5)), e * (w + 3.4)), t = at(a, b); if (r() < 0.8 && !under(a, b, 5)) trees.push(Object.assign([t.x, AV + KERB, t.z, r() * 6.3, 0.85 + r() * 0.35], { far: b > 95 || b < -80 })); } } };
    along(WEST, 16, 30, 38); along(SOUTH, 15, 26, 40); along(STATION, 18, 62, 40); along(NORTH, 24, 60, 44);
    for (const [u, s] of [[118, 112], [138, 124], [160, 135], [182, 147], [98, 128], [86, 148], [150, 152], [74, 168]]) { const q = at(u, s); trees.push([q.x, AV + KERB, q.z, r() * 6.3, 0.9 + r() * 0.3]); }
    list.push(...W.many(dress(post.clone()), posts, { shadow: false })); const kinds = [bareKeyaki({ seed: 3, height: 15 }), bareKeyaki({ seed: 8, height: 13 }), winterTree({ seed: 2, height: 14 })]; kinds.forEach((o, j) => { const L = trees.filter((t, i) => j === 2 ? t.far : !t.far && i % 2 === j); if (L.length) list.push(...W.many(dress(o), L, { shadow: false })); }); } yield;

  // ---- clipped hedges down the middle, with snow on their backs
  { const g = new THREE.Group(), run = (Q, a, b, side = 0) => { const T = track(Q), L = []; for (let d = a; d <= b; d += 6) { const [u, s] = off(T.at(d), side), q = at(u, s); L.push([q.x, q.z]); } g.add(hedge(L, { h: 1.7, w: 1.9, seed: L.length, thick: 0.8, step: 0.8 })); }; run(STATION, 4, 212); run(SOUTH, 16, 100); { const T = [[100.5, -34], [106, -19], [114, -8], [131, -3]].map(([u, s]) => { const q = at(u, s); return [q.x, q.z]; }); g.add(hedge(T, { h: 1.6, w: 2.4, seed: 5, thick: 1, step: 0.8 })); } g.name = 'hedges'; W.add(dress(underSnow(g, 0.9)), 0, 0, { y: AV + 0.4 }); } yield;

  // ---- the lights: green for whoever drives along the big road, red for the two others
  { const G = (u, s, hu, hs, go, name) => { const o = dress(stoplight({ arm: 10, go, name }).clone()); put(o, u, s, AV + KERB, turn(hu, hs)); list.push(o); const q = at(u - hs * 7.9, s + hu * 7.9), c = go === 2 ? 0x46ffc0 : 0xff3a28, p = at(u - hs * 7.9 + hu * 0.8, s + hu * 7.9 + hs * 0.8); glow.next()(p.x, AV + 10.4, p.z, 5, c, 0.8); strokes.next()(q.x, AV + 10, q.z, 0.9, c, 0.9); }; G(100, 101, 0.45, -0.89, 2, '新都心歩道橋下'); G(121, 93, -0.25, -0.97, 0, null); G(196, -31, -0.86, 0.5, 2, '青梅街道'); G(52, 52, 0.9, 0.44, 0, null); } yield;

  // ---- cars. Two streams along the big road, each on two lanes; before the red light in the south a queue with its lamps toward us
  { const KINDS = ['car', 'van'], WIDE_ = 1.25, FRONT = 4.3, TAIL = 4.4, cars = [], PAINTS = [0xc9cdd1, 0x1c1f26, 0xe9ebea, 0x2a3f6a, 0x8d1f28, 0x50565e, 0x9fb3bd, 0xf0b41c, 0xdfe0dc, 0x20242a];
    const A = [...STATION.slice(0, 3)].reverse().concat(WEST.slice(1, 4)), B = [...A].reverse(), dir = [track(A), track(B)];
    dir.forEach((T, j) => { for (const [lane, v] of [[5.2, 6.4], [11.2, 5.6]]) { const n = round(T.L / 46); for (let i = 0; i < n; i++) { cars.push({ T, lane, v, d: (i + 0.2 + 0.6 * r()) * T.L / n, K: r() < 0.74 ? 0 : 1, bus: lane > 6 && i === 1 + j * 4 }); } } });
    { const T = track([...SOUTH].reverse()); for (const lane of [4.6, 10.2]) for (let i = 0, d = T.L - 26 - r() * 2; i < 5; i++, d -= 11.5 + r() * 3) cars.push({ T, lane, v: 0, d, K: r() < 0.75 ? 0 : 1, wait: true }); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), buses = [['宿91', '駒沢陸橋', 0x2f7f9a], ['宿75', '新宿駅西口', 0x4f8f5a]].map(([no, to, band]) => { const o = dress(cityBus({ night: 1, band, no, to, ad: 'ナナホシ予備校' }).clone()); W.add(o); list.push(o); return o; }); cars.filter((c) => c.bus).forEach((c, i) => { c.o = buses[i % 2]; });
    const ims = KINDS.map((kind, K) => { const mine = cars.filter((c) => c.K === K && !c.bus), o = farCar(kind), im = new THREE.InstancedMesh(o.geometry, o.material, mine.length); mine.forEach((c, i) => { c.i = i; im.setColorAt(i, col.set(PAINTS[floor(r() * PAINTS.length)])); }); im.name = 'cars on ome-kaido'; im.frustumCulled = false; im.castShadow = false; W.add(dress(im)); list.push(im); return im; });
    for (const c of cars) { c.f = [glow.next(), glow.next()]; c.g = strokes.next(); c.h = strokes.next(); } 
    W.each((b, dt, now, head) => { for (const c of cars) { const d = ((c.d + b * c.v) % c.T.L + c.T.L) % c.T.L, [u, s, hu, hs] = off(c.T.at(d), c.lane), q = at(u, s), ry = RY + turn(hu, hs), fx = sin(ry), fz = cos(ry); if (c.bus) { c.o.position.set(q.x, AV, q.z); c.o.rotation.y = ry; } else ims[c.K].setMatrixAt(c.i, M.compose(V.set(q.x, AV, q.z), Q.setFromAxisAngle(UP, ry), ONE));
        // (its white lamps if it comes toward us, the red ones if it drives away)
        const w = c.bus ? 1.8 : WIDE_, away = (head.x - q.x) * fx + (head.z - q.z) * fz < 0, z = away ? -(c.bus ? 10.4 : TAIL + 0.1) : c.bus ? 10.4 : FRONT + 0.15, y = AV + (c.bus ? 1.9 : 1.55);
        [-w, w].forEach((x, i) => { const X = q.x + fx * z + fz * x, Z = q.z + fz * z - fx * x; c.f[i](X, y, Z, away ? 1.7 : 3.4, away ? 0xff2214 : 0xffedd2, away ? 1.0 : 1.5); (i ? c.g : c.h)(X, y, Z, away ? 0.55 : 0.8, away ? 0xff2a18 : 0xffe6c0, away ? 0.75 : 0.9); }); } for (const im of ims) im.instanceMatrix.needsUpdate = true; }); } yield;

  // ---- the row of small houses, their shops open, on the north side of the western arm
  { const T = track(ROW, 2), n0 = 9; let d = -6; for (let i = 0; i < n0; i++) { const h = house(i * 3 + 1, { big: true, night: 1, tall: i % 3 }), [u, s, hu, hs] = T.at(max(0, d + h.w / 2)), nu = hs, ns = -hu, back = 5.2 + h.d / 2, o = dress(h.k.mesh('house of the row', skinMat(null, { night: 0.75, on: 0.34, warm: 0.5, name: 'row' })), { tone: 0.74 }); put(o, u + hu * min(0, d + h.w / 2) - nu * back, s + hs * min(0, d + h.w / 2) - ns * back, AV + KERB, turn(nu, ns)); list.push(o); lamp(u - nu * 2.4, s - ns * 2.4, 3, 9, i % 3 ? 0xffd9a0 : 0xdfeaff, 0.9, 0, 0); const q = at(u - nu * 4.6, s - ns * 4.6); strokes.next()(q.x, AV + 3.4, q.z, 4.2, i % 3 ? 0xffcf90 : 0xcfe0ff, 0.5); d += h.w + 0.4; yield; } }

  // ---- beside the row a house of offices from the seventies; on its roof a name in lights
  { const k = new Skin(), { H } = highrise(k, { kind: 'bands', w: 35, d: 24, n: 7, fh: 7.2, g: 9, seed: 12, share: 3, bay: 3.8, pier: [0.22, 0.5], sill: [3.0, 0.6], head: 0.5, ledge: 0.1, deep: 0.7, corner: 2.6, crown: 2.4, col: 0x9a8f80, trim: 0xb5ab9c, skin: TILE }), o = new THREE.Group(); k.on(0, 9.5); k.box(0, H + 3, 0, 29, 8.2, 0.7, 0x30353a, PLAIN, { ao: 0, back: true }); for (const a of [-12, -6, 0, 6, 12]) for (const d of [0, -3]) k.box(a, H, d, 0.3, 9, 0.3, 0x4a4f54, PLAIN, { back: true });
    o.add(k.mesh('offices beside the row', skinMat(null, { night: 0.8, on: 0.42, warm: 0.5, name: 'offices' }))); const m = mesh(new THREE.PlaneGeometry(28, 7.2), sign('こもれび信託', 1024, 263, '#17305e', '#f4f1e6', 0.85), 0, H + 7.1, 10.32, false); m.name = 'name on the roof'; o.add(m); o.name = 'offices beside the row'; put(dress(o, { tone: 0.6 }), -26, 118, AV + KERB, turn(-0.663, -0.749)); list.push(o); } yield;

  // ---- a school all of glass, and at the end of the bridge a department store
  { const k = new Skin(), T = highrise(k, { kind: 'glass', w: 58, d: 32, n: 8, fh: 9.0, g: 10, seed: 5, share: 2, bay: 2.9, pier: [0.18, 0.55], sill: [0.8, 0.1], tint: 0xcfe6e2, col: 0x46565c, trim: 0xa9b8ba, crown: 4 }), o = new THREE.Group(); o.add(k.mesh('school of glass', skinMat(null, { night: 1, on: 0.5, warm: 0.12, name: 'school' }))); const nu = 0.549, ns = 0.836; for (const [text, a, y] of [['ナナホシ予備校', -12, 12.4]]) { const m = mesh(new THREE.PlaneGeometry(24, 3.4), sign(text, 1024, 145, '#f4f6f8', '#1f4c9a', 1.0), a, y, 16.6, false); m.name = 'name of the school'; o.add(m); } o.name = 'school of glass'; put(dress(o), 224, -88, AV + KERB, turn(nu, ns)); list.push(o); for (const e of [-20, 0, 20]) pools.add(224 + 0.836 * e + nu * 20, -88 - 0.549 * e + ns * 20, 12, 0xd6e6ff, 0.7); } yield;
  { const k = new Skin(), w = 88, H = 82, G = 10, FH = 9; k.dirt = 0.4; k.seed = 7;
    for (const [ry, l, o] of [[0, w, 24], [PI / 2, 48, w / 2], [-PI / 2, 48, w / 2]]) { k.on(ry, o); const n = round(l / 11), c = l / n; for (let i = 0; i < n; i++) { const a = (i + 0.5) * c - l / 2; k.pane(a, 0.6, -1.6, c - 0.7, G - 3.4, SHOP); k.box(a, 0, -1.6, c, 0.6, 0.5, 0x55595d, PANEL); k.box(a - c / 2, 0, -1.6, 0.9, G, 1.6, 0xb4b8bc, PANEL); } k.box(0, G - 2.8, -1.6, l, 2.8, 3.6, 0xc4c8cb, PANEL); k.box(0, G - 2.9, 2.0, l, 0.18, 0.3, 0xffe6b8, PLAIN); }
    for (const [ry, l, o] of [[0, w, 24], [PI / 2, 48, w / 2], [-PI / 2, 48, w / 2]]) { k.on(ry, o - 0.8); for (let f = 0; f < 8; f++) { const y = G + f * FH; k.box(0, y, 0, l, 5.2, 0.8, 0xa7a29a, PANEL); k.box(0, y + 5.2, 0, l, 0.2, 1.0, 0xd2d2ce, PLAIN); const n = round(l / 5.5); for (let i = 0; i < n; i++) k.pane((i + 0.5) * l / n - l / 2, y + 5.3, 0.1, l / n - 0.2, FH - 5.4, OFFICE, 20 + f * 40 + (i / 4 | 0)); } k.box(0, H, 0, l, 5, 0.9, 0xa7a29a, PANEL, { back: true }); }
    k.on(0, 24); k.box(-32, G, 0, 16, H - G + 9, 1.2, 0xc2beb4, PANEL); k.box(35, G, 0, 12, H - G, 1.0, 0xc2beb4, PANEL); k.box(6, G + 17, 0.1, 42, 25, 1.0, 0x14181e, PLAIN, { ao: 0, dirt: 0 }); k.pic(6, G + 18, 1.15, 40, 22.5, WIDE(3), 0.75); for (let i = 0; i < 4; i++) k.pic(-9 + i * 10.2, G + 46, 0.95, 8.2, 14.3, TALL(i * 2 + 1), 0.45); for (const a of [33, 37.4]) k.pic(a, G + 12, 1.05, 3.9, 15.6, BANNER(a > 35 ? 2 : 5), 0.55); k.on(0, 0); k.box(0, H, -6, 60, 9, 24, 0x7c8086, LOUVRE, { back: true });
    const o = new THREE.Group(); o.add(k.mesh('department store', skinMat(null, { night: 1, on: 0.55, warm: 0.5, name: 'store' }))); { const words = 'みはらし百貨店', m = once('name of the store', () => { const t = sign('', 128, 768, '#b3282c', '#ffffff', 1.0), c = t.map.image, g = c.getContext('2d'); g.fillStyle = '#b3282c'; g.fillRect(0, 0, 128, 768); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 88px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif'; [...words].forEach((s, i) => g.fillText(s, 64, 70 + i * 104)); t.map.needsUpdate = true; return t; }), q = mesh(new THREE.PlaneGeometry(9, 54), m, -32, G + 42, 25.35, false); q.name = 'name of the store'; o.add(q); }
    o.name = 'department store'; put(dress(o), 420, -7, AV + KERB, PI); list.push(o); for (let i = -3; i < 4; i++) pools.add(386, -7 + i * 13, 12, 0xffdca8, 0.8); } yield;
  pools.done(); list.push(strokes.mesh);
  const T = track(ROW, 4), P = Array.from({ length: 40 }, (_, i) => T.at(i * T.L / 39)); return { list, near: (u, s) => P.some(([a, b, hu, hs]) => { const x = u - a, z = s - b, side = x * hs - z * hu; return hypot(x, z) < 46 && side < 4; }) };
}
