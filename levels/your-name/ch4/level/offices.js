// Looking for work. He is grown up now and wears a suit; so does everybody else, and they all come the other way. The street is the real one at the foot of
// the towers in the west of Shinjuku (shared/places/avenue.js): one wall of glass runs along it with the winter sky in it, and in that glass he runs too,
// step for step with the line, one among many. Every tap sends off another application: a white sheet flies up along the glass, turns over, and comes back.
import * as THREE from 'three';
import { Kit, mesh, box, held, tween, once, canvasTex, PAINT as FLAT } from 'models/core.js';
import { corners, PI } from 'places/land.js';
import { avenue } from 'places/avenue.js';
import { taki } from 'places/duo.js';
export { AVENUELIGHT } from 'places/avenue.js';

const { sin, cos, min, max, hypot } = Math, FONT = '"Noto Serif CJK JP", "Hiragino Mincho ProN", "Yu Mincho", serif';
// the letter they all send back: thanks for the application, a few lines, a red seal
const LETTER = () => once('the letter that comes back', () => canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 46px ${FONT}`; g.fillText('選考結果のご通知', w / 2, 146); g.fillStyle = '#6d737c'; for (let i = 0; i < 2; i++) g.fillRect(w - 214 + i * 30, 52 + i * 20, 160 - i * 30, 7); g.fillRect(52, 78, 170, 9); g.fillStyle = '#7d838c'; for (let i = 0; i < 11; i++) g.fillRect(52, 220 + i * 32, i === 3 || i === 7 || i === 10 ? 230 : 408, 9); g.fillRect(w - 250, 610, 150, 9); g.fillRect(w - 250, 634, 118, 9); g.strokeStyle = 'rgba(206,48,38,.86)'; g.lineWidth = 6; g.strokeRect(w - 112, 590, 62, 62); g.lineWidth = 5; for (const [a, b, c, d] of [[-98, 606, -66, 606], [-82, 600, -82, 640], [-100, 622, -62, 622], [-98, 638, -68, 638]]) { g.beginPath(); g.moveTo(w + a, b); g.lineTo(w + c, d); g.stroke(); } }));
const SHEET = () => once('sheet of paper', () => { const g = new THREE.PlaneGeometry(1.42, 2.0, 5, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.16 * sin(y * 1.7 + 0.4) + 0.10 * sin(x * 2.6 + y * 0.9)); } g.computeVertexNormals(); return g; });
const PAPER = () => once('paper', () => new THREE.MeshStandardMaterial({ map: LETTER(), roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: LETTER(), emissiveIntensity: 0.10 }));

export function* offices(W, B0, B1, { seed = 11 } = {}) {
  const F = yield* avenue(W, B0, B1, { seed }), { at, put, len, RY, WALL, glass } = F;
  // he in the glass, and nowhere else
  { const him = taki({ look: 'suit', pose: 'run' }), o = at(0, 0); him.scale.setScalar(2.1); him.name = 'himself in the glass'; him.traverse((q) => { if (q.isMesh) q.castShadow = false; }); put(him, 0, WALL - 3.4, 0, 0, { solid: false }); glass.only(him); W.each((b, dt, t, h) => { const u = (h.x - o.x) * sin(RY) + (h.z - o.z) * cos(RY), q = at(u + 2.5, WALL - 4.9); him.position.set(q.x, 0, q.z); him.userData.step?.(b * 1.5); }); } yield;
  // the sheets: one flies up along the glass at every tap, turns over up there and comes down again further on; two small gusts of others go with it
  const pool = Array.from({ length: 16 }, () => { const o = mesh(SHEET(), PAPER(), 0, 0, 0), G = new THREE.Group(); o.name = 'an application'; o.visible = false; G.add(o); put(G, len / 2, 0, 0, 0, { solid: false }); glass.show(G); return held({ G, o, n: 0 }); });
  const fly = (s, u0, s0, T, high, out, on, spin, k) => { const n = ++s.n; s.o.visible = true; s.o.scale.setScalar(k); tween(T, (t) => { if (s.n !== n) return; const up = sin(min(1, t * 1.06) * PI) ** 0.85, q = at(u0 + on * t * (1.25 - 0.25 * t), s0 + out * up); s.G.position.set(q.x, 0.55 + high * up, q.z); s.o.rotation.set(sin(t * 7 + spin) * 0.8 - 0.3, RY + PI - 0.5 + spin * 0.6 + t * 4.2, 0.5 * sin(t * 5.3 + spin * 2)); s.o.scale.setScalar(k * min(1, (1 - t) * 9)); if (t >= 1) s.o.visible = false; }); };
  corners(B0 + 0.3, B1).forEach((q, i) => { const p = q.ahead(1.5), o = at(0, 0), u = (p.x - o.x) * sin(RY) + (p.z - o.z) * cos(RY), j = i * 37 % 10 / 10; const e = max(...[0, 4, 8, 12, 16].map((v) => F.right(u + v))) + 1.6; W.onTap(q.beat, () => { fly(pool[i * 2 % 16], u, e, 3.1, 8.5 + 3.5 * j, min(WALL - 5 - e, 4.5 + 4 * j), 19 + 6 * j, i * 1.3, 1.05); if (i % 2) fly(pool[(i * 2 + 1) % 16], u + 3, e + 1, 2.7, 5.5 + 3 * (1 - j), min(WALL - 6 - e, 4 + 5 * (1 - j)), 16, i * 2.1 + 1, 0.9); }); });
  return F;
}
