// The yard before the old house at the end of the flight: a lane of trodden earth from the edge of the wall to a court swept bare before the two houses, and round them grass that is not mown too often, white fleabane and
// clover in it; steps come up along the wall, ivy hangs over it and shrubs stand at its foot. It rides on the land that slides under the way (p_land.js), so the paint goes by the yard's own metres.
//
//   const Y = yield* yard(W, { air, loc, wall: WALL, y: YARD, on, shade: [[u, v, R], ...] })
//     u   metres behind the edge of the wall      v   metres to the right of the flight's middle      on(u, v)   how high the land lies, in the land's own measure      shade   what stands there and how far it darkens the ground
import * as THREE from 'three';
import { Kit, craft, PAINT as FLAT } from 'models/core.js';
import { groundMat } from 'engine/ground.js';
import { inThisAir } from 'places/grove.js';
import { sow } from 'models/meadow.js';
import { broad, creeper } from 'models/broad.js';
import { rng, smooth, clamp, lerp, wave, PI, TAU } from 'places/land.js';

const DEEP = 73, V0 = -47, V1 = 71;      // how far back it goes, from where to where it reaches
const HOUSES = [[31.7, 52, -5.8, 21.8], [34.5, 53, 25.5, 50.5]];      // the ground they stand on: u from, to, v from, to
const TURF = [new THREE.Color(0x45753a), new THREE.Color(0x789c42)];
export const STEPS = [0.4, 4.4];      // from where to where the wall is open: here the steps come up
// how bare the ground is, 0 grass .. 1 earth
const bare = (u, v) => { const n = wave(u, v, 0.13, 21) - 0.5, lane = 1 - smooth((Math.abs(v - 1.2 - 2.0 * Math.sin(u * 0.11 + 0.5)) - 3.0 - 1.6 * n) / 2.8), court = 1 - smooth((Math.hypot(Math.max(0, 23.5 - u), Math.max(0, Math.abs(v - 20) - 27)) - 1.5 * n) / 5); return Math.max(lane * smooth(u / 2.5), court); };
const green = (u, v) => clamp(0.5 + 1.5 * (wave(u, v, 0.075, 5) - 0.5) + 0.5 * (wave(u, v, 0.31, 9) - 0.5));

const PAINT = `{ float e = c.r + 0.42 * (gN(p * 0.8) * 0.55 + gN(p * 2.3) * 0.45 - 0.5), dark = c.g, n = c.b, nap = mix(0.5, gN(p * vec2(4.0, 6.0)) * 0.5 + gN(p * 13.0) * 0.5, fine);
  vec3 turf = mix(vec3(${TURF[0].toArray().map(v => v.toFixed(3))}), vec3(${TURF[1].toArray().map(v => v.toFixed(3))}), n) * (0.74 + 0.46 * nap), earth = vec3(0.500, 0.385, 0.240) * (0.80 + 0.30 * gN(p * 0.42)) * (0.90 + 0.20 * nap);
  vec2 k = floor(p * 2.3), o = fract(p * 2.3) - 0.5 - (vec2(gH(k + 3.0), gH(k + 9.0)) - 0.5) * 0.6; earth = mix(earth, vec3(0.56, 0.52, 0.45) * (0.7 + 0.5 * gH(k)), step(0.74, gH(k + 5.0)) * (1.0 - smoothstep(0.09, 0.15, length(o * vec2(1.0, 1.5)))) * 0.8 * fine);
  c = mix(turf, mix(turf, earth, 0.55), smoothstep(0.22, 0.44, e)); c = mix(c, earth, smoothstep(0.44, 0.62, e)); c *= dark; rough = 1.0; }`;

export function* yard(W, { air, loc, wall, y, on, shade = [] }) {
  const Y = new THREE.Group(), [ox, oz] = loc(wall, 0), put = (o, u = 0, v = 0, h = 0, ry = 0) => { inThisAir(o, air); o.position.set(u, h, v); o.rotation.y = ry; Y.add(o); return o; }, base = new THREE.Group(); Y.name = 'the green of the yard'; base.name = 'the yard';
  // ---- the ground: how bare, how dark, which green, at every step; the material makes earth and turf of it
  { const S = 1.5, nu = Math.ceil((DEEP - 0.3) / S), nv = Math.ceil((V1 - V0) / S), P = [], C = [], N = [], I = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = 0.3 + (DEEP - 0.3) * i / nu, v = V0 + (V1 - V0) * j / nv; let d = 1; for (const [a, b, l, r] of HOUSES) d = Math.min(d, 0.62 + 0.38 * smooth(Math.hypot(Math.max(0, a - u, u - b), Math.max(0, l - v, v - r)) / 3.2)); for (const [a, b, R] of shade) d = Math.min(d, 0.66 + 0.34 * smooth((Math.hypot(u - a, v - b) / R - 0.6) / 0.7)); P.push(u, 0, v); N.push(0, 1, 0); C.push(bare(u, v), d, green(u, v)); if (i < nu && j < nv) { const q = i * (nv + 1) + j; I.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = groundMat(PAINT, { name: 'the yard at the end of the flight' }), was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); s.vertexShader = s.vertexShader.replace('(modelMatrix * vec4(position, 1.0)).xyz', 'position'); };
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'the yard'; base.add(inThisAir(o, air)); W.add(base, ox, oz, { y, ry: -PI / 4 }); } yield;
  // ---- the grass, in pieces, so that only what is near is fine. The way hangs over the lane: beside it nothing grows higher than one's ankle
  const world = { low: W.low, taken: [], late: { push() {} }, onTap() {}, gap: () => 9, clear: (u, v, { H }) => H <= (Math.abs(v) < 7.5 ? 0.31 : Math.abs(v) < 11 ? 0.9 : 2), add: (o) => put(o) }, c = new THREE.Color();
  for (const [u0, u1, v0, v1] of [[0.5, 15, -46, -16], [0.5, 15, -16, 16], [0.5, 15, 16, 48], [15, 31, -46, -8], [15, 24, -8, 48], [31, 54, -46, -8], [15, 54, 48, 70]]) { sow(world, { x0: u0, z0: v0, w: u1 - u0, d: v1 - v0, S: u1 > 40 ? 1.7 : 1.35, seed: 5 + Math.round(u0 + v0), reach: 90, season: 'summer', flowers: { himejoon: 0.30, clover: 0.26 }, name: 'the grass of the yard', tone: (u, v, q) => q.copy(TURF[0]).lerp(TURF[1], green(u, v)).multiplyScalar(0.95),
    keep: (u, v) => { const e = bare(u, v); if (e > 0.52 || shade.some(([a, b, R]) => Math.hypot(u - a, v - b) < R * 0.7)) return 0; const n = wave(u, v, 0.19, 3); return e > 0.2 || n < 0.42 ? 1 : 2; } }); yield; }
  // ---- the steps up the wall, along its face as in every such village: broad stones, a kerb on the open side, the same masonry under them
  { const k = new Kit(9), q = rng(12), B = new THREE.BoxGeometry(1, 1, 1), GREY = [0xa8a194, 0x958f84, 0xb8b1a2, 0x857f78, 0x9da08e], tone = () => GREY[Math.floor(q() * 5)], [, top] = STEPS, N = 34, run = 0.78, rise = 0.325, out = 3.3, lean = 0.16, face = (h) => -0.7 - lean * h;      // (h: metres below the yard)
    k.add(B.clone().scale(out + 1.4, 1.0, top - STEPS[0] + 0.5), 0xb8b1a2, FLAT, face(0) - out / 2 + 0.5, -0.48, (top + STEPS[0]) / 2);
    for (let i = 0; i < N; i++) { const h = (i + 1) * rise, v = top + (i + 0.5) * run; k.add(B.clone().scale(out + 0.3, 1.3, run * 1.04), tone(), FLAT, face(h) - out / 2 + 0.1, -h - 0.65, v, { ry: (q() - 0.5) * 0.02 }); k.add(B.clone().scale(0.46, 1.5, run * 1.02), tone(), FLAT, face(h) - out - 0.12, -h - 0.42, v, { rz: (q() - 0.5) * 0.04 }); }
    for (let j = 1; j < 9; j++) { const h = j * 1.24, last = top + ((h - 1.3) / rise) * run; for (let v = STEPS[0] - 0.2 + (j % 2) * 0.7; v < last; ) { const w = 1.2 + q() * 1.2; k.add(B.clone().scale(1.0 + 0.2 * q(), 1.2, w * 0.96), tone(), FLAT, face(h) - out + 0.42, -h + 0.1, v + w / 2, { rx: (q() - 0.5) * 0.04 }); v += w; } }
    const o = craft(k.geo(0)); o.name = 'the steps up the wall'; o.castShadow = o.receiveShadow = true; const s = new THREE.Group(); s.add(inThisAir(o, air)); base.add(s); } yield;
  // ---- ivy over the wall: it comes out of the grass, lies over the edge and hangs down in tongues; shrubs where nobody gets at them with a scythe, at its foot and at its two ends
  { const r = rng(31), free = (v) => v < STEPS[0] - 1.5 || v > STEPS[1] + 34 * 0.78 + 2; for (let a = V0 + 1; a < V1 - 1; a += 15) { const list = [], one = (u, h, v, R, t, k) => list.push([u, h, v + 0.3 * (r() - 0.5), -1, 0, R * (0.86 + 0.28 * r()), lerp(-0.30, 0.14, k) - 0.05 * t]); for (let v = a; v < Math.min(a + 15, V1 - 1); v += 0.8) { const big = smooth((wave(v, 0, 0.075, 4) - 0.44) * 3.4), down = 9 * big * smooth((wave(v, 1, 0.5, 8) - 0.14) * 1.5) * (0.6 + 0.4 * r()); if (big < 0.10 || !free(v)) continue; const edge = wave(v, 3, 0.8, 6);
      if (edge > 0.36) one(0.1 + 0.9 * edge * big, 0.66, v, 0.6, 0, edge); one(-0.42, 0.80, v, 0.62, 0, edge); one(-0.92, 0.48, v, 0.64, 0, 1 - edge); for (let d = 0.05; d < down; d += 0.66) { const t = clamp(d / down), thick = smooth((wave(v, d * 1.5, 0.6, 9) - 0.34) * 2.4) * (1 - 0.7 * t); one(-0.74 - 0.16 * d - 0.6 * thick, -d, v, lerp(0.52, 0.78, thick) * lerp(1.1, 0.7, t * t), t, thick); } }
      if (list.length > 3) put(creeper(list, { seed: 3 + Math.round(a), hue: 0.22, near: 0 })); }
    const B = [1, 2, 3].map(i => broad({ kind: 'bush', seed: i, coarse: true, limbs: false, clump: 0.36, leaf: 0.78, clouds: 7, hue: 0.12 + 0.09 * i, own: 0.18 })), plant = (u, v, k, i) => { const o = B[i % 3].clone(); o.scale.setScalar(k); put(o, u, v, on(wall + u, v) - y - 0.15, r() * TAU); };
    for (let i = 0; i < 70; i++) { const v = lerp(V0 + 3, V1 - 3, r()), k = 0.9 + 2.0 * r() ** 2, u = -2.6 - 0.8 * k - 1.6 * r(); if (wave(v, 2, 0.12, 6) > 0.50 && free(v - 1) && free(v + 1)) plant(u, v, k, i); }
    for (let i = 0; i < 26; i++) { const e = i % 2; plant(lerp(-7, 6, r()), e ? V1 + 1.5 + 7 * r() : V0 - 1.5 - 7 * r(), 1.8 + 1.6 * r(), i); } } yield;
  W.add(Y, ox, oz, { y, ry: -PI / 4 }); W.each((b) => { Y.visible = b > 139.0; }); return { base, green: Y, put };
}
