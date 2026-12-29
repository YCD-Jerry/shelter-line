// Two hands held out to each other, his from a crossing, over the last white bar, hers from the grass, the kerb between
// them, at the height of their eyes with the sky behind them, and from far enough. Nobody taps: the line goes on, straight past them.
import * as THREE from 'three';
import { mesh, rbox, held } from 'models/core.js';
import { mitsuha, taki } from 'places/duo.js';
import { silhouette } from 'places/silhouette.js';
import { groundMat } from 'engine/ground.js';
import { sheet, grass, midline, corners, wave, smooth, PI } from 'places/land.js';
import { stretch } from 'places/stretch.js';
import { damp } from 'places/damp.js';
import { swardMat } from 'places/sward.js';
import { way } from 'places/way.js';
import { horizon } from 'places/horizon.js';
import { belt } from 'places/far.js';

// the tar of an old crossing: stones in it, cracks, a strip laid later, bars of paint worn by wheels, the line along the kerb. u: metres on from the middle of the change, v: across
const WORN = (m) => `{ vec2 D = vec2(${m.dx.toFixed(5)}, ${m.dz.toFixed(5)}), o = vGp.xz - vec2(${m.x.toFixed(3)}, ${m.z.toFixed(3)}); float u = dot(o, D), v = dot(o, vec2(D.y, -D.x)), fw = max(fwidth(u), 0.004);
  float n = gN(p * 3.0) * 0.4 + gN(p * 11.0) * 0.6 * fine + 0.3 * (1.0 - fine), grit = gN(p * 24.0) * fine + 0.5 * (1.0 - fine); c *= (0.84 + 0.26 * n) * (0.92 + 0.16 * gN(p * 0.13)) * (0.88 + 0.24 * grit);
  float later = smoothstep(0.03, 0.0, abs(u + 21.0 + 0.12 * gN(p * 0.8)) - 1.7); c *= mix(1.0, 0.86, later); c *= mix(1.0, 0.62, smoothstep(0.05 + fw, 0.02, abs(abs(u + 21.0 + 0.12 * gN(p * 0.8)) - 1.72)));
  vec2 w = p + 1.6 * vec2(gN(p * 0.55), gN(p * 0.55 + 31.0)); float k1 = abs(gN(w * 0.16 + 5.0) - 0.5), k2 = abs(gN(w * 0.42 + 47.0) - 0.5), wide = 0.0016 + 0.35 * fw * 0.16; c *= 1.0 - 0.55 * smoothstep(wide * 1.6, wide * 0.5, k1) * smoothstep(0.42, 0.55, gN(p * 0.09 + 3.0)) - 0.35 * smoothstep(wide * 2.2, wide * 0.7, k2) * smoothstep(0.55, 0.66, gN(p * 0.12 + 13.0));
  float q = mod(u + 46.0 + 1.3, 2.6) - 1.3, bar = smoothstep(0.675 + fw * 0.7, 0.675 - fw * 0.7, abs(q)) * step(-46.8, u) * step(u, -3.0) * smoothstep(17.0 + fw, 17.0 - fw, abs(v)), side = smoothstep(0.16 + fw, 0.16 - fw, abs(u + 1.75)) * smoothstep(19.0 - fw, 19.0 + fw, abs(v));
  float gone = smoothstep(0.52, 0.80, 0.55 * gN(p * 1.3 + 11.0) + 0.45 * gN(p * 6.5)) * 0.42 * mix(0.6, 1.0, fine) + 0.25 * smoothstep(0.62, 0.9, grit) * fine, on = max(bar, side) * (1.0 - gone); c = mix(c, vec3(0.90, 0.915, 0.93) * (0.93 + 0.07 * n), on * 0.96); rough = mix(0.85, 0.62, on); }`;

// the meadow as far as one sees: long grass and short, the wind going over it in bands, flowers that stand together. Near by it is what grows there, far off a colour
const WIDE = `{ float d = length(vViewPosition), off = smoothstep(16.0, 70.0, d), l = gN(p * 0.020 + 3.0), y = gN(p * 0.034 + 60.0); c = mix(c, c * vec3(0.52, 0.74, 0.78), smoothstep(0.46, 0.64, l) * 0.75); c = mix(c, c * vec3(1.42, 1.10, 0.72), smoothstep(0.52, 0.72, y) * 0.8);
  c *= 0.80 + 0.40 * gN(vec2(dot(p, vec2(0.8, 0.6)) * 0.085, dot(p, vec2(-0.6, 0.8)) * 0.022)); float s1 = gN(p * 3.1), s2 = gN(p * 7.3 + 9.0);
  float w = smoothstep(0.58, 0.72, gN(p * 0.055 + 90.0) + 0.12 * (s1 - 0.5)), r = smoothstep(0.60, 0.73, gN(p * 0.047 + 190.0) + 0.12 * (s1 - 0.5)); c = mix(c, vec3(0.92, 0.93, 0.88), w * off * mix(smoothstep(0.50, 0.70, s2) * 0.8, 0.42, smoothstep(60.0, 150.0, d))); c = mix(c, vec3(0.90, 0.50, 0.68), r * off * mix(smoothstep(0.48, 0.68, s2) * 0.8, 0.40, smoothstep(60.0, 150.0, d))); }`;
const BIG = 3.0;      // (a little larger than people are here: seen from above one is short)
export function* hands(W, B0, B1) {
  const TURN = B0 + 3.1, L = midline(B0, B1, { w: 4 }), m = L.mid(TURN), S = 120, side = (x, z) => (x - m.x) * m.dx + (z - m.z) * m.dz;        // side: before (< 0) and after the middle
  const road = mesh(new THREE.PlaneGeometry(1600, 90).rotateX(-PI / 2), damp(groundMat(WORN(m), { colour: 0x7c828c, name: 'crossing, worn' }), held({ value: 0.6 }), { dry: 1, rim: 0.4, clear: 0.55, size: 0.45 }), 0, 0, 0, false); road.receiveShadow = true; road.name = 'crossing'; W.add(road, m.x - m.dx * 45, m.z - m.dz * 45, { ry: Math.atan2(m.dx, m.dz) });
  // (the kerb: one stone beside the other, each laid a little its own way; far off a plain band)
  const RY = Math.atan2(m.dx, m.dz), GREY = new THREE.MeshStandardMaterial({ color: 0xc8c4bc, roughness: 0.9 }), stone = mesh(rbox(1.94, 0.34, 0.8, 0.05), GREY, 0, 0, 0, false), K = []; stone.name = 'kerb'; stone.receiveShadow = true;
  for (let v = -70; v <= 70; v += 2) K.push([m.x - m.dx * 0.4 + m.dz * v, -0.1 + 0.012 * wave(v, 3, 0.9, 2), m.z - m.dz * 0.4 - m.dx * v, RY + 0.012 * (wave(v, 8, 1.3, 5) - 0.5), 1]); W.many(stone, K, { shadow: false });
  for (const e of [-1, 1]) { const o = mesh(new THREE.BoxGeometry(700, 0.3, 0.8), GREY, 0, 0, 0, false); o.name = 'kerb'; W.add(o, m.x - m.dx * 0.4 + e * m.dz * 421, m.z - m.dz * 0.4 - e * m.dx * 421, { y: -0.1, ry: RY }); } yield;
  const C = [0x8abf4c, 0x5f9e44, 0xb8d468].map(c => new THREE.Color(c)), out = (x, z) => 1 - smooth((Math.hypot(x - m.x, z - m.z) - 50) / 50), tone = (x, z, c) => c.copy(C[0]).lerp(C[1], smooth((wave(x, z, 0.11, 4) - 0.5) * 4) * out(x, z)).lerp(C[2], smooth((wave(x, z, 0.07, 1) - 0.5) * 4) * out(x, z)), H = (x, z) => side(x, z) < 0 ? -0.6 : 0.02;
  sheet(W, { x0: m.x - S, z0: m.z - S, w: 2 * S, d: 2 * S, step: 1.5, h: H, tone, mat: swardMat(WIDE), name: 'grass', hole: (x, z) => side(x, z) < -1 }); way(W, B0 - 1.2, TURN, { kind: 'city' }); way(W, TURN, B1 + 1, { kind: 'earth' });
  grass(W, { x0: m.x - 60, z0: m.z - 60, w: 120, d: 120, tone, kinds: ['turf', 'low'], keep: (x, z) => side(x, z) < 1 || W.gap(x, z) < 1.1 || L.off(x, z) > 24 + 30 * wave(x, z, 0.35, 21) ? 0 : wave(x, z, 0.2, 9) > 0.48 ? 2 : 1 }); yield;
  { const G = new THREE.PlaneGeometry(1600, 800).rotateX(-PI / 2); G.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => C[0].toArray()), 3)); const far = mesh(G, swardMat(WIDE), 0, 0, 0, false); far.receiveShadow = false; far.name = 'the meadow further off'; W.add(far, m.x + m.dx * 402, m.z + m.dz * 402, { y: -0.12, ry: Math.atan2(m.dx, m.dz) }); }
  belt(W, m.x, m.z, -0.4, B0, B1, { R: 360, tall: 15, seed: 3, wood: 0.62, haze: 0.30, cut: [m.dx, m.dz, 14] }); belt(W, m.x, m.z, -0.4, B0, B1, { R: 210, tall: 9, seed: 8, wood: 0.2, haze: 0.14, cut: [m.dx, m.dz, 30] }); horizon(W, m.x, m.z, 6, B0, B1, { round: true, turn: 0.9 });
  // the two of them stand small beside the way (Jerry, 26 Dec: no faces and no hands before the lens), he at the end of the crossing, she where
  // the grass begins, a hand held out to each other over the kerb; the late sun is behind them and lays their shadows toward the way
  for (const [o, d] of [[taki({ look: 'uniform', pose: 'reach' }), -0.62], [mitsuha({ look: 'uniform', pose: 'reach' }), 0.62]]) {
    silhouette(o, { dark: 0x10183a, pale: 0x34486c, edge: 0xfff0d0, k: 0.5, own: 0.55 }); o.scale.setScalar(BIG); o.userData.level(0, BIG); W.add(o, 0, 0, { ry: Math.atan2(m.dx, m.dz) + (d < 0 ? 0 : PI) });
    W.each((b) => { o.visible = b > B0 - 1 && b < B1 + 0.5; const off = innerWidth > innerHeight ? 8.5 : 5.6; o.position.set(m.x + m.dx * (d * BIG - 0.4) - m.dz * off, 0, m.z + m.dz * (d * BIG - 0.4) + m.dx * off); }); }
  { const lit = stretch(W, B0, B1, { colour: 0xffffff, power: 0.8, half: 0.5 }); for (const q of corners(B0, B1)) W.onTap(q.beat, () => lit.go(q)); } yield;
}
