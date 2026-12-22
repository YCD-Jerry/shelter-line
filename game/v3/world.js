// The first 40 seconds and on (bars 1-32), each four-bar phrase its own picture:
//   bars 1-4   her room in the morning;
//   bars 5-8   the same evening, under a round glass dome, violet light (the idea of the old dome build, new models);
//   bars 9-12  night: the dome comes apart into pixels, glowing towers build themselves;
//   bars 13-16 the world being built: blocks of earth come up out of the ground and grow taller with every beat,
//              until they are the walls of the red canyon (bar 17);
//   then the canyon, the golden tree in the snow, the icicle cave and the aurora;
//   bars 33-48 the meadow after the first crown: a grass slope, standing stones in the sun, a field of flowers, and the
//              big tree with the swing, where the picture flickers as the line goes by (as in the film);
//   bars 49-52 the bamboo shallows (crystals carry the line in the rest); bars 53-56 the ice cliff under a purple
//              night, the frozen falls, the second crown at bar 57;
//   bars 57-64 reality breaks in, cut after cut as in the film: the bath over a dead land (and the red planet), a
//              black-and-white wood hung with white and red boxes, her room at dusk.
// Every change of scene is gradual and lands where the phrase ends (Jerry, 2026-12-16): the light turns over the
// last bar, and the next place is already there ahead of the line, growing in as the line comes.
// Everything here is built in code from a few small, rounded pieces.
//
// Jerry's rules this file follows (AGENTS.md section 4):
// - the road is invisible: things frame it, and a missed turn runs into something;
// - every tap gets an answer: the thing standing at that corner reacts (no rings on the floor);
// - close camera, few models, film colours.
import * as THREE from 'three';
import { tween, ease, clamp, lerp, smooth } from '../engine/tween.js';
import { MPB, SPB, LINE_W, distToPath, posAt, segAt, beatNear, LIFT, LIFTS, liftAt, yAt, HIGH, hopAt } from './path.js';
import { lookScene, lookUpdate, setWind, LOOKCFG } from './look.js';
import { viewAt } from './camview.js';
import { buildPlush, buildToolCart, buildRocketPart, strataGeo } from './models_fable.js';
import * as PL from './plants.js';   // (round 16) plants modelled as plants: branching wood, leaf-card crowns
import { CRYC, crystalNight, cliffTopTex, cloudSeaMat, poolGeo, poolMat, CLIFF_PAL, cliffPulse, cliffWarm, ridgeMotesBuild, ridgeMotes, ridgeTap } from './zone_cliff.js';   // the crystal ridge's look (bars 53-56)
import { auroraDustBuild, auroraMeteors, auroraDetail, auroraDustTap } from './zone_aurora.js';   // diamond dust, shooting stars (bars 30-32)
import { meadowGrass, meadowLook, firefliesBuild, firefliesTap, MEADOW_NIGHT, driftPlan, spireGeos, meadowLifeBuild, meadowLifeUpdate, meadowTap, nightSkyBuild, nightSkyUpdate } from './zone_meadow.js';   // the meadow's grass and night (bars 33-48)
import { rockFinish, groundFinish, cliffGeo, crackGeo, farLand, FAR_Y, ROCKU, FOAM_GLSL } from './zone_canyon.js';   // the canyon's split rock, ground, far land and water; the cave's frosted rock
import { DUSK_PAL, DUSK_SK, DUSK_AFTER, DUSK_GLSL } from './zone_dusk.js';   // the dusk over the hill and the pad (bars 92-99)
import { deepBuild, deepUpdate, deepTap } from './zone_deep.js';   // the deep (bars 100-110)
import { flightBuild, flightUpdate, flightTap, FLIGHT_SK } from './zone_stars.js';   // the flight (bars 115-122)
import { SOILU, soilTap, stones, skinOf, flockOf, groundOf, daySea, makeCairn } from './zone_soil.js';   // the land building itself out of stones (bars 12-16)
import { isleBuild, isleUpdate, isleTap, makeReedTuft, ISLE_SKY, ISLE_MIST, isleSun } from './zone_isle.js';   // the mirror (bars 110-114)
// (round 13, Jerry 2026-12-20: the street's models were rough; use Blender.) Props modelled in Blender in the cloud
// (art/blender/street_r13.py), exported as plain triangles with smooth normals, one part per material
const BLEND = await fetch(new URL('./models/street.json', import.meta.url)).then(r => r.json()).catch(() => ({}));
const BLENDG = {};
function blendModel(name) {
  const parts = BLEND[name]; if (!parts) return null;
  const g = new THREE.Group();
  parts.forEach((pt, i) => {
    const key = name + i;
    if (!BLENDG[key]) {
      const dec = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return new Float32Array(u.buffer); };
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(dec(pt.p), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(dec(pt.n), 3));
      const c = pt.mat.c, m = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace), roughness: pt.mat.r, metalness: pt.mat.m });
      BLENDG[key] = { geo, m };
    }
    const o = new THREE.Mesh(BLENDG[key].geo, BLENDG[key].m); o.castShadow = true; o.receiveShadow = true; g.add(o);
  });
  return g;
}

// Round 5 (Jerry, 2026-12-17: "all elements must follow the film strictly"), every boundary set from the film's own cuts:
export const DOME = 22;          // bar 6.3: her room's walls have broken into pixels (bar 6) and it is a glass room in the sky
export const SOIL = 46;          // bar 12.3: the far hills are traced in light, slabs of olive earth fly in and pile up
export const CANYON = 64;        // bar 17: the red rock canyon, first as a line drawing (bars 17-19), in colour from bar 19.4 (COLOUR)
export const COLOUR = 75;        // bar 19.4: the film cuts to the canyon in colour (cobalt sky, red rock, the light pillar)
export const SNOW = 103, CAVE = 107, AURORA = 116;  // the film's cuts: bar 26.4 snow on leaves in a golden light, 27.4 the icicle cave, 30.1 the aurora
const TREE_A = 90.8, TREE_B = 97.4;
const TMOVE = { U0: 91.1, U1: 92.3, G1: 94.2, D1: 95.15 };   // the big tree comes up out of the ground, glides over, puts its roots down (codeTreeUpdate)   // the big tree: right of the way here (gem 3 in its shade), then left of it, well ahead (the film, bars 22-24)
export const MEADOW = 128;        // bar 33: the first crown, and the meadow (film: running over the grass, stones in the sun, the swing tree)
export const BAMBOO = 192, CLIFF = 208;   // bar 49 the bamboo shallows (crystals, water), bar 53 the ice cliff under a purple night
// bars 57-64, reality breaks in: the film's hard cuts, frame by frame (2026-12-17): bar 56.4+ the bath (out of the dark
// cliff), bar 59.1+ black and white, bar 62.3+ her room at dusk
export const BATH = 223.45, BW = 232.5, DUSK = 246.55;
export const SKY = 256.4, DRAW = 258.6, PIXEL = 264;   // bars 65-68 (round 12): her room a glass box in the pale blue sky; the street on her tablet as a line drawing; rebuilt by cyan pixels
// bars 69-72 (round 13; the film, bars 69-72, her memories): 69 a Japanese room in golden light; 70 a little girl with a
// red school bag runs out of it; 70.7 a path under cherry trees to a bright doorway; 71.7 white space, rows of coloured
// pixels; 72.6 a tunnel of magenta petals; the third crown at 73
export const WASHI = 272, SAKURA = 278.75, WSPACE = 282.75, PETAL = 286.5;
// Round 14 (Jerry 2026-12-20 11:03: build the rest of the music, not the epilogue). Bars 73-122, after the film: her
// memories of her father go by (the park and the swing, her room at night, his desk of screens, the kitchen and the
// Christmas tree, the shrine under the cherries and its red gates); then his side: the satellite picture, the hangar
// where he builds the pod, the hill under the red sky; the pod; the pillar of light it goes up in; the dark of the
// sim, screens of her tablet drifting; an island of grass in the sky; the stars. From bar 73 an amber line (her
// father) runs beside the pink one, and it is the amber one you steer (AGENTS.md 6); at bar 88 the pink one stops; at
// bar 96 the amber one stops under the pillar and the pink one goes on from there.
export const PARK = 290.5, NURSE = 306.6, LAB = 315, HOME = 322.6, SHRINE = 332.6, HANGAR = 348.5, HILL = 366, LAUNCH = 380, VOID = 396.2, ISLE = 438.1, STARS = 456.5;
export const AMBER0 = 288, PINKSTOP = 348, AMBEREND = 380, COMP = 1.6;   // (COMP: the pink line runs this far off the way, at (-COMP, +COMP): main.js)
const PILLARB = 390.3;          // bar 98.3: the pillar of light
// the places from bar 57 on, in order: name, the beat its front comes over, its floor's zone in the grid
const REALZ = [['bath', BATH, 9], ['bw', BW, 10], ['dusk', DUSK, 11], ['sky', SKY, 12], ['street', DRAW, 13], ['washi', WASHI, 14], ['sakura', SAKURA, 15], ['white', WSPACE, 16],
  ['park', PARK, 17], ['nurse', NURSE, 18], ['lab', LAB, 19], ['home', HOME, 20], ['shrine', SHRINE, 21], ['hangar', HANGAR, 22], ['hill', HILL, 23], ['launch', LAUNCH, 24], ['void', VOID, 25], ['isle', ISLE, 26], ['stars', STARS, 27]];
const realOf = (beat) => { let z = null; for (const q of REALZ) if (beat >= q[1]) z = q; return z; };
const REALD = 11;                // the floor of bars 57-64 is a slab this deep (the bath stands up out of the dead land)
// the meadow's phrases, from the film (bars 33-48): 33-35 running over the grass; 36-38.2 the stones rise and carry the
// line up onto high ground (path.js LIFTS[0]); 38.3-42 the swing oak, the picture flickers (42); 43-44 a lone tree under
// a deep blue sky, small white stones; 45-48 night, three amber lamps hanging in the dark (her room in the film); black
const M_STONES = 140, M_HIGH = 150, M_LONE = 168, M_NIGHT = 176, M_DARK = 189.6;
const CLIFFY = LIFTS[1].h;       // the ice cliff's top: as high as the crystals carried the line (they don't set it down)
const FLOOR_R = 17;              // the floor reaches this far from the route (fills the picture, like a real room)
const CELL = 1.6;                // floor is cut on this grid, so its edge reads as pixels
const GAP = 0.55;                // clear space between the side of the line and any object
const HALF = LINE_W / 2;

// ---------------------------------------------------------------- colours (from the film frames)
export const COL = {
  wood: 0xb88d66, woodDark: 0x4f4034, woodMid: 0x7a5c44, cream: 0xf0e4d0, white: 0xf3eee8,
  rose: 0x9a6174, roseLight: 0xc78f9b, blush: 0xe6c0c2, brass: 0xc9a160, sage: 0x99a48c,
  slate: 0x7f90a6, ochre: 0xc79a52, bearFur: 0xb59d81, bearShirt: 0x97afc8,   // the bear after the film: tan fur, a pale blue tee
  ink: 0x2c2630, pixel: 0xbff6ff, amber: 0xffb257, line: 0xff9fc2,
};
const BOOKS = [COL.rose, COL.cream, COL.sage, COL.slate, COL.ochre, COL.roseLight, 0x8c6a58];

// ---------------------------------------------------------------- small helpers
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const GEO = new Map();
// rounded box: flat faces, edges rounded with radius r (soft, toy-like; the whole look depends on it)
export function rbox(w, h, d, r = 0.12) {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const key = `b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`;
  if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const map = (t, half) => { const a = Math.abs(t); if (a <= 0.125 + 1e-6) return t / 0.125 * (half - r); return Math.sign(t) * (half - r + r * (a - 0.125) / 0.375); };
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), w / 2), map(p.getY(i), h / 2), map(p.getZ(i), d / 2));
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    nn.copy(v).sub(c);
    if (nn.lengthSq() < 1e-10) nn.set(n.getX(i), n.getY(i), n.getZ(i));
    nn.normalize();
    v.copy(c).addScaledVector(nn, r);
    p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  g.computeBoundingSphere();
  GEO.set(key, g); return g;
}
// lighter rounded box (one step of rounding): for the hundreds of small pieces in the heaps
export function rboxLite(w, h, d, r = 0.08) {
  r = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const key = `l${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`;
  if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const map = (t, half) => { const a = Math.abs(t); if (a <= 0.25 + 1e-6) return t / 0.25 * (half - r); return Math.sign(t) * (half - r + r * (a - 0.25) / 0.25); };
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), w / 2), map(p.getY(i), h / 2), map(p.getZ(i), d / 2));
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    nn.copy(v).sub(c); if (nn.lengthSq() < 1e-10) nn.set(n.getX(i), n.getY(i), n.getZ(i)); nn.normalize();
    v.copy(c).addScaledVector(nn, r); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  g.computeBoundingSphere(); GEO.set(key, g); return g;
}
// ---- finer small things: pillows, real books, lidded boxes, lettered blocks, a striped ball
function mergeGeos(list) {        // [geometry, x, y, z] -> one non-indexed geometry (position + normal + uv)
  const pos = [], nor = [], uv = [];
  for (const [g0, x = 0, y = 0, z = 0] of list) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()).translate(x, y, z);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    if (g.attributes.uv) uv.push(...g.attributes.uv.array); else for (let i = 0; i < g.attributes.position.count; i++) uv.push(0, 0);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.computeBoundingSphere(); return out;
}
// a cushion: square-ish in plan, full in the middle, pinched at the corners and edges
export function pillowGeo(w, h, d, pinch = 0.45, e2 = 0.22) {
  const key = `p${w},${h},${d},${pinch},${e2}`; if (GEO.has(key)) return GEO.get(key);
  const g = new THREE.SphereGeometry(1, 28, 14), p = g.attributes.position, sgn = (v, m) => Math.sign(v) * Math.pow(Math.abs(v), m);
  for (let i = 0; i < p.count; i++) {
    const y = clamp(p.getY(i), -1, 1), phi = Math.asin(y), th = Math.atan2(p.getZ(i), p.getX(i)), cp = Math.cos(phi);
    const X = cp * sgn(Math.cos(th), e2), Z = cp * sgn(Math.sin(th), e2), Y = sgn(Math.sin(phi), 0.75);
    const f = (1 - pinch * X * X) * (1 - pinch * Z * Z);
    p.setXYZ(i, X * w / 2, Y * h / 2 * f, Z * d / 2);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); GEO.set(key, g); return g;
}
// a book lying flat, 1.3 x 0.26 x 1.0: cover = two boards + a rounded spine; pages = the cream block + a gilt band
function bookGeos() {
  if (GEO.has('bookCover')) return { cover: GEO.get('bookCover'), pages: GEO.get('bookPages') };
  const board = new THREE.BoxGeometry(1.3, 0.035, 1.0);
  const cover = mergeGeos([[board, 0, 0.1125, 0], [board, 0, -0.1125, 0], [rboxLite(1.3, 0.26, 0.08, 0.035), 0, 0, -0.47]]);
  const pages = mergeGeos([[rboxLite(1.24, 0.19, 0.92, 0.02), 0, 0, 0.03], [new THREE.BoxGeometry(1.32, 0.012, 0.1), 0, 0.132, -0.33]]);
  GEO.set('bookCover', cover); GEO.set('bookPages', pages); return { cover, pages };
}
function boxGeos() {
  if (GEO.has('boxBody')) return { body: GEO.get('boxBody'), lid: GEO.get('boxLid'), label: GEO.get('boxLabel') };
  const body = rboxLite(1.36, 0.84, 1.06, 0.06).clone().translate(0, -0.08, 0);
  const lid = rboxLite(1.46, 0.18, 1.16, 0.05).clone().translate(0, 0.41, 0);
  const label = mergeGeos([[new THREE.BoxGeometry(0.5, 0.26, 0.02), 0, -0.06, 0.54], [new THREE.BoxGeometry(0.3, 0.08, 0.02), 0, -0.06, -0.54]]);
  GEO.set('boxBody', body); GEO.set('boxLid', lid); GEO.set('boxLabel', label); return { body, lid, label };
}
let LETTERS = null;
function letterTex(i) {
  LETTERS = LETTERS || ['S', 'H', 'E', 'L', 'T', 'R', '★'].map(   // (Jerry 2026-12-21 11:18: the blocks carry the letters of SHELTER, a little secret)
    ch => canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 7; g.beginPath(); g.roundRect(10, 10, 108, 108, 16); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 78px "Arial Rounded MT Bold","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  }));
  return LETTERS[i % LETTERS.length];
}
function blockDecalGeo() {         // a letter panel on the top and the four sides of a 0.75 block
  if (GEO.has('decal')) return GEO.get('decal');
  const pl = new THREE.PlaneGeometry(0.6, 0.6), parts = [];
  const top = pl.clone().rotateX(-Math.PI / 2); parts.push([top, 0, 0.377, 0]);
  for (let k = 0; k < 4; k++) { const f = pl.clone().rotateY(k * Math.PI / 2); const a = k * Math.PI / 2; parts.push([f, Math.sin(a) * 0.377, 0, Math.cos(a) * 0.377]); }
  const g = mergeGeos(parts); GEO.set('decal', g); return g;
}
function ballGeo() {                // six wedges, crisp edges, white caps
  if (GEO.has('ballS')) return GEO.get('ballS');
  const g = new THREE.SphereGeometry(0.55, 24, 16).toNonIndexed(), p = g.attributes.position, cols = [];
  const W = [COL.rose, COL.cream, COL.sage, COL.cream, COL.ochre, COL.cream].map(c => new THREE.Color(c)), white = new THREE.Color(0xf7f3ee);
  for (let i = 0; i < p.count; i += 3) {
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(i + k); cy += p.getY(i + k); cz += p.getZ(i + k); }
    const c = Math.abs(cy / 3) > 0.47 ? white : W[Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 6) % 6];
    for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); GEO.set('ballS', g); return g;
}

function geo(key, make) { if (!GEO.has(key)) GEO.set(key, make()); return GEO.get(key); }
const sphere = (seg = 18) => geo('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
const cyl = (rt, rb, h, seg = 20, open = false) => geo(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
const MATS = new Map();
export function mat(color, o = {}) {
  const key = JSON.stringify([color, o]);
  if (!o.unique && MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.8, metalness: o.m ?? 0,
    emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.op !== undefined, opacity: o.op ?? 1,
    side: o.side ?? THREE.FrontSide, depthWrite: o.dw ?? true, map: o.map ?? null });
  if (!o.unique) MATS.set(key, m);
  return m;
}
function mesh(g, m, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o;
}
const sc = (o, s) => { o.scale.setScalar(s); return o; }, rx = (o, a) => { o.rotation.x = a; return o; };
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let GLOW = null;
export function glowTex() {
  return GLOW || (GLOW = canvasTex(128, 128, (g, w) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)');
    r.addColorStop(0.6, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }));
}
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); s.renderOrder = 5; return s;
}
const WOODS = {};
function woodTex(kind = 'room') {          // 'dome': pale ash planks for the floor of the glass rooms
  const [base, grain, seam] = kind === 'dome' ? [[214, 200, 186], '120,92,66', '96,74,54'] : [[192, 158, 130], '90,55,30', '70,40,25'];
  return WOODS[kind] || (WOODS[kind] = canvasTex(1024, 1024, (g, W, H) => {
    const r = rng(11), rows = 8, rh = H / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 400;
      while (x < W) {
        const L = 260 + r() * 420, v = 0.96 + r() * 0.07;
        g.fillStyle = `rgb(${Math.round(base[0] * v)},${Math.round(base[1] * v)},${Math.round(base[2] * v)})`;
        g.fillRect(x, i * rh, L, rh);
        for (let k = 0; k < 7; k++) {          // grain
          g.strokeStyle = `rgba(${grain},${0.015 + r() * 0.02})`; g.lineWidth = 1 + r() * 2;
          const y = i * rh + 6 + r() * (rh - 12); g.beginPath(); g.moveTo(x, y);
          g.bezierCurveTo(x + L * 0.3, y + (r() - 0.5) * 8, x + L * 0.7, y + (r() - 0.5) * 8, x + L, y + (r() - 0.5) * 6); g.stroke();
        }
        g.fillStyle = `rgba(${seam},.16)`; g.fillRect(x, i * rh, 2, rh);
        x += L;
      }
      g.fillStyle = `rgba(${seam},.2)`; g.fillRect(0, i * rh, W, 2);
    }
  }));
}
let CHECK = null;
const checkTex = () => CHECK || (CHECK = canvasTex(128, 128, (g) => {
  g.fillStyle = '#f1dfe0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d7a3ac';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32);
}));
let FUZZ = null;
function fuzzTex() {        // plush: fine light and dark fibres lying every which way (tiles)
  return FUZZ || (FUZZ = (() => { const t = canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, W); const r = rng(808);
    for (let i = 0; i < 3200; i++) { const x = r() * W, y = r() * W, a = r() * 6.28, L = 2 + r() * 6;
      g.strokeStyle = r() < 0.55 ? `rgba(110,80,50,${0.06 + r() * 0.1})` : `rgba(255,248,235,${0.1 + r() * 0.12})`; g.lineWidth = 1 + r() * 0.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })());
}
// ---------------------------------------------------------------- props
// Each builder returns { g, w, d, h, react(), kind } with footprint w (local x) by d (local z),
// origin at the floor in the middle of the footprint. Front faces local +z.

function makeBooks(r) {
  const g = new THREE.Group(), n = 2 + Math.floor(r() * 3), books = [];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const w = 1.25 + r() * 0.4, d = 0.95 + r() * 0.25, h = 0.22 + r() * 0.12, b = new THREE.Group();
    const bg = bookGeos(), cv = mesh(bg.cover, mat(BOOKS[Math.floor(r() * BOOKS.length)])), pg = mesh(bg.pages, mat(COL.cream));
    for (const o of [cv, pg]) o.scale.set(w / 1.3, h / 0.26, d / 1.0);
    b.add(cv, pg);
    b.position.y = y + h / 2; b.rotation.y = (r() - 0.5) * 0.35; y += h; g.add(b); books.push(b);
  }
  let hop = 0;
  return { g, w: 1.8, d: 1.4, h: y, kind: 'books', react() {
    const b = books[books.length - 1], y0 = b.userData.y0 ?? (b.userData.y0 = b.position.y), r0 = b.rotation.y;
    hop++;
    tween(0.42, k => { b.position.y = y0 + Math.sin(Math.PI * k) * 1.1; b.rotation.y = r0 + ease.out(k) * Math.PI * 0.5; b.rotation.z = Math.sin(Math.PI * k) * 0.25; });
  } };
}

function makeLamp(r, scale = 1.0) {
  const g = new THREE.Group();
  const shadeM = mat(COL.cream, { unique: true, e: 0xffc58a, ei: 0, side: THREE.DoubleSide });
  const bulbM = mat(0xfff1d8, { unique: true, e: 0xffd9a0, ei: 0 });
  g.add(mesh(cyl(0.34, 0.42, 0.14), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.07, 0));
  g.add(mesh(cyl(0.05, 0.05, 1.15, 8), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.7, 0));
  g.add(sc(mesh(sphere(12), bulbM, 0, 1.3, 0, false), 0.17));
  g.add(mesh(cyl(0.36, 0.62, 0.7, 24, true), shadeM, 0, 1.52, 0));
  const halo = glow(0xffc98e, 4.2, 0); halo.position.y = 1.4; g.add(halo);
  g.scale.setScalar(scale);
  let on = false;
  return { g, w: 1.4 * scale, d: 1.4 * scale, h: 1.9 * scale, kind: 'lamp', react() {
    const first = !on; on = true;
    tween(first ? 0.5 : 0.35, k => {
      const a = first ? ease.out(k) : 1 + 0.6 * Math.sin(Math.PI * k);
      shadeM.emissiveIntensity = 0.22 * a; bulbM.emissiveIntensity = 2.2 * a; halo.material.opacity = 0.6 * a;
    });
  } };
}

function makeCushion(r) {
  const g = new THREE.Group(), c = r() < 0.5 ? COL.roseLight : COL.blush;
  const body = mesh(pillowGeo(1.9, 0.7, 1.9), mat(c)); body.position.y = 0.35;
  body.add(mesh(sphere(10), mat(COL.rose), 0, 0.34, 0, false)); body.children[0].scale.set(0.09, 0.05, 0.09);
  g.add(body); g.rotation.y = (r() - 0.5) * 0.4;
  return { g, w: 2.0, d: 2.0, h: 0.62, kind: 'cushion', react() {
    tween(0.45, k => { const s = 1 - 0.35 * Math.exp(-7 * k) * Math.cos(12 * k); body.scale.set(2 - s, s, 2 - s); body.position.y = 0.31 * s; });
  } };
}

function makeFlower(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.42, 0.32, 0.75, 18), mat(COL.white), 0, 0.375, 0));
  g.add(mesh(cyl(0.38, 0.38, 0.05, 18), mat(0x5a4636), 0, 0.73, 0));
  const stem = mesh(cyl(0.04, 0.04, 0.9, 6), mat(COL.sage), 0, 1.15, 0, false); g.add(stem);
  for (const s2 of [-1, 1]) { const lf = mesh(sphere(10), mat(0x8fa07e), s2 * 0.2, 1.05 + (s2 > 0 ? 0.15 : 0), 0, false); lf.scale.set(0.24, 0.05, 0.1); lf.rotation.z = s2 * 0.5; g.add(lf); }
  const head = new THREE.Group(); head.position.y = 1.62; g.add(head);
  const pc = r() < 0.5 ? COL.blush : 0xf6e6e0;
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, p = mesh(sphere(10), mat(pc), Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
    p.scale.set(0.24, 0.1, 0.24); p.visible = false; head.add(p); petals.push(p);
  }
  const bud = mesh(sphere(10), mat(COL.rose), 0, 0, 0); bud.scale.setScalar(0.17); head.add(bud);
  let open = false;
  return { g, w: 1.0, d: 1.0, h: 1.8, kind: 'flower', react() {
    if (!open) { open = true; petals.forEach((p, i) => tween(0.4, k => { p.visible = true; const s = Math.max(0.001, ease.back(k)); p.scale.set(0.24 * s, 0.1 * s, 0.24 * s); }, i * 0.025)); bud.material = mat(COL.ochre); }
    // (once open it stays open: no twitch on later taps)
  } };
}

function makeChest(r) {
  const g = new THREE.Group(), W = 3.4, D = 1.9, H = 2.7;
  g.add(mesh(rbox(W, H, D, 0.1), mat(COL.woodDark), 0, H / 2 + 0.15, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.22, 0.3, 0.22, 0.05), mat(COL.woodDark), sx * (W / 2 - 0.2), 0.15, sz * (D / 2 - 0.2)));
  const drawers = [];
  for (let i = 0; i < 3; i++) {
    const dr = new THREE.Group(); dr.position.set(0, 0.62 + i * 0.8, D / 2 - 0.02);
    dr.add(mesh(rbox(W - 0.3, 0.66, 0.16, 0.05), mat(COL.woodMid)));
    for (const sx of [-0.7, 0.7]) dr.add(sc(mesh(sphere(10), mat(COL.brass, { r: 0.3, m: 0.7 }), sx, 0, 0.12, false), 0.09));
    g.add(dr); drawers.push(dr);
  }
  // something small on top
  const top = r() < 0.5 ? makeFlower(r) : makeBooks(r); top.g.position.set((r() - 0.5) * 1.2, H + 0.15, 0); top.g.scale.setScalar(0.85); g.add(top.g);
  let next = 0;
  return { g, w: W, d: D, h: H + 0.15, kind: 'chest', react() {
    const dr = drawers[next % 3], z0 = D / 2 - 0.02; next++;
    const out = dr.userData.out = !dr.userData.out;
    tween(0.3, k => { const e = ease.back(k); dr.position.z = out ? z0 + 0.55 * e : z0 + 0.55 * (1 - e); });
    top.react();
  } };
}

// a book standing on its spine edge beside the route; it falls away from the route ahead of the line
function makeDomino(r) {
  const g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot);
  const L = 1.35, T = 0.26, H = 1.9, c = BOOKS[Math.floor(r() * BOOKS.length)];
  const b = mesh(rbox(L, H, T, 0.05), mat(c), 0, H / 2, -T / 2);
  b.add(mesh(rbox(L - 0.06, H - 0.12, T * 0.7, 0.03), mat(COL.cream), 0, 0.03, -0.02));
  pivot.add(b);                 // pivot on the bottom edge at local z = 0; falls toward -z
  return { g, w: L, d: T, h: H, fallD: H, kind: 'domino', pivot, react() {
    tween(0.3, k => { b.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * k)); });
  } };
}

// a stack of glowing pixel cubes (the room breaking into pixels): rises out of the floor before the line comes
function makeTower(r, n) {
  const g = new THREE.Group(), S = 1.15, cubes = [];
  const edgesGeo = geo('edges' + S, () => new THREE.EdgesGeometry(new THREE.BoxGeometry(S, S, S)));
  const add = (i) => {
    const c = new THREE.Group();
    const m = mat(0xe8fbff, { unique: true, e: COL.pixel, ei: 0.25, op: 0.82, r: 0.35 });
    const cube = mesh(rbox(S, S, S, 0.04), m); c.add(cube);
    const e = new THREE.LineSegments(edgesGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); c.add(e);
    c.position.y = S / 2 + i * S; c.rotation.y = (r() - 0.5) * 0.12; g.add(c); cubes.push({ c, m }); return c;
  };
  for (let i = 0; i < n; i++) add(i);
  return { g, w: 1.3, d: 1.3, h: n * S, kind: 'tower', react() {
    const c = add(cubes.length), y = c.position.y, top = cubes[cubes.length - 1];
    tween(0.28, k => { c.position.y = y + 5 * (1 - ease.bounce(k)); });
    for (const { m } of cubes) tween(0.5, k => { m.emissiveIntensity = 0.25 + 2.2 * Math.exp(-5 * k); });
  } };
}

// a glass pendant lamp hanging from far above (cord leaves the top of the picture); never in the line's way
function makePendant(r, y = 4.4, style = 'amber') {
  const g = new THREE.Group(), swing = new THREE.Group(); swing.position.y = y + 14; g.add(swing);
  if (style === 'globe') swing.add(mesh(cyl(0.012, 0.012, 4.5, 5), mat(0xb8b2c6), 0, -11.75, 0, false));   // (a fine pale cord: a black one cut across the picture)
  else swing.add(mesh(cyl(0.025, 0.025, 4.5, 6), mat(0x2a2422), 0, -11.75, 0, false));
  if (style === 'globe') {         // the glass rooms (the film, bar 7): a white globe on a long black cord, a dark cap
    swing.add(mesh(cyl(0.09, 0.14, 0.26, 12), mat(0x23272e, { r: 0.4, m: 0.4 }), 0, -14.05, 0, false));
    const globeM = mat(0xffffff, { unique: true, e: 0xfff6e8, ei: 0.35, r: 0.25 });
    swing.add(sc(mesh(sphere(18), globeM, 0, -14.68, 0, false), 0.6));
    const halo = glow(0xfff3dc, 4.2, 0.28); halo.position.y = -14.68; swing.add(halo);
    const phase = r() * 6.28;
    return { g, w: 1.2, d: 1.2, h: 0, kind: 'pendant', hang: true, swing, react() {
      tween(0.6, k => { const a = Math.exp(-4 * k); globeM.emissiveIntensity = 0.35 + 1.6 * a; halo.material.opacity = 0.28 + 0.5 * a; });
      swing.userData.kick = 0.12;
    }, update(t, dt) {
      swing.userData.kick = (swing.userData.kick || 0) * Math.exp(-dt * 1.5);
      swing.rotation.z = Math.sin(t * 1.3 + phase) * (0.012 + swing.userData.kick);
      swing.rotation.x = Math.cos(t * 1.1 + phase) * 0.01;
    } };
  }
  swing.add(mesh(cyl(0.12, 0.16, 0.3, 12), mat(COL.brass, { r: 0.3, m: 0.7 }), 0, -14.1, 0, false));
  const glassM = mat(0xffd9a6, { unique: true, op: 0.55, e: COL.amber, ei: 0.2, r: 0.15, side: THREE.DoubleSide, dw: false });
  const shade = mesh(geo('pshade', () => new THREE.SphereGeometry(0.75, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), glassM, 0, -14.8, 0, false);
  shade.scale.set(1, 0.8, 1);
  swing.add(shade);
  const bulbM = mat(0xfff0d0, { unique: true, e: 0xffc070, ei: 1.5 });
  swing.add(sc(mesh(sphere(12), bulbM, 0, -14.55, 0, false), 0.22));
  const halo = glow(0xffb866, 6, 0.55); halo.position.y = -14.55; swing.add(halo);
  const phase = r() * 6.28;
  return { g, w: 1.2, d: 1.2, h: 0, kind: 'pendant', hang: true, swing, react() {
    tween(0.6, k => { const a = Math.exp(-4 * k); bulbM.emissiveIntensity = 1.5 + 5 * a; halo.material.opacity = 0.55 + 0.45 * a; glassM.emissiveIntensity = 0.2 + 1.2 * a; });
    swing.userData.kick = 0.12;
  }, update(t, dt) {
    swing.userData.kick = (swing.userData.kick || 0) * Math.exp(-dt * 1.5);
    swing.rotation.z = Math.sin(t * 1.3 + phase) * (0.012 + swing.userData.kick);
    swing.rotation.x = Math.cos(t * 1.1 + phase) * 0.01;
  } };
}

// ---- hero pieces
function makeBed() {
  const g = new THREE.Group(), L = 12.5, W = 8.6;      // long side along local x, headboard at -x
  const iron = mat(0x3b3434, { r: 0.45, m: 0.5 });
  g.add(mesh(rbox(L, 0.9, W, 0.12), mat(COL.woodDark), 0, 0.75, 0));
  g.add(mesh(rbox(L - 0.3, 1.0, W - 0.3, 0.4), mat(COL.cream), 0, 1.6, 0));
  // duvet: dusty rose, thrown back toward the foot
  const duvet = mesh(rbox(L * 0.62, 0.7, W + 0.2, 0.34), mat(COL.rose), L * 0.19, 2.25, 0); g.add(duvet);
  const fold = mesh(rbox(1.3, 0.8, W + 0.1, 0.38), mat(COL.roseLight), L * 0.19 - L * 0.31 + 0.3, 2.35, 0); g.add(fold);
  // pillows (one checked, like the film)
  const pc = mesh(rbox(2.0, 0.85, 3.4, 0.4), mat(0xffffff, { map: checkTex() }), -L / 2 + 1.6, 2.4, -1.9); pc.rotation.z = 0.25; g.add(pc);
  const pw = mesh(rbox(2.0, 0.85, 3.4, 0.4), mat(COL.blush), -L / 2 + 1.7, 2.35, 1.8); pw.rotation.z = 0.2; g.add(pw);
  // iron headboard and footboard rails
  for (const [x, h] of [[-L / 2 - 0.1, 4.2], [L / 2 + 0.1, 2.9]]) {
    for (const s of [-1, 1]) g.add(mesh(cyl(0.12, 0.12, h, 10), iron, x, h / 2, s * (W / 2)));
    g.add(rx(mesh(cyl(0.09, 0.09, W, 10), iron, x, h - 0.1, 0), Math.PI / 2));
    g.add(rx(mesh(cyl(0.07, 0.07, W, 10), iron, x, h * 0.62, 0), Math.PI / 2));
    for (let i = 1; i < 7; i++) g.add(mesh(cyl(0.04, 0.04, h * 0.4, 6), iron, x, h * 0.8 - 0.1, -W / 2 + i * W / 7));
    for (const s of [-1, 1]) g.add(sc(mesh(sphere(10), mat(COL.brass, { r: 0.3, m: 0.7 }), x, h + 0.1, s * W / 2), 0.2));
  }
  return { g, w: L + 0.5, d: W + 0.4, h: 4.3, kind: 'bed', react() {
    tween(0.5, k => { const s = 1 + 0.06 * Math.exp(-6 * k) * Math.sin(14 * k); duvet.scale.y = s; fold.scale.y = s; pc.rotation.x = 0.1 * Math.exp(-5 * k) * Math.sin(12 * k); });
  } };
}

// the bear, after the film (Jerry, 2026-12-17: "那个熊应该长这样"): a sewn tan plush sitting with its legs out. A big
// round head, wide-set bead eyes high above a large pale muzzle, a small dark nose and a grumpy "^" mouth, big round
// ears; a pale blue tee with short sleeves and a cream patch on the chest with くま lettered on it.
let TEE = null, KUMA = null;
function cottonTex() {      // a soft cotton weave: faint threads both ways, a little mottled
  return TEE || (TEE = (() => { const t = canvasTex(128, 128, (g, W) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, W); const r = rng(77);
    for (let i = 0; i < W; i += 2) { g.fillStyle = `rgba(60,70,90,${0.03 + r() * 0.03})`; g.fillRect(0, i, W, 1); g.fillRect(i, 0, 1, W); }
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.1 + r() * 0.1})` : `rgba(40,50,70,${0.03 + r() * 0.04})`; g.fillRect(r() * W, r() * W, 2 + r() * 5, 1 + r() * 2); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })());
}
function kumaTex() {        // the chest patch: a cream rounded label, sewn on, with くま in brown
  return KUMA || (KUMA = canvasTex(256, 160, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#f2e8d2'; g.strokeStyle = '#6a4a36'; g.lineWidth = 7; g.beginPath(); g.roundRect(8, 10, W - 16, H - 20, 46); g.fill(); g.stroke();
    g.setLineDash([7, 7]); g.lineWidth = 2.5; g.strokeStyle = 'rgba(106,74,54,.55)'; g.beginPath(); g.roundRect(20, 22, W - 40, H - 44, 36); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#5e4130'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 84px "Hiragino Maru Gothic ProN","Yu Gothic UI","Yu Gothic","Meiryo","MS Gothic","Microsoft YaHei","WenQuanYi Zen Hei","Noto Sans CJK JP",sans-serif';
    g.save(); g.translate(W / 2 + 2, H / 2 + 4); g.rotate(-0.04); g.fillText('くま', 0, 0); g.restore();
  }));
}
function makeBear() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const fur = new THREE.MeshPhysicalMaterial({ color: COL.bearFur, map: fuzzTex(), roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xfff0dc) });
  const furIn = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(COL.bearFur).multiplyScalar(0.86), map: fuzzTex(), roughness: 0.97, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xfff0dc) });
  const felt = new THREE.MeshPhysicalMaterial({ color: 0xeadfcb, map: fuzzTex(), roughness: 0.95, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xfff6e8) });
  const tee = new THREE.MeshStandardMaterial({ color: COL.bearShirt, map: cottonTex(), roughness: 0.92 }), hemM = mat(0x8297b0, { r: 0.92 });
  const bead = new THREE.MeshPhysicalMaterial({ color: 0x1d1517, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
  const thread = mat(0x3f2b22, { r: 0.85 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ring = (R, t) => geo(`ring${R},${t}`, () => new THREE.TorusGeometry(R, t, 10, 40).rotateX(Math.PI / 2));
  // the body: fur, and the tee over the top two thirds of it (its hem sits on the round of the belly)
  const TS = [1.08, 1.16, 0.98], TY = 1.2, PH = 0.62 * Math.PI;
  const torso = mesh(sphere(28), fur, 0, TY, 0); torso.scale.set(...TS); body.add(torso);
  const shirt = mesh(geo('bearTee', () => new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, PH)), tee, 0, TY, 0); shirt.scale.set(TS[0] * 1.035, TS[1] * 1.035, TS[2] * 1.035); body.add(shirt);
  const hy = TY + Math.cos(PH) * TS[1] * 1.035, hr = Math.sin(PH);
  const hem = mesh(ring(1, 0.05), hemM, 0, hy, 0); hem.scale.set(hr * TS[0] * 1.04, 1, hr * TS[2] * 1.04); body.add(hem);
  // the patch, bent around the chest
  const pg = geo('bearPatch', () => {
    const p = new THREE.PlaneGeometry(0.84, 0.52, 16, 8), a = p.attributes.position, sx = TS[0] * 1.035, sy = TS[1] * 1.035, sz = TS[2] * 1.035;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i) + 0.2, u = 1 - (x / sx) ** 2 - (y / sy) ** 2;
      a.setXYZ(i, x, y, sz * Math.sqrt(Math.max(0.02, u)) + 0.012);
    }
    p.computeVertexNormals(); return p;
  });
  const patch = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: kumaTex(), transparent: true, alphaTest: 0.4, roughness: 0.9 }));
  patch.position.set(0.02, TY, 0); patch.rotation.z = -0.05; body.add(patch);
  const legs = [], arms = [], ears = [];
  for (const s of [-1, 1]) {
    // thick legs straight out in front, splayed, a round pale pad on each sole
    const leg = mesh(geo('bearLeg2', () => new THREE.CapsuleGeometry(0.42, 0.62, 8, 20).rotateX(Math.PI / 2)), fur, s * 0.6, 0.44, 0.6); leg.rotation.y = s * 0.3; body.add(leg); legs.push(leg);
    const pad = mesh(sphere(18), felt, 0, 0, 0.73, false); pad.scale.set(0.32, 0.32, 0.1); leg.add(pad);
    // short stubby arms out of the sleeves, hanging a little forward
    const arm = new THREE.Group(); arm.position.set(s * 0.92, 1.72, 0.14); arm.rotation.set(-0.42, 0, s * 0.36); body.add(arm); arms.push(arm);
    arm.add(mesh(geo('bearArm2', () => new THREE.CapsuleGeometry(0.28, 0.6, 8, 18).translate(0, -0.42, 0)), fur));
    const sleeve = mesh(sphere(18), tee); sleeve.scale.set(0.38, 0.36, 0.38); arm.add(sleeve);
    arm.add(mesh(cyl(0.36, 0.33, 0.3, 18, true), tee, 0, -0.17, 0));
    arm.add(mesh(ring(0.33, 0.04), hemM, 0, -0.32, 0));
  }
  // the head: big and round, a little wider than tall
  const head = new THREE.Group(); head.position.set(0, 2.88, 0.06); body.add(head);
  const skull = mesh(sphere(32), fur); skull.scale.set(1.12, 0.98, 0.95); head.add(skull);
  skull.add(new THREE.Mesh(geo('bearSeam', () => new THREE.TorusGeometry(1.003, 0.011, 4, 32, 1.22).rotateZ(0.35).rotateY(-Math.PI / 2)), mat(0x8a6a4c, { r: 0.9 })));
  const muzzle = mesh(sphere(24), felt, 0, -0.31, 0.65); muzzle.scale.set(0.6, 0.43, 0.33); head.add(muzzle);
  const nose = mesh(sphere(14), bead, 0, -0.1, 0.975, false); nose.scale.set(0.15, 0.06, 0.07); head.add(nose);
  const stroke = geo('bearMouth', () => new THREE.CapsuleGeometry(0.017, 0.17, 3, 8));
  for (const s of [-1, 1]) {
    const m = mesh(stroke, thread, s * 0.07, -0.33, 0.975, false); m.rotation.set(0, s * 0.2, s * 0.94); head.add(m);       // the grumpy "^" mouth
    const eye = mesh(sphere(16), bead, s * 0.41, 0.09, 0.8, false); eye.scale.setScalar(0.1); head.add(eye);
    const gl = mesh(sphere(8), glint, s * 0.41 - 0.035, 0.13, 0.885, false); gl.scale.setScalar(0.028); head.add(gl);
    const ear = new THREE.Group(); ear.position.set(s * 0.8, 0.66, -0.1); ear.rotation.z = -s * 0.32; head.add(ear); ears.push(ear);
    const cup = mesh(sphere(20), fur); cup.scale.set(0.44, 0.43, 0.2); ear.add(cup);
    const inner = mesh(sphere(16), furIn, 0, -0.03, 0.12, false); inner.scale.set(0.28, 0.26, 0.07); ear.add(inner);
  }
  g.scale.setScalar(1.35);
  return { g, w: 3.8, d: 3.6, h: 5.2, kind: 'bear', head, react() {
    tween(0.45, k => { body.position.y = Math.sin(Math.PI * k) * 0.45; body.rotation.z = Math.sin(Math.PI * 2 * k) * 0.07;
      for (const e of ears) e.rotation.x = -Math.sin(Math.PI * k) * 0.35;                       // ears flop
      arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.36 + Math.sin(Math.PI * k) * 0.45); }); });   // arms fly up a little
  } };
}

function makeRoundTable(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(1.7, 1.7, 0.16, 36), mat(COL.white), 0, 2.0, 0));
  g.add(mesh(cyl(0.12, 0.16, 1.9, 12), mat(COL.white), 0, 1.0, 0));
  g.add(mesh(cyl(0.7, 0.8, 0.1, 24), mat(COL.white), 0, 0.05, 0));
  const tab = mesh(rbox(1.4, 0.07, 1.0, 0.06), mat(0x2b2d33, { r: 0.3 }), -0.4, 2.12, 0.1); tab.rotation.y = 0.3; g.add(tab);
  const scr = mesh(rbox(1.25, 0.02, 0.85, 0.04), mat(0x101418, { unique: true, e: 0x7fdcff, ei: 0.05, r: 0.2 }), 0, 0.045, 0, false); tab.add(scr);
  g.add(mesh(cyl(0.2, 0.17, 0.32, 14), mat(COL.cream), 0.7, 2.24, -0.4));
  return { g, w: 3.5, d: 3.5, h: 2.3, kind: 'table', react() {
    tween(0.7, k => { scr.material.emissiveIntensity = 0.05 + 1.6 * Math.exp(-4 * k); });
  } };
}

function makeToyTower(r) {   // gem 2 "第一座积木塔": the first tower of the block world, stacking itself on the beat
  const g = new THREE.Group(), parts = [];
  // the masses' own blocks (cream to sand), slabs crossed over each other, a small cube on its corner at the top
  const cols = [0xe9e0c2, 0xd6c39c, 0xf0e9d4, 0xcfc09a, 0xe3d6b4, 0xc1aa82, 0xf3ecda];
  let y = 0;
  for (let i = 0; i < 7; i++) {
    const top = i === 6, w = top ? 0.8 : i % 2 ? 1.05 : 1.9, dd = top ? 0.8 : i % 2 ? 1.05 : 0.95 + r() * 0.3, h = top ? 0.8 : i % 2 ? 1.0 : 0.5;
    const p = mesh(shadedBox(), soilBlockMat(cols[i]), (r() - 0.5) * 0.1, y, (r() - 0.5) * 0.1);
    p.scale.set(w, h, dd); p.rotation.y = top ? Math.PI / 4 : (i % 4 === 2 ? Math.PI / 2 : 0) + (r() - 0.5) * 0.12;
    y += h; p.visible = false; g.add(p); parts.push(p);
  }
  let built = 0;
  return { g, w: 2.0, d: 2.0, h: y, kind: 'toy', parts, add() {
    if (built >= parts.length) return; const p = parts[built++], y0 = p.userData.y0 ?? (p.userData.y0 = p.position.y);
    tween(0.3, k => { p.visible = true; p.position.y = y0 + 6 * (1 - ease.bounce(k)); });
  }, react() { this.add(); } };
}

function makeGem() {
  const g = new THREE.Group();
  const m = mat(0xffe6f0, { unique: true, e: 0xff8fbf, ei: 1.2, r: 0.2, op: 0.92 });
  const c = mesh(geo('oct', () => new THREE.OctahedronGeometry(0.55, 0)), m, 0, 1.35, 0); c.scale.set(0.72, 1.08, 0.72); g.add(c);   // (round 16 pass 2, Jerry 2026-12-21: a little smaller)
  const h = glow(0xffa6cc, 2.7, 0.7); h.position.y = 1.35; g.add(h);
  return { g, c, h, m };
}

// ---- the room's corners: a few big, finished pieces (each one a small scene of its own)
let RUGS = null;
function rugTex(k) {
  RUGS = RUGS || [
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#b97f8c'; g.fillRect(0, 0, W, W); g.strokeStyle = '#f0e2d2'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, W - 28);
      g.lineWidth = 3; g.strokeRect(30, 30, W - 60, W - 60); g.fillStyle = '#e9cdbf';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(64 + i * 43, 64 + j * 43); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); } }),
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#efe4d2'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a7b29a' : '#d7b9a8'; g.fillRect(0, 20 + i * 28, W, 10); } }),
    canvasTex(256, 256, (g, W) => { g.fillStyle = '#f2e6d8'; g.fillRect(0, 0, W, W);
      for (const [rr, c] of [[118, '#c98f9b'], [100, '#f2e6d8'], [84, '#c98f9b'], [60, '#e8c9c4'], [30, '#b97f8c']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, rr, 0, 7); g.fill(); } }),
  ];
  return RUGS[k % RUGS.length];
}
function rug(w, d, k, round = false) {
  if (!round && k % 3 === 2) k = 0;   // (round 19 pass 2: the rings are a round rug's; on a square one they read as a printed placemat)
  const m = mat(0xffffff, { map: rugTex(k), r: 0.95 });
  const o = round ? new THREE.Mesh(geo('rugR', () => new THREE.CylinderGeometry(0.5, 0.5, 0.06, 48)), m) : new THREE.Mesh(rbox(w, 0.06, d, 0.03), m);
  if (round) o.scale.set(w, 1, d);
  o.position.y = 0.03; o.receiveShadow = true; return o;
}
function lampHead(color = COL.cream) {   // a cone shade with a warm inside and a glow
  const g = new THREE.Group();
  const shadeM = mat(color, { unique: true, e: 0xffc58a, ei: 0.12, side: THREE.DoubleSide });
  g.add(mesh(cyl(0.3, 0.62, 0.62, 22, true), shadeM, 0, 0, 0));
  const bulb = mesh(sphere(10), mat(0xfff1d8, { e: 0xffd9a0, ei: 2.0 }), 0, -0.12, 0, false); bulb.scale.setScalar(0.14); g.add(bulb);
  const halo = glow(0xffc98e, 3.2, 0.45); halo.position.y = -0.2; g.add(halo);
  g.userData = { shadeM, halo };
  return g;
}
function flare(head) {
  const { shadeM, halo } = head.userData;
  tween(0.5, k => { const a = Math.exp(-5 * k); shadeM.emissiveIntensity = 0.12 + 0.6 * a; halo.material.opacity = 0.45 + 0.5 * a; });
}
function makeChair(cushion = COL.rose) {
  const g = new THREE.Group(), wood = mat(COL.woodMid);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.7, 0.7]) g.add(mesh(rbox(0.18, 1.5, 0.18, 0.05), wood, sx, 0.75, sz));
  g.add(mesh(rbox(1.8, 0.2, 1.8, 0.06), wood, 0, 1.55, 0));
  g.add(mesh(rbox(1.6, 0.24, 1.6, 0.1), mat(cushion), 0, 1.75, 0));
  g.add(mesh(rbox(1.8, 1.9, 0.18, 0.06), wood, 0, 2.55, 0.81));
  for (const sx of [-0.7, 0.7]) g.add(mesh(rbox(0.18, 1.9, 0.18, 0.05), wood, sx, 2.5, 0.81));
  return g;
}
function makeDeskCorner(r) {
  const g = new THREE.Group(), wood = mat(COL.woodMid), dark = mat(COL.woodDark);
  g.add(rug(6.4, 5.4, 1));
  const desk = new THREE.Group(); desk.position.z = -1.0; g.add(desk);
  desk.add(mesh(rbox(4.6, 0.24, 2.2, 0.06), wood, 0, 2.5, 0));
  for (const sx of [-2.05, 2.05]) for (const sz of [-0.9, 0.9]) desk.add(mesh(rbox(0.2, 2.4, 0.2, 0.05), dark, sx, 1.2, sz));
  desk.add(mesh(rbox(1.4, 1.5, 2.0, 0.06), wood, 1.45, 1.6, 0));
  for (const y of [1.2, 1.9]) { desk.add(mesh(rbox(1.2, 0.55, 0.1, 0.03), mat(COL.cream), 1.45, y, 1.02, false)); desk.add(sc(mesh(sphere(8), mat(COL.brass, { r: 0.3, m: 0.7 }), 1.45, y, 1.1, false), 0.07)); }
  // laptop, open, its screen softly lit
  const lap = new THREE.Group(); lap.position.set(-0.6, 2.62, 0.15); lap.rotation.y = 0.15; desk.add(lap);
  lap.add(mesh(rbox(1.5, 0.08, 1.05, 0.03), mat(0xd9d4cf, { r: 0.4, m: 0.3 })));
  const scr = mesh(rbox(1.5, 0.95, 0.06, 0.03), mat(0xd9d4cf, { r: 0.4, m: 0.3 }), 0, 0.47, -0.5); scr.rotation.x = -0.25; lap.add(scr);
  scr.add(mesh(rbox(1.35, 0.8, 0.02, 0.01), mat(0x2a3140, { unique: true, e: 0x9fd8ff, ei: 0.25 }), 0, 0, 0.035, false));
  // desk lamp on an arm
  const arm = new THREE.Group(); arm.position.set(1.7, 2.62, -0.5); desk.add(arm);
  arm.add(mesh(cyl(0.3, 0.36, 0.12, 18), dark, 0, 0.06, 0));
  const a1 = mesh(cyl(0.05, 0.05, 1.3, 8), mat(COL.brass, { r: 0.3, m: 0.7 }), -0.2, 0.7, 0, false); a1.rotation.z = 0.35; arm.add(a1);
  const a2 = mesh(cyl(0.05, 0.05, 1.0, 8), mat(COL.brass, { r: 0.3, m: 0.7 }), -0.55, 1.4, 0, false); a2.rotation.z = -1.0; arm.add(a2);
  const head = lampHead(COL.sage); head.position.set(-0.95, 1.5, 0); head.rotation.z = 0.5; head.scale.setScalar(0.75); arm.add(head);
  const bk = makeBooks(r); bk.g.scale.setScalar(0.62); bk.g.position.set(0.95, 2.62, 0.3); desk.add(bk.g);
  desk.add(mesh(cyl(0.18, 0.16, 0.36, 14), mat(COL.roseLight), 0.4, 2.8, 0.55));
  const chair = makeChair(r() < 0.5 ? COL.rose : COL.sage); chair.position.set(-0.4, 0, 1.15); chair.rotation.y = 0.25; g.add(chair);
  return { g, w: 5.2, d: 4.8, h: 3.4, kind: 'desk', react() { flare(head); bk.react(); } };
}
function makeReadingNook(r) {
  const g = new THREE.Group(), c = r() < 0.6 ? COL.rose : COL.sage, cm = mat(c), dark = mat(COL.woodDark);
  g.add(rug(6.6, 4.6, 2, true));
  const chair = new THREE.Group(); g.add(chair);
  for (const sx of [-1.1, 1.1]) for (const sz of [-1.0, 1.0]) chair.add(mesh(rbox(0.22, 0.4, 0.22, 0.06), dark, sx, 0.2, sz));
  chair.add(mesh(rbox(2.9, 0.9, 2.6, 0.35), cm, 0, 0.8, 0));
  const seat = mesh(rbox(2.0, 0.42, 1.9, 0.2), mat(COL.blush), 0, 1.42, 0.25); chair.add(seat);
  chair.add(mesh(rbox(2.9, 2.3, 0.7, 0.33), cm, 0, 2.0, -0.95));
  for (const sx of [-1.15, 1.15]) chair.add(mesh(rbox(0.62, 1.55, 2.6, 0.28), cm, sx, 1.45, 0));
  const pil = mesh(rbox(1.0, 0.85, 0.3, 0.15), mat(0xffffff, { map: checkTex() }), 0.45, 2.0, -0.45); pil.rotation.z = 0.3; chair.add(pil);
  chair.rotation.y = 0.12;
  // tall floor lamp
  const fl = new THREE.Group(); fl.position.set(-2.4, 0, -0.9); g.add(fl);
  fl.add(mesh(cyl(0.42, 0.5, 0.12, 20), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 0.06, 0));
  fl.add(mesh(cyl(0.05, 0.05, 4.4, 8), mat(COL.brass, { r: 0.35, m: 0.6 }), 0, 2.3, 0));
  const head = lampHead(COL.cream); head.position.y = 4.6; head.scale.setScalar(1.35); fl.add(head);
  // round side table with a cup and an open book
  const st = new THREE.Group(); st.position.set(2.3, 0, -0.5); g.add(st);
  st.add(mesh(cyl(0.75, 0.75, 0.1, 28), mat(COL.white), 0, 1.7, 0));
  st.add(mesh(cyl(0.08, 0.1, 1.65, 10), mat(COL.white), 0, 0.85, 0));
  st.add(mesh(cyl(0.45, 0.5, 0.08, 20), mat(COL.white), 0, 0.04, 0));
  st.add(mesh(cyl(0.17, 0.14, 0.26, 14), mat(COL.cream), 0.25, 1.88, 0.1));
  const ob = mesh(rbox(0.9, 0.06, 0.6, 0.02), mat(COL.cream), -0.15, 1.79, -0.15); ob.rotation.y = 0.5; st.add(ob);
  return { g, w: 6.4, d: 3.8, h: 5.2, kind: 'nook', react() {
    flare(head);
    tween(0.4, k => { const sq = 1 - 0.25 * Math.exp(-7 * k) * Math.cos(12 * k); seat.scale.set(2 - sq, sq, 1); });
  } };
}
// a leaf: a pointed blade with a fold down its middle, curving out and drooping at the tip (one shape, bent in code)
function leafGeo(len, wid, droop = 0.4, fold = 0.3) {
  return geo(`leaf${len},${wid},${droop},${fold}`, () => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + 0.5, w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.05)), 0.75) * (1 - 0.25 * v);
      const x = u * wid * w, y = v * len, z = Math.abs(u) * wid * fold * w - v * v * len * droop;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); return g;
  });
}
// a big potted plant (fiddle-leaf / rubber-plant kind): a few stems from the pot, broad leaves up them, the lower ones
// spreading and drooping, the top ones held up; leaves of a few greens
function makeBigPlant(r) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.8, 0.62, 1.4, 22), mat(COL.cream), 0, 0.7, 0));
  g.add(mesh(cyl(0.82, 0.82, 0.22, 22), mat(COL.roseLight), 0, 1.05, 0));
  g.add(mesh(cyl(0.72, 0.72, 0.06, 22), mat(0x5a4636), 0, 1.38, 0));
  const leaves = new THREE.Group(); leaves.position.y = 1.4; g.add(leaves);
  const greens = [0x5e9a55, 0x4f8a4b, 0x6aa95e, 0x58924f].map(c => mat(c, { side: THREE.DoubleSide, r: 0.55 }));
  const stemM = mat(0x5d7a45), stems = 3 + Math.floor(r() * 2);
  for (let s2 = 0; s2 < stems; s2++) {
    const H = 2.2 + r() * 1.6, lean = 0.1 + r() * 0.22, a0 = s2 / stems * 6.28 + r() * 0.8;
    const stem = new THREE.Group(); stem.rotation.set(Math.cos(a0) * lean, 0, Math.sin(a0) * lean); leaves.add(stem);
    stem.add(mesh(cyl(0.04, 0.06, H, 6), stemM, 0, H / 2, 0, false));
    const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const t = 0.35 + 0.65 * (i / (n - 1)), lf = new THREE.Group(); lf.position.y = H * t; lf.rotation.y = i * 2.4 + a0; stem.add(lf);
      const len = 0.75 + 0.35 * r() + (1 - t) * 0.25, out = 1.25 - t * 0.85;      // low leaves spread out, top ones stand up
      const blade = mesh(leafGeo(1, 0.55, 0.35 + (1 - t) * 0.3, 0.28), greens[(i + s2) % 4], 0, 0, 0, true);
      blade.scale.setScalar(len); blade.rotation.x = out; lf.add(blade);
    }
  }
  g.scale.setScalar(1.15);
  return { g, w: 3.0, d: 3.0, h: 5, kind: 'plant', react() {
    tween(0.6, k => { leaves.rotation.y = Math.sin(k * Math.PI * 3) * 0.12 * (1 - k); leaves.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * k)); });
  } };
}
function makeToyPile(r) {
  const g = new THREE.Group(), cols = [COL.roseLight, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush];
  g.add(rug(4.2, 4.2, 0, false));
  const blocks = [];
  for (let i = 0; i < 7; i++) {
    const s = 0.75 + r() * 0.3, b = mesh(rbox(s, s, s, 0.08), mat(cols[i % cols.length]), (r() - 0.5) * 2.4, 0, (r() - 0.5) * 2.4);
    b.position.y = s / 2; b.rotation.y = r() * 1.5; g.add(b); blocks.push(b);
  }
  // a little tower of three
  for (let k = 0; k < 3; k++) { const b = mesh(rbox(0.85, 0.85, 0.85, 0.08), mat(cols[(k + 2) % cols.length]), -1.2, 0.43 + k * 0.85, -1.0); b.rotation.y = k * 0.3; g.add(b); }
  const ball = new THREE.Group(); ball.position.set(1.1, 0.65, 0.9); g.add(ball);
  ball.add(mesh(geo('hemiT', () => new THREE.SphereGeometry(0.65, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), mat(COL.rose)));
  ball.add(mesh(geo('hemiB', () => new THREE.SphereGeometry(0.65, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), mat(COL.cream)));
  return { g, w: 3.6, d: 3.6, h: 2.6, kind: 'toys', react() {
    tween(0.45, k => { ball.position.y = 0.65 + Math.sin(Math.PI * k) * 1.2; ball.rotation.x = k * 3; });
  } };
}

// ---- bars 5-8, the dome at dusk
// a glass jar with a string of warm lights inside (a lantern): it brightens when its corner is tapped
function makeJar(r) {
  const g = new THREE.Group(), s = 0.95 + r() * 0.3;
  const body = geo('jarBody', () => new THREE.LatheGeometry([[0.001, 0], [0.38, 0], [0.43, 0.06], [0.44, 0.7], [0.4, 0.86], [0.3, 0.95], [0.3, 1.04]].map(([x, y]) => new THREE.Vector2(x, y)), 26));
  const glassM = mat(0xfff3e4, { unique: true, op: 0.42, r: 0.08, e: 0xffc27a, ei: 0.25, side: THREE.DoubleSide, dw: false });
  const jar = mesh(body, glassM, 0, 0, 0, false); jar.renderOrder = 3; g.add(jar);
  g.add(mesh(cyl(0.33, 0.33, 0.12, 22), mat(COL.brass, { r: 0.3, m: 0.7 }), 0, 1.08, 0));
  const hm = mesh(geo('jarHandle', () => new THREE.TorusGeometry(0.2, 0.025, 6, 20, Math.PI)), mat(COL.brass, { r: 0.3, m: 0.7 }), 0, 1.14, 0, false); g.add(hm);
  const bulbM = mat(0xfff4dc, { unique: true, e: 0xffc470, ei: 1.6 });
  for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = 0.22 * Math.sqrt(r()), b = sc(mesh(sphere(8), bulbM, Math.cos(a) * rr, 0.15 + r() * 0.62, Math.sin(a) * rr, false), 0.055); g.add(b); }
  const halo = glow(0xffc27a, 2.6, 0.5); halo.position.y = 0.55; g.add(halo);
  g.scale.setScalar(s);
  return { g, w: 1.0 * s, d: 1.0 * s, h: 1.2 * s, kind: 'jar', react() {
    tween(0.6, k => { const a = Math.exp(-4 * k); bulbM.emissiveIntensity = 1.6 + 4 * a; halo.material.opacity = 0.5 + 0.5 * a; glassM.emissiveIntensity = 0.25 + 0.9 * a; halo.scale.setScalar(2.6 * (1 + 0.5 * a)); });
  } };
}
// a brass telescope on a wooden tripod, pointed up through the glass at the first stars
function makeTelescope(r) {
  const g = new THREE.Group(), wood = mat(COL.woodMid), brass = mat(COL.brass, { r: 0.28, m: 0.75 }), navy = mat(0x34406a, { r: 0.4, m: 0.2 });
  g.add(rug(4.4, 4.4, 2, true));
  const hub = new THREE.Group(); hub.position.y = 2.9; g.add(hub);
  for (let i = 0; i < 3; i++) {                 // three splayed legs
    const a = i / 3 * Math.PI * 2 + 0.3, leg = new THREE.Group(); leg.rotation.y = a; hub.add(leg);
    const l = mesh(cyl(0.06, 0.08, 3.2, 8), wood, 0, -1.5, 0.55); l.rotation.x = -0.36; leg.add(l);   // feet out, tops in under the hub
    leg.add(sc(mesh(sphere(8), brass, 0, -2.98, 1.1, false), 0.09));
  }
  hub.add(mesh(cyl(0.22, 0.22, 0.3, 14), brass, 0, 0, 0));
  const tube = new THREE.Group(); tube.position.y = 0.25; tube.rotation.set(-0.62, 0.5, 0); hub.add(tube);
  const body = mesh(cyl(0.2, 0.26, 2.8, 20), navy, 0, 0, 0); body.rotation.x = Math.PI / 2; tube.add(body);
  for (const [z, rr] of [[-1.4, 0.29], [1.4, 0.23], [0.3, 0.27]]) { const ring = mesh(cyl(rr, rr, 0.12, 20), brass, 0, 0, z, false); ring.rotation.x = Math.PI / 2; tube.add(ring); }
  const ep = mesh(cyl(0.07, 0.09, 0.45, 10), brass, 0, 0, 1.6, false); ep.rotation.x = Math.PI / 2; tube.add(ep);
  const lens = glow(0xcfe6ff, 1.4, 0.0); lens.position.z = -1.5; tube.add(lens);
  const stool = new THREE.Group(); stool.position.set(1.4, 0, 1.0); g.add(stool);
  stool.add(mesh(cyl(0.55, 0.5, 0.16, 18), mat(COL.rose), 0, 1.3, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, l = mesh(cyl(0.05, 0.06, 1.25, 6), wood, Math.cos(a) * 0.32, 0.62, Math.sin(a) * 0.32); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); stool.add(l); }
  return { g, w: 3.6, d: 3.6, h: 4.2, kind: 'scope', react() {
    const x0 = tube.rotation.x;
    tween(0.6, k => { tube.rotation.x = x0 - 0.12 * Math.sin(Math.PI * k); lens.material.opacity = 0.9 * Math.sin(Math.PI * k); });
  } };
}
// an open bookcase (back, sides, top, shelves); its books are collected for one instanced mesh
function buildCase(g, r, W, H, D, books) {
  const dark = mat(COL.woodDark), mid2 = mat(COL.woodMid);
  g.add(mesh(rbox(W, H, 0.14, 0.04), mid2, 0, H / 2, -D / 2 + 0.07));
  for (const s2 of [-1, 1]) g.add(mesh(rbox(0.18, H, D, 0.05), dark, s2 * (W / 2 - 0.09), H / 2, 0));
  g.add(mesh(rbox(W + 0.2, 0.22, D + 0.15, 0.06), dark, 0, H + 0.05, 0));
  const rows = Math.floor((H - 0.6) / 1.35);
  for (let k = 0; k <= rows; k++) g.add(mesh(rbox(W - 0.3, 0.12, D - 0.1, 0.03), dark, 0, 0.39 + k * 1.35, 0, false));
  for (let k = 0; k < rows; k++) {
    const y = 0.45 + k * 1.35;
    let bx = -W / 2 + 0.3;
    while (bx < W / 2 - 0.5) {
      const bw = 0.16 + r() * 0.14, bh = 0.7 + r() * 0.3, lean = r() < 0.12 ? 0.25 : 0;
      books.push({ g, x: bx + bw / 2, y: y + bh / 2 + 0.02, z: -0.05, w: bw, h: bh, lean, c: BOOKS[Math.floor(r() * BOOKS.length)] });
      bx += bw + 0.03 + (r() < 0.1 ? 0.4 : 0);
    }
  }
}
function bookInstances(books) {     // all the books on a set of shelves: one instanced mesh
  const bm = new THREE.InstancedMesh(rbox(1, 1, 1, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.85 }), Math.max(1, books.length));
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), col = new THREE.Color();
  books.forEach((b, k) => {
    b.g.updateMatrixWorld(true);
    L.makeTranslation(b.x, b.y, b.z).multiply(new THREE.Matrix4().makeRotationZ(b.lean)).multiply(new THREE.Matrix4().makeScale(b.w, b.h, 0.8));
    M.multiplyMatrices(b.g.matrixWorld, L); bm.setMatrixAt(k, M); bm.setColorAt(k, col.set(b.c));
  });
  return bm;
}

// ---- bars 12-16, the world being built (the film, bars 12.3-15.2): big shapes of thin olive slabs fly in, stream by
// stream, and pile themselves into a stepped tower, a tower with an arm reaching out, wide terraced heaps, a mass that
// hangs in the air, over a plateau of khaki blocks; then everything bleaches to cream in a rising haze, the light pillar
// stands in it, and the picture goes white (bar 16)
const WHITE = 62;                  // bar 16.3: the white world (and the line drawing of the canyon to come)
const SOILC = [[0x8a8156, 0x978d62, 0x7b7451, 0xa49a6d, 0x6f6a4c], [0xa89e74, 0x958c66, 0xb3a982, 0x8d855f, 0xbdb38c], [0xe4dfd9, 0xd4cdbe, 0xc3ba9f, 0xece7df, 0xdbd4c4]];
const SLABC = [0x8a8156, 0x978d62, 0x7b7451, 0xa49a6d, 0x6f6a4c, 0xb0a57a, 0x857c55, 0x9a9168];
const BLEACH = { value: 0 };       // 0: olive, 1: cream (World.update, bar 15)
function stackMat() { return MATS.get('stackB') || (MATS.set('stackB', new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85 })), MATS.get('stackB')); }
function slabMat() {
  if (MATS.has('slabB')) return MATS.get('slabB');
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.88 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBleach = BLEACH;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBleach;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.91, 0.84) * (0.8 + 0.3 * dot(diffuseColor.rgb, vec3(0.6))), uBleach);`);
  };
  m.customProgramCacheKey = () => 'slabBleach';
  MATS.set('slabB', m); return m;
}
function soilColour(r, beat) {      // which family: by how far along bars 13-16 the place is (a gradient on the ground, not a cut)
  const f = clamp((beat - SOIL) / (WHITE - SOIL), 0, 1), u = f * 2 + (r() - 0.5) * 0.9, k = clamp(Math.round(u), 0, 2);
  const fam = SOILC[k]; return fam[Math.floor(r() * fam.length)];
}
// a unit block (1 x 1 x 1, bottom at y = 0, softly rounded) with light baked in: darker low down, lighter on top
function shadedBox() { return geo('sbox', () => shadeGeo(rboxLite(1, 1, 1, 0.07).clone().translate(0, 0.5, 0), 0.7, 1.04, 0.3)); }
// the same with sharp edges and no light baked by height (the masses: neighbouring cells join without a crease)
function sharpBox() { return geo('sboxSharp', () => shadeGeo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 1.0, 1.0, 0.3)); }
// blocks laid in courses like the film's: a dark seam every half metre up the sides, staggered joints in each course,
// each slab a little lighter or darker than its neighbours. Worked out in the world, so a block that grows a course
// shows it; the tops stay plain (the bars lying on them give them their grain)
const SOILMATS = new Map();
function soilBlockMat(color = 0xffffff, instanced = false) {
  const key = color + '/' + instanced; if (SOILMATS.has(key)) return SOILMATS.get(key);
  const m = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vOn; varying float vSeed;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 wq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        wq = modelMatrix * wq; vWq = wq.xyz; vOn = objectNormal;
        float pc = abs(objectNormal.x) > abs(objectNormal.z) ? wq.x : wq.z;      // the face's own plane: one seed per wall
        vSeed = fract(sin(floor(pc * 4.0 + 0.5) * 12.9898 + (abs(objectNormal.x) > abs(objectNormal.z) ? 3.1 : 0.0)) * 43758.5453);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vOn; varying float vSeed;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float course = floor(vWq.y / 0.5), side = 1.0 - smoothstep(0.45, 0.75, abs(vOn.y));
        float u = abs(vOn.x) > abs(vOn.z) ? vWq.z : vWq.x;
        float jl = 0.7 + 1.1 * fract(sin(course * 12.71 + vSeed * 31.1) * 437.58);
        float off = fract(sin(course * 78.23 + vSeed * 11.31) * 9137.13) * jl;
        float slab = floor((u + off) / jl), fj = fract((u + off) / jl) * jl;
        float n = fract(sin(course * 37.719 + vSeed * 91.3 + slab * 7.31) * 43758.5453);
        float fy = fract(vWq.y / 0.5), seam = smoothstep(0.0, 0.045, fy * 0.5) * smoothstep(0.0, 0.04, min(fj, jl - fj));
        diffuseColor.rgb *= mix(1.0, (0.88 + 0.17 * n) * mix(0.62, 1.0, seam) * mix(0.9, 1.04, fy), side);
        #ifdef USE_INSTANCING
          diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 4.5, vWq.y));     // the masses: darker low down, all as one
        #endif`);
  };
  m.customProgramCacheKey = () => 'soilCourses';
  SOILMATS.set(key, m); return m;
}
// ---- the film's code blocks: pale cyan glass with bright white edges, and dark solid ones among them: the world being
// drawn and undrawn (the blocks' outline over the far hills in bar 12, the tile wave up the cliff in bar 20, the big tree
// breaking up in bar 23). fill: how much of a pale block's face is glass (an outline is nearly all edge). Instance colour:
// a dark one (green channel under 0.08, linear) is solid, its edges a dim cyan.
const CODEMATS = new Map();
function codeMat(fill = 0.34) {
  if (CODEMATS.has(fill)) return CODEMATS.get(fill);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vC; varying float vFar;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(0.36, 0.56, 0.64);
        #endif
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        vec4 mv = modelViewMatrix * p; vFar = smoothstep(110.0, 190.0, -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vFar;
      void main() {
        float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)), edge = 1.0 - smoothstep(0.035, 0.09, e);
        float dark = 1.0 - step(0.08, vC.g);
        vec3 ec = mix(vec3(1.45, 1.8, 1.85), vec3(0.22, 0.42, 0.45), dark);
        vec3 c = mix(vC * mix(1.25, 1.0, dark), ec, edge);
        float a = mix(mix(${fill.toFixed(3)}, 0.96, dark), 1.0, edge) * (1.0 - vFar);
        gl_FragColor = vec4(c, a); }`,
  });
  CODEMATS.set(fill, m); return m;
}
const codeBox = () => geo('codeBox', () => new THREE.BoxGeometry(1, 1, 1));
// a code block's colour: a pale glass tile (two cyans, as in the film) or a dark solid chunk
function codeColour(col, r, darkP = 0.4) {
  if (r() < darkP) return col.set(r() < 0.5 ? 0x2a1d17 : 0x3b2a20);
  return col.set(r() < 0.6 ? 0xa1c6d1 : 0x78918f).multiplyScalar(1.05 + r() * 0.2);
}

// the top of a cliff that is still pixels: small cubes, a course or three deep, red rock below going to cream and white
let CAPMAT = null;
function pixelCap(r, w, d, y0) {
  const list = [], cols = [], C = new THREE.Color(), W2 = new THREE.Color(), cs = 0.72;
  const nx = Math.max(2, Math.round(w / cs)), nz = Math.max(2, Math.round(d / cs));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const rim = Math.min(i, k, nx - 1 - i, nz - 1 - k); if (r() < (rim === 0 ? 0.45 : 0.12)) continue;
    const x = (i + 0.5) / nx * w - w / 2, z = (k + 0.5) / nz * d - d / 2, n = 1 + Math.floor(r() * (rim === 0 ? 1.6 : 3.2));
    for (let m = 0; m < n; m++) {
      const sz = cs * (0.86 + r() * 0.22), hh = cs * (0.6 + r() * 0.45);
      list.push([new THREE.BoxGeometry(sz, hh, sz), x + (r() - 0.5) * 0.12, y0 + m * cs * 0.72 + hh / 2, z + (r() - 0.5) * 0.12]);
      const t = Math.min(1, 0.2 + (m + r() * 0.9) / 2.6);
      C.set(ROCKC[Math.floor(r() * ROCKC.length)]).lerp(W2.set(r() < 0.55 ? 0xf3e9da : 0xffffff), t); cols.push(C.r, C.g, C.b);
    }
  }
  if (!list.length) return null;
  const g = mergeGeos(list), c = new Float32Array(g.attributes.position.count * 3), per = g.attributes.position.count / list.length;
  for (let i = 0; i < list.length; i++) for (let v = 0; v < per; v++) { const o = (i * per + v) * 3; c[o] = cols[i * 3]; c[o + 1] = cols[i * 3 + 1]; c[o + 2] = cols[i * 3 + 2]; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, CAPMAT || (CAPMAT = snowable(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }))));
  m.castShadow = false; m.receiveShadow = true; return m;
}
// ---- the canyon (bars 17-24): faceted red rock, sand, green trees
// bake soft light into a geometry's vertex colours: darker low down and on faces turned from the sky, a little lighter
// on top. Cheap ambient occlusion: it gives the faceted rocks, crowns and pines their volume (2026-12-16 modelling pass)
// a material that dissolves (dithered, no sorting) where it is close to the camera: the camera may pass through the domes' frame
function fadeNear(m, a = 4.5, b = 11) {
  m.transparent = true; m.depthWrite = false;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNear;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n  vNear = smoothstep(${a.toFixed(2)}, ${b.toFixed(2)}, length(mvPosition.xyz));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNear;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= vNear;');
  };
  m.customProgramCacheKey = () => `fadeNear${a},${b}`;
  return m;
}
// (round 16, Jerry 2026-12-21, after the film: when the line breaks out, ALL the glass in sight turns to mosaic and is
// gone.) A material's pixels go in square cells of the world, each cell at its own moment: a front runs out from the
// hit at MOS.speed m/s, every cell a little early or late; just before it goes, a cell flashes pale. Shared uniforms
const MOS = { t: { value: -1 }, hit: { value: new THREE.Vector3() }, speed: 15, cell: 0.75 };
const MOSGLSL = `uniform float uMosT; uniform vec3 uMosHit;
  float mosGone(vec3 w, out float pre) { vec3 c = floor(w / ${MOS.cell.toFixed(2)}); float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float tv = length((c + 0.5) * ${MOS.cell.toFixed(2)} - uMosHit) / ${MOS.speed.toFixed(1)} + h * 0.45; pre = uMosT < 0.0 ? 0.0 : smoothstep(tv - 0.28, tv, uMosT); return uMosT >= tv ? 1.0 : 0.0; }`;
function mosaicMat(m) {           // chain onto a standard material (instanced or not): its cells go with the front
  const base = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (base) base(sh, r);
    sh.uniforms.uMosT = MOS.t; sh.uniforms.uMosHit = MOS.hit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMosW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vMosW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vMosW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMosW;\n' + MOSGLSL)
      .replace('void main() {', 'void main() {\n  { float pre; if (mosGone(vMosW, pre) > 0.5) discard; }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float pre; mosGone(vMosW, pre); totalEmissiveRadiance += vec3(0.4, 0.95, 1.0) * pre * 1.4; }');
  };
  m.customProgramCacheKey = () => key + 'mos'; m.needsUpdate = true; return m;
}
// ---- the next place builds itself ahead of the line. Every point of the route has x + z = MPB * (beats since the start),
// so (x + z) / MPB says, for any spot, about when the line comes level with it. A "front" runs LEAD beats ahead of the
// line (just past the top of the picture in landscape); floor cells, pebbles and heaps of the next place come up out of
// the ground as it passes them. Whole instances move together (their origin decides); a floor cell carries its own value
// (attribute aWb). World.update moves the front.
const LEAD = 5.5;
const FRONT = { value: -1e9 };
// bars 16.3-19 (Jerry 2026-12-19): the canyon as a drawing starts with only a few things drawn; more and more are drawn
// in (they come up out of the paper) until it is all there, and then it turns real. DRAWN: how much of it is drawn so far
const DRAWN = { value: 1 };
// bar 25: it snows all at once (Jerry, 2026-12-17, after the film: a sudden cut). Every surface that faces up goes
// white in a moment: the canyon's sand and rocks, the tops of the cliffs, the crowns of the trees. 0..1, set per frame.
const SNOWCOVER = { value: 0 }, SNOWCOL = { value: new THREE.Color(0.97, 0.97, 0.96) };   // (in the cave the snow takes its blue)
function snowCover(sh, U = SNOWCOVER) {
  if (sh.fragmentShader.includes('uniform float uSnowC;')) return;     // (round 16: a chained hook may have put it in already)
  sh.uniforms.uSnowC = U; sh.uniforms.uSnowCol = SNOWCOL;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnowC; uniform vec3 uSnowCol;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (uSnowC > 0.0) { float upw = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        ${sh.fragmentShader.includes('varying vec3 vMP;') && sh.fragmentShader.includes('vec4 sampledDiffuseColor = ') ? `// (2026-12-22: on a leaf mass the snow's edge is broken by the leaves and runs down in tongues, and it lies in hummocks; it was one smooth line round a ball)
        float lq = dot(sampledDiffuseColor.rgb, vec3(0.333)), tongue = sin(vMP.x * 3.1 + 2.0 * sin(vMP.z * 1.9)) * sin(vMP.z * 2.7 + 1.6 * sin(vMP.y * 2.3 + vMP.x)), fine = sin(vMP.x * 9.0 + 2.0 * sin(vMP.y * 7.0)) * sin(vMP.z * 8.3 + 1.5 * sin(vMP.x * 6.1));
        float sq = upw + 0.26 * tongue + 0.12 * fine + 0.55 * (lq / (lq + 0.07) - 0.5), sn = smoothstep(0.30, 0.42, sq);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol * mix(vec3(0.74, 0.78, 0.90), vec3(1.0), smoothstep(0.32, 0.75, sq)), uSnowC * sn);` : `diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol, uSnowC * smoothstep(0.3, 0.62, upw));`} }`);
}
function snowable(m, U) {          // (round 16: keeps a hook the material had before, e.g. the leaf cards' two-sided light)
  if (!m.userData.snowBase) m.userData.snowBase = [m.onBeforeCompile, m.customProgramCacheKey];
  const [prev, pk] = m.userData.snowBase, own = prev !== THREE.Material.prototype.onBeforeCompile;
  m.onBeforeCompile = own ? (sh, r) => { prev.call(m, sh, r); snowCover(sh, U || SNOWCOVER); } : (sh) => snowCover(sh, U || SNOWCOVER);
  m.customProgramCacheKey = own ? () => pk.call(m) + 'snowCover' : () => 'snowCover'; return m; }
const hash01 = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };
const waveBeat = (x, z) => (x + z) / MPB + hash01(x, z) * 0.45;
// streak: the ground of the block world, marbled with rust like the film's desert floor (worked out in the world)
function waveMat(m0, streak = false) {
  const m = m0.clone(), pre = m0.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? m0.onBeforeCompile : null, preK = pre ? m0.customProgramCacheKey() : '';   // (round 16: keep the leaf cards' own hook)
  m.onBeforeCompile = (sh) => {
    if (pre) pre.call(m0, sh);
    sh.uniforms.uFront = FRONT; sh.uniforms.uDrawn = DRAWN; if (streak) sh.uniforms.uBleach = BLEACH;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFront, uDrawn; attribute float aWb; varying float vWave; varying vec3 vWp;')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          vec4 org = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float wb = (org.x + org.z) / ${MPB.toFixed(3)} + fract(sin(dot(org.xz, vec2(0.12989, 0.78233))) * 43758.5453) * 0.45;
        #else
          float wb = aWb;
        #endif
        float wk = clamp((wb - uFront) / 0.7, 0.0, 1.0);
        #ifdef USE_INSTANCING
          ${streak ? '' : 'if (wb > 62.5 && wb < 76.5) wk = max(wk, clamp((fract(sin(dot(org.xz, vec2(0.7123, 0.3311))) * 24634.6345) - uDrawn) / 0.1, 0.0, 1.0));'}   // (DRAWN; not the white plates of bar 16, round 13: a few of them left standing read as blocks in the way)
        #endif
        mvPosition.y -= 9.0 * wk * wk; vWave = wk; vWp = (modelMatrix * mvPosition).xyz;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWave; varying vec3 vWp;' + (streak ? `
        uniform float uBleach;
        float sh1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(sh1(i), sh1(i + vec2(1, 0)), f.x), mix(sh1(i + vec2(0, 1)), sh1(i + vec2(1, 1)), f.x), f.y); }
        float fb1(vec2 p) { return 0.55 * vn1(p) + 0.3 * vn1(p * 2.1 + 3.7) + 0.15 * vn1(p * 4.3 - 1.3); }` : ''))
      .replace('void main() {', 'void main() {\n  if (vWave > 0.995) discard;');
    snowCover(sh);
    if (streak) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vWp.xz; vec2 w = vec2(fb1(p * 0.021), fb1(p * 0.021 + 9.1));
        float n = fb1(p * 0.03 + w * 2.4), m = abs(sin(dot(p, vec2(0.021, 0.013)) + n * 7.0));
        float st = (1.0 - smoothstep(0.0, 0.22, m)) * smoothstep(0.35, 0.6, fb1(p * 0.012 + 4.0));
        diffuseColor.rgb *= 0.95 + 0.09 * n;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.52, 0.42), st * 0.75 * uBleach); }`);
  };
  m.customProgramCacheKey = () => preK + (streak ? 'buildWaveStreak' : 'buildWave');
  return m;
}
function shadeGeo(g, lo = 0.6, hi = 1.05, skyW = 0.2) {
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = g.attributes.normal, H = Math.max(1e-6, b.max.y - b.min.y), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - b.min.y) / H, up = n ? n.getY(i) : 0, v = (lo + (hi - lo) * Math.sqrt(t)) * (1 - skyW + skyW * (0.5 + 0.5 * up));
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export function flatMatV(color) {        // for geometries with baked shading
  const key = 'flatV' + color; if (MATS.has(key)) return MATS.get(key);
  const m = snowable(new THREE.MeshStandardMaterial({ color, flatShading: true, vertexColors: true, roughness: 0.92 })); MATS.set(key, m); return m;
}
export function flatMat(color) {
  const key = 'flat' + color; if (MATS.has(key)) return MATS.get(key);
  const m = snowable(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.92 })); MATS.set(key, m); return m;
}
function jitterGeo(base, amt, seed) {       // move each corner a little (shared corners move together): hand-cut facets
  const g = base.clone(), p = g.attributes.position, r = rng(seed), m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!m.has(k)) m.set(k, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]);
    const d = m.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const REACTS = new Set(['bear', 'tower', 'flower']);   // (round 11, Jerry 2026-12-20: the bud in the pot opening into a little flower is a good one: back in)   // (see World.react)
const EDGEC = [0x7d3324, 0x8a3a28, 0x74301f];      // the rocks that hug the hidden way: darker than the sand, one size, in a row
const ROCKC = [0xa8492e, 0xbc5e3b, 0x93402a, 0xc9714a, 0xb2553a, 0xd08a5c];
const GREENS = [0x6f9a4a, 0x7fae55, 0x5d8a40, 0x93bb62, 0x88b45c];
function tuftGeo() {
  return geo('tuft', () => { const parts = []; for (let i = 0; i < 7; i++) { const c = new THREE.ConeGeometry(0.06, 0.6 + (i % 3) * 0.15, 4); c.rotateZ((i - 3) * 0.12); c.rotateY(i * 0.9); parts.push([c, Math.cos(i) * 0.12, 0.32, Math.sin(i) * 0.12]); } return mergeGeos(parts); });
}
// (round 14, Jerry 2026-12-20 11:03: the faceted low-poly look made things read blurred; not everything must follow it.)
// A stone: a round body pushed in and out by soft noise, then cut by a few planes (the flat faces of a real stone),
// smooth shaded, a little mottled; y about -0.72..0.72, 2 across
function noise3(x, y, z, seed = 0) {
  const h = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 1442695041 + seed * 2654435761) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h(xi, yi, zi), h(xi + 1, yi, zi), u), L(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), L(L(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), L(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}
function smoothSeams(g) {          // indexed sphere-like geometry: one normal for vertices at one place (no seam)
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map();
  for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4); if (!M.has(k)) M.set(k, []); M.get(k).push(i); }
  for (const L of M.values()) if (L.length > 1) { let x = 0, y = 0, z = 0; for (const i of L) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of L) n.setXYZ(i, x / d, y / d, z / d); }
  return g;
}
function stoneGeo(seed, cuts = 4, bump = 0.2, segs = 30) {
  const g = new THREE.SphereGeometry(1, segs, Math.round(segs * 0.66)), p = g.attributes.position, r = rng(seed), V = new THREE.Vector3();
  const planes = []; for (let i = 0; i < cuts; i++) { const a = r() * 6.28, e = (r() - 0.35) * 1.6; planes.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.68 + r() * 0.2]); }
  for (let i = 0; i < p.count; i++) {
    V.set(p.getX(i), p.getY(i), p.getZ(i));
    const R = 1 + bump * noise3(V.x * 1.3 + 7, V.y * 1.3, V.z * 1.3, seed) + bump * 0.35 * noise3(V.x * 3.4, V.y * 3.4 + 3, V.z * 3.4, seed + 1);
    V.multiplyScalar(R);
    for (const [a, b, c, o] of planes) { const d = V.x * a + V.y * b + V.z * c; if (d > o) { const k = (d - o) * 0.92; V.x -= a * k; V.y -= b * k; V.z -= c * k; } }
    p.setXYZ(i, V.x, V.y * 0.72, V.z);
  }
  smoothSeams(g); shadeGeo(g, 0.62, 1.05, 0.24);
  const c = g.attributes.color; for (let i = 0; i < c.count; i++) { const m = 1 + 0.09 * noise3(p.getX(i) * 4, p.getY(i) * 4, p.getZ(i) * 4, seed + 9); c.setXYZ(i, c.getX(i) * m, c.getY(i) * m, c.getZ(i) * m); }
  return g;
}
const rockGeo = (k) => geo('rock' + k, () => stoneGeo(100 + k, 3 + (k % 3), 0.2));
// a stone with moss grown over its top, the moss in its vertex colours (round 14 pass 2: a separate moss cap on the new
// smooth stones sat inside their cut tops and read as a hollow ring, a grey rim round a green hole)
const mossyRockGeo = (k) => geo('mrock' + k, () => {
  const g = stoneGeo(100 + k, 3 + (k % 3), 0.2); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const w = n.getY(i) + 0.35 * noise3(p.getX(i) * 2.2, p.getY(i) * 2.2, p.getZ(i) * 2.2, 700 + k) + 0.12 * noise3(p.getX(i) * 7, p.getY(i) * 7, p.getZ(i) * 7, 710 + k);
    const m = clamp((w - 0.2) / 0.45, 0, 1), sm = m * m * (3 - 2 * m); c.setXYZ(i, c.getX(i) * (1 - 0.2 * sm), c.getY(i) * (1 + 0.14 * sm), c.getZ(i) * (1 - 0.55 * sm)); }
  return g; });
export function softMatV(color) {        // smooth shaded, baked shading in the vertices (round 14)
  const key = 'softV' + color; if (MATS.has(key)) return MATS.get(key);
  const m = snowable(new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.88 })); MATS.set(key, m); return m;
}
// the canyon's rock: split, bedded, dusty (zone_canyon.js); carries snow in the cave like the rest
const canyonRock = (color) => { const key = 'crock' + color; if (!MATS.has(key)) MATS.set(key, snowable(rockFinish(new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.92 })))); return MATS.get(key); };
const crackRock = (k, segs = 20) => geo('crack' + k + ':' + segs, () => crackGeo(400 + k, segs));
const clumpGeo = (k) => geo('clump' + k, () => shadeGeo(jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.3, 200 + k), 0.6, 1.08, 0.28));
const clumpGeoSoft = (k) => geo('clumpS' + k, () => {     // (round 13, Jerry 2026-12-20: no need to be so faceted) a soft lump: fine, smooth-shaded
  const g = shadeGeo(jitterGeo(new THREE.IcosahedronGeometry(1, 3), 0.14, 280 + k), 0.58, 1.08, 0.3), p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) * 1.25, p.getZ(i)).normalize(); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; });
const clumpGeoMid = (k) => geo('clumpM' + k, () => {     // (round 14 pass 2) the soft lump with fewer faces, for the many instanced bushes
  const g = shadeGeo(jitterGeo(new THREE.IcosahedronGeometry(1, 2), 0.16, 280 + k), 0.58, 1.08, 0.3), p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) * 1.25, p.getZ(i)).normalize(); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; });
const clumpGeoFine = (k) => geo('clumpF' + k, () => shadeGeo(jitterGeo(new THREE.IcosahedronGeometry(1, 2), 0.2, 260 + k), 0.58, 1.08, 0.3));   // smaller facets, for crowns seen up close
// a tree trunk: tapering, with a flared foot and a slight lean; 1 tall, ~1 across at the foot
const trunkGeo = (k) => geo('trunk' + k, () => {
  const pts = [[0, 0.95], [0.03, 0.72], [0.1, 0.56], [0.25, 0.5], [0.5, 0.45], [0.75, 0.4], [1.0, 0.34]].map(([y, w]) => new THREE.Vector2(w * 0.5, y));
  const g = new THREE.LatheGeometry(pts, 9), p = g.attributes.position, r = rng(910 + k), lx = (r() - 0.5) * 0.16, lz = (r() - 0.5) * 0.16;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * lx); p.setZ(i, p.getZ(i) + y * y * lz); }
  return shadeGeo(jitterGeo(g, 0.03, 920 + k), 0.5, 1.0, 0.1);
});
let SAND = null;
function sandTex() {
  return SAND || (SAND = canvasTex(512, 512, (g, W) => {
    const r = rng(21); g.fillStyle = '#c67a52'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 80; i++) { const x = r() * W, y = r() * W, R = 20 + r() * 70, c = r() < 0.5 ? '178,96,62' : '222,154,108', gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '120,60,40' : '245,205,165'},${0.2 + r() * 0.3})`; const z = 1 + r() * 3; g.fillRect(r() * W, r() * W, z, z); }
    g.strokeStyle = 'rgba(150,80,50,.12)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = r() * W; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6); g.stroke(); }
  }));
}
function dirtTex() {          // the canyon's road: packed pale dirt, lighter and yellower than the red sand around it
  return DIRT || (DIRT = canvasTex(512, 512, (g, W) => {
    const r = rng(23); g.fillStyle = '#e2b27c'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 30 + r() * 80, c = r() < 0.5 ? '205,150,100' : '240,200,150', gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${c},.4)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '160,110,75' : '250,225,190'},${0.25 + r() * 0.35})`; const z = 2 + r() * 4; g.fillRect(r() * W, r() * W, z, z * 0.7); }
  }));
}
let DIRT = null;
function makeBoulder(r) {
  const g = new THREE.Group(), s = 1.1 + r() * 0.7;
  const m = mesh(crackRock(Math.floor(r() * 3)), canyonRock(ROCKC[Math.floor(r() * ROCKC.length)]), 0, s * 0.62, 0); m.scale.setScalar(s); m.rotation.y = r() * 6; g.add(m);
  const m2 = mesh(crackRock(Math.floor(r() * 3)), canyonRock(ROCKC[Math.floor(r() * ROCKC.length)]), s * 0.8, s * 0.3, s * 0.4); m2.scale.setScalar(s * 0.45); g.add(m2);
  return { g, w: 2.3 * s, d: 2.3 * s, h: 1.5 * s, kind: 'boulder', react() {
    tween(0.42, k => { m.position.y = s * 0.62 + Math.sin(Math.PI * k) * 0.7; m.rotation.z = Math.sin(Math.PI * k) * 0.12; });
  } };
}
function makeShrub(r) {          // (round 16) twigs from one root under a dome of leaf cards (plants.js)
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const B = PL.bushGeo(Math.floor(r() * 4), { W: 1.15, H: 1.3 }), s0 = 0.85 + r() * 0.35; body.scale.setScalar(s0);
  body.add(mesh(B.wood, PL.barkMat(), 0, 0, 0));
  const lm = setWind(PL.leafMat(PL.leafTex(GREENS, 'small', 3)), 0.05, 2, 1.6), lv = mesh(B.leaves, lm, 0, 0, 0); lv.castShadow = true; body.add(lv);
  return { g, w: 2.2, d: 2.2, h: 1.9, kind: 'shrub', react() {
    tween(0.35, k => body.scale.set(s0 * (1 + 0.08 * Math.sin(Math.PI * k)), s0 * (1 + 0.14 * Math.sin(Math.PI * k)), s0 * (1 + 0.08 * Math.sin(Math.PI * k))));
  } };
}
// a tree (round 16, Jerry 2026-12-21: plants more real, not polygons): a real branching skeleton with bark, and a crown
// of drawn leaf clusters on cards over the twig ends and the crown's shell (plants.js). canopy holds markers at the
// leaf clumps (snow lumps and the code tree's blocks sit on them); the leaves stir in the wind, the trunk does not
function makeTree(r, big = false, leaves = GREENS, fine = false) {
  const g = new THREE.Group(), H = big ? 10 : 5 + r() * 2.5, H0 = big ? 12.6 : 8.4, sc = (H + 2.6) / H0;
  const T = PL.broadTreeGeo(Math.floor(r() * 5) + (big ? 20 : 0), { H: H0, spread: big ? 6.4 : 3.2, style: big ? 'round' : r() < 0.4 ? 'tall' : 'round' });
  const body = new THREE.Group(); body.scale.setScalar(sc); g.add(body);
  const wood = mesh(T.wood, PL.barkMat(), 0, 0, 0); wood.castShadow = true; body.add(wood);
  const lm = setWind(snowable(PL.leafMat(PL.leafTex(leaves, 'broad', leaves === GREENS ? 1 : 2))), 0.07, 2, H0 * sc);
  const crownM = mesh(T.leaves, lm, 0, 0, 0); crownM.castShadow = true; body.add(crownM);
  const cy = T.clumps.reduce((a, c) => a + c.y, 0) / T.clumps.length, canopy = new THREE.Group(); canopy.position.y = cy; body.add(canopy);
  for (const c of T.clumps) { const o = new THREE.Object3D(); o.position.set(c.x, c.y - cy, c.z); o.scale.setScalar(c.R); canopy.add(o); }
  return { g, w: 1.6 * sc, d: 1.6 * sc, h: H0 * sc, kind: big ? 'bigtree' : 'tree', canopy, H, mats: [lm], crown: T.spread * sc + 1.2, op: 1, cards: true, react() {
    tween(0.6, k => { crownM.rotation.z = canopy.rotation.z = Math.sin(k * Math.PI * 2) * 0.02 * (1 - k); });
  } };
}

// ---- snow, ice and aurora (bars 25-32)
const SNOWLEAF = [0x4a5430, 0x3f4a2a, 0x58623a, 0x354026];      // the snow's trees: dark olive leaves (the film, bar 26.4)
const ICE = 0xbfeeff;
let SNOWT = null;
function snowTex() {
  return SNOWT || (SNOWT = canvasTex(512, 512, (g, W) => {
    const r = rng(33); g.fillStyle = '#eef3fb'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, R = 25 + r() * 80, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, r() < 0.5 ? 'rgba(190,208,235,.35)' : 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; const z = 1 + r() * 2; g.fillRect(r() * W, r() * W, z, z); }
  }));
}
let SNOWSOFT = null;
const snowSoftMat = () => SNOWSOFT || (SNOWSOFT = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85 }));   // drifts and lumps: smooth, not faceted
function iceMat(glow = 0.25, op = 0.78) { return new THREE.MeshStandardMaterial({ color: ICE, emissive: 0x3fb6d6, emissiveIntensity: glow, roughness: 0.12, metalness: 0.1, transparent: true, opacity: op, flatShading: true }); }
// one crystal standing on its foot: a six-sided body and a pointed cap, y 0..1, 1 across. Closed underneath, open
// nowhere else, and never cut flat on top (Jerry, 2026-12-16: he could see the flat tops of the old ice).
function prismGeo(k) {
  return geo('prism' + k, () => {
    const body = new THREE.CylinderGeometry(0.5, 0.54, 0.74, 6, 1, true).translate(0, 0.37, 0);
    const cap = new THREE.ConeGeometry(0.5, 0.26, 6, 1, true).translate(0, 0.87, 0);
    const foot = new THREE.CircleGeometry(0.54, 6, Math.PI / 6).rotateX(Math.PI / 2);
    return jitterGeo(mergeGeos([[body], [cap], [foot]]), 0.06, 770 + k);
  });
}
// the bamboo's crystals (Jerry 2026-12-19: they looked cut from one mould): each variant has its own number of faces,
// its own taper and its own point (short or long, a little off centre), and is darker and greener at the foot, like the
// film's clear green crystals; y 0..1, 1 across
function gemPrismGeo(k) {
  return geo('gprism' + k, () => {
    const r = rng(9100 + k * 31), n = 5 + (k % 3), cap = 0.14 + r() * 0.3, body = 1 - cap, top = 0.36 + r() * 0.14, tx = (r() - 0.5) * 0.18, tz = (r() - 0.5) * 0.18;
    const bodyG = new THREE.CylinderGeometry(top, 0.5, body, n, 3, true).translate(0, body / 2, 0);
    const capG = new THREE.ConeGeometry(top, cap, n, 1, true).translate(0, body + cap / 2, 0);
    const P = capG.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > body + cap * 0.99) { P.setX(i, P.getX(i) + tx); P.setZ(i, P.getZ(i) + tz); }
    const foot = new THREE.CircleGeometry(0.5, n).rotateX(Math.PI / 2);
    const g = jitterGeo(mergeGeos([[bodyG], [capG], [foot]]), 0.05, 9200 + k).toNonIndexed();
    const col = [], Q = g.attributes.position;
    for (let i = 0; i < Q.count; i++) { const y = Q.getY(i), c = 0.55 + 0.5 * Math.pow(clamp(y, 0, 1), 0.8) + (r() - 0.5) * 0.08; col.push(c * 0.86, c, c * 0.9); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  });
}
// (round 14, Jerry 2026-12-20 11:03: a crystal must look like several natural crystals grown out together, not a nail
// driven into the ground.) A druse: one long crystal and many smaller ones round it, each its own length, girth and
// lean, all from one root; every one a six-sided prism of uneven faces with its own pointed termination (six faces
// meeting a little off centre), a few short stubby ones and tiny ones crowded at the foot, deeper in colour at the
// root and clear and pale toward the points. tall: a bundle of long crystals nearly side by side (the valley's
// columns). y 0..1, about 0.7 across (tall: 0.35)
function oneCrystal(out, col, r, L, rad, M, c0, c1) {
  const n = 6, rb = [], tp = Math.min(0.42, rad * (1.4 + r() * 1.2) / L), Lb = L * (1 - tp), ang0 = r() * 6.28;
  for (let i = 0; i < n; i++) rb.push(rad * (0.78 + r() * 0.4));
  const ax = (r() - 0.5) * rad * 0.5, az = (r() - 0.5) * rad * 0.5, V = new THREE.Vector3();
  const ring = (y, k) => rb.map((R, i) => { const a = ang0 + i / n * Math.PI * 2 + (r() - 0.5) * 0.12; return [Math.cos(a) * R * k, y, Math.sin(a) * R * k]; });
  const B = ring(0, 1), T = ring(Lb, 0.9 + r() * 0.08), A = [ax, L, az];
  const tr = 0.9 + r() * 0.14, tb = 0.95 + r() * 0.1, tg = 0.88 + r() * 0.12;      // (each crystal a shade of its own: some more violet, some more blue)
  const put = (q, t) => { V.set(q[0], q[1], q[2]).applyMatrix4(M); out.push(V.x, V.y, V.z); const c = c0 + (c1 - c0) * Math.pow(t, 0.75), w = Math.pow(t, 2); col.push(c * (tr + (1 - tr) * w), c * (tg + (1 - tg) * w), c * Math.min(1.08, tb + (1 - tb) * w)); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, tb = 0, tt = Lb / L;
    put(B[i], tb); put(T[j], tt); put(B[j], tb); put(B[i], tb); put(T[i], tt); put(T[j], tt);
    put(T[i], tt); put(A, 1); put(T[j], tt); }
}
function druseGeo(k, tall = false) {
  return geo('druse' + k + (tall ? 't' : ''), () => {
    const r = rng(4400 + k * 57 + (tall ? 991 : 0)), out = [], col = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ax = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3();
    const n = tall ? 8 + Math.floor(r() * 4) : 6 + Math.floor(r() * 5);
    for (let i = 0; i < n + (tall ? 3 : 7); i++) {
      const main = i === 0, tiny = i >= n, stub = !tiny && !main && r() < 0.3;
      const L = main ? 1 : tiny ? 0.07 + r() * 0.12 : tall ? 0.4 + r() * 0.55 : stub ? 0.18 + r() * 0.16 : 0.3 + r() * 0.5;
      const rad = tiny ? 0.03 + r() * 0.035 : main ? (tall ? 0.09 : 0.175) : stub ? 0.1 + r() * 0.06 : (tall ? 0.05 + r() * 0.05 : 0.075 + r() * 0.09);
      const a = r() * Math.PI * 2, d = main ? 0 : tiny ? 0.12 + r() * 0.2 : (tall ? 0.04 + r() * 0.12 : 0.05 + r() * 0.17);
      const tilt = main ? r() * 0.08 : tiny ? 0.5 + r() * 0.7 : tall ? 0.04 + r() * 0.22 : 0.22 + r() * 0.55 + d * 0.8;
      Q.setFromAxisAngle(ax.set(Math.sin(a), 0, -Math.cos(a)), tilt).multiply(new THREE.Quaternion().setFromAxisAngle(ax.set(0, 1, 0), r() * 6.28));
      M.compose(T.set(Math.cos(a) * d, -0.02 - r() * 0.03, Math.sin(a) * d), Q, S);
      oneCrystal(out, col, r, L, rad, M, tiny ? 0.62 : 0.5 + r() * 0.08, tiny ? 0.95 : 0.98 + r() * 0.06);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingBox(); const bb = g.boundingBox, s = 1 / Math.max(0.3, bb.max.y); g.scale(s, s, s); g.computeVertexNormals();
    return g;
  });
}
function druseMat(base = 0xffffff, em = 0x5262d0, ei = 0.34) { return new THREE.MeshStandardMaterial({ color: base, vertexColors: true, emissive: em, emissiveIntensity: ei, roughness: 0.22, metalness: 0.08, flatShading: true }); }
const crystalGeo = (k) => geo('crys' + k, () => prismGeo(k % 3).clone().scale(0.84, 3.2, 0.84).translate(0, -1.6, 0));   // 0.84 across, y -1.6..1.6
// a clump of big crystals for the cave's walls: one tall prism and a few smaller ones leaning out from it; 1 tall, ~1 across
function crystalClusterGeo(k) { return druseGeo(k + 10); }   // (round 14: a natural druse, druseGeo; 1 tall, ~0.7 across)
// an icicle hanging from its root (y 0) down to its tip (y -1), 1 across at the root. It stays thick most of the way
// and tapers near the end (a plain cone this long would be a needle where it comes into the picture); six uneven facets
const SNOWC = { fall: new THREE.Color(0x9ff3ff), cave: new THREE.Color(0x7fb6d0), aur: new THREE.Color(0x9fc8d8) };
const ICE_ROOT = 26;            // icicles hang from this height: above the camera, so their roots are never in the picture
// (the film's are beaded, like strings of drops: the radius swells and narrows all the way down, 2026-12-17)
const icicleGeo = (k) => geo('icl' + k, () => {
  const pts = [], n = 44, ph = k * 1.7;
  for (let i = 0; i <= n; i++) {
    const t = 1 - i / n, base = 0.5 * Math.pow(1 - t, 0.42), bead = 1 + 0.2 * Math.sin(t * Math.PI * 34 + ph) * Math.min(1, (1 - t) * 8);
    pts.push(new THREE.Vector2(i === 0 ? 0 : base * bead, -t));
  }
  return jitterGeo(new THREE.LatheGeometry(pts, 7), 0.015, 790 + k);
});
// the cave (Jerry 2026-12-19: it was meant to be beautiful but felt mechanical, with none of the airy, natural beauty).
// Stones worn round by the ice instead of cut facets; icicles in curtains of thin beaded strands whose light runs slowly
// down them, never on the beat; a floor of dark clear ice with frozen cracks and cloudy depths that holds their glow.
const caveStoneGeo = (k) => geo('cstone' + k, () => {
  const g = new THREE.SphereGeometry(1, 22, 14), p = g.attributes.position, r = rng(830 + k), w = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + 0.16 * Math.sin(x * 2.1 + w[0]) * Math.cos(z * 1.7 + w[1]) + 0.08 * Math.sin(y * 3.3 + w[2] + x * 1.3);
    p.setXYZ(i, x * f, (y < 0 ? y * 0.35 : y * (0.78 + 0.1 * k)) * f, z * f * (0.88 + 0.06 * k));   // flat below, rounded above
  }
  g.computeVertexNormals(); return shadeGeo(g, 0.78, 1.12, 0.3);
});
const caveCapGeo = () => geo('ccap', () => {           // snow lying over the top of a stone and sliding a little way down
  const g = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), p = g.attributes.position, r = rng(861);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.02, (y - 0.78) * 1.6 + 0.04 * Math.sin(x * 5 + z * 3), z * 1.02); }
  g.computeVertexNormals(); return g;
});
const ICET = { value: 0 };
let ICEMATS = null;
function caveMats() {
  if (ICEMATS) return ICEMATS;
  const strand = new THREE.MeshStandardMaterial({ color: 0xd4f8ff, emissive: 0x58d6ff, emissiveIntensity: 0.85, roughness: 0.12, transparent: true, opacity: 0.84 });
  strand.onBeforeCompile = (sh) => {        // light running slowly down each strand, each at its own pace
    sh.uniforms.uIceT = ICET;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIceW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW; uniform float uIceT;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float iceH = fract(sin(dot(floor(vIceW.xz * 2.0), vec2(12.9898, 78.233))) * 43758.5453);
        float iceS = 0.5 + 0.5 * sin(vIceW.y * 0.75 + uIceT * (0.9 + 0.8 * iceH) + iceH * 6.28);
        totalEmissiveRadiance *= 0.35 + 1.25 * iceS * iceS;`);
  };
  strand.customProgramCacheKey = () => 'iceStrand';
  // the floor: clear dark ice
  const tex = canvasTex(512, 512, (g, W) => {
    const r = rng(8812); g.fillStyle = '#123450'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 30 + r() * 110, gr = g.createRadialGradient(x, y, 0, x, y, R);
      const c = r() < 0.5 ? '40,110,150' : '14,40,70'; gr.addColorStop(0, `rgba(${c},${0.25 + r() * 0.3})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
  });
  const glowT = canvasTex(512, 512, (g, W) => {
    const r = rng(8813); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {               // frozen cracks: a few long ones that branch, thin and faint
      let x = r() * W, y = r() * W, a = r() * 6.28; const n = 6 + Math.floor(r() * 14), wd = 0.6 + r() * 1.6;
      g.strokeStyle = `rgba(150,230,255,${0.25 + r() * 0.45})`; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < n; j++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (8 + r() * 18); y += Math.sin(a) * (8 + r() * 18); g.lineTo(x, y);
        if (r() < 0.15) { g.moveTo(x, y); const b = a + (r() < 0.5 ? 1 : -1) * (0.6 + r()); g.lineTo(x + Math.cos(b) * 20, y + Math.sin(b) * 20); g.moveTo(x, y); } }
      g.stroke();
    }
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(190,245,255,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * W, r() * W, 0.6 + r() * 1.8, 0, 6.28); g.fill(); }   // frozen bubbles
  });
  for (const t of [tex, glowT]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  const floor = new THREE.MeshStandardMaterial({ map: tex, emissive: 0x7fdcff, emissiveMap: glowT, emissiveIntensity: 0.7, roughness: 0.16, metalness: 0.0 });
  floor.onBeforeCompile = (sh) => {        // the ice holds the cave's glow: brighter toward the horizon, and a slow light moving deep in it
    sh.uniforms.uIceT = ICET;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIceW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIceW; uniform float uIceT;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float iceD = 0.5 + 0.5 * sin(vIceW.x * 0.11 + uIceT * 0.35) * sin(vIceW.z * 0.13 - uIceT * 0.27);
        totalEmissiveRadiance *= 0.5 + 0.9 * iceD;`)
      .replace('#include <opaque_fragment>', `vec3 iceV = normalize(cameraPosition - vIceW); float iceF = pow(1.0 - clamp(iceV.y, 0.0, 1.0), 3.0);
        outgoingLight = mix(outgoingLight, vec3(0.35, 0.72, 0.9), 0.55 * iceF);
        #include <opaque_fragment>`);
  };
  floor.customProgramCacheKey = () => 'iceFloor';
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  return ICEMATS = { strand, floor, stone, cap: snowSoftMat() };
}
// a pine in five tiers. Each tier is a star of drooping branch tips, open underneath (darker there), with snow lying on
// its upper side and stopping short of the tips (2026-12-16 modelling pass; the old tiers were plain cones)
// (round 14: finer, smooth shaded) one tier of a pine: a drooping skirt of boughs, 22 tips hanging down between
// notches, darker inside and underneath; and its snow lying on the upper side, shorter than the boughs, lumpy
function pineTier(R, H, seed) {
  const n = 22, r = rng(seed), rot = r() * 6.28, tips = [];
  for (let i = 0; i < n; i++) { const tip = i % 2 === 0; tips.push({ a: rot + i / n * Math.PI * 2 + (r() - 0.5) * 0.08, rr: R * (tip ? 1 : 0.74) * (0.9 + r() * 0.2), y: tip ? -0.16 * H * (0.8 + r() * 0.4) : 0.1 * H }); }
  // the bough's height at a fraction f of the way out along tip t (apex 0, mid ring 0.5, rim 1)
  const prof = (t, f) => { const ym = H * 0.48 + (t.y > 0 ? 0.02 : -0.03) * H; return f < 0.5 ? H + (ym - H) * f / 0.5 : ym + (t.y - ym) * (f - 0.5) / 0.5; };
  const build = (k, lift, under) => {
    const P = [], C = [], I = [];
    P.push(0, H + lift * H, 0); C.push(0.55, 0.55, 0.55);
    for (const t of tips) { const f = 0.5 * k; P.push(Math.cos(t.a) * t.rr * f, prof(t, f) + lift * H, Math.sin(t.a) * t.rr * f); C.push(0.7, 0.7, 0.7); }
    for (const t of tips) { const f = k * (under ? 1 : t.y < 0 ? 0.97 : 1.05); P.push(Math.cos(t.a) * t.rr * f, prof(t, Math.min(1, f)) + lift * H, Math.sin(t.a) * t.rr * f); C.push(1.02, 1.02, 1.02); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, m0 = 1 + i, m1 = 1 + j, r0 = 1 + n + i, r1 = 1 + n + j; I.push(0, m1, m0, m0, m1, r1, m0, r1, r0); }
    if (under) { const c = P.length / 3; P.push(0, 0.22 * H, 0); C.push(0.38, 0.38, 0.38); for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(c, 1 + n + i, 1 + n + j); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const tier = build(1, 0, true), snow = build(0.84, 0.07, false), q = snow.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, q.getY(i) + 0.05 * H * noise3(x * 2.2, 0, z * 2.2, seed)); }
  snow.computeVertexNormals();
  return { tier, snow };
}
function pineGeos() {
  if (GEO.has('pineT2')) return { tiers: GEO.get('pineT2'), snow: GEO.get('pineS2'), trunk: GEO.get('pineK2') };
  const tiers = [], snowp = [];
  for (let i = 0; i < 7; i++) {
    const t = pineTier(1.42 - i * 0.165, 1.05 - i * 0.07, 600 + i), y = 0.62 + i * 0.5;
    tiers.push([t.tier, 0, y, 0]); snowp.push([t.snow, 0, y, 0]);
  }
  const t = mergeGeos(tiers), sn = mergeGeos(snowp), k = cyl(0.12, 0.2, 1.0, 10);
  // (mergeGeos keeps position + normal + uv; bring the colours along)
  const cc = []; for (const [g] of tiers) cc.push(...g.attributes.color.array); t.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  GEO.set('pineT2', t); GEO.set('pineS2', sn); GEO.set('pineK2', k); return { tiers: t, snow: sn, trunk: k };
}
function makePine(r, scale = 1) {          // (round 16) a fir: a straight stem, whorls of drooping boughs of needle fronds, snow on their tops
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const T = PL.pineTreeGeo(Math.floor(r() * 5), { H: 4.6 });
  body.add(mesh(T.wood, PL.barkMat(0x5b4537), 0, 0, 0));
  const lm = MATS.get('pineCard') || (MATS.set('pineCard', setWind(snowable(PL.leafMat(PL.leafTex([0x2f5a4a, 0x365f4f, 0x2b5245, 0x3d6a52], 'needle', 1)), PINESNOW), 0.05, 2, 5)), MATS.get('pineCard'));
  const lv = mesh(T.leaves, lm, 0, 0, 0); lv.castShadow = true; body.add(lv);
  g.scale.setScalar(scale * (0.9 + r() * 0.3)); g.rotation.y = r() * 6;
  return { g, w: 2.4 * scale, d: 2.4 * scale, h: 4.4 * scale, kind: 'pine', react() {
    tween(0.45, k => { body.rotation.z = Math.sin(k * Math.PI * 3) * 0.08 * (1 - k); body.scale.setScalar(1 + 0.06 * Math.sin(Math.PI * k)); });
  } };
}
const PINESNOW = { value: 0.8 };
// pale leaves, for instanced bushes that each take their own green from the instance colour
function paleLeafMat() { return PL.leafMat(PL.leafTex([0xe8f0dc, 0xd6e4c6, 0xf2f6e8, 0xc9dab6], 'small', 7)); }          // (the firs keep a dusting of snow on their boughs wherever they stand, as the old ones had)
const snowCapGeo = () => geo('snowcap2', () => { const g = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;   // a soft cap of snow (round 14: smooth)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.12 * noise3(x * 2.5, y * 2.5, z * 2.5, 70); p.setXYZ(i, x * k, y * (0.9 + 0.2 * noise3(x * 3, 1, z * 3, 71)), z * k); }
  return smoothSeams(g); });
function makeSnowRock(r) {
  const g = new THREE.Group(), s = 1.0 + r() * 0.6, body = new THREE.Group(); g.add(body);
  const rock = mesh(rockGeo(Math.floor(r() * 3)), softMatV([0x7d8796, 0x6d7685, 0x8a93a1][Math.floor(r() * 3)]), 0, s * 0.6, 0); rock.scale.setScalar(s); body.add(rock);
  const cap = mesh(snowCapGeo(), mat(0xf4f8ff, { r: 0.8 }), 0, s * 0.95, 0);
  cap.scale.set(s * 0.85, s * 0.35, s * 0.85); body.add(cap);
  return { g, w: 2.2 * s, d: 2.2 * s, h: 1.5 * s, kind: 'snowrock', react() {
    tween(0.4, k => { body.position.y = Math.sin(Math.PI * k) * 0.5; cap.scale.y = s * 0.35 * (1 + 0.3 * Math.sin(Math.PI * k)); });
  } };
}
// the cave's stones (the film, bar 27.4): dark blue, rounded, a cap of snow; on the tap it hops and catches the icicles' light
const CAVEROCK = [0x2b3d5e, 0x24344f, 0x33476b, 0x2d4266];
function makeCaveRock(r) {          // (by a corner: a round stone, half sunk in the ice, a smaller one beside it, snow lying on both)
  const g = new THREE.Group(), s = 0.9 + r() * 0.6, body = new THREE.Group(); g.add(body);
  const m = new THREE.MeshStandardMaterial({ color: CAVEROCK[Math.floor(r() * CAVEROCK.length)], vertexColors: true, roughness: 0.55 });
  const k = Math.floor(r() * 3), rock = mesh(caveStoneGeo(k), m, 0, 0, 0); rock.scale.set(s, s * 1.1, s * (0.85 + r() * 0.25)); body.add(rock);
  const cap = mesh(caveCapGeo(), snowSoftMat(), 0, s * 1.1 * (0.78 + 0.1 * k) * 0.97, 0); cap.scale.set(s * 0.74, s * 0.42, s * 0.74 * rock.scale.z / s); body.add(cap);
  const s2 = s * (0.35 + r() * 0.2), a = r() * 6.28, sm = mesh(caveStoneGeo((k + 1) % 3), m, Math.cos(a) * s * 0.95, 0, Math.sin(a) * s * 0.95); sm.scale.setScalar(s2); body.add(sm);
  return { g, w: 2.1 * s, d: 2.1 * s, h: 1.5 * s, kind: 'caverock', react() {} };
}
function makeCrystal(r) {
  const g = new THREE.Group(), m = iceMat(0.5, 0.85), n = 3 + Math.floor(r() * 3), parts = [];
  for (let i = 0; i < n; i++) {
    const c = mesh(crystalGeo(i % 3), m, (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); const s = (i ? 0.55 : 0.9) + r() * 0.35;
    c.scale.setScalar(s); c.position.y = 1.5 * s; c.rotation.z = (r() - 0.5) * 0.7; c.rotation.x = (r() - 0.5) * 0.7; g.add(c); parts.push(c);
  }
  const halo = glow(0x9ff3ff, 4, 0.35); halo.position.y = 1.4; g.add(halo);
  return { g, w: 2.0, d: 2.0, h: 3, kind: 'crystal', react() {
    tween(0.6, k => { const a = Math.exp(-5 * k); m.emissiveIntensity = 0.5 + 2.5 * a; halo.material.opacity = 0.35 + 0.6 * a; });
  } };
}

// ---- the meadow (bars 33-48): grass in the sun, flowers, mossy stones, the standing stones, the swing tree.
// Same habits as the rest: a few small pieces made with care (petals cupped round a middle, blades that lean and
// bend, moss lying on the stones), repeated in heaps of one kind; shading baked into the vertices.
let GRASS = null;
function grassTex() {           // bright grass, seamless: soft patches of light and shade, then thousands of short blades
  return GRASS || (GRASS = canvasTex(512, 512, (g, W) => {
    const r = rng(33), wrap = (x, y, R, fn) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) if (x + dx > -R && x + dx < W + R && y + dy > -R && y + dy < W + R) fn(x + dx, y + dy); };
    g.fillStyle = '#7cba4b'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * W, R = 30 + r() * 90, c = r() < 0.5 ? '92,156,56' : '152,208,94';
      wrap(x, y, R, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, R); gr.addColorStop(0, `rgba(${c},.34)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(X - R, Y - R, 2 * R, 2 * R); });
    }
    g.lineCap = 'round';
    for (let i = 0; i < 9000; i++) {
      const x = r() * W, y = r() * W, L = 3 + r() * 6, a = r() * Math.PI * 2, lt = r();
      g.strokeStyle = lt < 0.45 ? `rgba(68,128,42,${0.25 + r() * 0.3})` : lt < 0.9 ? `rgba(166,220,104,${0.25 + r() * 0.35})` : `rgba(214,236,140,${0.3 + r() * 0.3})`;
      g.lineWidth = 1 + r() * 1.2;
      wrap(x, y, 10, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); });
    }
  }));
}
// the shadows of clouds going over the grass (a soft, seamless pattern of white on black, read as shade)
const CLOUDS = { off: { value: new THREE.Vector2() }, k: { value: 0 }, tex: { value: null } };
function cloudShadowTex() {
  const t = canvasTex(256, 256, (g, W) => {
    const r = rng(44); g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 9; i++) {
      const x = r() * W, y = r() * W;
      for (let k = 0; k < 7; k++) {
        const X0 = x + (r() - 0.5) * 64, Y0 = y + (r() - 0.5) * 30, R = 14 + r() * 26;
        for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) {
          const X = X0 + dx, Y = Y0 + dy, gr = g.createRadialGradient(X, Y, 0, X, Y, R);
          gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(0.6, 'rgba(255,255,255,.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(X - R, Y - R, 2 * R, 2 * R);
        }
      }
    }
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function grassMat(map) {        // the grass floor: comes up with the front (waveMat), and cloud shadows drift over it
  const m = waveMat(new THREE.MeshStandardMaterial({ map, roughness: 0.95 })), base = m.onBeforeCompile;
  CLOUDS.tex.value = CLOUDS.tex.value || cloudShadowTex();
  m.onBeforeCompile = (sh) => {
    base(sh);
    sh.uniforms.uCOff = CLOUDS.off; sh.uniforms.uCK = CLOUDS.k; sh.uniforms.uCTex = CLOUDS.tex;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz; varying vec3 vWn; varying float vWy;').replace('vWave = wk;', 'vWave = wk; vWxz = transformed.xz; vWy = transformed.y; vWn = normalize(objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vWxz; varying vec3 vWn; varying float vWy; uniform vec2 uCOff; uniform float uCK; uniform sampler2D uCTex;
      float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb *= 1.0 - uCK * texture2D(uCTex, (vWxz + uCOff) / 70.0).r;
  { // (round 13, Jerry 2026-12-20: the high ground's banks were blocky; one smooth sheet, the earth showing where it is steep)
    vec2 p = vWxz + vec2(vWy * 0.7, -vWy * 0.4); float n = gn(p * 0.9) * 0.6 + gn(p * 3.1) * 0.4;
    float sl = 1.0 - smoothstep(0.5 + 0.12 * n, 0.82 + 0.08 * n, vWn.y);
    // (round 14, Jerry 2026-12-20 11:03: from above, brown banks read as hollow pits.) The banks stay green: deeper,
    // mossy grass, pale grey stone showing through in ledges where it is steepest; never bare earth
    vec3 moss = diffuseColor.rgb * mix(vec3(0.58, 0.7, 0.46), vec3(0.72, 0.82, 0.56), n);
    vec3 rock = mix(vec3(0.42, 0.44, 0.38), vec3(0.55, 0.56, 0.5), gn(p * 2.3)) * (0.86 + 0.2 * gn(vec2(vWy * 3.0, p.x * 0.5)));
    float rk = smoothstep(0.72, 0.95, gn(p * 0.45 + 7.0) * 0.6 + (1.0 - vWn.y) * 0.45) * 0.8;
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(moss, rock, rk), sl); }`);
    meadowGrass(sh, 'vWxz');   // zone_meadow.js: drifts of tone, the wind, the night
  };
  m.customProgramCacheKey = () => 'buildWaveGrass2';
  return m;
}
// a grassy hill: the same grass as the floor, laid on from above (world x, z), so hill and floor are one meadow
function grassHillMat() {
  const t = grassTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, color: 0xf2fff0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMdw;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMdw = (modelMatrix * vec4(position, 1.0)).xz; vMapUv = vMdw / 14.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMdw;'); meadowGrass(sh, 'vMdw');   // zone_meadow.js
  };
  m.customProgramCacheKey = () => 'grassHill2';
  return m;
}
// a flower head: n petals round the middle, each a strip from base to tip, cupped upward (cup: rise of the tip, in petal lengths)
function petalsGeo(n, len, wid, cup, K = 6) {
  return geo(`petals${n},${len},${wid},${cup},${K}`, () => {
    const pos = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (i % 2) * 0.09, ca = Math.cos(a), sa = Math.sin(a);
      const P = (t, s) => { const x = len * (0.1 + 0.9 * t), w = wid * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.7) * s, y = cup * len * t * t;
        return [x * ca - w * sa, y, x * sa + w * ca]; };
      for (let k = 0; k < K; k++) {
        const a0 = P(k / K, -1), b0 = P(k / K, 1), a1 = P((k + 1) / K, -1), b1 = P((k + 1) / K, 1);
        pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  });
}
// (round 16 pass 2, Jerry 2026-12-21: the lily pads could have more texture, the lotus more colour.) Pads: veins
// radiating from the middle, a darker waxy rim, lighter centre, a little mottle; lotus petals: pale at the foot,
// coloured toward the tip, fine lengthwise veins (the colour itself comes from each flower's instance colour)
let LILYT = null, LPETT = null;
function lilyPadTex() {
  return LILYT || (LILYT = canvasTex(256, 256, (g, W) => {
    const C = W / 2, gr = g.createRadialGradient(C, C, 0, C, C, C); gr.addColorStop(0, '#9cc46a'); gr.addColorStop(0.55, '#6e9c48'); gr.addColorStop(0.92, '#4f7c36'); gr.addColorStop(1, '#3e6a2c');
    g.fillStyle = gr; g.fillRect(0, 0, W, W); const r = rng(5151);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,70,30' : '170,200,110'},${0.05 + r() * 0.08})`; g.beginPath(); g.arc(r() * W, r() * W, 4 + r() * 16, 0, 6.29); g.fill(); }
    g.strokeStyle = 'rgba(200,225,150,0.45)'; g.lineWidth = 1.6;
    for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; g.beginPath(); g.moveTo(C, C); g.quadraticCurveTo(C + Math.cos(a + 0.12) * C * 0.5, C + Math.sin(a + 0.12) * C * 0.5, C + Math.cos(a) * C, C + Math.sin(a) * C); g.stroke();
      for (const t of [0.45, 0.7]) { g.beginPath(); const x = C + Math.cos(a) * C * t, y = C + Math.sin(a) * C * t; g.moveTo(x, y); g.lineTo(x + Math.cos(a + 0.5) * 12, y + Math.sin(a + 0.5) * 12); g.stroke(); } }
    g.fillStyle = 'rgba(255,255,230,0.5)'; g.beginPath(); g.arc(C, C, 5, 0, 6.29); g.fill();
  }));
}
function lotusPetalTex() {
  return LPETT || (LPETT = canvasTex(64, 256, (g, W, H) => {
    H = H || 256; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#fff8f0'); gr.addColorStop(0.45, '#fbe6ec'); gr.addColorStop(1, '#e8a0bc'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    g.strokeStyle = 'rgba(200,90,130,0.25)'; g.lineWidth = 1; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(32 + (k - 4) * 3, 0); g.quadraticCurveTo(32 + (k - 4) * 7, 128, 32 + (k - 4) * 5, 256); g.stroke(); }
  }));
}
// [outer petals, inner petals]: white-pink, deep rose, pale gold, lilac, coral, white
const LOTUSC = [[0xffffff, 0xffe0ea], [0xff7aa8, 0xff5c94], [0xfff0b0, 0xffe080], [0xd8b0ff, 0xc890ff], [0xffa890, 0xff8a78], [0xffd0e0, 0xff9cc0], [0xff9ce0, 0xf070c8]];
function petalsGeoUV(n, len, wid, cup, K = 6) {    // petalsGeo with uv (u across the petal, v from foot to tip)
  return geo(`petalsUV${n},${len},${wid},${cup},${K}`, () => {
    const pos = [], uv = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (i % 2) * 0.09, ca = Math.cos(a), sa = Math.sin(a);
      const P = (t, s) => { const x = len * (0.1 + 0.9 * t), w = wid * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.7) * s, y = cup * len * t * t; return [x * ca - w * sa, y, x * sa + w * ca]; };
      for (let k = 0; k < K; k++) {
        const t0 = k / K, t1 = (k + 1) / K;
        pos.push(...P(t0, -1), ...P(t0, 1), ...P(t1, 1), ...P(t0, -1), ...P(t1, 1), ...P(t1, -1));
        uv.push(0, t0, 1, t0, 1, t1, 0, t0, 1, t1, 0, t1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  });
}
const fmidGeo = () => geo('fmid', () => new THREE.SphereGeometry(1, 10, 6).scale(1, 0.55, 1));
const stemGeo = () => geo('mstem', () => new THREE.CylinderGeometry(0.014, 0.02, 1, 5).translate(0, 0.5, 0));
// a clump of long grass: thin blades that lean out and bend over, darker at the foot (baked); 1 high
function bladesGeo(k) {
  return geo('blades' + k, () => {
    const r = rng(500 + k), pos = [], n = 14;
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, lean = 0.2 + r() * 0.45, h = 0.6 + r() * 0.4, w = 0.05 + r() * 0.03, ox = (r() - 0.5) * 0.16, oz = (r() - 0.5) * 0.16;
      const ca = Math.cos(a), sa = Math.sin(a), S = 4;
      const P = (t, s) => { const out = lean * t * t * h, y = h * t * (1 - 0.2 * t * lean), ww = w * (1 - 0.92 * t) * s; return [ox + ca * out - sa * ww, y, oz + sa * out + ca * ww]; };
      for (let q = 0; q < S; q++) { const a0 = P(q / S, -1), b0 = P(q / S, 1), a1 = P((q + 1) / S, -1), b1 = P((q + 1) / S, 1); pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return shadeGeo(g, 0.45, 1.12, 0.0);
  });
}
// a square of short lawn, CELL across: many single-triangle blades, dark at the root, each a slightly different green.
// Laid all along the meadow's way so the line runs through grass that just covers its foot (Jerry, 2026-12-19).
function turfGeo(k) {
  return geo('turf' + k, () => {
    const r = rng(910 + k), pos = [], col = [], n = [120, 120, 70, 32][k], c = new THREE.Color(), tip = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * CELL, z = (r() - 0.5) * CELL, a = r() * 6.28, h = 0.15 + Math.pow(r(), 1.5) * 0.28, w = 0.028 + r() * 0.024;
      const lean = (r() - 0.5) * 0.5 * h, la = r() * 6.28, ca = Math.cos(a), sa = Math.sin(a);
      const A = [x - ca * w, 0, z - sa * w], B = [x + ca * w, 0, z + sa * w], T = [x + Math.cos(la) * lean, h, z + Math.sin(la) * lean];
      pos.push(...A, ...B, ...T, ...B, ...A, ...T);       // both faces, each lit from above (a back face of a DoubleSide blade would go dark)
      c.setHex(MGREENS[Math.floor(r() * MGREENS.length)]); tip.copy(c).lerp(new THREE.Color(0xd8ec8c), 0.12 + r() * 0.25);
      const lo = 0.72 + r() * 0.14;
      for (let f = 0; f < 2; f++) col.push(c.r * lo, c.g * lo, c.b * lo, c.r * lo, c.g * lo, c.b * lo, tip.r, tip.g, tip.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));   // (lit like the lawn under it)
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  });
}
const mossCapGeo = () => geo('mosscap', () => shadeGeo(jitterGeo(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.12, 740).scale(0.86, 0.34, 0.86), 0.72, 1.06, 0.25));
const MSTONE = [0xa3a69c, 0x989c94, 0xb0b0a4, 0x8f948e];
const MGREENS = [0x6cad40, 0x80c24c, 0x5b9a38, 0x94cf5c, 0x74b548];
const MOSS = [0x7fae46, 0x8dbb4c, 0x6f9e3c];
const MGRASS = [0xa6d65c, 0xb9de6e, 0x93ca52, 0xc8e47c];        // tall grass: lighter and yellower than the lawn, so a heap reads
// the flowers of each phrase: white daisies on the slope, pale ones among the stones, every colour in the field, gold at the swing
const BLOOMC = { slope: [0xffffff, 0xfffbe6, 0xfff4c4], stones: [0xffffff, 0xf3e6ff, 0xffeef4], field: [0xff5d7d, 0xffb340, 0xc46cff, 0xff8fbf, 0xfff07a, 0x6fa8ff], swing: [0xffd24f, 0xfff1b0, 0xffffff, 0xffb84a],
  lone: [0xffffff, 0xf2f6ff, 0xfdfdf2], night: [0xffe2b0, 0xfff3dc, 0xe9d4ff] };
const MORNING = 126.6;           // bar 32.3: behind the white, the aurora's night becomes the morning (the film)
let CUMULUS = null;
function cumulusTex() {          // a towering summer cloud: soft round puffs on a flat base, shaded blue-grey underneath
  return CUMULUS || (CUMULUS = canvasTex(512, 320, (g, W, H) => {
    const r = rng(616), base = H * 0.86;
    for (let i = 0; i < 70; i++) {
      const u = r(), bulk = Math.sin(Math.PI * u), R = (14 + r() * 28) * (0.55 + bulk);
      const x = W * (0.1 + 0.8 * u), y = Math.min(base - R * 0.55, base - R * 0.3 - bulk * r() * H * 0.48);
      const gr = g.createRadialGradient(x, y, R * 0.5, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-atop';
    const sh = g.createLinearGradient(0, H * 0.2, 0, base);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.55, 'rgba(176,196,226,.3)'); sh.addColorStop(1, 'rgba(146,168,208,.75)');
    g.fillStyle = sh; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    const cg = g.createLinearGradient(0, base - 8, 0, base + 8); cg.addColorStop(0, 'rgba(0,0,0,0)'); cg.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = cg; g.fillRect(0, base - 8, W, H - base + 8);
  }));
}
const FLUFFC = { seed: new THREE.Color(0xffffff), field: new THREE.Color(0xffb3cf), swing: new THREE.Color(0xffe2a0), night: new THREE.Color(0xffc879), bamboo: new THREE.Color(0xfff6d6), cliff: new THREE.Color(0xd6d0ff), dusk: new THREE.Color(0xc6d4ff) };
// the swing's flicker: [start (beats after it begins), length, exposure, tear, rgb split, black and white]
const FLICK = [[0, 0.11, 0.8, 0.5, 0.008, 0], [0.6, 0.13, 0.72, 0.15, 0.0, 0.95], [1.2, 0.1, 0.7, 0.85, 0.012, 0], [1.9, 0.14, 0.72, 0.3, 0.0, 0.95], [2.5, 0.09, 0.68, 0.2, 0.01, 0], [3.1, 0.16, 0.7, 0.6, 0.004, 1.0]];
const bloomPhrase = (beat) => beat < M_STONES ? 'slope' : beat < M_HIGH ? 'stones' : beat < M_LONE ? 'swing' : beat < M_NIGHT ? 'lone' : 'night';
// a bush of flowers on stems over a leafy foot (the meadow's corner piece): on the tap the heads open wide and shed petals
function makeBloom(r, cols, big = 1) {
  const g = new THREE.Group(), sway = new THREE.Group(); g.add(sway);
  const heads = [], n = 6 + Math.floor(r() * 3), col = cols[Math.floor(r() * cols.length)], col2 = cols[Math.floor(r() * cols.length)];
  { const f = mesh(PL.bushGeo(40 + Math.floor(r() * 3), { W: 0.55, H: 0.45 }).leaves, MATS.get('mbushCard') || (MATS.set('mbushCard', setWind(PL.leafMat(PL.leafTex(MGREENS, 'small', 5)), 0.05, 2, 1.6)), MATS.get('mbushCard')), 0, 0, 0); f.scale.setScalar(big); sway.add(f); }   // (round 16: a leafy foot)
  const pet = petalsGeo(9, 0.2 * big, 0.065 * big, 0.38), stemM = flatMat(0x5f9a3a), midM = mat(0xffc02e, { r: 0.6 });
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + r() * 0.5, lean = 0.12 + r() * 0.3, h = (0.6 + r() * 0.45) * big;
    const st = new THREE.Group(); st.position.set(Math.cos(a) * 0.12 * big, 0, Math.sin(a) * 0.12 * big); st.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean); sway.add(st);
    const s = mesh(stemGeo(), stemM, 0, 0, 0, false); s.scale.set(big, h, big); st.add(s);
    const hd = new THREE.Group(); hd.position.y = h; hd.rotation.y = r() * 6; st.add(hd);
    hd.add(mesh(pet, mat(i % 3 ? col : col2, { r: 0.55, side: THREE.DoubleSide }), 0, 0, 0));
    const mid = mesh(fmidGeo(), midM, 0, 0.015, 0, false); mid.scale.set(0.075 * big, 0.06 * big, 0.075 * big); hd.add(mid);
    heads.push(hd);
  }
  const ph = r() * 6;
  return { g, w: 1.5 * big, d: 1.5 * big, h: 1.2 * big, kind: 'bloom', col, update(t) { sway.rotation.z = Math.sin(t * 1.3 + ph) * 0.035; sway.rotation.x = Math.sin(t * 1.1 + ph * 2) * 0.03; },
    bud() { this.closed = true; heads.forEach(h => h.scale.setScalar(0.28)); },
    react() { if (this.closed) { this.closed = false; heads.forEach((h, i) => tween(0.5, k => h.scale.setScalar(0.28 + 0.72 * ease.back(k)), i * 0.03)); return; }
      heads.forEach((h, i) => tween(0.45, k => h.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * Math.min(1, k * 1.3)) * (1 - 0.3 * k)), i * 0.025)); } };
}
// a grey stone with moss lying on it and daisies at its foot; it hops on the tap
function makeMossRock(r) {
  const g = new THREE.Group(), rock = new THREE.Group(), s = 0.75 + r() * 0.35; g.add(rock);
  const m = mesh(mossyRockGeo(Math.floor(r() * 3)), softMatV(MSTONE[Math.floor(r() * MSTONE.length)]), 0, s * 0.55, 0); m.scale.set(s * 1.1, s, s); m.rotation.y = r() * 6; rock.add(m);
  const m2 = mesh(rockGeo(Math.floor(r() * 3)), softMatV(MSTONE[Math.floor(r() * MSTONE.length)]), s * 0.95, s * 0.2, s * 0.4); m2.scale.setScalar(s * 0.36); g.add(m2);
  const pet = petalsGeo(8, 0.13, 0.045, 0.3), pm = mat(0xffffff, { r: 0.6, side: THREE.DoubleSide }), midM = mat(0xffc02e, { r: 0.6 });
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28, d = s * (1.0 + r() * 0.3), h = 0.18 + r() * 0.2;
    const st = mesh(stemGeo(), flatMat(0x5f9a3a), Math.cos(a) * d, 0, Math.sin(a) * d, false); st.scale.set(0.8, h, 0.8); g.add(st);
    const hd = mesh(pet, pm, Math.cos(a) * d, h, Math.sin(a) * d, false); hd.rotation.y = r() * 6; g.add(hd);
    const md = mesh(fmidGeo(), midM, Math.cos(a) * d, h + 0.012, Math.sin(a) * d, false); md.scale.set(0.05, 0.04, 0.05); g.add(md);
  }
  return { g, w: 2.0 * s + 0.4, d: 2.0 * s + 0.4, h: 1.3 * s, kind: 'mrock', react() {
    tween(0.42, k => { rock.position.y = Math.sin(Math.PI * k) * 0.6; rock.rotation.z = Math.sin(Math.PI * k) * 0.1; });
  } };
}
// a round bush, its lumps dotted with open flowers facing out (the same flowers as the phrase's)
function makeMeadowBush(r, cols) {          // (round 16) a leafy bush of real twigs and leaf cards, open flowers on its skin facing out
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const B = PL.bushGeo(Math.floor(r() * 4) + 10, { W: 1.2, H: 1.4 }), s0 = 0.85 + r() * 0.3; body.scale.setScalar(s0);
  body.add(mesh(B.wood, PL.barkMat(), 0, 0, 0));
  const lm = MATS.get('mbushCard') || (MATS.set('mbushCard', setWind(PL.leafMat(PL.leafTex(MGREENS, 'small', 5)), 0.05, 2, 1.6)), MATS.get('mbushCard'));
  const lv = mesh(B.leaves, lm, 0, 0, 0); lv.castShadow = true; body.add(lv);
  if (cols) { const pet = petalsGeo(8, 0.14, 0.05, 0.3, 4), midM = mat(0xffc02e, { r: 0.6 }), c0 = cols[Math.floor(r() * cols.length)], n0 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const c of B.clumps) { if (r() < 0.45) continue;
      n0.set(c.x, c.y - 0.5, c.z).normalize(); if (n0.y < -0.2) continue;
      const hd = new THREE.Group(); hd.position.set(c.x, c.y, c.z).addScaledVector(n0, c.R * 0.9); hd.quaternion.setFromUnitVectors(up, n0); body.add(hd);
      hd.add(mesh(pet, mat(r() < 0.75 ? c0 : cols[Math.floor(r() * cols.length)], { r: 0.55, side: THREE.DoubleSide }), 0, 0, 0, false));
      const md = mesh(fmidGeo(), midM, 0, 0.012, 0, false); md.scale.set(0.05, 0.04, 0.05); hd.add(md); } }
  return { g, w: 2.2, d: 2.2, h: 1.9, kind: 'shrub', react() {
    tween(0.35, k => body.scale.set(s0 * (1 + 0.08 * Math.sin(Math.PI * k)), s0 * (1 + 0.14 * Math.sin(Math.PI * k)), s0 * (1 + 0.08 * Math.sin(Math.PI * k))));
  } };
}
// the standing stones: tall slabs, a little narrower at the top, edges worn round; shaded darker toward the foot
const standGeo = (k) => geo('stand' + k, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 6, 2).translate(0, 0.5, 0), p = g.attributes.position, r = rng(760 + k), slant = (r() - 0.5) * 0.3;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), f = 1 - 0.16 * y - (y > 0.97 ? 0.12 : 0); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
    if (y > 0.97) p.setY(i, y + p.getX(i) * slant);              // a worn, slanting top
  }
  const out = shadeGeo(jitterGeo(g, 0.11, 770 + k), 0.55, 1.05, 0.25), c = out.attributes.color, q = out.attributes.position;
  // lichen: pale gold-green and grey patches
  const spots = Array.from({ length: 8 }, () => [r() - 0.5, r(), r() - 0.5, 0.14 + r() * 0.22, r() < 0.55]);
  for (let i = 0; i < q.count; i++) for (const [sx, sy, sz, R, gold] of spots) {
    const d = Math.hypot(q.getX(i) - sx, (q.getY(i) - sy) * 0.6, q.getZ(i) - sz); if (d >= R) continue;
    const t = 1 - d / R; c.setXYZ(i, c.getX(i) * (gold ? 1 - 0.04 * t : 1 - 0.24 * t), c.getY(i) * (gold ? 1 + 0.05 * t : 1 - 0.2 * t), c.getZ(i) * (gold ? 1 - 0.32 * t : 1 - 0.16 * t));
  }
  return out;
});
// a stone that carries the line (bars 37-40): a standing stone with a flat, worn top (the line runs on it), y 0..1
const liftGeo = (k) => geo('liftst' + k, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 6, 3).translate(0, 0.5, 0), p = g.attributes.position, r = rng(840 + k);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); const y = p.getY(i), f = 1.08 - 0.12 * y;
    if (Math.abs(x) > 0.49 && Math.abs(z) > 0.49) { x *= 0.86; z *= 0.86; }          // the long edges worn off
    if (y > 0.985 && (Math.abs(x) > 0.49 || Math.abs(z) > 0.49)) { p.setY(i, 0.955); x *= 0.95; z *= 0.95; }   // and the top edge rounded down
    p.setX(i, x * f); p.setZ(i, z * f);
  }
  const out = jitterGeo(g, 0.085, 850 + k), q = out.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.985) q.setY(i, 1 - Math.abs(q.getX(i) * q.getZ(i)) * 0.06);   // the top stays flat under the line
  out.computeVertexNormals(); shadeGeo(out, 0.55, 1.05, 0.25);
  const c = out.attributes.color, spots = Array.from({ length: 9 }, () => [r() - 0.5, r(), r() - 0.5, 0.12 + r() * 0.2, r() < 0.55]);
  for (let i = 0; i < q.count; i++) for (const [sx, sy, sz, R, gold] of spots) {
    const d = Math.hypot(q.getX(i) - sx, (q.getY(i) - sy) * 0.6, q.getZ(i) - sz); if (d >= R) continue;
    const t = 1 - d / R; c.setXYZ(i, c.getX(i) * (gold ? 1 - 0.04 * t : 1 - 0.24 * t), c.getY(i) * (gold ? 1 + 0.05 * t : 1 - 0.2 * t), c.getZ(i) * (gold ? 1 - 0.32 * t : 1 - 0.16 * t));
  }
  return out;
});
const lintelGeo = () => geo('lintel', () => shadeGeo(jitterGeo(new THREE.BoxGeometry(1, 1, 1, 4, 1, 2), 0.06, 790), 0.72, 1.05, 0.25));
let GINGHAM = null;
function ginghamTex() {          // a red and white checked picnic cloth
  return GINGHAM || (GINGHAM = canvasTex(256, 192, (g, W, H) => {
    g.fillStyle = '#fbf6ee'; g.fillRect(0, 0, W, H);
    const n = 8, s = W / n;
    g.fillStyle = 'rgba(214,64,72,.55)'; for (let i = 0; i < n; i += 2) g.fillRect(i * s, 0, s, H);
    for (let j = 0; j < H / s; j += 2) g.fillRect(0, j * s, W, s);
    g.strokeStyle = 'rgba(160,40,50,.35)'; g.lineWidth = 3; g.strokeRect(4, 4, W - 8, H - 8);
  }));
}
// the first crown (bar 33): a gold band with five points, pearls on the tips, stones set round it
function makeCrown() {
  const g = new THREE.Group(), c = new THREE.Group(); c.position.y = 1.5; g.add(c);
  const gold = mat(0xffcf5a, { unique: true, m: 0.85, r: 0.28, e: 0xc8861a, ei: 0.6, side: THREE.DoubleSide });
  c.add(mesh(cyl(0.6, 0.55, 0.34, 32, true), gold, 0, 0, 0));
  const rim = mesh(geo('crownRim', () => new THREE.TorusGeometry(0.56, 0.05, 8, 36).rotateX(Math.PI / 2)), gold, 0, -0.16, 0); c.add(rim);
  const rim2 = mesh(geo('crownRim2', () => new THREE.TorusGeometry(0.605, 0.035, 8, 36).rotateX(Math.PI / 2)), gold, 0, 0.17, 0); c.add(rim2);
  const pearl = mat(0xfff8ee, { r: 0.25, e: 0xfff0d8, ei: 0.5 }), jewel = [mat(0xff4f7a, { r: 0.15, e: 0xff2f62, ei: 0.7 }), mat(0x5fb4ff, { r: 0.15, e: 0x3f8cff, ei: 0.7 })];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
    const pt = mesh(geo('crownPt', () => new THREE.ConeGeometry(0.15, 0.46, 4)), gold, x * 0.585, 0.4, z * 0.585); pt.rotation.y = -a; c.add(pt);
    const pl = mesh(sphere(14), pearl, x * 0.585, 0.66, z * 0.585); pl.scale.setScalar(0.075); c.add(pl);
    const jw = mesh(geo('oct', () => new THREE.OctahedronGeometry(0.55, 0)), jewel[i % 2], Math.cos(a + 0.63) * 0.61, 0.0, Math.sin(a + 0.63) * 0.61); jw.scale.setScalar(0.11); c.add(jw);
  }
  c.scale.setScalar(1.25);
  const h = glow(0xffd98a, 5.5, 0.75); h.position.y = 1.6; g.add(h);
  return { g, c, h, m: gold };
}

const FOG0 = [30, 95];       // the fog's usual near and far; a palette key may hold its own (fog: [near, far])
// changes of scene (Jerry, 2026-12-17: no cuts and no dips, the official levels never cut): the next place comes in
// over the world as a front, at right angles to the everyday view, that runs from behind the camera, past the line on
// the cut's beat, out to the fog; nearer the camera than the front the new place is drawn, beyond it the old one. The
// light, the fog, the sky and the picture's own effects go over from one to the other while it runs.
const SWA = 0.7, SWB = 1.0;                                     // beats it starts before the cut and ends after it
// (round 13, Jerry 2026-12-20: the change from the ice cliff to the bath, at the second crown, still read as a hard cut:
// that front goes over slowly, the bath building itself round the line as it passes)
const SWD = { [BATH]: [2.4, 2.6], [DUSK]: [2.0, 2.2] };      // (round 14: her room at dusk comes in slowly too)
const swa = (c) => (SWD[c] || [SWA])[0], swb = (c) => (SWD[c] || [0, SWB])[1];
const swk = (beat, c) => smooth((beat - (c - swa(c))) / (swa(c) + swb(c)));   // 0 before, 1 after
// the colour of the cells that light up for a moment where a front has just passed (look.js): the film builds and takes
// down her worlds in glowing tiles (bars 12-15, 20, 23, 31); in each place's own light, pale in the real world
const FRONTC = { snow: 0xffe6b0, cave: 0x8ff0ff, aurora: 0x9cffd8, bath: 0xeef4ff, bw: 0xffffff, dusk: 0xb4c8ff, sky: 0xe6f4ff, street: 0xbcd4ff, pixel: 0x5ff6ff, washi: 0xffd890, sakura: 0xffd2e6, white: 0xffffff, petal: 0xff48c8,
  park: 0xfff2c0, nurse: 0xffc890, lab: 0x6fd8ff, home: 0xffd49a, shrine: 0xffd6e4, hangar: 0xffb060, hill: 0xff6a5a, launch: 0x7ffcff, void: 0x7fb0ff, isle: 0xffffff, stars: 0xb8c8ff };
function stretchCuts(K) {        // a palette cut (two keys a hair apart) becomes a change over the front's run
  for (let i = 1; i < K.length - 1; i++) if (K[i + 1].b - K[i].b < 0.1) {
    const c = K[i + 1].b; K[i].b = Math.max(K[i - 1].b + 0.05, c - swa(c)); K[i + 1].b = Math.min((K[i + 2] ? K[i + 2].b : 1e9) - 0.05, c + swb(c));
  }
  return K;
}
// ---------------------------------------------------------------- the world
// ---- bars 49-56: the bamboo shallows, and the ice cliff under a purple night (same habits: a few pieces made with
// care, repeated; colours from the film)
// things that grow up out of the water or the ice ahead of the line, one instanced mesh each: per instance the beat
// it starts to come up (aGb), driven by one number (GROWB = the beat), so a still at any beat is right
const GROWB = { value: -1e9 };
function growMat(m, mode = 'y', dur = 0.8) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGB = GROWB;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGB; attribute float aGb;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float gk = clamp((uGB - aGb) / ${dur.toFixed(2)}, 0.0, 1.0); gk = 1.0 - (1.0 - gk) * (1.0 - gk) * (1.0 - gk); gk = max(gk, 0.0001);
        ${mode === 'y' ? 'transformed.y *= gk;' : 'transformed *= gk;'} }`);
  };
  m.customProgramCacheKey = () => 'grow' + mode + dur;
  return m;
}
function growMesh(g0, m, list) {          // list: [{ M: Matrix4, col, gb }]
  const g = g0.clone(); g.setAttribute('aGb', new THREE.InstancedBufferAttribute(new Float32Array(list.map(o => o.gb)), 1));
  const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length)), c = new THREE.Color();
  list.forEach((o, i) => { im.setMatrixAt(i, o.M); if (o.col !== undefined) im.setColorAt(i, c.set(o.col)); });
  im.count = list.length; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; return im;
}
// the water of the shallows: dark and still, spots of sun drifting over it, the mist in it at a glance, rings of light
// where the line steps (the film, bar 50: glowing rings round her feet). Ripples: (x, z, start time, strength)
const WATER = { t: { value: 0 }, rip: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) }, u: { value: new THREE.Vector4(0, 1, 1e8, 1e9) },
  sky: { value: new THREE.Color(0xc6d2c2) }, spot: { value: 1 } };
function waterMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x34473a, roughness: 0.22, metalness: 0.0, transparent: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = WATER.t; sh.uniforms.uRip = WATER.rip; sh.uniforms.uU = WATER.u; sh.uniforms.uSky = WATER.sky; sh.uniforms.uSpot = WATER.spot;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWw; uniform float uWT, uSpot; uniform vec4 uRip[12]; uniform vec4 uU; uniform vec3 uSky;
      float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
      float wf(vec2 p) { return 0.5 * wn(p) + 0.28 * wn(p * 2.03 + 1.7) + 0.14 * wn(p * 4.1 - 3.1) + 0.08 * wn(p * 8.3 + 5.3); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vWw.xz; float n = wf(p * 0.06);
        diffuseColor.rgb *= 0.7 + 0.6 * n;
        float u = (p.x + p.y) * 0.70710678;
        diffuseColor.a = smoothstep(uU.x, uU.y, u) * (1.0 - smoothstep(uU.z, uU.w, u)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p = vWw.xz;
        vec2 w = vec2(wf(p * 0.05 + vec2(uWT * 0.02, 0.0)), wf(p * 0.05 + vec2(3.1, uWT * 0.015)));
        float f = wf(p * 0.42 + w * 2.4), f2 = wn(p * 1.3 + uWT * 0.1), big = smoothstep(0.38, 0.62, wf(p * 0.045 + 5.0));
        float spot = smoothstep(0.6, 0.7, f) * (0.55 + 0.45 * f2) * big;
        totalEmissiveRadiance += vec3(0.2, 0.34, 0.25) * spot * uSpot;
        for (int i = 0; i < 12; i++) {
          vec4 R = uRip[i]; float age = uWT - R.z;
          if (age < 0.0 || age > 2.2) continue;
          float rad = 0.3 + age * 1.7, d = length(p - R.xy), wd = 0.045 + age * 0.04;
          float ring = exp(-pow((d - rad) / wd, 2.0)) * exp(-age * 2.2) * R.w;
          float ring2 = exp(-pow((d - rad * 0.58) / (wd * 0.8), 2.0)) * exp(-age * 3.0) * R.w * 0.45;
          totalEmissiveRadiance += vec3(0.42, 1.0, 0.74) * (ring + ring2) * 1.1;
        }
        vec3 V = normalize(cameraPosition - vWw); float fr = 0.04 + 0.96 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
        // the sky in it, broken by slow small waves (Jerry 2026-12-19: seen low, it looked like concrete, not water)
        float wv = wn(p * vec2(0.9, 2.2) + vec2(0.0, uWT * 0.35)) * 0.6 + wn(p * 3.1 - uWT * 0.2) * 0.4;
        diffuseColor.rgb *= 1.0 - 0.5 * fr;
        totalEmissiveRadiance += uSky * fr * (0.3 + 0.3 * wv) * vec3(0.8, 0.95, 0.85) + vec3(0.9, 1.0, 0.95) * fr * smoothstep(0.75, 0.92, wv) * 0.3; }`);
  };
  m.customProgramCacheKey = () => 'waterShallows';
  return m;
}
// a culm of bamboo: near-white (the green is per culm), pale rings at the nodes, faint streaks; y 0..1, 1 across
let BAMBOOT = null;
function bambooTex() {
  return BAMBOOT || (BAMBOOT = canvasTex(64, 1024, (g, W, H) => {
    const r = rng(4921); const bg = g.createLinearGradient(0, 0, W, 0);    // lit on one side, darker round the back
    bg.addColorStop(0, '#c9d4bd'); bg.addColorStop(0.35, '#f1f5e6'); bg.addColorStop(0.6, '#dde6cf'); bg.addColorStop(1, '#b4c2a6');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,244' : '110,130,90'},${0.06 + r() * 0.12})`; g.fillRect(r() * W, r() * H * 0.2, 1 + r() * 2, H); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,100,70,${0.06 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * W, r() * H, 1 + r() * 3, 4 + r() * 14, 0, 0, 7); g.fill(); }   // weathering
    for (let k = 1; k <= 12; k++) {
      const y = H - (k + (r() - 0.5) * 0.2) * H / 12.6, gr = g.createLinearGradient(0, y - 30, 0, y + 5);
      gr.addColorStop(0, 'rgba(255,255,248,0)'); gr.addColorStop(0.72, 'rgba(250,252,236,.6)'); gr.addColorStop(0.86, 'rgba(84,96,66,.95)'); gr.addColorStop(1, 'rgba(84,96,66,0)');
      g.fillStyle = gr; g.fillRect(0, y - 30, W, 35);
    }
  }));
}
// a culm (Jerry 2026-12-19: no texture, the tops looked domed): tapering to a fine point, a little swell at each node
// (twelve, as in the texture), y 0..1, 1 across at the foot
const culmGeo = () => geo('culm2', () => {
  const pts = [];
  for (let i = 0; i <= 120; i++) {
    const y = i / 120, k = y * 12.6, f = k - Math.floor(k), node = Math.exp(-Math.pow((f - 0.98) / 0.05, 2)) + Math.exp(-Math.pow(f / 0.05, 2));
    const rr = (1.04 - 0.5 * Math.pow(y, 1.6)) * (1 + 0.07 * node) * (y > 0.97 ? Math.max(0.02, (1 - y) / 0.03) : 1);
    pts.push(new THREE.Vector2(rr, y));
  }
  return new THREE.LatheGeometry(pts, 10);
});
// a spray of bamboo leaves at the end of a twig: narrow leaves fanned out and hanging down; the twig runs from the
// origin out along +x about 1 (the leaves get their green per instance; paler at the tips)
function sprayGeo(k) {
  return geo('spray' + k, () => {
    const r = rng(6200 + k), pos = [], col = [];
    const tri = (a, b, c, ca, cb, cc) => { pos.push(...a, ...b, ...c); col.push(ca, ca, ca, cb, cb, cb, cc, cc, cc); };
    tri([0, 0.02, 0], [1.0, 0.06, 0], [1.0, 0.03, 0.02], 0.5, 0.55, 0.55); tri([0, -0.02, 0], [1.0, 0.03, -0.02], [1.0, 0.06, 0], 0.5, 0.55, 0.55);
    const n = 9 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const bx = 0.3 + r() * 0.72, by = 0.04 + (r() - 0.5) * 0.08, yaw = (r() - 0.5) * 2.6, droop = 0.3 + r() * 0.75, L = 0.55 + r() * 0.35, wd = 0.07 + r() * 0.03, tone = 0.85 + r() * 0.25;
      const S = 4, ctr = [], side = [];
      let x = bx, y = by, z = 0;
      for (let q = 0; q <= S; q++) {
        const t = q / S, dd = droop + t * 0.55, dx = Math.cos(yaw) * Math.cos(dd), dy = -Math.sin(dd), dz = Math.sin(yaw) * Math.cos(dd);
        ctr.push([x, y, z]); side.push([-Math.sin(yaw), 0, Math.cos(yaw)]);
        x += dx * L / S; y += dy * L / S; z += dz * L / S;
      }
      for (let q = 0; q < S; q++) {
        const w0 = wd * Math.pow(Math.sin(Math.PI * (0.08 + 0.86 * q / S)), 0.8), w1 = wd * Math.pow(Math.sin(Math.PI * (0.08 + 0.86 * (q + 1) / S)), 0.8);
        const P0 = ctr[q], P1 = ctr[q + 1], s0 = side[q], s1 = side[q + 1];
        const a0 = [P0[0] - s0[0] * w0, P0[1], P0[2] - s0[2] * w0], b0 = [P0[0] + s0[0] * w0, P0[1], P0[2] + s0[2] * w0];
        const a1 = [P1[0] - s1[0] * w1, P1[1], P1[2] - s1[2] * w1], b1 = [P1[0] + s1[0] * w1, P1[1], P1[2] + s1[2] * w1];
        const c0 = tone * (0.72 + 0.3 * q / S), c1 = tone * (0.72 + 0.3 * (q + 1) / S);
        tri(a0, b0, b1, c0, c0, c1); tri(a0, b1, a1, c0, c1, c1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  });
}
const BAMBOOC = [0x7c9a62, 0x6e875a, 0x8aa86c, 0x5e7a4c, 0x9db47a, 0x738f58];
const LEAFC = [0x4b603e, 0x5a7448, 0x6e875a, 0x86a06a, 0x415a36];
const BANKC = [0x4c604a, 0x5a7a4a, 0x6e875a, 0x46583e];
const GCRYC = [0xe5f2e7, 0xd3e8d7, 0xbcd6c2, 0xa7c2ad, 0x9cc4a8, 0xc8e6d0];
// a bank of moss in the shallows, flattened, uneven; y 0..1, 1 across
const bankGeo = () => geo('bank', () => shadeGeo(jitterGeo(new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), 0.09, 4960), 0.55, 1.1, 0.3));
// a little clump of pale green crystals in the water (the corner piece of bars 49-52); on the tap it lights from inside
function makeGreenCrystal(r) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: GCRYC[Math.floor(r() * 2)], vertexColors: true, emissive: 0x6fbf94, emissiveIntensity: 0.16, roughness: 0.15, metalness: 0.12, transparent: true, opacity: 0.9, flatShading: true });
  const c = mesh(crystalClusterGeo(Math.floor(r() * 3)), m, 0, -0.12, 0); c.scale.set(1.55 + r() * 0.35, 1.9 + r() * 0.7, 1.55 + r() * 0.35); c.rotation.y = r() * 6; g.add(c);
  const c2 = mesh(druseGeo(40 + Math.floor(r() * 3)), m, 0.75, -0.08, 0.3); c2.scale.setScalar(0.7 + r() * 0.4); c2.rotation.set(0.25, r() * 6, -0.4); g.add(c2);
  const halo = glow(0xbaffd8, 3.4, 0); halo.position.y = 1.2; g.add(halo);
  return { g, w: 1.7, d: 1.7, h: 2.5, kind: 'gcrystal', react() { tween(0.6, k => { const a = Math.exp(-5 * k); m.emissiveIntensity = 0.16 + 1.7 * a; halo.material.opacity = 0.75 * a; }); } };
}
// the ice of bars 53-56: blue-white, lavender in the shade; the frozen falls glow
const ICEC = CRYC;   // (the hues of the druses: zone_cliff.js)
function iceVMat() { return new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x5262d0, emissiveIntensity: 0.34, roughness: 0.3, metalness: 0.05, flatShading: true }); }
function icefallMat(e) { return new THREE.MeshStandardMaterial({ color: 0xdce6ff, emissive: 0x7d96ff, emissiveIntensity: e, roughness: 0.22, metalness: 0.05, flatShading: true }); }
const iceChunkGeo = () => geo('icechunk2', () => jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.28, 7230).scale(1, 0.62, 0.9));
function makeIceCrystal(r) {        // spikes of ice at a corner of the cliff top; on the tap they flare
  const hue = CRYC[Math.floor(r() * CRYC.length)], g = new THREE.Group(), m = crystalNight(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true }), hue, 1.15); m.emissive.set(hue); m.emissiveIntensity = 0;
  const c = mesh(crystalClusterGeo(Math.floor(r() * 3)), m, 0, -0.05, 0); c.scale.set(1.5 + r() * 0.4, 1.35 + r() * 0.5, 1.5 + r() * 0.4); c.rotation.y = r() * 6; g.add(c);   // (round 13: lower, so the way past the corner is seen over it)
  const halo = glow(hue, 4.2, 0.12); halo.position.y = 1.0; g.add(halo);
  return { g, w: 1.7, d: 1.7, h: 2.0, kind: 'icecrys', react() { tween(0.7, k => { const a = Math.exp(-4.5 * k); m.emissiveIntensity = 1.5 * a; halo.material.opacity = 0.12 + 0.75 * a; halo.scale.setScalar(4.2 + 2.2 * a); }); } };
}
function makeIceBlock(r) {          // a block of ice lying on the cliff top; it jumps on the tap
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = mesh(iceChunkGeo(), new THREE.MeshStandardMaterial({ color: 0x3a3478, emissive: 0x1c1a5a, emissiveIntensity: 0.25, roughness: 0.14, metalness: 0.1, flatShading: true }), 0, 0.5, 0); m.scale.set(0.95 + r() * 0.3, 0.9 + r() * 0.3, 0.85 + r() * 0.3); m.rotation.y = r() * 6; body.add(m);
  const m2 = mesh(iceChunkGeo(), m.material, 0.75, 0.25, 0.35); m2.scale.setScalar(0.42); m2.rotation.y = r() * 6; g.add(m2);
  return { g, w: 2.0, d: 1.8, h: 1.2, kind: 'iceblock', react() { tween(0.42, k => { body.position.y = Math.sin(Math.PI * k) * 0.55; body.rotation.z = Math.sin(Math.PI * k) * 0.12; }); } };
}
let ICETOP = null;
function iceTopTex() { return ICETOP || (ICETOP = cliffTopTex(canvasTex, rng)); }   // (dark glassy ice with veins of light: zone_cliff.js)
// the face of the ice cliff (the sides of the floor there): tall facets in columns, dark toward the foot
function iceCliffMat() {
  const m = waveMat(new THREE.MeshStandardMaterial({ color: 0xb8c2f6, roughness: 0.35, flatShading: true, emissive: 0x2c1c78, emissiveIntensity: 0.45 })), base = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    base(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float u = (vWp.x + vWp.z) * 0.7071, c1 = fract(sin(floor(u * 1.3) * 91.7) * 4375.5), c2 = fract(sin(floor(vWp.y * 0.18 + c1 * 3.0) * 37.3 + c1) * 2375.1);
        float fl = 0.5 + 0.5 * sin(u * 2.1 + sin(u * 0.31) * 3.0 + c1 * 0.8);          // fluted, like ice that ran down and froze
        float top = ${CLIFFY.toFixed(2)};
        diffuseColor.rgb *= (0.62 + 0.22 * c1 + 0.26 * fl + 0.08 * c2) * mix(0.26, 1.0, smoothstep(top - 38.0, top - 0.5, vWp.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 1.0), smoothstep(top - 1.1, top - 0.05, vWp.y) * 0.55); }`);   // frost along the lip
  };
  m.customProgramCacheKey = () => 'iceCliffFace';
  return m;
}

// ------------------------------------------------------------ bars 57-64: reality breaks in (models)
// the bath's floor: big cream tiles, a little glossy, pale grout
let BATHT = null, ROADT = null, CLOUDT = null;
function bathTileTex() {
  return BATHT || (BATHT = (() => { const t = canvasTex(512, 512, (g, W) => {
    const r = rng(5701), n = 8, s = W / n;
    g.fillStyle = '#d2c6b2'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = 230 + Math.floor(r() * 12), x = i * s + 2, y = j * s + 2, w = s - 4;
      g.fillStyle = `rgb(${c + 6},${c},${c - 13})`; g.fillRect(x, y, w, w);
      const gr = g.createLinearGradient(x, y, x + w, y + w); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(110,90,70,.07)');
      g.fillStyle = gr; g.fillRect(x, y, w, w);
    }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// the road through the black-and-white wood: worn, cracked, pale stones in it (the film, bar 59.2)
function roadTex() {
  return ROADT || (ROADT = (() => { const t = canvasTex(512, 512, (g, W) => {
    const r = rng(5702); g.fillStyle = '#5a5a5c'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) { const c = 62 + Math.floor(r() * 50), s = 1 + r() * 3; g.fillStyle = `rgba(${c},${c},${c + 2},${0.35 + r() * 0.4})`; g.fillRect(r() * W, r() * W, s, s); }
    g.strokeStyle = 'rgba(22,22,24,.8)'; g.lineWidth = 1.8;
    for (let k = 0; k < 16; k++) { let x = r() * W, y = r() * W, a = r() * 6.28; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 8; s++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 70; i++) { const c = 140 + Math.floor(r() * 80); g.fillStyle = `rgb(${c},${c},${c})`; g.beginPath(); g.ellipse(r() * W, r() * W, 1.5 + r() * 2.5, 1 + r() * 2, r() * 3, 0, 6.28); g.fill(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// bar 65 (the film: her room a glass box in a pale blue sky): pale glass tiles, a cool sheen across each, fine seams
let SKYT = null, STREETT = null;
function skyTileTex() {
  return SKYT || (SKYT = (() => { const t = canvasTex(512, 512, (g, W) => {
    const r = rng(6501), n = 8, s = W / n;
    g.fillStyle = '#b9cde4'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = 236 + Math.floor(r() * 10), x = i * s + 1.5, y = j * s + 1.5, w = s - 3;
      g.fillStyle = `rgb(${c - 10},${c - 3},${c + 6})`; g.fillRect(x, y, w, w);
      const gr = g.createLinearGradient(x, y + w, x + w, y); gr.addColorStop(0, 'rgba(160,190,230,.25)'); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); gr.addColorStop(0.62, 'rgba(255,255,255,.35)'); gr.addColorStop(0.7, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, w, w);
    }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// the street (the film, bar 67: a quiet residential street): grey asphalt, a little worn, patched here and there
function streetTex() {
  return STREETT || (STREETT = (() => { const t = canvasTex(512, 512, (g, W) => {
    const r = rng(6502); g.fillStyle = '#86868a'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 5200; i++) { const c = 100 + Math.floor(r() * 70), s = 1 + r() * 2.2; g.fillStyle = `rgba(${c},${c},${c + 3},${0.3 + r() * 0.4})`; g.fillRect(r() * W, r() * W, s, s); }
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${90 + r() * 30},${90 + r() * 30},${96 + r() * 30},.35)`; g.fillRect(r() * W, r() * W, 30 + r() * 120, 20 + r() * 60); }
    g.strokeStyle = 'rgba(60,60,64,.5)'; g.lineWidth = 1.2;
    for (let k = 0; k < 6; k++) { let x = r() * W, y = r() * W, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// bar 69: tatami, laid like bricks (each mat 1.75 x 0.875 m at the floor's 14 m repeat), a dark cloth border down
// both long sides, the rush weave across
let TATAMIT = null, SAKPT = null, WHITET = null;
function tatamiTex() {
  return TATAMIT || (TATAMIT = (() => { const t = canvasTex(1152, 1152, (g, W) => {
    const r = rng(7201); g.fillStyle = '#6a6448'; g.fillRect(0, 0, W, W);
    const one = (x, y, w, h) => {
      const tone = r(), gr = g.createLinearGradient(x, y, x + w * 0.3, y + h);
      gr.addColorStop(0, tone < 0.5 ? '#d9d29e' : '#d2cc94'); gr.addColorStop(1, tone < 0.5 ? '#cfc890' : '#c9c288'); g.fillStyle = gr; g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.strokeStyle = 'rgba(150,140,90,.22)'; g.lineWidth = 1;
      for (let k = x + 3; k < x + w - 2; k += 3) { g.beginPath(); g.moveTo(k + 0.5, y + 5); g.lineTo(k + 0.5, y + h - 5); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${226 + r() * 26},${220 + r() * 24},${160 + r() * 30},.2)`; g.fillRect(x + r() * w, y + 5 + r() * (h - 10), 1 + r() * 2, 3 + r() * 10); }
      g.fillStyle = 'rgba(70,74,56,.85)'; g.fillRect(x, y, w, 4); g.fillRect(x, y + h - 4, w, 4);           // the borders (heri), thin
    };
    for (let row = 0; row < W / 96; row++) { const off = row % 2 ? 96 : 0; for (let x = -off; x < W; x += 192) one(x, row * 96, 192, 96); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// bar 70.7: the ground under the cherries: soft moss and earth, thick with fallen petals
function sakuraPathTex() {
  return SAKPT || (SAKPT = (() => { const t = canvasTex(512, 512, (g, W) => {
    const r = rng(7202); g.fillStyle = '#8c8a5a'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * W, R = 20 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, R), c = r();
      gr.addColorStop(0, c < 0.4 ? 'rgba(110,140,70,.55)' : c < 0.75 ? 'rgba(150,128,96,.5)' : 'rgba(120,150,84,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 2600; i++) { const c = 60 + r() * 60; g.fillStyle = `rgba(${c + 20},${c + 40},${c},.35)`; g.fillRect(r() * W, r() * W, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * W, a = r() * 3.14, p = r();
      g.fillStyle = p < 0.55 ? '#f6c8d8' : p < 0.85 ? '#fbe2ea' : '#e8a0bc'; g.beginPath(); g.ellipse(x, y, 2.6 + r() * 1.6, 1.6 + r(), a, 0, 6.29); g.fill(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// bar 71.7: white, the faintest grid of pale lilac
function whiteTex() {
  return WHITET || (WHITET = (() => { const t = canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#fbf9fc'; g.fillRect(0, 0, W, W);
    g.fillStyle = 'rgba(206,196,228,.35)'; for (let k = 0; k < W; k += 64) { g.fillRect(k, 0, 1, W); g.fillRect(0, k, W, 1); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
}
// soft heaped cloud, white (tinted by the sprite): the dark clouds under the planet
function cloudTex() {
  return CLOUDT || (CLOUDT = canvasTex(256, 128, (g, W, H) => {
    const r = rng(5703); g.clearRect(0, 0, W, H);
    for (let i = 0; i < 28; i++) { const x = W * (0.12 + r() * 0.76), y = H * (0.42 + r() * 0.3), R = 16 + r() * 36, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.29); g.fill(); }
  }));
}
// folded towels, two or three in a soft stack, each with a woven band (the film: pink towels on the tub's rim)
function makeTowels(r, n = 2 + Math.floor(r() * 2)) {
  const g = new THREE.Group(), cols = [0xf2b4c4, 0xf8d4de, 0xfbf4ec, 0xe8a2b6];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const w = 1.5 - i * 0.1, d = 1.0 - i * 0.06, h = 0.32, c = cols[(i + Math.floor(r() * 4)) % cols.length];
    const t = mesh(pillowGeo(w, h, d, 0.12, 0.35), mat(c, { r: 0.95, map: cottonTex() }), (r() - 0.5) * 0.1, y + h / 2, (r() - 0.5) * 0.1);
    t.rotation.y = (r() - 0.5) * 0.25; g.add(t);
    const band = mesh(rbox(w * 0.96, 0.07, 0.12, 0.03), mat(0xffffff, { r: 0.9 }), 0, h * 0.25, d * 0.3, false); t.add(band);
    y += h * 0.9;
  }
  return { g, w: 1.7, d: 1.25, h: y, kind: 'towels', react() { tween(0.45, k => { g.scale.y = 1 + 0.16 * Math.sin(k * Math.PI) * (1 - k * 0.5); }); } };
}
// a small white rabbit, sitting (the film: the bath toy on the tub's edge)
function makeBunny() {
  const g = new THREE.Group(), fur = mat(0xfbf8f4, { r: 0.85 }), pink = mat(0xf3b4c2, { r: 0.8 }), eye = mat(0x2a1c1e, { r: 0.3 });
  const body = mesh(sphere(16), fur, 0, 0.42, 0); body.scale.set(0.42, 0.42, 0.38); g.add(body);
  const head = mesh(sphere(16), fur, 0, 0.98, 0.06); head.scale.set(0.34, 0.31, 0.31); g.add(head);
  for (const s of [-1, 1]) {
    const ear = mesh(sphere(12), fur, s * 0.13, 1.42, -0.02); ear.scale.set(0.09, 0.3, 0.06); ear.rotation.z = -s * 0.18; g.add(ear);
    const inner = mesh(sphere(10), pink, s * 0.135, 1.42, 0.035, false); inner.scale.set(0.05, 0.22, 0.02); inner.rotation.z = -s * 0.18; g.add(inner);
    const e = mesh(sphere(8), eye, s * 0.12, 1.03, 0.33, false); e.scale.setScalar(0.035); g.add(e);
    const ft = mesh(sphere(10), fur, s * 0.18, 0.08, 0.22); ft.scale.set(0.12, 0.08, 0.18); g.add(ft);
  }
  const nose = mesh(sphere(8), pink, 0, 0.95, 0.36, false); nose.scale.setScalar(0.03); g.add(nose);
  const tail = mesh(sphere(10), fur, 0, 0.32, -0.38); tail.scale.setScalar(0.12); g.add(tail);
  const hop = { y0: null };
  return { g, w: 0.95, d: 0.95, h: 1.6, kind: 'bunny', react() { if (hop.y0 === null) hop.y0 = g.position.y; tween(0.45, k => { g.position.y = hop.y0 + 0.55 * Math.sin(k * Math.PI); }); } };
}
// a wooden bath bucket with a stool beside it (the film: the round wooden thing by the tub)
function makeBucket(r) {
  const g = new THREE.Group(), wood = mat(0xdcbc8e, { r: 0.7 }), seam = mat(0xb8956a, { r: 0.75 }), hoop = mat(0x7d5e40, { r: 0.45, m: 0.3 });
  const bk = new THREE.Group(); g.add(bk);
  bk.add(mesh(cyl(0.62, 0.52, 0.85, 20), wood, 0, 0.43, 0));
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, s = mesh(rbox(0.03, 0.84, 0.04, 0.01), seam, Math.cos(a) * 0.575, 0.43, Math.sin(a) * 0.575, false); s.rotation.y = -a; s.rotation.z = Math.cos(a) * 0.06; s.rotation.x = -Math.sin(a) * 0.06; bk.add(s); }
  for (const [y, R] of [[0.17, 0.545], [0.68, 0.605]]) { const h = mesh(geo('hoop', () => new THREE.TorusGeometry(1, 0.035, 6, 28).rotateX(Math.PI / 2)), hoop, 0, y, 0, false); h.scale.set(R, 1, R); bk.add(h); }
  bk.add(mesh(geo('bucketW', () => new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2)), mat(0xbfe6d4, { r: 0.12 }), 0, 0.72, 0, false));
  const st = new THREE.Group(); st.position.set(1.05, 0, 0.25); st.rotation.y = 0.3; g.add(st);
  st.add(mesh(rbox(0.95, 0.12, 0.62, 0.05), wood, 0, 0.5, 0));
  for (const s of [-1, 1]) st.add(mesh(rbox(0.1, 0.45, 0.56, 0.03), wood, s * 0.38, 0.22, 0));
  return { g, w: 2.3, d: 1.5, h: 0.9, kind: 'bucket', react() { tween(0.5, k => { bk.rotation.z = 0.16 * Math.sin(k * 16) * (1 - k); bk.position.y = 0.12 * Math.sin(k * Math.PI); }); } };
}
// pump bottles and a jar, pale colours
function makeBottles(r) {
  const g = new THREE.Group(), cols = [0x9fd0e8, 0xf4c2d0, 0xfaf3e4, 0xb4dec6], n = 2 + Math.floor(r() * 2), parts = [];
  for (let i = 0; i < n; i++) {
    const h = 0.75 + r() * 0.5, w = 0.38 + r() * 0.16, x = (i - (n - 1) / 2) * 0.5 + (r() - 0.5) * 0.1, z = (r() - 0.5) * 0.35;
    const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b); parts.push(b);
    b.add(mesh(rbox(w, h, w * 0.8, w * 0.3), mat(cols[(i + Math.floor(r() * 4)) % cols.length], { r: 0.3 }), 0, h / 2, 0));
    b.add(mesh(rbox(w * 0.7, 0.04, w * 0.06, 0.01), mat(0xffffff, { r: 0.6 }), 0, h * 0.55, w * 0.41, false));       // a label stripe
    b.add(mesh(cyl(0.07, 0.08, 0.14, 10), mat(0xf6f2ec, { r: 0.4 }), 0, h + 0.07, 0, false));
    if (r() < 0.7) { const nz = mesh(rbox(0.07, 0.06, 0.22, 0.02), mat(0xf6f2ec, { r: 0.4 }), 0, h + 0.17, 0.08, false); b.add(nz); }
  }
  return { g, w: n * 0.5 + 0.3, d: 0.8, h: 1.4, kind: 'bottles', react() { parts.forEach((b, i) => tween(0.4, k => { const t = k * 1.3 - i * 0.12; b.position.y = t > 0 ? 0.3 * Math.sin(Math.min(1, t) * Math.PI) : 0; })); } };
}
// the round tub (the film, bar 57.3): cream, a thick soft rim, mint water with foam, on a cream step; a towel and the
// rabbit on the rim. Her things are big here as in her room: the line goes by it like a toy's.
function makeTub(r) {
  const g = new THREE.Group(), R = 3.4, H = 1.75, cream = mat(0xf2e7d8, { r: 0.32 }), STEP = 0.42, PR = R + 0.85;
  const plat = mesh(geo('tubStep', () => new THREE.CylinderGeometry(1, 1, 1, 48).translate(0, 0.5, 0)), mat(0xe9dfcf, { r: 0.4 }), 0, 0, 0); plat.scale.set(PR, STEP, PR * 0.74); g.add(plat);
  const t = new THREE.Group(); t.position.y = STEP; g.add(t);
  const prof = [[0.01, 0], [R * 0.86, 0], [R * 0.97, 0.18], [R, H * 0.6], [R * 0.99, H - 0.12], [R * 0.95, H], [R * 0.88, H - 0.08], [R * 0.85, H * 0.5], [R * 0.8, 0.28], [0.01, 0.28]];
  const body = mesh(geo('tubL', () => new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 56)), cream); body.scale.set(1, 1, 0.74); t.add(body);
  const wm = new THREE.MeshStandardMaterial({ color: 0x9cd8be, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.9, emissive: 0x2c5e4a, emissiveIntensity: 0.28 });
  const water = mesh(geo('tubW', () => new THREE.CircleGeometry(R * 0.85, 56).rotateX(-Math.PI / 2)), wm, 0, H - 0.34, 0, false); water.scale.set(1, 1, 0.74); t.add(water);
  for (let i = 0; i < 11; i++) { const a = r() * 6.28, d = R * (0.4 + r() * 0.42), f = mesh(sphere(10), mat(0xfbfaf4, { r: 0.6 }), Math.cos(a) * d, H - 0.3, Math.sin(a) * d * 0.74, false); f.scale.set(0.3 + r() * 0.35, 0.1, 0.26 + r() * 0.28); t.add(f); }
  const tw = makeTowels(r, 2); tw.g.position.set(-R * 0.6, H - 0.05, -R * 0.5); tw.g.rotation.y = 0.5; t.add(tw.g);
  const bun = makeBunny(); bun.g.position.set(R * 0.58, H - 0.05, -R * 0.5); bun.g.rotation.y = -0.5; bun.g.scale.setScalar(0.8); t.add(bun.g);
  return { g, w: PR * 2 + 0.2, d: PR * 1.48 + 0.2, h: STEP + H + 1.3, kind: 'tub', react() { tween(0.7, k => { water.position.y = H - 0.34 + 0.07 * Math.sin(k * 16) * (1 - k); }); } };
}
// a glowing box (the film, bars 59-62: white boxes, and a few red, appear out of nothing in the bare trees). At a corner
// one or two stand on the road; the tap lights them up.
function makeWBox(r, red = false) {
  const g = new THREE.Group(), s = 0.85 + r() * 0.35;
  const m = new THREE.MeshStandardMaterial({ color: red ? 0xff3344 : 0xffffff, emissive: red ? 0xff1a2e : 0xffffff, emissiveIntensity: red ? 1.5 : 1.1, roughness: 0.5 });
  const b = mesh(rbox(s, s, s, 0.07), m, 0, s / 2, 0); b.rotation.y = r() * 1.5; g.add(b);
  if (r() < 0.45) { const s2 = s * (0.55 + r() * 0.2), t = mesh(rbox(s2, s2, s2, 0.05), m, (r() - 0.5) * 0.2, s + s2 / 2, (r() - 0.5) * 0.2); t.rotation.set(r() * 0.3, r() * 1.5, r() * 0.3); b.add(t); t.position.y -= s / 2; }
  const e0 = m.emissiveIntensity;
  return { g, w: s + 0.25, d: s + 0.25, h: s * 1.7, kind: 'wbox', react() { tween(0.55, k => { m.emissiveIntensity = e0 * (1 + 1.8 * Math.exp(-k * 5)); b.position.y = s / 2 + 0.35 * Math.sin(k * Math.PI); }); } };
}
// a bare black tree, all in one geometry: a trunk that forks into limbs, limbs into twigs; where the twigs end, the
// places for the boxes (tips)
function bareTree(r, H) { return PL.bareTreeGeo(r, H); }   // (round 16: real tapering limbs that fork into fine twigs, plants.js)
// the red planet (the film, bar 58.1): crimson, banded and swirled, its edge lit; only ever seen from the bath
function planetMat() {
  return new THREE.ShaderMaterial({ fog: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec3 vN, vW; void main() { vN = normalize(normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; varying vec3 vN, vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
      void main() {
        vec3 n = normalize(vN); float lat = n.y, lon = atan(n.z, n.x);
        vec2 q = vec2(lon * 2.2, lat * 5.0); float w = fb(q + vec2(uT * 0.01, 0.0)), w2 = fb(q * 2.3 + 4.0);
        float band = sin(lat * 24.0 + w * 6.0 + sin(lon * 3.0 + w2 * 2.0) * 0.8);
        vec3 c = mix(vec3(0.17, 0.005, 0.03), vec3(0.58, 0.07, 0.15), smoothstep(-0.7, 0.8, band));
        c = mix(c, vec3(0.86, 0.36, 0.44), smoothstep(0.84, 1.0, band) * 0.4 * w2);
        c = mix(c, vec3(0.09, 0.0, 0.02), smoothstep(0.55, 0.85, w2) * 0.45);
        float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.4);
        c += vec3(0.9, 0.25, 0.35) * rim * 0.4;
        gl_FragColor = vec4(c, 1.0); }` });
}
// the bath's windows (round 11, Jerry 2026-12-20: no cut away to the sky for the planet; turn a little and see it
// through a window in the wall). The everyday camera looks down at 40 degrees, so a real ray through the glass only
// ever meets the dead ground below; the panes are painted instead, like a far backdrop: across, the picture follows
// the true bearing of the ray (it slides as you pass, as a far view does), up and down it follows the height on the
// pane, a little moved by the ray's own pitch. Overcast mauve sky, the vast crimson banded planet low over broken
// hills (its bearing uDir: where the window beside the line is from the camera of bar 58), dark cloud under it,
// a few black trunks across it, and a faint sheen on the glass.
function bathViewMat(dir) {
  return new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uGrow: { value: 0.46 }, uDir: { value: new THREE.Vector2(dir.x, dir.z) } },
    vertexShader: `varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uGrow; uniform vec2 uDir; varying vec3 vW; varying vec2 vUv;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
      void main() {
        vec3 d = normalize(vW - cameraPosition);
        vec2 dh = normalize(d.xz); float a = atan(dh.x * uDir.y - dh.y * uDir.x, dot(dh, uDir));   // bearing off the planet's
        float e = (vUv.y - 0.38) * 0.95 + (asin(clamp(d.y, -1.0, 1.0)) + 0.6) * 0.3;               // height in the far view
        // (round 16, Jerry 2026-12-21, after the film's bath: a grey, misty, dead land; burnt black trunks; broken grey
        // mountains in the mist; red cloud at the top right.) Sky: pale grey mist, a little cooler up high
        float pr = length(vec2(a * 1.3, e + 0.12));
        vec3 c = mix(vec3(0.66, 0.67, 0.70), vec3(0.42, 0.44, 0.49), smoothstep(0.0, 0.6, e));
        // a heavy grey storm sky: billows, dark bellies, pale lit tops
        float cl = fb(vec2(a * 2.2 + uT * 0.004, e * 4.0)), cl2 = fb(vec2(a * 5.0 - uT * 0.003, e * 9.0) + 3.0);
        float bil = smoothstep(0.38, 0.72, cl + 0.25 * cl2) * smoothstep(-0.02, 0.2, e);
        c = mix(c, mix(vec3(0.36, 0.37, 0.41), vec3(0.80, 0.80, 0.82), smoothstep(0.45, 0.75, cl2)), bil * 0.75);
        // the red cloud, banked up in the top right only: deep crimson billows with rose lit rims
        float rc = fb(vec2(a * 3.0 - uT * 0.003, e * 4.0) + 2.0) + 0.9 * smoothstep(0.15, 0.85, a) + 0.7 * smoothstep(0.12, 0.5, e) - 1.35;
        vec3 red = mix(vec3(0.42, 0.10, 0.17), vec3(0.84, 0.40, 0.46), smoothstep(0.0, 0.3, rc - 0.08) * fb(vec2(a * 9.0, e * 14.0) + 1.0));
        c = mix(c, red, smoothstep(0.0, 0.1, rc));
        c += vec3(0.30, 0.04, 0.08) * exp(-pr * 2.6) * 0.5;
        // the planet: a vast disc, banded and swirled, lit along its upper edge, its foot sunk in the land
        float R = uGrow;                    // (round 13, Jerry 2026-12-20: too small to notice, no weight: now it fills the window wall, and grows)
        if (pr < R) {
          vec2 q = vec2(a * 1.3, e + 0.12) / R; float z = sqrt(max(0.0, 1.0 - dot(q, q)));
          vec3 n = normalize(vec3(q, z)); mat3 tl = mat3(0.93, 0.35, 0.0, -0.35, 0.93, 0.0, 0.0, 0.0, 1.0); n = tl * n;
          float lat = n.y, lon = atan(n.x, n.z) + uT * 0.004;
          vec2 g = vec2(lon * 2.2, lat * 5.0); float w = fb(g), w2 = fb(g * 2.3 + 4.0);
          float band = sin(lat * 11.0 + w * 4.0 + sin(lon * 2.0 + w2 * 2.0) * 0.8);
          vec3 pc = mix(vec3(0.16, 0.005, 0.03), vec3(0.62, 0.06, 0.12), smoothstep(-0.7, 0.8, band));
          pc = mix(pc, vec3(0.80, 0.30, 0.34), smoothstep(0.84, 1.0, band) * 0.4 * w2);
          pc = mix(pc, vec3(0.10, 0.0, 0.03), smoothstep(0.55, 0.85, w2) * 0.4);
          pc *= 0.55 + 0.55 * clamp(dot(n, normalize(vec3(-0.4, 0.7, 0.6))), 0.0, 1.0);
          pc += vec3(0.95, 0.30, 0.36) * pow(1.0 - z, 3.0) * 0.45;
          c = mix(c, pc, smoothstep(R, R - 0.006, pr));
        }
        // the broken mountains: three ranges of sharp grey crags, the far ones pale in the mist, mist lying between them;
        // a few near ruined spires stand up much higher, dark and jagged (the film: broken grey rock in the mist)
        for (int k = 0; k < 3; k++) {
          float fk = float(k), sc = 2.4 + fk * 1.8, base = 0.0 - fk * 0.08;
          float rid = 1.0 - abs(2.0 * n1(vec2(a * sc + fk * 9.1, fk * 3.7)) - 1.0);
          float sp = pow(rid, 2.0) * (0.24 + fk * 0.05) + 0.035 * fb(vec2(a * sc * 5.0, fk)) + 0.015 * n1(vec2(a * sc * 22.0, fk + 2.0));
          float top = base + sp;
          float m = smoothstep(top + 0.003, top - 0.003, e);
          float face = fb(vec2(a * 26.0 + fk, e * 30.0)), lit = smoothstep(0.0, 0.03, top - e) * step(0.5, fract(a * sc * 3.0 + face * 0.6));
          vec3 mc = mix(vec3(0.58, 0.59, 0.62), vec3(0.24, 0.24, 0.27), fk / 2.0) * (0.75 + 0.4 * face);
          mc = mix(mc, mc * 1.18, lit * 0.6);
          mc = mix(mc, vec3(0.72, 0.73, 0.75), smoothstep(base + 0.05, base - 0.07, e) * 0.7);    // mist at their feet
          c = mix(c, mc, m);
        }
        for (int k = 0; k < 4; k++) {        // the near ruined spires
          float fk = float(k), ax = -0.75 + fk * 0.52 + 0.1 * sin(fk * 5.1), w0 = 0.05 + 0.03 * fract(fk * 0.61);
          float x = (a - ax) / w0, top = 0.05 + 0.2 * fract(fk * 0.37 + 0.2) - 0.25 * abs(x) - 0.06 * fb(vec2(a * 40.0, fk));
          float m = smoothstep(top + 0.004, top - 0.004, e) * step(abs(x), 1.0);
          vec3 mc = vec3(0.22, 0.22, 0.24) * (0.75 + 0.5 * fb(vec2(a * 50.0, e * 35.0))) + vec3(0.12) * step(0.0, x) * 0.6;
          c = mix(c, mc, m * smoothstep(-0.28, -0.12, e) + m * 0.4);
        }
        float hl = -0.25 + 0.03 * fb(vec2(a * 4.0, 7.1));
        float land = smoothstep(hl + 0.004, hl - 0.004, e);
        c = mix(c, mix(vec3(0.26, 0.25, 0.25), vec3(0.55, 0.55, 0.56), smoothstep(hl - 0.3, hl, e)), land);
        // burnt trunks: many black poles standing up out of the mist, broken off at different heights, crooked, with a few
        // stumps of branches; the nearer ones taller and thicker, the far ones grey in the mist
        for (int k = 0; k < 30; k++) {
          float fk = float(k), ax = -1.5 + fk * 0.1 + 0.045 * sin(fk * 7.3), near = fract(fk * 0.618 + 0.13);
          float wk = 0.004 + 0.012 * near, top = -0.1 + 0.25 * fract(fk * 0.37 + 0.4) + 0.55 * near * near;
          float ky = hl + 0.15 + 0.2 * fract(fk * 0.43), x = a - ax + (e - hl) * 0.04 * sin(fk * 3.1) + 0.12 * near * sin(fk * 1.7) * max(0.0, e - ky);
          float wt = wk * (1.0 - 0.45 * smoothstep(hl, top, e));                      // tapering up
          float t = smoothstep(wt, wt * 0.45, abs(x)) * step(e, top) * step(hl - 0.2, e);
          float by = top - 0.05 - 0.08 * fract(fk * 0.71), sd = sign(sin(fk * 2.3));
          float br = smoothstep(wk * 0.5, 0.0, abs(e - by - x * sd * 0.7)) * step(0.0, x * sd) * step(abs(x), 0.02 + 0.03 * near);
          float fog = smoothstep(0.4, 0.0, near) * 0.45;
          c = mix(c, mix(vec3(0.05, 0.045, 0.05), vec3(0.42, 0.42, 0.44), fog), clamp(t + br * 0.9, 0.0, 1.0));
        }
        c = mix(c, vec3(0.78, 0.79, 0.80), smoothstep(hl + 0.06, hl - 0.06, e) * 0.3);           // a bank of mist on the ground
        // the glass: a faint cool sheen, brighter in a long diagonal streak
        float st = smoothstep(0.08, 0.0, abs(fract((vUv.x * 0.6 + vUv.y) * 0.9 + 0.3) - 0.5) - 0.18);
        c = mix(c, vec3(0.86, 0.90, 0.94), 0.03 + 0.05 * st);
        gl_FragColor = vec4(c, 1.0); }` });
}
// a wall of tall windows (the film: floor to ceiling, cream frames): sill, head, mullions, transoms, and glass that
// shows only as a faint sheen by day, or glows with the evening's blue (glow), or a painted far view (view). Its face is local +z.
function makeWindowWall(W, H, { frame = 0xf4efe6, glass = 0xc8d2dc, glow = 0, view = null, cols = Math.max(2, Math.round(W / 2.2)), rows = 3 } = {}) {
  const g = new THREE.Group(), fm = mat(frame, { r: 0.5 });
  g.add(mesh(rbox(W + 0.5, 0.5, 1.0, 0.08), fm, 0, 0.25, 0));
  g.add(mesh(rbox(W + 0.5, 0.45, 0.8, 0.08), fm, 0, H, 0, false));
  for (let i = 0; i <= cols; i++) { const end = i === 0 || i === cols; g.add(mesh(rbox(end ? 0.32 : 0.17, H, end ? 0.6 : 0.36, 0.04), fm, -W / 2 + i * W / cols, H / 2, 0, false)); }
  for (let k = 1; k < rows; k++) g.add(mesh(rbox(W, 0.13, 0.32, 0.03), fm, 0, H * k / rows, 0, false));
  const gm = view ? view : glow ? new THREE.MeshStandardMaterial({ color: glass, emissive: glow, emissiveIntensity: 1.1, roughness: 0.3 })
    : new THREE.MeshStandardMaterial({ color: glass, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  g.add(mesh(new THREE.PlaneGeometry(W - 0.1, H - 0.5), gm, 0, H / 2 + 0.1, -0.05, false));
  return { g, w: W + 0.5, d: 1.0, h: H + 0.3, kind: 'windows', glass: gm };
}
// her tablet, lying on the bed, its screen lit
function makeTablet() {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.5, 0.08, 2.1, 0.05), mat(0xdcdce4, { r: 0.35, m: 0.4 }), 0, 0.04, 0));
  g.add(mesh(rbox(1.32, 0.02, 1.9, 0.03), mat(0x9fb8e0, { e: 0x7fa0e0, ei: 0.9, r: 0.2 }), 0, 0.085, 0, false));
  return g;
}


// ------------------------------------------------------------ bars 65-68 (round 12): the street on her tablet
// a hip roof (the film's street: low tiled roofs, eaves all round): a rectangle at the eaves, a ridge along the long side
function hipRoofGeo(W, D, h) {
  const key = `hip${W.toFixed(1)},${D.toFixed(1)},${h.toFixed(1)}`;
  return geo(key, () => {
    const a = W / 2, b = D / 2, rr = Math.max(0, a - b) * 0.9, pos = [];
    const A = [-a, 0, -b], B = [a, 0, -b], C = [a, 0, b], Dd = [-a, 0, b], R0 = [-rr, h, 0], R1 = [rr, h, 0];
    const tri = (p, q, w) => pos.push(...p, ...q, ...w);
    tri(Dd, C, R1); tri(Dd, R1, R0); tri(B, A, R0); tri(B, R0, R1); tri(C, B, R1); tri(A, Dd, R0);
    tri(A, B, C); tri(A, C, Dd);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  });
}
const UNITB = () => geo('unitBoxB', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
const HOUSEC = [      // walls, lower walls / boards, roof, trim (the film's street: cream and grey render, dark wood, slate and brown tiles)
  [0xe9e1d2, 0x6b5442, 0x4b5462, 0xd9d2c6], [0xd8d6d0, 0xb9b4aa, 0x3e4652, 0xf0ece4], [0xefe6d6, 0x8a6a50, 0x6a4a3c, 0xe0d8ca],
  [0xcfc9bf, 0x5a4a3e, 0x55606c, 0xe4ded2], [0xf2ede4, 0xa49a8a, 0x4a3e3a, 0xd8d0c2], [0xe2d6c4, 0x6e5a48, 0x5c6672, 0xeee6d8]];
// a house of the street: one or two storeys, a hip roof, a skirt of roof over the ground floor, windows, a sliding door,
// a balcony rail upstairs, an air conditioner on the side. Front: local +z.
function makeHouse(r, W, D, two) {
  const g = new THREE.Group(), B = UNITB(), [cw, cl, cr, ct] = HOUSEC[Math.floor(r() * HOUSEC.length)];
  const box = (w, h, d, m, x, y, z, cast = true) => { const o = mesh(B, m, x, y, z, cast); o.scale.set(w, h, d); g.add(o); return o; };
  const wallM = mat(cw, { r: 0.88 }), lowM = mat(cl, { r: 0.8 }), roofM = mat(cr, { r: 0.55, side: THREE.DoubleSide }), trimM = mat(ct, { r: 0.6 });
  const glassM = mat(0x34465a, { r: 0.12, m: 0.4 }), frameM = mat(0xcfccc4, { r: 0.45, m: 0.3 }), H1 = 2.9, H2 = two ? 2.7 : 0;
  box(W + 0.1, 0.35, D + 0.1, mat(0x9c978e, { r: 0.95 }), 0, 0, 0);
  box(W, H1, D, r() < 0.45 ? lowM : wallM, 0, 0.35, 0);
  let top = 0.35 + H1;
  if (two) {
    const sk = mesh(hipRoofGeo(W + 1.0, D + 1.0, 0.55), roofM, 0, top - 0.05, 0); g.add(sk);   // the skirt roof over the ground floor
    box(W - 0.5, H2, D - 0.6, wallM, 0, top, -0.15); top += H2;
  }
  const rf = mesh(hipRoofGeo((two ? W - 0.5 : W) + 1.1, (two ? D - 0.6 : D) + 1.1, 1.35 + r() * 0.5), roofM, 0, top - 0.02, two ? -0.15 : 0); g.add(rf);
  box((two ? W - 0.5 : W) + 1.14, 0.12, (two ? D - 0.6 : D) + 1.14, trimM, 0, top - 0.1, two ? -0.15 : 0, false);   // the fascia under the eaves
  // the ground floor's front: a sliding glass door and a window; upstairs two windows and a balcony
  const zf = D / 2 + 0.02, win = (x, y, w, h, z) => { box(w + 0.16, h + 0.16, 0.06, frameM, x, y - 0.08, z, false); box(w, h, 0.08, glassM, x, y, z + 0.01, false); box(0.05, h, 0.1, frameM, x, y, z + 0.02, false); };
  const dx = (r() - 0.5) * W * 0.3;
  win(dx - W * 0.18, 0.4, Math.min(1.9, W * 0.32), 2.1, zf);
  win(dx + W * 0.24, 1.3, Math.min(1.4, W * 0.22), 1.1, zf);
  box(Math.min(2.3, W * 0.4), 0.08, 0.7, trimM, dx - W * 0.18, 2.62, zf + 0.3, false);   // a little canopy over the door
  if (two) {
    const zu = (D - 0.6) / 2 - 0.15 + 0.02, y2 = 0.35 + H1 + 0.55;
    win(-W * 0.2, y2, 1.25, 1.35, zu); win(W * 0.2, y2, 1.25, 1.35, zu);
    if (r() < 0.65) {               // the balcony: a slab and a rail of thin bars
      const bw = W * 0.62, bz = zu + 0.45;
      box(bw, 0.1, 0.9, trimM, -W * 0.05, y2 - 0.55, bz, false);
      box(bw, 0.05, 0.05, frameM, -W * 0.05, y2 + 0.4, bz + 0.42, false);
      for (let k = 0; k <= 10; k++) box(0.035, 0.95, 0.035, frameM, -W * 0.05 - bw / 2 + bw * k / 10, y2 - 0.55, bz + 0.42, false);
    }
  }
  const sd = r() < 0.5 ? 1 : -1;      // an air conditioner and a drainpipe on one side
  box(0.3, 0.55, 0.8, mat(0xe6e6e2, { r: 0.6 }), sd * (W / 2 + 0.15), 0.6, D * 0.1, false);
  g.add(mesh(cyl(0.05, 0.05, top, 6), mat(0x8e8a84, { r: 0.6 }), sd * (W / 2 + 0.04), top / 2, D / 2 - 0.25, false));
  return { g, w: W + 1.1, d: D + 1.1, h: top + 1.6, kind: 'house' };
}
// a low block wall along the front of a lot (grey render, a cap), a gap for the gate with two posts
function makeBlockWall(r, L, gate) {
  const g = new THREE.Group(), B = UNITB(), m = mat(0xc2bdb2, { r: 0.92 }), cap = mat(0xa9a49a, { r: 0.8 }), H = 1.05 + r() * 0.3;
  const seg = (x0, x1) => { if (x1 - x0 < 0.3) return; const o = mesh(B, m, (x0 + x1) / 2, 0, 0); o.scale.set(x1 - x0, H, 0.2); g.add(o); const c = mesh(B, cap, (x0 + x1) / 2, H, 0, false); c.scale.set(x1 - x0 + 0.04, 0.07, 0.26); g.add(c); };
  if (gate) { const gx = (r() - 0.5) * L * 0.4; seg(-L / 2, gx - 0.9); seg(gx + 0.9, L / 2); for (const px of [gx - 0.95, gx + 0.95]) { const o = mesh(B, cap, px, 0, 0); o.scale.set(0.32, H + 0.25, 0.32); g.add(o); } }
  else seg(-L / 2, L / 2);
  return { g, w: L, d: 0.3, h: H, kind: 'bwall' };
}
// a garden tree or hedge over a wall: rounded clumps of green
function makeGardenTree(r) {          // (round 16) a small garden tree over a wall: real wood, a leafy crown
  const g = new THREE.Group(), H = 3.4 + r() * 1.6, T = PL.broadTreeGeo(Math.floor(r() * 4) + 60, { H: 4.6, spread: 1.7, style: 'tall' }), k = H / 4.6;
  const body = new THREE.Group(); body.scale.setScalar(k); g.add(body);
  body.add(mesh(T.wood, PL.barkMat(), 0, 0, 0));
  const lm = MATS.get('gardenCard') || (MATS.set('gardenCard', setWind(PL.leafMat(PL.leafTex([0x5c8a4c, 0x4e7c46, 0x6a9656, 0x7aa462], 'small', 4)), 0.05, 2, 5)), MATS.get('gardenCard'));
  const lv = mesh(T.leaves, lm, 0, 0, 0); lv.castShadow = true; body.add(lv);
  return { g, w: 2.2, d: 2.2, h: H + 0.4, kind: 'gtree' };
}
// a concrete utility pole: crossarms, insulators, a transformer drum; the wires hang from its arms (wireAt)
function makePole(r) {
  const H = 9.2, bm = blendModel('pole');
  if (bm) { return { g: bm, w: 0.4, d: 0.4, h: H, kind: 'pole', arms: [[-0.85, H - 0.36], [0, H - 0.36], [0.85, H - 0.36], [-0.65, H - 1.11], [0.65, H - 1.11]] }; }
  const g = new THREE.Group(), cm = mat(0xaaa69e, { r: 0.85 }), dk = mat(0x4a4a4c, { r: 0.6 });
  g.add(mesh(cyl(0.1, 0.15, H, 10), cm, 0, H / 2, 0));
  const B = UNITB();
  for (const [y, L] of [[H - 0.5, 1.9], [H - 1.25, 1.5]]) { const a = mesh(B, dk, 0, y, 0, false); a.scale.set(L, 0.1, 0.1); g.add(a);
    for (const x of [-L / 2 + 0.1, 0, L / 2 - 0.1]) g.add(mesh(cyl(0.04, 0.05, 0.16, 6), mat(0xeeeeea, { r: 0.3 }), x, y + 0.13, 0, false)); }
  if (r() < 0.5) g.add(mesh(cyl(0.26, 0.26, 0.85, 12), mat(0x8e9294, { r: 0.5, m: 0.3 }), 0.38, H - 2.6, 0));
  const gd = mesh(cyl(0.165, 0.165, 1.6, 12, true), mat(0xf2d44a, { r: 0.6, side: THREE.DoubleSide }), 0, 1.0, 0, false); g.add(gd);   // the yellow guard sleeve at its foot
  return { g, w: 0.4, d: 0.4, h: H, kind: 'pole', arms: [[-0.85, H - 0.36], [0, H - 0.36], [0.85, H - 0.36], [-0.65, H - 1.11], [0.65, H - 1.11]] };
}
// a vending machine (the film's street corners): white, a lit front of little cans in rows, a red band
function makeVending(r) {
  const g = new THREE.Group(), B = UNITB(), col = [0xe8423c, 0x2e6fd0, 0xf2f2ee][Math.floor(r() * 3)];
  const body = mesh(B, mat(0xf4f4f0, { r: 0.45 }), 0, 0, 0); body.scale.set(1.05, 1.85, 0.8); g.add(body);
  const band = mesh(B, mat(col, { r: 0.5 }), 0, 1.55, 0.02, false); band.scale.set(1.06, 0.26, 0.8); g.add(band);
  const panel = mesh(B, mat(0xeaf2ff, { r: 0.3, e: 0xdfeaff, ei: 0.85 }), 0, 0.95, 0.4, false); panel.scale.set(0.86, 0.55, 0.02); g.add(panel);
  const cm = [0xd84a3a, 0x3a8ad8, 0xf0c040, 0x4ab07a, 0xf4f0ea].map(c => mat(c, { r: 0.4, e: c, ei: 0.25 }));
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) g.add(mesh(cyl(0.045, 0.045, 0.14, 8), cm[(row * 6 + k) % 5], -0.33 + k * 0.132, 1.05 + row * 0.16 - 0.16, 0.43, false));
  const slot = mesh(B, mat(0x2a2a2c, { r: 0.5 }), 0, 0.25, 0.4, false); slot.scale.set(0.6, 0.18, 0.03); g.add(slot);
  const halo = glow(0xdfeaff, 2.4, 0.35); halo.position.set(0, 1.0, 0.7); g.add(halo);
  return { g, w: 1.1, d: 0.85, h: 1.9, kind: 'vending' };
}
// a long concrete planter with clipped shrubs and a few flowers (a corner of the street; nothing happens to it)
function makePlanter(r) {
  const g = new THREE.Group(), B = UNITB();
  const b = mesh(B, mat(0xbab4a8, { r: 0.92 }), 0, 0, 0); b.scale.set(1.4, 0.5, 0.55); g.add(b);
  const soil = mesh(B, mat(0x4a3a2e, { r: 1 }), 0, 0.5, 0, false); soil.scale.set(1.3, 0.02, 0.45); g.add(soil);
  const lm = mat(0x5e8c4a, { r: 0.85 });
  for (let k = 0; k < 3; k++) { const o = mesh(sphere(10), lm, -0.45 + k * 0.45, 0.68, 0); o.scale.set(0.32, 0.26, 0.26); g.add(o); }
  const fm = [mat(0xf2a6c0, { r: 0.6 }), mat(0xfff2f6, { r: 0.6 }), mat(0xf6d660, { r: 0.6 })];
  for (let k = 0; k < 6; k++) g.add(sc(mesh(sphere(6), fm[k % 3], -0.6 + r() * 1.2, 0.82 + r() * 0.12, (r() - 0.5) * 0.3, false), 0.07));
  return { g, w: 1.45, d: 0.6, h: 0.95, kind: 'planter' };
}
// a traffic cone, red with white bands, on a black square foot
function makeCone(r) {
  const g = new THREE.Group(), red = mat(0xe0442e, { r: 0.55 }), wht = mat(0xf6f4ee, { r: 0.5 });
  const foot = mesh(UNITB(), mat(0x2a2a2c, { r: 0.8 }), 0, 0, 0); foot.scale.set(0.52, 0.06, 0.52); g.add(foot);
  g.add(mesh(cyl(0.035, 0.22, 0.72, 16), red, 0, 0.42, 0));
  for (const y of [0.36, 0.56]) g.add(mesh(cyl(0.2 - (y - 0.06) * 0.26, 0.205 - (y - 0.1) * 0.26, 0.09, 16), wht, 0, y, 0, false));
  return { g, w: 0.56, d: 0.56, h: 0.8, kind: 'cone' };
}
// ------------------------------------------------------------ bars 69-72 (round 13): her memories
// (the same scale as the street of bars 65-68, which Jerry liked: real, quiet, everyday things a person could name)
const WOODJ = 0x8a5a34, WOODJD = 0x4e3220, WOODJL = 0xb88a5c;
let SHOJIT = null, PETALG = null;
// paper panes in a wooden lattice (kumiko), lit from behind: three columns, six rows, a heavier frame
function shojiTex() {
  return SHOJIT || (SHOJIT = canvasTex(256, 512, (g, W, H) => {
    g.fillStyle = '#fff7e8'; g.fillRect(0, 0, W, H);
    const r = rng(7301);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${226 + r() * 20},${206 + r() * 24},${170 + r() * 30},.18)`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 4 + r() * 14); }   // the paper's fibres
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(1, 'rgba(230,196,150,.32)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#7a5434';
    for (let k = 1; k < 3; k++) g.fillRect(Math.round(k * W / 3) - 3, 0, 6, H);
    for (let k = 1; k < 6; k++) g.fillRect(0, Math.round(k * H / 6) - 3, W, 6);
    g.fillStyle = '#563822'; g.fillRect(0, 0, 12, H); g.fillRect(W - 12, 0, 12, H); g.fillRect(0, 0, W, 12); g.fillRect(0, H - 22, W, 22);
  }));
}
// a wall of sliding paper screens with posts, a head rail and plaster above (one side of the room), length L, along x;
// front (+z) faces the room. `open`: one bay's screens stand slid aside onto the bright garden beyond
function makeShojiWall(r, L, open = -1) {
  const g = new THREE.Group(), B = UNITB(), postM = mat(WOODJD, { r: 0.6 }), railM = mat(WOODJ, { r: 0.55 }), plaster = mat(0xeadcc0, { r: 0.95 });
  const paper = mat(0xffffff, { r: 0.9, map: shojiTex(), e: 0xffe4b8, ei: 0.55, side: THREE.DoubleSide });
  const H = 2.85, HP = 1.95, box = (w, h, d, m, x, y, z, cast = true) => { const o = mesh(B, m, x, y, z, cast); o.scale.set(w, h, d); g.add(o); return o; };
  const n = Math.max(1, Math.round(L / 1.82)), bay = L / n;
  box(L + 0.2, 0.06, 0.24, railM, 0, 0, 0, false);                     // the sill the screens run in
  box(L + 0.2, 0.1, 0.22, railM, 0, HP, 0);                             // the head rail
  box(L + 0.2, H - HP - 0.1, 0.12, plaster, 0, HP + 0.1, -0.02);        // plaster above
  box(L + 0.24, 0.08, 0.26, railM, 0, H - 0.05, 0);                     // and the beam under the ceiling
  for (let k = 0; k <= n; k++) box(0.13, H, 0.13, postM, -L / 2 + k * bay, 0, 0);
  for (let k = 0; k < n; k++) {
    const x0 = -L / 2 + k * bay, pw = bay / 2 - 0.02;
    const pane = (x, z) => { const o = mesh(geo('shojiP' + pw.toFixed(2), () => new THREE.PlaneGeometry(pw, HP - 0.07).translate(0, (HP - 0.07) / 2, 0)), paper, x, 0.06, z, false); g.add(o); return o; };
    if (k === open) {                       // slid aside: both panes stacked at one end, the garden's light in the gap
      pane(x0 + pw / 2 + 0.04, 0.03); pane(x0 + pw / 2 + 0.08, -0.03);
      const gl = mesh(geo('shojiGap' + bay.toFixed(2), () => new THREE.PlaneGeometry(bay - pw - 0.1, HP - 0.1).translate(0, (HP - 0.1) / 2, 0)), mat(0xfff8e6, { e: 0xfff2d2, ei: 1.4, r: 1 }), x0 + pw + (bay - pw) / 2, 0.06, -0.25, false); g.add(gl);
    } else { pane(x0 + pw / 2 + 0.02, 0.03); pane(x0 + bay - pw / 2 - 0.02, -0.03); }
  }
  return { g, w: L + 0.3, d: 0.3, h: H, kind: 'shoji' };
}
// a floor cushion (zabuton), one or a small stack: soft square, a tuft in the middle, tassels at the corners
function makeZabuton(r) {
  const g = new THREE.Group(), C = [0x9a3a46, 0x3a5684, 0xc99a4a, 0x6e7e50, 0xb6586c], n = r() < 0.65 ? 1 : 2 + Math.floor(r() * 2), tm = mat(0xf2e4c4, { r: 0.8 });
  let y = 0;
  for (let i = 0; i < n; i++) {
    const cu = mesh(pillowGeo(1.0, 0.18, 1.0, 0.3, 0.3), mat(C[Math.floor(r() * C.length)], { r: 0.92, map: cottonTex() }), (r() - 0.5) * 0.14, y + 0.09, (r() - 0.5) * 0.14);
    cu.rotation.y = (r() - 0.5) * 0.5; g.add(cu);
    const t = mesh(sphere(8), tm, 0, 0.085, 0, false); t.scale.set(0.05, 0.025, 0.05); cu.add(t);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = mesh(cyl(0.018, 0.032, 0.09, 6), tm, sx * 0.47, 0, sz * 0.47, false); q.rotation.set(sz * 0.8, 0, -sx * 0.8); cu.add(q); }
    y += 0.165;
  }
  return { g, w: 1.15, d: 1.15, h: y + 0.08, kind: 'zabuton' };
}
// a round low table (chabudai) with a teapot, two cups and a bowl of mandarins
function makeChabudai(r) {
  const g = new THREE.Group(), top = mat(WOODJ, { r: 0.35 }), edge = mat(WOODJD, { r: 0.45 }), H = 0.36;
  g.add(mesh(cyl(0.78, 0.78, 0.05, 40), top, 0, H - 0.025, 0));
  g.add(mesh(cyl(0.795, 0.795, 0.03, 40), edge, 0, H - 0.055, 0, false));
  g.add(mesh(cyl(0.6, 0.6, 0.07, 32, true), edge, 0, H - 0.1, 0, false));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; g.add(mesh(rbox(0.07, H - 0.06, 0.07, 0.02), edge, Math.cos(a) * 0.52, (H - 0.06) / 2, Math.sin(a) * 0.52)); }
  // the teapot: a squat glazed body, lid and knob, a spout and a cane handle over the top
  const glaze = mat([0x4a6a5a, 0x7a4a3a, 0x3a4a6a][Math.floor(r() * 3)], { r: 0.25 }), tp = new THREE.Group(); tp.position.set(-0.22, H, 0.12); g.add(tp);
  const body = mesh(sphere(16), glaze, 0, 0.1, 0); body.scale.set(0.15, 0.11, 0.15); tp.add(body);
  tp.add(mesh(cyl(0.08, 0.09, 0.025, 16), glaze, 0, 0.2, 0, false)); tp.add(sc(mesh(sphere(8), glaze, 0, 0.225, 0, false), 0.025));
  const sp = mesh(cyl(0.014, 0.03, 0.14, 8), glaze, 0.17, 0.13, 0, false); sp.rotation.z = -0.9; tp.add(sp);
  const hd = mesh(new THREE.TorusGeometry(0.11, 0.008, 6, 16, Math.PI), mat(0x6a4a2a, { r: 0.6 }), 0, 0.2, 0, false); tp.add(hd);
  const cupM = mat(0xf2eee4, { r: 0.3 }), tea = mat(0x9aa84a, { r: 0.2 });
  for (const [x, z] of [[0.18, 0.3], [0.32, -0.12]]) { g.add(mesh(cyl(0.05, 0.04, 0.08, 14), cupM, x, H + 0.04, z, false)); g.add(mesh(cyl(0.045, 0.045, 0.005, 14), tea, x, H + 0.075, z, false)); }
  const bowl = mesh(sphere(14), mat(0xe8e2d4, { r: 0.4 }), 0.05, H + 0.02, -0.32, false); bowl.scale.set(0.17, 0.07, 0.17); g.add(bowl);
  const mand = mat(0xf2902a, { r: 0.55 }), leaf = mat(0x3e7a3a, { r: 0.6 });
  for (const [x, z] of [[0, -0.3], [0.1, -0.36], [0.06, -0.24]]) { const m = mesh(sphere(10), mand, x, H + 0.09, z, false); m.scale.set(0.055, 0.048, 0.055); g.add(m); g.add(sc(mesh(sphere(5), leaf, x + 0.01, H + 0.14, z, false), 0.014)); }
  return { g, w: 1.7, d: 1.7, h: H + 0.3, kind: 'chabudai' };
}
// a standing paper lamp (andon): four slim posts on little feet, paper sides with a lattice, lit amber inside. Still.
function makeAndon(r) {
  const g = new THREE.Group(), wd = mat(WOODJD, { r: 0.5 }), H = 1.05, S = 0.42;
  const paper = mat(0xffffff, { r: 0.9, map: shojiTex(), e: 0xffc27a, ei: 1.15, side: THREE.DoubleSide });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.add(mesh(rbox(0.05, H, 0.05, 0.015), wd, x * S / 2, H / 2, z * S / 2)); g.add(mesh(rbox(0.09, 0.05, 0.09, 0.02), wd, x * S / 2, 0.025, z * S / 2, false)); }
  for (const y of [0.32, H - 0.03]) { g.add(mesh(rbox(S + 0.04, 0.035, 0.035, 0.01), wd, 0, y, S / 2, false)); g.add(mesh(rbox(S + 0.04, 0.035, 0.035, 0.01), wd, 0, y, -S / 2, false)); g.add(mesh(rbox(0.035, 0.035, S + 0.04, 0.01), wd, S / 2, y, 0, false)); g.add(mesh(rbox(0.035, 0.035, S + 0.04, 0.01), wd, -S / 2, y, 0, false)); }
  const pg = geo('andonP', () => new THREE.PlaneGeometry(S - 0.02, H - 0.36).translate(0, (H - 0.36) / 2, 0));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, o = mesh(pg, paper, Math.sin(a) * S / 2, 0.33, Math.cos(a) * S / 2, false); o.rotation.y = a; g.add(o); }
  const h = glow(0xffb45a, 2.2, 0.55); h.position.set(0, 0.68, 0); g.add(h);
  return { g, w: 0.6, d: 0.6, h: H, kind: 'andon' };
}
// bamboo in a glazed pot (the film, bar 70: by the window): culms with nodes, sprays of narrow leaves
function makePotBamboo(r) {
  const g = new THREE.Group(), pot = mat([0x2e3a48, 0x6a3a2a, 0xd8d2c4][Math.floor(r() * 3)], { r: 0.3 });
  g.add(mesh(cyl(0.3, 0.22, 0.5, 20), pot, 0, 0.25, 0)); g.add(mesh(cyl(0.33, 0.33, 0.06, 20), pot, 0, 0.5, 0, false));
  g.add(mesh(cyl(0.29, 0.29, 0.02, 16), mat(0x3a2a20, { r: 1 }), 0, 0.5, 0, false));
  const culm = mat(0x7aa04a, { r: 0.5 }), node = mat(0x5a7a36, { r: 0.6 }), lm = setWind(mat(0x5e9a46, { r: 0.7, side: THREE.DoubleSide, unique: true }), 0.04, 1);
  const leafG = geo('bLeaf', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.03, 0.12, 0, 0.3); s.quadraticCurveTo(-0.03, 0.12, 0, 0); return new THREE.ShapeGeometry(s, 4); });
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = 0.05 + r() * 0.14, Hc = 1.2 + r() * 1.1, lean = (r() - 0.5) * 0.12, c = new THREE.Group(); c.position.set(Math.cos(a) * d, 0.5, Math.sin(a) * d); c.rotation.set(lean, 0, (r() - 0.5) * 0.12); g.add(c);
    c.add(mesh(cyl(0.022, 0.028, Hc, 7), culm, 0, Hc / 2, 0, false));
    for (let y = 0.25; y < Hc; y += 0.22 + r() * 0.08) c.add(mesh(cyl(0.031, 0.031, 0.025, 7), node, 0, y, 0, false));
    for (let k = 0; k < 7; k++) {          // a spray near the top: leaves hanging out and down
      const y = Hc * (0.55 + r() * 0.45), b = r() * 6.28, L = mesh(leafG, lm, 0, y, 0, false);
      L.rotation.set(-Math.PI / 2 + 0.7 + r() * 0.6, b, 0, 'YXZ'); L.scale.setScalar(0.9 + r() * 0.6); c.add(L);
    }
  }
  return { g, w: 0.75, d: 0.75, h: 2.6, kind: 'potbamboo' };
}
// a chest of drawers (tansu): dark wood, two small drawers over three wide, black iron pulls and corner plates
function makeTansu(r) {
  const g = new THREE.Group(), wd = mat(WOODJ, { r: 0.4 }), dk = mat(WOODJD, { r: 0.5 }), iron = mat(0x2a2624, { r: 0.4, m: 0.6 }), W = 1.3, H = 1.15, D = 0.5;
  g.add(mesh(rbox(W, H, D, 0.03), dk, 0, H / 2, 0));
  const fr = (x, y, w, h) => { g.add(mesh(rbox(w - 0.03, h - 0.03, 0.04, 0.012), wd, x, y, D / 2, false)); g.add(mesh(rbox(0.16, 0.02, 0.03, 0.008), iron, x, y, D / 2 + 0.035, false)); };
  fr(-W / 4, H - 0.15, W / 2, 0.26); fr(W / 4, H - 0.15, W / 2, 0.26);
  for (let k = 0; k < 3; k++) fr(0, 0.18 + k * 0.29, W, 0.29);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) g.add(mesh(rbox(0.08, 0.08, 0.02, 0.005), iron, x * (W / 2 - 0.04), y ? H - 0.04 : 0.04, D / 2 + 0.01, false));
  return { g, w: W + 0.1, d: D + 0.1, h: H, kind: 'tansu' };
}
// a low cabinet with a television on it (the film, bar 69: a flat black screen in the golden room), a round blue toy by it
function makeTV(r) {
  const g = new THREE.Group(), wd = mat(WOODJL, { r: 0.45 }), dk = mat(WOODJD, { r: 0.5 });
  g.add(mesh(rbox(1.8, 0.45, 0.5, 0.03), wd, 0, 0.225, 0));
  for (const x of [-0.45, 0.45]) g.add(mesh(rbox(0.85, 0.34, 0.03, 0.01), dk, x, 0.225, 0.25, false));
  g.add(mesh(rbox(0.3, 0.03, 0.18, 0.01), mat(0x2a2a2c, { r: 0.4 }), 0, 0.465, 0, false));
  g.add(mesh(rbox(0.06, 0.12, 0.06, 0.01), mat(0x2a2a2c, { r: 0.4 }), 0, 0.53, 0, false));
  g.add(mesh(rbox(1.4, 0.82, 0.06, 0.02), mat(0x1c1c1e, { r: 0.3 }), 0, 1.0, 0, true));
  g.add(mesh(rbox(1.32, 0.74, 0.01, 0.005), mat(0x101418, { r: 0.08, m: 0.3 }), 0, 1.0, 0.033, false));
  const toy = makeBlueToy(r); toy.g.position.set(0.68, 0.45, 0.05); toy.g.rotation.y = -0.4; g.add(toy.g);
  return { g, w: 1.9, d: 0.6, h: 1.45, kind: 'tv' };
}
// a round blue toy (a roly-poly: wide bottom, little round ears, a pale face, two dot eyes)
function makeBlueToy() {
  const g = new THREE.Group(), blue = mat(0x4a7ad8, { r: 0.35 }), pale = mat(0xf4efe4, { r: 0.5 }), ink = mat(0x1e1e24, { r: 0.4 });
  const b = mesh(sphere(18), blue, 0, 0.17, 0); b.scale.set(0.18, 0.17, 0.18); g.add(b);
  const h = mesh(sphere(16), blue, 0, 0.38, 0); h.scale.setScalar(0.12); g.add(h);
  const f = mesh(sphere(12), pale, 0, 0.375, 0.065); f.scale.set(0.08, 0.07, 0.06); g.add(f);
  for (const s of [-1, 1]) { g.add(sc(mesh(sphere(8), blue, s * 0.08, 0.48, 0, false), 0.04)); g.add(sc(mesh(sphere(6), ink, s * 0.03, 0.39, 0.12, false), 0.012)); }
  const belly = mesh(sphere(12), pale, 0, 0.15, 0.1); belly.scale.set(0.11, 0.1, 0.09); g.add(belly);
  return { g, w: 0.4, d: 0.4, h: 0.55, kind: 'bluetoy' };
}
// a stone lantern (toro) by the path: base, post, platform, the light box with its window, a wide roof and a bud on top
function makeToro(r) {          // (round 16) a stone lantern, its parts turned six-sided from their real profiles: base, shaft, fire box, a roof whose corners turn up, a jewel on top
  const g = new THREE.Group(), st = mat([0xa8a396, 0x9c978a, 0xb2ad9f][Math.floor(r() * 3)], { r: 0.95 }), moss = mat(0x6a8a3e, { r: 1 });
  g.add(mesh(lathe('toroBase', [[0.001, 0], [0.42, 0], [0.42, 0.1], [0.36, 0.16], [0.3, 0.2], [0.26, 0.24], [0.14, 0.27], [0.001, 0.27]], 6), st, 0, 0, 0));
  g.add(mesh(lathe('toroShaft', [[0.001, 0.27], [0.13, 0.27], [0.11, 0.34], [0.105, 0.8], [0.12, 0.86], [0.001, 0.86]], 12), st, 0, 0, 0));
  g.add(mesh(lathe('toroTray', [[0.001, 0.86], [0.18, 0.86], [0.3, 0.92], [0.33, 0.98], [0.33, 1.01], [0.001, 1.01]], 6), st, 0, 0, 0));
  g.add(mesh(lathe('toroBox', [[0.001, 1.01], [0.23, 1.01], [0.23, 1.32], [0.001, 1.32]], 6), st, 0, 0, 0));
  const win = mat(0xffd29a, { e: 0xffb45a, ei: 1.0, r: 0.8 });
  for (let k = 0; k < 2; k++) { const w = mesh(rbox(0.15, 0.2, 0.02, 0.01), win, 0, 1.17, 0, false); w.position.set(Math.sin(k * Math.PI) * 0.2, 1.17, Math.cos(k * Math.PI) * 0.2); w.rotation.y = k * Math.PI; g.add(w); }
  const roof = geo('toroRoof', () => { const gg = new THREE.LatheGeometry([[0.001, 1.32], [0.52, 1.32], [0.54, 1.37], [0.3, 1.45], [0.14, 1.53], [0.08, 1.58], [0.001, 1.58]].map(([x, y]) => new THREE.Vector2(x, y)), 6), p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d > 0.45) { const a = Math.atan2(z, x), corner = Math.pow(Math.abs(Math.cos(3 * a)), 6); p.setY(i, p.getY(i) + corner * 0.08); } }
    gg.computeVertexNormals(); return gg; });
  g.add(mesh(roof, st, 0, 0, 0));
  g.add(mesh(lathe('toroJewel', [[0.001, 1.58], [0.07, 1.59], [0.09, 1.65], [0.06, 1.71], [0.02, 1.76], [0.001, 1.78]], 12), st, 0, 0, 0, false));
  for (let k = 0; k < 3; k++) { const m = mesh(sphere(8), moss, (r() - 0.5) * 0.5, 1.4 + r() * 0.04, (r() - 0.5) * 0.5, false); m.scale.set(0.12, 0.03, 0.1); g.add(m); }
  const h = glow(0xffb860, 1.1, 0.4); h.position.set(0, 1.17, 0); g.add(h);
  return { g, w: 0.9, d: 0.9, h: 1.8, kind: 'toro' };
}
// a cherry tree (the film, bars 70.7-71.6: an old cherry over the path): a leaning dark trunk that forks, and a wide,
// low, layered crown of blossom in several pinks
const SAKURAC = [0xf7c9da, 0xf2b3c9, 0xfbdde8, 0xeea0bd, 0xf9d2e2];
const blossomGeo = (k) => geo('blossomS' + k, () => {      // a lump of blossom: few faces, but shaded smooth (its normals point out from its middle)
  const g = jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.1, 880 + k), p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z; }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; });
function makeCherry(r, s = 1) {          // (round 16) an old cherry: a leaning trunk that forks, crooked limbs, clouds of blossom clusters drawn flower by flower
  const g = new THREE.Group(), T = PL.broadTreeGeo(Math.floor(r() * 5) + 40, { H: 5.6, spread: 3.3, style: 'weep', lean: 0.3 });
  const w = mesh(T.wood, PL.barkMat(0x4e3a34), 0, 0, 0); w.castShadow = true; g.add(w);
  const lm = MATS.get('cherryCard') || (MATS.set('cherryCard', setWind(PL.leafMat(PL.leafTex([0xf7c9da, 0xf0b0c8, 0xfbe0ea, 0xffeef4, 0xf4a6c0], 'blossom', 1)), 0.05, 2, 6)), MATS.get('cherryCard'));
  const lv = mesh(T.leaves, lm, 0, 0, 0); lv.castShadow = true; g.add(lv);
  g.scale.setScalar(s); g.rotation.y = r() * 6.28;
  return { g, w: 1, d: 1, h: (T.top + 0.6) * s, crown: (T.spread + 1) * s, kind: 'cherry' };
}
// a little stack of coloured pixels (the white space, bar 72): two to four pastel cubes, slightly askew
const PIXC = [0xff8a9e, 0xffb46a, 0xffe07a, 0x9ee07a, 0x7ac8ff, 0xc89aff, 0xff9ad8];
function makePixStack(r) {
  const g = new THREE.Group(), n = 2 + Math.floor(r() * 3); let y = 0;
  for (let i = 0; i < n; i++) { const s = 0.62 - i * 0.1, c = PIXC[Math.floor(r() * PIXC.length)];
    const o = mesh(rbox(s, s, s, 0.04), mat(c, { r: 0.4, e: c, ei: 0.25 }), (r() - 0.5) * 0.12, y + s / 2, (r() - 0.5) * 0.12); o.rotation.y = (r() - 0.5) * 0.5; g.add(o); y += s; }
  return { g, w: 0.8, d: 0.8, h: y, kind: 'pixstack' };
}
// a petal: a little cupped oval with a notch (one geometry for all the falling and swirling petals)
function petalGeo() {
  return PETALG || (PETALG = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.42, -0.3, 0.42, 0.32, 0.12, 0.5); s.lineTo(0, 0.38); s.lineTo(-0.12, 0.5); s.bezierCurveTo(-0.42, 0.32, -0.42, -0.3, 0, -0.5);
    const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.18 * p.getX(i) * p.getX(i) * 4); g.computeVertexNormals(); return g; })());
}
// ---- round 14: floors of bars 73-122 (each one tile of 14 m)
let PARKT = null, LABT = null, SHRINET = null, HANGART = null, GRATET = null, VOIDT = null;
const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function parkTex() {          // fresh lawn, mown in faint stripes, clover and daisies; a soft path of pale sand wandering across
  return PARKT || (PARKT = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7301); g.fillStyle = '#6fae48'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,200,.05)' : 'rgba(0,40,0,.05)'; g.fillRect(i * W / 8, 0, W / 8, W); }
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, R = 10 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, R); const c = r() < 0.5 ? '120,180,70' : '80,140,50';
      gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * W, h = 2 + r() * 5, c = 90 + r() * 90; g.strokeStyle = `rgba(${c * 0.6 | 0},${c | 0},${c * 0.35 | 0},.55)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y - h); g.stroke(); }
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * W; g.fillStyle = r() < 0.7 ? 'rgba(255,255,255,.9)' : 'rgba(255,230,120,.9)'; g.beginPath(); g.arc(x, y, 1.3 + r() * 1.2, 0, 6.29); g.fill(); }
  })));
}
function labTex() {           // dark blue tiles, thin lines of light between them, a few brighter
  return LABT || (LABT = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7302); g.fillStyle = '#0d1a2c'; g.fillRect(0, 0, W, W); const N = 8, s = W / N;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = 18 + r() * 10; g.fillStyle = `rgb(${v * 0.6 | 0},${v | 0},${v * 1.7 | 0})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
    g.strokeStyle = 'rgba(90,200,255,.55)'; g.lineWidth = 2; for (let k = 0; k <= N; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, W); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(W, k * s); g.stroke(); }
    for (let i = 0; i < 14; i++) { const a = Math.floor(r() * N), b = Math.floor(r() * N); g.fillStyle = 'rgba(110,220,255,.16)'; g.fillRect(a * s + 2, b * s + 2, s - 4, s - 4); }
  })));
}
function shrineTex() {        // raked pale gravel, moss creeping in, a few worn stepping stones, fallen cherry petals
  return SHRINET || (SHRINET = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7303); g.fillStyle = '#d4ccbe'; g.fillRect(0, 0, W, W);
    for (let y = 0; y < W; y += 6) { g.strokeStyle = `rgba(150,140,124,${0.18 + r() * 0.1})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + y * 0.05) * 1.5); g.stroke(); }
    for (let i = 0; i < 20000; i++) { const v = 150 + r() * 90; g.fillStyle = `rgba(${v | 0},${v * 0.97 | 0},${v * 0.92 | 0},.7)`; g.fillRect(r() * W, r() * W, 1.6, 1.6); }
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * W, R = 30 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(96,124,64,.55)'); gr.addColorStop(0.6, 'rgba(110,134,72,.3)'); gr.addColorStop(1, 'rgba(110,134,72,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * W, rx = 18 + r() * 16, ry = 14 + r() * 10, v = 150 + r() * 26;
      g.fillStyle = 'rgba(60,56,48,.22)'; g.beginPath(); g.ellipse(x + 2, y + 3, rx, ry, r() * 3, 0, 6.29); g.fill();
      g.fillStyle = `rgb(${v | 0},${v * 0.97 | 0},${v * 0.92 | 0})`; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 6.29); g.fill(); }
    for (let i = 0; i < 700; i++) { g.fillStyle = ['#f7c9da', '#f2b3c9', '#fbdde8'][i % 3]; g.beginPath(); g.ellipse(r() * W, r() * W, 2.2, 1.4, r() * 3, 0, 6.29); g.fill(); }
  })));
}
function hangarTex() {        // poured concrete, stains, joints every few metres, worn yellow lines
  return HANGART || (HANGART = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7304); g.fillStyle = '#5a5a5c'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 20 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${r() < 0.5 ? '30,30,32' : '110,108,100'},.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 9000; i++) { const v = 60 + r() * 60; g.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},.4)`; g.fillRect(r() * W, r() * W, 1, 1); }
    g.fillStyle = 'rgba(20,20,22,.6)'; for (let k = 0; k < W; k += 128) { g.fillRect(k, 0, 2, W); g.fillRect(0, k, W, 2); }
    g.fillStyle = 'rgba(230,180,40,.75)'; g.fillRect(60, 0, 10, W); g.fillRect(0, 300, W, 10);
    for (let y = 0; y < W; y += 40) { g.fillStyle = 'rgba(30,30,30,.3)'; g.fillRect(60, y, 10, 14); }
  })));
}
function gratingTex() {       // steel deck plates and grating, rivets, a ring of light lines
  return GRATET || (GRATET = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7305); g.fillStyle = '#2c3438'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 44 + r() * 14; g.fillStyle = `rgb(${v | 0},${v * 1.1 | 0},${v * 1.18 | 0})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 10; k++) g.fillRect(i * 128 + 12, j * 128 + 12 + k * 11, 104, 4);
      g.fillStyle = 'rgba(200,220,230,.4)'; for (const [a, b] of [[8, 8], [118, 8], [8, 118], [118, 118]]) { g.beginPath(); g.arc(i * 128 + a, j * 128 + b, 2.5, 0, 6.29); g.fill(); } }
  })));
}
function starPathTex() {     // the stars: a path of dark glass, star dust in it, soft seams of light
  return STARPT || (STARPT = rep(canvasTex(512, 512, (g, W) => {
    const r = rng(7311); g.fillStyle = '#120c2c'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 30 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${r() < 0.5 ? '150,80,170' : '80,70,190'},.22)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = `rgba(${200 + v * 55 | 0},${210 + v * 45 | 0},255,${0.3 + v * 0.6})`; const z = v > 0.95 ? 2.4 : 1.2; g.fillRect(r() * W, r() * W, z, z); }
    g.strokeStyle = 'rgba(230,170,255,.2)'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128, W); g.stroke(); g.beginPath(); g.moveTo(0, k * 128); g.lineTo(W, k * 128); g.stroke(); }
  })));
}
let STARPT = null;
function voidTex() {          // dark glass with a faint grid of light, brighter at the crossings (the inside of her tablet's world)
  return VOIDT || (VOIDT = rep(canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#1e1438'; g.fillRect(0, 0, W, W); const s = W / 8;
    g.strokeStyle = 'rgba(255,176,226,.5)'; g.lineWidth = 1.5; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, W); g.stroke(); g.beginPath(); g.moveTo(0, k * s); g.lineTo(W, k * s); g.stroke(); }
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const gr = g.createRadialGradient(i * s, j * s, 0, i * s, j * s, 9); gr.addColorStop(0, 'rgba(255,226,244,.95)'); gr.addColorStop(1, 'rgba(190,220,255,0)'); g.fillStyle = gr; g.fillRect(i * s - 9, j * s - 9, 18, 18); }
  })));
}
// ---- round 14: the things of bars 73-122 (a few pieces made with care for each place, repeated in groups)
const swingK = (o, k, A = 0.55) => { o.rotation.x = Math.sin(k * Math.PI * 3) * A * (1 - k); };
// the park's swing set (the film, bar 73.4: her father pushes her on a swing): a steel frame painted pale green, two
// seats on chains; on the tap they swing out and come to rest
function makeSwingSet(r) {
  const g = new THREE.Group(), pm = mat(0x7fb89a, { r: 0.45, m: 0.3 }), W = 3.6, H = 2.7;
  // (round 15, Jerry 2026-12-20 16:09: the frame was put together wrong, its legs missing the top bar.) An A-frame at
  // each end: two legs from the ground, spread, meeting right under the bar's end, a cap over the joint, feet on pads
  const D = 0.9, L = Math.hypot(H, D), th = Math.asin(D / L);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) { const leg = mesh(cyl(0.06, 0.065, L + 0.06, 10), pm, sx * W / 2, H / 2, sz * D / 2); leg.rotation.x = -sz * th; g.add(leg);
      g.add(mesh(cyl(0.12, 0.14, 0.06, 10), mat(0x9aa4a0, { r: 0.8 }), sx * W / 2, 0.03, sz * D, false)); }
    const cap = mesh(sphere(12), pm, sx * W / 2, H, 0, false); cap.scale.setScalar(0.11); g.add(cap);
    const brace = mesh(cyl(0.035, 0.035, D * 1.1, 8), pm, sx * W / 2, H * 0.45, 0, false); brace.rotation.x = Math.PI / 2; g.add(brace);   // a cross bar low between the legs
  }
  const bar = mesh(cyl(0.07, 0.07, W + 0.16, 12), pm, 0, H, 0); bar.rotation.z = Math.PI / 2; g.add(bar);
  const ch = mat(0x8a8f94, { r: 0.4, m: 0.7 }), seatM = mat([0xe86a5a, 0xf2c14e, 0x5a9ad8][Math.floor(r() * 3)], { r: 0.5 }), seats = [];
  for (const sx of [-0.85, 0.85]) {
    const piv = new THREE.Group(); piv.position.set(sx, H, 0); g.add(piv);
    for (const cx of [-0.24, 0.24]) piv.add(mesh(cyl(0.012, 0.012, 2.05, 5), ch, cx, -1.02, 0, false));
    piv.add(mesh(rbox(0.6, 0.06, 0.26, 0.03), seatM, 0, -2.06, 0)); seats.push(piv);
  }
  return { g, w: W + 0.6, d: 1.9, h: H + 0.2, kind: 'swingset', seats, react() { seats.forEach((s, i) => tween(2.2, k => swingK(s, k, 0.5 - i * 0.12))); } };
}
// a sandbox: a low frame of boards, sand heaped, a red bucket and a spade, a little sandcastle
function makeSandbox(r) {
  const g = new THREE.Group(), W = 2.8, wd = mat(0xc49a62, { r: 0.8 }), sand = mat(0xe8d6a8, { r: 1 });
  for (const [x, z, w, d] of [[0, W / 2, W, 0.16], [0, -W / 2, W, 0.16], [W / 2, 0, 0.16, W], [-W / 2, 0, 0.16, W]]) g.add(mesh(rbox(w, 0.32, d, 0.04), wd, x, 0.16, z));
  g.add(mesh(rbox(W - 0.1, 0.18, W - 0.1, 0.05), sand, 0, 0.1, 0, false));
  const heap = mesh(sphere(14), sand, 0.3, 0.16, -0.2); heap.scale.set(0.9, 0.3, 0.7); g.add(heap);
  const castle = new THREE.Group(); castle.position.set(-0.6, 0.18, 0.4); g.add(castle);
  castle.add(mesh(cyl(0.22, 0.26, 0.3, 10), sand, 0, 0.15, 0)); castle.add(mesh(cyl(0.12, 0.14, 0.22, 8), sand, 0.28, 0.11, 0.1));
  const b = makeBucket(r); b.g.scale.setScalar(0.55); b.g.position.set(0.7, 0.18, 0.6); g.add(b.g);
  const sp = mesh(rbox(0.06, 0.02, 0.5, 0.01), mat(0x3a8ad8, { r: 0.5 }), 0.1, 0.25, 0.8); sp.rotation.y = 0.7; g.add(sp);
  return { g, w: W, d: W, h: 0.6, kind: 'sandbox', react() { tween(0.45, k => { castle.scale.y = 1 + 0.25 * Math.sin(Math.PI * k) * (1 - k); b.g.position.y = 0.18 + 0.35 * Math.sin(Math.PI * k); }); } };
}
// a park bench: slats of wood on two iron ends
function makeBench(r) {
  const g = new THREE.Group(), wd = mat(0xb07a48, { r: 0.75 }), ir = mat(0x2e3a36, { r: 0.5, m: 0.5 });
  for (const sx of [-0.85, 0.85]) { g.add(mesh(rbox(0.08, 0.45, 0.5, 0.03), ir, sx, 0.22, 0)); g.add(mesh(rbox(0.08, 0.55, 0.08, 0.03), ir, sx, 0.72, -0.24)); }
  for (let i = 0; i < 4; i++) g.add(mesh(rbox(1.95, 0.05, 0.11, 0.02), wd, 0, 0.47, -0.18 + i * 0.13));
  for (let i = 0; i < 3; i++) { const s = mesh(rbox(1.95, 0.11, 0.04, 0.02), wd, 0, 0.66 + i * 0.15, -0.27); s.rotation.x = -0.18; g.add(s); }
  return { g, w: 2.1, d: 0.7, h: 1.1, kind: 'bench' };
}
// a slide: a yellow chute down from a little platform, a ladder up the back
function makeSlide(r) {
  const g = new THREE.Group(), y = mat(0xf2c14e, { r: 0.4 }), st = mat(0x5a9ad8, { r: 0.45, m: 0.3 });
  for (const sx of [-0.4, 0.4]) for (const sz of [-0.4, 0.4]) g.add(mesh(cyl(0.05, 0.05, 1.6, 8), st, sx, 0.8, sz - 1.0));
  g.add(mesh(rbox(0.95, 0.08, 0.95, 0.03), st, 0, 1.6, -1.0));
  const ch = mesh(rbox(0.7, 0.08, 2.4, 0.04), y, 0, 0.85, 0.55); ch.rotation.x = 0.62; g.add(ch);
  for (const sx of [-0.36, 0.36]) { const w = mesh(rbox(0.05, 0.18, 2.4, 0.02), y, sx, 0.95, 0.55); w.rotation.x = 0.62; g.add(w); }
  for (let i = 0; i < 5; i++) g.add(mesh(cyl(0.03, 0.03, 0.8, 6), st, 0, 0.3 + i * 0.3, -1.45).rotateZ(Math.PI / 2));
  return { g, w: 1.2, d: 3.2, h: 2.0, kind: 'slide' };
}
// a low green railing, posts and two rails (the film's park: a green fence along the path)
function makeRail(L) {
  const g = new THREE.Group(), m = mat(0x5f9a6e, { r: 0.5, m: 0.2 }), n = Math.max(2, Math.round(L / 1.2));
  for (let i = 0; i <= n; i++) g.add(mesh(rbox(0.09, 0.9, 0.09, 0.02), m, -L / 2 + i * L / n, 0.45, 0));
  for (const y of [0.4, 0.82]) g.add(mesh(rbox(L, 0.06, 0.06, 0.02), m, 0, y, 0));
  return { g, w: L, d: 0.3, h: 0.95, kind: 'rail' };
}
// a white picket fence with a low hedge along its foot (the park's edges)
function makePicket(r, L) {
  const g = new THREE.Group(), w = mat(0xf6f2ea, { r: 0.6 }), n = Math.max(6, Math.round(L / 0.26));
  const pk = geo('picket', () => { const q = new THREE.BoxGeometry(0.11, 0.8, 0.05); const p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3) p.setX(i, p.getX(i) * 0.15); q.computeVertexNormals(); q.translate(0, 0.4, 0); return q; });
  for (let i = 0; i <= n; i++) { const m = mesh(pk, w, -L / 2 + i * L / n, 0, 0); m.scale.y = 0.92 + 0.12 * Math.sin(i * 0.9); g.add(m); }
  for (const y of [0.25, 0.58]) g.add(mesh(rbox(L + 0.1, 0.07, 0.04, 0.01), w, 0, y, -0.04, false));
  const hl = MATS.get('picketHedge') || (MATS.set('picketHedge', setWind(PL.leafMat(PL.leafTex([0x5f9a3e, 0x6fae48, 0x4f8a36, 0x7ab854], 'small', 8)), 0.04, 2, 1.4)), MATS.get('picketHedge'));
  for (let i = 0; i < Math.round(L / 0.8); i++) { const b = mesh(PL.bushGeo(80 + (i % 3), { W: 0.5, H: 0.5 }).leaves, hl, -L / 2 + 0.4 + i * 0.8 + (r() - 0.5) * 0.25, -0.05, 0.34); b.scale.set(1.05, 0.9 + r() * 0.3, 0.8); b.rotation.y = r() * 6.28; g.add(b); }   // (round 19 pass 2: leaves, not green balls)
  return { g, w: L + 0.2, d: 0.9, h: 0.9, kind: 'picket' };
}
// a ball left on the grass (on the tap it bounces)
function makeParkBall(r) {
  const g = new THREE.Group(), b = mesh(ballGeo(), mat(0xffffff, { r: 0.45 }), 0, 0.3, 0); b.scale.setScalar(0.3 / 0.5); b.rotation.set(r(), r(), r()); g.add(b);
  return { g, w: 0.7, d: 0.7, h: 0.6, kind: 'pball', react() { tween(0.6, k => { b.position.y = 0.3 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.8 * (1 - k); b.rotation.x += 0.08; }); } };
}
// plush toys on the floor of her room as a child: a bunny, a penguin, a duck, round and soft
function makePlush(r) { return buildPlush(r, { mesh, mat, rbox, tween }); }   // (rebuilt by Fable: models_fable.js)
// a low toy shelf of cubbies, a toy in each (blocks, a ball, a little car, a book)
function makeToyShelf(r) {
  const g = new THREE.Group(), W = 2.4, H = 1.2, D = 0.6, wd = mat(0xf4ece2, { r: 0.6 }), inside = mat(0xe8dcd0, { r: 0.7 });
  g.add(mesh(rbox(W, 0.06, D, 0.02), wd, 0, H, 0)); g.add(mesh(rbox(W, 0.06, D, 0.02), wd, 0, 0.03, 0)); g.add(mesh(rbox(W, 0.05, D, 0.02), wd, 0, H / 2, 0));
  for (let i = 0; i <= 3; i++) g.add(mesh(rbox(0.06, H, D, 0.02), wd, -W / 2 + i * W / 3, H / 2, 0));
  g.add(mesh(rbox(W, H, 0.03, 0.01), inside, 0, H / 2, -D / 2 + 0.02));
  const cols = [0xe86a7a, 0x6ab0e8, 0xf2c14e, 0x7cc48a, 0xb48ae8];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -W / 2 + (i + 0.5) * W / 3, y = 0.06 + j * H / 2, c = cols[(i * 2 + j + Math.floor(r() * 5)) % 5], kk = r();
    if (kk < 0.4) { for (let q = 0; q < 2; q++) g.add(mesh(rbox(0.26, 0.26, 0.26, 0.03), mat(cols[(q + i) % 5], { r: 0.6 }), x - 0.15 + q * 0.3, y + 0.13, 0)); }
    else if (kk < 0.7) { const b = mesh(sphere(14), mat(c, { r: 0.5 }), x, y + 0.2, 0); b.scale.setScalar(0.2); g.add(b); }
    else g.add(mesh(rbox(0.5, 0.36, 0.12, 0.02), mat(c, { r: 0.8 }), x, y + 0.18, -0.1)); }
  return { g, w: W, d: D, h: H + 0.1, kind: 'toyshelf' };
}
// the screens on his desk: a canvas of lines, graphs and code in blue and white (no words)
const SCREENT = [];
function screenTex(k) {
  return SCREENT[k] || (SCREENT[k] = canvasTex(256, 160, (g, W, H) => {
    const r = rng(8800 + k); g.fillStyle = '#06142a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(90,200,255,.25)'; for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    if (k % 3 === 0) { g.strokeStyle = '#7fe6ff'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < W; x += 4) g.lineTo(x, H * 0.55 + Math.sin(x * 0.05 + k) * 22 + (r() - 0.5) * 10); g.stroke(); }
    if (k % 3 === 1) { g.strokeStyle = '#bff4ff'; g.lineWidth = 2; g.beginPath(); g.arc(W * 0.5, H * 0.52, 46, 0, 6.29); g.stroke(); g.strokeStyle = 'rgba(255,90,120,.85)'; g.beginPath(); g.arc(W * 0.5 + 30, H * 0.52 - 26, 20, 0, 6.29); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(160,220,255,${0.3 + r() * 0.5})`; g.fillRect(10, 10 + i * 9, 20 + r() * (k % 3 === 2 ? 200 : 60), 3); }
  }));
}
function makeDesk(r) {
  const g = new THREE.Group(), top = mat(0x2a3446, { r: 0.4, m: 0.3 }), leg = mat(0x1a1f28, { r: 0.4, m: 0.5 }), W = 2.6, D = 1.1;
  g.add(mesh(rbox(W, 0.08, D, 0.03), top, 0, 1.0, 0)); for (const sx of [-1, 1]) g.add(mesh(rbox(0.08, 1.0, D * 0.9, 0.03), leg, sx * (W / 2 - 0.1), 0.5, 0));
  const scr = [];
  for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.42, sm = new THREE.MeshBasicMaterial({ map: screenTex(Math.floor(r() * 9)), color: 0x9fd8ff, toneMapped: false });
    const mon = new THREE.Group(); mon.position.set(Math.sin(a) * 0.9, 1.04, -0.2 - Math.cos(a) * 0.15 + 0.15); mon.rotation.y = -a; g.add(mon);
    mon.add(mesh(rbox(0.06, 0.4, 0.06, 0.02), leg, 0, 0.2, 0)); mon.add(mesh(rbox(0.96, 0.6, 0.05, 0.02), leg, 0, 0.62, 0));
    const s = mesh(new THREE.PlaneGeometry(0.9, 0.54), sm, 0, 0.62, 0.03, false); mon.add(s); scr.push(sm); }
  g.add(mesh(rbox(0.9, 0.03, 0.3, 0.01), mat(0x3a4456, { r: 0.5 }), 0, 1.05, 0.3));
  const ch = new THREE.Group(); ch.position.set(0.2, 0, 0.95); g.add(ch); ch.add(mesh(rbox(0.6, 0.1, 0.6, 0.05), mat(0x2a2a30, { r: 0.6 }), 0, 0.55, 0)); ch.add(mesh(rbox(0.6, 0.7, 0.1, 0.05), mat(0x2a2a30, { r: 0.6 }), 0, 0.95, 0.28)); ch.add(mesh(cyl(0.04, 0.04, 0.5, 6), leg, 0, 0.28, 0));
  const gl = glow(0x6fd0ff, 3.2, 0.35); gl.position.set(0, 1.6, 0); g.add(gl);
  return { g, w: W, d: D + 1.0, h: 1.7, kind: 'desk', react() { tween(0.5, k => { const a = Math.exp(-5 * k); for (const m of scr) m.color.setRGB(0.62 + 0.6 * a, 0.85 + 0.3 * a, 1); gl.material.opacity = 0.35 + 0.5 * a; }); } };
}
// a rack of machines, little lights blinking
function makeRack(r) {
  const g = new THREE.Group(), m = mat(0x1c222c, { r: 0.45, m: 0.5 }), H = 2.2 + r() * 0.6;
  g.add(mesh(rbox(0.9, H, 0.8, 0.03), m, 0, H / 2, 0));
  const led = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, toneMapped: false }), led2 = new THREE.MeshBasicMaterial({ color: 0x7fffa0, toneMapped: false }), L = [];
  for (let y = 0.2; y < H - 0.15; y += 0.16) { g.add(mesh(rbox(0.8, 0.12, 0.02, 0.01), mat(0x2a323e, { r: 0.4 }), 0, y, 0.41, false)); for (let k = 0; k < 3; k++) { const l = mesh(rbox(0.03, 0.03, 0.01, 0.005), r() < 0.7 ? led : led2, -0.3 + k * 0.06, y, 0.425, false); g.add(l); L.push(l); } }
  return { g, w: 1.0, d: 0.9, h: H, kind: 'rack', react() { tween(0.5, k => { for (const l of L) l.visible = Math.random() > 0.4 * (1 - k); }); } };
}
// a cable lying across the floor, in soft loops
function cableGeo(seed, L) {
  return geo('cable' + seed + ',' + L, () => { const r = rng(seed), pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(i / 8 * L, 0.05, Math.sin(i * 1.3 + r() * 2) * 0.5 + (r() - 0.5) * 0.4)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.045, 6, false); });
}
// the kitchen: a run of cabinets with a counter on top, a sink, a stove, pots
function makeCounter(r, L) {
  const g = new THREE.Group(), wd = mat(0xc89a6a, { r: 0.6 }), top = mat(0xf2eee6, { r: 0.35 }), dk = mat(0x6a4a30, { r: 0.6 }), steel = mat(0xc8ccd0, { r: 0.25, m: 0.8 });
  g.add(mesh(rbox(L, 0.86, 0.62, 0.03), wd, 0, 0.45, 0)); g.add(mesh(rbox(L + 0.06, 0.06, 0.68, 0.02), top, 0, 0.91, 0.02));
  const n = Math.max(2, Math.round(L / 0.6));
  for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; g.add(mesh(rbox(L / n - 0.05, 0.74, 0.03, 0.01), mat(0xd8aa7a, { r: 0.6 }), x, 0.46, 0.32, false)); g.add(mesh(rbox(0.12, 0.025, 0.03, 0.01), steel, x + (i % 2 ? -0.18 : 0.18), 0.72, 0.345, false)); }
  g.add(mesh(rbox(L, 0.08, 0.62, 0.02), dk, 0, 0.04, -0.02));
  const sx = -L * 0.2; g.add(mesh(rbox(0.6, 0.02, 0.42, 0.04), steel, sx, 0.945, 0.02)); g.add(mesh(cyl(0.025, 0.025, 0.3, 8), steel, sx, 1.1, -0.18));
  const ox = L * 0.25; for (const [dx, dz] of [[-0.15, -0.1], [0.15, 0.12]]) g.add(mesh(cyl(0.12, 0.12, 0.015, 16), mat(0x2a2a2a, { r: 0.5 }), ox + dx, 0.95, dz, false));
  const pot = mesh(cyl(0.16, 0.14, 0.18, 16), mat(0xd84a4a, { r: 0.4 }), ox - 0.15, 1.04, -0.1); g.add(pot);
  if (r() < 0.7) { const pl = makePotBamboo(r); pl.g.scale.setScalar(0.4); pl.g.position.set(L / 2 - 0.3, 0.94, -0.05); g.add(pl.g); }
  return { g, w: L, d: 0.7, h: 1.2, kind: 'counter' };
}
// the Christmas tree (the film, bar 82.1): a full fir, balls of red, gold and white, a string of little lights that
// twinkle, a star on top, presents under it; on the tap the lights flare
function makeXmasTree(r) {          // (round 16, Jerry's reference: a full, real fir hung with glass balls, some striped, and lights)
  const g = new THREE.Group(), T = PL.pineTreeGeo(7, { H: 5.4, R: 1.9 }), body = new THREE.Group(); g.add(body);
  body.add(mesh(T.wood, PL.barkMat(0x5b4537), 0, 0, 0));
  const lv = mesh(T.leaves, setWind(PL.leafMat(PL.leafTex([0x2f6a48, 0x2a5e40, 0x3a7a52, 0x285a3e], 'needle', 2)), 0.02, 2, 6), 0, 0, 0); lv.castShadow = true; body.add(lv);
  body.scale.set(1.1, 1.05, 1.1);
  const lights = new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false }), cols = [0xd8323a, 0xf2c14e, 0xf6f2ea, 0x3a6ad8, 0xc0283a];
  const stripe = MATS.get('xmasStripe') || (MATS.set('xmasStripe', new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (c, W) => { c.fillStyle = '#f6f2ea'; c.fillRect(0, 0, W, W); c.fillStyle = '#d02838'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 16, W, 8); }), roughness: 0.25, metalness: 0.2 })), MATS.get('xmasStripe'));
  // (round 15: no ball hangs in the air) each ball hangs at the end of a bough, just under its needles; the lights
  // are strung along the boughs between them
  { const L = T.clumps.filter(c => c.y > 0.6 && c.y < 5.0).sort(() => r() - 0.5);
    let n = 0;
    for (const c of L) { if (n >= 52) break; const rb = n % 3 ? 0.1 + r() * 0.04 : 0.05, k = 1.05 + r() * 0.1;
      const m = n % 3 ? (n % 5 === 1 ? stripe : mat(cols[n % 5], { r: 0.22, m: 0.45 })) : lights;
      const b = mesh(sphere(12), m, c.x * k, c.y - 0.08 - rb, c.z * k, false); b.scale.setScalar(rb); b.rotation.z = r() * 0.5; body.add(b); n++; } }
  const star = mesh(sphere(10), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }), 0, 5.55, 0, false); star.scale.set(0.2, 0.2, 0.08); body.add(star);
  const sg = glow(0xffe08a, 2.6, 0.7); sg.position.set(0, 5.55, 0); body.add(sg);
  const tg = glow(0xffc870, 7, 0.22); tg.position.set(0, 2.6, 0); g.add(tg);
  for (let i = 0; i < 5; i++) { const gf = makeGift(r); const a = r() * 6.28, d = 1.1 + r() * 0.5; gf.g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); gf.g.rotation.y = r() * 6; g.add(gf.g); }
  return { g, w: 2.8, d: 2.8, h: 6, kind: 'xmastree', react() { tween(0.7, k => { const a = Math.exp(-4 * k); lights.color.setRGB(1, 0.85 + 0.15 * a, 0.56 + 0.44 * a); tg.material.opacity = 0.22 + 0.5 * a; sg.material.opacity = 0.7 + 0.3 * a; }); } };
}
// a present: a box in bright paper, a ribbon both ways and a bow; on the tap its lid hops
function makeGift(r) {
  const g = new THREE.Group(), w = 0.35 + r() * 0.35, h = 0.3 + r() * 0.3, d = 0.35 + r() * 0.3, P = [0xd8323a, 0x3a7ad8, 0x4aa86a, 0xf2c14e, 0xe86aa8, 0xf6f2ea][Math.floor(r() * 6)], R = [0xf2c14e, 0xf6f2ea, 0xd8323a][Math.floor(r() * 3)];
  const pm = mat(P, { r: 0.5 }), rm = mat(R, { r: 0.35, m: 0.2 });
  g.add(mesh(rbox(w, h, d, 0.02), pm, 0, h / 2, 0)); const lid = new THREE.Group(); lid.position.y = h; g.add(lid);
  lid.add(mesh(rbox(w + 0.04, 0.08, d + 0.04, 0.02), pm, 0, 0.02, 0));
  g.add(mesh(rbox(w + 0.01, h + 0.01, 0.06, 0.005), rm, 0, h / 2, 0, false)); g.add(mesh(rbox(0.06, h + 0.01, d + 0.01, 0.005), rm, 0, h / 2, 0, false));
  for (const s of [-1, 1]) { const b = mesh(sphere(10), rm, s * 0.07, 0.1, 0, false); b.scale.set(0.09, 0.06, 0.05); b.rotation.z = s * 0.5; lid.add(b); }
  return { g, w: w + 0.2, d: d + 0.2, h: h + 0.2, kind: 'gift', react() { tween(0.45, k => { lid.position.y = h + Math.sin(Math.PI * k) * 0.35; lid.rotation.z = Math.sin(Math.PI * k) * 0.25; }); } };
}
// the table set for Christmas: a white cloth, a strawberry cake, plates, glasses, a bottle
// (round 16, Jerry 2026-12-21: "the modelling still looks rough, vibe-coded"; his reference: the Christmas table in the
// film.) Turned and moulded things are lathed from their real profiles; cloth hangs in folds; labels and cookies are
// drawn. A lathe from [r, y] pairs
const lathe = (key, pts, seg = 32) => geo('lathe' + key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
let XMTEX = null;
function xmasTex() {          // the bottle's label, the cookies, the candles' stripes, the strawberries' seeds
  return XMTEX || (XMTEX = {
    label: canvasTex(256, 128, (g, W, H) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b8954a'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16); g.lineWidth = 1.5; g.strokeRect(15, 15, W - 30, H - 30);
      g.fillStyle = '#2a2a2a'; g.font = 'italic bold 30px serif'; g.textAlign = 'center'; g.fillText('Cuvée', W / 2, 62); g.font = '15px serif'; g.fillStyle = '#7a6236'; g.fillText('— BRUT —', W / 2, 90); }),
    cookie: canvasTex(128, 128, (g, W) => { const r = rng(91); g.fillStyle = '#d9a35c'; g.fillRect(0, 0, W, W); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '150,90,40' : '240,200,140'},.35)`; g.beginPath(); g.arc(r() * W, r() * W, 3 + r() * 8, 0, 6.3); g.fill(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = '#4a2a18'; g.beginPath(); g.arc(r() * W, r() * W, 4 + r() * 4, 0, 6.3); g.fill(); } }),
    candle: canvasTex(64, 128, (g, W, H) => { g.fillStyle = '#fdf6fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8577a'; for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(W, i * 16 + 22); g.lineTo(W, i * 16 + 30); g.lineTo(0, i * 16 + 8); g.fill(); } }),
    berry: canvasTex(64, 64, (g, W) => { const r = rng(92); g.fillStyle = '#d61c34'; g.fillRect(0, 0, W, W); for (let i = 0; i < 40; i++) { g.fillStyle = '#ffe07a'; g.fillRect(r() * W, r() * W, 2, 3); } }),
    cloth: canvasTex(256, 256, (g, W) => { g.fillStyle = '#fbf7f0'; g.fillRect(0, 0, W, W); g.strokeStyle = 'rgba(200,60,70,.55)'; g.lineWidth = 5; for (let i = 0; i < W; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
      g.strokeStyle = 'rgba(60,120,70,.35)'; g.lineWidth = 2; for (let i = 16; i < W; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } }),
  });
}
// a cloth laid over a table top W x D at height y0, hanging `drop` down every side in soft folds
function clothGeo(W, D, drop, seed) {
  return geo('cloth' + [W, D, drop, seed].join(','), () => {
    const n = 48, g = new THREE.PlaneGeometry(W + drop * 2, D + drop * 2, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, r = rng(seed);
    const ph = Array.from({ length: 4 }, () => r() * 6);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i), y = 0;
      const ox = Math.max(0, Math.abs(x) - W / 2), oz = Math.max(0, Math.abs(z) - D / 2), o = Math.max(ox, oz);
      if (o > 0) {                                             // over the edge: it falls, and the falling part gathers in folds
        const k = Math.min(1, o / drop * 1.6);
        if (ox > 0) x = Math.sign(x) * (W / 2 + 0.015 + Math.sin(z * 7.5 + ph[0]) * 0.035 * k);
        if (oz > 0) z = Math.sign(z) * (D / 2 + 0.015 + Math.sin(x * 7.5 + ph[1]) * 0.035 * k);
        y = -Math.min(o, drop);
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); return g;
  });
}
function makeCakeTable(r) {
  const g = new THREE.Group(), T = xmasTex(), wd = mat(0x8a5a3a, { r: 0.45 }), Wt = 2.2, Dt = 1.3, Ht = 0.78;
  // the table: a moulded top, an apron under it, four turned legs
  g.add(mesh(rbox(Wt, 0.06, Dt, 0.025), wd, 0, Ht - 0.03, 0));
  g.add(mesh(rbox(Wt - 0.2, 0.1, Dt - 0.2, 0.01), wd, 0, Ht - 0.1, 0));
  const leg = lathe('tleg', [[0.001, 0], [0.035, 0], [0.04, 0.05], [0.032, 0.1], [0.045, 0.32], [0.05, 0.5], [0.04, 0.58], [0.055, 0.62], [0.055, 0.68], [0.045, 0.7], [0.045, 0.74], [0.001, 0.74]], 16);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(leg, wd, sx * (Wt / 2 - 0.16), 0, sz * (Dt / 2 - 0.16)));
  // the cloth: checked, hanging in folds over the edges
  const cl = mesh(clothGeo(Wt + 0.02, Dt + 0.02, 0.32, 7), new THREE.MeshStandardMaterial({ map: T.cloth, roughness: 0.92, side: THREE.DoubleSide }), 0, Ht + 0.004, 0); g.add(cl);
  const top = Ht + 0.01;
  // the cake: two layers of sponge under cream, piped rosettes round the rim, strawberries, three striped candles
  const cake = new THREE.Group(); cake.position.set(-0.05, top, 0.02); g.add(cake);
  const stand = lathe('cstand', [[0.001, 0], [0.12, 0], [0.13, 0.01], [0.05, 0.03], [0.04, 0.08], [0.36, 0.09], [0.37, 0.105], [0.001, 0.105]], 40);
  cake.add(mesh(stand, mat(0xf6f4f2, { r: 0.15, m: 0.1 }), 0, 0, 0));
  const body = lathe('cake', [[0.001, 0], [0.29, 0], [0.3, 0.02], [0.3, 0.19], [0.295, 0.205], [0.28, 0.215], [0.001, 0.218]], 48);
  const cream = mat(0xfff8f0, { r: 0.55 }); cake.add(mesh(body, cream, 0, 0.105, 0));
  cake.add(mesh(lathe('cband', [[0.302, 0.08], [0.306, 0.09], [0.306, 0.11], [0.302, 0.12]], 48), mat(0xf7c6d0, { r: 0.6 }), 0, 0.105, 0, false));
  const ros = lathe('rosette', [[0.001, 0.05], [0.014, 0.046], [0.028, 0.034], [0.037, 0.018], [0.034, 0.004], [0.022, 0], [0.001, 0]], 9);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, o = mesh(ros, cream, Math.cos(a) * 0.255, 0.318, Math.sin(a) * 0.255, false); o.rotation.y = a * 3; cake.add(o); }
  const berryG = lathe('berry', [[0.001, 0], [0.018, 0.008], [0.03, 0.025], [0.034, 0.045], [0.028, 0.062], [0.012, 0.07], [0.001, 0.071]], 12), bm = new THREE.MeshStandardMaterial({ map: T.berry, roughness: 0.3 });
  const leafG = geo('calyx', () => new THREE.ConeGeometry(0.03, 0.012, 6)), lm = mat(0x3f8a3a, { r: 0.6 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.2, b = new THREE.Group(); b.position.set(Math.cos(a) * 0.16, 0.322, Math.sin(a) * 0.16); b.rotation.set(Math.PI, a, 0.25); cake.add(b);
    b.add(mesh(berryG, bm, 0, -0.072, 0, false)); b.add(mesh(leafG, lm, 0, -0.07, 0, false)); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.6, x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.06;
    const c = mesh(cyl(0.009, 0.009, 0.13, 10), new THREE.MeshStandardMaterial({ map: T.candle, roughness: 0.6 }), x, 0.385, z, false); cake.add(c);
    const fl = mesh(lathe('flame', [[0.001, 0], [0.008, 0.01], [0.009, 0.02], [0.004, 0.038], [0.001, 0.045]], 10), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }), x, 0.455, z, false); cake.add(fl);
    const gl = glow(0xffb050, 0.3, 0.8); gl.position.set(x, 0.475, z); cake.add(gl); }
  // plates with a rim, a fork beside each
  const plate = lathe('plate', [[0.001, 0], [0.08, 0], [0.09, 0.004], [0.13, 0.008], [0.155, 0.02], [0.16, 0.022], [0.15, 0.018], [0.12, 0.012], [0.001, 0.012]], 36), pm = mat(0xffffff, { r: 0.2 });
  for (const [x, z] of [[-0.75, 0.32], [0.72, 0.36], [-0.72, -0.34]]) { g.add(mesh(plate, pm, x, top, z, false));
    const f = mesh(rbox(0.018, 0.006, 0.2, 0.003), mat(0xd8d8dc, { r: 0.2, m: 0.8 }), x + 0.2, top + 0.004, z, false); g.add(f); }
  // a bottle of fizz: dark green glass, gold foil on the neck, a cream label; two tall glasses half full
  const bottle = lathe('bottle', [[0.001, 0], [0.045, 0], [0.05, 0.01], [0.05, 0.2], [0.046, 0.24], [0.03, 0.28], [0.018, 0.31], [0.016, 0.36], [0.018, 0.37], [0.001, 0.372]], 28);
  const bx = 0.62, bz = -0.08;
  g.add(mesh(bottle, mat(0x16402a, { r: 0.08, m: 0.2 }), bx, top, bz));
  g.add(mesh(lathe('foil', [[0.03, 0.27], [0.031, 0.28], [0.019, 0.31], [0.0175, 0.36], [0.019, 0.371], [0.001, 0.374]], 20), mat(0xd9b04a, { r: 0.25, m: 0.8 }), bx, top, bz, false));
  const lab = mesh(new THREE.CylinderGeometry(0.0505, 0.0505, 0.09, 28, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: T.label, roughness: 0.7 }), bx, top + 0.12, bz, false); lab.rotation.y = -0.6; g.add(lab);
  const flute = lathe('flute', [[0.001, 0], [0.035, 0], [0.036, 0.004], [0.004, 0.012], [0.004, 0.09], [0.022, 0.11], [0.028, 0.16], [0.029, 0.21], [0.027, 0.21]], 20);
  const glassM = mat(0xeef6ff, { r: 0.05, op: 0.35, side: THREE.DoubleSide, dw: false }), fizz = mat(0xf2d98a, { r: 0.2, op: 0.75, e: 0x6a5020, ei: 0.3 });
  for (const [x, z] of [[0.45, 0.18], [0.82, 0.12]]) { g.add(mesh(flute, glassM, x, top, z, false)); g.add(mesh(lathe('fizz', [[0.004, 0.105], [0.02, 0.115], [0.026, 0.16], [0.001, 0.165]], 16), fizz, x, top, z, false)); }
  // a bowl of cookies
  const bowl = lathe('bowl', [[0.001, 0], [0.06, 0], [0.065, 0.01], [0.13, 0.05], [0.15, 0.075], [0.145, 0.078], [0.125, 0.052], [0.06, 0.016], [0.001, 0.016]], 32);
  g.add(mesh(bowl, mat(0x2c3e66, { r: 0.25 }), -0.55, top, 0.0));
  const ck = new THREE.MeshStandardMaterial({ map: T.cookie, roughness: 0.85 });
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.08, c = mesh(cyl(0.035, 0.037, 0.012, 14), ck, -0.55 + Math.cos(a) * d, top + 0.03 + (i % 3) * 0.012, Math.sin(a) * d, false); c.rotation.set((r() - 0.5) * 0.8, r() * 6, (r() - 0.5) * 0.8); g.add(c); }
  return { g, w: 2.4, d: 1.5, h: 1.3, kind: 'caketable', react() { tween(0.4, k => { cake.scale.y = 1 + 0.08 * Math.sin(Math.PI * k); cake.scale.x = cake.scale.z = 1 - 0.03 * Math.sin(Math.PI * k); }); } };
}
// a torii gate (the film, bars 86-88: red gates, one after another, the path under them): vermilion posts, a black
// lintel curving up at the ends, a tie beam below
// a beam that sweeps up at both ends (the kasagi's and the eaves' curve): a box bent so its ends rise by `lift`
function bentBeam(L, h, d, lift, flare = 0) {
  return geo('bent' + [L, h, d, lift, flare].join(','), () => { const g = new THREE.BoxGeometry(L, h, d, 24, 1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = Math.abs(x) / (L / 2); p.setY(i, p.getY(i) * (1 + flare * t * t) + lift * Math.pow(t, 2.6)); p.setZ(i, p.getZ(i) * (1 + flare * 0.5 * t * t)); }
    g.computeVertexNormals(); return g; });
}
// (round 16, modelled after real gates) a myōjin torii: two round posts leaning in a little on black feet, a tie beam
// (nuki) running through them and out past them, a red beam (shimaki) under the black top beam (kasagi), both curving up
// at their ends, a short strut in the middle with the black name plaque, collars where the posts meet the beam
function makeTorii(r, W = 4.6, H = 4.4) {
  const g = new THREE.Group(), red = mat(0xd8452e, { r: 0.5 }), blk = mat(0x231e1d, { r: 0.45 }), gold = mat(0xd9b04a, { r: 0.3, m: 0.7 });
  const post = lathe('tpost' + H, [[0.001, 0], [0.245, 0], [0.24, H * 0.5], [0.205, H], [0.001, H]], 24);
  for (const sgn of [-1, 1]) { const pg = new THREE.Group(); pg.position.x = sgn * W / 2; pg.rotation.z = sgn * 0.025; g.add(pg);
    pg.add(mesh(post, red, 0, 0, 0)); pg.add(mesh(lathe('tfoot', [[0.001, 0], [0.31, 0], [0.31, 0.32], [0.27, 0.38], [0.001, 0.38]], 24), blk, 0, 0, 0));
    pg.add(mesh(lathe('tcollar', [[0.215, 0], [0.26, 0.02], [0.26, 0.14], [0.215, 0.16]], 24), red, 0, H - 0.5, 0, false)); }
  g.add(mesh(rbox(W + 1.0, 0.24, 0.17, 0.02), red, 0, H - 0.95, 0));
  for (const sgn of [-1, 1]) g.add(mesh(rbox(0.16, 0.2, 0.22, 0.02), red, sgn * W / 2, H - 0.95, 0, false));      // (the wedges where the tie beam passes through)
  g.add(mesh(bentBeam(W + 1.55, 0.22, 0.36, 0.2), red, 0, H - 0.14, 0));
  g.add(mesh(bentBeam(W + 1.95, 0.26, 0.48, 0.3, 0.25), blk, 0, H + 0.1, 0));
  g.add(mesh(rbox(0.24, 0.6, 0.2, 0.02), red, 0, H - 0.55, 0, false));
  const plq = mesh(rbox(0.5, 0.66, 0.08, 0.02), blk, 0, H - 0.55, 0.13, false); g.add(plq);
  g.add(mesh(rbox(0.38, 0.52, 0.02, 0.005), gold, 0, H - 0.55, 0.175, false));
  return { g, w: W + 1.9, d: 0.7, h: H + 0.6, kind: 'torii' };
}
// (round 16, Jerry's reference: the shrine's hall in the film) a worship hall: a stone plinth, a raised floor reached
// by steps, vermilion posts and beams, white walls behind, lattice doors, a deep sweeping roof of dark copper that
// lifts at its corners, a ridge with dark end tiles; across the front a thick straw rope with white paper zigzags,
// two bell ropes in red and white with gold bells, an offering box at the foot of the steps
function makeShrineHall(r) {
  const g = new THREE.Group(), red = mat(0xc8402a, { r: 0.5 }), wood = mat(0x5a3a2a, { r: 0.7 }), white = mat(0xf2eee6, { r: 0.85 }), stone = mat(0xb8b2a6, { r: 0.95 });
  const blk = mat(0x262220, { r: 0.6 }), gold = mat(0xe0b850, { r: 0.35, m: 0.3, e: 0x3a2a08, ei: 1 });
  const W = 6.2, D = 4.2, F = 0.75, PH = 2.7;
  g.add(mesh(rbox(W + 1.2, 0.45, D + 1.2, 0.04), stone, 0, 0.225, 0));
  g.add(mesh(rbox(W, 0.12, D, 0.02), wood, 0, F, 0));
  for (let k = 0; k < 4; k++) g.add(mesh(rbox(2.2, 0.08, 0.36, 0.02), wood, 0, 0.5 + k * 0.08, D / 2 + 0.5 + (3 - k) * 0.3, false));   // the steps
  // posts on a 3 x 2 grid, beams round the top and at the floor, a railing along the sides
  const post = lathe('spost', [[0.001, 0], [0.16, 0], [0.16, PH], [0.001, PH]], 16);
  for (const x of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) g.add(mesh(post, red, x, F, z));
  for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) { g.add(mesh(rbox(W + 0.3, 0.26, 0.22, 0.02), red, 0, F + PH - 0.2, z)); g.add(mesh(rbox(W + 0.1, 0.14, 0.18, 0.02), red, 0, F + PH - 0.7, z, false)); }
  for (const x of [-W / 2 + 0.2, W / 2 - 0.2]) g.add(mesh(rbox(0.22, 0.26, D + 0.3, 0.02), red, x, F + PH - 0.2, 0));
  g.add(mesh(rbox(W - 0.4, PH - 0.4, 0.08, 0.01), white, 0, F + PH / 2 - 0.1, -D / 2 + 0.2, false));
  for (const x of [-W / 2 + 0.2, W / 2 - 0.2]) g.add(mesh(rbox(0.08, PH - 0.4, D - 0.4, 0.01), white, x, F + PH / 2 - 0.1, 0, false));
  // lattice doors between the front posts (dark wood grid, light behind)
  const lat = MATS.get('shLat') || (MATS.set('shLat', new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#efe3c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2418'; for (let i = 0; i <= w; i += 16) c.fillRect(i - 2, 0, 4, h); for (let j = 0; j <= h; j += 16) c.fillRect(0, j - 2, w, 4); c.fillRect(0, 0, w, 8); c.fillRect(0, h - 8, w, 8); c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h); }), roughness: 0.8, emissive: 0x3a2a10, emissiveIntensity: 0.4 })), MATS.get('shLat'));
  for (const x of [-W / 3 - 0.1, W / 3 + 0.1]) g.add(mesh(rbox(1.7, PH - 0.9, 0.06, 0.005), lat, x, F + (PH - 0.9) / 2 + 0.05, D / 2 - 0.25, false));
  // railing along the open front of the floor
  for (const sx of [-1, 1]) { g.add(mesh(rbox(W / 2 - 1.2, 0.07, 0.07, 0.01), red, sx * (W / 4 + 0.6), F + 0.55, D / 2 + 0.05, false));
    for (let k = 0; k < 4; k++) g.add(mesh(rbox(0.07, 0.55, 0.07, 0.01), red, sx * (1.2 + k * (W / 2 - 1.3) / 3), F + 0.28, D / 2 + 0.05, false)); }
  // the roof: two curved slopes (sagging between ridge and eave, lifting at the corners), thick eaves, gables under it
  const RW = W + 2.6, RD = D + 2.4, RY = F + PH + 0.05, RH = 2.1;
  const slope = geo('shRoof', () => { const n = 28, m = 12, P = [], I = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n - 0.5, v = j / m, x = u * RW, t = Math.abs(u) * 2;
      const y = RH * (1 - v) - 0.55 * Math.sin(v * Math.PI) * 0.9 + 0.5 * Math.pow(t, 3) * v * v, z = v * RD / 2; P.push(x, y, z); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setIndex(I); gg.computeVertexNormals(); return gg; });
  const roofTex = MATS.get('shRoofM') || (MATS.set('shRoofM', new THREE.MeshStandardMaterial({ color: 0x55625e, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide, map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#9aa8a2'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { c.fillStyle = 'rgba(40,50,48,.55)'; c.fillRect(i, 0, 2, h); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(i + 3, 0, 2, h); } }) })), MATS.get('shRoofM'));
  const ruv = slope.attributes.uv || (slope.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: slope.attributes.position.count }, (_, i) => [slope.attributes.position.getX(i) / 2, slope.attributes.position.getZ(i) / 2]).flat(), 2)), slope.attributes.uv);
  for (const sgn of [1, -1]) { const o = mesh(slope, roofTex, 0, RY, 0); o.scale.z = sgn; g.add(o); }
  const eave = bentBeam(RW + 0.1, 0.22, 0.3, 0.5);
  for (const sgn of [1, -1]) g.add(mesh(eave, blk, 0, RY - 0.12, sgn * RD / 2));
  g.add(mesh(rbox(RW - 0.6, 0.34, 0.42, 0.05), blk, 0, RY + RH + 0.02, 0));                                   // the ridge
  for (const sx of [-1, 1]) { const e = mesh(rbox(0.5, 0.6, 0.5, 0.08), blk, sx * (RW / 2 - 0.35), RY + RH + 0.15, 0); e.rotation.z = sx * 0.15; g.add(e); }
  const gab = geo('shGable', () => { const sh = new THREE.Shape(); sh.moveTo(-RD / 2 + 0.6, 0); sh.lineTo(0, RH - 0.25); sh.lineTo(RD / 2 - 0.6, 0); sh.closePath(); return new THREE.ShapeGeometry(sh).rotateY(Math.PI / 2); });
  for (const sx of [-1, 1]) { g.add(mesh(gab, white, sx * (W / 2 + 0.05), RY - 0.15, 0, false)); g.add(mesh(rbox(0.1, 0.18, RD - 1.2, 0.01), red, sx * (W / 2 + 0.08), RY + 0.05, 0, false)); }
  // the straw rope with paper zigzags, the bells and their ropes, the offering box
  const ropeC = new THREE.CatmullRomCurve3([new THREE.Vector3(-W / 2 + 0.3, F + PH - 0.45, D / 2 + 0.05), new THREE.Vector3(0, F + PH - 0.85, D / 2 + 0.12), new THREE.Vector3(W / 2 - 0.3, F + PH - 0.45, D / 2 + 0.05)]);
  g.add(mesh(new THREE.TubeGeometry(ropeC, 40, 0.11, 10), mat(0xc8b27a, { r: 0.95 }), 0, 0, 0, false));
  const zig = geo('shide', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); for (let k = 0; k < 4; k++) { sh.lineTo(0.09 * (k % 2 ? 0 : 1), -0.12 * (k + 1)); } sh.lineTo(0.06, -0.52); sh.lineTo(0.12, -0.48); for (let k = 3; k >= 0; k--) sh.lineTo(0.09 * (k % 2 ? 0 : 1) + 0.07, -0.12 * k - 0.02); sh.closePath(); return new THREE.ShapeGeometry(sh); });
  for (let k = 0; k < 5; k++) { const t = 0.12 + k * 0.19, pt = ropeC.getPointAt(t); g.add(mesh(zig, mat(0xffffff, { r: 0.7, side: THREE.DoubleSide }), pt.x - 0.06, pt.y - 0.05, pt.z + 0.08, false)); }
  for (const sx of [-0.55, 0.55]) { const bell = mesh(sphere(14), gold, sx, F + PH - 0.62, D / 2 + 0.3, false); bell.scale.setScalar(0.17); g.add(bell);
    const rc = new THREE.CatmullRomCurve3([new THREE.Vector3(sx, F + PH - 0.75, D / 2 + 0.32), new THREE.Vector3(sx + 0.03, F + 1.2, D / 2 + 0.36), new THREE.Vector3(sx, F + 0.3, D / 2 + 0.4)]);
    g.add(mesh(new THREE.TubeGeometry(rc, 20, 0.05, 8), MATS.get('suzuRope') || (MATS.set('suzuRope', new THREE.MeshStandardMaterial({ roughness: 0.8, map: rep(canvasTex(32, 128, (c, w, h) => { for (let j = 0; j < h; j += 16) { c.fillStyle = (j / 16) % 2 ? '#d8283a' : '#f8f4ee'; c.beginPath(); c.moveTo(0, j); c.lineTo(w, j + 10); c.lineTo(w, j + 26); c.lineTo(0, j + 16); c.fill(); } })) })), MATS.get('suzuRope')), 0, 0, 0, false)); }
  const box = new THREE.Group(); box.position.set(0, 0.45, D / 2 + 1.55); g.add(box);
  box.add(mesh(rbox(1.5, 0.6, 0.7, 0.02), wood, 0, 0.3, 0)); for (let k = 0; k < 6; k++) box.add(mesh(rbox(1.4, 0.04, 0.05, 0.01), mat(0x7a5236, { r: 0.6 }), 0, 0.61, -0.25 + k * 0.1, false));
  box.add(mesh(rbox(0.6, 0.18, 0.02, 0.01), gold, 0, 0.35, 0.36, false));
  return { g, w: W + 1.4, d: D + 3.4, h: RY + RH + 0.5, kind: 'shrinehall', react() { tween(0.6, k => { g.children.forEach(o => { if (o.geometry && o.geometry.type === 'SphereGeometry') o.rotation.z = Math.sin(k * Math.PI * 4) * 0.25 * (1 - k); }); }); } };
}
// a run of red fence (the shrine's tamagaki): square posts, two rails
function makeRedFence(L) {
  const g = new THREE.Group(), m = mat(0xd04a32, { r: 0.6 }), n = Math.max(2, Math.round(L / 0.5));
  for (let i = 0; i <= n; i++) g.add(mesh(rbox(0.12, 1.1, 0.12, 0.02), m, -L / 2 + i * L / n, 0.55, 0));
  for (const y of [0.25, 0.95]) g.add(mesh(rbox(L, 0.1, 0.1, 0.02), m, 0, y, 0));
  return { g, w: L, d: 0.3, h: 1.15, kind: 'redfence' };
}
// the pod (the film, bars 91-98: her father builds it in a dark hangar; she and the bear go up in it): a white
// rounded capsule, a dark band of window, ribs, lights at its foot; open: its hatch up
function makePod(r, open = false) {
  const g = new THREE.Group(), shell = mat(0xe6eaee, { r: 0.35, m: 0.2 }), dark = mat(0x1a2230, { r: 0.2, m: 0.4 }), cy = new THREE.MeshBasicMaterial({ color: 0x7ff6ff, toneMapped: false });
  const body = mesh(sphere(32), shell, 0, 1.7, 0); body.scale.set(1.5, 1.9, 1.5); g.add(body);
  const win = mesh(sphere(32), dark, 0, 2.2, 0.32); win.scale.set(1.2, 0.7, 1.24); g.add(win);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, rb = mesh(rbox(0.12, 3.2, 0.12, 0.04), mat(0xb8c0c8, { r: 0.3, m: 0.6 }), Math.cos(a) * 1.4, 1.7, Math.sin(a) * 1.4); rb.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(rb); }
  const ring = mesh(new THREE.TorusGeometry(1.45, 0.06, 8, 48), cy, 0, 0.45, 0, false); ring.rotation.x = Math.PI / 2; g.add(ring);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28 + 0.4; const l = mesh(rbox(0.3, 0.9, 0.3, 0.06), mat(0x3a4250, { r: 0.4, m: 0.5 }), Math.cos(a) * 1.25, 0.3, Math.sin(a) * 1.25); g.add(l); }
  const gl = glow(0x7ff6ff, 6, 0.35); gl.position.y = 0.6; g.add(gl);
  return { g, w: 3.2, d: 3.2, h: 3.8, kind: 'pod', ring, gl, react() { tween(0.6, k => { gl.material.opacity = 0.35 + 0.5 * Math.exp(-4 * k); }); } };
}
// scaffolding round the pod: tubes and boards, in two storeys
function makeScaffold(r, W = 3, D = 1.6, H = 4.2) {
  const g = new THREE.Group(), tm = mat(0x8a9098, { r: 0.4, m: 0.6 }), bd = mat(0xa07a4a, { r: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(cyl(0.04, 0.04, H, 6), tm, sx * W / 2, H / 2, sz * D / 2));
  for (const y of [H * 0.5, H]) { for (const sz of [-1, 1]) { const b = mesh(cyl(0.035, 0.035, W, 6), tm, 0, y, sz * D / 2); b.rotation.z = Math.PI / 2; g.add(b); } for (const sx of [-1, 1]) { const b = mesh(cyl(0.035, 0.035, D, 6), tm, sx * W / 2, y, 0); b.rotation.x = Math.PI / 2; g.add(b); }
    g.add(mesh(rbox(W, 0.05, D * 0.9, 0.01), bd, 0, y - 0.05, 0)); }
  const dg = mesh(cyl(0.03, 0.03, Math.hypot(W, H * 0.5), 6), tm, 0, H * 0.25, D / 2); dg.rotation.z = Math.atan2(W, H * 0.5); g.add(dg);
  return { g, w: W + 0.2, d: D + 0.2, h: H, kind: 'scaffold' };
}
// a work lamp on a tripod: a caged amber lamp, its light on the floor (the hangar's only light)
function makeWorkLamp(r) {
  const g = new THREE.Group(), m = mat(0x2a2a2a, { r: 0.5, m: 0.5 }), H = 1.7 + r() * 0.5;
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28, l = mesh(cyl(0.025, 0.025, H, 5), m, Math.cos(a) * 0.25, H / 2, Math.sin(a) * 0.25); l.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14); g.add(l); }
  const hd = new THREE.Group(); hd.position.y = H; hd.rotation.x = 0.5; g.add(hd);
  hd.add(mesh(cyl(0.2, 0.26, 0.28, 12, true), m, 0, 0, 0)); const bulb = mesh(sphere(10), new THREE.MeshBasicMaterial({ color: 0xffd090, toneMapped: false }), 0, -0.05, 0, false); bulb.scale.setScalar(0.13); hd.add(bulb);
  const gl = glow(0xffb860, 3.2, 0.55); gl.position.y = H; g.add(gl);
  return { g, w: 0.8, d: 0.8, h: H + 0.3, kind: 'worklamp', react() { tween(0.35, k => { gl.material.opacity = 0.55 + 0.4 * Math.sin(Math.PI * k); }); } };
}
// crates and drums stacked by the walls
// ---- round 18 (Jerry 2026-12-21 04:54: more elements and detail): a few more finished pieces for the rooms of bars 77-92
function makeSofa(r, col = 0x6f8f6a) {         // a deep three-seat sofa: plinth, three seat cushions, back cushions, rolled arms
  const g = new THREE.Group(), fab = mat(col, { r: 0.92 }), dark = mat(new THREE.Color(col).multiplyScalar(0.8).getHex(), { r: 0.95 }), leg = mat(0x4a3424, { r: 0.6 });
  g.add(mesh(rbox(3.0, 0.32, 1.1, 0.1), dark, 0, 0.34, 0));
  for (let i = 0; i < 3; i++) { g.add(mesh(rbox(0.92, 0.22, 0.9, 0.1), fab, -0.95 + i * 0.95, 0.6, 0.08)); g.add(mesh(rbox(0.9, 0.62, 0.26, 0.12), fab, -0.95 + i * 0.95, 0.96, -0.4)); }
  for (const sx of [-1, 1]) { const a = mesh(cyl(0.2, 0.2, 1.1, 14), fab, sx * 1.52, 0.72, 0); a.rotation.x = Math.PI / 2; g.add(a); g.add(mesh(rbox(0.36, 0.5, 1.1, 0.08), dark, sx * 1.52, 0.42, 0)); }
  for (const sx of [-1.35, 1.35]) for (const sz of [-0.42, 0.42]) g.add(mesh(cyl(0.04, 0.03, 0.18, 6), leg, sx, 0.09, sz, false));
  const pil = mesh(rbox(0.5, 0.42, 0.16, 0.08), mat([0xe8c8b0, 0xd88a8a, 0xf0e0c0][Math.floor(r() * 3)], { r: 0.9 }), 1.0, 0.95, -0.2); pil.rotation.set(-0.3, 0.3, 0.12); g.add(pil);
  return { g, w: 3.3, d: 1.3, h: 1.3, kind: 'sofa', react() { tween(0.4, k => { pil.position.y = 0.95 + Math.sin(Math.PI * k) * 0.14; }); } };
}
function makeFireplace(r) {                    // brick chimney breast, a mantel with stockings and a garland, a fire glowing in it
  const g = new THREE.Group(), brickT = canvasTex(128, 128, (c, W) => { c.fillStyle = '#8a4a3a'; c.fillRect(0, 0, W, W); const R = rng(5);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 0.85 + R() * 0.3; c.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(98 * v)},${Math.round(76 * v)})`; c.fillRect(x * 32 + (y % 2) * 16 + 2, y * 16 + 2, 28, 12); } });
  brickT.wrapS = brickT.wrapT = THREE.RepeatWrapping; brickT.repeat.set(2, 2.4);
  const bm = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.95 }), wood = mat(0x6a4630, { r: 0.6 }), soot = mat(0x1a1210, { r: 1 });
  g.add(mesh(rbox(2.8, 3.2, 0.8, 0.04), bm, 0, 1.6, -0.1));
  g.add(mesh(rbox(1.3, 1.1, 0.5, 0.04), soot, 0, 0.62, 0.12, false));
  g.add(mesh(rbox(3.1, 0.14, 0.62, 0.04), wood, 0, 1.42, 0.12)); g.add(mesh(rbox(2.9, 0.1, 1.0, 0.03), mat(0x8a8078, { r: 0.8 }), 0, 0.05, 0.35));
  const flames = [], fm = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 5; i++) { const f = mesh(new THREE.ConeGeometry(0.11, 0.42, 8), fm, -0.36 + i * 0.18, 0.4, 0.2, false); flames.push(f); g.add(f); }
  for (let i = 0; i < 3; i++) { const l = mesh(cyl(0.07, 0.07, 0.8, 8), mat(0x5a3a24, { r: 0.9 }), 0, 0.18 + (i === 2 ? 0.12 : 0), 0.2 + (i - 1) * 0.06); l.rotation.z = Math.PI / 2 + (i - 1) * 0.3; g.add(l); }
  const gl = glow(0xff9a40, 2.6, 0.7); gl.position.set(0, 0.5, 0.45); g.add(gl);
  const SC = [0xc8323a, 0x2e7a4a, 0xf0e6d8];
  for (let i = 0; i < 3; i++) { const st = new THREE.Group(), c = mat(SC[i], { r: 0.9 }); st.add(mesh(rbox(0.26, 0.42, 0.12, 0.05), c, 0, -0.21, 0)); st.add(mesh(rbox(0.36, 0.14, 0.12, 0.05), c, 0.06, -0.44, 0));
    st.add(mesh(rbox(0.3, 0.09, 0.14, 0.04), mat(0xf6f2ea, { r: 1 }), 0, -0.02, 0)); st.position.set(-0.8 + i * 0.8, 1.36, 0.45); g.add(st); }
  for (let i = 0; i < 11; i++) { const b = mesh(sphere(8), mat(0x3a6a40, { r: 0.9 }), -1.4 + i * 0.28, 1.56 + Math.sin(i * 1.3) * 0.03, 0.2); b.scale.set(0.2, 0.14, 0.16); g.add(b);
    if (i % 2) { const bb = mesh(sphere(8), mat([0xd8323a, 0xf0c040][i % 4 === 1 ? 0 : 1], { r: 0.35, m: 0.3 }), -1.4 + i * 0.28, 1.5, 0.32, false); bb.scale.setScalar(0.06); g.add(bb); } }
  const clk = mesh(rbox(0.4, 0.5, 0.2, 0.08), mat(0xe8d8b0, { r: 0.5 }), 0.9, 1.74, 0.08); g.add(clk);
  return { g, w: 3.1, d: 1.1, h: 3.2, kind: 'fireplace', update(t) { flames.forEach((f, i) => { f.scale.set(1, 0.8 + 0.35 * Math.abs(Math.sin(t * 7 + i * 1.7)), 1); }); gl.material.opacity = 0.6 + 0.15 * Math.sin(t * 9); },
    react() { tween(0.5, k => { gl.scale.setScalar(2.6 * (1 + 0.5 * Math.sin(Math.PI * k))); }); } };
}
function makeTrainTrack(r) {                   // a toy train on an oval of wooden track, going round
  const g = new THREE.Group(), RX = 1.7, RZ = 1.0, tr = mat(0xc8a070, { r: 0.7 });
  const curve = (u) => new THREE.Vector3(Math.cos(u) * RX, 0, Math.sin(u) * RZ);
  for (const off of [-0.12, 0.12]) { const pts = []; for (let i = 0; i <= 64; i++) { const u = i / 64 * 6.283, p = curve(u), n = new THREE.Vector3(Math.cos(u) / RX, 0, Math.sin(u) / RZ).normalize(); pts.push(p.addScaledVector(n, off)); }
    const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.05, 5, true), tr, 0, 0.05, 0, false); g.add(t); }
  for (let i = 0; i < 26; i++) { const u = i / 26 * 6.283, p = curve(u), sl = mesh(rbox(0.1, 0.04, 0.4, 0.01), mat(0x9a7a54, { r: 0.8 }), p.x, 0.02, p.z, false); sl.rotation.y = -Math.atan2(Math.cos(u) * RZ, -Math.sin(u) * RX); g.add(sl); }
  const cars = [], CC = [0xd84a3a, 0x3a6ad8, 0xf0c040, 0x4a9a5a];
  for (let i = 0; i < 4; i++) { const c = new THREE.Group(), m = mat(CC[i], { r: 0.45 }); c.add(mesh(rbox(0.36, 0.22, 0.24, 0.05), m, 0, 0.17, 0));
    if (!i) { c.add(mesh(rbox(0.16, 0.18, 0.24, 0.04), m, -0.1, 0.36, 0)); c.add(mesh(cyl(0.05, 0.06, 0.16, 8), mat(0x2a2a2a, { r: 0.5 }), 0.1, 0.36, 0)); }
    for (const sx of [-0.11, 0.11]) for (const sz of [-0.13, 0.13]) { const w = mesh(cyl(0.06, 0.06, 0.03, 10), mat(0x2a2a2a, { r: 0.6 }), sx, 0.06, sz, false); w.rotation.x = Math.PI / 2; c.add(w); }
    g.add(c); cars.push(c); }
  let sp = 0.4, ph = r() * 6;
  return { g, w: 3.8, d: 2.4, h: 0.6, kind: 'train', update(t, dt) { ph += (dt || 0.016) * sp; sp += (0.4 - sp) * 0.02;
      cars.forEach((c, i) => { const u = ph - i * 0.36, p = curve(u); c.position.set(p.x, 0.04, p.z); c.rotation.y = -Math.atan2(Math.cos(u) * RZ, -Math.sin(u) * RX); }); },
    react() { sp = 2.2; } };
}
function makeRocketPart(r) { return buildRocketPart(r, { mesh, mat, rbox, tween }); }   // (rebuilt by Fable: models_fable.js)
function makeToolCart(r) { return buildToolCart(r, { mesh, mat, rbox, tween }); }   // (rebuilt by Fable: models_fable.js)
function makeCrate(r) {
  const g = new THREE.Group(), n = 1 + Math.floor(r() * 3), wd = mat([0x8a6a44, 0x7a5e3c, 0x5a6a5a][Math.floor(r() * 3)], { r: 0.8 }), body = new THREE.Group(); g.add(body);
  for (let i = 0; i < n; i++) { const s = 0.8 + r() * 0.3, c = mesh(rbox(s, s * 0.8, s, 0.04), wd, (r() - 0.5) * 0.3 + (i === 1 ? 0.9 : 0), i === 2 ? 0.9 : s * 0.4, (r() - 0.5) * 0.3); c.rotation.y = (r() - 0.5) * 0.4; body.add(c);
    for (const dy of [-0.25, 0.25]) body.add(mesh(rbox(s + 0.02, 0.06, s + 0.02, 0.01), mat(0x3a3028, { r: 0.7 }), c.position.x, c.position.y + dy * s * 0.8, c.position.z, false)); }
  return { g, w: 2.0, d: 1.2, h: 1.6, kind: 'crate', react() { tween(0.35, k => { body.position.y = Math.sin(Math.PI * k) * 0.18; }); } };
}
function makeDrum(r) {
  const g = new THREE.Group(), m = mat([0x3a6ad8, 0xd8452e, 0x4a8a5a][Math.floor(r() * 3)], { r: 0.45, m: 0.3 }), body = mesh(cyl(0.34, 0.34, 0.95, 16), m, 0, 0.48, 0); g.add(body);
  for (const y of [0.2, 0.75]) g.add(mesh(cyl(0.35, 0.35, 0.04, 16), mat(0x222222, { r: 0.5 }), 0, y, 0, false));
  return { g, w: 0.8, d: 0.8, h: 1.0, kind: 'drum', react() { tween(0.35, k => { body.rotation.z = Math.sin(Math.PI * k * 2) * 0.1 * (1 - k); }); } };
}
// a floating screen of her tablet's world (the film, bars 100-110: windows with rounded icons, pale on dark):
// a soft glass panel, icons in pastel squares; on the tap its icons pop
const ICONT = [];
function iconTex(k) {
  return ICONT[k] || (ICONT[k] = canvasTex(256, 176, (g, W, H) => {
    const r = rng(9100 + k); g.clearRect(0, 0, W, H);
    const rr = (x, y, w, h, R) => { g.beginPath(); g.moveTo(x + R, y); g.arcTo(x + w, y, x + w, y + h, R); g.arcTo(x + w, y + h, x, y + h, R); g.arcTo(x, y + h, x, y, R); g.arcTo(x, y, x + w, y, R); g.closePath(); };
    g.fillStyle = 'rgba(230,240,255,.85)'; rr(4, 4, W - 8, H - 8, 14); g.fill(); g.fillStyle = 'rgba(200,214,240,.9)'; rr(4, 4, W - 8, 22, 12); g.fill();
    for (const [x, c] of [[16, '#ff6a6a'], [32, '#ffc04a'], [48, '#7ad07a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 15, 5, 0, 6.29); g.fill(); }
    const cols = ['#ff8a8a', '#ffb06a', '#ffd86a', '#8ad8a0', '#7ab8ff', '#c49aff', '#ff9ad0'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (r() < 0.8) { const x = 22 + i * 56, y = 46 + j * 60; g.fillStyle = cols[Math.floor(r() * cols.length)]; rr(x, y, 40, 40, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x + 20, y + 20, 8 + r() * 5, 0, 6.29); g.fill(); }
  }));
}
function makeScreen(r) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = new THREE.MeshBasicMaterial({ map: iconTex(Math.floor(r() * 8)), transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, color: 0xdde8ff });
  const W = 1.6 + r() * 1.2, H = W * 0.68, s = mesh(new THREE.PlaneGeometry(W, H), m, 0, 0, 0, false); s.renderOrder = 6; body.add(s);
  const gl = glow(0x9ab8ff, W * 1.6, 0.25); gl.position.z = -0.05; body.add(gl);
  body.position.y = 1.1 + r() * 1.2; body.rotation.set(-0.5 - r() * 0.3, (r() - 0.5) * 0.6, (r() - 0.5) * 0.2);
  const ph = r() * 6.28;
  return { g, w: W * 0.8, d: 0.5, h: body.position.y + H / 2, kind: 'screen', hang: false, body, ph, react() { tween(0.5, k => { const a = Math.exp(-5 * k); m.color.setRGB(0.87 + 0.13 * a, 0.91 + 0.09 * a, 1); body.scale.setScalar(1 + 0.12 * a); gl.material.opacity = 0.25 + 0.5 * a; }); } };
}
// a little cyan beacon on the pod's pad (on the tap it flashes)
function makeBeacon(r) {
  const g = new THREE.Group(), m = mat(0x2a323c, { r: 0.4, m: 0.6 }), lm = new THREE.MeshBasicMaterial({ color: 0x7ff6ff, toneMapped: false });
  g.add(mesh(cyl(0.18, 0.24, 0.5, 10), m, 0, 0.25, 0)); const l = mesh(cyl(0.12, 0.12, 0.2, 10), lm, 0, 0.6, 0, false); g.add(l);
  const gl = glow(0x7ff6ff, 1.8, 0.5); gl.position.y = 0.65; g.add(gl);
  return { g, w: 0.6, d: 0.6, h: 0.8, kind: 'beacon', react() { tween(0.4, k => { gl.material.opacity = 0.5 + 0.5 * Math.exp(-5 * k); gl.scale.setScalar(1.8 * (1 + Math.exp(-5 * k))); }); } };
}
// a dark broken rock on the hill under the red sky, a few dry grass stems round it
function makeHillRock(r) { const g = new THREE.Group(), s = 0.7 + r() * 1.3, rk = new THREE.Group(); g.add(rk);
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) { const m = mesh(stoneGeo(Math.floor(r() * 9000), 4 + Math.floor(r() * 3), 0.16, 3), softMatV([0x3a2c34, 0x4a3840, 0x2e2630][i % 3]), (i ? (r() - 0.5) * s * 1.6 : 0), s * (i ? 0.25 : 0.5), (i ? (r() - 0.5) * s * 1.6 : 0)); m.scale.set(s * (i ? 0.55 : 1.25), s * (i ? 0.45 : 0.85), s * (i ? 0.55 : 1)); m.rotation.y = r() * 6; rk.add(m); }
  for (let i = 0; i < 5; i++) { const st = mesh(stemGeo(), flatMat(0x4a5a3a), (r() - 0.5) * s * 2.4, 0, (r() - 0.5) * s * 2.4, false); st.scale.set(1.2, 0.3 + r() * 0.4, 1.2); g.add(st); }
  return { g, w: 2.4 * s, d: 2.4 * s, h: 1.4 * s, kind: 'hrock', react() { tween(0.4, k => { rk.position.y = Math.sin(Math.PI * k) * 0.3; }); } }; }
// the pod's inside (bars 117-121): a console of screens, slanted to her, blue light; cables out of its back
function makeConsole(r) {
  const g = new THREE.Group(), dk = mat(0x121722, { r: 0.35, m: 0.6 }), edge = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, toneMapped: false }), W = 1.8 + r() * 1.2;
  g.add(mesh(rbox(W, 0.8, 1.0, 0.08), dk, 0, 0.4, 0)); const top = new THREE.Group(); top.position.set(0, 0.85, 0.05); top.rotation.x = -0.75; g.add(top);
  top.add(mesh(rbox(W, 0.08, 1.0, 0.03), dk, 0, 0, 0));
  const sm = new THREE.MeshBasicMaterial({ map: screenTex(Math.floor(r() * 4)), toneMapped: false, color: new THREE.Color(1.8, 2.4, 3.2) }), sc0 = mesh(new THREE.PlaneGeometry(W * 0.9, 0.82), sm, 0, 0.05, 0, false); sc0.rotation.x = -Math.PI / 2; top.add(sc0);
  for (const s of [-1, 1]) top.add(mesh(rbox(0.03, 0.03, 1.0, 0.01), edge, s * W / 2, 0.05, 0, false));
  const back = mesh(rbox(W * 0.8, 0.9, 0.08, 0.03), dk, 0, 1.4, -0.45); back.rotation.x = 0.2; g.add(back);
  const s2 = new THREE.MeshBasicMaterial({ map: screenTex(4 + Math.floor(r() * 3)), toneMapped: false, color: new THREE.Color(1.6, 2.2, 3.0) }), sc2 = mesh(new THREE.PlaneGeometry(W * 0.74, 0.78), s2, 0, 1.4, -0.4, false); sc2.rotation.x = 0.2; g.add(sc2);
  const gl = glow(0x4aa8ff, W * 2.2, 0.35); gl.position.set(0, 1.1, 0.2); g.add(gl);
  for (let i = 0; i < 3; i++) { const c = mesh(cableGeo(Math.floor(r() * 9), 2 + r() * 2), mat([0x101418, 0x6a1a20, 0x1a2a4a][i]), (r() - 0.5) * W, 0, -0.6, false); c.rotation.y = Math.PI + (r() - 0.5); g.add(c); }
  return { g, w: W + 0.2, d: 1.4, h: 1.9, kind: 'console', react() { tween(0.45, k => { const a = Math.exp(-5 * k); sm.color.setRGB(1.8 + 1.2 * a, 2.4 + 0.8 * a, 3.2); gl.material.opacity = 0.35 + 0.4 * a; }); } };
}
// the pod's wall: a great curved screen of blue light in a dark frame, standing on its arm, strips of light along it
function makePodWall(r) {
  const g = new THREE.Group(), dk = mat(0x141a26, { r: 0.35, m: 0.6, side: THREE.DoubleSide }), W = 3.0 + r() * 1.4, H = 1.8 + r() * 0.6, Y0 = 1.3 + r() * 0.8, lm = new THREE.MeshBasicMaterial({ color: 0x5ac0ff, toneMapped: false });
  const R0 = 4, th = W / R0, arc = (rad, w, h, m) => mesh(new THREE.CylinderGeometry(rad, rad, h, 16, 1, true, Math.PI - th / 2 * w, th * w), m, 0, Y0 + H / 2, R0, false);
  g.add(arc(R0 + 0.06, 1.06, H + 0.24, dk));
  const sm = new THREE.MeshBasicMaterial({ map: screenTex(Math.floor(r() * 7)), toneMapped: false, color: new THREE.Color(1.6, 2.2, 3.0), side: THREE.DoubleSide, transparent: true, opacity: 0.95 }); g.add(arc(R0, 1, H, sm));
  for (const dy of [-1, 1]) { const st = arc(R0 - 0.02, 1.04, 0.035, lm); st.position.y += dy * (H / 2 + 0.08); g.add(st); }
  g.add(mesh(rbox(0.22, Y0, 0.3, 0.05), dk, 0, Y0 / 2, -0.1)); g.add(mesh(rbox(1.0, 0.12, 0.7, 0.05), dk, 0, 0.06, -0.1));
  const gl = glow(0x4aa8ff, W * 1.6, 0.3); gl.position.set(0, Y0 + H / 2, 0.4); g.add(gl);
  return { g, w: W, d: 1.2, h: Y0 + H + 0.2, kind: 'podwall', react() { tween(0.45, k => { const a = Math.exp(-5 * k); sm.color.setRGB(1.6 + 1.2 * a, 2.2 + 0.8 * a, 3.0); gl.material.opacity = 0.3 + 0.4 * a; }); } };
}
// a little star fallen on the path of light (the stars): a glowing five-pointed thing, turning slowly
function makeStarlet(r) {
  const g = new THREE.Group(), sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, R = i % 2 ? 0.16 : 0.4; i ? sh.lineTo(Math.cos(a) * R, Math.sin(a) * R) : sh.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
  const st = mesh(geo('starlet', () => new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).translate(0, 0, -0.06)), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false }), 0, 0.7, 0, false);
  g.add(st); const gl = glow(0xfff0b0, 2.0, 0.55); gl.position.y = 0.7; g.add(gl);
  return { g, w: 0.8, d: 0.8, h: 1.2, kind: 'starlet', st, react() { tween(0.5, k => { st.scale.setScalar(1 + 0.5 * Math.sin(Math.PI * k)); gl.material.opacity = 0.55 + 0.4 * Math.sin(Math.PI * k); }); } };
}
// a small hand-drawn "photo" of a memory, white border (no faces: sky, sea, a tree, the sun; the film's photos drift in the petals)
const PHOTOT = [];
function photoTex(k) {
  return PHOTOT[k] || (PHOTOT[k] = canvasTex(128, 112, (g, W, H) => {
    const r = rng(9300 + k); g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, W, H);
    const sky = ['#9fd0f4', '#f4c08a', '#c8b4f0', '#a8e0d0'][k % 4], gr = g.createLinearGradient(0, 8, 0, 86); gr.addColorStop(0, sky); gr.addColorStop(1, '#fff4e4'); g.fillStyle = gr; g.fillRect(8, 8, W - 16, 78);
    g.fillStyle = ['#6aa85a', '#4a8ac8', '#d89a6a', '#8ac87a'][(k + 1) % 4]; g.beginPath(); g.moveTo(8, 86); for (let x = 8; x <= W - 8; x += 8) g.lineTo(x, 66 + Math.sin(x * 0.07 + k) * 6 + r() * 3); g.lineTo(W - 8, 86); g.fill();
    g.fillStyle = 'rgba(255,250,220,.9)'; g.beginPath(); g.arc(28 + r() * 70, 26 + r() * 16, 7, 0, 6.29); g.fill();
    if (k % 3 === 0) { g.fillStyle = '#5a3a2a'; g.fillRect(70, 46, 4, 22); g.fillStyle = '#5a9a4a'; g.beginPath(); g.arc(72, 42, 12, 0, 6.29); g.fill(); }
  }));
}

export class World {
  constructor(scene, P, { startBeat = -2, endBeat = 64, gems = [], crowns = [], low = false, occ = false } = {}) {
    this.scene = scene; this.P = P; this.endBeat = endBeat; this.low = low; this.occ = occ; LOOKCFG.low = low;
    this.root = new THREE.Group(); scene.add(this.root);
    this.props = []; this.boxes = []; this.events = []; this.ev = 0; this.updaters = [];
    this.cornerProp = new Map(); this.uniqueMats = []; this.trees = [];
    this.realObjs = Object.fromEntries(REALZ.map(q => [q[0], []])); this.cutProps = {};     // bars 57-64: what each cut shows, and what it takes away
    this.r = rng(20261216);
    for (const [n, c] of [['cave', CAVE], ['aurora', AURORA], ['bath', BATH], ['bw', BW], ['dusk', DUSK], ['sky', SKY], ['street', DRAW], ['pixel', PIXEL], ['washi', WASHI], ['sakura', SAKURA], ['white', WSPACE], ['petal', PETAL], ['park', PARK], ['nurse', NURSE], ['lab', LAB], ['home', HOME], ['shrine', SHRINE], ['hangar', HANGAR], ['hill', HILL], ['launch', LAUNCH], ['void', VOID], ['isle', ISLE], ['stars', STARS]]) this.sweepSet(n, c);
    this.t = 0;
    this.lights();
    this.domePlan();
    this.floor();
    this.sky();
    this.scatter();
    this.dress();
    this.gems = gems.map(gm => {
      const p = this.posAt(gm.beat), o = makeGem(); o.g.position.set(p.x, yAt(P, gm.beat), p.z); this.root.add(o.g);
      return { ...gm, ...o, taken: false };
    });
    this.crowns = crowns.map(cr => {
      const p = this.posAt(cr.beat), o = makeCrown(); o.g.position.set(p.x, yAt(P, cr.beat), p.z); this.root.add(o.g);
      return { ...cr, ...o, taken: false };
    });
    this.events.sort((a, b) => a.beat - b.beat);
    // who comes in and who goes at each change of scene (see sweepUpdate)
    const RO = this.realObjs, RF = this.realFloor || {}, CP = this.cutProps;
    REALZ.forEach(([n, , z], i) => {       // each place comes in with its front and goes with the next one's (its floor, its things, its corner pieces)
      const nx = REALZ[i + 1]; this.clipTo(n, RO[n], 'new'); this.clipTo(n, RF[z] || [], 'new');
      if (nx) { this.clipTo(nx[0], RO[n], 'old'); this.clipTo(nx[0], RF[z] || [], 'old'); this.clipTo(nx[0], (CP[n] || []).map(p => p.g), 'old'); }
    });
    this.clipTo('bath', (CP.cliff || []).map(p => p.g), 'old');
    this.clipTo('bath', [...(this.cliffObjs || []), ...(this.iceFloor || []), ...(this.mtns || [])], 'old');
    this.clipTo('aurora', this.auroraObjs || [], 'new');
    this.applyClips();
    this.skipTo(startBeat);
    lookScene(this.root);          // the film's finish over everything (look.js); again now and then for what comes later
  }
  posAt(beat) {
    const P = this.P; let i = 0; while (i < P.length - 2 && P[i + 1].beat <= beat) i++;
    const p = P[i], s = (beat - p.beat) * MPB; return p.dir === 'A' ? { x: p.x + s, z: p.z } : { x: p.x, z: p.z + s };
  }
  zone(beat) { return beat < DOME ? 'room' : beat < SOIL ? 'dome' : beat < CANYON ? 'soil' : beat < SNOW ? 'canyon' : beat < CAVE ? 'snow' : beat < AURORA ? 'cave' : beat < MEADOW ? 'aurora' : beat < BAMBOO ? 'meadow' : beat < CLIFF ? 'bamboo' : beat < BATH ? 'cliff' : beat < BW ? 'bath' : beat < DUSK ? 'bw' : beat < SKY ? 'dusk' : beat < DRAW ? 'sky' : beat < WASHI ? 'street' : beat < SAKURA ? 'washi' : beat < WSPACE ? 'sakura' : beat < PARK ? 'white' : realOf(beat)[0]; }

  // ------------------------------------------------------------ light and air
  lights() {
    const hemi = this.hemi = new THREE.HemisphereLight(0xf3dccb, 0x6a4a52, 1.1); this.root.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffd3a0, 2.4);
    sun.castShadow = true; const S = this.low ? 1024 : 2048; sun.shadow.mapSize.set(S, S);
    const c = sun.shadow.camera; c.left = -30; c.right = 30; c.top = 30; c.bottom = -30; c.near = 1; c.far = 120;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
    this.root.add(sun, sun.target);
    // at night a warm pool of lamplight travels with the line
    this.pool = new THREE.PointLight(0xffb062, 0, 17, 1.7); this.root.add(this.pool);
  }
  // the light of each place, and how it turns into the next. Keys are held between the phrases and blend over the
  // last bar of each one (eased), so a change of scene is a change of light that finishes on the downbeat.
  // sun: [colour, intensity, x, z] (x, z: where the sun stands relative to the line, at height 34)
  palette(beat) {
    const K = this._pal || (this._pal = stretchCuts([
      // bars 1-4: morning in her room
      { b: -99, sun: [0xffd6a6, 3.1, -16, -26], hs: 0xf5e2d6, hg: 0x6c5272, hi: 0.78, bg: 0xeed9cf, cloud: [0xfff3ea, 0.9], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xfaf4ff, stars: 0, win: 0.22, bloom: 0.5, aces: 0.35, sat: 0.9 },
      { b: 12, sun: [0xffcf9c, 3.0, -16, -26], hs: 0xf2d9cc, hg: 0x6c5272, hi: 0.76, bg: 0xeccfc4, cloud: [0xffeee4, 0.9], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xfaf4ff, stars: 0, win: 0.2, bloom: 0.5, aces: 0.35, sat: 0.9 },
      { b: 19.2, sun: [0xffd6a8, 3.05, -16, -26], hs: 0xf2dccf, hg: 0x6c5272, hi: 0.78, bg: 0xecd3c8, cloud: [0xffefe6, 0.9], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xfaf4ff, stars: 0, win: 0.24, bloom: 0.5, aces: 0.35, sat: 0.9 },
      // bars 6-12: the walls break into pixels over bar 6, and her room is a glass room high in the sky: pale blue
      // daylight, white clouds below (the film, bars 6-12; Jerry 2026-12-17: the dark night of round 4 was the wrong colour)
      { b: 23.5, sun: [0xffeccd, 3.7, -22, -26], hs: 0xcfe0ff, hg: 0x6f7896, hi: 0.66, bg: 0xb6d8f2, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf6f0ea, df: 0xf6f8fc, stars: 0, win: 0, bloom: 0.5, aces: 0.4, sat: 1.0 },
      { b: 42, sun: [0xffeccd, 3.7, -22, -26], hs: 0xcfe0ff, hg: 0x6f7896, hi: 0.66, bg: 0xbcdcf2, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf6f0ea, df: 0xf6f8fc, stars: 0, win: 0, bloom: 0.5, aces: 0.4, sat: 1.0 },
      // bars 12-16: the far hills traced in light, olive slabs flying in and piling up under a pale blue sky with white
      // clouds; then the bleach: everything cream, a haze rising, the light pillar, white (the film, bars 12-16)
      { b: 46, sun: [0xffe8c6, 3.6, 24, -18], hs: 0xcfdcf2, hg: 0x74695a, hi: 0.68, bg: 0xc4daeb, cloud: [0xffffff, 0.9], ex: 1.0, pool: 0, floor: 0xf0e8dc, df: 0xeee8f2, stars: 0, win: 0, bloom: 0.5, aces: 0.45, sat: 0.97, fog: [26, 95] },
      { b: 55.2, sun: [0xffe8c6, 3.6, 24, -18], hs: 0xcfdcf2, hg: 0x74695a, hi: 0.68, bg: 0xc9dcea, cloud: [0xffffff, 0.9], ex: 1.0, pool: 0, floor: 0xf0e8dc, df: 0xeee8f2, stars: 0, win: 0, bloom: 0.5, aces: 0.45, sat: 0.97, fog: [26, 95] },
      { b: 58, sun: [0xfff0dc, 3.5, 26, -24], hs: 0xe2e8f2, hg: 0x847a6c, hi: 0.74, bg: 0xebe8e2, cloud: [0xffffff, 0.9], ex: 1.03, pool: 0, floor: 0xf0e6e2, df: 0xe8e0f2, stars: 0, win: 0, bloom: 0.55, aces: 0.42, sat: 0.92, fog: [18, 80] },
      { b: 62.6, sun: [0xffffff, 3.0, 26, -24], hs: 0xffffff, hg: 0xb8b0a4, hi: 1.1, bg: 0xf6f4f0, cloud: [0xffffff, 0.9], ex: 1.12, pool: 0, floor: 0xf0e6e2, df: 0xe8e0f2, stars: 0, win: 0, bloom: 0.8, aces: 0.4, sat: 0.85, fog: [10, 62] },
      // bars 16.4-19.3 (the film: a white world with the light pillar, then her drawing on the tablet): the canyon to come,
      // seen as a line drawing (post 'sketch', World.fx) in the canyon's own light; colour cuts in on bar 19.4
      { b: 63.6, sun: [0xfff2e0, 3.4, -20, -6], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0xf2f4f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.05, fog: [60, 160] },
      { b: 74.97, sun: [0xfff2e0, 3.4, -20, -6], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0xf2f4f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.05, fog: [60, 160] },
      // bars 19.4-26.3: the canyon
      { b: 75, sun: [0xfff2e0, 3.4, -20, -6], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0x86aee8, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.05 },
      { b: 100, sun: [0xfff0dc, 3.4, -20, -6], hs: 0xa9c8ff, hg: 0x7a4030, hi: 0.95, bg: 0x8ab2ea, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.05 },
      // bars 26.4-27.3: still the canyon, the light turning to late afternoon gold; only a few trees carry snow (Jerry 2026-12-19)
      { b: 104, sun: [0xffbe78, 3.5, -22, -4], hs: 0xd6c6e6, hg: 0x8a4a2c, hi: 0.92, bg: 0xf2bd62, cloud: [0xfff4e4, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.48, sat: 1.08 },
      { b: 106.97, sun: [0xffbe78, 3.5, -22, -4], hs: 0xd6c6e6, hg: 0x8a4a2c, hi: 0.92, bg: 0xf2bd62, cloud: [0xfff4e4, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.48, sat: 1.08 },
      // bars 27.4-29: the icicle cave (a cut): dark navy, the icicles glowing cyan
      { b: 107, sun: [0x8fd8ff, 0.8, -4, -4], hs: 0x3c6f9a, hg: 0x0a1a2c, hi: 0.62, bg: 0x0a1830, cloud: [0x1f4a66, 0.4], ex: 1.08, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.95, aces: 0.2, sat: 1.0 },
      { b: 115.97, sun: [0x8fd8ff, 0.8, -4, -4], hs: 0x3c6f9a, hg: 0x0a1a2c, hi: 0.62, bg: 0x0a1830, cloud: [0x1f4a66, 0.4], ex: 1.08, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.95, aces: 0.2, sat: 1.0 },
      // bars 30-31: the aurora (a cut)
      { b: 116, sun: [0xb0ffe0, 1.1, 10, -20], hs: 0x5788b0, hg: 0x101a2a, hi: 0.74, bg: 0x0b1a2b, cloud: [0x1a3a44, 0.4], ex: 1.06, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0.9, win: 0, bloom: 0.95, aces: 0.2, sat: 1.0 },
      { b: 125.2, sun: [0xa8ffd8, 0.8, 10, -20], hs: 0x3f7a8f, hg: 0x101a2a, hi: 0.65, bg: 0x0b1a2b, cloud: [0x1a3a44, 0.4], ex: 1.06, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0.9, win: 0, bloom: 0.95, aces: 0.2, sat: 1.0 },
      // bar 32 (the film): the sky breaks into white squares (post 'pix'), all white, then a deep blue sky with the sun
      // and towering clouds; the meadow after the crown
      { b: 126.5, sun: [0xffd4a8, 1.9, -36, -18], hs: 0x7ea4d8, hg: 0x2c3c34, hi: 0.8, bg: 0x2c5596, cloud: [0xffffff, 0.6], ex: 1.03, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0.35, win: 0, bloom: 0.75, aces: 0.32, sat: 1.05 },   // dawn: the dark blue lightens, the first warm light
      { b: 127.4, sun: [0xfff6e8, 3.4, -36, -18], hs: 0xc4defc, hg: 0x5f6e3c, hi: 0.95, bg: 0x5f95e4, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.5, sat: 1.12 },
      { b: 127.8, sun: [0xfff6e8, 3.4, -36, -18], hs: 0xc4defc, hg: 0x5f6e3c, hi: 0.95, bg: 0x6a9fe8, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.5, sat: 1.1 },
      { b: 128.6, sun: [0xfff0d8, 3.2, -36, -18], hs: 0xc4defc, hg: 0x5f6e3c, hi: 0.95, bg: 0xcde5f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.08 },
      { b: 139.4, sun: [0xfff0d8, 3.2, -36, -18], hs: 0xc4defc, hg: 0x5f6e3c, hi: 0.95, bg: 0xcde5f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.5, sat: 1.08 },
      // bars 36-38: noon, the sun high over the stones that carry the line up
      { b: 141, sun: [0xfff7ea, 3.6, -40, -24], hs: 0xb2d2fa, hg: 0x56653a, hi: 0.88, bg: 0xbcdaf5, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.38, aces: 0.55, sat: 1.06 },
      { b: 149, sun: [0xfff7ea, 3.6, -40, -24], hs: 0xb2d2fa, hg: 0x56653a, hi: 0.88, bg: 0xbcdaf5, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.38, aces: 0.55, sat: 1.06 },
      // bars 38.3-42: up on the high ground, a golden afternoon at the swing oak
      { b: 152, sun: [0xffc890, 3.0, -42, 10], hs: 0xf0d6bc, hg: 0x6b5434, hi: 0.9, bg: 0xf2d8b8, cloud: [0xffe9d2, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.45, sat: 1.1 },
      { b: 166.5, sun: [0xffc890, 3.0, -42, 10], hs: 0xf0d6bc, hg: 0x6b5434, hi: 0.9, bg: 0xf2d8b8, cloud: [0xffe9d2, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.45, sat: 1.1 },
      // bars 43-44: the lone tree under a deep blue sky (the film, bar 44)
      { b: 168.5, sun: [0xffffff, 3.5, -30, -22], hs: 0x9cc2f8, hg: 0x4d6a38, hi: 0.9, bg: 0x5f92e2, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.55, sat: 1.12, fog: [30, 120] },
      { b: 175, sun: [0xffffff, 3.5, -30, -22], hs: 0x9cc2f8, hg: 0x4d6a38, hi: 0.9, bg: 0x5f92e2, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.4, aces: 0.55, sat: 1.12, fog: [30, 120] },
      // bars 45-48: night (the film: her room in the dark, three amber lamps): navy, the grass gone mauve in the lamps' light
      { b: 177.5, ...MEADOW_NIGHT, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },   // the meadow's night: moonlight (zone_meadow.js)
      { b: 189.6, ...MEADOW_NIGHT, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },   // the meadow's night: moonlight (zone_meadow.js)
      { b: 191.5, sun: [0xfff3da, 2.2, -26, -30], hs: 0xdde8d6, hg: 0x2c3a2c, hi: 1.05, bg: 0xc4d0c0, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.42, sat: 1.02, fog: [16, 78] },
      // bars 49-52: the bamboo shallows, a soft green light coming down through the leaves, mist between the culms
      { b: 192, sun: [0xfff3da, 2.2, -26, -30], hs: 0xdde8d6, hg: 0x2c3a2c, hi: 1.05, bg: 0xc4d0c0, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.42, sat: 1.02, fog: [16, 78] },
      { b: 203.5, sun: [0xfff3da, 2.2, -26, -30], hs: 0xdde8d6, hg: 0x2c3a2c, hi: 1.05, bg: 0xc4d0c0, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.42, sat: 1.02, fog: [16, 78] },
      // bars 53-56: the ice cliff; night comes on over the rest of bar 52 (seen from down among the crystals): violet,
      // then magenta in the sky, then dark (the film, bar 56)
      { b: 208, ...CLIFF_PAL.a, cloud: [0xffffff, 0], ex: 1.05, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },
      { b: 214, ...CLIFF_PAL.a, cloud: [0xffffff, 0], ex: 1.05, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },
      { b: 217.5, ...CLIFF_PAL.c, cloud: [0xffffff, 0], ex: 1.05, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },
      { b: 219.5, ...CLIFF_PAL.c, cloud: [0xffffff, 0], ex: 1.05, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0 },
      { b: 223.4, sun: [0x8a7cd0, 0.9, 30, -12], hs: 0x4a3a7a, hg: 0x10061a, hi: 0.6, bg: 0x1c0a26, cloud: [0xffffff, 0], ex: 0.98, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.95, aces: 0.28, sat: 1.05, fog: [28, 125] },
      // bars 56.4-59.1 (cuts, as in the film): the bath, soft grey daylight from the windows; black and white (post
      // 'gray'), a flat grey light and the boxes glowing; her room at dusk, blue light from the tall window, mauve shade
      { b: 223.44, sun: [0x8a7cd0, 0.9, 30, -12], hs: 0x4a3a7a, hg: 0x10061a, hi: 0.6, bg: 0x1c0a26, cloud: [0xffffff, 0], ex: 0.98, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.95, aces: 0.28, sat: 1.05, fog: [28, 125] },
      { b: 223.45, sun: [0xfff2e6, 2.2, -22, -20], hs: 0xf4eee8, hg: 0x5c5650, hi: 0.98, bg: 0x9ca3aa, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.4, sat: 1.0, fog: [36, 160] },
      { b: 227.2, sun: [0xffe4da, 2.25, -22, -20], hs: 0xf4e6e2, hg: 0x5c5250, hi: 0.98, bg: 0x9ca3aa, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.4, sat: 1.0, fog: [36, 160] },   // (round 13) the planet's red light comes in through the windows, more and more
      { b: 229.6, sun: [0xffb4a4, 1.8, -22, -20], hs: 0xd8c2c6, hg: 0x4a3036, hi: 0.86, bg: 0x9ca3aa, cloud: [0xffffff, 0], ex: 0.95, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.55, aces: 0.4, sat: 1.0, fog: [36, 160] },
      { b: 232.49, sun: [0xd05a54, 1.15, -22, -20], hs: 0x8a7684, hg: 0x241820, hi: 0.58, bg: 0x9ca3aa, cloud: [0xffffff, 0], ex: 0.8, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.4, sat: 1.0, fog: [36, 160] },
      { b: 232.5, sun: [0xffffff, 2.5, 20, -24], hs: 0xe8e8e8, hg: 0x3a3a3a, hi: 0.9, bg: 0xb2b2b0, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.8, aces: 0.35, sat: 1.0, fog: [28, 115] },
      { b: 246.54, sun: [0xffffff, 2.5, 20, -24], hs: 0xe8e8e8, hg: 0x3a3a3a, hi: 0.9, bg: 0xb2b2b0, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.8, aces: 0.35, sat: 1.0, fog: [28, 115] },
      { b: 246.55, sun: [0xb0c4ff, 1.9, 26, -8], hs: 0xb4c0ee, hg: 0x4c3352, hi: 0.85, bg: 0x2a2c4e, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.35, sat: 1.06, fog: [30, 115] },
      { b: 256.39, sun: [0xb0c4ff, 1.9, 26, -8], hs: 0xb4c0ee, hg: 0x4c3352, hi: 0.85, bg: 0x2a2c4e, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.35, sat: 1.06, fog: [30, 115] },
      // bars 65.1-65.3 (the film): her room a glass box floating in a pale blue sky, soft white light, clouds all round below
      { b: 256.4, sun: [0xfff8ee, 2.5, -18, -26], hs: 0xe6f2ff, hg: 0x90a6c0, hi: 1.02, bg: 0xcde4f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.4, sat: 0.98, fog: [40, 170] },
      { b: 258.59, sun: [0xfff8ee, 2.5, -18, -26], hs: 0xe6f2ff, hg: 0x90a6c0, hi: 1.02, bg: 0xcde4f6, cloud: [0xffffff, 0.95], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.4, sat: 0.98, fog: [40, 170] },
      // bars 65.3-68 (the film): the street on her tablet, a line drawing (post 'sketch' in the street's own light), rebuilt
      // by cyan pixels into a quiet street on a clear afternoon: blue sky, warm sun, the light pillar far down it
      { b: 258.6, sun: [0xfff0dc, 3.2, -26, -12], hs: 0xbcd6f6, hg: 0x6a5c4c, hi: 0.95, bg: 0xa6cdf2, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.45, aces: 0.5, sat: 1.04, fog: [26, 100] },
      { b: 271.99, sun: [0xfff0dc, 3.2, -26, -12], hs: 0xbcd6f6, hg: 0x6a5c4c, hi: 0.95, bg: 0xa6cdf2, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.45, aces: 0.5, sat: 1.04, fog: [26, 100] },
      // bars 69-70.6 (round 13; the film): a Japanese room in deep golden afternoon light
      { b: 272, sun: [0xffc878, 3.3, -30, -8], hs: 0xffe2b4, hg: 0x7a5434, hi: 0.95, bg: 0xf0cf96, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.75, aces: 0.42, sat: 1.06, fog: [24, 95] },
      { b: 278.74, sun: [0xffc878, 3.3, -30, -8], hs: 0xffe2b4, hg: 0x7a5434, hi: 0.95, bg: 0xf0cf96, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.75, aces: 0.42, sat: 1.06, fog: [24, 95] },
      // bars 70.7-71.6: under the cherries, soft spring light, pink haze; bar 71.7 white
      { b: 278.75, sun: [0xfff0e4, 2.9, -20, -24], hs: 0xf8dcee, hg: 0x5a6a48, hi: 0.92, bg: 0xf2d4e4, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.42, sat: 1.04, fog: [26, 105] },
      { b: 282.74, sun: [0xfff0e4, 2.9, -20, -24], hs: 0xf8dcee, hg: 0x5a6a48, hi: 0.92, bg: 0xf2d4e4, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.6, aces: 0.42, sat: 1.04, fog: [26, 105] },
      { b: 282.75, sun: [0xffffff, 2.2, -10, -20], hs: 0xffffff, hg: 0xdcd2e4, hi: 1.15, bg: 0xfbf8fb, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.3, sat: 0.96, fog: [40, 150] },
      { b: 284, sun: [0xffffff, 2.2, -10, -20], hs: 0xffffff, hg: 0xdcd2e4, hi: 1.15, bg: 0xfbf8fb, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.5, aces: 0.3, sat: 0.96, fog: [40, 150] },
      // bar 72: falling (round 16, Jerry 2026-12-21, the film's petal tunnel: white light in the middle, the colour all in the petal walls)
      { b: 286.6, sun: [0xf6f0ff, 2.4, -12, -20], hs: 0xfff0fc, hg: 0x8a3aa8, hi: 1.05, bg: 0xfbf0fa, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.85, aces: 0.34, sat: 1.12, fog: [34, 150] },
      { b: 290.49, sun: [0xf6f0ff, 2.4, -12, -20], hs: 0xfff0fc, hg: 0x8a3aa8, hi: 1.05, bg: 0xfbf0fa, cloud: [0xffffff, 0], ex: 1.0, pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: 0, win: 0, bloom: 0.85, aces: 0.34, sat: 1.12, fog: [34, 150] },
      // round 14, bars 73-122: each place's light, as in the film (keys in pairs: its start, and held to the next)
      ...[[PARK, 0xfff4dc, 3.2, -24, -18, 0xcfe6ff, 0x5a7040, 0.95, 0xa8d4f4, 1.0, 0.5, 0.45, 1.05, [30, 120], 0],     // a summer afternoon in the park
        [NURSE, 0xffc8a0, 1.8, 20, -20, 0xffd8c0, 0x5a3a44, 0.85, 0x2a2038, 1.0, 0.8, 0.38, 1.05, [26, 90], 0.3],   // her room at night: the moon in the window, the lamp
        [LAB, 0x7ac8ff, 1.5, 10, -24, 0x3a5a8a, 0x0a0e18, 0.66, 0x060c18, 1.0, 1.0, 0.35, 1.05, [24, 90], 0.3],      // his desk of screens, at night
        [HOME, 0xffe0c0, 2.4, -20, -14, 0xffe0c0, 0x6a4a3a, 0.9, 0x4a3040, 1.0, 0.8, 0.4, 1.06, [26, 100], 0],       // the kitchen and the tree, warm
        [SHRINE, 0xfff6e8, 3.0, -22, -20, 0xf6e4f0, 0x5a6a48, 0.95, 0xbfe0fa, 1.0, 0.55, 0.45, 1.04, [30, 130], 0], // the shrine in spring
        [HANGAR, 0xffcf9a, 1.5, 14, -22, 0x60606a, 0x141416, 0.62, 0x101014, 0.98, 0.9, 0.35, 0.9, [22, 80], 0],      // the hangar: dark, work lamps
        [HILL, ...DUSK_PAL.hill],        // the hill at dusk (zone_dusk.js)
        [LAUNCH, ...DUSK_PAL.launch],    // the pod on its pad, the blue hour (zone_dusk.js)
        [VOID, 0xffc4dc, 1.7, 10, -20, 0x9a7ac8, 0x2a1838, 0.92, 0x4a2c6a, 1.0, 0.95, 0.32, 1.1, [40, 220], 1],      // the dark of the sim (round 16: a violet and rose twilight, no longer black)
        [ISLE, 0xf0e8f0, 2.2, -20, -20, 0xe6dfee, 0xa8a0b4, 0.98, ISLE_MIST, 1.0, 0.5, 0.4, 0.98, [16, 90], 0],       // a pale mist first ... (zone_isle.js)
        [STARS, 0xe4ccff, 1.5, 0, -20, 0x6e5cac, 0x160e2c, 0.82, 0x22163e, 1.0, 1.0, 0.3, 1.08, [70, 320], 1]]        // the stars (round 16: violet night, rose nebulae)
        .flatMap((q, i, A) => { const nx = A[i + 1], o = (b) => ({ b, sun: [q[1], q[2], q[3], q[4]], hs: q[5], hg: q[6], hi: q[7], bg: q[8], cloud: [0xffffff, 0], ex: q[9], pool: 0, floor: 0xf8efea, df: 0xf2ecfa, stars: q[14], win: 0, bloom: q[10], aces: q[11], sat: q[12], fog: q[13] });
          return [o(q[0]), o(nx ? nx[0] - 0.01 : 999)]; }),
      // (inside two of them, the light moves: the pillar's flash at bar 98.3; out of the fog onto the island in the sun)
    ]).concat([]).sort((a, b) => a.b - b.b));
    if (!this._pal2) { this._pal2 = true;
      const at = (b, f) => { const i = K.findIndex(k => k.b > b); const base = { ...K[Math.max(0, i - 1)], b }; f(base); K.splice(i, 0, base); };
      at(PILLARB - 0.6, () => {}); at(PILLARB + 0.15, (k) => { k.sun = [0xe8ffff, 3.4, -10, -20]; k.hs = 0xbff6ff; k.hi = 1.25; k.bg = 0x9ae4f0; k.ex = 1.18; k.bloom = 1.5; });
      at(PILLARB + 3.5, (k) => { k.sun = [0xb8faff, 2.0, -10, -20]; k.bg = DUSK_AFTER; k.bloom = 1.2; });
      // (2026-12-21: out of the dark onto the pale water the light used to change within one frame, a pop; it turns over a beat and a half, with the front)
      for (const k of K) { if (Math.abs(k.b - (ISLE - 0.01)) < 1e-6) k.b = ISLE - 0.7; else if (k.b === ISLE) k.b = ISLE + 0.8; }
      at(ISLE + 1.0, () => {}); { const sun = isleSun; at(ISLE + 2.4, sun); for (const k of K) if (k.b > ISLE + 2.4 && k.b < STARS) sun(k); }
    }
    let i = 0; while (i < K.length - 2 && K[i + 1].b <= beat) i++;
    const a = K[i], b = K[i + 1], t = clamp((beat - a.b) / (b.b - a.b), 0, 1), f = t * t * (3 - 2 * t);
    const C = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), f), N = (x, y) => lerp(x, y, f);
    return { sunC: C(a.sun[0], b.sun[0]), sunI: N(a.sun[1], b.sun[1]), sunX: N(a.sun[2], b.sun[2]), sunZ: N(a.sun[3], b.sun[3]),
      hs: C(a.hs, b.hs), hg: C(a.hg, b.hg), hi: N(a.hi, b.hi), bg: C(a.bg, b.bg), cloudC: C(a.cloud[0], b.cloud[0]), cloudO: N(a.cloud[1], b.cloud[1]),
      ex: N(a.ex, b.ex), pool: N(a.pool, b.pool), floor: C(a.floor, b.floor), df: C(a.df, b.df), stars: N(a.stars, b.stars), win: N(a.win, b.win),
      bloom: N(a.bloom, b.bloom), aces: N(a.aces, b.aces), sat: N(a.sat, b.sat),
      fogN: N((a.fog || FOG0)[0], (b.fog || FOG0)[0]), fogF: N((a.fog || FOG0)[1], (b.fog || FOG0)[1]),
      canyon: beat >= CANYON && beat < SNOW ? 1 : 0,
      snow: beat >= SNOW && beat < CAVE ? 1 : 0, cave: beat >= CAVE && beat < AURORA ? 1 : 0, aurora: beat >= AURORA && beat < MEADOW ? 1 : 0, meadow: beat >= MEADOW ? 1 : 0 };
  }
  sky() {
    // a sea of soft clouds far below the floating room, and stars that only show at night
    const r = rng(5), P = this.P, last = P[P.length - 1];
    this.clouds = [];
    const tex = canvasTex(256, 256, (g) => {
      for (let i = 0; i < 14; i++) {
        const x = 50 + r() * 156, y = 90 + r() * 70, R = 30 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      }
    });
    for (let i = 0; i < (this.low ? 40 : 70); i++) {
      const t = r(), x = lerp(-30, last.x + 30, t) + (r() - 0.5) * 120, z = lerp(-30, last.z + 30, t) + (r() - 0.5) * 120;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: true }));
      const S = 30 + r() * 40; s.scale.set(S, S * 0.55, 1); s.position.set(x, -18 - r() * 26, z); this.root.add(s); this.clouds.push(s);
    }
    this.root.add(this.daySea = daySea());                       // under the glass room and the plateau of stone (zone_soil.js)
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = r(); pos[i * 3] = lerp(-60, last.x + 60, t) + (r() - 0.5) * 220; pos[i * 3 + 1] = -30 - r() * 60; pos[i * 3 + 2] = lerp(-60, last.z + 60, t) + (r() - 0.5) * 220; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.5, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.root.add(this.stars);
  }

  // ------------------------------------------------------------ bars 6-12: where the glass room stands (planned first: the floor
  // reaches out round under it). (Jerry 2026-12-20: the joins between the four bubbles never looked right; one whole
  // hemisphere of glass over all of it, and where the line breaks out the glass shatters and the line goes through.)
  // One dome over the way from bar 5 to bar 12. The way runs long, so the dome is long too: an oval in plan, its walls
  // standing up steep and full like a glasshouse's (a superellipse in section), near enough at the sides to stand in
  // the picture and arch up out of it
  domePlan() {
    const b0 = DOME - 5, b1 = SOIL - 1.3, A = this.posAt(b0), B = this.posAt(b1);
    const cx = (A.x + B.x) / 2, cz = (A.z + B.z) / 2, L = Math.hypot(B.x - A.x, B.z - A.z), ax = (B.x - A.x) / L, az = (B.z - A.z) / L;
    let fu = 0, fv = 0;
    for (let b = b0; b <= b1 + 1e-6; b += 0.25) { const p = this.posAt(b), dx = p.x - cx, dz = p.z - cz; fu = Math.max(fu, Math.abs(dx * ax + dz * az)); fv = Math.max(fv, Math.abs(-dx * az + dz * ax)); }
    const a = fu + 5, bb = fv + 10.5, H = 23, pw = 2.7, d = { k: 0, cx, cz, ax, az, a, b: bb, H, pw, b0, b1 };
    d.loc = (x, z) => { const dx = x - cx, dz = z - cz; return [dx * ax + dz * az, -dx * az + dz * ax]; };
    d.rho = (x, z, pad = 0) => { const [u, v] = d.loc(x, z); return Math.hypot(u / (a - pad), v / (bb - pad)); };
    d.top = (x, z) => { const r = d.rho(x, z); return r < 1 ? H * (1 - r ** pw) ** (1 / pw) : 0; };
    d.pt = (t, e) => { const c = Math.max(0, Math.cos(e)) ** (2 / pw), sn = Math.max(0, Math.sin(e)) ** (2 / pw), u = a * Math.cos(t) * c, v = bb * Math.sin(t) * c; return new THREE.Vector3(cx + u * ax - v * az, H * sn, cz + u * az + v * ax); };
    d.nrm = (x, y, z) => { const [u, v] = d.loc(x, z), r = Math.max(1e-4, Math.hypot(u / a, v / bb)), k = r ** (pw - 2), gu = k * u / (a * a), gv = k * v / (bb * bb), gy = Math.max(0, y) ** (pw - 1) / H ** pw;
      return new THREE.Vector3(gu * ax - gv * az, gy, gu * az + gv * ax).normalize(); };
    // the foot measured round by length, so ribs and glass are spaced evenly: arc fraction <-> angle
    const NT = 2048, cum = [0];
    for (let i = 1; i <= NT; i++) { const t0 = (i - 1) / NT * Math.PI * 2, t1 = i / NT * Math.PI * 2; cum.push(cum[i - 1] + Math.hypot(a * (Math.cos(t1) - Math.cos(t0)), bb * (Math.sin(t1) - Math.sin(t0)))); }
    d.per = cum[NT];
    d.tOf = (f) => { f = ((f % 1) + 1) % 1; const want = f * d.per; let lo = 0, hi = NT; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < want) lo = m; else hi = m; } return (lo + (want - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo])) / NT * Math.PI * 2; };
    d.fOf = (t) => { t = ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); const x = t / (Math.PI * 2) * NT, i = Math.floor(x); return (cum[i] + (cum[Math.min(NT, i + 1)] - cum[i]) * (x - i)) / d.per; };
    this.domes = [d];
    this.domeDoor = DOME - 1.6;                              // (the glass grows up round her room as its walls fly off)
    // the way out: where the line meets the glass (bar 12, into the hills being built), and breaks it
    this.domeExit = SOIL + 1;
    for (let b = SOIL - 5; b <= SOIL + 8; b += 0.02) { const p = this.posAt(b); if (!this.inDome(p.x, p.z)) { this.domeExit = b; break; } }
  }
  inDome(x, z, pad = 0) { for (const d of this.domes) if (d.rho(x, z, pad) < 1) return d; return null; }
  // ------------------------------------------------------------ the floor: one floating slab, edge cut on a pixel grid
  floor() {
    const P = this.P, xs = P.map(p => p.x), zs = P.map(p => p.z);
    const x0 = Math.min(...xs) - FLOOR_R - 12, x1 = Math.max(...xs) + FLOOR_R, z0 = Math.min(...zs) - FLOOR_R - 6, z1 = Math.max(...zs) + FLOOR_R;
    const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), on = new Uint8Array(nx * nz), r = rng(3);
    const extra = this.floorExtra = [];
    extra.push({ x0: -11, x1: 10.5, z0: -13.5, z1: 2 });          // under the bed at the start
    const inExtra = (x, z) => extra.some(e => x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1);
    // distance to the way and the nearest beat for every cell near it, drawn segment by segment (each cell asking every
    // segment took two seconds once the way reached bar 48). Same answers as distToPath / beatNear; far cells ask those.
    const DI = new Float32Array(nx * nz).fill(1e9), BN = new Float32Array(nx * nz), RR = FLOOR_R + 1.5;
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1];
      if (b.beat < -99 || a.beat > this.endBeat + 1.2) continue;
      const sx0 = Math.min(a.x, b.x), sx1 = Math.max(a.x, b.x), sz0 = Math.min(a.z, b.z), sz1 = Math.max(a.z, b.z);
      const i0 = Math.max(0, Math.floor((sx0 - RR - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((sx1 + RR - x0) / CELL));
      const j0 = Math.max(0, Math.floor((sz0 - RR - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((sz1 + RR - z0) / CELL));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, q = i * nz + j;
        const cx = Math.min(Math.max(x, sx0), sx1), cz = Math.min(Math.max(z, sz0), sz1), d = Math.hypot(x - cx, z - cz);
        if (d < DI[q]) { DI[q] = d; BN[q] = a.beat + (Math.abs(cx - a.x) + Math.abs(cz - a.z)) / MPB; }
      }
    }
    const nearBeat = (q, x, z) => DI[q] < 1e8 ? BN[q] : beatNear(P, x, z);
    this._cellBeat = nearBeat;
    const cut = P.find((p, i) => i < P.length - 1 && p.beat >= CLIFF + 8 && p.beat < this.endBeat && P[i + 1].beat - p.beat >= 3);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, q = i * nz + j;
      const d = DI[q];
      const jag = (r() - 0.5) * 1.1;                                   // a slightly ragged pixel edge
      const domeZone = d < FLOOR_R + jag && (() => { const bn = nearBeat(q, x, z); return bn > this.domeDoor && bn < this.domeExit; })();
      if ((d < FLOOR_R + jag && !domeZone) || inExtra(x, z) || this.inDome(x, z, 0.7)) on[q] = 1;   // under the domes the floor is round
      if (on[q] && d > 5.2) {                                       // (round 13, Jerry 2026-12-20: the ice cliff was one flat lilac plain, monotonous.) Bars 53-56
        const bn = nearBeat(q, x, z), ww = Math.min(clamp((bn - (CLIFF + 1.0)) / 1.6, 0, 1), clamp(((BATH - 4.6) - bn) / 1.6, 0, 1));   // run along a narrow ridge of ice,
        if (ww > 0) { const half = 6.6 + 2.2 * Math.sin(x * 0.07 + z * 0.05) * Math.sin(z * 0.11 - x * 0.03) + jag * 0.6;          // its faces falling away into the valley on both sides
          if (d > lerp(FLOOR_R + jag, half, ww)) on[q] = 0; }
      }
      if (on[q] && cut && d < FLOOR_R + 2 && false) {            // (round 13: no near falls any more, so no notch in the ridge for them)                       // bars 55-56: the cliff top stops just short of the way on the camera's side (the frozen falls go over the edge there)
        const bn = nearBeat(q, x, z); if (bn > cut.beat - 0.25 && bn < BATH - 0.3 && (cut.dir === 'B' ? x - cut.x : z - cut.z) < -1.25 && (cut.dir === 'B' ? z - cut.z : x - cut.x) > 2.4) on[q] = 0;   // (round 11: not under the way coming in to the run: the line must never cross a gap in the ice)
      }
    }
    this.grid = { x0, z0, nx, nz, on };
    const zone = new Uint8Array(nx * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (on[i * nz + j]) { const cx = x0 + (i + 0.5) * CELL, cz = z0 + (j + 0.5) * CELL, bn = nearBeat(i * nz + j, cx, cz);
      zone[i * nz + j] = bn >= BATH ? realOf(bn)[2] : bn >= WSPACE ? 16 : bn >= SAKURA ? 15 : bn >= WASHI ? 14 : bn >= DRAW ? 13 : bn >= SKY ? 12 : bn >= DUSK ? 11 : bn >= BW ? 10 : bn >= BATH ? 9 : bn >= CLIFF + 0.6 ? 7 : bn >= BAMBOO ? 6 : (bn >= M_HIGH - 0.25 && bn < M_DARK - 0.1) || (bn >= M_STONES + 1.5 && bn < M_HIGH && distToPath(this.P, cx, cz, M_STONES - 1, M_HIGH) > 4.5) ? 8 : bn >= MEADOW ? 5 : bn >= CAVE + 0.1 ? 2 : bn >= CANYON ? 1 : bn >= SOIL ? 3 : bn > this.domeDoor - 4 && bn < SOIL + 4 && this.inDome(cx, cz, 0.7) ? 4 : 0;   // (the canyon's sand runs on a little into the snow, and is snowed on: the snow must not be seen coming)
      if (bn >= MEADOW && bn < BAMBOO) (this.meadowCells || (this.meadowCells = [])).push({ x: cx, z: cz, bn, y: zone[i * nz + j] === 8 ? HIGH : 0 }); }
    this.grid.zone = zone;
    const Z6 = () => Array.from({ length: 30 }, () => []);   // (zones 0-11; 6, the bamboo shallows, is one plane of water instead; 8, the high ground, is grass like 5; 9-11 bars 57-64)
    const top = Z6(), uv = Z6(), side = Z6(), wt = Z6(), ws = Z6(), edgeCells = [], soil = this.soilCells = [], hiEdges = [], hiCells = [], cliffCells = [], iceEdges = this.iceEdges = [];
    const T = 9.6, TS = 14, D = 1.4;
    const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
    const iceTop = [], iceUv = [];
    const six = (arr, v) => { for (let q = 0; q < 6; q++) arr.push(v); };
    const room = (q) => q === 0 || q === 4;                           // the room and the floor under the glass are one slab
    const lid = (q) => q === 7 || q >= 9;                             // the ice cliff's top and what comes after it (bars 57-64): one slab, one height
    // bars 57-64 change by hard cuts (the film): each place's floor runs on a little way under the next (the floor ahead
    // is there before the cut) and back a little way under the last (the floor just behind is the new one after it)
    const twin = (zz, bn) => { if (zz === 7) return bn >= BATH - 4 ? 9 : -1;
      const i = REALZ.findIndex(q => q[2] === zz); if (i < 0) return -1;
      if (bn < REALZ[i][1] + 6) return i ? REALZ[i - 1][2] : 7;
      return REALZ[i + 1] && bn >= REALZ[i + 1][1] - 2 ? REALZ[i + 1][2] : -1; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!on[i * nz + j]) continue;
      const zz = zone[i * nz + j], ax = x0 + i * CELL, az = z0 + j * CELL, bx = ax + CELL, bz = az + CELL;
      if (zz === 3) { soil.push({ x: ax + CELL / 2, z: az + CELL / 2 }); continue; }   // bars 13-16: the ground is laid tile by tile (soilSet)
      if (zz === 6) continue;                                                            // bars 49-52: water (bambooSet)
      const wb = waveBeat(ax + CELL / 2, az + CELL / 2), Y = zz === 8 ? HIGH : lid(zz) ? CLIFFY : 0;
      const nb = (a, b) => { if (a < 0 || b < 0 || a >= nx || b >= nz || !on[a * nz + b]) return false;    // (the ice stands up out of the water: a face there too)
        const o = zone[a * nz + b]; return o === zz || room(o) && room(zz) || lid(o) && lid(zz); };
      const hiE = (x, z, ex, ez) => {                                 // the high ground's edge: stones stand along it (below); where the ice
        if (zz === 8) hiEdges.push({ x, z, nx: ex, nz: ez });            // stands up out of the water, crystals (bambooSet)
        const a = i + ex, b = j + ez;
        if (zz === 7 && a >= 0 && b >= 0 && a < nx && b < nz && on[a * nz + b] && zone[a * nz + b] === 6) iceEdges.push({ x, z, nx: ex, nz: ez });
        else if (zz === 7 && !(a >= 0 && b >= 0 && a < nx && b < nz && on[a * nz + b])) (this.ridgeEdges || (this.ridgeEdges = [])).push({ x, z, nx: ex, nz: ez });   // (round 14: the ridge's rim over the valley)
      };
      const lay = (zm, first) => {
        const ghost = zm === 7, J = [];            // (round 11: the ice cliff is a landform of its own; only its edges are noted here)
        if (ghost) cliffCells.push(i * nz + j);          // (its run on under the bath's first cells too: one landform, no flat tiles left hanging at its rim)
        const zt = zm === 8 ? 5 : zm, tt = zm && zm !== 4 && zm !== 11 ? TS : T;   // (the high ground's grass is the meadow's; her room at dusk has the room's planks)
        quad(ghost ? J : top[zt], [ax, Y, az], [ax, Y, bz], [bx, Y, bz], [bx, Y, az]); six(ghost ? J : wt[zt], wb);
        for (const [x, z] of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) (ghost ? J : uv[zt]).push(x / tt, z / tt);
        let edge = false; const sd = ghost ? J : side[zm === 4 ? 0 : zm], E = first ? hiE : () => {};
        const DD = zm === 7 ? 44 : zm >= 9 ? REALD : zm === 1 ? -FAR_Y : D;                // the ice cliff (bars 53-56): its sides drop far into the dark
        if (!nb(i - 1, j)) { quad(sd, [ax, Y, bz], [ax, Y, az], [ax, -DD, az], [ax, -DD, bz]); six(ghost ? J : ws[zm], wb); edge = true; E(ax, az + CELL / 2, -1, 0); }
        if (!nb(i + 1, j)) { quad(sd, [bx, Y, az], [bx, Y, bz], [bx, -DD, bz], [bx, -DD, az]); six(ghost ? J : ws[zm], wb); edge = true; E(bx, az + CELL / 2, 1, 0); }
        if (!nb(i, j - 1)) { quad(sd, [ax, Y, az], [bx, Y, az], [bx, -DD, az], [ax, -DD, az]); six(ghost ? J : ws[zm], wb); edge = true; E(ax + CELL / 2, az, 0, -1); }
        if (!nb(i, j + 1)) { quad(sd, [bx, Y, bz], [ax, Y, bz], [ax, -DD, bz], [bx, -DD, bz]); six(ghost ? J : ws[zm], wb); edge = true; E(ax + CELL / 2, bz, 0, 1); }
        if (first && edge && room(zz)) edgeCells.push({ x: ax + CELL / 2, z: az + CELL / 2, beat: nearBeat(i * nz + j, ax + CELL / 2, az + CELL / 2) });
      };
      if (zz === 8) { hiCells.push(i * nz + j); continue; }        // the high ground is one landform of its own (plateau, below)
      lay(zz, true);
      if (zz === 2 && nearBeat(i * nz + j, ax + CELL / 2, az + CELL / 2) < CAVE + 7) lay(1, false);      // the canyon's ground runs on under the cave's first bars, so its end is never in sight before the cave comes (it lies under the ice)
      if (zz === 2 && nearBeat(i * nz + j, ax + CELL / 2, az + CELL / 2) < AURORA + 2) {      // the cave's floor of clear ice, over the snow (caveMats)
        quad(iceTop, [ax, 0.015, az], [ax, 0.015, bz], [bx, 0.015, bz], [bx, 0.015, az]);
        for (const [x, z] of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) iceUv.push(x / 14, z / 14);
      }
      if (lid(zz)) { const t = twin(zz, nearBeat(i * nz + j, ax + CELL / 2, az + CELL / 2)); if (t >= 0) lay(t, false); }
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top[0], 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv[0], 2)); tg.computeVertexNormals();
    const wood = woodTex(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    const fm = this.floorMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72, color: 0xf8efea });
    const fl = new THREE.Mesh(tg, fm); fl.receiveShadow = true; this.root.add(fl);
    if (top[4].length) {                  // under the glass: lilac planks
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(top[4], 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(uv[4], 2)); dg.computeVertexNormals();
      const dw = woodTex('dome'); dw.wrapS = dw.wrapT = THREE.RepeatWrapping;
      this.domeFloorMat = new THREE.MeshStandardMaterial({ map: dw, roughness: 0.55, color: 0xf6f0ff });
      const df = new THREE.Mesh(dg, this.domeFloorMat); df.receiveShadow = true; this.root.add(df);
    }
    this.canyonObjs = [];
    if (top[1].length) {
      const sgS = new THREE.BufferGeometry(); sgS.setAttribute('position', new THREE.Float32BufferAttribute(top[1], 3)); sgS.setAttribute('uv', new THREE.Float32BufferAttribute(uv[1], 2)); sgS.computeVertexNormals();
      sgS.setAttribute('aWb', new THREE.Float32BufferAttribute(wt[1], 1));
      const st = sandTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping;
      const sand = new THREE.Mesh(sgS, groundFinish(waveMat(new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 })))); sand.receiveShadow = true; sand.frustumCulled = false; this.root.add(sand);
      const ss = new THREE.BufferGeometry(); ss.setAttribute('position', new THREE.Float32BufferAttribute(side[1].length ? side[1] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); ss.computeVertexNormals();
      ss.setAttribute('aWb', new THREE.Float32BufferAttribute(ws[1].length ? ws[1] : [0, 0, 0], 1));
      const sandSide = new THREE.Mesh(ss, waveMat(rockFinish(new THREE.MeshStandardMaterial({ color: 0xa8492e, roughness: 0.95 })))); sandSide.frustumCulled = false; this.root.add(sandSide);
      for (const o of [sand, sandSide]) { o.visible = false; this.canyonObjs.push(o); }
    }
    this.snowObjs = [];
    if (top[2].length) {
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(top[2], 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv[2], 2)); g2.computeVertexNormals();
      g2.setAttribute('aWb', new THREE.Float32BufferAttribute(wt[2], 1));
      const st = snowTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping;
      const sm = this.snowMat = waveMat(new THREE.MeshStandardMaterial({ map: st, roughness: 0.55, color: 0xffffff }));
      const sn = new THREE.Mesh(g2, sm); sn.receiveShadow = true; sn.frustumCulled = false; this.root.add(sn);
      const s2 = new THREE.BufferGeometry(); s2.setAttribute('position', new THREE.Float32BufferAttribute(side[2].length ? side[2] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); s2.computeVertexNormals();
      s2.setAttribute('aWb', new THREE.Float32BufferAttribute(ws[2].length ? ws[2] : [0, 0, 0], 1));
      const sns = new THREE.Mesh(s2, waveMat(flatMat(0xd8e4f4))); sns.frustumCulled = false; this.root.add(sns);
      for (const o of [sn, sns]) { o.visible = false; this.snowObjs.push(o); }
    }
    if (iceTop.length) {
      const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute(iceTop, 3)); ig.setAttribute('uv', new THREE.Float32BufferAttribute(iceUv, 2)); ig.computeVertexNormals();
      const ice = this.iceSheet = new THREE.Mesh(ig, caveMats().floor); ice.receiveShadow = true; ice.frustumCulled = false; ice.visible = false; this.root.add(ice);
    }
    this.meadowObjs = [];
    if (top[5].length) {                  // bars 33-48: grass, with the shadows of clouds going over it; brown earth at the cut edge
      const g5 = new THREE.BufferGeometry(); g5.setAttribute('position', new THREE.Float32BufferAttribute(top[5], 3)); g5.setAttribute('uv', new THREE.Float32BufferAttribute(uv[5], 2)); g5.computeVertexNormals();
      g5.setAttribute('aWb', new THREE.Float32BufferAttribute(wt[5], 1));
      const gt = grassTex(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
      const gm = this.grassMat = grassMat(gt);
      const gr = new THREE.Mesh(g5, gm); gr.receiveShadow = true; gr.frustumCulled = false; this.root.add(gr);
      const s5 = new THREE.BufferGeometry(); s5.setAttribute('position', new THREE.Float32BufferAttribute(side[5].length ? side[5] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); s5.computeVertexNormals();
      s5.setAttribute('aWb', new THREE.Float32BufferAttribute(ws[5].length ? ws[5] : [0, 0, 0], 1));
      const es = new THREE.Mesh(s5, waveMat(flatMat(0x7a5a3c))); es.frustumCulled = false; this.root.add(es);
      for (const o of [gr, es]) { o.visible = false; this.meadowObjs.push(o); }
      if (hiCells.length) this.landform(hiCells, { name: 'hiH', early: MEADOW - 3, blend: true, top: HIGH, bot: 0, W: 3.2,
        // (round 15, Jerry 2026-12-20 16:09: round the stones the high ground stood in steep walls of stretched grass, a box-
        // shaped pit that read as hollow and see-through.) Its sides are grassy hillsides now, broad round the stones' cove
        Wat: (x, z) => 6.5 + 7 * clamp((18 - distToPath(this.P, x, z, M_STONES - 2, M_HIGH - 0.6)) / 18, 0, 1), flat: [M_HIGH - 0.9, M_DARK - 0.4], topMat: gm, uvS: TS, store: this.meadowObjs, shadow: true });
      this.hiStones = 0;
    }
    this.iceFloor = [];
    if (cliffCells.length) {               // round 11 (Jerry 2026-12-20: the ice cliff looked like a building site): one landform, its edge wandering
      const it = iceTopTex(); it.wrapS = it.wrapT = THREE.RepeatWrapping;
      const LID = new Set([7, 9, 10, 11]);
      this.landform(cliffCells, { name: 'cliffH', top: CLIFFY, bot: -44, W: 2.4, lip: 3.2, flat: [CLIFF - 0.6, BATH + 6], uvS: TS, store: this.iceFloor,
        inside: (k) => on[k] && LID.has(zone[k]), topMat: waveMat(new THREE.MeshStandardMaterial({ map: it, emissiveMap: it, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.22, metalness: 0.05, color: 0xffffff })), sideMat: iceCliffMat() });
    }
    if (top[7].length) {                  // bars 53-56: (what is left here: the cliff's top where it runs under the bath's floor)
      const g7 = new THREE.BufferGeometry(); g7.setAttribute('position', new THREE.Float32BufferAttribute(top[7], 3)); g7.setAttribute('uv', new THREE.Float32BufferAttribute(uv[7], 2)); g7.computeVertexNormals();
      g7.setAttribute('aWb', new THREE.Float32BufferAttribute(wt[7], 1));
      const it = iceTopTex(); it.wrapS = it.wrapT = THREE.RepeatWrapping;
      const ig = new THREE.Mesh(g7, waveMat(new THREE.MeshStandardMaterial({ map: it, emissiveMap: it, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.22, metalness: 0.05, color: 0xffffff }))); ig.receiveShadow = true; ig.frustumCulled = false; this.root.add(ig);
      const s7 = new THREE.BufferGeometry(); s7.setAttribute('position', new THREE.Float32BufferAttribute(side[7].length ? side[7] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); s7.computeVertexNormals();
      s7.setAttribute('aWb', new THREE.Float32BufferAttribute(ws[7].length ? ws[7] : [0, 0, 0], 1));
      const fc = new THREE.Mesh(s7, iceCliffMat()); fc.frustumCulled = false; fc.receiveShadow = true; this.root.add(fc);
      for (const o of [ig, fc]) { o.visible = false; this.iceFloor.push(o); }
    }
    this.realFloor = {};                  // bars 57-64: the bath's cream tiles, the wood's worn road, her room's planks at dusk
    const real = (zm, top0, sideHex) => {
      if (!top[zm].length) return;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(top[zm], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv[zm], 2)); g.computeVertexNormals();
      g.setAttribute('aWb', new THREE.Float32BufferAttribute(wt[zm], 1));
      const fl = new THREE.Mesh(g, waveMat(top0)); fl.receiveShadow = true; fl.frustumCulled = false; this.root.add(fl);
      const sg2 = new THREE.BufferGeometry(); sg2.setAttribute('position', new THREE.Float32BufferAttribute(side[zm].length ? side[zm] : [0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); sg2.computeVertexNormals();
      sg2.setAttribute('aWb', new THREE.Float32BufferAttribute(ws[zm].length ? ws[zm] : [0, 0, 0], 1));
      const fs = new THREE.Mesh(sg2, waveMat(flatMat(sideHex))); fs.frustumCulled = false; fs.receiveShadow = true; this.root.add(fs);
      fl.visible = fs.visible = false; this.realFloor[zm] = [fl, fs];
    };
    real(9, new THREE.MeshStandardMaterial({ map: bathTileTex(), roughness: 0.35, color: 0xffffff }), 0xe2d7c6);
    real(10, new THREE.MeshStandardMaterial({ map: roadTex(), roughness: 0.92, color: 0xffffff }), 0x3a3a3c);
    real(11, new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.7, color: 0xdccfe6 }), 0x5e5070);
    real(12, new THREE.MeshStandardMaterial({ map: skyTileTex(), roughness: 0.18, metalness: 0.1, color: 0xffffff }), 0xc8dcf0);   // bar 65: a floor of pale glass tiles in the sky
    real(13, new THREE.MeshStandardMaterial({ map: streetTex(), roughness: 0.9, color: 0xffffff }), 0x6e6a66);                    // the street: grey asphalt, white edge lines
    real(14, new THREE.MeshStandardMaterial({ map: tatamiTex(), roughness: 0.85, color: 0xffffff }), 0x6a4a2c);                   // bar 69: tatami mats, dark cloth borders
    real(15, new THREE.MeshStandardMaterial({ map: sakuraPathTex(), roughness: 0.95, color: 0xffffff }), 0x5a4636);               // bar 70.7: an earth path strewn with petals, moss at the sides
    real(16, new THREE.MeshStandardMaterial({ map: whiteTex(), roughness: 0.6, color: 0xffffff }), 0xf4eef6);                     // bar 71.7: white, the faintest grid
    // round 14, bars 73-122
    real(17, new THREE.MeshStandardMaterial({ map: parkTex(), roughness: 0.95, color: 0xffffff }), 0x6a5a40);      // the park: lawn, a path of pale sand
    real(18, new THREE.MeshStandardMaterial({ map: woodTex('dome'), roughness: 0.7, color: 0xf6dede }), 0x5a4030);       // her room at night: warm planks
    real(19, new THREE.MeshStandardMaterial({ map: labTex(), roughness: 0.35, metalness: 0.2, color: 0xffffff, emissive: 0x2a6aa0, emissiveMap: labTex(), emissiveIntensity: 0.5 }), 0x101828);   // his desk of screens: dark tiles, lines of light
    real(20, new THREE.MeshStandardMaterial({ map: woodTex('dome'), roughness: 0.6, color: 0xfff0e0 }), 0x6a4a30);       // the kitchen at Christmas
    real(21, new THREE.MeshStandardMaterial({ map: shrineTex(), roughness: 0.92, color: 0xc4b8a6 }), 0x5c5650);    // the shrine: flagstones, gravel
    real(22, new THREE.MeshStandardMaterial({ map: hangarTex(), roughness: 0.8, color: 0xffffff }), 0x2a2a2c);     // the hangar: concrete, yellow lines
    real(23, new THREE.MeshStandardMaterial({ map: parkTex(), roughness: 0.95, color: 0x9a84b0 }), 0x3a2a3e);      // the hill under the dusk (round 16: lighter, violet, as Fable's sky asks)
    real(24, new THREE.MeshStandardMaterial({ map: gratingTex(), roughness: 0.5, metalness: 0.4, color: 0xffffff }), 0x1a2228);   // the pod's pad
    // (25, bars 100-110: no floor; the line runs over dark water, zone_deep.js; Fable's, round 16)
    // (26, bars 110-114: no floor; the line runs on the water, zone_isle.js)
    // (27, bars 115-122: no floor; the line flies through open space, zone_stars.js)
    // (round 15, Jerry 2026-12-20 16:09: the shrine's ground was plainly one picture laid again and again.) The organic
    // grounds (earth paths, lawns, gravel) are sampled three ways at once, turned and scaled differently, and blended by
    // a slow noise, so no square of them repeats; a faint large-scale mottle over it all
    for (const zm of [15, 17, 21, 23, 26]) { const F = this.realFloor[zm]; if (!F) continue; const m = F[0].material, base = m.onBeforeCompile;
      m.onBeforeCompile = (sh) => { base(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          float atH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float atN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(atH(i), atH(i + vec2(1, 0)), f.x), mix(atH(i + vec2(0, 1)), atH(i + vec2(1, 1)), f.x), f.y); }`)
          .replace('#include <map_fragment>', `#ifdef USE_MAP
            vec2 uB = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.77 + vec2(0.37, 0.71), uC = mat2(-0.5, 0.866, -0.866, -0.5) * vMapUv * 1.19 + vec2(0.13, 0.29);
            float n1 = atN(vMapUv * 0.9) * 0.65 + atN(vMapUv * 2.3 + 3.1) * 0.35, n2 = atN(vMapUv * 0.7 + 5.3) * 0.65 + atN(vMapUv * 1.9 + 8.7) * 0.35;
            vec4 sampledDiffuseColor = mix(mix(texture2D(map, vMapUv), texture2D(map, uB), smoothstep(0.38, 0.62, n1)), texture2D(map, uC), smoothstep(0.45, 0.7, n2) * 0.85);
            sampledDiffuseColor.rgb *= 0.9 + 0.2 * atN(vMapUv * 0.45 + 2.0);
            diffuseColor *= sampledDiffuseColor;
          #endif`); };
      m.customProgramCacheKey = () => 'waveAntiTile' + zm; m.needsUpdate = true; }
    // (round 16, Jerry 2026-12-21: the end too dark, not beautiful enough.) The glass of the sim and the stars' path carry
    // a slow wash of twilight colour in them, rose, violet and a little peach, laid in world space so it never repeats
    for (const [zm, A, B, C, k] of [[25, '0.20, 0.10, 0.34', '0.62, 0.26, 0.50', '0.96, 0.58, 0.48', 0.5], [27, '0.08, 0.05, 0.22', '0.36, 0.16, 0.52', '0.80, 0.34, 0.60', 0.42]]) {
      const F = this.realFloor[zm]; if (!F) continue; const m = F[0].material, base = m.onBeforeCompile;
      m.onBeforeCompile = (sh) => { base(sh);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          float twH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float twN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(twH(i), twH(i + vec2(1, 0)), f.x), mix(twH(i + vec2(0, 1)), twH(i + vec2(1, 1)), f.x), f.y); }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          #ifdef USE_MAP
            float w1 = twN(vMapUv * 0.35 + 1.3) * 0.6 + twN(vMapUv * 0.9 + 4.1) * 0.4, w2 = twN(vMapUv * 0.26 + 7.7) * 0.7 + twN(vMapUv * 1.3) * 0.3;
            vec3 wash = mix(vec3(${A}), vec3(${B}), smoothstep(0.3, 0.75, w1));
            wash = mix(wash, vec3(${C}), smoothstep(0.58, 0.85, w2) * 0.65);
            totalEmissiveRadiance += wash * ${k.toFixed(2)};
          #endif`); };
      m.customProgramCacheKey = () => 'twilightWash' + zm; m.needsUpdate = true; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(side[0], 3)); sg.computeVertexNormals();
    const sd = new THREE.Mesh(sg, mat(COL.white, { r: 0.6 })); sd.receiveShadow = true; this.root.add(sd);
    this.edgeCells = edgeCells;
    // dark flecks drifting up over the last glass room (bars 11-12, pixels())
    const n = this.low ? 120 : 220, pm = new THREE.MeshStandardMaterial({ color: 0x4a4838, roughness: 0.8 });
    const im = this.pix = new THREE.InstancedMesh(geo('fleck', () => new THREE.BoxGeometry(1, 1, 1)), pm, n); im.frustumCulled = false; im.count = 0; this.root.add(im);
    this.pixSeeds = Array.from({ length: n }, () => ({ x: 0, t: 0, life: 0, s: 0 }));
    this.pixOn = 0;
  }
  // ------------------------------------------------------------ the floor is never bare: petals and window light by day,
  // a field of glowing pixel tiles by night (like the flower fields of the official levels). Kept off the road itself.
  scatter() {
    const P = this.P, r = rng(77), g = this.grid, day = [], dusk = [];
    const N = Math.round((this.low ? 1400 : 2600) * Math.max(1, g.nx * g.nz * CELL * CELL / 299079));   // same density however far the way goes
    for (let i = 0; i < N; i++) {
      const x = g.x0 + r() * g.nx * CELL, z = g.z0 + r() * g.nz * CELL;
      if (!this.floorAt(x, z)) continue;
      const d = distToPath(P, x, z); if (d < HALF + 0.45) continue;
      const b = beatNear(P, x, z);
      if (b >= MEADOW) continue;                                   // the meadow sows its own (meadowScatter)
      if (b >= CAVE) { (this._snowScatter = this._snowScatter || []).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d, b }); continue; }
      if (b >= CANYON && d < 1.1) continue;
      if (b >= CANYON) { (this._canyonScatter = this._canyonScatter || []).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d }); continue; }
      if (b >= SOIL) continue;                                     // bars 13-16 lay their own ground
      (b < DOME ? day : dusk).push({ x, z, ry: r() * 6.28, s: 0.7 + r() * 0.7, c: r(), d });
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    const petal = new THREE.InstancedMesh(geo('petal', () => new THREE.CircleGeometry(0.32, 7).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ roughness: 0.9 }), day.length);
    day.forEach((p, i) => { q.setFromAxisAngle(v.set(0, 1, 0), p.ry); M.compose(v.set(p.x, 0.02, p.z), q, s.set(p.s * 1.4, 1, p.s * 0.8)); petal.setMatrixAt(i, M);
      petal.setColorAt(i, col.set(p.c < 0.45 ? COL.blush : p.c < 0.75 ? 0xf6e7df : COL.roseLight)); });
    petal.receiveShadow = true; this.root.add(petal);
    // under the dome: glow-in-the-dark paper stars dropped on the floor (they light up as the evening comes)
    const starG = geo('fstar', () => { const sh = new THREE.Shape();
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + Math.PI / 2, rr = k % 2 ? 0.17 : 0.4; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 1 }).rotateX(-Math.PI / 2); });
    const starM = this.floorStarMat = new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0xffe9b0, emissiveIntensity: 0.0 });
    const fst = new THREE.InstancedMesh(starG, starM, Math.max(1, dusk.length));
    dusk.forEach((p, i) => { q.setFromAxisAngle(v.set(0, 1, 0), p.ry); M.compose(v.set(p.x, 0.02, p.z), q, s.setScalar(0.55 + 0.45 * p.s)); fst.setMatrixAt(i, M);
      fst.setColorAt(i, col.set(p.c < 0.4 ? 0xfff0cf : p.c < 0.7 ? 0xf2d48c : 0xe3d3f6)); });
    fst.receiveShadow = true; this.root.add(fst); this.floorStars = fst;
    // snow: soft lumps; in the cave, dark stones capped with snow (the film, bar 27.4: no ice on the ground)
    const ss = this._snowScatter || [];
    if (ss.length) {
      const lump = new THREE.InstancedMesh(geo('lump', () => new THREE.SphereGeometry(0.5, 16, 8).scale(1, 0.35, 1)), waveMat(snowSoftMat()), ss.length);   // smooth: snow is soft
      const stone = new THREE.InstancedMesh(rockGeo(2), waveMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), ss.length);
      let nl = 0, ns = 0;
      ss.forEach((p) => {
        q.setFromAxisAngle(v.set(0, 1, 0), p.ry);
        if (p.b >= CAVE && p.b < AURORA + 1) { if (p.c >= 0.18) return; }   // (no snow lumps on the cave's ice: they read as coins)
        if (p.b >= CAVE && p.b < AURORA && p.c < 0.18) { M.compose(v.set(p.x, 0.12 * p.s, p.z), q, s.setScalar(0.22 + 0.3 * p.s)); stone.setMatrixAt(ns, M); stone.setColorAt(ns++, col.set(CAVEROCK[Math.floor(p.c * 30) % CAVEROCK.length])); }
        else { M.compose(v.set(p.x, 0.02, p.z), q, s.setScalar(0.5 + 0.9 * p.s * p.c)); lump.setMatrixAt(nl++, M); }
      });
      lump.count = nl; stone.count = Math.max(1, ns); if (!ns) stone.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));
      for (const o of [lump, stone]) { o.receiveShadow = true; o.frustumCulled = false; o.visible = false; this.root.add(o); this.snowObjs.push(o); }
    }
    // canyon: pebbles and little tufts of grass
    const cs = this._canyonScatter || [];
    if (cs.length) {
      const peb = new THREE.InstancedMesh(crackRock(1, 8), waveMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), cs.length);
      const tuft = new THREE.InstancedMesh(tuftGeo(), waveMat(flatMat(0x7f9a4e)), cs.length);
      let np = 0, nt = 0;
      cs.forEach((p) => {
        q.setFromAxisAngle(v.set(0, 1, 0), p.ry);
        if (p.c < 0.6) { M.compose(v.set(p.x, 0.05, p.z), q, s.setScalar(0.16 + 0.22 * p.s * p.c)); peb.setMatrixAt(np, M); peb.setColorAt(np++, col.set(ROCKC[Math.floor(p.c * 10) % ROCKC.length])); }
        else { M.compose(v.set(p.x, 0, p.z), q, s.setScalar(0.5 + 0.5 * p.s)); tuft.setMatrixAt(nt++, M); }
      });
      peb.count = np; tuft.count = nt;
      for (const o of [peb, tuft]) { o.receiveShadow = true; o.frustumCulled = false; o.visible = false; this.root.add(o); this.canyonObjs.push(o); }
    }
    this.meadowScatter();
    // window light lying on the floor (the film's bedroom is full of it)
    const wtex = canvasTex(256, 192, (c, W, H) => {
      const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.15, 'rgba(255,255,255,1)'); gr.addColorStop(0.85, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 10, W, H - 20); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
      c.fillRect(W / 2 - 5, 0, 10, H); c.fillRect(0, H / 2 - 4, W, 8);
    });
    const wm = new THREE.MeshBasicMaterial({ map: wtex, color: 0xffd9a8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    this.windowLight = wm;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i]; if (a.beat >= DOME - 1 || r() < 0.35) continue;
      const side = r() < 0.5 ? 1 : -1, lat = side * (2 + r() * 6), ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      const o = new THREE.Mesh(geo('wl', () => new THREE.PlaneGeometry(7, 5).rotateX(-Math.PI / 2)), wm);
      o.position.set(a.x + ux * 3 + uz * lat, 0.04, a.z + uz * 3 + ux * lat); o.rotation.y = 0.5; this.root.add(o);
    }
  }
  // the meadow's grass is never bare: little flowers lying open in it and tufts of grass, thickest in the flower field
  // (bars 41-44, every colour), dandelion clocks in the afternoon. Kept off the way; they come up with the front.
  meadowScatter() {
    const cells = this.meadowCells || []; if (!cells.length) return;
    const P = this.P, r = rng(4848), L = { daisy: [], cup: [], tuft: [], puff: [] };
    const per = (bn) => (bn < M_STONES ? 1.5 : bn < M_HIGH ? 1.0 : bn < M_LONE ? 1.6 : bn < M_NIGHT ? 1.1 : 1.2) * (this.low ? 0.6 : 1);
    for (const c of cells) {
      let k = per(c.bn);
      while (k > 0) {
        if (k < 1 && r() > k) break; k -= 1;
        const x = c.x + (r() - 0.5) * CELL, z = c.z + (r() - 0.5) * CELL;
        if (distToPath(P, x, z, c.bn - 3, c.bn + 3) < HALF + 0.35) continue;
        const ph = bloomPhrase(c.bn), t = r(), ry = r() * 6.28;
        const gy = c.y ? this.hiH(x, z) : 0;
        if (t < 0.4) L.tuft.push({ x, z, gy, ry, s: 0.4 + r() * 0.36, col: MGREENS[Math.floor(r() * MGREENS.length)] });
        else if (t < (ph === 'swing' ? 0.8 : 0.93)) {
          const cols = BLOOMC[ph] || BLOOMC.slope, cupped = r() < 0.2;
          (cupped ? L.cup : L.daisy).push({ x, z, ry, s: 0.8 + r() * 0.6, y: gy + 0.05 + r() * 0.12, col: cols[Math.floor(r() * cols.length)], cup: cupped });
        } else if (ph === 'swing') L.puff.push({ x, z, gy, s: 0.7 + r() * 0.5 });
      }
    }
    // Jerry 2026-12-19: the grass should have some height, just over her little feet. So the way itself is grass too: short
    // blades all along it (the line wades through them, they never stop it) and a thick verge either side, a little taller.
    const G = this.grid, gyAt = (x, z) => { const i = Math.floor((x - G.x0) / CELL), j = Math.floor((z - G.z0) / CELL); if (i < 0 || j < 0 || i >= G.nx || j >= G.nz || !G.on[i * G.nz + j]) return null; const zn = G.zone[i * G.nz + j]; return zn === 8 ? this.hiH(x, z) : zn === 5 ? 0 : null; };
    const STEP = this.low ? 0.7 : 0.42;
    for (let bt = MEADOW + 0.3; bt < BAMBOO - 0.6; bt += STEP / MPB) {
      const o = posAt(P, bt), ax = o.dir === 'A' ? 0 : 1, az = 1 - ax;      // across the way
      if (o.y = gyAt(o.x, o.z), o.y == null || Math.abs(yAt(P, bt) - o.y) > 0.05) continue;   // (not where the line rides the lifting stones)
      const along = (r() - 0.5) * STEP;
      for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
        if (r() < 0.25) continue;
        const off = sd * (HALF + 0.3 + Math.pow(r(), 1.6) * 2.4), x = o.x + ax * off + az * (along + (r() - 0.5) * STEP), z = o.z + az * off + ax * (along + (r() - 0.5) * STEP);
        const gy = gyAt(x, z); if (gy == null || Math.abs(gy - o.y) > 0.3 || distToPath(P, x, z, bt - 3, bt + 3) < HALF + 0.25) continue;
        L.tuft.push({ x, z, gy, ry: r() * 6.28, s: 0.4 + r() * 0.3, col: MGREENS[Math.floor(r() * MGREENS.length)] });
      }
    }
    const TURF = this.low ? 0.6 : 1;       // thick at the way, thinning out over ~9 m into the plain lawn (so it never draws a road)
    const turf = [[], [], [], []];
    for (const c of cells) {
      const d = distToPath(P, c.x, c.z, c.bn - 2, c.bn + 2) / TURF + (r() - 0.5) * 2.4;
      const k = d < 3.2 ? Math.floor(r() * 2) : d < 6 ? 2 : d < 9 ? 3 : -1; if (k < 0) continue;
      turf[k].push({ x: c.x + (r() - 0.5) * 0.5, z: c.z + (r() - 0.5) * 0.5, gy: c.y || 0, ry: r() * 6.28, s: 1.05 + r() * 0.2, bn: c.bn });
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const turfMat = setWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.4, 0);
    turf.forEach((list, k) => {        // in pieces of ~12 beats, each culled with the camera
      list.sort((a, b) => a.bn - b.bn);
      for (let i0 = 0; i0 < list.length; i0 += 260) {
        const part = list.slice(i0, i0 + 260), im = new THREE.InstancedMesh(turfGeo(k), waveMat(turfMat), part.length);
        part.forEach((p, i) => im.setMatrixAt(i, M.compose(v.set(p.x, p.gy, p.z), q.setFromAxisAngle(up, p.ry), sv.set(p.s, 1, p.s))));
        im.computeBoundingSphere(); im.boundingSphere.radius += 2;
        im.receiveShadow = true; im.visible = false; this.root.add(im); this.meadowObjs.push(im);
      }
    });
    const make = (list, g, m, place, colour) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(g, waveMat(m), list.length);
      list.forEach((p, i) => { place(p); im.setMatrixAt(i, M); if (colour) im.setColorAt(i, col.set(colour(p))); });
      im.receiveShadow = true; im.frustumCulled = false; im.visible = false; this.root.add(im); this.meadowObjs.push(im); return im;
    };
    const flat = (p) => M.compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.ry), sv.setScalar(p.s));
    make(L.daisy, petalsGeo(8, 0.15, 0.05, 0.22, 2), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), flat, p => p.col);
    make(L.cup, petalsGeo(5, 0.12, 0.07, 0.5, 2), new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), flat, p => p.col);
    const mids = L.daisy.concat(L.cup);
    make(mids, fmidGeo(), new THREE.MeshStandardMaterial({ roughness: 0.6 }), p => M.compose(v.set(p.x, p.y + 0.012 * p.s, p.z), q.identity(), sv.set(0.045 * p.s, 0.035 * p.s, 0.045 * p.s)),
      p => (p.cup ? (p.col === 0xfff07a || p.col === 0xffb340 ? 0x7a4a1a : 0x3a2626) : 0xffc02e));
    make(L.tuft, bladesGeo(1), setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.09, 0), p => M.compose(v.set(p.x, p.gy, p.z), q.setFromAxisAngle(up, p.ry), sv.setScalar(p.s)), p => p.col);
    make(L.puff, geo('puff', () => new THREE.IcosahedronGeometry(0.1, 1)), new THREE.MeshStandardMaterial({ color: 0xfbfbf4, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.15 }),
      p => M.compose(v.set(p.x, p.gy + 0.32 * p.s + 0.05, p.z), q.identity(), sv.setScalar(p.s)));
    make(L.puff, stemGeo(), flatMat(0x6f9a44), p => M.compose(v.set(p.x, p.gy, p.z), q.identity(), sv.set(0.7, 0.32 * p.s, 0.7)));
    // Round 10 (Jerry 2026-12-19: "太空". Measured: the grass is as busy as the official frames, but there were only 3-5
    // things you could name on a meadow screen against their 15-30 in 3-5 groups): little groups along the way, one every
    // beat or two, now this side, now that: a grey boulder with one or two smaller ones and moss, a round bush or two,
    // flowers at their feet. Low things, so they hug the way; nothing tall near it.
    const rocks = [], bushes = [], fl = [];
    let side = 1;
    for (let bt = MEADOW + 1.2; bt < M_DARK - 0.5; bt += 0.7 + r() * 0.8) {
      if (bt > M_STONES - 0.5 && bt < M_HIGH + 0.5) continue;              // (the stones' stair has its own)
      const o = posAt(P, bt), ax = o.dir === 'A' ? 0 : 1, az = 1 - ax;
      side = r() < 0.75 ? -side : side;
      const lat = side * (2.3 + r() * r() * 4.5), cx = o.x + ax * lat, cz = o.z + az * lat, gy = gyAt(cx, cz);
      if (gy == null || Math.abs(gy - yAt(P, bt)) > 0.05) continue;
      const big = 0.65 + r() * 0.6;
      if (!this.fits(cx - big - 0.8, cx + big + 0.8, cz - big - 0.8, cz + big + 0.8, { b0: bt - 4, b1: bt + 4 })) continue;
      if (distToPath(P, cx, cz, bt - 4, bt + 4) < HALF + 0.6 + big) continue;
      this.boxes.push({ x0: cx - big, x1: cx + big, z0: cz - big, z1: cz + big });
      const kind = r();
      if (kind < 0.65) {                                                    // boulders: one big, one to three small round it
        rocks.push({ x: cx, z: cz, gy, s: big, h: 0.55 + r() * 0.25, ry: r() * 6.28, k: Math.floor(r() * 4) });
        for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
          const a = r() * 6.28, d = big + 0.2 + r() * 0.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          if (distToPath(P, x, z, bt - 4, bt + 4) < HALF + 0.35) continue;
          rocks.push({ x, z, gy, s: 0.16 + r() * 0.24, h: 0.6 + r() * 0.3, ry: r() * 6.28, k: Math.floor(r() * 4) });
        }
      }
      for (let i = 0, n = kind < 0.65 ? Math.floor(r() * 2) : 1 + Math.floor(r() * 2); i < n; i++) {   // round bushes
        const a = r() * 6.28, d = kind < 0.65 ? big + 0.3 + r() * 0.5 : r() * 0.6, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, sb = 0.38 + r() * 0.3;
        if (distToPath(P, x, z, bt - 4, bt + 4) < HALF + 0.35 + sb) continue;
        bushes.push({ x, z, gy, s: sb, ry: r() * 6.28, k: Math.floor(r() * 3), col: MGREENS[Math.floor(r() * MGREENS.length)] });
      }
      const cols = BLOOMC[bloomPhrase(bt)] || BLOOMC.slope;                // and flowers at their feet
      for (let i = 0, n = 3 + Math.floor(r() * 4); i < n; i++) {
        const a = r() * 6.28, d = big * 0.7 + r() * 1.1, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (distToPath(P, x, z, bt - 4, bt + 4) < HALF + 0.3) continue;
        fl.push({ x, z, ry: r() * 6.28, s: 0.9 + r() * 0.5, y: gy + 0.08 + r() * 0.1, col: cols[Math.floor(r() * cols.length)] });
      }
    }
    make(fl, petalsGeo(8, 0.15, 0.05, 0.22, 2), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), flat, p => p.col);
    make(fl, fmidGeo(), new THREE.MeshStandardMaterial({ roughness: 0.6 }), p => M.compose(v.set(p.x, p.y + 0.012 * p.s, p.z), q.identity(), sv.set(0.045 * p.s, 0.035 * p.s, 0.045 * p.s)), () => 0xffc02e);
    const rockM = new THREE.MeshStandardMaterial({ color: 0xcdc6b6, vertexColors: true, roughness: 0.95 });
    const bushM = setWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.05, 0);
    for (let k = 0; k < 4; k++) make(rocks.filter(p => p.k === k), rockGeo(k), rockM, p => M.compose(v.set(p.x, p.gy + p.s * p.h * 0.45, p.z), q.setFromAxisAngle(up, p.ry), sv.set(p.s, p.s * p.h, p.s * 0.9)));
    { const bm = setWind(paleLeafMat(), 0.04, 2, 1.5); for (let k = 0; k < 3; k++) make(bushes.filter(p => p.k === k), PL.bushGeo(31 + k, { W: 1.1, H: 1.1 }).leaves, bm, p => M.compose(v.set(p.x, p.gy, p.z), q.setFromAxisAngle(up, p.ry), sv.set(p.s * 0.95, p.s * 0.95, p.s * 0.95)), p => p.col); }   // (round 16: leaf cards)
    { // (Fable, zone_meadow.js: drifts of tall flower spires, a colour to each colony)
      const sp = driftPlan({ cells, gyAt, dist: (x, z, bn) => distToPath(P, x, z, bn - 4, bn + 4), half: HALF, r: rng(4141), low: this.low, b0: MEADOW + 1, b1: M_DARK - 0.5 }), sg = spireGeos();
      const lean = (p) => { M.compose(v.set(p.x, p.gy - 0.02, p.z), q.setFromEuler(new THREE.Euler(p.lz, p.ry, p.lx)), sv.set(p.s, p.s, p.s)); };
      make(sp, sg.stalk, setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.07, 0), lean);
      make(sp, sg.bloom, setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), 0.07, 0), lean, p => p.col); }
  }
  // ------------------------------------------------------------ depth: the room has walls (learned from the official
  // levels: tall things on both sides of the picture, strings across overhead, one bright place far ahead)
  midline() {
    if (this.mid) return this.mid;
    const P = this.P, out = [];
    for (let b = P[0].beat; b <= this.endBeat - 1; b += 0.25) {
      let x = 0, z = 0, n = 0;
      for (let t = -1.5; t <= 1.5001; t += 0.5) { const p = this.posAt(b + t); x += p.x; z += p.z; n++; }
      out.push({ beat: b, x: x / n, z: z / n });
    }
    // keep points about 1 m apart along the midline
    const pts = [out[0]];
    for (const p of out) { const q = pts[pts.length - 1]; if (Math.hypot(p.x - q.x, p.z - q.z) >= 1) pts.push(p); }
    return (this.mid = pts);
  }
  walls() {
    const r = rng(404), mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;     // p: across the room (screen right)
    const units = this.wallUnits = [], books = [];
    const dark = mat(COL.woodDark), mid2 = mat(COL.woodMid), white = mat(COL.white), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
    const paneM = mat(0xfff6e8, { e: 0xfff1d6, ei: 1.6, r: 0.2 });
    const curtM = mat(COL.cream, { op: 0.82, side: THREE.DoubleSide, e: 0xffe3c4, ei: 0.25 });
    const pattern = ['case', 'case', 'window', 'ward', 'case', 'window', 'case', 'ward', 'window', 'case'];
    for (const side of [1, -1]) {
      let i = side > 0 ? 0 : 4, acc = side > 0 ? 0 : 2;
      for (let j = 1; j < mid.length; j++) {
        const m = mid[j]; if (m.beat > DOME - 0.5) break;        // the walls stand until bar 6, when they break into pixels
        acc += 1; if (acc < 4.4) continue; acc = 0;
        const kind = pattern[i++ % pattern.length], lat = 13.6 + r() * 1.4;
        const x = m.x + PX * side * lat, z = m.z + PZ * side * lat;
        if (distToPath(this.P, x, z) < 7.5) continue;
        const g = new THREE.Group(), H = 6.5 + r() * 2.5;
        if (kind === 'case') buildCase(g, r, 4.2, H, 1.3, books);      // an open case, books on the shelves
        else if (kind === 'ward') {
          const W = 4.0, D = 1.6;
          g.add(mesh(rbox(W, H, D, 0.1), dark, 0, H / 2, 0));
          for (const s2 of [-1, 1]) {
            g.add(mesh(rbox(W / 2 - 0.2, H - 0.8, 0.12, 0.05), mid2, s2 * W / 4, H / 2, D / 2, false));
            g.add(sc(mesh(sphere(10), brass, s2 * 0.25, H / 2, D / 2 + 0.12, false), 0.1));
          }
          g.add(mesh(rbox(W + 0.3, 0.25, D + 0.3, 0.06), dark, 0, H + 0.12, 0, false));
        } else {
          // a tall window: white frame, glowing panes (morning outside), curtains that breathe
          const W = 4.6, Hh = H + 1;
          g.add(mesh(rbox(W, 0.3, 0.5, 0.06), white, 0, 0.15, 0));
          g.add(mesh(rbox(W, 0.3, 0.5, 0.06), white, 0, Hh, 0, false));
          for (const xx of [-W / 2, 0, W / 2]) g.add(mesh(rbox(0.22, Hh, 0.4, 0.05), white, xx, Hh / 2, 0, false));
          for (const yy of [Hh * 0.38, Hh * 0.7]) g.add(mesh(rbox(W, 0.16, 0.36, 0.04), white, 0, yy, 0, false));
          g.add(mesh(rbox(W - 0.1, Hh - 0.2, 0.06, 0.02), paneM, 0, Hh / 2, -0.12, false));
          const cg = geo('curtain', () => { const q = new THREE.PlaneGeometry(1.6, 1, 8, 1); const p = q.attributes.position;
            for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 7) * 0.12); q.translate(0, -0.5, 0); q.computeVertexNormals(); return q; });
          for (const s2 of [-1, 1]) {
            const c = new THREE.Mesh(cg, curtM); c.scale.y = Hh - 0.3; c.position.set(s2 * (W / 2 - 0.5), Hh - 0.15, 0.45); c.receiveShadow = true; g.add(c);
            this.updaters.push({ update: (t) => { c.rotation.x = Math.sin(t * 0.9 + x * 0.1 + s2) * 0.06; c.scale.x = 1 + Math.sin(t * 0.7 + z * 0.1) * 0.06; } });
          }
          // a shaft of morning light falling into the room
          const beam = new THREE.Mesh(geo('beam', () => new THREE.PlaneGeometry(3.6, 15).translate(0, -7.5, 0)), this.beamMat());
          beam.position.set(0, Hh * 0.75, 0.4); beam.rotation.x = 0.95; g.add(beam);
          g.userData.beam = beam;
        }
        g.position.set(x, 0, z);
        g.rotation.y = side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;
        g.traverse(o => { if (o.isMesh) o.castShadow = false; });
        this.root.add(g); units.push({ g, beat: m.beat, H, x, z });
      }
    }
    // all the books on all the shelves: one instanced mesh
    const bm = bookInstances(books); this.root.add(bm); this.shelfBooks = bm;
    this.garlands();
    this.motes();
    // bar 6 (the film, bars 6.1-7.2): the walls break into flat square tiles, white and pale cyan and a few dark ones, that
    // peel away up and to the right; then the strings overhead go to white specks, and the room is open to the sky:
    // it was a glass room in the clouds all along
    this.at(DOME - 2, (instant) => this.dissolveWalls(instant));
    this.at(DOME + 1, (instant) => this.dissolveStrings(instant));
  }
  beamMat() {
    return this._beam || (this._beam = new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'destination-in';
      const h = c.createLinearGradient(0, 0, W, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.3, 'rgba(0,0,0,1)'); h.addColorStop(0.7, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = h; c.fillRect(0, 0, W, H);
    }), color: 0xffd8a8, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  }
  // strings of little flags and warm bulbs across the room, overhead: the nearest layer of the picture
  garlands() {
    const r = rng(9), mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, flags = [], bulbs = [];
    const lineMat = new THREE.LineBasicMaterial({ color: 0x5a4a48 });
    this.garlandObjs = [];
    let acc = 6;
    for (const m of mid) {
      if (m.beat > DOME - 0.5) break;
      if ((acc += 1) < 15) continue; acc = r() * 4;
      const tilt = (r() - 0.5) * 6, n = 26, pts = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, lat = lerp(-11, 11, u), sag = 2.2 * Math.sin(Math.PI * u);
        pts.push(new THREE.Vector3(m.x + PX * lat + tilt * u * 0.3, 8.2 - sag + (u - 0.5) * 0.6, m.z + PZ * lat - tilt * u * 0.3));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat); this.root.add(line); this.garlandObjs.push(line);
      for (let k = 1; k < n; k++) {
        const p = pts[k];
        if (k % 2) flags.push({ p, ry: Math.atan2(PX, PZ) + Math.PI / 2, c: [COL.cream, COL.roseLight, COL.sage, COL.ochre, COL.blush][Math.floor(r() * 5)], ph: r() * 6 });
        else bulbs.push(p);
      }
    }
    this.garlandPts = flags.map(f => f.p).concat(bulbs);
    const fg = geo('flag', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.9, 0], 3)); g.computeVertexNormals(); return g; });
    const fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), Math.max(1, flags.length));
    const col = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    flags.forEach((f, k) => { fm.setColorAt(k, col.set(f.c)); });
    const bm = new THREE.InstancedMesh(sphere(8), mat(0xfff0d0, { e: 0xffc070, ei: 2.2 }), Math.max(1, bulbs.length));
    bulbs.forEach((p, k) => { M.compose(p.clone().setY(p.y - 0.15), q.identity(), one.clone().setScalar(0.13)); bm.setMatrixAt(k, M); });
    this.root.add(fm, bm); this.garlandObjs.push(fm, bm);
    this.updaters.push({ update: (t) => {
      if (!fm.visible) return;
      flags.forEach((f, k) => { e.set(Math.sin(t * 1.7 + f.ph) * 0.25, f.ry, 0); q.setFromEuler(e); M.compose(f.p, q, one); fm.setMatrixAt(k, M); });
      fm.instanceMatrix.needsUpdate = true;
    } });
  }
  // dust floating in the morning light, around the line
  motes() {
    const n = this.low ? 120 : 260, pos = new Float32Array(n * 3), r = rng(31);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 30; pos[i * 3 + 1] = 0.5 + r() * 9; pos[i * 3 + 2] = (r() - 0.5) * 30; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xffe2b8, size: 0.16, map: glowTex(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    this.dust = new THREE.Points(g, m); this.dust.frustumCulled = false; this.root.add(this.dust);
  }
  // bar 6: every wall in sight is laid over with flat square tiles on its face (so for a moment it is a mosaic of
  // itself), the wall behind them is gone, and the tiles peel off row by row, top and right first, and fly up and to the
  // right of the picture, white, pale cyan, a few dark (the film's pixel rule: stair-stepped edges, then square tiles
  // flying off one way, the sky showing through)
  dissolveWalls(instant) {
    const units = this.wallUnits || [];
    for (const o of [this.shelfBooks, this.dust]) if (o) o.visible = false;
    for (const u of units) u.g.visible = false;
    if (instant) return;
    // (they go up and right on the screen: right, away from the camera and a little up, so they never fly into the lens)
    const h = this.posAt(DOME - 2), r = rng(61), T = [], PX = -0.774, PZ = 0.633, FX = 0.633, FZ = 0.774, S = 0.56;
    const Cm = this.camGuess(DOME - 1, false);
    const cols = [0xffffff, 0xffffff, 0xf2f8fb, 0xc8f4ff, 0x9fe8f8, 0xffffff, 0xe2f1f7, 0x9aaabb, 0x3c4656];
    for (const u of units) {
      const dist = Math.hypot(u.x - h.x, u.z - h.z); if (dist > 75) continue;
      const g = u.g, ry = g.rotation.y, c = Math.cos(ry), sn = Math.sin(ry), W = 4.6, D = 0.9, H = Math.min(u.H + 0.6, 9.5);
      const start = clamp((dist - 8) / 55, 0, 1) * 0.9;                 // nearest walls first
      for (let ly = S / 2; ly < H; ly += S) for (let lx = -W / 2 + S / 2; lx < W / 2; lx += S) {
        if (ly > H - S && r() < 0.5) continue;                               // a stair-stepped top edge
        if (r() < 0.12) continue;      // (round 11, Jerry 2026-12-20: keep the tablet-then-mosaic moment: nearly all the tiles fly, away from the camera)
        const x = g.position.x + c * lx + sn * D, z = g.position.z - sn * lx + c * D;
        const ord = (1 - ly / H) * 0.75 + (0.5 - (lx / W)) * 0.35;             // top first, then down the face
        // out, away from the room (and so from the line and the camera over it), and up: they peel off the wall's outer side
        const ax = x - h.x, az = z - h.z, aL = Math.hypot(ax, az) || 1, bx = x - Cm.x, bz = z - Cm.z, bL = Math.hypot(bx, bz) || 1;
        let ox = ax / aL + bx / bL, oz = az / aL + bz / bL; const oL = Math.hypot(ox, oz) || 1, sp = (2 + r() * 3) * Math.min(1, oL); ox /= oL; oz /= oL;   // (never toward the lens)
        const oL1 = 1;
        T.push({ x, y: ly, z, ry, d: start + ord * 0.9 + r() * 0.22, col: cols[Math.floor(r() * cols.length)],
          vx: ox * sp, vy: 1.6 + r() * 1.8, vz: oz * sp, sp: (r() - 0.5) * 2, s: 0.75 + r() * 0.2, ux: ox * oL1, uz: oz * oL1 });
      }
    }
    this.mosaicGust(h, Cm, cols);
    if (!T.length) return;
    const im = new THREE.InstancedMesh(geo('dtile', () => new THREE.BoxGeometry(S * 0.94, S * 0.94, 0.06)),
      new THREE.MeshBasicMaterial({ color: 0xffffff }), T.length);
    const col = new THREE.Color(); T.forEach((t, i) => im.setColorAt(i, col.set(t.col)));
    im.frustumCulled = false; this.root.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3(), DUR = 4.2;
    tween(DUR, k => {
      const t = k * DUR;
      T.forEach((p, i) => {
        const tt = Math.max(0, t - p.d), a = clamp(1 - (tt - 0.6) / 0.9, 0, 1);
        v.set(p.x + (p.vx + p.ux * tt * 2) * tt, p.y + p.vy * tt + 0.5 * tt * tt, p.z + (p.vz + p.uz * tt * 2) * tt);
        e.set(p.sp * tt * 0.6, p.ry + p.sp * tt * 0.4, p.sp * tt * 0.3); q.setFromEuler(e);
        M.compose(v, q, sv.setScalar(Math.max(0.001, p.s * a))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) { this.root.remove(im); im.dispose(); }
    });
  }
  // (Jerry 2026-12-20 16:09: "the tablet lit up, then mosaic blew past like wind": keep it. The walls' own tiles fly off
  // out of the picture, so on their own they were hardly seen any more.) As the tablet's screen flashes, a gust of
  // square tiles blows across the whole picture, low over the floor, from the left edge up and away to the right, in
  // waves, tumbling, and thins out; nothing comes toward the lens
  mosaicGust(h, Cm, cols) {
    // (round 16, Jerry 2026-12-21 after the film: "much more mosaic than that".) A river of small square tiles pours
    // across the whole picture from the left, in three wavering streams, white, pale cyan and the tablet's soft rainbow,
    // a few dark; it lasts about seven beats. Round the line's next beats it parts (a clear lane a few metres wide), so
    // the head and the turns are always seen
    let fx = h.x - Cm.x, fz = h.z - Cm.z; const fL = Math.hypot(fx, fz) || 1; fx /= fL; fz /= fL;
    const rx = -fz, rz = fx, r = rng(67), n = this.low ? 500 : 1400, T = [];
    const lane = []; for (let b = DOME - 2.5; b <= DOME + 3; b += 0.25) { const p = this.posAt(b); lane.push(p.x, p.z); }
    const gc = [...cols, 0xffffff, 0xd8fbff, 0xbff3ff, 0xe6f0ff, 0xc4f0ff, 0x8fe3f5];
    for (let i = 0; i < n; i++) {                                       // the wind's front sweeps in from the left; each tile lets go as it passes
      const along = -4 + r() * 38, side = -24 + r() * 44, sp = 8 + r() * 6, band = Math.sin(along * 0.35 + side * 0.08) * 0.5 + 0.5;
      if (r() > 0.35 + 0.65 * band) { i--; continue; }                      // (streams: denser in bands, thinner between)
      T.push({ x: h.x + fx * along + rx * side, z: h.z + fz * along + rz * side, y: 0.6 + r() * 4.5,
        vx: rx * sp + fx * (r() - 0.3) * 2, vz: rz * sp + fz * (r() - 0.3) * 2, vy: 0.4 + r() * 1.0, d: (side + 24) / 22 + r() * 0.5 + Math.floor(r() * 2) * 1.2,
        life: 1.8 + r() * 1.4, s: r() < 0.1 ? 0.7 + r() * 0.4 : 0.28 + r() * 0.4, sp: (r() - 0.5) * 7, ph: r() * 6.3, col: gc[Math.floor(r() * gc.length)] });
    }
    const im = new THREE.InstancedMesh(geo('gtile', () => new THREE.BoxGeometry(1, 1, 0.08)), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    const col = new THREE.Color(); T.forEach((t, i) => im.setColorAt(i, col.set(t.col)));
    im.frustumCulled = false; this.root.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3(), DUR = 6.5;
    tween(DUR, k => {
      const t = k * DUR;
      T.forEach((p, i) => {
        const tt = clamp(t - p.d, 0, p.life), u = tt / p.life;
        let a = t < p.d ? 0 : Math.min(1, u * 10) * (1 - smooth(clamp((u - 0.75) / 0.25, 0, 1)));
        const wob = Math.sin(tt * 2.2 + p.ph) * 1.4;                // (it wavers like wind)
        v.set(p.x + p.vx * tt + fx * wob, p.y + p.vy * tt + Math.sin(tt * 3 + p.ph) * 0.4, p.z + p.vz * tt + fz * wob);
        if (a > 0 && v.y < 6) { let dm = 1e9; for (let j = 0; j < lane.length; j += 2) dm = Math.min(dm, (v.x - lane[j]) ** 2 + (v.z - lane[j + 1]) ** 2);
          a *= smooth(clamp((Math.sqrt(dm) - 2.2) / 2.0, 0, 1)); }   // the lane round the line stays clear
        e.set(p.sp * tt * 0.5, p.sp * tt * 0.8 + i, p.sp * tt * 0.3); q.setFromEuler(e);
        M.compose(v, q, sv.setScalar(Math.max(0.001, p.s * a))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) { this.root.remove(im); im.dispose(); }
    });
  }
  // bar 7: the strings of flags and bulbs overhead (the room's ceiling, as the high camera sees it) break into white
  // specks that drift up and are gone, and the glass of the dome is there above
  dissolveStrings(instant) {
    for (const o of this.garlandObjs || []) o.visible = false;
    if (instant || !this.garlandPts) return;
    const h = this.posAt(DOME + 1), r = rng(62), T = [], Cm = this.camGuess(DOME + 1, false);
    for (const p of this.garlandPts) {
      if (Math.hypot(p.x - h.x, p.z - h.z) > 60 || Math.hypot(p.x - Cm.x, p.z - Cm.z) < 16) continue;     // (none right under the lens)
      for (let k = 0; k < 3; k++) T.push({ x: p.x + (r() - 0.5) * 0.8, y: p.y - r() * 0.8, z: p.z + (r() - 0.5) * 0.8, d: r() * 0.5, vy: 0.8 + r() * 1.6, vx: (r() - 0.5) * 0.8, vz: (r() - 0.5) * 0.8, s: 0.14 + r() * 0.16 });
    }
    if (!T.length) return;
    const im = new THREE.InstancedMesh(geo('speck', () => new THREE.BoxGeometry(1, 1, 0.2)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }), T.length);
    im.frustumCulled = false; this.root.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), DUR = 2.6;
    tween(DUR, k => {
      const t = k * DUR;
      T.forEach((p, i) => { const tt = Math.max(0, t - p.d), a = clamp(1 - (tt - 0.9) / 1.1, 0, 1);
        M.compose(v.set(p.x + p.vx * tt, p.y + p.vy * tt, p.z + p.vz * tt), q.identity(), sv.setScalar(Math.max(0.001, p.s * a))); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true;
      if (k >= 1) { this.root.remove(im); im.dispose(); }
    });
  }
  floorAt(x, z) {
    const g = this.grid, i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL);
    return i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.on[i * g.nz + j] === 1;
  }
  // (round 11, Jerry 2026-12-20: the drawing must start nearly empty and get fuller; mind the player.) The things
  // standing in the drawing: what is by the way just ahead is drawn in time for the line (the next three beats, and
  // every corner's piece), and the rest is drawn in one by one as the drawing goes on (DRAWN)
  sketchFill(beat) {
    if (beat > 77 || beat < 58) return;
    if (!this.sketchProps) {
      const corner = new Set(this.cornerProp ? [...this.cornerProp.values()] : []);
      this.sketchProps = this.props.filter(p => !corner.has(p) && !p.hang).map(p => {
        const x = p.g.position.x, z = p.g.position.z, bn = beatNear(this.P, x, z);
        return { p, bn, near: distToPath(this.P, x, z, bn - 2, bn + 2) < 3.2, th: 0.1 + 0.85 * hash01(x * 0.37, z * 0.71) };
      }).filter(o => o.bn > 62.5 && o.bn < 76.5);
    }
    const D = DRAWN.value;
    for (const o of this.sketchProps) {
      const due = D >= o.th || (o.near && beat > o.bn - 2.4);
      if (!due) o.p.g.visible = false;
      else if (!o.shown) { o.shown = true; const g = o.p.g, s0 = g.scale.clone(); g.visible = true;    // drawn in: it swells up out of the paper
        tween(0.35, k => g.scale.copy(s0).multiplyScalar(Math.max(0.01, ease.out(k)))); }
    }
  }
  // how high the ground is here: up on the high ground of bars 38-48 (plateau), on the ice cliff and after it, CLIFFY; else 0
  groundAt(x, z) {
    const g = this.grid, i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL);
    if (!g.zone || i < 0 || j < 0 || i >= g.nx || j >= g.nz || g.on[i * g.nz + j] !== 1) return 0;
    const zn = g.zone[i * g.nz + j]; return zn === 8 ? this.hiH(x, z) : zn === 7 ? (this.cliffH ? this.cliffH(x, z) : CLIFFY) : zn >= 9 ? CLIFFY : 0;
  }
  // The high ground of bars 38-48 (round 11, Jerry 2026-12-20: it was robotic, square cells with hard square edges and a
  // fence of stones round them). Now one landform: a grassy table whose edge wanders and rounds over into a steep earth
  // bank, as a hill's shoulder does; flat where the line runs (it comes up the stones onto it and runs off its edge in
  // the black). Its height everywhere is hiH(x, z).
  // (round 15, Jerry 2026-12-20 16:09: while the front built it, half sunk under the meadow, the high ground read as a
  // big see-through hole round the stones: now it stands whole before the meadow comes in: O.early)
  landform(cells, O) {
    const { top: TOP, bot: BOT, W, flat, topMat: gm, uvS: TS, store } = O;
    const g = this.grid, { nx, nz, x0, z0 } = g, P = this.P, is8 = new Uint8Array(nx * nz);
    for (const k of cells) is8[k] = 1;
    const isIn = O.inside || ((k) => is8[k]);
    // distance (m) from each cell's middle to the nearest cell that is not high ground (a chamfer pass each way)
    const INF = 1e9, dist = new Float32Array(nx * nz).fill(INF);
    for (let k = 0; k < nx * nz; k++) if (!isIn(k)) dist[k] = 0;
    const pass = (i, j) => { const k = i * nz + j; if (!isIn(k)) return; let d = dist[k];
      for (const [di, dj, w] of [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414]]) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; d = Math.min(d, dist[a * nz + b] + w * CELL);
      } dist[k] = d; };
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pass(i, j);
      for (let i = nx - 1; i >= 0; i--) for (let j = nz - 1; j >= 0; j--) pass(i, j);
    }
    const dAt = (x, z) => {                         // smooth between cell middles; the outer cells' middles sit half a cell in
      const fx = (x - x0) / CELL - 0.5, fz = (z - z0) / CELL - 0.5, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
      const at = (a, b) => (a < 0 || b < 0 || a >= nx || b >= nz) ? -CELL : isIn(a * nz + b) ? dist[a * nz + b] - CELL * 0.5 : -CELL * 0.5;
      return (at(i, j) * (1 - tx) + at(i + 1, j) * tx) * (1 - tz) + (at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx) * tz;
    };
    const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), tx = x - i, tz = z - j, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
      const h = (a, b) => hash01(a * 1.7 + 0.3, b * 2.3 + 0.7);
      return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sz) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sz; };
    const hiH = this[O.name] = (x, z) => {
      const d = dAt(x, z) + (vn(x / 5.5, z / 5.5) - 0.5) * 2.2 + (vn(x / 2.6 + 9, z / 2.6) - 0.5) * 0.35;
      let t = Math.min(1, Math.max(0, (d - 0.2) / (O.Wat ? O.Wat(x, z) : W)));
      if (t < 1) t = Math.max(t, Math.min(1, Math.max(0, (4.4 - distToPath(P, x, z, flat[0], flat[1])) / 2.2)));   // flat where the line runs
      const r = 1 - Math.pow(1 - t, O.lip || 2.4);                                          // a rounded lip, a steep fall, a little foot
      return BOT + (TOP - BOT) * (r * 0.9 + t * t * (3 - 2 * t) * 0.1);
    };
    // one sheet over the high ground's cells, every 0.5 m; gentle faces get the meadow's grass, steep ones earth
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
    for (const k of cells) { const i = Math.floor(k / nz), j = k % nz; bx0 = Math.min(bx0, x0 + i * CELL); bx1 = Math.max(bx1, x0 + (i + 1) * CELL); bz0 = Math.min(bz0, z0 + j * CELL); bz1 = Math.max(bz1, z0 + (j + 1) * CELL); }
    const S = 0.5, ni = Math.ceil((bx1 - bx0) / S), nj = Math.ceil((bz1 - bz0) / S), H = new Float32Array((ni + 1) * (nj + 1));
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) H[i * (nj + 1) + j] = hiH(bx0 + i * S, bz0 + j * S);
    const gp = [], guv = [], gw = [], gnrm = [], ep = [], ec = [], ew = [], col = new THREE.Color();
    const hG = (i, j) => H[Math.min(ni, Math.max(0, i)) * (nj + 1) + Math.min(nj, Math.max(0, j))];
    const nAt = (i, j) => { const nx = -(hG(i + 1, j) - hG(i - 1, j)) / (2 * S), nz = -(hG(i, j + 1) - hG(i, j - 1)) / (2 * S), L = Math.hypot(nx, 1, nz); return [nx / L, 1 / L, nz / L]; };   // (smooth: the sheet's own slope, not each facet's)
    const EARTH = [0x8a6a4c, 0x7d5f44, 0x947557, 0x6f5640], ROCK = [0xb3a998, 0xa59b8a];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const xa = bx0 + i * S, za = bz0 + j * S, ci = Math.floor((xa + S / 2 - x0) / CELL), cj = Math.floor((za + S / 2 - z0) / CELL);
      if (ci < 0 || cj < 0 || ci >= nx || cj >= nz || !is8[ci * nz + cj]) continue;
      const h = (a, b) => H[(i + a) * (nj + 1) + j + b];
      const V = [[xa, h(0, 0), za], [xa, h(0, 1), za + S], [xa + S, h(1, 1), za + S], [xa + S, h(1, 0), za]];
      const gx = (h(1, 0) + h(1, 1) - h(0, 0) - h(0, 1)) / (2 * S), gz = (h(0, 1) + h(1, 1) - h(0, 0) - h(1, 0)) / (2 * S);
      const steep = !O.blend && Math.hypot(gx, gz) > 1.15 + 0.5 * hash01(Math.floor(xa / 1.5), Math.floor(za / 1.5));   // (the whole square one way: grass rounds over the lip, the bank below it is earth)
      const NI = [[0, 0], [0, 1], [1, 1], [1, 0]];
      for (const tri of [[0, 1, 2], [0, 2, 3]]) {
        const [A, B, C] = tri.map(n => V[n]);
        const wb = O.early ? Math.min(O.early, waveBeat(A[0], A[2])) : waveBeat(A[0], A[2]);   // (O.early: all there before it can be seen)
        if (!steep) { for (const t of tri) { const Q = V[t], [a, b] = NI[t]; gp.push(...Q); guv.push(Q[0] / TS, Q[2] / TS); gw.push(wb); gnrm.push(...nAt(i + a, j + b)); } }
        else {
          const hh = hash01(Math.floor(A[0] * 0.8), Math.floor(A[2] * 0.8)), c = (A[1] + B[1] + C[1]) / 3 > TOP * 0.55 && hh < 0.25 ? ROCK[Math.floor(hh * 8) % 2] : EARTH[Math.floor(hh * 4)];
          col.set(c).multiplyScalar(0.85 + 0.3 * hash01(A[0] * 3.1, A[2] * 1.7));
          for (const Q of [A, B, C]) { ep.push(...Q); ec.push(col.r, col.g, col.b); ew.push(wb); }
        }
      }
    }
    const mk = (pos, attrs, mat) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      for (const [k, v, n] of attrs) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
      if (!attrs.some(a => a[0] === 'normal')) geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = !!O.shadow; m.frustumCulled = false; m.visible = false; this.root.add(m); store.push(m); return m;
    };
    if (gp.length) mk(gp, [['uv', guv, 2], ['aWb', gw, 1], ['normal', gnrm, 3]], gm);
    if (ep.length) mk(ep, O.sideMat ? [['aWb', ew, 1]] : [['color', ec, 3], ['aWb', ew, 1]], O.sideMat || waveMat(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })));
  }

  // ------------------------------------------------------------ placing things
  // a footprint (world axis-aligned rect) is free when it keeps GAP from the line's side everywhere,
  // does not touch another object, and stands on the floor
  fits(x0, x1, z0, z1, { gap = GAP, floor = true, b0 = -99, b1 = 1e9 } = {}) {
    const P = this.P, m = HALF + gap;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      if (b.beat < b0 || a.beat > b1) continue;
      if (x1 > Math.min(a.x, b.x) - m && x0 < Math.max(a.x, b.x) + m && z1 > Math.min(a.z, b.z) - m && z0 < Math.max(a.z, b.z) + m) return false;
      if (b.beat > AMBER0 && a.beat < PINKSTOP) {           // (round 14) and of the pink line beside the amber one, bars 73-88
        const ax = a.x - COMP, bx = b.x - COMP, az = a.z + COMP, bz = b.z + COMP;
        if (x1 > Math.min(ax, bx) - m && x0 < Math.max(ax, bx) + m && z1 > Math.min(az, bz) - m && z0 < Math.max(az, bz) + m) return false;
      }
    }
    for (const o of this.boxes) if (x1 > o.x0 - 0.25 && x0 < o.x1 + 0.25 && z1 > o.z0 - 0.25 && z0 < o.z1 + 0.25) return false;
    if (floor) { const y0 = this.groundAt((x0 + x1) / 2, (z0 + z1) / 2);          // and not across the edge of the high ground
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [(x0 + x1) / 2, (z0 + z1) / 2]]) if (!this.floorAt(x, z) || this.groundAt(x, z) !== y0) return false; }
    return true;
  }
  // put prop p with its centre at (x, z), turned by ry (multiple of 90 degrees); returns p or null
  put(p, x, z, ry = 0, opt = {}) {
    const c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), wx = p.w * c + p.d * sn, wz = p.w * sn + p.d * c;
    const box = { x0: x - wx / 2, x1: x + wx / 2, z0: z - wz / 2, z1: z + wz / 2 };
    if (!opt.force && !this.fits(box.x0, box.x1, box.z0, box.z1, opt)) return null;
    p.g.position.set(x, this.groundAt(x, z), z); p.g.rotation.y = ry; this.root.add(p.g); p.baseY = p.g.position.y;
    if (!p.hang) { box.prop = p; this.boxes.push(box); }
    this.props.push(p); if (p.update) this.updaters.push(p);
    p.box = box; return p;
  }
  at(beat, fn) { this.events.push({ beat, fn }); }

  // ------------------------------------------------------------ dressing the route
  dress() {
    const P = this.P, r = this.r;
    // hero pieces first
    const bed = makeBed(); this.put(bed, 2.6, -6.0, 0, { force: true });
    this.bed = bed;
    const nightstand = makeChest(r); this.put(nightstand, -5.9, -2.4, Math.PI / 2, { force: true });
    this.put(makeLamp(r, 1.0), -6.0, -5.2, 0, { force: true }).react();   // her bedside lamp is already on
    // the bear sits beside the long run of bar 3 and watches the line go by
    // (self-check 2026-12-16: it sat on the camera's side of the way and hid the road ahead, back turned;
    //  now it sits on the far side, facing the camera and the oncoming line)
    const bearYaw = -Math.PI * 0.75;
    for (const [x, z] of [[60.5, 36.4], [58.5, 36.6], [62.5, 36.8], [60.5, 37.8]]) if ((this.bear = this.put(makeBear(), x, z, bearYaw, { gap: 0.55 }))) break;
    // round table with the tablet, bar 5
    this.table = this.put(makeRoundTable(r), 93, 61.5, 0);
    // pendant lamps over the first memory (gem at beat 26.25, "吊灯下醒来")
    for (const [x, z] of [[123.2, 76.3], [128.6, 82.2]]) { const L = this.put(makePendant(r, 4.6), x, z, 0, { force: true }); this.dropIn(L, this.tapBefore(beatNear(P, x, z))); }
    this.placeBigTree();
    // the corner pieces: one thing straight ahead of every turn. If you do not turn, you run into it;
    // when you do turn, it answers the tap.
    for (let k = 1; k < P.length - 1; k++) this.cornerPiece(k);
    // bars 33-48: the standing stones, the swing tree, trees and flowers further out (before the heaps, which keep clear of them)
    this.meadowSet();
    // bars 49-52 the bamboo shallows, bars 53-56 the ice cliff
    this.bambooSet();
    this.cliffSet();
    // bars 57-64: the bath, the black-and-white wood, her room at dusk
    this.realitySet();
    this.tabletSet();
    this.memorySet();
    this.finaleSet();          // bars 73-122 (round 14)
    this.roomRugs();           // (round 19) rugs and cushions on the bare floors of the dusk room and the tatami room
    // the way itself: heaps of things that happen to leave a gap (never neat rows)
    this.piles();
    // bigger furniture a little further out, so the room feels full (room part only)
    this.furnish();
    // walls, garlands, light shafts and dust (the room part)
    this.walls();
    // bars 5-8: the glass domes and the evening room under them
    this.domeSet();
    // the light pillar: in the white haze of bar 15, then far out in the canyon's sky, then at the end of the aurora run
    this.pillar();
    // bars 13-16: the ground and blocks of earth build themselves
    this.soilSet();
    this.canyonSet();
    this.snowSet();
  }
  cornerPiece(k) {
    const P = this.P, c = P[k], din = P[k - 1].dir, dout = c.dir, r = this.r, zone = this.zone(c.beat);
    const ux = din === 'A' ? 1 : 0, uz = din === 'B' ? 1 : 0;              // the way you were going
    const ox = dout === 'A' ? 1 : 0, oz = dout === 'B' ? 1 : 0;            // the way you turn
    const long = P[k].beat - P[k - 1].beat >= 1.5;
    const KINDS = {
      room: long ? ['chest', 'lamp', 'books', 'flower', 'cushion'] : ['lamp', 'books', 'flower', 'cushion'],
      dome: ['books', 'flower', 'cushion', 'lamp', 'books', 'flower', 'cushion'],     // the glass rooms: her room's things in daylight
      soil: ['stack3', 'stack2', 'stack1'],
      canyon: ['boulder', 'shrub', 'boulder'], snow: ['boulder', 'boulder', 'shrub'], cave: ['caverock', 'caverock'], aurora: ['pine', 'snowrock'],
      meadow: { slope: ['bloom', 'mrock', 'bloom', 'mbush'], stones: ['mrock', 'bloom', 'mrock'], swing: ['bloom', 'mrock', 'bloom', 'mbush'], lone: ['mrock', 'bloom', 'mrock'], night: ['bloom', 'mbush', 'bloom'] }[bloomPhrase(c.beat)],
      bamboo: ['gcrystal', 'gcrystal'], cliff: c.beat > CLIFF + 5 && k % 3 === 0 ? ['iceblock', 'icecrys'] : ['icecrys', 'iceblock'],
      bath: ['towels', 'bucket', 'bottles', 'bunny'], bw: ['wbox', 'wbox'], dusk: ['cushion', 'books', 'lamp', 'cushion'],
      sky: ['cushion', 'books', 'flower', 'cushion'], street: ['planter', 'cone', 'planter'],
      washi: ['zabuton', 'chabudai', 'potbamboo', 'zabuton', 'andon'], sakura: ['mossrock', 'toro', 'mossrock'], white: ['pixstack', 'pixstack'],
      park: ['bloom', 'pball', 'mbush', 'bloom'], nurse: ['plush', 'cushion', 'books', 'plush'], lab: ['crate', 'drum', 'crate'], home: ['gift', 'gift', 'cushion'], shrine: ['toro', 'mossrock', 'toro'],
      hangar: ['crate', 'drum', 'worklamp'], hill: ['hrock', 'hrock'], launch: ['beacon', 'beacon'], void: ['screen', 'screen'], isle: ['reed', 'reed'], stars: ['starlet', 'starlet'] };
    if (zone === 'meadow' && liftAt(c.beat) > 0.6 && c.beat < M_HIGH - 0.4) return;
    if (zone === 'white') return;        // (round 15, Jerry 2026-12-20 16:09: nothing on the plank of the roll; the tap lights the plank instead: react)   // up on the stones: past the corner there is only the drop (the tap writes code tiles, liftBurst)
    const kinds = KINDS[zone];
    const order = zone === 'room' ? kinds.slice().sort(() => r() - 0.5).sort((a, b) => (a === 'chest' ? -1 : 0) - (b === 'chest' ? -1 : 0))
      : zone === 'dome' || zone === 'bath' || zone === 'dusk' || zone === 'sky' || zone === 'washi' ? kinds.slice().sort(() => r() - 0.5) : kinds;
    for (const kind of order) {
      const p = this.make(kind, c.beat);
      if (zone === 'washi') { p.g.scale.multiplyScalar(1.6); p.w *= 1.6; p.d *= 1.6; p.h *= 1.6; }   // (her room, remembered a size larger: memorySet)
      for (const ahead of [2.0, 2.3, 2.7]) for (const side of [0, -0.5, -1.0, 0.5]) {
        const dist = ahead + p.d / 2;                                        // near edge `ahead` metres past the corner
        const x = c.x + ux * dist + ox * side, z = c.z + uz * dist + oz * side;
        const ry = din === 'A' ? -Math.PI / 2 : Math.PI;                    // front faces the oncoming line
        if (this.put(p, x, z, ry, { b0: c.beat - 6, b1: c.beat + 10 })) {
          this.cornerProp.set(k, p);
          if (p.bud) p.bud();                                               // (a flower by the corner waits in bud for the tap)
          if (zone === 'soil') this.rise(p, c.beat - 2.4);                  // comes up out of the new ground with the blocks
          if (zone === 'canyon' || zone === 'snow' || zone === 'cave' || zone === 'aurora' || zone === 'meadow' || zone === 'bamboo') this.growIn(p.g, c.beat);
          if (zone === 'cave') { this.clipTo('cave', [p.g], 'new'); this.clipTo('aurora', [p.g], 'old'); }   // (not seen ahead in the canyon before the change comes over)
          if (zone === 'aurora') this.clipTo('aurora', [p.g], 'new');
          if (zone === 'cliff') this.growIn(p.g, c.beat, 2.0, 0.4);                    // the way shows late here (chart: reveal, lead 2)
          const rz = REALZ.find(q => q[0] === zone);
          if (rz) this.cutIn(p.g, c.beat, rz[1]);
          if (zone === 'cliff' || rz) (this.cutProps[zone] || (this.cutProps[zone] = [])).push(p);   // gone with the cut after
          return;
        }
      }
    }
  }
  make(kind, beat = 0) {
    const r = this.r;
    switch (kind) {
      case 'jar': return makeJar(r);
      case 'stack1': return makeCairn(r, 1, beat, tween, ease);
      case 'stack2': return makeCairn(r, 2, beat, tween, ease);
      case 'stack3': return makeCairn(r, 3, beat, tween, ease);
      case 'chest': return makeChest(r);
      case 'lamp': return makeLamp(r);
      case 'books': return makeBooks(r);
      case 'flower': return makeFlower(r);
      case 'cushion': return makeCushion(r);
      case 'tower1': return makeTower(r, 1);
      case 'tower2': return makeTower(r, 2);
      case 'tower3': return makeTower(r, 3);
      case 'boulder': return makeBoulder(r);
      case 'shrub': return makeShrub(r);
      case 'pine': return makePine(r, 0.8);
      case 'snowrock': return makeSnowRock(r);
      case 'crystal': return makeCrystal(r);
      case 'caverock': return makeCaveRock(r);
      case 'reed': return makeReedTuft(r);
      case 'bloom': return makeBloom(r, beat >= PARK - 1 ? (beat >= ISLE ? BLOOMC.field : BLOOMC.swing) : BLOOMC[bloomPhrase(beat)]);
      case 'mrock': return makeMossRock(r);
      case 'mbush': return makeMeadowBush(r, beat >= PARK - 1 ? BLOOMC.field : BLOOMC[bloomPhrase(beat)]);
      case 'pball': return makeParkBall(r);
      case 'plush': return makePlush(r);
      case 'crate': return makeCrate(r);
      case 'drum': return makeDrum(r);
      case 'gift': return makeGift(r);
      case 'worklamp': return makeWorkLamp(r);
      case 'beacon': return makeBeacon(r);
      case 'screen': return makeScreen(r);
      case 'hrock': return makeHillRock(r);
      case 'starlet': return makeStarlet(r);
      case 'gcrystal': return makeGreenCrystal(r);
      case 'icecrys': return makeIceCrystal(r);
      case 'iceblock': return makeIceBlock(r);
      case 'towels': return makeTowels(r);
      case 'bucket': return makeBucket(r);
      case 'planter': return makePlanter(r);
      case 'cone': return makeCone(r);
      case 'zabuton': return makeZabuton(r);
      case 'chabudai': return makeChabudai(r);
      case 'potbamboo': return makePotBamboo(r);
      case 'andon': return makeAndon(r);
      case 'mossrock': return makeMossRock(r);
      case 'toro': return makeToro(r);
      case 'pixstack': return makePixStack(r);
      case 'bottles': return makeBottles(r);
      case 'bunny': return makeBunny();
      case 'wbox': return makeWBox(r, r() < 0.18);
    }
  }
  // a hanging lamp drops in on its cord, on a beat, a beat or two before the line comes under it (official 地球's
  // balls on ropes, study 2026-12-17): its pool of light shows on the floor half a beat before, the lamp falls in
  // about 0.2 s, gives a little on the cord, and hangs still. (It was let down slowly, and drawn up again when it was
  // in the way: Jerry, "卡来卡去". Now every lamp hangs where it is never in the way: lampClear.)
  // (round 14, Jerry 2026-12-20 11:03: the lamps that come down at the start should be an answer to a tap) the latest
  // tap a little before the line reaches bn, so the lamp falls the moment you turn, well ahead of the line
  tapBefore(bn, lo = 0.9, hi = 3.4, fb = Math.floor(bn - 1)) {
    let best = null; for (let i = 1; i < this.P.length - 1; i++) { const b = this.P[i].beat; if (b >= bn - hi && b <= bn - lo && (this._dropTaps || new Set()).has(b) === false) best = b; }
    if (best === null) for (let i = 1; i < this.P.length - 1; i++) { const b = this.P[i].beat; if (b >= bn - hi && b <= bn - lo) best = b; }
    (this._dropTaps || (this._dropTaps = new Set())).add(best ?? fb); return best ?? fb;
  }
  dropIn(p, beat, col = 0xffc98a) {
    const g = p.g, base = p.baseY || 0;
    if (!p.pool) {
      const m = new THREE.MeshBasicMaterial({ map: glowTex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      p.pool = new THREE.Mesh(geo('pool', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), m);
      p.pool.scale.set(3.4, 1, 3.4); p.pool.position.set(g.position.x, base + 0.04, g.position.z); p.pool.renderOrder = 3; p.pool.visible = false;
      this.root.add(p.pool); (this.pools || (this.pools = [])).push(p);
    }
    p.poolA = beat - 0.5; p.dropB = beat;
    const pm = p.pool.material, POOL = 0.32;
    g.visible = false; g.position.y = base + 16;
    this.at(beat - 0.5, (instant) => { if (instant) { pm.opacity = POOL; return; } tween(0.3, k => { pm.opacity = POOL * 0.75 * k; }); });
    this.at(beat, (instant) => {
      g.visible = true;
      if (instant) { g.position.y = base; pm.opacity = POOL; return; }
      tween(0.5, k => {
        const f = Math.min(1, k / 0.4);                                     // falls in 0.2 s (gathering speed)
        const settle = k > 0.4 ? -0.28 * Math.sin((k - 0.4) / 0.6 * Math.PI) * (1 - (k - 0.4) / 0.6) : 0;
        g.position.y = base + 16 * (1 - f * f) + settle;
        pm.opacity = POOL * (0.75 + 0.25 * f);
      });
    });
  }
  // the meadow's night lamps (Jerry 2026-12-19: no snapping into place, then swaying; just hang and sway): each one comes
  // down slowly out of the dark, well ahead of the line, and comes to rest without a bounce
  lowerIn(p, beat, dur = 4.5) {
    const g = p.g, base = p.baseY || 0; g.visible = false;
    this.at(beat - dur, (instant) => {
      g.visible = true;
      if (instant) { g.position.y = base; return; }
      tween(dur * SPB, k => { g.position.y = base + 14 * (1 - ease.inOut(k)); });
    });
  }
  // night pieces slide up out of the floor a beat or so before the line gets there
  rise(p, beat) {
    p.g.visible = false; const y0 = 0;
    this.at(beat, (instant) => {
      p.g.visible = true;
      if (instant) { p.g.position.y = y0; return; }
      tween(0.45, k => { p.g.position.y = y0 - 3.2 * (1 - ease.out(k)); p.g.scale.setScalar(0.6 + 0.4 * ease.back(k)); });
    });
  }
  // bars 57-64: what stands near a cut is simply there when the picture cuts (the film); what comes later grows in
  // ahead of the line
  cutIn(o, beat, cut, lead = 2.4) {
    // (no cuts: what stands near the change is there as its front sweeps over it, the rest grows in ahead of the line)
    this.clipTo(REALZ.find(q => q[1] === cut)[0], [o], 'new');
    if (beat - lead > cut - swa(cut)) return this.growIn(o, beat, lead, 0.4);
    o.visible = false; this.at(cut - swa(cut), () => { o.visible = true; });
  }
  // things that grow up out of the ground a few beats before the line comes by: the next place builds itself
  // ahead of the line (a wave that keeps running ahead), so a change of scene is never a cut
  growIn(o, beat, lead = 3.4, dur = 0.5) {
    o.visible = false; const sy = o.scale.y;
    this.at(beat - lead, (instant) => {
      o.visible = true; if (instant) { o.scale.y = sy; return; }
      o.scale.y = 0.001; tween(dur, k => { o.scale.y = Math.max(0.001, sy * ease.back(k)); });
    });
  }
  // ---- the way itself: things lying about in heaps, of every size, at every distance. Nothing in a row.
  // The road is simply where nothing happens to be. A few tall piles of books slump over just before the line.
  piles() {
    const P = this.P, r = this.r, v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3();
    const inst = { mound: [], sr: [], cap: [], cst0: [], cst1: [], cst2: [], ccap: [], pt: [], ps: [], pk: [], ice: [], shard: [], rock0: [], rock1: [], rock2: [], tuft: [], bush: [], book: [], pages: [], cushion: [], button: [], box: [], lid: [], label: [], block: [], d0: [], d1: [], d2: [], d3: [], d4: [], d5: [], d6: [], ball: [], cloth: [], jar: [], jlid: [], jglow: [], blade0: [], blade1: [], blade2: [], mstem: [], mhead: [], mcup: [], mmid: [], msr: [], mcap: [], mpuff: [] }, cubes = [];
    const light = (c) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.35).getHex();
    let I = inst;                                       // (bars 57-64 keep their heaps apart: they come and go with the cuts)
    const instZ = {}, fresh = () => Object.fromEntries(Object.keys(inst).map(k => [k, []]));
    const put1 = (kind, x, y, z, ry, sc, col, tilt = 0) => {
      const M = new THREE.Matrix4().compose(v.set(x, y + this.groundAt(x, z), z), q.setFromEuler(e.set(tilt, ry, tilt * 0.6)), sv.set(sc, sc, sc));
      I[kind].push({ M, col });
      if (kind === 'book') I.pages.push({ M });
      if (kind === 'cushion') I.button.push({ M });
      if (kind === 'box') { I.lid.push({ M, col: light(col) }); I.label.push({ M }); }
      if (kind === 'block') I['d' + Math.floor(r() * 7)].push({ M, col: [COL.ink, COL.rose, COL.slate, 0xf7f3ee][Math.floor(r() * 4)] });
      if (kind === 'jar') { I.jlid.push({ M }); I.jglow.push({ M }); }
    };
    const CUSH = [COL.blush, COL.roseLight, COL.cream, COL.sage], BOX = [COL.cream, COL.blush, COL.sage, 0xa9b6c4, 0xd9b77e];
    const BLK = [COL.rose, COL.cream, COL.slate, COL.ochre, COL.sage, COL.blush], CLO = [COL.cream, COL.blush, COL.sage, 0xd8cfe0];
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const DAY = [['stack', 30], ['cushion', 18], ['boxes', 14], ['blocks', 16], ['cloth', 12], ['ball', 10]];
    const kindOf = () => { let t = r() * 100; for (const [k, w] of DAY) if ((t -= w) < 0) return k; return 'stack'; };
    const RAD = { brock: 0.8, stack: 0.9, cushion: 1.15, boxes: 0.95, blocks: 1.15, cloth: 0.85, ball: 0.95, jar: 0.6, pix: 0.9, rock: 1.0, tuft: 0.6, bush: 0.95, mound: 1.1, srock: 1.0, spine: 1.1, ice: 0.95, shard: 0.7, crock: 1.0, wstone: 0.6, mgrass: 0.6, daisy: 0.6, poppy: 0.6, mstone: 0.6, puffs: 0.55 };
    const element = (kind, x, z, rot, beat) => {
      if (kind === 'stack') {           // a real pile, never one book lying alone: a stack, often a shorter one against it, one or two slid off its foot
        let y = 0; const n = 3 + Math.floor(r() * 5); for (let i = 0; i < n; i++) { put1('book', x + (r() - 0.5) * 0.15, y + 0.13, z + (r() - 0.5) * 0.15, rot + (r() - 0.5) * 0.5, 1, pick(BOOKS)); y += 0.26; }
        if (r() < 0.6) { const a = rot + (r() < 0.5 ? 0 : Math.PI / 2), ox = Math.cos(a) * 0.95, oz = Math.sin(a) * 0.95; let y2 = 0; const n2 = 2 + Math.floor(r() * 3);
          for (let i = 0; i < n2; i++) { put1('book', x + ox + (r() - 0.5) * 0.12, y2 + 0.13, z + oz + (r() - 0.5) * 0.12, rot + 0.3 + (r() - 0.5) * 0.5, 1, pick(BOOKS)); y2 += 0.26; } }
        for (let i = 0, m = Math.floor(r() * 2.5); i < m; i++) { const a = r() * 6.28; put1('book', x + Math.cos(a) * 0.85, 0.13, z + Math.sin(a) * 0.85, r() * 6.28, 1, pick(BOOKS), 0); }
      }
      else if (kind === 'cushion') { put1('cushion', x, 0.31, z, rot, 1, pick(CUSH)); if (r() < 0.4) put1('cushion', x + 0.15, 0.8, z - 0.1, rot + 0.7, 0.8, pick(CUSH)); else if (r() < 0.4) put1('book', x, 0.74, z, rot + 1.1, 0.85, pick(BOOKS)); }
      else if (kind === 'boxes') { let y = 0; const n = 1 + Math.floor(r() * 2.4); for (let i = 0; i < n; i++) { const sc = 1 - 0.14 * i; put1('box', x + (r() - 0.5) * 0.2, y + 0.5 * sc, z + (r() - 0.5) * 0.2, rot + (r() - 0.5) * 0.4, sc, pick(BOX)); y += sc; } }
      else if (kind === 'blocks') {            // (round 11, Jerry 2026-12-20: they ran into each other) side by side, never through each other; one or two sit square on another
        const n = 3 + Math.floor(r() * 4), down = [];
        for (let i = 0, tries = 0; i < n && tries < 40; tries++) {
          const sc = 0.8 + r() * 0.45, a = r() * 6.28, d = down.length ? 0.6 + r() * 0.7 : 0, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, R = 0.75 * sc * 0.72;
          if (down.some(o => Math.hypot(o.x - bx, o.z - bz) < o.R + R + 0.04)) continue;
          const ry = r() * 6.28; down.push({ x: bx, z: bz, R, sc, ry }); put1('block', bx, 0.375 * sc, bz, ry, sc, pick(BLK)); i++;
        }
        for (const o of down) if (r() < 0.3) { const s2 = o.sc * (0.75 + r() * 0.15); put1('block', o.x, 0.75 * o.sc + 0.375 * s2, o.z, o.ry + (r() - 0.5) * 0.5, s2, pick(BLK)); }
      }
      else if (kind === 'cloth') { let y = 0; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { put1('cloth', x + (r() - 0.5) * 0.2, y + 0.08, z + (r() - 0.5) * 0.2, rot + (r() - 0.5) * 0.5, 1, pick(CLO)); y += 0.16; } }
      else if (kind === 'ball') { put1('ball', x, 0.55, z, r() * 6.28, 1, 0xffffff, (r() - 0.5) * 1.2); put1('block', x + 0.8, 0.33, z - 0.3, r() * 3, 0.85, pick(BLK)); }
      else if (kind === 'jar') { const n = 1 + Math.floor(r() * 2.2); for (let i = 0; i < n; i++) put1('jar', x + (r() - 0.5) * 0.7, 0, z + (r() - 0.5) * 0.7, r() * 6.28, 0.75 + r() * 0.35); }
      else if (kind === 'mound') { const sc = 0.8 + r() * 0.7; put1('mound', x, 0, z, r() * 6.28, sc); }
      else if (kind === 'crock') { const n = 1 + Math.floor(r() * r() * 3.5); for (let i = 0; i < n; i++) { const sc = (i ? 0.25 : 0.4) + r() * r() * 1.0, k = Math.floor(r() * 3), xx = x + (i ? (r() - 0.5) * 1.6 : 0), zz = z + (i ? (r() - 0.5) * 1.6 : 0);
        put1('cst' + k, xx, -0.05 * sc, zz, r() * 6.28, sc, pick(CAVEROCK)); if (sc > 0.32) put1('ccap', xx, sc * (0.76 + 0.1 * k), zz, r() * 6.28, sc * 0.66); } }
      else if (kind === 'srock') { const sc = 0.55 + r() * 0.5; put1('sr', x, sc * 0.55, z, r() * 6.28, sc, pick([0x7d8796, 0x6d7685, 0x8a93a1])); put1('cap', x, sc * 0.86, z, r() * 6.28, sc); }
      else if (kind === 'spine') { const sc = 0.45 + r() * 0.35; const ry = r() * 6.28; put1('pt', x, 0, z, ry, sc, pick([0xffffff, 0xeef6f0, 0xe2ece6])); put1('pk', x, 0, z, ry, sc); }
      else if (kind === 'ice') { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const sc = 0.5 + r() * 0.6; put1('ice', x + (r() - 0.5) * 0.8, sc * 0.5, z + (r() - 0.5) * 0.8, r() * 6.28, sc, undefined, (r() - 0.5) * 0.6); } }
      else if (kind === 'shard') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = 0.35 + r() * 0.45; put1('shard', x + (r() - 0.5) * 0.9, sc * 1.4, z + (r() - 0.5) * 0.9, r() * 6.28, sc, undefined, (r() - 0.5) * 0.8); } }
      else if (kind === 'rock') { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = (i ? 0.35 : 0.6) + r() * 0.55, a = r() * 6.28, d = i ? 0.5 + r() * 0.5 : 0;
          put1('rock' + Math.floor(r() * 3), x + Math.cos(a) * d, sc * 0.55, z + Math.sin(a) * d, r() * 6.28, sc, pick(ROCKC), (r() - 0.5) * 0.4); } }
      else if (kind === 'brock') { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = (i ? 0.15 : 0.24) + r() * 0.2, a = r() * 6.28, d = i ? 0.3 + r() * 0.4 : 0;     // the wood's road: pale stones
          put1('rock' + Math.floor(r() * 3), x + Math.cos(a) * d, sc * 0.5, z + Math.sin(a) * d, r() * 6.28, sc, pick([0x9a9894, 0x7c7a78, 0xb2b0aa, 0x66625f]), (r() - 0.5) * 0.4); } }
      else if (kind === 'tuft') { for (let i = 0; i < 3; i++) put1('tuft', x + (r() - 0.5) * 0.8, 0, z + (r() - 0.5) * 0.8, r() * 6.28, 0.8 + r() * 0.6); }
      else if (kind === 'bush') { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const sc = 0.5 + r() * 0.4; put1('bush', x + (r() - 0.5) * 0.7, 0, z + (r() - 0.5) * 0.7, r() * 6.28, sc * 0.85, pick(GREENS)); } }
      else if (kind === 'mgrass') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) put1('blade' + (i % 3), x + (r() - 0.5) * 0.8, 0, z + (r() - 0.5) * 0.8, r() * 6.28, 0.55 + r() * 0.25, pick(MGRASS)); }
      else if (kind === 'daisy' || kind === 'poppy') {      // a clump of flowers on leaning stems, a tuft of leaves at the foot
        const cols = kind === 'poppy' ? BLOOMC.field : BLOOMC[bloomPhrase(beat)], c0 = pick(cols), n = 3 + Math.floor(r() * 4);
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28, dd = r() * 0.45, h = 0.26 + r() * 0.34, base = new THREE.Vector3(x + Math.cos(a) * dd, 0, z + Math.sin(a) * dd);
          const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35));
          inst.mstem.push({ M: new THREE.Matrix4().compose(base, qq, new THREE.Vector3(1, h, 1)) });
          const tip = new THREE.Vector3(0, h, 0).applyQuaternion(qq).add(base);
          inst[kind === 'poppy' ? 'mcup' : 'mhead'].push({ M: new THREE.Matrix4().compose(tip, qq, new THREE.Vector3(1, 1, 1)), col: r() < 0.7 ? c0 : pick(cols) });
          inst.mmid.push({ M: new THREE.Matrix4().compose(tip.clone().add(new THREE.Vector3(0, 0.012, 0)), qq, new THREE.Vector3(0.055, 0.045, 0.055)), col: kind === 'poppy' ? 0x3a2626 : 0xffc02e });
        }
        put1('blade0', x, 0, z, r() * 6.28, 0.38, pick(MGREENS));
      }
      else if (kind === 'wstone') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const sc = 0.18 + r() * 0.22, a = r() * 6.28, d = i ? 0.3 + r() * 0.6 : 0; put1('msr', x + Math.cos(a) * d, sc * 0.5, z + Math.sin(a) * d, r() * 6.28, sc, pick([0xf4f2ec, 0xeceae2, 0xfbfaf6])); } }
      else if (kind === 'mstone') { const sc = 0.35 + r() * 0.33; put1('msr', x, sc * 0.55, z, r() * 6.28, sc, pick(MSTONE)); void MOSS; if (r() < 0.6) put1('blade1', x + sc, 0, z - sc * 0.5, r() * 6.28, 0.45, pick(MGREENS)); }
      else if (kind === 'puffs') {          // dandelion clocks, the afternoon at the swing
        const n = 2 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) { const a = r() * 6.28, dd = r() * 0.4, h = 0.3 + r() * 0.3, px = x + Math.cos(a) * dd, pz = z + Math.sin(a) * dd;
          inst.mstem.push({ M: new THREE.Matrix4().compose(new THREE.Vector3(px, 0, pz), new THREE.Quaternion(), new THREE.Vector3(0.8, h, 0.8)) });
          inst.mpuff.push({ M: new THREE.Matrix4().compose(new THREE.Vector3(px, h + 0.06, pz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)) }); }
        put1('blade2', x, 0, z, r() * 6.28, 0.42, pick(MGREENS));
      }
      else if (kind === 'pix') {             // night: a clump of glowing cubes that slides up out of the floor
        const n = 1 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) { const S = 0.5 + r() * 0.85, a = r() * 6.28, d = i ? 0.4 + r() * 0.4 : 0, up = i === 2 && r() < 0.5;
          cubes.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: up ? 0.9 : 0, S, ry: r() * 1.5, when: beat - 1.4 - r() * 0.5 }); }
      }
    };
    this.topples = 0;
    // heaps: a few things of one sort pushed together (books with books, toys with toys), heap after heap,
    // the first piece of each heap close to the way, the rest spilling outward; between heaps, a gap of any size
    const STHEMES = [['mound', 'srock', 'spine'], ['srock', 'srock', 'mound'], ['spine', 'mound', 'mound'], ['srock', 'mound', 'mound']];
    const ITHEMES = [['crock', 'crock'], ['crock'], ['crock', 'crock', 'crock']];     // the cave: dark blue stones capped with snow (the film, bar 27.4)
    const CTHEMES = [['rock', 'rock', 'tuft'], ['rock', 'bush', 'tuft', 'rock'], ['rock', 'rock', 'rock'], ['bush', 'tuft', 'rock']];
    const THEMES = [['stack', 'stack', 'stack', 'cloth'], ['cushion', 'cushion', 'cloth', 'stack'], ['blocks', 'ball', 'blocks', 'stack'], ['boxes', 'boxes', 'stack', 'cushion'], ['cloth', 'cushion', 'stack', 'ball']];
    const MTHEMES = {          // the meadow, phrase by phrase: grass and daisies on the slope, mossy stones among the standing stones, every colour in the field, dandelions at the swing
      slope: [['mgrass', 'mgrass', 'daisy'], ['daisy', 'daisy', 'mgrass'], ['mstone', 'mgrass', 'mgrass'], ['mgrass', 'daisy', 'mstone']],
      stones: [['mstone', 'mstone', 'mgrass'], ['mgrass', 'mstone', 'daisy'], ['mstone', 'daisy', 'mgrass', 'mgrass']],
      field: [['poppy', 'poppy', 'mgrass'], ['poppy', 'daisy', 'poppy'], ['mgrass', 'poppy', 'poppy']],
      swing: [['mgrass', 'mgrass', 'puffs'], ['puffs', 'mgrass', 'daisy'], ['mstone', 'mgrass', 'puffs']],
      lone: [['wstone', 'mgrass', 'wstone'], ['mgrass', 'wstone', 'daisy'], ['wstone', 'wstone', 'mgrass']],     // small white stones (the film, bar 44)
      night: [['mgrass', 'daisy', 'mgrass'], ['daisy', 'mgrass', 'mstone'], ['mgrass', 'mgrass', 'daisy']] };
    const REAL = {             // bars 57-64: folded towels in the bath, pale stones on the wood's road, her room's things at dusk (fewer: calm, like the film)
      bath: [['cloth', 'cloth'], ['cloth']],
      bw: [['brock', 'brock'], ['brock']], dusk: THEMES,
      sky: [['cushion', 'cushion', 'stack'], ['stack', 'cloth'], ['cushion', 'stack']] };
    const DTHEMES = [['stack', 'stack', 'cloth'], ['cushion', 'cushion', 'cloth', 'stack'], ['boxes', 'stack', 'blocks'], ['stack', 'stack', 'cloth', 'cushion'], ['ball', 'blocks', 'stack']];   // the glass rooms: the same room's things, in daylight
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1], L = (b.beat - a.beat) * MPB, ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      if (a.beat < SOIL - 2 && L >= 4 && r() < 0.6) this.topple(a, L, ux, uz, r() < 0.5 ? 1 : -1);
      for (const side of [1, -1]) {
        let s = -0.6 + r() * 1.6;
        while (s < L + 0.6) {
          const bb = a.beat + s / MPB, zn = this.zone(bb);
          const span = 1.0 + r() * 2.0;
          if (zn === 'soil') { s += span + 0.5 + r() * r() * 4.5; continue; }       // bars 13-16: the earth blocks are the heaps
          if (zn === 'bamboo' || zn === 'cliff') { s += span; continue; }            // bars 49-56 lay their own (bambooSet, cliffSet)
          const ST = zn === 'cave' ? ITHEMES : STHEMES, pickT = (T) => T[Math.floor(r() * T.length)];
          const theme = REAL[zn] ? pickT(REAL[zn]) : zn === 'meadow' ? pickT(MTHEMES[bloomPhrase(bb)]) : zn === 'cave' || zn === 'aurora' ? pickT(ST) : zn === 'canyon' || zn === 'snow' ? pickT(CTHEMES) : zn === 'dome' ? pickT(DTHEMES) : pickT(THEMES);
          const room = zn === 'room' || zn === 'dome';       // (Jerry 2026-12-19: her room's things looked strewn about: fewer, fuller heaps, more floor between)
          const n = REAL[zn] ? 1 + Math.floor(r() * 2.5) : room ? 3 + Math.floor(r() * 4) : 2 + Math.floor(r() * 4);
          for (let i = 0; i < n; i++) {
            const along = s + (r() - 0.5) * span * (room ? 0.55 : 1), beat = a.beat + along / MPB; if (beat < -1.6) continue;
            if (/^(soil|bamboo|cliff|street|washi|sakura|white|park|nurse|lab|home|shrine|hangar|hill|launch|void|isle|stars)$/.test(this.zone(beat))) continue;   // (the street and the memories are furnished by tabletSet, memorySet)
            const kind = theme[Math.floor(r() * theme.length)], R = RAD[kind], zb = this.zone(beat);
            if ((REAL[zb] || REAL[zn]) && zb !== zn) continue;          // (a heap never runs over a cut)
            I = REAL[zb] ? (instZ[zb] || (instZ[zb] = fresh())) : inst;
            const near = HALF + GAP + 0.05 + (i === 0 ? r() * 0.35 : r() * r() * (room ? 1.5 : 2.6));
            const lat = side * (near + R), x = a.x + ux * along + uz * lat, z = a.z + uz * along + ux * lat;
            if (!this.fits(x - R, x + R, z - R, z + R, { b0: beat - 4, b1: beat + 4 })) continue;
            this.boxes.push({ x0: x - R * 0.8, x1: x + R * 0.8, z0: z - R * 0.8, z1: z + R * 0.8 });
            element(kind, x, z, r() * 6.28, beat);
          }
          s += span + (zn === 'meadow' ? 0.3 + r() * r() * 3 : REAL[zn] ? 1.6 + r() * r() * 7 : room ? 1.6 + r() * 4.5 : 0.5 + r() * r() * 4.5);
        }
      }
    }
    // (Jerry 2026-12-21 11:18) a little secret in her room: seven blocks in a row beside the way spell SHELTER, turned to
    // be read from where the camera looks (letters upright, left to right across the picture)
    { I = inst; const mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, WORD = [0, 1, 2, 3, 4, 2, 5], SC = 0.82, SP = 0.68;
      found: for (let bb = 3; bb < 18; bb += 0.25) for (const sd of [1, -1]) {
        const m = mid.reduce((a, c) => Math.abs(c.beat - bb) < Math.abs(a.beat - bb) ? c : a, mid[0]);
        if (this.zone(bb) !== 'room') continue;
        const at = WORD.map((k, i) => { const lat = sd > 0 ? 2.5 + i * SP : -(2.5 + (6 - i) * SP); return { k, x: m.x + PX * lat, z: m.z + PZ * lat }; });
        if (!at.every(o => this.fits(o.x - 0.36, o.x + 0.36, o.z - 0.36, o.z + 0.36, { b0: bb - 6, b1: bb + 6 }))) continue;
        const rr = rng(1225);
        for (const o of at) { const ry = -3 * Math.PI / 4 + (rr() - 0.5) * 0.16, M = new THREE.Matrix4().compose(v.set(o.x + (rr() - 0.5) * 0.06, 0.375 * SC + this.groundAt(o.x, o.z), o.z + (rr() - 0.5) * 0.06), q.setFromEuler(e.set(0, ry, 0)), sv.set(SC, SC, SC));
          const col = [COL.rose, COL.slate, COL.ochre, COL.sage][(WORD.indexOf(o.k) + at.indexOf(o)) % 4]; I.block.push({ M, col }); I['d' + o.k].push({ M, col: 0xffffff });
          this.boxes.push({ x0: o.x - 0.36, x1: o.x + 0.36, z0: o.z - 0.36, z1: o.z + 0.36 }); }
        this.shelterWord = { beat: bb, x: at[3].x, z: at[3].z }; break found;
      } }
    const mk = (kind, g, m, I0 = inst) => { const list = I0[kind]; if (!list || !list.length) return;
      const im = new THREE.InstancedMesh(g, m, list.length); const col = new THREE.Color();
      list.forEach((o, i) => { im.setMatrixAt(i, o.M); if (o.col !== undefined) im.setColorAt(i, col.set(o.col)); });
      im.castShadow = true; im.receiveShadow = true; this.root.add(im); };
    // one wind over the land (look.js): grass and stems bend from the foot, flower heads ride on their stems' tips
    const WINDK = { blade0: [0.09, 0], blade1: [0.09, 0], blade2: [0.09, 0], mstem: [0.07, 0], mhead: [0.07, 1], mcup: [0.07, 1], mmid: [0.07, 1], mpuff: [0.07, 1], tuft: [0.08, 0], bush: [0.025, 1] };
    const windy = (kind, m) => WINDK[kind] ? setWind(m, ...WINDK[kind]) : m;
    const canyonMk = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, windy(kind, waveMat(m))); for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; o.frustumCulled = false; this.canyonObjs.push(o); } };
    for (let k = 0; k < 3; k++) canyonMk('rock' + k, crackRock(k, 16), rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })));
    const snowMk = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, waveMat(m)); for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; o.frustumCulled = false; this.snowObjs.push(o); } };
    const PG = pineGeos();
    snowMk('mound', geo('mound', () => jitterGeo(new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0.05, 710).scale(1.2, 0.55, 1.0)), snowSoftMat());
    snowMk('sr', rockGeo(2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    for (let k = 0; k < 3; k++) snowMk('cst' + k, caveStoneGeo(k), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    snowMk('ccap', geo('ccap2', () => caveCapGeo().clone().scale(1, 0.55, 1)), snowSoftMat());
    snowMk('cap', snowCapGeo().clone().scale(0.85, 0.35, 0.85), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.8 }));
    { const F = PL.pineTreeGeo(2, { H: 4.6 });            // (round 16) the snow's firs: boughs of needle fronds, snow on them
      snowMk('pt', F.leaves, snowable(PL.leafMat(PL.leafTex([0x2f5a4a, 0x365f4f, 0x2b5245, 0x3d6a52], 'needle', 1)), PINESNOW));
      snowMk('pk', F.wood, PL.barkMat(0x5b4537)); }
    snowMk('ice', geo('icechunk', () => jitterGeo(new THREE.IcosahedronGeometry(0.7, 0), 0.2, 720)), iceMat(0.35, 0.8));
    snowMk('shard', crystalGeo(2), iceMat(0.7, 0.85));
    const meadowMk = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, windy(kind, waveMat(m))); for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; o.frustumCulled = false; this.meadowObjs.push(o); } };
    for (let k = 0; k < 3; k++) meadowMk('blade' + k, bladesGeo(k), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));
    meadowMk('mstem', stemGeo(), flatMat(0x5f9a3a));
    meadowMk('mhead', petalsGeo(9, 0.15, 0.05, 0.35), new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }));
    meadowMk('mcup', petalsGeo(5, 0.14, 0.075, 0.6), new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide }));
    meadowMk('mmid', fmidGeo(), new THREE.MeshStandardMaterial({ roughness: 0.6 }));
    meadowMk('msr', mossyRockGeo(1), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    meadowMk('mcap', mossCapGeo(), new THREE.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: 0.95 }));
    meadowMk('mpuff', geo('puff', () => new THREE.IcosahedronGeometry(0.1, 1)), new THREE.MeshStandardMaterial({ color: 0xfbfbf4, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.15 }));
    canyonMk('tuft', tuftGeo(), flatMat(0x7f9a4e));
    canyonMk('bush', PL.bushGeo(30, { W: 1.1, H: 1.2 }).leaves, paleLeafMat());   // (round 16: leaf cards on twigs, tinted per bush)
    const BG = bookGeos(), XG = boxGeos();
    const roomKinds = (mk) => {        // her room's things (also the bath's towels and jars, and her room again at dusk)
    mk('book', BG.cover, new THREE.MeshStandardMaterial({ roughness: 0.75 }));
    mk('pages', BG.pages, mat(COL.cream));
    mk('cushion', pillowGeo(1.6, 0.62, 1.6), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    mk('button', geo('btn', () => new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.55, 1).translate(0, 0.305, 0)), mat(COL.rose));
    mk('box', XG.body, new THREE.MeshStandardMaterial({ roughness: 0.85 }));
    mk('lid', XG.lid, new THREE.MeshStandardMaterial({ roughness: 0.8 }));
    mk('label', XG.label, mat(0xf7f3ee));
    mk('block', rboxLite(0.75, 0.75, 0.75, 0.1), new THREE.MeshStandardMaterial({ roughness: 0.55 }));
    for (let k = 0; k < 7; k++) mk('d' + k, blockDecalGeo(), new THREE.MeshStandardMaterial({ map: letterTex(k), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    mk('ball', ballGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
    mk('cloth', pillowGeo(1.3, 0.2, 0.95, 0.15, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    const jb = geo('jarBody', () => new THREE.LatheGeometry([[0.001, 0], [0.38, 0], [0.43, 0.06], [0.44, 0.7], [0.4, 0.86], [0.3, 0.95], [0.3, 1.04]].map(([x, y]) => new THREE.Vector2(x, y)), 26));
    mk('jglow', geo('jglow', () => new THREE.SphereGeometry(0.27, 14, 10).scale(1, 1.35, 1).translate(0, 0.45, 0)), this.jarGlowMat || (this.jarGlowMat = mat(0xfff0d0, { unique: true, e: 0xffbe6a, ei: 1.4 })));
    mk('jar', jb, mat(0xfff3e4, { op: 0.4, r: 0.08, e: 0xffc27a, ei: 0.2, side: THREE.DoubleSide, dw: false }));
    mk('jlid', geo('jlid', () => new THREE.CylinderGeometry(0.33, 0.33, 0.12, 20).translate(0, 1.08, 0)), mat(COL.brass, { r: 0.3, m: 0.7 }));
    };
    roomKinds(mk);
    for (const zn in instZ) {          // bars 57-64: shown with their place (realityUpdate), and coming up with the floor
      const mkz = (kind, g, m) => { const n0 = this.root.children.length; mk(kind, g, waveMat(m), instZ[zn]);
        for (let i = n0; i < this.root.children.length; i++) { const o = this.root.children[i]; o.visible = false; o.frustumCulled = false; this.realObjs[zn].push(o); } };
      roomKinds(mkz);
      for (let k = 0; k < 3; k++) mkz('rock' + k, rockGeo(k), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
    }
    const cubeM = this.pixCubeMat = new THREE.MeshStandardMaterial({ color: 0xdff8ff, emissive: COL.pixel, emissiveIntensity: 1.0, roughness: 0.3 });
    const cube = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), cubeM, Math.max(1, cubes.length));
    cube.castShadow = true; cube.receiveShadow = true; this.root.add(cube);
    this.pileSet = { cubes, cube };
  }
  topple(a, L, ux, uz, side) {
    const r = this.r, s = L * (0.3 + r() * 0.4), beat = a.beat + s / MPB;
    const ox = uz * side, oz = ux * side, D = 1.0, near = HALF + GAP + 0.5;
    const cx = a.x + ux * s + ox * (near + D / 2), cz = a.z + uz * s + oz * (near + D / 2);
    const n = 5 + Math.floor(r() * 3), H = n * 0.26;
    if (!this.fits(cx - 0.9, cx + 0.9, cz - 0.9, cz + 0.9, { b0: beat - 4, b1: beat + 4 })) return;
    if (!this.fits(Math.min(cx, cx + ox * (H + 0.6)) - 0.8, Math.max(cx, cx + ox * (H + 0.6)) + 0.8, Math.min(cz, cz + oz * (H + 0.6)) - 0.8, Math.max(cz, cz + oz * (H + 0.6)) + 0.8, { b0: beat - 4, b1: beat + 4 })) return;
    const pivot = new THREE.Group(); pivot.position.set(cx + ox * D / 2, 0, cz + oz * D / 2); this.root.add(pivot);
    for (let i = 0; i < n; i++) {
      const bg = bookGeos(), b = mesh(bg.cover, mat(BOOKS[Math.floor(r() * BOOKS.length)]), -ox * D / 2 + (r() - 0.5) * 0.12, 0.13 + i * 0.26, -oz * D / 2 + (r() - 0.5) * 0.12);
      b.add(mesh(bg.pages, mat(COL.cream), 0, 0, 0));
      b.rotation.y = (ux ? 0 : Math.PI / 2) + (r() - 0.5) * 0.35; pivot.add(b);
    }
    this.boxes.push({ x0: cx - 0.9, x1: cx + 0.9, z0: cz - 0.9, z1: cz + 0.9 });
    // tip outward: about the road's direction, the top moving away from the road
    const ax = new THREE.Vector3(ux, 0, uz), sign = Math.sign((uz * 0 - 0 * 1) * ox + (ux * 1 - uz * 0) * oz - (uz * 1) * ox) || 1;
    const cross = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 1, 0));
    const dir = Math.sign(cross.x * ox + cross.z * oz) || sign;
    this.at(beat - 0.8, (instant) => {
      const end = 1.32 * dir;
      if (instant) { pivot.quaternion.setFromAxisAngle(ax, end); return; }
      tween(0.42, k => { const t = k < 0.85 ? (k / 0.85) ** 2 : 1 - Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.05; pivot.quaternion.setFromAxisAngle(ax, end * t); });
    });
    this.topples++;
  }
  pileUpdate(beat, all = false) {
    const { cubes, cube } = this.pileSet, M = new THREE.Matrix4(), Ry = new THREE.Matrix4(), S = new THREE.Matrix4(), RISE = 0.7;
    let dirty = false;
    cubes.forEach((c, i) => {
      const p = (beat - c.when) / RISE;
      if (!all && (p < -0.2 || p > 1.4) && c.done === (p > 1.4)) return;
      c.done = p > 1.4;
      const k = clamp(p, 0, 1), y = -c.S * 1.3 * (1 - ease.back(k)), s = p <= 0 ? 0.0001 : c.S;
      M.makeTranslation(c.x, c.y + y + c.S / 2, c.z).multiply(Ry.makeRotationY(c.ry)).multiply(S.makeScale(s, s, s));
      cube.setMatrixAt(i, M); dirty = true;
    });
    if (dirty) cube.instanceMatrix.needsUpdate = true;
  }
  furnish() {
    const mid = this.midline(), r = this.r, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const makers = [makeDeskCorner, makeReadingNook, makeBigPlant, makeToyPile, makeReadingNook, makeBigPlant, makeDeskCorner, makeToyPile];
    this.vignettes = [];
    let i = 0, acc = 2, side = 1;
    for (const m of mid) {
      if (m.beat > DOME - 4) break;
      if ((acc += 1) < 7) continue;
      acc = r() * 2;
      const make = makers[i % makers.length];
      let done = false;
      for (const lat of [8.4, 9.4, 7.6, 10.2]) for (const along of [0, 2, -2]) {
        if (done) break;
        const p = make(r), x = m.x + PX * side * lat + Math.SQRT1_2 * along, z = m.z + PZ * side * lat + Math.SQRT1_2 * along;
        const ry = side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;           // face the road
        if (this.put(p, x, z, ry, { gap: 1.4 })) { this.vignettes.push({ g: p.g, beat: m.beat, H: p.h, x, z }); i++; done = true; }
      }
      side = -side;
    }
    this.clusters();
  }
  // small groups (never single things) in the band between the road and the room's corners
  clusters() {
    const mid = this.midline(), r = this.r, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const kinds = [['books', 'cushion'], ['flower', 'books', 'books'], ['lamp', 'cushion'], ['books', 'books', 'flower'], ['cushion', 'cushion', 'books']];
    let acc = 0, side = -1, n = 0;
    for (const m of mid) {
      if (m.beat > DOME - 3) break;
      if ((acc += 1) < 5) continue;
      acc = r() * 1.5; side = -side;
      const set = kinds[n++ % kinds.length], lat = 4.6 + r() * 1.6;
      const cx = m.x + PX * side * lat, cz = m.z + PZ * side * lat;
      set.forEach((kind, j) => {
        const p = this.make(kind), a = j * 2.1 + r(), d = j === 0 ? 0 : 1.3 + r() * 0.5;
        for (let t = 0; t < 3; t++) if (this.put(p, cx + Math.cos(a + t) * d, cz + Math.sin(a + t) * d, Math.floor(r() * 4) * Math.PI / 2, { gap: 1.0 })) break;
      });
    }
  }
  // ------------------------------------------------------------ bars 6-12: the glass rooms in the sky
  // The film (bars 6-12): her room's walls fly off as tiles and it is a room of glass high over the clouds, pale blue
  // daylight, white globe lamps on long black cords, a brass bed, a chest of drawers. Here: four round domes of glass on
  // a fine white frame (Jerry liked the old build's dome as an idea), overlapping like soap bubbles: where two meet, an
  // arch stands across the way; a white rim with a steel rail runs round the foot of the glass. Inside, the room goes
  // on: low bookcases against the glass, corners with a reading chair, a telescope, a plant; white globe lamps over the
  // way. The frame shows itself as the walls fly off (bar 6); the line leaves through a gap in the last one (bar 12).
  domeSet() {
    const r = rng(505), P = this.P, domes = this.domes, D0 = domes[0], objs = this.domeObjs = [], frame = this.domeFrame = [], doorB = this.domeDoor;
    const exitB = this.domeExit, exitP = this.posAt(exitB), nE = D0.nrm(exitP.x, 0, exitP.z), [eu0, ev0] = D0.loc(exitP.x, exitP.z), fE = D0.fOf(Math.atan2(ev0 / D0.b, eu0 / D0.a));
    const exDir = this.posAt(exitB + 0.01).dir, eux = exDir === 'A' ? 1 : 0, euz = 1 - eux;
    // where the line meets the glass: the foot of the wall, just ahead of the head
    const hit = this.domeHit = { b: exitB, x: exitP.x, y: 0.45, z: exitP.z, ux: eux, uz: euz };
    // ---- the glass: rings of nodes, fewer toward the top, joined into triangles
    const nodes = [], tris = [];
    const zip = (A, B) => {               // triangles between two rings, walking both round by angle
      const out = [], nA = A.length, nB = B.length;
      if (nB === 1) { for (let i = 0; i < nA; i++) out.push([A[i], A[(i + 1) % nA], B[0]]); return out; }
      let j0 = 0, t0 = -Infinity;
      B.forEach((q, j) => { const tt = q.t <= A[0].t ? q.t : q.t - 1; if (tt > t0) { t0 = tt; j0 = j; } });
      let i = 0, j = 0;
      while (i < nA || j < nB) {
        const a = A[i % nA], b = B[(j0 + j) % nB];
        if (j >= nB || (i < nA && A[0].t + (i + 1) / nA <= t0 + (j + 1) / nB)) { out.push([a, A[(i + 1) % nA], b]); i++; }
        else { out.push([a, B[(j0 + j + 1) % nB], b]); j++; }
      }
      return out;
    };
    for (const d of domes) {
      const K = 22, N0 = Math.max(36, Math.round(d.per / 3.0)), rings = [];   // (fine: the glass is a smooth bubble)
      for (let k = 0; k <= K; k++) {
        const e = (k / K) * Math.PI / 2, n = k === K ? 1 : Math.max(3, Math.round(N0 * Math.cos(e) ** (2 / d.pw))), off = (k % 2) * 0.5, ring = [];
        for (let i = 0; i < n; i++) {
          const t = ((i + off) / n) % 1, q = d.pt(d.tOf(t), e);
          ring.push({ t, id: nodes.push({ x: q.x, y: q.y, z: q.z, d }) - 1 });
        }
        ring.sort((p, q) => p.t - q.t); rings.push(ring);
      }
      for (let k = 0; k < K; k++) for (const t of zip(rings[k], rings[k + 1])) tris.push([t[0].id, t[1].id, t[2].id, d]);
    }
    // glass: smooth normals from the dome's own shape, so the rim catches the light like a bubble
    const gp = [], gn = [];
    for (const t of tris) for (const id of t.slice(0, 3)) {
      const n = nodes[id], d = t[3]; gp.push(n.x, n.y, n.z);
      const v = d.nrm(n.x, n.y, n.z); gn.push(v.x, v.y, v.z);
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3));
    // the break: a hole opens where the line hits, and cracks run out through the glass round it, lit for a moment
    const glassM = this.domeGlass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTint: { value: new THREE.Color(0xdcefff) }, uRim: { value: new THREE.Color(0xffffff) }, uOp: { value: 0 }, uT: { value: 0 }, uRise: { value: 1e4 },
        uHit: { value: new THREE.Vector3(hit.x, hit.y, hit.z) }, uTan: { value: new THREE.Vector3(-nE.z, 0, nE.x).normalize() }, uHole: { value: 0 }, uCrack: { value: 0 }, uFlash: { value: 0 } },
      vertexShader: `varying vec3 vN, vW; varying float vNear;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
          vec4 mv = viewMatrix * w; vNear = smoothstep(5.0, 14.0, length(mv.xyz)); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uTint, uRim, uHit, uTan; uniform float uOp, uT, uRise, uHole, uCrack, uFlash; varying vec3 vN, vW; varying float vNear;
        ${MOSGLSL}
        void main() { if (vW.y > uRise) discard;              // bar 6: the glass grows up from its foot (domeRise)
          float mpre; if (mosGone(vW, mpre) > 0.5) discard;   // (round 16) the mosaic front
          vec3 dv = vW - uHit; float dd = length(dv);
          vec2 tp = vec2(dot(dv, uTan), dv.y); float ang = atan(tp.y, tp.x);
          float jag = 0.55 + 0.3 * sin(ang * 7.0 + 1.3) + 0.15 * sin(ang * 17.0);
          if (dd < uHole * jag) discard;                        // the hole, its edge jagged
          vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), V)), 2.4);
          float sheen = smoothstep(0.94, 1.0, sin(dot(vW, vec3(0.05, 0.07, 0.035)) - uT * 0.15)) * 0.3;   // a slow glint sliding over the glass
          float edge = uRise < 1e3 ? smoothstep(1.6, 0.0, uRise - vW.y) : 0.0;           // the growing edge glows
          float crack = 0.0;
          if (uCrack > 0.0 && dd < uCrack) {
            float k = ang * 11.0 / 6.2832 + 0.035 * sin(dd * 0.8 + ang * 9.0) + 0.02 * sin(dd * 3.1 + ang * 4.0);
            float g = abs(fract(k + 0.5) - 0.5), w = 0.05 / max(dd, 0.4) * 13.0 / 6.2832;
            crack = 1.0 - smoothstep(0.0, w, g);                                      // cracks running out from the hit
            for (int i = 0; i < 3; i++) { float rr = 1.3 + float(i) * 1.9 + 0.35 * sin(ang * 4.0 + float(i)); crack = max(crack, (1.0 - smoothstep(0.0, 0.06, abs(dd - rr))) * step(0.45, fract(ang * 2.1 + float(i) * 0.37))); }
            crack *= smoothstep(uCrack, uCrack - 2.0, dd);
          }
          float a = clamp((0.07 + 0.5 * f + sheen + 0.55 * edge + crack * (0.55 + 0.4 * uFlash) + 0.6 * mpre) * uOp * vNear, 0.0, 0.9);
          gl_FragColor = vec4(mix(uTint, uRim, f) + sheen * 0.6 + edge * vec3(0.6, 0.9, 1.0) + crack * (0.4 + uFlash) + mpre * vec3(0.35, 0.95, 1.0), a); }` });
    glassM.uniforms.uMosT = MOS.t; glassM.uniforms.uMosHit = MOS.hit; MOS.hit.value.set(hit.x, hit.y, hit.z);
    const glass = new THREE.Mesh(gg, glassM); glass.renderOrder = 4; glass.frustumCulled = false; this.root.add(glass); objs.push(glass); frame.push(glass);
    // the frame (Jerry 2026-12-17: the triangle frame looked cheap): a conservatory's, slender white ribs from the foot
    // to the crown, rings round, a crown ring and a little brass finial on top. The ribs stand either side of the place
    // the line will break out, never across it. They dissolve near the camera
    const strutM = fadeNear(new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.3, metalness: 0.15, emissive: 0x20262e, emissiveIntensity: 1 }), 5, 15);
    const hubM = fadeNear(new THREE.MeshStandardMaterial({ color: COL.brass, roughness: 0.3, metalness: 0.7 }), 5, 15);
    const archM = fadeNear(new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.32, metalness: 0.2 }), 5, 15);
    const steelM = new THREE.MeshStandardMaterial({ color: 0xcfd8e2, roughness: 0.3, metalness: 0.6, transparent: true });
    const rimM = new THREE.MeshStandardMaterial({ color: COL.white, roughness: 0.6, transparent: true });
    this.domeFrameMats = [strutM, hubM, archM, steelM, rimM];
    for (const m of this.domeFrameMats) mosaicMat(m);
    this.domeRisePlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);       // the frame grows up with the glass
    for (const m of this.domeFrameMats) m.clippingPlanes = [this.domeRisePlane];
    const segs = [], at = (d, f, e) => d.pt(d.tOf(f), e);
    const segsX = [], add = (A, B, d, w) => (Math.hypot((A.x + B.x) / 2 - hit.x, (A.y + B.y) / 2 - hit.y, (A.z + B.z) / 2 - hit.z) < 6.5 ? segsX : segs).push([A, B, w]);   // (the bars round the hit break with the glass)
    for (const d of domes) {
      const MER = Math.round(d.per / 11), E1 = Math.PI / 2 * 0.93;
      for (let i = 0; i < MER; i++) {                                   // ribs, foot to crown ring, about 11 m apart
        const a = fE + (i + 0.5) / MER; let prev = at(d, a, 0);
        for (let k = 1; k <= 24; k++) { const q = at(d, a, k / 24 * E1); add(prev, q, d, 0.15); prev = q; }
      }
      for (let i = 0; i < MER * 3; i++) {                               // glazing bars between the ribs, up the steep lower walls
        if (i % 3 === 0) continue;
        const a = fE + (i / 3 + 0.5) / MER; let prev = at(d, a, 0);
        for (let k = 1; k <= 10; k++) { const q = at(d, a, k / 10 * 0.62); add(prev, q, d, 0.06); prev = q; }
      }
      for (const e of [0.07, 0.14, 0.21]) {                               // and across them, the panes about 2.5 m high
        const E = e * Math.PI / 2, n = Math.max(12, Math.round(d.per / 2.0)); let prev = at(d, 0, E);
        for (let k = 1; k <= n; k++) { const q = at(d, k / n, E); add(prev, q, d, 0.06); prev = q; }
      }
      for (const [e, w] of [[0.3, 0.13], [0.5, 0.13], [0.7, 0.12], [0.86, 0.12], [0.93, 0.2]]) {   // rings (fraction of the way up)
        const E = e * Math.PI / 2, n = Math.max(12, Math.round(d.per * Math.cos(E) ** (2 / d.pw) / 2.0)); let prev = at(d, 0, E);
        for (let k = 1; k <= n; k++) { const q = at(d, k / n, E); add(prev, q, d, w); prev = q; }
      }
      const top = d.pt(0, Math.PI / 2);                                 // the finial
      const fin = new THREE.Group(); fin.position.copy(top); this.root.add(fin); objs.push(fin); frame.push(fin);
      fin.add(mesh(cyl(1.2, 1.8, 0.7, 24), hubM, 0, 0.25, 0, false), mesh(cyl(0.12, 0.3, 3.2, 10), hubM, 0, 2.0, 0, false), sc(mesh(sphere(14), hubM, 0, 3.9, 0, false), 0.5));
    }
    const sg = geo('strut', () => new THREE.CylinderGeometry(1, 1, 1, 7, 1, true));
    const st = new THREE.InstancedMesh(sg, strutM, segs.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
    segs.forEach(([A, B, w], n) => { D.subVectors(B, A); const L = D.length() + w; Q.setFromUnitVectors(Y, D.normalize()); M.compose(V.addVectors(A, B).multiplyScalar(0.5), Q, S.set(w, L, w)); st.setMatrixAt(n, M); });
    st.frustumCulled = false; this.root.add(st); objs.push(st); frame.push(st);   // (no shadow from the frame: tried 2026-12-21, it draws a web of dark lines over the floor that fights the line)
    const stX = this.domeBarsX = new THREE.InstancedMesh(sg, strutM, Math.max(1, segsX.length)); stX.count = segsX.length;
    segsX.forEach(([A, B, w], n) => { D.subVectors(B, A); const L = D.length() + w; Q.setFromUnitVectors(Y, D.normalize()); M.compose(V.addVectors(A, B).multiplyScalar(0.5), Q, S.set(w, L, w)); stX.setMatrixAt(n, M); });
    stX.frustumCulled = false; this.root.add(stX); objs.push(stX); frame.push(stX);
    // the white rim and brass rail round the foot of the glass, all the way round. The few pieces where the line will
    // break out are their own, and go with the glass
    const rim = [], rimX = [];
    for (const d of domes) {
      const N = Math.ceil(d.per / 1.2);
      for (let i = 0; i < N; i++) {
        const A = d.pt(d.tOf(i / N), 0), B = d.pt(d.tOf((i + 1) / N), 0), x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, nn = d.nrm(x, 0, z);
        const len = Math.hypot(B.x - A.x, B.z - A.z) + 0.06, X = x + nn.x * 0.15, Z = z + nn.z * 0.15;
        (Math.hypot(X - hit.x, Z - hit.z) < 2.6 ? rimX : rim).push({ x: X, z: Z, ry: Math.atan2(-(B.z - A.z), B.x - A.x) - Math.PI / 2, len });
      }
    }
    const rimSet = (list) => {
      const rimI = new THREE.InstancedMesh(rbox(1, 1, 1, 0.12), rimM, Math.max(1, list.length));
      const railI = new THREE.InstancedMesh(geo('railc', () => new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2)), steelM, Math.max(1, list.length));
      list.forEach((o, i) => { Q.setFromAxisAngle(Y, o.ry + Math.PI / 2); M.compose(V.set(o.x, 0.45, o.z), Q, S.set(o.len, 0.9, 0.55)); rimI.setMatrixAt(i, M); M.compose(V.set(o.x, 1.02, o.z), Q, S.set(o.len, 0.07, 0.07)); railI.setMatrixAt(i, M); });
      if (!list.length) rimI.count = railI.count = 0;
      rimI.receiveShadow = true; this.root.add(rimI, railI); objs.push(rimI, railI); frame.push(rimI, railI);
      return [rimI, railI];
    };
    rimSet(rim); this.domeRimX = rimSet(rimX);
    // the shards: thin triangles of glass from round the hit (and a few bits of the white rim), flung out along the way
    // and falling to the floor ahead, where they lie glinting
    const nS = 360, triG = new THREE.BufferGeometry();
    triG.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.55, -0.3, 0, -0.05, 0.6, 0], 3)); triG.computeVertexNormals();
    const shardM = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.08, metalness: 0.0, emissive: 0xbfe0ff, emissiveIntensity: 0.7,   // (pass 2: metal glass with nothing to mirror read as black flecks)
      transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const shardI = new THREE.InstancedMesh(triG, shardM, nS); shardI.frustumCulled = false; shardI.visible = false; shardI.renderOrder = 5;
    const chipI = new THREE.InstancedMesh(rbox(1, 1, 1, 0.08), rimM, 14); chipI.frustumCulled = false; chipI.visible = false;
    const nx = nE.x, nz = nE.z, tx = -nz, tz = nx, sh = [];
    for (let i = 0; i < nS + 14; i++) {
      const chip = i >= nS, rr = Math.sqrt(r()) * (chip ? 2.2 : 4.6), th = r() * Math.PI;   // a half disc round the hit, on the wall
      const ox = Math.cos(th) * rr, oy = chip ? r() * 0.9 : Math.sin(th) * rr * 1.1;
      const p0 = new THREE.Vector3(hit.x + tx * ox, Math.max(0.05, oy), hit.z + tz * ox);
      const near = 1 - rr / 5, sp = (chip ? 4 : 5) + near * 9 + r() * 4;
      const lat = (r() - 0.5) * 14 + ox * 1.2, v = new THREE.Vector3(eux * sp + nx * (1 + r() * 3) + tx * lat, 1.5 + r() * 5 * near + r() * 1.5, euz * sp + nz * (1 + r() * 3) + tz * lat);
      sh.push({ p0, v, d: rr / 24, s: chip ? 0.25 + r() * 0.3 : 0.18 + r() * 0.5, e0: new THREE.Euler(r() * 6, r() * 6, r() * 6), w: new THREE.Vector3((r() - 0.5) * 18, (r() - 0.5) * 18, (r() - 0.5) * 18), chip, fy: 0.02 + r() * 0.03, l: r() });
    }
    this.root.add(shardI, chipI); objs.push(shardI, chipI);
    this.domeShards = { im: shardI, chip: chipI, sh };
    // (round 16) the mosaic: square tiles over the whole of the glass, each one let go the moment the front reaches its
    // place, drifting out and up, turning, white and pale cyan, a few dark, gone in a second or two (the film, bars 5-6)
    { const NT = this.low ? 900 : 2000, T = [], tcol = [0xffffff, 0xffffff, 0xeef8ff, 0xc8f4ff, 0x9fe8f8, 0xe2f1f7, 0x9aaabb, 0x3c4656];
      const areas = domes.map(d => d.per * d.H), At = areas.reduce((a, b) => a + b, 0);
      for (const d of domes) { const n = Math.round(NT * d.per * d.H / At);
        for (let i = 0; i < n; i++) { const e = Math.asin(r()) * 0.98, q = d.pt(d.tOf(r()), e), nn = d.nrm(q.x, q.y, q.z);
          const dist = Math.hypot(q.x - hit.x, q.y - hit.y, q.z - hit.z), tv = dist / MOS.speed + r() * 0.45, sp = 1.5 + r() * 3.5;
          T.push({ x: q.x, y: q.y, z: q.z, tv, vx: nn.x * sp + 1.2, vy: nn.y * sp + 1.2 + r() * 1.5, vz: nn.z * sp + 0.9, ry: Math.atan2(nn.x, nn.z), w: (r() - 0.5) * 7, s: 0.3 + r() * 0.45, life: 1.1 + r() * 1.2, col: tcol[Math.floor(r() * tcol.length)] }); } }
      const im = new THREE.InstancedMesh(geo('mtile', () => new THREE.BoxGeometry(1, 1, 0.05)), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), T.length), cc = new THREE.Color();
      T.forEach((p, i) => im.setColorAt(i, cc.set(p.col))); im.count = 0; im.frustumCulled = false; im.visible = false; this.root.add(im); objs.push(im);
      this.domeMosaic = { im, T }; }
    // the burst of light at the hit
    const flashT = canvasTex(64, 64, (g, W) => { const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(220,240,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
    const flash = this.domeFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashT, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    flash.position.set(hit.x, 1.2, hit.z); flash.visible = false; this.root.add(flash); objs.push(flash);
    for (const o of frame) o.visible = false;              // shown as the room's walls fly off (update: domeReveal)
    // white globe lamps on long black cords from the frame, over the way (they brighten with the taps near them)
    this.domePend = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1]; if (b.beat <= doorB + 1 || a.beat >= exitB - 1.5) continue;
      const L = (b.beat - a.beat) * MPB; if (L < 4) continue;
      const ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux, side = r() < 0.5 ? 1 : -1, s0 = L * (0.3 + r() * 0.4), lat = 2.6 + r() * 2.8, y = 4.6 + r() * 1.4;
      let p = null;
      for (const [sd, ds] of [[side, 0], [-side, 0]]) {
        const x = a.x + ux * (s0 + ds) + uz * sd * lat, z = a.z + uz * (s0 + ds) + ux * sd * lat;
        if (!this.lampClear(x, z, y)) continue;
        const q = makePendant(r, y, 'amber');      // (round 11, Jerry 2026-12-20: white globes are not in the film; one kind of lamp, the film's amber glass)
        if (this.put(q, x, z, 0, { floor: false, gap: 1.2 })) { p = q; break; }
      }
      if (!p) continue;
      this.domePend.push(p); objs.push(p.g); this.dropIn(p, this.tapBefore(beatNear(P, p.g.position.x, p.g.position.z)), 0xffc070);
    }
    for (const p of this.props) if (p.kind === 'pendant' && this.inDome(p.g.position.x, p.g.position.z)) this.cordUp(p);
    // low bookcases standing against the glass, facing in (the room's tall things at the sides of the picture)
    const books = [];
    for (const d of domes) {
      let placed = 0;
      for (let i = 0; i < 60 && placed < 8; i++) {
        const q = d.pt(d.tOf(r()), 0), nn = d.nrm(q.x, 0, q.z), x = q.x - nn.x * 2.4, z = q.z - nn.z * 2.4;
        const W = 3.4 + r() * 0.8, H = 3.4 + r() * 1.4, Dp = 1.1, g = new THREE.Group();
        const ry = Math.atan2(-nn.x, -nn.z), c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)), wx = W * c + Dp * sn, wz = W * sn + Dp * c;
        if (!this.fits(x - wx / 2, x + wx / 2, z - wz / 2, z + wz / 2, { gap: 2.2 })) continue;
        buildCase(g, r, W, H, Dp, books); g.position.set(x, 0, z); g.rotation.y = ry; this.root.add(g);
        g.traverse(o => { if (o.isMesh) o.castShadow = false; });
        this.boxes.push({ x0: x - wx / 2, x1: x + wx / 2, z0: z - wz / 2, z1: z + wz / 2 }); objs.push(g); placed++;
      }
    }
    if (books.length) { const bm = bookInstances(books); this.root.add(bm); objs.push(bm); }
    // corners of the room under the glass: a reading chair, the telescope, a desk, a big plant, toys (small scenes, never single things)
    const mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, makers = [makeReadingNook, makeTelescope, makeBigPlant, makeDeskCorner, makeToyPile, makeTelescope];
    let i = 0, acc = 3, side = r() < 0.5 ? 1 : -1;
    for (const m of mid) {
      if (m.beat < doorB + 1) continue; if (m.beat > exitB - 1) break;
      if ((acc += 1) < 7) continue; acc = r() * 2;
      let done = false;
      for (const lat of [8.6, 9.6, 7.8, 10.6]) for (const along of [0, 2, -2]) {
        if (done) break;
        const p = makers[i % makers.length](r), x = m.x + PX * side * lat + Math.SQRT1_2 * along, z = m.z + PZ * side * lat + Math.SQRT1_2 * along;
        if (!this.inDome(x, z, 4)) continue;
        if (this.put(p, x, z, side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25, { gap: 1.4 })) { this.vignettes.push({ g: p.g, beat: m.beat, H: p.h, x, z }); i++; done = true; }
      }
      side = -side;
    }
    this.at(SOIL + 5, () => { for (const o of objs) o.visible = false; });   // far behind by then
  }
  // a pendant under the dome gets a cord all the way up to the frame
  cordUp(p) {
    const x = p.g.position.x, z = p.g.position.z;
    let top = 0; for (const d of this.domes) top = Math.max(top, d.top(x, z));
    const y0 = p.swing.position.y, bot = -9.5, tl = top - y0;              // swing-local heights
    if (tl - bot < 0.5) return;
    p.swing.add(mesh(cyl(0.016, 0.016, tl - bot, 5), mat(0x5c5280), 0, (tl + bot) / 2, 0, false));   // thin and violet-grey: it reads against the evening, not across it
  }
  // ------------------------------------------------------------ bars 25-32: the golden tree in the snow, the icicle cave, the aurora
  snowSet() {
    const mid = this.midline(), r = rng(2525), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, show = [];
    let acc = 0;
    for (const m of mid) {
      if (m.beat < SNOW - 0.5) continue; if (m.beat > Math.min(this.endBeat - 2, MEADOW - 1.5)) break;
      if ((acc += 1) < 3.6) continue; acc = r() * 1.4;
      for (const side of [1, -1]) {
        const lat = 9 + r() * 7, x = m.x + PX * side * lat + (r() - 0.5) * 2, z = m.z + PZ * side * lat + (r() - 0.5) * 2;
        if (distToPath(this.P, x, z) < 6.5) continue;
        if (m.beat < CAVE) continue;                 // bar 26.4-27.3: the snowed canyon and the snow's trees (placeBigTree), nothing more
        if (m.beat >= AURORA) {
          // snow field: stands of pines, and soft white hills further out
          const S1 = 1.4 + r() * 1.1; if (!this.auroraClear(x, z, 1.7 * S1, 6 * S1, m.beat)) continue;   // (never between the low camera and the line, nor where the camera comes back up out of the look at the sky)
          const p = makePine(r, S1); p.g.position.set(x, 0, z); p.g.userData.zb = m.beat; this.root.add(p.g); show.push(p.g);
          if (r() < 0.5) { const p2 = makePine(r, 1.0 + r() * 0.6); p2.g.position.set(x + (r() - 0.5) * 3.5, 0, z + (r() - 0.5) * 3.5); p2.g.userData.zb = m.beat; this.root.add(p2.g); show.push(p2.g); }
          // soft drifts (smooth, not faceted: from above the facets read as flat terraces); none by the last run,
          // where the camera comes down to the snow and they would fill the foreground
          if (r() < 0.6 && m.beat < AURORA - 0.5) { const hill = mesh(geo('hill', () => jitterGeo(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0.035, 730)),
            snowSoftMat(), x + PX * side * 6, 0, z + PZ * side * 6);
            hill.scale.set(5 + r() * 5, 2 + r() * 3, 5 + r() * 5); hill.userData.zb = m.beat; this.root.add(hill); show.push(hill); }
        } else {
          // the cave (the film, bar 27.4): big rounded rocks, dark blue, capped with snow, on both sides and cropped by
          // the picture; each has its own materials so it can thin out while it stands between the camera and the way
          const H = 2.4 + r() * r() * 5.2, S = 3.5 + r() * 6, rm = new THREE.MeshStandardMaterial({ color: CAVEROCK[Math.floor(r() * CAVEROCK.length)], vertexColors: true, roughness: 0.55, transparent: true, opacity: 1 });
          const cm = new THREE.MeshStandardMaterial({ color: 0xe4eef8, roughness: 0.8, transparent: true, opacity: 1 });
          const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6.28;
          const k = Math.floor(r() * 3), rock = mesh(caveStoneGeo(k), rm, 0, 0, 0); rock.scale.set(S / 2, H / (0.78 + 0.1 * k), S / 2 * (0.8 + r() * 0.35)); rock.castShadow = false; g.add(rock);
          const cap = mesh(caveCapGeo(), cm, 0, H * 0.97, 0, false);
          cap.scale.set(S * 0.36, H * 0.32, S * 0.36 * rock.scale.z / (S / 2)); g.add(cap);
          if (r() < 0.6) { const k2 = (k + 1) % 3, s2 = 0.3 + r() * 0.3, rk = mesh(caveStoneGeo(k2), rm, (r() - 0.5) * S * 0.9, 0, (r() < 0.5 ? -1 : 1) * S * 0.5, false);
            rk.scale.set(S / 2 * s2, H * s2 * 0.8, S / 2 * s2); g.add(rk); }       // a smaller stone leaning on it
          this.root.add(g); show.push(g);
          (this.iceWalls || (this.iceWalls = [])).push({ m: g, mats: [rm, cm], H, R: S * 0.5, op: 1 });
        }
      }
      // in the cave a row of long icicles hangs over each side of the way, glowing cyan and beaded like strings of
      // drops (the film, bar 27.4). Their roots are far above the camera, so only the tips come down into the picture
      if (m.beat >= CAVE && m.beat < AURORA && r() < 0.85) for (const side of [1, -1]) {
        const lat = 3.2 + r() * 5, n = 1 + Math.floor(r() * 3);
        const im = this.icicleMat = caveMats().strand;
        for (let j = 0; j < n; j++) {
          const along = (j - (n - 1) / 2) * (1.6 + r() * 1.2), l2 = lat + (r() - 0.5) * 1.2;
          const x = m.x + PX * side * l2 + Math.SQRT1_2 * along, z = m.z + PZ * side * l2 + Math.SQRT1_2 * along;
          if (distToPath(this.P, x, z) < 2.4) continue;
          // a curtain: one long strand and a few shorter, thinner ones round it, every one its own length
          const ic = new THREE.Group(); ic.position.set(x, ICE_ROOT, z); ic.rotation.y = r() * 6.28;
          const tip = 3.6 + r() * 5.5, ns = 3 + Math.floor(r() * 5); let rb = 0, low = ICE_ROOT;
          for (let q = 0; q < ns; q++) {
            const a = r() * 6.28, d = q ? 0.25 + r() * 0.9 : 0, t2 = q ? tip + 0.8 + r() * r() * 9 : tip, w = (q ? 0.08 + r() * 0.16 : 0.2 + r() * 0.14);
            const st = mesh(icicleGeo(Math.floor(r() * 3)), im, Math.cos(a) * d, 0, Math.sin(a) * d, false); st.scale.set(w, ICE_ROOT - t2, w); ic.add(st);
            rb = Math.max(rb, d + w); low = Math.min(low, t2);
          }
          ic.visible = false; this.root.add(ic);
          const pool = new THREE.Mesh(geo('pool', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), this.poolMat || (this.poolMat = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x5fd8ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })));
          pool.position.set(x, 0.04, z); pool.scale.setScalar(3 + rb * 6); pool.visible = false; this.root.add(pool);     // its light on the ice under it
          (this.icicles || (this.icicles = [])).push({ pool, g: ic, tip: low, L: ICE_ROOT - low, rb, cur: 0, beat: m.beat });   // (pulled up out of the picture only where one would hide the way: clearIceView)
        }
      }
    }
    // the aurora: curtains of light high in the sky beyond the end of the way (see auroraSky)
    this.auroraSky();
    // snow falling around the line
    const n = this.low ? 300 : 650, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = r() * 16; pos[i * 3 + 2] = (r() - 0.5) * 40; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowfall = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, map: glowTex(), transparent: true, opacity: 0.9, depthWrite: false }));
    this.snowfall.frustumCulled = false; this.snowfall.visible = false; this.root.add(this.snowfall);
    // no cut on bar 25: the snow floor and its lumps come up with the front, pines, drifts and ice walls grow a few beats
    // ahead of the line, and the snow begins to fall over the last bar of the canyon (snowUpdate)
    // bars 25, 27 and 31 come in all at once (Jerry, 2026-12-17: the film cuts to the snow, to the cave, to the aurora):
    // what stands in sight when the cut comes appears on its first beat, what is further on grows in as usual
    // (no cuts now: each grows in ahead of the line, drawn once the change's front has passed it: sweepUpdate)
    const cut = (b) => b < CAVE ? 'cave' : b < AURORA ? 'cave' : 'aurora';
    for (const o of show) { const b = beatNear(this.P, o.position.x, o.position.z); this.growIn(o, b, 3.6, 0.3); this.clipTo(cut(Math.max(b, o.userData.zb || 0)), [o], 'new'); }   // (zb: the stretch it was put up for)
    for (const I of this.icicles || []) this.clipTo('cave', [I.g, I.pool], 'new'), this.clipTo('aurora', [I.g, I.pool], 'old');
    if (this.iceSheet) { const S = this.iceSheet; this.clipTo('cave', [S], 'new'); this.clipTo('aurora', [S], 'old');
      this.at(CAVE - SWA - 0.1, () => { S.visible = true; }); this.at(AURORA + SWB + 0.2, () => { S.visible = false; }); }
    const floorObjs = this.snowObjs.slice(0, 2);         // the snow floor comes in with the front, but it begins beyond the canyon's snowed-on sand
    this.at(SNOW - 14, () => { for (const o of floorObjs) o.visible = true; });
    this.clipTo('cave', this.snowObjs, 'new');           // (the snow is not seen from the canyon: it comes in with the cave's front)
    this.at(CAVE - SWA, () => { for (const o of this.snowObjs) o.visible = true; });
  }
  snowUpdate(beat, dt, head) {
    const cv = swk(beat, CAVE) * (1 - swk(beat, AURORA));      // 1 in the cave (it comes in and goes with the change's front)
    if (this.snowfall) {
      const on = swk(beat, CAVE) * (1 - clamp((beat - (MEADOW - 2.5)) / 2.5, 0, 1));   // (no snow falls on the canyon: only its trees carry snow, Jerry 2026-12-19)
      this.snowfall.visible = on > 0.01; this.snowfall.material.opacity = 0.9 * on;
    }
    if (this.snowfall && this.snowfall.visible) {
      const a = this.snowfall.geometry.attributes.position.array, fall = lerp(2.2, 0.4, cv);
      for (let i = 0; i < a.length; i += 3) {
        a[i + 1] -= dt * fall; a[i] += Math.sin(this.t * 0.7 + i) * dt * 0.3;
        if (a[i + 1] < 0) a[i + 1] += 16;
        const dx = a[i] - head.x, dz = a[i + 2] - head.z;
        if (dx > 20) a[i] -= 40; if (dx < -20) a[i] += 40; if (dz > 20) a[i + 2] -= 40; if (dz < -20) a[i + 2] += 40;
      }
      this.snowfall.geometry.attributes.position.needsUpdate = true;
      this.snowfall.material.color.setHex(0xffffff).lerp(SNOWC.fall, cv);
    }
    if (this.snowMat) this.snowMat.color.setHex(0xffffff).lerp(SNOWC.cave, swk(beat, CAVE)).lerp(SNOWC.aur, swk(beat, AURORA));
    SNOWCOL.value.setRGB(0.97, 0.97, 0.96).lerp(SNOWC.cave, swk(beat, CAVE) * (1 - swk(beat, AURORA)));
    const D = this.snowDrops;                      // clumps shaken off the snow's trees: they drop, land, and melt into the snow
    if (D) {
      const M = this._dm || (this._dm = new THREE.Matrix4()); let n = 0;
      for (let i = D.list.length - 1; i >= 0; i--) {
        const d = D.list[i];
        if (d.delay > 0) { d.delay -= dt; continue; }
        if (d.rest < 0) {            // soft snow: it falls with a drag, drifting, and breaks up a little on the way down
          d.vy = Math.max(-6, d.vy - 14 * dt); d.y += d.vy * dt; d.x += (d.vx || 0) * dt; d.z += (d.vz || 0) * dt; d.s *= 1 - 0.12 * dt;
          if (d.y <= d.s * 0.3) { d.y = d.s * 0.3; d.rest = 0; }
        } else d.rest += dt;
        const k = d.rest < 0 ? 1 : 1 - clamp(d.rest / 2.2, 0, 1);
        if (k <= 0 || beat >= CAVE + 1 || beat < SNOW - 2.2) { D.list.splice(i, 1); continue; }
        M.makeScale(d.s * k * 1.15, d.s * k * (d.rest < 0 ? 0.95 : 0.5), d.s * k * 1.15).setPosition(d.x, d.y, d.z); D.im.setMatrixAt(n++, M);
      }
      D.im.count = n; if (n) D.im.instanceMatrix.needsUpdate = true;
    }
    ICET.value = this.t;          // (the icicles' light runs down them at its own pace: nothing in the cave pulses on the beat)
  }
  // ---- the aurora (bars 31-32), rebuilt 2026-12-16 after Jerry: it belongs high in the sky and is best seen from below.
  // Long curtains far ahead, standing across the last run into the crown: a bright green hem low down, fine rays rising
  // from it that turn violet and fade higher up; they fold and drift slowly. The usual high camera never sees the sky,
  // so in the rest before the crown (no taps from beat 123.5 to 128) the camera goes down and looks up at them.
  auroraSky() {
    const P = this.P, end = this.posAt(128);
    const seg = P.findIndex((p, i) => i < P.length - 1 && P[i + 1].beat > 126), dir = P[Math.max(0, seg)].dir;
    const d = dir === 'A' ? [1, 0] : [0, 1], sd = [-d[1], d[0]];
    const objs = this.auroraObjs = [];
    const VS = `uniform float uT; attribute vec3 aN; varying vec2 vUv;
      void main() {
        vUv = uv; float u = uv.x, v = uv.y;
        float w = sin(u * 13.0 + uT * 0.55) * 0.6 + sin(u * 37.0 - uT * 0.9) * 0.22 + sin(u * 5.0 + uT * 0.28 + 1.7) * 1.2;   // (round 11, Jerry: we must see it move; round 14: slower, wider folds)
        vec3 p = position + aN * w * (5.0 + 9.0 * v);                  // folds that travel along the curtain
        p.y += sin(u * 27.0 + uT * 1.1) * 3.0 * (1.0 - v);              // the hem rises and falls a little
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`;
    const FS = `uniform float uT, uOp, uSeed; uniform vec3 uC1, uC2, uC3; varying vec2 vUv;
      float h1(float n) { return fract(sin(n * 12.9898 + uSeed) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
      void main() {
        float u = vUv.x, v = vUv.y;
        float rays = 0.55 * n1(u * 140.0 + uT * 1.8) + 0.3 * n1(u * 380.0 - uT * 3.0) + 0.15 * n1(u * 900.0 + uT * 4.5);
        rays = 0.22 + 0.78 * smoothstep(0.2, 0.9, rays);                // fine upright streaks
        float hem = smoothstep(0.0, 0.035, v) * exp(-v * 3.2);          // bright low edge, fading upward
        float body = smoothstep(0.02, 0.3, v) * (1.0 - smoothstep(0.4, 0.8, v)) * 0.4;
        float crown = smoothstep(0.3, 0.6, v) * (1.0 - smoothstep(0.7, 1.0, v)) * 0.34;   // the violet and rose high in the curtain, a light of its own
        float I = (hem * 1.25 + body * 0.9 + crown) * rays;
        float band = 0.6 * n1(u * 7.0 + uT * 0.1 + 3.0) + 0.4 * n1(u * 19.0 - uT * 0.16);
        I *= 0.1 + 0.9 * smoothstep(0.3, 0.62, band);                    // ribbons with dark sky between them, slowly opening and closing
        I *= smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);       // the ends fade out
        I *= 0.7 + 0.3 * sin(uT * 0.9 + u * 11.0 + uSeed);              // and the whole curtain breathes
        I *= 0.62 + 0.38 * smoothstep(-0.3, 1.0, sin(u * 23.0 - uT * 2.4 + uSeed));   // waves of brightness running along it
        I *= 1.0 - smoothstep(0.72, 1.0, v);                            // and melts away at the top, no edge
        vec3 c = mix(uC1, uC2, smoothstep(0.05, 0.3, v));
        c = mix(c, uC3, smoothstep(0.3, 0.62, v));
        gl_FragColor = vec4(c, clamp(I * uOp, 0.0, 1.0));
      }`;
    // [ahead, sideways, span, hem height, height, brightness]: one near the middle, wider ones behind it, one off to the side
    // (round 14, Jerry 2026-12-20 11:03: the aurora must be seen very early and be lovelier, to enjoy.) The curtains hang
    // low over the snow ahead, from the cave's mouth on, in a group that keeps its place round the camera (so they stand
    // at the sky's distance, always ahead, where the everyday view's top edge and then bar 32's look up find them):
    // local z ahead (the run's way from the cave to the crown), x across
    const SPECS = [[78, -6, 230, 4, 70, 1.0], [120, 34, 300, 8, 96, 0.8], [58, -64, 130, 6, 52, 0.62], [190, -30, 420, 14, 120, 0.6], [100, 70, 160, 9, 64, 0.5]];
    this.aurMats = []; const AG = this.aurG = new THREE.Group(); objs.push(AG);
    auroraMeteors(AG, rng(909));
    { const PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, P = this.P; auroraDustBuild({ root: this.root, mids: this.midline().filter(m => m.beat > AURORA + 0.5 && m.beat < MEADOW - 0.3), yOf: (b) => yAt(P, b), PX, PZ, r: rng(910), low: this.low }); }
    { const a = this.posAt(AURORA - 0.5), b = this.posAt(MEADOW - 0.1); this.aurYaw = Math.atan2(b.x - a.x, b.z - a.z); }
    SPECS.forEach(([ahead, side, span, y0, H, k], ci) => {
      const N = 220, pos = [], uv = [], nor = [], idx = [], C = (u) => {
        const along = ahead + Math.sin(u * Math.PI * 1.4 + ci) * span * 0.1 - (u - 0.5) * (u - 0.5) * span * 0.6, across = side + (u - 0.5) * span;
        return [across, along];
      };
      for (let i = 0; i <= N; i++) {
        const u = i / N, [x, z] = C(u), [x1, z1] = C(Math.min(1, u + 0.002)), [x0, z0] = C(Math.max(0, u - 0.002));
        let tx = x1 - x0, tz = z1 - z0; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        for (const v of [0, 1]) { pos.push(x, y0 + v * H, z); uv.push(u, v); nor.push(-tz, 0, tx); }
        if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('aN', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uOp: { value: 0 }, uSeed: { value: ci * 7.31 }, uC1: { value: new THREE.Color(0x4dff8e) }, uC2: { value: new THREE.Color(ci === 3 ? 0x25b8f0 : 0x10d8a4) }, uC3: { value: new THREE.Color(ci % 2 ? 0x9648ff : 0xff3c9c) } } });   // (round 14: lime hem, green-teal body, violet and rose tops)   // tops tinged orange and red (the film, bar 30)
      m.userData.k = k; this.aurMats.push(m);
      const c = new THREE.Mesh(g, m); c.frustumCulled = false; c.renderOrder = 2; AG.add(c); (this.aurCurtains || (this.aurCurtains = [])).push(c);
    });
    // the sky above the snow field: a dome that keeps its distance (deep blue overhead, the fog's colour at the horizon)
    const skyM = this.skyMat = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, uniforms: { uH: { value: new THREE.Color(0x0b1a2b) }, uZ: { value: new THREE.Color(0x020611) }, uG: { value: new THREE.Color(0x0c3a35) }, uD: { value: new THREE.Vector3(d[0], 0, d[1]) } },
      vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uH, uZ, uG, uD; varying vec3 vD;
        void main() { float e = max(vD.y, 0.0); vec3 c = mix(uH, uZ, pow(e, 0.55));
          c += uG * smoothstep(0.35, 1.0, dot(normalize(vec3(vD.x, 0.0, vD.z)), uD)) * exp(-e * 4.0) * smoothstep(0.0, 0.08, e);   // green light low in the sky ahead
          gl_FragColor = vec4(c, 1.0); }` });
    const sky = this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(440, 32, 16), skyM); sky.renderOrder = -10; sky.frustumCulled = false; objs.push(sky);
    // stars over the snow field (the night sections show theirs below the floating room)
    const r = rng(919), n = this.low ? 700 : 1500, sp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = r() * Math.PI * 2, el = Math.asin(0.04 + r() * 0.94), R = 400;
      sp[i * 3] = Math.cos(az) * Math.cos(el) * R; sp[i * 3 + 1] = Math.sin(el) * R; sp[i * 3 + 2] = Math.sin(az) * Math.cos(el) * R;
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const st = this.skyStars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe6efff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    st.frustumCulled = false; st.renderOrder = -9; objs.push(st);
    // bar 32.4 (the film): out of the white, a deep blue sky, the sun flaring high on one side, towering white clouds.
    // They keep their place round the camera, low in the sky ahead of the way, where bar 32's camera looks (skyPose)
    const mg = this.morning = new THREE.Group(), sd3 = (az, el, R) => { const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el);
      return new THREE.Vector3((d[0] * ca + sd[0] * sa) * ce * R, Math.sin(el) * R, (d[1] * ca + sd[1] * sa) * ce * R); };
    const sunM = (c, o) => new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [S, c, o, sx] of [[170, 0xfff1d0, 0.9, 1], [46, 0xffffff, 1, 1], [300, 0xfff6e6, 0.35, 0.05]]) {
      const sp = new THREE.Sprite(sunM(c, o)); sp.position.copy(sd3(-0.42, 0.42, 380)); sp.scale.set(S, S * sx, 1); sp.renderOrder = -8; mg.add(sp);
    }
    const rc = rng(717);
    for (let i = 0; i < 6; i++) {
      const cs = new THREE.Sprite(new THREE.SpriteMaterial({ map: cumulusTex(), color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, fog: false }));
      const W = 120 + rc() * 110; cs.scale.set(W, W * (0.5 + rc() * 0.2), 1);
      cs.position.copy(sd3(-0.75 + i * 0.3 + (rc() - 0.5) * 0.15, 0.05 + rc() * 0.08, 330 + rc() * 70)); cs.renderOrder = -8; mg.add(cs);
    }
    // the aurora's light lying on the snow: broad soft pools of green, teal and violet beside the way, slowly swelling and fading
    { const rp = rng(1212), pg = poolGeo(); this.aurPools = [];
      for (let b = AURORA + 0.5; b < MEADOW - 0.6; b += 0.9) {
        const q = this.posAt(b), S = 16 + rp() * 22, a = rp() * 6.28, dd = 3 + rp() * 16, m = poolMat(); m.color.setHex([0x3dff96, 0x3dff96, 0x22d8c0, 0x9a5cff, 0xff5cb0][Math.floor(rp() * 5)]); m.opacity = 0;
        const o = new THREE.Mesh(pg, m); o.position.set(q.x + Math.cos(a) * dd, 0.06, q.z + Math.sin(a) * dd); o.scale.set(S, 1, S * (0.6 + rp() * 0.5)); o.rotation.y = rp() * 3; o.renderOrder = 1; objs.push(o); this.aurPools.push({ m, ph: rp() * 6.28, k: 0.16 + rp() * 0.12 });
      } }
    mg.visible = false; this.root.add(mg);
    for (const o of objs) { o.visible = false; this.root.add(o); }
  }
  auroraUpdate(beat, cam, bg) {
    if (!this.auroraObjs) return;
    // bar 30.1: a cut to the aurora. Bar 32 (the film): the sky breaks into white squares (post 'pix', World.fx), all is
    // white, and out of the white comes a deep blue morning; the switch is made behind the white (MORNING). Once the
    // meadow is under way the sky is left to the fog colour and all this is put away.
    const on = beat >= AURORA - SWA && beat < MEADOW + 2.5;
    if (this._aurOn !== on) { this._aurOn = on; for (const o of this.auroraObjs) o.visible = on; }
    if (!on) { this.morning.visible = false; auroraDetail(beat, this.t, 0, 1, AURORA, MEADOW); return; }
    // dawn: from 125.7 to 127.5 the aurora and the stars fade as the sky lightens to blue and the sun and clouds come up in it (no cut, no white)
    const dk = smooth(clamp((beat - 125.7) / 1.8, 0, 1)), sun = smooth(clamp((beat - 126.3) / 1.3, 0, 1));
    for (const m of this.aurMats) { m.uniforms.uT.value = this.t; m.uniforms.uOp.value = (1 - dk) * m.userData.k * swk(beat, AURORA); }
    for (const c of this.aurCurtains) c.visible = dk < 0.999;
    auroraDetail(beat, this.t, (1 - dk) * swk(beat, AURORA) * clamp((beat - AURORA) / 1.2, 0, 1), window.innerHeight, AURORA, MEADOW);
    for (const q of this.aurPools || []) q.m.opacity = (1 - dk) * swk(beat, AURORA) * q.k * (0.65 + 0.35 * Math.sin(this.t * 0.5 + q.ph));
    this.skyStars.visible = dk < 0.999; this.skyStars.material.opacity = 0.85 * (1 - dk); this.morning.visible = sun > 0.001;
    for (const o of this.morning.children) { if (o.userData.op0 === undefined) o.userData.op0 = o.material.opacity; o.material.opacity = o.userData.op0 * sun; }
    if (cam) { this.skyDome.position.copy(cam); this.skyStars.position.copy(cam); this.morning.position.copy(cam); this.aurG.position.set(cam.x, 0, cam.z); this.aurG.rotation.y = this.aurYaw; }
    this.skyMat.uniforms.uH.value.copy(bg);
    this.skyMat.uniforms.uZ.value.setHex(0x020611).lerp(this._dawnZ || (this._dawnZ = new THREE.Color(0x1f52c4)), dk);
    this.skyMat.uniforms.uG.value.setHex(0x0c3a35).multiplyScalar(1 - dk);
  }

  // ------------------------------------------------------------ the meadow (bars 33-48)
  // The film: she runs over a grass slope, stones stand in the sun, a big tree with a swing (and there the picture
  // flickers). Four phrases, each its own picture, each growing in ahead of the line: the grass slope with daisies and
  // green hills (33-36), a ring of standing stones at noon (37-40), a field of flowers in every colour (41-44), the swing
  // tree in a golden afternoon (45-48), where the fifth memory, "lying in the grass watching the clouds", lies on a picnic cloth.
  meadowSet() {
    if (!this.meadowCells || !this.meadowCells.length) return;
    const mid = this.midline(), P = this.P, r = rng(3333), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, grow = [];
    const last = Math.min(this.endBeat - 2, BAMBOO - 1.5);
    if (M_NIGHT < this.endBeat) firefliesBuild({ root: this.root, mids: mid.filter(m => m.beat > M_NIGHT - 1 && m.beat < Math.min(M_DARK, this.endBeat - 1)), yOf: (b) => yAt(P, b), PX, PZ, r: rng(777), b0: M_NIGHT, b1: M_DARK, low: this.low });   // zone_meadow.js
    if (M_NIGHT < this.endBeat) { const a = this.posAt(M_NIGHT + 1), b = this.posAt(M_DARK), L = Math.hypot(b.x - a.x, b.z - a.z) || 1; nightSkyBuild({ root: this.root, ax: (b.x - a.x) / L, az: (b.z - a.z) / L, b0: M_NIGHT, b1: M_DARK }); }   // zone_meadow.js: moon, stars
    meadowLifeBuild({ root: this.root, mids: mid.filter(m => m.beat > MEADOW + 2 && m.beat < Math.min(M_NIGHT, this.endBeat - 1)), yOf: (b) => yAt(P, b), PX, PZ, r: rng(778), b0: MEADOW, b1: M_NIGHT - 2, low: this.low });   // zone_meadow.js: butterflies, seed-down
    this.liftStones();
    this.swingTree(r, grow);
    this.meadowPlane();
    // the picnic cloth under the fifth memory, with a basket beside it
    const gm = 186.25;
    if (gm < last) {
      const gp = this.posAt(gm), seg = P.findIndex((p, i) => i < P.length - 1 && P[i + 1].beat > gm), dir = P[Math.max(0, seg)].dir;
      const cg = new THREE.PlaneGeometry(2.7, 2.0, 14, 10).rotateX(-Math.PI / 2), cp = cg.attributes.position;
      for (let i = 0; i < cp.count; i++) cp.setY(i, 0.02 * Math.sin(cp.getX(i) * 3.1 + 1) * Math.cos(cp.getZ(i) * 2.3) + (Math.abs(cp.getX(i)) > 1.25 || Math.abs(cp.getZ(i)) > 0.9 ? -0.01 : 0));
      cg.computeVertexNormals();
      const fx = dir === 'A' ? 0 : 1, fz = 1 - fx;          // toward the far side: the cloth lies there, its near corner under the line
      const cloth = mesh(cg, new THREE.MeshStandardMaterial({ map: ginghamTex(), roughness: 0.9, side: THREE.DoubleSide }), gp.x + fx * 1.25, 0.03 + this.groundAt(gp.x, gp.z), gp.z + fz * 1.25, false);
      cloth.rotation.y = (dir === 'A' ? 0 : Math.PI / 2) + 0.2; this.root.add(cloth); grow.push(cloth);
      const bk = new THREE.Group(), wick = mat(0xb27a46, { r: 0.9 });
      bk.add(mesh(cyl(0.34, 0.28, 0.34, 14), wick, 0, 0.17, 0));
      bk.add(mesh(cyl(0.355, 0.355, 0.05, 14), mat(0x8f5c32, { r: 0.9 }), 0, 0.34, 0));
      const hdl = mesh(geo('bhandle', () => new THREE.TorusGeometry(0.3, 0.025, 6, 16, Math.PI)), wick, 0, 0.34, 0); bk.add(hdl);
      const nap = mesh(pillowGeo(0.5, 0.08, 0.4, 0.2, 0.1), mat(0xd6404c, { r: 0.9 }), 0.05, 0.37, 0.02); nap.rotation.y = 0.4; bk.add(nap);
      const ax = dir === 'A' ? 0 : 1, az = 1 - ax;          // beside the cloth, on the far side
      for (const off of [3.0, 3.4, 3.9]) if (this.put({ g: bk, w: 0.8, d: 0.8, h: 0.7, kind: 'basket', react() {} }, gp.x + ax * off + (dir === 'A' ? 0.6 : 0), gp.z + az * off + (dir === 'B' ? 0.6 : 0), 0.3)) { grow.push(bk); break; }
    }
    // trees in twos and threes on the slope, the field and the afternoon (none among the stones), green hills beyond
    let acc = 4, side = 1;
    for (const m of mid) {
      if (m.beat < MEADOW + 0.5) continue; if (m.beat > last) break;
      const ph = bloomPhrase(m.beat);
      if ((acc += 1) < (ph === 'stones' ? 40 : ph === 'slope' ? 26 : ph === 'lone' ? 99 : 11)) continue; acc = r() * 4;   // (the first phrase: open grassland, Jerry 2026-12-17; one tree alone in bars 43-44)
      const n = 1 + Math.floor(r() * 2.6), lat0 = (ph === 'slope' ? 13 : 8.5) + r() * 3;
      for (let i = 0; i < n; i++) {
        const lat = lat0 + (r() - 0.5) * 4, along = (r() - 0.5) * 6;
        const x = m.x + PX * side * lat + PZ * along, z = m.z + PZ * side * lat + PX * -along;
        if (this.swing && Math.hypot(x - this.swing.x, z - this.swing.z) < 12) continue;
        const t = makeTree(r, false, MGREENS, true); if (this.putTree(t, [[x, z, r() * 6], [x + 2.8, z + 2.8, 0], [x + 5.7, z + 5.7, 2]])) { grow.push(t.g); this.trees.push(t); }
      }
      if (ph === 'slope' || ph === 'swing') {
        r(); r(); r(); r();          // (round 14, Jerry 2026-12-20 11:03: no big round mounds on the grass)
      }
      side = -side;
    }
    // round bushes, most of them in flower, in ones and twos a little way out (few among the stones)
    acc = 2;
    for (const m of mid) {
      if (m.beat < MEADOW + 0.5) continue; if (m.beat > last) break;
      const ph = bloomPhrase(m.beat);
      if ((acc += 1) < (ph === 'stones' ? 16 : 6)) continue; acc = r() * 3;
      const sd = r() < 0.5 ? 1 : -1, n = 1 + Math.floor(r() * 2), lat0 = 3.8 + r() * 4;
      for (let i = 0; i < n; i++) {
        const lat = lat0 + (r() - 0.5) * 2, along = (r() - 0.5) * 3, b = makeMeadowBush(r, ph === 'stones' || r() < 0.25 ? null : BLOOMC[ph]);
        if (this.put(b, m.x + PX * sd * lat + PZ * along, m.z + PZ * sd * lat - PX * along, r() * 6, { gap: 1.4 })) grow.push(b.g);
      }
    }
    // butterflies about the way ahead (white, lemon, sky blue, orange): something is always moving
    const wingG = geo('wing', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.04, 0.17, 0.24, 0.22, 0.26, 0.07); sh.bezierCurveTo(0.27, -0.03, 0.2, -0.1, 0.13, -0.09);
      sh.bezierCurveTo(0.17, -0.17, 0.08, -0.22, 0.03, -0.12); sh.lineTo(0, 0); return new THREE.ShapeGeometry(sh, 6).rotateX(-Math.PI / 2); });
    const bmats = [0xffffff, 0xfff1a0, 0x9fd2ff, 0xffad55].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.2 }));
    this.flies = [];
    for (let i = 0; i < (this.low ? 6 : 12); i++) {
      const g = new THREE.Group(), m = bmats[i % bmats.length], wl = new THREE.Group(), wr = new THREE.Group();
      const a = new THREE.Mesh(wingG, m), b = new THREE.Mesh(wingG, m); b.scale.x = -1; wl.add(a); wr.add(b); g.add(wl, wr);
      const body = mesh(cyl(0.014, 0.01, 0.16, 5), mat(0x3a2c2a, { r: 0.8 }), 0, 0, 0, false); body.rotation.x = Math.PI / 2; g.add(body);
      g.scale.setScalar(1.3); g.visible = false; this.root.add(g);
      this.flies.push({ g, wl, wr, hx: 0, hz: 0, ph: r() * 6.28, sp: 0.5 + r() * 0.5, rad: 0.7 + r() * 0.8, home: false, px: 0, pz: 0 });
    }
    // bars 43-44 (the film): one tree alone on the open grass under a deep blue sky, small white stones about it
    if (M_LONE + 6 < last) {
      const p = this.posAt(M_LONE + 4.2);
      const t = makeTree(r, true, MGREENS, true); t.g.scale.setScalar(0.6); t.crown *= 0.6; t.H *= 0.6;
      const spots = [];
      for (const lat of [9, 10.5, 12, 14]) for (const sd of [1, -1]) for (const along of [0, 3, -3, 6]) spots.push([p.x + PX * sd * lat + PZ * along, p.z + PZ * sd * lat - PX * along, r() * 6]);
      if (this.putTree(t, spots)) { grow.push(t.g); this.trees.push(t); this.loneTree = t; }
    }
    // bars 45-48 (the film: her room at night, three amber lamps hanging from a dark ceiling): night falls on the high
    // ground and three amber lamps hang over the way, far apart, coming down out of the dark; they glow on the taps
    this.nightLamps = [];
    for (const b of [M_NIGHT + 2.6, M_NIGHT + 6.9, M_NIGHT + 11.2]) {
      if (b > last - 1) break;
      const p = this.posAt(b);
      for (const [lat, sd, al] of [[3.2, 1, 0], [3.2, -1, 0], [4.4, 1, 0], [4.4, -1, 0], [3.2, 1, 2], [3.2, -1, 2], [4.4, 1, -2], [4.4, -1, -2], [5.6, 1, 0], [5.6, -1, 0]]) {
        const x = p.x + PX * sd * lat + PZ * al, z = p.z + PZ * sd * lat - PX * al;
        if (!this.lampClear(x, z, 5.2)) continue;
        const L = makePendant(r, 5.2, 'amber');
        if (this.put(L, x, z, 0, { gap: 1.2 })) { this.nightLamps.push(L); this.lowerIn(L, beatNear(P, x, z) - 1.5); break; }
      }
    }
    for (const g of grow) this.growIn(g, beatNear(P, g.position.x, g.position.z), 3.6, 0.55);
    this.at(MEADOW - 14, () => { for (const o of this.meadowObjs) o.visible = true; });
    // places far behind are put away (instanced over the whole level, they would be drawn every frame)
    this.at(AURORA + SWB, () => { for (const o of this.canyonObjs) o.visible = false; });
    this.clipTo('aurora', this.canyonObjs, 'old');
    if (this.farLand) this.clipTo('cave', [this.farLand, this.farMesas, this.farRocks], 'old');
    this.at(MEADOW + 12, () => { for (const o of this.snowObjs) o.visible = false; });
    // seeds of dandelions drifting on the wind (petals in the flower field, motes of gold in the afternoon)
    const n = this.low ? 160 : 320, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = 0.4 + r() * 6.5; pos[i * 3 + 2] = (r() - 0.5) * 40; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.fluff = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, map: glowTex(), transparent: true, opacity: 0, depthWrite: false }));
    this.fluff.frustumCulled = false; this.fluff.visible = false; this.root.add(this.fluff);
    // petals shed by a bush of flowers when its tap lands
    const pn = 160, pm = new THREE.InstancedMesh(geo('fpetal', () => new THREE.CircleGeometry(0.07, 6).scale(1, 0.55, 1)), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), pn);
    pm.frustumCulled = false; pm.count = 0; this.root.add(pm);
    for (let i = 0; i < pn; i++) pm.setColorAt(i, new THREE.Color(0xffffff));
    this.petals = { im: pm, list: [], next: 0, n: pn };
  }
  // the meadow runs on to the horizon (Jerry, 2026-12-17: an endless grassland): one wide plane of the same grass
  // under the way's own floor, from where the snow ends on to the bamboo
  meadowPlane() {
    if (!this.grassMat) return;
    const a = this.posAt(MEADOW - 1), b = this.posAt(Math.min(this.endBeat, BAMBOO + 0.8)), S = Math.SQRT1_2;
    const u0 = (a.x + a.z) * S - 12, u1 = (b.x + b.z) * S + (this.endBeat > BAMBOO + 1 ? 2 : 40), vc = ((a.z - a.x) + (b.z - b.x)) * S / 2, V = 300;
    const pt = (u, v) => [(u - v) * S, -0.04, (u + v) * S];
    const q = [pt(u0, vc - V), pt(u0, vc + V), pt(u1, vc + V), pt(u1, vc - V)], pos = [], uv = [];
    const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0;     // wound to face up
    for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...q[i]); uv.push(q[i][0] / 14, q[i][2] / 14); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aWb', new THREE.Float32BufferAttribute(new Array(6).fill(-1e6), 1)); g.computeVertexNormals();
    const m = this.meadowPlaneM = new THREE.Mesh(g, this.grassMat); m.receiveShadow = true; m.frustumCulled = false; m.visible = false; this.root.add(m);
    this.at(MEADOW - 0.6, () => { m.visible = true; });
  }
  // bars 37-40: the stones that carry the line up off the grass and set it down again (heights: LIFT in path.js). Under
  // the way, a row of standing stones with flat worn tops just under the line and gaps between them, each coming up out
  // of the grass two beats before the line; a stone of its own at every corner. Across a wide gap the film's cyan code
  // tiles flick in under the line as it crosses, and are gone again (Jerry: there are gaps, but you go over them).
  liftStones() {
    const P = this.P, r = rng(3737), list = [], gaps = [];
    const mat = this.liftMat = new THREE.MeshStandardMaterial({ color: 0xd2cabb, flatShading: true, vertexColors: true, roughness: 0.95, emissive: 0xffd49a, emissiveIntensity: 0 });
    const slopeOf = (i) => { const p = P[i], q = P[i + 1]; return q ? (liftAt(q.beat) - liftAt(p.beat)) / Math.max(0.01, (q.beat - p.beat) * MPB) : 0; };
    const stone = (x, z, along, across, dir, top, tilt, beat, corner) => {
      const H = top + 1.3, g = new THREE.Group(); g.position.set(x, top, z);
      if (dir === 'A') g.rotation.z = tilt; else g.rotation.x = -tilt;
      const m = mesh(liftGeo(Math.floor(r() * 4)), mat, 0, -H, 0); m.scale.set(dir === 'A' ? along : across, H, dir === 'A' ? across : along); m.rotation.y = (r() - 0.5) * 0.06; g.add(m);
      for (let j = 0, n = corner ? 2 : Math.floor(r() * 2); j < n; j++) {     // a tuft of moss on the top edge now and then
        const c = mesh(clumpGeo(j), flatMatV(MOSS[j % MOSS.length]), (r() - 0.5) * along * 0.8, -0.04, (r() < 0.5 ? -1 : 1) * across * 0.42, false); c.scale.set(0.3, 0.14, 0.3); g.add(c);
      }
      g.visible = false; this.root.add(g); list.push({ g, top, beat, k: 0 });
    };
    // Round 11 (official 大教堂 / 风暴: the line high up always runs on something you can see; Jerry 2026-12-20: the
    // film's stones have gaps between them and the line jumps them): a stone under every corner off the ground, and
    // between corners the run is stones whose flat tops sit just under the line, broken where it jumps (path.js
    // LIFTS[0].hops): there the next stone stands a step higher across an open gap.
    for (let i = 1; i < P.length - 1; i++) {
      const c = P[i], y = liftAt(c.beat); if (y < 0.12 || (c.beat > M_HIGH - 0.4 && c.beat < BAMBOO)) continue;
      stone(c.x, c.z, 1.75, 1.75, P[i - 1].dir, y - 0.01, 0, c.beat, true);
    }
    for (let i = 0; i < P.length - 1; i++) {
      const p = P[i], q = P[i + 1]; if (q.beat < LIFT.a - 0.3 || p.beat > M_HIGH - 0.4) continue;
      const L = (q.beat - p.beat) * MPB, ux = p.dir === 'A' ? 1 : 0, uz = 1 - ux;
      const cuts = [0.875];
      for (const [ha, hb] of LIFT.hops) if (ha > p.beat && hb < q.beat) cuts.push((ha - p.beat) * MPB - 0.12, (hb - p.beat) * MPB + 0.12);
      cuts.push(L - 0.875);
      for (let j = 0; j + 1 < cuts.length; j += 2) {
        const s0 = cuts[j], s1 = cuts[j + 1], len = s1 - s0; if (len < 0.3) continue;
        const n = len > 3.2 ? 2 + Math.floor(r() * 2) : len > 1.6 ? 2 : 1, w = 1.5 + r() * 0.35;
        let u = s0;
        for (let k = 0; k < n; k++) {
          const l = k === n - 1 ? s1 - u : len / n * (0.8 + r() * 0.4), sc = u + l / 2, bb = p.beat + sc / MPB, yy = yAt(P, bb);
          if (yy > 0.12 && bb < M_HIGH + 0.2) stone(p.x + ux * sc, p.z + uz * sc, Math.max(0.3, l - 0.16), w, p.dir, yy - 0.01, 0, bb, false);   // (a hand's width between stones)
          u += l;
        }
      }
    }
    // the code tiles for the gaps: two thin tiles each, at the line's underside
    const im = new THREE.InstancedMesh(codeBox(), codeMat(0.42), Math.max(1, gaps.length * 2)), col = new THREE.Color(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < gaps.length * 2; i++) { im.setMatrixAt(i, Z); codeColour(col, r, 0.15); im.setColorAt(i, col); }
    im.frustumCulled = false; im.renderOrder = 2; this.root.add(im);
    // the tap at a corner up there writes a ring of code tiles round the top of its stone, gone again in half a second
    const bn = 60, bim = new THREE.InstancedMesh(codeBox(), codeMat(0.42), bn);
    for (let i = 0; i < bn; i++) { bim.setMatrixAt(i, Z); codeColour(col, r, 0.12); bim.setColorAt(i, col); }
    bim.frustumCulled = false; bim.renderOrder = 2; bim.count = 0; this.root.add(bim);
    this.lift = { list, gaps, im, glow: 0, burst: { im: bim, n: bn, list: [] }, M: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), sc: new THREE.Vector3() };
  }
  liftBurst(x, y, z) {
    const L = this.lift; if (!L) return;
    L.glow = 1; const B = L.burst, n = 0;   // (round 13, Jerry 2026-12-20: the ring of code tiles at the jumps looked wrong; the stones only light up)
    for (let i = 0; i < n; i++) {
      if (B.list.length >= B.n) B.list.shift();
      const a = (i + Math.random() * 0.6) / n * Math.PI * 2, rad = 1.05 + Math.random() * 0.25;
      B.list.push({ x: x + Math.cos(a) * rad, y: y - 0.25 - Math.random() * 0.5, z: z + Math.sin(a) * rad, a, age: -i * 0.012, life: 0.55 + Math.random() * 0.2,
        s: 0.32 + Math.random() * 0.26, up: 0.5 + Math.random() * 0.6, tilt: (Math.random() - 0.5) * 0.8 });
    }
  }
  liftBurstUpdate(dt) {
    const L = this.lift; if (!L) return;
    if (L.glow > 0.004) { L.glow *= Math.exp(-dt * 3.5); this.liftMat.emissiveIntensity = 0.35 * L.glow; } else if (L.glow) { L.glow = 0; this.liftMat.emissiveIntensity = 0; }
    const B = L.burst; if (!B.list.length) { B.im.count = 0; return; }
    const { M, q, e, v, sc } = L; let n = 0;
    B.list = B.list.filter(t => (t.age += dt) < t.life);
    for (const t of B.list) {
      if (t.age < 0) continue;
      const k = t.age / t.life, pop = Math.min(1, t.age / 0.07), out = 1 - Math.max(0, (k - 0.55) / 0.45);
      v.set(t.x, t.y + t.up * ease.out(Math.min(1, k * 1.6)), t.z); e.set(t.tilt * k, -t.a, Math.PI / 2 - 0.3 + t.tilt);   // standing on edge round the stone, faces out
      q.setFromEuler(e); sc.set(t.s * pop * out, 0.06, t.s * pop * out); M.compose(v, q, sc); B.im.setMatrixAt(n++, M);
    }
    B.im.count = n; B.im.instanceMatrix.needsUpdate = true;
  }
  liftUpdate(beat) {
    const L = this.lift; if (!L) return;
    const on = beat > LIFT.a - 4 && beat < M_HIGH + 12;
    for (const o of L.list) {
      const k = clamp((beat - (o.beat - 2.3)) / 0.55, 0, 1);
      o.g.visible = on && k > 0; if (!o.g.visible) continue;
      o.g.position.y = lerp(-1.5, o.top, k < 1 ? ease.back(k) : 1);
    }
    const { gaps, im, M, q, e, v, sc } = L;
    if (!on || beat > M_HIGH + 2) { im.visible = false; return; }
    im.visible = true;
    gaps.forEach((gp, i) => {
      const a = beat - (gp.beat - 0.55), out = clamp((beat - (gp.beat + 0.45)) / 0.3, 0, 1);
      for (let j = 0; j < 2; j++) {
        const k = clamp((a - j * 0.08) / 0.15, 0, 1) * (1 - out);
        if (k <= 0) { im.setMatrixAt(i * 2 + j, M.makeScale(0, 0, 0)); continue; }
        const off = (j - 0.5) * gp.len / 2, half = gp.len / 2 + 0.12;
        v.set(gp.x + (gp.dir === 'A' ? off : 0), gp.y - 0.08 + (gp.dir === 'A' ? off : off) * Math.tan(gp.tilt) - (1 - k) * 0.5, gp.z + (gp.dir === 'B' ? off : 0));
        if (gp.dir === 'A') { e.set(0, 0, gp.tilt); sc.set(half * k, 0.12, (LINE_W + 0.5) * k); } else { e.set(-gp.tilt, 0, 0); sc.set((LINE_W + 0.5) * k, 0.12, half * k); }
        q.setFromEuler(e); M.compose(v, q, sc); im.setMatrixAt(i * 2 + j, M);
      }
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // the standing stones (bars 37-40): a broken ring the way runs through, pairs of uprights with a stone laid across,
  // single ones, one fallen. The arc toward the camera is left open; a stone still in front of the way goes to a ghost.
  stoneRing(r, grow) {
    const P = this.P, cb = 151.5; if (cb > this.endBeat - 4) return;
    const c0 = this.posAt(cb), RR = 11.5, camA = Math.atan2(-0.77, -0.63);
    this.stones = [];
    const N = 15;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 + (r() - 0.5) * 0.2;
      let da = Math.atan2(Math.sin(a - camA), Math.cos(a - camA)); if (Math.abs(da) < 0.85) continue;
      const x = c0.x + Math.cos(a) * RR, z = c0.z + Math.sin(a) * RR, ry = -a + Math.PI / 2;     // broad face toward the middle
      const kind = r(), m = new THREE.MeshStandardMaterial({ color: 0xd9d0bc, flatShading: true, vertexColors: true, roughness: 0.95, transparent: true, opacity: 1, emissive: 0xffd49a, emissiveIntensity: 0 });
      const g = new THREE.Group(); let w, d = 1.3, H;
      const upright = (ox, h, wd) => {
        const s = mesh(standGeo(Math.floor(r() * 3)), m, ox, 0, 0); s.scale.set(wd, h, 0.95 + r() * 0.2); s.rotation.y = (r() - 0.5) * 0.12; s.rotation.z = (r() - 0.5) * 0.05; g.add(s);
        for (let j = 0; j < 3; j++) { const c = mesh(clumpGeo(j), flatMatV(MOSS[j % MOSS.length]), ox + (r() - 0.5) * wd, 0.08, (r() - 0.5) * 1.1, false); c.scale.set(0.38, 0.2, 0.38); g.add(c); }
      };
      if (kind < 0.5) {                         // two uprights with a lintel
        const h = 4.0 + r() * 0.8; upright(-1.05, h, 1.45); upright(1.05, h + (r() - 0.5) * 0.2, 1.45);
        const li = mesh(lintelGeo(), m, 0, h + 0.38, 0); li.scale.set(3.9, 0.75, 1.0); li.rotation.z = (r() - 0.5) * 0.04; g.add(li);
        w = 3.9; H = h + 0.8;
      } else if (kind < 0.85) { const h = 4.2 + r() * 1.0; upright(0, h, 1.7); w = 1.9; H = h; }
      else {                                    // fallen long ago, half sunk in the grass
        const s = mesh(standGeo(1), m, 0, 0.45, 0); s.scale.set(1.6, 4.2, 0.9); s.rotation.set(Math.PI / 2 - 0.06, 0, 0.1); s.position.z = -2.0; g.add(s);
        w = 1.8; d = 4.4; H = 1.0;
      }
      const p = { g, w, d, h: H, kind: 'stone', react() {} };
      if (!this.put(p, x, z, ry, { gap: 2.2 })) continue;
      grow.push(g);
      this.stones.push({ g, mat: m, x, z, R: Math.max(w, d) / 2 + 0.3, H: H + 0.5, op: 1, glow: 0 });
    }
  }
  // the swing tree (bars 45-48): a big tree on the far side of a straight run, one long limb reaching toward the way,
  // a swing on two ropes with the bear on it. It hangs still; the tap as the line goes by sets it swinging (World.react).
  swingTree(r, grow) {
    const P = this.P, cands = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1]; if (a.beat < M_LONE - 4.6 || b.beat > Math.min(M_LONE, this.endBeat - 4)) continue;   // the line goes by it in the film's glitch (bars 42.1-42.4)
      const L = b.beat - a.beat, score = L - Math.abs((a.beat + b.beat) / 2 - (M_LONE - 1.8)) * 0.5;
      if (L >= 1.2) cands.push({ a, b, score });
    }
    cands.sort((u, w) => w.score - u.score);
    // (on the far side of the way, and clear of the way that comes after it: its crown never hides the line; the
    // first spot that fits if none is clear)
    // (near the start of the run is best: the way turns toward the far side at the run's end, and the crown would
    // stand in front of it there)
    for (const pass of [0, 1]) for (const best of cands) for (const fr of [0.5, 0.38, 0.26, 0.62, 0.16]) for (const lat of [7.0, 7.6, 8.4, 9.4, 10.6]) {
    const mb = lerp(best.a.beat, best.b.beat, fr), mp = this.posAt(mb), dir = best.a.dir, ux = dir === 'A' ? 0 : 1, uz = 1 - ux;   // (ux, uz): toward the far side
    {
      const t = makeTree(r, true, MGREENS, true), x = mp.x + ux * lat, z = mp.z + uz * lat, K = 0.8;
      t.g.scale.setScalar(K); t.H *= K; t.crown *= K;          // (a little smaller, so its crown keeps off the way that comes after)
      if (!pass && !this.treeClear(x, z, { H: t.H, crown: t.crown - 2 })) continue;
      if (pass) console.warn('swing tree: no clear spot');     // (the limb with the swing reaches in over the way on purpose)
      // the limb, and the swing hanging from it (local +x points back toward the way)
      const limbY = 5.3, reach = 4.5;
      const bark = flatMat(0x6b4a3a), limb = new THREE.Group(); limb.position.y = limbY; t.g.add(limb);
      const lm = mesh(cyl(0.12, 0.24, reach, 7), bark, reach / 2, 0, 0); lm.rotation.z = -Math.PI / 2 - 0.05; limb.add(lm);     // thin end out toward the way, drooping a little
      const tuft = mesh(PL.bushGeo(50, { W: 1.1, H: 0.9 }).leaves, MATS.get('mbushCard') || (MATS.set('mbushCard', setWind(PL.leafMat(PL.leafTex(MGREENS, 'small', 5)), 0.05, 2, 1.6)), MATS.get('mbushCard')), reach + 0.2, -0.1, 0); limb.add(tuft);
      const piv = new THREE.Group(); piv.position.set(Math.min(4.3, lat - 3.0), limbY - 0.2, 0); t.g.add(piv);     // the seat about 3 m from the way
      const L = limbY - 0.2 - 0.9, rope = mat(0xe8dcc0, { r: 0.9 });
      for (const o of [-0.42, 0.42]) { const rp = mesh(cyl(0.022, 0.022, L, 5), rope, o, -L / 2, 0); piv.add(rp); }
      const seat = mesh(rbox(1.25, 0.1, 0.46, 0.035), mat(0xc9473d, { r: 0.6 }), 0, -L, 0); piv.add(seat);
      const bear = makeBear(); bear.g.scale.setScalar(0.36); bear.g.position.set(0, -L + 0.05, 0); bear.g.rotation.y = dir === 'A' ? Math.PI : 0; piv.add(bear.g);   // facing back along the way, toward the oncoming line
      // the tree is turned so its limb points at the way
      const ry = Math.atan2(uz, -ux);           // local +x -> (-ux, -uz)
      if (!this.put(t, x, z, ry, { gap: 1.8 })) { continue; }
      grow.push(t.g); this.trees.push(t);
      const sw = new THREE.Vector3(); piv.updateWorldMatrix(true, false); piv.getWorldPosition(sw);
      this.swing = { t, piv, bear, x: sw.x, z: sw.z, L, push: [], beat: beatNear(P, sw.x, sw.z) };
      this.swingBeat = this.swing.beat;
      return;
    }
    }
  }
  meadowUpdate(beat, dt, head) {
    if (beat < MEADOW - 3 || !this.meadowCells) return;
    const ph = bloomPhrase(beat), on = clamp((beat - (MEADOW - 1)) / 3, 0, 1);
    meadowLook(beat, this.t, M_NIGHT, M_DARK, window.innerHeight); meadowLifeUpdate(beat, this.t, window.innerHeight);
    CLOUDS.k.value = 0; CLOUDS.off.value.x += dt * 1.6; CLOUDS.off.value.y += dt * 0.7;   // (the clouds' shadows are look.js's now: over everything, not the grass alone)
    if (this.fluff) {
      this.fluff.visible = on > 0.01; this.fluff.material.opacity = 0.8 * on;
      const want = beat >= DUSK ? FLUFFC.dusk : beat >= BATH ? FLUFFC.seed : beat >= CLIFF ? FLUFFC.cliff : beat >= BAMBOO ? FLUFFC.bamboo : ph === 'night' ? FLUFFC.night : ph === 'swing' ? FLUFFC.swing : FLUFFC.seed;   // motes in the bamboo's light, frost glitter on the ice
      this.fluff.material.color.lerp(want, Math.min(1, dt * 1.5)); this.fluff.material.size = beat >= BAMBOO ? 0.15 : 0.2;
      this.fluff.position.y += ((head.y || 0) - this.fluff.position.y) * Math.min(1, dt * 4);     // up on the high ground with the line
      const a = this.fluff.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        a[i] += dt * (0.9 + Math.sin(this.t * 0.8 + i) * 0.4); a[i + 2] += dt * (0.5 + Math.cos(this.t * 0.6 + i * 1.3) * 0.4);
        a[i + 1] += dt * Math.sin(this.t * 1.1 + i * 0.7) * 0.25;
        if (a[i + 1] < 0.3) a[i + 1] = 0.3; if (a[i + 1] > 7.5) a[i + 1] = 0.6;
        const dx = a[i] - head.x, dz = a[i + 2] - head.z;
        if (dx > 20) a[i] -= 40; if (dx < -20) a[i] += 40; if (dz > 20) a[i + 2] -= 40; if (dz < -20) a[i + 2] += 40;
      }
      this.fluff.geometry.attributes.position.needsUpdate = true;
    }
    if (this.flies) for (const f of this.flies) {
      f.g.visible = on > 0.5 && beat < Math.min(this.endBeat - 6, BAMBOO - 1); if (!f.g.visible) { f.home = false; continue; }
      if (!f.home || Math.hypot(f.hx - head.x, f.hz - head.z) > 24 || (f.hx - head.x) + (f.hz - head.z) < -4) {   // behind or far: go ahead of the line
        for (let k = 0; k < 8; k++) {         // somewhere beside the way, never over it (self-check: one hid the way ahead for a moment)
          const p = this.posAt(beat + 2.5 + Math.random() * 4), sd = Math.random() < 0.5 ? 1 : -1, lat = 3 + Math.random() * 3.5;
          f.hx = p.x - Math.SQRT1_2 * sd * lat; f.hz = p.z + Math.SQRT1_2 * sd * lat;
          if (distToPath(this.P, f.hx, f.hz, beat - 2, beat + 12) > f.rad + 2.4) break;
        }
        f.home = true; f.px = f.hx; f.pz = f.hz;
      }
      const t = this.t * f.sp + f.ph, x = f.hx + f.rad * Math.sin(t), z = f.hz + f.rad * Math.sin(t * 1.31 + f.ph);
      f.g.position.set(x, this.groundAt(f.hx, f.hz) + 0.9 + 0.45 * Math.sin(t * 2.1) + 0.12 * Math.abs(Math.sin(this.t * 15 + f.ph)), z);
      const vx = x - f.px, vz = z - f.pz; if (vx * vx + vz * vz > 1e-6) f.g.rotation.y = Math.atan2(vx, vz); f.px = x; f.pz = z;
      const flap = 0.2 + 1.0 * Math.abs(Math.sin(this.t * 16 + f.ph)); f.wl.rotation.z = flap; f.wr.rotation.z = -flap;
    }
    for (const s of this.stones || []) if (s.glow > 0.004) { s.glow *= Math.exp(-dt * 3.2); s.mat.emissiveIntensity = 0.5 * s.glow; } else if (s.glow) { s.glow = 0; s.mat.emissiveIntensity = 0; }
    const S = this.swing;
    if (S) {
      const w = Math.sqrt(9.8 / S.L);
      let ang = 0;            // it hangs still (Jerry 2026-12-19) until the line comes by and you tap: the wind of it sets the swing going
      for (const t0 of S.push) { const d = this.t - t0; if (d > 0 && d < 14) ang += 0.42 * Math.sin(d * w) * Math.min(1, d * 3) * Math.exp(-d * 0.22); }
      S.piv.rotation.x = clamp(ang, -0.9, 0.9);
      if (S.push.length > 8) S.push.shift();
      const f = this.flicker(beat); S.bear.g.visible = !f.gone;    // in the black-and-white flickers the swing is empty
    }
    const PT = this.petals;
    if (PT && PT.list.length) {
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      let n = 0;
      PT.list = PT.list.filter(p => (p.age += dt) < p.life);
      for (const p of PT.list) {
        p.vy -= dt * 2.2; p.vx *= Math.exp(-dt * 1.2); p.vz *= Math.exp(-dt * 1.2); p.vy = Math.max(p.vy, -0.9);
        p.x += (p.vx + 0.6) * dt; p.y = Math.max(p.floor || 0.03, p.y + p.vy * dt); p.z += (p.vz + 0.3) * dt;
        e.set(p.rx + p.age * p.sx, p.ry + p.age * p.sy, 0); q.setFromEuler(e);
        const k = Math.min(1, (p.life - p.age) / 0.4);
        M.compose(v.set(p.x, p.y, p.z), q, sc.setScalar(k)); PT.im.setMatrixAt(n, M); PT.im.setColorAt(n, p.c); n++;
      }
      PT.im.count = n; PT.im.instanceMatrix.needsUpdate = true; if (PT.im.instanceColor) PT.im.instanceColor.needsUpdate = true;
    } else if (PT) PT.im.count = 0;
  }
  petalBurst(x, y, z, color, n = 12) {
    const PT = this.petals; if (!PT) return;
    for (let i = 0; i < n; i++) {
      if (PT.list.length >= PT.n) PT.list.shift();
      const a = Math.random() * 6.28, sp = 1.2 + Math.random() * 1.8;
      PT.list.push({ x: x + Math.cos(a) * 0.3, y: y + Math.random() * 0.3, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 1.6 + Math.random() * 1.6, vz: Math.sin(a) * sp, floor: this.groundAt(x, z) + 0.03,
        age: 0, life: 1.6 + Math.random() * 0.9, rx: Math.random() * 6, ry: Math.random() * 6, sx: (Math.random() - 0.5) * 9, sy: (Math.random() - 0.5) * 7,
        c: new THREE.Color(Math.random() < 0.8 ? color : 0xffffff) });
    }
  }
  // standing stones between the camera and the next beats of the way thin out to a ghost, like the tree crowns
  ghostStones(dt) {
    const cam = this.sightCam; if (!cam || !this.stones) return;
    for (const S of this.stones) {
      if (!S.g.visible) continue;
      const block = Math.hypot(S.x - cam.x, S.z - cam.z) < 45 && this.across(S.x, S.z, () => S.R + 0.5, -1, S.H);
      const want = block ? 0.18 : 1; if (Math.abs(want - S.op) < 0.002) continue;
      S.op += (want - S.op) * Math.min(1, dt * 8);
      S.mat.opacity = S.op; S.mat.depthWrite = S.op > 0.6;
    }
  }
  // as the line comes past the swing the picture flickers, as in the film: six short breaks in about two seconds (never
  // more than three in any second), torn sideways, split in colour, or gone black and white for a moment, and a little
  // darker; in the black-and-white ones the swing is empty. Read by main.js for the picture, and by the swing.
  flicker(beat) {
    const o = this._fl || (this._fl = { ex: 1, sat: 1, tear: 0, split: 0, desat: 0, seed: 0, gone: false });
    o.ex = 1; o.sat = 1; o.tear = 0; o.split = 0; o.desat = 0; o.gone = false;
    if (this.swingBeat === undefined) return o;
    const t0 = Math.max(this.swingBeat - 2.2, 163.9), d = beat - t0;      // (the film's glitch, bar 42)
    if (d < 0 || d > 3.4) return o;
    for (let i = 0; i < FLICK.length; i++) {
      const [at, w, ex, tear, split, desat] = FLICK[i], x = d - at;
      if (x < 0 || x > w) continue;
      const k = Math.sin(Math.PI * Math.min(1, x / w * 1.15));
      o.ex = 1 - (1 - ex) * k; o.tear = tear * k; o.split = split * k; o.desat = desat * k; o.sat = 1 - 0.4 * k; o.seed = i * 7 + Math.floor(x * 40);
      o.gone = desat > 0.5 && k > 0.3;
    }
    return o;
  }
  // the film's own picture effects (post.js), as numbers that main.js copies into its look each frame:
  // sketch: bars 16.4-19.3, the canyon to come as a line drawing, blue ink on white (the film: her drawing on the tablet);
  // wipe: bar 21.3, a white brush sweep from the right that leaves all white for a moment; pix: bar 32.2, the sky breaks
  // into white squares until all is white, then the deep blue morning. The pink line is always kept (post.js).
  fx(beat) {
    const o = this._fx || (this._fx = { sketch: 0, wipe: 0, wipeA: 0, pix: 0, black: 0, gray: 0 });
    o.gray = swk(beat, BW) * (1 - swk(beat, DUSK));                   // bars 59.1-62.2: black and white but for the pink line and red
    o.black = clamp((beat - (M_DARK + 0.05)) / 0.35, 0, 1) * (1 - clamp((beat - (BAMBOO - 0.45)) / 0.45, 0, 1));   // bar 48.3: black (the film), the line alone
    o.sketch = beat < 62.5 ? 0 : smooth((beat - 62.5) / 0.7) * (1 - smooth((beat - (COLOUR - SWA)) / (SWA + SWB)));   // the colour comes back over a second
    if (beat > DRAW - 0.5) o.sketch = Math.max(o.sketch, smooth((beat - (DRAW - 0.5)) / 0.8) * (1 - smooth((beat - (PIXEL - 0.2)) / 1.9)));   // bars 65.3-66: the street on her tablet, a line drawing; the cyan pixels rebuild it in colour
    o.wipe = 0; o.wipeA = 0;   // (bar 21.3's white sweep taken out 2026-12-19: Jerry, a switch from red canyon to red canyon means nothing)
    o.pix = 0;   // (no white-out between the aurora and the meadow: the night turns to morning in plain sight, auroraUpdate)
    if (beat > 270.6 && beat < 271.9) o.pix = Math.max(o.pix || 0, 0.34 * Math.sin(Math.PI * (beat - 270.6) / 1.3));   // bar 68.7: the tablet glitches (the film), and the memory comes
    return o;
  }
  takeCrown(cr) {
    if (cr.taken) return; cr.taken = true;
    const y = cr.c.position.y, s0 = cr.c.scale.x;
    tween(0.9, k => { cr.c.position.y = y + 3.2 * ease.out(k); cr.c.rotation.y += 0.25; cr.c.scale.setScalar(Math.max(0.001, s0 * (1 + 0.6 * k) * (1 - k * k)));
      cr.h.material.opacity = 0.75 + 1.4 * Math.sin(Math.PI * k); cr.h.scale.setScalar(5.5 + 9 * k); if (k >= 1) cr.g.visible = false; });
  }
  // ------------------------------------------------------------ the canyon (bars 17-24)
  // The big tree (the film, bars 22-26; Jerry 2026-12-17: how the tree moves in the film matters, follow it). The film,
  // looking up from under it: a big tree stands on the RIGHT (bar 22.2-23.2); its crown goes to stair-stepped pixels
  // (23.2), then the trunk breaks into dark cubes and pale cyan glass tiles that fly off up and to the right (23.3).
  // After the tablet, the same shot mirrored: the tree stands on the LEFT, a rock on the right, the light pillar between,
  // still (24.2 to 26.3). Then a hard cut: snow lying on dark leaves, the low sun gold behind them (26.4).
  // Here: the tree stands right of the way, the third memory ("the shade of the big tree") under its crown. As the line
  // comes its crown goes to blocks and the trunk shatters; the pieces fly off up and right, over and ahead, and come
  // down left of the way, where they build the tree again (whole on bar 24.2, still as the line goes by). On the snow's
  // cut another big tree stands by the way, its dark crown heavy with snow in the low gold light; taps shake snow off it.
  placeBigTree() {
    const r = rng(4242), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, F = Math.SQRT1_2;      // (PX, PZ): across the picture, to the right
    const place = (b, side, lats, mk, clearOnly = false) => {
      const p = this.posAt(b), t = mk(), spots = [];
      for (const sd of [].concat(side)) for (const lat of lats) for (const along of [0, 2.5, -2.5, 5, 8, 11]) spots.push([p.x + PX * sd * lat + F * along, p.z + PZ * sd * lat + F * along, r() * 6]);
      if (this.putTree(t, spots)) { this.trees.push(t); return t; }
      if (clearOnly) return null;
      // (nowhere clear: the first spot it fits)
      for (const [x, z, ry] of spots) if (this.put(t, x, z, ry, { gap: 1.8 })) { this.trees.push(t); console.warn('tree in the way at beat', b); return t; }
      return null;
    };
    // (a little smaller than the canyon's own, and close by the way, so the whole of it is in the picture while it breaks
    // up and while it comes together again; far enough out that the crown stays whole, fadeCrowns)
    const big = () => { const t = makeTree(r, true), k = 0.6; t.g.scale.setScalar(k); t.H *= k; t.crown *= k; t.h *= k; return t; };
    const A = this.bigTree = place(TREE_A, 1, [7, 8, 9, 10.5], big);
    // B: up the picture from where the line is while it is rebuilt (official 地球 study, 2026-12-17: a set piece plays out
    // ahead of the line, on the far side of the way, done two beats or more before the line comes by): left of the way,
    // about six beats on from A, and whole on 94.4, three beats before the line passes it
    let B = null;
    for (const b of [TREE_B, TREE_B - 1, TREE_B + 1, TREE_B - 2]) if (b < SNOW - 1 && (B = place(b, [-1, 1], [7, 8, 9, 10.5, 12], big, true))) break;
    if (A && B) this.codeStations = [{ t: A }, { t: B }];        // (B only marks where A goes: codeTreeSet)
    // bars 26.4-27.3 (Jerry 2026-12-19: no need to turn the whole picture to snow; leave a few trees with snow on them,
    // and let their branches shake a little and drop it). The canyon goes on in the late gold light; four dark-leaved
    // trees by the way carry snow: white on the tops of their leaf masses.
    // (2026-12-22: only where every sight line to the way stays free; one of them had covered the line at beat 102)
    const sLat = [9.5, 11, 12.5, 14, 16], some = (bs, sides, mk, lat = sLat) => { for (const b of bs) { const t = place(b, sides, lat, mk, true); if (t) return t; } return null; };
    const snowT = [some([SNOW + 1.7, SNOW + 2.6, SNOW + 0.8], [-1, 1], () => { const t = makeTree(r, true, SNOWLEAF), k = 0.8; t.g.scale.setScalar(k); t.H *= k; t.crown *= k; t.h *= k; return t; }, [13, 14.5, 16, 18]), some([SNOW - 1.4, SNOW - 2, SNOW - 0.6], [-1, 1], () => makeTree(r, false, SNOWLEAF)),
      some([SNOW + 0.3, SNOW + 1, SNOW - 0.4], [1, -1], () => makeTree(r, false, SNOWLEAF)), some([SNOW + 3.4, SNOW + 2.8, SNOW + 4], [1, -1], () => makeTree(r, false, SNOWLEAF)), some([SNOW + 5, SNOW + 5.8], [-1, 1], () => makeTree(r, false, SNOWLEAF))].filter(Boolean);
    for (const t of snowT) {
      t.load = { value: 1 };                                    // how much snow is still on the leaves (drops as it is shaken off)
      for (const m of t.mats) snowable(m, t.load);
      const cl = t.canopy.children, top = Math.max(...cl.map(c => c.position.y));
      t.lumps = [];
      for (const c of cl) if (c.position.y > top - (t.kind === 'bigtree' ? 2.6 : 1.2)) {
        // (round 16 pass 2, Jerry 2026-12-21 04:09: the separate caps sat on the crown like go stones.) The snow is only
        // the white on the upper sides of the leaf masses themselves (snowable, t.load); a lump here is where it falls from
        t.lumps.push({ c, snow: 1, ry: c.rotation.x, rz: c.rotation.z });
      }
      this.growIn(t.g, beatNear(this.P, t.g.position.x, t.g.position.z), 3.6, 0.55);
    }
    this.snowTrees = snowT;
    this.clipTo('cave', snowT.map(t => t.g), 'old');
    this.at(CAVE + SWB, () => snowT.forEach(t => { t.g.visible = false; }));
    // clumps and powder shaken off them (shakeSnow, snowUpdate)
    const dm = new THREE.InstancedMesh(sphere(10), snowSoftMat(), 96); dm.count = 0; dm.frustumCulled = false; this.root.add(dm);
    this.snowDrops = { im: dm, list: [] };
  }
  // a tap as the line goes by a snow tree (bars 25.6-27.3): the wind of its passing shakes the branches nearest the
  // way; each lump shivers and lets go of some of its snow, which falls in clumps and powder. The snow on the tree gets
  // less with every shake. Trees further off than the wind reaches stay still.
  shakeSnow(at) {
    const D = this.snowDrops; if (!D || !this.snowTrees) return;
    const wp = new THREE.Vector3();
    for (const t of this.snowTrees) {
      if (!t.g.visible) continue;
      const d = Math.hypot(t.g.position.x - at.x, t.g.position.z - at.z); if (d > 16) continue;
      const near = t.lumps.filter(L => L.snow > 0.08).map(L => { L.c.getWorldPosition(wp); return { L, d: Math.hypot(wp.x - at.x, wp.z - at.z), x: wp.x, y: wp.y, z: wp.z }; }).sort((a, b) => a.d - b.d);
      const n = Math.min(near.length, t.kind === 'bigtree' ? 4 : 2), push = clamp(1.4 - d / 14, 0.35, 1);
      for (let i = 0; i < n; i++) {
        const { L, x, y, z } = near[i], s0 = L.snow, s1 = Math.max(0, s0 - 0.38 * push), dl = i * 0.06;
        L.snow = s1;
        const k0 = L.c.scale.x;
        for (let j = 0; j < 4 + Math.round(5 * push) && D.list.length < 96; j++)
          D.list.push({ x: x + (Math.random() - 0.5) * k0, y: y + 0.2, z: z + (Math.random() - 0.5) * k0, vy: -Math.random() * 1.2, vx: (Math.random() - 0.5) * 0.6, vz: (Math.random() - 0.5) * 0.6, s: (0.05 + Math.random() * Math.random() * 0.2) * (0.6 + s0 * 0.5), rest: -1, delay: dl + Math.random() * 0.12 });
        tween(0.7 + dl, k => {
          const w = Math.sin(k * Math.PI * 4) * 0.09 * push * (1 - k);
          L.c.rotation.x = L.ry + w; L.c.rotation.z = L.rz - w * 0.7;
                  });
      }
      const l0 = t.load.value; tween(0.6, k => { t.load.value = l0 - (l0 - Math.max(0.2, l0 - 0.16 * push)) * k; });
      tween(0.8, k => { t.canopy.rotation.z = Math.sin(k * Math.PI * 3) * 0.018 * push * (1 - k); });
    }
  }
  // ------------------------------------------------------------ bars 13-16: the world builds itself (film, 2026-12-17)
  // Dawn after the night. The ground is laid ahead of the line in plates of cream and sand, each coming up from below
  // with the same front that builds the canyon after it. Out of it the world assembles as in the film: blocks fly in
  // from all round and stack themselves into masses (towers, wide layered mesas), a swarm of loose ones circling them
  // while they form. Every tap of the chart brings one more course flying in onto every mass, the far ones most: by the
  // end of bar 16 the way runs between block mountains gone from cream to the canyon's red. Near the way they stay low,
  // so the line is always seen, and a mass standing between the camera and the way ahead keeps its head down.
  soilSet() {
    const cells = this.soilCells || [], P = this.P, r = rng(1313), G = this.grid;
    this.soil = null; if (!cells.length) return;
    // ---- the masses (the film, bars 12.4-15.2). A handful of big shapes, never a field of blocks: each is built of thin
    // slabs that fly in from out beyond it in a stream, ease into place one after another (bottom first) and stop dead;
    // a bright outline of the shape shows a beat before the first slab (the film's scan rule); loose flakes circle it
    // while it builds, a puff of steam when it is done. Tall ones stand where they hide nothing (clearView).
    const SL = this.slab = { slabs: [], masses: [] }, slabs = SL.slabs, masses = SL.masses;
    const F = { x: 0.633, z: 0.774 }, RT = { x: -0.774, z: 0.633 };     // the everyday camera: forward, and right on the screen
    const dirAt = (b) => { const a = this.posAt(b - 0.05), c = this.posAt(b + 0.05), L = Math.hypot(c.x - a.x, c.z - a.z) || 1; return { x: (c.x - a.x) / L, z: (c.z - a.z) / L }; };
    const PLAN = [[47.9, 'tower', 9.0], [49.7, 'heap', 3.2], [51.2, 'arm', 7.5], [52.8, 'heap', 2.6], [54.3, 'float', 3.0], [55.7, 'tower', 7.0],
      [57.2, 'heap', 3.0], [58.8, 'arm', 6.5], [60.3, 'heap', 2.4], [61.6, 'tower', 6.0]];
    const shape = (kind, H, rr) => {          // slabs of one mass, local: x along the way, z across (out from it), y up
      const out = [], add = (x, y, z, sx, sy, sz, tag) => out.push({ lx: x, ly: y, lz: z, sx, sy, sz, tag });
      if (kind === 'tower' || kind === 'arm') {
        let w = 2.7 + rr() * 0.9, d = 2.3 + rr() * 0.8, y = 0, ox = 0, oz = 0;
        while (y < H) {
          const t = 0.38 + rr() * 0.24;
          if (rr() < 0.5) add(ox + (rr() - 0.5) * 0.25, y, oz + (rr() - 0.5) * 0.25, w * (0.94 + rr() * 0.16), t, d * (0.9 + rr() * 0.16));
          else { const a = 0.35 + rr() * 0.3; add(ox - w * (1 - a) / 2 - 0.03, y, oz + (rr() - 0.5) * 0.2, w * a, t, d * (0.92 + rr() * 0.12)); add(ox + w * a / 2 + 0.03, y, oz + (rr() - 0.5) * 0.2, w * (1 - a), t * (0.9 + rr() * 0.2), d * (0.86 + rr() * 0.16)); }
          if (rr() < 0.2 && y > 1) { const sgn = rr() < 0.5 ? -1 : 1; add(ox + sgn * w * 0.55, y + t * 0.5, oz + (rr() - 0.5) * d * 0.4, w * (0.9 + rr() * 0.7), t * 0.7, d * 0.42); }   // a slab sticking out
          y += t;
          if (rr() < 0.3) { w *= 0.8 + rr() * 0.08; d *= 0.82 + rr() * 0.08; ox += (rr() - 0.5) * 0.4; oz += (rr() - 0.5) * 0.3; }   // a set-back
          if (w < 1.1) break;
        }
        if (kind === 'arm') {                  // an arm reaching out along the way at two thirds up, the last slabs to come
          const ya = H * (0.55 + rr() * 0.12), sgn = rr() < 0.5 ? -1 : 1, L = 4.2 + rr() * 2.6;
          for (let k = 0; k < 3; k++) { const t = 0.42 + rr() * 0.16; add(sgn * (L / 2 + 0.6) + (rr() - 0.5) * 0.6, ya + k * 0.5, (rr() - 0.5) * 0.4, L * (0.75 + rr() * 0.3) - k * 0.6, t, 1.2 + rr() * 0.6, 'arm'); }
        }
      } else {                                  // a wide terraced heap (low on the side toward the way); 'float' hangs in the air
        const y0 = kind === 'float' ? 3.6 + rr() * 1.2 : 0, W = 5.2 + rr() * 2.6, D = 3.2 + rr() * 1.6;
        let y = y0, k = 0;
        while (y < y0 + H) {
          const t = 0.36 + rr() * 0.22, f = 1 - (y - y0) / (H + 0.6) * 0.55, n = 2 + Math.floor(rr() * 3), ww = W * f;
          let x = -ww / 2;
          for (let i = 0; i < n; i++) {
            const len = ww / n * (0.8 + rr() * 0.45), dd = D * f * (0.75 + rr() * 0.3), zc = (1 - f) * D * 0.35 + (rr() - 0.5) * 0.3;
            add(x + len / 2, y, zc, len, t * (0.85 + rr() * 0.3), dd); x += ww / n;
          }
          y += t; k++;
        }
        if (kind === 'float') for (let i = 0; i < 4; i++) add((rr() - 0.5) * W * 0.6, y0 - 0.4 - rr() * 0.9, (rr() - 0.5) * D * 0.5, 0.7 + rr() * 1.2, 0.3 + rr() * 0.25, 0.6 + rr() * 0.8, 'under');
      }
      return out;
    };
    for (const [bA, kind0, H0] of PLAN) {
      const rr = rng(Math.floor(bA * 977)), pp = this.posAt(bA), dv = dirAt(bA), nx = -dv.z, nz = dv.x;
      const far = (nx * F.x + nz * F.z) > 0 ? 1 : -1;          // the side of the way away from the camera
      let done = null;
      for (const [side, lat, kind, H] of [[far, 7.5, kind0, H0], [far, 10, kind0, H0], [far, 6, kind0, H0 * 0.8], [-far, 7, 'heap', 2.2], [far, 12.5, kind0, H0 * 0.7], [-far, 9, 'heap', 1.8]]) {
        for (const along of [0, 0.9, -0.9]) {
          const pa = this.posAt(bA + along / MPB * 7.2), cx = pa.x + nx * side * lat, cz = pa.z + nz * side * lat;
          const sl = shape(kind, H, rng(Math.floor(bA * 977) + 1));
          const rx = Math.max(...sl.map(o => Math.abs(o.lx) + o.sx / 2)), rz = Math.max(...sl.map(o => Math.abs(o.lz) + o.sz / 2)), rad = Math.hypot(rx, rz) * 0.85;
          const top = Math.max(...sl.map(o => o.ly + o.sy));
          if (distToPath(P, cx, cz, bA - 6, bA + 6) < Math.max(rx, rz) + HALF + 0.7) continue;
          if (masses.some(m => Math.hypot(m.x - cx, m.z - cz) < m.rad + rad + 0.8)) continue;
          if (this.boxes.some(o => cx + rx > o.x0 - 0.3 && cx - rx < o.x1 + 0.3 && cz + rz > o.z0 - 0.3 && cz - rz < o.z1 + 0.3)) continue;
          if (!this.floorAt(cx, cz)) continue;
          if (!this.clearView(cx, cz, rad * 0.8, top, bA)) continue;
          done = { kind, H, cx, cz, sl, rad, top, side }; break;
        }
        if (done) break;
      }
      if (!done) continue;
      // turn the local slabs into the world: x along the way, z out from it
      const ox = nx * done.side, oz = nz * done.side, tA = bA - 3.9, tB = bA - 0.7, m = { x: done.cx, z: done.cz, rad: done.rad, H: done.top, bA, tA, tB, kind: done.kind, i0: slabs.length };
      const ordered = done.sl.slice().sort((a, b) => (a.tag === 'arm') - (b.tag === 'arm') || (a.tag === 'under') - (b.tag === 'under') || a.ly - b.ly);
      // the stream: from out beyond the mass and a little ahead, never from behind the camera
      const sx = ox * 0.85 + F.x * 0.5, sz = oz * 0.85 + F.z * 0.5, sL = Math.hypot(sx, sz), sdx = sx / sL, sdz = sz / sL;
      ordered.forEach((o, k) => {
        const u = ordered.length > 1 ? k / (ordered.length - 1) : 0, land = Math.round((tA + (tB - tA) * u) * 8) / 8;
        const wx = done.cx + dv.x * o.lx + ox * o.lz, wz = done.cz + dv.z * o.lx + oz * o.lz;
        const fd = 15 + rr() * 9, arm = o.tag === 'arm';
        const fx = arm ? Math.sign(o.lx) * dv.x * fd : sdx * fd + (rr() - 0.5) * 4, fz = arm ? Math.sign(o.lx) * dv.z * fd : sdz * fd + (rr() - 0.5) * 4;
        const c = new THREE.Color(SLABC[Math.floor(rr() * SLABC.length)]).multiplyScalar(0.92 + rr() * 0.14 + Math.min(0.12, o.ly * 0.012));
        slabs.push({ x: wx, y: o.ly, z: wz, w: Math.abs(dv.x) > 0.5 ? o.sx : o.sz, d: Math.abs(dv.x) > 0.5 ? o.sz : o.sx, h: o.sy, land, fx, fy: 0.8 + rr() * 2.6, fz,
          rot: [(rr() - 0.5) * 0.8, (rr() - 0.5) * 1.2, (rr() - 0.5) * 0.8], col: c.getHex(), st: -1 });
      });
      m.i1 = slabs.length; masses.push(m);
      // what the line could run into: the footprint of what stands on the ground
      if (done.kind !== 'float') for (const o of done.sl) if (o.ly < 1.2) {
        const wx = done.cx + dv.x * o.lx + ox * o.lz, wz = done.cz + dv.z * o.lx + oz * o.lz, hw = (Math.abs(dv.x) > 0.5 ? o.sx : o.sz) / 2, hd = (Math.abs(dv.x) > 0.5 ? o.sz : o.sx) / 2;
        this.boxes.push({ x0: wx - hw, x1: wx + hw, z0: wz - hd, z1: wz + hd });
      }
    }
    // (2026-12-22: the big slabs are the dark core now; small stones pack over them, course by course: zone_soil.js)
    for (const m of masses) {
      const cores = slabs.slice(m.i0, m.i1).map(o => ({ x: o.x, y: o.y, z: o.z, w: o.w, h: o.h, d: o.d, land: o.land, from: [o.fx, o.fy, o.fz] }));
      m.im = stones(skinOf(cores, rng(Math.floor(m.bA * 131)), { low: this.low })); this.root.add(m.im);
      const y0 = Math.min(...cores.map(c => c.y)); m.fl = stones(flockOf(m.x, y0, m.z, m.rad, m.H - y0, m.tA - 0.6, m.bA + 2.5, rng(Math.floor(m.bA * 57)), this.low ? 30 : 90), { swarm: true, shadow: false }); this.root.add(m.fl);
    }
    // far islands of the same stone, standing up out of the cloud beyond the plateau's edge, tops below the way
    SL.isles = []; const ir = rng(8080), isleAt = [];
    for (let b = 43; b < 64; b += 1.1) for (const side of [1, -1]) {
      const p = this.posAt(b), a = this.posAt(b - 3), c = this.posAt(b + 3), L = Math.hypot(c.x - a.x, c.z - a.z) || 1, ux = (c.x - a.x) / L, uz = (c.z - a.z) / L;
      const lat = 24 + ir() * 16, x = p.x - uz * side * lat, z = p.z + ux * side * lat, W = 7 + ir() * 6, top = -3.5 - ir() * 8, R = W * 0.9;
      if (isleAt.some(o => Math.hypot(o.x - x, o.z - z) < o.R + R + 1.5) || distToPath(P, x, z) < 15) continue;
      let clear = true; for (let q = 0; q < 12 && clear; q++) for (const f of [0.6, 1.15]) if (this.floorAt(x + Math.cos(q * 0.5236) * R * f, z + Math.sin(q * 0.5236) * R * f)) clear = false;
      if (!clear || this.floorAt(x, z)) continue;
      isleAt.push({ x, z, R }); const cores = [], land = clamp(b - 7, SOIL - 3, 58);
      let y = -27, w = W, d = W * (0.65 + ir() * 0.3), ox = 0, oz = 0, k = 0;
      while (y < top) { const h = 2.6 + ir() * 3.6; cores.push({ x: x + ox, y, z: z + oz, w, h, d, land: land + k * 0.45, from: [0, -16, 0] });
        if (ir() < 0.7) cores.push({ x: x + ox + (ir() - 0.5) * w * 0.9, y: y + h * 0.3, z: z + oz + (ir() - 0.5) * d * 0.9, w: w * (0.4 + ir() * 0.3), h: h * 0.8, d: d * (0.4 + ir() * 0.3), land: land + k * 0.45 + 0.2, from: [0, -16, 0] });
        y += h; w *= 0.72 + ir() * 0.2; d *= 0.72 + ir() * 0.2; ox += (ir() - 0.5) * 1.4; oz += (ir() - 0.5) * 1.4; k++; }
      const im = stones(skinOf(cores, ir, { k: 2.7, low: this.low, breathe: 0.8, dark: 0.4 }), { shadow: false }); im.userData.b = [land - 2.5, b + 11]; this.root.add(im); SL.isles.push(im);
    }
    // the ground itself: plates of stone, laid ahead of the line by the same front as before
    const G0 = P[0].beat - LEAD + 0.35, tooNear = (x, z, rx, rz) => this.boxes.some(o => x + rx > o.x0 - 0.5 && x - rx < o.x1 + 0.5 && z + rz > o.z0 - 0.5 && z - rz < o.z1 + 0.5);
    SL.ground = stones(groundOf(cells, CELL, r, { way: (x, z) => distToPath(P, x, z), landAt: (x, z) => (x + z) / MPB + G0, busy: tooNear, low: this.low }), { ground: true, shadow: !this.low });
    this.root.add(SL.ground);
    for (const v of SOILU.uSTap.value) v.set(0, 0, -99);
    // steam where a mass is done
    const puffT = canvasTex(64, 64, (g, W) => { const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
    SL.puffs = [];
    for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0xfbf8f2, transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; this.root.add(sp); SL.puffs.push(sp); }
    this.soil = SL;
  }
  // the masses, every frame: a slab waits out of sight, flies in (fast, then slowing, a little tumble that dies away) and
  // lands on its eighth of a beat; flakes, outlines, steam; the passing streams
  soilUpdate(beat, dt, all = false) {
    SOILU.uSb.value = beat;
    const SL = this.soil; if (!SL || (!all && (beat < SOIL - 6 || beat > WHITE + 8))) return;
    BLEACH.value = SOILU.uSBleach.value = clamp((beat - 55.3) / 2.8, 0, 1);
    const { masses, puffs } = SL;
    for (const m of masses) { m.im.visible = beat > m.tA - 2.5 && beat < m.bA + 9; m.fl.visible = beat > m.tA - 1 && beat < m.bA + 6; }
    for (const im of SL.isles) im.visible = beat > im.userData.b[0] && beat < Math.min(CANYON + 1, im.userData.b[1]);
    // steam where a mass is done
    let np = 0;
    masses.forEach((m) => {
      const a = beat - m.tB;
      if (a > 0 && a < 1.6 && np < puffs.length - 1) for (const sx of [-1, 1]) {
        const sp = puffs[np++], kk = a / 1.6;
        sp.visible = true; sp.position.set(m.x + sx * (m.rad * 0.7 + kk * 1.5), 0.5 + kk * 1.8 + (m.kind === 'float' ? 3.2 : 0), m.z - sx * kk * 1.2);
        sp.scale.setScalar(2.4 + 5 * ease.out(kk)); sp.material.opacity = 0.65 * (1 - kk) * Math.min(1, a / 0.12);
      }
    });
    for (let i = np; i < puffs.length; i++) puffs[i].visible = false;
  }
  // the lowest height at which a line of sight (camera to the next three beats of the way) passes within rad of (x, z),
  // counting only the stretch in front of the way's own point (what stands behind the way does not hide it)
  sightY(ix, iz, rad) {
    const cam = this.sightCam; let y = 99;
    for (const [tx, tz, ty] of this.sights) {
      const dx = tx - cam.x, dz = tz - cam.z, L2 = dx * dx + dz * dz, k = ((ix - cam.x) * dx + (iz - cam.z) * dz) / L2;
      if (k <= 0 || k >= 0.985) continue;
      if (Math.hypot(cam.x + dx * k - ix, cam.z + dz * k - iz) < rad) y = Math.min(y, cam.y + ((ty || 0) + 0.3 - cam.y) * k);
    }
    return y;
  }
  canyonSet() {
    const mid = this.midline(), r = rng(1717), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, grow = [];
    // cliffs: layered red rock on both sides, cropped by the picture. Some have tops that are still pixels, cream and
    // white (the world is still being drawn up there: the film, bar 20)
    let acc = 0; const cliffs = [];
    for (const m of mid) {
      if (m.beat < CANYON - 1) continue; if (m.beat > CAVE + 1) break;
      if ((acc += 1) < 4.5) continue; acc = r() * 1.5;
      for (const side of [1, -1]) {
        const lat = 14 + r() * 4, x = m.x + PX * side * lat, z = m.z + PZ * side * lat;
        if (distToPath(this.P, x, z) < 9) continue;
        const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 4 + (r() - 0.5) * 0.35;
        let y = 0; const n = 3 + Math.floor(r() * 3), W = 6 + r() * 3, Dd = 5 + r() * 2, layers = [];
        for (let i = 0; i < n; i++) {
          const h = 2.4 + r() * 3.4, w = W * (1 - i * 0.07) * (0.9 + r() * 0.2), d = Dd * (1 - i * 0.05), ox = (r() - 0.5) * 0.9, oz = (r() - 0.5) * 0.9;
          const hv = Math.abs(Math.floor(Math.sin(cliffs.length * 12.9898 + i * 78.233 + side * 3.7) * 43758.5453)), sv = hv % 6, blk = mesh(geo('strata' + sv, () => strataGeo(300 + sv)), softMatV(ROCKC[(i * 2 + Math.floor(r() * 2)) % ROCKC.length]), ox, y + h / 2, oz); blk.rotation.y = ((hv >> 3) & 1) * Math.PI;   // (weathered strata in the boulders' smooth hand: models_fable.js; the variant comes from a hash, not from r(), so the layout and the flood's cliff stay as they were)
          blk.scale.set(w, h, d); blk.castShadow = false; g.add(blk); layers.push({ ox, oz, y, h, w, d }); y += h * 0.96;
        }
        // never round the camera or between it and the way (self-check 2026-12-17: at bar 24 the everyday camera was
        // inside a tall cliff): take layers off the top until it keeps clear, and leave it out if even one is too much
        const nb = beatNear(this.P, x, z), clear = () => this.clearView(x, z, Math.max(W, Dd) * 0.62, y, nb, 0, [], 4);   // (the camera trails the line by two beats)
        while (layers.length > 1 && !clear()) { const L = layers.pop(); g.remove(g.children[g.children.length - 1]); y = L.y; }
        if (!clear()) continue;
        // (2026-12-22, after the film's rock: one wall split into tall slabs, zone_canyon.js; the layers stay as its measure,
        // for the water and the tiles)
        while (g.children.length) g.remove(g.children[0]);
        { const w0 = layers[0], body = mesh(cliffGeo(w0.w * 0.97, y, w0.d * 0.97, 900 + cliffs.length * 7), canyonRock(ROCKC[[0, 4, 1][cliffs.length % 3]])); g.add(body); }
        const top = layers[layers.length - 1], c = { g, side, beat: m.beat, layers, H: y, cap: null };
        if (r() < 0.45) { c.cap = pixelCap(r, top.w * 0.98, top.d * 0.98, y - 0.15); if (c.cap) { c.cap.position.set(0, 0, 0); c.cap.scale.set(0.74, 1, 0.74); g.add(c.cap); } }
        this.root.add(g); grow.push(g); cliffs.push(c);
      }
    }
    // bar 20's rest (the camera is down among the rocks, see canyonPose in main.js): a wave of the film's cyan code tiles
    // runs up a cliff right of the middle of the picture, and one left of it has a pixel top. Picked by where they
    // stand as seen from that camera (bearing to the right of the view, in degrees)
    const sb = 77.9, sp = this.posAt(sb), sd = this.P[Math.max(0, this.P.findIndex((p, i) => i < this.P.length - 1 && this.P[i + 1].beat > sb))].dir;
    const d2 = sd === 'A' ? [1, 0] : [0, 1], s2 = [-d2[1], d2[0]], cx = sp.x - d2[0] * 6.5 + s2[0] * 1.4, cz = sp.z - d2[1] * 6.5 + s2[1] * 1.4;
    const lx = sp.x + d2[0] * 40 + s2[0] * 7 - cx, lz = sp.z + d2[1] * 40 + s2[1] * 7 - cz, la = Math.atan2(lx * s2[0] + lz * s2[1], lx * d2[0] + lz * d2[1]);
    const bearing = (c) => { const x = c.g.position.x - cx, z = c.g.position.z - cz; return { a: (Math.atan2(x * s2[0] + z * s2[1], x * d2[0] + z * d2[1]) - la) * 180 / Math.PI, d: Math.hypot(x, z) }; };
    const pick = (lo, hi, want) => cliffs.map(c => ({ c, ...bearing(c) })).filter(o => o.a > lo && o.a < hi && o.d > 14 && o.d < 62).sort((u, w) => Math.abs(u.a - want) - Math.abs(w.a - want))[0];
    const cl = pick(-34, -8, -18);
    if (cl && !cl.c.cap) { const c = cl.c, top = c.layers[c.layers.length - 1]; c.cap = pixelCap(r, top.w * 0.98, top.d * 0.98, c.H - 0.15); if (c.cap) { c.cap.position.set(0, 0, 0); c.cap.scale.set(0.74, 1, 0.74); c.g.add(c.cap); } }
    const cw = pick(10, 42, 30); if (cw) this.tileWave(cw.c, 76.6, 78.9, 81.2, cx, cz);
    this.shotCliffs = { cl, cw };
    this.floodSet(cliffs);
    // a few green trees beside the way
    let side = 1; acc = 6;
    for (const m of mid) {
      if (m.beat < CANYON + 1) continue; if (m.beat > SNOW - 3) break;
      if ((acc += 1) < 13) continue; acc = r() * 4;
      const t = makeTree(r), spots = [];
      for (const sd of [side, -side]) for (const lat of [7, 8.5, 10, 12]) spots.push([m.x + PX * sd * lat, m.z + PZ * sd * lat, r() * 6]);
      if (this.putTree(t, spots, 1.6)) { grow.push(t.g); this.trees.push(t); }
      side = -side;
    }
    // no cut on bar 17 (Jerry: every change of scene is gradual): the sand, the pebbles and the heaps come up out of the
    // ground with the front (waveMat), and each cliff and tree grows up a few beats before the line comes by it
    // (those that bar 20's low camera sees far off are up before it comes down)
    for (const g of grow) { const b = beatNear(this.P, g.position.x, g.position.z); this.growIn(g, b, b > 79.2 && b < 95 ? b - 75.6 : 3.6, 0.55); }
    this.at(CANYON - 14, () => { for (const o of this.canyonObjs) o.visible = true; });
    this.canyonWay();
    // the big tree, drawn and undrawn by code blocks, jumping ahead of the line (see placeBigTree)
    this.codeTreeSet();
    this.canyonSky();
    this.canyonBeyond();
  }
  // ------------------------------------------------------------ the way, built (2026-12-18)
  // Jerry, after round 8: "only the colours changed"; what was wrong all along is how the models are made and laid out.
  // The official levels (地球, 青石巷) run the line on a road that is a model of its own: the zigzag of the route as a
  // strip a few lines wide, with a curb along both edges (dirt and grey stones, hex tiles with a white edge, planks, a
  // branch), and everything else stands in relation to it. Where the road is hidden, the things beside it hug both
  // edges at one distance and the ground beyond is filled, so the way is the gap that is left (the flower field, the red
  // balls in pairs). Ours had neither: an endless floor with small things strewn at any distance and angle.
  // offset(b0, b1, off): the line of points off to one side of the route (off > 0: left of the way) from b0 to b1
  wayEdge(b0, b1, off) {
    const P = this.P, pts = [];
    const nrm = d => d === 'A' ? [0, 1] : [-1, 0];         // left of +X is +Z, left of +Z is -X
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], c = P[k + 1]; if (c.beat <= b0 || a.beat >= b1) continue;
      const n = nrm(a.dir), ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      const sa = Math.max(0, (b0 - a.beat) * MPB), sc = Math.min(c.beat, b1) - a.beat;
      if (!pts.length) pts.push([a.x + ux * sa + n[0] * off, a.z + uz * sa + n[1] * off, a.dir]);
      if (c.beat < b1) { const n2 = nrm(c.dir); pts.push([c.x + (n[0] + n2[0]) * off, c.z + (n[1] + n2[1]) * off, a.dir]); }
      else pts.push([a.x + ux * sc * MPB + n[0] * off, a.z + uz * sc * MPB + n[1] * off, a.dir]);
    }
    return pts;
  }
  // stones (or rocks) along one edge line: every `step` metres, turned with the way, kept off the road itself
  edgeStones(pts, o, r, out) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) continue;
      const ang = Math.atan2(z1 - z0, x1 - x0);
      for (let t = r() * o.step * 0.5; t < L; t += o.step * (0.8 + r() * 0.4)) {
        const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L;
        if (distToPath(this.P, x, z, o.b0 - 2, o.b1 + 2) < o.keep) continue;      // (where the way doubles back, the edges cross the road)
        const vr = o.vary ?? 0.5, sz = o.size * (1 - vr / 2 + r() * vr);
        out.push({ x, z, ry: -ang + (r() - 0.5) * o.turn, sx: sz * (1.1 + r() * 0.4), sy: sz * o.tall * (0.7 + r() * 0.6), sz: sz * (0.8 + r() * 0.3), col: o.cols[Math.floor(r() * o.cols.length)] });
      }
    }
  }
  // one mesh of all the stones (baked shading x their colour), each rising with the front
  stoneMesh(list, seed, round = false) {
    const vars = [0, 1, 2, 3].map(i => round ? crackGeo(seed + i, 16)     // (2026-12-22: split rock with worn edges, zone_canyon.js; it was smooth round lumps)
      : shadeGeo(jitterGeo(new THREE.BoxGeometry(1, 1, 1, 2, 1, 2), 0.22, seed + i), 0.62, 1.05, 0.25).toNonIndexed());
    const pos = [], nor = [], col = [], wb = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), nm = new THREE.Matrix3();
    list.forEach((s, i) => {
      const g = vars[i % 4].clone(); M.compose(v.set(s.x, s.y ?? s.sy * 0.38, s.z), q.setFromAxisAngle(up, s.ry), sc.set(s.sx, s.sy, s.sz)); g.applyMatrix4(M);
      c.set(s.col); const w = (s.x + s.z) / MPB + ((i * 0.618) % 1) * 0.3;
      const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color;
      for (let k = 0; k < P.count; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), N.getY(k), N.getZ(k)); col.push(C.getX(k) * c.r, C.getY(k) * c.g, C.getZ(k) * c.b); wb.push(w); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aWb', new THREE.Float32BufferAttribute(wb, 1));
    const m = new THREE.Mesh(g, waveMat(round ? rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })) : new THREE.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: 0.9 })));
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  // the road: the route as a strip hw either side of the line, laid tile by tile as the front comes (2.2 m pieces)
  roadMesh(b0, b1, hw, top, mat) {
    const P = this.P, pos = [], nor = [], uv = [], wb = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], c = P[k + 1]; if (c.beat <= b0 || a.beat >= b1) continue;
      const ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      const s0 = Math.max(0, (b0 - a.beat) * MPB) - (a.beat >= b0 ? hw : 0), s1 = (Math.min(c.beat, b1) - a.beat) * MPB + (c.beat <= b1 ? hw : 0);
      const n = Math.max(1, Math.round((s1 - s0) / 2.2));
      for (let i = 0; i < n; i++) {
        const t0 = s0 + (s1 - s0) * i / n, t1 = s0 + (s1 - s0) * (i + 1) / n, m = (t0 + t1) / 2, L = t1 - t0 + 0.02;
        const cx = a.x + ux * m, cz = a.z + uz * m;
        const g = new THREE.BoxGeometry(ux ? L : hw * 2, 0.4, ux ? hw * 2 : L).toNonIndexed().translate(cx, top - 0.2, cz);
        const Pp = g.attributes.position, N = g.attributes.normal, w = (cx + cz) / MPB;
        for (let q = 0; q < Pp.count; q++) { pos.push(Pp.getX(q), Pp.getY(q), Pp.getZ(q)); nor.push(N.getX(q), N.getY(q), N.getZ(q)); uv.push(Pp.getX(q) / 4 + Pp.getY(q) / 4, Pp.getZ(q) / 4); wb.push(w); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aWb', new THREE.Float32BufferAttribute(wb, 1));
    const m = new THREE.Mesh(g, waveMat(mat)); m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  // the canyon's way (prototype for the whole level): bars 17-22 a dirt road with a curb of grey stones (地球, 33 s);
  // bars 22-26 the road is hidden and red rocks hug both sides of the way, the ground beyond them filled (地球, 46 s)
  // Jerry 2026-12-19: no curbs, no walls of stones boxing the line in. Loose rocks, a few at a time, lie here and there
  // along both sides, so the way is the gap they leave: clear, but not spelled out (like 地球's red balls). Sizes,
  // distances and gaps all differ; now and then a pair faces each other across the way like a gate.
  canyonWay() {
    const r = rng(2412), A = COLOUR - 2, C = CAVE - 0.6, P = this.P, rocks = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], c = P[k + 1]; if (c.beat <= A || a.beat >= C) continue;
      const ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux, nx = a.dir === 'A' ? 0 : -1, nz = a.dir === 'A' ? 1 : 0;
      const s0 = Math.max(0, (A - a.beat) * MPB), s1 = (Math.min(c.beat, C) - a.beat) * MPB;
      for (let t = s0 + r() * 2; t < s1; t += 1.6 + r() * 2.8) {
        if (r() < 0.3) continue;                                         // gaps: the way is not walled
        const gate = r() < 0.22;
        for (const side of gate ? [1, -1] : [r() < 0.5 ? 1 : -1]) {
          const sz = 0.55 + r() * r() * 1.3, off = 1.05 + sz * 0.95 + r() * 1.4;
          const x = a.x + ux * t + nx * side * off, z = a.z + uz * t + nz * side * off;
          if (distToPath(P, x, z, A - 3, C + 3) < 0.75 + sz * 0.9) continue;   // (the way that comes back past here)
          rocks.push({ x, z, y: sz * 0.4, ry: r() * 6.28, sx: sz * (1 + r() * 0.35), sy: sz * (0.75 + r() * 0.5), sz: sz * (0.85 + r() * 0.3), col: (r() < 0.6 ? ROCKC : EDGEC)[Math.floor(r() * 3)] });
          for (let j = 0, n = Math.floor(r() * 3); j < n; j++) {        // a pebble or two beside it
            const a2 = r() * 6.28, d2 = sz * (1.1 + r() * 0.6), ps = 0.18 + r() * 0.25, px = x + Math.cos(a2) * d2, pz = z + Math.sin(a2) * d2;
            if (distToPath(P, px, pz, A - 3, C + 3) < 0.7) continue;
            rocks.push({ x: px, z: pz, y: ps * 0.3, ry: r() * 6.28, sx: ps * 1.2, sy: ps * 0.8, sz: ps, col: ROCKC[Math.floor(r() * 3)] });
          }
        }
      }
    }
    const m = this.stoneMesh(rocks, 640, true); m.visible = false; this.root.add(m); this.canyonObjs.push(m);
  }
  // (2026-12-22) past the edge of the floor there was only pale blue nothing. The land goes on there, far below: a
  // desert with a river in it and mesas standing up out of it, going into the haze; and the floor's own edge is broken
  // rock, not a saw of square cells
  canyonBeyond() {
    const r = rng(5150), g = this.grid, P = this.P, B0 = CANYON + 1, B1 = CAVE + 6;
    this.root.add(this.farLand = farLand());
    const cell = (i, j) => i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.on[i * g.nz + j] === 1, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    const rim = [[], [], []];
    for (let i = 0; i < g.nx; i++) for (let j = 0; j < g.nz; j++) {
      if (!cell(i, j) || (cell(i - 1, j) && cell(i + 1, j) && cell(i, j - 1) && cell(i, j + 1))) continue;
      const x = g.x0 + (i + 0.5) * CELL, z = g.z0 + (j + 0.5) * CELL, b = beatNear(P, x, z); if (b < B0 || b > B1 || r() < 0.18) continue;
      const S = 0.7 + r() * r() * 1.7; if (distToPath(P, x, z) < 6 + S) continue;
      rim[Math.floor(r() * 3)].push({ x: x + (r() - 0.5) * 1.2, z: z + (r() - 0.5) * 1.2, S, ry: r() * 6.28, h: 0.6 + r() * 0.6, c: ROCKC[Math.floor(r() * 6)] });
    }
    rim.forEach((L, k) => { if (!L.length) return; const im = new THREE.InstancedMesh(crackRock(k, 16), waveMat(rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))), L.length);
      L.forEach((o, i) => { im.setMatrixAt(i, M.compose(v.set(o.x, o.S * 0.2, o.z), q.setFromEuler(e.set((r() - 0.5) * 0.4, o.ry, (r() - 0.5) * 0.4)), sc.set(o.S * 1.3, o.S * o.h, o.S))); im.setColorAt(i, col.set(o.c)); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.visible = false; this.root.add(im); this.canyonObjs.push(im); });
    // loose rocks and scrub on the stretch of ground that runs on under the cave: seen only from before the cave comes
    { const L = []; for (let b = CAVE - 0.4; b < CAVE + 6; b += 0.35) { const p = this.posAt(b); for (const side of [1, -1]) { if (r() < 0.25) continue; const lat = 3 + r() * 13, al = (r() - 0.5) * 4, S = 0.35 + r() * r() * 1.5, x = p.x + (-side * lat + al) * Math.SQRT1_2, z = p.z + (side * lat + al) * Math.SQRT1_2;
        if (distToPath(P, x, z) < 1.6 + S) continue; L.push({ x, z, S }); for (let j = 0; j < 2; j++) { const a = r() * 6.28; if (distToPath(P, x + Math.cos(a) * S * 1.5, z + Math.sin(a) * S * 1.5) > 1.6) L.push({ x: x + Math.cos(a) * S * 1.4, z: z + Math.sin(a) * S * 1.4, S: S * (0.25 + r() * 0.35) }); } } }
      const im = new THREE.InstancedMesh(crackRock(2, 16), waveMat(rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))), L.length);
      L.forEach((o, i) => { im.setMatrixAt(i, M.compose(v.set(o.x, o.S * 0.35, o.z), q.setFromEuler(e.set(0, r() * 6.28, 0)), sc.set(o.S * 1.15, o.S * (0.7 + r() * 0.4), o.S))); im.setColorAt(i, col.set(ROCKC[Math.floor(r() * 6)])); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.visible = false; this.root.add(im); this.farRocks = im; this.at(CANYON - 14, () => { im.visible = true; }); this.at(CAVE + SWB, () => { im.visible = false; }); }
    const mesas = this.farMesas = new THREE.Group(); mesas.visible = false; this.root.add(mesas); const mid = this.midline(), put = [];
    for (const m of mid) { if (m.beat < COLOUR - 2 || m.beat > CAVE + 9) continue;
      for (const side of [1, -1]) { if (r() < 0.55) continue;
        const lat = 34 + r() * 44, x = m.x - Math.SQRT1_2 * side * lat, z = m.z + Math.SQRT1_2 * side * lat, W = 9 + r() * 13, D = 8 + r() * 9, H = 6 + r() * 11;
        if (distToPath(P, x, z) < W * 0.6 + 24 || put.some(o => Math.hypot(o.x - x, o.z - z) < (o.W + W) * 0.62) || this.floorAt(x, z)) continue;
        if (put.length >= 22) continue; put.push({ x, z, W });
        const o = mesh(cliffGeo(W, H, D, 1700 + put.length * 5), canyonRock(ROCKC[put.length % 3]), x, FAR_Y - 0.3, z, false); o.rotation.y = r() * 6.28; o.receiveShadow = false; mesas.add(o); } }
  }
  // the canyon's sky (seen when the camera goes down among the rocks in bar 20): deep cobalt overhead, lighter on the
  // sun's side, wisps of cloud; at the horizon it is the fog's colour, so the far ground runs into it
  canyonSky() {
    const m = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, fog: false,
      uniforms: { uH: { value: new THREE.Color(0x86aee8) }, uZ: { value: new THREE.Color(0x163fb8) }, uS: { value: new THREE.Vector3(-0.55, 0.45, -0.25).normalize() } },
      vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uH, uZ, uS; varying vec3 vD;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
        void main() {
          float e = max(vD.y, 0.0); vec3 c = mix(uH, uZ, pow(smoothstep(0.0, 0.8, e), 0.55));
          c += vec3(0.3, 0.38, 0.5) * pow(max(dot(vD, uS), 0.0), 5.0) * 0.55;
          vec2 q = vD.xz / (vD.y + 0.28) * 1.6; float w = fb(q * vec2(1.0, 2.6) + vec2(3.0, 0.0));
          float cl = smoothstep(0.56, 0.8, w) * smoothstep(0.04, 0.3, e) * (1.0 - smoothstep(0.75, 0.98, e));
          c = mix(c, vec3(1.0, 1.0, 1.02), cl * 0.85);
          gl_FragColor = vec4(c, 1.0); }` });
    const sky = this.canSky = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 16), m);
    sky.renderOrder = -10; sky.frustumCulled = false; sky.visible = false; this.root.add(sky);
  }
  // a wave of cyan code tiles running up the face of a cliff that looks toward (vx, vz) (where the camera will be): the
  // front climbs from t0 to t1, a spray of loose tiles ahead of it; the tiles hold, then go out by t2 (the rock is drawn)
  // (round 16, Jerry 2026-12-21: "upstream in the canyon, water gushes out as if a dam had opened": the film, bars
  // 19.5-20, as the canyon comes in colour.) The flood is the film's: water made of pale glass code tiles. It pours over
  // the rim of a tall cliff up ahead, falls foaming, and runs down the canyon toward the line on both sides of the way,
  // in a broad crest that tumbles and hops, past the line and on under the camera; behind the crest it thins, and the
  // tiles settle and are gone (the coloured canyon is what is left). A lane round the line stays clear. Worked out from
  // the beat alone (closed form), so any beat can be shown
  floodSet(cliffs) {
    // The flood (Jerry 2026-12-21: 04:08 "real deep blue water, look at the film"; 04:49 "from ONE side of the canyon,
    // like a dam let go, flowing over to the far bank"; 05:08 "still not right, look at how the film does it").
    // The film, beats 76.4-83.5: on the top of the mesa on the left a crown of white froth wells up and boils (76-78);
    // then over the cliff's edge comes a torrent, deep blue under heavy white foam, curling over at its lip, and its
    // white spray swallows the rock face as it goes down (81.3-83). Here the same mesa ahead on the left: the froth on
    // its top from 76.5, the torrent pouring over its near edge from 79.4 (deep blue body, white streaks and a white
    // lip), a cloud of white spray where it lands; then the water runs out across the canyon floor, over the way, to
    // the far wall, where it breaks white; and it drains back after 87.
    const mid = this.midline(), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const midAt = (b) => { let lo = 0, hi = mid.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (mid[m].beat < b) lo = m; else hi = m; }
      const a = mid[lo], c = mid[hi], k = clamp((b - a.beat) / ((c.beat - a.beat) || 1), 0, 1); return { x: a.x + (c.x - a.x) * k, z: a.z + (c.z - a.z) * k }; };
    const latOf = (c) => { const m = midAt(c.beat); return (c.g.position.x - m.x) * PX + (c.g.position.z - m.z) * PZ; };
    const TC = 76.5, TS = 79.6, TR = 80.6, TE = 90, VL = 5.5;     // froth on top from TC; the torrent from TS; the floor from TR; it stops at TE
    // (round 18: the everyday camera looks down on the way, so a mesa ahead shows only its foot, hidden by the trees;
    // the cliff it pours over is the near wall on the left that fills the side of the picture through bar 21, its face
    // toward the way, as in the film's shot looking at the cliff face as the torrent comes over its top)
    const cand = (lo, hi, side) => cliffs.filter(c => c.beat > lo && c.beat < hi && (!side || Math.sign(latOf(c)) === side)).sort((u, w) => w.H - u.H)[0];
    const pick = cand(83.5, 87, -1) || cand(83.5, 87, 0) || cand(81, 89, 0);
    if (!pick) return;
    const lat0 = latOf(pick), sd = Math.sign(lat0) || 1, top = pick.layers[pick.layers.length - 1], H = pick.H, B = pick.beat;
    const edge = lat0 - sd * (top.w / 2 + 0.1), WF = top.d + 9, foot = edge - sd * 1.2;   // (round 19 pass 3, Jerry 10:55: the water began 1 m short of where the fall lands, a dry strip of sand between them; it starts under the fall now)      // the near edge of its top; the torrent's width along the way
    const far = cliffs.filter(c => Math.sign(latOf(c)) === -sd && Math.abs(c.beat - B) < 3).map(c => Math.abs(latOf(c)) - 3).sort((u, w) => u - w);
    const farLat = -sd * clamp(far.length ? far[Math.floor(far.length / 2)] : 12, 7, 16), SPAN = Math.abs(foot - farLat);
    const NOISE = `float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.1 + 3.1) + 0.15 * n1(p * 4.3 + 7.7) + 0.08 * n1(p * 8.9); }
      vec3 water(float s, float g) { vec3 deep = vec3(0.0, 0.05, 0.22), mid = vec3(0.02, 0.19, 0.50), glint = vec3(0.35, 0.72, 0.95);
        return mix(mix(deep, mid, smoothstep(0.3, 0.75, s)), glint, smoothstep(0.8, 0.95, g)); }${FOAM_GLSL}`;
    const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    // the torrent: two curtains (the body, and a white veil in front of it) from over the lip, curling out and down
    const curtain = (out0, veil) => {
      const pos = [], uv = [], idx = [], NU = 18, NV = 18;
      for (let iv = 0; iv <= NV; iv++) for (let iu = 0; iu <= NU; iu++) {
        const u = iu / NU, v = iv / NV, al = (u - 0.5) * WF * (1 + v * 0.25), m = midAt(B + al / MPB);
        const lipV = 0.1, out = v < lipV ? -1.6 * (1 - v / lipV) + 0.5 * Math.sin(v / lipV * Math.PI) : out0 + 2.2 * Math.pow((v - lipV) / (1 - lipV), 0.7);
        const y = v < lipV ? H + 0.45 * Math.sin(v / lipV * Math.PI) + 0.15 : (H + 0.15) * (1 - Math.pow((v - lipV) / (1 - lipV), 1.35)) + 0.05;
        const lat = edge - sd * out; pos.push(m.x + PX * lat, y, m.z + PZ * lat); uv.push(u, v);
        if (iu < NU && iv < NV) { const a = iv * (NU + 1) + iu, c = a + NU + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uB: { value: 0 }, uT: { value: 0 }, uS: { value: TS }, uE: { value: TE }, uH: { value: H } },
        vertexShader: VS,
        fragmentShader: `uniform float uB, uT, uS, uE, uH; varying vec2 vUv;
          ${NOISE}
          void main() {
            float reach = (uB - uS) / 1.3, drain = (uB - uE) / 1.6;
            float front = reach - vUv.y, tail = vUv.y - drain;
            if (front < 0.0 || tail < 0.0) discard;
            float sx = vUv.x * 7.0, sy = vUv.y * uH * 0.3 - uT * 3.4;
            float s = fb(vec2(sx, sy * 0.3)), g = n1(vec2(sx * 2.0, sy * 0.8 + 4.0));
            float streak = clamp(smoothstep(0.52, 0.74, fb(vec2(sx * 1.9 + 2.0, sy * 0.10))) * (0.55 + 0.6 * fb(vec2(sx * 5.0, sy * 0.9))) + 0.6 * lace(vec2(sx * 1.6, sy * 0.35), 0.16) * smoothstep(0.35, 0.65, fb(vec2(sx, sy * 0.2 + 9.0))), 0.0, 1.0);               // long white ropes of foam down the fall
            float lip = 1.0 - smoothstep(0.06, 0.2, vUv.y), base = smoothstep(0.82, 1.0, vUv.y);
            ${veil ? 'float foam = clamp(streak * 0.9 + lip + base, 0.0, 1.0); vec3 col = mix(vec3(0.72, 0.84, 1.0), vec3(1.0), foam);' : 'float foam = clamp(streak * 0.75 + lip * 0.9 + base * 0.8 + smoothstep(0.0, 0.12, -front + 0.12) * 0.8, 0.0, 1.0); vec3 col = mix(water(s, g), vec3(0.95, 0.98, 1.0), foam);'}
            float side = smoothstep(0.0, 0.1 + 0.08 * n1(vec2(vUv.y * 7.0, 1.0)), vUv.x) * smoothstep(1.0, 0.9 - 0.08 * n1(vec2(vUv.y * 7.0, 5.0)), vUv.x);
            float a = side * ${veil ? 'foam * 0.85' : '0.97'} * smoothstep(0.0, 0.05, tail);
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }` });
      const o = new THREE.Mesh(g, sm); o.frustumCulled = false; o.renderOrder = veil ? 3 : 2; o.visible = false; this.root.add(o); return { o, sm };
    };
    const fallMs = [curtain(0, false), curtain(0.35, true)];
    // the floor: from the torrent's foot out across the canyon to the far wall, fanning out; a white crest on its front,
    // white where it lands and where it breaks on the far wall; it drains back from the fall's side
    const river = (() => {
      const pos = [], dd = [], aa = [], idx = [], NA = 26, ND = 16, HA = WF / 2 + SPAN * 0.5 + 3;
      for (let i = 0; i <= ND; i++) for (let j = 0; j <= NA; j++) {
        const d = i / ND * SPAN, al = (j / NA - 0.5) * 2 * HA, m = midAt(B + al / MPB), lat = foot - sd * d;
        pos.push(m.x + PX * lat, 0.14, m.z + PZ * lat); dd.push(d); aa.push(al);
        if (i < ND && j < NA) { const a = i * (NA + 1) + j, c = a + NA + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('dd', new THREE.Float32BufferAttribute(dd, 1));
      sg.setAttribute('aa', new THREE.Float32BufferAttribute(aa, 1)); sg.setIndex(idx);
      const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uB: { value: 0 }, uT: { value: 0 }, uT0: { value: TR }, uT1: { value: TE + 0.8 }, uV: { value: VL }, uSpan: { value: SPAN }, uWF: { value: WF } },
        vertexShader: `attribute float dd, aa; varying float vD, vA; void main() { vD = dd; vA = aa; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uB, uT, uT0, uT1, uV, uSpan, uWF; varying float vD, vA;
          ${NOISE}
          void main() {
            float front = uV * max(0.0, uB - uT0) + 0.9 * sin(vA * 0.3 + uT * 1.3), tail = uV * 1.2 * max(0.0, uB - uT1);
            if (uB < uT0 || vD > front || vD < tail - 1.0) discard;
            float hw = uWF * 0.64 + vD * 0.45 + 2.5 * fb(vec2(vD * 0.15, 3.0)), side = 1.0 - smoothstep(hw - 3.0, hw, abs(vA));
            vec2 q = vec2(vA * 0.18 / (1.0 + vD * 0.03), vD * 0.3 - uT * 2.6);
            float s = fb(q * vec2(1.0, 0.6)), g = n1(q * vec2(2.5, 1.4) + 3.0);
            vec3 col = water(s, g);
            float crest = 1.0 - smoothstep(0.0, 1.8 + 1.4 * fb(vec2(vA * 0.7, uT * 0.8)), front - vD), wall = smoothstep(uSpan - 3.5, uSpan, vD) * step(uSpan - 0.5, front), foot = 1.0 - smoothstep(0.0, 2.4, vD);
            // (2026-12-22) small waves with lit backs, and foam as a torn lace drawn out along the current, thick at the crest,
            // the fall's foot, the far wall and the banks, thin and open in the middle (it was soft white blotches)
            vec2 fq = vec2(vA * 0.62, vD * 0.42 - uT * 1.5); float ww = fb(vec2(vA * 1.1 + 2.0 * s, vD * 0.7 - uT * 2.9)), ridge = 1.0 - abs(2.0 * n1(vec2(vA * 0.9 + 1.5 * s, vD * 1.5 - uT * 3.2)) - 1.0);
            col = mix(col, vec3(0.06, 0.36, 0.72), smoothstep(0.5, 0.75, ww) * 0.7); col += vec3(0.30, 0.52, 0.62) * smoothstep(0.93, 1.0, ridge) * smoothstep(0.42, 0.7, ww) * 0.8;
            float thick = clamp(crest * 1.1 + (wall + foot) * 0.95 + (1.0 - side) * 0.9 + 0.75 * smoothstep(0.52, 0.72, fb(q * 0.9 + 5.0)), 0.0, 1.2);
            float net = max(lace(fq * 1.5, 0.06 + 0.30 * thick), 0.7 * lace(fq * 3.4 + 7.0, 0.05 + 0.25 * thick));
            float foam = clamp(net * smoothstep(0.05, 0.55, thick) + smoothstep(0.72, 1.05, thick) * (0.55 + 0.6 * fb(fq * 3.0)), 0.0, 1.0) * 0.95;
            col = mix(col, vec3(0.94, 0.97, 1.0), foam);
            float bank = smoothstep(0.0, 0.35, side + 0.35 * (fb(vec2(vA, vD) * 1.3) - 0.5)); float a = bank * (0.94 + 0.06 * foam) * smoothstep(-1.0, 0.5, vD - tail);
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }` });
      const o = new THREE.Mesh(sg, sm); o.frustumCulled = false; o.renderOrder = 1; o.visible = false; this.root.add(o); return { o, sm };
    })();
    // spray and froth: soft white clouds (the film's spray is drawn as white masses with pale blue shade), as sprites
    const cloudT = canvasTex(128, 128, (c, W) => { const R = rng(77);
      for (let i = 0; i < 9; i++) { const x = 64 + (R() - 0.5) * 54, y = 70 + (R() - 0.5) * 40, rr = 18 + R() * 22, gr = c.createRadialGradient(x, y - rr * 0.3, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.65, 'rgba(236,244,255,.95)'); gr.addColorStop(0.85, 'rgba(196,214,240,.8)'); gr.addColorStop(1, 'rgba(196,214,240,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); } });
    const r = rng(4243), puffs = [];
    const puff = (kind, n) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      s.renderOrder = 4; s.visible = false; this.root.add(s); puffs.push({ s, kind, u: r() - 0.5, l: r(), ph: r(), sz: 0.7 + r() * 0.6 }); } };
    puff('crown', this.low ? 10 : 18); puff('foot', this.low ? 10 : 18); puff('crest', this.low ? 8 : 14); puff('wall', this.low ? 6 : 10);
    const at = (al, lat, y, v) => { const m = midAt(B + al / MPB); return v.set(m.x + PX * lat, y, m.z + PZ * lat); };
    this.waves = this.waves || []; this.waves.push({ update: (beat) => {
      const on = beat > TC - 0.3 && beat < TE + 7;
      for (const F of fallMs) { F.o.visible = on && beat > TS && beat < TE + 3; F.sm.uniforms.uB.value = beat; F.sm.uniforms.uT.value = this.t; }
      river.o.visible = on && beat > TR; river.sm.uniforms.uB.value = beat; river.sm.uniforms.uT.value = this.t;
      const front = VL * Math.max(0, beat - TR), fade = 1 - clamp((beat - TE) / 2.5, 0, 1);
      for (const p of puffs) {
        const cyc = (this.t * (p.kind === 'crown' ? 0.35 : 0.6) + p.ph) % 1; let w = 0, al = 0, lat = 0, y = 0, S = 1;
        if (p.kind === 'crown') { w = clamp((beat - TC) / 1.2, 0, 1) * (1 - clamp((beat - TE + 1) / 2, 0, 1)); al = p.u * top.d * 1.1; lat = lat0 - sd * (p.l - 0.3) * top.w * 0.8; y = H + 0.6 + cyc * 2.2 + Math.max(0, beat - TS) * 0.15; S = (2.4 + cyc * 2.2) * p.sz; }
        else if (p.kind === 'foot') { w = clamp((beat - TS - 1.2) / 0.8, 0, 1) * fade; al = p.u * WF * 1.1; lat = edge - sd * (2.6 + p.l * 2.4); y = 1 + cyc * H * 0.55; S = (3.4 + cyc * 4) * p.sz; }
        else if (p.kind === 'crest') { w = beat > TR && front < SPAN ? 1 : 0; const d = Math.min(front, SPAN) - 0.6; al = p.u * (WF + d * 1.0); lat = foot - sd * d; y = 0.5 + cyc * 1.0; S = (1.4 + cyc * 1.2) * p.sz; }
        else { w = front >= SPAN ? clamp((front - SPAN) / 5, 0, 1) * fade : 0; al = p.u * (WF + SPAN); lat = farLat + sd * (p.l * 1.5); y = 0.6 + cyc * 4; S = (2.2 + cyc * 3) * p.sz; }
        const op = w * Math.sin(Math.PI * cyc) * 0.95; p.s.visible = on && op > 0.01; if (!p.s.visible) continue;
        at(al, lat, y, p.s.position); p.s.scale.set(S, S * 0.8, 1); p.s.material.opacity = op;
      }
    } });
  }
  tileWave(c, t0, t1, t2, vx, vz) {
    const r = rng(2020), tiles = [], col = new THREE.Color(), ry = c.g.rotation.y, tx = vx - c.g.position.x, tz = vz - c.g.position.z;
    // the four sides of the layers (local +x, -x, +z, -z) in the world, and the one that looks most toward the camera
    const faces = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ a, b, dot: (a * Math.cos(ry) + b * Math.sin(ry)) * tx + (-a * Math.sin(ry) + b * Math.cos(ry)) * tz }));
    const F = faces.sort((u, w) => w.dot - u.dot)[0];
    for (const L of c.layers) {
      const wide = F.a ? L.d : L.w, n = Math.round(L.h * wide * 0.55);
      for (let i = 0; i < n; i++) {
        const y = L.y + r() * L.h, u = (r() - 0.5) * wide * 0.98, sz = 0.7 + r() * 0.8, out = r() < 0.15 ? 0.3 + r() * 1.2 : 0.06 + r() * 0.12;
        tiles.push({ x: F.a ? L.ox + F.a * (L.w / 2 + out) : L.ox + u, y, z: F.a ? L.oz + u : L.oz + F.b * (L.d / 2 + out), sy: sz * (0.75 + r() * 0.5), sz, rt: (r() - 0.5) * 0.25, rz: (r() - 0.5) * 0.3, k: y / c.H, j: r() });
      }
    }
    const im = new THREE.InstancedMesh(codeBox(), codeMat(0.42), tiles.length), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    tiles.forEach((t, i) => { im.setMatrixAt(i, Z); codeColour(col, r, 0.22); im.setColorAt(i, col); });
    im.frustumCulled = false; im.renderOrder = 2; im.visible = false; c.g.add(im);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    this.waves = this.waves || []; this.waves.push({ update: (beat) => {
      const on = beat > t0 - 0.2 && beat < t2 + 0.8; im.visible = on; if (!on) return;
      const front = (beat - t0) / (t1 - t0);
      tiles.forEach((t, i) => {
        const a = front - t.k * 1.05 + t.j * 0.08, out = clamp((beat - (t2 - 0.3 + t.j * 0.6)) / 0.3, 0, 1);
        if (a <= 0 || out >= 1) { im.setMatrixAt(i, Z); return; }
        const k = Math.min(1, a / 0.12), lift = (1 - k) * 1.2, w = t.sz * k * (1 - out), h = t.sy * k * (1 - out);   // each tile flips up into place at the front
        if (F.a) { e.set(0, t.rt, t.rz + (1 - k) * 1.2); sc.set(0.07, h, w); } else { e.set(t.rz + (1 - k) * 1.2, t.rt, 0); sc.set(w, h, 0.07); }
        q.setFromEuler(e); M.compose(v.set(t.x + F.a * lift * 0.6, t.y + lift, t.z + F.b * lift * 0.6), q, sc); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
    } });
  }
  // The big tree's move (placeBigTree): stations [A, B]; A stands from the canyon on and comes apart at A.d, B stands
  // whole from B.a. Every block has a home in A and one in B (on the trunk or in the crown); all worked out from the beat.
  // The big tree moves (Jerry 2026-12-19, after the film): it is pulled slowly up out of the ground, roots and all,
  // glides slowly over to its new place and slowly puts its roots down again. All the while it is off the ground it
  // shows it is only a digital thing: glass tiles and dark blocks flicker over it and stream off behind, and a band of
  // light scans up through it. It happens in the rest after the tap of bar 23.4 (91.5 .. 95.25), ahead of the line.
  codeTreeSet() {
    const S = this.codeStations; if (!S || S.length < 2) return;
    const A = S[0].t, B = S[1].t, r = rng(808);
    B.g.visible = false; B.g.position.y = -100;                 // (B was only placed to find a clear spot; camFocus reads its x, z)
    const from = A.home || (A.home = A.g.position.clone()), to = B.g.position.clone();
    // roots: under the ground while it stands (the floor hides them), out in the air while it moves
    const rootM = flatMat(0x8a5c3c);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.28 + r() * 0.5, len = (1.8 + r() * 1.6) * 1.4, root = new THREE.Group(); root.position.set(0, 0.15, 0); root.rotation.y = a;
      const tilt = new THREE.Group(); tilt.rotation.z = -(1.95 + r() * 0.5); root.add(tilt);
      tilt.add(mesh(cyl(0.05, 0.32 + r() * 0.12, len, 6), rootM, 0, len / 2, 0));
      if (r() < 0.7) { const sub = new THREE.Group(); sub.position.y = len * (0.45 + r() * 0.3); sub.rotation.z = (r() - 0.5) * 1.4; tilt.add(sub); sub.add(mesh(cyl(0.02, 0.12, len * 0.5, 5), rootM, 0, len * 0.25, 0)); }
      A.g.add(root);
    }
    A.g.add(mesh(geo('rootball', () => jitterGeo(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0.22, 870)), rockFinish(new THREE.MeshStandardMaterial({ color: 0x9a5636, roughness: 1 }), { size: 2.2, dustK: 0.2 }), 0, 0.2, 0, false));   // earth still holding to them
    A.g.children[A.g.children.length - 1].scale.set(1.5, 1.1, 1.5);
    // the digital skin: blocks on the tree's surface (local to it), and a scanning band
    A.g.updateMatrixWorld(true);
    const cl = A.canopy.children, N = this.low ? 110 : 190, NT = Math.floor(N * 0.25), wp = new THREE.Vector3(), homes = [];
    for (let j = 0; j < N; j++) {
      if (j < NT) { const y = (j + r()) / NT * A.H * 0.95 / A.g.scale.y, a = r() * 6.28; homes.push(new THREE.Vector3(Math.cos(a) * 1.0, y, Math.sin(a) * 1.0)); }
      else { const c = cl[Math.floor(r() * cl.length)]; let dx, dy, dz; do { dx = r() * 2 - 1; dy = r() * 2 - 1; dz = r() * 2 - 1; } while (dx * dx + dy * dy + dz * dz > 1);
        const L = Math.hypot(dx, dy, dz) || 1, R0 = 0.55;           // (on the surface of a lump of the crown)
        homes.push(new THREE.Vector3(c.position.x + dx / L * c.scale.x * R0, A.canopy.position.y + c.position.y + dy / L * c.scale.y * R0, c.position.z + dz / L * c.scale.z * R0)); }
    }
    const im = new THREE.InstancedMesh(codeBox(), codeMat(0.36), N), col = new THREE.Color(), blk = [];
    for (let j = 0; j < N; j++) {
      const s = 0.3 + r() * 0.4; codeColour(col, r, 0.4); const dark = col.g < 0.08;
      blk.push({ sx: s * (dark ? 0.9 + r() * 0.5 : 1), sy: s * (dark ? 0.6 + r() * 0.5 : 0.14), sz: s * (dark ? 0.6 + r() * 0.4 : 0.8 + r() * 0.3), ry: r() * 6.28, rx: (r() - 0.5) * 0.8,
        ph: r() * 6.28, w: 3 + r() * 6, trail: r() < 0.35, tp: r(), tl: 0.7 + r() * 0.8 });
      im.setMatrixAt(j, new THREE.Matrix4().makeScale(0, 0, 0)); im.setColorAt(j, col);
    }
    im.frustumCulled = false; im.renderOrder = 2; im.visible = false; this.root.add(im);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.35, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ff2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    band.visible = false; this.root.add(band);
    // clods of earth falling off the roots as it comes up, and puffs where it goes down
    const clod = new THREE.InstancedMesh(rockGeo(0), flatMat(0x8a4a30), 40); clod.count = 0; clod.frustumCulled = false; this.root.add(clod);
    this.codeTree = { A, B, from, to, im, N, blk, homes, band, clod, clods: [], M: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), sc: new THREE.Vector3(), lift: 0, fx: 0 };
  }
  codeTreeUpdate(beat, dt) {
    const C = this.codeTree; if (!C) return;
    const { A, from, to, im, N, blk, homes, band, M, q, e, v, sc } = C;
    const { U0, U1, G1, D1 } = TMOVE;
    const H = 2.0;                                                 // how high it is lifted
    A.g.visible = beat >= CANYON - 2 && beat < CAVE + SWB;
    let y = 0, k = 0, tilt = 0;
    if (beat < U0) k = 0;
    else if (beat < U1) { const u = (beat - U0) / (U1 - U0); y = H * ease.inOut(u); tilt = 0.08 * Math.sin(Math.PI * u); }
    else if (beat < G1) { const u = (beat - U1) / (G1 - U1); k = ease.inOut(u); y = H + 0.7 * Math.sin(Math.PI * u); tilt = -0.05 * Math.sin(Math.PI * u); }
    else if (beat < D1) { const u = (beat - G1) / (D1 - G1); k = 1; y = H * (1 - ease.out(u)); tilt = 0.04 * Math.sin(Math.PI * u) * (1 - u); }
    else k = 1;
    if (beat >= U1) k = beat < G1 ? k : 1;
    A.g.position.set(lerp(from.x, to.x, k), y, lerp(from.z, to.z, k));
    A.g.rotation.set(tilt, A.g.rotation.y, tilt * 0.6);
    // earth falls from the roots as it is pulled up; a puff of it where the roots go down
    const burst = (x, z, n, up) => { for (let i = 0; i < n && C.clods.length < 40; i++) { const a = Math.random() * 6.28, sp = 1 + Math.random() * 2; C.clods.push({ x: x + Math.cos(a) * 1.2, y: up ? 0.6 : 0.1, z: z + Math.sin(a) * 1.2, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 2.5, vz: Math.sin(a) * sp, s: 0.12 + Math.random() * 0.2, t: 0 }); } };
    if (C.ph === undefined) C.ph = 0;
    if (C.ph === 0 && beat >= U0 && beat < U0 + 0.5) { C.ph = 1; burst(from.x, from.z, 18, true); }
    if (C.ph === 1 && beat >= D1 - 0.08 && beat < D1 + 0.5) { C.ph = 2; burst(to.x, to.z, 14, false); }
    if (beat < U0 - 0.5) C.ph = 0;
    let n = 0;
    for (let i = C.clods.length - 1; i >= 0; i--) { const c = C.clods[i]; c.t += dt; c.vy -= 14 * dt; c.x += c.vx * dt; c.y = Math.max(c.s * 0.4, c.y + c.vy * dt); c.z += c.vz * dt; if (c.y <= c.s * 0.4) { c.vx *= 0.8; c.vz *= 0.8; }
      if (c.t > 1.6) { C.clods.splice(i, 1); continue; } const f = 1 - clamp((c.t - 1.1) / 0.5, 0, 1); M.makeScale(c.s * f, c.s * f, c.s * f).setPosition(c.x, c.y, c.z); C.clod.setMatrixAt(n++, M); }
    C.clod.count = n; if (n) C.clod.instanceMatrix.needsUpdate = true;
    // the digital skin, while it is off the ground (and a moment either side)
    const fx = clamp(y / 0.6, 0, 1) * (beat < D1 + 0.3 ? 1 : 0);
    C.fx += (fx - C.fx) * Math.min(1, dt * 6);
    const on = C.fx > 0.01; im.visible = on; band.visible = on;
    if (!on) return;
    A.g.updateMatrixWorld(true);
    const T = this.t, mv = { x: to.x - from.x, z: to.z - from.z }, mL = Math.hypot(mv.x, mv.z) || 1, back = (beat > U1 && beat < G1) ? 1 : 0.3;
    for (let j = 0; j < N; j++) {
      const b = blk[j], fl = 0.5 + 0.5 * Math.sin(T * b.w + b.ph);
      let s = fl > 0.35 ? C.fx : 0;
      v.copy(homes[j]).applyMatrix4(A.g.matrixWorld);
      if (b.trail) {                      // these let go and stream off behind it, fading, then come back to the surface
        const u = ((T / b.tl) + b.tp) % 1;
        v.x -= mv.x / mL * u * 3.5 * back; v.z -= mv.z / mL * u * 3.5 * back; v.y += u * 0.8;
        s = C.fx * (1 - u) * (u < 0.08 ? u / 0.08 : 1);
      }
      if (s <= 0.01) { M.makeScale(0, 0, 0); im.setMatrixAt(j, M); continue; }
      e.set(b.rx, b.ry + T * 0.3, 0); q.setFromEuler(e); M.compose(v, q, sc.set(b.sx * s, b.sy * s, b.sz * s)); im.setMatrixAt(j, M);
    }
    im.instanceMatrix.needsUpdate = true;
    const top = A.H + 3, hb = ((T * 0.55) % 1) * top, cr = hb < A.H * 0.8 ? 1.1 : A.crown * 0.55 * Math.sin(Math.PI * clamp((hb - A.H * 0.75) / (top - A.H * 0.75), 0, 1)) + 1.1;
    band.position.set(A.g.position.x, A.g.position.y + hb, A.g.position.z); band.scale.set(cr, 1, cr); band.material.opacity = 0.55 * C.fx;
  }
  // far ahead, a pillar of light: where the dream is going (the canyon's light pillar comes next)
  pillar() {
    const p = this.posAt(Math.min(this.endBeat, MEADOW + 10) - 2.5), c = this.posAt(78);
    // until the snow it stands far out beyond the canyon, where bar 20's low camera looks (the film: in the middle of
    // the canyon's sky); from the snow on, at the end of the aurora run
    // bars 15-16: it stands in the white haze ahead, on the far side of the way (the film, bar 15)
    const w = this.posAt(61.6), w2 = this.posAt(61.7), dx = w2.x - w.x, dz = w2.z - w.z, L = Math.hypot(dx, dz) || 1, fs = (-dz * 0.633 + dx * 0.774) > 0 ? 1 : -1;
    // (2026-12-22: it stood 9 m from the way, 6 m across: at bars 16-17 the camera went through it and a white sheet covered
    // the whole picture. Now it stands far off ahead, coming up out of the cloud, and is gone before the drawing starts)
    this.pillarAt = [new THREE.Vector3(w.x + 0.633 * 78 - 0.774 * 12, -26, w.z + 0.774 * 78 + 0.633 * 12), new THREE.Vector3(c.x + 160, 0, c.z + 22), (() => { const q = this.posAt(MEADOW - 0.3), k = segAt(this.P, MEADOW - 0.3), d = this.P[k].dir === 'A' ? [1, 0] : [0, 1]; return new THREE.Vector3(q.x + d[0] * 150 - d[1] * 26, 0, q.z + d[1] * 150 + d[0] * 26); })()];   // (round 13, Jerry 2026-12-20 asked what the white line by the aurora was: the light pillar, too near, seen slanting; now far out on the snow under the aurora, where the low camera looks)
    const tex = canvasTex(32, 256, (c, W, H) => { const g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    const m1 = new THREE.MeshBasicMaterial({ map: tex, color: 0xbff6ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const m2 = m1.clone(); m2.opacity = 0.75;
    const g = new THREE.Group(); g.position.set(p.x + 7, 0, p.z + 7);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 150, 28, 1, true), m1); outer.position.y = 75; g.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 150, 20, 1, true), m2); inner.position.y = 75; g.add(inner);
    const base = glow(0xbff6ff, 26, 0.85); base.position.y = 1.5; base.material.fog = false; g.add(base);
    g.visible = false; this.root.add(g); this.pillarMats = [m1, m2]; this.pillarG = g; this.pillarBase = base;
    this.pillarTilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0.633, 0, 0.774).normalize(), 0.3);   // its top leans to the right of the picture
  }
  // ------------------------------------------------------------ playing
  skipTo(beat) {            // a run that starts later: everything before it has already happened
    if (this.pileSet) this.pileUpdate(beat, true);
    this.soilUpdate(beat, 0, true);
    while (this.ev < this.events.length && this.events[this.ev].beat <= beat) this.events[this.ev++].fn(true);
    this.lastBeat = beat;
  }
  // the tap on corner k landed: its piece answers (and the lamps hanging near it)
  // what a tap does. Jerry 2026-12-19: small things jiggling, glowing and hopping on every tap mean nothing and look odd;
  // keep only answers that mean something: the bear, things being built on the beat (the block towers), the snow shaken
  // off the trees, rings on the water, the swing set going by the wind of the line. Everything else stays still.
  // (round 16 pass 2) a tap in the shallows: the closed lotus buds within reach open, one after another, into flowers
  bloomLotus(x, z) {
    const L = this.lotus; if (!L) return;
    const near = L.buds.filter(b => !b.open && Math.hypot(b.x - x, b.z - z) < 11).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 3);
    near.forEach((b, k) => {
      b.open = true; const i = L.buds.indexOf(b), f = b.flower, t0 = GROWB.value + 0.04 + k * 0.18;
      for (const [im, d] of [[L.LO, 0], [L.LI, 0.08], [L.LH, 0.12]]) { const a = im.geometry.attributes.aGb; a.setX(f, t0 + d); a.needsUpdate = true; }
      // (Jerry 2026-12-21 07:03: the bud went first and then the flower came: wrong.) The bud itself opens: it swells
      // and spreads out flat while the petals grow up round it, and is gone only once they have opened over it
      const M0 = b.M.clone(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s0 = new THREE.Vector3(), sc = new THREE.Vector3(), M = new THREE.Matrix4();
      M0.decompose(pos, q, s0);
      setTimeout(() => tween(0.75, e => { const w = 1 - smooth(clamp((e - 0.45) / 0.55, 0, 1));
        sc.set(s0.x * (1 + 0.9 * e) * w, s0.y * (1 - 0.55 * e) * w, s0.z * (1 + 0.9 * e) * w); M.compose(pos, q, sc); L.LB.setMatrixAt(i, w > 0.001 ? M : L.Z); L.LB.instanceMatrix.needsUpdate = true; }), k * 108);
    });
  }
  react(k) {
    const P = this.P, c = P[k], p = this.cornerProp.get(k);
    // (Jerry 2026-12-20: every tap moves something, quietly for an ordinary one: the corner's piece answers in its own
    // way where it has one (a flower opens, the bear wiggles, a stone hops), else it gives a little, like a breath)
    if (p && p.react && p.kind !== 'lamp') p.react(); else if (p && !p.hang) this.nudge(p);
    if (c.beat >= SOIL - 1 && c.beat < CANYON) soilTap(c.x, c.z, c.beat);          // a ring goes out through the stones of the ground
    if (this.bear && c.beat >= 9.5 && c.beat <= 18) this.bear.react();
    if (Math.abs(c.beat - 20) < 0.01 && this.table) this.table.react();
    if (c.beat >= SNOW - 2 && c.beat < CAVE - 0.05) this.shakeSnow(c);
    if (this.zone(c.beat) === 'white' && c.beat > WSPACE + 0.3) {       // the roll's plank: a ring of soft violet light goes out from the corner along it
      const gl = glow(0xd890ff, 2.2, 0); gl.position.set(c.x, CLIFFY + 0.12, c.z); this.root.add(gl);
      tween(0.55, k => { gl.material.opacity = 0.85 * Math.exp(-3.5 * k); gl.scale.setScalar(2.2 + 3.5 * k); if (k >= 1) { this.root.remove(gl); gl.material.dispose(); } });
    }
    if (c.beat >= PARK - 1) { this.finaleReact(c); return; }      // the wind of the line shakes snow off the trees it passes
    if (c.beat >= BAMBOO - 0.5 && c.beat < CLIFF + 0.5) { this.ripple(c.x, c.z, 1); this.ripple(c.x, c.z, 0.55, 0.22); this.bloomLotus(c.x, c.z); return; }   // the shallows: rings of light go out over the water; buds near it open   // the shallows: rings of light go out over the water
    if (c.beat >= BATH - 0.05) return;        // bars 57-64: the piece's own answer is enough (no frost puff blowing about the bath or the wood)
    if (c.beat >= CLIFF + 0.5) return;
    if (c.beat >= MEADOW - 0.5) {
      if (liftAt(c.beat) > 0.6 && c.beat < M_HIGH - 0.4) this.liftBurst(c.x, liftAt(c.beat), c.z);   // up on the stones: the tap writes code
      if (c.beat < BAMBOO - 0.5 && !(c.beat >= M_DARK - 14 && c.beat < M_DARK + 2)) this.sprout(c.x, c.z, yAt(P, c.beat), 6 + Math.floor(this.r() * 4), BLOOMC[bloomPhrase(c.beat)] || BLOOMC.field);   // flowers come up round the turn
      if (c.beat >= M_NIGHT - 0.5 && c.beat < M_DARK + 0.5) firefliesTap(c.x, c.z);
      if (c.beat >= MEADOW + 1 && c.beat < M_NIGHT + 0.5) meadowTap(c.x, c.z);
      if (c.beat >= AURORA && c.beat < MEADOW) auroraDustTap(c.x, c.z);
      if (c.beat >= CLIFF && c.beat < BATH) ridgeTap(c.x, c.z);
      if (bloomPhrase(c.beat) === 'swing' && this.swing && Math.hypot(this.swing.x - c.x, this.swing.z - c.z) < 14) this.swing.push.push(this.t);   // only the tap as the line goes by the swing
    }
  }
  // (round 14, Jerry 2026-12-20 11:03: on the grass, the answer to a tap can be flowers growing out) a little ring of
  // flowers comes up out of the grass round the corner on the tap, stems first, then the heads open; they stay
  sprout(x, z, y, n = 7, cols = BLOOMC.field) {
    if (!this.sprouts) {
      const N = this.low ? 260 : 520, mk = (g, m) => { const im = new THREE.InstancedMesh(g, m, N); im.count = 0; im.frustumCulled = false; im.castShadow = false; this.root.add(im); return im; };
      const head = mk(petalsGeo(6, 0.17, 0.085, 0.38), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.08 }));
      const stem = mk(stemGeo(), new THREE.MeshStandardMaterial({ color: 0x4f8a34, roughness: 0.8 })), mid = mk(fmidGeo(), new THREE.MeshStandardMaterial({ color: 0xffd04a, roughness: 0.6 }));
      this.sprouts = { N, head, stem, mid, L: [], live: [] };
      lookScene(head); lookScene(stem); lookScene(mid);
    }
    const S = this.sprouts, r = this.r, C = new THREE.Color();
    for (let i = 0; i < n && S.L.length < S.N; i++) {
      const a = r() * Math.PI * 2, d = 1.0 + r() * 1.8, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
      if (distToPath(this.P, fx, fz) < HALF + 0.35) continue;
      const f = { x: fx, y, z: fz, t0: this.t + i * 0.05 + r() * 0.06, h: 0.22 + r() * 0.3, s: 0.8 + r() * 0.55, ry: r() * 6.28, lean: (r() - 0.5) * 0.3, i: S.L.length };
      S.L.push(f); S.live.push(f); C.set(cols[Math.floor(r() * cols.length)]); S.head.setColorAt(f.i, C);
    }
    S.head.count = S.stem.count = S.mid.count = S.L.length; if (S.head.instanceColor) S.head.instanceColor.needsUpdate = true;
  }
  sproutUpdate() {
    const S = this.sprouts; if (!S || !S.live.length) return;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    S.live = S.live.filter(f => {
      const k = clamp((this.t - f.t0) / 0.75, 0, 1), ks = smooth(clamp(k / 0.6, 0, 1)), kh = clamp((k - 0.45) / 0.55, 0, 1), pop = kh <= 0 ? 0.0001 : 1 + 0.35 * Math.sin(Math.PI * kh) * (1 - kh) + 0 * kh;
      const top = f.h * ks; q.setFromEuler(e.set(f.lean, f.ry, 0));
      M.compose(v.set(f.x, f.y, f.z), q, sv.set(1, Math.max(0.0001, top), 1)); S.stem.setMatrixAt(f.i, M);
      const hx = f.x + Math.sin(f.lean) * top * 0, hs = f.s * Math.max(0.0001, smooth(kh)) * pop;
      M.compose(v.set(hx, f.y + top, f.z), q, sv.set(hs, hs, hs)); S.head.setMatrixAt(f.i, M);
      M.compose(v.set(hx, f.y + top + 0.01, f.z), q, sv.setScalar(0.045 * hs)); S.mid.setMatrixAt(f.i, M);
      return k < 1;
    });
    S.stem.instanceMatrix.needsUpdate = S.head.instanceMatrix.needsUpdate = S.mid.instanceMatrix.needsUpdate = true;
  }
  nudge(p) {
    const g = p.g, sy = g.scale.y, sx = g.scale.x;
    tween(0.4, k => { const d = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) * 0.07; g.scale.y = sy * (1 - d); g.scale.x = g.scale.z = sx * (1 + d * 0.5); if (k >= 1) { g.scale.y = sy; g.scale.x = g.scale.z = sx; } });
  }
  takeGem(gm) {
    if (gm.taken) return; gm.taken = true;
    const y = gm.c.position.y;
    tween(0.6, k => { gm.c.position.y = y + 2.5 * ease.out(k); gm.c.scale.set(Math.max(0.001, (1 - k) * 1.15), Math.max(0.001, (1 - k) * 1.7), Math.max(0.001, (1 - k) * 1.15)); gm.h.material.opacity = 0.7 + 1.5 * Math.sin(Math.PI * k); gm.h.scale.setScalar(2.7 + 5 * k); if (k >= 1) gm.g.visible = false; });
  }
  // nothing fades (official 地球 / 青石巷 study, 2026-12-17: their trees never thin out or vanish when the camera meets
  // them; tall things stand where they never come between the camera and the way). Every tree is placed with
  // treeClear(); here, only for the self-check (?occ), each tree notes whether its crown is in front of the way now.
  crownCheck(head, cam) {
    if (!cam || !this.trees.length) return;
    const c = new THREE.Vector3(), h = new THREE.Vector3(head.x, (head.y || 0) + 0.4, head.z), seg = new THREE.Vector3(), tmp = new THREE.Vector3();
    seg.subVectors(cam, h); const L2 = seg.lengthSq();
    for (const t of this.trees) {
      if (!t.g.visible) { t.blk = false; continue; }
      t.canopy.getWorldPosition(c);
      const k = clamp(tmp.subVectors(c, h).dot(seg) / L2, 0, 1), d = tmp.copy(h).addScaledVector(seg, k).distanceTo(c);
      const ahead = this.sights && Math.hypot(c.x - cam.x, c.z - cam.z) < 45 && this.across(c.x, c.z, () => t.crown * 0.8, c.y - 1.5, c.y + 5);
      t.blk = d < t.crown || ahead;
    }
  }
  // would a tree (trunk height t.H, crown radius t.crown) at (x, z) ever stand in a sight line from the everyday camera
  // (landscape or portrait) to the next 3.5 beats of the way, while the camera is near it?
  treeClear(x, z, t) {
    const g = this.groundAt(x, z);
    return this.sightClear(x, z, [[0.9, g - 1, g + t.H], [t.crown, g + t.H * 0.45, g + t.H + t.crown]]);
  }
  // the same for any upright thing made of parts [radius, from height, to height]
  sightClear(x, z, parts) {
    const bn = beatNear(this.P, x, z), cams = this.camCache || (this.camCache = new Map());
    for (let b = Math.max(0, Math.round((bn - 10) * 2) / 2); b <= Math.min(this.endBeat - 0.5, bn + 3); b += 0.5) for (const portrait of [false, true]) {
      const key = b + (portrait ? 'p' : 'l'); let C = cams.get(key); if (!C) cams.set(key, C = this.camGuess(b, portrait));
      const cd = Math.hypot(C.x - x, C.z - z); if (cd > 55) continue;
      for (const [rad, y0, y1] of parts) if (cd < rad + 1.5 && C.y > y0 - 1.5 && C.y < y1 + 1.5) return false;   // (the camera itself would be inside it: 2026-12-19, a crown filled the screen at beat 169)
      for (let s = 0; s <= 3.5; s += 0.5) for (const [rad, y0, y1] of parts) if (this.blocksSight(C, b + s, x, z, rad, y0, y1)) return false;
    }
    return true;
  }
  // a hanging lamp whose shade (height y above the floor) stays out of every sight line to the way
  lampClear(x, z, y) {
    const g = this.groundAt(x, z), sh = g + y - 0.75;
    return this.sightClear(x, z, [[1.1, sh - 0.8, sh + 1.2]]);
  }
  // put a tree at the first of these spots where it fits and keeps out of every sight line (see treeClear)
  putTree(t, spots, gap = 1.8) {
    for (const [x, z, ry] of spots) {
      if (!this.treeClear(x, z, t)) continue;
      if (this.put(t, x, z, ry, { gap })) return t;
    }
    return null;
  }
  // now and then a drop of light falls from the tip of an icicle and rings out on the ice (quiet, never on the beat)
  caveDrips(beat, dt, cam) {
    const D = this.drips || (this.drips = { list: [], wait: 0, n: 0 });
    if (!D.pts) {
      const n = 10;
      D.drop = []; D.ring = [];
      for (let i = 0; i < n; i++) {
        const d = glow(0xbff4ff, 0.32, 0.95); d.visible = false; this.root.add(d); D.drop.push(d);
        const rg = new THREE.Mesh(geo('dripring', () => new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        rg.visible = false; this.root.add(rg); D.ring.push(rg);
      }
      D.pts = true;
    }
    const inCave = beat > CAVE && beat < AURORA - 0.5;
    if (inCave && (D.wait -= dt) <= 0) {
      D.wait = 0.25 + Math.random() * 0.55;
      const near = (this.icicles || []).filter(I => I.g.visible && I.cur > 0.95 && Math.hypot(I.g.position.x - cam.x, I.g.position.z - cam.z) < 40);
      if (near.length) { const I = near[Math.floor(Math.random() * near.length)], k = D.n++ % D.drop.length;
        D.list.push({ k, x: I.g.position.x + (Math.random() - 0.5) * 0.3, z: I.g.position.z + (Math.random() - 0.5) * 0.3, y: I.tip, vy: 0, ring: -1 }); }
    }
    for (let i = D.list.length - 1; i >= 0; i--) {
      const d = D.list[i], o = D.drop[d.k], rg = D.ring[d.k];
      if (d.ring < 0) {
        d.vy -= 9.8 * dt; d.y += d.vy * dt; o.position.set(d.x, d.y, d.z); o.visible = true;
        if (d.y <= 0.05) { d.ring = 0; o.visible = false; rg.position.set(d.x, 0.05, d.z); rg.visible = true; }
      } else {
        d.ring += dt; const t = d.ring / 1.6; rg.scale.setScalar(0.1 + 1.6 * Math.sqrt(t)); rg.material.opacity = 0.55 * (1 - t) * (1 - t);
        if (t >= 1) { rg.visible = false; D.list.splice(i, 1); }
      }
    }
    if (!inCave && !D.list.length) for (const o of D.drop) o.visible = false;
  }
  // the cave keeps the way in sight (self-check R4/R8): an icicle hanging between the camera and the next three beats
  // of the way pulls up out of the picture, and drops again once it is out of the way; one right beside the lens
  // goes up too. A wall of crystals standing in the way thins out to a ghost of itself, like the tree crowns.
  // the lines of sight from the camera to the way over the next three beats (computed once a frame)
  sightLines(beat, cam) {
    this.sights = [];
    for (const t of [0, 0.5, 1, 1.5, 2, 2.5, 3]) { const p = this.posAt(beat + t); this.sights.push([p.x, p.z, yAt(this.P, beat + t)]); }
    this.sightCam = cam;
  }
  // does a sight line pass within rad(y) of this upright thing at (ix, iz), somewhere between heights lo and hi?
  across(ix, iz, rad, lo, hi) {
    const cam = this.sightCam;
    for (const [tx, tz, ty] of this.sights) {
      const dx = tx - cam.x, dz = tz - cam.z, L2 = dx * dx + dz * dz;
      const k = clamp(((ix - cam.x) * dx + (iz - cam.z) * dz) / L2, 0, 1);
      const y = cam.y + ((ty || 0) + 0.3 - cam.y) * k;              // height of the sight line there
      if (y < lo || y > hi) continue;
      if (Math.hypot(cam.x + dx * k - ix, cam.z + dz * k - iz) < rad(y)) return true;
    }
    return false;
  }
  clearIceView(beat, dt, cam) {
    if (!cam || beat < CAVE - 6 || beat > AURORA + SWB + 1) return;
    if (beat >= AURORA + SWB) {                     // bar 30.1: the aurora has come in over the cave: all of it gone
      for (const I of this.icicles || []) { I.cur = 0; I.g.visible = false; }
      for (const W of this.iceWalls || []) W.m.visible = false;
      return;
    }
    const across = (ix, iz, rad, lo, hi) => this.across(ix, iz, rad, lo, hi);
    for (const I of this.icicles || []) {
      const o = I.g, ix = o.position.x, iz = o.position.z, dc = Math.hypot(ix - cam.x, iz - cam.z), on = beat > CAVE - SWA;
      if (!I.set && on) { I.set = true; I.cur = 1; }        // (they hang there when the cave comes in; the front shows them)
      const block = dc < 4.5 || (dc < 45 && across(ix, iz, y => I.rb * 1.5 * clamp((y - I.tip) / I.L, 0.05, 1) + 0.6, I.tip - 0.3, ICE_ROOT));
      I.cur += ((on && !block ? 1 : 0) - I.cur) * Math.min(1, dt * (block ? 5 : 1.6));
      const f = I.cur, w = Math.min(1, f * 6);                        // the last bit narrows too, so nothing is left hanging
      o.scale.set(w, Math.max(0.001, f), w); o.visible = f > 0.01; if (I.pool) I.pool.visible = o.visible && beat < AURORA + SWB;
    }
    this.caveDrips(beat, dt, cam);
    for (const W of this.iceWalls || []) {
      const o = W.m, ix = o.position.x, iz = o.position.z;
      const block = Math.hypot(ix - cam.x, iz - cam.z) < 50 && across(ix, iz, () => W.R + 0.6, -1, W.H);
      W.op += ((block ? 0.16 : 1) - W.op) * Math.min(1, dt * 8);
      for (const m of W.mats) { m.opacity = W.op; m.depthWrite = W.op > 0.6; }
    }
  }
  sweepSet(name, c) {
    const S = this.sweeps || (this.sweeps = {});
    return S[name] = { c, pNew: new THREE.Plane(new THREE.Vector3(-0.633, 0, -0.774), -1e9), pOld: new THREE.Plane(new THREE.Vector3(0.633, 0, 0.774), 1e9), s0: null };
  }
  // these things belong to the place that comes in (which 'new') or the one that goes (which 'old') at this change
  clipTo(name, objs, which) {
    const sw = this.sweeps && this.sweeps[name]; if (!sw) return;
    for (const o of objs) if (o) { (o.userData.clip || (o.userData.clip = [])).push(which === 'new' ? sw.pNew : sw.pOld); (this.clipObjs || (this.clipObjs = new Set())).add(o); }
  }
  // once everything is built: each clipped thing's materials get its planes (a material that other things share is
  // copied first, keeping its shader changes; shader materials of our own are left alone)
  applyClips() {
    if (!this.clipObjs) return;
    const ids = new Map(), key = (pl) => pl.map(p => { if (!ids.has(p)) ids.set(p, ids.size); return ids.get(p); }).sort().join(',');
    const owner = new Map();
    for (const o of this.clipObjs) o.traverse(m => { if (m.material) owner.set(m, o.userData.clip); });
    const users = new Map();
    this.scene.traverse(m => { if (!m.material) return; const k = key(owner.get(m) || []);
      for (const mt of [].concat(m.material)) { if (!users.has(mt)) users.set(mt, new Set()); users.get(mt).add(k); } });
    const copies = new Map();
    for (const [m, pl] of owner) {
      const k = key(pl), one = (mt) => {
        if (mt.isShaderMaterial) { if (mt.clipping && users.get(mt).size === 1) mt.clippingPlanes = pl; return mt; }   // (2026-12-21: a shader material that asks for clipping gets the planes too: the water of bars 100-114 used to pop in whole and fight the next water for a beat)
        if (users.get(mt).size === 1) { mt.clippingPlanes = pl; mt.clipShadows = true; return mt; }
        const ck = mt.uuid + '|' + k; let c = copies.get(ck);
        if (!c) { c = mt.clone(); c.onBeforeCompile = mt.onBeforeCompile; c.customProgramCacheKey = mt.customProgramCacheKey; c.clippingPlanes = pl; c.clipShadows = true; copies.set(ck, c); }
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
    }
  }
  sweepUpdate(beat, head) {
    // the front itself shows as a soft curtain of light standing on it (so the change reads as one thing passing over
    // the world, not a seam): brightest at the foot, fading up and toward the ends (softer since round 8: a band of
    // cells lighting up just behind the front carries it too, look.js)
    if (!this.seam) {
      const tex = canvasTex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xfff6ec, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      this.seam = new THREE.Mesh(new THREE.PlaneGeometry(160, 4.5).translate(0, 2.25, 0), m);   // (2026-12-21, Jerry: flashes nobody planned. The curtain stood 26 m tall; as the front went by the camera the whole picture was seen through it and washed pale for a frame or two at every change. Now a low band of light on the ground) this.seam.rotation.y = Math.atan2(0.633, 0.774); this.seam.visible = false; this.seam.renderOrder = 6; this.root.add(this.seam);
    }
    let seamOn = false; this.front = null;
    for (const k in this.sweeps || {}) {
      const sw = this.sweeps[k], A0 = swa(sw.c), B0 = swb(sw.c), t = (beat - (sw.c - A0)) / (A0 + B0);
      if (t > 0 && t < 1) {          // look.js lights a ragged band of cells just behind the front
        if (sw.s0 === null) { const p = this.posAt(sw.c); sw.s0 = 0.633 * p.x + 0.774 * p.z; }
        this.front = { dx: 0.633, dz: 0.774, s0: sw.s0 - 45, run: 135, k: t, secs: (A0 + B0) * SPB, col: FRONTC[k] };
      }
      let f;
      if (t <= 0) f = -1e9; else if (t >= 1) f = 1e9;
      else {
        if (sw.s0 === null) { const p = this.posAt(sw.c); sw.s0 = 0.633 * p.x + 0.774 * p.z; }
        f = sw.s0 + lerp(-45, 90, smooth(t));
        if (head) { const d = f - (0.633 * head.x + 0.774 * head.z); this.seam.position.set(head.x + 0.633 * d, (head.y || 0) - 0.05, head.z + 0.774 * d);
          this.seam.material.opacity = 0.22 * Math.sin(Math.PI * t); this.seam.material.color.copy(this._swCol || (this._swCol = new THREE.Color(0xfff6ec))); seamOn = true; }
      }
      sw.pNew.constant = f; sw.pOld.constant = -f;
    }
    this.seam.visible = seamOn;
  }
  update(beat, dt, head, cam) {
    this.sweepUpdate(beat, head);
    if (this.occ) this.crownCheck(head, cam);
    if (cam) { this.sightLines(beat, cam); this.ghostStones(dt); }
    for (const p of this.pools || []) p.pool.visible = p.g.visible || (beat >= p.poolA && beat < p.dropB + 0.1);   // a lamp's pool of light: there while it hangs
    this.clearIceView(beat, dt, cam);
    this.t += dt;
    FRONT.value = beat - this.P[0].beat + LEAD;
    DRAWN.value = beat < 63.5 ? 0.04 : beat > 73.5 ? 1.2 : 0.04 + 1.16 * Math.pow((beat - 63.5) / 10, 2.2);   // (the drawing fills in over bars 16.4-19)
    this.sketchFill(beat);             // the next place builds itself ahead of the line (waveMat)
    SNOWCOVER.value = swk(beat, CAVE) * (1 - swk(beat, AURORA));   // the cave is snowed on; the canyon before it is not (Jerry 2026-12-19: only a few trees carry snow)
    this.soilUpdate(beat, dt);
    this.codeTreeUpdate(beat, dt);
    this.liftUpdate(beat); this.liftBurstUpdate(dt);
    GROWB.value = beat; WATER.t.value = this.t;
    if (this.waves) for (const w of this.waves) w.update(beat);
    while (this.ev < this.events.length && this.events[this.ev].beat <= beat) this.events[this.ev++].fn(false);
    const L = this.palette(beat);
    lookUpdate(beat, this.t, L.bg, this.front, L.sunC);
    if ((this.lookN = (this.lookN || 0) + 1) % 45 === 0) lookScene(this.root);
    this._cam = cam;
    this.auroraUpdate(beat, cam, L.bg);
    this.sproutUpdate();
    this.sun.color.copy(L.sunC); this.sun.intensity = L.sunI;
    this.hemi.color.copy(L.hs); this.hemi.groundColor.copy(L.hg); this.hemi.intensity = L.hi;
    const hy = head.y || 0;
    this.sun.position.set(head.x + L.sunX, 34 + hy, head.z + L.sunZ); this.sun.target.position.set(head.x, hy, head.z);   // the sun moves with the light (and up onto the high ground)
    this.pool.intensity = L.pool; this.pool.position.set(head.x + 2, 5.5, head.z + 2);
    this.floorMat.color.copy(L.floor); if (this.domeFloorMat) this.domeFloorMat.color.copy(L.df);
    for (const c of this.clouds) { c.material.color.copy(L.cloudC); c.material.opacity = L.cloudO; c.position.x += dt * 0.6; }
    { const S = this.daySea, U = S.material.uniforms; S.visible = beat > DOME - 3 && beat < CANYON - 0.6;
      if (S.visible) { S.position.x = head.x; S.position.z = head.z; U.uT.value = this.t; U.uFar.value.copy(L.bg); U.uW.value = Math.max(1 - clamp((beat - (DOME - 2.5)) / 2.5, 0, 1), smooth(clamp((beat - 57) / 4.5, 0, 1))); } }
    this.stars.material.opacity = L.stars;
    if (this.windowLight) this.windowLight.opacity = L.win;
    for (const u of this.updaters) u.update(this.t, dt);
    // a gem is not shown from far off (a cut-away shot would catch one hanging in the sky)
    for (const gm of this.gems) if (!gm.taken) { gm.g.visible = gm.beat - beat < 14; gm.c.rotation.y += dt * 1.6; gm.c.position.y = 1.35 + Math.sin(this.t * 2.2) * 0.15; }
    for (const cr of this.crowns) if (!cr.taken) { cr.c.rotation.y += dt * 1.1; cr.c.position.y = 1.5 + Math.sin(this.t * 1.8) * 0.18; }
    if (this.pillarG) {     // the light pillar: in the white haze of bar 15, far out in the canyon's sky, gone in the snow and the cave,
                            // a thin slanting beam in the aurora (the film, bar 30), gone with the white of bar 32
                            // and a thin straight one up ahead in the black-and-white wood (the film, bar 59.4)
      const i = beat < 68 ? 0 : beat < CAVE + SWB ? 1 : beat < BW ? 2 : beat < DRAW - SWA ? 3 : 4, G = this.pillarG;
      const on = beat >= SOIL + 9.5 && (i < 2 || (i === 2 && false) || (i === 3 && beat < DUSK + SWB && !!this.bwPillar));   // (round 15, Jerry 2026-12-20 16:09: pillars the film does not have go: the one down the tablet's street was ours. Kept: the white haze of bar 15, the canyon's beside the big tree, the black-and-white road's (all in the film: the launch light, seen from inside the dream), and the launch itself)
      G.visible = on;
      if (on) {
        G.position.copy(i === 3 ? this.bwPillar : i === 4 ? this.streetPillar : this.pillarAt[i]);
        if (i === 2) { G.quaternion.identity(); G.scale.set(1.1, 1.2, 1.1); } else if (i >= 3) { G.quaternion.identity(); G.scale.set(0.3, 1, 0.3); } else { G.quaternion.identity(); G.scale.set(1, 1, 1); }
        const k = clamp((beat - 55.4) / 1.6, 0, 1) * (i === 0 ? 1 - clamp((beat - 63.0) / 1.0, 0, 1) : i === 1 ? 1 - swk(beat, CAVE) : i === 2 ? swk(beat, AURORA) : i === 3 ? 1 - swk(beat, DUSK) : i === 4 ? smooth(clamp((beat - (PIXEL + 0.5)) / 2, 0, 1)) : 1);
        this.pillarMats[0].opacity = 0.35 * k; this.pillarMats[1].opacity = 0.75 * k; this.pillarBase.material.opacity = 0.85 * k * (i >= 2 ? 0.4 : 1);
      }
    }
    ROCKU.k.value = beat < COLOUR - 0.03 && beat > SOIL ? 0 : 1;      // (plain faces while the canyon is a line drawing)
    if (this.farLand) { const F = this.farLand, on = beat > COLOUR - 0.05 && beat < CAVE + SWB; F.visible = on; this.farMesas.visible = on;
      if (on) { F.position.x = head.x; F.position.z = head.z; const U = F.material.uniforms; U.uT.value = this.t; U.uFar.value.copy(L.bg); U.uN.value = L.fogN; U.uF.value = L.fogF; U.uSun.value.copy(L.sunC).lerp(L.hs, 0.25).multiplyScalar(1.05); } }
    if (this.canSky) {                                // the canyon's sky follows the camera; at the horizon it is the fog
      const on = beat > CANYON - 1 && beat < CAVE; this.canSky.visible = on;   // (its horizon is the fog's colour, which is already going over)
      if (on && cam) { this.canSky.position.copy(cam); this.canSky.material.uniforms.uH.value.copy(L.bg); }
    }
    this.meadowUpdate(beat, dt, head); nightSkyUpdate(beat, cam);
    this.bambooUpdate(beat, dt, head, L, cam);
    this.cliffUpdate(beat, dt, cam, L);
    this.realityUpdate(beat, dt, head);
    if (this.bear && this.bear.head) {    // the bear's head follows the line
      const b = this.bear, wx = head.x - b.g.position.x, wz = head.z - b.g.position.z, d = Math.hypot(wx, wz);
      let rel = Math.atan2(wx, wz) - b.g.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));   // relative to the way the bear faces
      const want = d < 26 ? clamp(rel, -1.0, 1.0) : 0;
      b.head.rotation.y += (want - b.head.rotation.y) * Math.min(1, dt * 4);
    }
    this.pileUpdate(beat);
    if (this.domeFrame && beat > DOME - 8 && beat < this.domeExit + 10) {   // bar 6: the glass and its frame show as the walls fly off
      // (Jerry 2026-12-19: the hand-over from her room to the glass was ugly: a storm of tiles across the picture.) Now
      // the walls peel away outward, and the glass room grows up out of the floor where they stood, from its foot to
      // its crown, the rising edge lit; it is whole a beat and a half after the walls go
      const k = clamp((beat - (DOME - 1.6)) / 1.0, 0, 1), kk = k * k * (3 - 2 * k), rise = clamp((beat - (DOME - 1.6)) / 3.2, 0, 1);
      const Hm = Math.max(...this.domes.map(d => d.H)) + 2.5, h = rise >= 1 ? 1e4 : Hm * ease.inOut(rise);
      for (const o of this.domeFrame) o.visible = kk > 0.002;
      this.domeGlass.uniforms.uOp.value = kk; this.domeGlass.uniforms.uT.value = this.t; this.domeGlass.uniforms.uRise.value = h;
      this.domeRisePlane.constant = h;
      for (const m of this.domeFrameMats) m.opacity = kk;
      // (Jerry 2026-12-20: one whole dome, and the line breaks out through it.) The moment the head meets the glass a
      // hole opens round it, cracks run out through the pane and flash, the shards and the bits of the white rim fly
      // out ahead along the way and fall, and lie glinting on the ground; the dome stays standing behind, broken
      this.domeBreak(beat);
      if (beat > this.domeExit + 6) for (const o of [...this.domeFrame, ...(this.domePend || []).map(p => p.g)]) o.visible = false;
    }
    if (this.dust && this.dust.visible) {
      const p = this.dust.geometry.attributes.position, a = p.array;
      for (let i = 0; i < a.length; i += 3) {
        a[i + 1] += dt * 0.25; a[i] += Math.sin(this.t * 0.5 + i) * dt * 0.1;
        let dx = a[i] - head.x, dz = a[i + 2] - head.z;
        if (dx > 15) a[i] -= 30; if (dx < -15) a[i] += 30; if (dz > 15) a[i + 2] -= 30; if (dz < -15) a[i + 2] += 30;
        if (a[i + 1] > 9.5) a[i + 1] = 0.5;
      }
      p.needsUpdate = true;
    }
    this.snowUpdate(beat, dt, head);
    this.pixels(beat, dt, head);
    this.lastBeat = beat;
    return L;
  }
  domeBreak(beat) {
    const H = this.domeHit, S = this.domeShards, u = this.domeGlass.uniforms, t = (beat - H.b) * 0.6;   // seconds since the hit
    const on = t > 0;
    u.uHole.value = on ? 2.4 + 3.2 * (1 - Math.exp(-t * 9)) : 0;
    u.uCrack.value = on ? 4 + 6 * (1 - Math.exp(-t * 6)) : 0;
    u.uFlash.value = on ? Math.exp(-t * 3) : 0;
    for (const im of [...this.domeRimX, this.domeBarsX]) im.visible = !on && im.count > 0 && this.domeFrame[0].visible;
    const fl = this.domeFlash; fl.visible = on && t < 1.2;
    if (fl.visible) { const k = t / 1.2; fl.material.opacity = (1 - k) * (1 - k) * 0.9; fl.scale.setScalar(4 + 10 * Math.sqrt(k)); }
    MOS.t.value = on ? t : -1;
    u.uCrack.value = on ? Math.min(u.uCrack.value, 2.5) : 0;            // (round 16: no long cracks: the glass goes to mosaic instead)
    const DM = this.domeMosaic;
    if (DM) { DM.im.visible = on && t < 12;
      if (DM.im.visible) { const M2 = this.dbM2 || (this.dbM2 = new THREE.Matrix4()), Q2 = new THREE.Quaternion(), E2 = new THREE.Euler(), P2 = new THREE.Vector3(), S2 = new THREE.Vector3(); let n = 0;
        DM.T.forEach((p, i) => { const tt = t - p.tv, k = tt / p.life, a = tt < 0 || tt > p.life ? 0 : Math.min(1, tt * 10) * (1 - k * k);
          P2.set(p.x + p.vx * tt, p.y + p.vy * tt + 0.6 * tt * tt, p.z + p.vz * tt); E2.set(p.w * tt * 0.6, p.ry + p.w * tt, p.w * tt * 0.4); Q2.setFromEuler(E2);
          M2.compose(P2, Q2, S2.setScalar(Math.max(0.0001, p.s * a))); DM.im.setMatrixAt(i, M2); });
        DM.im.count = DM.T.length; DM.im.instanceMatrix.needsUpdate = true; } }
    const hang = this.domeHang || (this.domeHang = [...(this.domePend || []).map(p => p.g), ...this.props.filter(p => p.kind === 'pendant' && this.inDome(p.g.position.x, p.g.position.z)).map(p => p.g)]);
    if (on) for (const g of hang) { const w = g.getWorldPosition(this._pv || (this._pv = new THREE.Vector3()));
      if (t > Math.hypot(w.x - H.x, 6 - H.y, w.z - H.z) / MOS.speed) g.visible = false; }   // the lamps hung from the frame go with it
    S.im.visible = S.chip.visible = false;                                // (round 16: the falling shards are gone; the mosaic takes the glass away)
    if (!S.im.visible) return;
    const M = this.dbM || (this.dbM = new THREE.Matrix4()), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), G = 22;
    let ns = 0, nc = 0;
    for (const s of S.sh) {
      const tt = t - s.d;
      if (tt <= 0) { Sc.set(0, 0, 0); M.compose(s.p0, Q.identity(), Sc); if (s.chip) S.chip.setMatrixAt(nc++, M); else S.im.setMatrixAt(ns++, M); continue; }
      // a fall under gravity to the floor (closed form, so any beat can be shown): it lands, and lies there
      const disc = s.v.y * s.v.y + 2 * G * (s.p0.y - s.fy), tl = (s.v.y + Math.sqrt(Math.max(0, disc))) / G, tc = Math.min(tt, tl);
      P.set(s.p0.x + s.v.x * tc, s.p0.y + s.v.y * tc - 0.5 * G * tc * tc, s.p0.z + s.v.z * tc);
      if (tt < tl) { E.set(s.e0.x + s.w.x * tt, s.e0.y + s.w.y * tt, s.e0.z + s.w.z * tt); Q.setFromEuler(E); }
      else { E.set(-Math.PI / 2 + (s.l - 0.5) * 0.3, s.e0.y, 0); Q.setFromEuler(E); }       // flat on the ground
      const fade = clamp((H.b + 9 - beat) / 2.5, 0, 1);
      if (s.chip) { Sc.set(s.s * 1.6 * fade, s.s * 0.9 * fade, s.s * fade); S.chip.setMatrixAt(nc++, M.compose(P, Q, Sc)); }
      else { Sc.setScalar(s.s * fade); S.im.setMatrixAt(ns++, M.compose(P, Q, Sc)); }
    }
    S.im.instanceMatrix.needsUpdate = S.chip.instanceMatrix.needsUpdate = true;
    S.im.material.emissiveIntensity = 0.35 + 0.25 * Math.sin(this.t * 3);
  }
  // bars 11-12 (the film, bar 11.3-12.2): over the last glass room, small dark flecks drift up through the air, the
  // first sign that the world is about to be rebuilt
  pixels(beat, dt, head) {
    const im = this.pix, on = clamp((beat - 41.5) / 1.5, 0, 1) * (1 - clamp((beat - (SOIL + 0.5)) / 1.5, 0, 1));
    if (on <= 0) { im.count = 0; return; }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    const fx = 0.73, fz = 0.68;                                   // roughly the way the camera looks
    let n = 0;
    for (const p of this.pixSeeds) {
      p.t += dt;
      if (!p.x || p.t > p.life) {
        if (Math.random() > on) continue;
        const along = 2 + Math.random() * 34, across = (Math.random() - 0.5) * 34;
        p.x = head.x + fx * along - fz * across; p.z = head.z + fz * along + fx * across; p.y0 = Math.random() * 4;
        p.t = 0; p.life = 2.5 + Math.random() * 3; p.s = 0.07 + Math.random() * 0.13; p.sp = 0.5 + Math.random() * 1.1; p.rot = Math.random() * 3;
        p.dx = (Math.random() - 0.3) * 0.6; p.dz = (Math.random() - 0.3) * 0.6;
      }
      const k = p.t / p.life, a = Math.sin(Math.PI * Math.min(1, k));
      v.set(p.x + p.dx * p.t, p.y0 + p.t * p.sp, p.z + p.dz * p.t);
      e.set(p.rot + p.t * 1.6, p.rot * 0.7 + p.t * 1.1, 0); q.setFromEuler(e); s.set(p.s, p.s, p.s * 0.3).multiplyScalar(Math.max(0.05, a));
      M.compose(v, q, s); im.setMatrixAt(n++, M);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  }
  // is a block of half size h at (x, z) touching anything solid?
  // ------------------------------------------------------------ bars 49-52: the bamboo shallows
  // The film (bars 49-51): a cluster of pale green crystals with her tiny on the top of one, tall bamboo all round and
  // light high above; her feet in clear shallow water, rings of light where she steps; the pool from above, dark
  // water, spots of sun, white flowers along the bank. Here: the line wades through a still pool among clumps of tall
  // bamboo (the frame cuts them off), banks of moss starred with white flowers close beside the way, small crystals
  // at the corners; every tap sends rings of light over the water; in the long rest of bars 51-52 crystals come up out
  // of the water under the line and carry it (path.js LIFTS), and the camera looks up from the water (main.js).
  // Nothing tall stands where it would hide the way ahead from the everyday camera or from that one.
  // while the big tree moves, the everyday camera leans its aim toward it (main.js updateCam and camGuess both)
  camFocus(b) {
    const S = this.codeStations; if (!S || b < TMOVE.U0 - 0.8 || b > TMOVE.D1 + 1.6) return null;
    const a = S[0].t.home || (S[0].t.home = S[0].t.g.position.clone()), c = S[1].t.g.position;
    const k = ease.inOut(clamp((b - TMOVE.U1) / (TMOVE.G1 - TMOVE.U1), 0, 1));
    const w = 0.25 * smooth(clamp((b - (TMOVE.U0 - 0.8)) / 1.4, 0, 1)) * (1 - smooth(clamp((b - (TMOVE.D1 - 0.1)) / 1.7, 0, 1)));
    return { x: lerp(a.x, c.x, k), z: lerp(a.z, c.z, k), w };
  }
  // a pine of the aurora's snow field at (x, z): does it leave the line in sight from the everyday camera (low there:
  // camview 117.6, 121.4), and stay out of the way the camera takes down to the snow and back up (main.js skyPose)?
  auroraClear(x, z, rad, H, bn) {
    if (!this.clearView(x, z, rad, H, bn, 0, [], 3)) return false;
    const segD = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
    for (let b = 121.2; b <= MEADOW + 1.2; b += 0.3) for (const portrait of [false, true]) {
      const h = this.posAt(Math.min(b, MEADOW - 0.01)), q = posAt(this.P, Math.min(b, MEADOW - 0.01)), d = q.dir === 'A' ? [1, 0] : [0, 1], back = portrait ? 9 : 7.5;
      const lx = h.x - d[0] * back - d[1] * 1.3, lz = h.z - d[1] * back + d[0] * 1.3, C = this.camGuess(b, portrait);
      if (segD(lx, lz, C.x, C.z) < rad + 2.6) return false;             // the camera's way between the two views
      if (segD(lx, lz, h.x + d[0] * 6, h.z + d[1] * 6) < rad + 1.4) return false;   // the low view of the line itself
    }
    return true;
  }
  camGuess(b, portrait) {         // where main.js's everyday camera is when the line is at beat b (roughly)
    let mx = 0, mz = 0, n = 0;
    for (let t = -0.9; t <= 0.9001; t += 0.3) { const p = this.posAt(b + t); mx += p.x; mz += p.z; n++; }
    mx /= n; mz /= n;
    if (portrait) { let ax = 0, az = 0, k = 0; for (let t = 0; t <= 3.0001; t += 0.3) { const p = this.posAt(b + t); ax += p.x; az += p.z; k++; } mx = lerp(mx, ax / k, 0.45); mz = lerp(mz, az / k, 0.45); }
    const F = this.camFocus(b); if (F) { mx = lerp(mx, F.x, F.w); mz = lerp(mz, F.z, F.w); }
    const V = viewAt(b, portrait), lead = portrait ? 3 : 3.5, D = (portrait ? 26 : 19.5) * V.far, pitch = ((portrait ? 46 : 40) + V.tilt) * Math.PI / 180, yaw = Math.PI / 4 + 0.1 + Math.sin(b * 0.06) * 0.05 + V.turn;
    const tx = mx + Math.SQRT1_2 * lead, tz = mz + Math.SQRT1_2 * lead;
    return { x: tx - Math.cos(pitch) * D * Math.cos(yaw), y: Math.sin(pitch) * D + yAt(this.P, b), z: tz - Math.cos(pitch) * D * Math.sin(yaw) };   // (it rises with the line)
  }
  // would something upright at (x, z) (radius rad between heights y0 and y1) stand in a sight line from camera C to the
  // way at beat b?
  blocksSight(C, b, x, z, rad, y0, y1) {
    const p = this.posAt(b), Qy = yAt(this.P, b) + 0.45, dx = p.x - C.x, dz = p.z - C.z, L2 = dx * dx + dz * dz || 1e-6;
    const k = clamp(((x - C.x) * dx + (z - C.z) * dz) / L2, 0, 1), hx = C.x + dx * k - x, hz = C.z + dz * k - z;
    if (hx * hx + hz * hz > rad * rad) return false;
    const y = C.y + (Qy - C.y) * k; return y > y0 && y < y1;
  }
  clearView(x, z, rad, H, bn, canopy = 0, shots = [], after = 1.5) {
    const g = this.grid && this.grid.zone ? this.groundAt(x, z) : 0;          // (it stands on the ground there: up on the high ground, or the ice)
    for (let b = bn - 6; b <= bn + after; b += 0.5) for (const portrait of [false, true]) {
      const C = this.camGuess(b, portrait);
      if (canopy && Math.hypot(C.x - x, C.z - z) < canopy + 3.5 && C.y < g + H + canopy + 4) return false;   // (round 16: the camera itself up in a crown)
      for (let t = 0; t <= 3.5; t += 0.5) {
        if (this.blocksSight(C, b + t, x, z, rad + 0.45, g - 2, g + H)) return false;
        if (canopy && this.blocksSight(C, b + t, x, z, canopy, g + H * 0.42, g + H + 1.5)) return false;
      }
    }
    for (const S of shots) for (let b = S.a; b <= S.b; b += 0.35) if (this.blocksSight(S.C, b, x, z, rad + 0.7, g - 2, g + H) || (canopy && this.blocksSight(S.C, b, x, z, canopy, g + H * 0.42, g + H + 1.5))) return false;
    return true;
  }
  ripple(x, z, s = 1, delay = 0) { const v = WATER.rip.value[(this.ripN = ((this.ripN || 0) + 1) % 12)]; v.set(x, z, this.t + delay, s); }
  bambooSet() {
    if (BAMBOO > this.endBeat - 2) return;
    const P = this.P, r = rng(4949), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, objs = this.bambooObjs = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    const keep = (o) => { o.visible = false; this.root.add(o); objs.push(o); return o; };
    const end = Math.min(CLIFF, this.endBeat - 1);
    // the water: one wide plane from a little before bar 49 to the ice (it comes in over the grass and fades out at both ends)
    {
      const S = Math.SQRT1_2, a = this.posAt(BAMBOO - 1.2), b = this.posAt(Math.min(end + 0.35, this.endBeat - 0.5));
      const u0 = (a.x + a.z) * S - 6, u1 = (b.x + b.z) * S + 3, vc = ((a.z - a.x) + (b.z - b.x)) * S / 2, V = 240;
      const pt = (u, w) => [(u - w) * S, 0.05, (u + w) * S], Q = [pt(u0, vc - V), pt(u0, vc + V), pt(u1, vc + V), pt(u1, vc - V)], pos = [];
      const up = (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]) - (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) > 0;
      for (const i of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pos.push(...Q[i]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const w = keep(new THREE.Mesh(g, waterMat())); w.receiveShadow = true; w.frustumCulled = false; w.renderOrder = 1;
      WATER.u.value.set(u0, u0 + 16, u1 - 8, u1);
    }
    // the crystal shot's camera (main.js crystalPose): nothing between it and the line on the crystals
    const cc = this.posAt(206.4), shots = [{ a: LIFTS[1].a - 0.2, b: 208.5, C: { x: cc.x - 9.5, y: 0.5, z: cc.z - 7.5 } }, { a: LIFTS[1].a - 0.2, b: 208.5, C: { x: cc.x - 8.5, y: 0.55, z: cc.z - 9 } }];
    // bamboo: clumps of two to seven culms, near and far on both sides; tall (the frame cuts them off), leaning a little
    const culms = [], sprays = [];
    let acc = 0;
    for (const m of this.midline()) {
      if (m.beat < BAMBOO - 1.5 || m.beat > end - 0.4) continue;
      if ((acc += 1) < 1.5) continue; acc = r() * 0.5;      // (round 11, Jerry 2026-12-20: more bamboo, every clump its own)
      for (const sd of [1, -1]) {
        if (r() < 0.12) continue;
        const lat = 2.6 + Math.pow(r(), 1.3) * 20, along = (r() - 0.5) * 3;
        const cx = m.x + PX * sd * lat + PZ * along, cz = m.z + PZ * sd * lat - PX * along;
        const n = 2 + Math.floor(r() * 8), rad = 0.35 + n * 0.17, age = r();      // (a clump: old thick tall culms, or young thin short ones)
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28, d = i ? rad * Math.sqrt(r()) : 0, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          const rc = (0.055 + age * 0.13) * (0.75 + r() * 0.5), H = (5 + age * 15) * (0.7 + r() * 0.6), bn = beatNear(P, x, z);
          if (bn < BAMBOO - 0.2 || bn > end - 0.3) continue;
          if (!this.fits(x - rc, x + rc, z - rc, z + rc, { gap: 1.25, b0: bn - 8, b1: bn + 8, floor: false })) continue;
          if (!this.clearView(x, z, rc, H, bn, 1.9, [])) continue;
          this.boxes.push({ x0: x - rc, x1: x + rc, z0: z - rc, z1: z + rc });
          const lean = r() < 0.3 ? 0.08 + r() * 0.16 : r() * 0.05, la = r() * 6.28, gb = bn - 3.8 - r() * 0.4, tx = Math.cos(la) * lean, tz = Math.sin(la) * lean;
          const CM = new THREE.Matrix4().compose(v.set(x, 0, z), q.setFromEuler(e.set(tx, r() * 6, tz)), sv.set(rc, H, rc));
          culms.push({ M: CM, col: BAMBOOC[Math.floor(r() * BAMBOOC.length)], gb });
          const ns = 6 + Math.floor(r() * 5), camPts = [];
          for (let b = bn - 6; b <= bn + 1.5; b += 0.75) camPts.push(this.camGuess(b, false), this.camGuess(b, true));
          for (let j = 0; j < ns; j++) {
            const hy = 0.4 + 0.6 * (j + r() * 0.6) / ns, p = new THREE.Vector3(0, hy, 0).applyMatrix4(CM), s = 1.0 + r() * 0.75;
            if (camPts.some(C => Math.hypot(C.x - p.x, C.y - p.y, C.z - p.z) < 11)) continue;     // no leaves right in front of the lens
            sprays.push({ M: new THREE.Matrix4().compose(p, q.setFromEuler(e.set((r() - 0.5) * 0.3, j * 2.4 + r(), -0.15 + r() * 0.4)), sv.setScalar(s)), col: LEAFC[Math.floor(r() * LEAFC.length)], gb: gb + 0.35 + hy * 0.35 });
          }
        }
      }
    }
    const ct = bambooTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    const bw = (m) => setWind(m, 0.32, 2, 22);     // (culm and leaves by height above the water, so they stay together)
    keep(growMesh(culmGeo(), bw(growMat(new THREE.MeshStandardMaterial({ map: ct, roughness: 0.55 }), 'y', 0.9)), culms));
    for (let k = 0; k < 3; k++) {
      const part = sprays.filter((_, i) => i % 3 === k);
      keep(growMesh(sprayGeo(k), bw(growMat(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }), 'all', 0.6)), part));
    }
    this.nCulms = culms.length;
    // (round 15, Jerry 2026-12-20 16:09: the banks of moss starred with tiny white flowers read as lotus leaves with
    // flowers the size of rice grains opening inside them.) Now real ones: flat lily pads lying on the water in heaps of
    // one to four, each with its notch, and lotus flowers standing up out of the water beside them on their own stems,
    // as big as a hand spread, white going pink at the tips, a gold heart; now and then a closed bud
    const pads = [], lotusO = [], lotusI = [], hearts = [], stems = [], buds = [];
    const PADC = [0x4d7a3a, 0x5c8a44, 0x6a984c, 0x44703a];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1]; if (b.beat < BAMBOO - 0.5 || a.beat > end - 0.3) continue;
      const L = (b.beat - a.beat) * MPB, ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      for (const side of [1, -1]) {
        let s = -0.4 + r() * 1.2;
        while (s < L + 0.4) {
          const n = 1 + Math.floor(r() * 3.5), span = 0.8 + r() * 2.2;
          let lotusDone = r() < 0.15;
          for (let i = 0; i < n; i++) {
            const along = s + (r() - 0.5) * span, beat = a.beat + along / MPB; if (beat < BAMBOO - 0.5 || beat > end - 0.3) continue;
            if (beat > LIFTS[1].a - 0.6 && beat < (LIFTS[1].d ?? CLIFF) + 0.2) continue;              // (the crystals are there)
            const R = 0.45 + r() * 0.55, near = HALF + GAP + 0.05 + (i === 0 ? r() * 0.4 : r() * r() * 2.6);
            const lat = side * (near + R), x = a.x + ux * along + uz * lat, z = a.z + uz * along + ux * lat;
            if (!this.fits(x - R, x + R, z - R, z + R, { b0: beat - 4, b1: beat + 4 })) continue;
            this.boxes.push({ x0: x - R * 0.8, x1: x + R * 0.8, z0: z - R * 0.8, z1: z + R * 0.8 });
            const gb = beat - 3.5 - r() * 0.3;
            pads.push({ M: new THREE.Matrix4().compose(v.set(x, 0.07, z), q.setFromEuler(e.set((r() - 0.5) * 0.06, r() * 6.28, (r() - 0.5) * 0.06)), sv.set(R, 1, R)), col: PADC[Math.floor(r() * PADC.length)], gb });
            if (!lotusDone && i === n - 1 || (!lotusDone && r() < 0.4)) {        // a flower beside the pad, out from the way
              lotusDone = true;
              const o = R + 0.15 + r() * 0.3, lx = x + uz * side * o + ux * (r() - 0.5) * 0.6, lz = z + ux * side * o + uz * (r() - 0.5) * 0.6;
              const sc = 1.3 + r() * 0.5, hy = 0.24 + r() * 0.2, rot = r() * 6.28;
              // (round 16 pass 2, Jerry 2026-12-21: richer colours, and let them bloom.) Each flower its own colour;
              // half stand as buds, and a tap opens the buds near it into flowers (bloomLotus)
              const LC = LOTUSC[Math.floor(r() * LOTUSC.length)], bud = r() < 0.5, G = bud ? 1e9 : gb + 0.3;
              if (bud) { buds.push({ M: new THREE.Matrix4().compose(v.set(lx, hy, lz), q.setFromEuler(e.set(0, rot, 0)), sv.set(0.16 * sc, 0.3 * sc, 0.16 * sc)), gb: gb + 0.3, col: LC[1], x: lx, z: lz, flower: lotusO.length }); }
              lotusO.push({ M: new THREE.Matrix4().compose(v.set(lx, hy, lz), q.setFromEuler(e.set(0, rot, 0)), sv.setScalar(sc)), gb: G, col: LC[0] });
              lotusI.push({ M: new THREE.Matrix4().compose(v.set(lx, hy + 0.02, lz), q.setFromEuler(e.set(0, rot + 0.4, 0)), sv.setScalar(sc * 0.95)), gb: G + 0.08, col: LC[1] });
              hearts.push({ M: new THREE.Matrix4().compose(v.set(lx, hy + 0.06 * sc, lz), q.identity(), sv.set(0.075 * sc, 0.05 * sc, 0.075 * sc)), gb: G + 0.12 });
              stems.push({ M: new THREE.Matrix4().compose(v.set(lx, 0, lz), q.identity(), sv.set(1.8, hy, 1.8)), gb });
            }
          }
          s += span + 0.4 + r() * r() * 3.5;
        }
      }
    }
    const padGeo = geo('lilypad', () => { const g = new THREE.CircleGeometry(1, 28, 0.22, Math.PI * 2 - 0.44).rotateX(-Math.PI / 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, 0.04 * d * d * d); } g.computeVertexNormals(); return g; });
    keep(growMesh(padGeo, growMat(new THREE.MeshStandardMaterial({ map: lilyPadTex(), color: 0xffffff, roughness: 0.38, side: THREE.DoubleSide }), 'all', 0.5), pads));
    const lotusMat = (ec) => growMat(new THREE.MeshStandardMaterial({ map: lotusPetalTex(), color: 0xffffff, emissive: ec, emissiveIntensity: 0.18, roughness: 0.55, side: THREE.DoubleSide }), 'all', 0.9);
    const LO = keep(growMesh(petalsGeoUV(10, 0.44, 0.17, 0.7, 6), lotusMat(0x402030), lotusO)), LI = keep(growMesh(petalsGeoUV(8, 0.31, 0.14, 1.6, 6), lotusMat(0x502030), lotusI));
    const LH = keep(growMesh(fmidGeo(), growMat(new THREE.MeshStandardMaterial({ color: 0xf2c84a, emissive: 0xc08a20, emissiveIntensity: 0.3, roughness: 0.7 }), 'all', 0.5), hearts));
    keep(growMesh(stemGeo(), growMat(new THREE.MeshStandardMaterial({ color: 0x5c8a44, roughness: 0.8 }), 'y', 0.5), stems));
    const LB = keep(growMesh(geo('lotusbud', () => { const g = new THREE.SphereGeometry(1, 14, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y + (y > 0 ? y * y * 0.6 : 0)); } g.translate(0, 0.6, 0); g.computeVertexNormals(); return g; }),
      growMat(new THREE.MeshStandardMaterial({ map: lotusPetalTex(), color: 0xffffff, emissive: 0x402030, emissiveIntensity: 0.15, roughness: 0.55 }), 'all', 0.5), buds));
    this.lotus = { buds, LO, LI, LH, LB, Z: new THREE.Matrix4().makeScale(0, 0, 0) };
    // the crystals that carry the line in the rest (path.js LIFTS[1]): the tallest right under it, their points just
    // touching its underside; others leaning out round them, lower. All come up out of the water two beats ahead.
    const L2 = LIFTS[1], cry = [], ax = new THREE.Vector3(), q2 = new THREE.Quaternion();
    if (L2.b < this.endBeat) {
      // (Jerry 2026-12-19: not a fence of equal prisms) the ones under the line come at uneven steps and widths; round
      // them, clusters of very different sizes, now one great crystal standing taller than the line, now a few small ones
      const cbs = (L2.hops || []).map((h, i, H) => h[1] + ((H[i + 1] ? H[i + 1][0] : h[1] + 0.3) - h[1]) * 0.5);   // one under each landing, for sure
      for (let b = L2.a + 0.1; b < Math.min(L2.d ?? 1e9, CLIFF + 0.75) - 0.03; b += 0.16 + r() * 0.32) if (!cbs.some(c => Math.abs(c - b) < 0.1)) cbs.push(b);
      for (const b of cbs) {     // (on to where the ice begins: it carries the line from there)
        const y = yAt(P, b); if (y < 0.4 || hopAt(b - 0.06) || hopAt(b + 0.06)) continue;     // (none under a hop: it flies over open water)
        const land = cbs.indexOf(b) < (L2.hops || []).length, p = this.posAt(b), gb = b - 2.3, w = land ? 1.05 + r() * 0.35 : 0.5 + r() * r() * 0.9;   // (a landing: a stout one)
        cry.push({ M: new THREE.Matrix4().compose(v.set(p.x + (r() - 0.5) * 0.12, -0.3, p.z + (r() - 0.5) * 0.12), q.setFromEuler(e.set(0, r() * 6, 0)), sv.set(w, y + 0.29, w * (0.8 + r() * 0.4))), col: GCRYC[Math.floor(r() * GCRYC.length)], gb, k: Math.floor(r() * 6) });
        const roll = r(), n = land ? 3 + Math.floor(r() * 3) : roll < 0.25 ? 0 : roll < 0.8 ? 1 + Math.floor(r() * 3) : 4 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          const big = r() < 0.12, a = r() * 6.28, d = (big ? 1.4 : 0.5) + r() * (big ? 1.2 : 1.6), h = big ? y * (1.15 + r() * 0.6) + 0.6 : (0.12 + Math.pow(r(), 1.5) * 0.75) * y + 0.15, tilt = big ? 0.05 + r() * 0.15 : 0.15 + r() * 0.6;
          const ww = big ? 0.9 + r() * 0.7 : 0.18 + r() * r() * 0.8;
          q.setFromAxisAngle(ax.set(Math.sin(a), 0, -Math.cos(a)), tilt).multiply(q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6));
          const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
          if (big && !this.clearView(x, z, ww * 0.5, h, b, 0, shots)) continue;
          { const sw = Math.max(ww * 1.7, h * 0.6); cry.push({ M: new THREE.Matrix4().compose(v.set(x, -0.3, z), q, sv.set(sw, h, sw * (0.8 + r() * 0.4))), col: GCRYC[Math.floor(r() * GCRYC.length)], gb: gb + r() * 0.3, k: 6 + Math.floor(r() * 4) }); }   // (round 14: druses round the stepping crystals)
        }
      }
    }
    // where the ice cliff stands up out of the water (bar 52.4 on), the crystals carry on: a fringe of them along its foot,
    // leaning out over the water, hiding the face; the ones by the way just under the line, the rest standing proud
    for (const e of this.iceEdges || []) {
      const near = distToPath(P, e.x, e.z) < 3.2, bn = beatNear(P, e.x, e.z);
      for (let i = 0, n = near ? 1 : 1 + Math.floor(r() * 4); i < n; i++) {         // (in clumps and gaps, low and tall: not a fence; enough to hide the face seen from the water)
        const along = (r() - 0.5) * CELL * 0.9, out = 0.15 + r() * 0.7;
        const x = e.x + e.nx * out + (e.nx ? 0 : along), z = e.z + e.nz * out + (e.nz ? 0 : along);
        const top = near ? CLIFFY - 0.14 : CLIFFY - 0.6 + Math.pow(r(), 0.7) * 3.8, w = 0.5 + r() * 0.9;
        if (!near && !this.clearView(x, z, w * 0.5, top + 0.3, bn)) continue;
        q.setFromAxisAngle(ax.set(e.nz, 0, -e.nx), near ? 0.04 : 0.08 + r() * 0.3).multiply(q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6));
        { const sw = near ? w : Math.max(w * 1.7, (top + 0.3) * 0.6); cry.push({ M: new THREE.Matrix4().compose(v.set(x, -0.3, z), q, sv.set(sw, top + 0.3, sw * (0.8 + r() * 0.4))), col: r() < 0.6 ? GCRYC[Math.floor(r() * GCRYC.length)] : ICEC[Math.floor(r() * ICEC.length)], gb: bn - 2.3 - r() * 0.3, k: near ? 0 : 6 + Math.floor(r() * 4) }); }
      }
    }
    // and a few clumps of them out in the water (the same crystals as at the corners)
    const ccl = [];
    let acc2 = 3;
    for (const m of this.midline()) {
      if (m.beat < BAMBOO + 0.5 || m.beat > end - 1) continue;
      if ((acc2 += 1) < 9) continue; acc2 = r() * 4;
      const sd = r() < 0.5 ? 1 : -1, lat = 3.4 + r() * 6, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat, s = 1.2 + r() * 1.3, bn = beatNear(P, x, z);
      if (!this.fits(x - s * 0.6, x + s * 0.6, z - s * 0.6, z + s * 0.6, { b0: bn - 5, b1: bn + 5 })) continue;
      if (!this.clearView(x, z, s * 0.6, s * 1.6, bn)) continue;
      this.boxes.push({ x0: x - s * 0.5, x1: x + s * 0.5, z0: z - s * 0.5, z1: z + s * 0.5 });
      ccl.push({ M: new THREE.Matrix4().compose(v.set(x, -0.1, z), q.setFromEuler(e.set(0, r() * 6, 0)), sv.set(s, s * (1.2 + r() * 0.5), s)), col: GCRYC[Math.floor(r() * GCRYC.length)], gb: bn - 3.6 });
    }
    const gm = this.gcryMat = growMat(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x5aa87e, emissiveIntensity: 0.16, roughness: 0.14, metalness: 0.12, transparent: true, opacity: 0.9, flatShading: true }), 'y', 0.55);
    const gmV = this.gcryMatV = growMat(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x5aa87e, emissiveIntensity: 0.16, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.88, flatShading: true }), 'y', 0.55);
    for (let k = 0; k < 10; k++) { const part = cry.filter(c => (c.k ?? 0) === k); if (part.length) keep(growMesh(k < 6 ? gemPrismGeo(k) : druseGeo(50 + k), gmV, part)); }
    for (let k = 0; k < 3; k++) { const part = ccl.filter((_, i) => i % 3 === k); if (part.length) keep(growMesh(crystalClusterGeo(k), gm, part)); }
    // shafts of sun slanting down through the leaves onto the water (far ones only; they go with the light at bar 51)
    const st = canvasTex(64, 256, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in'; const gx = g.createLinearGradient(0, 0, W, 0);
      gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.35, 'rgba(0,0,0,1)'); gx.addColorStop(0.65, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gx; g.fillRect(0, 0, W, H);
    });
    this.shafts = [];
    for (const [bb, lat, w] of [[193.5, 9, 5], [196.5, -6, 3.5], [199.2, 12, 6], [201.8, 5, 4], [204.5, 13, 5.5], [206.5, -7, 4]]) {
      if (bb > end) break;
      const p = this.posAt(bb), mt = new THREE.MeshBasicMaterial({ map: st, color: 0xfff4d6, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const s = keep(new THREE.Mesh(geo('shaftq', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)), mt));
      s.position.set(p.x + PX * lat + 6, 0, p.z + PZ * lat + 6); s.scale.set(w, 36, 1); s.rotation.order = 'YXZ'; s.rotation.set(0, -Math.PI * 0.75, 0.42);
      s.userData.op = 0.15; this.shafts.push(s);
    }
    this.at(BAMBOO + 14, () => { for (const o of this.meadowObjs || []) o.visible = false; if (this.meadowPlaneM) this.meadowPlaneM.visible = false; });
    // the sky over the shallows (Jerry 2026-12-19: looking up from the water it was a dull grey). The film, bar 49.3: a
    // bright misty light straight above, ringed by the dark green of the leaves; it goes violet as the night comes
    const m = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, fog: false,
      uniforms: { uH: { value: new THREE.Color(0xc6d2c2) }, uN: { value: 0 }, uT: WATER.t },
      vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uH; uniform float uN, uT; varying vec3 vD;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
        void main() {
          float e = max(vD.y, 0.0);
          vec3 top = mix(vec3(0.93, 0.97, 0.9), vec3(0.55, 0.42, 0.78), uN), mid = mix(vec3(0.72, 0.82, 0.7), vec3(0.36, 0.26, 0.55), uN);
          vec3 c = mix(uH, mid, smoothstep(0.02, 0.35, e)); c = mix(c, top, smoothstep(0.55, 0.95, e));
          vec2 q = vD.xz / (vD.y + 0.35) * 2.2 + vec2(uT * 0.004, 0.0);
          float lv = smoothstep(0.5, 0.62, fb(q * 1.6)) * smoothstep(0.12, 0.4, e) * (1.0 - smoothstep(0.62, 0.9, e));   // leaves round the light
          c = mix(c, mix(vec3(0.17, 0.26, 0.17), vec3(0.12, 0.09, 0.2), uN), lv * 0.85);
          float mist = fb(q * 0.5 + 7.0); c = mix(c, top, smoothstep(0.55, 0.8, mist) * 0.3 * smoothstep(0.3, 0.8, e));
          gl_FragColor = vec4(c, 1.0); }` });
    const sky = this.bamSky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), m);
    sky.renderOrder = -10; sky.frustumCulled = false; sky.visible = false; this.root.add(sky);
  }
  bambooUpdate(beat, dt, head, L, cam) {
    if (!this.bambooObjs) return;
    if (this.bamSky) {
      const so = beat > BAMBOO - 1 && beat < CLIFF + 1; this.bamSky.visible = so;
      if (so && cam) { this.bamSky.position.copy(cam); const u = this.bamSky.material.uniforms; u.uH.value.copy(L.bg); u.uN.value = clamp((beat - 206.3) / 2.4, 0, 1); }
    }
    const on = beat > M_DARK + 0.4 && beat < CLIFF + 9;           // (it comes in while all is black: not seen from the high ground before)
    for (const o of this.bambooObjs) o.visible = on;
    if (!on) return;
    WATER.sky.value.copy(L.bg);
    WATER.spot.value = 1 - 0.85 * clamp((beat - 204) / 4, 0, 1);              // the spots of sun go as the night comes on
    if (beat > BAMBOO - 0.6 && beat < CLIFF + 0.4 && liftAt(beat) < 0.04 && this.ripB !== Math.floor(beat * 2)) { this.ripB = Math.floor(beat * 2); this.ripple(head.x, head.z, 0.22); }   // wading: a small ring every half beat
    const pulse = Math.exp(-(beat - Math.floor(beat)) * 4);
    if (this.gcryMat) this.gcryMat.emissiveIntensity = 0.2;   // (no pulse on the beat: 2026-12-19)
    if (this.gcryMatV) this.gcryMatV.emissiveIntensity = this.gcryMat ? this.gcryMat.emissiveIntensity : 0.16;
    for (const s of this.shafts || []) s.material.opacity = s.userData.op * (1 - clamp((beat - 204) / 3.5, 0, 1));
  }

  // ------------------------------------------------------------ bars 53-56: the ice cliff under a purple night
  // The film (bars 53-56): a frozen waterfall glowing blue-white off a dark cliff, a violet sky with magenta clouds;
  // then a great face of ice under a magenta sky, her tiny on its top, and the sky going dark. Here: the way runs over
  // the top of an ice cliff (the floor, its sides dropping far into the dark); ice in heaps beside the way and spires
  // further out, coming up only two beats ahead (the chart: here the way shows late); the frozen falls pour off the
  // edge beside the line's last long run, and the camera goes out over the valley to look back at it (main.js
  // cliffPose); mountains far off; the sky magenta, then dark.
  cliffSet() {
    if (CLIFF > this.endBeat - 2) return;
    const P = this.P, r = rng(5353), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, objs = this.cliffObjs = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3(), ax = new THREE.Vector3(), q2 = new THREE.Quaternion();
    const keep = (o) => { o.visible = false; this.root.add(o); objs.push(o); return o; };
    const LEADC = 2.0;                        // things come up this many beats ahead of the line (chart: reveal, lead 2)
    ridgeMotesBuild({ root: this.root, mids: this.midline().filter(m => m.beat > CLIFF + 0.4 && m.beat < BATH - 0.4), y: CLIFFY, PX, PZ, r: rng(5354), low: this.low, b0: CLIFF, b1: BATH });   // zone_cliff.js
    // ice in heaps close beside the way: blocks lying about, a spike or two standing up among them
    const blocks = [], spikes = [];
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1]; if (b.beat < CLIFF + 0.5 || a.beat > Math.min(this.endBeat - 1, BATH)) continue;
      const L = (b.beat - a.beat) * MPB, ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
      for (const side of [1, -1]) {
        let s = -0.4 + r() * 1.4;
        while (s < L + 0.4) {
          const n = 2 + Math.floor(r() * 3), span = 0.6 + r() * 1.2;     // (round 11: crystals in tight clusters, no rubble of blocks: Jerry 2026-12-20, it looked like a building site)
          for (let i = 0; i < n; i++) {
            const along = s + (r() - 0.5) * span, beat = a.beat + along / MPB; if (beat < CLIFF + 0.6 || beat > Math.min(this.endBeat - 1, BATH - 0.3)) continue;
            const R = 0.4 + r() * 0.75, near = HALF + GAP + 0.05 + (i === 0 ? r() * 0.35 : r() * r() * 2.8);
            const lat = side * (near + R), x = a.x + ux * along + uz * lat, z = a.z + uz * along + ux * lat;
            if (!this.fits(x - R * 0.5, x + R * 0.5, z - R * 0.5, z + R * 0.5, { b0: beat - 4, b1: beat + 4 }) || this.groundAt(x, z) < CLIFFY - 0.05) continue;
            let h = i === 0 ? 1.8 + r() * 1.7 : 0.8 + r() * r() * 1.5;
            if (side < 0) h = Math.min(h, 0.7 + r() * 0.35);   // (round 13: on the camera's side of the way they stay low, so the way ahead is never hidden behind them)
            if (h > 0.8 && !this.clearView(x, z, R * 0.45, h, beat, 0, [], 1.5)) { h = 0.5 + r() * 0.3; if (!this.clearView(x, z, R * 0.45, h, beat, 0, [], 1.5)) continue; }   // (never standing in front of the way ahead)
            this.boxes.push({ x0: x - R * 0.4, x1: x + R * 0.4, z0: z - R * 0.4, z1: z + R * 0.4 });
            const gb = beat - LEADC - r() * 0.25;
            if (true) {               // one tall one and smaller ones leaning out round it, every one its own size
              const a2 = Math.atan2(ux * side, uz * side) + (r() - 0.5) * 1.2, tilt = i === 0 ? r() * 0.12 : 0.2 + r() * 0.45;   // (round 13: leaning out, away from the way, never over it)
              q.setFromAxisAngle(ax.set(Math.sin(a2), 0, -Math.cos(a2)), tilt).multiply(q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6));
              { const sw = Math.min(Math.max(R * 1.9, h * 0.75, 1.1), h * 1.5); spikes.push({ M: new THREE.Matrix4().compose(v.set(x, CLIFFY - 0.08 - h * 0.05, z), q, sv.set(sw, h, sw * (0.85 + r() * 0.3))), col: ICEC[Math.floor(r() * ICEC.length)], gb }); }   // (round 14: a druse, as wide as it needs to be for its height)
            } else blocks.push({ M: new THREE.Matrix4().compose(v.set(x, CLIFFY + R * 0.25, z), q.setFromEuler(e.set((r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4)), sv.set(R, R * (0.6 + r() * 0.5), R * (0.8 + r() * 0.4))), col: ICEC[Math.floor(r() * ICEC.length)], gb });
          }
          s += span + 1.6 + r() * 3.5;                // (a cluster, then open ice)
        }
      }
    }
    // spires of ice further out, in twos and threes, taller the further they are (never in front of the way ahead)
    const spires = [], peds = [];
    let acc = 0;
    for (const m of this.midline()) {
      if (m.beat < CLIFF + 0.5 || m.beat > Math.min(this.endBeat - 1.5, BATH - 1)) continue;
      if ((acc += 1) < 3) continue; acc = r() * 2;
      // (round 13) most of them stand down in the valley beside the ridge, rising out of the dark from far below, their
      // tips a little over the ice the line runs on: the ridge goes through a forest of ice
      const deep = r() < 0.75, sd = r() < 0.6 ? 1 : -1, lat = deep ? 10 + r() * 17 : 4.5 + r() * 3, cx = m.x + PX * sd * lat, cz = m.z + PZ * sd * lat, n = deep ? 2 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const x = cx + (r() - 0.5) * (deep ? 6 : 2.2), z = cz + (r() - 0.5) * (deep ? 6 : 2.2), bn = beatNear(P, x, z), low = this.groundAt(x, z) < CLIFFY - 1;
        if (bn < CLIFF + 0.6 || deep !== low) continue;
        const w = deep ? (i === 0 ? 2.2 + r() * 2.0 : 0.9 + r() * 1.4) : 0.6 + r() * 0.6, H = deep ? CLIFFY + 50 - (i === 0 ? r() * 6 : 6 + r() * 14) + lat * 0.25 : 2.6 + r() * 3.5, y0 = deep ? -50 : CLIFFY - 0.2;
        if (!deep && !this.fits(x - w / 2, x + w / 2, z - w / 2, z + w / 2, { b0: bn - 6, b1: bn + 6 })) continue;
        if (!this.clearView(x, z, w / 2, y0 + H - 0.5, bn)) continue;
        if (!deep) this.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2 });
        const a2 = r() * 6.28, tilt = r() * (deep ? 0.08 : 0.22);
        q.setFromAxisAngle(ax.set(Math.sin(a2), 0, -Math.cos(a2)), tilt).multiply(q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6));
        if (deep) {             // (round 14) a great druse grown on the top of a dark rock rising out of the valley: its points a little over the ice
          const S = 4.5 + w * 2.2 + r() * 3, top = CLIFFY + (i === 0 ? 1.5 + r() * 4 : r() * 3) + lat * 0.12, yb = top - S * (0.95 + r() * 0.1);
          spires.push({ M: new THREE.Matrix4().compose(v.set(x, yb, z), q, sv.set(S * (0.9 + r() * 0.25), S, S * (0.9 + r() * 0.25))), col: ICEC[Math.floor(r() * ICEC.length)], gb: CLIFF - 3, deep: true });
          peds.push({ M: new THREE.Matrix4().compose(v.set(x, -52, z), q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6), sv.set(S * 0.95, yb + 52 + S * 0.16, S * 0.95)), gb: CLIFF - 3 });   // (the rock is broader than the druse on it, and the druse's foot is sunk in its top: nothing hangs in the air)
          continue;
        }
        spires.push({ M: new THREE.Matrix4().compose(v.set(x, y0, z), q, sv.set(Math.max(w * 1.6, H * 0.5), H, Math.max(w * 1.6, H * 0.5))), col: ICEC[Math.floor(r() * ICEC.length)], gb: bn - LEADC - 0.4 - r() * 0.3 });
      }
    }
    const im = this.iceMatI = growMat(iceVMat(), 'y', 0.45);
    keep(growMesh(iceChunkGeo(), im, blocks));
    for (const ed of this.ridgeEdges || []) {        // (round 14) crystals grown along the ridge's rim, leaning out over the valley, so its edge is never a cut slab
      if (r() < 0.45) continue;
      const bn = beatNear(P, ed.x, ed.z); if (bn < CLIFF + 1 || bn > Math.min(this.endBeat - 1, BATH - 1.5)) continue;
      const dp = distToPath(P, ed.x, ed.z, bn - 6, bn + 6); if (dp < 2.6) continue;
      // (Jerry 2026-12-20 16:09: many things here did not grow from the ground, some hung in the air.) Each is rooted in
      // the ice just inside the rim: step in from the edge until there is ice under it, and sink its foot into that ice
      const S = 0.9 + r() * (dp > 5 ? 2.6 : 1.2), jx = ed.nx ? 0 : (r() - 0.5) * CELL, jz = ed.nz ? 0 : (r() - 0.5) * CELL;
      let x = ed.x + jx, z = ed.z + jz, gy = -1e9;
      for (let inn = 0.2; inn <= 4.2; inn += 0.4) { x = ed.x + jx - ed.nx * inn; z = ed.z + jz - ed.nz * inn; gy = this.groundAt(x, z); if (gy > CLIFFY - 0.5) break; }
      if (gy <= CLIFFY - 0.5 || distToPath(P, x, z, bn - 6, bn + 6) < 2.4) continue;
      if (S > 1.4 && !this.clearView(x, z, S * 0.35, CLIFFY + S, bn)) continue;
      q.setFromAxisAngle(ax.set(ed.nz, 0, -ed.nx), 0.15 + r() * 0.35).multiply(q2.setFromAxisAngle(ax.set(0, 1, 0), r() * 6));
      spikes.push({ M: new THREE.Matrix4().compose(v.set(x, gy - 0.12 - S * 0.06, z), q, sv.set(S, S * (0.8 + r() * 0.5), S)), col: ICEC[Math.floor(r() * ICEC.length)], gb: bn - LEADC - 0.6 - r() * 0.4 });
    }
    const dm = this.druseMatI = crystalNight(growMat(druseMat(0xffffff, 0x5a62d8, 0.4), 'y', 0.45));   // (lit from inside: zone_cliff.js)
    for (let k = 0; k < 6; k++) { const part = spikes.concat(spires.filter(o => !o.deep)).filter((_, i) => i % 6 === k); if (part.length) keep(growMesh(druseGeo(k), dm, part)); }
    const dmDeep = crystalNight(growMat(druseMat(0xffffff, 0x5a62d8, 0.4), 'y', 0.45), 0x8b7bff, 0.6);   // (the valley's great crystals: dimmer, they stand behind)
    for (let k = 0; k < 4; k++) { const part = spires.filter(o => o.deep).filter((_, i) => i % 4 === k); if (part.length) keep(growMesh(druseGeo(20 + k), dmDeep, part)); }
    { // each druse on the ridge throws a pool of its own colour on the ice (zone_cliff.js)
      const pools = [], pv = new THREE.Vector3(), ps = new THREE.Vector3(), pq = new THREE.Quaternion(), q0 = new THREE.Quaternion();
      for (const o of spikes.concat(spires.filter(o => !o.deep))) { o.M.decompose(pv, pq, ps); if (pv.y < CLIFFY - 0.6) continue; const S = Math.max(1.8, Math.max(ps.x, ps.y) * 1.7); pools.push({ M: new THREE.Matrix4().compose(pv.set(pv.x, CLIFFY + 0.03, pv.z), q0, ps.set(S, 1, S)), col: o.col, gb: o.gb + 0.15 }); }
      if (pools.length) { const pm = keep(growMesh(poolGeo(), growMat(poolMat(), 'all', 0.6), pools)); pm.receiveShadow = false; pm.renderOrder = 2; }
    }
    if (peds.length) keep(growMesh(geo('iceped', () => shadeGeo(jitterGeo(new THREE.CylinderGeometry(0.55, 1.0, 1, 9, 6).translate(0, 0.5, 0), 0.12, 7333), 0.35, 1.0, 0.2)), growMat(new THREE.MeshStandardMaterial({ color: 0x30266a, emissive: 0x150e3a, emissiveIntensity: 0.5, vertexColors: true, roughness: 0.85, flatShading: true }), 'y', 0.4), peds));
    // the frozen falls: off the edge of the cliff top beside the last long run (the floor stops short of the way there,
    // on the camera's side), glowing blue-white, a heap of ice at its foot far below, crystals branching up at its lip
    const run = P.find((p, i) => i < P.length - 1 && p.beat >= CLIFF + 8 && P[i + 1].beat - p.beat >= 3);
    if (run) {
      const B = run.dir === 'B', zc = this.posAt(Math.min(run.beat + 2.25, this.endBeat - 2)), fall = new THREE.Group();
      let edge = 0; for (let d = 0.2; d < 5; d += 0.1) { const x = B ? run.x - d : zc.x, z = B ? zc.z : run.z - d; if (!this.floorAt(x, z)) { edge = d; break; } }
      fall.position.set(B ? run.x - edge : zc.x, CLIFFY, B ? zc.z : run.z - edge); fall.rotation.y = B ? 0 : -Math.PI / 2;   // local -x: out over the valley
      const m1 = icefallMat(0.75), m2 = icefallMat(1.25), m1v = icefallMat(0.75), m2v = icefallMat(1.25); m1v.vertexColors = m2v.vertexColors = true; this.fallMats = [m1, m2, m1v, m2v];
      for (let i = 0; i < 60; i++) {
        const t = r(), zz = (t - 0.5) * 15, mid = 1 - Math.abs(t - 0.5) * 2;
        const L = 16 + mid * 24 + r() * 6, w = 0.8 + r() * 1.3 + mid * 0.9, out = 0.3 + r() * 2.0 * (0.4 + mid);
        const c = mesh(icicleGeo(i % 3), r() < 0.3 ? m2 : m1, -out, 0.3 + r() * 0.5, zz, false); c.scale.set(w, L, w * (0.8 + r() * 0.4)); c.rotation.set((r() - 0.5) * 0.05, r() * 6, (r() - 0.5) * 0.05); fall.add(c);
      }
      for (let i = 0; i < 18; i++) {                // bulges where it froze in tiers, hanging off the falls
        const c = mesh(crystalClusterGeo(i % 3), m1v, -1.4 - r() * 2.2, -5 - r() * 30, (r() - 0.5) * 10, false);
        c.scale.set(2 + r() * 2.5, 2.4 + r() * 3.5, 2 + r() * 2.5); c.rotation.set(Math.PI + (r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); fall.add(c);
      }
      for (let i = 0; i < 16; i++) {                // the heap at the foot
        const c = mesh(iceChunkGeo(), m1, -3 - r() * 9, -42 + r() * 3, (r() - 0.5) * 16, false); c.scale.setScalar(2.2 + r() * 3.5); c.rotation.set(r(), r() * 6, r()); fall.add(c);
      }
      for (let i = 0; i < 10; i++) {                // crystals branching up and out over the valley at the lip
        const c = mesh(druseGeo(30 + i % 4), m2v, -1.4 - r() * 2.0, -0.6, (r() - 0.5) * 13, false); c.scale.setScalar(1.2 + r() * 1.4);   // (round 11: low, leaning out: the everyday camera looks over them at the way)
        c.rotation.set((r() - 0.5) * 0.6, r() * 6, 0.7 + r() * 0.6); fall.add(c);
      }
      for (const [y, s, o] of [[-3, 14, 0.3], [-14, 22, 0.32], [-28, 24, 0.3], [-40, 26, 0.35]]) { const h = glow(0x9fb2ff, s, o); h.position.set(-3, y, 0); fall.add(h); }
      keep(fall); this.icefall = fall;
    }
    // ---- (round 13, Jerry 2026-12-20: the purple crystal part was the ugliest, monotonous, nothing holding it up; in
    // the film it is lovely.) Below the ridge, the film's valley at night: dark walls of rock on both sides with the
    // magenta of the sky on their tops, a still lake far down with the stars in it, and across the valley ahead the
    // great frozen falls glowing blue-white off its cliff, the picture's light to run toward
    const vm = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
    const valleyGeo = (seed) => geo('valley' + seed, () => {
      const g0 = jitterGeo(new THREE.CylinderGeometry(0.8, 1.3, 1, 15, 8).translate(0, 0.5, 0), 0.09, 7100 + seed).toNonIndexed(); g0.computeVertexNormals();
      const p = g0.attributes.position, n = g0.attributes.normal, c = new Float32Array(p.count * 3), C = new THREE.Color(), lo = new THREE.Color(0x0c0522), mid = new THREE.Color(0x24124e), hi = new THREE.Color(0x35206c), lit = new THREE.Color(0x66409c);
      for (let i = 0; i < p.count; i += 3) {
        const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, up = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3, side = (n.getX(i) + n.getZ(i)) / 3;
        C.copy(lo).lerp(mid, smooth(y / 0.75)).lerp(hi, smooth((y - 0.72) / 0.3) * 0.8).lerp(lit, Math.max(0, up) * smooth((y - 0.6) / 0.4) * 0.9);
        C.multiplyScalar(0.8 + 0.35 * Math.max(0, side));
        for (let k = 0; k < 3; k++) { c[(i + k) * 3] = C.r; c[(i + k) * 3 + 1] = C.g; c[(i + k) * 3 + 2] = C.b; }
      }
      g0.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g0;
    });
    const rv = rng(5454), mids = this.midline().filter(m => m.beat > CLIFF - 2 && m.beat < Math.min(this.endBeat, BATH + 2));
    for (let k = 0; k < mids.length; k += 3) {
      const m = mids[k];
      for (const sd of [1, -1]) {
        if (rv() < 0.25) continue;
        const lat = 70 + rv() * 60, R = 18 + rv() * 22, top = CLIFFY - 16 + rv() * 18 + (lat - 70) * 0.2;
        const o = keep(new THREE.Mesh(valleyGeo(Math.floor(rv() * 6)), vm)); o.position.set(m.x + PX * sd * lat + (rv() - 0.5) * 8, -60, m.z + PZ * sd * lat + (rv() - 0.5) * 8);
        o.scale.set(R, top + 60, R * (0.6 + rv() * 0.6)); o.rotation.y = rv() * 6;
      }
    }
    const c1 = this.posAt(Math.min(213, this.endBeat - 2));
    const lake = keep(new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), this.seaMat = cloudSeaMat()));
    lake.position.set(c1.x, -48, c1.z);   // (deep: brought nearer it lit the whole valley and the crystals lost their dark)
    { const n = 700, pos = new Float32Array(n * 3);                    // the stars in the lake
      for (let i = 0; i < n; i++) { const a = rv() * 6.28, d = 30 + Math.sqrt(rv()) * 260; pos[i * 3] = c1.x + Math.cos(a) * d; pos[i * 3 + 1] = -47.8; pos[i * 3 + 2] = c1.z + Math.sin(a) * d; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.lakeStars = keep(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8c0ff, size: 0.9, transparent: true, opacity: 0.7, depthWrite: false }))); }
    if (this.icefall) {                                               // the great falls across the valley, ahead
      const big = this.icefall.clone(), F = this.posAt(Math.min(217.5, this.endBeat - 2)), fx = F.x + 0.707 * 62 - 0.707 * 30, fz = F.z + 0.707 * 62 + 0.707 * 30;
      big.scale.setScalar(1.9); big.position.set(fx, CLIFFY + 26, fz);
      big.rotation.y = Math.atan2(F.z - fz, -(F.x - fx));             // (its local -x, out over the valley, toward the ridge)
      keep(big); this.icefallFar = big;
      // (the near falls at the ridge's edge stood up beside the way like a tower of ice: the far one is the falls now)
      this.root.remove(this.icefall); objs.splice(objs.indexOf(this.icefall), 1);
      const back = keep(new THREE.Mesh(valleyGeo(2), vm)), dx = fx - F.x, dz = fz - F.z, L = Math.hypot(dx, dz);
      back.position.set(fx + dx / L * 16, -60, fz + dz / L * 16); back.scale.set(26, CLIFFY + 26 + 60 + 3, 16); back.rotation.y = Math.atan2(dx, dz);
      const h = glow(0x9fb2ff, 90, 0.35); h.position.set(fx - dx / L * 6, CLIFFY - 10, fz - dz / L * 6); keep(h);
    }
    // mist lying in the valley below the ridge, lit from the sky: magenta and blue
    for (const m of mids.filter((_, i) => i % 4 === 0)) for (const sd of [1, -1]) {
      const lat = 22 + rv() * 30, h = glow(rv() < 0.5 ? 0xb04aa8 : 0x5a5ae0, 70 + rv() * 50, 0.035 + rv() * 0.03);   // (faint: the dark is what lets the crystals shine)
      h.position.set(m.x + PX * sd * lat, -18 - rv() * 14, m.z + PZ * sd * lat); keep(h);
    }
    // shooting stars over the valley (the film, bar 53.1)
    const stT = canvasTex(256, 8, (g, W, Hh) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.85, 'rgba(235,230,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 2, W, 4); });
    this.shoot = [208.4, 214.1, 219.3].map(b0 => { const sp = keep(new THREE.Sprite(new THREE.SpriteMaterial({ map: stT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); sp.renderOrder = -5; return { b0, sp, a: 0.35 + rv() * 0.3, y: 0.3 + rv() * 0.15, s: rv() < 0.5 ? 1 : -1 }; });
    // mountains far off all round, dark against the sky, their tops catching a little of it
    const c0 = this.posAt(Math.min(216, this.endBeat - 2)), mm = this.mtnMat = new THREE.MeshBasicMaterial({ color: 0x1c0f44, vertexColors: true, fog: false });
    for (let i = 0; i < 34; i++) {      // (round 11: ranges of broad, uneven peaks overlapping, not a ring of single pyramids)
      const a = i / 34 * Math.PI * 2 + r() * 0.25, R = 150 + r() * 120, h = 22 + r() * r() * 70, w = 45 + r() * 60, flat = r() < 0.4;
      const g = geo('mtnB' + (i % 5) + (flat ? 'f' : ''), () => shadeGeo(jitterGeo(new THREE.ConeGeometry(1, 1, 13, 6, false).translate(0, 0.5, 0).scale(1, flat ? 0.55 : 1, 1), 0.2, 9200 + (i % 5)), 0.3, 1.0, 0.0));
      const o = keep(new THREE.Mesh(g, mm)); (this.mtns || (this.mtns = [])).push(o); o.position.set(c0.x + Math.cos(a) * R, -70, c0.z + Math.sin(a) * R); o.scale.set(w, h + 70, w * (0.7 + r() * 0.6)); o.rotation.y = r() * 6;
    }
    this.cliffSky();
  }
  // the purple night: violet sky, magenta clouds with dark hearts, a few stars; it follows the camera, and goes dark
  cliffSky() {
    const m = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, fog: false, transparent: true,
      uniforms: { uH: { value: new THREE.Color(0x4a1a80) }, uZ: { value: new THREE.Color(0x12062e) }, uC: { value: new THREE.Color(0xb02a86) }, uD: { value: new THREE.Color(0x2a0a3a) }, uA: { value: 0 }, uK: { value: 0 }, uT: { value: 0 } },
      vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uH, uZ, uC, uD; uniform float uA, uK, uT; varying vec3 vD;
        float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p) { return 0.5 * n1(p) + 0.27 * n1(p * 2.03 + 1.7) + 0.15 * n1(p * 4.1 - 3.1) + 0.08 * n1(p * 8.3 + 5.3); }
        void main() {
          float e = max(vD.y, 0.0); vec3 c = mix(uH, uZ, pow(smoothstep(0.0, 0.75, e), 0.6));
          vec2 q = vD.xz / (vD.y + 0.22) * 1.25 + vec2(uT * 0.004, 0.0);
          float w = fb(q * vec2(1.0, 2.3) + vec2(7.0, 1.0)), w2 = fb(q * 2.2 + 3.0);
          float body = smoothstep(0.5, 0.7, w) * smoothstep(0.0, 0.22, e) * (1.0 - smoothstep(0.7, 0.95, e));
          float rim = smoothstep(0.46, 0.56, w) * (1.0 - smoothstep(0.6, 0.72, w));
          c = mix(c, uC, (body * 0.75 + rim * 0.5) * smoothstep(0.0, 0.3, e));
          c = mix(c, uD, body * smoothstep(0.55, 0.75, w2) * 0.8);
          float st = step(0.9965, h1(floor(vD.xz / (vD.y + 0.35) * 220.0))) * smoothstep(0.15, 0.5, e);
          c += vec3(0.9, 0.85, 1.0) * st * (1.0 - 0.6 * body);
          c *= 1.0 - 0.55 * uK;
          gl_FragColor = vec4(c, uA); }` });
    const sky = this.cliffSkyM = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 16), m);
    sky.renderOrder = -10; sky.frustumCulled = false; sky.visible = false; this.root.add(sky);
  }
  cliffUpdate(beat, dt, cam, L) {
    if (!this.cliffObjs) return;
    cliffPulse(beat, this.t); ridgeMotes(beat, window.innerHeight); if (this.seaMat) { this.seaMat.uniforms.uK.value = clamp((beat - 220) / 3.4, 0, 1); this.seaMat.uniforms.uFar.value.copy(L.bg); }
    const on = beat > CLIFF - 14 && beat < BATH + swb(BATH);                        // (all gone once the bath has come in over it)
    for (const o of this.cliffObjs) o.visible = on;
    for (const o of this.iceFloor || []) o.visible = on;
    for (const o of this.mtns || []) o.visible = beat > CLIFF - 1.2 && beat < BATH + swb(BATH);    // (not over the bamboo by day)
    const dark = clamp((beat - 220) / 3.4, 0, 1);
    if (this.cliffSkyM) {
      const k = clamp((beat - 206.3) / 2.4, 0, 1), u = this.cliffSkyM.material.uniforms;   // (later: the crystals are seen in the bamboo's light, 2026-12-19)
      this.cliffSkyM.visible = k > 0.001 && !!cam && beat < BATH + swb(BATH); if (cam) this.cliffSkyM.position.copy(cam);
      u.uH.value.copy(L.bg); u.uA.value = k * (1 - swk(beat, BATH)); u.uT.value = this.t; u.uK.value = dark;
      { const w = cliffWarm(beat), T = this._cw || (this._cw = [new THREE.Color(0x12062e), new THREE.Color(0x2c0a34), new THREE.Color(0xb02a86), new THREE.Color(0xf0506e), new THREE.Color(0x2a0a3a), new THREE.Color(0x3a0c2c)]);   // the sky's afterglow: wine overhead, rose and coral in the clouds
        u.uZ.value.copy(T[0]).lerp(T[1], w); u.uC.value.copy(T[2]).lerp(T[3], w); u.uD.value.copy(T[4]).lerp(T[5], w); }
    }
    if (this.mtnMat) this.mtnMat.color.setHex(0x1c0f44).lerp(this._cwM || (this._cwM = new THREE.Color(0x3a1040)), cliffWarm(beat)).multiplyScalar(1 - 0.65 * dark);
    if (this.shoot && cam) for (const S of this.shoot) {             // a streak across the sky ahead, a second long
      const t = (beat - S.b0) / 1.6, sp = S.sp; sp.visible = t > 0 && t < 1;
      if (!sp.visible) continue;
      const yaw = Math.PI / 4 + 0.25 + S.s * (0.5 - t) * 0.55, d = 360;
      sp.position.set(cam.x + Math.cos(yaw) * d * Math.cos(S.y), cam.y + d * Math.sin(S.y + t * 0.06), cam.z + Math.sin(yaw) * d * Math.cos(S.y));
      sp.scale.set(70, 1.6, 1); sp.material.rotation = S.s > 0 ? -S.a : Math.PI + S.a; sp.material.opacity = Math.sin(Math.PI * t) * 0.9;
    }
    if (this.fallMats) { const pulse = Math.exp(-(beat - Math.floor(beat)) * 3); this.fallMats[0].emissiveIntensity = 0.7 + 0.25 * pulse; this.fallMats[1].emissiveIntensity = 1.15 + 0.4 * pulse; }
  }
  // ------------------------------------------------------------ bars 57-64: reality breaks in
  // The film (bars 56.4-64), cut after cut: her face in a round tub of mint water; the bathroom wide (a round cream tub
  // on a cream step, a pink towel and a white rabbit on its rim, a wall of tall windows, and outside a dead land: black
  // burnt trunks, broken hills, a broken tower, a grey sky); a huge crimson banded planet over dark clouds and black
  // trunks; her face again. Black and white from bar 59.2: boxes hanging in bare black branches, a black shoe on a
  // cracked road, the road to the horizon with a thin pillar of light, bare trees hung with glowing white boxes and a
  // few red ones, dark grey cubes floating among the trunks, a big red cube, a huge dark trunk seen from below. Then
  // (bar 62.3) her room at dusk: the pink bed with its brass rails by a tall window full of blue light, the tablet on
  // the bed, drawers with books on top, a brass lamp.
  // Here: off the ice the line comes into the bath, a floor of big cream tiles standing up out of the dead land, the tub
  // beside its first long run and the windows behind it; in the rest of bar 58 the camera cuts to the planet (main.js
  // planetPose). Then the picture goes black and white (post 'gray': only the pink line and red keep their colour): a
  // worn road through bare black trees whose boxes light up near to far just before the line comes, grey cubes
  // floating, the pillar of light. Then her room at dusk, the bear on the bed by the blue window, and in the last rest
  // the camera comes down beside the bed (main.js duskPose). Every change is a cut, as in the film.
  // the bath's floor (official rooms: the floor covered, things in groups of four to six with the floor showing
  // between the groups as the way; study 2026-12-17): little vignettes on soft mats either side of the way, toy scale
  // like the tub: a bath mat with slippers and a basket of rolled towels; a trolley of towels and bottles; pot plants
  // on a jute mat; a bath stool with a bucket, soap and two rubber ducks; a folding screen with a robe over it
  bathGroups(r, Y, keep, inside) {
    const P = this.P, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const cotton = (c) => mat(c, { r: 0.95, map: cottonTex() }), wood = mat(0xe2c9a4, { r: 0.7 }), white = mat(0xfaf7f2, { r: 0.35 });
    const matRug = (g, w, d, c, c2) => {          // a soft oval mat with a border
      const a = mesh(geo('rugO', () => new THREE.CylinderGeometry(1, 1, 1, 36)), cotton(c), 0, 0.03, 0, false); a.scale.set(w / 2, 0.05, d / 2); a.receiveShadow = true; g.add(a);
      const b = mesh(geo('rugO', () => new THREE.CylinderGeometry(1, 1, 1, 36)), cotton(c2), 0, 0.045, 0, false); b.scale.set(w / 2 - 0.22, 0.05, d / 2 - 0.22); b.receiveShadow = true; g.add(b);
    };
    const rolled = (g, x, y, z, c, ry = 0) => { const t = mesh(cyl(0.2, 0.2, 0.75, 14), cotton(c), x, y, z); t.rotation.set(0, ry, Math.PI / 2); g.add(t); };
    const duck = (g, x, z, ry) => {
      const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d); const yel = mat(0xffd84a, { r: 0.35 });
      const b = mesh(sphere(14), yel, 0, 0.2, 0); b.scale.set(0.3, 0.2, 0.22); d.add(b);
      d.add(sc(mesh(sphere(12), yel, 0.17, 0.44, 0), 0.15));
      const bk = mesh(sphere(8), mat(0xff8a3a, { r: 0.4 }), 0.32, 0.42, 0, false); bk.scale.set(0.08, 0.035, 0.06); d.add(bk);
      for (const s of [-1, 1]) d.add(sc(mesh(sphere(6), mat(0x222222), 0.25, 0.49, s * 0.07, false), 0.025));
      return d;
    };
    const KINDS = [
      () => {         // bath mat, slippers, a basket of rolled towels
        const g = new THREE.Group(); matRug(g, 3.0, 1.9, 0xf2b4c4, 0xf8d4de);
        for (const s of [-1, 1]) { const sl = new THREE.Group(); sl.position.set(-0.75, 0.07, s * 0.24); sl.rotation.y = 0.15 * s; g.add(sl);
          sl.add(mesh(rbox(0.62, 0.07, 0.26, 0.03), cotton(0xfbf4ec), 0, 0.035, 0)); const st = mesh(pillowGeo(0.24, 0.12, 0.3, 0.1, 0.3), cotton(0xf2b4c4), 0.12, 0.1, 0); sl.add(st); }
        const bk = new THREE.Group(); bk.position.set(0.7, 0.07, 0); g.add(bk);
        bk.add(mesh(cyl(0.55, 0.46, 0.75, 18), mat(0xc9a77c, { r: 0.9 }), 0, 0.37, 0));
        for (const [x, z, c] of [[-0.16, -0.14, 0xfbf4ec], [0.14, 0.12, 0xb4dec6], [0.12, -0.2, 0xf8d4de]]) rolled(bk, x, 0.8, z, c, 0.6 + x * 4);
        return { g, w: 3.2, d: 2.1, h: 1.1 };
      },
      () => {         // a towel trolley: three shelves, towels and bottles, little wheels
        const g = new THREE.Group(); matRug(g, 2.4, 1.7, 0xb4dec6, 0xd9eee3);
        const t = new THREE.Group(); t.position.y = 0.07; g.add(t); t.rotation.y = 0.2;
        for (const [x, z] of [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]]) { t.add(mesh(cyl(0.035, 0.035, 1.5, 8), white, x, 0.85, z, false)); t.add(sc(mesh(sphere(8), mat(0x8a8f96), x, 0.08, z, false), 0.08)); }
        for (const y of [0.3, 0.85, 1.4]) t.add(mesh(rbox(1.36, 0.06, 0.72, 0.02), wood, 0, y, 0));
        const tw = makeTowels(rng(71), 2); tw.g.scale.setScalar(0.55); tw.g.position.set(-0.25, 1.43, 0); t.add(tw.g);
        const bt = makeBottles(rng(72)); bt.g.scale.setScalar(0.5); bt.g.position.set(0.35, 0.88, 0); t.add(bt.g);
        for (const [x, c] of [[-0.35, 0xf2b4c4], [0, 0xfbf4ec], [0.35, 0xe8a2b6]]) rolled(t, x, 0.53, 0, c, Math.PI / 2);
        return { g, w: 2.4, d: 1.8, h: 1.7 };
      },
      () => {         // pot plants of three sizes on a round jute mat
        const g = new THREE.Group(); const j = mesh(geo('rugO', () => new THREE.CylinderGeometry(1, 1, 1, 36)), mat(0xd8c09a, { r: 1 }), 0, 0.03, 0, false); j.scale.set(1.5, 0.05, 1.5); g.add(j);
        const p1 = makeBigPlant(rng(73)); p1.g.scale.setScalar(0.55); p1.g.position.set(-0.45, 0.06, -0.3); g.add(p1.g);
        const p2 = makeBigPlant(rng(74)); p2.g.scale.setScalar(0.38); p2.g.position.set(0.6, 0.06, 0.15); g.add(p2.g);
        const pot = mesh(cyl(0.26, 0.2, 0.36, 14), mat(0xf4c2d0, { r: 0.5 }), 0.05, 0.24, 0.75); g.add(pot);
        for (let k = 0; k < 6; k++) { const lf = mesh(leafGeo(1, 0.45, 0.2, 0.3), mat(0x7cb26a, { side: THREE.DoubleSide, r: 0.55 }), 0.05, 0.42, 0.75, false); lf.scale.setScalar(0.32); lf.rotation.set(0.9, k * 1.05, 0); g.add(lf); }
        return { g, w: 3.0, d: 3.0, h: 2.6, tall: true };
      },
      () => {         // a bath stool, the bucket, a soap dish with soaps, a sponge, two rubber ducks
        const g = new THREE.Group(); const m = mesh(rbox(2.6, 0.06, 1.9, 0.08), cotton(0xd9eee3), 0, 0.03, 0, false); m.receiveShadow = true; g.add(m);
        const bk = makeBucket(rng(75)); bk.g.scale.setScalar(0.7); bk.g.position.set(-0.5, 0.06, -0.2); g.add(bk.g);
        const dish = mesh(sphere(16), white, 0.75, 0.1, 0.45); dish.scale.set(0.34, 0.06, 0.22); g.add(dish);
        for (const [x, c] of [[0.66, 0xf4c2d0], [0.86, 0xb4dec6]]) g.add(mesh(rbox(0.2, 0.09, 0.14, 0.04), mat(c, { r: 0.3 }), x, 0.17, 0.45));
        g.add(mesh(rbox(0.36, 0.16, 0.24, 0.07), mat(0xffe08a, { r: 0.95 }), 0.2, 0.14, 0.62));
        duck(g, 0.95, -0.3, 2.2); duck(g, 0.62, -0.62, 2.8);
        return { g, w: 2.6, d: 2.0, h: 0.9 };
      },
      () => {         // a folding screen, a robe over its top, a stool in front
        const g = new THREE.Group(); matRug(g, 2.8, 1.6, 0xf8d4de, 0xfbf4ec);
        const scr = new THREE.Group(); scr.position.set(0, 0.06, -0.35); g.add(scr);
        const fab = mat(0xfbf2e2, { r: 0.9, map: cottonTex() });
        for (let k = -1; k <= 1; k++) {
          const pn = new THREE.Group(); pn.position.set(k * 0.86, 0, k === 0 ? -0.22 : 0); pn.rotation.y = k * 0.45; scr.add(pn);
          for (const sx of [-0.42, 0.42]) pn.add(mesh(rbox(0.07, 2.5, 0.07, 0.02), wood, sx, 1.25, 0));
          for (const y of [0.18, 2.42]) pn.add(mesh(rbox(0.9, 0.07, 0.07, 0.02), wood, 0, y, 0));
          pn.add(mesh(rbox(0.78, 2.18, 0.02, 0.005), fab, 0, 1.3, 0, false));
        }
        const robe = mesh(pillowGeo(0.9, 1.3, 0.16, 0.15, 0.3), cotton(0xe8a2b6), -0.86, 1.85, -0.28); robe.rotation.set(0.1, 0.45 * -1, 0.05); g.add(robe);
        const st = new THREE.Group(); st.position.set(0.7, 0.06, 0.4); g.add(st);
        st.add(mesh(cyl(0.38, 0.38, 0.12, 18), mat(0xb4dec6, { r: 0.7 }), 0, 0.75, 0));
        for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28, l = mesh(cyl(0.035, 0.045, 0.75, 6), wood, Math.cos(a) * 0.24, 0.37, Math.sin(a) * 0.24); st.add(l); }
        return { g, w: 2.8, d: 1.9, h: 2.6, tall: true };
      },
    ];
    let k = 0, side = 1, n = 0;
    const S = 1.55;                                   // (the room's scale: the tub is as big as a pond to the line)
    for (let b = BATH + 0.8; b < BW - 0.8; b += 1.1) {
      const p = this.posAt(b), make = KINDS[k % KINDS.length]; let o = null;
      for (const sd of [side, -side]) {
        for (const lat of [4.2, 5.2, 6.4, 7.8]) {
          const x = p.x + PX * sd * lat, z = p.z + PZ * sd * lat;
          if (!inside(x, z)) continue;
          const it = make(); it.g.scale.setScalar(S); it.w *= S; it.d *= S; it.h *= S;
          if (distToPath(P, x, z) < Math.max(it.w, it.d) / 2 + 0.9) continue;
          o = { g: it.g, w: it.w, d: it.d, h: it.h, kind: 'bathset', react() {} };
          if (it.tall && !this.sightClear(x, z, [[Math.max(it.w, it.d) * 0.5, Y, Y + it.h]])) { o = null; continue; }
          const ry = Math.atan2(PX * sd, PZ * sd) + (r() - 0.5) * 0.5;     // (its front to the way, a little askew)
          if (this.put(o, x, z, ry, { gap: 0.6 })) break;
          o = null;
        }
        if (o) break;
      }
      if (o) { keep('bath', o.g); k++; n++; }
      side = -side;
    }
    this.bathSets = n;
  }
  realitySet() {
    if (BATH > this.endBeat - 2) return;
    const P = this.P, O = this.realObjs, r = rng(5757), Y = CLIFFY, PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3();
    const keep = (zn, o) => { o.visible = false; if (!o.parent) this.root.add(o); O[zn].push(o); return o; };
    const runAfter = (b0, b1, min) => { for (let k = 1; k < P.length - 1; k++) if (P[k].beat >= b0 && P[k].beat < b1 && P[k + 1].beat - P[k].beat >= min) return k; return -1; };
    const faceOf = (p) => { const f = p.dir === 'A' ? [0, 1] : [1, 0]; return { ux: p.dir === 'A' ? 1 : 0, uz: p.dir === 'B' ? 1 : 0, fx: f[0], fz: f[1], ry: Math.atan2(-f[0], -f[1]) }; };   // ry: local +z faces the way
    const black = new THREE.MeshStandardMaterial({ color: 0x151315, roughness: 0.95, flatShading: true });

    // ---- the bath: the tub beside the first long run, the windows behind it
    const kt = runAfter(BATH, BW, 1.5);
    if (kt > 0) {
      const a = P[kt], f = faceOf(a), mid = (Math.min(P[kt + 1].beat, BW) - a.beat) * MPB / 2, tub = makeTub(r);
      let lat0 = 0;
      for (const lat of [5.6, 6.4, 7.4, 8.6]) { for (const al of [0, 1.5, -1.5, 3]) {
        const x = a.x + f.ux * (mid + al) + f.fx * lat, z = a.z + f.uz * (mid + al) + f.fz * lat;
        if (!this.clearView(x, z, 3.0, 3.0, a.beat + (mid + al) / MPB)) continue;
        if (this.put(tub, x, z, f.ry, { gap: 1.0 })) { lat0 = lat; break; } } if (lat0) break; }
      if (tub.box) {
        keep('bath', tub.g); this.tub = tub;
        const T = tub.g.position;
        void T;                                         // (the windows behind it are the room's window wall, below)
      }
    }
    // ---- the bath is a room (Jerry, 2026-12-17: many official levels run through a big room with walls round it; the
    // bath was too bare). Two long walls down the sides of the picture, no ceiling (the camera looks in from above):
    // beyond the tub a wall of tall windows on the dead land (the film, bar 57.3), on the other side cream plaster over
    // mint tiles with the room's things against it in small groups: a basin under a round mirror, towel rails, shelves
    // of bottles, a plant, a laundry basket, a stool. Kept well out from the way.
    this.bathRoom = [];
    {
      const A0 = this.posAt(BATH + 0.3), A1 = this.posAt(BW - 0.3);
      let dx = A1.x - A0.x, dz = A1.z - A0.z; const Lr = Math.hypot(dx, dz) || 1; dx /= Lr; dz /= Lr;
      const nx = -dz, nz = dx, sOf = (x, z) => (x - A0.x) * nx + (z - A0.z) * nz, tOf = (x, z) => (x - A0.x) * dx + (z - A0.z) * dz;
      let sMin = 0, sMax = 0;
      for (let b = BATH - 1; b <= BW + 1.5; b += 0.25) { const p = this.posAt(b), s = sOf(p.x, p.z); sMin = Math.min(sMin, s); sMax = Math.max(sMax, s); }
      const camLat = -15 * (0.633 * nx + 0.774 * nz);          // the everyday camera sits this far to one side of the head
      const tubS = this.tub ? sOf(this.tub.g.position.x, this.tub.g.position.z) : sMax + 6, winSide = tubS >= (sMin + sMax) / 2 ? 1 : -1;
      const wallS = {};
      // close enough to stand in the picture's sides (the camera is above their tops, so they never hide the way)
      wallS[1] = winSide > 0 ? Math.max(sMax + 7.5, tubS + 4.6) : sMax + 6.5;
      wallS[-1] = winSide < 0 ? Math.min(sMin - 7.5, tubS - 4.6) : sMin - 6.5;
      void camLat;
      const SEG = 6, t0 = -14, t1 = Lr + 14, H = 9.2;
      // the far view in the windows: its planet stands where the window beside the line is from the camera of bar 58
      { const C = this.camGuess(229.8, false), p = this.posAt(230.2), s0 = sOf(p.x, p.z), ws = wallS[winSide];
        const wx = p.x + nx * (ws - s0) + dx * 3, wz = p.z + nz * (ws - s0) + dz * 3, L = Math.hypot(wx - C.x, wz - C.z) || 1;
        this.bathView = bathViewMat({ x: (wx - C.x) / L, z: (wz - C.z) / L }); }
      const mintT = bathTileTex().clone(); mintT.needsUpdate = true; mintT.repeat.set(SEG / 1.6, 1.6 / 1.6);
      const mint = new THREE.MeshStandardMaterial({ map: mintT, color: 0xbfe0d2, roughness: 0.35 });
      const plaster = mat(0xf3eadf, { r: 0.85 }), trim = mat(0xfbf8f2, { r: 0.6 }), base = mat(0x9fbfb0, { r: 0.6 });
      const wood = mat(0xe6d6c0, { r: 0.7 }), white = mat(0xfaf7f2, { r: 0.25 }), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
      const mirrorM = new THREE.MeshStandardMaterial({ color: 0xd7e6ee, roughness: 0.08, metalness: 0.85 });
      const towelC = [0xf2b4c4, 0xfbf4ec, 0xe8a2b6, 0xf8d4de];
      const towel = (w, h, c) => { const g = new THREE.Group(); g.add(mesh(rbox(w, h, 0.14, 0.06), mat(c, { r: 0.95, map: cottonTex() }), 0, -h / 2, 0.1));
        g.add(mesh(rbox(w * 0.98, 0.09, 0.16, 0.03), mat(0xffffff, { r: 0.9 }), 0, -h * 0.82, 0.1, false)); return g; };
      // the things against the plain wall, in the wall's own frame (x along it, z out from its face, y up)
      const KIT = [
        (g) => {      // basin on a cabinet under a round mirror; a soap pump, a cup, a little plant
          g.add(mesh(rbox(3.0, 2.0, 1.3, 0.08), wood, 0, 1.0, 0.85));
          for (const x of [-0.72, 0.72]) g.add(mesh(rbox(1.36, 1.6, 0.05, 0.02), mat(0xeee2d0, { r: 0.6 }), x, 1.0, 1.52, false));
          g.add(mesh(rbox(3.2, 0.14, 1.45, 0.05), white, 0, 2.07, 0.85));
          const bowl = mesh(geo('basin', () => new THREE.SphereGeometry(0.62, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2)), white, 0, 2.15, 0.95); bowl.scale.set(1, 0.42, 0.8); bowl.rotation.x = Math.PI; g.add(bowl);
          g.add(mesh(cyl(0.05, 0.06, 0.5, 10), brass, 0, 2.4, 0.38, false)); const sp = mesh(cyl(0.035, 0.035, 0.36, 8), brass, 0, 2.62, 0.55, false); sp.rotation.x = Math.PI / 2; g.add(sp);
          const fr = mesh(geo('mirrorRim', () => new THREE.TorusGeometry(1.15, 0.09, 10, 40)), brass, 0, 4.1, 0.28, false); g.add(fr);
          const mi = mesh(geo('mirrorDisc', () => new THREE.CircleGeometry(1.12, 40)), mirrorM, 0, 4.1, 0.25, false); g.add(mi);
          const pump = mesh(rbox(0.26, 0.42, 0.26, 0.08), mat(0xf4c2d0, { r: 0.3 }), 1.0, 2.35, 0.7); g.add(pump);
          g.add(mesh(cyl(0.13, 0.11, 0.32, 14), mat(0x9fd0e8, { r: 0.3 }), -1.05, 2.3, 0.75));
          const pl = mesh(cyl(0.2, 0.16, 0.3, 14), mat(0xf6efe4), -1.2, 2.29, 1.1); g.add(pl);
          for (let k = 0; k < 4; k++) { const lf = mesh(leafGeo(1, 0.5, 0.3, 0.25), mat(0x5e9a55, { side: THREE.DoubleSide, r: 0.55 }), -1.2, 2.45, 1.1, false); lf.scale.setScalar(0.45); lf.rotation.set(0.5, k * 1.6, 0); g.add(lf); }
        },
        (g) => {      // two towel rails, towels hanging over them
          for (const [x, y] of [[-0.9, 3.9], [1.1, 3.2]]) {
            g.add(mesh(rbox(1.9, 0.08, 0.08, 0.03), brass, x, y, 0.42, false));
            for (const sx of [-0.55, 0.5]) g.add(mesh(rbox(0.06, 0.06, 0.4, 0.02), brass, x + sx * 1.6, y, 0.22, false));
            const t = towel(1.1 + Math.random() * 0.3, 1.5 + Math.random() * 0.5, towelC[Math.floor(Math.random() * 4)]); t.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.05, 0.32); g.add(t);
          }
          const bk = new THREE.Group(); bk.position.set(0.1, 0, 1.0); g.add(bk);            // a laundry basket with a towel in it
          bk.add(mesh(cyl(0.62, 0.52, 1.1, 18), mat(0xc9a77c, { r: 0.9 }), 0, 0.55, 0));
          bk.add(mesh(geo('basketRim', () => new THREE.TorusGeometry(0.62, 0.06, 8, 24)), mat(0xb08d63, { r: 0.9 }), 0, 1.1, 0, false)).rotation.x = Math.PI / 2;
          const tw = mesh(pillowGeo(1.0, 0.35, 0.9, 0.12, 0.35), mat(0xf8d4de, { r: 0.95, map: cottonTex() }), 0, 1.15, 0); tw.rotation.z = 0.2; bk.add(tw);
        },
        (g) => {      // shelves of bottles and folded towels, a stool below
          for (const y of [2.6, 3.9]) {
            g.add(mesh(rbox(2.6, 0.12, 0.6, 0.04), white, 0, y, 0.42));
            for (const sx of [-1, 1]) g.add(mesh(rbox(0.08, 0.3, 0.5, 0.02), brass, sx * 1.0, y - 0.2, 0.4, false));
          }
          const b1 = makeBottles(rng(91)); b1.g.scale.setScalar(0.7); b1.g.position.set(-0.6, 2.66, 0.45); g.add(b1.g);
          const b2 = makeBottles(rng(92)); b2.g.scale.setScalar(0.62); b2.g.position.set(0.55, 3.96, 0.45); g.add(b2.g);
          const t1 = makeTowels(rng(93), 2); t1.g.scale.setScalar(0.62); t1.g.position.set(0.75, 2.66, 0.42); g.add(t1.g);
          const st = new THREE.Group(); st.position.set(-0.3, 0, 1.1); g.add(st);
          st.add(mesh(cyl(0.48, 0.48, 0.14, 18), mat(0xf2b4c4, { r: 0.7 }), 0, 1.0, 0));
          for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28, l = mesh(cyl(0.04, 0.05, 1.0, 6), wood, Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); st.add(l); }
        },
        (g) => {      // a big plant in a pot
          const p = makeBigPlant(rng(94)); p.g.position.set(0, 0, 1.3); p.g.scale.setScalar(0.95); g.add(p.g);
        },
      ];
      // on the walls between the groups (official rooms dress the walls they show: study 2026-12-17): brass sconces with
      // frosted tulip shades, lit; small framed prints, a moon over a hill and a little boat, in the room's pastels
      const frost = mat(0xfff4e6, { e: 0xffe2b8, ei: 0.9, r: 0.3 }), PRINTS = [[0xbfd9e8, 0xfaf3e4, 0x9fc7a8], [0xf6d8de, 0xfffaf2, 0xe8a2b6], [0xd9e8d8, 0xfbf4ec, 0x9fd0e8]];
      const sconce = (g, x, y) => {
        g.add(mesh(rbox(0.26, 0.42, 0.06, 0.03), brass, x, y, 0.24, false));
        const arm = mesh(cyl(0.025, 0.025, 0.42, 6), brass, x, y + 0.02, 0.44, false); arm.rotation.x = Math.PI / 2; g.add(arm);
        g.add(mesh(geo('tulip', () => new THREE.CylinderGeometry(0.22, 0.1, 0.36, 14, 1, true)), frost, x, y + 0.2, 0.66, false));
        const h = glow(0xffd9a0, 1.8, 0.45); h.position.set(x, y + 0.22, 0.7); g.add(h);
      };
      const print = (g, x, y, w, h, k) => {
        const [bg, fg, ac] = PRINTS[k % PRINTS.length];
        g.add(mesh(rbox(w + 0.16, h + 0.16, 0.07, 0.02), wood, x, y, 0.25, false));
        g.add(mesh(rbox(w - 0.1, h - 0.1, 0.02, 0.005), mat(bg, { r: 0.9 }), x, y, 0.29, false));
        if (k % 2) { const m = mesh(geo('printMoon', () => new THREE.CircleGeometry(1, 24)), mat(fg, { r: 0.9 }), x + w * 0.12, y + h * 0.15, 0.302, false); m.scale.setScalar(Math.min(w, h) * 0.18); g.add(m);
          const hl = mesh(geo('printHill', () => new THREE.CircleGeometry(1, 24, 0, Math.PI)), mat(ac, { r: 0.9 }), x, y - h * 0.42, 0.305, false); hl.scale.set(w * 0.45, h * 0.3, 1); g.add(hl); }
        else { const sl = mesh(geo('printSail', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.5, 0); sh.lineTo(0, 0.9); sh.lineTo(0, 0); return new THREE.ShapeGeometry(sh); }), mat(fg, { r: 0.9 }), x - w * 0.05, y - h * 0.12, 0.302, false); sl.scale.setScalar(Math.min(w, h) * 0.5); g.add(sl);
          g.add(mesh(rbox(w * 0.42, h * 0.07, 0.01, 0.005), mat(ac, { r: 0.9 }), x + w * 0.02, y - h * 0.18, 0.305, false)); }
      };
      // the walls step in and out with the way (a room with corners, never far off): each length of wall stands a set
      // distance out from the part of the way beside it, and a short return wall closes each step
      const smp = []; for (let b = BATH - 2; b <= BW + 2; b += 0.2) { const p = this.posAt(b); smp.push([tOf(p.x, p.z), sOf(p.x, p.z)]); }
      const sAt = (tc, sgn) => { let lo = 1e9, hi = -1e9; for (const [t, sv] of smp) if (Math.abs(t - tc) < SEG * 0.5 + 5) { lo = Math.min(lo, sv); hi = Math.max(hi, sv); }
        if (lo > hi) { lo = sMin; hi = sMax; }
        let w = sgn > 0 ? hi + (winSide > 0 ? 7.5 : 6.5) : lo - (winSide < 0 ? 7.5 : 6.5);
        if (this.tub && sgn === winSide) { const tt = tOf(this.tub.g.position.x, this.tub.g.position.z); if (Math.abs(tt - tc) < SEG * 0.5 + 4) w = sgn > 0 ? Math.max(w, tubS + 4.6) : Math.min(w, tubS - 4.6); }
        return Math.round(w / 1.5) * 1.5; };
      let kit = 0;
      for (const sgn of [1, -1]) {
        const ry = Math.atan2(-nx * sgn, -nz * sgn), win = sgn === winSide;
        let prevS = null;
        for (let t = t0, i = 0; t < t1; t += SEG, i++) {
          const s = sAt(t + SEG / 2, sgn);
          const g = new THREE.Group(); g.position.set(A0.x + dx * (t + SEG / 2) + nx * s, Y, A0.z + dz * (t + SEG / 2) + nz * s); g.rotation.y = ry;
          g.add(mesh(rbox(SEG + 0.02, 0.3, 0.7, 0.04), trim, 0, H + 0.15, 0, false));
          if (win) {           // a low tiled sill, tall windows on it; a plant or a candle on the sill now and then
            g.add(mesh(rbox(SEG + 0.02, 1.3, 1.1, 0.04), mint, 0, 0.65, 0.1));
            g.add(mesh(rbox(SEG + 0.02, 0.12, 1.3, 0.04), trim, 0, 1.36, 0.15, false));
            const ww = makeWindowWall(SEG - 0.5, H - 1.75, { cols: 3, rows: 4, view: this.bathView }); ww.g.position.set(0, 1.4, -0.1); g.add(ww.g);
            if (i % 2 === 0) { const p = mesh(cyl(0.3, 0.24, 0.5, 14), mat(0xf6efe4), (r() - 0.5) * 3, 1.67, 0.35); g.add(p);
              for (let k = 0; k < 5; k++) { const lf = mesh(leafGeo(1, 0.5, 0.3, 0.25), mat(0x6aa95e, { side: THREE.DoubleSide, r: 0.55 }), p.position.x, 1.9, 0.35, false); lf.scale.setScalar(0.6); lf.rotation.set(0.45, k * 1.26, 0); g.add(lf); } }
          } else {
            g.add(mesh(rbox(SEG + 0.02, 1.6, 0.5, 0.04), mint, 0, 0.8, 0));
            g.add(mesh(rbox(SEG + 0.02, 0.14, 0.62, 0.04), trim, 0, 1.66, 0, false));
            g.add(mesh(rbox(SEG + 0.02, H - 1.6, 0.4, 0.04), plaster, 0, 1.6 + (H - 1.6) / 2, -0.05));
            g.add(mesh(rbox(SEG + 0.02, 0.22, 0.6, 0.04), base, 0, 0.11, 0, false));
            if (t > -SEG && t < Lr + SEG && i % 3 !== 2) { const k = kit++ % KIT.length; KIT[k](g); if (k !== 3) for (const sx of [-2.35, 2.35]) sconce(g, sx, 4.5); }
            else if (t > -SEG && t < Lr + SEG) { print(g, -1.2, 4.4, 1.5, 1.9, i); print(g, 1.15, 4.9, 1.1, 1.1, i + 1); sconce(g, 0, 6.3); }
          }
          keep('bath', g); this.bathRoom.push(g);
          if (prevS !== null && Math.abs(prevS - s) > 0.1) {      // the return wall between this length and the last
            const L = Math.abs(prevS - s), sm = (prevS + s) / 2, rg = new THREE.Group();
            rg.position.set(A0.x + dx * t + nx * sm, Y, A0.z + dz * t + nz * sm); rg.rotation.y = ry + Math.PI / 2;
            if (win) { rg.add(mesh(rbox(L + 0.5, 1.3, 1.1, 0.04), mint, 0, 0.65, 0)); const ww = makeWindowWall(Math.max(0.8, L - 0.3), H - 1.75, { cols: Math.max(1, Math.round(L / 2)), rows: 4, view: this.bathView }); ww.g.position.set(0, 1.4, 0); rg.add(ww.g); }
            else { rg.add(mesh(rbox(L + 0.4, 1.6, 0.5, 0.04), mint, 0, 0.8, 0)); rg.add(mesh(rbox(L + 0.4, H - 1.6, 0.4, 0.04), plaster, 0, 1.6 + (H - 1.6) / 2, 0)); }
            rg.add(mesh(rbox(L + 0.6, 0.3, 0.7, 0.04), trim, 0, H + 0.15, 0, false));
            keep('bath', rg); this.bathRoom.push(rg);
          }
          prevS = s;
        }
      }
      // (round 11, Jerry 2026-12-20: the turn toward the window must not show the unfinished floor beyond the room)
      // the far end of the room is closed by a wall too, with an open doorway where the way goes on into the wood
      const nSeg = Math.ceil((t1 - t0) / SEG), tEnd = t0 + nSeg * SEG, segS = [];
      for (let k = 0; k < nSeg; k++) { const tc = t0 + k * SEG + SEG / 2; segS.push([t0 + k * SEG, sAt(tc, -1), sAt(tc, 1)]); }
      { const te = tEnd, sL = segS[nSeg - 1][1], sR = segS[nSeg - 1][2]; let sd = 0;
        for (let b = BW - 2; b < BW + 12; b += 0.05) { const p = this.posAt(b); if (tOf(p.x, p.z) >= te) { sd = sOf(p.x, p.z); break; } }
        const DW = 3.6, ry = Math.atan2(-dx, -dz);
        for (const [a, b] of [[sL, sd - DW / 2], [sd + DW / 2, sR]]) {
          const L = b - a; if (L < 0.3) continue;
          const sm = (a + b) / 2, g = new THREE.Group(); g.position.set(A0.x + dx * te + nx * sm, Y, A0.z + dz * te + nz * sm); g.rotation.y = ry;
          g.add(mesh(rbox(L + 0.4, 1.6, 0.5, 0.04), mint, 0, 0.8, 0)); g.add(mesh(rbox(L + 0.5, 0.16, 0.66, 0.04), trim, 0, 1.68, 0, false));
          keep('bath', g); this.bathRoom.push(g);
        }
        // (cut low like a doll's house, the side the camera looks over: it never stands between the camera and the way;
        // the side walls step down to it in one tall cream post each)
        for (const sv of [sL, sR]) { const pg = mesh(rbox(0.7, H + 0.3, 0.7, 0.05), trim, A0.x + dx * te + nx * sv, Y + (H + 0.3) / 2, A0.z + dz * te + nz * sv, false); pg.rotation.y = ry; keep('bath', pg); this.bathRoom.push(pg); }
        for (const x of [-DW / 2 - 0.15, DW / 2 + 0.15]) { const pg = mesh(rbox(0.36, 1.9, 0.7, 0.04), trim, A0.x + dx * te + nx * (sd + x), Y + 0.95, A0.z + dz * te + nz * (sd + x), false); pg.rotation.y = ry; keep('bath', pg); this.bathRoom.push(pg); } }
      // round 14 (Jerry 2026-12-20: the bath can still be much better; it has no weight): the planet's red light falls in through
      // the windows and lies on the floor in long shafts, redder and further in as it comes; the room trembles on the beats,
      // plaster dust sifts down, cracks run out over the tiles; soap bubbles still drift up from the tub, carelessly
      { const BF = this.bathFx = { shafts: [], cracks: [], room: this.bathRoom.map(g => ({ g, y: g.position.y, x: g.position.x, z: g.position.z })) };
        const shT = canvasTex(64, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
          g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(W * 0.47, 0, W * 0.06, H); for (let y = 0; y < H; y += H / 4) g.fillRect(0, y, W, 3); });
        BF.shM = new THREE.MeshBasicMaterial({ map: shT, color: 0xff5a46, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
        const inX = -nx * winSide, inZ = -nz * winSide, sk = 0.35 * winSide;
        for (const [ta, lo, hi] of segS) { const sw = winSide > 0 ? hi : lo; for (let c = 0; c < 3; c++) {
          const tc = ta + SEG * (c + 0.5) / 3, L = 9, pl = new THREE.Mesh(new THREE.PlaneGeometry(SEG / 3 * 0.86, L).translate(0, -L / 2, 0), BF.shM); pl.rotation.x = -Math.PI / 2;
          const g = new THREE.Group(); g.add(pl); g.position.set(A0.x + dx * tc + nx * (sw - winSide * 1.1), Y + 0.03, A0.z + dz * tc + nz * (sw - winSide * 1.1)); g.rotation.y = Math.atan2(inX, inZ) + sk;
          keep('bath', g); BF.shafts.push(g); } }
        // cracks: dark branching lines on the tiles near the way, each opening on a beat as the planet nears
        const crT = canvasTex(256, 256, (g, W) => { const rr = rng(5858); g.strokeStyle = 'rgba(40,28,30,.95)'; g.lineCap = 'round';
          const br = (x, y, a, len, w) => { if (len < 6 || w < 0.4) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let i = 0; i < 5; i++) { a += (rr() - 0.5) * 0.7; px += Math.cos(a) * len / 5; py += Math.sin(a) * len / 5; g.lineTo(px, py); } g.stroke();
            br(px, py, a + (rr() - 0.5) * 1.2, len * 0.62, w * 0.7); if (rr() < 0.6) br(px, py, a + (rr() < 0.5 ? 1 : -1) * (0.6 + rr() * 0.6), len * 0.5, w * 0.6); };
          for (let k = 0; k < 5; k++) br(W / 2, W / 2, k / 5 * 6.28 + rr(), 40 + rr() * 30, 3.2); });
        const crM = new THREE.MeshBasicMaterial({ map: crT, transparent: true, depthWrite: false, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -3 });
        const cm = this.midline().filter(m => m.beat > 226.5 && m.beat < BW - 0.5);
        for (let i = 0; i < 16 && cm.length; i++) { const m = cm[Math.floor(r() * cm.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.6 + r() * 4.5, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat;
          const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), crM); c.rotation.set(-Math.PI / 2, 0, r() * 6.28); c.position.set(x, Y + 0.035, z); const S = 2.2 + r() * 2.6; c.userData.S = S; c.scale.setScalar(0.001);
          keep('bath', c); BF.cracks.push({ c, b: Math.max(226.5, m.beat - 2 - r() * 1.5), S }); }
        // plaster dust sifting down through the room
        { const n = this.low ? 220 : 480, pos = new Float32Array(n * 3), seed = []; for (let i = 0; i < n; i++) { const t = t0 + r() * (t1 - t0), sv = sMin - 6 + r() * (sMax - sMin + 12); seed.push([A0.x + dx * t + nx * sv, A0.z + dz * t + nz * sv, r() * 9, 0.4 + r() * 0.6, r() * 6.28]); }
          const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          const pts = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex(), color: 0xfff0e6, size: 0.18, transparent: true, opacity: 0, depthWrite: false })); pts.frustumCulled = false; keep('bath', pts); BF.dust = { pts, pos, seed }; }
        // soap bubbles from the tub
        if (this.tub) { const n = 46, im = new THREE.InstancedMesh(geo('bubble', () => new THREE.SphereGeometry(1, 16, 12)), new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.32, emissive: 0xffd8f0, emissiveIntensity: 0.12, depthWrite: false }), n);
          im.frustumCulled = false; const L = []; for (let i = 0; i < n; i++) L.push({ ph: r() * 6, sp: 0.25 + r() * 0.3, a: r() * 6.28, d: r() * 2.2, s: 0.08 + r() * 0.16, life: 5 + r() * 4 }); keep('bath', im); BF.bub = { im, L, T: this.tub.g.position.clone() }; } }
      // the tiled floor is cut to the room: exactly to the foot of each length of wall (no ragged cells sticking out past
      // them), and a clean slab face drops from under the walls into the dark; before the room (the ice) it is left as it was
      const RF = this.realFloor && this.realFloor[9];
      if (RF) {
        const [fl, fs] = RF, pos = fl.geometry.attributes.position.array, wbA = fl.geometry.attributes.aWb.array, P2 = [], W2 = [], U2 = [];
        const clip = (poly, f) => { const out = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], fa = f(A), fb = f(B);
          if (fa >= 0) out.push(A); if ((fa >= 0) !== (fb >= 0)) { const u = fa / (fa - fb); out.push([A[0] + (B[0] - A[0]) * u, A[1], A[2] + (B[2] - A[2]) * u]); } } return out; };
        const emit = (poly, w) => { for (let k = 1; k + 1 < poly.length; k++) for (const V of [poly[0], poly[k], poly[k + 1]]) { P2.push(V[0], V[1], V[2]); W2.push(w); U2.push(V[0] / 14, V[2] / 14); } };
        for (let k = 0; k < pos.length; k += 9) {
          const tri = [[pos[k], pos[k + 1], pos[k + 2]], [pos[k + 3], pos[k + 4], pos[k + 5]], [pos[k + 6], pos[k + 7], pos[k + 8]]], w = wbA[k / 3];
          const T = (V) => tOf(V[0], V[2]), S = (V) => sOf(V[0], V[2]);
          void S; const pre = clip(tri, (V) => t0 - T(V));               // the part before the room: as it was
          if (pre.length > 2) emit(pre, w);
        }
        const at = (t, sv) => [A0.x + dx * t + nx * sv, Y, A0.z + dz * t + nz * sv];
        for (const [ta, lo, hi] of segS) {                                 // the room itself, wall to wall, in 1.6 m tiles of its own
          const nt = Math.ceil(SEG / 1.6), ns = Math.ceil((hi - lo) / 1.6);
          for (let a = 0; a < nt; a++) for (let b = 0; b < ns; b++) {
            const tA = ta + SEG * a / nt, tB = ta + SEG * (a + 1) / nt, sA = lo + (hi - lo) * b / ns, sB = lo + (hi - lo) * (b + 1) / ns, c = at((tA + tB) / 2, (sA + sB) / 2);
            const w = waveBeat(c[0], c[2]), q = [at(tA, sA), at(tB, sA), at(tB, sB), at(tA, sB)];
            const up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) < 0;   // face up
            emit(up ? q : q.slice().reverse(), w);
          }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
        g.setAttribute('aWb', new THREE.Float32BufferAttribute(W2, 1)); g.computeVertexNormals(); fl.geometry.dispose(); fl.geometry = g;
        // the slab's old faces: only those before the room stay; new ones stand under every wall, the room's own outline
        const sp = fs.geometry.attributes.position.array, sw = fs.geometry.attributes.aWb.array, SP = [], SW = [];
        for (let k = 0; k < sp.length; k += 18) {
          let cx = 0, cz = 0; for (let m = 0; m < 6; m++) { cx += sp[k + m * 3]; cz += sp[k + m * 3 + 2]; }
          if (tOf(cx / 6, cz / 6) < t0 - 0.05) for (let m = 0; m < 18; m++) { SP.push(sp[k + m]); if (m % 3 === 0) SW.push(sw[(k + m) / 3]); }
        }
        const wbAt = (x, z) => waveBeat(x, z), face = (ta, sa, tb, sb) => {
          const a = [A0.x + dx * ta + nx * sa, A0.z + dz * ta + nz * sa], b = [A0.x + dx * tb + nx * sb, A0.z + dz * tb + nz * sb], w = wbAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          SP.push(a[0], Y, a[1], b[0], Y, b[1], b[0], -REALD, b[1], a[0], Y, a[1], b[0], -REALD, b[1], a[0], -REALD, a[1]); for (let m = 0; m < 6; m++) SW.push(w); };
        segS.forEach(([ta, lo, hi], k) => {
          face(ta, lo, ta + SEG, lo); face(ta + SEG, hi, ta, hi);
          if (k > 0) { const [, plo, phi] = segS[k - 1]; if (Math.abs(plo - lo) > 0.01) face(ta, plo, ta, lo); if (Math.abs(phi - hi) > 0.01) face(ta, hi, ta, phi); }
        });
        { const [, lo, hi] = segS[nSeg - 1]; face(tEnd, lo, tEnd, hi); }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); g2.setAttribute('aWb', new THREE.Float32BufferAttribute(SW, 1));
        g2.computeVertexNormals(); fs.geometry.dispose(); fs.geometry = g2; fs.material.side = THREE.DoubleSide;
      }
      this.bathWalls = wallS;
      this.bathGroups(r, Y, keep, (x, z) => { const t = tOf(x, z), sv = sOf(x, z); return sv < sAt(t, 1) - 1.6 && sv > sAt(t, -1) + 1.6; });
    }
    // the dead land the bath stands in: dark ground far below, black burnt trunks, broken hills, a broken tower
    const c0 = this.posAt(BATH - 1), c1 = this.posAt(BW + 1), cx = (c0.x + c1.x) / 2, cz = (c0.z + c1.z) / 2, GY = Y - 14;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(560, 560).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x45403c, roughness: 1 }));
    ground.position.set(cx, GY, cz); ground.receiveShadow = true; keep('bath', ground);
    const trunkG = geo('deadTrunk', () => shadeGeo(jitterGeo(new THREE.LatheGeometry([[1, 0], [0.92, 0.35], [0.8, 0.75], [0.62, 0.93], [0.34, 0.985], [0.12, 1.0], [0.01, 1.03]].map(([x, y]) => new THREE.Vector2(x, y)), 7), 0.1, 5801), 0.5, 1.0, 0.1));
    const stubG = geo('deadStub', () => new THREE.CylinderGeometry(0.14, 0.34, 1, 5).translate(0, 0.5, 0));
    const trunks = [], stubs = [], deadC = [0x141113, 0x1d1816, 0x262020, 0x110f10];
    for (const m of this.midline()) {
      if (m.beat < BATH - 1.5 || m.beat > BW + 2) continue;
      for (let t = 0; t < 3; t++) {
        if (r() > 0.55) continue;
        const sd = r() < 0.5 ? 1 : -1, lat = 18 + r() * r() * 44, x = m.x + PX * sd * lat + (r() - 0.5) * 5, z = m.z + PZ * sd * lat + (r() - 0.5) * 5;
        if (this.floorAt(x, z) || distToPath(P, x, z) < 18) continue;
        const R = 0.35 + r() * 0.45, H = 7 + r() * 14 + (lat - 18) * 0.18, lean = r() * 0.18, la = r() * 6.28;
        q.setFromEuler(e.set(Math.cos(la) * lean, r() * 6.28, Math.sin(la) * lean));
        trunks.push({ M: new THREE.Matrix4().compose(v.set(x, GY - 0.5, z), q, sv.set(R, H, R)), c: deadC[Math.floor(r() * 4)] });
        for (let k = 0, n = Math.floor(r() * 3.2); k < n; k++) {   // a few snapped limbs
          const at = 0.45 + r() * 0.45, len = 1.2 + r() * 3.2, ra = r() * 6.28, tilt = 0.6 + r() * 0.6;
          const base = new THREE.Vector3(0, at * H, 0).applyQuaternion(q).add(v.set(x, GY - 0.5, z));
          const qq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.cos(ra) * tilt, 0, Math.sin(ra) * tilt)));
          stubs.push({ M: new THREE.Matrix4().compose(base, qq, sv.set(R * 0.9, len, R * 0.9)), c: deadC[Math.floor(r() * 4)] });
        }
      }
    }
    const inst = (g, m, list) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, list.length)), c = new THREE.Color(); list.forEach((o, i) => { im.setMatrixAt(i, o.M); if (o.c !== undefined) im.setColorAt(i, c.set(o.c)); }); im.count = list.length; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; return im; };
    keep('bath', inst(trunkG, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 0.95 }), trunks));
    keep('bath', inst(stubG, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.95 }), stubs));
    this.deadTrunks = trunks.length;
    const hillM = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, roughness: 1 }), hills = [];
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * 6.28 + r() * 0.3, R = 70 + r() * 110, w = 16 + r() * 30, h = 10 + r() * 30;
      q.setFromEuler(e.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3));
      hills.push({ M: new THREE.Matrix4().compose(v.set(cx + Math.cos(a) * R, GY - h * 0.35, cz + Math.sin(a) * R), q, sv.set(w, h, w * (0.6 + r() * 0.5))), c: [0x2c2826, 0x34302c, 0x262321][i % 3] });
    }
    keep('bath', inst(geo('brokenHill', () => shadeGeo(jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.38, 5802).scale(1, 0.8, 1), 0.45, 1.0, 0.1)), hillM, hills));
    // the planet: straight on from the bath's last long run, high over the dead land (seen in the cut of bar 58)
    const kp = runAfter(229, BW, 1.5), pa = kp > 0 ? P[kp] : P[kt > 0 ? kt : 1], ph = this.posAt(pa.beat + 0.7), pu = faceOf(pa);
    const pdir = new THREE.Vector3(pu.ux + pu.fx * 0.18, 0, pu.uz + pu.fz * 0.18).normalize();
    // (round 11, Jerry 2026-12-20: no cutting away to the sky to show it; turn a little and see it through the window.)
    // So it is vast and low, half sunk behind the dead land, close enough to fill the top of the everyday picture
    // through the window wall, as the film's planet presses down on the hills
    const planet = this.planet = new THREE.Mesh(new THREE.SphereGeometry(270, 64, 40), planetMat());
    // (round 13, Jerry 2026-12-20: in the window nobody saw it, and it was ugly; no weight.) Now it is a real one, huge,
    // straight ahead of the everyday camera of bar 58 as it lowers its gaze over the window wall: it fills the top of
    // the picture over the wall and the dead land, its sides curving away in the corners, and through the bath it slowly
    // grows and comes down on the land
    { const C = this.camGuess(229.6, false), T = this.posAt(230.2), dx = T.x - C.x, dz = T.z - C.z, L = Math.hypot(dx, dz) || 1, D = 520;
      planet.position.set(C.x + dx / L * D, C.y - D * Math.tan(8 * Math.PI / 180), C.z + dz / L * D); planet.scale.setScalar(260 / 270);
      this.planetD = { x: dx / L, z: dz / L, C, D }; }
    planet.rotation.set(0.35, 0.6, -0.42); planet.renderOrder = -5; keep('bath', planet);
    this.planetAt = planet.position;
    // dark clouds banked under it, and a broken tower and black trunks standing up against it
    for (const [col, op, n, y0, dy, d0] of [[0x6e6874, 0.7, 12, 30, 40, 395], [0x3e3842, 0.92, 22, -4, 34, 330]]) {   // a paler bank behind, a dark one in front
      const cm = new THREE.SpriteMaterial({ map: cloudTex(), color: col, transparent: true, opacity: op, depthWrite: false, fog: false });
      for (let i = 0; i < n; i++) {
        const s = new THREE.Sprite(cm), off = (r() - 0.5) * 2.4, d = d0 + r() * 50, side = new THREE.Vector3(-pdir.z, 0, pdir.x);
        s.position.set(ph.x + pdir.x * d + side.x * off * 180, Y + y0 + r() * dy, ph.z + pdir.z * d + side.z * off * 180);
        s.scale.set(150 + r() * 150, 55 + r() * 50, 1); s.renderOrder = -4; keep('bath', s);
      }
    }
    // a few very tall thin burnt trunks between the line and the planet, standing up across it (the film's cut: long
    // black poles crossing the planet's face); placed from where the planet shot's camera stands, by angle and height
    const poleM = new THREE.MeshStandardMaterial({ color: 0x171415, vertexColors: true, flatShading: true, roughness: 0.95, fog: false });   // black against the sky, however far
    const cam0 = { x: ph.x - pdir.x * 7, z: ph.z - pdir.z * 7 }, sideP = new THREE.Vector3(-pdir.z, 0, pdir.x);
    this.planetPoles = 0;
    for (const [deg, d, el, R] of [[-25, 50, 30, 0.55], [-13, 78, 22, 0.5], [-3, 105, 12, 0.6], [6, 95, 33, 1.35], [16, 120, 26, 0.8]]) {
      const a = deg * Math.PI / 180, x = cam0.x + (pdir.x * Math.cos(a) + sideP.x * Math.sin(a)) * d, z = cam0.z + (pdir.z * Math.cos(a) + sideP.z * Math.sin(a)) * d;
      if (this.floorAt(x, z) || distToPath(P, x, z) < 12) continue;
      const H = 2.6 + d * Math.tan(el * Math.PI / 180) + 14.5, pole = new THREE.Mesh(trunkG, poleM);
      pole.position.set(x, GY - 0.5, z); pole.scale.set(R, H, R); pole.rotation.set((r() - 0.5) * 0.12, r() * 6.28, (r() - 0.5) * 0.12);
      pole.castShadow = false; keep('bath', pole); this.planetPoles++;
    }
    // the broken buildings: dark, standing low on the right as in the film's cut (not lost in the haze: no fog on them)
    const towerM = new THREE.MeshStandardMaterial({ color: 0x302b2d, roughness: 1, flatShading: true, fog: false });
    for (const [off, d, H, W] of [[0.45, 110, 36, 10], [-0.34, 140, 30, 7]]) {
      const g = new THREE.Group(), side = new THREE.Vector3(-pdir.z, 0, pdir.x);
      g.position.set(ph.x + pdir.x * d + side.x * off * d, GY - 2, ph.z + pdir.z * d + side.z * off * d);
      g.add(mesh(rbox(W, H, W, 0.3), towerM, 0, H / 2, 0, false));
      g.add(mesh(rbox(W * 0.55, H * 0.22, W * 0.7, 0.2), towerM, W * 0.2, H + H * 0.11 - 0.5, -W * 0.1, false));   // a broken upper storey, set off to one side
      for (let k = 0; k < 4; k++) { const b = mesh(rbox(W * (0.35 + r() * 0.3), 4 + r() * 8, W * (0.35 + r() * 0.3), 0.2), towerM, (r() - 0.5) * W * 0.6, H + 1 + r() * 3, (r() - 0.5) * W * 0.6, false); b.rotation.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5); g.add(b); }
      g.rotation.z = (r() - 0.5) * 0.12; keep('bath', g);
    }

    // ---- the black-and-white wood: bare black trees, small ones close by the way, big ones further out; boxes hanging at
    // their twig ends light up near to far just before the line comes (the film: out of nothing)
    const TV = []; for (let k = 0; k < 8; k++) TV.push(bareTree(rng(6100 + k), 10));
    const byV = TV.map(() => []), boxes = [];
    let acc = 0;
    for (const m of this.midline()) {
      if (m.beat < BW - 0.3 || m.beat > DUSK - 0.2) continue;
      if ((acc += 1) < 1.8) continue; acc = r() * 1.2;
      for (let t = 0; t < 2; t++) {
        const sd = r() < 0.5 ? 1 : -1, near = t === 0 && r() < 0.55, lat = near ? 3.0 + r() * 3.5 : 6.5 + r() * 17;
        const x = m.x + PX * sd * lat + (r() - 0.5) * 1.5, z = m.z + PZ * sd * lat + (r() - 0.5) * 1.5, bn = beatNear(P, x, z);
        const H = near ? 3.0 + r() * 2.4 : 5 + (lat - 6.5) * 0.5 + r() * 3, R = 0.2 + H * 0.024;
        if (bn < BW - 0.3 || bn > DUSK + 0.5) continue;
        if (!this.fits(x - R, x + R, z - R, z + R, { b0: bn - 6, b1: bn + 6, floor: false })) continue;
        if (!this.clearView(x, z, R, H * 0.5, bn, H * 0.3)) continue;
        this.boxes.push({ x0: x - R, x1: x + R, z0: z - R, z1: z + R });
        const vi = Math.floor(r() * TV.length), s = H / 10;
        const M = new THREE.Matrix4().compose(v.set(x, Y - 0.05, z), q.setFromEuler(e.set((r() - 0.5) * 0.08, r() * 6.28, (r() - 0.5) * 0.08)), sv.set(s, s, s));
        byV[vi].push({ M });
        const tips = TV[vi].tips, nb = near ? (r() < 0.55 ? 1 : 0) : 1 + Math.floor(r() * 2.6);
        for (let i = 0; i < nb; i++) {
          const tp = tips[Math.floor(r() * tips.length)].clone().applyMatrix4(M), S = (0.3 + r() * 0.28) * (0.75 + s * 0.5);
          boxes.push({ x: tp.x, y: tp.y - S * 0.5, z: tp.z, S, red: r() < 0.13, ry: r() * 1.6, tilt: (r() - 0.5) * 0.5,
            when: Math.max(BW + 0.04 + r() * 0.25 + lat * 0.012, bn - 2.5 + lat * 0.05 - r() * 0.4) });     // near ones first
        }
      }
    }
    TV.forEach((t, vi) => { if (byV[vi].length) keep('bw', inst(t.geo, black, byV[vi])); });
    this.bwTrees = byV.reduce((s, l) => s + l.length, 0);
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.5 });
    const rm = new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0xff1428, emissiveIntensity: 1.5, roughness: 0.5 });
    this.bwBoxes = [[boxes.filter(b => !b.red), wm], [boxes.filter(b => b.red), rm]].map(([L, m]) => { const im = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.07), m, Math.max(1, L.length)); im.count = L.length; im.frustumCulled = false; im.castShadow = true; keep('bw', im); return [L, im]; });
    this.bwBoxUpdate(-1e9, true);
    // dark grey cubes floating among the trunks, turning slowly; one big red one (the film, bar 61.2)
    const cubes = this.bwCubes = [];
    let acc2 = 0;
    for (const m of this.midline()) {
      if (m.beat < BW + 0.8 || m.beat > DUSK - 1) continue;
      if ((acc2 += 1) < 6) continue; acc2 = r() * 3;
      const sd = r() < 0.5 ? 1 : -1, lat = 4.5 + r() * 10, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat, S = 1.1 + r() * 1.6, y0 = 3.2 + r() * 4, bn = beatNear(P, x, z);
      if (!this.clearView(x, z, S * 0.8, y0 + S, bn)) continue;
      cubes.push({ x, y0: Y + y0, z, S, ry: r() * 6, rx: r() * 6, sp: 0.12 + r() * 0.2, ph: r() * 6, red: false });
    }
    for (const b of [242.5, 241.5, 243.5]) {           // the big red cube, beside the way on its far side
      const p = this.posAt(b), lat = 8.5, x = p.x + 0.633 * lat - 0.774 * 3, z = p.z + 0.774 * lat + 0.633 * 3;
      if (distToPath(P, x, z) < 6 || !this.clearView(x, z, 2.4, 9, b)) continue;
      cubes.push({ x, y0: Y + 5.5, z, S: 3.4, ry: 0.4, rx: 0.3, sp: 0.08, ph: 0, red: true }); break;
    }
    const gcm = new THREE.MeshStandardMaterial({ color: 0x6a6a6c, roughness: 0.7 }), rcm = new THREE.MeshStandardMaterial({ color: 0xff2030, emissive: 0xc0101c, emissiveIntensity: 0.9, roughness: 0.5 });
    this.bwCubeMs = [[cubes.filter(c => !c.red), gcm], [cubes.filter(c => c.red), rcm]].map(([L, m]) => { const im = new THREE.InstancedMesh(rboxLite(1, 1, 1, 0.05), m, Math.max(1, L.length)); im.count = L.length; im.frustumCulled = false; im.castShadow = true; keep('bw', im); return [L, im]; });
    // pale ground all round the road (no edge to the world here), and the pillar of light, up ahead on the far side
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa2a29e, roughness: 1 }));
    const bc = this.posAt((BW + DUSK) / 2); bp.position.set(bc.x, Y - 0.07, bc.z); bp.receiveShadow = true; keep('bw', bp);
    // (the high camera sees a standing thing whole only near the way: it stands close enough to rise out of the picture)
    found: for (const b of [240, 241, 239, 242, 238]) for (const [fw, rt] of [[10, 9], [10, -9], [12, 11], [12, -11], [8, 12], [8, -12]]) {
      const p = this.posAt(b), x = p.x + 0.633 * fw - 0.774 * rt, z = p.z + 0.774 * fw + 0.633 * rt;
      if (distToPath(P, x, z) < 8) continue;
      this.bwPillar = new THREE.Vector3(x, Y, z); break found;
    }

    // ---- her room at dusk: the bed beside the last long run, the bear on it, the blue window behind it
    const kd = runAfter(DUSK, this.endBeat, 3);
    if (kd > 0) {
      const a = P[kd], f = faceOf(a), bed = makeBed(), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
      bed.g.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x3b3434) o.material = brass; });   // brass rails (the film)
      const lat = HALF + GAP + 0.8 + bed.d / 2;
      for (const al of [1.7, 2.1, 2.6, 1.3]) {
        const x = a.x + f.ux * al * MPB + f.fx * lat, z = a.z + f.uz * al * MPB + f.fz * lat;
        if (this.put(bed, x, z, f.ry, { gap: 0.8 })) break;
      }
      if (bed.box) {
        keep('dusk', bed.g); this.duskBed = { x: bed.g.position.x, z: bed.g.position.z, fx: f.fx, fz: f.fz, ux: f.ux, uz: f.uz };
        const bear = makeBear(); bear.g.position.set(-2.6, 2.05, 0.9); bed.g.add(bear.g); this.duskBear = bear;     // on the bed, facing the way
        const tab = makeTablet(); tab.position.set(-0.2, 2.62, 2.2); tab.rotation.y = 0.5; bed.g.add(tab);
        const T = bed.g.position;
        for (const extra of [bed.d / 2 + 1.6, bed.d / 2 + 2.6]) {   // the tall window behind it, full of blue light, a pink cushioned seat under it
          const ww = makeWindowWall(11, 10, { frame: 0xe9e2ee, glass: 0xc4d4ff, glow: 0x8fb0ff, cols: 5, rows: 5 }), x = T.x + f.fx * extra, z = T.z + f.fz * extra;
          if (!this.put(ww, x, z, f.ry, { gap: 0.8, floor: false })) continue;
          keep('dusk', ww.g); this.duskWin = ww;
          const seat = mesh(pillowGeo(10.6, 0.7, 1.6, 0.2, 0.3), mat(0xf3c8d6, { r: 0.95, map: cottonTex() }), 0, 0.85, 1.05); ww.g.add(seat);
          for (const sx of [-3.2, 2.8]) { const c = mesh(pillowGeo(1.7, 1.2, 0.5, 0.45), mat(sx < 0 ? 0xffffff : 0xf6d2dc, { r: 0.95 }), sx, 1.6, 1.05); c.rotation.set(-0.25, 0, 0.12); ww.g.add(c); }
          const curtM = mat(0xd88fa8, { op: 0.9, side: THREE.DoubleSide, r: 0.95 });
          for (const sx of [-1, 1]) { const c = new THREE.Mesh(geo('duskCurtain', () => { const q2 = new THREE.PlaneGeometry(1.8, 10.2, 10, 1), p = q2.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 6) * 0.18); q2.translate(0, 5.1, 0); q2.computeVertexNormals(); return q2; }), curtM); c.position.set(sx * 6.2, 0, 0.6); ww.g.add(c); }
          const lightM = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x6f90ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
          for (const [px, pz, sx, sz] of [[-2.5, 7, 7, 5], [2.8, 9.5, 6, 4.5]]) { const l = new THREE.Mesh(geo('lightPatch', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), lightM); l.position.set(px, 0.04, pz); l.scale.set(sx, 1, sz); ww.g.add(l); }   // the window's light on the floor
          break;
        }
        // drawers with books stacked on top and a brass lamp, past the foot of the bed
        for (const al of [4.4, 5.0, 3.8]) {
          const ch = makeChest(r), x = a.x + f.ux * al * MPB + f.fx * (HALF + GAP + 2.2), z = a.z + f.uz * al * MPB + f.fz * (HALF + GAP + 2.2);
          if (!this.put(ch, x, z, f.ry, { gap: 0.8 })) continue;
          keep('dusk', ch.g);
          const bk = makeBooks(r); bk.g.position.set(-0.4, ch.h, 0); ch.g.add(bk.g);
          const lp = makeLamp(r, 0.8); lp.g.position.set(0.9, ch.h, 0); ch.g.add(lp.g); lp.react(); break;
        }
      }
    }
    // the room's walls round the rest of it: tall windows of blue light and bookcases, out at the edges (not behind
    // the camera's last shot)
    const books = [], shotLine = [];
    if (this.duskBed) { const B = this.duskBed, ax = B.x + B.fx * 1.5 + B.ux * 1.5, az = B.z + B.fz * 1.5 + B.uz * 1.5;   // (main.js duskPose)
      for (const [bk, al, go] of [[19, -4, 0], [25, -3, 0], [19, -4, 10], [25, -3, 20]]) shotLine.push([ax - B.fx * bk + B.ux * (al + go / 2), az - B.fz * bk + B.uz * (al + go / 2), ax + B.ux * go, az + B.uz * go]); }
    const inShot = (x, z) => shotLine.some(([x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), -0.4, 1); return Math.hypot(x0 + dx * t - x, z0 + dz * t - z) < 9; });
    let acc3 = 0, n3 = 0;
    for (const m of this.midline()) {
      if (m.beat < DUSK + 0.2 || m.beat > DUSK + 6.5) continue;
      if ((acc3 += 1) < 5) continue; acc3 = 0;
      for (const sd of [1, -1]) {
        const lat = 13.4 + r() * 1.2, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat;
        if (distToPath(P, x, z) < 8 || inShot(x, z)) continue;
        const g = new THREE.Group(), H = 7 + r() * 2;
        if ((n3++ + (sd > 0 ? 1 : 0)) % 2) { buildCase(g, r, 4.2, H, 1.3, books); const cream = mat(0xe6dccf, { r: 0.7 }), cream2 = mat(0xd6cabb, { r: 0.7 }); g.traverse(o => { if (o.isMesh) o.material = o.material === mat(COL.woodDark) ? cream2 : cream; }); }
        else { const ww = makeWindowWall(4.4, H + 1, { frame: 0xe9e2ee, glass: 0xc4d4ff, glow: 0x8fb0ff, cols: 2, rows: 4 }); g.add(ww.g); }
        g.position.set(x, Y, z); g.rotation.y = sd > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;
        g.traverse(o => { if (o.isMesh) o.castShadow = false; });
        keep('dusk', g);
      }
    }
    if (books.length) keep('dusk', bookInstances(books));
  }
  // bars 59-62: the boxes in the trees light up (scale up out of nothing with a little overshoot), near ones first
  bwBoxUpdate(beat, all = false) {
    if (!this.bwBoxes) return;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), POP = 0.3;
    for (const [L, im] of this.bwBoxes) {
      let dirty = false;
      L.forEach((b, i) => {
        const p = (beat - b.when) / POP, st = p <= 0 ? 0 : p >= 1 ? 2 : 1;
        if (!all && st === b.st && st !== 1) return; b.st = st;
        const k = st === 0 ? 0.0001 : st === 2 ? 1 : Math.max(0.0001, ease.back(p));
        M.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.tilt, b.ry, b.tilt * 0.5)), s.setScalar(b.S * k)); im.setMatrixAt(i, M); dirty = true;
      });
      if (dirty) im.instanceMatrix.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ bars 65-68 (round 12; the film, bars 65-68):
  // 65.1 her room is a glass box afloat in a pale blue sky, white clouds below (and again small and far, on a white
  // plinth); 65.3 the tablet shows a street drawn in fine blue lines on white, more of it drawn as it goes (post 'sketch',
  // things drawn in a little ahead of the line, near ones first); 67 the drawing is covered by cyan pixels, near ones
  // first, which blow away and leave the street real: a quiet residential street on a clear afternoon, low houses with
  // tiled roofs, block walls, utility poles with their wires across the sky, a vending machine, the light pillar far down it.
  tabletSet() {
    if (SKY > this.endBeat - 2) return;
    const P = this.P, r = rng(6565), Y = CLIFFY, O = this.realObjs;
    const keep = (zn, o) => { o.visible = false; this.root.add(o); O[zn].push(o); return o; };
    const runAfter = (b0, b1, min) => { for (let k = 1; k < P.length - 1; k++) if (P[k].beat >= b0 && P[k].beat < b1 && P[k + 1].beat - P[k].beat >= min) return k; return -1; };
    // ---- the glass box: her room in the sky, beside the first long run after the change, on the side away from the camera
    const kb = runAfter(SKY, DRAW + 1, 1.5);
    if (kb > 0) {
      const a = P[kb], ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux, fx = a.dir === 'A' ? 0 : 1, fz = a.dir === 'A' ? 1 : 0;   // (+x or +z: away from the camera)
      const S0 = 10.5, Hb0 = 7.4, GBS = 0.58, g = new THREE.Group(), B = UNITB();   // built at room size, shown small: a toy of her room (the film, bar 66.3)
      const box = (w, h, d, m, x, y, z, cast = true) => { const o = mesh(B, m, x, y, z, cast); o.scale.set(w, h, d); g.add(o); return o; };
      box(S0 + 0.8, 0.55, S0 + 0.8, mat(0xf6f8fb, { r: 0.6 }), 0, -0.55, 0);                    // the white plinth it stands on
      box(S0, 0.12, S0, mat(0xf3c8d6, { r: 0.95, map: cottonTex() }), 0, 0, 0, false);         // a pink rug for a floor
      const fm = mat(0xffffff, { r: 0.4, e: 0xffffff, ei: 0.5 }), E = 0.16;
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(E, Hb0, E, fm, x * S0 / 2, 0, z * S0 / 2, false);
      for (const y of [0, Hb0]) { box(S0, E, E, fm, 0, y, -S0 / 2, false); box(S0, E, E, fm, 0, y, S0 / 2, false); box(E, E, S0, fm, -S0 / 2, y, 0, false); box(E, E, S0, fm, S0 / 2, y, 0, false); }
      const gm = mat(0xe8f4ff, { unique: true, op: 0.13, r: 0.05, m: 0.2, side: THREE.DoubleSide, dw: false });
      for (const [x, z, ry] of [[0, -S0 / 2, 0], [0, S0 / 2, 0], [-S0 / 2, 0, Math.PI / 2], [S0 / 2, 0, Math.PI / 2]]) { const pn = mesh(geo('gbPane', () => new THREE.PlaneGeometry(S0, Hb0).translate(0, Hb0 / 2, 0)), gm, x, 0, z, false); pn.rotation.y = ry; pn.renderOrder = 3; g.add(pn); }
      const tp = mesh(geo('gbTop', () => new THREE.PlaneGeometry(S0, S0).rotateX(-Math.PI / 2)), gm, 0, Hb0, 0, false); tp.renderOrder = 3; g.add(tp);
      const bed = makeBed(), brass = mat(COL.brass, { r: 0.3, m: 0.7 });
      bed.g.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x3b3434) o.material = brass; });
      bed.g.position.set(-1.0, 0.06, -2.1); bed.g.scale.setScalar(0.62); g.add(bed.g);   // (the bed is built at the opening's scale)
      { const ch = makeChest(r); ch.g.position.set(-3.4, 0.06, 3.4); ch.g.rotation.y = Math.PI; g.add(ch.g); const bk = makeBooks(r); bk.g.position.set(-0.4, ch.h, 0); ch.g.add(bk.g); }   // her drawers, books on top
      for (const [x, z, c] of [[2.6, 2.4, 0xf6d2dc], [3.6, 1.6, 0xffffff], [1.4, 3.4, 0xf3c8d6]]) { const cu = mesh(pillowGeo(1.1, 0.8, 0.35, 0.35), mat(c, { r: 0.95 }), x, 0.3, z); cu.rotation.set(-0.3, r() * 3, 0.1); g.add(cu); }   // cushions on the rug
      const bear = makeBear(); bear.g.position.set(-2.6, 2.05, 0.9); bed.g.add(bear.g);
      const tab = makeTablet(); tab.position.set(-0.2, 2.62, 2.2); tab.rotation.y = 0.5; bed.g.add(tab);
      for (const [x, z, L] of [[1.6, 1.4, 1.6], [2.4, -1.2, 2.1]]) {                     // two small amber lamps hanging from the glass roof
        g.add(mesh(cyl(0.012, 0.012, L, 5), mat(0x2a2422), x, Hb0 - L / 2, z, false));
        g.add(sc(mesh(sphere(14), mat(0xffe2b0, { e: 0xffb85a, ei: 1.3, r: 0.25 }), x, Hb0 - L - 0.18, z, false), 0.2));
        const h = glow(0xffc27a, 1.8, 0.5); h.position.set(x, Hb0 - L - 0.18, z); g.add(h);
      }
      g.traverse(o => { if (o.isMesh) o.castShadow = false; });
      const S = S0 * GBS, Hb = Hb0 * GBS;
      // out to one side of where the way is heading (the way zigzags along a line; the box stands well off that line, ahead)
      const q0 = this.posAt(SKY - 1), q1 = this.posAt(DRAW + 3); let gx = q1.x - q0.x, gz = q1.z - q0.z; const gl = Math.hypot(gx, gz); gx /= gl; gz /= gl;
      const h0 = this.posAt(SKY + 0.6);
      found: for (const [ahead, side] of [[13, 10], [13, -10], [15, 12], [15, -12], [11, 13], [11, -13], [18, 14], [18, -14]]) {
        const x = h0.x + gx * ahead - gz * side, z = h0.z + gz * ahead + gx * side;
        if (!this.fits(x - S / 2 - 0.4, x + S / 2 + 0.4, z - S / 2 - 0.4, z + S / 2 + 0.4, { b0: SKY - 4, b1: DRAW + 8 }) || !this.clearView(x, z, S * 0.62, Hb, SKY + 1.5, 0, [], 2.5)) continue;
        g.position.set(x, Y, z); g.rotation.y = Math.atan2(-gx, -gz) + 0.5; g.scale.setScalar(GBS); keep('sky', g);
        this.boxes.push({ x0: x - S / 2 - 0.4, x1: x + S / 2 + 0.4, z0: z - S / 2 - 0.4, z1: z + S / 2 + 0.4 });
        this.glassBox = g; break found;
      }
    }
    // soft white clouds drifting at the floor's edges and below it, all round (the film: the box afloat in a pale sky)
    { const cm = new THREE.SpriteMaterial({ map: cloudTex(), color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, fog: true });
      for (let k = 0; k < 26; k++) { const bt = SKY - 1 + r() * (DRAW - SKY + 3), p = this.posAt(bt), sd = r() < 0.5 ? 1 : -1, lat = 16 + r() * 30;
        const x = p.x + 0.707 * sd * lat * -1 + (r() - 0.5) * 10, z = p.z + 0.707 * sd * lat + (r() - 0.5) * 10;
        if (this.floorAt(x, z)) continue;
        const c = new THREE.Sprite(cm); c.position.set(x, Y - 3 - r() * 7, z); const S2 = 14 + r() * 20; c.scale.set(S2, S2 * 0.45, 1); keep('sky', c); }
      // (round 19 pass 2) wisps of cloud lying low over the glass floor itself, off the way: the floor read as a tiled hall,
      // not a floor in the sky
      const wm = new THREE.SpriteMaterial({ map: cloudTex(), color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: true });
      for (let k = 0, t = 0; k < 16 && t < 80; t++) { const bt = SKY - 0.6 + r() * (DRAW - SKY + 2), p = this.posAt(bt), sd = r() < 0.5 ? 1 : -1, lat = 3.2 + r() * 10;
        const x = p.x - 0.707 * sd * lat, z = p.z + 0.707 * sd * lat;
        if (distToPath(P, x, z, SKY - 3, DRAW + 4) < 2.8) continue;
        const c = new THREE.Sprite(wm); c.position.set(x, Y + 0.25 + r() * 0.9, z); const S2 = 5 + r() * 5; c.scale.set(S2, S2 * 0.32, 1); keep('sky', c); k++; } }
    // ---- the street: an axis down the middle of the way's zigzag, houses in their lots either side of it
    const b0 = DRAW - 1.2, b1 = Math.min(this.endBeat - 1, WASHI + 1.5);
    const pa = this.posAt(b0), pb = this.posAt(b1); let ax = pb.x - pa.x, az = pb.z - pa.z; const AL = Math.hypot(ax, az); ax /= AL; az /= AL;
    const nx = -az, nz = ax, uOf = (x, z) => (x - pa.x) * ax + (z - pa.z) * az, vOf = (x, z) => (x - pa.x) * nx + (z - pa.z) * nz;
    const at = (u, v) => ({ x: pa.x + ax * u + nx * v, z: pa.z + az * u + nz * v });
    const smp = []; for (let b = b0 - 1; b <= b1 + 1; b += 0.1) { const p = this.posAt(b); smp.push([uOf(p.x, p.z), vOf(p.x, p.z), b]); }
    const lane = (u0, u1, sd) => { let m = sd > 0 ? -1e9 : 1e9, bt = null; for (const [u, v, b] of smp) if (u > u0 - 2 && u < u1 + 2) { m = sd > 0 ? Math.max(m, v) : Math.min(m, v); if (bt === null || Math.abs(u - (u0 + u1) / 2) < Math.abs(bt[0] - (u0 + u1) / 2)) bt = [u, b]; } return { v: m, b: bt ? bt[1] : b0 }; };
    const objs = this.streetObjs = [], ryF = (sd) => Math.atan2(-nx * sd, -nz * sd);      // a front (local +z) facing the street from side sd
    const add = (o, u, b, lead = 3.4) => { o.userData.grows = true; o.userData.show = Math.max(DRAW - 0.4, b - lead - r() * 0.5); o.userData.sy = o.scale.y; o.userData.u = u; o.visible = false; this.root.add(o); O.street.push(o); objs.push(o); return o; };
    const poles = { 1: [], [-1]: [] };
    for (const sd of [1, -1]) {
      let u = -4 + r() * 3, nextPole = 2 + r() * 6;
      while (u < AL + 6) {
        const two = r() < 0.75, W = 5.6 + r() * 3.4, D = 6 + r() * 2.4, L = lane(u, u + W, sd), setback = 3.0 + r() * 0.6;
        const vW = L.v + sd * setback, vC = vW + sd * (1.2 + D / 2 + 0.55), c = at(u + W / 2, vC);
        let placed = false;
        for (const tw of two ? [true, false] : [false]) {
          const Hh = tw ? 7.6 : 4.9;
          if (!this.clearView(c.x, c.z, Math.max(W, D) * 0.45, Hh, L.b, 0, [], 2)) continue;
          const h = makeHouse(r, W, D, tw); h.g.position.set(c.x, Y, c.z); h.g.rotation.y = ryF(sd); add(h.g, u + W / 2, L.b); placed = true; break;
        }
        const wc = at(u + W / 2, vW);
        { const lc = at(u + W / 2, vW + sd * (D + 4.5) / 2), lot = mesh(UNITB(), mat(placed ? 0xd2cbbd : 0xaaa395, { r: 0.95 }), lc.x, Y - 0.02, lc.z, false);   // the lot: paved or gravel, a step up from the street
          lot.scale.set(W + 0.6, 0.14, D + 4.5); lot.rotation.y = ryF(sd); add(lot, u + W / 2, L.b, 3.8); }
        if (placed) { const bw = makeBlockWall(r, W + 0.6, true); bw.g.position.set(wc.x, Y, wc.z); bw.g.rotation.y = ryF(sd); add(bw.g, u + W / 2, L.b);
          if (r() < 0.45) { const t = makeGardenTree(r), tc = at(u + W * (0.15 + r() * 0.7), vW + sd * 0.9); if (this.clearView(tc.x, tc.z, 1.0, t.h, L.b, 0, [], 2)) { t.g.position.set(tc.x, Y, tc.z); add(t.g, u + W / 2, L.b); } } }
        else if (r() < 0.6) {          // an empty lot: a vending machine by the street, a low wall behind it
          const vm = makeVending(r), vc = at(u + W / 2, vW - sd * 0.1); vm.g.position.set(vc.x, Y, vc.z); vm.g.rotation.y = ryF(sd); add(vm.g, u + W / 2, L.b);
          this.boxes.push({ x0: vc.x - 0.6, x1: vc.x + 0.6, z0: vc.z - 0.6, z1: vc.z + 0.6 });
        }
        if (u + W / 2 > nextPole) {    // a pole at the edge of the street
          const pc = at(u + W / 2, vW - sd * 0.45), pl = makePole(r);
          if (this.clearView(pc.x, pc.z, 0.3, 9.4, L.b, 0, [], 2)) { pl.g.position.set(pc.x, Y, pc.z); pl.g.rotation.y = ryF(sd); add(pl.g, u + W / 2, L.b, 3.8); poles[sd].push({ g: pl.g, arms: pl.arms, u: u + W / 2, b: L.b }); }
          nextPole = u + W / 2 + 12 + r() * 6;
        }
        if (BLEND.stop && r() < 0.6) {    // (round 13, Jerry: the street's iconic things) a sign, a corner mirror or a post box at the street's edge
          const kind = ['stop', 'mirror', 'bluesign', 'postbox', 'mirror', 'stop'][Math.floor(r() * 6)], sg = blendModel(kind), H2 = kind === 'postbox' ? 1.6 : 3.4;
          const pc = at(u + W * (r() < 0.5 ? 0.12 : 0.88), vW - sd * 0.42);
          if (this.clearView(pc.x, pc.z, 0.45, H2, L.b, 0, [], 2) && !poles[sd].some(p => Math.hypot(p.g.position.x - pc.x, p.g.position.z - pc.z) < 2)) { (this.streetSigns = (this.streetSigns || 0) + 1); sg.position.set(pc.x, Y, pc.z); sg.rotation.y = ryF(sd) + (r() - 0.5) * 0.5; add(sg, u + W / 2, L.b, 3.6);
            this.boxes.push({ x0: pc.x - 0.3, x1: pc.x + 0.3, z0: pc.z - 0.3, z1: pc.z + 0.3 }); }
        }
        if (placed && BLEND.ac && r() < 0.5) {   // an air-conditioner unit in the yard by the house
          const ag = blendModel('ac'), acp = at(u + W * (r() < 0.5 ? 0.15 : 0.85), vW + sd * 0.75);
          ag.position.set(acp.x, Y, acp.z); ag.rotation.y = ryF(sd); add(ag, u + W / 2, L.b, 3.6);
        }
        u += W + 0.5 + r() * 1.2;
      }
    }
    // manhole covers in the road, now and then
    if (BLEND.manhole) for (let u = 6 + r() * 6; u < AL; u += 11 + r() * 9) {
      const L = lane(u, u + 1, 1), L2 = lane(u, u + 1, -1); if (Math.abs(L.v) > 1e8 || Math.abs(L2.v) > 1e8) continue;
      const mc = at(u, (L.v + L2.v) / 2 + (r() - 0.5) * 2);
      const mh = blendModel('manhole'); mh.position.set(mc.x, Y + 0.004, mc.z); mh.rotation.y = r() * 6; mh.traverse(o => { o.castShadow = false; }); add(mh, u, L.b, 3.8);
    }
    // the wires: along each side from pole to pole, sagging, and now and then one across the street overhead
    const wpts = [], wireM = new THREE.LineBasicMaterial({ color: 0x2a2a2e, fog: true });
    const armW = (pl, k) => { const [lx, ly] = pl.arms[k]; const v = new THREE.Vector3(lx, ly, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), pl.g.rotation.y); return new THREE.Vector3(pl.g.position.x + v.x, Y + ly, pl.g.position.z + v.z); };
    const span = (A, Bv, sag) => { const n = 12; let prev = A; for (let i = 1; i <= n; i++) { const t = i / n, q = new THREE.Vector3().lerpVectors(A, Bv, t); q.y -= sag * 4 * t * (1 - t); wpts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q; } };
    const wireGroups = [];
    for (const sd of [1, -1]) {
      const L = poles[sd];
      for (let i = 0; i + 1 < L.length; i++) { const n0 = wpts.length; for (let k = 0; k < 5; k++) span(armW(L[i], k), armW(L[i + 1], k), 0.35 + k * 0.05); wireGroups.push([n0, wpts.length, Math.min(L[i].b, L[i + 1].b)]); }
      for (let i = 0; i < L.length; i += 2) { const o = poles[-sd].reduce((best, q) => !best || Math.abs(q.u - L[i].u) < Math.abs(best.u - L[i].u) ? q : best, null); if (o && Math.abs(o.u - L[i].u) < 10) { const n0 = wpts.length; span(armW(L[i], 1), armW(o, 3), 0.6); wireGroups.push([n0, wpts.length, Math.min(L[i].b, o.b)]); } }
    }
    for (const [n0, n1, b] of wireGroups) {     // each run of wire drawn in with its poles
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpts.slice(n0, n1), 3));
      const ln = new THREE.LineSegments(wg, wireM); ln.frustumCulled = false; add(ln, 0, b, 3.8); ln.userData.sy = 1; ln.userData.line = true;
    }
    this.clipTo('street', objs, 'new');
    // the light pillar, far down the street
    { const e = at(AL - 22, (r() - 0.5) * 4); this.streetPillar = new THREE.Vector3(e.x, Y, e.z); }
    // ---- the cyan pixels that rebuild it: little cubes over the faces of every house, wall and pole, near ones first
    const nMax = this.low ? 1100 : 2400, cubes = [], bb = new THREE.Box3();
    const hU = uOf(this.posAt(PIXEL).x, this.posAt(PIXEL).z);
    for (const o of objs) {
      if (o.userData.line) continue;
      o.updateMatrixWorld(true); bb.setFromObject(o);
      const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z, area = sx * sy + sz * sy + sx * sz;
      const n = Math.min(70, Math.round(area / 3.2));
      for (let i = 0; i < n && cubes.length < nMax; i++) {
        const f = r(), x = bb.min.x + r() * sx, y = bb.min.y + r() * sy, z = bb.min.z + r() * sz;
        const p = f < 0.33 ? [r() < 0.5 ? bb.min.x : bb.max.x, y, z] : f < 0.66 ? [x, y, r() < 0.5 ? bb.min.z : bb.max.z] : [x, bb.max.y - r() * 0.4, z];
        const du = clamp((o.userData.u - hU) / 70, 0, 1), t0 = PIXEL - 0.35 + 2.4 * du + r() * 0.35, c = r();
        cubes.push({ x: p[0], y: p[1], z: p[2], S: 0.32 + r() * 0.55, t0, t1: t0 + 0.6 + r() * 0.7, col: c < 0.62 ? 0x5ff6ff : c < 0.9 ? 0x0e3a48 : 0xffffff, vx: (r() - 0.5) * 1.5, vz: (r() - 0.5) * 1.5, ry: r() * 6 });
      }
    }
    if (cubes.length) {
      const im = this.pixCubes = new THREE.InstancedMesh(geo('fleck', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), cubes.length);
      const cc = new THREE.Color(); cubes.forEach((q, i) => im.setColorAt(i, cc.set(q.col))); im.frustumCulled = false; im.visible = false; this.root.add(im); this.pixCubeL = cubes;
    }
    // ---- each frame: the drawing drawn in ahead of the line, the pixels over it
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    this.streetUpdate = (beat) => {
      const live = beat >= DRAW - SWA && beat < WASHI + SWB;
      for (const o of objs) {
        const k = live ? (beat - o.userData.show) / 0.45 : -1;
        o.visible = k > 0;
        if (o.visible && !o.userData.line) o.scale.y = o.userData.sy * (k >= 1 ? 1 : Math.max(0.001, ease.back(k)));
      }
      const im = this.pixCubes; if (!im) return;
      const on = beat > PIXEL - 0.5 && beat < PIXEL + 4.2; im.visible = on; if (!on) return;
      this.pixCubeL.forEach((c, i) => {
        let s = 0, y = c.y, x = c.x, z = c.z;
        if (beat > c.t0) {
          const k = (beat - c.t0) / 0.14; s = k < 1 ? ease.back(k) : 1;
          if (beat > c.t1) { const d = (beat - c.t1) / 0.7; s *= Math.max(0, 1 - d); y += d * d * 2.2; x += c.vx * d; z += c.vz * d; }
        }
        M.compose(v.set(x, y, z), q.setFromEuler(e3.set(0, c.ry, 0)), sv.setScalar(Math.max(0.0001, s * c.S))); im.setMatrixAt(i, M);
      });
      im.instanceMatrix.needsUpdate = true;
    };
  }
  // ------------------------------------------------------------ bars 69-72 (round 13; the film, bars 69-72: her memories)
  // 69 a Japanese room in golden afternoon light: tatami, paper screens, a low table with tea, a television, a blue toy;
  // 70 a little girl with a red school bag runs out of it (here: a small red line, herself as a child, running the way
  // a beat and a half ahead of the line); 70.7 a path under old cherry trees, petals falling, to a bright doorway, into
  // which the little line runs; 71.7 white, rows of coloured pixels; 72, the 10-tap roll (Jerry 2026-12-20: in the film
  // she suddenly falls into a purple hole; that image matters): the white ground under the line breaks away and falls,
  // and all round it everything streams up, magenta petals rush past, a purple whirl opens below; 72.6 a tunnel of
  // magenta petals; the third crown at 73. The line never leaves the ground: it falls with it.
  memorySet() {
    if (WASHI > this.endBeat - 2) return;
    const P = this.P, r = rng(6969), Y = CLIFFY, O = this.realObjs, objs = this.memObjs = [];
    const nextOf = (zn) => { const i = REALZ.findIndex(q => q[0] === zn); return REALZ[i + 1] ? REALZ[i + 1][1] : 1e9; };
    const cutOf = (zn) => REALZ.find(q => q[0] === zn)[1];
    // (as the street's things: each is drawn in a little ahead of the line, near ones first, and goes with the next front)
    const add = (zn, o, b, lead = 3.0, grow = true) => { o.userData.grows = true; o.userData.show = Math.max(cutOf(zn) - swa(cutOf(zn)), b - lead - r() * 0.4); o.userData.hide = nextOf(zn) + SWB;
      o.userData.sy = o.scale.y; o.userData.pop = grow; o.visible = false; if (!o.parent) this.root.add(o); O[zn].push(o); objs.push(o); return o; };
    // an axis down the middle of a stretch of the way's zigzag: u along it, v across (as the street's)
    const axis = (b0, b1) => {
      const pa = this.posAt(b0), pb = this.posAt(b1); let ax = pb.x - pa.x, az = pb.z - pa.z; const AL = Math.hypot(ax, az); ax /= AL; az /= AL;
      const nx = -az, nz = ax, A = { pa, ax, az, nx, nz, AL, b0, b1 };
      A.uOf = (x, z) => (x - pa.x) * ax + (z - pa.z) * az; A.vOf = (x, z) => (x - pa.x) * nx + (z - pa.z) * nz;
      A.at = (u, v) => ({ x: pa.x + ax * u + nx * v, z: pa.z + az * u + nz * v });
      const smp = []; for (let b = b0 - 1; b <= b1 + 1; b += 0.1) { const p = this.posAt(b); smp.push([A.uOf(p.x, p.z), A.vOf(p.x, p.z), b]); }
      A.lane = (u0, u1, sd) => { let m = null, bt = null;
        for (const [u, v, b] of smp) if (u > u0 - 2 && u < u1 + 2) { m = m === null ? v : sd > 0 ? Math.max(m, v) : Math.min(m, v); if (bt === null || Math.abs(u - (u0 + u1) / 2) < Math.abs(bt[0] - (u0 + u1) / 2)) bt = [u, b]; }
        return { v: m === null ? 0 : m, b: bt ? bt[1] : b0 + (b1 - b0) * clamp((u0 + u1) / 2 / AL, 0, 1) }; };
      A.ry = (sd) => Math.atan2(-nx * sd, -nz * sd);      // a front (local +z) facing the axis from side sd
      return A;
    };
    const place = (zn, p, x, z, ry, b, lead) => { if (!this.put(p, x, z, ry, { b0: b - 5, b1: b + 5 })) return null; add(zn, p.g, b, lead); return p; };
    const clear = (x, z, rad, H, b, canopy = 0) => this.clearView(x, z, rad, H, b, canopy, [], 2);

    // ---- bar 69: the room
    if (SAKURA < this.endBeat) {
      const A = axis(WASHI - 0.6, SAKURA + 0.3), sun = -1, S = 1.6;      // (her room as she remembers it: things a size larger, like the opening's)
      const big = (p) => { p.g.scale.multiplyScalar(S); p.w *= S; p.d *= S; p.h *= S; return p; };                // (the low sun comes in through the screens on one side)
      // its two long walls of paper screens, a little way out from the way: bay by bay, left open where a bay would
      // stand in the camera's sight of the way (the room is open there, onto the garden's light)
      for (const sd of [1, -1]) {
        const BAY = 1.82 * S, bays = [];
        for (let u = -3; u < A.AL + 3; u += BAY) { const Ln = A.lane(u - 2, u + BAY + 2, sd), v = Ln.v + sd * 6.4, ok = [0, 0.5, 1].every(t => { const c = A.at(u + BAY * t, v); return clear(c.x, c.z, 0.35, 2.9 * S, Ln.b) && this.floorAt(c.x, c.z); }); bays.push({ u, v, ok, b: Ln.b }); }
        for (let i = 0; i < bays.length;) {
          if (!bays[i].ok) { i++; continue; }
          let j = i; while (j + 1 < bays.length && bays[j + 1].ok && j - i < 4) j++;
          const n = j - i + 1, u0 = bays[i].u, L = n * BAY, v = Math.max(...bays.slice(i, j + 1).map(q => q.v * sd)) * sd, c = A.at(u0 + L / 2, v);
          const w = makeShojiWall(r, L / S, n >= 3 && r() < 0.5 ? Math.floor(r() * n) : -1); w.g.scale.setScalar(S); w.g.position.set(c.x, Y, c.z); w.g.rotation.y = A.ry(sd); add('washi', w.g, bays[i].b);
          i = j + 1;
        }
      }
      // the room's things, in small groups between the way and the walls (a tea table with cushions round it, the
      // television with the blue toy, a chest of drawers, bamboo in a pot by the light, a paper lamp)
      const GROUPS = ['tea', 'tv', 'tansu', 'bamboo', 'andon', 'tea', 'cushions', 'bamboo'];
      for (const sd of [1, -1]) {
        let u = 1 + r() * 3, gi = Math.floor(r() * GROUPS.length);
        while (u < A.AL) {
          const kind = GROUPS[gi++ % GROUPS.length], Ln = A.lane(u - 2.4, u + 2.4, sd), at = (du, dv) => A.at(u + du * 1.45, Ln.v + sd * (0.7 + dv * 1.3)), ry = A.ry(sd);
          const put1 = (p0, du, dv, rot = ry) => { const p = big(p0), c = at(du, dv); return clear(c.x, c.z, Math.max(p.w, p.d) * 0.4, p.h, Ln.b) ? place('washi', p, c.x, c.z, rot, Ln.b) : null; };
          if (kind === 'tea') { if (put1(makeChabudai(r), 0, 2.6)) for (const [du, dv] of [[-1.25, 2.6], [1.25, 2.7], [0.1, 3.85]]) if (r() < 0.8) put1(makeZabuton(r), du, dv, ry + (r() - 0.5) * 0.4); }
          else if (kind === 'tv') { if (put1(makeTV(r), 0, 3.6, ry + Math.PI)) put1(makeZabuton(r), 0.3, 2.1); }
          else if (kind === 'tansu') { const t = put1(makeTansu(r), 0, 3.85, ry + Math.PI); if (t && r() < 0.6) { const toy = makeBlueToy(); toy.g.position.set(0.3, 1.15, 0); toy.g.rotation.y = 0.4; t.g.add(toy.g); } }
          else if (kind === 'bamboo') { put1(makePotBamboo(r), 0, 3.7); if (r() < 0.6) put1(makeZabuton(r), 1.3, 2.4); }
          else if (kind === 'andon') { put1(makeAndon(r), 0, 3.5); put1(makeZabuton(r), -1.1, 2.4); }
          else { put1(makeZabuton(r), 0, 2.3); put1(makeZabuton(r), 1.2, 2.9); }
          u += 6.6 + r() * 4;
        }
      }
      // shafts of sun through the screens on the sunny side, slanting down across the mats
      { const tex = canvasTex(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const bm = new THREE.MeshBasicMaterial({ map: tex, color: 0xffd892, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
        for (let u = 2 + r() * 3; u < A.AL - 1; u += 4 + r() * 4) {
          const Ln = A.lane(u - 2, u + 2, sun), w0 = Ln.v + sun * 6.3, w1 = Ln.v + sun * 1.2, d = 1.4 + r() * 1.0;
          const a = A.at(u, w0), b = A.at(u + d, w0), c = A.at(u + d + 1.6, w1), e = A.at(u + 1.6, w1);
          const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([a.x, 3.6, a.z, b.x, 3.6, b.z, c.x, 0.04, c.z, a.x, 3.6, a.z, c.x, 0.04, c.z, e.x, 0.04, e.z], 3));
          gg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
          const sh = new THREE.Mesh(gg, bm); sh.position.y = Y; sh.renderOrder = 4; sh.frustumCulled = false; add('washi', sh, Ln.b, 3.0, false);
        }
      }
      // dust in the sun, drifting (golden)
      { const n = this.low ? 140 : 280, pos = new Float32Array(n * 3), seed = [];
        for (let i = 0; i < n; i++) { const c = A.at(r() * A.AL, (r() - 0.5) * 16); seed.push([c.x, Y + 0.3 + r() * 3.2, c.z, r() * 6.28]); }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex(), color: 0xffd27a, size: 0.16, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        pts.frustumCulled = false; add('washi', pts, WASHI, 3, false); this.goldMotes = { pts, seed, pos };
      }
      // the golden sun the room opens with (the film, bar 69.1), high over the far end, fading as the room comes
      { const s = glow(0xffcf6a, 34, 0); const c = A.at(A.AL * 0.7, 0); s.position.set(c.x, Y + 16, c.z); s.material.fog = false; this.root.add(s); this.goldSun = s; }
    }
    // ---- bar 70: herself as a child, a little red line running the way ahead of the line, into the light at the door
    { const KB = 276.1, KE = Math.min(WSPACE - 1.6, this.endBeat - 3), red = mat(0xe8323e, { r: 0.35, e: 0xa01020, ei: 0.35 });
      const head = mesh(rbox(0.5, 0.5, 0.5, 0.06), red, 0, 0, 0); head.visible = false; this.root.add(head);
      const N = 26, tr = new THREE.InstancedMesh(rbox(1, 1, 1, 0.08), red, N); tr.frustumCulled = false; tr.visible = false; tr.castShadow = true; this.root.add(tr);
      const puff = glow(0xfff0c8, 3, 0); this.root.add(puff);
      const hg = glow(0xff8a8a, 1.6, 0.55); head.add(hg);           // (round 19) a soft glow on her head, as on ours
      this.kid = { KB, KE, head, tr, N, puff, lead: 1.6 };
    }
    // ---- bar 70.7: the path under the cherries
    if (WSPACE < this.endBeat) {
      const A = axis(SAKURA - 0.6, WSPACE + 0.2);
      for (const sd of [1, -1]) {                 // old cherries either side, out past the way's swing
        let u = -4 + r() * 3;
        while (u < A.AL + 3) {
          const Ln = A.lane(u - 2.5, u + 2.5, sd);
          for (const [dv, s] of [[4.6, 1.15], [6.2, 1.15], [8, 1.05], [10, 1.0], [12.5, 0.95], [15, 0.9]]) {
            const c = A.at(u + (r() - 0.5) * 1.5, Ln.v + sd * (dv + r() * 0.8));
            if (!this.fits(c.x - 0.8, c.x + 0.8, c.z - 0.8, c.z + 0.8, { b0: Ln.b - 5, b1: Ln.b + 5 })) continue;
            const t = makeCherry(rng(Math.floor(c.x * 31 + c.z * 17)), s);
            if (!clear(c.x, c.z, 0.6, t.h, Ln.b, t.crown)) continue;
            t.g.position.set(c.x, Y, c.z); add('sakura', t.g, Ln.b, 3.4); this.boxes.push({ x0: c.x - 0.6, x1: c.x + 0.6, z0: c.z - 0.6, z1: c.z + 0.6 }); break;
          }
          u += 5 + r() * 3;
        }
      }
      for (const sd of [1, -1]) {                 // stone lanterns, mossy rocks and low shrubs along the edges of the way
        let u = r() * 3;
        while (u < A.AL) {
          const Ln = A.lane(u - 1.2, u + 1.2, sd), k = r(), p = k < 0.3 ? makeToro(r) : k < 0.7 ? makeMossRock(r) : makeGardenTree(r), dv = 1.9 + r() * 1.6 + (p.kind === 'gtree' ? 1.4 : 0);
          const c = A.at(u, Ln.v + sd * (dv + p.d / 2));
          if (clear(c.x, c.z, p.w * 0.4, p.h, Ln.b)) place('sakura', p, c.x, c.z, A.ry(sd), Ln.b);
          u += 2.4 + r() * 3.2;
        }
      }
      // falling petals over the path
      { const n = this.low ? 240 : 480, im = new THREE.InstancedMesh(petalGeo(), mat(0xffffff, { r: 0.7, side: THREE.DoubleSide, unique: true }), n), L = [], cc = new THREE.Color();
        for (let i = 0; i < n; i++) { const c = A.at(-4 + r() * (A.AL + 10), (r() - 0.5) * 30); L.push({ x: c.x, z: c.z, y0: r() * 9, sp: 0.6 + r() * 0.6, ph: r() * 6.28, s: 0.14 + r() * 0.1 }); im.setColorAt(i, cc.set(SAKURAC[i % SAKURAC.length])); }
        im.frustumCulled = false; add('sakura', im, SAKURA, 3, false); this.sakPetals = { im, L };
      }
      // the doorway at the end: a dark garden gate in a hedge, its opening full of white light; the line runs into it
      { const k = segAt(P, WSPACE), d = P[k].dir, p = this.posAt(WSPACE), g = new THREE.Group(), wd = mat(0x3a2a22, { r: 0.7 }), roofM = mat(0x40403e, { r: 0.6 }), B = UNITB();
        const box = (w, h, dd, m, x, y, z) => { const o = mesh(B, m, x, y, z); o.scale.set(w, h, dd); g.add(o); return o; };
        const HW = 3.9, HG = 4.6;
        for (const s of [-1, 1]) { box(0.42, HG, 0.42, wd, s * HW, 0, 0); box(0.6, 0.3, 0.6, mat(0x8a857a, { r: 0.9 }), s * HW, 0, 0); }
        box(2 * HW + 1.4, 0.36, 0.44, wd, 0, HG - 0.5, 0); box(2 * HW + 0.6, 0.22, 0.3, wd, 0, HG - 1.3, 0);
        const rf = mesh(hipRoofGeo(2 * HW + 2.2, 1.9, 0.75), roofM, 0, HG - 0.14, 0); g.add(rf);
        const lm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
        const L = mesh(geo('doorLight', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)), lm, 0, 0.1, 0.05, false); L.scale.set(2 * HW - 0.4, HG - 1.5, 1); L.renderOrder = 5; g.add(L);
        const h = glow(0xffffff, 16, 0.85); h.position.set(0, 1.8, -0.6); g.add(h);
        // the hedge either side: leafy masses (round 19 pass 2: the row of dark green spheres read as a caterpillar of pills)
        const hl = MATS.get('hedgeCard') || (MATS.set('hedgeCard', setWind(PL.leafMat(PL.leafTex([0x3e6a36, 0x4a7a3e, 0x35603a, 0x5a8a46], 'small', 7)), 0.03, 2, 1.2)), MATS.get('hedgeCard'));
        for (const s of [-1, 1]) for (let x = HW + 0.7; x < HW + 12.5; x += 0.95 + r() * 0.35) {
          const cx = s * x, hh = 2.3 + r() * 0.6, o = mesh(PL.bushGeo(70 + Math.floor(r() * 4), { W: 0.95, H: 1.2 }).leaves, hl, cx, -0.15, (r() - 0.5) * 0.5);
          o.scale.set(1 + r() * 0.2, hh / 1.2, 0.9 + r() * 0.2); o.rotation.y = r() * 6.28; o.castShadow = true; g.add(o); }
        g.position.set(p.x, Y, p.z); g.rotation.y = d === 'A' ? Math.PI / 2 : 0;
        add('sakura', g, WSPACE, 3.6); this.doorLight = L;
      }
    }
    // ---- bars 71.7-73: white, the pixels; the fall
    if (WSPACE < this.endBeat - 1) {
      const A = axis(WSPACE - 0.3, Math.min(this.endBeat - 1, WSPACE + 9)), G = this.grid, nz = G.nz;
      // the white floor drawn here (the white's cells, and the white laid under the end of the path: floor(), twin) breaks
      // at the fall into its own cells: a narrow strip along the way from just before the roll on stays (the island, the
      // line runs on it to the crown), every other cell lifts away, near ones first, tumbling, gone before it nears the
      // camera; beyond the floor's edge the white sheet all round rises after them
      const cand = new Uint8Array(G.nx * nz), isl = new Uint8Array(G.nx * nz); let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
      const FALL = 284, cx = (i) => G.x0 + (i + 0.5) * CELL, cz = (j) => G.z0 + (j + 0.5) * CELL;
      for (let i = 0; i < G.nx; i++) for (let j = 0; j < nz; j++) { const q = i * nz + j; if (!G.on[q]) continue; const zz = G.zone[q];
        if (zz === 16 || (zz === 15 && this._cellBeat(q, cx(i), cz(j)) >= WSPACE - 2)) { cand[q] = 1; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
          /* (round 15: no cell stays; the plank below carries the line) */ } }
      const inC = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < nz && cand[i * nz + j] === 1, inI = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < nz && isl[i * nz + j] === 1;
      // (round 15, Jerry 2026-12-20 16:09: the way through the roll should be narrower, nothing on it: the classic dancing-
      // line road, a single plank over the drop.) When the floor breaks, all of it goes; what stays is a plank of white
      // only a little wider than the line, squared at the corners, its sides running down into the purple
      const PB0 = FALL - 0.6, PB1 = Math.min(this.endBeat + 3, PARK - 0.1), PW = 1.6;   // (round 16 pass 2, Jerry 2026-12-21: it ran on into the park's grass; it ends at the cut)
      this.island = (x, z) => distToPath(P, x, z, PB0, PB1) < PW / 2 + 0.15;
      const up = this.fallUp = [];
      if (i1 >= 0) {
        // the plank: one box a segment, from corner to corner and half its width past each, so the corners are square
        { const tops = [], sides = [], seams = [];
          for (let k = 1; k < P.length; k++) {
            const a0 = Math.max(P[k - 1].beat, PB0), a1 = Math.min(P[k].beat, PB1); if (a1 <= a0) continue;
            const A0 = this.posAt(a0), A1 = this.posAt(a1), d = P[k - 1].dir, L = (a1 - a0) * MPB + PW, mx = (A0.x + A1.x) / 2, mz = (A0.z + A1.z) / 2;
            const sx = d === 'A' ? L : PW, sz = d === 'A' ? PW : L;
            tops.push([new THREE.BoxGeometry(sx, 0.3, sz), mx, -0.15, mz]); sides.push([new THREE.BoxGeometry(sx - 0.02, 1.9, sz - 0.02), mx, -1.25, mz]);
            for (let u = -L / 2 + 0.8; u < L / 2; u += 1.6) for (const sd of [-1, 1]) seams.push([mx + (d === 'A' ? u : sd * PW / 2), mz + (d === 'A' ? sd * PW / 2 : u), d === 'A']);
          }
          const top = new THREE.Mesh(mergeGeos(tops), new THREE.MeshStandardMaterial({ map: whiteTex(), roughness: 0.6, color: 0xffffff })); top.position.y = Y + 0.012; top.receiveShadow = true; top.frustumCulled = false; top.visible = false; this.root.add(top);
          const sd = new THREE.Mesh(mergeGeos(sides), new THREE.MeshStandardMaterial({ color: 0xe8d6f4, roughness: 0.7, emissive: 0x4a1a6a, emissiveIntensity: 0.3 })); sd.position.y = Y; sd.frustumCulled = false; sd.visible = false; this.root.add(sd);
          this.islandMesh = [top, sd]; this.plankSeams = seams;
        }
        // the cells that lift away (a few of them faintly coloured: the film's coloured pixels on the white floor)
        { const L = [], cc = new THREE.Color();
          for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (inC(i, j) && !inI(i, j)) { const x = cx(i), z = cz(j), d = distToPath(P, x, z, FALL - 0.45, this.endBeat + 3);
            L.push({ x, z, dn: d < 7, dl: 0.05 + clamp((d - 1) / 16, 0, 1) * 0.7 + r() * 0.25, sp: 0.75 + r() * 0.5, ax: r() - 0.5, az: r() - 0.5, col: r() < 0.12 ? PIXC[Math.floor(r() * PIXC.length)] : [0xfbf9fc, 0xf6f2f8, 0xfdfbfd][Math.floor(r() * 3)] }); }
          if (L.length) { const im = new THREE.InstancedMesh(UNITB(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), L.length); L.forEach((c, k) => im.setColorAt(k, cc.set(c.col)));
            im.frustumCulled = false; im.visible = false; im.receiveShadow = true; this.root.add(im); this.fallTiles = { im, L }; }
        }
        // the white beyond the floor's edge, out to the haze: one sheet with the floor's shape cut out
        { const M = Math.round(90 / CELL), pos = [], uv = [];
          for (let i = i0 - M; i <= i1 + M; i++) for (let j = j0 - M; j <= j1 + M;) {
            if (inC(i, j)) { j++; continue; }
            let j2 = j; while (j2 + 1 <= j1 + M && !inC(i, j2 + 1)) j2++;
            const ax = G.x0 + i * CELL, bx = ax + CELL, az = G.z0 + j * CELL, bz = G.z0 + (j2 + 1) * CELL;
            pos.push(ax, 0, az, ax, 0, bz, bx, 0, bz, ax, 0, az, bx, 0, bz, bx, 0, az);
            for (const [x, z] of [[ax, az], [ax, bz], [bx, bz], [ax, az], [bx, bz], [bx, az]]) uv.push(x / 14, z / 14);
            j = j2 + 1;
          }
          const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals();
          const ring = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: whiteTex(), roughness: 0.6, color: 0xffffff, side: THREE.DoubleSide }));
          ring.position.y = Y - 0.03; ring.receiveShadow = true; ring.frustumCulled = false; add('white', ring, WSPACE, 3, false); up.push({ o: ring, y: ring.position.y, dl: 0.55 });
        }
        // the crack: a line of magenta light round the island as it breaks away
        const edges = [];
        for (const [x, z, alongX] of this.plankSeams || []) edges.push([x, z, !alongX]);
        if (edges.length) {
          const cm = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xb04cff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
          const im = new THREE.InstancedMesh(geo('crackQ', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), cm, edges.length), Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
          edges.forEach(([x, z, vx], k) => { Mx.compose(new THREE.Vector3(x, Y + 0.04, z), q.setFromEuler(e3.set(0, vx ? Math.PI / 2 : 0, 0)), new THREE.Vector3(CELL * 1.25, 1, 1.3)); im.setMatrixAt(k, Mx); });
          im.frustumCulled = false; im.renderOrder = 4; im.visible = false; this.root.add(im); this.crack = im;
        }
      }
      // rows of coloured pixels hanging in the white, long dotted lines at many heights (the film, bar 71.9), drawn out
      // from the near end; and little coloured tiles on the floor
      const cubes = [];
      for (let k = 0; k < 24; k++) {
        const sd = k % 2 ? 1 : -1, v = sd * (6 + r() * 28), h = 0.5 + r() * 9, u0 = -12 + r() * 14, u1 = A.AL + 14 + r() * 24, gp = r() * 0.35, rowT = WSPACE - 0.4 + r() * 0.8;
        for (let u = u0; u < u1; u += 0.6 + r() * 0.8) { if (r() < gp) continue; const c = A.at(u, v + (r() - 0.5) * 0.2);
          cubes.push({ x: c.x, y: Y + h, z: c.z, S: 0.32 + r() * 0.34, col: PIXC[Math.floor(r() * PIXC.length)], t0: rowT + (u - u0) / (u1 - u0) * 1.6, ph: r() }); }
      }
      for (let k = 0; k < 6; k++) {               // and a few across, far down the white
        const u = A.AL + 8 + k * 6 + r() * 3, h = 1 + r() * 8, rowT = WSPACE + 0.2 + r() * 0.8;
        for (let v = -46; v < 46; v += 0.6 + r() * 0.8) { if (r() < 0.2) continue; const c = A.at(u, v); cubes.push({ x: c.x, y: Y + h, z: c.z, S: 0.2 + r() * 0.3, col: PIXC[Math.floor(r() * PIXC.length)], t0: rowT + (v + 46) / 92 * 1.4, ph: r() }); }
      }
      if (cubes.length) {
        const im = new THREE.InstancedMesh(rbox(1, 1, 1, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }), cubes.length), cc = new THREE.Color();
        cubes.forEach((q, k) => im.setColorAt(k, cc.set(q.col))); im.frustumCulled = false; add('white', im, WSPACE, 3, false); this.pixRows = { im, cubes };
      }
      // the purple whirl far below, seen once the white round the island has gone up
      { const c = this.posAt(Math.min(this.endBeat - 1, 289)), vm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
          uniforms: { uT: { value: 0 }, uK: { value: 0 } },
          vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform float uT, uK; varying vec2 vP;
            void main(){ float r = length(vP), a = atan(vP.y, vP.x);
              float arm = 0.5 + 0.5 * sin(a * 5.0 + log(r + 1.0) * 7.0 - uT * 2.2), arm2 = 0.5 + 0.5 * sin(a * 9.0 - log(r + 1.0) * 5.0 + uT * 1.3);
              vec3 white = vec3(1.0, 0.97, 1.0), mag = vec3(0.93, 0.72, 0.95);
              vec3 c = mix(white, mag, smoothstep(20.0, 90.0, r) * 0.6);          // (round 16) white light below, only a faint pink whirl
              c = mix(c, white, smoothstep(110.0, 170.0, r));
              c -= vec3(0.12, 0.3, 0.1) * pow(arm, 4.0) * smoothstep(10.0, 40.0, r) * (1.0 - smoothstep(90.0, 160.0, r));
              gl_FragColor = vec4(c, uK * (1.0 - smoothstep(130.0, 190.0, r))); }` });
        const vo = new THREE.Mesh(new THREE.CircleGeometry(190, 96), vm); vo.rotation.x = -Math.PI / 2; vo.position.set(c.x, Y - 70, c.z); vo.frustumCulled = false; vo.visible = false; vo.renderOrder = -1; this.root.add(vo); this.vortex = vo;
      }
      // magenta petals all round, streaming up past the falling island (it is the island that falls)
      { const n = this.low ? 700 : 1500, pm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide, emissive: 0x3a1460 }), im = new THREE.InstancedMesh(petalGeo(), pm, n), L = [], cc = new THREE.Color();
        const PC = [0xc828d8, 0x9a18b8, 0xf08af0, 0x6a0c90, 0xf6c8fa, 0xffd98a];   // (round 16: the film's magenta-violet)
        for (let k = 0; k < n; k++) { const bb = WSPACE - 1 + r() * 10, p = this.posAt(bb), a = r() * 6.28, d = 30 + Math.pow(r(), 0.7) * 40;
          L.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, y0: r() * 90, s: 0.5 + r() * 0.6, ry: r() * 6.28, rs: (r() - 0.5) * 8, ph: r() * 6.28 }); im.setColorAt(k, cc.set(PC[k % 11 === 0 ? 5 : k % 5])); }
        im.frustumCulled = false; im.visible = false; this.root.add(im); this.fallPetals = { im, L };
      }
      // (round 16, Jerry 2026-12-21, the film's petal tunnel as the style of the ten taps): two walls of magenta petal
      // shards streaming up on both sides, deep and dark at their outer edge, white light in the middle, and a floor of
      // petals lying flat round and under the plank. All on the GPU: each petal's place comes from the time; anything
      // between the camera and the head is shrunk away, so the walls never cover the way.
      { const A0 = this.posAt(WSPACE + 0.5), A1 = this.posAt(Math.min(this.endBeat - 1, PARK + 1));
        let dx = A1.x - A0.x, dz = A1.z - A0.z; const Lr = Math.hypot(dx, dz) || 1; dx /= Lr; dz /= Lr; const nx = -dz, nz = dx;
        let sMin = 0, sMax = 0;
        for (let b = WSPACE; b <= PARK + 1; b += 0.25) { const p = this.posAt(b), sv = (p.x - A0.x) * nx + (p.z - A0.z) * nz; sMin = Math.min(sMin, sv); sMax = Math.max(sMax, sv); }
        const WC = [[0xff9cf6, 0xf06ae8, 0xd23cdc], [0xc81ed2, 0xa816c4, 0xb82adc], [0x7a0c9e, 0x8a10a8, 0x6a0a90], [0x3e0656, 0x4a0866, 0x2c0440]];
        const mk = (n, flat) => {
          const base = petalGeo(), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal);
          const aP = new Float32Array(n * 4), aQ = new Float32Array(n * 4), aC = new Float32Array(n * 3), cc = new THREE.Color();
          for (let k = 0; k < n; k++) {
            let x, z, y0, sz, sp, band;
            if (!flat) { const sd = k % 2 ? 1 : -1, u = -10 + r() * (Lr + 26), off = 7 + Math.pow(r(), 1.6) * 14, sv = sd > 0 ? sMax + off : sMin - off;
              x = A0.x + dx * u + nx * sv; z = A0.z + dz * u + nz * sv; y0 = r() * 52; sz = 0.22 + r() * 0.36; sp = 9 + r() * 9; band = Math.min(3, Math.floor((off - 7) / 14 * 3.4 + r() * 0.8)); }
            else { const bb = PETAL - 2.5 + r() * 6.5, p = this.posAt(bb), a = r() * 6.28, d = 1.3 + Math.pow(r(), 1.6) * 9;
              x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; y0 = -(0.45 + r() * 0.9); sz = 0.5 + r() * 0.55; sp = 0.3 + r() * 0.6; band = d > 6 ? 2 : r() < 0.4 ? 0 : 1; }
            aP.set([x, z, y0, sz], k * 4); aQ.set([r() * 6.28, (r() - 0.5) * 3, sp, r() * 6.28], k * 4);
            cc.set(WC[band][Math.floor(r() * 3)]); aC.set([cc.r, cc.g, cc.b], k * 3);
          }
          g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(aQ, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 3));
          g.instanceCount = n;
          const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: true,
            uniforms: { uT: { value: 0 }, uK: { value: 0 }, uY: { value: Y }, uHead: { value: new THREE.Vector3() } },
            vertexShader: `attribute vec4 aP, aQ; attribute vec3 aC; uniform float uT, uK, uY; uniform vec3 uHead; varying vec3 vC; varying float vL;
              mat3 rY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
              mat3 rX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
              void main() {
                ${flat ? `float y = uY + aP.z; vec3 c = vec3(aP.x, y, aP.y);
                  vec3 lp = rY(aQ.x + uT * aQ.z * 0.3) * (rX(-1.5708 + 0.25 * sin(aQ.w + uT)) * (position * aP.w * 1.1));` :
                `float y = uY - 18.0 + mod(aP.z + uT * aQ.z, 52.0); vec3 c = vec3(aP.x + 0.6 * sin(uT * 0.7 + aQ.w), y, aP.y + 0.6 * cos(uT * 0.6 + aQ.w));
                  float fy = smoothstep(uY - 18.0, uY - 12.0, y) * (1.0 - smoothstep(uY + 26.0, uY + 34.0, y));
                  vec3 lp = rY(aQ.x + uT * aQ.y) * (rX(0.35 * sin(uT * 2.0 + aQ.w)) * (position * vec3(aP.w, aP.w * 3.4, aP.w) * fy));`}
                vec3 ab = uHead - cameraPosition; float h = clamp(dot(c - cameraPosition, ab) / dot(ab, ab), 0.0, 1.0);
                float cl = smoothstep(2.2, 5.0, length(c - cameraPosition - ab * h)) * smoothstep(6.0, 12.0, length(c - cameraPosition));
                vec3 w = c + lp * uK * cl;
                vC = aC * (0.86 + 0.28 * sin(aQ.w * 3.0 + uT * 1.5)); vL = normalize(rY(aQ.x) * vec3(0.0, 0.0, 1.0)).x;
                gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
            fragmentShader: `varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * (0.9 + 0.18 * vL), 1.0); }` });
          const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; this.root.add(o); return o;
        };
        this.petalWalls = { walls: mk(this.low ? 2200 : 6000, false), floor: mk(this.low ? 500 : 1100, true) };
        // and behind the petals on each side, the mass of the wall itself: a tall sheet of streaming magenta, darkest at
        // its outer side, its inner edge broken into streaks, so the walls read as solid colour with white between them
        const sheetM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false,
          uniforms: { uT: { value: 0 }, uK: { value: 0 }, uL: { value: 100 } },
          vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform float uT, uK, uL; varying vec2 vP;
            float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
            void main() { vec2 q = vec2(vP.x * 0.9, vP.y * 0.09 - uT * 1.6);
              float st = n1(q) * 0.6 + n1(q * vec2(3.1, 2.3) + 7.0) * 0.4, fine = n1(vec2(vP.x * 4.0, vP.y * 0.5 - uT * 5.0));
              vec3 deep = vec3(0.1, 0.0, 0.16), mag = vec3(0.62, 0.04, 0.7), hot = vec3(1.0, 0.5, 0.96);
              vec3 c = mix(deep, mag, smoothstep(0.25, 0.7, st)); c = mix(c, hot, smoothstep(0.72, 0.95, fine * st + 0.25) * 0.7);
              float a = uK * smoothstep(-28.0, -16.0, vP.y) * (1.0 - smoothstep(18.0, 30.0, vP.y)) * (0.78 + 0.22 * smoothstep(0.2, 0.6, st)) * (1.0 - smoothstep(uL * 0.5 - 14.0, uL * 0.5, abs(vP.x)));
              gl_FragColor = vec4(c, a); }` });
        this.petalSheets = [];
        for (const sd of [1, -1]) { const sv = sd > 0 ? sMax + 17 : sMin - 17, L2 = Lr + 80, o = new THREE.Mesh(new THREE.PlaneGeometry(L2, 60, 1, 1), sheetM);
          o.position.set(A0.x + dx * (Lr / 2 + 5) + nx * sv, Y + 2, A0.z + dz * (Lr / 2 + 5) + nz * sv); o.rotation.y = Math.atan2(-dz, dx); o.renderOrder = -1; sheetM.uniforms.uL.value = L2;
          o.frustumCulled = false; o.visible = false; this.root.add(o); this.petalSheets.push(o); }
      }
    }
    this.clipTo('white', [], 'new');

    // ---- each frame
    const Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    const FALL = 284, rise = (b) => { const t = b - FALL; return t <= 0 ? 0 : t < 2.5 ? 8 * t * t : 50 + 40 * (t - 2.5); };   // metres the world round the island has gone up
    this.fallRise = rise;
    this.memoryUpdate = (beat, dt, head) => {
      if (beat < WASHI - 4) return;
      if (beat > PARK + 3) { if (!this._memOff) { this._memOff = true; for (const o of [this.vortex, this.crack, this.petalWalls && this.petalWalls.walls, this.petalWalls && this.petalWalls.floor, ...(this.petalSheets || []), this.fallPetals && this.fallPetals.im, this.fallTiles && this.fallTiles.im, ...(this.islandMesh || [])]) if (o) o.visible = false; } return; }
      this._memOff = false;
      for (const o of objs) {
        const k = (beat - o.userData.show) / 0.45, on = k > 0 && beat < o.userData.hide; o.visible = on;
        if (on && o.userData.pop) o.scale.y = o.userData.sy * (k >= 1 ? 1 : Math.max(0.001, ease.back(k)));
      }
      if (this.goldSun) { const k = clamp((beat - (WASHI - 0.6)) / 0.8, 0, 1) * (1 - clamp((beat - (WASHI + 2.5)) / 2.5, 0, 1)); this.goldSun.material.opacity = 0.9 * k; this.goldSun.visible = k > 0; }
      if (this.goldMotes && this.goldMotes.pts.visible) { const { seed, pos, pts } = this.goldMotes; seed.forEach(([x, y, z, ph], i) => { pos[i * 3] = x + Math.sin(this.t * 0.3 + ph) * 0.6; pos[i * 3 + 1] = y + Math.sin(this.t * 0.21 + ph * 2) * 0.35; pos[i * 3 + 2] = z + Math.cos(this.t * 0.27 + ph) * 0.6; }); pts.geometry.attributes.position.needsUpdate = true; }
      const K = this.kid;
      if (K) {
        const on = beat > K.KB && beat < K.KE + 0.15; K.head.visible = K.tr.visible = on;
        if (on) {
          const cb = Math.min(beat + K.lead, K.KE + K.lead), p = this.posAt(cb), y = yAt(P, cb) + 0.25, born = clamp((beat - K.KB) / 0.3, 0, 1), gone = clamp((beat - K.KE) / 0.15, 0, 1);
          K.head.position.set(p.x, y, p.z); K.head.scale.setScalar(Math.max(0.001, ease.back(born) * (1 - gone)));
          for (let i = 0; i < K.N; i++) { const bb = cb - i * 0.045, pp = this.posAt(bb), s = 0.44 * Math.min(1, (K.N - i) / 4) * born * (1 - gone) * (bb > K.KB + K.lead - 0.2 ? 1 : 0);
            Mx.compose(v.set(pp.x, y, pp.z), q.identity(), sv.set(Math.max(0.0001, s), Math.max(0.0001, s), Math.max(0.0001, s))); K.tr.setMatrixAt(i, Mx); }
          K.tr.instanceMatrix.needsUpdate = true;
        }
        const pk = beat < K.KB + 0.6 ? clamp((beat - K.KB + 0.1) / 0.2, 0, 1) * (1 - clamp((beat - K.KB - 0.1) / 0.5, 0, 1)) : beat < K.KE + 1 ? clamp((beat - K.KE + 0.1) / 0.15, 0, 1) * (1 - clamp((beat - K.KE - 0.05) / 0.7, 0, 1)) : 0;
        if (pk > 0) { const p = this.posAt(beat < K.KB + 0.6 ? K.KB + K.lead : K.KE + K.lead); K.puff.position.set(p.x, Y + 0.6, p.z); K.puff.scale.setScalar(2 + 5 * pk); }
        K.puff.material.opacity = 0.9 * pk; K.puff.visible = pk > 0;
      }
      if (this.doorLight && this.doorLight.visible) this.doorLight.material.opacity = 0.42 + 0.1 * Math.sin(this.t * 2.1);
      const SP = this.sakPetals;
      if (SP && SP.im.visible) { SP.L.forEach((c, i) => { const y = Y + 9 - ((c.y0 + (this.t * c.sp) * 1.3) % 9.2), w = this.t * 1.7 + c.ph;
        Mx.compose(v.set(c.x + Math.sin(w) * 0.6 + this.t * 0.25 % 1, y, c.z + Math.cos(w * 0.8) * 0.5), q.setFromEuler(e3.set(w, w * 0.7, 0)), sv.setScalar(c.s)); SP.im.setMatrixAt(i, Mx); }); SP.im.instanceMatrix.needsUpdate = true; }
      // the white: pixels drawn out row by row, a little pulse on the beat; then everything round the island rises
      const u = rise(beat);
      for (const F of this.fallUp || []) F.o.position.y = F.y + rise(beat - (F.dl || 0));
      const broke = beat >= FALL - 0.02 && beat < this.endBeat + 6;          // the floor breaks into its cells
      if (this.islandMesh) { for (const o of this.islandMesh) o.visible = broke && beat < PARK + 0.25; if (broke && this.realFloor && this.realFloor[16]) for (const o of this.realFloor[16]) o.visible = false; }
      const FT = this.fallTiles;
      if (FT) { FT.im.visible = broke;
        if (broke) { FT.L.forEach((c, i) => { const t = beat - FALL - c.dl, h = t > 0 ? (c.dn ? -Math.min(60, rise(FALL + t) * 0.6) : rise(FALL + t) * c.sp) : 0,   // (round 15: the cells by the plank drop away below it, so nothing comes up between the line and the camera)
            y = Y - 0.4 + h, tm = clamp(t * 1.4, 0, 1), s = y > Y + 9 ? Math.max(0, 1 - (y - Y - 9) / 4) : y < Y - 5 ? Math.max(0, 1 - (Y - 5 - y) / 7) : 1;
            Mx.compose(v.set(c.x, y, c.z), q.setFromEuler(e3.set(c.ax * tm * 2.2, 0, c.az * tm * 2.2)), sv.set(CELL * s, 0.4 * s + 0.0001, CELL * s)); FT.im.setMatrixAt(i, Mx); });
          FT.im.instanceMatrix.needsUpdate = true; } }
      if (broke && this.island) for (const p of this.cutProps.white || []) { if (p.baseY === undefined) continue; const g = p.g; if (!this.island(g.position.x, g.position.z)) g.position.y = p.baseY + rise(beat - 0.1); }
      const R = this.pixRows;
      if (R && R.im.visible) {
        const pulse = Math.exp(-6 * (beat - Math.floor(beat)));
        R.cubes.forEach((c, i) => { let s = 0; if (beat > c.t0) { const k = (beat - c.t0) / 0.18; s = (k < 1 ? ease.back(k) : 1) * (1 + 0.18 * pulse * (c.ph > 0.5 ? 1 : 0)); }
          const yy = c.y + u * (0.85 + c.ph * 0.3); if (yy > Y + 34) s = 0;
          Mx.compose(v.set(c.x, yy, c.z), q.identity(), sv.setScalar(Math.max(0.0001, s * c.S))); R.im.setMatrixAt(i, Mx); });
        R.im.instanceMatrix.needsUpdate = true;
      }
      if (this.crack) { const k = clamp((beat - (FALL - 0.15)) / 0.15, 0, 1) * (0.95 - 0.55 * clamp((beat - FALL - 0.4) / 1.2, 0, 1)); this.crack.visible = k > 0 && beat < this.endBeat + 6; this.crack.material.opacity = k; }
      if (this.vortex) { const k = clamp((beat - FALL) / 0.8, 0, 1); this.vortex.visible = k > 0 && beat < this.endBeat + 6; this.vortex.material.uniforms.uK.value = k; this.vortex.material.uniforms.uT.value = this.t; }
      const FP = this.fallPetals;
      if (FP) { const k = clamp((beat - FALL - 0.1) / 0.5, 0, 1) * (1 - clamp((beat - (PARK - 0.8)) / 1.0, 0, 1)); FP.im.visible = k > 0;
        if (k > 0) { const sp = beat - FALL < 2.5 ? 16 * (beat - FALL) : 40, st = 1 + sp * 0.05;
          FP.L.forEach((c, i) => { const y = Y - 62 + ((c.y0 + u * 1.0 + this.t * 4) % 92), w = this.t * c.rs + c.ph;
            Mx.compose(v.set(c.x + Math.sin(w * 0.3) * 1.2, y, c.z + Math.cos(w * 0.3) * 1.2), q.setFromEuler(e3.set(Math.PI / 2 * 0.0 + Math.sin(w) * 0.5, c.ry + w * 0.2, Math.cos(w) * 0.4)), sv.set(c.s * k, c.s * k * st, c.s * k)); FP.im.setMatrixAt(i, Mx); });
          FP.im.instanceMatrix.needsUpdate = true; } }
      const PW = this.petalWalls;
      if (PW) { const kw = clamp((beat - FALL - 0.2) / 0.9, 0, 1) * (1 - clamp((beat - (PARK - 0.8)) / 1.0, 0, 1)), kf = clamp((beat - (PETAL - 1.2)) / 1.0, 0, 1) * (1 - clamp((beat - (PARK - 0.8)) / 1.0, 0, 1));
        for (const o of this.petalSheets) { o.visible = kw > 0; o.material.uniforms.uK.value = kw; o.material.uniforms.uT.value = this.t; }
        for (const [o, k] of [[PW.walls, kw], [PW.floor, kf]]) { o.visible = k > 0; if (k > 0) { const U = o.material.uniforms; U.uK.value = k; U.uT.value = this.t + (beat - FALL) * 2.0; if (head) U.uHead.value.set(head.x, head.y, head.z); } } }
    };
  }
  // ------------------------------------------------------------ bars 73-122 (round 14)
  roomRugs() {
    // (round 19, Jerry 2026-12-21 07:11: the small things that are not beautiful) the dusk bedroom and the tatami room
    // had wide bare floors between their pieces: rugs (the dusk room) and floor cushions in twos and threes (the tatami)
    const r = rng(5151), PX = -Math.SQRT1_2, PZ = Math.SQRT1_2, mid = this.midline(), O = this.realObjs;
    const put = (zn, b0, b1, every, fn) => { let acc = r() * every; for (const m of mid) { if (m.beat < b0 || m.beat >= Math.min(b1, this.endBeat - 1)) continue; if ((acc -= 1) > 0) continue; acc = every * (0.7 + r() * 0.6); fn(m, r() < 0.5 ? 1 : -1); } };
    const at = (m, sd, lat) => ({ x: m.x + PX * sd * lat, z: m.z + PZ * sd * lat });
    if (DUSK < this.endBeat) put('dusk', DUSK + 0.3, SKY - 0.4, 6, (m, sd) => {
      const c = at(m, sd, 1.5 + r() * 3.5); if (distToPath(this.P, c.x, c.z, m.beat - 5, m.beat + 5) < 0.5) return;
      const o = rug(2.6 + r() * 1.6, 1.8 + r() * 1.2, Math.floor(r() * 3), r() < 0.45); o.position.set(c.x, this.groundAt(c.x, c.z) + 0.03, c.z); o.rotation.y = Math.PI / 4 + (r() - 0.5) * 0.5; o.castShadow = false;
      o.visible = false; this.root.add(o); O.dusk.push(o); });
    if (WASHI < this.endBeat) put('washi', WASHI + 0.3, SAKURA - 0.4, 5, (m, sd) => {
      const c = at(m, sd, 2.4 + r() * 3.5), g = new THREE.Group(), n = 2 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) { const z = makeZabuton(r); const a = i / n * 6.28 + r() * 0.4; z.g.position.set(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1); z.g.rotation.y = a + Math.PI / 2; g.add(z.g); }
      if (!this.fits(c.x - 1.4, c.x + 1.4, c.z - 1.4, c.z + 1.4, { b0: m.beat - 6, b1: m.beat + 6 })) return;
      g.position.set(c.x, this.groundAt(c.x, c.z), c.z); g.visible = false; this.root.add(g); O.washi.push(g); this.boxes.push({ x0: c.x - 1.4, x1: c.x + 1.4, z0: c.z - 1.4, z1: c.z + 1.4 }); });
  }
  finaleSet() {
    if (PARK > this.endBeat - 2) return;
    const P = this.P, r = rng(7373), Y = CLIFFY, O = this.realObjs, objs = this.finObjs = [], PX = -Math.SQRT1_2, PZ = Math.SQRT1_2;
    const nextOf = (zn) => { const i = REALZ.findIndex(q => q[0] === zn); return REALZ[i + 1] ? REALZ[i + 1][1] : 1e9; };
    const cutOf = (zn) => REALZ.find(q => q[0] === zn)[1];
    const add = (zn, o, b, lead = 3.0, grow = true) => { o.userData.grows = true; o.userData.show = Math.max(cutOf(zn) - swa(cutOf(zn)), b - lead - r() * 0.4); o.userData.hide = nextOf(zn) + swb(nextOf(zn));
      o.userData.sy = o.scale.y; o.userData.pop = grow; o.visible = false; if (!o.parent) this.root.add(o); O[zn].push(o); objs.push(o); return o; };
    const clear = (x, z, rad, H, b, canopy = 0) => this.clearView(x, z, rad, H, b, canopy, [], 2);
    const mids = (b0, b1) => this.midline().filter(m => m.beat >= b0 && m.beat < Math.min(b1, this.endBeat - 1));
    const faceMid = (x, z, m) => Math.atan2(m.x - x, m.z - z);
    const placeAt = (zn, p, x, z, ry, b, lead = 3, opt = {}) => { if (!this.put(p, x, z, ry, { b0: b - 6, b1: b + 6, ...opt })) return null; add(zn, p.g, b, lead); if (p.update) this.updaters.push(p); return p; };
    // along a stretch of the way's middle: every s0-s1 metres, on one side or the other
    const along = (b0, b1, s0, s1, fn) => { let acc = r() * s1; for (const m of mids(b0, b1)) { if ((acc -= 1) > 0) continue; acc = s0 + r() * (s1 - s0); fn(m, r() < 0.5 ? 1 : -1); } };
    const tryPut = (zn, mk, m, sd, lat0, lat1, tall = false, lead = 3, opt = {}) => {
      for (let t = 0; t < 5; t++) { const lat = lat0 + r() * (lat1 - lat0), x = m.x + PX * sd * lat + (r() - 0.5) * 1.6, z = m.z + PZ * sd * lat + (r() - 0.5) * 1.6, p = mk();
        if (tall && !clear(x, z, Math.max(p.w, p.d) * 0.4, p.h, m.beat, p.crown || 0)) continue; const q = placeAt(zn, p, x, z, faceMid(x, z, m), m.beat, lead, opt); if (q) return q; }
      return null; };
    // a set piece near beat b: tried at the way's side, a little before and after b
    const hero = (zn, mk, b, lat0 = 3, lat1 = 6, tall = true) => { const M = mids(b - 1.5, b + 1.5); for (let t = 0; t < 14; t++) { const m = M[Math.floor(r() * M.length)]; if (!m) break; const p = tryPut(zn, mk, m, r() < 0.5 ? 1 : -1, lat0, lat1, tall); if (p) return p; } return null; };
    this.finFx = {};
    const F = this.finFx;
    const PG = [0x5f9a3e, 0x6fae48, 0x7fbe52, 0x4f8a36, 0x8cc85c];

    // ---- bars 73.3-77.2: the park, a summer afternoon (the film: the swings, her father pushing; the sandbox)
    if (PARK < this.endBeat) {
      const zn = 'park', b1 = NURSE;
      hero(zn, () => makeSwingSet(r), 294.6, 3.2, 5.5); hero(zn, () => makeSwingSet(r), 296.5, 4, 7);
      hero(zn, () => makeSlide(r), 298.4, 3.5, 6); hero(zn, () => makeSandbox(r), 301.6, 2.6, 5, false); hero(zn, () => makeSandbox(r), 303.5, 3, 6, false);
      along(PARK - 1, b1, 4, 6.5, (m, sd) => { tryPut(zn, () => makeTree(rng(Math.floor(m.x * 13 + m.z * 7)), r() < 0.3, PG, true), m, sd, 6, 13, true, 3.4); });
      along(PARK - 1, b1, 2, 3.4, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.25 ? makeBench(r) : k < 0.6 ? makeMeadowBush(r, BLOOMC.field) : k < 0.8 ? makeShrub(r) : makeBloom(r, BLOOMC.field), m, sd, 2.2, 6, false); });
      along(PARK, b1, 4, 7, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.5 ? makeMossRock(r) : makeBloom(r, BLOOMC.swing), m, sd, 1.8, 3.2, false); });
      // (round 19) picnic blankets with a basket, here and there on the grass
      along(PARK + 0.5, b1, 11, 15, (m, sd) => { const lat = 3.5 + r() * 3, x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat; if (distToPath(P, x, z, m.beat - 4, m.beat + 4) < 2.4) return;
        const g = new THREE.Group(), bl = rug(2.4, 1.9, 1, false); g.add(bl);
        const bk = new THREE.Group(), wk = mat(0xb88a54, { r: 0.85 }); bk.add(mesh(rbox(0.6, 0.34, 0.42, 0.06), wk, 0, 0.2, 0)); const hd = mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 16, Math.PI), wk, 0, 0.37, 0, false); bk.add(hd); bk.position.set(0.5, 0, -0.3); g.add(bk);
        g.add(mesh(cyl(0.12, 0.12, 0.05, 14), mat(0xe8e2d6, { r: 0.5 }), -0.4, 0.09, 0.2, false));
        g.position.set(x, Y, z); g.rotation.y = r() * 6.28; add(zn, g, m.beat, 3.2); });
      along(PARK, b1, 9, 13, (m, sd) => { tryPut(zn, () => makePicket(r, 3.5 + r() * 2.5), m, sd, 5.5, 8, false); });   // (round 19: the thin green rail read as a lone stick from above)
      along(PARK + 1, b1, 12, 18, (m, sd) => { tryPut(zn, () => makeParkBall(r), m, sd, 2, 3.5, false); });
    }
    // ---- bars 77.3-79.3: her room at night as a little girl (the film: her father by the bed, the toys round her)
    if (NURSE < this.endBeat) {
      const zn = 'nurse', b1 = LAB;
      const bed = hero(zn, () => { const b = makeBed(), S = 0.34; b.g.scale.setScalar(S); b.w *= S; b.d *= S; b.h *= S; return b; }, 310, 3.6, 7, false); if (bed) { const br = makeBear(); br.g.scale.setScalar(0.62); br.g.position.set(-3.2, 1.6, -1.2); br.g.rotation.y = 1.2; bed.g.add(br.g); }
      hero(zn, () => makeToyShelf(r), 308.4, 3, 6, false); hero(zn, () => makeToyShelf(r), 312.5, 3, 6, false);
      along(NURSE - 0.5, b1, 3, 5, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.45 ? makePlush(r) : k < 0.6 ? makeToyPile(r) : k < 0.75 ? makeCushion(r) : k < 0.88 ? makeBooks(r) : makeToyTower(r), m, sd, 1.8, 4.5, false); });
      along(NURSE, b1, 8, 11, (m, sd) => { const L = tryPut(zn, () => makeLamp(r, 1.1), m, sd, 3.5, 6, true); if (L && L.react) L.react(); });
      along(NURSE - 0.5, b1, 5, 8, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.4 ? makeTansu(r) : k < 0.7 ? makeChest(r) : k < 0.85 ? makeBigPlant(r) : makeReadingNook(r), m, sd, 4.5, 8, true); });
      // (the film, bar 77.3: photographs of the days with him drift by in the pink as the park goes) photos afloat by the way
      F.photos = [];
      for (const m of mids(NURSE - 2.6, NURSE + 2).filter((_, i) => i % 2 === 0)) { const sd = r() < 0.5 ? 1 : -1, lat = 2.2 + r() * 5, g = new THREE.Group();
        const ph = mesh(new THREE.PlaneGeometry(1.1, 0.96), new THREE.MeshStandardMaterial({ map: photoTex(Math.floor(r() * 8)), roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: photoTex(Math.floor(r() * 8)), emissiveIntensity: 0.25 }), 0, 0, 0, false); g.add(ph);
        g.position.set(m.x + PX * sd * lat, Y + 1.4 + r() * 2.6, m.z + PZ * sd * lat); g.rotation.set(-0.9 + (r() - 0.5) * 0.6, r() * 6.28, (r() - 0.5) * 0.5);
        add(zn, g, m.beat, 2.4, false); F.photos.push({ g, y: g.position.y, ph: r() * 6.28, ry: g.rotation.y }); }
      // a mobile of stars and a moon turning slowly over her bed
      if (bed) { const mo = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: 0xffe6a0, toneMapped: false }); mo.position.set(0, 3.6, -0.3);
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, s = mesh(sphere(8), sm, Math.cos(a) * 0.6, -0.4 - (i % 2) * 0.25, Math.sin(a) * 0.6, false); s.scale.setScalar(0.08); mo.add(s); mo.add(mesh(cyl(0.004, 0.004, 0.4 + (i % 2) * 0.25, 3), mat(0xdddddd), Math.cos(a) * 0.6, -0.2 - (i % 2) * 0.12, Math.sin(a) * 0.6, false)); }
        bed.g.add(mo); F.mobile = mo; }
    }
    // ---- bars 79.4-81.2: his desk of screens at night (the film: his back, the blue light of the screens)
    if (LAB < this.endBeat) {
      const zn = 'lab', b1 = HOME;
      hero(zn, () => makeDesk(r), 316.6, 3, 5.5); hero(zn, () => makeDesk(r), 319.2, 3, 6);
      along(LAB - 0.5, b1, 4, 6, (m, sd) => { tryPut(zn, () => makeRack(r), m, sd, 4.5, 8, true); });
      along(LAB - 0.5, b1, 5, 8, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.5 ? makeCrate(r) : makeDrum(r), m, sd, 2, 4, false); });
      // a great sheet of light standing at the far side: the planet's orbit, numbers, lines (his work)
      { const m = mids(317.5, 318.5)[0]; if (m) { const sd = 1, x = m.x + PX * sd * 9, z = m.z + PZ * sd * 9, g = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ map: screenTex(1), transparent: true, opacity: 0.6, color: 0x9fe6ff, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
        const s = mesh(new THREE.PlaneGeometry(8, 5), sm, 0, 3.4, 0, false); s.renderOrder = 6; g.add(s); const gl = glow(0x6fd8ff, 12, 0.3); gl.position.y = 3.4; g.add(gl);
        g.position.set(x, Y, z); g.rotation.y = faceMid(x, z, m); if (clear(x, z, 2, 6, m.beat)) add(zn, g, m.beat, 3.4); } }
      for (const m of mids(LAB, b1).filter((_, i) => i % 6 === 0)) { const sd = r() < 0.5 ? 1 : -1, x = m.x + PX * sd * (2.6 + r() * 4), z = m.z + PZ * sd * (2.6 + r() * 4);
        if (distToPath(P, x, z, m.beat - 4, m.beat + 4) < 1.6) continue; const c = mesh(cableGeo(Math.floor(r() * 5), 4 + r() * 4), mat(0x101418, { r: 0.6 }), x, Y, z, false); c.rotation.y = r() * 6; add(zn, c, m.beat, 3, false); }
    }
    // ---- bars 81.2-84.1: the kitchen and Christmas (the film: cooking with him, the cake and the tree, the bear as a present)
    if (HOME < this.endBeat) {
      const zn = 'home', b1 = SHRINE;
      const tree = hero(zn, () => { const t = makeXmasTree(r); t.g.scale.setScalar(1.4); t.w *= 1.4; t.d *= 1.4; t.h *= 1.4; return t; }, 326.5, 3.6, 7); this.xmasTree = tree;
      hero(zn, () => makeCakeTable(r), 324.6, 3, 5.5, false); hero(zn, () => makeCakeTable(r), 329.4, 3, 6, false);
      { const p = hero(zn, () => { const b = makeBear(); b.g.scale.setScalar(0.34); b.w = 1.4; b.d = 1.4; b.h = 1.8; return b; }, 327.6, 2.4, 4, false); if (p) { const bow = mesh(sphere(10), mat(0xd8323a, { r: 0.4 }), 0, 3.4, 1.0, false); bow.scale.set(0.65, 0.36, 0.24); p.g.add(bow); } }
      along(HOME, b1, 6, 9, (m, sd) => { tryPut(zn, () => makeCounter(r, 3 + r() * 2), m, sd, 5, 8, false); });
      // (round 16: the room was a bare floor with things dotted on it.) Presents lie in heaps; corners of a lived-in room
      // (a reading chair with its lamp and rug, a desk, a chest of drawers, a big plant) fill the sides
      const giftHeap = () => { const g = new THREE.Group(), n = 3 + Math.floor(r() * 3), parts = []; for (let i = 0; i < n; i++) { const p = makeGift(r), a = r() * 6.28, d = i ? 0.35 + r() * 0.3 : 0; p.g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); p.g.rotation.y = r() * 6; g.add(p.g); parts.push(p); }
        return { g, w: 1.5, d: 1.5, h: 0.8, kind: 'gifts', react() { parts.forEach(p => p.react()); } }; };
      along(HOME - 0.5, b1, 2.4, 3.6, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.5 ? giftHeap() : k < 0.7 ? makeCushion(r) : k < 0.85 ? { g: makeChair(COL.rose), w: 1.2, d: 1.2, h: 1.3, kind: 'chair' } : makeBigPlant(r), m, sd, 1.8, 4.2, false); });
      along(HOME, b1, 4, 6, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.35 ? makeReadingNook(r) : k < 0.55 ? makeDeskCorner(r) : k < 0.75 ? makeTansu(r) : makeBigPlant(r), m, sd, 4, 7, false); });
      along(HOME, b1, 10, 13, (m, sd) => { tryPut(zn, () => makeWindowWall(4.6, 3.6, { glass: 0x3a3050, glow: 0x6a4a8a, cols: 3 }), m, sd, 8.5, 10.5, true); });
      // a string of little warm lights across the room
      { const n = 90, pos = new Float32Array(n * 3), M = mids(HOME, b1); for (let i = 0; i < n; i++) { const m = M[Math.floor(i / n * M.length)] || M[0], sd = i % 2 ? 1 : -1, lat = 6 + Math.sin(i * 0.7) * 1.5;
          pos[i * 3] = m.x + PX * sd * lat; pos[i * 3 + 1] = Y + 4.2 + Math.sin(i * 0.9) * 0.25; pos[i * 3 + 2] = m.z + PZ * sd * lat; }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex(), color: 0xffd080, size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; add(zn, pts, HOME, 3, false); F.homeLights = pts; }
    }
    // ---- bars 84.2-88.1: the shrine in spring (the film: the cherries, the stone path with him, the red gates)
    if (SHRINE < this.endBeat) {
      const zn = 'shrine', b1 = HANGAR;
      hero(zn, () => makeShrineHall(r), 335.6, 9, 13); hero(zn, () => makeShrineHall(r), 343.5, 10, 14);     // (round 16, Jerry's reference: the shrine's hall itself, beside the way)
      along(SHRINE - 1, b1, 3, 5, (m, sd) => { tryPut(zn, () => makeCherry(rng(Math.floor(m.x * 31 + m.z * 17)), 1.05 + r() * 0.3), m, sd, 4.5, 11, true, 3.4); });
      along(SHRINE, b1, 2.0, 3.2, (m, sd) => { const k = r(); tryPut(zn, () => { if (k < 0.5) { const t = makeToro(r); t.g.scale.setScalar(1.6); t.w *= 1.6; t.d *= 1.6; t.h *= 1.6; return t; } return k < 0.8 ? makeMossRock(r) : makeShrub(r); }, m, sd, 2.0, 3.8, false); });
      along(340, b1, 3, 5, (m, sd) => { tryPut(zn, () => makeRedFence(3 + r() * 2), m, sd, 2.6, 3.6, false); });
      // the red gates over the way, one after another (each on a straight, standing across it)
      for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1]; if (b.beat < 340.5 || a.beat > Math.min(b1 - 0.3, this.endBeat - 1)) continue;
        const L = (b.beat - a.beat) * MPB, ux = a.dir === 'A' ? 1 : 0, uz = 1 - ux;
        for (let s = 2.4; s < L - 2.4; s += 4.2) { const bt = a.beat + s / MPB; if (bt < 340.5 || bt > b1 - 0.3) continue; const t = makeTorii(r, 4.8, 3.6);
          const md = bt < PINKSTOP + 0.5 ? COMP / 2 : 0, x = a.x + ux * s - md, z = a.z + uz * s + md;      // (pass 2: no sight test: the gates stand over the way, low enough that the camera sees the line through them; round 15, Jerry 2026-12-20 16:09: centred between the two lines, amber and pink, not on the one you steer)
          t.g.position.set(x, Y, z); t.g.rotation.y = a.dir === 'A' ? Math.PI / 2 : 0; add(zn, t.g, bt, 3.2);
          for (const sd of [-1, 1]) this.boxes.push({ x0: x + uz * sd * 2.4 - 0.3, x1: x + uz * sd * 2.4 + 0.3, z0: z + ux * sd * 2.4 - 0.3, z1: z + ux * sd * 2.4 + 0.3 }); } }
      { const n = this.low ? 240 : 460, im = new THREE.InstancedMesh(petalGeo(), mat(0xffffff, { r: 0.7, side: THREE.DoubleSide, unique: true }), n), L = [], cc = new THREE.Color(), M = mids(SHRINE - 1, b1);
        for (let i = 0; i < n; i++) { const m = M[Math.floor(r() * M.length)] || M[0]; L.push({ x: m.x + (r() - 0.5) * 26, z: m.z + (r() - 0.5) * 26, y0: r() * 9, sp: 0.6 + r() * 0.6, ph: r() * 6.28, s: 0.14 + r() * 0.1 }); im.setColorAt(i, cc.set(SAKURAC[i % SAKURAC.length])); }
        im.frustumCulled = false; add(zn, im, SHRINE, 3, false); F.petals = { im, L }; }
    }
    // ---- bars 88.1-92.2: his side. The hangar at night (the film: the satellite picture of the planet; he builds the pod)
    if (HANGAR < this.endBeat) {
      const zn = 'hangar', b1 = HILL;
      // the satellite's picture, on a great screen at the far end: the planet, grey on black, slowly turning
      { const m = mids(352, 353)[0]; if (m) { const sd = 1, x = m.x + PX * sd * 11, z = m.z + PZ * sd * 11, g = new THREE.Group();
        const sm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: false, toneMapped: false,
          vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `uniform float uT; varying vec2 vUv;
            float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
            void main() { vec2 p = (vUv - vec2(0.5, 0.56)) * vec2(1.78, 1.0); float d = length(p), R = 0.36; vec3 c = vec3(0.02);
              if (d < R) { vec3 n = vec3(p, sqrt(R * R - d * d)) / R; float lon = atan(n.x, n.z) + uT * 0.05, la = asin(n.y);
                float w = 0.5 * n1(vec2(lon * 3.0, la * 6.0)) + 0.3 * n1(vec2(lon * 7.0, la * 13.0) + 3.0) + 0.2 * n1(vec2(lon * 15.0, la * 25.0));
                float band = sin(la * 22.0 + w * 5.0); c = vec3(0.15 + 0.55 * smoothstep(-0.6, 0.9, band) * (0.6 + 0.4 * w)); c *= 0.35 + 0.75 * max(0.0, dot(n, normalize(vec3(-0.5, 0.4, 0.8)))); }
              c += vec3(0.5) * smoothstep(0.012, 0.0, abs(d - R)) * 0.3;
              c += vec3(0.7, 0.75, 0.8) * step(0.985, fract(vUv.y * 60.0)) * 0.05;
              c = mix(c, vec3(0.9), step(abs(vUv.x - 0.08), 0.05) * step(abs(vUv.y - 0.92), 0.02) * 0.6);
              gl_FragColor = vec4(c, 1.0); }` });
        const sc0 = mesh(new THREE.PlaneGeometry(12, 6.75), sm, 0, 4.2, 0, false); g.add(sc0); g.add(mesh(rbox(12.6, 7.3, 0.3, 0.05), mat(0x15161a, { r: 0.5 }), 0, 4.2, -0.2));
        const gl = glow(0xdde4ee, 16, 0.12); gl.position.y = 4.2; g.add(gl); g.position.set(x, Y, z); g.rotation.y = faceMid(x, z, m); add(zn, g, m.beat, 3.6); F.satMat = sm; } }
      // the pod he is building, in scaffolding, lit by work lamps
      { const pod = hero(zn, () => makePod(r), 359.5, 4, 6.5); if (pod) { for (const [dx, dz, ry] of [[2.4, 0, 0], [-2.4, 0, 0]]) { const s = makeScaffold(r, 1.4, 3.0, 4.4); s.g.position.set(dx, 0, dz); s.g.rotation.y = ry; pod.g.add(s.g); } F.pod0 = pod; } }
      hero(zn, () => makeScaffold(r), 355.5, 4, 7); hero(zn, () => makeScaffold(r), 363, 4, 7);
      along(HANGAR, b1, 3, 5, (m, sd) => { tryPut(zn, () => makeWorkLamp(r), m, sd, 2.2, 4.2, false); });
      along(HANGAR - 0.5, b1, 2, 3.5, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.55 ? makeCrate(r) : makeDrum(r), m, sd, 1.8, 5, false); });
      along(HANGAR, b1, 6, 9, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.5 ? makeScaffold(r, 2.4 + r() * 1.2, 1.4, 4 + r() * 2.4) : makeRack(r), m, sd, 5, 9, true); });
      for (const m of mids(HANGAR, b1).filter((_, i) => i % 5 === 0)) { const sd = r() < 0.5 ? 1 : -1, x = m.x + PX * sd * (2.4 + r() * 4), z = m.z + PZ * sd * (2.4 + r() * 4);
        if (distToPath(P, x, z, m.beat - 4, m.beat + 4) < 1.6) continue; const c = mesh(cableGeo(5 + Math.floor(r() * 5), 4 + r() * 5), mat(0x15181c, { r: 0.6 }), x, Y, z, false); c.rotation.y = r() * 6; add(zn, c, m.beat, 3, false); }
      // sparks where he works (on the taps: World.react)
      { const n = 120, im = new THREE.InstancedMesh(geo('spark', () => new THREE.BoxGeometry(0.05, 0.05, 0.22)), new THREE.MeshBasicMaterial({ color: 0xffd070, toneMapped: false }), n); im.count = 0; im.frustumCulled = false; this.root.add(im); F.sparks = { im, L: [] }; }
    }
    // ---- bars 92.3-95.4: the hill over the city under the red sky (the film: the two of them watching; rockets going up)
    if (HILL < this.endBeat) {
      const zn = 'hill', b1 = LAUNCH;
      along(HILL - 0.5, b1, 7, 11, (m, sd) => { const p = tryPut(zn, () => { const t = new THREE.Group(), H = 5 + r() * 3, mesh0 = new THREE.Mesh(bareTree(r, H).geo, mat(0x1a1014, { r: 0.9 })); mesh0.castShadow = true; t.add(mesh0); return { g: t, w: 1.2, d: 1.2, h: H, kind: 'bare' }; }, m, sd, 5, 11, true, 3.4); });
      along(HILL, b1, 2.6, 4.5, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.65 ? makeHillRock(r) : makeMeadowBush(r, [0x4a3a44, 0x5a4652]), m, sd, 2, 5, false); });
      along(HILL + 1, b1, 8, 12, (m, sd) => { tryPut(zn, () => makeRail(4 + r() * 3), m, sd, 6.5, 9, false); });
      // the city far below and ahead, its lights; the planet, huge, low over it; rockets going up out of the city
      { const M = mids(HILL, b1), m = M[Math.floor(M.length / 2)] || M[0], n = this.low ? 1400 : 3000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), C = new THREE.Color();
        for (let i = 0; i < n; i++) { const a = (r() - 0.5) * 2.2, d = 90 + Math.pow(r(), 0.7) * 320; pos[i * 3] = m.x + (Math.cos(a) * 0.7071 - Math.sin(a) * 0.7071) * d; pos[i * 3 + 1] = Y - 55 + r() * 4; pos[i * 3 + 2] = m.z + (Math.sin(a) * 0.7071 + Math.cos(a) * 0.7071) * d;
          C.set(r() < 0.75 ? 0xffd8a0 : r() < 0.5 ? 0xffffff : 0xff8a6a); col.set([C.r, C.g, C.b], i * 3); }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const city = new THREE.Points(gg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); city.frustumCulled = false; add(zn, city, HILL, 3, false);
        const pl = new THREE.Mesh(new THREE.SphereGeometry(230, 64, 40), planetMat()); pl.position.set(m.x + 0.7071 * 520, Y + 120, m.z + 0.7071 * 520); pl.frustumCulled = false; add(zn, pl, HILL, 3, false); F.hillPlanet = pl;
        F.rockets = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0e0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(4);
          const trail = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xfff0f0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
          const a = (r() - 0.5) * 1.6, d = 160 + r() * 160; const base = new THREE.Vector3(m.x + (Math.cos(a) * 0.7071 - Math.sin(a) * 0.7071) * d, Y - 50, m.z + (Math.sin(a) * 0.7071 + Math.cos(a) * 0.7071) * d);
          this.root.add(s, trail); s.visible = trail.visible = false; F.rockets.push({ s, trail, base, t0: -99 }); } }
    }
    // ---- bars 96-99: the pod on its pad; the amber line stops by it; bar 98.3 the pillar of light it goes up in
    if (LAUNCH < this.endBeat) {
      const zn = 'launch', b1 = VOID, PB = PILLARB + 4.6, k = segAt(P, PB), d = P[k].dir, q = this.posAt(PB), ux = d === 'A' ? 1 : 0, uz = 1 - ux;
      // the pad stands ahead, off the way on its far side (the side up the picture), so that the pillar goes up in front of us
      const px = q.x + uz * 15, pz = q.z + ux * 15;
      const pod = makePod(r); pod.g.scale.setScalar(1.5); pod.g.position.set(px, Y, pz); add(zn, pod.g, LAUNCH, 4.5);
      for (const [dx, dz] of [[3.4, 0], [-3.4, 0], [0, 3.4]]) { const sc0 = makeScaffold(r, 1.6, 1.6, 7); sc0.g.position.set(px + dx, Y, pz + dz); add(zn, sc0.g, LAUNCH, 4.5); F.gantry = (F.gantry || []).concat(sc0.g); } this.boxes.push({ x0: px - 1.6, x1: px + 1.6, z0: pz - 1.6, z1: pz + 1.6, prop: pod }); F.pod = pod;
      const pad = mesh(new THREE.CylinderGeometry(6.6, 6.8, 0.18, 48), mat(0x2a3640, { r: 0.4, m: 0.5 }), px, Y + 0.09, pz); pad.receiveShadow = true; add(zn, pad, LAUNCH, 4.5, false);
      const ring = mesh(new THREE.TorusGeometry(6.5, 0.1, 8, 64), new THREE.MeshBasicMaterial({ color: 0x7ff6ff, toneMapped: false }), px, Y + 0.2, pz, false); ring.rotation.x = Math.PI / 2; add(zn, ring, LAUNCH, 4.5, false);
      along(LAUNCH - 1, b1, 2.6, 4, (m, sd2) => { tryPut(zn, () => makeBeacon(r), m, sd2, 1.8, 3.4, false); });
      along(LAUNCH - 1, b1, 4, 6, (m, sd2) => { const k2 = r(); tryPut(zn, () => k2 < 0.4 ? makeCrate(r) : k2 < 0.7 ? makeDrum(r) : makeWorkLamp(r), m, sd2, 3, 7, false); });
      along(LAUNCH - 1, b1, 9, 13, (m, sd2) => { tryPut(zn, () => makeScaffold(r, 2 + r(), 1.6, 5 + r() * 3), m, sd2, 6, 10, true); });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, b = makeBeacon(r); b.g.position.set(px + Math.cos(a) * 7.4, Y, pz + Math.sin(a) * 7.4); add(zn, b.g, LAUNCH, 4.5); }
      // the pillar: a column of cyan-white light from the pad up into the sky, a glow at its foot, motes streaming up
      const tex = canvasTex(32, 256, (c, W, H) => { const gr = c.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); });
      const pg = new THREE.Group(); pg.position.set(px, Y, pz); this.root.add(pg); pg.visible = false;
      const pm = [0.3, 0.6, 0.95].map(o => new THREE.MeshBasicMaterial({ map: tex, color: 0xc8fcff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      for (const [R, m] of [[7, pm[0]], [3.4, pm[1]], [1.4, pm[2]]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 400, 32, 1, true).translate(0, 200, 0), m); c.frustumCulled = false; pg.add(c); }
      const base = glow(0xc8fcff, 34, 0.9); base.position.y = 2; base.material.fog = false; pg.add(base);
      const n = 260, mp = new Float32Array(n * 3), seeds = []; for (let i = 0; i < n; i++) seeds.push([(r() - 0.5) * 10, r() * 120, (r() - 0.5) * 10, 4 + r() * 10]);
      const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
      const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: glowTex(), color: 0xd8ffff, size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); motes.frustumCulled = false; pg.add(motes);
      F.pillar = { g: pg, pm, base, motes, mp, seeds };
    }
    // ---- round 18 (Jerry 2026-12-21 04:54: "more elements and detail in some scenes"): the rooms of bars 77-92 get what
    // reads from afar (rugs on the floor, walls with windows, things strung across overhead) and more finished pieces
    {
      const flat = (zn, o, b, lead = 5) => add(zn, o, b, lead, false);
      const across = (zn, m, H, cols, lead = 6, bulbC = 0xfff0d0) => {      // a string of flags and little lights across the way
        const g = new THREE.Group(), n = 22, pts = [], tilt = (r() - 0.5) * 4;
        for (let k = 0; k <= n; k++) { const u = k / n, lat = lerp(-12, 12, u), sag = 1.8 * Math.sin(Math.PI * u); pts.push(new THREE.Vector3(m.x + PX * lat + tilt * u * 0.3, Y + H - sag, m.z + PZ * lat - tilt * u * 0.3)); }
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4a3a38 })));
        const fg = geo('flag', () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.9, 0], 3)); q.computeVertexNormals(); return q; });
        for (let k = 1; k < n; k++) { const p = pts[k];
          if (k % 2) { const f = new THREE.Mesh(fg, mat(cols[Math.floor(r() * cols.length)], { r: 0.9, side: THREE.DoubleSide })); f.position.copy(p); f.rotation.y = Math.atan2(PX, PZ) + Math.PI / 2; g.add(f); }
          else { const b = mesh(sphere(8), mat(bulbC, { e: bulbC, ei: 2.2 }), p.x, p.y - 0.15, p.z, false); b.scale.setScalar(0.13); g.add(b); } }
        return flat(zn, g, m.beat, lead); };
      const rugAt = (zn, m, sd, lat, w, d, k, round) => { const o = rug(w, d, k, round), x = m.x + PX * sd * lat, z = m.z + PZ * sd * lat; o.position.set(x, Y + 0.035, z); o.rotation.y = faceMid(x, z, m) + (r() - 0.5) * 0.3; o.castShadow = false; return flat(zn, o, m.beat, 5); };
      // her room as a little girl: rugs, the walls with night windows, paper stars strung over, the night-light's stars on the floor, more toys, a train going round
      if (NURSE < this.endBeat) {
        const zn = 'nurse', b1 = LAB;
        along(NURSE - 0.5, b1, 6, 9, (m, sd) => rugAt(zn, m, sd, 1 + r() * 3, 3 + r() * 1.6, 2.2 + r() * 1.2, Math.floor(r() * 3), r() < 0.5));
        along(NURSE - 0.5, b1, 8, 11, (m, sd) => { tryPut(zn, () => makeWindowWall(4.4, 3.8, { glass: 0x283068, glow: 0x4a5ac8, cols: 3 }), m, sd, 8.5, 10.5, true, 6); });
        along(NURSE, b1, 13, 17, (m) => across(zn, m, 6.4, [0xffe08a, 0xf6c8d8, 0xbfe0f0, 0xfff4e0], 7, 0xffe6a0));
        hero(zn, () => makeTrainTrack(r), 311.6, 2.8, 5, false);
        along(NURSE, b1, 2.4, 3.8, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.3 ? makeBunny() : k < 0.55 ? makeBlueToy() : k < 0.75 ? makeDomino(r) : k < 0.9 ? makePlush(r) : makeToyPile(r), m, sd, 1.7, 3.6, false); });
        { const n = this.low ? 70 : 140, st = canvasTex(64, 64, (c, W) => { c.translate(32, 32); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, rr = i % 2 ? 11 : 26; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); });
          const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, color: 0xffe9a8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), n);
          const M = mids(NURSE - 0.5, b1), Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), scl = new THREE.Vector3(), L = [];
          for (let i = 0; i < n; i++) { const m = M[Math.floor(r() * M.length)] || M[0], sd = r() < 0.5 ? 1 : -1, lat = 1.2 + r() * 10, s = 0.25 + r() * 0.45; L.push({ x: m.x + PX * sd * lat, z: m.z + PZ * sd * lat, s, a: r() * 6.28, ph: r() * 6.28 }); }
          im.frustumCulled = false; im.renderOrder = 3; flat(zn, im, NURSE, 3);
          this.updaters.push({ update: (t) => { if (!im.visible) return; L.forEach((p, i) => { const k = 0.75 + 0.25 * Math.sin(t * 1.3 + p.ph); q.setFromAxisAngle(v.set(0, 1, 0), p.a + t * 0.05); Mx.compose(v.set(p.x, Y + 0.05, p.z), q, scl.setScalar(p.s * k)); im.setMatrixAt(i, Mx); }); im.instanceMatrix.needsUpdate = true; } }); }
      }
      // Christmas at home: rugs, a fireplace with stockings, a sofa, the windows on both sides, strings of lights and red-green flags overhead
      if (HOME < this.endBeat) {
        const zn = 'home', b1 = SHRINE;
        along(HOME - 0.5, b1, 6, 9, (m, sd) => rugAt(zn, m, sd, 1 + r() * 3, 3.2 + r() * 1.6, 2.4 + r() * 1.2, Math.floor(r() * 3), r() < 0.4));
        hero(zn, () => makeFireplace(r), 325.4, 5, 8); hero(zn, () => makeFireplace(r), 330.6, 5, 8);
        hero(zn, () => makeSofa(r, [0x6f8f6a, 0xb86a6a, 0x7a86a8][Math.floor(r() * 3)]), 323.8, 3.5, 6, false); hero(zn, () => makeSofa(r, 0xb86a6a), 328.6, 3.5, 6, false);
        along(HOME, b1, 7, 10, (m, sd) => { tryPut(zn, () => makeWindowWall(4.6, 3.6, { glass: 0x3a3050, glow: 0x6a4a8a, cols: 3 }), m, sd, 8.5, 10.5, true, 6); });
        along(HOME, b1, 12, 16, (m) => across(zn, m, 6.2, [0xc8323a, 0x2e7a4a, 0xf0c040, 0xf6f2ea], 7, 0xffd080));
        along(HOME, b1, 3, 5, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.4 ? makeGift(r) : k < 0.6 ? makeLamp(r, 1.0) : k < 0.8 ? makeRoundTable(r) : makePlush(r), m, sd, 2, 4.5, false); });
      }
      // the hangar: rocket sections on cradles, tool carts, gas bottles (trusses overhead were tried: from this camera they pass right in front of the lens)
      if (HANGAR < this.endBeat) {
        const zn = 'hangar', b1 = HILL;
        hero(zn, () => makeRocketPart(r), 351.2, 5, 9); hero(zn, () => makeRocketPart(r), 356.6, 5, 9); hero(zn, () => makeRocketPart(r), 362.2, 5, 9);
        along(HANGAR, b1, 6, 9, (m, sd) => { const k = r(); tryPut(zn, () => k < 0.6 ? makeToolCart(r) : (() => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const b = mesh(cyl(0.16, 0.16, 1.3, 12), mat([0x3a8a5a, 0x3a5ab8, 0xb8b8b8][i % 3], { r: 0.4, m: 0.4 }), (i % 3) * 0.36 - 0.36, 0.65, Math.floor(i / 3) * 0.36, true); g.add(b); g.add(mesh(sphere(8), b.material, b.position.x, 1.32, b.position.z, false)).children; g.children[g.children.length - 1].scale.setScalar(0.16); } return { g, w: 1.2, d: 0.8, h: 1.5, kind: 'bottles' }; })(), m, sd, 2.4, 5.5, false); });
      }
    }
    // ---- bars 99-110: the dark of the sim (the film: her alone in the dark, the windows of her tablet round her; a memory: on the sofa with him and the bear)
    if (VOID < this.endBeat) {
      const zn = 'void', b1 = ISLE;
      F.screens = [];
      along(VOID - 0.5, b1, 2.2, 3.6, (m, sd) => { const p = tryPut(zn, () => makeScreen(r), m, sd, 2.4, 9, false, 3.4, { floor: false }); if (p) F.screens.push(p); });
      // the memory going by: a warm little island of her home, the green sofa, the bear, a lamp, floating in the dark
      { const M = mids(420, 422), m = M[Math.floor(M.length / 2)]; if (m) { const sd = -1, x = m.x + PX * sd * 9, z = m.z + PZ * sd * 9, g = new THREE.Group();
        const disc = mesh(new THREE.CylinderGeometry(4.2, 3.2, 1.2, 40), mat(0x6a4a3a, { r: 0.8 }), 0, -0.6, 0); g.add(disc); g.add(mesh(new THREE.CylinderGeometry(4.25, 4.25, 0.06, 40), mat(0xe8c8a0, { r: 0.7 }), 0, 0.02, 0, false));
        const sofa = new THREE.Group(), sm = mat(0x8ac8a0, { r: 0.9 }); sofa.add(mesh(rbox(3.0, 0.5, 1.1, 0.15), sm, 0, 0.45, 0)); sofa.add(mesh(rbox(3.0, 0.9, 0.3, 0.15), sm, 0, 0.9, -0.45));
        for (const s of [-1, 1]) sofa.add(mesh(rbox(0.3, 0.75, 1.1, 0.12), sm, s * 1.5, 0.6, 0)); for (const s of [-0.7, 0.7]) sofa.add(mesh(pillowGeo(1.3, 0.25, 0.9), mat(0xa0dab4, { r: 0.95 }), s, 0.78, 0.05));
        g.add(sofa); const br = makeBear(); br.g.scale.setScalar(0.5); br.g.position.set(-0.6, 0.72, 0); g.add(br.g);
        const lp = makeLamp(r, 1.0); lp.g.position.set(2.4, 0, -0.4); g.add(lp.g); if (lp.react) lp.react();
        const tb = makeTablet(); tb.position.set(0.5, 0.75, 0.2); g.add(tb);
        const wl = glow(0xffc880, 12, 0.5); wl.position.y = 1.5; g.add(wl);
        g.position.set(x, Y - 1.5, z); g.rotation.y = faceMid(x, z, m); add(zn, g, m.beat, 5, false); F.memory = { g, y: Y - 1.5 }; } }
      // motes of light drifting in the dark
      { const n = this.low ? 300 : 700, pos = new Float32Array(n * 3), seed = [], M = mids(VOID, b1);
        for (let i = 0; i < n; i++) { const m = M[Math.floor(r() * M.length)] || M[0]; seed.push([m.x + (r() - 0.5) * 30, Y - 6 + r() * 14, m.z + (r() - 0.5) * 30, r() * 6.28]); }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex(), color: 0x9ab8ff, size: 0.22, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; add(zn, pts, VOID, 3, false); F.voidMotes = { pts, seed, pos }; }
    }
    if (VOID < this.endBeat) deepBuild({ world: this, Y, add, F, VOID, ISLE });   // zone_deep.js: the water under the dark
    // ---- bars 110.3-115: out of the grey fog onto an island of grass in the sky (the film: she is not alone)
    if (ISLE < this.endBeat) {
      const zn = 'isle', b1 = STARS;
      isleBuild({ world: this, r, Y, add, mids, PX, PZ, F, cumulusTex, clear, ISLE, STARS, distToPath, P: this.P });   // zone_isle.js: the mirror
    }
    // ---- bars 115-122: the flight through the stars, into the pyramid (zone_stars.js)
    if (STARS < this.endBeat) flightBuild({ world: this, r, Y, add, mids, F, STARS, low: this.low, distToPath });
    // the sky behind the last places: a dome round the camera, its colours by place; the stars in it
    { const sm = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, fog: false, uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uS: { value: 0 }, uT: { value: 0 }, uMilk: { value: 0 }, uLow: { value: 0 }, uDusk: { value: 0 }, uGlow: { value: new THREE.Color(0xffc878) }, uPlan: { value: 0 }, uPlanC: { value: new THREE.Color(0xd890c8) } },
        vertexShader: `varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uTop, uHor, uGlow, uPlanC; uniform float uS, uT, uMilk, uLow, uDusk, uPlan; varying vec3 vD;
          float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
          float fb(vec3 p) { return 0.5 * n3(p) + 0.25 * n3(p * 2.1) + 0.125 * n3(p * 4.3) + 0.0625 * n3(p * 8.7); }
          void main() { float e = max(vD.y, 0.0); vec3 c = mix(uHor, uTop, pow(e, 0.6)); c = mix(c, uTop * 0.8, uLow * smoothstep(0.0, -0.4, vD.y));
            float lo = mix(smoothstep(-0.05, 0.1, vD.y + 0.3), 1.0, uLow);
            vec3 q = vD * 260.0, i = floor(q); float s = h3(i); float st = step(0.9965, s) * (0.6 + 0.4 * sin(uT * 2.0 + s * 50.0)); c += vec3(st) * uS * lo;
            vec3 q2 = vD * 520.0; float s2 = h3(floor(q2)); c += vec3(0.75, 0.8, 1.0) * step(0.993, s2) * 0.5 * uS * lo;
            // the Milky Way: a great band across the sky, mottled clouds of stars, dark lanes of dust down its middle, violet and blue at its edges
            vec3 ax = normalize(vec3(0.45, 0.62, -0.64)); float dd = dot(vD, ax), w = fb(vD * 5.0 + 3.0), lane = fb(vD * 11.0);
            float band = exp(-pow(dd * (3.0 + 1.6 * w), 2.0)), core = exp(-pow(dd * 9.0, 2.0));
            vec3 mw = mix(vec3(0.22, 0.12, 0.42), vec3(0.22, 0.32, 0.62), w) * band * smoothstep(0.3, 0.8, w) * 0.9 + vec3(0.9, 0.8, 0.78) * core * smoothstep(0.35, 0.8, fb(vD * 8.0)) * 0.45;
            mw *= 1.0 - 0.75 * smoothstep(0.45, 0.75, lane) * core;
            float sd = h3(floor(vD * 900.0)); mw += vec3(0.9, 0.92, 1.0) * step(0.985 - 0.03 * band, sd) * band * 0.7;
            c += mw * uMilk * lo;
            if (uDusk > 0.003) {${DUSK_GLSL}}
            // (round 16, Jerry 2026-12-21: the end was too dark; his style pictures: a vast planet low over the world in a
            // violet and rose dusk.) A huge banded planet low ahead, lit along its lower rim, a soft haze of light round it
            if (uPlan > 0.003) { vec3 pd = normalize(vec3(0.62, 0.13, 0.77)), rt = normalize(cross(pd, vec3(0.0, 1.0, 0.0))), uq = cross(rt, pd);
              float R = 0.36, ca = dot(vD, pd); vec2 q = vec2(dot(vD, rt), dot(vD, uq)) / R; float rr = length(q);
              c += uPlanC * exp(-max(rr - 1.0, 0.0) * 3.0) * 0.35 * uPlan * step(0.0, ca);
              if (rr < 1.0 && ca > 0.0) { float z = sqrt(1.0 - rr * rr); vec3 n = vec3(q, z);
                float lat = n.y * 0.93 + n.x * 0.35, w = fb(vec3(lat * 6.0, n.x * 2.0 + uT * 0.003, 1.0)), band = sin(lat * 14.0 + w * 5.0);
                vec3 pc = mix(uPlanC * 0.55, uPlanC * 1.15, smoothstep(-0.8, 0.9, band)); pc = mix(pc, vec3(1.0, 0.92, 0.95), smoothstep(0.85, 1.0, band) * 0.25);
                float lit = clamp(dot(n, normalize(vec3(-0.5, -0.55, 0.65))), 0.0, 1.0); pc *= 0.35 + 0.8 * lit;
                pc += uGlow * pow(1.0 - z, 2.5) * 0.7;
                c = mix(c, pc, smoothstep(1.0, 0.985, rr) * uPlan); } }
            gl_FragColor = vec4(c, 1.0); }` });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 16), sm); dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false; this.root.add(dome); F.sky = { dome, sm }; }
  }
  finaleUpdate(beat, dt, head, cam) {
    const F = this.finFx; if (!F || beat < PARK - 3) return;
    for (const o of this.finObjs) {
      const k = (beat - o.userData.show) / 0.45, on = k > 0 && beat < o.userData.hide; o.visible = on;
      if (on && o.userData.pop) o.scale.y = o.userData.sy * (k >= 1 ? 1 : Math.max(0.001, ease.back(k)));
    }
    if (F.mobile) F.mobile.rotation.y = this.t * 0.3;
    if (F.photos) for (const Q of F.photos) if (Q.g.visible) { Q.g.position.y = Q.y + Math.sin(this.t * 0.7 + Q.ph) * 0.25; Q.g.rotation.y = Q.ry + Math.sin(this.t * 0.4 + Q.ph) * 0.5; }
    if (F.homeLights && F.homeLights.visible) F.homeLights.material.opacity = 0.75 + 0.25 * Math.sin(this.t * 3);
    if (F.petals && F.petals.im.visible) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      F.petals.L.forEach((c, i) => { const y = CLIFFY + 9 - ((c.y0 + this.t * c.sp * 1.3) % 9.2); M.compose(v.set(c.x + Math.sin(this.t * 0.8 + c.ph) * 0.6, y, c.z + Math.cos(this.t * 0.6 + c.ph) * 0.4), q.setFromEuler(e.set(this.t * c.sp + c.ph, this.t * 0.7 + c.ph, 0)), s.setScalar(c.s)); F.petals.im.setMatrixAt(i, M); });
      F.petals.im.instanceMatrix.needsUpdate = true; }
    if (F.satMat) F.satMat.uniforms.uT.value = this.t;
    if (F.sparks) { const S = F.sparks, M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1); let n = 0;
      S.L = S.L.filter(c => this.t - c.t0 < 0.7); for (const c of S.L) { const t = this.t - c.t0; v.set(c.x + c.vx * t, c.y + c.vy * t - 9 * t * t, c.z + c.vz * t); q.setFromUnitVectors(up, new THREE.Vector3(c.vx, c.vy - 18 * t, c.vz).normalize()); M.compose(v, q, s.setScalar(1 - t / 0.7)); S.im.setMatrixAt(n++, M); }
      S.im.count = n; S.im.instanceMatrix.needsUpdate = true; S.im.visible = n > 0; }
    if (F.hillPlanet && F.hillPlanet.visible) { F.hillPlanet.material.uniforms.uT.value = this.t; const kk = clamp((beat - HILL) / (LAUNCH - HILL), 0, 1); F.hillPlanet.scale.setScalar(1 + 0.18 * kk); F.hillPlanet.position.y = CLIFFY + 120 - 30 * kk; }
    if (F.rockets) for (const R of F.rockets) { const t = this.t - R.t0, on = t >= 0 && t < 6 && beat >= HILL - 1 && beat < LAUNCH + 2; R.s.visible = R.trail.visible = on; if (!on) continue;
      const h = 12 * t + 6 * t * t; R.s.position.set(R.base.x, R.base.y + h, R.base.z); R.s.material.opacity = 0.9 * (1 - t / 6); R.trail.position.copy(R.s.position); R.trail.scale.set(1.4, Math.max(0.01, h), 1); R.trail.material.opacity = 0.35 * (1 - t / 6);
      if (cam) R.trail.rotation.y = Math.atan2(cam.x - R.s.position.x, cam.z - R.s.position.z); }
    if (F.pillar) { const Pl = F.pillar, k = clamp((beat - PILLARB) / 0.5, 0, 1), fade = 1 - clamp((beat - (VOID - 1.5)) / 2.5, 0, 1), on = k > 0 && fade > 0 && beat < VOID + 2;
      Pl.g.visible = on; if (on) { Pl.g.scale.set(1 + 1.2 * Math.exp(-(beat - PILLARB) * 2), Math.max(0.01, k), 1 + 1.2 * Math.exp(-(beat - PILLARB) * 2)); Pl.pm.forEach((m, i) => m.opacity = [0.3, 0.6, 0.95][i] * fade * (0.85 + 0.15 * Math.sin(this.t * 7 + i)));
        Pl.base.material.opacity = 0.9 * fade; Pl.seeds.forEach((s, i) => { const y = (s[1] + this.t * s[3] * 6) % 160; Pl.mp[i * 3] = s[0] * (1 - y / 300); Pl.mp[i * 3 + 1] = y; Pl.mp[i * 3 + 2] = s[2] * (1 - y / 300); }); Pl.motes.geometry.attributes.position.needsUpdate = true; } }
    if (F.pod) { const t = beat - PILLARB, g = F.pod.g; if (t > 0) { g.position.y = CLIFFY + 30 * t * t * 0.08 + 2.5 * t; g.rotation.y = t * 0.6; } else g.position.y = CLIFFY + (beat > PILLARB - 1.2 ? Math.sin(this.t * 40) * 0.03 : 0); F.pod.gl.material.opacity = beat > AMBEREND - 0.5 ? 0.6 + 0.3 * Math.sin(this.t * 4) : 0.35; }
    if (F.screens) for (const s of F.screens) if (s.g.visible) { s.body.position.y += Math.sin(this.t * 0.9 + s.ph) * 0.004; s.body.rotation.z = Math.sin(this.t * 0.5 + s.ph) * 0.06; }
    if (F.memory && F.memory.g.visible) { F.memory.g.position.y = F.memory.y + Math.sin(this.t * 0.6) * 0.3; F.memory.g.rotation.y += dt * 0.05; }
    if (F.voidMotes && F.voidMotes.pts.visible) { const { seed, pos, pts } = F.voidMotes; seed.forEach(([x, y, z, ph], i) => { pos[i * 3] = x + Math.sin(this.t * 0.3 + ph) * 0.8; pos[i * 3 + 1] = y + Math.sin(this.t * 0.5 + ph * 2) * 0.6; pos[i * 3 + 2] = z + Math.cos(this.t * 0.25 + ph) * 0.8; }); pts.geometry.attributes.position.needsUpdate = true; }
    if (F.deep) deepUpdate(F, this.t, this.posAt(beat), F.sky && F.sky.sm.uniforms);
    if (F.flight) flightUpdate(F, this.t, beat);
    if (F.mirror) isleUpdate(F, this.t, this.posAt(beat), F.sky && F.sky.sm.uniforms, beat, ISLE);
    if (F.starPod && F.starPod.g.visible) { F.starPod.g.rotation.y += dt * 0.15; F.starPod.g.position.y = F.starPod.y + Math.sin(this.t * 0.5) * 0.6; const k = clamp((beat - (F.starPod.hide - 2)) / 2, 0, 1); F.starPod.g.scale.setScalar(1.2 * (1 - k) + 0.001); F.starPod.g.userData.tw.material.opacity = 0.55 * (1 - k); }
    if (F.sky) { const D = F.sky, z = realOf(beat), zn = z ? z[0] : '', SK = { hill: DUSK_SK.hill, launch: DUSK_SK.launch, void: [0x2a1a5c, 0xb46c9e, 0.55, 0.3, 0.75, 0xff9ab0, 1, 0xc8a0e8], stars: FLIGHT_SK, isle: [ISLE_SKY[0], ISLE_SKY[1], 0, 0] }[zn];
      D.dome.visible = !!SK && beat > HILL - swa(HILL); if (SK && cam) { D.dome.position.copy(cam); D.sm.uniforms.uTop.value.lerp(new THREE.Color(SK[0]), Math.min(1, dt * 3)); D.sm.uniforms.uHor.value.lerp(new THREE.Color(SK[1]), Math.min(1, dt * 3));
        D.sm.uniforms.uS.value += (SK[2] - D.sm.uniforms.uS.value) * Math.min(1, dt * 1.5); D.sm.uniforms.uMilk.value += (SK[3] - D.sm.uniforms.uMilk.value) * Math.min(1, dt * 1.5); D.sm.uniforms.uLow.value += ((zn === 'stars' || zn === 'void' ? 1 : 0) - D.sm.uniforms.uLow.value) * Math.min(1, dt * 1.5); D.sm.uniforms.uT.value = this.t; D.sm.uniforms.uDusk.value += ((SK[4] || 0) - D.sm.uniforms.uDusk.value) * Math.min(1, dt * 1.5); if (SK[5]) D.sm.uniforms.uGlow.value.lerp(new THREE.Color(SK[5]), Math.min(1, dt * 3)); D.sm.uniforms.uPlan.value += ((SK[6] || 0) - D.sm.uniforms.uPlan.value) * Math.min(1, dt * 1.5); if (SK[7]) D.sm.uniforms.uPlanC.value.lerp(new THREE.Color(SK[7]), Math.min(1, dt * 3));
        if (zn === 'isle' && beat < ISLE + 0.9) { D.sm.uniforms.uTop.value.setHex(ISLE_MIST); D.sm.uniforms.uHor.value.setHex(ISLE_MIST); } } }
  }
  // the answers to taps in bars 73-122 (beside the corner pieces' own)
  finaleReact(c) {
    const F = this.finFx; if (!F || c.beat < PARK - 1) return;
    const zn = this.zone(c.beat);
    if (zn === 'park') this.sprout(c.x, c.z, yAt(this.P, c.beat), 6 + Math.floor(this.r() * 4), BLOOMC.swing);
    if (zn === 'isle') isleTap(F, c.x, c.z, this.t);
    if (zn === 'stars') flightTap(F, c.x, yAt(this.P, c.beat), c.z);
    if (zn === 'void') deepTap(F, c.x, c.z, this.t);
    if (zn === 'hangar' && F.sparks) { const r = this.r, S = F.sparks, p = this.cornerProp; for (let i = 0; i < 16 && S.L.length < 120; i++) S.L.push({ x: c.x + (r() - 0.5) * 2, y: CLIFFY + 0.4, z: c.z + (r() - 0.5) * 2, vx: (r() - 0.5) * 6, vy: 3 + r() * 5, vz: (r() - 0.5) * 6, t0: this.t + r() * 0.05 }); }
    if (zn === 'hill' && F.rockets) { const R = F.rockets.find(q => this.t - q.t0 > 6); if (R) R.t0 = this.t; }
    if (zn === 'void' && F.screens) { let best = null, bd = 1e9; for (const s of F.screens) { const d = Math.hypot(s.g.position.x - c.x, s.g.position.z - c.z); if (d < bd && s.g.visible) { bd = d; best = s; } } if (best && bd < 14) best.react(); }
    if (zn === 'home' && this.xmasTree && Math.hypot(this.xmasTree.g.position.x - c.x, this.xmasTree.g.position.z - c.z) < 16) this.xmasTree.react();
    if (zn === 'park') for (const p of this.props) if (p.kind === 'swingset' && Math.hypot(p.g.position.x - c.x, p.g.position.z - c.z) < 9) p.react();
  }
  realityUpdate(beat, dt, head) {
    const O = this.realObjs; if (!O) return;
    const zq = realOf(beat), zb = zq ? zq[0] : '';
    // each place is there from when the front that brings it starts to when the next one's has passed (sweepUpdate
    // draws each on its own side of the front meanwhile)
    const vis = {}, gone = { cliff: beat >= BATH + swb(BATH) };
    REALZ.forEach(([n, c], i) => { const nx = REALZ[i + 1]; vis[n] = beat >= c - swa(c) && (!nx || beat < nx[1] + swb(nx[1])); gone[n] = !!nx && beat >= nx[1] + swb(nx[1]); });
    const vk = REALZ.map(([n]) => (vis[n] ? 1 : 0) + (gone[n] ? 2 : 0)).join('') + (gone.cliff ? 1 : 0);
    if (vk !== this._zb) {
      this._zb = vk;
      for (const [zn] of REALZ) for (const o of O[zn]) if (!o.userData.grows) o.visible = vis[zn];
      if (this.realFloor) for (const [zn, , z] of REALZ) for (const o of this.realFloor[z] || []) o.visible = vis[zn];
      for (const zn in gone) if (gone[zn]) for (const p of this.cutProps[zn] || []) p.g.visible = false;
      if (vis.bw) this.bwBoxUpdate(beat, true);
    }
    if (zb === 'bath' && this.planet) {
      this.planet.material.uniforms.uT.value = this.t;
      const k = smooth(clamp((beat - (BATH - 1)) / 9.5, 0, 1)), Q = this.planetD;     // it presses down: nearer, larger, lower
      if (Q) { const D = Q.D - 70 * k; this.planet.position.set(Q.C.x + Q.x * D, Q.C.y - D * Math.tan((8 + 4 * k) * Math.PI / 180), Q.C.z + Q.z * D); this.planet.scale.setScalar(260 / 270 * (0.94 + 0.12 * k)); }
    }
    if (zb === 'bath' && this.bathView) { this.bathView.uniforms.uT.value = this.t; this.bathView.uniforms.uGrow.value = 0.46 + 0.3 * smooth(clamp((beat - BATH) / 8.5, 0, 1)); }
    if (this.bathFx && beat > BATH - 1.5 && beat < BW + 1.5) this.bathFxUpdate(beat, dt);
    if (beat >= BW - SWA && beat < DUSK + SWB) {
      this.bwBoxUpdate(beat);
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      for (const [L, im] of this.bwCubeMs) { L.forEach((c, i) => { const t = this.t * c.sp + c.ph;
        M.compose(v.set(c.x, c.y0 + Math.sin(t * 1.3) * 0.35, c.z), q.setFromEuler(e.set(c.rx + t * 0.6, c.ry + t, 0)), s.setScalar(c.S)); im.setMatrixAt(i, M); });
        im.instanceMatrix.needsUpdate = true; }
    }
    if (beat > SKY - 1 && this.streetUpdate) this.streetUpdate(beat, dt);
    if (this.memoryUpdate) this.memoryUpdate(beat, dt, head);
    this.finaleUpdate(beat, dt, head, this._cam);
    if (zb === 'dusk' && this.duskBear && this.duskBear.head) {      // the bear on the bed watches the line go by
      const b = this.duskBear, w = new THREE.Vector3(); b.g.getWorldPosition(w);
      const wx = head.x - w.x, wz = head.z - w.z, d = Math.hypot(wx, wz), yaw = b.g.parent.rotation.y + b.g.rotation.y;
      let rel = Math.atan2(wx, wz) - yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      const want = d < 30 ? clamp(rel, -1.0, 1.0) : 0; b.head.rotation.y += (want - b.head.rotation.y) * Math.min(1, dt * 4);
    }
  }
  bathFxUpdate(beat, dt) {
    const BF = this.bathFx, k = smooth(clamp((beat - BATH) / (BW - BATH - 0.5), 0, 1)), fb = beat - Math.floor(beat), thump = Math.exp(-fb * 9);
    const quake = clamp((beat - 226.5) / 4, 0, 1);                          // (it begins after the crown's first bars; grows to the end)
    BF.shM.opacity = (0.12 + 0.62 * k) * (0.92 + 0.08 * Math.sin(this.t * 3)) + 0.12 * quake * thump; BF.shM.color.setRGB(1, 0.42 - 0.22 * k, 0.32 - 0.18 * k);
    for (const g of BF.shafts) g.scale.set(1, 1, 0.55 + 0.75 * k);
    const j = 0.035 * quake * thump; for (const R0 of BF.room) { R0.g.position.y = R0.y + j * Math.sin(R0.x * 3.1 + beat * 40); R0.g.position.x = R0.x + j * 0.6 * Math.sin(R0.z * 2.3 + beat * 47); }
    for (const C of BF.cracks) { const t = clamp((beat - C.b) / 0.25, 0, 1); C.c.scale.setScalar(Math.max(0.001, C.S * (t < 1 ? ease.out(t) : 1))); }
    if (BF.dust) { const D = BF.dust, on = quake > 0; D.pts.material.opacity = 0.75 * quake; if (on) { D.seed.forEach(([x, z, y0, sp, ph], i) => { const y = 9.5 - ((y0 + this.t * sp * (1 + 2 * thump * quake)) % 9.5); D.pos[i * 3] = x + Math.sin(this.t + ph) * 0.3; D.pos[i * 3 + 1] = CLIFFY + y; D.pos[i * 3 + 2] = z + Math.cos(this.t * 0.8 + ph) * 0.3; }); D.pts.geometry.attributes.position.needsUpdate = true; } }
    if (BF.bub) { const B = BF.bub, M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3();
      B.L.forEach((c, i) => { const t = (this.t * c.sp + c.ph) % 1, age = t * c.life, a = c.a + age * 0.3, d = c.d + age * 0.5, y = CLIFFY + 1.4 + age * 0.9, s = c.s * Math.min(1, t * 8) * (t > 0.92 ? (1 - t) / 0.08 : 1);
        M.compose(v.set(B.T.x + Math.cos(a) * d, y, B.T.z + Math.sin(a) * d), q, sv.setScalar(Math.max(0.0001, s))); B.im.setMatrixAt(i, M); }); B.im.instanceMatrix.needsUpdate = true; }
  }
  hit(x, z, h = HALF) {
    for (const o of this.boxes) {
      if (o.prop && o.prop.g && !o.prop.g.visible) continue;
      if (x + h > o.x0 && x - h < o.x1 && z + h > o.z0 && z - h < o.z1) return o.prop || o;
    }
    return null;
  }
  dispose() {
    this.scene.remove(this.root);
    this.root.traverse(o => { if (o.material && !Array.isArray(o.material) && o.material.userData.keep !== true) { /* shared materials stay cached */ } });
  }
}
// (self-check: single models looked at on their own, proplab.html)
export const __makers = { makePlush, makeToolCart, makeRocketPart, makeShrineHall, makeCakeTable, makeXmasTree, makeGift, makeTorii, makeToro, makeCherry, makeTree, makePine, makeBear, makeRedFence };
