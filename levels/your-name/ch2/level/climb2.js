// The way up to the mountain's god, its second half (climb.js: the red valley, the cedars, the leaf). Only places and light, nobody in them: the line goes there.
//
//   yield* cords(W, b0, b1)     over the cords of a whole house, side by side like fields, up to the stand they are braided on. Every tap: the reels change places, and
//                               the cords under the line give and swing back
//   yield* summit(W, b0, b1)    out on the rim, the green bowl on the right
//   yield* bowl(W, b0, b1)      and down into it, over the water to the split rock with its tree
import * as THREE from 'three';
import { once, tileTex, mesh, rng, held, tween } from 'models/core.js';
import { marudai } from 'places/kumi.js';
import { light } from 'places/lights.js';
import { corners, midline, ring, TAU } from 'places/land.js';
import { motes } from 'places/air.js';
import { shafts } from 'engine/skies.js';
import { way } from 'places/way.js';
import { rim } from 'places/rim.js';
import { crater } from 'places/crater.js';

const { sin, cos, abs, min, max, PI, hypot, exp } = Math;
const [G0, GF] = light.gold;
export const CORDS = [{ ...G0, con: 1.16, exposure: 1.02, sat: 1.12, bloom: 0.55, sun: { colour: 0xffd9a0, k: 5.0, x: 20, z: -8, y: 20 }, sky: 0xb8a8c8, ground: 0x7a5648, hemi: 0.72, air: 0xd8a070, top: 0x8a6070, fog: [70, 330] }, { ...GF, shade: [0.90, 0.82, 1.04], leak: 0.14, cloud: 0 }];

// ---- one repeat of a braid, painted: threads that cross, each with its own light and shadow
const thread = (g, x0, y0, x1, y1, w, c, up = 0.35) => { g.lineCap = 'round'; for (const [dx, dy, k, col] of [[1, 2, 1, 'rgba(40,20,24,.55)'], [0, 0, 0.86, c]]) { g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke(); } g.lineWidth = w * 0.22; g.strokeStyle = `rgba(255,252,236,${up})`; const n = hypot(x1 - x0, y1 - y0) || 1, a = (y1 - y0) / n * w * 0.2, b = -(x1 - x0) / n * w * 0.2; g.beginPath(); g.moveTo(x0 + a, y0 + b); g.lineTo(x1 + a, y1 + b); g.stroke(); };
const PLAITS = {
  bone: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 8, d = h / n; for (let k = -n; k < 2 * n; k++) for (let c = 0; c < 4; c++) { const x = c * w / 4, s = c % 2 ? 1 : -1; thread(g, x + 4, k * d + (s > 0 ? 0 : w / 4), x + w / 4 - 4, k * d + (s > 0 ? w / 4 : 0), d * 0.86, (k + n) % 8 === 5 ? B : A); } },
  rope: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const r = rng(5); for (let k = -10; k < 26; k++) for (let c = 0; c < 6; c++) { const x = c * w / 6 + (k % 2) * w / 12, y = k * h / 16; thread(g, x, y, x + w / 7, y + h / 9 * (c % 2 ? 1 : -1), h / 30, r() < 0.24 ? B : A, 0.4); } },
  knit: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 14, m = 16; for (let i = 0; i < n; i++) for (let j = -1; j <= m; j++) { const x = (i + 0.5) * w / n, y = (j + (i % 2) * 0.5) * h / m; thread(g, x - w / n * 0.26, y - h / m * 0.26, x + w / n * 0.26, y + h / m * 0.26, h / m * 0.52, (i + j) % 5 === 0 ? B : A, 0.5); } },
  scale: (A, B, C) => (g, w, h) => { g.fillStyle = C; g.fillRect(0, 0, w, h); const n = 5, m = 8; for (let j = -1; j <= m; j++) for (let i = 0; i <= n; i++) { const x = (i + (j % 2) * 0.5) * w / n, y = j * h / m; for (const s of [-1, 1]) thread(g, x, y, x + s * w / n * 0.46, y + h / m * 0.7, h / m * 0.34, (i * 3 + j + 9) % 4 ? A : B); } },
};
// deep colours, so that the pale cord one goes on is the lightest thing on the ground. pattern, its three colours, half as wide (metres), how long one repeat
const KINDS = [['bone', ['#8e2433', '#d89a4a', '#4a1420'], 2.3, 6.4], ['knit', ['#23626b', '#7fb4a4', '#123a42'], 1.7, 4.2], ['rope', ['#b8752c', '#e4c070', '#5c3414'], 1.4, 4.0], ['scale', ['#5a3a78', '#c08a9a', '#2c1a40'], 2.0, 5.4], ['knit', ['#a8402c', '#e0a860', '#5a1c14'], 1.5, 4.0], ['bone', ['#2c4a80', '#9ab0c8', '#16264a'], 1.9, 5.6], ['rope', ['#66702c', '#b8b860', '#303a14'], 1.3, 3.6], ['scale', ['#9a3048', '#e8b890', '#4a1424'], 1.8, 5.0]];

export function* cords(W, b0, b1) {
  const L = midline(b0, b1, { w: 4 }), A = L.mid(b0), B = L.mid(b1), len = hypot(B.x - A.x, B.z - A.z), E = [(B.x - A.x) / len, (B.z - A.z) / len], RY = Math.atan2(E[0], E[1]), r = rng(31), M = { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2 };
  const at = (u, s) => ({ x: A.x + E[0] * u - E[1] * s, z: A.z + E[1] * u + E[0] * s }), of = (x, z) => ({ u: (x - A.x) * E[0] + (z - A.z) * E[1], s: -(x - A.x) * E[1] + (z - A.z) * E[0] });
  // where a corner was tapped the cords give, and swing back. uHit: u, s, how far along (0..1); four at a time
  const hits = held(Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0))), st = held({ n: 0 }), LONG = len + 190, BACK = 60;
  const stuff = (kind, C, rep, w) => once(`climb cord ${kind} ${C} ${w}`, () => { const map = tileTex(512, 512, PLAITS[kind](...C)); map.anisotropy = 16; const m = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: 0.82 }); m.customProgramCacheKey = () => 'climb cord';
    m.onBeforeCompile = (q) => { q.uniforms.uHit = { value: hits }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uHit[4]; attribute vec2 aAt;').replace('#include <begin_vertex>', `#include <begin_vertex>
  for (int i = 0; i < 4; i++) { vec2 d_ = aAt - uHit[i].xy; float t_ = uHit[i].z; if (t_ < 1.0) transformed.y -= 0.42 * (1.0 - t_) * cos(t_ * 11.0 - 0.16 * abs(d_.x)) * exp(-d_.y * d_.y / 16.0 - abs(d_.x) / 14.0); }`); }; return m; });
  // side by side, from far left to far right; they sink away from the way on both sides, as cloth over a round
  let s = -124, n = 0; while (s < 124) { const [kind, C, w, rep] = KINDS[(n * 5 + (n >> 2)) % KINDS.length]; s += w; const nx = 12, nz = 170, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, uv = g.attributes.uv, aAt = new Float32Array(p.count * 2), s0 = s, ph = r() * 6;
    for (let k = 0; k < p.count; k++) { const a = p.getX(k) * 2, t = p.getY(k) + 0.5, e = abs(a), u = t * LONG - BACK, lie = 0.5 * sin(u * 0.045 + ph) * min(1, max(0, (abs(s0) - 12) / 20)), low = -0.0026 * max(0, abs(s0) - 24) ** 2, q = s0 + a * w * (1 - 0.03 * e ** 6) + lie, z = at(u, q); uv.setXY(k, a * 0.5 + 0.5, t * LONG / rep); p.setXYZ(k, z.x - M.x, -0.06 - 0.55 * min(w, 1.2) * e ** 5 + low, z.z - M.z); aAt.set([u, q], k * 2); }
    g.setAttribute('aAt', new THREE.BufferAttribute(aAt, 2)); g.computeVertexNormals(); const nn = g.attributes.normal; if (nn.getY(6) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) [ix[k], ix[k + 1]] = [ix[k + 1], ix[k]]; g.computeVertexNormals(); }
    const o = mesh(g, stuff(kind, C, rep, w), 0, 0, 0, false); o.receiveShadow = true; o.name = 'cord ' + n; W.add(o, M.x, M.z, { solid: false }); s += w; n++; if (n % 4 === 0) yield; }
  { const under = mesh(new THREE.PlaneGeometry(LONG * 0.98, 210).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x24140f, roughness: 1 }), 0, 0, 0, false); under.name = 'under the cords'; W.add(under, M.x, M.z, { y: -13, solid: false }); }
  way(W, b0 - 0.5, b1 + 1.5, { kind: 'cord' }); yield;
  // the stand, as tall as a tower, where all of them come from: beyond the end of the way, a little to the left, the light behind it
  const stand = marudai(), Q = at(len + 46, 20), k = 165; stand.scale.setScalar(k); stand.name = 'braiding stand'; W.add(stand, Q.x, Q.z, { y: -7, ry: RY + 0.3, solid: false }); yield;
  // a few reels left lying between the cords, wound full
  const reel = (c, d) => once(`climb reel ${c}`, () => { const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.6 }), wound = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }); const put = (R, h, y, m) => { const q = mesh(new THREE.CylinderGeometry(R, R, h, 32), m, 0, y, 0); g.add(q); }; put(1.9, 0.5, 0.25, wood); put(1.9, 0.5, 4.35, wood); put(1.4, 3.6, 2.3, wound); for (let i = 0; i < 9; i++) { const q = mesh(new THREE.TorusGeometry(1.42, 0.2, 8, 30).rotateX(PI / 2), wound, 0, 0.7 + i * 0.4, 0); g.add(q); } return g; });
  const C = corners(b0 + 0.2, b1); { const free = (x, z) => W.gap(x, z), lay = [[14, -17, 0xb03a3a], [31, 19, 0x2f7078], [49, -21, 0xd8a040], [66, 16, 0x6a4a8a], [85, -16, 0x3a5a90], [104, 21, 0xb85030], [122, -19, 0x7a8438]]; for (const [u, q, c] of lay) { if (u > len) continue; const z = at(u, q); if (free(z.x, z.z) < 5) continue; const o = reel(c).clone(); o.rotation.set(0, u, PI / 2 * (u % 2)); o.scale.setScalar(1.25); W.add(o, z.x, z.z, { y: u % 2 ? 1.9 : 0, ry: u }); } } yield;
  { const o = shafts([0.2, 0.42, 0.66, 0.9].map((f, i) => { const z = at(len * f, i % 2 ? 16 : -18); return [z.x, z.z, 6 + 2 * (i % 3), 70]; }), { colour: 0xffd49a, op: 0.26, lean: [0.35, 0.5] }); W.add(o, 0, 0, { y: -4, solid: false }); }
  const air = motes(W, { n: 90, colour: 0xffe0a0, size: 0.09, op: 0.7, seed: 3 });
  C.forEach((q) => { const p = of(q.x, q.z), h = ring(W, q.x, q.z, { R: 5, colour: 0xffd9a0, power: 0.45 }), a = q.ahead(2.4); W.onTap(q.beat, () => { h.go(); air.burst(a.x, 0.6, a.z, 7); const v = hits[st.n++ % 4]; v.set(p.u, p.s, 0, 0); tween(1.1, (t) => { v.z = t; }); if (st.n % 2) stand.userData.react(); }); });
}

// the camera for the three of them, laid out by the beats at which each begins: { cords, rim, bowl, end }. Along the cords toward the stand; up on the rim one looks out over
// the clouds, then turns down into the bowl; there from high up, the whole round of it, coming lower as the line comes near the water and the tree
export const climbViews = (T) => [
  { b: T.cords + 2.4, turn: -6, tall: -6, sky: 0.30, line: 0.80, far: 1.35, tallSky: 0.36, tallLine: 0.76, tallFar: 1.15, fov: 8, ease: 3.6 }, { b: T.rim - 4, turn: 4, tall: 2, sky: 0.36, line: 0.82, far: 1.2, tallSky: 0.40, tallLine: 0.77, tallFar: 1.1, fov: 10, ease: 10 },
  { b: T.rim + 2.6, turn: -14, tall: -10, sky: 0.46, line: 0.84, far: 1.25, tallSky: 0.44, tallLine: 0.78, tallFar: 1.2, fov: 10, ease: 4.4 }, { b: T.bowl - 3, turn: 30, tall: 24, sky: 0.36, line: 0.82, far: 1.7, tallSky: 0.38, tallLine: 0.76, tallFar: 1.4, fov: 10, ease: 9 },
  { b: T.bowl + 3, turn: 10, tall: 6, sky: 0.36, line: 0.80, far: 1.8, tallSky: 0.38, tallLine: 0.74, tallFar: 1.4, fov: 10, ease: 4.6 }, { b: T.end - 8, turn: -8, tall: -6, sky: 0.46, line: 0.84, far: 1.15, tallSky: 0.44, tallLine: 0.78, tallFar: 1.1, fov: 10, ease: 14 },
];
export const SUMMIT = light.noon, BOWL = light.gold;      // (noon between two golden places: three alike would be one)
export function* summit(W, b0, b1) { return yield* rim(W, b0, b1, { tree: (b0 + b1) / 2 + 4, path: 0xe0cfb2, autumn: true }); }
export function* bowl(W, b0, b1) { return yield* crater(W, b0, b1, { time: 'autumn', lush: 0.6 }); }
