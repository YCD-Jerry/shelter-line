// Before the day begins, years later. The line runs over his long table by the window, as small as a pencil stroke: his things
// stand there as big as houses, he leans over them against the first light and looks into his empty hand. All over the table
// lie the sheets he keeps drawing and cannot explain. Every tap draws one: always the same place, a round lake, a gate, a
// school on a hill, and somebody with a red cord in her hair. Everything is pencil grey, only the red is a colour.
import * as THREE from 'three';
import { Kit, craftMat, mesh, box, rbox, rboxLite, held, tween, once, rng, glow, METAL, WOOD, PAPER, PAINT as FLAT } from 'models/core.js';
import { Desk, Pics, armLamp, books, calendar, can, cardModel, fileBox, lying, mug, netChair, notes, penCup, phone, pile, potPlant, roll, roundClock, rubber, ruler, sharpener, speaker, triangle } from 'models/study.js';
import { groundMat } from 'engine/ground.js';
import { corners, PI } from 'places/land.js';
import { frame } from 'places/tokyoparts.js';
import { Blocks } from 'places/skyline.js';
import { docomo } from 'places/landmarks.js';
import { indoor } from 'places/indoor.js';
import { distToPath } from 'engine/path.js';
import { SHEETS, PINNED, TOWER, VIEW, LAKE, GATE, TOWN, FIELD, GIRL, ROAD } from 'places/sketches.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';
import { POSES, rest } from 'places/duo.js';

// he sits at the end of the table and looks into his open hand (made to be seen from the waist up, from his right)
POSES.palm = { him: { lean: 0.10, side: 0, twist: 0.08, head: [0.47, -0.24, 0.05], armR: { u: [-0.24, -0.74, 0.62], f: [0.20, -0.02, 0.98], h: [0.10, 0.34, 0.93], n: [-0.52, 0.76, -0.36], k: 'spread' }, armL: { u: [0.24, -1, 0.10], f: [-0.40, -0.10, 0.92], h: [-0.75, -0.06, 0.66], n: [0, -1, 0.05], k: 'flat' }, ...rest(1, false, 0.06) } };

// ---------------------------------------------------------------- the sheets (what is on them: places/sketches.js)
// flat where the line runs; elsewhere now and then one corner stands up a little
const GEO = (c = 0) => once('a sheet' + c, () => { const g = new THREE.PlaneGeometry(1, 0.7, c ? 14 : 1, c ? 10 : 1), p = g.attributes.position; if (c) { const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1; for (let i = 0; i < p.count; i++) { const t = Math.max(0, (p.getX(i) * sx * 0.8 + p.getY(i) * sy - 0.36) / 0.4); p.setZ(i, 0.075 * t * t); } g.computeVertexNormals(); } return g.rotateX(-PI / 2); });
// k: how much of it is drawn; from: where the pencil starts, on the sheet
function paper(L, n, order, done = 0, curl = 0) {
  const k = held({ value: done }), from = { value: new THREE.Vector2(0, 0) }, m = new THREE.MeshStandardMaterial({ map: SHEETS[n], roughness: 0.95 }); m.customProgramCacheKey = () => 'his sheets';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uK: k, uFrom: from }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK; uniform vec2 uFrom;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec2 q = (vMapUv - 0.5) * vec2(1.0, 0.7); float st = fract(sin(floor(dot(q, vec2(0.81, 0.58)) * 70.0) * 12.9898) * 43758.5453), d = length(q - uFrom) + 0.13 * st, a = smoothstep(uK * 1.55, uK * 1.55 - 0.10, d); vec2 e = min(vMapUv, 1.0 - vMapUv) * vec2(1.0, 0.7); vec3 bare = vec3(0.855, 0.815, 0.745); diffuseColor.rgb = mix(bare, diffuseColor.rgb, a); diffuseColor.rgb *= 0.80 + 0.20 * smoothstep(0.0, 0.004, min(e.x, e.y)); }`); };
  const o = new THREE.Mesh(GEO(curl), L.lit(m)); o.receiveShadow = true; o.castShadow = curl > 0; o.renderOrder = 0.1 + order * 0.001; o.name = 'a sheet'; return { o, k, from };
}
// do two sheets lie over each other? (x, z: the middle; a: how it is turned; w: how wide, 0.7 of it high)
const covers = (p, q) => { const ax = [p, q].flatMap(o => [[Math.cos(o.a), -Math.sin(o.a)], [Math.sin(o.a), Math.cos(o.a)]]), half = (o, [x, z]) => o.w * (0.5 * Math.abs(x * Math.cos(o.a) - z * Math.sin(o.a)) + 0.35 * Math.abs(x * Math.sin(o.a) + z * Math.cos(o.a))); return ax.every(n => Math.abs((p.x - q.x) * n[0] + (p.z - q.z) * n[1]) < half(p, n) + half(q, n)); };
const TOP = '{ vec2 q = vec2(p.x + p.y, p.y - p.x) * 0.70711; float w = floor(q.y / 5.4), id = gH(vec2(w, 3.0)); q.x += id * 40.0; float g = gN(vec2(q.x * 0.10, q.y * 1.5 + 1.6 * gN(q * 0.06))), h = gN(vec2(q.x * 0.5, q.y * 9.0)); c *= 0.80 + 0.12 * id + 0.24 * g + 0.10 * h; c = mix(c, c * vec3(0.72, 0.60, 0.50), 0.5 * smoothstep(0.62, 0.86, g)); float j = fract(q.y / 5.4) * 5.4; c *= 1.0 - 0.45 * gLine(min(j, 5.4 - j), 0.035); rough = 0.36 + 0.2 * h; }';

// ---------------------------------------------------------------- the room. One of his metres is 30 of ours; the models of study.js are made in decimetres
const DM = 3, FLOOR = -21.6, CEIL = 50;
export function* flat(W, B0, B1, { seed = 6 } = {}) {
  const r = rng(seed), F = frame(W, B0 + 3.2, B1, { room: 2.6, least: 6 }), { at, put, len, RY, left, right } = F, p0 = at(0, 0); let FAR = 0, NEAR = 0; for (let u = -24; u < len + 6; u += 3) { FAR = Math.max(FAR, right(u)); NEAR = Math.max(NEAR, left(u)); }
  // along the wall, from right to left: the door, the desk's shelf with the lamp, a bare wall full of drawings, the window; at the far end he sits. (len: about 90)
  const WALL = FAR + 4.5, EDGE = NEAR + 2.4, END = len + 10, SIDE = len + 38, RIGHT = -60, WIN = [len - 28, len + 28, 3, 33], HUT = [-8, 24, 9, 19];         // HUT: from, to, deep, high
  const LAMP = [10, 14.2, WALL - 12.2], L = indoor({ at: [p0.x, p0.z], ry: RY, wall: WALL, pane: WIN, sky: 0xbfd4f0, haze: 0xf6e6d2, k: 1.5, amb: 0.62, lamps: [{ at: LAMP, to: [7, 0, WALL - 17], colour: 0xffa95a, k: 4.2, reach: 12, cone: 0.34 }, { at: [6, 0.5, WALL - 13], to: [8, 20, WALL], colour: 0xffa565, k: 0.75, reach: 15, cone: -0.1 }, { at: [len, 0.5, 0], to: [len, 20, 4], colour: 0xffe4c4, k: 0.55, reach: 26, cone: -0.1 }], boards: [HUT[0], HUT[1]].map(u => ({ u, y0: 0, y1: HUT[3], s0: WALL - HUT[2], s0top: WALL - 5.2, s1: WALL })) }), G = { F, L, WALL, WIN, HUT, END, SIDE, FLOOR, CEIL };
  W.window(at((WIN[0] + WIN[1]) / 2, WALL).x, at((WIN[0] + WIN[1]) / 2, WALL).z, RY + PI / 2, { width: WIN[1] - WIN[0], height: WIN[3], sill: WIN[2], name: 'his window', wide: 170, paint: sunlit });
  const set = (o, u, s, y = 0, a = 0) => { put(o, u, s, y, PI / 2 + a); return o; };                              // (a model looks along its +z: into the room; its x runs to the right along the wall, against the way)
  // ---- the table top, along the whole wall
  const top = mesh(new THREE.PlaneGeometry(WALL + EDGE, END - RIGHT).rotateX(-PI / 2), L.lit(groundMat(TOP, { colour: 0xb98a5c, name: 'his table' })), 0, 0, 0, false); top.receiveShadow = true; top.name = 'table'; put(top, (END + RIGHT) / 2, (WALL - EDGE) / 2); for (const o of [way(W, B0, B1, { kind: 'asphalt', line: 0xf2b431, half: 0.72, y: 0.03 })].flat()) if (o?.material) o.material = L.lit(twin(o.material));
  { const k = new Kit(21); k.add(rbox((END - RIGHT) / DM, 0.42, 0.34, 0.06), 0xb5885a, WOOD, 0, -0.213, 0); const o = L.mesh(k.geo(0)); o.scale.setScalar(DM); o.name = 'edge of the table'; set(o, (END + RIGHT) / 2, -EDGE); const q = new Kit(22); q.add(rbox((WALL + EDGE) / DM, 0.42, 0.34, 0.06), 0xb5885a, WOOD, 0, -0.213, 0); const e = L.mesh(q.geo(0)); e.scale.setScalar(DM); e.name = 'end of the table'; put(e, END, (WALL - EDGE) / 2, 0, 0); }
  yield; shell(W, G, set); yield; for (const _ of outside(W, G, seed)) yield;
  // ---- his sheets, all over the table: the ones under the line are bare until it comes
  // (no two sheets that touch lie at one height: the graphics card could not tell which is on top, and they would shimmer. Those under the line, 10.5 wide, lie over the others; no corner stands up under another sheet)
  const all = []; let order = 0; const lay = (u, s, turn, w, done, n = Math.floor(r() * 6), curl = 0) => { const p = paper(L, n, order++, done, curl), q = at(u, s); p.o.scale.set(w, w, w); p.x = q.x; p.z = q.z; p.a = RY + PI / 2 + turn; p.w = w; const by = all.filter(o => covers(o, p)); p.up = w === 10.5 ? 3 : 0; while (by.some(o => o.up === p.up)) p.up++; for (const o of by) { const q = o.up < p.up ? o : p; q.o.geometry = GEO(0); q.o.castShadow = false; } W.add(p.o, q.x, q.z, { y: 0.005 + 0.005 * p.up, ry: p.a }); all.push(p); return p; };
  for (let u = -22; u < END - 8; u += 6.4) for (const s of [-1, 1]) { const U = u + r() * 3, S = s > 0 ? Math.min(WALL - 6, right(u) + 1 + r() * 4) : Math.max(-EDGE + 4, -left(u) - 1 - r() * 3.5), w = 8 + r() * 2.5, c = 1 + Math.floor(r() * 3); lay(U, S, (r() - 0.5) * 1.3, w, r() < 0.78 ? 1 : 0, undefined, r() < 0.6 && distToPath(at(U, S).x, at(U, S).z) > w * 0.66 ? c : 0); }
  const T = corners(B0 + 0.3, B1); let last = null; T.forEach((q, i) => { const u = (q.x - p0.x) * Math.sin(RY) + (q.z - p0.z) * Math.cos(RY), s = -(q.x - p0.x) * Math.cos(RY) + (q.z - p0.z) * Math.sin(RY); if (last === null || u - last.u > 4.6) { last = { u, p: lay(u + 1.2, s * 0.6 + (i % 2 ? 0.9 : -0.9), (r() - 0.5) * 0.5, 10.5, 0, [LAKE, GATE, GIRL, TOWN, ROAD, FIELD][all.n = ((all.n ?? -1) + 1) % 6]), n: 0 }; last.p.steps = 0; } const p = last.p, step = ++p.steps, dx = q.x - p.x, dz = q.z - p.z; if (step === 1) p.from.value.set((dx * Math.cos(p.a) - dz * Math.sin(p.a)) / p.w, -(dx * Math.sin(p.a) + dz * Math.cos(p.a)) / p.w);
    W.onTap(q.beat, () => { const a = p.k.value, b = step >= p.steps ? 1 : step / p.steps; tween(0.9, (t) => { p.k.value = a + (b - a) * (1 - (1 - t) ** 3); }); }); }); yield;
  // ---- what stands on it. x runs along the wall to the right, z into the room, in decimetres; the way keeps 1.92 m clear of everything
  const shades = [], stand = (name, u, s, a, f, { y = 0, solid = false, seed = 1 } = {}) => { const d = new Desk(seed), extra = f(d), o = d.mesh(L, name); if (extra?.isObject3D) o.add(extra); o.scale.setScalar(DM); put(o, u, s, y, PI / 2 + a, { solid }); if (y === 0) { const c = Math.cos(a), n = Math.sin(a); for (const b of d.box) if (b.y < 0.3) shades.push({ u: u - DM * (b.x * c + b.z * n), s: s - DM * (b.z * c - b.x * n), a: -(a + b.a), w: b.w * DM, d: b.d * DM, h: b.h * DM, y: b.y * DM }); } return o; };
  for (const _ of things(W, G, stand)) yield; pictures(G, put, L); taped(G, put, L); curtains(W, G, set); yield;
  yield* L.settle({ u0: -24, u1: END, s0: -EDGE, s1: WALL }, shades);
  motes(W, { colour: 0xffeccc, seed: 4, size: 0.06, op: 0.6, drift: [0.1, 0.05, 0.05] }); return { at, len, WALL, BACK: WALL, RY, END, FLOOR, L };
}
// ---------------------------------------------------------------- his things
function* things(W, { L, WALL, WIN, HUT, END, SIDE, FLOOR }, stand) {
  const up = 3.39, mid = (HUT[0] + HUT[1]) / 2;
  // the shelf on the desk with everything in it, and the lamp whose clamp sits beside it
  stand('the shelf', mid, WALL - 0.1, 0, (d) => { hutch(d); const r = d.r;
    books(d, 2.35, 5.1, { z: 2.55, h: 2.75, least: 1.9, full: 0.86, from: 0 }); d.at(-5.1, 0, 2.6, {}, () => { fileBox(d, 0x55657a); }); for (const [i, c] of [[1, 0x8f3f3a], [2, 0x55657a]]) d.at(-5.1 + 0.46 + i * 0.93, 0, 2.55 + 0.05 * i, {}, () => fileBox(d, c)); d.at(-0.95, 0, 1.6, {}, () => { pile(d, 0, 0, 4, { ry: 0.06, from: 17, cover: 5 }); }); d.at(1.35, 0, 2.55, { ry: 0.35 }, () => mug(d));
    d.at(0, up, 0, {}, () => { books(d, -5.05, -1.9, { z: 1.95, h: 2.5, least: 1.8, full: 0.9, from: 9 }); d.at(-1.05, 0, 1.2, { ry: 0.12 }, () => roundClock(d)); d.at(0.2, 0, 1.3, {}, () => { pile(d, 0, 0, 3, { ry: -0.08, from: 24, cover: 3, w: 1.3, h: 1.8 }); }); books(d, 1.4, 3.7, { z: 1.9, h: 2.35, least: 1.7, full: 0.9, from: 20 }); d.at(4.45, 0, 1.75, {}, () => speaker(d)); });
    for (const [x, y, n, a] of [[0.35, 1.75, 2, 0.05], [1.2, 2.0, 0, -0.06], [0.2, 2.65, 3, -0.04]]) d.at(x, y, 0.1, { rz: a, rx: PI / 2 }, () => notes(d, n)); });
  yield;
  stand('his lamp', HUT[1] + 1.9, WALL - 10.4, 0, (d) => armLamp(d, [2.35, 3.75, 0.1], [5.15, 5.65, 0.35], [6.6, 0, 2.2]));
  // by the wall: books with the pencils beside them, the model he makes to be taken on, rolls of plans
  stand('a pile of books', 29.6, WALL - 5.2, 0, (d) => { pile(d, 0, 0, 6, { ry: 0.10, from: 3, cover: 1 }); }, { seed: 5 }); stand('his pencils', 35.6, WALL - 3.2, 0, (d) => penCup(d), { seed: 6 }); yield;
  stand('a house of card', 43.2, WALL - 5.0, 0.10, (d) => cardModel(d), { seed: 7, solid: true }); yield;
  stand('rolls of plans', 57.6, WALL - 1.5, 0, (d) => { roll(d, 4.6); d.at(0.35, 0, 0.5, { ry: 0.05 }, () => roll(d, 3.9, { band: 0xb8503f })); d.at(0.1, 0.36, 0.25, { ry: -0.03 }, () => roll(d, 4.2, { band: 0x5f7d6a })); }, { seed: 8 });
  // on the sill, in the light
  stand('a plant', WIN[0] + 5.5, WALL + 0.1, 0, (d) => potPlant(d), { y: WIN[2] + 0.05, seed: 9 }); stand('a can of coffee', WIN[0] + 10.6, WALL - 0.2, 0.7, (d) => can(d), { y: WIN[2] + 0.05, seed: 10 });
  // where he works: his cup, what he sharpened, what he rubbed out
  stand('his cup', END - 3.6, 12.8, -0.5, (d) => mug(d, { c: 0x46617e, pic: null }), { seed: 11, solid: true }); stand('by his hand', END - 12, 11.6, 0, (d) => { sharpener(d); d.at(-1.5, 0, -0.5, { ry: 0.5 }, () => rubber(d)); lying(d, 0.6, 0.5, 0.22); lying(d, 0.9, 0.95, -0.12, { c: 0x2f5f86 }); }, { seed: 12 });
  // on this side of the line everything lies flat
  stand('his phone', 21.5, -13.0, -0.28, (d) => phone(d), { seed: 13 }); stand('two pencils', 33, -12.2, 0, (d) => { lying(d, -0.5, 0, 0.35, { c: 0x2f5f86 }); lying(d, -0.9, 0.3, 0.2); d.at(-2.6, 0, 0.1, { ry: 0.9 }, () => rubber(d)); }, { seed: 14 }); stand('his triangle', 63, -4.5, 0.55, (d) => { triangle(d); d.at(-0.2, 0, 1.1, { ry: -0.5 }, () => ruler(d)); }, { seed: 15 }); yield;
  // behind him: the chair, and against the end wall the low blue bookcase
  stand('his chair', END + 9.5, 6, PI / 2, () => netChair(L), { y: FLOOR });
  stand('the blue bookcase', SIDE - 0.2, -2, PI / 2, (d) => { const C = 0x9aa3a6, W0 = 10, H = 9, D = 2.7; for (const e of [-1, 1]) d.add(box(0.2, H, D, 0.03), C, FLAT, e * (W0 / 2 - 0.1), H / 2, D / 2); for (const y of [0.4, 3.2, 6.0, H - 0.1]) d.add(box(W0 - 0.4, 0.2, D, 0.02), C, FLAT, 0, y, D / 2); d.add(box(W0, H, 0.06, 0.01), 0x7d878b, FLAT, 0, H / 2, 0.03); d.add(box(W0 + 0.1, 0.12, D + 0.1, 0.03), 0xaab3b5, FLAT, 0, H + 0.02, D / 2); let n = 0; for (const y of [0.5, 3.3, 6.1]) { books(d, -W0 / 2 + 0.3, -0.4 - n, { y, z: D - 0.35, h: 2.4, least: 1.8, full: 0.8, from: n * 9 }); books(d, 0.6 + n * 0.5, W0 / 2 - 0.4, { y, z: D - 0.4, h: 2.4, least: 1.7, full: 0.8, from: 12 + n * 7 }); n++; } d.at(-3.2, H + 0.08, 1.3, {}, () => pile(d, 0, 0, 4, { from: 8, cover: 2 })); d.at(-1.0, H + 0.08, 1.4, {}, () => pile(d, 0, 0, 2, { from: 14, cover: 6, ry: 0.2 })); d.at(2.6, H + 0.08, 1.3, {}, () => calendar(d)); }, { y: FLOOR, seed: 21 }); yield;
}
// what he has pinned up: the towers of the city in the bare piece of wall between the lamp and the window, more of them behind him
function pictures({ WALL, WIN, SIDE }, put, L) {
  const p = new Pics(1024, 716), sh = new Pics(128, 128), k = new Kit(51), r = rng(12), M = new THREE.Matrix4(), S = new THREE.Matrix4(), one = (x, y, w, rect, side = 0) => { const h = w * rect[3] / rect[2], a = (r() - 0.5) * 0.05, c = 0.25 + 0.55 * r(), d = r() < 0.5 ? 1 : -1, bend = (u, v) => 0.05 + c * Math.max(0, v - 0.55 + 0.35 * d * (u - 0.5)) ** 2 * 3 + 0.05 * Math.sin(u * PI); M.makeRotationZ(a).setPosition(x, y, 0.06 + side); p.add(M, w, h, rect, { nu: 8, nv: 8, bend }); S.makeRotationZ(a).setPosition(x + 0.28, y - 0.34, 0.03); sh.add(S, w + 1.1, h + 1.1, [0, 0, 128, 128]); k.add(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 12).rotateX(PI / 2), 0xdfe3e6, METAL, x - Math.sin(a) * h * 0.46, y + Math.cos(a) * h * 0.46, 0.25); };
  const u0 = (WIN[0] + 24) / 2; for (const [u, y, w, q] of [[-13.2, 24.6, 6.3, TOWER(0)], [-5.6, 25.4, 6.1, TOWER(1)], [5.6, 24.8, 12.4, VIEW(0)], [-9.6, 13.6, 12.6, VIEW(1)], [1.4, 14.4, 6.2, TOWER(2)], [9.4, 13.4, 6.4, TOWER(3)], [-20.5 - u0, 12.6, 12.0, VIEW(1)], [-33.5 - u0, 13.8, 6.2, TOWER(1)], [-19.6 - u0, 23.2, 6.0, TOWER(0)], [-27.6 - u0, 24.0, 6.2, TOWER(3)]]) one(-(u0 + u), y, w, q);      // (the last four: to the right of the shelf)
  const m = new THREE.MeshStandardMaterial({ map: PINNED, roughness: 0.95, side: THREE.DoubleSide }), soft = new THREE.MeshBasicMaterial({ color: 0x141a26, transparent: true, opacity: 0.34, depthWrite: false, alphaMap: once('a soft edge', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.filter = 'blur(6px)'; g.fillStyle = '#fff'; g.fillRect(12, 12, 104, 104); return new THREE.CanvasTexture(c); }) });
  const o = new THREE.Mesh(p.geo(), L.lit(m)), b = new THREE.Mesh(sh.geo(), soft), q = L.mesh(k.geo(0), false), g = new THREE.Group(); o.name = b.name = 'his pictures on the wall'; q.name = 'pins'; b.renderOrder = 0.05; g.add(o, b, q); put(g, 0, WALL, 0, PI / 2);
}
// On the side of the shelf, the first thing the song shows: the place he can't get out of his head, sheet over sheet, held by strips of tape. s: how far off the wall, y: how high
function taped({ WALL, HUT }, put, L) {
  const g = new THREE.Group(), k = new Kit(57), r = rng(41), u = HUT[0] - 0.47; g.name = 'taped to the shelf';
  [[LAKE, 4.15, 9.7, 5.7, 0.045], [GATE, 5.35, 5.35, 5.0, -0.07], [GIRL, 2.55, 6.15, 3.9, 0.10], [TOWN, 3.35, 13.9, 5.2, -0.05], [ROAD, 6.05, 1.95, 4.2, 0.06], [FIELD, 2.2, 2.35, 4.0, -0.04]].forEach(([n, s, y, w, a], i) => { const h = w * 0.7, q = new THREE.PlaneGeometry(w, h, 6, 6), p = q.attributes.position, c = 0.10 + 0.16 * r(), d = r() < 0.5 ? 1 : -1; for (let j = 0; j < p.count; j++) p.setZ(j, 0.02 * i + c * Math.max(0, -p.getY(j) / h + 0.3 * d * p.getX(j) / w - 0.18) ** 2 * 3); q.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: SHEETS[n], roughness: 0.95, side: THREE.DoubleSide }), o = new THREE.Mesh(q, L.lit(m)); o.position.set(WALL - s, y, 0); o.rotation.z = a; o.receiveShadow = true; o.name = 'a sheet on the shelf'; g.add(o);
    for (const e of i % 3 ? [0] : [-1, 1]) { const x = e * w * 0.42, yy = h * 0.5; k.add(box(1.25, 0.42, 0.012, 0.004), [0xe8d9a6, 0x8fb0c4, 0xd98a7c][(i + (e > 0 ? 1 : 0)) % 3], PAPER, WALL - s + x * Math.cos(a) - yy * Math.sin(a), y + x * Math.sin(a) + yy * Math.cos(a), 0.02 * i + 0.035, { rz: a + (r() - 0.5) * 0.35 + e * -0.5, v: 0.05 }); } });
  const t = L.mesh(k.geo(0), false); t.name = 'tape'; g.add(t); g.position.y = 0; const o = new THREE.Group(); o.add(g); g.position.x = -WALL; put(o, u, WALL, 0, PI);
}
// the curtain rail, the light curtain that lets the morning through, and the heavy one drawn to the sides
function curtains(W, { L, WALL, WIN, FLOOR }, set) {
  const folds = (w, h, n, deep, flare, seed, soft) => { const r = rng(seed), P = Array.from({ length: 5 }, () => r() * 6.28), g = new THREE.PlaneGeometry(w, h, Math.round(n * 9), 10), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w + 0.5, y = p.getY(i) / h + 0.5, t = 1 - y, f = Math.sin(x * n * 6.283 + P[0] + 0.7 * Math.sin(x * 5 + P[1]) + t * 0.25), z = deep * (0.35 + 0.65 * t) * (f + 0.25 * Math.sin(x * n * 14 + P[2])); p.setXYZ(i, (x - 0.5) * w * (1 + flare * t) + 0.16 * Math.sin(y * 7 + P[3]) * t, p.getY(i), z); const k = soft + (1 - soft) * (0.5 + 0.5 * f); c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const k = new Kit(52), um = (WIN[0] + WIN[1]) / 2, len = WIN[1] - WIN[0] + 18, Y = WIN[3] + 3.4; k.add(new THREE.CylinderGeometry(0.28, 0.28, len, 12).rotateZ(PI / 2), 0xb9bcbd, METAL, 0, Y, 1.7); for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(0.6, 14, 10), 0xb9bcbd, METAL, e * len / 2, Y, 1.7); k.add(box(0.5, 0.9, 1.7, 0.05), 0xb9bcbd, METAL, e * (len / 2 - 2), Y, 0.85); } for (const [a, b, n] of [[WIN[0] - 7.4, WIN[0] - 0.4, 9], [WIN[1] + 0.6, WIN[1] + 8, 9], [WIN[0] - 0.2, WIN[0] + 9.5, 8], [WIN[1] - 11, WIN[1] + 0.4, 9]]) for (let i = 0; i < n; i++) k.add(new THREE.TorusGeometry(0.46, 0.07, 6, 16).rotateY(PI / 2), 0xd3d6d6, METAL, um - (a + (b - a) * (i + 0.5) / n), Y - 0.1, 1.7); const o = L.mesh(k.geo(0), false); o.name = 'curtain rail'; set(o, um, WALL);
  const heavy = L.lit(new THREE.MeshStandardMaterial({ color: 0xa3adb8, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })), light = L.lit(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.62, emissive: 0xbfd2ea, emissiveIntensity: 0.42 }));
  for (const m of [heavy, light]) m.defines = { ...m.defines, LOOK_GROUND: '' };                                                                           // (no light along the edges: every fold would get a white seam)
  for (const [a, b, y0, m, n, deep, seed] of [[WIN[0] - 7.4, WIN[0] - 0.4, 0.9, heavy, 5, 0.8, 1], [WIN[1] + 0.6, WIN[1] + 8, FLOOR + 2, heavy, 5, 0.8, 2], [WIN[0] - 0.2, WIN[0] + 9.5, 1.2, light, 6.5, 0.5, 3], [WIN[1] - 11, WIN[1] + 0.4, 1.2, light, 7, 0.5, 4]]) { const h = Y - 0.6 - y0, c = mesh(folds(b - a, h, n, deep, 0.05, seed, m === heavy ? 0.78 : 0.86), m, 0, 0, 0, m === heavy); c.name = m === heavy ? 'heavy curtain' : 'light curtain'; if (m === light) c.renderOrder = 0.6; set(c, (a + b) / 2, WALL - (m === heavy ? 1.9 : 1.4), y0 + h / 2); }
}
// a material of its own that does the same as another (clone() leaves the hooks behind)
const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); c.customProgramCacheKey = () => k; return c; };
// what the window lets through, drawn: two sashes, the light curtain on both sides, the bars of the balcony
function sunlit(g, w, h) {
  const v = g.createLinearGradient(0, 0, 0, h); g.fillStyle = '#fff'; g.fillRect(w * 0.03, h * 0.03, w * 0.94, h * 0.93); g.filter = 'blur(1.6px)'; g.fillStyle = '#000'; g.fillRect(w * 0.478, 0, w * 0.044, h); for (let i = 0; i < 26; i++) g.fillRect(w * (0.02 + i * 0.0385), h * 0.80, w * 0.007, h * 0.2); g.fillRect(0, h * 0.785, w, h * 0.022);
  g.filter = 'blur(3px)'; for (const [a, b] of [[0, 0.13], [0.80, 1]]) for (let x = a; x < b; x += 0.012) { g.fillStyle = `rgba(0,0,0,${0.42 + 0.28 * Math.sin(x * 190)})`; g.fillRect(x * w, 0, w * 0.013, h); }
}
// ---------------------------------------------------------------- walls, window, floor, ceiling
function shell(W, { F, L, WALL, WIN, END, SIDE }, set) {
  const RIGHT = -60, cream = 0xd9d2c4, k = new Kit(31), dim = (x0, y0) => (x, y) => 1;
  // the wall with the window in it: around the hole four pieces (x runs against u)
  const piece = (u0, u1, y0, y1) => { const w = u1 - u0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 6))); k.add(g, cream, FLAT, -(u0 + u1) / 2, (y0 + y1) / 2, 0, { v: 0, tint: (x, y) => { const Y = y + (y0 + y1) / 2, U = -x + (u0 + u1) / 2; return (0.80 + 0.20 * Math.min(1, Math.max(0, Y + 1) / 9)) * (0.82 + 0.18 * Math.min(1, (SIDE - U) / 16)) * (1 - 0.14 * Math.max(0, (Y - 34) / 16)); } }); };
  piece(RIGHT, WIN[0], FLOOR, CEIL); piece(WIN[1], SIDE, FLOOR, CEIL); piece(WIN[0], WIN[1], FLOOR, WIN[2]); piece(WIN[0], WIN[1], WIN[3], CEIL); let o = L.mesh(k.geo(0), false); o.name = 'wall'; set(o, 0, WALL);
  // the hole's own sides, the frame, two sashes of aluminium that slide past each other, the sill
  const g = new Kit(32), um = (WIN[0] + WIN[1]) / 2, w = WIN[1] - WIN[0], h = WIN[3] - WIN[2], ym = (WIN[3] + WIN[2]) / 2, AL = 0x6a655f, AL2 = 0x837d75; for (const e of [-1, 1]) g.add(box(0.1, h, 4, 0.01), 0xe6dfd2, FLAT, e * w / 2, ym, -2); g.add(box(w, 0.1, 4, 0.01), 0xe6dfd2, FLAT, 0, WIN[3], -2);
  for (const e of [-1, 1]) g.add(box(1.3, h, 2.6, 0.06), AL, METAL, e * (w / 2 - 0.6), ym, -2.6); for (const y of [WIN[2] + 0.6, WIN[3] - 0.6]) g.add(box(w, 1.3, 2.6, 0.06), AL, METAL, 0, y, -2.6);
  for (const e of [-1, 1]) { const x = e * w / 4 * 0.98, z = e > 0 ? -2.0 : -3.0, sw = w / 2 + 0.6; for (const q of [-1, 1]) g.add(box(1.5, h - 2, 0.8, 0.08), AL2, METAL, x + q * (sw / 2 - 0.75), ym, z); for (const y of [WIN[2] + 1.8, WIN[3] - 1.6]) g.add(box(sw, y < ym ? 1.9 : 1.4, 0.8, 0.08), AL2, METAL, x, y, z); }
  g.add(rbox(0.7, 2.4, 0.6, 0.15), 0x2f3236, METAL, 0.9, ym - 1, -1.4); { const b = new Kit(36); b.add(rbox((w + 3) / DM, 0.27, 1.53, 0.04), 0xcdb48c, WOOD); const o = L.mesh(b.geo(0), false); o.scale.setScalar(DM); o.name = 'the sill'; set(o, um, WALL - 0.3, WIN[2] - 0.35); } o = L.mesh(g.geo(0), false); o.name = 'the window'; set(o, um, WALL);
  // the end of the room, the floor, the ceiling
  const e = new Kit(33); e.add(new THREE.PlaneGeometry(230, CEIL - FLOOR, 38, 10), cream, FLAT, -55, (CEIL + FLOOR) / 2, 0, { v: 0, tint: (x, y) => 0.86 + 0.14 * Math.min(1, Math.max(0, 115 - x) / 16) }); o = L.mesh(e.geo(0), false); o.name = 'end wall'; F.put(o, SIDE, WALL - 60, 0, PI);
  const f = mesh(new THREE.PlaneGeometry(230, SIDE - RIGHT).rotateX(-PI / 2), L.lit(groundMat(TOP, { colour: 0xb7936e, name: 'his floor' })), 0, 0, 0, false); f.receiveShadow = true; f.name = 'floor'; F.put(f, (SIDE + RIGHT) / 2, WALL - 115, FLOOR); const c = new Kit(34); c.add(new THREE.PlaneGeometry(230, SIDE - RIGHT, 14, 8).rotateX(PI / 2), 0xd4cfc6, FLAT); o = L.mesh(c.geo(0), false); o.name = 'ceiling'; F.put(o, (SIDE + RIGHT) / 2, WALL - 115, CEIL);
}
// ---------------------------------------------------------------- Tokyo in the first light, from the sixth floor. It goes along with the camera, so it lies as far off as a city does
function* outside(W, { F, WALL, WIN }, seed) {
  const g = new THREE.Group(), k = new Blocks({ seed }), r = rng(seed * 7 + 1), H = 12, S = 0.5, ey = (f, e) => ({ x: Math.sin(F.RY) * f - Math.cos(F.RY) * e, z: Math.cos(F.RY) * f + Math.sin(F.RY) * e }); g.name = 'the city outside'; g.userData.keep = true;
  const put = (f, e, w, d, h, s = S, turn = 0) => { const q = ey(f, e); k.at(q.x, q.z, F.RY + PI / 2 + turn, { y: -H, s, lit: 0.4 }); if (h > 44) k.tower(w, d, h); else k.mid(w, d, h, { sign: 0 }); };
  for (let e = 56; e < 340; e += 13 + r() * 5) for (let f = -e * 0.6 - 30; f < e * 1.5 + 60; ) { const w = 13 + r() * 16, q = r(), low = Math.abs(Math.atan2(f + w * S / 2, e) - 0.558) < 0.05 + w * S * 0.6 / e, h = q < 0.55 || low ? 8 + r() * 8 : q < 0.93 ? 18 + r() * 14 : 34 + r() * 24; if (r() < 0.93) put(f + w * S / 2, e + r() * 2, w, 12 + r() * 8, h * (e < 90 ? 0.7 : 1), S, (r() - 0.5) * 0.3); f += w * S + 1.4 + r() * 4; }
  yield; for (let i = 0; i < 70; i++) { const e = 330 + r() * 330, f = -e * 0.5 + r() * e * 2.1; put(f, e, 30 + r() * 26, 26 + r() * 20, 60 + r() * 110, S, r()); }
  const m = k.mesh('the city outside', { lit: 0.10, air: 1.0, ground: -H, tone: 0.94 }); m.traverse(o => { if (o.material) o.material.defines = { ...o.material.defines, LOOK_OUT: '' }; }); g.add(m); yield;
  const mark = (o, f, e, s, turn = 0) => { const q = ey(f, e); o.position.set(q.x, -H, q.z); o.rotation.y = F.RY - PI / 2 + turn; o.scale.setScalar(s); o.traverse(q => { if (q.material) { q.material = q.material.clone(); q.material.defines = { ...q.material.defines, LOOK_OUT: '' }; } q.castShadow = false; }); g.add(o); };
  mark(docomo({ lit: 0.1, air: 0.9 }), 250, 400, 0.48, 0.5);
  const far = mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x59616a, roughness: 1 }), 0, 0, 0, false); far.material.defines = { ...far.material.defines, LOOK_OUT: '' }; far.name = 'the ground out there'; far.userData.keep = true; F.put(far, 40, WALL + 1206, -H);
  // the low rail before the window, as every flat has one: its bars lie in the light on the table too (sunlit)
  { const k = new Kit(37), a = WIN[0] + 1, n = 25, C = 0xc4c9cc; for (let i = 0; i <= n; i++) k.add(new THREE.CylinderGeometry(0.17, 0.17, 6.4, 6), C, METAL, -(a + i * 2.16), 6.4, 0); for (const y of [9.6, 3.6]) k.add(rboxLite(n * 2.16 + 1, 0.5, 0.6, 0.12), C, METAL, -(a + n * 1.08), y, 0); const o = new THREE.Mesh(k.geo(0), twin(craftMat({ out: 'rail' }))); o.material.defines = { ...o.material.defines, LOOK_OUT: '' }; o.name = 'the rail outside'; F.put(o, 0, WALL + 5.6, 0, PI / 2); }
  W.add(g, 0, 0); const c0 = F.at(40, -25); W.before((R, cam) => { if (!g.visible) return; const x = cam.position.x, z = cam.position.z; g.position.set(x + (c0.x - x) * 0.03, cam.position.y, z + (c0.z - z) * 0.03); g.updateMatrixWorld(true); far.position.y = cam.position.y - H - 0.2; far.updateMatrixWorld(true); });
}
// the shelf that stands on the desk: two sides whose front edge slants back, one board across, a back of cork. In decimetres; its back at z = 0
function hutch(d) {
  const k = d.k, W0 = 32 / DM, H = 19 / DM, D0 = 9 / DM, D1 = 5.2 / DM, C = 0xc08c54, C2 = 0xae7b48, side = new THREE.Shape([[0, 0], [D0, 0], [D1, H], [0, H]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(side, { depth: 0.22, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, steps: 1 }).rotateY(-PI / 2);
  for (const e of [-1, 1]) { k.add(g, C, WOOD, e * (W0 / 2) + 0.11, 0, 0, { g: 1 }); d.shade(e * W0 / 2, D0 / 2, 0.24, D0, H); } k.add(box(W0, 0.2, 2.3, 0.03), C, WOOD, 0, H * 0.52, 1.15); k.add(box(W0, 0.2, D1 + 0.1, 0.03), C, WOOD, 0, H - 0.1, D1 / 2); k.add(box(W0, H, 0.08, 0.01), C2, WOOD, 0, H / 2, 0.05, { g: 0 });
}
