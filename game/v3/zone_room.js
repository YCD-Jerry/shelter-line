// The walls of her room in the morning (bars 1 to 5), and the light that comes in through them. (Jerry 2026-12-22: the
// opening should reach the tatami room's modelling and light.) What makes that room work is one house with one light: so
// here too the room is one straight hall. Its left side is all tall arched windows, the sun low behind them; its right
// side stands in the sun that comes in over the top (the house is cut open): shelves, a fireplace, a door, pictures.
// The light is not painted on the floor: look.js follows the ray from every point back to the window wall and asks if
// there is glass there (rmLit), so the bars, the arch and the leaves outside fall over books, bear, rugs and boards alike.
// world.js calls: roomPlan(posAt, end) before anything, roomFloor(material), roomTex(), and the bay builders in walls().
import * as THREE from 'three';
import * as MO from './zone_morning.js';
import { ROOMC, LOOK } from './look.js';

const { Kit, box, lathe, tube, sheet, PAINT, WOOD, CLOTH, METAL, GLAZE } = MO, { PIT, HW, SPR, RISE, SILL, ROOF } = ROOMC;
export const WALL = 14;                                           // each wall stands this far from the room's middle line
const ONCE = new Map(), once = (k, f) => { if (!ONCE.has(k)) ONCE.set(k, f()); return ONCE.get(k); };
const WHITE = 0xf8efe2, CREAM = 0xeaddc9, BRASS = 0xd9ac58, OAK = 0xa87450;

// the room's own frame: u along it, c across it (+ to the right), laid along the route from beat 0 to `end`
export function roomPlan(posAt, end) {
  let n = 0, x = 0, z = 0; const p = []; for (let b = -3; b <= end; b += 0.25) { const q = posAt(b); p.push(q); x += q.x; z += q.z; n++; } x /= n; z /= n;
  let xx = 0, xz = 0, zz = 0; for (const q of p) { xx += (q.x - x) ** 2; xz += (q.x - x) * (q.z - z); zz += (q.z - z) ** 2; }
  const th = 0.5 * Math.atan2(2 * xz, xx - zz), ax = Math.cos(th), az = Math.sin(th), us = p.map(q => (q.x - x) * ax + (q.z - z) * az);
  const U0 = Math.min(...us) - 9, N = Math.round((Math.max(...us) + 3 - U0) / PIT), U1 = U0 + N * PIT;
  LOOK.uLkRmA.value.set(x, z, ax, az); LOOK.uLkRmB.value.set(U0, -WALL, 0, U1);
  return { N, U0, U1, ax, az, at: (u, c) => ({ x: x + ax * u - az * c, z: z + az * u + ax * c }), ryL: Math.atan2(-az, ax), ryR: Math.atan2(az, -ax) };
}
export const isWindow = (k) => ((k % 3) + 3) % 3 < 2;

// oak laid in points (point de Hongrie): boards at 45 degrees in columns of 1.2 m; one tile is 4.8 m
let FLOORT = null;
export function roomTex() {
  if (FLOORT) return FLOORT; const W = 1024, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), r = MO.rngOf(77), CW = W / 4, PH = W / 12;
  g.fillStyle = '#a5764f'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x0 = i * CW, tone = Array.from({ length: 12 }, () => [r(), r(), r()]);
    g.save(); g.beginPath(); g.rect(x0, 0, CW, W); g.clip();
    for (let j = -4; j < 13; j++) { const [a, b, d] = tone[((j % 12) + 12) % 12], y = j * PH, v = 0.86 + a * 0.24, w = (b - 0.5) * 16, yl = s > 0 ? y : y + CW, yr = s > 0 ? y + CW : y;
      g.save(); g.beginPath(); g.moveTo(x0, yl); g.lineTo(x0 + CW, yr); g.lineTo(x0 + CW, yr + PH); g.lineTo(x0, yl + PH); g.closePath(); g.fillStyle = `rgb(${204 * v + w | 0},${160 * v | 0},${120 * v - w * 0.7 | 0})`; g.fill(); g.clip();
      const q = MO.rngOf(1000 + i * 40 + ((j % 12) + 12) % 12); for (let k = 0; k < 15; k++) { const t = q() * PH, bow = (q() - 0.5) * 9; g.strokeStyle = `rgba(${q() < 0.7 ? '92,52,26' : '236,190,140'},${0.07 + q() * 0.17})`; g.lineWidth = 0.8 + q() * 1.7; g.beginPath(); g.moveTo(x0, yl + t); g.quadraticCurveTo(x0 + CW / 2, (yl + yr) / 2 + t + bow, x0 + CW, yr + t); g.stroke(); }
      if (d < 0.3) { const kx = x0 + CW * (0.25 + 0.5 * a), ky = yl + (yr - yl) * (kx - x0) / CW + PH * 0.5; for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(74,38,18,${0.16 + k * 0.1})`; g.beginPath(); g.ellipse(kx, ky, 11 - k * 3, 5.5 - k * 1.5, s * 0.78, 0, 7); g.fill(); } }
      g.strokeStyle = 'rgba(58,28,14,.62)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, yl); g.lineTo(x0 + CW, yr); g.stroke(); g.strokeStyle = 'rgba(255,226,182,.28)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, yl + 3); g.lineTo(x0 + CW, yr + 3); g.stroke(); g.restore(); }
    g.restore(); g.fillStyle = 'rgba(58,28,14,.6)'; g.fillRect(x0 - 1, 0, 2.4, W); }
  FLOORT = new THREE.CanvasTexture(c); FLOORT.colorSpace = THREE.SRGBColorSpace; FLOORT.wrapS = FLOORT.wrapT = THREE.RepeatWrapping; FLOORT.anisotropy = 8; return FLOORT;
}
// waxed: the windows lie in it, long and soft, where you look along it toward them
export function roomFloor(m) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uLkRmB.z > 0.001) { vec3 rV = normalize(vLkW - cameraPosition); vec2 rd = vLkW.xz - uLkRmA.xy, rr = vec2(dot(rV.xz, uLkRmA.zw), dot(rV.xz, vec2(-uLkRmA.w, uLkRmA.z)));
        if (rr.y < -0.03) { float rt = (uLkRmB.y - dot(rd, vec2(-uLkRmA.w, uLkRmA.z))) / rr.y, up = max(-rV.y, 0.0);
          float rw = rmWin(dot(rd, uLkRmA.zw) + rr.x * rt, up * rt, 0.10 + 0.022 * rt);
          totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * (0.35 + 1.1 * diffuseColor.rgb) * rw * uLkRmB.z * (0.05 + 0.75 * pow(1.0 - min(up, 1.0), 3.0)); } }`); };
  m.customProgramCacheKey = () => 'roomfloor'; return m;
}

// ---------------------------------------------------------------- the walls, bay by bay (each bay PIT wide, its face at z = 0, into the room = +z)
const arch = (hw, y0, spr, rise, S = new THREE.Shape(), n = 28) => { S.moveTo(-hw, y0); S.lineTo(hw, y0); S.lineTo(hw, spr); for (let i = 1; i < n; i++) { const a = i / n * Math.PI; S.lineTo(Math.cos(a) * hw, spr + Math.sin(a) * rise); } S.lineTo(-hw, spr); S.closePath(); return S; };
const ring = (hw, y0, spr, rise, t, d) => once(`ring${[hw, y0, spr, rise, t, d]}`, () => { const s = new THREE.Shape(), n = 28; s.moveTo(hw, y0); s.lineTo(hw + t, y0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; s.lineTo(Math.cos(a) * (hw + t), spr + Math.sin(a) * (rise + t)); } s.lineTo(-hw - t, y0); s.lineTo(-hw, y0); for (let i = n; i >= 0; i--) { const a = i / n * Math.PI; s.lineTo(Math.cos(a) * hw, spr + Math.sin(a) * rise); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 1, curveSegments: 4 }); });
// what every bay has: skirting, picture rail, a cornice with dentils, half a fluted pilaster at each end
const frame = (k, dado) => {
  const W = PIT, H = ROOF;
  if (dado) { k.add(box(W, 2.5, 0.12, 0.01), WHITE, PAINT, 0, 1.25, 0.02); for (const s of [-1, 1]) { k.add(box(W / 2 - 0.85, 1.5, 0.1, 0.03), CREAM, PAINT, s * (W / 4 - 0.12), 1.5, 0.06); k.add(box(W / 2 - 1.05, 1.3, 0.1, 0.045), WHITE, PAINT, s * (W / 4 - 0.12), 1.5, 0.085); } k.add(box(W, 0.13, 0.26, 0.05), WHITE, PAINT, 0, 2.55, 0.1); k.add(box(W, 0.07, 0.18, 0.03), CREAM, PAINT, 0, 2.45, 0.08); k.add(box(W, 0.55, 0.2, 0.05), WHITE, PAINT, 0, 0.275, 0.08); }
  k.add(box(W, 0.12, 0.16, 0.04), WHITE, PAINT, 0, H - 1.35, 0.05); k.add(box(W, 0.34, 0.3, 0.06), WHITE, PAINT, 0, H - 0.75, 0.1); k.add(box(W, 0.2, 0.62, 0.07), WHITE, PAINT, 0, H - 0.3, 0.24); k.add(box(W, 0.18, 0.86, 0.06), CREAM, PAINT, 0, H - 0.1, 0.34);
  const dn = once('dent', () => new THREE.BoxGeometry(0.17, 0.2, 0.2)); for (let i = 0; i < 20; i++) k.add(dn, WHITE, PAINT, (i + 0.5) / 20 * W - W / 2, H - 0.48, 0.32, { v: 0.05 });
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.17); k.add(box(0.34, H - 2.1, 0.3, 0.02), WHITE, PAINT, x, (H - 2.1) / 2 + 0.7, 0.12, { g: 1 }); k.add(once('flute', () => new THREE.BoxGeometry(0.05, H - 3, 0.02)), 0xd3c2ae, PAINT, x, (H - 3) / 2 + 1.15, 0.275);
    k.add(box(0.4, 0.75, 0.42, 0.04), WHITE, PAINT, x, 0.38, 0.14); k.add(box(0.4, 0.1, 0.4, 0.03), WHITE, PAINT, x, H - 1.42, 0.14); k.add(box(0.4, 0.42, 0.44, 0.06), WHITE, PAINT, x, H - 1.14, 0.16); }
};
// a tall arched window: a moulded surround with a keystone, two leaves of panes, a fan over them; every other one has a seat built in under it
export const windowBay = (seat) => once('wbay' + seat, () => { const k = new Kit(201), g = (w, h, d) => box(w, h, d, 0.02); frame(k, false);
  k.add(ring(HW, 0.2, SPR, RISE, 0.3, 0.22), WHITE, PAINT, 0, 0, 0.02); k.add(ring(HW + 0.3, 0.2, SPR, RISE, 0.09, 0.32), CREAM, PAINT, 0, 0, 0.02); k.add(box(0.42, 0.75, 0.5, 0.06), WHITE, PAINT, 0, SPR + RISE + 0.2, 0.16);
  for (const s of [-1, 1]) k.add(box(0.5, 0.95, 0.42, 0.05), WHITE, PAINT, s * (HW + 0.2), 0.48, 0.16);
  k.add(g(HW * 2, 0.16, 0.24), WHITE, PAINT, 0, SPR, -0.06); k.add(g(0.16, SPR - 0.2, 0.2), WHITE, PAINT, 0, SPR / 2 + 0.1, -0.06, { g: 1 }); k.add(g(HW * 2, 0.5, 0.2), WHITE, PAINT, 0, 0.45, -0.06);
  for (const s of [-1, 1]) { k.add(g(0.08, SPR - 0.4, 0.13), WHITE, PAINT, s * HW / 2, SPR / 2 + 0.2, -0.06, { g: 1 }); k.add(g(0.12, SPR, 0.18), WHITE, PAINT, s * (HW - 0.06), SPR / 2, -0.06, { g: 1 }); }
  for (let y = SILL + 1.45; y < SPR - 0.5; y += 1.45) k.add(g(HW * 2, 0.08, 0.13), WHITE, PAINT, 0, y, -0.06);
  for (const a of [0.55, 1.05, 1.5708, 2.09, 2.59]) { const L = Math.hypot(Math.cos(a) * HW, Math.sin(a) * RISE); k.add(g(L, 0.07, 0.1), WHITE, PAINT, Math.cos(a) * HW / 2, SPR + Math.sin(a) * RISE / 2, -0.06, { rz: Math.atan2(Math.sin(a) * RISE, Math.cos(a) * HW) }); }
  k.add(once('fanhub', () => new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)), WHITE, PAINT, 0, SPR + 0.06, -0.05);
  k.add(box(0.07, 0.42, 0.05, 0.01), BRASS, METAL, 0.12, 3.2, 0.07); k.add(lathe([[0, 0], [0.05, 0], [0.04, 0.05], [0.07, 0.1], [0, 0.13]], 10), BRASS, METAL, 0.12, 3.25, 0.09, { rx: Math.PI / 2 });
  // the curtain's rod, on brackets, a turned end to it
  const y = SPR + 0.1; for (const s of [-1, 1]) { k.add(lathe([[0, 0], [0.09, 0.02], [0.06, 0.08], [0.15, 0.2], [0.12, 0.32], [0, 0.38]], 12), BRASS, METAL, s * (HW + 0.62), y, 0.74, { rz: -s * Math.PI / 2 }); k.add(box(1.0, 0.09, 0.09, 0.03), BRASS, METAL, s * (HW + 0.16), y, 0.74); k.add(box(0.07, 0.07, 0.6, 0.02), BRASS, METAL, s * (HW + 0.45), y, 0.46); }
  if (seat) { const w = HW * 2 + 0.9; k.add(box(w, 1.2, 1.15, 0.04), WHITE, PAINT, 0, 0.66, 0.72); k.add(box(w + 0.16, 0.12, 1.32, 0.04), OAK, WOOD, 0, 1.32, 0.76); k.add(box(w + 0.08, 0.2, 1.24, 0.03), CREAM, PAINT, 0, 0.1, 0.74); for (const s of [-1, 0, 1]) { k.add(box(w / 3 - 0.24, 0.82, 0.05, 0.02), CREAM, PAINT, s * w / 3, 0.72, 1.3); k.add(box(w / 3 - 0.4, 0.66, 0.07, 0.035), WHITE, PAINT, s * w / 3, 0.72, 1.31); }
    k.add(sheet('seatpad', 40, 10, (u, v) => { const x = (u - 0.5) * (w - 0.1), e = Math.min(1, Math.min(u, 1 - u) * 26, Math.min(v, 1 - v) * 7); return [x, 1.38 + 0.26 * Math.sqrt(Math.max(0, e)) * (0.9 + 0.1 * Math.cos(x * 5.2)), 0.18 + v * 1.18]; }), 0xc98a93, CLOTH, 0, 0, 0, { g: 0 });
    const pil = sheet('wpil', 16, 16, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, q = Math.pow(Math.max(0, (1 - x ** 4) * (1 - z ** 4)), 0.42); return [x * 0.5 * (1 - 0.1 * (1 - z * z) * 0.8), z * 0.5 * (1 - 0.1 * (1 - x * x)), q * 0.2]; });
    for (const [x, c, a] of [[-1.75, 0xf3e4cf, 0.35], [-1.2, 0x8fa9b4, 0.1], [1.6, 0xe2b06a, -0.3]]) for (const s of [1, -1]) k.add(pil, c, CLOTH, x, 2.12, 0.55, { rx: -0.32, ry: a + (s < 0 ? Math.PI : 0), rz: a * 0.4 });
    MO.folded(k, 0.95, 0.3, 0.8, 0xf6ece0, 0.45, 1.62, 0.8, { ry: 0.2 }); MO.kitBook(k, 0.62, 0.12, 0.46, 0x5f7688, -0.35, 1.63, 0.95, { ry: 0.5 }); }
  return k.geo(0.18, 1.0); });
// the papered wall round the arch, and the glass in it
const papered = (s) => { const g = new THREE.ShapeGeometry(s, 4), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 2.4, p.getY(i) / 2.4); return g; };
export const archPaper = () => once('apaper', () => { const s = new THREE.Shape([[-PIT / 2, 0], [PIT / 2, 0], [PIT / 2, ROOF], [-PIT / 2, ROOF]].map(p => new THREE.Vector2(...p))); s.holes.push(arch(HW + 0.1, 0.01, SPR, RISE + 0.1, new THREE.Path())); return papered(s); });
export const flatPaper = () => once('fpaper', () => papered(new THREE.Shape([[-PIT / 2, 2.4], [PIT / 2, 2.4], [PIT / 2, ROOF], [-PIT / 2, ROOF]].map(p => new THREE.Vector2(...p)))));
export const archGlass = () => once('aglass', () => { const g = new THREE.ShapeGeometry(arch(HW, 0.3, SPR, RISE), 4), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / (HW * 2) + 0.5, p.getY(i) / (SPR + RISE)); return g; });
export const plainBay = () => once('pbay', () => { const k = new Kit(202); frame(k, true); return k.geo(0.14, 1.5); });

// a picture in its frame: a mount, and a small landscape of a few flat shapes
const picture = (k, x, y, w, h, i) => k.at(x, y, 0.1, {}, () => { const F = [OAK, 0xcfa050, 0x5d4034, WHITE][i % 4], S = [0xa9c8d6, 0xf3d3b4, 0xc9d6c2, 0xe9c0c2][i % 4], G = [0x7f9a68, 0x8a7fa0, 0x5f8a86, 0xb8895a][(i * 3) % 4];
  k.add(box(w, h, 0.1, 0.035), F, i % 4 === 1 ? METAL : i % 4 === 3 ? PAINT : WOOD); k.add(box(w - 0.18, h - 0.18, 0.12, 0.01), 0xfbf5ea, PAINT); const a = w - 0.42, b = h - 0.42; k.add(box(a, b, 0.13, 0.004), S, PAINT, 0, 0, 0, { tint: (X, Y) => 0.9 + Y / b * 0.3 });
  k.add(sheet(`hill${w.toFixed(2)},${h.toFixed(2)},${i % 3}`, 14, 1, (u, v) => [(u - 0.5) * a, -b / 2 + v * b * (0.3 + 0.12 * Math.sin(u * 4 + i)), 0.068]), G, PAINT); k.add(sheet(`hil2${w.toFixed(2)},${h.toFixed(2)},${i % 3}`, 14, 1, (u, v) => [(u - 0.5) * a, -b / 2 + v * b * (0.17 + 0.08 * Math.sin(u * 5 + 2 + i)), 0.071]), G, PAINT, 0, 0, 0, { tint: () => 0.72 });
  k.add(once('sun', () => new THREE.CircleGeometry(1, 18)), 0xfff3cf, PAINT, a * 0.2, b * 0.2, 0.069, { s: Math.min(a, b) * 0.12 }); });
// a long sideboard, pictures hung over it in a loose group; on it a lamp's foot, books, a bowl of pears, a jug of branches
export const galleryBay = () => once('gbay', () => { const k = new Kit(203), W = 4.9, H = 2.5, D = 1.35, w = 0x9a6442, d = 0x774a31; k.add(box(W, 0.14, D + 0.14, 0.045), w, WOOD, 0, H, 0.85); k.add(box(W - 0.2, H - 0.85, D, 0.03), w, WOOD, 0, H / 2 + 0.28, 0.85); k.add(box(W - 0.1, 0.1, D + 0.06, 0.03), d, WOOD, 0, 0.72, 0.85);
  for (const x of [-1, 1]) for (const z of [0.3, 1.4]) k.add(lathe([[0, 0], [0.06, 0], [0.09, 0.12], [0.13, 0.62], [0, 0.7]], 12), d, WOOD, x * (W / 2 - 0.3), 0, z);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (W - 0.4) / 4; k.add(box((W - 0.5) / 4 - 0.06, 1.42, 0.06, 0.02), 0xb67c54, WOOD, x, 1.55, 0.85 + D / 2, { g: 1 }); k.add(box((W - 0.5) / 4 - 0.34, 1.12, 0.07, 0.04), 0xc48b61, WOOD, x, 1.55, 0.87 + D / 2, { g: 1 }); k.add(lathe([[0, 0], [0.04, 0], [0.03, 0.05], [0.06, 0.1], [0, 0.13]], 10), BRASS, METAL, x + (i % 2 ? -0.4 : 0.4), 1.6, 0.9 + D / 2, { rx: Math.PI / 2 }); }
  [[-1.75, 6.75, 1.3, 1.7], [-0.45, 7.2, 1.0, 0.95], [-0.4, 5.75, 1.15, 1.45], [1.15, 6.6, 1.7, 1.25], [0.95, 5.05, 0.95, 1.1], [2.1, 5.1, 0.85, 1.05], [-1.75, 4.95, 1.05, 1.0]].forEach(([x, y, a, b], i) => picture(k, x, y, a, b, i));
  const y = H + 0.07; k.add(lathe([[0, 0], [0.22, 0], [0.4, 0.2], [0.44, 0.5], [0.3, 0.82], [0.17, 0.95], [0.22, 1.12], [0.17, 1.1], [0.12, 0.95]], 24), 0xf3ece0, GLAZE, -1.8, y, 0.85); for (let i = 0; i < 7; i++) { const a = i * 2.4, R = 0.35 + 0.25 * k.r(), h = 1.6 + 0.6 * k.r(), p = [[0, 0.9, 0], [Math.cos(a) * R * 0.4, h * 0.75, Math.sin(a) * R * 0.3], [Math.cos(a) * R, h, Math.sin(a) * R * 0.5]]; k.add(tube(p, 0.018, 8, 4), 0x7a5a44, WOOD, -1.8, y, 0.85); for (let j = 0; j < 9; j++) { const t = 0.45 + j * 0.06, q = t < 0.7 ? 1 : 1; void q; k.add(once('bud', () => new THREE.IcosahedronGeometry(1, 0)), j % 3 ? 0xf4c3c8 : 0xfbe6e4, PAINT, -1.8 + Math.cos(a) * R * t + (k.r() - 0.5) * 0.16, y + 0.9 + (h - 0.9) * t + (k.r() - 0.5) * 0.16, 0.85 + Math.sin(a) * R * 0.5 * t + (k.r() - 0.5) * 0.12, { s: 0.055 + 0.04 * k.r() }); } }
  for (const [i, c] of [0x8c4a52, 0xe3cfb0, 0x5f7688].entries()) MO.kitBook(k, 0.95 - i * 0.08, 0.15, 0.7, c, -0.4, y + i * 0.15, 0.85, { ry: (i - 1) * 0.16 });
  k.add(lathe([[0, 0], [0.2, 0], [0.2, 0.05], [0.5, 0.26], [0.53, 0.3], [0.47, 0.28], [0, 0.1]], 26), 0x8fb0b4, GLAZE, 0.75, y, 0.9); const pear = lathe([[0, 0], [0.12, 0.02], [0.17, 0.12], [0.13, 0.24], [0.07, 0.34], [0, 0.37]], 14); for (const [a, b, c, q] of [[0.62, 0.17, 0.85, 0.2], [0.9, 0.17, 0.98, -0.4], [0.85, 0.17, 0.74, 0.5], [0.76, 0.33, 0.88, 1.2]]) k.add(pear, 0xcdbb5a, PAINT, a, y + b, c, { rz: q, tint: (X, Y) => 0.85 + Y });
  k.add(lathe([[0, 0], [0.2, 0], [0.18, 0.05], [0.04, 0.09], [0.035, 0.5], [0.1, 0.55], [0.1, 0.6], [0, 0.6]], 16), BRASS, METAL, 1.85, y, 0.85); k.add(lathe([[0, 0], [0.06, 0], [0.055, 0.55], [0, 0.56]], 10), 0xfbf3e2, PAINT, 1.85, y + 0.6, 0.85);
  return k.geo(0.3, 1.2); });
// the fireplace: a pale stone surround with carved brackets, brick inside, logs laid; a clock and candles on the shelf, a gilt mirror over it
export const hearthBay = () => once('hbay', () => { const k = new Kit(204), S = 0xf1e8dc, S2 = 0xdccfbe, G = 0xd2a450; k.add(box(5.2, 0.16, 2.0, 0.04), 0xb9aaa0, PAINT, 0, 0.08, 1.0);
  for (const s of [-1, 1]) { k.add(box(0.85, 3.0, 0.7, 0.03), S, PAINT, s * 1.95, 1.65, 0.42); k.add(box(0.55, 2.2, 0.08, 0.03), S2, PAINT, s * 1.95, 1.7, 0.78); k.add(box(0.41, 2.06, 0.1, 0.045), S, PAINT, s * 1.95, 1.7, 0.79); k.add(box(0.98, 0.34, 0.82, 0.04), S, PAINT, s * 1.95, 0.32, 0.45); k.add(once('corbel', () => { const c = new THREE.Shape(); c.moveTo(0, 0); c.bezierCurveTo(0.12, 0.05, 0.2, 0.3, 0.32, 0.36); c.bezierCurveTo(0.5, 0.45, 0.5, 0.62, 0.5, 0.72); c.lineTo(0, 0.72); return new THREE.ExtrudeGeometry(c, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.21).rotateY(-Math.PI / 2); }), S, PAINT, s * 1.95, 2.95, 0.76); }
  k.add(box(4.75, 0.8, 0.7, 0.03), S, PAINT, 0, 3.35, 0.42); k.add(box(2.6, 0.42, 0.08, 0.03), S2, PAINT, 0, 3.35, 0.79); for (let i = 0; i < 9; i++) k.add(once('flwr', () => new THREE.TorusGeometry(0.09, 0.035, 6, 14)), S, PAINT, (i - 4) * 0.26, 3.35 + 0.08 * Math.cos((i - 4) * 0.8), 0.84);
  k.add(box(5.4, 0.12, 1.15, 0.04), S2, PAINT, 0, 3.78, 0.56); k.add(box(5.65, 0.16, 1.3, 0.05), S, PAINT, 0, 3.92, 0.62);
  const br = once('fbrick', () => new THREE.BoxGeometry(0.46, 0.19, 0.12)); for (let j = 0; j < 13; j++) for (let i = 0; i < 7; i++) k.add(br, [0x8c5344, 0x7a463a, 0x9a6250][(i * 2 + j) % 3], PAINT, (i - 3) * 0.49 + (j % 2 ? 0.2 : 0), 0.27 + j * 0.215, 0.1, { v: 0.2, tint: () => 0.42 + 0.04 * j / 3 });
  for (const s of [-1, 1]) k.add(box(0.08, 2.9, 0.62, 0.01), 0x3a2622, PAINT, s * 1.5, 1.5, 0.4); const log = (x, y, z, a, L) => { k.add(once('log', () => new THREE.CylinderGeometry(0.15, 0.16, 1, 10).rotateZ(Math.PI / 2)), 0x6a4836, WOOD, x, y, z, { sx: L, ry: a }); }; log(0, 0.5, 0.45, 0.1, 1.9); log(0.1, 0.5, 0.78, -0.12, 1.7); log(-0.05, 0.76, 0.6, 0.25, 1.6);
  for (const s of [-1, 1]) { k.add(tube([[s * 0.85, 0.2, 1.05], [s * 0.85, 0.5, 1.12], [s * 0.8, 0.85, 1.02], [s * 0.85, 1.1, 1.08]], 0.04, 14, 6), G, METAL); k.add(lathe([[0, 0], [0.09, 0.05], [0.1, 0.12], [0, 0.2]], 12), G, METAL, s * 0.85, 1.08, 1.08); k.add(box(0.07, 0.07, 1.0, 0.02), 0x3b3236, METAL, s * 0.85, 0.34, 0.6); }
  // the mirror: an arched gilt frame, a paler glass with the window's light in it
  k.at(0, 4.35, 0.12, {}, () => { k.add(ring(1.5, 0, 2.3, 1.15, 0.24, 0.16), G, METAL); k.add(ring(1.44, 0.06, 2.28, 1.1, 0.07, 0.22), 0xf0cb7c, METAL); k.add(box(3.45, 0.2, 0.24, 0.04), G, METAL, 0, 0.06, 0.1); k.add(once('mirg', () => new THREE.ShapeGeometry(arch(1.5, 0, 2.3, 1.15), 4)), 0xc9d9dd, GLAZE, 0, 0, 0.05, { tint: (x, y) => 0.8 + 0.09 * y + 0.18 * Math.max(0, 1 - Math.abs(((x * 0.8 + y * 0.6) % 1.9) - 0.9) * 2.4) }); k.add(lathe([[0, 0], [0.3, 0.02], [0.22, 0.12], [0.34, 0.2], [0.1, 0.3], [0, 0.42]], 14), G, METAL, 0, 3.6, 0.1); });
  const y = 4.0; k.add(box(0.95, 0.12, 0.42, 0.03), 0x6f4634, WOOD, 0, y + 0.06, 0.75); k.add(box(0.75, 0.85, 0.34, 0.05), 0x8a5b3c, WOOD, 0, y + 0.5, 0.75); k.add(once('clkt', () => new THREE.CylinderGeometry(0.4, 0.4, 0.34, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)), 0x8a5b3c, WOOD, 0, y + 0.88, 0.75, {}); k.add(lathe([[0, 0], [0.28, 0], [0.3, 0.03], [0.27, 0.05], [0, 0.03]], 26), 0xfbf4e6, PAINT, 0, y + 0.68, 0.92, { rx: Math.PI / 2 }); k.add(once('clkr', () => new THREE.TorusGeometry(0.29, 0.03, 8, 28)), G, METAL, 0, y + 0.68, 0.95); k.add(box(0.022, 0.2, 0.012, 0.004), 0x3a3038, PAINT, 0.03, y + 0.77, 0.99, { rz: -0.35 }); k.add(box(0.022, 0.14, 0.012, 0.004), 0x3a3038, PAINT, -0.05, y + 0.7, 0.99, { rz: 1.1 });
  for (const [x, h] of [[-2.2, 0.75], [-1.85, 0.5], [2.15, 0.62]]) { k.add(lathe([[0, 0], [0.17, 0], [0.15, 0.05], [0.04, 0.1], [0.035, 0.36], [0.11, 0.4], [0.11, 0.44], [0, 0.44]], 16), G, METAL, x, y, 0.72); k.add(lathe([[0, 0], [0.06, 0], [0.055, h], [0, h + 0.01]], 10), 0xfbf3e2, PAINT, x, y + 0.44, 0.72); }
  k.at(1.35, y, 0.7, {}, () => { k.add(lathe([[0, 0], [0.16, 0], [0.26, 0.2], [0.2, 0.42], [0.1, 0.52], [0.14, 0.6], [0.1, 0.58]], 20), 0x7f9fae, GLAZE); for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 0.1 + 0.16 * k.r(); k.add(tube([[0, 0.5, 0], [Math.cos(a) * R, 0.95 + 0.2 * k.r(), Math.sin(a) * R]], 0.012, 5, 4), 0x7ea35c, PAINT); k.add(once('puff', () => new THREE.IcosahedronGeometry(1, 1)), [0xf3b7bf, 0xfbe9e0, 0xe28d9c][i % 3], PAINT, Math.cos(a) * R * 1.05, 1.0 + 0.18 * (i % 3), Math.sin(a) * R * 1.05, { s: 0.12 }); } });
  return k.geo(0.22, 1.4); });
// a double door with a round-headed light over it
export const doorBay = () => once('dbay', () => { const k = new Kit(205), hw = 1.75, H = 5.9, P = 0x9fb0a4, Q = 0xb4c3b6; k.add(ring(hw, 0, H, 1.35, 0.32, 0.26), WHITE, PAINT, 0, 0, 0.06); k.add(ring(hw + 0.32, 0, H, 1.35, 0.1, 0.36), CREAM, PAINT, 0, 0, 0.06); k.add(box(hw * 2, 0.2, 0.34, 0.03), WHITE, PAINT, 0, H, 0.16);
  for (const s of [-1, 1]) { const x = s * hw / 2; k.add(box(hw - 0.03, H, 0.14, 0.02), P, PAINT, x, H / 2, 0.12, { g: 1 }); for (const [y, h] of [[0.95, 1.2], [3.05, 2.5], [5.1, 1.1]]) { k.add(box(hw - 0.42, h, 0.05, 0.02), 0x7f9188, PAINT, x, y, 0.19); k.add(box(hw - 0.58, h - 0.16, 0.08, 0.04), Q, PAINT, x, y, 0.2); } k.add(box(0.13, 0.62, 0.03, 0.01), BRASS, METAL, s * 0.2, 2.35, 0.2); k.add(lathe([[0, 0], [0.05, 0], [0.04, 0.08], [0.11, 0.14], [0.1, 0.22], [0, 0.25]], 14), BRASS, METAL, s * 0.2, 2.45, 0.21, { rx: Math.PI / 2 }); for (const y of [0.8, 3, 5.2]) k.add(box(0.05, 0.34, 0.08, 0.02), BRASS, METAL, s * (hw - 0.04), y, 0.2); }
  k.add(once('dlite', () => new THREE.ShapeGeometry(arch(hw, H, H + 0.01, 1.35), 4)), 0xffe9c4, PAINT, 0, 0, 0.1, { tint: () => 1.25 }); for (const a of [0.6, 1.1, 1.5708, 2.04, 2.54]) k.add(box(1, 0.06, 0.1, 0.02), WHITE, PAINT, Math.cos(a) * hw / 2, H + Math.sin(a) * 0.675, 0.14, { sx: Math.hypot(Math.cos(a) * hw, Math.sin(a) * 1.35), rz: Math.atan2(Math.sin(a) * 1.35, Math.cos(a) * hw) });
  picture(k, -2.5, 5.2, 0.8, 1.05, 1); picture(k, 2.5, 5.2, 0.8, 1.05, 2); picture(k, -2.5, 3.85, 0.8, 0.95, 3); picture(k, 2.5, 3.85, 0.8, 0.95, 0); return k.geo(0.25, 1.2); });

// the light in the air: thin leaves of it between the bars, from the glass down to the floor along the sun
let SHAFT = null;
export function shaftMat() {
  return SHAFT || (SHAFT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uS: LOOK.uLkRmS, uB: LOOK.uLkRmB, uT: LOOK.uLkT },
    vertexShader: `attribute vec2 aS; uniform vec2 uS; varying vec2 vS; varying float vD; varying vec3 vP; void main() { vS = aS; float h = aS.x * ${(SPR + RISE * 0.7).toFixed(2)} + (1.0 - aS.x) * ${SILL.toFixed(2)}, t = aS.y * h; vec3 p = position + vec3(-uS.x * t, h - t, -uS.y * t); vP = p; vec4 m = modelViewMatrix * vec4(p, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec4 uB; uniform float uT; varying vec2 vS; varying float vD; varying vec3 vP; void main() { float e = smoothstep(0.0, 0.16, vS.x) * smoothstep(1.0, 0.78, vS.x), f = (1.0 - vS.y) * (1.0 - vS.y) * 0.75 + 0.25 * (1.0 - vS.y);
      float w = 0.8 + 0.2 * sin(vP.y * 0.9 + vP.x * 0.7 + uT * 0.35); gl_FragColor = vec4(vec3(1.0, 0.80, 0.52) * e * f * w * 0.03 * uB.z * smoothstep(4.0, 11.0, vD), 1.0); }` }));
}
export const shaftGeo = () => once('shaft', () => { const P = [], S = [], I = []; for (const x of [-1.8, -1.28, -0.75, -0.25, 0.25, 0.75, 1.28, 1.8]) { const o = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x, 0, 0.1); S.push(a, b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(6, 3, 8), 17); return g; });
