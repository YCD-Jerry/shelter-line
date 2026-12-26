// The light of a room with a window, worked out in the shader of whatever stands in it. Three lights, and one sees of each where it comes from:
//   the sky, through the window: what faces the window gets it, softly, and less the further off it is (the true formula for a lit
//     rectangle, so a table goes dark away from the window by itself, and a book is light on its one side);
//   lamps: each a cone of light, shut off by the boards that stand beside it;
//   and the window once more, mirrored in whatever is polished: a table top, a mug, a pane.
// The sun itself comes in by W.window (engine/windows.js); all the rest is the hemisphere light of the place, times `amb`.
// And the air of the room can be seen where the sun goes through it (`beams`): every pane throws a slanting box of light, and each
// thing gets as much of it as lies between it and the eye. Worked out exactly, so it has neither bands nor grain; it costs no picture.
//
//   const L = indoor({ at: [x, z], ry, wall: 17.5, pane: [u0, u1, y0, y1], sky: 0xc8dcf4, k: 1.4, amb: 0.7, post: [0.5],
//                      lamps: [{ at: [u, y, s], to: [u, y, s], colour: 0xffb468, k: 3, reach: 14, cone: 0.5 }], boards: [{ u, y0, y1, a: [s, y], b: [s, y], s1 }] });
//   L.lit(material)                 this material stands in that light (whatever hooks it has stay); L.mesh(kit.geo()) a mesh of a Kit in it
//   yield* L.settle(top, list)      once everything stands: how much of the window and of the lamps each spot of a table top sees past the things on it
//     (a floor too, with the tables on it; rays: how many go to the window, across and up. More for a long one)
//   rows: [{ at, to, step: [du, ds], n, colour, k, reach, cone }]     n lamps alike in a row (pendants over a bar): every spot asks the two nearest only, so
//     forty lamps cost as much as eight. dim: 0..1, L.U.inRk.value[i] while it plays
//   share: [of its sky, of its sun]     how much of the place's own light falls on what stands in here. People and the line do not know this room: they have the light
//     of the place. So in a hall full of lamps the place's light is made right for them, and the walls take a small part of it (1, 1: all)
//   beams: { panes: [[u0, u1, y0, y1], ...6 at most], colour, k, far }     the glass, and over how many metres the light fades; every picture L.sun(LOOK.uLkSunD.value)
//     roof: { y, panes: [[u0, u1, s0, s1], ...], k }     and what falls through the glass of a roof that lies y metres up, k times as bright
//   bounce: [{ rect: [u0, u1, s0, s1], colour, k }, ...]     where the sun lies on the floor: from there it goes on, upward, warm, and the wall that has its back to the window is not grey.
//     Worked out like the window: k is what a ceiling would get if it saw nothing but that patch.     y: how high it lies; one that lies high shines down (a pane in the roof, a lit ceiling)
//   id: a word of its own, if two lights are worked out from the same spot (a room and the passage before it)
//   L.glass(geometry)               the panes themselves: they show the light in the air before what lies outside
//   L.dust(W, { n, box: [u0, u1, y0, y1, s0, s1] })     specks that drift, and shine only while they are in the light
//   post: where across the window its posts stand (0..1), one or up to four of them; postW: half of what one takes
//
// A room is measured along ry (u), up (y), and to the right of ry (s). The window lies in the plane s = wall; one looks out of it toward +s.
import * as THREE from 'three';
import { craftMat, rng, held } from 'models/core.js';

// what lies between the eye c and the point q of the light that falls through the panes; both in the room. bs: how far along the wall and how far up the glass lies for each metre into the room
const BEAM = (p, t) => /* glsl */`
  uniform vec4 inBp[${p}]; uniform vec3 inBs; uniform vec4 inBc; ${t ? `uniform vec4 inBq[${t}], inBt;` : ''}
  float inBeam(vec3 c, vec3 q) { vec2 a = c.xy + inBs.xy * (inS - c.z), d = q.xy + inBs.xy * (inS - q.z) - a; d += vec2(1e-4) * (step(0.0, d) * 2.0 - 1.0); float l = distance(c, q), o = 0.0;
    for (int i = 0; i < ${p}; i++) { vec2 m = (inBp[i].xz - a) / d, n = (inBp[i].yw - a) / d, f = min(m, n), g = max(m, n); float e = max(max(f.x, f.y), 0.0), x = min(min(g.x, g.y), 1.0); if (x > e) { float w = (x - e) * l; o += w * w / (w + 0.35) * exp(-max(0.0, inS - mix(c.z, q.z, 0.5 * (e + x))) / inBc.w); } }
    ${t ? `a = c.xz + inBt.xy * (inBt.z - c.y); d = q.xz + inBt.xy * (inBt.z - q.y) - a; d += vec2(1e-4) * (step(0.0, d) * 2.0 - 1.0); for (int i = 0; i < ${t}; i++) { vec2 m = (inBq[i].xz - a) / d, n = (inBq[i].yw - a) / d, f = min(m, n), g = max(m, n); float e = max(max(f.x, f.y), 0.0), x = min(min(g.x, g.y), 1.0); if (x > e) { float w = (x - e) * l; o += inBt.w * w * w / (w + 0.35) * exp((mix(c.y, q.y, 0.5 * (e + x)) - inBt.z) / inBc.w); } }` : ''}
    vec3 v = (q - c) / max(l, 1e-3); return o * (0.45 + 0.9 * pow(max(dot(v, normalize(vec3(inBs.x, inBs.y, 1.0))), 0.0), 3.0)); }`;
const GLSL = (n, b, p, w, o, t) => /* glsl */`
  varying vec3 vInP; uniform vec4 inF, inW, inO, inPost; uniform float inS, inAmb, inGl, inPw; uniform vec2 inSh; uniform vec3 inSky, inHaze; uniform sampler2D inV; ${p ? BEAM(p, t) : ''}
  ${n ? `uniform vec3 inL[${n}], inLd[${n}], inLc[${n}]; uniform vec2 inLr[${n}];` : ''} ${w ? `uniform vec3 inR[${w}], inRd[${w}], inRc[${w}]; uniform vec4 inRr[${w}]; uniform vec2 inRs[${w}]; uniform float inRk[${w}];` : ''} ${b ? `uniform vec4 inBa[${b}], inBb[${b}];` : ''} ${o ? `uniform vec4 inUr[${o}]; uniform vec3 inUc[${o}]; uniform float inUy[${o}];` : ''}
  vec3 inAt(vec3 w) { vec2 d = w.xz - inF.xy; return vec3(d.x * inF.z + d.y * inF.w, w.y, -d.x * inF.w + d.y * inF.z); }
  vec3 inDir(vec3 v) { return vec3(v.x * inF.z + v.z * inF.w, v.y, -v.x * inF.w + v.z * inF.z); }
  float inEdge(vec3 a, vec3 b, vec3 n) { vec3 g = cross(a, b); return acos(clamp(dot(a, b), -0.9999, 0.9999)) * dot(g, n) / max(length(g), 1e-4); }
  // the light of the pane on a surface: 0 none, 1 if it saw nothing but sky
  float inPane(vec3 q, vec3 n) { vec3 a = normalize(vec3(inW.x, inW.z, inS) - q), b = normalize(vec3(inW.y, inW.z, inS) - q), c = normalize(vec3(inW.y, inW.w, inS) - q), d = normalize(vec3(inW.x, inW.w, inS) - q); return max(0.0, inEdge(a, b, n) + inEdge(b, c, n) + inEdge(c, d, n) + inEdge(d, a, n)) * 0.159; }
  ${o ? `// what comes up from a patch of sun on the floor
  float inUp(vec3 q, vec3 n, vec4 r, float y) { vec3 a = normalize(vec3(r.x, y, r.z) - q), b = normalize(vec3(r.y, y, r.z) - q), c = normalize(vec3(r.y, y, r.w) - q), d = normalize(vec3(r.x, y, r.w) - q); return max(0.0, (y > 1.0 ? -0.159 : 0.159) * (inEdge(a, b, n) + inEdge(b, c, n) + inEdge(c, d, n) + inEdge(d, a, n))); }` : ''}
  ${b ? `// a board beside a lamp: it stands in the plane u = Ba.x from y0 to y1, its front edge slants from Bb.xy (s at the foot, s at the head) back to Bb.z
  float inShut(vec3 q, vec3 l) { float o = 1.0; for (int i = 0; i < ${b}; i++) { float a = q.x - inBa[i].x, c = l.x - inBa[i].x; if (a * c >= 0.0) continue; float t = a / (a - c); vec3 h = mix(q, l, t); float e = 0.12 + 0.10 * t * distance(q, l), y = clamp((h.y - inBa[i].y) / (inBa[i].z - inBa[i].y), 0.0, 1.0), f = mix(inBb[i].x, inBb[i].y, y); o *= 1.0 - smoothstep(-e, e, h.z - f) * smoothstep(-e, e, inBa[i].z - h.y) * smoothstep(-e, e, h.y - inBa[i].y) * smoothstep(-e, e, inBb[i].z - h.z); } return o; }` : 'float inShut(vec3 q, vec3 l) { return 1.0; }'}
  vec3 inSeen(vec3 q) { vec2 u = (q.xz - inO.xy) * inO.zw; if (inO.z <= 0.0 || u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return vec3(1.0); return mix(texture2D(inV, u).rgb, vec3(1.0), smoothstep(0.25, 1.1, q.y)); }`;
const LIGHT = (n, p, w, o) => /* glsl */`{
  vec3 q = vInP, m = normalize(inDir(inverseTransformDirection(normal, viewMatrix))), v = normalize(q - inAt(cameraPosition)), seen = inSeen(q), r = reflect(v, m); float dull = clamp(roughnessFactor, 0.05, 1.0), sh = (1.0 - dull) * (1.0 - dull);
  vec3 got = inSky * (inPane(q, m) * seen.r); float fr = 0.04 + 0.96 * pow(clamp(1.0 - abs(dot(m, v)), 0.0, 1.0), 5.0); fr = mix(fr, 0.75, metalnessFactor); vec3 tint = mix(vec3(1.0), diffuseColor.rgb, metalnessFactor), sheen = vec3(0.0);
  if (r.z > 0.03) { float t = (inS - q.z) / r.z, e = 0.25 + dull * 0.55 * t; vec2 h = q.xy + r.xy * t, a = smoothstep(vec2(inW.x, inW.z) - e, vec2(inW.x, inW.z) + e, h) * (1.0 - smoothstep(vec2(inW.y, inW.w) - e, vec2(inW.y, inW.w) + e, h));
    vec4 bs = abs(h.x - inW.x - (inW.y - inW.x) * inPost); float bar = min(min(bs.x, bs.y), min(bs.z, bs.w)); sheen += mix(inHaze, inSky, clamp((h.y - inW.z) / (inW.w - inW.z), 0.0, 1.0)) * (a.x * a.y * (1.0 - 0.7 * (1.0 - smoothstep(inPw, inPw + 0.2 + e, bar))) * step(0.0, t) * (0.35 + 0.65 * seen.r)); }
  ${n ? `for (int i = 0; i < ${n}; i++) { vec3 d = inL[i] - q; float r2 = dot(d, d), k = 1.0 / (1.0 + r2 / (inLr[i].x * inLr[i].x)); d *= inversesqrt(r2); k *= smoothstep(inLr[i].y - 0.30, inLr[i].y + 0.10, dot(-d, inLd[i])) * inShut(q, inL[i]) * (i == 0 ? seen.g : seen.b); got += inLc[i] * (k * clamp(dot(m, d) * 0.88 + 0.12, 0.0, 1.0)); sheen += inLc[i] * (k * 0.6 * pow(max(dot(r, d), 0.0), mix(60.0, 6.0, dull))); }` : ''}
  ${w ? `for (int i = 0; i < ${w}; i++) { float a = clamp(dot(q.xz - inR[i].xz, inRs[i]) / dot(inRs[i], inRs[i]), 0.0, inRr[i].z), o = min(floor(a), inRr[i].z - 1.0); for (int j = 0; j < 2; j++) { vec3 l = inR[i]; l.xz += inRs[i] * (o + float(j)); vec3 d = l - q; float r2 = dot(d, d), k = inRk[i] / (1.0 + r2 / (inRr[i].x * inRr[i].x)); d *= inversesqrt(r2); k *= smoothstep(inRr[i].y - 0.30, inRr[i].y + 0.10, dot(-d, inRd[i])); got += inRc[i] * (k * clamp(dot(m, d) * 0.88 + 0.12, 0.0, 1.0)); sheen += inRc[i] * (k * 0.6 * pow(max(dot(r, d), 0.0), mix(60.0, 6.0, dull))); } }` : ''}
  ${o ? `for (int i = 0; i < ${o}; i++) got += inUc[i] * inUp(q, m, inUr[i], inUy[i]);` : ''}
  outgoingLight += diffuseColor.rgb * got * (1.0 - 0.6 * metalnessFactor) + tint * sheen * (fr * sh * 1.7 * inGl); ${p ? 'outgoingLight += inBc.rgb * inBeam(inAt(cameraPosition), q);' : ''} }`;

export function indoor({ at, ry, wall, pane, post = 0.5, postW = 0.7, sky = 0xc8dcf4, haze = null, k = 1.4, amb = 0.7, share = [1, 1], lamps = [], rows = [], boards = [], beams = null, bounce = [], id = '' }) {
  const V = (a) => new THREE.Vector3(...a), C = (c, k) => new THREE.Color(c).multiplyScalar(k), n = lamps.length, nr = rows.length, nb = boards.length, np = beams ? beams.panes.length : 0, nu = bounce.length, nt = beams?.roof ? beams.roof.panes.length : 0, posts = [].concat(post), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const U = { inF: { value: new THREE.Vector4(at[0], at[1], Math.sin(ry), Math.cos(ry)) }, inW: { value: new THREE.Vector4(...pane) }, inS: { value: wall }, inPost: { value: new THREE.Vector4(...[0, 1, 2, 3].map(i => posts[i] ?? -99)) }, inPw: { value: postW }, inAmb: { value: amb }, inSh: { value: new THREE.Vector2(...share) }, inSky: { value: C(sky, k) }, inHaze: { value: C(haze ?? sky, k) }, inV: { value: white }, inO: { value: new THREE.Vector4(0, 0, 0, 0) } };
  if (n) Object.assign(U, { inL: { value: lamps.map(l => V(l.at)) }, inLd: { value: lamps.map(l => V(l.to).sub(V(l.at)).normalize()) }, inLc: { value: lamps.map(l => C(l.colour ?? 0xffb468, l.k ?? 3)) }, inLr: { value: lamps.map(l => new THREE.Vector2(l.reach ?? 14, l.cone ?? 0.5)) } });
  if (nr) Object.assign(U, { inR: { value: rows.map(l => V(l.at)) }, inRd: { value: rows.map(l => V(l.to ?? [l.at[0], l.at[1] - 1, l.at[2]]).sub(V(l.at)).normalize()) }, inRc: { value: rows.map(l => C(l.colour ?? 0xffb468, l.k ?? 3)) }, inRr: { value: rows.map(l => new THREE.Vector4(l.reach ?? 5, l.cone ?? 0.5, l.n - 1, 0)) }, inRs: { value: rows.map(l => new THREE.Vector2(...l.step)) }, inRk: held({ value: rows.map(l => l.dim ?? 1) }) });
  if (nb) Object.assign(U, { inBa: { value: boards.map(b => new THREE.Vector4(b.u, b.y0 ?? 0, b.y1, 0)) }, inBb: { value: boards.map(b => new THREE.Vector4(b.s0, b.s0top ?? b.s0, b.s1, 0)) } });
  if (np) { const c = C(beams.colour ?? 0xffe8c4, beams.k ?? 0.05); Object.assign(U, { inBp: { value: beams.panes.map(p => new THREE.Vector4(...p)) }, inBs: { value: new THREE.Vector3(0, 0.6, 0) }, inBc: { value: new THREE.Vector4(c.r, c.g, c.b, beams.far ?? 12) } }); }
  if (nt) Object.assign(U, { inBq: { value: beams.roof.panes.map(p => new THREE.Vector4(...p)) }, inBt: { value: new THREE.Vector4(0, 0, beams.roof.y, beams.roof.k ?? 1) } });
  if (nu) Object.assign(U, { inUr: { value: bounce.map(q => new THREE.Vector4(...q.rect)) }, inUc: held({ value: bounce.map(q => C(q.colour ?? 0xffe4c2, q.k ?? 1)) }), inUy: { value: bounce.map(q => q.y ?? -0.4) } });
  // D: how the sun slants, x and z for each metre of height (look.js uLkSunD)
  const sun = (D) => { if (!np) return; const a = Math.sin(ry), b = Math.cos(ry), s = Math.max(0.05, -D.x * b + D.y * a); U.inBs.value.set((D.x * a + D.y * b) / s, 1 / s, 0); if (nt) { U.inBt.value.x = D.x * a + D.y * b; U.inBt.value.y = s; } };
  const done = new WeakSet(), dirs = lamps.map(l => l.at);
  const lit = (m, { gloss = 1 } = {}) => { if (done.has(m)) return m; done.add(m); const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), G = { value: gloss };
    m.onBeforeCompile = function (s, r) { prev.call(m, s, r); Object.assign(s.uniforms, U, { inGl: G });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vInP; uniform vec4 inF;`).replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n w = modelMatrix * w; vec2 d = w.xz - inF.xy; vInP = vec3(d.x * inF.z + d.y * inF.w, w.y, -d.x * inF.w + d.y * inF.z); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL(n, nb, np, nr, nu, nt)).replace('#include <lights_fragment_end>', `#if defined(RE_IndirectDiffuse)\n irradiance *= inSh.x;\n#endif\n#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= inAmb * mix(0.55, 1.0, inSeen(vInP).r); reflectedLight.directDiffuse *= inSh.y; reflectedLight.directSpecular *= inSh.y;`).replace('#include <opaque_fragment>', LIGHT(n, np, nr, nu) + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => `${key}|indoor${n},${nb},${np},${nr}${nu || nt ? ',' + nu + ',' + nt : ''}`; return m; };
  const kit = lit(craftMat({ indoor: Math.round(at[0] * 10) + ',' + Math.round(at[1] * 10) + id })), mesh = (g, shadow = true) => { const o = new THREE.Mesh(g, kit); o.castShadow = shadow; o.receiveShadow = true; return o; };
  // top: { u0, u1, s0, s1 } of the table; list: what stands on it, [{ u, s, a, w, d, h }]: a box w by d and h high, turned by a. Rays from every spot (half a metre each) to the window and to the lamps
  function* settle({ u0, u1, s0, s1, cell = 0.5, rays = [6, 3] }, list) {
    const X = Math.ceil((u1 - u0) / cell), Y = Math.ceil((s1 - s0) / cell), D = new Uint8Array(X * Y * 4), B = list.map(b => ({ ...b, c: Math.cos(b.a || 0), n: Math.sin(b.a || 0), r: Math.hypot(b.w, b.d) / 2, y: b.y ?? 0 })), P = [], L = lamps.slice(0, 2).map(l => { const o = []; for (let i = 0; i < 6; i++) o.push([l.at[0] + 0.9 * Math.cos(i * 2.4) * Math.sqrt(i / 6), l.at[1], l.at[2] + 0.9 * Math.sin(i * 2.4) * Math.sqrt(i / 6)]); return o; });
    for (let i = 0; i < rays[0]; i++) for (let j = 0; j < rays[1]; j++) P.push([pane[0] + (pane[1] - pane[0]) * (i + 0.5 + 0.3 * (j - 1)) / rays[0], pane[2] + (pane[3] - pane[2]) * (j + 0.5) / rays[1], wall]);
    const hit = (u, s, T) => { const du = T[0] - u, dy = T[1], ds = T[2] - s, l2 = du * du + ds * ds; for (const b of B) { const t = Math.max(0, Math.min(1, ((b.u - u) * du + (b.s - s) * ds) / l2)), ex = u + du * t - b.u, ez = s + ds * t - b.s; if (ex * ex + ez * ez > b.r * b.r) continue; let a = 0, z = 1; const ou = u - b.u, os = s - b.s; for (let e = 0; e < 3; e++) { const o = e === 0 ? ou * b.c + os * b.n : e === 1 ? -ou * b.n + os * b.c : 0.02, v = e === 0 ? du * b.c + ds * b.n : e === 1 ? -du * b.n + ds * b.c : dy, lo = e === 0 ? -b.w / 2 : e === 1 ? -b.d / 2 : b.y, hi = e === 0 ? b.w / 2 : e === 1 ? b.d / 2 : b.y + b.h; if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) { a = 2; break; } continue; } const p = (lo - o) / v, q = (hi - o) / v; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); if (a > z) break; } if (a < z) return true; } return false; };
    for (let j = 0; j < Y; j++) { for (let i = 0; i < X; i++) { const u = u0 + (i + 0.5) * cell, s = s0 + (j + 0.5) * cell, k = (j * X + i) * 4; let a = 0, all = 0; for (const p of P) { const d = p[2] - s, r2 = (p[0] - u) ** 2 + p[1] ** 2 + d * d, w = p[1] * Math.max(d, 0.1) / (r2 * r2); all += w; if (!hit(u, s, p)) a += w; } D[k] = 255 * (all ? a / all : 1); for (let n = 0; n < 2; n++) { let v = 0; if (L[n]) for (const p of L[n]) v += hit(u, s, p) ? 0 : 1; D[k + 1 + n] = L[n] ? 255 * v / L[n].length : 255; } D[k + 3] = 255; } if (j % 8 === 7) yield; }
    const t = new THREE.DataTexture(D, X, Y); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.inV.value = t; U.inO.value.set(u0, s0, 1 / (X * cell), 1 / (Y * cell)); }
  // ---- the air: seen before the panes, and by the dust in it. Both add light, neither hides anything
  const uv = { inF: U.inF, inS: U.inS, inBp: U.inBp, inBs: U.inBs, inBc: U.inBc, ...(nt && { inBq: U.inBq, inBt: U.inBt }) }, ROOM = `uniform vec4 inF; uniform float inS; vec3 inAt(vec3 w) { vec2 d = w.xz - inF.xy; return vec3(d.x * inF.z + d.y * inF.w, w.y, -d.x * inF.w + d.y * inF.z); }`;
  const glass = (g, { gleam = 0.02 } = {}) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...uv, gl: { value: C(sky, gleam) } }, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <clipping_planes_pars_fragment>
      varying vec3 vP; uniform vec3 gl; ${ROOM} ${BEAM(np, nt)}
      void main() {
      #include <clipping_planes_fragment>
      vec3 q = inAt(vP), c = inAt(cameraPosition); float f = 1.0 - abs(normalize(q - c).z); gl_FragColor = vec4(inBc.rgb * inBeam(c, q) + gl * (0.4 + 2.0 * f * f), 1.0); }` }), o = new THREE.Mesh(g, m); o.name = 'panes'; o.renderOrder = 0.7; return o; };
  const dust = (W, { n: N = 420, box, size = 0.05, colour = 0xfff0d2, op = 0.9, seed = 1 } = {}) => { const r = rng(seed * 57 + 3), P = [], A = []; for (let i = 0; i < N; i++) { P.push(r(), r(), r()); A.push(r(), r(), r(), r()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const u = { ...uv, t: { value: 0 }, px: { value: 900 }, size: { value: size }, op: { value: op }, col: { value: new THREE.Color(colour) }, b0: { value: new THREE.Vector3(box[0], box[2], box[4]) }, b1: { value: new THREE.Vector3(box[1], box[3], box[5]) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 aA; uniform vec3 b0, b1; uniform float t, px, size; uniform vec4 inF, inBp[${np}]; uniform float inS; uniform vec3 inBs; varying float vA;
      void main() { vec3 l = b1 - b0, q = b0 + mod(position * l + vec3(0.05, 0.03, -0.09) * t * (0.4 + aA.x) + 0.35 * sin(t * (0.10 + 0.16 * aA.yzx) + aA.wxy * 6.28), l); vec2 p = q.xy + inBs.xy * (inS - q.z); float in_ = 0.0; for (int i = 0; i < ${np}; i++) { vec2 e = min(p - inBp[i].xz, inBp[i].yw - p); in_ = max(in_, smoothstep(0.0, 0.12, min(e.x, e.y))); }
        vA = in_ * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (0.5 + 1.6 * aA.y) + aA.z * 6.28), 2.0)); vec4 w = vec4(inF.x + q.x * inF.z - q.z * inF.w, q.y, inF.y + q.x * inF.w + q.z * inF.z, 1.0), mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; float z = size * (0.5 + aA.w) * px / -mvPosition.z; gl_PointSize = vA > 0.0 ? clamp(z, 1.4, 14.0) : 0.0; vA *= min(1.0, z / 1.4);
      #include <clipping_planes_vertex>
      }`, fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 col; uniform float op; varying float vA; void main() {
      #include <clipping_planes_fragment>
      float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(col * (vA * op * (1.0 - smoothstep(0.25, 1.0, d))), 1.0); }` }), o = new THREE.Points(g, m), v = new THREE.Vector2(); o.name = 'dust in the light'; o.frustumCulled = false; o.renderOrder = 5; W.each((b, dt, t) => { u.t.value = t + 7; }); W.before((R, cam) => { R.getDrawingBufferSize(v); u.px.value = v.y / (2 * Math.tan(cam.fov * Math.PI / 360)); }); return W.add(o, 0, 0); };
  return { U, lit, mesh, kit, settle, dirs, sun, glass, dust };
}
