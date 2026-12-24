// Shinjuku, laid out from the real place (not from any picture of it): the street on the east side of the railway, looking
// south. What tells it from every other street in Japan, all of it in one view:
//   the drum      a round-fronted building with three screens side by side (13.1 x 7.4 m each, a ribbon of light under them)
//   the yard      ten tracks on a bank right beside the street, gantries one behind the other, trains both ways, and the
//                 steel girders where the big road goes through under them
//   the far ones  over the tracks the west side's towers (the twin one, the woven one), and down the line the stepped one
//                 with a clock and a spire
// The names on the signs are made up.
//
//   const S = yield* shinjuku(W, b0, b1, { time: 'day' })     day: light.noon     night: light.cityNight
//     gate      how far along the stretch the big road crosses, 0..1 (0.6); the round building stands on its far corner
//     seed      another row of houses
//   Gives back { at(u, s), len, drum }: u metres along the street from b0, s metres to the right of it
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, held, tween, canvasTex, once, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeStreetLamp } from 'models/street.js';
import { groundMat } from '../engine/ground.js';
import { reflects } from '../engine/mirror.js';
import { midline, corners, ring, rng, clock, posAt, K, PI, TAU, lerp } from './land.js';
import { ASPHALT, PAVING, wetMat as rained, glassMat, towers, train, wires, stripes } from './city.js';
import { shop, SHOPS } from './shops.js';
import { crowd } from './folk.js';
import { way } from './way.js';

// metres. WIDE, UP: how wide and high the bank of the railway is; TRACK: from track to track
const WIDE = 46, UP = 3.4, TRACKS = 10, TRACK = 4.4, R = 17, FLOOR = 4.1;
const TIMES = {
  day: { wet: 0, lit: 0.02, road: 0x94949a, paving: 0xb4afa6, tone: 1, screen: 1.0 },
  night: { wet: 0.62, lit: 0.5, road: 0x3a4154, paving: 0x5c6172, tone: 0.36, screen: 1.5 },
};

// ---------------------------------------------------------------- the pictures on the screens
// Nothing is advertised: plain shapes that slide, one sort after the other. A tap cuts to the next.
const screenMat = (uCut, uBeat, power) => new THREE.ShaderMaterial({ clipping: true, uniforms: { uCut, uBeat, uK: { value: power } }, vertexShader: `#include <common>
  #include <clipping_planes_pars_vertex>
  attribute float aN; varying vec2 vU; varying float vN;
  void main() { vU = uv; vN = aN; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
  }`, fragmentShader: `#include <common>
  #include <clipping_planes_pars_fragment>
  uniform float uCut, uBeat, uK; varying vec2 vU; varying float vN;
  vec3 pal(float i) { i = mod(i, 5.0); return i < 1.0 ? vec3(0.05, 0.42, 0.85) : i < 2.0 ? vec3(0.98, 0.42, 0.26) : i < 3.0 ? vec3(0.04, 0.62, 0.58) : i < 4.0 ? vec3(0.99, 0.74, 0.18) : vec3(0.55, 0.24, 0.72); }
  void main() {
  #include <clipping_planes_fragment>
  float cut = floor(uCut + 0.001), slide = smoothstep(0.0, 1.0, fract(uCut + 0.001)), n = cut + vN; if (vU.x < slide && slide > 0.0) n += 1.0;
  float kind = mod(n, 3.0), t = uBeat * 0.25; vec2 p = (vU - 0.5) * vec2(1.78, 1.0); vec3 a = pal(n), b = pal(n + 1.0), c;
  if (kind < 0.5) { c = mix(a, a * 0.45 + 0.5, vU.y); float d = length(p - vec2(0.42 * sin(t), 0.02)); c = mix(c, vec3(1.0, 0.97, 0.90), smoothstep(0.262, 0.25, d)); c = mix(c, b, smoothstep(0.01, 0.0, p.y + 0.24 + 0.05 * sin(p.x * 5.0 + t * 4.0))); }
  else if (kind < 1.5) { float s = fract((p.x + p.y) * 1.3 - t * 0.6); c = mix(vec3(0.96, 0.97, 0.98), a, step(0.5, s)); c = mix(c, b, step(0.9, s)); }
  else { vec2 g = p * 4.0, id = floor(g), f = fract(g) - 0.5; float w = 0.5 + 0.5 * sin(id.x * 0.9 + id.y * 1.7 - t * 6.0); c = mix(a * 0.35, mix(a, vec3(1.0), 0.55), smoothstep(0.02, 0.0, length(f) - 0.12 - 0.3 * w)); }
  vec2 e = min(vU, 1.0 - vU); c *= smoothstep(0.0, 0.012, min(e.x * 1.78, e.y));
  gl_FragColor = vec4(c * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
// a piece of a cylinder's skin, from angle a0 to a1 (0 looks toward +z), its picture upright from outside
function curved(parts, r, seg = 20) {
  const V = [], U = [], N = [], A = [], I = [];
  for (const [a0, a1, y0, y1, k = 0] of parts) for (let i = 0; i <= seg; i++) { const a = lerp(a0, a1, i / seg), s = Math.sin(a), c = Math.cos(a), n = V.length / 3; for (const [y, v] of [[y0, 0], [y1, 1]]) { V.push(s * r, y, c * r); N.push(s, 0, c); U.push(i / seg, v); A.push(k); } if (i < seg) I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aN', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g;
}
const sign = (text, w, h, bg, fg, power = 0) => { const t = canvasTex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.66}px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif`; g.fillText(text, w / 2, h * 0.54, w * 0.94); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: power }); };

// shop windows all the way round: a warm room, shelves, a coloured board over each
const fronts = () => once('drumshops', () => { const r = rng(8), t = canvasTex(512, 128, (g) => { for (let i = 0; i < 4; i++) { const x = i * 128; g.fillStyle = ['#c65a42', '#2f6f8a', '#e8b23e', '#4c7f5a'][i]; g.fillRect(x, 0, 128, 34); g.fillStyle = '#fbf6ea'; for (let j = 0; j < 5; j++) g.fillRect(x + 26 + j * 16, 11, 11, 12); const l = g.createLinearGradient(0, 34, 0, 128); l.addColorStop(0, '#fff0cc'); l.addColorStop(1, '#c08a56'); g.fillStyle = l; g.fillRect(x, 34, 128, 94); for (let y = 0; y < 3; y++) for (let j = 0; j < 15; j++) { g.fillStyle = ['#8a4a3a', '#46708a', '#e9d9b0', '#b7793c', '#6d8a5c'][Math.floor(r() * 5)]; const h = 9 + r() * 9; g.fillRect(x + 6 + j * 8, 64 + y * 22 - h, 6, h); } g.fillStyle = '#3a4048'; for (const e of [0, 62, 124]) g.fillRect(x + e, 34, 4, 94); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4.5, 1); return t; });
const rooms = () => once('drumrooms', () => { const r = rng(5), t = canvasTex(512, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 48; x++) { const on = r() < 0.55; g.fillStyle = on ? ['#ffd99a', '#ffe9c4', '#dfe9ff'][Math.floor(r() * 3)] : '#16203a'; g.fillRect(x * 10.67, y * 32, 10, 32); } }); return t; });

// ---------------------------------------------------------------- the round building: it looks toward +z
function drumHouse(uCut, uBeat, night, screen) {
  const g = new THREE.Group(), k = new Kit(11), F = 8, H = 5.2 + F * FLOOR; g.name = 'the round building';
  const tubeOf = (r, h, y, c, m = FLAT, seg = 72) => k.add(new THREE.CylinderGeometry(r, r, h, seg), c, m, 0, y + h / 2, 0);
  tubeOf(R + 0.5, 0.7, 4.5, 0xe9ecee);                        // the shops at its foot, set back under a lip
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; k.add(box(0.7, 4.6, 0.5, 0.03), 0xd8dcdf, FLAT, Math.sin(a) * (R - 0.2), 2.3, Math.cos(a) * (R - 0.2), { ry: a }); }
  for (let f = 0; f <= F; f++) tubeOf(R, f === F ? 1.8 : 1.25, 5.2 + f * FLOOR, 0xeef0f0);          // glass, and a white band at every floor
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; k.add(new THREE.BoxGeometry(0.16, H - 5.2, 0.16), 0xc9d0d5, METAL, Math.sin(a) * (R - 0.1), 5.2 + (H - 5.2) / 2, Math.cos(a) * (R - 0.1), { ry: a }); }
  tubeOf(R * 0.55, 4.4, H + 1.6, 0xcdd3d6); k.add(box(5, 3, 4, 0.05), 0xaeb7bd, METAL, 4, H + 3.2, -5);
  // the glass between the bands holds the sky (after dark the offices behind it are lit), and the shops at its foot are open
  g.add(mesh(new THREE.CylinderGeometry(R - 0.25, R - 0.25, H - 5.2, 72, 1, true), night ? new THREE.MeshStandardMaterial({ map: rooms(), emissive: 0xffffff, emissiveMap: rooms(), emissiveIntensity: 0.8 }) : glassMat(0x3a5f86, 0.85), 0, 5.2 + (H - 5.2) / 2, 0, false), mesh(new THREE.CylinderGeometry(R - 0.7, R - 0.7, 4.6, 72, 1, true), new THREE.MeshStandardMaterial({ map: fronts(), roughness: 0.5, emissive: 0xffffff, emissiveMap: fronts(), emissiveIntensity: night ? 0.9 : 0.35 }), 0, 2.3, 0, false));
  // the frame the screens hang in: dark, a hand's breadth proud of the wall
  const W1 = 13.1 / (R + 0.6), gap = 0.035, y0 = 14.0, y1 = y0 + 7.4, half = W1 * 1.5 + gap * 2; const frame = curved([[-half - 0.03, half + 0.03, y0 - 2.5, y1 + 0.8]], R + 0.35, 64); frame.deleteAttribute('aN');
  g.add(craft(k.geo(0)), mesh(frame, new THREE.MeshStandardMaterial({ color: 0x141a22, roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0, false));
  const pics = mesh(curved([-1, 0, 1].map((i) => { const m = i * (W1 + gap); return [m - W1 / 2, m + W1 / 2, y0, y1, i + 1]; }), R + 0.6), screenMat(uCut, uBeat, screen), 0, 0, 0, false); pics.name = 'screens'; pics.receiveShadow = false; g.add(pics);
  const say = (text, a0, a1, y, h, r, bg, fg, p) => { const q = curved([[a0, a1, y, y + h]], r, 32); q.deleteAttribute('aN'); g.add(mesh(q, sign(text, 1024, Math.round(1024 * h / ((a1 - a0) * r)), bg, fg, p), 0, 0, 0, false)); };
  say('ひかり坂ビジョン　　HIKARIZAKA VISION　　ひかり坂ビジョン', -half, half, y0 - 1.7, 1.15, R + 0.6, '#0b1422', '#ffd873', night ? 1.3 : 0.55);
  say('ひかり坂会館', -0.42, 0.42, H - 1.0, 2.9, R + 0.25, '#f3f3ef', '#c8372d', night ? 0.8 : 0.12);
  return { g, H };
}

// ---------------------------------------------------------------- the woven tower: a tall egg wrapped in white bands
function wovenTower(h, w, night) {
  const pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push(new THREE.Vector2(Math.max(0.02, w * Math.pow(Math.sin(PI * (0.19 + 0.81 * t)), 0.62)), t * h)); }
  const tex = once('woven' + night, () => { const t = canvasTex(256, 256, (c) => { c.fillStyle = night ? '#1b2a44' : '#456a90'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) { c.fillStyle = night ? (y % 48 ? '#24385a' : '#d9a868') : (y % 32 ? '#5f86ac' : '#3a5b7e'); c.fillRect(0, y, 256, 8); } c.strokeStyle = night ? '#8a96b4' : '#f4f6f8'; c.lineWidth = 15; for (let i = -2; i < 4; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * 128, s > 0 ? 0 : 256); c.lineTo(i * 128 + 256, s > 0 ? 256 : 0); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); return t; });
  const o = mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: night ? 0.35 : 0.05 }), 0, 0, 0, false); o.name = 'the woven tower'; return o;
}

// dry ground by day, wet by night
const wetMat = (paint, o) => o.wet > 0.05 ? rained(paint, o) : groundMat(paint, { colour: o.colour, name: o.name });

// a taxi: a boxy saloon with a lamp on its roof, looking toward +z, 9.2 m long (the street's things are twice life size)
const taxi = (c, c2) => once('taxi' + c, () => {
  const k = new Kit(5), side = new THREE.Shape(); [[-4.5, 0.75], [-4.55, 1.7], [-4.2, 2.0], [-2.9, 2.1], [-1.9, 3.15], [1.2, 3.15], [2.3, 2.1], [4.2, 1.85], [4.55, 1.5], [4.5, 0.75]].forEach(([z, y], i) => i ? side.lineTo(z, y) : side.moveTo(z, y));
  const body = new THREE.ExtrudeGeometry(side, { depth: 3.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -1.65).rotateY(-PI / 2); k.add(body, c, METAL, 0, 0, 0);
  const glass = 0x1d2b3c; for (const e of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(-2.5, 2.15); w.lineTo(-1.75, 2.98); w.lineTo(1.05, 2.98); w.lineTo(1.9, 2.15); k.add(new THREE.ExtrudeGeometry(w, { depth: 0.04, bevelEnabled: false }).rotateY(-PI / 2), glass, GLAZE, e > 0 ? 1.82 : -1.78, 0, 0); k.add(box(0.05, 0.95, 0.14, 0.01), c, METAL, e * 1.81, 2.55, -0.3); k.add(box(0.05, 0.3, 8.6, 0.01), c2, FLAT, e * 1.78, 1.42, 0); for (const z of [-2.8, 2.8]) { k.add(new THREE.CylinderGeometry(0.72, 0.72, 0.42, 18).rotateZ(PI / 2), 0x20242a, FLAT, e * 1.62, 0.72, z); k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.45, 14).rotateZ(PI / 2), 0xc9d0d6, METAL, e * 1.63, 0.72, z); } k.add(box(0.62, 0.34, 0.1, 0.03), 0xfff4d0, GLAZE, e * 1.25, 1.42, 4.62); k.add(box(0.62, 0.34, 0.1, 0.03), 0xd8342a, GLAZE, e * 1.25, 1.62, -4.62); }
  k.add(box(2.9, 1.42, 0.04, 0.01), glass, GLAZE, 0, 2.66, 1.86, { rx: -0.81 }); k.add(box(2.9, 1.32, 0.04, 0.01), glass, GLAZE, 0, 2.68, -2.5, { rx: 0.76 }); k.add(box(1.1, 0.42, 0.5, 0.08), 0xffe9a8, GLAZE, 0, 3.46, 0); k.add(box(3.4, 0.36, 0.3, 0.05), 0x2c3138, FLAT, 0, 0.85, 4.55); k.add(box(3.4, 0.36, 0.3, 0.05), 0x2c3138, FLAT, 0, 0.85, -4.55);
  const o = craft(k.geo(0)); o.name = 'taxi'; return o; });

export function* shinjuku(W, B0, B1, { time = 'day', gate = 0.6, seed = 21 } = {}) {
  const T = TIMES[time], night = time === 'night', r = rng(seed), seen = [], { t: step } = clock(B0, B1);
  // a straight street: u metres along it, s to the right
  const L = midline(B0, B1, { w: 5 }), p0 = L.mid(B0), p1 = L.mid(B1), len = Math.hypot(p1.x - p0.x, p1.z - p0.z), dx = (p1.x - p0.x) / len, dz = (p1.z - p0.z) / len, RY = Math.atan2(dx, dz);
  // (KERB, LEFT: from the middle to the kerb on the right and on the left: as wide as the route swings, and three metres more)
  let KERB = 10, LEFT = 10; for (let b = B0 - 2 * K; b < B1 + 7 * K; b += 0.25 * K) { const p = posAt(b), s = -(p.x - p0.x) * dz + (p.z - p0.z) * dx; KERB = Math.min(24, Math.max(KERB, s + 3)); LEFT = Math.min(24, Math.max(LEFT, 3 - s)); } const YARD = KERB + 7;        // (a little past the end too: the way ahead must not run into the bank)
  const at = (u, s) => ({ x: p0.x + dx * u - dz * s, z: p0.z + dz * u + dx * s }), put = (o, u, s, y = 0, ry = 0, opt = {}) => { const q = at(u, s); W.add(o, q.x, q.z, { y, ry: RY + ry, ...opt }); return o; };
  const A = -110, Z = len + 330, MID = (A + Z) / 2, LONG = Z - A, GATE = len * gate;         // GATE: where the big road goes through under the railway
  // ---- the ground: road, pavements, the big road across
  const flat = (w, d, u, s, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, u, s, y); };
  flat(620, LONG + 200, MID, 0, 0, wetMat(ASPHALT, { colour: T.road, wet: T.wet, name: 'shinjuku' + time }), 'street'); way(W, B0, B1, { kind: 'city', y: 0.03 });
  const pave = wetMat(PAVING, { colour: T.paving, wet: T.wet * 0.6, name: 'shinjukupave' + time }), slab = (u0, u1, s0, s1) => { const o = mesh(new THREE.BoxGeometry(s1 - s0, 0.24, u1 - u0), pave, 0, 0, 0, false); o.receiveShadow = true; o.name = 'pavement'; put(o, (u0 + u1) / 2, -(s0 + s1) / 2, 0.12); };
  // (a box's own +x is to the LEFT of the way it looks: s is turned round for it)
  for (const [u0, u1] of [[A, GATE - 11], [GATE + 11, Z]]) { slab(u0, u1, -YARD - 1, -KERB); slab(u0, u1, LEFT, 92); } yield;
  { const S = [], bar = (u, s, w, d) => { const q = at(u, s); S.push([q.x, q.z, w, d, RY]); }; for (let s = -LEFT + 1; s <= KERB - 1; s += 1.5) for (const e of [-14.4, 14.4]) bar(GATE + e, s, 0.75, 4.6); for (let u = A; u < Z; u += 9) if (Math.abs(u - GATE) > 19) for (const s of [-LEFT + 0.6, KERB - 0.6]) bar(u, s, 0.16, 6); for (let s = -80; s < 80; s += 8) if (s < -LEFT - 1 || s > KERB + 1) bar(GATE, s, 4.2, 0.18); W.add(stripes(S), 0, 0, { y: 0.02 }); }
  // ---- the bank the railway lies on, open where the road goes through, and the girders over the gap
  const sC = YARD + WIDE / 2, stone = groundMat('{ vec2 q = vec2((vGp.x + vGp.z) / 2.6, vGp.y / 0.85); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q), e = min(f, 1.0 - f) * vec2(2.6, 0.85); c *= (0.84 + 0.22 * gH(floor(q))) * (0.8 + 0.3 * gN(vec2(p.x * 0.5, vGp.y))); c *= 1.0 - 0.35 * gLine(min(e.x, e.y), 0.05) * fine; rough = 0.9; }', { colour: night ? 0x6c7080 : 0xa39c90, name: 'bank' });
  const gravel = groundMat('{ c *= 0.72 + 0.5 * gN(p * 2.6) * fine + 0.25 * (1.0 - fine); c *= 0.9 + 0.2 * gN(p * 0.2); rough = 1.0; }', { colour: night ? 0x4e4a50 : 0x8d7f72, name: 'gravel' });
  for (const [u0, u1] of [[A, GATE - 11], [GATE + 11, Z]]) { const o = mesh(new THREE.BoxGeometry(WIDE, UP, u1 - u0), stone, 0, 0, 0, false); o.receiveShadow = true; o.name = 'railway bank'; put(o, (u0 + u1) / 2, sC, UP / 2, 0, { solid: true }); }
  flat(WIDE - 0.6, LONG, MID, sC, UP + 0.02, gravel, 'gravel');
  { const k = new Kit(4), teal = 0x5f8a86; for (const x of [-WIDE / 2, WIDE / 2]) { k.add(box(0.5, 2.3, 23.6, 0.03), teal, METAL, x, UP + 0.1, 0); for (const y of [-1.0, 1.25]) k.add(box(1.1, 0.16, 23.6, 0.02), 0x76a19c, METAL, x, UP + 0.1 + y, 0); for (let i = -7; i <= 7; i++) k.add(box(0.8, 2.1, 0.12, 0.01), 0x537c78, METAL, x, UP + 0.1, i * 1.6); } k.add(box(WIDE - 1, 0.5, 23, 0.02), 0x3c4a50, METAL, 0, UP - 0.7, 0); for (const z of [-4, 4]) for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(0.35, 0.35, UP - 0.9, 12), 0x8fa09f, METAL, -WIDE / 2 + 4 + i * 7.6, (UP - 0.9) / 2, z); const o = craft(k.geo(0)); o.name = 'girders'; put(o, GATE, sC); } yield;
  // rails and sleepers, all in two draws
  const S0 = YARD + 3.2, sOf = (i) => S0 + i * TRACK; { const G = [], B = [], bar = (l, u, s, w, d) => { const q = at(u, s); l.push([q.x, q.z, w, d, RY]); }; for (let i = 0; i < TRACKS; i++) { for (const e of [-0.72, 0.72]) bar(G, MID, sOf(i) + e, 0.14, LONG); for (let u = A + 60; u < len + 130; u += 1.5) bar(B, u, sOf(i), 2.5, 0.42); } W.add(stripes(B, { colour: night ? 0x5c5a62 : 0xb4aca0, op: 0.85, name: 'sleepers' }), 0, 0, { y: UP + 0.05 }); W.add(stripes(G, { colour: night ? 0xaab4d8 : 0xe6ebf0, op: 1, name: 'rails' }), 0, 0, { y: UP + 0.12 }); }
  // the fence on the edge of the bank
  { const k = new Kit(6), n = 14; for (const y of [0.5, 1.5]) k.add(box(0.07, 0.07, n * 2, 0.01), 0xdfe5e8, METAL, 0, y, 0); for (let i = 0; i <= n; i++) k.add(box(0.06, 1.6, 0.06, 0.01), 0xdfe5e8, METAL, 0, 0.8, (i - n / 2) * 2); const f = craft(k.geo(0)); f.name = 'fence'; const P = []; for (let u = A + 40; u < len + 150; u += n * 2) { const q = at(u, YARD + 0.4); P.push([q.x, UP, q.z, RY]); } W.many(f, P); } yield;
  // the gantries: a mast on either side of the yard and a lattice beam over all ten tracks, one behind the other to the horizon
  { const k = new Kit(9), c = night ? 0x5b6580 : 0x8e9aa6, H = 8.6, a = -WIDE / 2 + 0.9, b = WIDE / 2 - 0.9; for (const x of [a, 0, b]) for (const e of [-0.35, 0.35]) k.add(box(0.18, H, 0.18, 0.01), c, METAL, x + e, H / 2, 0); for (const y of [H - 1.1, H]) k.add(box(WIDE - 1.4, 0.16, 0.16, 0.01), c, METAL, 0, y, 0); const n = 30; for (let i = 0; i < n; i++) { const x0 = lerp(a, b, i / n), x1 = lerp(a, b, (i + 1) / n); rod(k, [x0, i % 2 ? H : H - 1.1, 0], [x1, i % 2 ? H - 1.1 : H, 0], 0.05, c); } for (let i = 0; i < TRACKS; i++) { const x = WIDE / 2 - (sOf(i) - YARD); k.add(box(0.1, 1.5, 0.1, 0.01), c, METAL, x + 0.9, H - 1.8, 0); rod(k, [x + 0.9, H - 2.4, 0], [x - 0.3, H - 2.7, 0], 0.045, 0xdfe5e8); }
    const g = craft(k.geo(0)); g.name = 'gantry'; const P = []; for (let u = GATE - 78; u < len + 260; u += 26) { const q = at(u, sC); P.push([q.x, UP, q.z, RY]); } W.many(g, P);
    const run = (s, y) => { const l = []; for (let u = GATE - 78; u < len + 260; u += 26) { const q = at(u, s); l.push([q.x, y, q.z]); } return l; }; W.add(wires(Array.from({ length: TRACKS }, (_, i) => [run(sOf(i), UP + 5.9), run(sOf(i), UP + 7.0)]).flat(), { w: 0.03, sag: 0.35, colour: night ? 0x46506c : 0x4a5563 })); } yield;
  // ---- the trains: both ways, on every other track, each in its line's colour
  [[0, 1, 0x7fc342, 2, 17], [2, -1, 0xf0862e, 6, 21], [4, 1, 0xf5cf3a, 9, 16], [6, -1, 0x7fc342, 0, 18], [8, 1, 0xf0862e, 5, 22]].forEach(([track, way1, band, from, v]) => { const o = train({ cars: 7, band }), half = o.userData.length / 2, s = sOf(track); o.userData.hangs = 'on its rails'; o.scale.setScalar(1.12); put(o, 0, s, UP + 0.1, way1 > 0 ? 0 : PI); seen.push(o);
    W.each((b) => { const d = (((b - B0) / K + from) * v * 0.62) % 420 - 150, u = way1 > 0 ? d + half : len + 120 - d - half, q = at(u, s); o.position.x = q.x; o.position.z = q.z; o.visible = u > A && u < Z - 40; }); }); yield;
  // ---- the round building, turned to the one who comes down the street
  const uCut = held({ value: 0 }), uBeat = { value: 0 }, uD = GATE + 13 + R, sD = -(LEFT + R + 3), D = drumHouse(uCut, uBeat, night, T.screen); W.each((b) => { uBeat.value = b; });
  put(D.g, uD, sD, 0.24, PI + 0.62, { solid: true }); seen.push(D.g); if (night) for (const e of [-14, 0, 14]) { const q = at(uD + e, -LEFT - 1); W.lamp(q.x, q.z, { colour: 0xa8ccff, reach: 13, k: 1.0, on: true }); } yield;
  // the row of houses: behind an open square before the crossing (so that the round building is seen from far), on the street after it
  const spots = Array.from({ length: SHOPS }, () => []); let v = seed; for (let u = A + 40; u < len + 170;) { v = (v * 5 + 3) % 97; const i = v % SHOPS, [w, , d] = shop(i).userData.size; const mid = u + w / 2; u += w + 0.2; if (Math.abs(mid - uD) < R + w / 2 + 2 || Math.abs(mid - GATE) < 14 + w / 2) continue; const q = at(mid, -(LEFT + (mid < GATE ? 27 : 5.2) + d / 2)); spots[i].push([q.x, 0.24, q.z, RY - PI / 2]); }
  for (let i = 0; i < SHOPS; i++) seen.push(...W.many(shop(i), spots[i])); yield;
  // ---- the towers. Near ones left of the street; over the tracks the west side; down the line the stepped one
  const N = [], far = (u, s, w, d, h, t = 0) => { const q = at(u, s); N.push([q.x, q.z, w, d, h, RY + t]); };
  for (let u = -40; u < len + 210; u += 25) for (const s of [-54, -84]) { if (Math.abs(u - uD) < 34 && s > -60) continue; far(u + r() * 8, s - r() * 10, 15 + r() * 8, 15 + r() * 6, (s < -60 ? 42 : 26) + r() * 26); }
  for (let u = 20; u < len + 260; u += 23) far(u, YARD + WIDE + 14 + r() * 8, 16 + r() * 7, 14 + r() * 8, 13 + r() * 17);          // the low houses along the other edge of the yard
  for (const [u, s, w, d, h] of [[150, 128, 26, 26, 84], [205, 112, 30, 20, 92], [250, 168, 27, 27, 104], [300, 128, 34, 18, 88], [120, 170, 30, 22, 80], [330, 205, 28, 28, 98]]) far(u, s, w, d, h, 0.2);
  seen.push(towers(W, N, { lit: T.lit, seed, tone: T.tone, shadow: false, name: 'towers of Shinjuku' })); yield;
  const col = (w, y, h, u, s, c, sd, kind = 0, d = w, t = 0) => { const q = at(u, s); return [q.x, y, q.z, w, h, d, RY + t, c, sd, kind]; };
  // the twin one: a broad body, two heads, each a square with a smaller one turned on top of it
  const tw = { u: 235, s: 118 }, own = [col(46, 0, 66, tw.u, tw.s, 0xd3d6da, 11, 0, 20)]; for (const e of [-14.5, 14.5]) own.push(col(16, 66, 30, tw.u, tw.s + e, 0xd3d6da, 12, 0, 17), col(12, 96, 11, tw.u, tw.s + e, 0xe2e4e6, 13, 0, 12, PI / 4), col(9, 107, 4, tw.u, tw.s + e, 0xc4c9cf, 14, 1));
  // the stepped one: every storey-block a little narrower than the last, a clock near the top, a spire
  const st = { u: len + 330, s: 8 }, steps = [[25, 0, 58], [21.5, 58, 13], [18, 71, 11], [14.5, 82, 9], [11, 91, 8], [7.5, 99, 7], [4.4, 106, 6]]; steps.forEach(([w, y, h], i) => own.push(col(w, y, h, st.u, st.s, i % 2 ? 0xe6dfd2 : 0xf1ebdf, i * 7 + 3, i ? 1 : 0)));
  seen.push(towers(W, [], { list: own, lit: T.lit, seed: 3, tone: T.tone, shadow: false, name: 'the two everybody knows' }));
  { const k = new Kit(3), c = night ? 0x9aa4bc : 0xe8ebee; k.add(new THREE.CylinderGeometry(0.12, 1.0, 26, 8), c, METAL, 0, 125, 0); for (const [w, y] of steps.slice(1)) for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(new THREE.ConeGeometry(0.55, 4.5, 6), c, METAL, x * w * 0.5, y + 1.6, z * w * 0.5); k.add(new THREE.CylinderGeometry(4.3, 4.3, 0.5, 36).rotateX(PI / 2), 0xf7f7f3, FLAT, 0, 87, -7.6); k.add(box(0.45, 3.6, 0.2, 0.02), 0x2a3448, FLAT, 0, 88.5, -8.0); k.add(box(2.7, 0.45, 0.2, 0.02), 0x2a3448, FLAT, -1.2, 87, -8.0); put(craft(k.geo(0)), st.u, st.s); }
  put(wovenTower(100, 15.5, night), 178, 84); yield;
  // ---- what stands along the pavements: round trees and lamps on the railway's side, people who go to work
  const TR = []; for (let u = -30; u < len + 60; u += 19) { const q = at(u, KERB + 3.6); if (Math.abs(u - GATE) < 18 || W.gap(q.x, q.z) < 2.4 || !W.clear(q.x, q.z, { hw: 2, H: 6, y: 0.24, low: 2.2 })) continue; TR.push([q.x, 0.24, q.z, r() * TAU, 0.62]); } W.many(M.makeTree({ seed: 4, height: 6.4, style: 'round' }), TR);
  { const P = [], Q = []; for (let u = GATE - 92; u < GATE - 24; u += 15) for (const s of [-19, -29]) { const x = u + r() * 6, q = at(x, s + 10 - LEFT - r() * 4); if (r() < 0.25 || !W.clear(q.x, q.z, { hw: 2.4, H: 7, y: 0.24, low: 2.2 })) continue; P.push([q.x, 0.24, q.z, r() * TAU, 0.8 + r() * 0.15]); } W.many(M.makeTree({ seed: 2, height: 6.6, style: 'round' }), P);
    for (let u = GATE - 80; u < GATE - 16; u += 9) { const q = at(u, -LEFT - 3.2 - r()); if (W.gap(q.x, q.z) > 2.2 && r() < 0.8) Q.push([q.x, 0.24, q.z, RY + PI / 2]); } W.many(M.makePlanter({ seed: 3 }), Q); }
  for (let u = -6; u < len + 20; u += 26) { const q = at(u, -LEFT - 0.9); if (Math.abs(u - GATE) < 15 || W.gap(q.x, q.z) < 2) continue; const o = makeStreetLamp({ light: night }); put(o, u, -LEFT - 0.9, 0.24, -PI / 2, { solid: true }); if (night) W.lamp(q.x, q.z, { colour: 0xffc890, reach: 9, k: 1, on: true }); }
  const F = []; for (let i = 0; i < 90; i++) { const u = r() * (len + 60) - 12, left = r() < 0.72, s = left ? -(LEFT + 1 + r() * (u < GATE ? 20 : 3.4)) : KERB + 1 + r() * 2, q = at(u, s); if (Math.abs(u - GATE) < 13 || W.gap(q.x, q.z) < 2 || !W.clear(q.x, q.z, { hw: 0.6, H: 3.6, y: 0.24 }) || F.some(f => Math.hypot(f[0] - q.x, f[1] - q.z) < 1)) continue; F.push([q.x, q.z, RY + (r() < 0.5 ? 0 : PI), r() < 0.8 ? 0.8 : 0, 0.82 + r() * 0.1]); }
  crowd(W, F, { seed, y: 0.24, wear: night ? 'office' : 'town' });
  // ---- taxis: a rank of them along the left kerb after the crossing, and those that wait at the light on the big road
  { const kinds = [[0xf2b81e, 0xd8452e], [0x20262e, 0xe8ebee], [0x2f7a4e, 0xf2d24a]], rank = [], wait = [[-LEFT - 8, -5, 1], [-LEFT - 18.5, -5, 0], [KERB + 9, 5, 2]].map(([s, v, i]) => ({ ...at(GATE + v, s), ry: RY + (s < 0 ? -PI / 2 : PI / 2), i }));
    for (let u = uD + 24, i = 0; u < len + 70; u += 11.4, i++) { const q = at(u, -LEFT + 2.3); if (r() < 0.2 || W.gap(q.x, q.z) < 3.8 || !W.clear(q.x, q.z, { hw: 1.8, hd: 4.6, H: 3.6, ry: RY })) continue; rank.push({ ...q, ry: RY, i: i % 3 }); }
    for (const q of [...rank, ...wait]) { const o = taxi(...kinds[q.i]).clone(); if (W.gap(q.x, q.z) < 3.4) continue; W.add(o, q.x, q.z, { ry: q.ry, solid: true }); seen.push(o); } } yield;
  // ---- a tap: a ring on the ground, and all three screens cut to their next picture
  let n = 0; for (const q of corners(B0 + 0.3 * K, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: night ? 0xa8ccff : 0xffffff, power: 0.7, y: 0.05 }), to = ++n; W.onTap(q.beat, () => { o.go(); tween(0.28, (t) => { uCut.value = to - 1 + t; }); }); }
  if (T.wet > 0.3) reflects(W, seen, B0, B1);
  return { at, len, drum: { u: uD, s: sD, H: D.H }, step };
}
