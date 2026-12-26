// Looking for work. He is grown up now and wears a suit; so does everybody else, and they all come the other way. The street is the real one at the foot of
// the towers in the west of Shinjuku (shared/places/avenue.js): one wall of glass runs along it with the winter sky in it, and in that glass he runs too,
// step for step with the line, one among many. Every tap sends off another application: a white sheet flies up along the glass, turns over, and comes back.
import * as THREE from 'three';
import { Kit, mesh, box, held, tween, once, canvasTex, PAINT as FLAT } from 'models/core.js';
import { corners, PI } from 'places/land.js';
import { avenue } from 'places/avenue.js';
import { LIFE } from 'places/size.js';
import { taki } from 'places/duo.js';
export { AVENUELIGHT } from 'places/avenue.js';

const { sin, cos, min, max, hypot, exp } = Math, FONT = '"Noto Serif CJK JP", "Hiragino Mincho ProN", "Yu Mincho", serif';
// the letter they all send back: thanks for the application, a few lines, a red seal
const LETTER = () => once('the letter that comes back', () => canvasTex(512, 720, (g, w, h) => { g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 46px ${FONT}`; g.fillText('選考結果のご通知', w / 2, 146); g.fillStyle = '#6d737c'; for (let i = 0; i < 2; i++) g.fillRect(w - 214 + i * 30, 52 + i * 20, 160 - i * 30, 7); g.fillRect(52, 78, 170, 9); g.fillStyle = '#7d838c'; for (let i = 0; i < 11; i++) g.fillRect(52, 220 + i * 32, i === 3 || i === 7 || i === 10 ? 230 : 408, 9); g.fillRect(w - 250, 610, 150, 9); g.fillRect(w - 250, 634, 118, 9); g.strokeStyle = 'rgba(206,48,38,.86)'; g.lineWidth = 6; g.strokeRect(w - 112, 590, 62, 62); g.lineWidth = 5; for (const [a, b, c, d] of [[-98, 606, -66, 606], [-82, 600, -82, 640], [-100, 622, -62, 622], [-98, 638, -68, 638]]) { g.beginPath(); g.moveTo(w + a, b); g.lineTo(w + c, d); g.stroke(); } }));
const SHEET = () => once('sheet of paper', () => { const g = new THREE.PlaneGeometry(1.42, 2.0, 5, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.16 * sin(y * 1.7 + 0.4) + 0.10 * sin(x * 2.6 + y * 0.9)); } g.computeVertexNormals(); return g; });
// (printed on both sides: from behind it would else be writing the wrong way round)
const PAPER = () => once('paper', () => { const m = new THREE.MeshStandardMaterial({ map: LETTER(), roughness: 0.85, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: LETTER(), emissiveIntensity: 0.10 }), side = 'vec2(gl_FrontFacing ? vMapUv.x : 1.0 - vMapUv.x, vMapUv.y)'; m.customProgramCacheKey = () => 'a letter'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec4 print_ = texture2D(map, ${side}); diffuseColor *= print_;`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= print_.rgb;'); }; return m; });

export function* offices(W, B0, B1, { seed = 11 } = {}) {
  const F = yield* avenue(W, B0, B1, { seed }), { at, put, len, RY, WALL, glass } = F;
  // he in the glass, and nowhere else
  { const him = taki({ look: 'suit', pose: 'run' }), o = at(0, 0); him.scale.setScalar(LIFE); him.name = 'himself in the glass'; him.traverse((q) => { if (q.isMesh) q.castShadow = false; }); put(him, 0, WALL - 3.4, 0, 0, { solid: false }); glass.only(him); W.each((b, dt, t, h) => { const u = (h.x - o.x) * sin(RY) + (h.z - o.z) * cos(RY), q = at(u + 2.5, WALL - 4.9); him.position.set(q.x, 0, q.z); him.userData.ran(u); }); } yield;
  // the sheets: one flies up along the glass at every tap, turns over up there and comes down again further on; two small gusts of others go with it
  const pool = Array.from({ length: 16 }, () => { const o = mesh(SHEET(), PAPER(), 0, 0, 0), G = new THREE.Group(); o.name = 'an application'; o.visible = false; G.add(o); put(G, len / 2, 0, 0, 0, { solid: false }); glass.show(G); return held({ G, o, n: 0, x: 0, y: 0, z: 0 }); });
  const room = (u) => WALL - 5.2 - 8.6 * max(...F.trees.map(([a]) => exp(-(((u - a) / 6.4) ** 4))));      // (how far towards the glass there is air: round the boughs of each tree, not through them)
  const apart = (s) => { let { x, y, z } = s; for (const v of pool) { if (v === s || !v.o.visible) continue; const a = s.x - v.x, b = s.y - v.y, c = s.z - v.z, d = hypot(a, b, c) || 0.01, k = max(0, 2.6 - d) * 0.55 / d; x += a * k; y += b * k; z += c * k; } s.G.position.set(x, max(0.55, y), z); };      // (no sheet goes through another)
  const fly = (s, u0, s0, T, high, out, on, spin, k) => { const n = ++s.n; s.o.visible = true; s.o.scale.setScalar(k); tween(T, (t) => { if (s.n !== n) return; const up = sin(min(1, t * 1.06) * PI) ** 0.85, u = u0 + on * t * (1.25 - 0.25 * t), q = at(u, s0 + min(out, max(0.3, room(u) - s0)) * up); s.x = q.x; s.y = 0.55 + high * up; s.z = q.z; apart(s); s.o.rotation.set(sin(t * 7 + spin) * 0.8 - 0.3, RY + PI - 0.5 + spin * 0.6 + t * 4.2, 0.5 * sin(t * 5.3 + spin * 2)); s.o.scale.setScalar(k * min(1, (1 - t) * 9)); if (t >= 1) s.o.visible = false; }); };
  corners(B0 + 0.3, B1).forEach((q, i) => { const p = q.ahead(1.5), o = at(0, 0), u = (p.x - o.x) * sin(RY) + (p.z - o.z) * cos(RY), j = i * 37 % 10 / 10; const e = max(...[0, 4, 8, 12, 16].map((v) => F.right(u + v))) + 1.6; W.onTap(q.beat, () => { fly(pool[i * 2 % 16], u, e, 3.1, [13.4, 10.9, 8.4, 6.0][i % 4], [2.4, 4.6, 6.8, 9][i % 4], 22, i * 1.3, 1.05); if (i % 2) fly(pool[(i * 2 + 1) % 16], u - 2.5, e + 0.2, 2.7, 4.8 + 0.5 * j, 0.8, 9, i * 2.1 + 1, 0.9); }); });
  return F;
}
