// The days they quarrel in writing. The way runs over an open notebook on a desk, as large as a street: on one side his desk, warm
// and brown, on the other her paper doors, white with morning. Telephones stand along the page like houses, hers red, his blue; in
// each of them a list of things the other must not do, and it grows by one line with every tap. They shout at each other across the page.
//   yield* notes(W, b0, b1)
import * as THREE from 'three';
import { Kit, craft, box, rod, mesh, held, tween, ease, once, canvasTex, PAINT as FLAT, METAL, WOOD } from 'models/core.js';
import { makeBooks } from 'models/room.js';
import { groundMat } from 'engine/ground.js';
import { corners, ring, midline, rng, PI, TAU } from 'places/land.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

const HERS = ['おふろ ぜったい禁止', '足をとじて すわる', '男子に さわらない', 'ねぐせを なおす', '走るとき 気をつけて'], HIS = ['カフェは 週に一回', 'バイトを さぼるな', 'へんな ことば づかい 禁止', '先輩と 帰るな', 'ちこくするな'];
const RED = 0xe0405c, BLUE = 0x2f86c8, SW = 7.4, SH = 13.2, FONT = '"Hiragino Sans", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", sans-serif';
// a telephone, upright, its screen toward +z. show(i): line i is written
function phone(who, n) {
  const g = new THREE.Group(), col = who ? '#2f86c8' : '#e0405c', L = who ? HIS : HERS; g.name = 'telephone';
  g.add(craft(once('note phone', () => { const k = new Kit(3); k.add(box(SW + 1.1, SH + 3.4, 0.7, 0.34), 0xf4f1ec, FLAT, 0, SH / 2 + 1.7, 0); k.add(box(SW + 0.25, SH + 0.25, 0.1, 0.05), 0x23262c, FLAT, 0, SH / 2 + 1.75, 0.34); k.add(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 24).rotateX(PI / 2), 0xdcd8d0, METAL, 0, 0.86, 0.36); k.add(box(1.5, 0.14, 0.06, 0.03), 0x3a3d44, FLAT, 0, SH + 2.62, 0.36); return k.geo(0); })));
  const page = canvasTex(512, 912, (c) => { c.fillStyle = who ? '#eef5fa' : '#fdf1f1'; c.fillRect(0, 0, 512, 912); c.fillStyle = col; c.fillRect(0, 0, 512, 190); c.fillStyle = '#fff'; c.font = `700 62px ${FONT}`; c.textAlign = 'center'; c.fillText('やくそく', 256, 104); c.font = `500 32px ${FONT}`; c.fillText(`その ${n}`, 256, 158); c.strokeStyle = who ? '#c4d8e6' : '#ecc8cc'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(34, 312 + i * 118); c.lineTo(478, 312 + i * 118); c.stroke(); } });
  const text = canvasTex(512, 640, (c) => { L.forEach((s, i) => { const y = i * 128; c.fillStyle = '#2b3340'; c.font = `600 38px ${FONT}`; c.textAlign = 'left'; c.fillText(s, 74, y + 84, 372); c.fillStyle = col; c.beginPath(); c.arc(46, y + 71, 11, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(462, y + 52); c.lineTo(488, y + 78); c.moveTo(488, y + 52); c.lineTo(462, y + 78); c.stroke(); }); });
  const lit = (t, more) => new THREE.MeshBasicMaterial({ map: t, ...more }), s = mesh(new THREE.PlaneGeometry(SW, SH), lit(page), 0, SH / 2 + 1.75, 0.42, false); s.material.color.setScalar(0.94); g.add(s);
  const rows = L.map((_, i) => { const q = new THREE.PlaneGeometry(SW, SH * 128 / 912), u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setY(j, 1 - (i + 1 - u.getY(j)) / 5); q.translate(SW / 2, 0, 0); const o = mesh(q, lit(text, { transparent: true, depthWrite: false }), -SW / 2, 1.75 + SH * (1 - (196 + 118 * i + 58) / 912), 0.47, false); o.scale.x = 0.001; o.visible = false; g.add(o); return o; });
  const st = held({ n: 0 }); g.userData.more = () => { const o = rows[st.n]; if (!o) return false; st.n++; o.visible = true; tween(0.28, (t) => { o.scale.x = Math.max(0.001, ease.out(t)); g.scale.setScalar(1 + 0.05 * Math.sin(PI * t)); }); return true; };
  return g;
}
// what lies on a desk, ten times as large
const pencil = (col) => craft(once('note pencil' + col, () => { const k = new Kit(4); k.add(new THREE.CylinderGeometry(0.62, 0.62, 19, 6), col, FLAT, 0, 9.5, 0); k.add(new THREE.CylinderGeometry(0.1, 0.62, 2.2, 12), 0xe2bc8a, WOOD, 0, 20.1, 0); k.add(new THREE.ConeGeometry(0.17, 0.62, 10), 0x2a2a30, FLAT, 0, 21.2, 0); k.add(new THREE.CylinderGeometry(0.66, 0.66, 1.1, 12), 0xc8ccd2, METAL, 0, 0.1, 0); k.add(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 12), 0xf0a0a4, FLAT, 0, -0.9, 0); return k.geo(0); }));
const rubber = () => craft(once('note rubber', () => { const k = new Kit(4); k.add(box(3.6, 2.2, 8.6, 0.35), 0xf6f5f0, FLAT, 0, 1.1, 0); k.add(box(3.75, 2.35, 5.6, 0.08), 0x2a66b0, FLAT, 0, 1.12, -1.3); k.add(box(3.8, 2.4, 0.9, 0.05), 0xf0f0ec, FLAT, 0, 1.12, -2.2); return k.geo(0); }));
const cup = () => craft(once('note cup', () => { const k = new Kit(4), pts = [[0, 0], [3.0, 0], [3.5, 0.5], [4.3, 5.8], [4.1, 5.8], [3.3, 0.7], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)); k.add(new THREE.LatheGeometry(pts, 36), 0xf4eee4, FLAT, 0, 0.4, 0); k.add(new THREE.CylinderGeometry(3.95, 3.95, 0.1, 32), 0x5a3420, FLAT, 0, 5.1, 0); k.add(new THREE.CylinderGeometry(6.6, 4.4, 0.6, 36), 0xf4eee4, FLAT, 0, 0.3, 0); k.add(new THREE.TorusGeometry(1.7, 0.36, 10, 24), 0xf4eee4, FLAT, 5.0, 3.6, 0); return k.geo(0.05); }));
// the page: paper with blue rules across the way, a red margin on either side; beyond it the wood of the desk
const PAGE = (a, b) => `{ vec2 d = p - 500.0 - vec2(${a[0].toFixed(2)}, ${a[1].toFixed(2)}); vec2 e = vec2(${b[0].toFixed(5)}, ${b[1].toFixed(5)}); float u = dot(d, e), s = dot(d, vec2(-e.y, e.x)), page = 1.0 - smoothstep(-0.05, 0.05, abs(s) - 20.0);
  vec3 paper = vec3(0.965, 0.955, 0.925) * (0.985 + 0.03 * gN(p * 1.7)); float w = fwidth(u) + 0.03; paper = mix(paper, vec3(0.56, 0.74, 0.88), 0.8 * (1.0 - smoothstep(0.05, 0.05 + w, abs(fract(u / 3.2) - 0.5) * 3.2))); paper = mix(paper, vec3(0.92, 0.48, 0.52), 0.75 * (1.0 - smoothstep(0.06, 0.06 + w, abs(abs(s) - 17.0))));
  float pl = floor(s / 7.0); vec3 wood = mix(vec3(0.60, 0.38, 0.23), vec3(0.72, 0.49, 0.31), gN(vec2(s * 1.6 + pl * 9.0, u * 0.07))) * (0.92 + 0.12 * gH(vec2(pl, 3.0))) * (0.72 + 0.28 * smoothstep(0.0, 0.10, abs(fract(s / 7.0) - 0.5) * -1.0 + 0.5)); wood *= 0.55 + 0.45 * smoothstep(20.0, 24.0, abs(s)); c = mix(wood, paper, page); rough = mix(0.45, 0.95, page); }`;
// round it all: his room on the left, her doors on the right, both out of focus
const ROUND = () => canvasTex(2048, 512, (g) => {
  const half = (x0, sky) => { const l = g.createLinearGradient(0, 0, 0, 512); sky.forEach((c, i) => l.addColorStop(i / (sky.length - 1), c)); g.fillStyle = l; g.fillRect(x0, 0, 1024, 512); }; half(0, ['#3c3440', '#7a5646', '#c98a58', '#8a5a40']); half(1024, ['#8fa79c', '#c9d6c4', '#f4efdc', '#c8bfa0']);
  g.filter = 'blur(7px)'; const r = rng(3); for (let i = 0; i < 9; i++) { const x = 20 + i * 112; g.fillStyle = i % 3 === 1 ? '#ffd79a' : ['#5e4238', '#8a5c44', '#a87252'][i % 3]; g.fillRect(x, 60 + r() * 60, 92, 300); for (let j = 0; j < 5; j++) { g.fillStyle = ['#c25a4a', '#e2b46a', '#4a6a86', '#e8dcc6', '#6a8a6a'][(i + j) % 5]; if (i % 3 === 0) g.fillRect(x + 6 + j * 16, 150 + (j % 3) * 14, 13, 90); } }
  g.filter = 'blur(3px)'; for (let i = 0; i < 4; i++) { const x = 1040 + i * 254; g.fillStyle = '#fffdf2'; g.fillRect(x, 70, 232, 330); g.fillStyle = '#6a5a48'; for (let j = 0; j <= 6; j++) g.fillRect(x + j * 38, 70, 5, 330); for (let j = 0; j <= 7; j++) g.fillRect(x, 70 + j * 47, 232, 5); g.fillRect(x - 12, 40, 14, 400); } g.fillStyle = '#5c4a3a'; g.fillRect(1024, 34, 1024, 24); g.fillRect(1024, 404, 1024, 30); g.filter = 'none';
});
export function* notes(W, b0, b1) {
  const L = midline(b0, b1, { w: 4 }), A = L.mid(b0), B = L.mid(b1), len = Math.hypot(B.x - A.x, B.z - A.z), E = [(B.x - A.x) / len, (B.z - A.z) / len], RY = Math.atan2(E[0], E[1]), per = len / (b1 - b0), r = rng(8);
  const at = (b, s) => ({ x: A.x + E[0] * (b - b0) * per - E[1] * s, z: A.z + E[1] * (b - b0) * per + E[0] * s }), put = (o, b, s, ry = 0, y = 0, more = {}) => { const q = at(b, s); return W.add(o, q.x, q.z, { y, ry: RY + ry, ...more }); }, m = at((b0 + b1) / 2, 0);
  const desk = mesh(new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), groundMat(PAGE([A.x, A.z], E), { colour: 0xffffff, name: 'note page' }), 0, -0.02, 0, false); desk.receiveShadow = true; desk.name = 'notebook'; W.add(desk, m.x, m.z); way(W, b0 - 0.5, b1 + 4, { kind: 'light', tint: 0xf2b21e, inlay: false });
  const wall = mesh(new THREE.CylinderGeometry(150, 150, 110, 64, 1, true), new THREE.MeshBasicMaterial({ map: ROUND(), side: THREE.BackSide, fog: false }), 0, 0, 0, false); wall.name = 'the two rooms'; W.add(wall, m.x, m.z, { y: 38, ry: RY }); yield;
  // the telephones, in turn hers and his, a little turned in toward whoever comes along
  const Q = []; for (let b = b0 + 3.4, i = 0; b < b1 - 1.5; b += 2.9, i++) { const s = i % 2 ? 1 : -1, o = phone(i % 2, 1 + (i >> 1)); put(o, b, s < 0 ? -15.5 : 24, PI + s * 0.52, -0.2, { solid: true }); Q.push([b, o]); if (i % 3 === 2) yield; }
  for (const [b, s, ry, o] of [[b0 + 1.6, -26, 0.4, makeBooks({ seed: 3, count: 5 })], [b0 + 8, 27, -0.3, makeBooks({ seed: 6, count: 4 })], [b1 + 1, -27, 0.9, makeBooks({ seed: 9, count: 5 })]]) { o.scale.setScalar(6); put(o, b, s, ry); }
  put(cup(), b0 + 5.4, -27, 1.2); put(cup(), b1 + 3, 26, 2.4); put(rubber(), b0 + 1.8, 14.6, 0.5, 0, { solid: true }); put(rubber(), b0 + 11, -15.4, -0.7, 0, { solid: true });
  [0xe8638c, 0xf0b43a, 0x3a8a6a, 0x3c78b8, 0xd8503c, 0x8a62b0].forEach((c, i) => { const o = pencil(c), g = new THREE.Group(); o.rotation.z = PI / 2; o.position.y = 0.62; g.add(o); g.name = 'pencil'; put(g, b0 + 1 + i * 2.9, (i % 2 ? -1 : 1) * (22 + (i % 3) * 2.4), (r() - 0.5) * 1.1 + (i % 2 ? PI / 2 : -PI / 2)); }); yield;
  const air = motes(W, { colour: 0xfff2d8, seed: 4, size: 0.09 });
  for (const q of corners(b0, b1 + 0.5)) { const o = ring(W, q.x, q.z, { R: 5.5, colour: 0x8ec2ea, power: 0.5 }), p = q.ahead(2.6); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.5, p.z, 8); for (const [b, f] of Q) if (b > q.beat + 0.9 && f.userData.more()) break; }); }
  return { at, RY };
}
