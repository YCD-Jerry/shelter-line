// The rim of the crater, at the hour that is neither day nor night. The way runs along the crest: on the left the mountain
// falls into a sea of cloud, on the right into the bowl with its tree. The sun stands dead ahead, on the line's own axis,
// so the two lines cross and cross again on its path of light. Bright: the horizon. Quiet: the bowl. One accent: the lines.
import * as THREE from 'three';
import { swardMat } from './sward.js';
import { paintedTree } from './woods.js';
import { tween, ease, held, once, glow, glowTex, Strips, strips, mesh, mat } from 'models/core.js';
import * as M from 'models/plants.js';
import { makeBoulder, makeStandingStone } from 'models/rocks.js';
import { midline, corners, sheet, CRAG, grass, ring, wave, rng, clamp, smooth, lerp, PI, TAU } from './land.js';
import { cloudSea, water } from './sky.js';
import { ranges } from './far.js';
import { shintai } from './shintai.js';
import { motes } from './air.js';
import { LIVE } from './story.js';
import { braid, pen } from './touches.js';

const B0 = 104, B1 = 140;
export function* rim(W) {
  const r = rng(31), L = midline(B0, B1, { w: 5 }), MID = 122;
  // how deep the bowl is at (x, z), and how far down the outside
  const at = (x, z) => { const q = L.loc(x, z), a = (q.r - 80) / 72, l = (q.b - MID) * 5.1 / 118, e = Math.sqrt(a * a + l * l), rough = 5 * (wave(x, z, 0.11, 2) - 0.5) + 2.4 * (wave(x, z, 0.31, 5) - 0.5); return { ...q, x, z, bowl: 1 - e * e + rough * 0.012, e, rough }; };
  // the crest is a ring; the way keeps to its level part, and beyond it the ring goes on by itself, up and down, round the bowl
  const H = (q) => { const u = Math.abs(q.r), inn = q.bowl > 0 ? -38 * smooth(q.bowl * 1.25) : 0, past = Math.max(0, (q.e - 1) * 72 - 8 - q.rough), away = smooth((u - 9.5 - q.rough * 0.5) / 26), out = q.bowl <= 0 ? -34 * smooth(past / 60) * away : 0, crown = 9 * smooth((u - 36) / 50) * Math.exp(-(((q.e - 1) * 72 - 1) ** 2) / 420) * (0.35 + 0.9 * wave(q.x, q.z, 0.055, 2) + 0.35 * wave(q.x, q.z, 0.17, 4)), lip = u > 9 && q.r < 0 ? -0.9 * smooth((u - 9.4 - q.rough * 0.6) / 1.4) : 0; return inn + out + crown + lip + (u > 9 ? 0.25 * q.rough * clamp((u - 9) / 10) : 0); };
  const y = (x, z) => H(at(x, z));
  const GOLD = new THREE.Color(0x56702f), OLIVE = new THREE.Color(0x2a4c2e), DEEP = new THREE.Color(0x35503c), ROCK = new THREE.Color(0x6a605e), WAY = new THREE.Color(0x6a7a40);
  const tone = (x, z, c) => { const q = at(x, z), s = H(q); c.copy(OLIVE).lerp(GOLD, smooth((wave(x, z, 0.16, 3) - 0.42) * 4)).lerp(DEEP, clamp(-s / 30)).lerp(WAY, 0.55 * smooth((4.5 - q.d + q.rough * 0.4) / 2.5)); const e = 3, sl = Math.abs(s - y(x + e, z)) + Math.abs(s - y(x, z + e)); return c.lerp(ROCK, smooth((sl - 3.6) / 2.2)); };
  const CB = L.bank(MID, 80), c0 = L.mid(MID), S = 360, x0 = c0.x - S / 2 - 36, z0 = c0.z - S / 2 + 36;
  sheet(W, { x0, z0, w: S, d: S, step: 2.75, h: y, tone, mat: swardMat(CRAG), name: 'crater rim' }); yield;
  const sea = cloudSea(760, { step: 6, high: 11, hole: [CB.x, CB.z, 82, 0] }); sea.material.clipping = false; W.add(sea, c0.x + 60, c0.z + 60, { y: -16 });
  ranges(W, c0.x + 40, c0.z + 40, -8, 104);
  // it is there before the hill is: whoever falls out of the chalk falls toward cloud, and the crest comes up through it
  W.each((b) => { sea.visible = b > 101.6 && b < B1 + 1.5; const t = clamp((b - 101.8) / 2.4); sea.position.y = -16 - 60 * (1 - t) ** 2; sea.material.uniforms.cO.value.w = smooth((b - 105.6) / 5); });        // (and when we stand on it the cloud sinks away on the right: the bowl) yield;

  // ---- the bowl: a round water that holds the sky, the rock and its tree standing in it
  const C = L.bank(MID + 2, 78); const pond = water(110, 110, { deep: 0x20304a, clear: 0.12, ripple: 0.02, name: 'crater pond' }); W.add(pond, C.x, C.z, { y: -37.1 });
  const rock = shintai({ seed: 2 }); rock.scale.setScalar(1.7); W.add(rock, C.x, C.z, { y: -37.6 }); yield;

  // ---- what grows on the crest: short grass on the way, long grass and pampas at the edges, against the light
  const src = [1, 2].map(k => M.makeLawn({ seed: k, width: 2.5, depth: 2.5, density: W.low ? 9 : 17 }).children[0]);
  const blade = (x, z, c, h) => tone(x, z, c, h).lerp(new THREE.Color(0xc4b04a), 0.35);
  grass(W, src, { x0: c0.x - 125, z0: c0.z - 125, w: 250, d: 250, S: 2.7, tone: blade, h: y, kinds: [[1.12, 0.8], [1.12, 2.3]], keep: (x, z) => { const q = L.loc(x, z); if (q.b < 100 || q.b > 147 || q.r < -17 || q.r > 24) return 0; return q.d < 4.6 ? 1 : 2; }, bright: 4.4 }); yield;
  const plume = [[], [], []]; for (let b = 101; b < 147; b += 0.16) for (const s of [-1, 1]) { const clump = wave(b * 7, s * 40, 0.21, 1); if (r() > smooth((clump - 0.35) * 3)) continue; const q = L.bank(b, s * (8.2 + r() * 7)), h = y(q.x, q.z); if (h < -9 || W.gap(q.x, q.z) < 2) continue; const k = 1.0 + r() * 0.5; if (!W.clear(q.x, q.z, { hw: 0.8, H: 2.1 * k, y: h })) continue; plume[Math.floor(r() * 3)].push([q.x, h - 0.05, q.z, r() * TAU, k]); }
  plume.forEach((l, i) => W.many(M.makeSilverGrass({ seed: 1 + i, colors: { blade: [0x6d6a38, 0xd0b25a], plume: [0xf2b868, 0xffe9bc] } }), l)); yield;
  // stones that came through the grass, in families: the rim is a torn edge, not a kerb
  for (const [b, s, k] of [[105.5, -10, 5], [109, 12, 4], [113.6, -11.5, 5], [117.5, 13, 3], [122.6, -12, 6], [127.2, 12.5, 5], [131.5, -11.5, 4], [135.6, 11.5, 5], [139.5, -11, 4], [143, 12, 4]]) for (let i = 0; i < k; i++) { const q = L.bank(b + (r() - 0.5) * 1.3, s + (r() - 0.5) * 5), Y = y(q.x, q.z), z = i ? 0.5 + r() * 0.6 : 1.3 + r() * 0.7; if (W.gap(q.x, q.z) > 1.6 + z && W.clear(q.x, q.z, { hw: z, H: z * 1.6, y: Y })) W.add(makeBoulder({ size: z, lies: 'moss', seed: 1 + Math.floor(r() * 5) }), q.x, q.z, { y: Y - 0.25 * z, ry: r() * TAU, solid: true }); } yield;

  // the ring goes on as a dark wooded edge against the light; the woods hang down into the bowl
  { const R8 = rng(41), T = [[], [], [], []]; for (let i = 0; i < 9000; i++) { const x = x0 + R8() * S, z = z0 + R8() * S, q = at(x, z), h = H(q), g = wave(x, z, 0.09, 3) * 0.6 + wave(x, z, 0.23, 1) * 0.4; if (Math.abs(q.r) < 26 || h < (q.r < 0 ? -9 : -30) || R8() > smooth((g - 0.36) * 5)) continue; T[Math.floor(R8() * 4)].push([x, h - 0.4, z, 0, 0.42 + R8() * 0.5]); }
    T.forEach((l, i) => W.many(i < 2 ? paintedTree('broad', i + 1, 9) : paintedTree('cedar', i - 1, 10), l, { shadow: false })); } yield;

  // the left edge is where the mountain broke: standing stone, dark against the cloud, in ragged groups
  for (const [b, k, H0] of [[106.5, 3, 4.2], [112, 2, 3.4], [116.5, 4, 5], [121, 2, 3.6], [125.5, 3, 4.6], [130, 3, 3.8], [134.5, 4, 5.2], [141, 3, 4.4]]) for (let i = 0; i < k; i++) { const q = L.bank(b + (i - k / 2) * 0.42 + r() * 0.2, -12.2 - r() * 3.6), Y = y(q.x, q.z), h = H0 * (i === 1 ? 1 : 0.5 + r() * 0.3), o = makeStandingStone({ width: 1.5 + r() * 1.1, height: h, depth: 1.3, lies: 'moss', seed: 1 + Math.floor(r() * 6) }); if (W.gap(q.x, q.z) < 2.6 || !W.clear(q.x, q.z, { hw: 1.4, H: h, y: Y - 0.6 })) continue; o.rotation.z = (r() - 0.5) * 0.3; W.add(o, q.x, q.z, { y: Y - 0.7, ry: r() * TAU, solid: true }); } yield;

  // ---- what answers: a gust goes out through the grass from the corner and takes the seeds with it
  const air = motes(W, { b0: B0, b1: B1, colour: 0xffd9a0, seed: 4 });
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: q.beat < 118 ? 0xffb35e : 0xffe0b0, power: 0.55, y: 0.06 }), p = q.ahead(2, 0); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 22); }); }
  // where the two lines cross, the light gathers for a moment
  for (let b = 118; b < 135; b += 2) { const p = L.mid(b), q = corners(0, 0) && W.side(b, 0, 0), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd7a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(b === 118 ? 12 : 7); g.name = 'meeting light'; W.add(g, q.x, q.z, { y: 0.9 }); const o = ring(W, q.x, q.z, { R: b === 118 ? 20 : 9, colour: 0xfff0d0, power: b === 118 ? 1.1 : 0.7, y: 0.05, secs: b === 118 ? 2.4 : 1.4 }); W.at(b, () => { o.go(); tween(1.2, t => { g.material.opacity = 0.55 * (1 - t) ** 2 * Math.min(1, t * 12); }); air.burst(q.x, 0.5, q.z, b === 118 ? 60 : 26); }); }
  // it does not say goodbye: it is there, and in the middle of a step it is not
  braid(W, 118, 135.35); { const q = W.side(138.3, 0, -3.4), p = pen(y(q.x, q.z)), o = ring(W, q.x, q.z, { R: 4, y: y(q.x, q.z) + 0.1, colour: 0xcfe0ff, power: 0.8 }), l = W.lamp(q.x, q.z, { colour: 0xbcd4ff, reach: 5, on: false }); p.scale.setScalar(1.35); W.add(p, q.x, q.z); W.at(135.9, () => { p.userData.fall(); tween(0.01, () => { o.go(); l.light(0.6); }, 0.8); }); }
  const end = LIVE[0].pts.at(-1), start = LIVE[0].pts.at(-2); W.at(135.5, () => { for (let i = 0; i <= 8; i++) { const k = i / 8; air.burst(start.x + (end.x - start.x) * k, 0.5, start.z + (end.z - start.z) * k, 16); } });
  // its light stays a little longer than it does: it comes loose from where the line lay, and goes up among the stars
  { const R7 = rng(77), G = Array.from({ length: 26 }, (_, i) => { const k = i / 25, g = glow(0x5aa8ff, 1.5, 1); g.name = 'what is left'; g.material.opacity = 0; g.material.fog = false; g.userData.hangs = 'light'; W.add(g, start.x + (end.x - start.x) * k, start.z + (end.z - start.z) * k, { y: 0.5 }); return { g, k, a: R7() * TAU, v: 0.7 + R7() * 0.9, x: g.position.x, z: g.position.z }; });
    W.each((b, dt, t) => { const on = b > 135.4 && b < 141; for (const o of G) { o.g.visible = on; if (!on) continue; const s = Math.max(0, b - 135.5 - o.k * 0.5), up = 0.5 + o.v * s * (0.7 + 0.75 * s), on2 = 5.1 * s * smooth(s / 1.2) + 1.2 * s; o.g.position.set(o.x + Math.sin(o.a + s * 0.7) * 1.5 * s + on2, up, o.z + Math.cos(o.a * 1.7 + s * 0.6) * 1.5 * s + on2); o.g.scale.setScalar((1.5 - 0.85 * smooth(s / 1.6)) * (0.9 + 0.2 * Math.sin(t * 5 + o.a))); o.g.material.opacity = 0.95 * smooth((b - 135.45) / 0.25) * (1 - smooth((b - 138.4) / 2)); } }); }
}
