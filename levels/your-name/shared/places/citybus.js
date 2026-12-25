// A Tokyo city bus of the kind with a low floor: glass band all round, a door at the front and a wide one in the middle, both on the left, the
// route in lights over the windscreen, beside the door and at the back, on the roof the box that cools it. At dusk its windows are lit, one sees
// the seats and who sits there. Drawn from the measures of the real one (10.6 x 2.5 x 3.05 m), here twice life size like everything near the line.
//
//   put(cityBus({ band, night, no, to, ad }).clone(), u, s, y, turn)        looks toward +z; 19 m long, 4.5 m wide; doors on its left (+x)
//     band   colour of the lower part (0x2f7f9a)      night  0..1, how much its lamps and windows shine
//     no     the number of the route ('品97')          to     where it goes ('新宿駅西口')       ad   words on its side
//
// One picture for each bus (1024 x 512): both sides, front and back; the same again, half as large, for what shines.
import * as THREE from 'three';
import { Kit, craft, mesh, box, rod, once, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';

const { PI } = Math, BIG = 1.8, L = 10.42, W = 2.48, LOW = 0.42, TOP = 2.92, FACE = '"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans","Yu Gothic",sans-serif';
const PAINT = '#eef0ea', AXLES = [2.30, 7.60];                              // (metres from the front)
const hex = (c) => '#' + c.toString(16).padStart(6, '0'), flat = (w, h, d) => once(`flat box ${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));

// Everything is drawn in metres, x from the left edge of the face, y up from the ground. on: the picture of what shines, on black
function pen(g, x0, y0, w, h, wide, on) {
  const kx = w / wide, ky = h / (TOP - LOW), X = (x) => x0 + x * kx, Y = (y) => y0 + (TOP - y) * ky;
  const p = { X, Y, kx, ky, on,
    box(x, y, bw, bh, c, r = 0) { g.fillStyle = c; g.beginPath(); if (r) g.roundRect(X(x), Y(y + bh), bw * kx, bh * ky, r * kx); else g.rect(X(x), Y(y + bh), bw * kx, bh * ky); g.fill(); },
    paint(...a) { if (!on) p.box(...a); },                                  // what does not shine
    shape(q, c) { g.fillStyle = c; g.beginPath(); q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.fill(); },
    round(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), r * kx, r * ky, 0, 0, 7); g.fill(); },
    say(t, x, y, size, c, most, weight = 700) { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${weight} ${size * ky}px ${FACE}`; g.save(); g.translate(X(x), Y(y)); g.scale(kx / ky, 1); g.fillText(t, 0, 0, most * ky); g.restore(); } };
  return p;
}
// a pane: by day the sky in it, by night the room behind it with its lamps, straps, seats, and here and there a head
function pane(p, x, y, w, h, night, who, seats = true, dim = 0) {
  const { g } = p, a = p.X(x), b = p.Y(y + h), c = w * p.kx, d = h * p.ky, t = g.createLinearGradient(0, b, 0, b + d); g.save(); g.beginPath(); g.roundRect(a, b, c, d, 0.05 * p.kx); g.clip();
  if (night > 0.3) { [[0, '#fff6df'], [0.14, '#ffeec6'], [0.5, '#e9c993'], [1, '#a98258']].forEach((s) => t.addColorStop(...s)); g.fillStyle = t; g.fillRect(a, b, c, d); g.fillStyle = '#fffdf4'; g.fillRect(a, b, c, d * 0.05); }
  else if (p.on) { g.fillStyle = '#000'; g.fillRect(a, b, c, d); } else { [[0, '#8fa9ba'], [0.42, '#5b7486'], [0.44, '#465c6c'], [1, '#26323c']].forEach((s) => t.addColorStop(...s)); g.fillStyle = t; g.fillRect(a, b, c, d); g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(a + c * 0.5, b); g.lineTo(a + c * 0.8, b); g.lineTo(a + c * 0.4, b + d); g.lineTo(a + c * 0.1, b + d); g.fill(); }
  const dark = night > 0.3 ? '#4c3a3c' : 'rgba(18,24,30,0.75)', q = (dx, dy, r, s = 1) => { g.beginPath(); g.ellipse(a + dx * p.kx, b + d - dy * p.ky, r * p.kx, r * p.ky * s, 0, 0, 7); g.fill(); };
  if (seats) { g.fillStyle = night > 0.3 ? '#5a4a66' : dark; for (let i = 0.08; i < w - 0.3; i += 0.72) { g.beginPath(); g.roundRect(a + i * p.kx, b + d - 0.40 * p.ky, 0.42 * p.kx, 0.5 * p.ky, 4); g.fill(); } }
  for (const [dx, up] of who) { g.fillStyle = dark; q(dx, 0.52 + up, 0.115, 1.12); g.beginPath(); g.roundRect(a + (dx - 0.23) * p.kx, b + d - (0.38 + up) * p.ky, 0.46 * p.kx, d, 7); g.fill(); }
  if (w > 0.9) { g.fillStyle = night > 0.3 ? '#8d765e' : 'rgba(20,28,34,0.6)'; for (let i = 0.16; i < w; i += 0.29) g.fillRect(a + i * p.kx, b, 1.4, d * 0.24); }
  if (dim && night > 0.3) { g.fillStyle = `rgba(14,16,34,${dim})`; g.fillRect(a, b, c, d); }
  g.restore();
}
const LEDS = (p, t, x, y, w, h, night) => { p.box(x - w / 2, y - h / 2, w, h, p.on ? '#050403' : '#0d0e10', 0.03); p.say(t, x, y - 0.01, h * 0.78, night > 0.3 ? '#ffb03a' : '#ff9d2a', w * 0.92, 800); };

function side(p, doors, { band, night, no, to, ad, who }) {
  // (x here runs from the front to the back; seen from its right the front is on the right)
  const f = doors ? (x) => x : (x, w = 0) => L - x - w, box_ = (x, y, w, h, c, r) => p.box(f(x, w), y, w, h, c, r), { on } = p, c = hex(band), line = '#cfd3cd';
  if (!on) { box_(0, LOW, L, TOP - LOW, PAINT); p.shape([[f(0), LOW], [f(0), 0.86], [f(6.1), 0.86], [f(8.6), 2.6], [f(9.5), 2.6], [f(9.5), LOW]], c); p.shape([[f(5.75), 0.92], [f(6.02), 0.92], [f(8.5), 2.66], [f(8.23), 2.66]], '#f2b63c'); box_(9.5, LOW, L - 9.5, 2.18, c);
    for (const x of [1.5, 3.4, 5.6, 6.6, 8.7, 9.6]) box_(x, LOW, 0.015, 0.72, 'rgba(20,30,36,0.35)'); box_(0, 1.10, L, 0.02, 'rgba(20,30,36,0.25)'); for (const y of [0.62, 0.70, 0.78]) box_(8.85, y, 0.6, 0.035, 'rgba(12,18,22,0.55)'); for (const x of [3.7, 6.2, 9.7]) box_(x, 0.66, 0.12, 0.05, '#e8861f'); }
  // the band of glass, and in it the windows; the upper third slides
  box_(0.10, 1.14, 9.75, 1.34, on ? '#000' : '#14181c', 0.08);
  const panes = doors ? [[1.50, 1.22], [2.82, 1.28], [5.62, 1.30], [7.02, 1.30], [8.42, 1.26]] : [[0.30, 1.10], [1.52, 1.30], [2.92, 1.30], [4.32, 1.30], [5.72, 1.30], [7.12, 1.30], [8.52, 1.18]];
  panes.forEach(([x, w], i) => { pane(p, f(x, w), 1.22, w, 1.18, night, who(i + (doors ? 0 : 9), w), i > 0); if (i || doors) box_(x, 1.98, w, 0.05, on ? '#000' : '#14181c'); });
  if (doors) for (const [x, w] of [[0.32, 1.02], [4.22, 1.26]]) { box_(x - 0.06, LOW, w + 0.12, 2.06, on ? '#000' : '#14181c', 0.04); for (const e of [0, 1]) pane(p, x + 0.03 + e * w / 2, 0.55, w / 2 - 0.06, 1.85, night, [], false); if (!on) box_(x + w / 2 - 0.17, 1.2, 0.03, 0.5, '#d9c25a'), box_(x + w / 2 + 0.14, 1.2, 0.03, 0.5, '#d9c25a'); }
  if (doors) { LEDS(p, `${no} ${to}`, 2.12, 2.22, 1.16, 0.30, night); if (!on) { p.say('入口', 0.82, 2.62, 0.13, '#33434c', 1); p.say('出口', 4.85, 2.62, 0.13, '#33434c', 1); } }
  if (!on) { const [x, w] = doors ? [5.62, 1.28] : [3.2, 2.9]; box_(x, 0.52, w, 0.50, '#fbfaf3', 0.03); p.say(ad, f(x, w) + w / 2, 0.76, doors ? 0.17 : 0.29, '#a3312a', w - 0.14); }
  // the arches over the wheels
  for (const x of AXLES) { p.round(f(x), 0.47, 0.60, on ? '#000' : line); p.round(f(x), 0.47, 0.55, on ? '#000' : '#0f1114'); }
}
function front(p, { band, night, no, to }) {
  const { on } = p, w = W - 0.16, m = w / 2, K = on ? '#000' : '#14181c'; p.box(0, LOW, w, TOP - LOW, on ? '#000' : PAINT); p.paint(0, LOW, w, 0.55, hex(band)); p.box(0.05, 0.98, w - 0.1, 1.90, K, 0.12);
  pane(p, 0.12, 1.10, w - 0.24, 1.26, night, [[1.62, 0.12]], false, 0.62); p.paint(m - 0.012, 1.10, 0.024, 1.26, '#14181c'); if (!on) { p.shape([[0.35, 1.12], [1.05, 1.52], [1.07, 1.49], [0.40, 1.10]], '#0b0d10'); p.shape([[1.30, 1.12], [2.0, 1.52], [2.02, 1.49], [1.35, 1.10]], '#0b0d10'); }
  LEDS(p, `${no}  ${to}`, m, 2.61, 1.84, 0.36, night); p.paint(0.05, 0.94, w - 0.1, 0.03, '#f2b63c');
  for (const e of [-1, 1]) { p.box(m + e * 0.83 - 0.25, 0.60, 0.50, 0.25, on ? '#000' : '#2a3036', 0.1); for (const [x, r, c] of [[0.93, 0.085, '#fff6dc'], [0.72, 0.075, '#fff1cf']]) p.round(m + e * x, 0.725, r, on && night < 0.3 ? '#665f50' : c); }
  p.paint(m - 0.24, 0.50, 0.48, 0.24, '#1f6b47', 0.03); p.paint(0, LOW, w, 0.05, '#2a3036'); if (!on) { p.say('練馬 200', m, 0.685, 0.06, '#eef4ee', 0.4); p.say('12-97', m, 0.585, 0.13, '#eef4ee', 0.42); }
}
function back(p, { band, night, no, to }) {
  const { on } = p, w = W - 0.16, m = w / 2, c = hex(band), K = on ? '#000' : '#14181c'; p.box(0, LOW, w, TOP - LOW, on ? '#000' : c); p.paint(0, 2.60, w, TOP - 2.60, PAINT); p.paint(0, 2.56, w, 0.04, '#f2b63c'); p.box(0.22, 1.42, w - 0.44, 1.02, K, 0.1); pane(p, 0.32, 1.50, w - 0.64, 0.62, night, [[0.5, 0.0], [1.22, 0.05]], false); LEDS(p, `${no} ${to}`, m, 2.28, 1.5, 0.24, night);
  if (!on) { for (let i = 0; i < 6; i++) p.box(0.52, 0.86 + i * 0.07, w - 1.04, 0.035, 'rgba(8,14,18,0.5)'); p.box(0.46, 0.78, w - 0.92, 0.012, 'rgba(8,14,18,0.6)'); p.box(0.46, 1.33, w - 0.92, 0.012, 'rgba(8,14,18,0.6)'); p.box(0, LOW, w, 0.14, '#2a3036'); }
  p.paint(m - 0.24, 0.58, 0.48, 0.22, '#1f6b47', 0.03); if (!on) p.say('12-97', m, 0.69, 0.14, '#eef4ee', 0.42);
  for (const e of [-1, 1]) { p.box(m + e * 0.98 - 0.12, 0.62, 0.24, 0.74, on ? '#000' : '#23282d', 0.05); for (const [y, q] of [[1.24, night > 0.3 ? '#ff2a1c' : '#8f1d18'], [0.99, on ? '#000' : '#c9741c'], [0.74, on ? '#000' : '#d9dcd8']]) p.round(m + e * 0.98, y, 0.095, on && night < 0.3 ? '#000' : q); }
}

const skin = (o) => { const key = `city bus ${o.band},${o.night > 0.3},${o.no},${o.to},${o.ad}`; return once(key, () => {
  let s = 7; for (const c of key) s = (s * 31 + c.charCodeAt(0)) >>> 0; const r = (i) => { let t = (s + i * 0x9e3779b1) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const who = (i, w) => [0, 1].filter((k) => r(i * 5 + k) < 0.42).map((k) => [0.3 + k * 0.66 + r(i * 5 + k + 2) * 0.1, r(i * 5 + k + 3) * 0.08]).filter(([x]) => x < w - 0.12), P = { ...o, who };
  const draw = (on) => (g, w, h) => { const k = w / 1024, one = (x, y, a, b, wide) => { const p = pen(g, x * k, y * k, a * k, b * k, wide, on); p.g = g; return p; }; g.fillStyle = on ? '#000' : PAINT; g.fillRect(0, 0, w, h); side(one(0, 0, 800, 252, L), true, P); side(one(0, 256, 800, 252, L), false, P); front(one(804, 0, 220, 252, W - 0.16), P); back(one(804, 256, 220, 252, W - 0.16), P); };
  return new THREE.MeshStandardMaterial({ map: canvasTex(1024, 512, draw(false)), emissiveMap: canvasTex(512, 256, draw(true)), emissive: 0xffffff, emissiveIntensity: o.night > 0.3 ? 0.25 + 0.75 * o.night : 0.5, roughness: 0.38 }); }); };
// a face of the bus: a sheet with its own part of the picture
const sheet = (w, x, y, a, b) => once(`sheet of a bus ${w},${x},${y}`, () => { const g = new THREE.PlaneGeometry(w, TOP - LOW), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (x + u.getX(i) * a) / 1024, 1 - (y + (1 - u.getY(i)) * b) / 512); return g; });

export const cityBus = ({ body = 0xeef0ea, band = 0x2f7f9a, night = 0, no = '品97', to = '新宿駅西口', ad = '本と珈琲 みはらし堂' } = {}) => once(`city bus body ${body},${band},${night > 0.3},${no},${to},${ad}`, () => {
  const o = new THREE.Group(), k = new Kit(6), y = (LOW + TOP) / 2, c = 0x23282d; o.name = 'bus';
  k.at(0, 0, 0, { s: BIG }, () => {
    k.add(box(W, TOP - LOW + 0.13, L + 0.18, 0.09), body, GLAZE, 0, y + 0.02, 0); k.add(flat(W - 0.25, 0.26, L - 0.3), 0x15181b, FLAT, 0, 0.34, 0);
    k.add(box(1.62, 0.20, 2.7, 0.06), 0xdfe2de, FLAT, 0, TOP + 0.17, -1.4); k.add(box(1.2, 0.13, 1.1, 0.05), 0xd6d9d5, FLAT, 0, TOP + 0.13, 2.7); for (let i = 0; i < 5; i++) k.add(flat(1.3, 0.012, 0.06), 0x8f9694, FLAT, 0, TOP + 0.277, -2.2 + i * 0.4);
    for (const e of [-1, 1]) {
      for (const x of AXLES) { const z = L / 2 - x; k.add(once('tyre of a bus', () => new THREE.CylinderGeometry(0.48, 0.48, 0.27, 22).rotateZ(PI / 2)), 0x1a1c1f, FLAT, e * (W / 2 - 0.115), 0.48, z); k.add(once('rim of a bus', () => new THREE.CylinderGeometry(0.27, 0.30, 0.03, 18).rotateZ(PI / 2)), 0xb9bfc2, METAL, e * (W / 2 + 0.03), 0.48, z); k.add(once('hub of a bus', () => new THREE.CylinderGeometry(0.10, 0.12, 0.06, 10).rotateZ(PI / 2)), 0x6f7679, METAL, e * (W / 2 + 0.045), 0.48, z); }
      // the mirrors
      rod(k, [e * 1.12, 2.55, L / 2 + 0.06], [e * 1.34, 2.44, L / 2 + 0.40], 0.022, c); rod(k, [e * 1.34, 2.44, L / 2 + 0.40], [e * 1.34, 2.30, L / 2 + 0.40], 0.022, c); k.add(box(0.21, 0.40, 0.09, 0.03), c, METAL, e * 1.34, 2.10, L / 2 + 0.40); }
  });
  const m = skin({ band, night, no, to, ad }), put = (g, x, z, ry) => { const q = mesh(g, m, x * BIG, y * BIG, z * BIG, false); q.rotation.y = ry; q.scale.setScalar(BIG); o.add(q); };
  put(sheet(L, 0, 0, 800, 252), W / 2 + 0.006, 0, PI / 2); put(sheet(L, 0, 256, 800, 252), -W / 2 - 0.006, 0, -PI / 2); put(sheet(W - 0.16, 804, 0, 220, 252), 0, L / 2 + 0.096, 0); put(sheet(W - 0.16, 804, 256, 220, 252), 0, -L / 2 - 0.096, PI);
  const b = craft(k.geo(0)); o.add(b); return o;
});
