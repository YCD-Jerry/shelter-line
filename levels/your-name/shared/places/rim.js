// The rim of the crater: a ridge of bare brown rock above the clouds. The way runs along the crest. On the left the mountain
// goes down in gullies into a sea of cloud, on the right into the bowl, green at the bottom, water winding round the rock
// with the tree. The sun stands straight ahead. Nothing grows up here: heaped stones to both sides are the edge.
//
//   yield* rim(W, b0, b1, { tree, rain })     tree: which beat the rock with the tree lies beside (the middle)     rain: true
//   The hour comes from the light: gold, twilight, afterglow, festival; with rain: mist (lights.js). Any length: a longer stay, a longer bowl.
//   Gives back { L, H(x, z), C, sea }: L.bank(b, r) for things of your own, how high the ground, where the tree is, the clouds
import * as THREE from 'three';
import { mesh, once, held } from 'models/core.js';
import { crackGeo, rockFinish } from 'models/rocks.js';
import { own, sheet, ring, wave, rng, clamp, smooth, lerp, PI, TAU } from './land.js';
import { groundMat } from '../engine/ground.js';
import { cloudSea, water } from '../engine/skies.js';
import { ranges } from './far.js';
import { shintai } from './shintai.js';
import { motes, rain } from './air.js';
import { way } from './way.js';

// Rock that weather has run down: gullies one beside the other all the way to the bottom, stones caught in them. Where the
// vertex colour is green it is the meadow at the bottom of the bowl
const GULLY = `{ vec3 gn = normalize(cross(dFdx(vGp), dFdy(vGp))); float steep = smoothstep(0.97, 0.80, abs(gn.y)), green = smoothstep(0.02, 0.10, c.g - c.r), far = length(vViewPosition);
    vec2 al = normalize(vec2(-gn.z, gn.x) + 1e-4), P = vGp.xz + 500.0; float u = abs(al.x) > abs(al.y) ? P.x + 0.35 * P.y : P.y + 0.35 * P.x, y = vGp.y;
    float run = gN(vec2(u * 0.55 + 1.5 * gN(vec2(u * 0.2, y * 0.10)), y * 0.10)), thin = gN(vec2(u * 1.9, y * 0.24)), grit = gN(p * 1.7) * 0.5 + gN(p * 5.3) * 0.5 * fine + 0.25 * (1.0 - fine);
    vec3 r1 = c * mix(vec3(0.46, 0.42, 0.50), vec3(1.30, 1.22, 1.10), smoothstep(0.22, 0.74, run * 0.62 + thin * 0.38)), r0 = c * (0.74 + 0.42 * grit) * mix(vec3(0.90, 0.90, 0.98), vec3(1.10, 1.04, 0.96), gN(p * 0.21));
    float cell = gH(floor(p * 1.1)), stone = smoothstep(0.32, 0.20, length(fract(p * 1.1) - 0.5 - (vec2(cell, gH(floor(p * 1.1) + 7.0)) - 0.5) * 0.4)) * step(0.72, cell) * (1.0 - smoothstep(30.0, 70.0, far)); r0 *= 1.0 + 0.10 * stone; float crackle = abs(gN(p * 0.55 + 3.0) - 0.5) * 2.0; r0 *= 1.0 - 0.05 * gLine(crackle, 0.05) * fine; float gravel = gH(floor(p * 4.3)), gr = smoothstep(0.34, 0.16, length(fract(p * 4.3) - 0.5)) * step(0.80, gravel) * smoothstep(0.45, 0.7, gN(p * 0.4 + 20.0)); r0 *= 1.0 + (gravel > 0.9 ? 0.45 : -0.3) * gr * fine;
    vec3 g = c * (0.80 + 0.5 * gN(p * 0.16)) * mix(vec3(0.8, 0.95, 0.9), vec3(1.15, 1.05, 0.8), gN(p * 0.05));
    c = mix(mix(r0, r1, steep), g, green * (1.0 - 0.8 * steep)); rough = 0.95; }`;
// (seen by the hundred: light ones, not makeBoulder)
const stone = (i) => { const o = mesh(once('rimstone' + i, () => crackGeo(171 + i * 5, 13, 11)), once('rimstonemat' + i % 3, () => rockFinish(new THREE.MeshStandardMaterial({ color: [0xb79a83, 0xa58a78, 0xc4a78c][i % 3], vertexColors: true, roughness: 0.95 }), { dust: 0xd8b48a, dustK: 0.35, crack: 0x3a2a24, bump: 1.0, size: 2.2 }))); o.position.y = 0.44; o.name = 'stone'; return o; };

export function* rim(world, b0, b1, { tree = (b0 + b1) / 2, rain: wet = false } = {}) {
  const O = own(world, b0, b1, 0), { W, B0, B1, midline, corners, t, u } = O, r = rng(31), L = midline(B0, B1, { w: 5, more: 34 }), MID = (B0 + B1) / 2, half = (B1 - B0) / 2 * 5.82, LONG = Math.max(105, half + 16), WIDE = 74, OFF = 82;
  // how deep the bowl is at (x, z), and how far down the outside. The crest is a ring; the way keeps to its level side
  const at = (x, z) => { const q = L.loc(x, z), a = (q.r - OFF) / WIDE, l = (q.b - MID) * 5.82 / LONG, e = Math.sqrt(a * a + l * l * Math.abs(l)), rough = 5 * (wave(x, z, 0.11, 2) - 0.5) + 2.4 * (wave(x, z, 0.31, 5) - 0.5); return { ...q, x, z, e, bowl: 1 - e * e + rough * 0.010, rough }; };
  // (level under the way itself, wherever it wanders to)
  const H = (q) => { const f = Math.abs(q.r) < 30 ? smooth((W.gap(q.x, q.z) - 3.5) / 9) : 1; return f && f * land(q); };
  const land = (q) => { const w = Math.abs(q.r), side = smooth((w - 9 - q.rough * 0.35) / 16), gully = (Math.abs(wave(q.x, q.z, 0.17, 3) - 0.5) * 2 - 0.4) * 3.4 + (Math.abs(wave(q.x, q.z, 0.41, 1) - 0.5) * 2 - 0.4) * 1.3;
    if (q.bowl > 0) { const k = smooth(q.bowl * 1.7), low = smooth((q.bowl - 0.5) / 0.25); return -40 * k + gully * side * smooth(k * 6) * (1 - low) + low * 2.0 * (wave(q.x, q.z, 0.052, 4) + 0.35 * wave(q.x, q.z, 0.15, 2) - 0.55) + (w > 9 ? 0.4 * q.rough * clamp((w - 9) / 12) * (1 - k) : 0); }
    const past = Math.max(0, (q.e - 1) * WIDE - 3), k = q.r < 0 ? smooth((w - 9.5 - q.rough * 0.5) / 44) : smooth((past - 6) / 60); return -46 * k + gully * side * smooth(k * 7) + (w > 9 ? 0.4 * q.rough * clamp((w - 9) / 12) * (1 - k) : 0) + 5 * smooth((w - 40) / 60) * Math.exp(-(((q.e - 1) * WIDE - 1) ** 2) / 300) * wave(q.x, q.z, 0.045, 2); };
  const y = (x, z) => H(at(x, z)), c0 = L.mid(MID), S = 2 * half * Math.SQRT1_2 + 330, x0 = c0.x - S / 2 - 20, z0 = c0.z - S / 2 + 20;
  const BROWN = new THREE.Color(0x8f7763), PALE = new THREE.Color(0xb39c86), DARK = new THREE.Color(0x6b584d), GREEN = new THREE.Color(0x5f8a44), WET = new THREE.Color(0x3d6a48);
  const tone = (x, z, c, h) => { const q = at(x, z); c.copy(BROWN).lerp(PALE, smooth((wave(x, z, 0.12, 3) - 0.45) * 3) * 0.7).lerp(DARK, 0.6 * smooth((wave(x, z, 0.07, 8) - 0.55) * 4)); return q.bowl > 0.3 ? c.lerp(GREEN, smooth((q.bowl - 0.46 + 0.08 * (wave(x, z, 0.2, 1) - 0.5)) / 0.07)).lerp(WET, smooth((q.bowl - 0.46) / 0.1) * smooth((wave(x, z, 0.08, 6) - 0.4) * 3) * 0.7) : c; };
  sheet(W, { x0, z0, w: S, d: S, step: S > 520 ? 3.6 : 2.8, h: y, tone, mat: groundMat(GULLY, { name: 'gully' }), name: 'crater rim' }); yield;
  way(world, b0 - 2, b1 + 1, { kind: 'rock', tint: 0xe2d6c4 });

  // clouds and far mountains go along with whoever walks here: they have no end
  const sea = cloudSea(760, { step: 6, high: 11, bowl: { x: c0.x - c0.dz * OFF, z: c0.z + c0.dx * OFF, dx: c0.dx, dz: c0.dz, wide: WIDE, long: LONG } }); sea.material.clipping = false; W.add(sea, c0.x, c0.z, { y: -19 });
  const far = ranges(W, c0.x, c0.z, -8, B0, undefined, B1);
  W.each((b) => { sea.visible = b > B0 - 2.4 && b < B1 + 1.5; if (!sea.visible) return; const m = L.mid(clamp(b, B0, B1)), g = 6; sea.position.set(Math.round((m.x + 60) / g) * g, -19 - 60 * (1 - clamp((b - B0 + 2.4) / 2.4)) ** 2, Math.round((m.z + 60) / g) * g); for (const o of far) { o.position.x = m.x + 40; o.position.z = m.z + 40; } });

  // the bottom of the bowl: water in every hollow, the rock and its tree on dry ground in the middle
  const C = L.bank(u(tree), OFF - 6), pond = water(S * 0.8, S * 0.8, { deep: 0x24405a, clear: 0.12, ripple: 0.02, name: 'crater pond' }); W.add(pond, C.x, C.z, { y: -40.15 });
  const rock = shintai({ seed: 2 }); rock.scale.setScalar(1.7); W.add(rock, C.x, C.z, { y: Math.max(-40, y(C.x, C.z)) - 0.8 }); yield;

  // heaped stones, rounded by weather, all along both edges: here the ground ends. Big ones low down, small ones in the gaps
  { const T = Array.from({ length: 5 }, () => []), wall = Array.from({ length: 5 }, () => []);
    for (let b = B0 - 3; b < B1 + 4; b += 0.115) for (const s of [-1, 1]) { const swell = smooth((wave(b * 9, s * 50, 0.13, 1) - 0.3) * 2.2); if (r() > 0.12 + swell) continue; const q = L.bank(b, s * (9.4 - 2.6 * swell + r() * (2 + 3 * swell))), k = (0.32 + 1.05 * r() ** 2.4) * (0.6 + 0.8 * swell); if (W.gap(q.x, q.z) < 2.3 + k) continue; if (k > 0.95 && !W.clear(q.x, q.z, { hw: k, H: k * 1.3, y: y(q.x, q.z) })) continue; wall[Math.floor(r() * 5)].push([q.x, y(q.x, q.z) - 0.22 * k, q.z, r() * TAU, k]); }
    for (let i = 0; i < 900 * (B1 - B0) / 24; i++) { const b = B0 - 3 + r() * (B1 - B0 + 6), s = (r() < 0.5 ? -1 : 1) * (11 + 26 * r() ** 1.6), q = L.bank(b, s); if (wave(q.x, q.z, 0.2, 4) < 0.45) continue; const k = 0.4 + 1.5 * r() ** 3; T[i % 5].push([q.x, y(q.x, q.z) - 0.3 * k, q.z, r() * TAU, k]); }
    for (let i = 0; i < 5; i++) { const o = stone(i); for (const m of W.many(o, wall[i])) m.userData.hard = { name: 'stones at the edge' }; W.many(o, T[i], { shadow: false }); } } yield;

  // ---- what answers a tap: dust off the stone goes away with the wind, light runs out over the rock
  const air = motes(W, { colour: 0xffd9a0, seed: 4, size: 0.1, op: 0.7, drift: [0.9, 0.15, -0.5] }); if (wet) rain(W);
  for (const q of corners(B0, B1)) { const o = ring(W, q.x, q.z, { R: 7, colour: 0xffd9a8, power: 0.5, y: 0.08 }), p = q.ahead(2.4); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.4, p.z, 20); }); }
  yield; return { L: midlineOf(L, t, u), H: y, C, sea };
}
// the middle of the way, in the song's beats again
const midlineOf = (L, t, u) => ({ mid: (b) => L.mid(u(b)), bank: (b, r) => L.bank(u(b), r), loc: (x, z) => { const q = L.loc(x, z); return { ...q, b: t(q.b) }; }, off: L.off });
