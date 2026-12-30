// She makes a cord (opening, 0:56 of the song). The far side of an old room: paper doors with the sun on them, worn boards, green-edged mats,
// a patch of light on the floor; the round stand with its ring of little weights, and she beside it on the edge of the boards, the red cord
// running from the stand in a wide loop over the mats and through her hand.
//
//   const k = kumi({});  W.add(k, x, z, { ry }).scale.setScalar(4);      k.userData.react() on a tap: the weights change places, the cord stirs
//     life-size; x to the right, she sits at 0, z toward us: the boards end at z = 0, the paper doors stand at -0.87
//     from, to    how far the room goes to the left and to the right (-5.8, 5)     deep    how far the mats come toward us (3.2)
//     end         true: the left end is closed by paper doors too, for a camera that looks along the room
//     cord        false: none; or [[x, z], ...] to lead its end somewhere else than off to the right
//   marudai()     the stand alone, 0.32 high
//   LOOM          the light for it, for `keys`: the sun behind the paper doors
//   beside(W, b, { side, off, k, ...the same })      puts it beside the way at beat b, facing it: side 1 right, -1 left; off: metres from the middle of the way
//     to the edge of the boards; k: how many times life-size. Look at it straight across the way
// The light on the floor and in the paper is painted into them: the sun of the place only draws the edges of the figures.
import * as THREE from 'three';
import { once, held, tween, ease, canvasTex, Kit, box, WOOD, PAINT, mesh, rng } from 'models/core.js';
import { Ink, drawn, loft, limb, V, TAU } from './ink.js';
import { mitsuha } from './duo.js';
import { HEM } from './kimono.js';
import { light } from './lights.js';
import { midline } from './land.js';

const WALL = -0.87, BAY = 1.17, LOW = 0.317, SILL = 0.377, HIGH = 1.96, TOP = 2.75;
// where the sun falls on the floor: through the paper between two posts, from the height of the lowest rail up to the edge of the eaves. x + z: how it leans
const SUNNY = `float d_ = pw.z + ${(-WALL).toFixed(2)}, hy_ = d_ * 0.80, wx_ = pw.x - d_ * 0.13, bx_ = abs(fract((wx_ + 0.97) / ${BAY.toFixed(2)}) - 0.5) * 2.0;
  float sun_ = smoothstep(${SILL.toFixed(3)} - 0.006, ${SILL.toFixed(3)} + 0.012, hy_) * (1.0 - smoothstep(0.985, 1.010, hy_)) * (1.0 - smoothstep(0.915 - 0.010, 0.915 + 0.012, bx_)) * (1.0 - smoothstep(0.18, 0.20, wx_) * (1.0 - smoothstep(1.34, 1.36, wx_)));`;
const floorMat = (kind) => once('kumi ' + kind, () => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'kumi ' + kind;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK; float kH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1.0, 0.0)), f.x), mix(kH(i + vec2(0.0, 1.0)), kH(i + vec2(1.0, 1.0)), f.x), f.y); }')
      .replace('#include <map_fragment>', `{ vec3 pw = vK; ${SUNNY} vec3 own_, lit_;
        ${kind === 'boards' ? `float n_ = pw.z / 0.145, id_ = kH(vec2(floor(n_), 3.0)), gap_ = abs(fract(n_) - 0.5) * 2.0, g_ = kN(vec2(pw.x * 1.6 + id_ * 40.0, pw.z * 60.0)) * 0.6 + kN(vec2(pw.x * 6.0, pw.z * 190.0 + id_ * 9.0)) * 0.4, w_ = fwidth(n_) * 2.0;
        own_ = mix(vec3(0.105, 0.052, 0.028), vec3(0.150, 0.076, 0.041), g_) * (0.86 + 0.28 * id_); lit_ = mix(vec3(0.56, 0.27, 0.115), vec3(0.76, 0.40, 0.180), g_) * (0.92 + 0.16 * id_);
        float e_ = smoothstep(0.93 - w_, 0.97, gap_); own_ *= 1.0 - 0.6 * e_; lit_ *= 1.0 - 0.45 * e_; float h_ = smoothstep(0.80 - w_, 0.86, gap_) * (1.0 - e_) * step(0.5, fract(n_)); own_ += vec3(0.10, 0.052, 0.028) * h_; lit_ += vec3(0.20, 0.17, 0.13) * h_;
        own_ += vec3(0.10, 0.050, 0.026) * smoothstep(0.45, 0.0, d_) * 0.5;`
        : `float side_ = step(-0.67, pw.x); vec2 q2_ = side_ > 0.5 ? vec2(pw.z, pw.x + 0.67) : vec2(pw.x + 0.67, pw.z), c_ = q2_ / vec2(1.91, 0.985), i_ = floor(c_), f_ = fract(c_); float ez_ = min(f_.y, 1.0 - f_.y) * 0.985, ed_ = min(f_.x, 1.0 - f_.x) * 1.91, id_ = kH(i_ + side_ * 7.0);
        // ribs of rush along the mat; a green band along both long sides, a dark joint round it
        float rb_ = q2_.y / 0.0165, fw_ = fwidth(q2_.y) / 0.0165, ln_ = mix(0.5 + 0.5 * sin(rb_ * 6.2832), 0.5, smoothstep(0.35, 1.0, fw_)), wv_ = kN(q2_ * vec2(14.0, 90.0)) * 0.6 + kN(q2_ * vec2(3.0, 9.0)) * 0.4; own_ = mix(vec3(0.068, 0.056, 0.034), vec3(0.112, 0.094, 0.058), ln_) * (0.86 + 0.28 * wv_) * (0.92 + 0.16 * id_); lit_ = mix(vec3(0.62, 0.48, 0.23), vec3(0.98, 0.80, 0.44), ln_) * (0.92 + 0.16 * wv_);
        float wz_ = fwidth(q2_.y) + 0.0008, wx2_ = fwidth(q2_.x) + 0.0008, gr_ = 1.0 - smoothstep(0.028, 0.028 + wz_, ez_), jn_ = max(1.0 - smoothstep(0.0, 0.003 + wz_ * 0.7, ez_), 1.0 - smoothstep(0.0, 0.003 + wx2_ * 0.7, ed_)); own_ = mix(own_, vec3(0.014, 0.070, 0.050), gr_); lit_ = mix(lit_, vec3(0.055, 0.30, 0.21), gr_); own_ *= 1.0 - 0.55 * jn_; lit_ *= 1.0 - 0.4 * jn_;`}
        // round the light the shade is a little brighter
        own_ *= 1.0 + 0.25 * (1.0 - smoothstep(0.0, 0.5, abs(d_ - 0.85) - 0.4)); vec3 col_ = mix(own_, lit_, sun_); diffuseColor.rgb = col_; vSun = sun_; }`)
      .replace('varying vec3 vK;', 'varying vec3 vK; float vSun = 0.0;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (0.10 + 0.55 * vSun);');
  }; return m; });

// paper with the sun behind it: the shadow of a railing and of branches outside lies on it, soft and rosy
const paperTex = () => once('kumi paper', () => canvasTex(512, 512, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#fbeee4'); l.addColorStop(0.6, '#f6e6dd'); l.addColorStop(1, '#ecd8d0'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.filter = 'blur(2.2px)'; g.strokeStyle = 'rgba(196,166,166,.62)'; g.lineCap = 'butt';
  const line = (a, b, c, d, t) => { g.lineWidth = t; g.beginPath(); g.moveTo(a * w, b * h); g.lineTo(c * w, d * h); g.stroke(); }; for (const o of [-1, 0, 1]) { line(o + 0.16, 1.0, o + 0.16, 0.56, 30); line(o + 0.80, 1.0, o + 0.80, 0.56, 30); line(o + 0.16, 0.98, o + 0.46, 0.66, 24); line(o + 0.50, 0.98, o + 0.20, 0.66, 24); line(o + 0.50, 0.98, o + 0.80, 0.68, 24); line(o + 0.80, 0.98, o + 0.52, 0.66, 24); } line(0, 0.60, 1, 0.60, 40); line(0, 0.70, 1, 0.70, 12);
  g.filter = 'blur(5px)'; g.strokeStyle = 'rgba(206,178,176,.45)'; for (const [a, b, c, d, t] of [[0.02, 0.0, 0.30, 0.42, 26], [0.30, 0.42, 0.42, 0.58, 18], [0.20, 0.26, 0.52, 0.12, 14], [0.98, 0.0, 0.70, 0.36, 20], [0.78, 0.25, 0.60, 0.08, 10]]) line(a, b, c, d, t); const r = rng(5); g.fillStyle = 'rgba(206,178,176,.35)'; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(r() * w, r() * h * 0.5, 8 + 14 * r(), 5 + 6 * r(), r() * 3, 0, TAU); g.fill(); } g.filter = 'none';
}));
const paperMat = () => once('kumi papermat', () => new THREE.MeshStandardMaterial({ map: paperTex(), color: 0xe8dace, emissive: 0xffefe4, emissiveMap: paperTex(), emissiveIntensity: 0.72, roughness: 1 }));
// timber and clay on the side away from the sun: what little light they have comes from the room, and is in their colour
const dimMat = () => once('kumi dim', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'kumi dim'; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK; float kH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1.0, 0.0)), f.x), mix(kH(i + vec2(0.0, 1.0)), kH(i + vec2(1.0, 1.0)), f.x), f.y); }')
  .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.90 + 0.16 * kN(vK.xy * vec2(1.7, 1.1)) + 0.05 * kN(vK.yx * vec2(90.0, 30.0) + 3.0); diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(2.7, 0.3, vK.y));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (0.40 * smoothstep(1.9, 0.0, vK.y) + 1.5 * step(2.70, vK.y) * smoothstep(2.6, -0.9, vK.z));'); }; return m; });
const POST = 0x3c3234, RAIL = 0x6c5850, LATTICE = 0xb88670, PANEL = 0x4a4438, CLAY = 0x969084;

// one bay: a post at its left, two sliding doors of paper over a low panel, a lintel, clay above
function bay(k, L, x) {
  k.add(box(0.075, TOP, 0.11, 0.006), POST, WOOD, x + 0.0, TOP / 2, WALL); k.add(box(BAY, 0.05, 0.13, 0.006), RAIL, WOOD, x + BAY / 2, 0.012, WALL); const x0 = x + 0.0375, w = BAY - 0.075, c = x0 + w / 2;
  k.add(box(w, LOW - 0.035, 0.02, 0.002), PANEL, WOOD, c, (LOW + 0.035) / 2, WALL - 0.012); for (let i = 0; i <= 3; i++) k.add(box(0.012, LOW - 0.035, 0.012, 0.002), RAIL, WOOD, x0 + 0.02 + (w - 0.04) * i / 3, (LOW + 0.035) / 2, WALL + 0.002); k.add(box(w, 0.052, 0.036, 0.004), RAIL, WOOD, c, (LOW + SILL) / 2 - 0.004, WALL); k.add(box(w, 0.012, 0.040, 0.003), LATTICE, WOOD, c, SILL - 0.004, WALL + 0.001);
  k.add(box(BAY, 0.10, 0.12, 0.006), POST, WOOD, x + BAY / 2, HIGH + 0.05, WALL); k.add(box(BAY, TOP - HIGH - 0.1, 0.05, 0.002), CLAY, PAINT, x + BAY / 2, (TOP + HIGH + 0.1) / 2, WALL - 0.02);
  for (let i = 0; i <= 4; i++) L.push([x0 + w * i / 4, (SILL + HIGH) / 2, WALL, i === 2 ? 0.030 : i % 4 ? 0.011 : 0.022, HIGH - SILL, 0.022]); for (let y = SILL + 0.151; y < HIGH - 0.03; y += 0.151) L.push([c, y, WALL + 0.001, w, 0.0105, 0.018]);
  return [c, w];
}
export function marudai() {
  const g = new THREE.Group(), WINE = [0x5c2836, 0xa85c50], TOPS = [0xb48e74, 0xdcb898], b = new Ink(), H = 0.318, R = 0.114, sq = (y, s, t) => ({ c: V(0, y, 0), x: V(s * Math.cos(t), 0, s * Math.sin(t)), z: V(-s * Math.sin(t), 0, s * Math.cos(t)), e: 9 }), turn = 0.42, ringAt = (y, r) => ({ c: V(0, y, 0), x: V(r, 0, 0), z: V(0, 0, r) });
  b.surf(loft([ringAt(H, 0.013), ringAt(H + 0.001, 0.040), ringAt(H, R - 0.004), ringAt(H - 0.002, R)]), 40, 3, { col: TOPS }); b.surf(loft([ringAt(H - 0.002, R), ringAt(H - 0.007, R + 0.002), ringAt(H - 0.020, R - 0.006), ringAt(H - 0.034, R - 0.030), ringAt(H - 0.038, R - 0.060)]), 40, 5, { col: WINE }); b.surf(loft([ringAt(H + 0.0012, 0.014), ringAt(H - 0.03, 0.013)]), 14, 1, { col: [0x20121a, 0x20121a], line: false }); { const f = loft([ringAt(H + 0.0002, 0.046), ringAt(H + 0.0002, 0.0475)]); b.surf(f, 34, 1, { col: [0x9a6e54, 0xc89a78], line: false, out: V(0, 1, 0) }); }
  b.surf(loft([sq(0.000, 0.120, turn), sq(0.001, 0.123, turn), sq(0.013, 0.123, turn), sq(0.0135, 0.122, turn)]), 36, 3, { col: WINE }); b.surf((u, v) => { const p = loft([sq(0.0138, 0.122, turn), sq(0.0138, 0.001, turn)])(u, v); return p; }, 36, 1, { col: TOPS, out: V(0, 1, 0), line: false });
  { const u = turn + 0.0, X = V(Math.cos(u), 0, Math.sin(u)), Z = V(-Math.sin(u), 0, Math.cos(u)), lim = 0.1205; for (let i = 0; i < 4; i++) { const a = turn + i * TAU / 4 + TAU / 8, o = V(Math.cos(a) * 0.106, 0, Math.sin(a) * 0.106), at = (s, t) => { const p = o.clone().add(V(s * 0.015 - t * 0.055, 0, t * 0.24)), x = Math.max(-lim, Math.min(lim, p.dot(X))), z = Math.max(-lim, Math.min(lim, p.dot(Z))); return X.clone().multiplyScalar(x).addScaledVector(Z, z).add(V(0, 0.0142, 0)); }; b.surf((u, v) => at(u * 2 - 1, v), 2, 14, { col: [0x5a3034, 0x6a3a3a], wrap: false, line: false, out: V(0, 1, 0) }); } }
  for (let i = 0; i < 4; i++) { const a = turn + i * TAU / 4 + TAU / 8, r = 0.108, o = V(Math.cos(a) * r, 0, Math.sin(a) * r); b.surf(loft([[0.012, 0.0125], [0.013, 0.0130], [0.15, 0.0120], [H - 0.022, 0.0125]].map(([y, s]) => { const q = sq(y, s, turn); q.c.add(o).multiplyScalar(1); q.c.x *= mix(1, 0.80, y / H); q.c.z *= mix(1, 0.80, y / H); return q; })), 16, 4, { col: WINE }); }
  // the finished cord goes down through the middle, a bag of sand hangs on it
  b.surf(limb([V(0, H + 0.003, 0), V(0, 0.22, 0), V(0.002, 0.155, 0.002)], [[0, 0.0055], [1, 0.0055]], V(0, 0, 1), 8), 7, 8, { col: CORD }); b.surf(loft([[0.150, 0.006], [0.144, 0.012], [0.132, 0.010], [0.120, 0.021], [0.100, 0.029], [0.082, 0.027], [0.070, 0.016], [0.066, 0.003]].map(([y, r]) => ({ c: V(0.002, y, 0.002), x: V(r, 0, 0), z: V(0, 0, r) }))), 16, 12, { col: (u, v) => v > 0.62 ? BLUE : RUST }); const body = b.figure('braiding stand'); g.add(body);
  // sixteen threads from the middle out over the edge, a little reel at the end of each, all hanging at one height
  const N = 16, kinds = [[CREAM, PALE, RUST], [ORANGE, RED, BLUE], [CREAM, PALE, BLUE], [RED, RED, RUST]], make = ([thread, wound, ends], j) => once('kumi reel' + j, () => { const q = new Ink(), y = 0.205, rr = R + 0.0065; q.surf(limb([V(0.012, H + 0.0035, 0), V(0.06, H + 0.0035, 0), V(R - 0.004, H + 0.003, 0), V(rr, H - 0.006, 0), V(rr, H - 0.05, 0), V(rr, y, 0)], [[0, 0.0018], [1, 0.0018]], V(0, 0, 1), 12), 5, 12, { col: thread });
    const tilt = [-0.38, 0.22, 0.42, -0.16][j], at = (z, r) => ({ c: V(rr + 0.003 + z * 0.25 * tilt, y - 0.004 + z * tilt, z), x: V(r, 0, 0), z: V(0, r, 0) }); q.surf(loft([at(-0.0125, 0.0115), at(0.0125, 0.0115)]), 12, 1, { col: wound }); for (const s of [-1, 1]) q.surf(loft([at(s * 0.0120, 0.010), at(s * 0.0125, 0.0150), at(s * 0.0225, 0.0165), at(s * 0.0235, 0.0145), at(s * 0.0236, 0.001)]), 12, 4, { col: s > 0 ? ends : j % 2 ? ends : j ? RUST : BLUE }); return q.geometry(); });
  const T = Array.from({ length: N }, (_, i) => { const j = [0, 1, 1, 2, 0, 2, 1, 3, 3, 1, 1, 0, 2, 0, 1, 1][i], o = figure(make(kinds[j], j)); o.rotation.y = i / N * TAU; g.add(o); return o; }), st = held({ n: 0, a: T.map((_, i) => i / N * TAU) });
  g.name = 'braiding stand'; g.userData.react = () => { const n = st.n++; T.forEach((h, i) => { const from = st.a[i], to = from + ((i + n) % 2 ? 1 : -1) * TAU / N; st.a[i] = to; tween(0.45, t => { h.rotation.y = from + (to - from) * ease.inOut(t); h.position.y = ((i + n) % 2 ? 0.018 : 0) * Math.sin(Math.PI * t); }); }); }; return g;
}
const CORD = [0x8c2c3c, 0xc84450], CREAM = [0xe0d0b4, 0xfff6de], ORANGE = [0xc4603c, 0xf6946a], RED = [0x943240, 0xc85054], PALE = [0xa8a0b8, 0xe8e2ec], RUST = [0x9a4a40, 0xe08a6c], BLUE = [0x50507a, 0x8488b2], mix = (a, b, t) => a + (b - a) * t;
const figure = (g) => drawn(g, 'reel');

// a wall of paper doors by itself, as wide as n bays, from x = 0 to the right, facing z: the end of a room that is looked at along its length
function doors(n) {
  const g = new THREE.Group(), k = new Kit(3), q = new Kit(5), L = [], P = Array.from({ length: n }, (_, i) => bay(k, L, i * BAY)); k.add(box(n * BAY, 0.14, 0.16, 0.01), POST, WOOD, n * BAY / 2, TOP + 0.05, WALL); const w = mesh(k.geo(0.10), dimMat(), 0, 0, 0, false); w.name = 'wall'; w.receiveShadow = false; g.add(w);
  for (const [x, y, z, a, h, d] of L) q.add(box(a, h, d, 0), LATTICE, WOOD, x, y, z); const o = mesh(q.geo(0), latticeMat(), 0, 0, 0, false); o.receiveShadow = false; o.name = 'lattice'; g.add(o, papers(P)); return g;
}
const latticeMat = () => once('kumi lattice', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xb86a54, emissiveIntensity: 0.55 }));
function papers(P) {
  const V3 = [], U = [], I = []; P.forEach(([c, w], i) => { const b = V3.length / 3, f = i % 2; for (const [s, y] of [[-1, SILL], [1, SILL], [1, HIGH], [-1, HIGH]]) { V3.push(c + s * w / 2, y, WALL - 0.006); U.push((s * (f ? -1 : 1) + 1) / 2, (y - SILL) / (HIGH - SILL)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V3, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const o = mesh(q, paperMat(), 0, 0, 0, false); o.receiveShadow = false; o.name = 'paper'; return o;
}

export function kumi({ from = -5.8, to = 5.0, deep = 3.2, cord = null, her = true, end = false } = {}) {
  const g = new THREE.Group(), k = new Kit(3), L = [], P = []; g.name = 'where she braids';
  // ---- the floor
  const flat = (z0, z1, kind) => { const q = new THREE.PlaneGeometry(to - from, z1 - z0).rotateX(-Math.PI / 2).translate((from + to) / 2, 0, (z0 + z1) / 2), o = mesh(q, floorMat(kind), 0, 0, 0, false); o.receiveShadow = false; o.name = kind; g.add(o); return o; }; flat(WALL - 0.1, 0, 'boards'); flat(0, deep, 'mats');
  // ---- the paper doors; right of her a bay is clay, down to a dark skirting board
  for (let i = Math.ceil((from + 0.97) / BAY), x; (x = -0.97 + i * BAY) < to; i++) { if (i === 1) { k.add(box(0.13, TOP, 0.14, 0.006), 0x64605a, WOOD, x + 0.03, TOP / 2, WALL + 0.01); k.add(box(BAY, TOP, 0.05, 0.002), CLAY, PAINT, x + BAY / 2, TOP / 2, WALL - 0.02); k.add(box(BAY, 0.055, 0.075, 0.005), POST, WOOD, x + BAY / 2, 0.02, WALL + 0.004); k.add(box(BAY, 0.10, 0.12, 0.006), POST, WOOD, x + BAY / 2, HIGH + 0.05, WALL); continue; } P.push(bay(k, L, x)); }
  k.add(box(to - from, 0.14, 0.16, 0.01), POST, WOOD, (from + to) / 2, TOP + 0.05, WALL);
  // the ceiling, for a tall screen: boards on thin battens, warm where the paper lights them
  k.add(box(to - from, 0.02, deep - WALL, 0), CLAY, PAINT, (from + to) / 2, TOP + 0.045, (deep + WALL) / 2); for (let x = Math.ceil(from / 0.39) * 0.39; x < to; x += 0.39) k.add(box(0.034, 0.040, deep - WALL, 0), RAIL, WOOD, x, TOP + 0.015, (deep + WALL) / 2);
  const w = mesh(k.geo(0.10), dimMat(), 0, 0, 0, false); w.name = 'wall'; w.receiveShadow = false; g.add(w);
  { const q = new Kit(5); for (const [x, y, z, a, h, d] of L) q.add(box(a, h, d, 0), LATTICE, WOOD, x, y, z); const o = mesh(q.geo(0), latticeMat(), 0, 0, 0, false); o.receiveShadow = false; o.name = 'lattice'; g.add(o); }
  g.add(papers(P));
  // the far end of the room, to the left: doors again, shut (where the long wall's first post stands, turned to face right)
  if (end) { const n = Math.ceil((deep - WALL) / BAY), d = doors(n); d.rotation.y = Math.PI / 2; d.position.set(-0.97 + Math.ceil((from + 0.97) / BAY) * BAY - WALL, 0, WALL + n * BAY); d.name = 'the end of the room'; g.add(d); }
  // ---- the brightness of the paper runs over its edges, and a thin veil of light comes in over the boards
  { const q = once('kumi haloMat', () => new THREE.MeshBasicMaterial({ map: once('kumi halo', () => canvasTex(64, 64, (c) => { c.filter = 'blur(7px)'; c.fillStyle = '#fff'; c.fillRect(15, 12, 34, 40); })), color: 0xffcfb0, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); for (const [c, w] of P) { const o = mesh(once('kumi quad', () => new THREE.PlaneGeometry(1, 1)), q, c, (SILL + HIGH) / 2 - 0.05, WALL + 0.075, false); o.scale.set(w * 1.9, (HIGH - SILL) * 1.55, 1); o.receiveShadow = false; o.name = 'halo'; g.add(o); }
    const v = once('kumi veilMat', () => new THREE.MeshBasicMaterial({ map: once('kumi veil', () => canvasTex(32, 128, (c, w, h) => { const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.filter = 'blur(2px)'; c.fillRect(3, 0, w - 6, h); })), color: 0xffca98, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), V4 = [], U = [], I = []; for (const [c, w] of P) for (const y of [0.50, 0.70, 0.92]) { const d = y / 0.8, b = V4.length / 3; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { V4.push(c + s * w / 2 + d * 0.13 * t, y * (1 - t), WALL + d * t); U.push((s + 1) / 2, 1 - t); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(V4, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); f.setIndex(I); f.computeVertexNormals(); const o = mesh(f, v, 0, 0, 0, false); o.receiveShadow = false; o.name = 'veil'; g.add(o); }
  // ---- the stand, she, the cord
  const st = marudai(); st.position.set(-0.40, 0, 0.33); g.add(st); soft(g, -0.40, 0.36, 0.22, 0.20); if (her) { const h = mitsuha({ look: 'kimono', pose: 'sit' }); h.position.set(0, 0, -0.17); g.add(h); soft(g, 0.02, -0.06, 0.40, 0.30); soft(g, 0.06, 0.42, 0.16, 0.12); }
  if (cord !== false) { const b = new Ink(), pt = (x, z, y = 0.007) => V(x, y, z), end = cord ? cord.map(([x, z]) => pt(x, z)) : [pt(0.70, 0.02), pt(1.10, -0.10), pt(1.6, -0.02), pt(2.4, 0.10)]; const loop = [V(-0.40, 0.150, 0.335), V(-0.412, 0.09, 0.39), V(-0.420, 0.03, 0.44), pt(-0.400, 0.51), pt(-0.30, 0.575), pt(-0.14, 0.60), pt(0.05, 0.595), pt(0.22, 0.54), pt(0.36, 0.44), pt(0.385, 0.36), pt(0.31, 0.25), pt(0.27, 0.15), pt(0.33, 0.06), pt(0.50, -0.02), pt(0.60, -0.08), pt(0.56, -0.15), pt(0.45, -0.14), pt(HEM[0] + 0.02, HEM[1] - 0.17 - 0.005), pt(HEM[0] - 0.045, HEM[1] - 0.16, 0.010)];
    const f = limb(loop, [[0, 0.0040], [1, 0.0040]], V(0, 1, 0), 110); b.surf(f, 6, 110, { col: CORD }); const o = b.figure('red cord'); o.children[0].name = 'red cord'; g.add(o); if (cord) { const c = new Ink(); c.surf(limb([pt(0.36, 0.44), ...end], [[0, 0.0040], [1, 0.0040]], V(0, 1, 0), 50), 6, 50, { col: CORD }); g.add(c.figure('red cord')); } }
  g.userData.react = () => st.userData.react(); return g;
}
export function beside(W, b, { side = 1, off = 10, k = 9, ...o } = {}) { const q = midline(b - 5, b + 5, { w: 5 }).bank(b, side * off), g = kumi({ deep: off / k + 2.2, ...o }); g.scale.setScalar(k); W.add(g, q.x, q.z, { ry: q.ry + side * Math.PI / 2, solid: true }); return g; }
// what lies in the shade under something
const soft = (g, x, z, a, b) => { const m = once('kumi soft', () => new THREE.MeshBasicMaterial({ color: 0x1c0e08, transparent: true, depthWrite: false, map: once('kumi softtex', () => canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.62)'); r.addColorStop(0.55, 'rgba(255,255,255,.34)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); })) })), o = mesh(once('kumi softgeo', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), m, x, 0.002, z, false); o.scale.set(a, 1, b); o.receiveShadow = false; o.name = 'soft shade'; g.add(o); };

// the light for `keys`, for the room on the right of the way: the sun stands low behind the paper, to the left of her; the room itself is dim
export const LOOM = [{ ...light.room[0], sun: { colour: 0xffe2c0, k: 3.4, x: -12, z: 30, y: 14 }, sky: 0xb4bccc, ground: 0x908880, hemi: 0.62, exposure: 1.08, bloom: 0.5, sat: 0.90, con: 1.3, film: { ...light.room[0].film, flare: 0 } }, { ...light.room[1], shade: [0.98, 0.90, 1.0], cloud: 0, grain: 0.02 }];
