// The light of a room with a window, worked out in the shader of whatever stands in it. Three lights, and one sees of each where it comes from:
//   the sky, through the window: what faces the window gets it, softly, and less the further off it is (the true formula for a lit
//     rectangle, so a table goes dark away from the window by itself, and a book is light on its one side);
//   lamps: each a cone of light, shut off by the boards that stand beside it;
//   and the window once more, mirrored in whatever is polished: a table top, a mug, a pane.
// The sun itself comes in by W.window (engine/windows.js); all the rest is the hemisphere light of the place, times `amb`.
//
//   const L = indoor({ at: [x, z], ry, wall: 17.5, pane: [u0, u1, y0, y1], sky: 0xc8dcf4, k: 1.4, amb: 0.7, post: [0.5],
//                      lamps: [{ at: [u, y, s], to: [u, y, s], colour: 0xffb468, k: 3, reach: 14, cone: 0.5 }], boards: [{ u, y0, y1, a: [s, y], b: [s, y], s1 }] });
//   L.lit(material)                 this material stands in that light (whatever hooks it has stay); L.mesh(kit.geo()) a mesh of a Kit in it
//   yield* L.settle(top, list)      once everything stands: how much of the window and of the lamps each spot of a table top sees past the things on it
//
// A room is measured along ry (u), up (y), and to the right of ry (s). The window lies in the plane s = wall; one looks out of it toward +s.
import * as THREE from 'three';
import { craftMat } from 'models/core.js';

const GLSL = (n, b) => /* glsl */`
  varying vec3 vInP; uniform vec4 inF, inW, inO; uniform float inS, inAmb, inPost, inGl; uniform vec3 inSky, inHaze; uniform sampler2D inV;
  ${n ? `uniform vec3 inL[${n}], inLd[${n}], inLc[${n}]; uniform vec2 inLr[${n}];` : ''} ${b ? `uniform vec4 inBa[${b}], inBb[${b}];` : ''}
  vec3 inAt(vec3 w) { vec2 d = w.xz - inF.xy; return vec3(d.x * inF.z + d.y * inF.w, w.y, -d.x * inF.w + d.y * inF.z); }
  vec3 inDir(vec3 v) { return vec3(v.x * inF.z + v.z * inF.w, v.y, -v.x * inF.w + v.z * inF.z); }
  float inEdge(vec3 a, vec3 b, vec3 n) { vec3 g = cross(a, b); return acos(clamp(dot(a, b), -0.9999, 0.9999)) * dot(g, n) / max(length(g), 1e-4); }
  // the light of the pane on a surface: 0 none, 1 if it saw nothing but sky
  float inPane(vec3 q, vec3 n) { vec3 a = normalize(vec3(inW.x, inW.z, inS) - q), b = normalize(vec3(inW.y, inW.z, inS) - q), c = normalize(vec3(inW.y, inW.w, inS) - q), d = normalize(vec3(inW.x, inW.w, inS) - q); return max(0.0, inEdge(a, b, n) + inEdge(b, c, n) + inEdge(c, d, n) + inEdge(d, a, n)) * 0.159; }
  ${b ? `// a board beside a lamp: it stands in the plane u = Ba.x from y0 to y1, its front edge slants from Bb.xy (s at the foot, s at the head) back to Bb.z
  float inShut(vec3 q, vec3 l) { float o = 1.0; for (int i = 0; i < ${b}; i++) { float a = q.x - inBa[i].x, c = l.x - inBa[i].x; if (a * c >= 0.0) continue; float t = a / (a - c); vec3 h = mix(q, l, t); float e = 0.12 + 0.10 * t * distance(q, l), y = clamp((h.y - inBa[i].y) / (inBa[i].z - inBa[i].y), 0.0, 1.0), f = mix(inBb[i].x, inBb[i].y, y); o *= 1.0 - smoothstep(-e, e, h.z - f) * smoothstep(-e, e, inBa[i].z - h.y) * smoothstep(-e, e, h.y - inBa[i].y) * smoothstep(-e, e, inBb[i].z - h.z); } return o; }` : 'float inShut(vec3 q, vec3 l) { return 1.0; }'}
  vec3 inSeen(vec3 q) { vec2 u = (q.xz - inO.xy) * inO.zw; if (inO.z <= 0.0 || u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return vec3(1.0); return mix(texture2D(inV, u).rgb, vec3(1.0), smoothstep(0.25, 1.1, q.y)); }`;
const LIGHT = (n) => /* glsl */`{
  vec3 q = vInP, m = normalize(inDir(inverseTransformDirection(normal, viewMatrix))), v = normalize(q - inAt(cameraPosition)), seen = inSeen(q), r = reflect(v, m); float dull = clamp(roughnessFactor, 0.05, 1.0), sh = (1.0 - dull) * (1.0 - dull);
  vec3 got = inSky * (inPane(q, m) * seen.r); float fr = 0.04 + 0.96 * pow(clamp(1.0 - abs(dot(m, v)), 0.0, 1.0), 5.0); fr = mix(fr, 0.75, metalnessFactor); vec3 tint = mix(vec3(1.0), diffuseColor.rgb, metalnessFactor), sheen = vec3(0.0);
  if (r.z > 0.03) { float t = (inS - q.z) / r.z, e = 0.25 + dull * 0.55 * t; vec2 h = q.xy + r.xy * t, a = smoothstep(vec2(inW.x, inW.z) - e, vec2(inW.x, inW.z) + e, h) * (1.0 - smoothstep(vec2(inW.y, inW.w) - e, vec2(inW.y, inW.w) + e, h));
    float bar = abs(h.x - mix(inW.x, inW.y, inPost)); sheen += mix(inHaze, inSky, clamp((h.y - inW.z) / (inW.w - inW.z), 0.0, 1.0)) * (a.x * a.y * (1.0 - 0.7 * (1.0 - smoothstep(0.7, 0.9 + e, bar))) * step(0.0, t) * (0.35 + 0.65 * seen.r)); }
  ${n ? `for (int i = 0; i < ${n}; i++) { vec3 d = inL[i] - q; float r2 = dot(d, d), k = 1.0 / (1.0 + r2 / (inLr[i].x * inLr[i].x)); d *= inversesqrt(r2); k *= smoothstep(inLr[i].y - 0.30, inLr[i].y + 0.10, dot(-d, inLd[i])) * inShut(q, inL[i]) * (i == 0 ? seen.g : seen.b); got += inLc[i] * (k * clamp(dot(m, d) * 0.88 + 0.12, 0.0, 1.0)); sheen += inLc[i] * (k * 0.6 * pow(max(dot(r, d), 0.0), mix(60.0, 6.0, dull))); }` : ''}
  outgoingLight += diffuseColor.rgb * got * (1.0 - 0.6 * metalnessFactor) + tint * sheen * (fr * sh * 1.7 * inGl); }`;

export function indoor({ at, ry, wall, pane, post = 0.5, sky = 0xc8dcf4, haze = null, k = 1.4, amb = 0.7, lamps = [], boards = [] }) {
  const V = (a) => new THREE.Vector3(...a), C = (c, k) => new THREE.Color(c).multiplyScalar(k), n = lamps.length, nb = boards.length, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const U = { inF: { value: new THREE.Vector4(at[0], at[1], Math.sin(ry), Math.cos(ry)) }, inW: { value: new THREE.Vector4(...pane) }, inS: { value: wall }, inPost: { value: post }, inAmb: { value: amb }, inSky: { value: C(sky, k) }, inHaze: { value: C(haze ?? sky, k) }, inV: { value: white }, inO: { value: new THREE.Vector4(0, 0, 0, 0) } };
  if (n) Object.assign(U, { inL: { value: lamps.map(l => V(l.at)) }, inLd: { value: lamps.map(l => V(l.to).sub(V(l.at)).normalize()) }, inLc: { value: lamps.map(l => C(l.colour ?? 0xffb468, l.k ?? 3)) }, inLr: { value: lamps.map(l => new THREE.Vector2(l.reach ?? 14, l.cone ?? 0.5)) } });
  if (nb) Object.assign(U, { inBa: { value: boards.map(b => new THREE.Vector4(b.u, b.y0 ?? 0, b.y1, 0)) }, inBb: { value: boards.map(b => new THREE.Vector4(b.s0, b.s0top ?? b.s0, b.s1, 0)) } });
  const done = new WeakSet(), dirs = lamps.map(l => l.at);
  const lit = (m, { gloss = 1 } = {}) => { if (done.has(m)) return m; done.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), G = { value: gloss };
    m.onBeforeCompile = function (s, r) { prev.call(m, s, r); Object.assign(s.uniforms, U, { inGl: G });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vInP; uniform vec4 inF;`).replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vec2 d = w.xz - inF.xy; vInP = vec3(d.x * inF.z + d.y * inF.w, w.y, -d.x * inF.w + d.y * inF.z); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL(n, nb)).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= inAmb * mix(0.55, 1.0, inSeen(vInP).r);').replace('#include <opaque_fragment>', LIGHT(n) + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => `${key}|indoor${n},${nb}`; return m; };
  const kit = lit(craftMat({ indoor: Math.round(at[0] * 10) + ',' + Math.round(at[1] * 10) })), mesh = (g, shadow = true) => { const o = new THREE.Mesh(g, kit); o.castShadow = shadow; o.receiveShadow = true; return o; };
  // top: { u0, u1, s0, s1 } of the table; list: what stands on it, [{ u, s, a, w, d, h }]: a box w by d and h high, turned by a. Rays from every spot (half a metre each) to the window and to the lamps
  function* settle({ u0, u1, s0, s1, cell = 0.5 }, list) {
    const X = Math.ceil((u1 - u0) / cell), Y = Math.ceil((s1 - s0) / cell), D = new Uint8Array(X * Y * 4), B = list.map(b => ({ ...b, c: Math.cos(b.a || 0), n: Math.sin(b.a || 0), r: Math.hypot(b.w, b.d) / 2, y: b.y ?? 0 })), P = [], L = lamps.slice(0, 2).map(l => { const o = []; for (let i = 0; i < 6; i++) o.push([l.at[0] + 0.9 * Math.cos(i * 2.4) * Math.sqrt(i / 6), l.at[1], l.at[2] + 0.9 * Math.sin(i * 2.4) * Math.sqrt(i / 6)]); return o; });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) P.push([pane[0] + (pane[1] - pane[0]) * (i + 0.5 + 0.3 * (j - 1)) / 6, pane[2] + (pane[3] - pane[2]) * (j + 0.5) / 3, wall]);
    const hit = (u, s, T) => { const du = T[0] - u, dy = T[1], ds = T[2] - s, l2 = du * du + ds * ds; for (const b of B) { const t = Math.max(0, Math.min(1, ((b.u - u) * du + (b.s - s) * ds) / l2)), ex = u + du * t - b.u, ez = s + ds * t - b.s; if (ex * ex + ez * ez > b.r * b.r) continue; let a = 0, z = 1; const ou = u - b.u, os = s - b.s, x = ou * b.c + os * b.n, y = -ou * b.n + os * b.c, vx = du * b.c + ds * b.n, vy = -du * b.n + ds * b.c; for (const [o, v, lo, hi] of [[x, vx, -b.w / 2, b.w / 2], [y, vy, -b.d / 2, b.d / 2], [0.02, dy, b.y, b.y + b.h]]) { if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) { a = 2; break; } continue; } let p = (lo - o) / v, q = (hi - o) / v; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); z = Math.min(z, q); if (a > z) break; } if (a < z) return true; } return false; };
    for (let j = 0; j < Y; j++) { for (let i = 0; i < X; i++) { const u = u0 + (i + 0.5) * cell, s = s0 + (j + 0.5) * cell, k = (j * X + i) * 4; let a = 0, all = 0; for (const p of P) { const d = p[2] - s, r2 = (p[0] - u) ** 2 + p[1] ** 2 + d * d, w = p[1] * Math.max(d, 0.1) / (r2 * r2); all += w; if (!hit(u, s, p)) a += w; } D[k] = 255 * (all ? a / all : 1); for (let n = 0; n < 2; n++) { let v = 0; if (L[n]) for (const p of L[n]) v += hit(u, s, p) ? 0 : 1; D[k + 1 + n] = L[n] ? 255 * v / L[n].length : 255; } D[k + 3] = 255; } if (j % 8 === 7) yield; }
    const t = new THREE.DataTexture(D, X, Y); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.inV.value = t; U.inO.value.set(u0, s0, 1 / (X * cell), 1 / (Y * cell)); }
  return { U, lit, mesh, kit, settle, dirs };
}
