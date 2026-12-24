// The round beam at the crossing behind the police station, on the west side of Shinjuku: a ring of steel over the whole of it, and all
// that a crossing needs is fixed to that: its lights, its lamps, the names of the ways. Round posts carry it, and every one of them goes
// on upward as a column of frosted glass that glows by night. Built after the real one, twice life size like all that is near the line.
//
//   const B = roundBeam({ L, skin, heads: [[-0.2, PI, 0]], signs: [[0, 'station']], posts: [0.8] });
//     B.group   its middle at 0, the nearest point of it toward -z (the angle a is 0 there and grows to the right)
//     L         { value }, how far its lamps burn: 0..1       skin   the city's skin (cityskin.js), made with night: L
//     heads     [a, ry: which way it looks, 0 ours | 1 the other street's]       signs   [a, which one of SIGNS]        posts   [a, ...]
//   B.show(0 green | 1 amber | 2 red)      ours; the other street's are red until ours are
//   B.halos     [{ x, y, z, size, colour, k: () => how bright }, ...], for Glows (rails.js)
import * as THREE from 'three';
import { Kit, craft, mesh, box, once, canvasTex, held, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { Skin, RIB, PANEL, PLAIN } from './cityskin.js';

const { sin, cos, PI, max, min, hypot, round } = Math, TAU = PI * 2, plain = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 24) => once(`post ${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
// PANELs of 2.4 m, one in four of them with a lamp in it. HIGH: how high its underside hangs; HALF: half as wide as it is; from the flat
// strip in the middle (LOW) a slanting face of white panels goes up to EDGE, over that stand the ribbed sides up to TOP
const STEP = 2.4, LAMPS = 26, N = LAMPS * 4;
export const RING = { R: N * STEP / TAU, HIGH: 9.9, HALF: 1.02, LOW: 0.25, EDGE: 0.75, TOP: 2.45, POST: 2.5 };
const { R, HIGH, HALF, LOW, EDGE, TOP, POST } = RING, FACE = '"Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';
// the point o metres outside its middle line at the angle a: [x to the left, z ahead]
export const ringAt = (a, o = 0) => [-(R + o) * sin(a), -(R + o) * cos(a)];

// a profile drawn along the ring. faces: [o0, y0, o1, y1, tone, kind, how much of the lamps' light falls there, how far above them it lies]
function bend(k, faces, col) {
  const C = new THREE.Color(col), n = N * 2; k.on(0, 0); for (const [o0, y0, o1, y1, tone, kind, g, v] of faces) { const l = hypot(o1 - o0, y1 - y0), no = (y1 - y0) / l, ny = (o0 - o1) / l, K = [kind, STEP * 4, 0.35, 1 + g]; for (let i = 0; i < n; i++) { const b = k.P.length / 3; for (const [j, o, y, w] of [[i, o0, y0, v], [i + 1, o0, y0, v], [i + 1, o1, y1, v + l], [i, o1, y1, v + l]]) { const s = (j - N) * STEP / 2, a = s / R, [x, z] = ringAt(a, o); k.v(x, HIGH + y, z, -sin(a) * no, ny, -cos(a) * no, C, tone, K, s, w); } k.I.push(b, b + 1, b + 2, b, b + 2, b + 3); } } }
// a flat piece on the slanting face at s metres along it, outside (e 1) or inside (-1): its four corners and the way it looks
function slant(s, e, w, h, out) { const a = s / R, l = hypot(HALF - LOW, EDGE), c = (HALF - LOW) / l, d = EDGE / l, n = [-sin(a), -cos(a)], [x, z] = ringAt(a, e * (HALF + LOW) / 2), t = [-cos(a), sin(a)], no = e * d, p = (i, j) => { const o = e * c * j + no * out, y = HIGH + EDGE / 2 + d * j - c * out; return [x + t[0] * i + n[0] * o, y, z + t[1] * i + n[1] * o]; }, f = e; return { P: [p(-f * w / 2, -h / 2), p(f * w / 2, -h / 2), p(f * w / 2, h / 2), p(-f * w / 2, h / 2)], N: [n[0] * no, -c, n[1] * no] }; }
const sheet = () => ({ P: [], N: [], U: [], I: [] }), put = (S, { P, N: q }, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const b = S.P.length / 3; P.forEach((p, i) => { S.P.push(...p); S.N.push(...q); S.U.push(...uv[i]); }); S.I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
const sewn = (S) => { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', S.P, 3); f('normal', S.N, 3); f('uv', S.U, 2); g.setIndex(S.I); return g; };

// ---------------------------------------------------------------- the lights: three cans side by side, a deep hood over each
const Q = 0.74, GAP = 1.13, EYE = 0.52, CASE = 0x3d4b5c, HOODC = 0x2b3643;
function hood() { return once('ring hood', () => { const P = [], I = [], m = 22, S = 2.42, r0 = 0.585, r1 = 0.555; for (let i = 0; i <= m; i++) { const q = (i / m * 2 - 1) * S, c = cos(q / 2) ** 1.4, z1 = 0.30 + 0.92 * c; for (const [r, z] of [[r0, 0.16], [r0, z1], [r1, z1], [r1, 0.16]]) P.push(sin(q) * r, cos(q) * r, z); if (i) for (let j = 0; j < 3; j++) { const b = i * 4 + j, a = b - 4; I.push(a, a + 1, b, b, a + 1, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; }); }
function lights(k) {
  k.add(box(GAP * 2 + 1.16, 1.12, 0.30, 0.14), CASE, METAL, 0, 0, -0.20); k.add(plain(GAP * 2 + 0.7, 0.66, 0.16), CASE, METAL, 0, 0, -0.42);
  for (let i = -1; i < 2; i++) { k.add(cyl(0.60, 0.60, 0.42, 26).clone().rotateX(PI / 2), CASE, METAL, i * GAP, 0, 0); k.add(new THREE.TorusGeometry(0.565, 0.035, 6, 26), 0x5c6d80, METAL, i * GAP, 0, 0.20); k.add(hood(), HOODC, FLAT, i * GAP, 0, 0); } }
const lens = () => once('ring lens', () => canvasTex(128, 128, (g) => { g.fillStyle = '#6e6e6e'; g.fillRect(0, 0, 128, 128); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const x = (i + (j & 1) / 2) * 9, y = j * 7.8; if (hypot(x, y) > 61) continue; const c = g.createRadialGradient(63 + x, 62 + y, 0.5, 64 + x, 64 + y, 5.2); c.addColorStop(0, '#fff'); c.addColorStop(0.5, '#dcdcdc'); c.addColorStop(1, '#707070'); g.fillStyle = c; g.beginPath(); g.arc(64 + x, 64 + y, 4.7, 0, 7); g.fill(); } }));

// ---------------------------------------------------------------- the names of the ways: grey plates, dark letters. [width, height] in metres, then what is drawn
const DPM = 150, INK = '#232c36', ARROW = { up: 0, right: PI / 2, left: -PI / 2 };
const line = (g, a, b, w, h) => { g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `600 ${h * 0.50}px ${FACE}`; g.fillText(a, h * 0.12, h * 0.36, w - h * 0.2); g.font = `600 ${h * 0.26}px ${FACE}`; g.fillText(b, h * 0.12, h * 0.79, w - h * 0.2); };
const arrow = (g, way, s) => { g.save(); g.translate(s / 2, s / 2); g.rotate(ARROW[way]); g.strokeStyle = INK; g.lineWidth = s * 0.085; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(0, s * 0.33); g.lineTo(0, -s * 0.27); g.moveTo(-s * 0.25, -s * 0.03); g.lineTo(0, -s * 0.29); g.lineTo(s * 0.25, -s * 0.03); g.stroke(); g.restore(); };
const PLATES = { up: [0.78, 0.78, (g, w, h) => arrow(g, 'up', h)], left: [0.78, 0.78, (g, w, h) => arrow(g, 'left', h)], right: [0.78, 0.78, (g, w, h) => arrow(g, 'right', h)],
  station: [1.92, 0.78, (g, w, h) => line(g, '新宿駅', 'Shinjuku Sta.', w, h)], ome: [2.86, 0.78, (g, w, h) => line(g, '青梅街道方面', 'To Ome-kaido Ave.', w, h)], koshu: [2.86, 0.78, (g, w, h) => line(g, '甲州街道方面', 'To Koshu-kaido Ave.', w, h)], here: [2.50, 0.70, (g, w, h) => line(g, '新宿警察署裏', 'Shinjuku Police Sta.', w, h)], street: [1.70, 0.70, (g, w, h) => line(g, '北通り', 'Kita-dori', w, h)] };
// what stands together: [plate, metres along, metres up from the foot of the side], ...
export const SIGNS = { ways: [['up', -1.62, 1.24], ['station', -0.24, 1.24], ['left', -1.62, 0.42], ['ome', 0.24, 0.42]], koshu: [['koshu', -0.42, 0.80], ['right', 1.44, 0.80]], here: [['here', 0, 0.80]], street: [['street', 0, 0.80]] };
function atlas() { return once('ring signs', () => { let x = 0, y = 0, row = 0; const W = 1024, H = 512, at = {}; for (const [n, [w, h]] of Object.entries(PLATES)) { const a = round(w * DPM), b = round(h * DPM); if (x + a + 4 > W) { x = 0; y += row + 4; row = 0; } at[n] = [x, y, a, b]; x += a + 4; row = max(row, b); } const t = canvasTex(W, H, (g) => { g.fillStyle = '#a4a8aa'; g.fillRect(0, 0, W, H); for (const n in at) { const [x, y, w, h] = at[n]; g.save(); g.translate(x, y); g.fillStyle = '#a9adaf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b9093'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); PLATES[n][2](g, w, h); g.restore(); } }); t.anisotropy = 8; return { t, uv: (n) => { const [x, y, w, h] = at[n], u0 = x / W, u1 = (x + w) / W, v1 = 1 - y / H, v0 = 1 - (y + h) / H; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; } }; }); }

// ---------------------------------------------------------------- the glass of the columns: dim teal by day, by night a flame in the middle of every piece
const CELLS = 7, CELL = 1.34, BASE = TOP + 1.05;
const frost = () => once('ring glass', () => canvasTex(64, 128, (g) => { const c = g.createLinearGradient(0, 0, 64, 0); c.addColorStop(0, '#5e7680'); c.addColorStop(0.18, '#a9bfc4'); c.addColorStop(0.45, '#6f8790'); c.addColorStop(0.8, '#8fa7ad'); c.addColorStop(1, '#5e7680'); g.fillStyle = c; g.fillRect(0, 0, 64, 128); const d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, 'rgba(20,32,40,0.75)'); d.addColorStop(0.2, 'rgba(20,32,40,0.1)'); d.addColorStop(0.8, 'rgba(20,32,40,0.05)'); d.addColorStop(1, 'rgba(20,32,40,0.6)'); g.fillStyle = d; g.fillRect(0, 0, 64, 128); }));
const flame = () => once('ring flame', () => canvasTex(32, 128, (g) => { const d = g.createLinearGradient(0, 0, 0, 128); for (let i = 0; i <= 16; i++) { const t = i / 16, k = Math.exp(-(((t - 0.52) / 0.24) ** 2)); d.addColorStop(t, `rgb(${round(255 * min(1, 0.26 + k))},${round(255 * min(1, 0.13 + 0.86 * k))},${round(255 * min(1, 0.045 + 0.66 * k * k))})`); } g.fillStyle = d; g.fillRect(0, 0, 32, 128); }));

const GREEN = 0x17f0d0, AMBER = 0xffb52e, RED = 0xff3a2c, COL = [GREEN, AMBER, RED], DIM = [0x16302f, 0x2b2416, 0x2c1512];
export function roundBeam({ L, skin, heads = [], signs = [], posts = [] }) {
  const group = new THREE.Group(), halos = [], add = (o, name) => { o.name = name; o.userData.hangs = 'over the crossing'; group.add(o); return o; }, st = held({ s: 0 }); group.name = 'the round beam';
  // ---- the ring
  const k = new Skin(), h = HALF, W = 0xaeb6be, D = 0x8a8c8b; bend(k, [[LOW, 0, h, EDGE, 1, PANEL, 0.62, 0.02], [-h, EDGE, -LOW, 0, 1, PANEL, 0.62, 0.02], [-LOW, 0, LOW, 0, 0.8, PLAIN, 0.5, 0]], W); bend(k, [[h, EDGE + 0.07, h, TOP, 1, RIB, 0.16, 0.5], [-h, TOP, -h, EDGE + 0.07, 1, RIB, 0.16, 0.5]], D);
  bend(k, [[h, EDGE, h - 0.05, EDGE + 0.035, 0.3, PLAIN, 0, 0], [h - 0.05, EDGE + 0.035, h, EDGE + 0.07, 0.3, PLAIN, 0, 0], [-h + 0.05, EDGE + 0.035, -h, EDGE, 0.3, PLAIN, 0, 0], [-h, EDGE + 0.07, -h + 0.05, EDGE + 0.035, 0.3, PLAIN, 0, 0]], D);
  bend(k, [[h, TOP, h + 0.05, TOP + 0.02, 1, PLAIN, 0, 0], [h + 0.05, TOP + 0.02, h + 0.05, TOP + 0.10, 1.3, PLAIN, 0, 0], [h + 0.05, TOP + 0.10, -h - 0.05, TOP + 0.10, 0.9, PLAIN, 0, 0], [-h - 0.05, TOP + 0.10, -h - 0.05, TOP + 0.02, 1.3, PLAIN, 0, 0], [-h - 0.05, TOP + 0.02, -h, TOP, 1, PLAIN, 0, 0]], 0xb7bbbc);
  // what is let into its panels: a lamp in every fourth, in some of the others a small dark flap
  const glass = sheet(), C = new THREE.Color(), flat = (q, col) => { const b = k.P.length / 3; C.set(col); q.P.forEach(([x, y, z], i) => k.v(x, y, z, ...q.N, C, 1, [PLAIN, 3, 0, 1], i, 0)); k.I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let i = 0; i < N; i++) { const s = (i + 0.5) * STEP - N * STEP / 2, lamp = (i - N / 2) % 4 === 0, flap = [1, 3].includes((i + 400 - N / 2) % 4) && (i * 7) % 5 !== 1; for (const e of [1, -1]) { if (lamp) { flat(slant(s, e, 1.98, 0.78, 0.012), 0x59636b); put(glass, slant(s, e, 1.80, 0.60, 0.024)); } else if (flap) { flat(slant(s, e, 0.98, 0.42, 0.012), 0x79828a); flat(slant(s, e, 0.80, 0.27, 0.022), 0x18222c); } } if (lamp) { const [x, z] = ringAt(s / R, (HALF + LOW) / 2); if (Math.abs(s / R) < 1.3) halos.push({ x, y: HIGH + EDGE / 2 - 0.1, z, size: 2.7, colour: 0xffb478, k: () => 0.34 * L.value }); } }
  const ring = add(k.mesh('the round beam', skin), 'the round beam'); ring.castShadow = true;
  const lit = new THREE.MeshBasicMaterial({ color: 0xffffff }), warm = new THREE.Color(2.7, 1.85, 1.05), cold = new THREE.Color(0.028, 0.075, 0.088), g1 = add(new THREE.Mesh(sewn(glass), lit), 'lamps under the beam'); g1.userData.hangs = 'on the beam';
  // ---- the posts, and what holds the ring to them
  const kit = new Kit(17), METALC = 0x4b5866, col = sheet(), seg = 18;
  for (const a of posts) { const [x, z] = ringAt(a, POST), H = HIGH + BASE; kit.at(x, 0, z, { ry: a + PI }, () => { kit.add(cyl(0.50, 0.62, H), METALC, METAL, 0, H / 2, 0); kit.add(cyl(0.80, 0.84, 0.5), METALC, METAL, 0, 0.25, 0); for (const y of [HIGH + EDGE + 0.02, HIGH + TOP - 0.12]) kit.add(cyl(0.64, 0.64, 0.24), 0x5a6978, METAL, 0, y, 0);
      kit.add(plain(1.10, TOP - EDGE - 0.34, POST - HALF + 0.1), METALC, METAL, 0, HIGH + (EDGE + TOP) / 2, -(POST - HALF) / 2); kit.add(plain(1.36, 0.14, POST - HALF - 0.2), 0x5a6978, METAL, 0, HIGH + TOP - 0.12, -(POST - HALF) / 2); kit.add(plain(1.5, TOP - EDGE, 0.12), 0x5a6978, METAL, 0, HIGH + (EDGE + TOP) / 2, -(POST - HALF) + 0.06);
      for (let i = 0; i <= CELLS; i++) kit.add(cyl(0.56, 0.56, i && i < CELLS ? 0.15 : 0.34), METALC, METAL, 0, H + i * CELL, 0); for (let i = 0; i < 4; i++) { const t = i * PI / 2 + 0.5; kit.add(plain(0.09, CELLS * CELL, 0.05), METALC, METAL, sin(t) * 0.50, H + CELLS * CELL / 2, cos(t) * 0.50, { ry: t }); } });
    for (let i = 0; i < CELLS; i++) { for (let j = 0; j < seg; j++) { const p = j / seg * TAU, q = (j + 1) / seg * TAU, y = H + i * CELL, b = col.P.length / 3; for (const [t, u, v] of [[p, 0, 0], [q, 1, 0], [q, 1, 1], [p, 0, 1]]) { col.P.push(x + sin(t) * 0.47, y + v * CELL, z + cos(t) * 0.47); col.N.push(sin(t), 0, cos(t)); col.U.push((j + u) / seg * 2, v); } col.I.push(b, b + 1, b + 2, b, b + 2, b + 3); } halos.push({ x, y: H + (i + 0.5) * CELL, z, size: 2.5, colour: 0xffb263, k: () => 0.42 * L.value }); } }
  const column = new THREE.MeshStandardMaterial({ map: frost(), roughness: 0.38, emissive: 0xffffff, emissiveMap: flame(), emissiveIntensity: 0 }); if (posts.length) add(new THREE.Mesh(sewn(col), column), 'columns of light').userData.hangs = 'on its post';
  // ---- the lights
  const eyes = []; for (const [a, ry, other = 0] of heads) { const [bx, bz] = ringAt(a), n = [-sin(a), -cos(a)], f = [sin(ry), cos(ry)], e = n[0] * f[0] + n[1] * f[1] < 0 ? -1 : 1, d = HALF + 1.02, x = bx + n[0] * e * d, z = bz + n[1] * e * d, y = HIGH + 1.62;
    kit.at(x, y, z, { ry, s: Q }, () => { lights(kit); for (const q of [-0.36, 0.36]) kit.add(plain(0.15, 0.62, 0.30), CASE, METAL, q, -0.62, -0.42); }); kit.at(bx + n[0] * e * (HALF + 0.34), y - 0.70, bz + n[1] * e * (HALF + 0.34), { ry: Math.atan2(n[0] * e, n[1] * e), s: Q }, () => { kit.add(plain(1.05, 0.22, 1.10), CASE, METAL, 0, 0, 0.0); kit.add(plain(1.3, 0.62, 0.10), CASE, METAL, 0, 0.1, -0.40); });
    for (let i = 0; i < 3; i++) { const p = (i - 1) * GAP * Q; eyes.push({ i, other, x: x + cos(ry) * p + f[0] * 0.18 * Q, y, z: z - sin(ry) * p + f[1] * 0.18 * Q, ry, f }); } }
  const o = add(craft(kit.geo(0)), 'posts and lights'); o.castShadow = true;
  const eye = new THREE.InstancedMesh(once('ring eye', () => new THREE.CircleGeometry(EYE * Q, 30)), new THREE.MeshBasicMaterial({ map: lens() }), max(1, eyes.length)), M = new THREE.Matrix4(), c = new THREE.Color(); eye.count = eyes.length; eyes.forEach((q, i) => { eye.setMatrixAt(i, M.makeRotationY(q.ry).setPosition(q.x, q.y, q.z)); eye.setColorAt(i, c.setHex(0)); }); eye.instanceColor.setUsage(THREE.DynamicDrawUsage); add(eye, 'the lamps of the lights').userData.hangs = 'on the beam';
  const burns = (q) => (q.other ? (st.s === 2 ? 0 : 2) : st.s) === q.i; for (const q of eyes) halos.push({ x: q.x + q.f[0] * 0.4, y: q.y, z: q.z + q.f[1] * 0.4, size: 3.4, colour: COL[q.i], k: () => burns(q) ? 0.16 + 0.80 * L.value : 0 });
  // ---- the names
  if (signs.length) { const T = atlas(), S = sheet(), b = new Kit(18); for (const [a, which, e = 1] of signs) { const n = [-sin(a) * e, -cos(a) * e], t = [-cos(a) * e, sin(a) * e], [x, z] = ringAt(a, e * (HALF + 0.10)); for (const [name, along, up] of SIGNS[which]) { const [w, h] = PLATES[name], y = HIGH + EDGE + 0.07 + up, X = x + t[0] * along, Z = z + t[1] * along, p = (i, j) => [X + t[0] * i, y + j, Z + t[1] * i]; b.at(X, y, Z, { ry: Math.atan2(n[0], n[1]) }, () => b.add(plain(w + 0.05, h + 0.05, 0.09), 0xb4b9bb, METAL, 0, 0, -0.055)); put(S, { P: [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)], N: [n[0], 0, n[1]] }, T.uv(name)); } }
    add(craft(b.geo(0)), 'plates'); add(new THREE.Mesh(sewn(S), new THREE.MeshStandardMaterial({ map: T.t, roughness: 0.55 })), 'names of the ways'); }
  const was = held({ s: -1, l: -1 });
  return { group, halos, show(s) { st.s = s; }, get state() { return st.s; },
    update() { const l = L.value; if (l !== was.l) { lit.color.copy(cold).lerp(warm, l); column.emissiveIntensity = 3.4 * l; } if (l !== was.l || st.s !== was.s) { eyes.forEach((q, i) => eye.setColorAt(i, burns(q) ? c.setHex(COL[q.i]).multiplyScalar(1.5 + 2.1 * l) : c.setHex(DIM[q.i]).multiplyScalar(0.9))); eye.instanceColor.needsUpdate = true; was.l = l; was.s = st.s; } } };
}
