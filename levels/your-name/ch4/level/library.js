// The reading room he goes to in the evenings, in a corner by the tall windows, late in February: the sun is low, in front of us
// and a little to the left; the trees outside have no leaves yet. It comes in over the table as far as we see, cut up by the bars
// of the window and the branches, and shines on the ends of the shelves; what faces us lies in a violet shade, and in that shade
// the green lamps are warm. And what one finds in such a room: heavy volumes with the library's labels on their backs, shelves
// with a sign at the end, chairs, a magnifying glass.
// The models are made in decimetres, as in life (models/study.js). The room is set up 75 times as big as that of a person who
// is one metre to a metre: the line runs over the table as small as a fly (level/album.js).
import * as THREE from 'three';
import { Kit, box, rbox, rboxLite, lathe, tube, held, once, rng, canvasTex, soften, METAL, GLAZE, WOOD, CLOTH, PAPER, PAINT as FLAT, stuckOn } from 'models/core.js';
import { Desk, Pics, SPINE, spineColour, print, printMat, potPlant, bookUp } from 'models/study.js';
import { groundMat } from 'engine/ground.js';
import { PI, TAU } from 'places/land.js';
import { light } from 'places/lights.js';
import { Blocks } from 'places/skyline.js';
import { person } from 'places/folk.js';

const [E, EF] = light.evening;
// late in the afternoon: 25 degrees up, 25 to the left of the way (which runs at 53.4)
export const READING = [{ ...E, con: 1.22, exposure: 1.02, sat: 1.08, bloom: 0.36, sun: { colour: 0xffc68a, k: 4.4, line: 3.2, x: 29.4, z: 6.0, y: 14.0 }, sky: 0x9aa4d8, ground: 0x6a4e4a, hemi: 0.54, air: 0xe2b294, top: 0x5a68b4, fog: [420, 2600], film: { ...E.film, zen: 0x4468b4, mid: 0xa7a2cc, hor: 0xffcc9c, lit: 0xffdcb2, litK: 1.25, sh: 0x9484ac, sunC: 0xffc488, sunE: 0.35, cum: 0.6, high: 0.6, star: 0, deck: 0.1, flare: 0 } }, { ...EF, shade: [0.84, 0.86, 1.10], pool: 0.1, leak: 0 }];

// ---------------------------------------------------------------- the size of it, in decimetres from the table's top: X to the right of the way, Z against it
export const DM = 7.5, TABLE = -1.7;                                                  // one decimetre in our metres; how high the table's top lies under the pages
export const ROOM = { HALF: 6, NEAR: 8, END: -25.4, FLOOR: -7.2, WALL: -38.7, SILL: -1.6, HIGH: 15.2, UP: 17.8, TOP: 25, CEIL: 26.6, BAYS: [[-20, -6.8], [-5.2, 7.2], [8.8, 22]], STACKS: [[-16.2, 2], [-32.4, 3]], AISLE: 14, RIGHT: 46 };

// ---------------------------------------------------------------- the library's own print: labels, signs, bars (photos/src/pages.cjs draws the sheet)
const load = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = new URL(`../photos/${n}.webp`, import.meta.url).href; });
const sheet = await load('things');
export const THINGS = { news: [0, 0, 512, 384], map: [512, 0, 512, 384], cutting: [0, 384, 256, 320], notes: [256, 384, 256, 320], sign: (i) => [512, 384 + i * 64, 256, 64], slip: [768, 384, 256, 128], call: (i) => [768 + i % 8 * 32, 512, 32, 48], bars: (i) => [768 + i % 2 * 128, 560, 128, 80], novel: [0, 704, 512, 320], sky: [512, 704, 256, 320] };
export const thingsTex = () => once('library things', () => { const t = new THREE.Texture(sheet); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = !!sheet; return t; });
export const thingsMat = () => once('library things mat', () => { const m = stuckOn(new THREE.MeshStandardMaterial({ map: thingsTex(), roughness: 0.78, side: THREE.DoubleSide }), 1.5); m.customProgramCacheKey = () => 'library things'; return m; });
// a desk that knows these too: d.label(x, y, z, w, h, rect, o), the same as d.pic
const M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
export class Shelfmark extends Desk {
  constructor(seed) { super(seed); this.t = new Pics(1024, 1024); this.b = new Kit(seed); }
  brass(g, x = 0, y = 0, z = 0, o = {}) { this.b.m.copy(this.k.m); this.b.add(g, 0xffffff, FLAT, x, y, z, { v: 0, ...o }); return this; }
  label(x, y, z, w, h, rect, o = {}) { this.t.add(M0.multiplyMatrices(this.k.m, M1.compose(new THREE.Vector3(x, y, z), Q0.setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), ONE)), w, h, rect, o); return this; }
  mesh(L, name) { const g = super.mesh(L, name); if (this.t.I.length) { const o = new THREE.Mesh(this.t.geo(), (L.things ??= calm(L.lit(twin(thingsMat())), 0.15))); o.name = name + ', labels'; o.receiveShadow = true; o.castShadow = false; g.add(o); } if (this.b.I.length) { const o = new THREE.Mesh(this.b.geo(0), brass(L)); o.name = name + ', brass'; o.castShadow = o.receiveShadow = true; g.add(o); } return g; }
}
// a material of its own that does the same as another (clone() leaves the hooks behind)
export const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; const k = m.customProgramCacheKey(); c.customProgramCacheKey = () => k; return c; };
export const plain = (L, colour, name, rough = 0.8) => L.lit(once('plain ' + name, () => { const m = new THREE.MeshStandardMaterial({ color: colour, roughness: rough }); m.defines = { ...m.defines, LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'library plain'; return m; }));

// what polished things show of the hall round them, in patches with an edge, the way one would draw it: the wood below, a dark band at the height of the eye, the tall windows
// before us and one more behind us on the left, the backs of the books on the right, the ceiling in the shade. w: the way the mirrored ray goes, uWin: toward the windows
const HALL = /* glsl */`uniform vec2 uWin; float hE(float a, float b, float x) { return smoothstep(a - 0.02, a + 0.02, x) * (1.0 - smoothstep(b - 0.02, b + 0.02, x)); }
  vec3 hallSeen(vec3 w) { vec2 h = normalize(w.xz + 1e-4); float up = w.y, f = atan(h.y * uWin.x - h.x * uWin.y, dot(h, uWin)), far = min(1.0, length(fwidth(w)) * 1.2);
    vec3 e = mix(vec3(0.030, 0.018, 0.018), vec3(0.46, 0.25, 0.13), smoothstep(-0.16, -0.30, up)); e = mix(e, vec3(0.30, 0.25, 0.27), smoothstep(0.52, 0.60, up)); e = mix(e, vec3(0.26, 0.14, 0.09) * (0.55 + 0.9 * step(0.45, fract(f * 5.0))), hE(1.0, 2.3, f) * hE(-0.10, 0.48, up));
    float ahead = hE(-0.98, 0.98, f) * hE(0.0, 0.58, up) * (1.0 - hE(-0.42, -0.30, f)) * (1.0 - hE(0.30, 0.42, f)) * (1.0 - 0.8 * hE(0.27, 0.31, up)), side = hE(-2.45, -1.85, f) * hE(0.10, 0.80, up) * (1.0 - 0.85 * hE(-2.18, -2.12, f)) * (1.0 - 0.85 * hE(0.42, 0.47, up));
    e = mix(e, mix(vec3(1.9, 1.30, 0.80), vec3(0.95, 0.92, 1.20), smoothstep(0.08, 0.45, up)), ahead); e = mix(e, vec3(1.25, 1.12, 1.05), side); return mix(e, vec3(0.34, 0.25, 0.21), far); }`;
const mirrors = (m, L, key, body) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, R) => { was?.call(m, s, R); s.uniforms.uWin = { value: L.toward }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HALL).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { vec3 V = normalize(vViewPosition), w = inverseTransformDirection(reflect(-V, normal), viewMatrix); float fr = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 4.0); ${body} }`); }; m.customProgramCacheKey = () => key; return m; };
// a lit material of ours, changed once more after the room's light has been put in: [what stands there, what shall stand there] ...
const amend = (m, key, ...ways) => { const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, R) => { was.call(m, s, R); for (const [a, b] of ways) s.fragmentShader = s.fragmentShader.replace(a, b); }; m.customProgramCacheKey = () => k + ' ' + key; return m; };
// (the sun itself, mirrored in paper at so flat an angle, would drown what is printed on it)
export const calm = (m, k = 0.22, d = 1) => amend(m, `calm${k},${d}`, ['reflectedLight.directSpecular *= inSh.y;', `reflectedLight.directSpecular *= inSh.y * ${k.toFixed(2)}; reflectedLight.directDiffuse *= ${d.toFixed(2)};`]);
const brass = (L) => L.brass ??= amend(L.lit(mirrors(new THREE.MeshStandardMaterial({ color: 0xe3b052, metalness: 1, roughness: 0.22 }), L, 'library brass', 'totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, 0.9, 0.75), fr) * hallSeen(w);'), { gloss: 0.4 }), 'bright', ['(1.0 - 0.6 * metalnessFactor)', '0.12'], ['reflectedLight.directSpecular *= inSh.y;', 'reflectedLight.directSpecular *= inSh.y * 0.35;']);

// ---------------------------------------------------------------- the lamp: a foot of brass, a stem, a fork that holds the green glass, white inside; a little chain. It looks along +z
const loaf = (inside) => once('the green glass' + inside, () => {
  const nu = 40, nv = 18, P = [], C = [], I = [], k = inside ? 0.965 : 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = Math.sin((i / nu * 2 - 1) * PI / 2), f = Math.pow(Math.max(0, 1 - Math.abs(t) ** 7), 1 / 2.6), a = -0.16 + j / nv * (PI + 0.32), y = Math.sin(a); P.push(t * 1.38 * k, 2.60 + 0.66 * f * (y > 0 ? y : y * 0.9) * k, 0.10 + 0.70 * f * Math.cos(a) * k);
    const mid = Math.exp(-((t / 0.72) ** 2)), low = 1 - Math.max(0, y); const g = inside ? 0.55 + 0.45 * mid : 0.10 + 0.90 * mid * (0.30 + 0.70 * low ** 1.4); C.push(g, g, g); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; inside ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
const glows = (m, L, key, body) => { mirrors(m, L, key, body); const was = m.onBeforeCompile; m.onBeforeCompile = (s, R) => { was(s, R); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); }; return m; };
// (the glass is lit through from inside, most where the tube is and down by its edge; over that lies what it mirrors)
const GLASS = (L) => L.green ??= L.lit(glows(new THREE.MeshStandardMaterial({ color: 0x06442c, vertexColors: true, roughness: 0.12, emissive: 0x2fd488 }), L, 'library glass', 'totalEmissiveRadiance *= 0.030 + 0.40 * vColor.r * vColor.r; totalEmissiveRadiance += vec3(0.62, 1.0, 0.34) * 0.20 * pow(vColor.r, 6.0) + hallSeen(w) * (0.17 + 0.80 * fr);'), { gloss: 0.15 });
const MILK = (L) => L.milk ??= L.lit(glows(new THREE.MeshStandardMaterial({ color: 0xfff4de, vertexColors: true, roughness: 0.5, emissive: 0xffd59a }), L, 'library milk', 'totalEmissiveRadiance *= vColor.r * 1.55;')), WIRE = () => once('the light in it', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe6bc, emissiveIntensity: 3.4 }));
export function banker(d, L) {
  d.brass(lathe([[0, 0.34], [0.12, 0.34], [0.17, 0.29], [0.40, 0.245], [0.58, 0.18], [0.63, 0.115], [0.72, 0.10], [0.76, 0.06], [0.76, 0.02], [0.74, -0.02], [0, -0.02]], 44).clone().scale(1.24, 1, 0.94));
  d.brass(lathe([[0.048, 2.50], [0.050, 2.18], [0.10, 2.12], [0.115, 2.05], [0.075, 1.98], [0.050, 1.92], [0.050, 0.72], [0.085, 0.64], [0.125, 0.55], [0.085, 0.45], [0.10, 0.38], [0.15, 0.32]], 22));
  for (const e of [-1, 1]) { d.brass(tube([[0, 2.30, 0], [e * 0.30, 2.36, 0], [e * 0.95, 2.37, 0.02], [e * 1.38, 2.42, 0.05], [e * 1.50, 2.56, 0.08], [e * 1.50, 2.78, 0.10]], 0.036, 26, 8)); d.brass(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16).rotateZ(PI / 2), e * 1.525, 2.78, 0.10); d.brass(new THREE.SphereGeometry(0.062, 14, 10), e * 1.585, 2.78, 0.10); }
  for (let i = 0; i < 17; i++) d.brass(new THREE.SphereGeometry(0.018, 6, 5), 0.62, 2.58 - i * 0.042, 0.42); d.brass(lathe([[0, 0.16], [0.018, 0.15], [0.026, 0.09], [0.040, 0.03], [0.036, 0], [0, 0]], 12), 0.62, 1.73, 0.42);
  const g = new THREE.Group(), T = [[loaf(false), GLASS(L)], [loaf(true), MILK(L)], [once('its tube', () => new THREE.CapsuleGeometry(0.115, 1.5, 4, 12).rotateZ(PI / 2).translate(0, 2.92, 0.10)), WIRE()]].map(([q, m]) => { const o = new THREE.Mesh(q, m); o.castShadow = m === L.green; return o; }); g.add(...T); g.name = 'green lamp'; d.shade(0, 0, 1.8, 1.4, 0.26); d.shade(0, 0.1, 2.7, 1.3, 0.62, 0, 2.6); return g;
}

// ---------------------------------------------------------------- heavy volumes: boards of cloth, a round back with two gold lines and the call number, a sticker with bars on the cover
const back = (h, t, b = 0.07) => { const R = (t * t / 4 + b * b) / (2 * b), a = Math.asin(Math.min(1, t / 2 / R)); return once(`round back ${h.toFixed(3)} ${t.toFixed(3)}`, () => new THREE.CylinderGeometry(R, R, h, 9, 1, true, -a, a * 2).rotateZ(PI / 2).translate(0, 0, b - R)); };
// it lies, its back toward +z, the front cover up. w: from the back to the front edge; h: along the back; n: its call number
export function tome(d, x, y, z, { w = 2.2, h = 3.0, t = 0.46, ry = 0, c = 0x74222f, n = 2, bars = -1 } = {}) {
  const b = 0.034, G = 0xd8b26a; d.at(x, y, z, { ry }, () => { for (const e of [b / 2, t - b / 2]) d.add(box(h, b, w, 0.012), c, CLOTH, 0, e, 0); d.at(0, t / 2, w / 2 - 0.004, {}, () => { d.add(back(h, t - 0.01), c, CLOTH); for (const s of [-0.40, -0.36, 0.30, 0.36]) d.add(back(0.014 + 0.012 * (Math.abs(s) > 0.35), t + 0.002, 0.075), G, METAL, s * h, 0, 0); });
    d.add(box(h - 0.12, t - b * 2 - 0.004, w - 0.14, 0.006), 0xeadfc8, PAPER, 0, t / 2, -0.03, { g: 0 }); for (const e of [-1, 1]) d.add(box(0.02, t - b * 2 - 0.02, 0.05, 0.004), 0xc9a23a, CLOTH, e * (h / 2 - 0.05), t / 2, w / 2 - 0.05);
    const R = ((t * t) / 4 + 0.0049) / 0.14; d.label(0.255 * h, t / 2, w / 2 + 0.071 - R, t * 0.92, 0.40, THINGS.call(n), { rz: PI / 2, rx: 0, r: 0 }); if (bars >= 0) d.label(-h * 0.24, t + 0.003, w * 0.18, 0.95, 0.59, THINGS.bars(bars), { rx: -PI / 2, ry: 0 }); }); d.shade(x, z, h, w, t, ry, y); return y + t;
}
// a pile of them, each a little askew
export const tomes = (d, x, z, L, { ry = 0 } = {}) => { let y = 0; L.forEach((o, i) => { y = tome(d, x + (d.r() - 0.5) * 0.14, y, z + (d.r() - 0.5) * 0.10, { ...o, ry: ry + (d.r() - 0.5) * 0.20, n: o.n ?? i }); }); return y; };

// ---------------------------------------------------------------- a stand of shelves, one end toward the table: `bays` of nine decimetres to the right of x = 0, its books looking along +z; on its end a sign
const OAK = 0x96704e, OAK2 = 0x835f42, DEEP = 0x4e3628;
export function stack(d, bays, { sign = [0, 2], from = 0 } = {}) {
  const H = 21.4, D0 = 2.7, W0 = 9, r = d.r, w = bays * W0, rows = 7, y0 = 1.0, step = 2.86;
  // the end: a frame round a panel, the sign on it, a list of what stands here in a small holder
  d.add(rbox(0.36, H, D0 * 2 + 0.5, 0.05), OAK, WOOD, -0.18, H / 2, -D0, { g: 1 }); for (const [y, h] of [[H * 0.33, H * 0.50], [H * 0.80, H * 0.30]]) { d.add(box(0.05, h, D0 * 2 - 0.5, 0.012), OAK2, WOOD, -0.372, y, -D0, { g: 1 }); for (const e of [-1, 1]) { d.add(box(0.07, h, 0.1, 0.01), DEEP, WOOD, -0.375, y, -D0 + e * (D0 - 0.25), { g: 1 }); d.add(box(0.07, 0.1, D0 * 2 - 0.5, 0.01), DEEP, WOOD, -0.375, y + e * h / 2, -D0, { g: 2 }); } }
  d.add(box(0.06, 1.16, 4.3, 0.02), 0xe9e3d4, FLAT, -0.42, H * 0.80, -D0); d.label(-0.452, H * 0.80 + 0.0, -D0, 4.16, 1.04, THINGS.sign(sign[0]), { ry: -PI / 2 }); d.add(box(0.05, 1.7, 1.3, 0.02), 0xf0ece0, PAPER, -0.41, H * 0.60 + 0.3, -D0 + 1.1); d.label(-0.437, H * 0.60 + 0.72, -D0 + 1.1, 1.1, 0.275, THINGS.sign(sign[1]), { ry: -PI / 2 });
  d.add(rbox(w + 0.9, 0.42, D0 * 2 + 0.8, 0.06), OAK, WOOD, w / 2 - 0.05, H + 0.1, -D0); d.add(box(w, y0 - 0.1, D0 * 2 - 0.1, 0.02), DEEP, WOOD, w / 2, (y0 - 0.1) / 2, -D0); d.add(box(w, H, 0.1, 0.01), 0x6e4a32, WOOD, w / 2, H / 2, -D0);
  for (let i = 0; i <= bays; i++) d.add(box(0.26, H, D0, 0.03), OAK, WOOD, Math.min(w - 0.13, Math.max(0.13, i * W0)), H / 2, -D0 / 2, { g: 1 }); for (let j = 0; j < rows; j++) for (let i = 0; i < bays; i++) { d.add(box(W0 - 0.26, 0.22, D0 - 0.05, 0.02), OAK2, WOOD, (i + 0.5) * W0, y0 + j * step - 0.11, -D0 / 2, { g: 0 }); d.add(box(1.3, 0.15, 0.02, 0.004), 0xf1ede1, PAPER, i * W0 + 1.4, y0 + j * step - 0.11, 0.0); }
  // the books: in sets and singly, never quite full; every one with its number low on the back
  let n = from; for (let i = 0; i < bays; i++) for (let j = 0; j < rows; j++) { let x = i * W0 + 0.18; const end = (i + 1) * W0 - 0.2, y = y0 + j * step, full = r() < 0.75 ? end : end - 0.6 - r() * 2.2; while (x < full - 0.2) { const set = r() < 0.18 ? 3 + Math.floor(r() * 3) : 1, k = n += 1 + Math.floor(r() * 3), h = 1.75 + r() * 0.75, t = 0.16 + r() * r() * 0.42; for (let q = 0; q < set && x + t < full; q++) { const H1 = set > 1 ? h : h * (0.94 + r() * 0.1), T1 = set > 1 ? t : 0.14 + r() * r() * 0.42; if (x + T1 > full) break; thin(d, x, y, -0.28 - r() * 0.10, H1, T1, k); x += T1 + 0.006; } if (r() < 0.05) x += 0.2 + r() * 0.5; } if (full < end - 0.8) { bookUp(d, x + 0.52, y, -0.3, { w: 1.4, h: 2.0, t: 0.24, n: n++, lean: -0.24 }); } }
}
// one book on a shelf, seen from a way off: what is printed on its back, the block behind it, the number
function thin(d, x, y, z, h, t, n) { let c = parseInt(spineColour(n).slice(1), 16); if ((c >> 8 & 255) > 175 && n % 5 < 3) { n += 1 + n % 7; c = parseInt(spineColour(n).slice(1), 16); } d.add(once('a book far off', () => { const g = new THREE.BoxGeometry(1, 1, 1); return g; }), c, FLAT, x + t / 2, y + h / 2, z - 0.86, { sx: t - 0.004, sy: h, sz: 1.7, v: 0 }); d.pic(x + t / 2, y + h / 2, z + 0.004, t - 0.004, h, SPINE(n), { nu: 2, bend: (a) => 0.03 * (1 - (2 * a - 1) ** 2) }); if (t > 0.15) d.label(x + t / 2, y + 0.40, z + 0.040, Math.min(0.26, t - 0.03), 0.36, THINGS.call(n)); }

// ---------------------------------------------------------------- a chair, seen mostly by its back: it looks along -z, its back toward +z; the floor at y = 0
export function chair(d, { c = 0x9a6a40 } = {}) {
  const post = (e) => tube([[e * 1.95, 0, 2.15], [e * 1.95, 4.2, 1.95], [e * 2.0, 6.4, 2.2], [e * 2.02, 8.7, 2.75]], 0.19, 26, 10); for (const e of [-1, 1]) { d.add(post(e), c, WOOD, 0, 0, 0, { g: 1 }); d.add(tube([[e * 2.0, 0, -2.0], [e * 2.0, 4.1, -1.9]], 0.18, 6, 10), c, WOOD, 0, 0, 0, { g: 1 }); d.add(box(0.2, 0.5, 3.7, 0.05), c, WOOD, e * 1.98, 3.7, 0); }
  // the board at the top, bent round a back; slats under it
  const bent = (h, y, z, t = 0.17) => { const g = new THREE.BoxGeometry(4.3, h, t, 18, 3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 2.15, q = p.getY(i) / h; p.setZ(i, p.getZ(i) + 0.42 * (1 - a * a) + q * h * 0.22); p.setY(i, p.getY(i) + (q > 0.4 ? 0.13 * (1 - a * a) : 0)); } g.computeVertexNormals(); return [g, y, z]; }; for (const [g, y, z] of [bent(1.15, 8.2, 2.62), bent(0.5, 5.6, 2.02)]) d.add(g, c, WOOD, 0, y, z, { g: 0 });
  for (let i = -2; i <= 2; i++) d.add(box(0.36, 2.2, 0.1, 0.03), c, WOOD, i * 0.66, 6.8, 2.62 - Math.abs(i) * 0.05, { rx: 0.22, g: 1 }); d.add(rbox(4.2, 0.5, 4.1, 0.16), c, WOOD, 0, 4.2, 0); d.add(rbox(3.8, 0.34, 3.7, 0.16), 0x4b5f52, CLOTH, 0, 4.55, -0.05); for (const z of [-1.9, 2.05]) d.add(box(3.8, 0.24, 0.16, 0.04), c, WOOD, 0, 2.0, z);
}

// ---------------------------------------------------------------- a magnifying glass, lying: under it the print is larger. `under`: what it lies on, [rect of the sheet, how big that is, where on it the glass lies (0..1 from the left, from the top)]
export function loupe(d, x, z, ry, under = null) {
  d.at(x, 0, z, { ry }, () => { d.brass(lathe([[0.415, 0], [0.47, 0.015], [0.485, 0.06], [0.47, 0.105], [0.415, 0.12], [0.405, 0.06], [0.415, 0]], 48), 0, 0.02, 0); d.add(lathe([[0, 0], [0.058, 0], [0.062, 0.22], [0.075, 0.26], [0.060, 0.30], [0.085, 0.42], [0.102, 0.80], [0.088, 1.20], [0.066, 1.32], [0.092, 1.40], [0.078, 1.48], [0, 1.50]], 18), 0x35201a, WOOD, 0, 0.088, 0.46, { rx: PI / 2 }); d.brass(lathe([[0.066, 0], [0.070, 0.02], [0.070, 0.22], [0.082, 0.26], [0.064, 0.30]], 18), 0, 0.088, 0.455, { rx: PI / 2 }); });
  if (under) { const [[rx, ry0, rw, rh], w, h, a, b, turn = 0] = under, n = 40, S = 0.41, zoom = 1.9; const P = d.t, base = P.P.length / 3, e = M0.multiplyMatrices(d.k.m, M1.makeTranslation(x, 0.075, z)), v = new THREE.Vector3(), nn = new THREE.Vector3(0, 1, 0).transformDirection(e); for (let i = 0; i <= n; i++) { const t = i / n * TAU, R = i === n ? 0 : S; v.set(Math.cos(t) * R, 0, Math.sin(t) * R); const ox = (v.x * Math.cos(turn) - v.z * Math.sin(turn)) / zoom, oz = (v.x * Math.sin(turn) + v.z * Math.cos(turn)) / zoom; v.applyMatrix4(e); P.P.push(v.x, v.y, v.z); P.N.push(nn.x, nn.y, nn.z); P.U.push((rx + (a + ox / w) * rw) / 1024, 1 - (ry0 + (b + oz / h) * rh) / 1024); } for (let i = 0; i < n; i++) P.I.push(base + i, base + n, base + (i + 1) % n); }
  const g = new THREE.Mesh(once('lens', () => { const q = new THREE.SphereGeometry(0.9, 30, 8, 0, TAU, 0, 0.47).translate(0, -0.80, 0); return q; }), once('lens mat', () => new THREE.MeshStandardMaterial({ color: 0xcfe6ea, transparent: true, opacity: 0.16, roughness: 0.04, depthWrite: false }))); g.position.set(x, 0.055, z); g.castShadow = false; g.name = 'the lens'; g.renderOrder = 0.65; return g;
}

// ---------------------------------------------------------------- the last sun behind somebody: a bright edge with a hard border on hair, shoulders and arms, on the side it comes from
// (instead of the light of the sky that everything else has round its edges, engine/look.js: his hair is many locks, and it drew a row of white dots along each of them)
export function rimmed(o, k = 1, fill = 1) {
  const made = new Map(); o.traverse((q) => { const m = q.material; if (!q.isMesh || !m.isMeshStandardMaterial || m.side === THREE.BackSide) return; if (!made.has(m)) made.set(m, amend(twin(m), `rim${k},${fill}`, ['#include <opaque_fragment>', `
    outgoingLight *= ${fill.toFixed(2)};
    #if NUM_DIR_LIGHTS > 0
    { vec3 n_ = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), v_ = normalize(vViewPosition), t_ = directionalLights[0].direction; float f_ = 1.0 - max(dot(n_, v_), 0.0), a_ = dot(n_.xy, normalize(t_.xy + 1e-4)), w_ = fwidth(f_) + 0.02; outgoingLight += directionalLights[0].color * RECIPROCAL_PI * ${k.toFixed(2)} * smoothstep(0.74 - w_, 0.74 + w_, f_) * smoothstep(0.30, 0.52, a_) * (0.09 + 0.80 * diffuseColor.rgb); }
    #endif
    #include <opaque_fragment>`], ['#include <common>', '#include <common>\n#define uLkRimK 0.0'])); q.material = made.get(m); }); return o;
}

// ---------------------------------------------------------------- the hall round the table. put(object, X, Y, Z, turn): in decimetres, see ROOM; F: the way's frame (places/tokyoparts.js)
export function* hall(W, { F, L, put, seed }) {
  const { FLOOR, WALL, SILL, HIGH, UP, TOP, CEIL, BAYS, STACKS, AISLE, RIGHT } = ROOM, LEFT = -26, cx = (LEFT + RIGHT) / 2, wide = RIGHT - LEFT, WHITE = 0x8f8790, FRAME = 0x37363b, lay = (k, name, X = 0, Y = 0, Z = 0, a = 0, shadow = false) => { const o = L.mesh(k.geo(0), shadow); o.name = name; return put(o, X, Y, Z, a); };
  // ---- the wall with the windows: piers, the broad beam between the lower and the upper lights, thin bars
  // (one sheet with holes: boxes set side by side show a hair of light at every joint)
  { const k = new Kit(71), g = new Kit(72), hole = (a, b, y0, y1) => new THREE.Path([[a, y0], [a, y1], [b, y1], [b, y0]].map(p => new THREE.Vector2(...p))), S = new THREE.Shape([[LEFT, FLOOR], [RIGHT, FLOOR], [RIGHT, CEIL], [LEFT, CEIL]].map(p => new THREE.Vector2(...p))); for (const [a, b] of BAYS) S.holes.push(hole(a, b, SILL, HIGH), hole(a, b, UP, TOP)); k.add(new THREE.ExtrudeGeometry(S, { depth: 1.2, bevelEnabled: false }).translate(0, 0, -1.2), WHITE, FLAT, 0, 0, 0, { v: 0 });
    const wall = new THREE.Mesh(k.geo(0), plainKit(L)); wall.name = 'window wall'; put(wall, 0, 0, WALL);
    for (const [a, b] of BAYS) for (const [y0, y1, bars] of [[SILL, HIGH, [0.46]], [UP, TOP, []]]) { const m = (a + b) / 2, w = b - a; for (const e of [-1, 1]) { g.add(box(0.34, y1 - y0, 0.8, 0.04), FRAME, FLAT, m + e * (w / 2 - 0.17), (y0 + y1) / 2, -0.5); g.add(box(w, 0.34, 0.8, 0.04), FRAME, FLAT, m, e > 0 ? y1 - 0.17 : y0 + 0.17, -0.5); } for (const t of [1 / 3, 2 / 3]) g.add(box(0.26, y1 - y0, 0.7, 0.04), FRAME, FLAT, a + w * t, (y0 + y1) / 2, -0.5); for (const t of bars) g.add(box(w, 0.30, 0.7, 0.04), FRAME, FLAT, m, y0 + (y1 - y0) * t, -0.5); }
    lay(g, 'window bars', 0, 0, WALL); const p = []; for (const [a, b] of BAYS) for (const [y0, y1] of [[SILL, HIGH], [UP, TOP]]) p.push([(a + b) / 2, (y0 + y1) / 2, b - a, y1 - y0]); const G = new Pics(1, 1), m = new THREE.Matrix4(); for (const [x, y, w, h] of p) G.add(m.makeTranslation(x, y, 0), w, h, [0, 0, 1, 1]); put(L.glass(G.geo()), 0, 0, WALL - 0.55); yield; }
  // ---- low shelves under the sill, and what stands on them against the light
  { const d = new Shelfmark(73), Z = 0, h = SILL - FLOOR, w = BAYS[2][1] - BAYS[0][0], x0 = BAYS[0][0]; d.add(rbox(w + 0.4, 0.34, 3.3, 0.06), OAK, WOOD, 1, h - 0.17, Z + 1.6, { g: 0 }); d.add(box(w, 0.7, 2.9, 0.03), DEEP, WOOD, 1, 0.35, Z + 1.45); d.add(box(w, h, 0.1, 0.01), 0x6e4a32, WOOD, 1, h / 2, Z + 0.1); for (let i = 0; i <= 6; i++) d.add(box(0.26, h - 0.3, 3.0, 0.03), OAK, WOOD, x0 + w * i / 6, h / 2, Z + 1.5, { g: 1 }); d.add(box(w, 0.2, 2.9, 0.02), OAK2, WOOD, 1, 2.95, Z + 1.45);
    d.at(-15.6, h, 1.6, { s: 2.6 }, () => potPlant(d)); d.at(12.2, h, 1.7, { s: 2.2, ry: 1 }, () => potPlant(d)); for (const [x, n, k] of [[-10.6, 9, 0], [5.0, 7, 12], [16.0, 8, 21]]) { let X = x; for (let i = 0; i < n; i++) X = bookUp(d, X, h, 2.4, { w: 1.5, h: 2.0 + d.r() * 0.5, t: 0.2 + d.r() * 0.25, n: k + i }) + 0.01; bookUp(d, X + 0.45, h, 2.4, { w: 1.4, h: 2.0, t: 0.22, n: k + n, lean: -0.22 }); }
    put(d.mesh(L, 'under the window'), 0, FLOOR, WALL + 0.02); yield; }
  // ---- the shelves on the right
  for (const [i, [Z, bays]] of STACKS.entries()) { const d = new Shelfmark(81 + i); stack(d, bays, { sign: [[0, 1], [2, 3]][i], from: i * 11 }); put(d.mesh(L, 'shelves'), AISLE, FLOOR, Z); yield; }
  { const k = new Kit(74), Z0 = 14; k.add(new THREE.PlaneGeometry(Z0 - WALL, CEIL - FLOOR).rotateY(-PI / 2), 0xc4b6a4, FLAT, RIGHT, (CEIL + FLOOR) / 2, (Z0 + WALL) / 2, { v: 0 }); k.add(new THREE.PlaneGeometry(Z0 - WALL, CEIL - FLOOR).rotateY(PI / 2), 0xc4b6a4, FLAT, LEFT, (CEIL + FLOOR) / 2, (Z0 + WALL) / 2, { v: 0 }); k.add(new THREE.PlaneGeometry(wide, Z0 - WALL).rotateX(PI / 2), 0xb9ada0, FLAT, cx, CEIL, (Z0 + WALL) / 2, { v: 0 }); const o = new THREE.Mesh(k.geo(0), plainKit(L)); o.name = 'walls'; put(o, 0, 0, 0); }
  // ---- the floor: narrow boards along the hall, polished
  { const m = L.lit(groundMat(BOARDS(F.RY), { colour: 0x7b5138, name: 'library floor' }), { gloss: 0.8 }), f = new THREE.Mesh(new THREE.PlaneGeometry(wide, 14 - WALL).rotateX(-PI / 2), m); f.receiveShadow = true; f.name = 'floor'; put(f, cx, FLOOR, (14 + WALL) / 2); }
  // ---- chairs along the table
  for (const [x, z, a] of [[7.6, -2.5, -PI / 2 - 0.10], [7.9, -10.6, -PI / 2 + 0.16], [7.5, -19.4, -PI / 2 - 0.04], [-7.8, -13.5, PI / 2 + 0.10], [-7.6, -21.0, PI / 2 - 0.08]]) { const d = new Desk(75); chair(d); put(d.mesh(L, 'a chair'), x, FLOOR, z, a + PI); }
  yield; { const d = new Desk(75); chair(d); put(d.mesh(L, 'a chair'), 11.2, FLOOR, -34.2, 0.55); for (const [X, Z, a, o] of [[11.2, -34.2, 0.55 + PI, { who: 'oldM', pose: 'read', seed: 3 }], [16.6, -28.6, PI, { who: 'coatF', pose: 'stand', seed: 5 }]]) { const q = person(o); q.userData.big = true; rimmed(q, 0.8); put(q, X, FLOOR, Z, a); q.scale.setScalar(10 * DM); } }
  yield; for (const _ of outside(W, F, put, seed)) yield;
}
const plainKit = (L) => L.plain ??= L.lit((() => { const m = twin(once('library plain kit', () => { const q = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }); q.defines = { ...q.defines, LOOK_GROUND: '' }; q.customProgramCacheKey = () => 'library plain kit'; return q; })); return m; })());
// boards and table tops run along the way: a (RY) says how the way lies
const AXES = (a) => `vec2 A = vec2(${Math.sin(a).toFixed(5)}, ${Math.cos(a).toFixed(5)}), q = vec2(dot(p, A), dot(p, vec2(-A.y, A.x)));`;
const BOARDS = (a) => `{ ${AXES(a)} float W = 6.8, row = floor(q.y / W), s = q.x + gH(vec2(row, 5.0)) * 90.0, L = 66.0, n = floor(s / L), id = gH(vec2(n, row)); vec2 f = vec2(fract(s / L) * L, fract(q.y / W) * W); float g = gN(vec2(s * 0.10 + id * 30.0, q.y * 1.9)) * 0.6 + gN(vec2(s * 0.4, q.y * 5.0 + id * 9.0)) * 0.4, j = max(gLine(min(f.y, W - f.y), 0.12), gLine(min(f.x, L - f.x), 0.12)); c *= mix(vec3(0.80, 0.74, 0.72), vec3(1.16, 1.10, 1.02), id) * (0.84 + 0.30 * g); c *= 1.0 - 0.5 * j; rough = 0.34 + 0.2 * g; }`;
// the varnished table top: broad staves, long figure with darker flames, pores, a worn shine
export const TABLETOP = (a) => `{ ${AXES(a)} float W = 13.0, w = floor((q.y + 3.0) / W), id = gH(vec2(w, 3.0)); q.x += id * 71.0; float warp = gN(vec2(q.x * 0.018, q.y * 0.15 + id * 9.0)), big = gN(vec2(q.x * 0.03 + 4.0, q.y * 0.5 + 2.2 * warp)), ring = abs(fract(q.y * 0.46 + 3.2 * warp + 0.30 * gN(vec2(q.x * 0.06, q.y * 0.35))) - 0.5) * 2.0;
  float streak = gN(vec2(q.x * 0.16, q.y * 3.4)), pore = gN(vec2(q.x * 0.55, q.y * 13.0)); c *= 0.86 + 0.16 * id + 0.20 * (big - 0.5); c = mix(c, c * vec3(0.62, 0.50, 0.42), 0.62 * smoothstep(0.45, 1.0, ring) * (0.35 + 0.65 * big)); c *= 0.95 + 0.12 * (streak - 0.5) - 0.20 * smoothstep(0.62, 0.86, pore) * fine; float j = fract((q.y + 3.0) / W) * W; c *= 1.0 - 0.55 * gLine(min(j, W - j), 0.05);
  rough = 0.26 + 0.12 * streak + 0.16 * smoothstep(0.45, 0.75, gN(q * vec2(0.05, 0.09) + 21.0)); }`;

// ---------------------------------------------------------------- what the windows let through, drawn; and what one sees in them
// the branch of a cherry tree without leaves, on a canvas: from (x, y) upward
const branch = (g, r, x, y, a, l, t, thin = 0.7, room = null) => { if (t < 0.55 || l < 3) return; const near = (x, y) => room ? Math.max(0, Math.min(1, x / (0.16 * room), (room - x) / (0.16 * room), y / (0.13 * room))) : 1; let X = x, Y = y, A = a; const n = 5, P = []; for (let i = 0; i < n; i++) { A += (r() - 0.5) * 0.34; X += Math.cos(A) * l / n; Y += Math.sin(A) * l / n; const e = near(X, Y); if (e <= 0.02) return; t *= 0.55 + 0.45 * Math.min(1, e * 1.6); g.lineWidth = t * (1 - 0.35 * i / n); g.beginPath(); g.moveTo(P.length ? P[P.length - 1][0] : x, P.length ? P[P.length - 1][1] : y); g.lineTo(X, Y); g.stroke(); P.push([X, Y, A]); }
  for (const [i, p, k] of [[1, 0.35, 0.55], [2, 0.6, 0.62], [3, 0.5, 0.7]]) if (r() < p) { const [u, v, w] = P[i], e = r() < 0.5 ? 1 : -1; branch(g, r, u, v, w + e * (0.55 + r() * 0.45) - Math.cos(w) * 0.10, l * k, t * thin * 0.62, thin, room); } const e = r() < 0.5 ? 1 : -1; branch(g, r, X, Y, A + e * (0.20 + r() * 0.2), l * (0.78 + r() * 0.14), t * thin * 0.94, thin, room); branch(g, r, X, Y, A - e * (0.42 + r() * 0.35) - Math.cos(A) * 0.08, l * (0.66 + r() * 0.16), t * thin * 0.72, thin, room); };
// him: [X, Y, half a width, height] of what he covers, as the sun sees him, in the plane of the window
export const sunlit = (him) => (g, w, h) => {
  const { SILL, HIGH, UP, TOP, BAYS } = ROOM, x0 = BAYS[0][0], x1 = BAYS[2][1], X = (x) => (x - x0) / (x1 - x0) * w, Y = (y) => (TOP - y) / (TOP - SILL) * h, sx = w / (x1 - x0), sy = h / (TOP - SILL); g.fillStyle = '#fff'; for (const [a, b] of BAYS) for (const [y0, y1] of [[SILL, HIGH], [UP, TOP]]) g.fillRect(X(a + 0.3), Y(y1 - 0.3), (b - a - 0.6) * sx, (y1 - y0 - 0.6) * sy);
  g.fillStyle = '#000'; for (const [a, b] of BAYS) { for (const t of [1 / 3, 2 / 3]) g.fillRect(X(a + (b - a) * t - 0.14), 0, 0.28 * sx, h); g.fillRect(X(a), Y(SILL + (HIGH - SILL) * 0.46 + 0.16), (b - a) * sx, 0.32 * sy); }
  soften(g, 1.5, (g) => { g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.62)'; const r = rng(17); for (const [x, y, a, l, t] of [[-19, 3, -1.15, 34, 7], [-7, 1, -1.9, 38, 6], [9, 2, -1.3, 34, 6]]) branch(g, r, X(x), Y(y), a, l, t); });
  g.filter = 'blur(2px)'; g.fillStyle = '#000'; if (him) { const [x, y, a, t] = him; g.beginPath(); g.ellipse(X(x), Y(y + t * 0.76), a * 0.36 * sx, t * 0.25 * sy, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X(x), Y(y + t * 0.12), a * 0.9 * sx, t * 0.42 * sy, 0, 0, TAU); g.fill(); g.fillRect(X(x - a * 0.9), Y(y + t * 0.1), a * 1.8 * sx, t * 0.5 * sy); }
};
const tree = () => once('the bare tree', () => { const t = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round'; const r = rng(9); branch(g, r, w * 0.42, h + 6, -PI / 2 + 0.06, h * 0.235, 24, 0.72, w); }, false); t.anisotropy = 4; return t; });
// Tokyo behind the panes, against the sun. It goes along with the camera, so it lies as far off as a city does; one look is worth sixty metres near by and six hundred far off
function* outside(W, F, put, seed) {
  const g = new THREE.Group(), k = new Blocks({ seed }), r = rng(seed * 7 + 1), H = 13; g.name = 'the city outside'; g.userData.keep = true; const at = (f, s) => ({ x: Math.sin(F.RY) * f - Math.cos(F.RY) * s, z: Math.cos(F.RY) * f + Math.sin(F.RY) * s });
  const house = (f, s, far, w, d, h, turn) => { const S = f / far, q = at(f, s); k.at(q.x, q.z, F.RY + PI + turn, { y: -H * S, s: S, lit: 0.55 }); if (h > 44) k.tower(w, d, h); else k.mid(w, d, h, { sign: 0 }); };
  for (const [f, far, low, high, n, gap] of [[350, 92, 7, 15, 15, 1.5], [420, 150, 12, 26, 18, 2.5], [520, 270, 20, 44, 20, 5], [640, 480, 40, 104, 20, 9]]) { const S = f / far, all = f * 1.9; let s = -all * 0.52; while (s < all * 0.62) { const w = (12 + r() * 14) * (far > 200 ? 1.5 : 1), h = low + (high - low) * r() ** 1.7; if (r() < 0.94) house(f + r() * 12, s + w * S / 2, far, w, w * (0.6 + r() * 0.4), h, (r() - 0.5) * 0.3); s += w * S + gap * S * (0.3 + r()); } yield; }
  const m = k.mesh('the city outside', { lit: 0.42, air: 1.0, ground: -400, tone: 0.80 }); m.traverse(o => { if (o.material) o.material.defines = { ...o.material.defines, LOOK_OUT: '' }; }); g.add(m); yield; W.add(g, 0, 0);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(1500, 700).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x5b5560, roughness: 1 })); far.material.defines = { ...far.material.defines, LOOK_OUT: '' }; far.name = 'the ground out there'; far.userData.keep = true; F.put(far, -ROOM.WALL * DM + 352, 0, -50);
  const c0 = F.at(35, -7); W.before((R, cam) => { if (!g.visible) return; const x = cam.position.x, z = cam.position.z; g.position.set(x + (c0.x - x) * 0.05, cam.position.y, z + (c0.z - z) * 0.05); g.updateMatrixWorld(true); });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a5562, roughness: 1, alphaMap: tree(), transparent: true, depthWrite: false, side: THREE.DoubleSide }); wood.defines = { ...wood.defines, LOOK_OUT: '' }; for (const [x, y, z, w, e] of [[-14.5, 9.5, -46, 34, 1], [19, 8.0, -50, 32, -1]]) { const o = new THREE.Mesh(once('a plane', () => new THREE.PlaneGeometry(1, 1)), wood); o.scale.set(w * e, w, 1); o.castShadow = false; o.name = 'a bare tree'; const q = new THREE.Group(); q.add(o); q.name = 'a bare tree'; put(q, x, y, z); }
}
