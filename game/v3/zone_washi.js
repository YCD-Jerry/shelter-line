// The golden room (bars 69 to 70.6): a long old Japanese house cut open like a doll's house, afternoon light coming in
// low from the garden on the left. The left side is all sliding paper doors, the shadows of bamboo leaves moving on the
// paper. A tap slides the next doors apart: the sun falls in through the gap and lies on the mats in long bright
// patches. The right side is the dark side of the house: gold-leaf doors painted with pines, an alcove, a round window.
// world.js calls: washiBuild(ctx) inside memorySet, washiUpdate(beat, t) every frame, washiTap(beat) on every tap there.
// Everything is laid out in the room's own frame: +x (u) along the room, +z (v) to its dark side.
import * as THREE from 'three';
import * as PL from './plants.js';
import { known } from './rewind.js';

const VL = -11.4, VR = 9.2, BAY = 2.9, HD = 3.1, HR = 3.32, HT = 4.1, HB = 4.46, SL = -0.42, TANE = 0.27, OPEN = 0.68;   // walls, bay, heights (door, rail, transom, beam), the light's slant along the room, its fall
export const WASHI_PAL = { sun: [0xffcf8c, 2.5, 29, -7], hs: 0xffe6c2, hg: 0x5a3a28, hi: 0.56, bg: 0xf3dcae };
let ST = null;

const tex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// mats laid two one way, two the other (4 x 4 half mats, 5.8 m): no seam runs on through the room
function matTex() {
  return tex(1024, 1024, (g, W) => {
    const r = rngOf(691), U = W / 4;
    const one = (x, y, w, h) => {
      const long = w > h, c = 196 + r() * 14; g.fillStyle = `rgb(${c + 8},${c - 2},${c - 62})`; g.fillRect(x, y, w, h);
      for (let k = 0; k < (long ? w : h); k += 3) { g.fillStyle = `rgba(${r() < 0.5 ? '110,104,58' : '244,238,190'},${0.1 + r() * 0.1})`; long ? g.fillRect(x + k, y, 1.4, h) : g.fillRect(x, y + k, w, 1.4); }
      for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(150,136,74,${0.05 + r() * 0.12})`; const L = 8 + r() * 40; long ? g.fillRect(x + r() * w, y + r() * h, 1.5, L) : g.fillRect(x + r() * w, y + r() * h, L, 1.5); }
      const B = 9, band = (bx, by, bw, bh) => { g.fillStyle = '#7d7a52'; g.fillRect(bx, by, bw, bh); g.fillStyle = 'rgba(206,186,124,.6)'; const n = Math.max(bw, bh) / 16;
        for (let k = 0; k < n; k++) bw > bh ? g.fillRect(bx + k * 16 + 5, by + bh / 2 - 1.5, 6, 3) : g.fillRect(bx + bw / 2 - 1.5, by + k * 16 + 5, 3, 6); };   // the cloth border, a small gold figure woven in it
      if (long) { band(x, y, w, B); band(x, y + h - B, w, B); } else { band(x, y, B, h); band(x + w - B, y, B, h); }
      g.strokeStyle = 'rgba(70,60,36,.4)'; g.lineWidth = 1.2; g.strokeRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4);
    };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 2 * U, y = j * 2 * U;
      if ((i + j) % 2) { one(x, y, U, 2 * U); one(x + U, y, U, 2 * U); } else { one(x, y, 2 * U, U); one(x, y + U, 2 * U, U); } }
  });
}
function boardTex() {          // polished boards of the veranda, running along the room
  return tex(1024, 256, (g, W, H) => { const r = rngOf(692);
    for (let k = 0; k < 4; k++) { const y = k * H / 4, c = r() * 16; g.fillStyle = `rgb(${128 + c},${82 + c * 0.8},${48 + c * 0.5})`; g.fillRect(0, y, W, H / 4);
      for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '70,38,18' : '190,136,86'},${0.08 + r() * 0.16})`; g.lineWidth = 1 + r() * 1.5; const yy = y + r() * H / 4; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + (r() - 0.5) * 8, W * 0.7, yy + (r() - 0.5) * 8, W, yy); g.stroke(); }
      g.fillStyle = 'rgba(40,20,10,.75)'; g.fillRect(0, y, W, 2); g.fillRect(Math.floor(r() * W), y, 2, H / 4); } });
}
function leafShadeTex() {      // bamboo leaves against the light: soft dark blades in sprays (alpha in red)
  return tex(512, 512, (g, W) => { const r = rngOf(693); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.filter = 'blur(3px)';
    for (let s = 0; s < 26; s++) { const x = r() * W, y = r() * W, n = 5 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) { const a = Math.PI / 2 + (r() - 0.5) * 2.4, L = 50 + r() * 70;
        for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, 7, L, 0); g.quadraticCurveTo(L * 0.4, -7, 0, 0); g.fill(); g.restore(); } } } });
}
// four gold doors, one picture across them: squares of leaf, mist, an old pine leaning over water
function goldTex(seed) {
  return tex(2048, 1024, (g, W, H) => { const r = rngOf(seed); g.fillStyle = '#d9a83c'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 102.4) for (let y = 0; y < H; y += 102.4) { const c = r(); g.fillStyle = c < 0.5 ? `rgba(255,222,130,${c * 0.4})` : `rgba(150,96,22,${(c - 0.5) * 0.4})`; g.fillRect(x, y, 102.4, 102.4); g.strokeStyle = 'rgba(255,236,170,.35)'; g.lineWidth = 2; g.strokeRect(x, y, 102.4, 102.4); }
    // water along the foot: slate blue with white comb lines
    { g.fillStyle = '#35607c'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.83); for (let x = 0; x <= W; x += 32) g.lineTo(x, H * (0.83 + 0.035 * Math.sin(x * 0.0041 + seed) + 0.02 * Math.sin(x * 0.011))); g.lineTo(W, H); g.fill();
      g.strokeStyle = 'rgba(220,234,236,.55)'; g.lineWidth = 2.4; for (let k = 0; k < 70; k++) { const x = r() * W, y = H * (0.88 + r() * 0.11), R = 24 + r() * 46; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x, y + R * 0.7, R - q * 8, -2.5, -0.64); g.stroke(); } } }
    const flip = r() < 0.5, X = (x) => flip ? W - x : x;
    const limb = (pts, w0, w1) => { for (let i = 0; i < 90; i++) { const t = i / 89, n = pts.length - 1, k = Math.min(n - 1, Math.floor(t * n)), f = t * n - k, s = f * f * (3 - 2 * f), x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * s, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, w = w0 + (w1 - w0) * t;
      g.fillStyle = '#3a241a'; g.beginPath(); g.arc(X(x), y, w, 0, 6.3); g.fill(); if (i % 2) { g.strokeStyle = 'rgba(150,104,70,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(X(x) - w * 0.25, y, w * 0.55, 2.2, 4.4); g.stroke(); } } };
    limb([[250, H * 0.95], [330, 700], [250, 520], [420, 360], [700, 300]], 62, 24); limb([[300, 560], [560, 560], [820, 620], [1120, 560]], 34, 12); limb([[560, 330], [900, 210], [1260, 260], [1560, 210]], 26, 9); limb([[1000, 230], [1180, 380], [1420, 400]], 16, 7);
    const pad = (x, y, R) => { g.save(); g.translate(X(x), y); for (let q = 0; q < 3; q++) { g.fillStyle = ['#17392c', '#255640', '#3c7650'][q]; g.beginPath(); for (let a = 0; a <= 22; a++) { const th = a / 22 * 6.283, rr = R * (1 - q * 0.17) * (0.9 + 0.1 * Math.sin(a * 2.4 + x)); g.lineTo(Math.cos(th) * rr, Math.sin(th) * rr * 0.46 - q * R * 0.1); } g.fill(); }
      g.strokeStyle = 'rgba(150,196,130,.5)'; g.lineWidth = 1.6; for (let k = 0; k < 60; k++) { const a = r() * 6.28, q = r() * R * 0.7, px = Math.cos(a) * q, py = Math.sin(a) * q * 0.4 - R * 0.14; for (let j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + j * 5, py - 15 + Math.abs(j) * 2); g.stroke(); } } g.restore(); };
    for (const [x, y, R] of [[250, 330, 150], [470, 250, 170], [720, 270, 160], [560, 540, 130], [830, 590, 150], [1130, 530, 160], [960, 190, 150], [1250, 230, 170], [1560, 190, 180], [1430, 380, 130], [120, 470, 110]]) pad(x, y, R);
    // gold mist drifting over it all in flat-bottomed bands
    for (let k = 0; k < 7; k++) { const x = r() * W, y = H * (0.1 + r() * 0.72), n = 4 + Math.floor(r() * 3); g.fillStyle = 'rgba(236,194,92,.93)'; for (let q = 0; q < n; q++) { const w = 220 + r() * 260, xx = x + (q - n / 2) * 120, yy = y + (q % 2) * 26; g.beginPath(); g.roundRect(xx - w / 2, yy - 20, w, 40, 20); g.fill(); } }
    // two white cranes
    for (const [x, y, s] of [[1700, 640, 1], [1850, 560, 0.8]]) { g.save(); g.translate(X(x), y); g.scale(flip ? -s : s, s); g.fillStyle = '#fbf7ec'; g.beginPath(); g.ellipse(0, 0, 62, 30, -0.2, 0, 6.3); g.fill(); g.strokeStyle = '#fbf7ec'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(44, -12); g.bezierCurveTo(100, -40, 60, -90, 84, -128); g.stroke();
      g.fillStyle = '#26242a'; g.beginPath(); g.ellipse(-56, 10, 34, 14, 0.5, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(92, -134); g.lineTo(130, -126); g.lineTo(90, -124); g.fill(); g.fillStyle = '#d8362c'; g.beginPath(); g.arc(84, -138, 8, 0, 6.3); g.fill(); g.strokeStyle = '#3a3438'; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, 26); g.lineTo(-8, 118); g.moveTo(12, 26); g.lineTo(18, 118); g.stroke(); g.restore(); }
    // the four doors' frames
    for (let k = 0; k < 4; k++) { g.strokeStyle = '#2a1a14'; g.lineWidth = 18; g.strokeRect(k * 512 + 9, 9, 494, H - 18); g.fillStyle = '#1c1412'; g.beginPath(); g.arc(k * 512 + (k % 2 ? 54 : 458), H * 0.56, 17, 0, 6.3); g.fill(); g.strokeStyle = '#c79a4a'; g.lineWidth = 4; g.stroke(); }
  }, false);
}
function mossTex() { return tex(512, 512, (g, W) => { const r = rngOf(694); g.fillStyle = '#8c9a52'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * W, R = 14 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, R), c = r(); gr.addColorStop(0, c < 0.6 ? 'rgba(108,136,56,.6)' : 'rgba(190,184,110,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { g.save(); g.translate(ox, oy); g.fillRect(x - R, y - R, 2 * R, 2 * R); g.restore(); } }
  for (let i = 0; i < 5000; i++) { const c = 90 + r() * 90; g.fillStyle = `rgba(${c + 20},${c + 34},${c * 0.45},.4)`; g.fillRect(r() * W, r() * W, 1.5, 2.5); } }); }

const merge = (parts) => {     // [geometry, x, y, z, sx, sy, sz] -> one geometry
  const pos = [], nor = [], uv = []; const v = new THREE.Vector3();
  for (const [g0, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) * sx + x, p.getY(i) * sy + y, p.getZ(i) * sz + z); v.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); nor.push(v.x, v.y, v.z); t ? uv.push(t.getX(i), t.getY(i)) : uv.push(0, 0); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
};
const BX = new THREE.BoxGeometry(1, 1, 1);
const box = (w, h, d, x, y, z) => [BX, x, y, z, w, h, d];      // (centred)

export function washiBuild({ add, A, Y, WASHI, SAKURA, P, r, low, root, makeGardenTree, makeToro, glow, setWind }) {
  const G = new THREE.Group(), o0 = A.at(0, 0); G.position.set(o0.x, Y, o0.z); G.rotation.y = -Math.atan2(A.az, A.ax);
  const U0 = -4 * BAY, N = Math.ceil((A.AL + 8 - U0) / BAY), U1 = U0 + N * BAY, LEN = U1 - U0, UM = (U0 + U1) / 2;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const M = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; G.add(o); return o; };
  const uO = { value: new Float32Array(24) }, uT = { value: 0 };
  const dark = std(0x4a2e1e, { roughness: 0.5 }), wood = std(0x7c5232, { roughness: 0.5 }), plaster = std(0xe6d3b0, { roughness: 0.95 });

  // the sun on the floor: each gap in the doors throws its long patch, crossed by the shadow of the transom's bars
  const LIT = `uniform float uO[24]; varying vec2 vUV2;
    float washiLit(vec2 p) {
      float d = p.y - ${(VL + 0.1).toFixed(2)}; if (d < 0.0) return 0.0;
      float h = d * ${TANE.toFixed(2)}, u0 = p.x - ${SL.toFixed(2)} * d, s = 0.03 + d * 0.016;
      float q = (u0 - ${U0.toFixed(2)}) / ${BAY.toFixed(2)}, f = fract(q) - 0.5; int k = int(floor(q)); if (k < 0 || k >= ${N}) return 0.0;
      float o = uO[k], x = abs(f) * ${BAY.toFixed(2)}, half_ = o * ${(BAY / 2 * OPEN).toFixed(2)};
      float gap = o > 0.01 ? smoothstep(half_ + s, half_ - s, x) * smoothstep(${HD.toFixed(2)} + s * 0.5, ${HD.toFixed(2)} - s * 0.5, h) : 0.0;
      float bars = smoothstep(0.03, 0.03 + s * 0.6, abs(fract(u0 / 0.29) - 0.5) * 0.29) * step(x, ${(BAY / 2 - 0.12).toFixed(2)});
      float ran = smoothstep(${(HR + 0.02).toFixed(2)} - s * 0.4, ${(HR + 0.02).toFixed(2)} + s * 0.4, h) * smoothstep(${HT.toFixed(2)} + s * 0.4, ${HT.toFixed(2)} - s * 0.4, h) * bars;
      float paper = 0.13 * smoothstep(9.0, 0.0, d);                                // the soft light the closed paper gives
      return (gap + ran * 0.7) * mix(1.0, 0.62, clamp(d / 14.0, 0.0, 1.0)) + paper;
    }`;
  const sunny = (m, key) => { m.onBeforeCompile = (sh) => { sh.uniforms.uO = uO;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUV2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUV2 = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LIT)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float L_ = washiLit(vUV2); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.48) * L_ * 1.7; }`); };
    m.customProgramCacheKey = () => 'washi-' + key; return m; };
  const floorGeo = (u0, u1, v0, v1, y, tu, tv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([u0, y, v0, u0, y, v1, u1, y, v1, u0, y, v0, u1, y, v1, u1, y, v0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([u0 / tu, v0 / tv, u0 / tu, v1 / tv, u1 / tu, v1 / tv, u0 / tu, v0 / tv, u1 / tu, v1 / tv, u1 / tu, v0 / tv], 2)); return g; };
  const VE = VL + 2.5;                                                              // the veranda inside the doors ends here, then a sill, then the mats
  M(floorGeo(U0, U1, VL, VE, 0.02, 7, 1.5), sunny(std(0xf2d6b8, { map: boardTex(), roughness: 0.28 }), 'boards'), false);
  M(floorGeo(U0, U1, VE, VR, 0.02, 5.8, 5.8), sunny(std(0xcdb894, { map: matTex(), roughness: 0.9 }), 'mats'), false);
  M(floorGeo(U0 - 40, U1 + 46, -60, 60, -0.06, 9, 9), (() => { const m = std(0xf2ecc8, { map: mossTex(), roughness: 1 }); m.emissiveMap = m.map; m.emissive.setHex(0xffeec0); m.emissiveIntensity = 0.42; return m; })(), false);
  M(merge([box(LEN, 0.05, 0.2, UM, 0.03, VE)]), dark, false);

  // the frame: posts, sills, rails, beams, both sides; the plaster of the dark side
  const fr = [], rl = [];
  for (let k = 0; k <= N; k++) { const u = U0 + k * BAY; fr.push(box(0.22, HB, 0.22, u, HB / 2, VL), box(0.22, HB, 0.22, u, HB / 2, VR)); }
  for (const v of [VL, VR]) { fr.push(box(LEN + 0.6, 0.3, 0.34, UM, HB, v)); rl.push(box(LEN, 0.08, 0.3, UM, 0.05, v), box(LEN, 0.2, 0.26, UM, (HD + HR) / 2, v)); }
  // the transom over the doors: thin upright bars, two rails
  for (let u = U0 + 0.145; u < U1; u += 0.29) rl.push(box(0.045, HT - HR, 0.05, u, (HT + HR) / 2, VL));
  rl.push(box(LEN, 0.05, 0.07, UM, HR + 0.24, VL), box(LEN, 0.05, 0.07, UM, HT - 0.24, VL), box(LEN, 0.1, 0.2, UM, HT + 0.05, VL));
  M(merge(fr), dark); M(merge(rl), wood);

  // the sliding doors: a real lattice and the paper behind it, two to a bay
  const PW = BAY / 2 - 0.08, PH = HD - 0.16, lat = [];
  for (const s of [-1, 1]) lat.push(box(0.075, PH, 0.06, s * (PW / 2 - 0.037), PH / 2, 0), box(PW, 0.075, 0.06, 0, s < 0 ? 0.037 : PH - 0.037, 0));
  lat.push(box(PW - 0.1, 0.5, 0.03, 0, 0.32, 0)); for (let k = 1; k < 4; k++) lat.push(box(0.028, PH - 0.6, 0.035, -PW / 2 + k * PW / 4, PH / 2 + 0.28, 0.01)); for (let k = 0; k < 6; k++) lat.push(box(PW - 0.1, 0.028, 0.035, 0, 0.6 + k * (PH - 0.68) / 6, 0.01));
  const paperM = std(0xfff4de, { roughness: 1, emissive: 0xffdfa8, emissiveIntensity: 0.85, side: THREE.DoubleSide }), uL = { value: leafShadeTex() };
  paperM.onBeforeCompile = (sh) => { sh.uniforms.uL = uL; sh.uniforms.uT2 = uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPp = (instanceMatrix * vec4(position, 1.0)).xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPp; uniform sampler2D uL; uniform float uT2;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float sw = sin(uT2 * 0.9 + vPp.x * 0.4) * 0.02 + sin(uT2 * 1.7 + vPp.x) * 0.008;
        float s1 = texture2D(uL, vec2(vPp.x * 0.27 + sw * (0.4 + vPp.y * 0.4), vPp.y * 0.27)).r, s2 = texture2D(uL, vec2(vPp.x * 0.16 - sw + 0.4, vPp.y * 0.16 + 0.3)).r;
        float s = clamp(s1 * 0.75 + s2 * 0.4, 0.0, 1.0) * smoothstep(-0.2, 1.6, vPp.y + 0.6);
        totalEmissiveRadiance *= mix(vec3(1.0), vec3(0.30, 0.30, 0.20), s) * (0.8 + 0.25 * smoothstep(0.0, 3.0, vPp.y)); diffuseColor.rgb *= mix(1.0, 0.45, s); }`); };
  paperM.customProgramCacheKey = () => 'washi-paper';
  const D1 = new THREE.InstancedMesh(merge(lat), wood, N * 2), D2 = new THREE.InstancedMesh(new THREE.PlaneGeometry(PW - 0.08, PH - 0.62).translate(0, PH / 2 + 0.28, -0.012), paperM, N * 2);
  for (const D of [D1, D2]) { D.frustumCulled = false; D.castShadow = false; D.receiveShadow = false; G.add(D); }

  // the dark side, bay by bay: gold doors, the alcove, shelves, plaster with a round window
  { const gold = [std(0xffffff, { map: goldTex(17), roughness: 0.42, metalness: 0.25, emissive: 0x6a4210, emissiveIntensity: 0.55 }), std(0xffffff, { map: goldTex(43), roughness: 0.42, metalness: 0.25, emissive: 0x6a4210, emissiveIntensity: 0.55 })];
    for (const m of gold) { m.emissiveMap = m.map; m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.3; }
    const wall = [], wd = [], low_ = []; let u = U0, gi = 0; const panel = (u0, w, h0, h1) => wall.push(box(w, h1 - h0, 0.1, u0 + w / 2, (h0 + h1) / 2, VR + 0.02));
    const PLAN = ['p', 'gold', 'round', 'alcove', 'gold', 'shelf', 'round', 'gold', 'p', 'gold', 'p']; let pi = 0;
    while (u < U1 - 0.1) { const kind = PLAN[pi++ % PLAN.length], left = Math.round((U1 - u) / BAY);
      if (kind === 'gold' && left >= 2) { const w = 2 * BAY - 0.2, o = M(new THREE.PlaneGeometry(w, HD - 0.1), gold[gi++ % 2], false); o.position.set(u + BAY, HD / 2 + 0.02, VR - 0.1); o.rotation.y = Math.PI; panel(u, 2 * BAY, HR, HB); u += 2 * BAY; continue; }
      if (kind === 'alcove' && left >= 2) {      // a raised floor, a hanging scroll, a vase with one branch; a side post with its bark on
        const c = u + BAY; wall.push(box(2 * BAY, HB, 0.1, c, HB / 2, VR + 1.5), box(0.1, HB, 1.5, u, HB / 2, VR + 0.75), box(0.1, HB, 1.5, u + 2 * BAY, HB / 2, VR + 0.75), box(2 * BAY, HB - HR, 0.1, c, (HB + HR) / 2, VR)); wd.push(box(2 * BAY, 0.3, 1.5, c, 0.15, VR + 0.75));
        const sc = M(new THREE.PlaneGeometry(1.0, 2.5), std(0xffffff, { map: tex(256, 640, (g, W, H) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4ead2'; g.fillRect(24, 90, W - 48, H - 170); const q = rngOf(5); g.fillStyle = 'rgba(60,60,64,.75)'; g.beginPath(); g.moveTo(24, 430); g.lineTo(80, 300); g.lineTo(120, 350); g.lineTo(165, 210); g.lineTo(232, 420); g.fill(); g.fillStyle = 'rgba(244,234,210,.7)'; g.fillRect(24, 360, W - 48, 30); g.fillStyle = '#c8382c'; g.beginPath(); g.arc(180, 160, 22, 0, 6.3); g.fill(); }, false) }), false); sc.position.set(c + 0.7, 2.0, VR + 1.42); sc.rotation.y = Math.PI;
        const vs = M(new THREE.LatheGeometry([[0.001, 0], [0.2, 0], [0.32, 0.25], [0.3, 0.55], [0.12, 0.78], [0.16, 0.9]].map(p => new THREE.Vector2(...p)), 24), std(0x2f5a78, { roughness: 0.2 })); vs.position.set(c - 0.9, 0.3, VR + 0.8);
        const br = M(PL.bareTreeGeo(rngOf(77), 1.7).geo, dark); br.position.set(c - 0.9, 1.1, VR + 0.8); u += 2 * BAY; continue; }
      if (kind === 'shelf' && left >= 2) { const c = u + BAY; wall.push(box(2 * BAY, HB, 0.1, c, HB / 2, VR + 0.7), box(2 * BAY, HB - HR, 0.1, c, (HB + HR) / 2, VR)); const q = rngOf(31), cols = [0x9a3a34, 0x35557a, 0xd8c294, 0x5b7350, 0xc08a3a, 0x6a4a6a];
        for (const [y, x0, w] of [[0.9, -2.7, 3.2], [1.7, -0.6, 3.3], [2.5, -2.7, 3.6]]) { low_.push(box(w, 0.09, 0.6, c + x0 + w / 2, y, VR + 0.35)); let x = c + x0 + 0.15; while (x < c + x0 + w - 0.4) { if (q() < 0.2) { x += 0.3 + q() * 0.4; continue; } const t = 0.09 + q() * 0.1, h = 0.4 + q() * 0.22, bk = M(BX, std(cols[Math.floor(q() * 6)]), false); bk.scale.set(t, h, 0.36); bk.position.set(x + t / 2, y + 0.045 + h / 2, VR + 0.3); x += t + 0.012; } }
        wd.push(box(2 * BAY - 0.1, 0.75, 0.62, c, 0.38, VR + 0.36)); u += 2 * BAY; continue; }
      if (kind === 'round') { const c = u + BAY / 2, s = new THREE.Shape(); s.moveTo(-BAY / 2, 0); s.lineTo(BAY / 2, 0); s.lineTo(BAY / 2, HB); s.lineTo(-BAY / 2, HB); s.closePath(); const h = new THREE.Path(); h.absarc(0, 1.9, 0.95, 0, 6.2832, true); s.holes.push(h);
        const w = M(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 40 }), plaster); w.position.set(c, 0, VR - 0.04); const ring = M(new THREE.TorusGeometry(0.96, 0.05, 8, 48), dark); ring.position.set(c, 1.9, VR - 0.05);
        const pap = M(new THREE.CircleGeometry(0.95, 40), std(0xfff0d0, { emissive: 0xffd694, emissiveIntensity: 0.75, side: THREE.DoubleSide }), false); pap.position.set(c, 1.9, VR + 0.06); for (const d of [-0.48, 0, 0.48]) { const L = 2 * Math.sqrt(0.95 * 0.95 - d * d); wd.push(box(0.04, L, 0.05, c + d, 1.9, VR + 0.02), box(L, 0.04, 0.05, c, 1.9 + d, VR + 0.02)); } u += BAY; continue; }
      panel(u, BAY, 0, HB); wd.push(box(BAY, 0.8, 0.06, u + BAY / 2, 0.45, VR - 0.05)); u += BAY; }
    M(merge(wall), plaster); M(merge(wd), dark); if (low_.length) M(merge(low_), wood); }

  // the far end: doors standing open onto the light
  { const e = [], pl = [], A0 = -5.4, B0 = 4.2; for (const v of [VL, (VL + A0) / 2, A0, B0, (B0 + VR) / 2, VR]) e.push(box(0.26, HB, 0.24, U1, HB / 2, v));
    e.push(box(0.34, 0.3, VR - VL, U1, HB, (VL + VR) / 2)); pl.push(box(0.12, HB - HR, VR - VL, U1, (HB + HR) / 2, (VL + VR) / 2)); for (const [a, b] of [[VL, A0], [B0, VR]]) pl.push(box(0.12, 0.8, b - a, U1, 0.4, (a + b) / 2));
    M(merge(e), dark); M(merge(pl), plaster);
    const lat2 = [], pg = []; for (const [a, b] of [[VL, A0], [B0, VR]]) { for (let v = a + 0.5; v < b; v += 0.5) lat2.push(box(0.05, HR - 0.8, 0.04, U1 - 0.03, (HR + 0.8) / 2, v)); for (let y = 1.2; y < HR; y += 0.42) lat2.push(box(0.05, 0.04, b - a, U1 - 0.03, y, (a + b) / 2)); pg.push(box(0.02, HR - 0.8, b - a, U1 + 0.03, (HR + 0.8) / 2, (a + b) / 2)); }
    M(merge(lat2), wood, false); M(merge(pg), std(0xfff4de, { emissive: 0xffdca4, emissiveIntensity: 0.9 }), false);
    const lite = M(new THREE.PlaneGeometry(B0 - A0, HR), std(0x000000, { emissive: 0xfff3da, emissiveIntensity: 1.5 }), false); lite.rotation.y = -Math.PI / 2; lite.position.set(U1 + 0.5, HR / 2, (A0 + B0) / 2);
    const g = glow(0xfff0cc, 15, 0.55); g.position.set(U1 - 0.5, 1.8, (A0 + B0) / 2); g.material.fog = false; G.add(g); }

  // where she draws: sheets with crayon pictures lying about on the mats, crayons, folded paper cranes
  { const sheetT = tex(1024, 512, (g, W, H) => { const q = rngOf(12), C = ['#e0483c', '#2f6fb4', '#f0a92c', '#3f9a52', '#8a4fa0', '#e97aa4'];
      const ln = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + (q() - 0.5) * 5, y + (q() - 0.5) * 5) : g.moveTo(x, y)); g.stroke(); };
      const cir = (c, w, x, y, R) => ln(c, w, Array.from({ length: 26 }, (_, i) => [x + Math.cos(i / 24 * 6.283) * R, y + Math.sin(i / 24 * 6.283) * R])), scr = (c, x, y, w, h) => { const p = []; for (let i = 0; i < 16; i++) p.push([x + (i % 2 ? w : 0), y + h * i / 16]); g.globalAlpha = 0.75; ln(c, 7, p); g.globalAlpha = 1; };
      for (let k = 0; k < 4; k++) { g.save(); g.translate(k * 256, 0); g.beginPath(); g.rect(0, 0, 256, H); g.clip(); g.fillStyle = '#fdfaf2'; g.fillRect(0, 0, 256, H);
        if (k === 0) { scr('#8fc8ea', 20, 24, 216, 120); cir('#f0a92c', 9, 196, 84, 30); scr('#3f9a52', 16, 410, 224, 70); ln('#e0483c', 9, [[50, 250], [128, 170], [206, 250], [206, 400], [50, 400], [50, 250], [206, 250]]); ln('#2f6fb4', 7, [[100, 400], [100, 320], [150, 320], [150, 400]]); }
        if (k === 1) { cir('#9a6a3c', 9, 128, 190, 62); cir('#9a6a3c', 9, 78, 130, 22); cir('#9a6a3c', 9, 178, 130, 22); scr('#7ab6e4', 72, 270, 112, 130); cir('#2a2a2e', 7, 104, 180, 5); cir('#2a2a2e', 7, 152, 180, 5); ln('#2a2a2e', 6, [[108, 222], [128, 210], [148, 222]]); }
        if (k === 2) { for (let i = 0; i < 9; i++) { const x = 30 + (i % 3) * 90 + q() * 20, y = 330 + Math.floor(i / 3) * 50; ln('#3f9a52', 6, [[x, y + 40], [x, y]]); cir(C[i % 6], 8, x, y - 10, 13); } ln('#e97aa4', 9, [[70, 300], [90, 190], [110, 300], [70, 300]]); cir('#3a2a26', 8, 90, 165, 20); ln('#35557a', 9, [[150, 300], [150, 170], [190, 170], [190, 300]]); cir('#3a2a26', 8, 170, 140, 22); ln('#3a2a26', 6, [[108, 230], [150, 226]]); cir('#f0a92c', 9, 210, 60, 26); }
        if (k === 3) { scr('#4a3f8a', 14, 14, 228, 480); cir('#f0a92c', 10, 120, 170, 58); ln('#e0483c', 8, [[30, 200], [210, 140]]); for (let i = 0; i < 14; i++) cir('#fdf6c8', 6, 24 + q() * 210, 260 + q() * 220, 4); }
        g.restore(); } }, false);
    const pos = [], uv = [], cr = [], CC = [0xe0483c, 0x2f6fb4, 0xf0a92c, 0x3f9a52, 0x8a4fa0]; let n = 0;
    const paperY = (u, v, a, k, y) => { const w = 0.52, h = 0.74, c = Math.cos(a), s = Math.sin(a), q = [[-w, -h, 0, 1], [-w, h, 0, 0], [w, h, 1, 0], [-w, -h, 0, 1], [w, h, 1, 0], [w, -h, 1, 1]]; for (const [x, z, tu, tv] of q) { pos.push(u + x * c - z * s, y + (Math.abs(x + z) > 1.2 ? 0.035 : 0), v + x * s + z * c); uv.push((k + tu) / 4, tv); } };
    const crane = [[0, 0.5, 0, 0.42, 0.95, 0.1, -0.1, 0.12, 0], [0, 0.5, 0, -0.1, 0.12, 0, 0.42, 0.95, -0.1], [0.12, 0.2, 0, 0.62, 0.62, 0, 0.0, 0.3, 0.05], [0.62, 0.62, 0, 0.78, 0.5, 0, 0.58, 0.55, 0.03], [-0.12, 0.2, 0, -0.62, 0.66, 0, 0.0, 0.3, 0.05], [0, 0.32, 0, -0.18, 0.72, 0.62, 0.2, 0.72, 0.6], [0, 0.32, 0, 0.2, 0.72, -0.6, -0.18, 0.72, -0.62], [-0.2, 0, 0.12, 0.2, 0, 0.12, 0, 0.42, 0], [-0.2, 0, -0.12, 0, 0.42, 0, 0.2, 0, -0.12]].flat();
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(crane, 3)); cg.computeVertexNormals();
    for (const [u, sd] of [[5, 1], [12.5, -1], [20.5, 1], [28, 1], [36.5, -1]]) { const Ln = A.lane(u - 2, u + 2, sd), v = Ln.v + sd * 2.6;
      for (let k = 0; k < 6; k++) { const uu = u + (r() - 0.5) * 4.6, vv = v + sd * (r() * 2.4 - 0.5); if (Math.abs(vv - Ln.v) < 1.2) continue; paperY(uu, vv, r() * 6.28, Math.floor(r() * 4), 0.035 + (n++ % 5) * 0.006); }
      for (let k = 0; k < 7; k++) { const o = M(BX, std(CC[k % 5], { roughness: 0.6 })); o.scale.set(0.34, 0.07, 0.07); o.position.set(u + (r() - 0.5) * 3.4, 0.06, v + sd * (r() * 1.8 - 0.3)); o.rotation.y = r() * 6.28; }
      for (let k = 0; k < 3; k++) { const o = M(cg, std([0xe8584a, 0x3f7fc0, 0xf4c24a, 0xf09ab8][Math.floor(r() * 4)], { side: THREE.DoubleSide, roughness: 0.9 })); o.position.set(u + (r() - 0.5) * 4, 0.03, v + sd * r() * 2); o.rotation.y = r() * 6.28; o.scale.setScalar(0.9 + r() * 0.35); } }
    const pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pgm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pgm.computeVertexNormals(); M(pgm, std(0xffffff, { map: sheetT, side: THREE.DoubleSide, roughness: 0.95 }), false); }

  // the eaves: the house is cut open at the top of its walls; outside them the tiled roof goes down to the garden
  { const T = 0.36, C = 0.42, cu = 5, nu = Math.round(LEN / T) * cu, nv = 8, mk = (v0, sd) => { const pos = [], idx = [], W = nu + 1; for (let j = 0; j <= nv * 2; j++) { const c = Math.ceil(j / 2), lip = j % 2 ? 0 : 0.05, d = c * C; for (let i = 0; i <= nu; i++) { const u = U0 + i / nu * LEN, w = Math.pow(Math.abs(Math.sin(Math.PI * i / cu)), 0.7) * 0.11; pos.push(u, HB + 0.1 - d * 0.36 + w + (j ? lip : 0), v0 + sd * (0.12 + d)); } }
        for (let j = 0; j < nv * 2; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; sd > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const tile = std(0x5b6270, { roughness: 0.5 }); M(mk(VL, -1), tile, false); M(mk(VR + 1.55, 1), tile, false); const cap = [];
    // (boards under the tiles: they cast the eaves' shadow, two dozen triangles for fifty thousand)
    for (const [v0, sd] of [[VL, -1], [VR + 1.55, 1]]) M(new THREE.BoxGeometry(LEN, 0.03, 3.5).rotateX(sd * Math.atan(0.36)).translate(UM, HB - 0.02 - 1.68 * 0.36, v0 + sd * 1.8), dark);
    cap.push(box(LEN + 0.6, 0.16, 1.7, UM, HB + 0.04, VR + 0.85)); M(merge(cap), dark); }

  // the garden round the house: trees and clipped bushes in the haze, a lantern or two, the fence of bamboo at the back
  { const lm = setWind(PL.leafMat(PL.leafTex([0x7c9a48, 0x8cae54, 0x6a8a40, 0xa4bc62], 'small', 9)), 0.03, 2, 1.2);
    for (const [v0, sd] of [[VL - 4.2, -1], [VR + 6.2, 1]]) { let u = U0 - 6;
      while (u < U1 + 18) { const k = r(), v = v0 + sd * (0.8 + r() * 3.2);
        if (k < 0.34) { const t = makeGardenTree(r); t.g.position.set(u, -0.05, v0 + sd * (2.5 + r() * 6)); t.g.rotation.y = r() * 6; t.g.scale.multiplyScalar(1.15 + r() * 0.5); G.add(t.g); }
        else if (k < 0.46) { const t = makeToro(r); t.g.position.set(u, -0.05, v); t.g.scale.multiplyScalar(1.3); G.add(t.g); }
        else { const o = M(PL.bushGeo(80 + Math.floor(r() * 4), { W: 0.95, H: 1.0 }).leaves, lm); const s = 1 + r() * 1.1; o.scale.set(s * 1.2, s, s * 1.1); o.position.set(u, -0.15, v); o.rotation.y = r() * 6.28; }
        if (sd > 0) G.children[G.children.length - 1].traverse(o => { o.castShadow = false; });      // (the side away from the sun: their shadows fall outside)
        u += 1.6 + r() * 2.4; } }
  }
  // the shafts: thin sheets of lit dust from each gap down to the mats, as strong as the gap is wide
  let shaft = null;
  { const pos = [], uv = [], bay = []; for (let k = 0; k < N; k++) { const c = U0 + (k + 0.5) * BAY; for (const f of [-0.36, -0.12, 0.12, 0.36]) { const u = c + f * BAY, d1 = HD / TANE, a = [u, HD, VL], b = [u, 0.1, VL], e = [u + SL * d1, 0.05, VL + d1]; pos.push(...a, ...b, ...e); uv.push(0, 0, 0, 1, 1, 1); bay.push(k, k, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aBay', new THREE.Float32BufferAttribute(bay, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, clipping: true, uniforms: { uO }, vertexShader: `#include <clipping_planes_pars_vertex>
      attribute float aBay; uniform float uO[24]; varying float vK; varying vec2 vU; void main() { vK = uO[int(aBay + 0.5)]; vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <clipping_planes_pars_fragment>
      varying float vK; varying vec2 vU; void main() {
      #include <clipping_planes_fragment>
      gl_FragColor = vec4(vec3(1.0, 0.80, 0.48) * 0.062 * vK * (1.0 - vU.x * 0.85), 1.0); }` });
    shaft = new THREE.Mesh(g, m); shaft.frustumCulled = false; shaft.renderOrder = 4; G.add(shaft); }

  add('washi', G, WASHI, 4, false);
  const t0 = new Float32Array(N).fill(1e9); for (let k = 0; k < N; k++) if (k < 3 || k === 6) t0[k] = -1e9;      // (a few stand open already)
  ST = { G, A, N, U0, uO, uT, D1, D2, PW, t0, WASHI, SAKURA, M4: new THREE.Matrix4(), last: -1 };
  return ST;
}
const back = (k) => { const c = 1.25; k = Math.min(1, Math.max(0, k)) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
export function washiUpdate(beat, t) {
  const S = ST; if (!S || !S.G.visible) return;
  S.uT.value = t; let ch = S.last < 0;
  for (let k = 0; k < S.N; k++) { const d = (beat - S.t0[k]) / 0.6, o = d <= 0 ? 0 : d >= 1 ? 0.94 : 0.94 * back(d); if (Math.abs(o - S.uO.value[k]) > 1e-4) { S.uO.value[k] = o; ch = true; } }
  if (!ch) return; S.last = 1;
  for (let k = 0; k < S.N; k++) { const c = S.U0 + (k + 0.5) * BAY, o = S.uO.value[k]; for (const s of [-1, 1]) { S.M4.makeTranslation(c + s * (S.PW / 2 + 0.02 + o * S.PW * OPEN * 1.04), 0.08, VL + 0.06 + (o > 0.01 ? 0.07 : 0) + (s > 0 ? 0.04 : 0)); const i = k * 2 + (s > 0 ? 1 : 0); S.D1.setMatrixAt(i, S.M4); S.D2.setMatrixAt(i, S.M4); } }
  S.D1.instanceMatrix.needsUpdate = S.D2.instanceMatrix.needsUpdate = true;
}
// the tap: the next two pairs of doors ahead slide apart, one a breath after the other
export function washiTap(beat, x, z) {
  const S = ST; if (!S) return;
  const u = S.A.uOf(x, z); let n = 0;
  for (let k = 0; k < S.N && n < 2; k++) { const c = S.U0 + (k + 0.5) * BAY; if (S.t0[k] < 1e8 || c < u + 1.5) continue; S.t0[k] = beat + n * 0.16; n++; }
}

// a palm in a glazed pot (the film: the lush green plant by the window): canes, long fronds arching over, a leaflet
// every few centimetres down both sides of each
let PALMG = null;
export function palmGeo() {
  if (PALMG) return PALMG;
  const r = rngOf(88), pos = [], cane = [], a3 = (...v) => pos.push(...v);
  for (let c = 0; c < 5; c++) { const ca = c * 1.26 + r(), cd = 0.05 + r() * 0.1, H = 0.75 + r() * 0.75, bx = Math.cos(ca) * cd, bz = Math.sin(ca) * cd, tx = bx * (2 + r()), tz = bz * (2 + r());
    const g = new THREE.CylinderGeometry(0.02, 0.028, H, 6); cane.push([g, (bx + tx) / 2, H / 2, (bz + tz) / 2]);
    for (let f = 0; f < 6; f++) { const a = f * 1.05 + r() * 0.6 + c, L = 0.6 + r() * 0.35, up = 0.9 + r() * 0.5, ux = Math.cos(a), uz = Math.sin(a), at = (t) => [tx + ux * L * t * 0.95, H + up * L * t - 1.25 * L * t * t, tz + uz * L * t * 0.95];
      for (let k = 1; k < 13; k++) { const t = k / 12, p = at(t), l = 0.34 * Math.sin(Math.PI * (0.18 + 0.78 * t)) + 0.05; for (const s of [-1, 1]) { const dx = ux * 0.55 - uz * s, dz = uz * 0.55 + ux * s, w = 0.028; const m = [p[0] + dx * l * 0.5, p[1] + l * 0.12, p[2] + dz * l * 0.5], e = [p[0] + dx * l, p[1] - l * 0.28, p[2] + dz * l]; a3(...p, m[0] + ux * w, m[1], m[2] + uz * w, m[0] - ux * w, m[1], m[2] - uz * w, m[0] + ux * w, m[1], m[2] + uz * w, ...e, m[0] - ux * w, m[1], m[2] - uz * w); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const y = Math.abs(n.getY(i)); n.setXYZ(i, n.getX(i) * 0.4, y * 0.6 + 0.5, n.getZ(i) * 0.4); }
  return PALMG = { leaves: g, canes: merge(cane) };
}
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [ST]);
