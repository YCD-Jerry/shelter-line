// The books of photographs of the town that is no more. He has them out before him every evening, in the reading room, and the
// line runs over their pages as small as a fly. The pictures have lost their colour; wherever the line turns it soaks back in
// from that spot, like water into paper, and in the evening pictures the windows light up one after the other. New leaves turn
// over ahead of the line. At the far end of the table he sits himself, over a small book, the last sun behind him.
// The photographs are of our own town (photos/src/shoot.cjs takes them), not of the film. The room: library.js.
import * as THREE from 'three';
import { Kit, box, rbox, once, held, smooth, rng, CLOTH, PAPER, WOOD, PAINT as FLAT } from 'models/core.js';
import { lying, pile, bookFlat, bookUp, rubber } from 'models/study.js';
import { groundMat } from 'engine/ground.js';
import { posAt } from 'engine/path.js';
import { corners, PI } from 'places/land.js';
import { LOOK } from 'engine/look.js';
import { frame } from 'places/tokyoparts.js';
import { indoor } from 'places/indoor.js';
import { way } from 'places/way.js';
import { POSES, rest } from 'places/duo.js';
import { DM, TABLE, ROOM, THINGS, Shelfmark, READING, TABLETOP, banker, tomes, loupe, hall, sunlit, twin, calm } from './library.js';

// he sits at the end of the table over a small book: one hand on its page, his cheek in the other
POSES.read = { him: { lean: 0.30, side: 0.05, twist: -0.05, head: [0.30, 0.02, 0.10], armL: { u: [0, -1, 0], f: [0, 0, 1], at: [0.15, 0.235, 0.46], pole: [1, -0.4, -0.2], h: [-0.55, -0.10, 0.80], n: [0.05, -1, 0.05], k: 'flat' }, armR: { u: [0, -1, 0], f: [0, 0, 1], at: [-0.125, 0.455, 0.330], pole: [-0.7, -1, 0.1], h: [0.22, 1, -0.06], n: [0.6, 0.05, -0.8], k: 'soft' }, ...rest(1, false, 0.06) } };

const NAMES = ['cover', 'text', 'lakeL', 'lakeR', 'street', 'two', 'comet', 'lanterns', 'duskL', 'duskR'], shots = await Promise.all(NAMES.map(n => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(`../photos/${n}.webp`, import.meta.url).href; })));
const photo = (n) => once('photo ' + n, () => { const t = new THREE.Texture(shots[NAMES.indexOf(n)]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = !!t.image; return t; });

// ---------------------------------------------------------------- one page. It lies in the plane y = 0 of its book: x to the right of the fold, z toward the reader
const PW = 21, PL = 28, SPOTS = 12;
// uS: where the colour has come back (x, up the page, how far round it); uLit: how many of the windows are lit. In the pictures the lit windows are marked in alpha
const GLSL = /* glsl */`
  varying vec2 vQ; uniform vec3 uS[${SPOTS}], uAx; uniform float uLit, uSeed; float aGlow = 0.0, aWet = 0.0;
  float aH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float aN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aH(i), aH(i + vec2(1, 0)), f.x), mix(aH(i + vec2(0, 1)), aH(i + vec2(1, 1)), f.x), f.y); }
  vec3 faded(vec4 t, vec2 q) {
    float n = aN(q * 0.30 + uSeed) * 0.56 + aN(q * 0.85 + 7.0) * 0.30 + aN(q * 2.7) * 0.14; for (int i = 0; i < ${SPOTS}; i++) { float R = uS[i].z; if (R > 0.0) aWet = max(aWet, 1.0 - smoothstep(R * 0.90 - 0.8, R, length(q - uS[i].xy) + (n - 0.5) * min(R, 10.0))); }
    float l = dot(t.rgb, vec3(0.30, 0.55, 0.15)), m = clamp((1.0 - t.a) * 2.0, 0.0, 1.0), id = aH(floor(q * 0.8) + uSeed), on = smoothstep(id, id + 0.10, uLit * 1.1) * aWet, edge = aWet * (1.0 - aWet) * 4.0;
    vec3 old = mix(mix(vec3(l), t.rgb, 0.50), vec3(0.80, 0.79, 0.77), 0.40), now = t.rgb * mix(1.0, 0.28, m * (1.0 - on)) * 0.96 + vec3(0.018, 0.022, 0.038); aGlow = m * on; return mix(old, now, aWet) * (1.0 - 0.20 * edge); }`;
// the paper dips into the fold: only its light says so, the way over it stays level
const FOLD = /* glsl */`{ float g = abs(vQ.x); normal = normalize(normal - mat3(viewMatrix) * uAx * (sign(vQ.x) * (0.30 * exp(-g / 1.1) + 0.06 * exp(-g / 5.0) - 0.04 * smoothstep(16.0, 21.0, g)) + 0.018 * sin(vQ.y * 0.45 + vQ.x * 0.2))); }`;
const DARK = 'diffuseColor.rgb *= 1.0 - 0.55 * exp(-abs(vQ.x) / 0.55) - 0.13 * exp(-abs(vQ.x) / 3.2);';
function page(L, axis, map, { side = 1, front = null, at = [0, 0, 1, 1], fold = true, lost = true } = {}) {
  const turns = !!front, U = { uS: held({ value: Array.from({ length: SPOTS }, () => new THREE.Vector3(0, 0, 0)) }), uLit: held({ value: 0 }), uSeed: { value: (map.length * 7 + map.charCodeAt(0)) % 31 }, uAx: { value: axis }, uT: held({ value: 0 }), uFront: { value: front ? photo('text') : null }, uAt: { value: new THREE.Vector4(...at) } };
  const m = new THREE.MeshStandardMaterial({ map: photo(map), roughness: lost ? 0.36 : 0.85, side: turns ? THREE.DoubleSide : THREE.FrontSide }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => `photo page ${+turns}${+fold}${+lost}`;
  const BEND = `float aK = uT * 3.14159, dK = position.x, bow = sin(aK) * 0.9, fK = aK - bow * dK / ${PW}.0;`;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform float uT;'); s.vertexShader = turns ? s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n ${BEND} objectNormal = vec3(-sin(fK), cos(fK), 0.0);`).replace('#include <begin_vertex>', 'vQ = vec2(dK, -position.z); vec3 transformed = vec3(cos(fK) * dK, sin(fK) * dK + 0.045, position.z);') : s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = vec2(position.x, -position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL + (turns ? '\nuniform sampler2D uFront; uniform vec4 uAt;' : '')).replace('#include <map_fragment>', (turns ? `if (gl_FrontFacing) diffuseColor.rgb = texture2D(uFront, uAt.xy + vec2(vQ.x / ${PW}.0, vQ.y / ${PL}.0 + 0.5) * uAt.zw).rgb; else { vec2 q = vec2(-vQ.x, vQ.y); diffuseColor.rgb = faded(texture2D(map, vec2(1.0 + q.x / ${PW}.0, q.y / ${PL}.0 + 0.5)), q); }` : lost ? 'diffuseColor.rgb = faded(texture2D(map, vMapUv), vQ);' : '#include <map_fragment>') + (fold ? '\n' + DARK : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (turns ? '\n if (gl_FrontFacing) roughnessFactor = 0.85;' : '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (fold && !turns ? FOLD : '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.115, 0.11, 0.14) + 0.10 * aWet) + vec3(1.0, 0.64, 0.28) * aGlow * 1.35;'); };
  calm(L.lit(m, { gloss: lost ? 0.42 : 0.2 }), 0.22, 0.76);
  const g = turns ? once('album leaf', () => new THREE.PlaneGeometry(PW, PL, 22, 1).rotateX(-PI / 2).translate(PW / 2, 0, 0)) : once(`album page ${side} ${at}`, () => { const g = new THREE.PlaneGeometry(PW, PL).rotateX(-PI / 2).translate(side * PW / 2, 0, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, at[0] + u.getX(i) * at[2], at[1] + u.getY(i) * at[3]); return g; });
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = turns; o.frustumCulled = !turns; o.name = turns ? 'a leaf' : 'a page';
  if (turns) { const z = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); z.onBeforeCompile = (s) => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `${BEND} vec3 transformed = vec3(cos(fK) * dK, sin(fK) * dK - 0.40, position.z);`); }; z.customProgramCacheKey = () => 'album leaf shade'; o.customDepthMaterial = z; }
  return { o, U };
}
// two of the four pages of photos/text.webp (words, a list, dates, a small picture): what lies open before the leaf turns
const TEXT = (n) => [n % 2 * 0.5, n < 2 ? 0.5 : 0, 0.5, 0.5];

// ---------------------------------------------------------------- the body of an open book: boards of cloth, two blocks of paper whose edges lean outward. In decimetres, its pages at y = 0
const T = -TABLE / DM, BW = PW / DM, BL = PL / DM;
// (both blocks in one, with a groove at the fold: a wall inside it, seen exactly along its face, flickers through everything as a dashed line)
const block = () => once('album block', () => { const H = [[0, 0.05], [BW - 0.075, 0.05], [BW - 0.005, T - 0.004], [0.16, T - 0.004], [0.05, T - 0.016], [0, T - 0.05]], s = new THREE.Shape([...H, ...H.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: BL - 0.012, bevelEnabled: false }).translate(0, -T, -BL / 2 + 0.006); });
const open = (d, c) => { for (const e of [-1, 1]) d.add(box(BW + 0.06, 0.048, BL + 0.12, 0.014), c, CLOTH, e * (BW / 2 + 0.05), -T + 0.024, 0); d.add(box(0.14, 0.03, BL + 0.12, 0.01), c, CLOTH, 0, -T + 0.018, 0); d.add(new THREE.PlaneGeometry(0.06, BL).rotateX(-PI / 2), 0x4a4038, PAPER, 0, -0.0012, 0); d.add(block(), 0xe9e0cc, PAPER, 0, 0, 0, { g: 2 }); d.shade(0, 0, BW * 2 + 0.16, BL + 0.12, T); };
const shut = (d) => { const C = 0xd9cfb8; for (const y of [-0.02, -T + 0.02]) d.add(box(BW, 0.04, BL, 0.014), C, CLOTH, 0, y - 0.004, 0); d.add(rbox(0.06, T - 0.004, BL, 0.028), C, CLOTH, -BW / 2 + 0.028, -T / 2 - 0.004, 0); d.add(box(BW - 0.13, T - 0.082, BL - 0.11, 0.004), 0xe9e0cc, PAPER, 0.03, -T / 2 - 0.002, 0, { g: 2 }); for (const e of [-1, 1]) d.add(box(0.06, T - 0.09, 0.03, 0.004), 0xb03a34, CLOTH, -BW / 2 + 0.09, -T / 2, e * (BL / 2 - 0.045)); d.shade(0, 0, BW, BL, T); };

export function* album(W, B0, B1, { seed = 31 } = {}) {
  const F = frame(W, B0, B1, { room: 2.6, least: 6 }), { at, len, RY } = F, p0 = at(0, 0), { HALF, NEAR, END, FLOOR, WALL, SILL, TOP, BAYS } = ROOM, SUN = READING[0].sun, wall = -WALL * DM;
  const put = (o, X, Y, Z, a = 0, opt = {}) => { o.scale.setScalar(DM); return F.put(o, -Z * DM, X * DM, TABLE + Y * DM, PI + a, opt); };
  // ---- the light: the window at the end of the hall, four green lamps on the table, two rows of lamps over the shelves
  const LAMPS = [[4.55, -8.6, -0.55], [-4.5, -13.0, 0.62], [4.5, -17.6, -0.5], [-3.5, -22.6, 0.75]], L = indoor({ at: [p0.x, p0.z], ry: RY + PI / 2, wall, pane: [-BAYS[2][1] * DM, -BAYS[0][0] * DM, TABLE + SILL * DM, TABLE + TOP * DM], post: [0.333, 0.647], postW: 6, sky: 0xc4b4d6, haze: 0xffd2a4, k: 1.0, amb: 0.66,
    lamps: LAMPS.map(([X, Z, a]) => ({ at: [-X * DM, TABLE + 2.75 * DM, -Z * DM], to: [-(X + Math.sin(a) * 1.5) * DM, TABLE, -(Z + Math.cos(a) * 1.5) * DM], colour: 0xffb566, k: 2.7, reach: 19, cone: 0.30 })), rows: [{ at: [-19 * DM, 150, 82], to: [-19 * DM, 0, 110], step: [-13 * DM, 0], n: 3, colour: 0xffddb8, k: 0.62, reach: 95, cone: 0.1 }, { at: [-19 * DM, 150, 205], to: [-19 * DM, 0, 233], step: [-13 * DM, 0], n: 3, colour: 0xffddb8, k: 0.62, reach: 95, cone: 0.1 }],
    beams: { panes: BAYS.flatMap(([a, b]) => [[-b * DM, -a * DM, TABLE + SILL * DM, TABLE + ROOM.HIGH * DM], [-b * DM, -a * DM, TABLE + ROOM.UP * DM, TABLE + TOP * DM]]), colour: 0xffd0a0, k: 0.0007, far: 230 } });
  L.toward = new THREE.Vector2(Math.sin(RY), Math.cos(RY)); W.before(() => L.sun(LOOK.uLkSunD.value)); const fw = (SUN.x * Math.sin(RY) + SUN.z * Math.cos(RY)), rt = (-SUN.x * Math.cos(RY) + SUN.z * Math.sin(RY)), HE = { X: 0.6, Z: END - 1.7 }, far = HE.Z - WALL, him = [HE.X + rt / fw * far, SUN.y / fw * far, 1.6, 4.7];
  { const q = at(wall, (BAYS[0][0] + BAYS[2][1]) / 2 * DM), m = at(95, 12); W.window(q.x, q.z, RY + PI, { width: (BAYS[2][1] - BAYS[0][0]) * DM, height: TABLE + TOP * DM, sill: TABLE + SILL * DM, name: 'the tall windows', wide: 400, mid: [m.x, m.z], paint: sunlit(him) }); }
  // ---- the table
  const top = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, NEAR - END).rotateX(-PI / 2), L.lit(groundMat(TABLETOP(RY), { colour: 0x8c5c3a, name: 'reading table' }), { gloss: 0.9 })); top.receiveShadow = true; top.name = 'table'; put(top, 0, 0, (NEAR + END) / 2);
  { const k = new Kit(21), l = NEAR - END; for (const e of [-1, 1]) { k.add(rbox(0.42, 0.44, l, 0.12), 0x99603a, WOOD, e * HALF, -0.222, (NEAR + END) / 2, { g: 2 }); k.add(box(0.2, 0.9, l - 3, 0.03), 0x7a4a2c, WOOD, e * (HALF - 0.8), -0.85, (NEAR + END) / 2, { g: 2 }); } k.add(rbox(HALF * 2 + 0.42, 0.44, 0.42, 0.12), 0x99603a, WOOD, 0, -0.222, END, { g: 0 }); for (const e of [-1, 1]) for (const z of [2, -11.5, -24]) k.add(box(0.7, -FLOOR - 0.4, 0.7, 0.06), 0x7a4a2c, WOOD, e * (HALF - 0.9), FLOOR / 2 - 0.2, z, { g: 1 }); const o = L.mesh(k.geo(0)); o.name = 'edge of the table'; put(o, 0, 0, 0); }
  for (const o of [way(W, B0 - 1.2, B1 + 3, { kind: 'asphalt', line: 0xf0a01e, half: 0.72, y: 0.07 })].flat()) if (o?.material) o.material = L.lit(twin(o.material), { gloss: 0.3 }); yield;
  // ---- the books, one behind the other: a shut one first, then four that lie open; in each a leaf turns over before the line comes
  const axis = new THREE.Vector3(-Math.cos(RY), 0, Math.sin(RY)), lie = (o, u, y = 0) => { F.put(o, u, 0, y, PI); return o; }, along = (b) => { const p = posAt(b); return (p.x - p0.x) * Math.sin(RY) + (p.z - p0.z) * Math.cos(RY); }, shades = [], S = [], U0 = -4, STEP = 29.4;
  const body = (f, c, u, n) => { const d = new Shelfmark(40 + n); f(d, c); const o = d.mesh(L, 'the book'); o.scale.setScalar(DM); lie(o, u); shades.push(...d.box.map(b => ({ u: 0, s: u, a: 0, w: b.w * DM, d: b.d * DM, h: b.h * DM, y: 0 }))); };
  { body(shut, 0, U0, 0); const c = page(L, axis, 'cover', { side: 0, fold: false }); lie(c.o, U0, 0.012); c.o.name = 'the cover'; S.push({ u: U0, U: [c.U], off: 0 }); } yield;
  for (const [i, [l, r, a, b]] of [['lakeL', 'lakeR', 0, 1], ['street', 'two', 2, 3], ['comet', 'lanterns', 0, 1], ['duskL', 'duskR', 2, 3]].entries()) { const u = U0 + (i + 1) * STEP, under = page(L, axis, 'text', { side: -1, at: TEXT(a), lost: false }), R = page(L, axis, r, { side: 1 }), leaf = page(L, axis, l, { front: true, at: TEXT(b) }); body(open, [0x2f4a63, 0x5b2430, 0x2f4a63, 0x39523f][i], u, i + 1); lie(under.o, u, 0.010); lie(R.o, u, 0.010); lie(leaf.o, u); leaf.U.uSeed.value = R.U.uSeed.value; S.push({ u, U: [leaf.U, R.U] });
    let b1 = B0 - 1; while (along(b1) < u - PL / 2) b1 += 0.05; const t0 = b1 - 1.95, t1 = b1 - 0.25; W.each((t) => { leaf.U.uT.value = smooth((t - t0) / (t1 - t0)); }); yield; }
  // ---- the colour comes back before the line, slowly and by itself, from each of its bends (at a tap the page under it would jump: Jerry, 2026-12-25)
  const all = corners(B0 - 0.3, B1 + 2).map((q) => { const u = (q.x - p0.x) * Math.sin(RY) + (q.z - p0.z) * Math.cos(RY), s = -(q.x - p0.x) * Math.cos(RY) + (q.z - p0.z) * Math.sin(RY); let i = 0; while (i < S.length - 1 && u + 1.5 > (S[i].u + S[i + 1].u) / 2) i++; const g = S[i]; g.n = (g.n ?? 0) + 1; return { q, g, j: Math.min(SPOTS, g.n) - 1, k: g.n, x: s, y: u + 2.0 - g.u }; });
  for (const { g, j, x, y } of all) for (const v of g.U) v.uS.value[j].set(x, y, 0);
  W.each((t) => { if (t < B0 - 8 || t > B1 + 8) return; for (const g of S) for (const v of g.U) { if (g.n) v.uLit.value = 0; for (const p of v.uS.value) p.z = 0; }
    for (const { q, g, j, k } of all) { const e = smooth((t - q.beat + 3) / 4), R = k === g.n ? 40 : 8 + 19 * k / g.n; for (const v of g.U) { v.uLit.value = Math.max(v.uLit.value, k / g.n * e); v.uS.value[j].z = Math.max(v.uS.value[j].z, R * e); } } }); yield;
  // ---- what lies and stands on the table
  const stand = (name, X, Z, a, f, { y = 0, seed: n = 1, solid = false } = {}) => { const d = new Shelfmark(n), extra = f(d), o = d.mesh(L, name); if (extra?.isObject3D) o.add(extra); put(o, X, y, Z, a, { solid }); const c = Math.cos(a), v = Math.sin(a); for (const b of d.box) shades.push({ u: -(X + b.x * c + b.z * v) * DM, s: -(Z - b.x * v + b.z * c) * DM, a: -(a + b.a), w: b.w * DM, d: b.d * DM, h: b.h * DM, y: (b.y + y) * DM }); return o; };
  LAMPS.forEach(([X, Z, a], i) => { stand('green lamp', X, Z, a, (d) => banker(d, L), { seed: 60 + i }); const q = at(-Z * DM, X * DM); W.lamp(q.x, q.z, { colour: 0xffb870, reach: i === 3 ? 60 : 24, k: i === 3 ? 1.5 : 0.8, on: true }); }); yield;
  for (const _ of things(stand)) yield;
  yield* hall(W, { F, L, put, seed }); yield* L.settle({ u0: -HALF * DM, u1: HALF * DM, s0: -NEAR * DM, s1: -END * DM, cell: 0.9, rays: [7, 3] }, shades);
  L.dust(W, { n: 520, box: [-48, 40, 0.5, 46, -30, 170], size: 0.16, colour: 0xffe2b8, op: 0.8, seed: 3 }); return { at, len, RY, L, HE: { u: -HE.Z * DM, s: HE.X * DM }, FLOOR: TABLE + FLOOR * DM };
}

// ---------------------------------------------------------------- what he has gathered round him, in heaps; the pages themselves stay clear
function* things(stand) {
  const sheet = (d, x, z, w, h, rect, ry, o = {}) => { d.label(x, 0.012 + (o.y ?? 0), z, w, h, rect, { rx: -PI / 2, ry, nu: 7, nv: 7, bend: (a, b) => (o.curl ?? 0.05) * (Math.max(0, a - 0.7) ** 2 * 7 + Math.max(0, 0.25 - b) ** 2 * 9 * (o.top ?? 0)) }); d.shade(x, z, w * 0.96, h * 0.96, 0.02, ry, 0); };
  // left, close by: three volumes of the county's history, one more leans on them
  stand('the volumes on the left', -4.75, -1.9, 0.30, (d) => { tomes(d, 0, 0, [{ t: 0.50, n: 0 }, { t: 0.44, c: 0x6d1e2b, n: 4, bars: 0 }], { ry: 0.04 }); d.at(-0.2, 0, -2.6, { ry: -0.35 }, () => { tomes(d, 0, 0, [{ t: 0.52, n: 1, c: 0x6d1e2b }, { t: 0.40, n: 5 }, { t: 0.46, n: 2, bars: 1 }]); }); }, { seed: 41 }); yield;
  // right, close by: the map with the glass on it, his notebook, what he crossed out
  stand('the map', 4.6, -2.2, -0.22, (d) => { sheet(d, 0, 0, 4.0, 3.0, THINGS.map, 0, { curl: 0.10 }); const g = loupe(d, 0.55, -0.10, -0.75, [THINGS.map, 4.0, 3.0, 0.5 + 0.55 / 4.0, 0.5 - 0.10 / 3.0]); return g; }, { seed: 42 });
  stand('his notebook', 4.35, -5.35, 0.16, (d) => { d.add(box(1.62, 0.10, 2.0, 0.02), 0x3b4a5c, CLOTH, 0, 0.05, 0); d.add(box(1.54, 0.06, 1.92, 0.006), 0xf2eee2, PAPER, 0.02, 0.12, 0, { g: 2 }); d.label(0.02, 0.153, 0, 1.52, 1.90, THINGS.notes, { rx: -PI / 2 }); for (let i = 0; i < 15; i++) d.add(new THREE.TorusGeometry(0.075, 0.013, 5, 12), 0xb9bec4, FLAT, -0.77, 0.10, -0.86 + i * 0.123); d.shade(0, 0, 1.6, 2.0, 0.14); d.at(0.45, 0.155, 0.35, {}, () => lying(d, 0, 0, 0.9, { c: 0x2f5f86 })); d.at(1.25, 0, 0.7, { ry: 0.5 }, () => rubber(d)); }, { seed: 43 }); yield;
  // left, further on: what the papers wrote
  stand('the newspapers', -4.6, -8.6, 0.24, (d) => { sheet(d, 0, 0, 3.1, 2.32, THINGS.news, 0, { curl: 0.09, top: 1 }); sheet(d, 1.25, 1.75, 1.55, 1.94, THINGS.cutting, -0.34, { y: 0.02 }); sheet(d, -1.2, 1.7, 1.5, 0.75, THINGS.slip, 0.25); }, { seed: 44 });
  // right, further on: novels and a magazine about the sky
  stand('a pile of books', 4.7, -12.2, -0.18, (d) => { pile(d, 0, 0, 5, { ry: 0.1, from: 5, cover: 2 }); d.at(-0.2, 0, 2.4, { ry: -0.3 }, () => { d.add(box(2.02, 0.05, 2.52, 0.006), 0xe6e2d8, PAPER, 0, 0.025, 0, { g: 2 }); d.label(0, 0.053, 0, 2.0, 2.5, THINGS.sky, { rx: -PI / 2 }); d.shade(0, 0, 2.0, 2.5, 0.05); }); }, { seed: 45 }); yield;
  stand('more volumes', -4.7, -17.0, -0.12, (d) => { tomes(d, 0, 0, [{ t: 0.42, n: 3 }, { t: 0.5, n: 6, c: 0x6d1e2b }, { t: 0.36, n: 7, c: 0x2f4a63 }]); }, { seed: 46 }); stand('some that stand', 4.8, -22.0, -0.35, (d) => { let X = -1.4; for (let i = 0; i < 9; i++) X = bookUp(d, X, 0, 0.8, { w: 1.5, h: 1.9 + d.r() * 0.5, t: 0.2 + d.r() * 0.26, n: 14 + i }) + 0.006; bookUp(d, X + 0.44, 0, 0.8, { w: 1.4, h: 2.0, t: 0.22, n: 25, lean: -0.22 }); d.shade(0.2, 0, 3.4, 1.5, 2.1); }, { seed: 47 });
  // before him: a small book, open
  stand('his book', 0.35, END0 + 1.35, PI + 0.06, (d) => { d.add(box(2.16, 0.10, 1.5, 0.02), 0xe9e0cc, PAPER, 0, 0.05, 0, { g: 2 }); d.label(0, 0.105, 0, 2.1, 1.46, THINGS.novel, { rx: -PI / 2, nu: 16, bend: (a) => 0.10 * Math.exp(-(((Math.abs(a - 0.5) - 0.16) / 0.13) ** 2)) }); d.shade(0, 0, 2.2, 1.5, 0.12); }, { seed: 48 }); yield;
  // a red band to find the page again: it comes out of the last of the books and lies on the wood, toward him
  stand('the red band', 0, 0, 0, (d) => { const P = [[0, 0.235, -16.6], [0.02, 0.232, -17.0], [0.08, 0.15, -17.35], [0.22, 0.022, -17.85], [0.66, 0.014, -18.7], [0.52, 0.014, -19.7], [-0.12, 0.014, -20.5], [-0.06, 0.014, -21.4], [0.42, 0.014, -21.9]].map(p => new THREE.Vector3(...p)), C = new THREE.CatmullRomCurve3(P), n = 60, p = [], x = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const c = C.getPoint(i / n); q.crossVectors(C.getTangent(i / n), up).normalize().multiplyScalar(0.055); p.push(c.x - q.x, c.y, c.z - q.z, c.x + q.x, c.y, c.z + q.z); if (i < n) { const k = i * 2; x.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(x); g.computeVertexNormals(); if (g.attributes.normal.getY(20) < 0) { g.setIndex(x.map((_, i) => x[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); } d.add(g, 0xc43a32, CLOTH); }, { seed: 49 });
}
const END0 = ROOM.END;
