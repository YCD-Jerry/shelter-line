// Bars 62.6-65: her room at dusk, and the glass floor in the sky after it. (2026-12-22, round 22 pass 2)
// The room is a real one: a long wall of tall steel windows on the left with the last blue light in them, a plastered
// wall with her things on the right, dark herringbone boards, patchwork quilts and pillows on the floor. The windows'
// light lies over everything in long patches crossed by the bars; on every tap the next string of small amber lamps
// comes on overhead and its warmth spreads on the boards. After it, the floor is clear glass with the clouds far below.
import * as THREE from 'three';
import { known } from './rewind.js';

const VL = -12, VR = 11, BAY = 5.6, HL = 7.4, HR = 5.2, WY0 = 1.5, WY1 = 6.5, WH = 2.2, SL = 0.3, FALL = 0.44, NS = 16;   // walls, bay, heights, window foot and head, half its width; the light's slant and fall; strings
export const DUSK_PAL = { sun: [0xa9bcff, 1.35, 26, -9], hs: 0xa2a8ea, hg: 0x4a2f52, hi: 0.7, bg: 0x3a3a6c };
export const SKY_PAL = { sun: [0xfffaf0, 2.2, -18, -26], hs: 0xdff6ff, hg: 0x8fc4d8, hi: 0.98, bg: 0x9fdcee };
let ST = null, SK = null;

const tex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rngOf = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BX = new THREE.BoxGeometry(1, 1, 1), box = (w, h, d, x, y, z) => [BX, x, y, z, w, h, d];      // (centred)
const merge = (parts, uvm = 0) => {     // [geometry, x, y, z, sx, sy, sz] -> one geometry (uvm: metres a tile, laid along the longest faces)
  const pos = [], nor = [], uv = [], v = new THREE.Vector3();
  for (const [g0, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i) * sx + x, Yy = p.getY(i) * sy + y, Z = p.getZ(i) * sz + z; pos.push(X, Yy, Z); v.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); nor.push(v.x, v.y, v.z);
      if (uvm) Math.abs(v.y) > 0.6 ? uv.push(X / uvm, Z / uvm) : uv.push((Math.abs(v.x) > 0.6 ? Z : X) / uvm, Yy / uvm); else t ? uv.push(t.getX(i), t.getY(i)) : uv.push(0, 0); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
};

// ---------------------------------------------------------------- what is painted
// herringbone: short boards laid in zigzag, each its own shade (one tile is 8 boards' widths)
function boardTex() { return tex(1024, 1024, (g, W) => { let r = rngOf(2461); const B = W / 8, L = B * 4;
  g.fillStyle = '#4a3340'; g.fillRect(0, 0, W, W);
  const one = (x, y, w, h) => { const c = r() * 22 - 9, hot = r() * 6; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = `rgb(${126 + c + hot},${90 + c * 0.9},${98 + c})`; g.fillRect(x, y, w, h);
    for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(${r() < 0.6 ? '56,32,44' : '196,158,160'},${0.06 + r() * 0.15})`; g.lineWidth = 1 + r() * 1.6; g.beginPath(); if (w > h) { const yy = y + r() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + r() * 8 - 4, x + w * 0.7, yy + r() * 8 - 4, x + w, yy + r() * 6 - 3); } else { const xx = x + r() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + r() * 8 - 4, y + h * 0.3, xx + r() * 8 - 4, y + h * 0.7, xx, y + h); } g.stroke(); }
    g.strokeStyle = 'rgba(30,16,26,.75)'; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(214,180,186,.18)'; g.lineWidth = 1.5; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.restore(); };
  for (let a = -14; a < 18; a++) for (let b = -4; b < 5; b++) { const x = (a + 4 * b) * B, y = (a - 4 * b) * B; if (x > -L - B && x < W + L && y > -L - B && y < W + L) { const id = ((x / B % 8) + 8) % 8 * 8 + ((y / B % 8) + 8) % 8; r = rngOf(2461 + id * 7); one(x, y, L, B); one(x + L, y + B - L, B, L); } } }); }      // (seeded by its place in the tile, so the edges meet)
function plasterTex() { return tex(512, 512, (g, W) => { const r = rngOf(2462); g.fillStyle = '#8c7a98'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * W, R = 30 + r() * 90, c = r() < 0.55 ? '62,46,78' : '176,158,190'; for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, `rgba(${c},.2)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, W, W); } }
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,28,54' : '210,196,222'},${r() * 0.12})`; g.fillRect(r() * W, r() * W, 1 + r() * 4, 1); } }); }
const flower = (g, x, y, R, c, c2) => { g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.ellipse(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, R * 0.55, R * 0.4, a, 0, 6.3); g.fill(); } g.fillStyle = c2; g.beginPath(); g.arc(x, y, R * 0.28, 0, 6.3); g.fill(); };
const PATCH = ['#d8cfe6', '#8f8fc4', '#b7a3cc', '#ece4ea', '#6f79b0', '#a98fb4', '#c9d0ea', '#7d6a9c'];
function cloth(g, x, y, S, kind, c, c2) {      // one square of cloth: plain, gingham, dots, sprigs, stripes
  g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.fillStyle = c; g.fillRect(x, y, S, S); const n = 6, s = S / n;
  if (kind === 1) { g.globalAlpha = 0.5; g.fillStyle = c2; for (let i = 0; i < n; i += 2) { g.fillRect(x + i * s, y, s, S); g.fillRect(x, y + i * s, S, s); } }
  if (kind === 2) { g.fillStyle = c2; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc(x + (i + 0.5 + (j % 2) * 0.5) * s, y + (j + 0.5) * s, s * 0.2, 0, 6.3); g.fill(); } }
  if (kind === 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) flower(g, x + (i + 0.5 + (j % 2 ? 0.25 : -0.1)) * S / 3, y + (j + 0.5) * S / 3, S * 0.11, c2, '#e8c890');
  if (kind === 4) { g.globalAlpha = 0.55; g.fillStyle = c2; for (let i = 0; i < n * 2; i += 2) g.fillRect(x + i * s / 2, y, s / 4, S); }
  g.restore(); }
function quiltTex() { return tex(1024, 768, (g, W, H) => { const r = rngOf(2463), S = 128;
  for (let i = 0; i < W / S; i++) for (let j = 0; j < H / S; j++) { const a = Math.floor(r() * 8); let b = Math.floor(r() * 8); if (b === a) b = (b + 3) % 8; cloth(g, i * S, j * S, S, Math.floor(r() * 5), PATCH[a], PATCH[b]);
    g.strokeStyle = 'rgba(40,28,64,.35)'; g.lineWidth = 3; g.strokeRect(i * S, j * S, S, S); g.setLineDash([7, 5]); g.strokeStyle = 'rgba(255,250,255,.7)'; g.lineWidth = 2; g.strokeRect(i * S + 8, j * S + 8, S - 16, S - 16); g.setLineDash([]); }
  g.strokeStyle = '#4c4a86'; g.lineWidth = 22; g.strokeRect(0, 0, W, H); }, false); }
const pillowTex = (kind, c, c2) => tex(256, 256, (g, W) => { cloth(g, 0, 0, 256, kind, c, c2); const r = rngOf(9); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(40,30,60,${r() * 0.08})`; g.fillRect(r() * W, r() * W, 6, 1); } }, true);
// four small framed pictures: the moon over hills, the tree with the swing, the town at evening, two birds over the sea
function pictureTex() { return tex(1024, 256, (g) => { const r = rngOf(2464), sky = (x, a, b) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, 0, 256, 256); };
  const hill = (x, y, h, c, ph) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 256); for (let i = 0; i <= 256; i += 8) g.lineTo(x + i, y - h * Math.sin(i * 0.018 + ph)); g.lineTo(x + 256, 256); g.fill(); };
  g.save(); sky(0, '#2c3a78', '#9fb2e4'); g.fillStyle = '#fdf3cc'; g.beginPath(); g.arc(176, 74, 30, 0, 6.3); g.fill(); hill(0, 170, 22, '#4a5c98', 0); hill(0, 206, 16, '#2e3c70', 2); g.restore();
  sky(256, '#8ec6ea', '#eef6e4'); hill(256, 206, 20, '#7fae62', 1); g.strokeStyle = '#4a3428'; g.lineWidth = 9; g.beginPath(); g.moveTo(390, 210); g.quadraticCurveTo(380, 150, 396, 100); g.moveTo(388, 142); g.lineTo(450, 116); g.stroke(); for (let i = 0; i < 60; i++) { g.fillStyle = ['#4f8a48', '#6ca858', '#3c7240'][i % 3]; g.beginPath(); g.arc(396 + (r() - 0.5) * 120, 84 + (r() - 0.5) * 70, 12 + r() * 10, 0, 6.3); g.fill(); } g.lineWidth = 2; g.beginPath(); g.moveTo(436, 120); g.lineTo(436, 178); g.moveTo(452, 116); g.lineTo(452, 178); g.moveTo(432, 178); g.lineTo(456, 178); g.stroke();
  sky(512, '#c86a78', '#ffd49a'); for (let i = 0; i < 16; i++) { const h = 40 + r() * 100; g.fillStyle = i % 2 ? '#5a3a64' : '#6e4a70'; g.fillRect(512 + i * 16, 256 - h, 18, h); g.fillStyle = '#ffe6a0'; for (let k = 0; k < 4; k++) if (r() < 0.6) g.fillRect(516 + i * 16 + (k % 2) * 6, 262 - h + 8 + k * 12, 3, 5); }
  sky(768, '#bfe4f0', '#f4ead8'); g.fillStyle = '#5a9ab8'; g.fillRect(768, 168, 256, 88); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const x = 776 + r() * 210, y = 180 + r() * 66; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y); g.stroke(); } g.strokeStyle = '#3a4a68'; g.lineWidth = 5; for (const [x, y] of [[860, 80], [930, 110]]) { g.beginPath(); g.moveTo(x - 24, y - 10); g.quadraticCurveTo(x - 8, y - 14, x, y); g.quadraticCurveTo(x + 8, y - 14, x + 24, y - 10); g.stroke(); } }, false); }
let NOISE = null;          // soft cloud noise that tiles: r and g two different fields
function cloudNoise() { if (NOISE) return NOISE; const N = 256, r = rngOf(2465), out = new Uint8Array(N * N * 4);
  const lat = (n) => Float32Array.from({ length: n * n }, () => r()), oct = [4, 8, 16, 32, 64], A = oct.map(n => [n, lat(n), lat(n)]), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0, w = 0.5; for (const [n, p, q] of A) { const fx = x / N * n, fy = y / N * n, i = Math.floor(fx), j = Math.floor(fy), u = s(fx - i), v = s(fy - j), i1 = (i + 1) % n, j1 = (j + 1) % n;
      const S = (L) => (L[j * n + i] * (1 - u) + L[j * n + i1] * u) * (1 - v) + (L[j1 * n + i] * (1 - u) + L[j1 * n + i1] * u) * v; a += S(p) * w; b += S(q) * w; w *= 0.5; }
    const k = (y * N + x) * 4; out[k] = a * 263; out[k + 1] = b * 263; out[k + 2] = 0; out[k + 3] = 255; }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return NOISE = t; }

// ---------------------------------------------------------------- the room
// K: what world.js lends: { keep, A, Y, P, boxes, fits, distTo, glow, collapse, pillowGeo, buildCase, bookInstances, makeChest, makeBooks, makeBed, makeBear, makeTablet, low }
export function duskBuild(K) {
  const { A, Y } = K, r = rngOf(6262), G = new THREE.Group(), o0 = A.at(0, 0); G.position.set(o0.x, Y, o0.z); G.rotation.y = -Math.atan2(A.az, A.ax); G.updateMatrixWorld(true);
  const U0 = -2 * BAY, N = Math.ceil((A.AL + 10 - U0) / BAY), U1 = U0 + N * BAY, LEN = U1 - U0, UM = (U0 + U1) / 2;
  const inv = { value: G.matrixWorld.clone().invert() }, uL = { value: new Float32Array(NS) }, uS = { value: new Float32Array(NS) }, uT = { value: 0 }, uN = { value: cloudNoise() };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const M = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; G.add(o); return o; };

  // the windows' light and the strings' warmth, on anything that stands in the room
  const LIT = `varying vec3 vRm; uniform float uL[${NS}]; uniform float uS[${NS}];
    float duskWin(vec3 p) {
      float d = p.z - ${(VL + 0.2).toFixed(2)}; if (d < 0.0) return 0.0;
      float h = p.y + d * ${FALL.toFixed(2)}, q = (p.x - ${SL.toFixed(2)} * d - ${U0.toFixed(2)}) / ${BAY.toFixed(2)}, x = (fract(q) - 0.5) * ${BAY.toFixed(2)}, s = 0.05 + d * 0.022;
      if (q < 0.0 || q > ${N}.0) return 0.0;
      float w = smoothstep(${WH.toFixed(2)} + s, ${WH.toFixed(2)} - s, abs(x)) * smoothstep(${WY0.toFixed(2)} - s, ${WY0.toFixed(2)} + s, h) * smoothstep(${WY1.toFixed(2)} + s, ${WY1.toFixed(2)} - s, h);
      float pane = abs(fract(x / 0.55 + 0.5) - 0.5) * 0.55, row = abs(fract((h - ${WY0.toFixed(2)}) / 1.25 + 0.5) - 0.5) * 1.25;       // the bars
      w *= mix(smoothstep(0.01, 0.04 + s * 0.8, pane), 1.0, clamp(d / 22.0, 0.0, 0.7)) * mix(smoothstep(0.01, 0.05 + s, row), 1.0, 0.2) * smoothstep(0.06, 0.1 + s, abs(x));
      return w * mix(1.0, 0.55, clamp(d / 18.0, 0.0, 1.0)); }
    float duskWarm(vec3 p) { float a = 0.0; for (int k = 0; k < ${NS}; k++) { float d = p.x - uS[k]; a += uL[k] * exp(-d * d * 0.055); } return min(a, 1.5) * (0.75 + 0.25 * smoothstep(12.0, 2.0, abs(p.z))); }`;
  const lit = (m, k = 1) => { m.onBeforeCompile = (sh) => { sh.uniforms.uInv = inv; sh.uniforms.uL = uL; sh.uniforms.uS = uS;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRm; uniform mat4 uInv;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 q_ = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          q_ = instanceMatrix * q_;
        #endif
        vRm = (uInv * modelMatrix * q_).xyz; }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LIT).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 Ld_ = normalize((viewMatrix * vec4(${(-A.nx).toFixed(4)} - ${SL.toFixed(2)} * ${A.ax.toFixed(4)}, ${FALL.toFixed(2)}, ${(-A.nz).toFixed(4)} - ${SL.toFixed(2)} * ${A.az.toFixed(4)}, 0.0)).xyz), Up_ = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float f_ = clamp(dot(normal, Ld_) / 0.40, 0.0, 1.7), up_ = 0.35 + 0.65 * clamp(dot(normal, Up_), 0.0, 1.0);
          totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.62, 0.78, 1.25) * duskWin(vRm) * f_ * ${(1.15 * k).toFixed(2)} + vec3(1.35, 0.70, 0.30) * duskWarm(vRm) * up_ * ${(0.72 * k).toFixed(2)}); }`); };
    m.customProgramCacheKey = () => 'dusk-' + k; return m; };

  // the boards
  { const g = new THREE.PlaneGeometry(LEN, VR - VL).rotateX(-Math.PI / 2).translate(UM, 0.02, (VL + VR) / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); u.setXY(i, (a + b) * 0.7071 / 5.2, (b - a) * 0.7071 / 5.2); }
    M(g, lit(std(0xffffff, { map: boardTex(), roughness: 0.42 })), false); }

  // the walls: piers and lintels round the windows; the right-hand wall plain
  const plaster = lit(std(0xb8a4cc, { map: plasterTex(), roughness: 0.95 })), steel = std(0x23243a, { roughness: 0.4, metalness: 0.45 }), wood = lit(std(0x4a3040, { roughness: 0.55 }));
  { const wl = [box(LEN, WY0, 0.5, UM, WY0 / 2, VL), box(LEN, HL - WY1, 0.5, UM, (HL + WY1) / 2, VL), box(LEN + 1, HR, 0.4, UM, HR / 2, VR + 0.2)], wd = [], st = [];
    for (let k = 0; k <= N; k++) wl.push(box(BAY - 2 * WH, WY1 - WY0, 0.5, U0 + k * BAY, (WY0 + WY1) / 2, VL));
    // the far end: two tall windows down to a low sill, the same light in them
    const VM = (VL + VR) / 2, ends = [VM - 5.6, VM, VM + 5.6]; wl.push(box(0.5, 0.9, VR - VL, U1, 0.45, VM), box(0.5, HL - 6.4, VR - VL, U1, (HL + 6.4) / 2, VM)); for (const v of [VL + 0.6, VM - 2.8, VM + 2.8, VR - 0.6]) wl.push(box(0.5, 5.6, v === VL + 0.6 || v === VR - 0.6 ? 1.2 + 0.4 : 0.9, U1, 3.65, v));
    const winAt = (put, w, y0, y1) => {      // a steel window: heavy outer frame, a post in the middle, thin bars, a stay
      put(w * 2 + 0.24, 0.16, 0.2, 0, y0 + 0.02); put(w * 2 + 0.24, 0.16, 0.2, 0, y1 - 0.02); put(0.15, y1 - y0, 0.2, -w, (y0 + y1) / 2); put(0.15, y1 - y0, 0.2, w, (y0 + y1) / 2); put(0.2, y1 - y0, 0.18, 0, (y0 + y1) / 2);
      const n = Math.round(w / 0.55); for (let i = 1; i < n; i++) for (const s of [-1, 1]) put(0.055, y1 - y0, 0.08, s * i * w / n, (y0 + y1) / 2); const m = Math.round((y1 - y0) / 1.25); for (let j = 1; j < m; j++) put(w * 2, j === m - 1 ? 0.13 : 0.06, 0.1, 0, y0 + j * (y1 - y0) / m); };
    for (let k = 0; k < N; k++) { const c = U0 + (k + 0.5) * BAY; winAt((w, h, d, x, y) => st.push(box(w, h, d, c + x, y, VL)), WH, WY0, WY1); }
    for (const v of ends) winAt((w, h, d, x, y) => st.push(box(d, h, w, U1, y, v + x)), 2.35, 0.9, 6.4);
    // the seat under the windows, all the way along; skirting, the rail over the right-hand wall, the walls' tops
    wd.push(box(LEN, 0.16, 1.5, UM, 1.12, VL + 0.95), box(LEN, 1.04, 1.2, UM, 0.52, VL + 0.8), box(LEN, 0.34, 0.12, UM, 0.17, VR - 0.04), box(LEN, 0.1, 0.16, UM, 3.9, VR - 0.06), box(LEN, 0.18, 0.7, UM, HL + 0.06, VL), box(LEN + 1, 0.18, 0.62, UM, HR + 0.06, VR + 0.2), box(0.7, 0.18, VR - VL, U1, HL + 0.06, VM));
    for (let k = 0; k <= N * 2; k++) wd.push(box(0.1, 0.94, 0.1, U0 + k * BAY / 2, 0.52, VL + 1.42));
    const seams = []; void seams;
    M(merge(wl, 5), plaster, false); M(merge(wd), wood, false); M(merge(st), steel, false); }

  // outside: cloud lit from behind, drifting (the film: pale blue and violet)
  { const m = std(0x000000, { roughness: 1 }); m.fog = false; m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.uniforms.uN = uN;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPq = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPq; uniform float uT; uniform sampler2D uN;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 q = vec2(vPq.x + vPq.z, vPq.y * 1.9); float a = texture2D(uN, q * 0.021 + vec2(uT * 0.004, 0.0)).r, b = texture2D(uN, q * 0.05 + vec2(uT * 0.007, 0.3) + a * 0.12).g, c = smoothstep(0.38, 0.72, a * 0.6 + b * 0.45), h = clamp(vPq.y / 7.0, 0.0, 1.0);
          totalEmissiveRadiance = mix(mix(vec3(0.34, 0.42, 0.86), vec3(0.16, 0.24, 0.62), h), vec3(0.74, 0.84, 1.05), c) * 0.95; }`); };
    m.customProgramCacheKey = () => 'dusk-out'; const mk = (g) => { const o = M(g, m, false); o.receiveShadow = false; };
    mk(new THREE.PlaneGeometry(LEN, 7).translate(UM, 3.6, VL - 0.24)); mk(new THREE.PlaneGeometry(VR - VL, 7).rotateY(-Math.PI / 2).translate(U1 + 0.24, 3.6, (VL + VR) / 2)); }

  // curtains: heavy cream cloth drawn back at every pier and tied
  { const W = 1.0, H = 6.3, nx = 44, ny = 18, g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) + 0.5, y = (p.getY(i) + 0.5) * H, tie = Math.exp(-Math.pow((y - 2.7) / 0.7, 2)), w = W * (1 - 0.62 * tie) * (y < 2.7 ? 0.9 : 1.0 + 0.25 * Math.sin((y - 2.7) / (H - 2.7) * 1.57)); p.setXYZ(i, (a - 0.12) * w, y, Math.sin(a * 25 + y * 0.25) * 0.09 * (1 - 0.5 * tie) + Math.sin(a * 11) * 0.05); } g.computeVertexNormals();
    const m = std(0xd9d2ea, { side: THREE.DoubleSide, roughness: 1, emissive: 0x6474c8, emissiveIntensity: 0.22 }), n = (N + 1) * 2 + 8, I = new THREE.InstancedMesh(g, m, n), T = new THREE.Matrix4(), R = new THREE.Matrix4(); let i = 0; const ties = [];
    for (let k = 0; k <= N; k++) for (const s of [-1, 1]) { T.makeTranslation(U0 + k * BAY + s * 0.18, 1.26, VL + 0.62); T.multiply(R.makeScale(s, 0.86, 1)); I.setMatrixAt(i++, T); ties.push(box(0.5, 0.1, 0.34, U0 + k * BAY + s * 0.34, 1.2 + 2.7 * 0.86, VL + 0.44)); }
    for (const v of [VL + 0.9, (VL + VR) / 2 - 2.8, (VL + VR) / 2 + 2.8, VR - 0.9]) for (const s of [-1, 1]) { T.makeTranslation(U1 - 0.42, 0.05, v + s * 0.2); T.multiply(R.makeRotationY(-Math.PI / 2)).multiply(R.makeScale(s, 1.02, 1)); I.setMatrixAt(i++, T); }
    I.count = i; I.castShadow = false; I.receiveShadow = true; I.frustumCulled = false; G.add(I); M(merge(ties), std(0xc79a5a, { roughness: 0.6 }), false); }

  // ---- her things. what is clear of the way, of the corner pieces and of each other
  const W3 = (u, v) => A.at(u, v), laid = [], free = (u, v, rad, gap = 1.0) => { const p = W3(u, v); if (K.distTo(p.x, p.z) < rad + gap || !K.fits(p.x - rad * 0.8, p.x + rad * 0.8, p.z - rad * 0.8, p.z + rad * 0.8)) return false; return !laid.some(([a, b, c]) => Math.hypot(a - u, b - v) < c + rad); };
  // pillows: four cloths, heaped
  const PC = [[1, '#efe6f2', '#a98fc0'], [3, '#eae0d2', '#b98a5a'], [0, '#c3b2dc', '#fff'], [2, '#8c96cc', '#ece8fa'], [4, '#e6dcea', '#8088bc']], pil = PC.map(() => []), QE = new THREE.Euler(), Q4 = new THREE.Quaternion(), V = new THREE.Vector3(), S3 = new THREE.Vector3();
  const pillow = (u, y, v, rx, ry, rz, s = 1, c = Math.floor(r() * PC.length)) => pil[c].push(new THREE.Matrix4().compose(V.set(u, y, v), Q4.setFromEuler(QE.set(rx, ry, rz)), S3.set(s, s, s)));
  const nest = (u, v, n, s = 1) => { const a0 = r() * 6.28; for (let k = 0; k < n; k++) { const top = k >= 3, a = a0 + k * 2.1 + r() * 0.5, d = top ? 0.35 : 0.95 * s; pillow(u + Math.cos(a) * d, (top ? 0.86 : 0.3) * s, v + Math.sin(a) * d, (r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35, s * (0.9 + r() * 0.25)); } };
  // on the window seat: pairs of cushions leaning on the glass, no two windows alike
  for (let k = 0; k < N; k++) { const c = U0 + (k + 0.5) * BAY; if (r() < 0.25) continue; const n = 1 + Math.floor(r() * 3), x0 = c + (r() - 0.5) * 2.2; for (let i = 0; i < n; i++) pillow(x0 + (i - n / 2) * 1.35, 1.95 + r() * 0.06, VL + 0.78 + r() * 0.2, 1.22 + r() * 0.12, 0, (r() - 0.5) * 0.4, 0.85 + r() * 0.15); }
  for (const v of [-6, 0.5, 5]) for (let i = 0; i < 2; i++) pillow(U1 - 1.2 - r() * 0.3, 0.55, v + i * 1.5, 0, Math.PI / 2 + (r() - 0.5), 1.1, 1);

  // the bed along the windows, brass rails, the patchwork over it; the bear and the tablet on it
  const quilt = quiltTex(), BU = 45.5, BS = 0.86; let bear = null, bed65 = null;
  { const bed = K.makeBed(), brass = lit(std(0xc79a4a, { roughness: 0.3, metalness: 0.6 }), 0.8), sheet = lit(std(0xe8e0ee)), Lb = 12.5, Wb = 8.6; const dead = [];
    bed.g.traverse(o => { if (!o.isMesh) return; const h = o.material.color.getHex(); if (h === 0x3b3434 || o.geometry.type === 'SphereGeometry') o.material = brass; else if (Math.abs(o.position.x - Lb * 0.19) < 0.01 && o.position.y > 2) dead.push(o); else if (o.position.y > 1.5) o.material = sheet; else o.material = wood; });
    for (const o of dead) bed.g.remove(o);
    // the quilt: over the mattress and down both sides, with folds in it
    const nx = 44, nz = 40, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, L = 8.6, half = Wb / 2 + 0.06; for (let i = 0; i < p.count; i++) { const a = p.getX(i) + 0.5, b = p.getY(i) * 2, s = Math.abs(b) * (half + 1.35), over = Math.max(0, s - half), x = -1.7 + a * L + 0.12 * Math.sin(b * 5); const f = Math.sin(a * 21 + b * 3) * 0.5 + Math.sin(a * 9 - b * 6) * 0.5;
      p.setXYZ(i, x, over > 0 ? 2.12 - over + 0.03 * f : 2.3 + 0.09 * f + 0.1 * Math.sin(b * 7 + a * 4) - Math.pow(s / half, 6) * 0.16, Math.sign(b) * (Math.min(s, half) + (over > 0 ? 0.08 + 0.09 * (1 + Math.sin(a * 34)) * Math.min(1, over * 1.4) : 0))); }
    g.computeVertexNormals(); { const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i); if (up < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); } }
    const qm = lit(std(0xffffff, { map: quilt, side: THREE.DoubleSide, roughness: 0.95 })), q = new THREE.Mesh(g, qm); q.castShadow = q.receiveShadow = true; bed.g.add(q);
    K.collapse(bed.g); bed.g.scale.setScalar(BS); bed.g.position.set(BU, 0, VL + 1.7 + Wb * BS / 2 + 0.2); G.add(bed.g); bed65 = bed.g;
    bear = K.makeBear(); bear.g.position.set(-2.7, 2.8, 0.9); bed.g.add(bear.g); const tab = K.makeTablet(); tab.position.set(0.1, 2.5, 2.3); tab.rotation.y = 0.5; bed.g.add(tab);
    laid.push([BU - 2.6, VL + 5.4, 4.6], [BU + 2.6, VL + 5.4, 4.6]);
    // quilts spread on the boards: one the way runs over, others half folded by the walls
    for (const [u, v, a, s] of [[8.5, -1.5, 0.35, 1.0], [27, -3.5, -0.25, 1.1], [60.5, 3.2, 0.5, 1.15]]) { const w = 7.2 * s, h = 5.4 * s, g = new THREE.PlaneGeometry(1, 1, 40, 30), p = g.attributes.position, c = Math.cos(a), sn = Math.sin(a), ph = r() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), e = Math.max(Math.abs(x), Math.abs(z)) * 2, wx = x * w + 0.1 * Math.sin(z * 7 + ph) , wz = -z * h + 0.09 * Math.sin(x * 8 + ph); p.setXYZ(i, u + wx * c - wz * sn, 0.135 + 0.032 * Math.sin(x * 13 + z * 5 + ph) + 0.032 * Math.sin(z * 17 - x * 6 + ph) - 0.05 * Math.pow(e, 8), v + wx * sn + wz * c); } g.computeVertexNormals(); M(g, qm, false); } }

  // along the right-hand wall: shelves, drawers, pegs with her bag and dress, pictures, a lamp table
  const books = [], things = new THREE.Group(); G.add(things); const at = (g, u, v, ry = Math.PI) => { g.position.set(u, 0, v); g.rotation.y = ry; things.add(g); };
  const picM = lit(std(0xffffff, { map: pictureTex(), roughness: 0.7, emissive: 0x222244, emissiveIntensity: 0.5 })), lampM = std(0xffe6c0, { emissive: 0xffb45a, emissiveIntensity: 1.5, side: THREE.DoubleSide });
  const picture = (u, y, k, s = 1) => { const w = 1.5 * s, g = new THREE.PlaneGeometry(w, w), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setX(i, (k + t.getX(i)) / 4); const o = M(g, picM, false); o.rotation.y = Math.PI; o.position.set(u, y, VR - 0.09); M(merge([box(w + 0.2, 0.1, 0.1, u, y + w / 2 + 0.05, VR - 0.07), box(w + 0.2, 0.1, 0.1, u, y - w / 2 - 0.05, VR - 0.07), box(0.1, w, 0.1, u - w / 2 - 0.05, y, VR - 0.07), box(0.1, w, 0.1, u + w / 2 + 0.05, y, VR - 0.07)]), wood, false); };
  const stack = (u, v, y, n) => { for (let k = 0; k < n; k++) { const b = K.makeBooks(r); b.g.position.set(u, y, v); b.g.rotation.y = r() * 6.28; things.add(b.g); y += b.h; } };
  { let u = U0 + 2.4, i = 0; const plan = ['case', 'pegs', 'chest', 'case', 'pics', 'table', 'case', 'chest', 'pegs', 'case', 'nest'];
    while (u < U1 - 3) { const k = plan[i++ % plan.length];
      if (k === 'case') { const g = new THREE.Group(); K.buildCase(g, r, 4.4, 4.45, 1.2, books); at(g, u + 2.2, VR - 0.7); laid.push([u + 2.2, VR - 0.8, 1.6]); u += 5.2; }
      if (k === 'chest') { const c = K.makeChest(r); at(c.g, u + 1.7, VR - 1.05); laid.push([u + 1.7, VR - 1, 1.6]); picture(u + 1.7, 4.1 - 0.35, i % 4, 0.8); stack(u + 4.2, VR - 1.0, 0, 2); u += 5.6; }
      if (k === 'pics') { picture(u + 1.2, 2.6, 0, 1.3); picture(u + 3.2, 3.1, 2); picture(u + 3.3, 1.35, 3, 0.85); u += 4.6; }
      if (k === 'nest') { nest(u + 1.6, VR - 2.0, 5); picture(u + 1.6, 2.9, 1, 1.2); u += 3.8; }
      if (k === 'table') { M(merge([[new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32), u + 1.2, 1.55, VR - 1.4], [new THREE.CylinderGeometry(0.09, 0.12, 1.5, 12), u + 1.2, 0.78, VR - 1.4], [new THREE.CylinderGeometry(0.16, 0.5, 0.18, 20), u + 1.2, 0.09, VR - 1.4], [new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), u + 1.2, 1.95, VR - 1.4], [new THREE.CylinderGeometry(0.2, 0.26, 0.08, 20), u + 1.2, 1.64, VR - 1.4]]), wood);
        M(new THREE.CylinderGeometry(0.34, 0.6, 0.62, 28, 1, true).translate(u + 1.2, 2.45, VR - 1.4), lampM, false); const h = K.glow(0xffb060, 6, 0.6); h.position.set(u + 1.2, 2.4, VR - 1.5); G.add(h); laid.push([u + 1.2, VR - 1.4, 1.2]); u += 3.2; }
      if (k === 'pegs') { const hk = [box(4, 0.24, 0.1, u + 2, 3.35, VR - 0.08)]; for (let j = 0; j < 5; j++) hk.push(box(0.07, 0.07, 0.34, u + 0.4 + j * 0.8, 3.32, VR - 0.25)); M(merge(hk), wood, false);
        // a shoulder bag on its strap, a dress, a scarf
        const tan = lit(std(0xa87a4e, { roughness: 0.6 })), bag = new THREE.Shape(); bag.moveTo(-0.5, 0); bag.quadraticCurveTo(-0.62, -0.75, -0.3, -0.8); bag.lineTo(0.3, -0.8); bag.quadraticCurveTo(0.62, -0.75, 0.5, 0); const eg = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 12 });
        const flap = new THREE.Shape(); flap.moveTo(-0.54, 0.06); flap.lineTo(0.54, 0.06); flap.quadraticCurveTo(0.5, -0.45, 0, -0.5); flap.quadraticCurveTo(-0.5, -0.45, -0.54, 0.06);
        const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.48, 0, 0], [-0.3, 0.8, 0], [0, 1.32, 0], [0.3, 0.8, 0], [0.48, 0, 0]].map(a => new THREE.Vector3(...a))), 20, 0.035, 6); M(merge([[eg(bag, 0.24), u + 0.42, 2.0, VR - 0.5], [eg(flap, 0.05), u + 0.42, 2.0, VR - 0.62], [strap, u + 0.42, 2.02, VR - 0.36]]), tan);
        const cl = (x, w0, w1, H, c, sl) => { const g = new THREE.PlaneGeometry(1, 1, 18, 14), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const a = p.getX(q) * 2, t = 0.5 - p.getY(q), w = w0 + (w1 - w0) * Math.pow(t, 0.8) + (sl ? 0.35 * Math.exp(-Math.pow((t - 0.12) / 0.09, 2)) : 0); p.setXYZ(q, x + a * w * 0.5, 3.25 - t * H - (Math.abs(a) * 0.12), VR - 0.24 - 0.09 * (1 + Math.sin(a * 8)) * (0.3 + t)); } g.computeVertexNormals(); M(g, lit(std(c, { side: THREE.DoubleSide, roughness: 1 })), true); };
        cl(u + 1.9, 0.45, 1.35, 2.3, 0xcbbce6, true); cl(u + 3.3, 0.3, 0.42, 1.7, 0x7a86c8, false); u += 4.8; } }
    // small heaps out on the boards, a few and full, nothing strewn singly
    for (let t = 0, n = 0; t < 400 && n < 9; t++) { let uu = 2 + r() * (A.AL + 2), v = VL + 4 + r() * (VR - VL - 7), k = n % 3; if (!free(uu, v, 1.6, 0.9)) continue; if (laid.some(([a, b]) => Math.hypot(a - uu, b - v) < 5)) continue; laid.push([uu, v, 1.7]); n++;
      { const o = W3(0, 0), p = W3(uu, v), q = K.solids.round(p.x, p.z, k === 1 ? 2.1 : k ? 2.3 : 1.95, { note: false }); uu = (q.x - o.x) * A.ax + (q.z - o.z) * A.az; v = (q.x - o.x) * A.nx + (q.z - o.z) * A.nz; }        // (clear of the way by the whole heap's width: solids.js)
      if (k === 0) nest(uu, v, 4 + Math.floor(r() * 2)); else if (k === 1) { stack(uu, v, 0, 2); stack(uu + 1.5, v + 0.5, 0, 1); pillow(uu - 1.3, 0.3, v + 0.7, 0.1, r() * 6, 0); } else { nest(uu, v, 3); stack(uu + 1.9, v - 0.6, 0, 1); } } }
  { const g = K.pillowGeo(1.55, 0.62, 1.55); PC.forEach(([k, a, b], i) => { if (!pil[i].length) return; const I = new THREE.InstancedMesh(g, lit(std(0xffffff, { map: pillowTex(k, a, b), roughness: 0.95 })), pil[i].length); pil[i].forEach((m, j) => I.setMatrixAt(j, m)); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; G.add(I); }); }
  for (const L of pil) for (const m of L) { const e = m.elements; if (e[13] < 0.9) { const p = V.set(e[12], e[13], e[14]).applyMatrix4(G.matrixWorld); K.solids.round(p.x, p.z, 0.66, { y: Y, name: 'pillow', fix: true, during: K.during }); } }
  G.updateMatrixWorld(true); const bi = K.bookInstances(books); K.collapse(things); K.solids.add(things, { name: 'dusk things', y: Y, fix: true, during: K.during }); K.solids.add(bed65, { name: 'dusk bed', y: Y, fix: true, during: K.during });

  // the strings of lamps from wall to wall
  const bulbs = [], wires = [], us = []; { const dA = 6.2; for (let k = 0; k < NS; k++) { const u = 1.5 + k * dA; uS.value[k] = u; if (u > U1 - 1) { uS.value[k] = 1e4; continue; } us.push(u); const a = new THREE.Vector3(u - 2.6 + r() * 1.2, HL + 0.1, VL + 0.1), b = new THREE.Vector3(u + 1.6 + r() * 1.6, HR + 0.1, VR), sag = 1.5 + r() * 0.5, pt = (t) => a.clone().lerp(b, t).add(new THREE.Vector3(0, -4 * sag * t * (1 - t), 0)); const pts = []; for (let i = 0; i <= 30; i++) pts.push(pt(i / 30));
      wires.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.022, 4)]); for (let i = 1; i < 15; i++) { const q = pt(i / 15); bulbs.push([q.x, q.y - 0.17, q.z, k]); } } }
  M(merge(wires), std(0x1c1826), false);
  const bI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.35, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length); { const T = new THREE.Matrix4(), c = new THREE.Color(0x5a4038); bulbs.forEach(([x, y, z], i) => { bI.setMatrixAt(i, T.makeTranslation(x, y, z)); bI.setColorAt(i, c); }); bI.frustumCulled = false; bI.castShadow = false; G.add(bI); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.flatMap(b => b.slice(0, 3)), 3)); hg.setAttribute('aK', new THREE.Float32BufferAttribute(bulbs.map(b => b[3]), 1));
  const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true, uniforms: { uL, uH: { value: 800 } }, vertexShader: `#include <clipping_planes_pars_vertex>
    attribute float aK; uniform float uL[${NS}]; uniform float uH; varying float vK; void main() { vK = uL[int(aK + 0.5)]; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; gl_PointSize = clamp(projectionMatrix[1][1] * uH * 0.5 * 1.5 / max(0.5, -mvPosition.z), 1.0, 220.0);
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    varying float vK; void main() {
    #include <clipping_planes_fragment>
    float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * a * a * 0.42 * vK, 1.0); }` });
  const halo = new THREE.Points(hg, hm); halo.frustumCulled = false; halo.renderOrder = 5; halo.onBeforeRender = (rn) => { hm.uniforms.uH.value = rn.domElement.height; }; G.add(halo);

  // the light in the air: a thin sheet from each window's head to the boards
  { const pos = [], uv = []; for (let k = 0; k < N; k++) for (const f of [-0.75, -0.25, 0.25, 0.75]) { const u = U0 + (k + 0.5) * BAY + f * WH, d1 = WY1 / FALL, d0 = WY0 / FALL, a = [u, WY1, VL + 0.3], b = [u, WY0, VL + 0.3], e = [u + SL * d0, 0.05, VL + d0], h = [u + SL * d1, 0.05, VL + d1]; pos.push(...a, ...b, ...e, ...a, ...e, ...h); uv.push(0, 0, 0, 1, 0.45, 1, 0, 0, 0.45, 1, 1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, clipping: true, vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec2 vU; void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <clipping_planes_pars_fragment>
      varying vec2 vU; void main() {
      #include <clipping_planes_fragment>
      gl_FragColor = vec4(vec3(0.42, 0.55, 1.0) * 0.05 * (1.0 - vU.x) * smoothstep(0.0, 0.15, vU.y + 0.05), 1.0); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; G.add(o); }

  K.keep(G); K.keep(bi);
  const col = [new THREE.Color(0x5a4038), new THREE.Color(0xffc070).multiplyScalar(1.7)];
  ST = { G, A, bear, uL, uT, us, bulbs, bI, col, t0: us.map((u, k) => k < 1 ? -1e9 : 1e9), from: A.b0 };
  return ST;
}
export function duskUpdate(beat, t) {
  const S = ST; if (!S || !S.G.visible) return; S.uT.value = t; let ch = false; const c = new THREE.Color();
  S.us.forEach((u, k) => { const d = (beat - S.t0[k]) / 0.35, o = d <= 0 ? 0 : (1 + 0.5 * Math.exp(-3 * d)) * Math.min(1, d * 3) * (0.97 + 0.03 * Math.sin(t * 1.7 + k * 2)); if (Math.abs(o - S.uL.value[k]) > 0.004) { S.uL.value[k] = o; ch = true; S.bulbs.forEach((b, i) => { if (b[3] === k) S.bI.setColorAt(i, c.copy(S.col[0]).lerp(S.col[1], Math.min(1.5, o))); }); } });
  if (ch) S.bI.instanceColor.needsUpdate = true;
}
// the tap: the next string ahead comes on (two after a rest, so the light keeps ahead of the line)
export function duskTap(beat, x, z) {
  const S = ST; if (!S) return; const u = S.A.uOf(x, z); let n = 0;
  S.us.forEach((w, k) => { if (S.t0[k] < 1e8) return; if (w < u + 1) { S.t0[k] = beat; return; } if (n < 1 || w < u + 9) { S.t0[k] = beat + n * 0.15; n++; } });
}

// ---------------------------------------------------------------- the glass floor in the sky (bar 65.1)
export function skyBuild(K) {
  const { A, Y } = K, G = new THREE.Group(), o0 = A.at(A.AL / 2, 0); G.position.set(o0.x, Y, o0.z); G.rotation.y = -Math.atan2(A.az, A.ax);
  const uT = { value: 0 }, uP = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uN = { value: cloudNoise() }, m = new THREE.MeshStandardMaterial({ color: 0x9cc4d4, roughness: 0.2 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.uniforms.uN = uN; sh.uniforms.uP = uP;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec2 vLq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLq = position.xz; vWq = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWq; varying vec2 vLq; uniform float uT; uniform sampler2D uN; uniform vec4 uP[6];`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 rd = normalize(vWq - cameraPosition); float down = max(0.16, -rd.y); vec2 st = rd.xz / down;
        vec2 p1 = vWq.xz + st * 20.0, p2 = vWq.xz + st * 46.0;                                                        // two decks of cloud, far under the glass
        float a = texture2D(uN, p1 * 0.0105 + vec2(uT * 0.0022, 0.0)).r, b = texture2D(uN, p1 * 0.031 + a * 0.10 + vec2(uT * 0.003, 0.4)).g, c1 = smoothstep(0.50, 0.70, a * 0.62 + b * 0.40);
        float d = texture2D(uN, p2 * 0.0062 + vec2(uT * 0.001, 0.7)).g, e = texture2D(uN, p2 * 0.019 + d * 0.1).r, c2 = smoothstep(0.42, 0.72, d * 0.62 + e * 0.40);
        float up1 = texture2D(uN, (p1 + vec2(1.6, 2.2)) * 0.0105 + vec2(uT * 0.0022, 0.0)).r, sh1 = clamp((a - up1) * 5.0 + 0.5, 0.0, 1.0);   // lit from one side
        vec3 deep = mix(vec3(0.035, 0.30, 0.62), vec3(0.16, 0.58, 0.80), clamp(length(st) * 0.40, 0.0, 1.0));
        vec3 col = mix(deep, vec3(0.30, 0.66, 0.84), c2 * 0.8); col = mix(col, mix(vec3(0.42, 0.62, 0.86), vec3(1.12, 1.10, 1.06), sh1), c1);
        // the panes, their steel, the bevelled edge that catches the light, the sheen across them
        vec2 q = vLq / 5.4, f = (fract(q) - 0.5) * 5.4; vec2 id = floor(q); float ed = 2.7 - max(abs(f.x), abs(f.y)), aa = fwidth(ed) + 0.004;
        float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), g_ = f.x + f.y * 0.8 + (h - 0.5) * 4.0, wide = smoothstep(0.55, 0.45, abs(g_)) + 0.7 * smoothstep(0.16, 0.08, abs(g_ - 1.0));
        float fr = pow(clamp(1.0 - down, 0.0, 1.0), 3.0);
        col = mix(col, vec3(0.80, 0.95, 0.99), 0.03 + 0.42 * fr + 0.03 * h); col += vec3(0.75, 0.95, 1.0) * wide * 0.10;
        col += vec3(0.7, 0.95, 1.0) * smoothstep(0.16 + aa, 0.12, ed) * 0.35;
        float ring = 0.0; for (int i = 0; i < 6; i++) { float t_ = uP[i].z; if (t_ < 0.0 || t_ > 4.0) continue; float r_ = distance(vWq.xz, uP[i].xy); ring += smoothstep(0.5, 0.0, abs(r_ - t_ * 9.0)) * exp(-t_ * 1.6); }
        col += vec3(1.0, 0.86, 0.92) * ring * 0.5;
        float bar = smoothstep(0.075 + aa, 0.075 - aa, ed); col = mix(col, vec3(0.13, 0.22, 0.28), bar);
        totalEmissiveRadiance = col * 0.86; diffuseColor.rgb = mix(vec3(0.10, 0.12, 0.13), vec3(0.12, 0.18, 0.22), bar); }`); };
  m.customProgramCacheKey = () => 'sky-glass';
  const f = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), m); f.receiveShadow = true; G.add(f);
  K.keep(G); SK = { G, uT, uP, n: 0, hits: [] }; return SK;
}
export function skyUpdate(beat, t) { const S = SK; if (!S || !S.G.visible) return; S.uT.value = t; S.hits.forEach((h, i) => { S.uP.value[i].set(h.x, h.z, (beat - h.b) * 0.6, 0); }); }
export function skyTap(beat, x, z) { const S = SK; if (!S) return; S.hits[S.n++ % 6] = { x, z, b: beat }; }
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [ST, SK]);
