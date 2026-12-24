// Looking for work: a street of glass. One wall of panes runs the whole length of it, the sky in the upper floors, and behind
// the lowest one the same street once more, dimmer: he walks there too. Everybody wears the same black suit and comes the
// other way. Every tap sends off another application: a white sheet flies up along the glass, turns over, and comes back.
import * as THREE from 'three';
import { Kit, craft, mesh, box, held, tween, once, rng, METAL, PAINT as FLAT } from 'models/core.js';
import { makeTree } from 'models/plants.js';
import { groundMat } from 'engine/ground.js';
import { corners, ring, PI, TAU } from 'places/land.js';
import { frame } from 'places/tokyoparts.js';
import { PAVING, towers, glassMat } from 'places/city.js';
import { crowd } from 'places/folk.js';
import { taki } from 'places/duo.js';
import { way } from 'places/way.js';

export function* offices(W, B0, B1, { seed = 11 } = {}) {
  const r = rng(seed), F = frame(W, B0, B1, { room: 3, least: 7 }), { at, put, len, RY, left, right } = F; let FAR = 0, NEAR = 0; for (let u = -60; u < len + 60; u += 3) { FAR = Math.max(FAR, right(u)); NEAR = Math.max(NEAR, left(u)); }
  const WALL = FAR + 6.5, A = -110, Z = len + 130, LONG = Z - A, MID = (A + Z) / 2, H = 54, LOW = 7.4;
  const flat = (u, s, w, l, y, m, name) => { const o = mesh(new THREE.PlaneGeometry(w, l).rotateX(-PI / 2), m, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return put(o, u, s, y); }, pave = groundMat(PAVING, { colour: 0xb4b9be, name: 'office paving' }); flat(MID, (WALL - 90) / 2, WALL + 90, LONG, 0, pave, 'pavement'); way(W, B0, B1, { kind: 'city', y: 0.03 });
  // the wall of glass: upper floors that hold the sky; at the foot a pane one can look through
  const g = new THREE.Group(), k = new Kit(4); g.name = 'the glass'; g.add(mesh(new THREE.BoxGeometry(LONG, H - LOW, 20), glassMat(0x3f6484, 0.9), 0, LOW + (H - LOW) / 2, -10.2, false)); for (let y = LOW; y <= H; y += 5.2) k.add(box(LONG, 0.24, 0.3, 0.02), 0xcfd8de, METAL, 0, y, 0.02); k.add(box(LONG, 0.8, 1.5, 0.03), 0xdfe5e8, METAL, 0, LOW - 0.1, 0.4);
  for (let x = -LONG / 2; x <= LONG / 2; x += 4.6) { k.add(box(0.14, H, 0.24, 0.02), 0xc2ccd4, METAL, x, H / 2, 0.02); } g.add(craft(k.geo(0)));
  { const f = mesh(new THREE.PlaneGeometry(LONG, 26).rotateX(-PI / 2), groundMat(PAVING, { colour: 0x7f8c98, name: 'the floor in the glass' }), 0, 0.02, -13, false), b = mesh(new THREE.PlaneGeometry(LONG, LOW), new THREE.MeshBasicMaterial({ color: 0x9db4c6 }), 0, LOW / 2, -19, false), p = mesh(new THREE.PlaneGeometry(LONG, LOW), new THREE.MeshBasicMaterial({ color: 0x5c7c98, transparent: true, opacity: 0.42, depthWrite: false }), 0, LOW / 2, 0.0, false); f.name = 'the floor in the glass'; b.name = 'behind the glass'; p.name = 'the lowest pane'; g.add(f, b, p); } put(g, MID, WALL, 0, PI / 2); yield;
  // the other side of the street and its end: more of them, pale and dark by turns
  const T = [], own = []; for (let u = A; u < Z; u += 26) { const q = at(u, -NEAR - 34 - r() * 8); T.push([q.x, q.z, 22, 20, 40 + r() * 36, RY]); } for (let i = 0; i < 26; i++) { const q = at(Z + 10 + r() * 150, (r() - 0.62) * 170); T.push([q.x, q.z, 18 + r() * 12, 18 + r() * 8, 46 + r() * 70, RY]); } [[WALL + 26, 96], [-6, 118], [-34, 84]].forEach(([s, h], i) => { const q = at(Z + 34 + i * 26, s); own.push([q.x, 0, q.z, 26, h, 24, RY, [0x59636f, 0xdcd8ce, 0xb9c8d6][i], 5 + i, 0]); }); towers(W, T, { lit: 0.06, seed, shadow: false, name: 'offices' }); towers(W, [], { list: own, lit: 0.06, seed: 2, shadow: false, name: 'offices at the end' });
  { const L = []; for (let u = -44; u < len + 90; u += 15) { const s = -NEAR - 2.5, q = at(u, s); if (W.gap(q.x, q.z) > 2.6 && W.clear(q.x, q.z, { hw: 2, H: 7, low: 2.4 })) L.push([q.x, 0, q.z, r() * TAU, 0.95]); } W.many(makeTree({ seed: 4, height: 6.6, leaf: 0x6f9a58, far: true }), L); } yield;
  // everybody else: black suit, white shirt, a black bag, all of them against him; and the same people again in the glass
  { const L = [], M = [], who = (u, s) => { const q = at(u, s); if (W.gap(q.x, q.z) < 2.0 || L.some((f) => Math.hypot(f[0] - q.x, f[1] - q.z) < 1.5)) return; const man = r() < 0.6, own = { who: man ? 'officeM' : 'officeF', a: man ? 0x34363f : 0x3a3a44, b: man ? 0x2f4468 : 0, print: 0, pose: 'walk', ph: r() }, size = 0.84 + r() * 0.08; L.push([q.x, q.z, RY + PI, 0.8, size, own]); if (s > 2) { const m = at(u, 2 * WALL - s); M.push([m.x, m.z, RY + PI, 0.8, size, own]); } };
    for (let i = 0; i < 260 && L.length < 74; i++) { const u = -16 + r() * (len + 74), e = r() < 0.72 ? 1 : -1; who(u, e > 0 ? right(u) + 0.6 + r() * (WALL - right(u) - 1.6) : -left(u) - 0.8 - r() * 5); } crowd(W, L, { seed, wear: 'office' }); crowd(W, M.slice(0, 40), { seed: seed + 1, wear: 'office', fine: 0 }); }
  // and he in the glass, step for step with the line
  { const him = taki({ look: 'suit', pose: 'run' }); him.scale.setScalar(2.1); him.name = 'himself in the glass'; him.traverse((o) => { if (o.isMesh) o.castShadow = false; }); put(him, 0, WALL + 5); const o = at(0, 0); W.each((b, dt, t, h) => { const u = (h.x - o.x) * Math.sin(RY) + (h.z - o.z) * Math.cos(RY), q = at(u, WALL + 4.2); him.position.set(q.x, 0, q.z); him.visible = b > B0 - 1 && b < B1 + 1; him.userData.step?.(b * 1.5); }); } yield;
  // the sheets: ten of them, one after the other
  const sheets = Array.from({ length: 10 }, () => { const o = mesh(once('cv', () => { const G = new Kit(1); G.add(box(1.5, 2.05, 0.03, 0.01), 0xffffff, FLAT, 0, 0, 0); G.add(box(0.36, 0.46, 0.02, 0.005), 0x7c8fa4, FLAT, 0.42, 0.62, 0.02); for (let i = 0; i < 7; i++) G.add(box(i < 2 ? 0.6 : 1.15, 0.05, 0.02, 0.005), 0x8b949e, FLAT, i < 2 ? -0.3 : 0, 0.72 - i * 0.2, 0.02); return G.geo(0); }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.15 }), 0, 0, 0, false); o.name = 'an application'; o.visible = false; const G = new THREE.Group(); G.add(o); put(G, len / 2, 0); return held({ g: G, o, on: false }); });
  corners(B0 + 0.3, B1).forEach((q, i) => { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffffff, power: 0.7, y: 0.05 }), s = sheets[i % 10], p = q.ahead(1.5), side = 0.6 + (i * 37 % 10) / 14; W.onTap(q.beat, () => { o.go(); s.o.visible = true; tween(3.0, (t) => { const up = Math.sin(Math.min(1, t * 1.15) * PI), f = t * 7; s.g.position.set(p.x + Math.sin(RY) * f - Math.cos(RY) * side * 8 * up, 0.4 + 10.5 * up, p.z + Math.cos(RY) * f + Math.sin(RY) * side * 8 * up); s.o.rotation.set(Math.sin(t * 8 + i) * 0.7, RY - PI / 2 + t * 5, 0.4 * Math.sin(t * 6)); if (t >= 1) s.o.visible = false; }); }); });
  return { at, len, WALL };
}
