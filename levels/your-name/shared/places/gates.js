// What stands in the hall of a Tokyo station, for every place that has one (southexit.js, sendagaya.js, chapter 4's concourse): the row of
// ticket gates, the wall of machines and lit posters behind them, the boards that say which way.
//
//   const G = gateRow(hall, { place: 'south', n: 15, z: -8 })      the gates in a row across `hall` (a group that looks toward +z), z how far in; x their middle
//   G.open(i)                                                       gate i lets somebody through: its flaps fold away, its lamp turns green, and back again
import * as THREE from 'three';
import { Kit, craft, mesh, box, rbox, tween, once, canvasTex, METAL, GLAZE, PAINT as FLAT } from 'models/core.js';
import { rng, PI } from './land.js';

const FONT = '"Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif';
export const PLACES = {
  sendagaya: { half: 27, high: 7.2, deep: 13, gates: 9, body: 0x4d6b6c, top: 0x9fb4b4, wall: ['#1d3a42', '#28505a'], tile: 0x9a9a98, wear: 'town' },
  south: { half: 30, high: 7.6, deep: 15, gates: 15, body: 0x3f9a52, top: 0xb9dcae, wall: ['#24433a', '#33604e'], tile: 0xb4b2aa, wear: 'office' },
};
export const flash = (t, k) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k });

// the back of the hall: ticket machines in their niche, lit posters, a map of the lines, a clock. All of it plain shapes
export const backWall = (place, [c0, c1]) => once('exitback' + place, () => canvasTex(2048, 256, (g) => {
  const r = rng(place === 'south' ? 5 : 9), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, c1); l.addColorStop(1, c0); g.fillStyle = l; g.fillRect(0, 0, 2048, 256); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < 2048; x += 64) g.fillRect(x, 0, 2, 256);
  const lit = (x, y, w, h, a, b) => { const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); g.strokeStyle = '#dfe8e6'; g.lineWidth = 3; g.strokeRect(x, y, w, h); };
  const ink = [['#ffd98a', '#f08a4a'], ['#8fd8e8', '#2f86b8'], ['#f6f1e2', '#d8cfb4'], ['#f7a9b8', '#d8547a'], ['#b8e08a', '#4e9a4a']];
  for (let x = 40, i = 0; x < 1960; i++) { const k = i % 5; if (k === 1 || k === 3) { const w = 92 + r() * 40; lit(x, 46, w, 128, ...ink[Math.floor(r() * 5)]); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x + w * (0.3 + r() * 0.4), 96, 16 + r() * 16, 0, 7); g.fill(); g.fillRect(x + 12, 148, w - 24, 6); g.fillRect(x + 12, 160, w * 0.5, 5); x += w + 22; }
    else if (k === 0) { for (let j = 0; j < 4; j++) { g.fillStyle = '#c9d4d2'; g.fillRect(x + j * 46, 92, 40, 150); g.fillStyle = '#2b86c8'; g.fillRect(x + j * 46 + 5, 104, 30, 26); g.fillStyle = '#f2f6f4'; g.fillRect(x + j * 46 + 8, 108, 18, 5); g.fillStyle = '#35423f'; g.fillRect(x + j * 46 + 6, 142, 28, 34); g.fillStyle = '#7fe08a'; g.fillRect(x + j * 46 + 9, 146, 9, 6); } lit(x - 4, 38, 190, 40, '#f4f7f2', '#dfe8e0'); g.lineWidth = 3; for (let j = 0; j < 5; j++) { g.strokeStyle = ['#f0c02e', '#58a848', '#e8722e', '#2f86c8', '#d8485a'][j]; g.beginPath(); g.moveTo(x + 4, 46 + j * 6); for (let q = 1; q < 6; q++) g.lineTo(x + q * 34, 44 + ((j * 7 + q * 11) % 30)); g.stroke(); } x += 212; }
    else if (k === 2) { g.fillStyle = '#0f2226'; g.fillRect(x, 34, 116, 222); lit(x + 8, 44, 100, 26, '#fff3c8', '#ffe39a'); g.fillStyle = 'rgba(255,236,190,.35)'; g.fillRect(x + 6, 80, 104, 176); x += 138; }
    else { lit(x, 60, 150, 76, '#eef6ee', '#cfe6d2'); g.fillStyle = '#2f7d46'; g.fillRect(x, 60, 150, 18); g.fillStyle = '#5a6a64'; for (let j = 0; j < 4; j++) g.fillRect(x + 12, 88 + j * 11, 60 + r() * 60, 4); x += 172; } }
}));
export const wayBoard = (n) => once('wayboard' + n, () => canvasTex(512, 96, (g) => { g.fillStyle = n % 2 ? '#1f2a2c' : '#e8c23a'; g.fillRect(0, 0, 512, 96); g.fillStyle = n % 2 ? '#f3f7f2' : '#1f2a2c'; g.textBaseline = 'middle'; g.font = `700 50px ${FONT}`; g.fillText(['入口', '中央線', '出口', '山手線'][n % 4], 92, 50, 230); g.font = '600 28px sans-serif'; g.fillText(['Entrance', 'Chuo Line', 'Exit', 'Yamanote Line'][n % 4], 320, 52, 180); g.beginPath(); g.moveTo(46, 20); g.lineTo(76, 56); g.lineTo(56, 56); g.lineTo(56, 78); g.lineTo(36, 78); g.lineTo(36, 56); g.lineTo(16, 56); g.fill(); }));

// a gate: a long low cabinet, round at both ends, a dark glass on top; between two of them a pair of flaps
export const gateBody = (P) => once('gatebody' + P.body, () => { const k = new Kit(5); k.add(rbox(0.74, 1.75, 3.9, 0.3), P.body, METAL, 0, 0.95, 0); k.add(rbox(0.8, 0.16, 4.0, 0.07), P.top, METAL, 0, 1.86, 0); k.add(box(0.5, 0.05, 0.9, 0.02), 0x14201f, GLAZE, 0, 1.96, 1.2); k.add(box(0.76, 0.5, 2.6, 0.02), 0x1d2a2a, GLAZE, 0, 1.25, 0); k.add(box(0.5, 0.7, 0.06, 0.02), 0xe8efe8, FLAT, 0, 1.15, 1.96); return k.geo(0); });

const STEP = 2.15, flapGeo = () => once('gateflap', () => rbox(0.66, 0.95, 0.1, 0.04).translate(0.33, 1.15, 0)), flapMat = () => once('flapmat', () => new THREE.MeshStandardMaterial({ color: 0xf0762e, roughness: 0.45 })), lens = () => once('gatelens', () => new THREE.BoxGeometry(0.42, 0.2, 0.06));
const GREEN = new THREE.Color(0x2cff8a).multiplyScalar(1.5), RED = new THREE.Color(0xff4a30).multiplyScalar(1.2);
export function gateRow(hall, { place = 'south', n = PLACES[place].gates, x = 0, z = -5.2, body = PLACES[place].body, top = PLACES[place].top } = {}) {
  const geo = gateBody({ body, top }), g0 = x - (n - 1) / 2 * STEP, flaps = []; for (let i = 0; i <= n; i++) { const o = craft(geo); o.name = 'gate'; o.position.set(g0 + (i - 0.5) * STEP, 0.03, z); hall.add(o); }
  for (let i = 0; i < n; i++) { const a = g0 + i * STEP, m = new THREE.MeshBasicMaterial({ color: RED.clone() }), pair = [-1, 1].map((e) => { const o = mesh(flapGeo(), flapMat(), a + e * (STEP / 2 - 0.36), 0, z, false); o.rotation.y = e < 0 ? 0 : PI; hall.add(o); return o; }), l = new THREE.Mesh(lens(), m); l.position.set(a - STEP / 2, 1.62, z + 2.0); hall.add(l); flaps.push({ pair, m }); }
  const turn = (f, t) => { f.pair[0].rotation.y = -t * 1.5; f.pair[1].rotation.y = PI + t * 1.5; f.m.color.lerpColors(RED, GREEN, t); };
  return { n, open(i) { const f = flaps[i % n]; tween(0.22, (t) => turn(f, t)); tween(0.4, (t) => turn(f, 1 - t), 1.5); } };
}
