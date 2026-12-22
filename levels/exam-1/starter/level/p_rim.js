// The rim of the crater, at the hour that is neither day nor night. The way runs along the crest: on the left the mountain
// falls into a sea of cloud, on the right into the bowl with its tree. The sun stands dead ahead, on the line's own axis,
// so the two lines cross and cross again on its path of light. Bright: the horizon. Quiet: the bowl. One accent: the lines.
import * as THREE from 'three';
import { tween, ease, held, once, glowTex, Strips, strips, mesh, mat } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeBoulder, makeCairn } from 'models/rocks.js';
import { PAINT } from '../engine/ground.js';
import { midline, corners, sheet, grass, ring, wave, rng, clamp, smooth, lerp, PI, TAU } from './land.js';
import { cloudSea, water } from './sky.js';
import { shintai } from './shintai.js';
import { motes } from './air.js';

const B0 = 104, B1 = 140;
export function* rim(W) {
  const r = rng(31), L = midline(B0, B1, { w: 5 }), MID = 122;
  // how deep the bowl is at (x, z), and how far down the outside
  const at = (x, z) => { const q = L.loc(x, z), a = (q.r - 104) / 100, l = (q.b - MID) * 5.1 / 150, bowl = 1 - a * a - l * l, rough = 5 * (wave(x, z, 0.11, 2) - 0.5) + 2.4 * (wave(x, z, 0.31, 5) - 0.5); return { ...q, bowl: bowl + rough * 0.012, rough }; };
  const H = (q) => { const inn = q.bowl > 0 ? -38 * smooth(q.bowl * 1.5) : 0, far = q.r > 180 ? 6 * smooth((q.r - 180) / 40) : 0, l = -q.r - 9.5 - q.rough * 0.7, out = l > 0 ? -26 * smooth(l / 34) - 0.7 * Math.min(1, l) : 0, side = q.bowl <= 0 && q.r > 12 && q.r < 180 ? -8 * smooth((q.r - 12) / 60) : 0; return inn + out + far + side + (Math.abs(q.r) > 9 ? 0.25 * q.rough * clamp((Math.abs(q.r) - 9) / 10) : 0); };
  const y = (x, z) => H(at(x, z));
  const GOLD = new THREE.Color(0xb39a4a), OLIVE = new THREE.Color(0x5e6b3a), DEEP = new THREE.Color(0x3f5a48), ROCK = new THREE.Color(0x7a6a68), WAY = new THREE.Color(0xc9ad62);
  const tone = (x, z, c) => { const q = at(x, z), s = H(q); c.copy(OLIVE).lerp(GOLD, smooth((wave(x, z, 0.16, 3) - 0.42) * 4)).lerp(DEEP, clamp(-s / 30)).lerp(WAY, 0.7 * smooth((4.5 - q.d + q.rough * 0.4) / 2.5)); const e = 3, sl = Math.abs(s - y(x + e, z)) + Math.abs(s - y(x, z + e)); return c.lerp(ROCK, smooth((sl - 3.6) / 2.2)); };
  const c0 = L.mid(MID), S = 330, x0 = c0.x - S / 2 - 20, z0 = c0.z - S / 2 + 20;
  sheet(W, { x0, z0, w: S, d: S, step: 2.75, h: y, tone, paint: PAINT.grass, name: 'crater rim' }); yield;
  const sea = cloudSea(760, { step: 6, high: 11 }); W.add(sea, c0.x + 60, c0.z + 60, { y: -17 }); yield;

  // ---- the bowl: a round water that holds the sky, the rock and its tree standing in it
  const C = L.bank(MID + 4, 84); const pond = water(110, 110, { deep: 0x20304a, clear: 0.12, ripple: 0.02, name: 'crater pond' }); W.add(pond, C.x, C.z, { y: -37.1 });
  const rock = shintai({ seed: 2 }); rock.scale.setScalar(1.7); W.add(rock, C.x, C.z, { y: -37.6 }); yield;

  // ---- what grows on the crest: short grass on the way, long grass and pampas at the edges, against the light
  const src = [1, 2].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 17 }).children[0]);
  grass(W, src, { x0: x0 + 60, z0: z0 + 60, w: S - 110, d: S - 110, tone, h: y, kinds: [[1.5, 0.7], [1.5, 2.1]], keep: (x, z) => { const q = L.loc(x, z); if (q.b < 100 || q.b > 147 || q.r < -17 || q.r > 24) return 0; return q.d < 4.6 ? 1 : 2; }, bright: 2.5 }); yield;
  const plume = [[], [], []]; for (let b = 101; b < 147; b += 0.16) for (const s of [-1, 1]) { const clump = wave(b * 7, s * 40, 0.21, 1); if (r() > smooth((clump - 0.35) * 3)) continue; const q = L.bank(b, s * (8.2 + r() * 7)), h = y(q.x, q.z); if (h < -9 || W.gap(q.x, q.z) < 2) continue; const k = 1.0 + r() * 0.5; if (!W.clear(q.x, q.z, { hw: 0.8, H: 2.1 * k, y: h })) continue; plume[Math.floor(r() * 3)].push([q.x, h - 0.05, q.z, r() * TAU, k]); }
  plume.forEach((l, i) => W.many(M.makeSilverGrass({ seed: 1 + i }), l)); yield;
  // stones that came through the grass, in families: the rim is a torn edge, not a kerb
  for (const [b, s, k] of [[105.5, -10, 5], [109, 12, 4], [113.6, -11.5, 5], [117.5, 13, 3], [122.6, -12, 6], [127.2, 12.5, 5], [131.5, -11.5, 4], [135.6, 11.5, 5], [139.5, -11, 4], [143, 12, 4]]) for (let i = 0; i < k; i++) { const q = L.bank(b + (r() - 0.5) * 1.3, s + (r() - 0.5) * 5), Y = y(q.x, q.z), z = i ? 0.5 + r() * 0.6 : 1.3 + r() * 0.7; if (W.gap(q.x, q.z) > 1.6 + z && W.clear(q.x, q.z, { hw: z, H: z * 1.6, y: Y })) W.add(makeBoulder({ size: z, lies: 'moss', seed: 1 + Math.floor(r() * 5) }), q.x, q.z, { y: Y - 0.25 * z, ry: r() * TAU, solid: true }); } yield;

  // ---- what answers: a gust goes out through the grass from the corner and takes the seeds with it
  const air = motes(W, { b0: B0, b1: B1, colour: 0xffd9a0, seed: 4 });
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: q.beat < 118 ? 0xffb35e : 0xffe0b0, power: 0.55, y: 0.06 }), p = q.ahead(2, 0); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 22); }); }
  // where the two lines cross, the light gathers for a moment
  for (let b = 118; b < 135; b += 2) { const p = L.mid(b), q = corners(0, 0) && W.side(b, 0, 0), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd7a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(b === 118 ? 16 : 9); g.name = 'meeting light'; W.add(g, q.x, q.z, { y: 0.9 }); const o = ring(W, q.x, q.z, { R: b === 118 ? 20 : 9, colour: 0xfff0d0, power: b === 118 ? 1.1 : 0.7, y: 0.05, secs: b === 118 ? 2.4 : 1.4 }); W.at(b, () => { o.go(); tween(1.2, t => { g.material.opacity = 0.75 * (1 - t) ** 2 * Math.min(1, t * 12); }); air.burst(q.x, 0.5, q.z, b === 118 ? 60 : 26); }); }
}
