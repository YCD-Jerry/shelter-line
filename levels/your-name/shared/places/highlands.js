// Mountain country seen from the air: a river that winds through its own valley, spurs that come down to it from both sides, ridge
// behind ridge. The slopes are clothed as Japanese hills are: blocks of planted cedar, dark and even, against woods of many greens;
// red pines along the crests, here and there a cutting with rows of young trees; below them pale gravel, green water, a road.
// Everything is about one fifth of life size (a cedar 5 m, the road 1.3 m wide). After no picture: forms from relief.js, trees from grove.js.
//
//   const land = yield* highlands(W, { from: 700, to: 1300 });     along u from..to, across v -wide..wide, y absolute
//   LAND.add(land.group, 0, 0, { ry: -PI / 4 });                   its own x is u, its own z is v
//   land.h(u, v)  the ground's height    land.air, land.sun  the light and air, for whatever else stands in it (inAir() here, woodland.js)
//
// eyes: the points [u, y, v] it is seen from: what none of them sees is not built. keep: a height nothing may pass within `clear`
// metres of the middle (a way hangs there). join: { h(u, v), long }: the height of the land that goes on after `to`, met within `long` metres;
// join.lake: { u, v, r, y }: a round water there (its disc and level): the river comes out of it over a weir, and land.cut(u, v, y) opens that land for it
import * as THREE from 'three';
import { Kit, box, tube, rod, held, clamp, lerp, smooth, PAINT, METAL } from 'models/core.js';
import { relief, course, Field, skyOn, rnd, lattice } from './relief.js';
import { country, AIR } from './grove.js';
import { plots, lie, plant } from './woodland.js';

const V = /* glsl */`#include <common>
#include <clipping_planes_pars_vertex>
attribute vec3 aC; attribute vec4 aG; varying vec3 vC, vN, vW; varying vec4 vG; varying vec2 vL;
#ifdef RUN
attribute vec3 aQ; varying vec3 vQ;
#endif
void main() { vL = position.xz; vC = aC * aC; vG = aG; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  #ifdef RUN
  vQ = aQ;
  #endif
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
// aG: the sun that reaches it, the sky it sees, how much is grass (it is uneven, and dry in places), how wet
const LAND = /* glsl */`#include <common>
#include <clipping_planes_pars_fragment>
varying vec3 vC, vN, vW; varying vec4 vG; varying vec2 vL;
${AIR}
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN), c = vC; float d = distance(vW, cameraPosition), near = 1.0 - smoothstep(60.0, 260.0, d);
  #ifdef FIELD
  float a = hlN(vL * 0.62), b = hlN(vL * 2.3 + 5.0), e = hlN(vL * 0.17 + 9.0); c *= mix(1.0, 0.66 + 0.40 * a + 0.28 * mix(0.5, b, near), 0.30 + 0.70 * vG.z);
  c = mix(c, c * vec3(1.32, 1.10, 0.72), smoothstep(0.46, 0.74, e) * vG.z * 0.8); c *= 1.0 - 0.42 * vG.w;
  vec2 g = vec2(hlN(vL * 1.7 + vec2(0.5, 0.0)) - hlN(vL * 1.7 - vec2(0.5, 0.0)), hlN(vL * 1.7 + vec2(0.0, 0.5)) - hlN(vL * 1.7 - vec2(0.0, 0.5))); n = normalize(n - vec3(g.x, 0.0, g.y) * (0.22 + 0.5 * vG.z) * near);
  #endif
  #ifdef PLAIN
  // (a dry wall, footings() in vale.js: field stones in uneven courses with dark joints, moss in the lowest; far off only their colours)
  if (vG.w > 0.9) { vec2 t = normalize(vec2(-n.z, n.x) + 1e-5), p = vec2(dot(vW.xz, t), vW.y) + (vec2(hlN(vW.xz * 0.9 + vW.y), hlN(vW.xz * 0.9 - vW.y + 9.0)) - 0.5) * vec2(0.5, 0.34); float px = fwidth(p.x) + fwidth(p.y), ro = floor(p.y / 0.72), x = p.x / (0.95 + 0.4 * hlH(vec2(ro, 3.0))) + 9.0 * hlH(vec2(ro, 7.0)), ce = floor(x); vec2 id = vec2(ce, ro + floor(vL.x * 0.05) * 13.0), f = vec2(fract(x), fract(p.y / 0.72));
    float e = min(min(f.x, 1.0 - f.x) * 1.15, min(f.y, 1.0 - f.y) * 0.72), k = 1.0 - smoothstep(0.25, 1.1, px); c *= mix(1.0, 0.70 + 0.52 * hlH(id), 0.35 + 0.65 * k); c = mix(c, c * vec3(1.10, 1.0, 0.84), hlH(id + 5.0) * k); c = mix(c, vec3(0.115, 0.165, 0.050), 0.7 * smoothstep(0.55, 0.95, hlN(vW.xz * 0.35 + 4.0) * 0.5 + 0.75 * (1.0 - smoothstep(0.7, 2.3, vG.z * 8.0)))); c *= mix(0.88, 0.46 + 0.54 * smoothstep(0.02, 0.10 + 0.5 * px, e), k);
    n = normalize(n + (vec3(t.x, 0.0, t.y) * (hlH(id + 2.0) - 0.5) + vec3(0.0, hlH(id + 3.0) - 0.3, 0.0)) * 0.5 * k); }
  #endif
  float nl = max(dot(n, hlSun), 0.0) * vG.x * hlCloud(vL); vec3 amb = mix(hlLow, hlSky, 0.5 + 0.5 * n.y) * (0.24 + 0.90 * vG.y) * uLkShade, up = mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), 0.25) * uLkLift * (0.30 + 0.70 * vG.y) * uLkShade;      // (up: raised in the shade as everything near is, look.js)
  c = c * (amb + hlSunC * nl) + up; float gr = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(gr) * vec3(0.62, 0.98, 1.05), 0.6 * uLkMoon);
  gl_FragColor = vec4(hlFar(c, vW), 1.0);
}`;
// running water: green where it is deep, clear at its edges, white where it falls over stones; it shows the sky, and the sun in splinters
// aQ: metres along, metres across, how deep
const RUN = /* glsl */`#include <common>
#include <clipping_planes_pars_fragment>
varying vec3 vC, vN, vW, vQ; varying vec4 vG; varying vec2 vL; uniform vec3 hlZen, deep;
${AIR}
void main() {
  #include <clipping_planes_fragment>
  vec2 q = vQ.xy; float dp = vQ.z, T = hlT, d = distance(vW, cameraPosition), near = 1.0 - smoothstep(90.0, 380.0, d);
  vec2 p1 = q * vec2(0.55, 1.2) + vec2(T * 0.9, 0.0), p2 = q * vec2(1.5, 2.6) + vec2(T * 1.6, 3.0); float h0 = hlN(p1), hx = hlN(p1 + vec2(0.35, 0.0)), hy = hlN(p1 + vec2(0.0, 0.35)), k0 = hlN(p2), kx = hlN(p2 + vec2(0.35, 0.0)), ky = hlN(p2 + vec2(0.0, 0.35));
  vec2 g = (vec2(hx, hy) - h0) * 0.30 + (vec2(kx, ky) - k0) * 0.26 * near; vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(cameraPosition - vW), r = reflect(-v, n); r.y = abs(r.y);
  float fr = 0.035 + 0.965 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), sun = vG.x * hlCloud(vL), rap = vG.z;
  vec3 light = (hlSky + uLkLift * 0.4) * uLkShade * (0.4 + 0.6 * vG.y) + hlSunC * 0.62 * sun, body = mix(vec3(0.46, 0.60, 0.47), deep, smoothstep(0.04, 0.62, dp)) * light;
  float foam = smoothstep(0.60 - 0.22 * rap, 0.86 - 0.22 * rap, k0 * 0.6 + h0 * 0.4) * rap + (1.0 - smoothstep(0.015, 0.06, dp)) * 0.35 * k0; body = mix(body, vec3(0.92, 0.96, 0.97) * light, clamp(foam, 0.0, 0.9));
  vec3 sky = mix(mix(hlHor, hlMid, smoothstep(0.0, 0.34, r.y)), hlZen, smoothstep(0.30, 0.95, r.y)); vec3 c = mix(body, sky, clamp(fr * 1.25, 0.0, 1.0) * (1.0 - 0.7 * clamp(foam, 0.0, 1.0)));
  float s = max(dot(r, hlSun), 0.0); c += hlSunC * sun * (pow(s, 420.0) * 7.0 + pow(s, 60.0) * 0.32);
  gl_FragColor = vec4(hlFar(c, vW), 1.0);
}`;
const mats = new WeakMap();
export const matOf = (air, kind) => { let m = mats.get(air); if (!m) mats.set(air, m = {}); return m[kind] ||= new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: kind === 'run' ? RUN : LAND, uniforms: kind === 'run' ? { ...air, deep: { value: new THREE.Color(0x1f7a6c) } } : air, defines: { [kind.toUpperCase()]: 1 }, clipping: true, side: kind === 'plain' ? THREE.DoubleSide : THREE.FrontSide }); };
const B = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
// a surface of rows: f(i, j) gives [x, y, z, colour, sun, sky, third, fourth] (and for water aQ); keep(i, j): is that cell there
export function skin(ni, nj, f, mat, keep = () => true, water = false) {
  const P = new Float32Array(ni * nj * 3), N = new Float32Array(ni * nj * 3), C = new Uint8Array(ni * nj * 4), G = new Uint8Array(ni * nj * 4), Q = water && new Float32Array(ni * nj * 3), I = [];
  for (let i = 0, k = 0; i < ni; i++) for (let j = 0; j < nj; j++, k++) { const q = f(i, j), c = q[3]; P[k * 3] = q[0]; P[k * 3 + 1] = q[1]; P[k * 3 + 2] = q[2]; if (water) Q.set(q[8], k * 3); C[k * 4] = B(Math.sqrt(c.r)); C[k * 4 + 1] = B(Math.sqrt(c.g)); C[k * 4 + 2] = B(Math.sqrt(c.b)); for (let a = 0; a < 4; a++) G[k * 4 + a] = B(q[4 + a] ?? 0); }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) if (keep(i, j)) { const a = i * nj + j, b = a + 1, c = a + nj, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aG', new THREE.BufferAttribute(G, 4, true)); if (water) g.setAttribute('aQ', new THREE.BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = false; return o;
}
// small things made with a Kit, in the same light and air
export function inAir(geo, air, kind = 'plain') {
  const n = geo.attributes.position.count, src = geo.attributes.color, C = new Uint8Array(n * 4), G = new Uint8Array(n * 4).fill(255), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) C[i * 4 + a] = B(Math.sqrt(Math.max(0, src ? src.getComponent(i, a) : 1))); G[i * 4 + 2] = kind === 'field' ? 60 : 0; G[i * 4 + 3] = 0; }
  g.setAttribute('position', geo.attributes.position); g.setAttribute('normal', geo.attributes.normal); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aG', new THREE.BufferAttribute(G, 4, true)); g.setIndex(geo.index); g.computeBoundingSphere(); const o = new THREE.Mesh(g, matOf(air, kind)); o.castShadow = o.receiveShadow = false; return o;
}

const FLOOR = new THREE.Color(0x2b4a2c), DUFF = new THREE.Color(0x24382a), GRASS = new THREE.Color(0x6d9442), DRY = new THREE.Color(0x9a8f5c), GRAVEL = new THREE.Color(0xdcd6c6), WET = new THREE.Color(0x8d8f7c), TAR = new THREE.Color(0x8d9195), WALL = new THREE.Color(0xb4b4ab), MOSS = new THREE.Color(0x5e8a40);

export function* highlands(W, { from = 700, to = 1300, wide = 430, low = -74, rise = 8, seed = 3, up = 310, cut = 0.55, steep = 0.73, keep = -9, clear = 18, sun = [31.1, 26, 2.83], eyes = null, join = null, turn = 0, village = 1030, air = {},
  bridge = 957,
  path = [[706, 470], [703, 380], [709, 290], [702, 200], [708, 130], [722, 66], [748, 14], [784, -30], [850, -52], [925, -6], [990, 48], [1065, 54], [1130, 4], [1195, -46], [1270, -40], [1340, 2], [1420, 10]] } = {}) {
  const u0 = from - 40, end = to + (join ? join.long ?? 30 : 0), long = end + 60 - u0, R = course(path, 2), r = rnd(seed * 101), BED = 12, out = R.find(p => p.u > from + 40).s, lake = join?.lake, WR = lake ? R.find(p => Math.hypot(p.u - lake.u, p.v - lake.v) < lake.r) : null, src = WR ? WR.s : R.long, bedY = (s) => low + 0.6 + (lake ? lake.y - 1.7 - low - 0.6 : rise) * smooth((s - out) / (src - out)), wob = (v) => 8 + 16 * Math.abs(Math.sin(v * 0.021 + 1) * Math.sin(v * 0.0083)) + 7 * Math.abs(Math.sin(v * 0.06));
  { const c = Math.cos(turn), t = Math.sin(turn); sun = [sun[0] * c - sun[2] * t, sun[1], sun[0] * t + sun[2] * c]; } const A = country(W, { floor: low, turn, ...air });
  // a shelf of level ground inside the bend at u = village: fields, and a dozen roofs
  const VP = R.reduce((a, p) => Math.abs(p.u - village) < Math.abs(a.u - village) ? p : a), VS = Math.sign(VP.bend) || 1, shelf = (q) => { const k = (q.s - VP.s) / 66; return village && Math.abs(k) < 1 ? VS * q.x - BED < 40 * Math.sqrt(1 - k * k) && VS * q.x > BED : false; }, shelfY = (s) => bedY(s) + 4.6;
  const cut_ = (u, v, y) => { if (!lake) return y; const q = R.near(u, v); return q.d > 22 ? y : lerp(Math.min(y, lake.y - 1.2), y, smooth((q.d - 13) / 9)); };
  // ---- the form
  const M = yield* relief({ u0, v0: -wide - 30, nu: Math.round((long + 40) / 8), nv: Math.round((wide + 30) / 4) + 1, cell: 8, seed, steps: 60, cut, steep,
    base: (u, v) => { if (u < from + wob(v)) return low; if (Math.abs(v) > wide + 10) return low + 14; const q = R.near(u, v); return q.d < BED + 1 ? bedY(q.s) + 0.8 : shelf(q) ? shelfY(q.s) : null; },
    lift: (u, v) => { const a = Math.abs(v); return up * (0.30 + 0.9 * smooth((a - 10) / 260)) * (0.35 + 0.75 * smooth((u - from + 30) / 220)) * (1 - 0.55 * smooth((a - 340) / 100)) * (0.80 + 0.40 * Math.sin(u * 0.0113 + v * 0.0047 + 2) * Math.sin(v * 0.0137 - u * 0.0041 + 1)); } });
  const roof = (v) => keep - 5 + Math.max(0, Math.abs(v) - clear) * 0.7, noise = lattice(5);
  // a road beside the river, some metres above it; it changes sides once, over a bridge
  const over = R.find(p => p.u > bridge).s, RD = []; { let side = 1; for (let s = 30; s < R.long - 20; s += 26) { const p = R.at(s); if (s > over) side = -1; const k = Math.abs(s - over) < 27 ? 0.72 : 1, off = side * (BED + 5.5 + 2.4 * Math.sin(s * 0.031)) * k; RD.push([p.u - p.dv * off, p.v + p.du * off]); } }
  const D = course(RD, 2), XP = R.at(over), XB = D.reduce((a, p) => Math.hypot(p.u - XP.u, p.v - XP.v) < Math.hypot(a.u - XP.u, a.v - XP.v) ? p : a), LB = 32; { const b = { ...XB }; D.forEach(p => { const e = p.s - b.s, w = smooth((Math.abs(e) - LB / 2 - 2) / 16); if (w < 1) { p.u = lerp(b.u + b.du * e, p.u, w); p.v = lerp(b.v + b.dv * e, p.v, w); } }); D.forEach((p, i) => { const a = D[Math.max(0, i - 1)], c = D[Math.min(D.length - 1, i + 1)], l = Math.hypot(c.u - a.u, c.v - a.v) || 1; p.du = (c.u - a.u) / l; p.dv = (c.v - a.v) / l; }); }
  const roadY = (s) => { const q = clamp(s * R.long / D.long, 0, R.long); return bedY(q) + lerp(1.3, 5.2, smooth((q - out) / 90)); };
  const last = join ? to - 14 : end - 2; const F = new Field(u0, -wide - 14, Math.round(long / 4), Math.round((wide + 14) / 2) + 1, 4), river = F.like(), road = F.like(), flat = F.like(); river.fill((u, v, k) => { const q = R.near(u, v); flat.a[k] = shelf(q) ? 1 : 0; return q.d; }); yield; road.fill((u, v, k) => river.a[k] < 60 && u < last + 3 ? D.near(u, v).d : 99); yield;
  F.fill((u, v, k) => { let y = M.at(u, v); const d = river.a[k]; y += (noise(u * 0.09, v * 0.09) - 0.5) * 2.2 * smooth((d - 14) / 20) * smooth((u - from - 10) / 30); const t = roof(v); if (y > t - 6) { const q = clamp((y - t + 6) / 12); y = Math.abs(v) < clear + 90 ? Math.min(y, t - 6 + 6 * (2 * q - q * q)) : y; } if (flat.a[k]) y = Math.min(y, shelfY(R.near(u, v).s)); if (d < BED + 9) y = lerp(Math.min(y, bedY(R.near(u, v).s) - 0.7), y, smooth((d - BED - 1) / 8)); if (join) y = lerp(y, cut_(u, v, join.h(u, v)), smooth((u - to) / (join.long ?? 30))); return y; }); yield;
  // ---- what grows where: blocks with straight borders, as woods are owned
  const plot = plots(seed);
  const K = skyOn(F), kindAt = (u, v) => { const d = river.at(u, v); if (flat.at(u, v) > 0.35 || u < from + wob(v) + 2) return 'field'; if (d < BED + 16 + 6 * noise(u * 0.07, v * 0.07)) return 'bank'; const c = plot(u, v), k = K.at(u, v); if (k > 0.86 && c.a !== 'cedar' && noise(u * 0.05 + 9, v * 0.05) > 0.42) return 'pine'; if ((u < from + 60 || Math.abs(v) < 110) && (c.a === 'cut' || c.a === 'young')) return c.tint & 1 ? 'broad' : 'cedar'; return c.a; };
  if (!eyes) { eyes = []; for (let u = from - 440; u < to; u += 45) for (const y of [8, 15]) eyes.push([u, y, 0]); }
  const stands = (u, v) => { const e = from + wob(v); if (u < e - 3 || river.at(u, v) < BED + 1.5) return null; const k = u < e + 2 ? 'broad' : kindAt(u, v); return k === 'field' ? null : k; }, L = yield* lie(F, stands, { sun, eyes }), { S0, sky, seen } = L;
  // ---- the ground
  const G = new THREE.Group(); G.name = 'highlands'; const c1 = new THREE.Color(), fm = matOf(A, 'field'), cw = 5, cu = Math.ceil((end - from + 8) / cw), cv = Math.round(wide * 2 / cw), PART = 40;
  const soil = (u, v, y) => { const k = kindAt(u, v), d = river.at(u, v), n = noise(u * 0.11 + 3, v * 0.11); c1.copy(k === 'cedar' ? DUFF : FLOOR); let g = 0; if (k === 'bank') { c1.copy(GRASS).lerp(MOSS, n); g = 0.8; } else if (k === 'young') { c1.copy(GRASS).lerp(DRY, 0.25 + 0.4 * n); g = 1; } else if (k === 'field') { c1.copy(GRASS).lerp(MOSS, 0.4 * n); g = 0.6; } else if (k === 'cut') { c1.copy(DRY).lerp(GRASS, 0.25 + 0.5 * n); g = 0.9; } if (d < BED + 4) c1.lerp(GRAVEL, 0.7 * (1 - smooth((d - BED) / 4))); return g; };
  for (let a = 0; a < cu; a += PART) { const n = Math.min(PART, cu - a), o = skin(n + 1, cv + 1, (i, j) => { const u = from - 6 + (a + i) * cw, v = -wide + j * cw, y = F.at(u, v), g = soil(u, v, y); return [u, y, v, c1, S0.at(u, v), sky.at(u, v), g, 0]; }, fm, (i, j) => { const u = from - 6 + (a + i + 0.5) * cw, v = -wide + (j + 0.5) * cw; return seen.at(u, v) > 0.05 && river.at(u, v) > BED + 0.5; }); o.name = 'hills'; G.add(o); yield; }
  // ---- the river: a bed of gravel with bars on the inside of its bends, the water swinging from one side to the other
  { const s0 = R.findIndex(p => p.v < wide + 24), s1 = WR ? R.indexOf(WR) : R.findLastIndex(p => p.u < end), n = s1 - s0 + 1, m = 39, HW = BED + 3, off = (p) => clamp(-p.bend * 9, -1, 1) * 5.2 + 1.6 * Math.sin(p.s * 0.055), ww = (p) => 4.4 + 1.5 * Math.sin(p.s * 0.043 + 1) + 1.1 * Math.sin(p.s * 0.013), rap = (p) => Math.max(smooth((Math.sin(p.s * 0.052 + 0.6) - 0.35) / 0.5), WR ? 1 - smooth((WR.s - p.s - 5) / 16) : 0);
    const bedAt = (p, x) => { const e = (x - off(p)) / ww(p), a = Math.abs(e), bar = 0.25 + 1.2 * smooth((a - 1) / 1.6) * noise(p.s * 0.06, x * 0.16 + 40) + 0.35 * noise(p.s * 0.35, x * 0.35); let y = a < 1.25 ? -1.25 * (1 - rap(p) * 0.72) * (1 - (a / 1.25) ** 2) : 0; const sea = WR ? 1 - smooth((WR.s - p.s) / 22) : 0; y += bar * smooth((a - 0.85) / 0.5) * 0.9 * (1 - sea); return bedY(p.s) + y - 0.5 * sea + 1.0 * smooth((Math.abs(x) - BED + 1) / 4) * (1 - sea); };
    const at = (i, j) => { const p = R[s0 + i], x = (j / (m - 1) * 2 - 1) * HW; return [p, x, p.u - p.dv * x, p.v + p.du * x]; }, W0 = -0.06;
    const bed = skin(n, m, (i, j) => { const [p, x, u, v] = at(i, j), y = bedAt(p, x), dry = y - bedY(p.s) - W0; c1.copy(GRAVEL).multiplyScalar(0.86 + 0.20 * noise(u * 0.16, v * 0.16)).lerp(WET, 1 - smooth(dry / 0.35)); const gr = smooth((dry - 0.75) / 0.5) * smooth((noise(u * 0.13 + 7, v * 0.13) - 0.38) * 4); c1.lerp(MOSS, gr * 0.85); return [u, y, v, c1, 0.45 + 0.55 * S0.at(u, v), Math.min(1, sky.at(u, v) + 0.3), gr * 0.5, 0]; }, fm); bed.name = 'river bed'; G.add(bed);
    const w = skin(n, m, (i, j) => { const [p, x, u, v] = at(i, j), y = bedY(p.s) + W0; return [u, y, v, GRAVEL, 0.45 + 0.55 * S0.at(u, v), Math.min(1, sky.at(u, v) + 0.25), rap(p), 0, [p.s, x, Math.max(0, (y - bedAt(p, x)) / 1.3)]]; }, matOf(A, 'run'), (i, j) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const [p, x] = at(i + a, j + b); if (bedAt(p, x) < bedY(p.s) + W0 + 0.25) return true; } return false; }, true); w.name = 'river'; G.add(w); yield;
    // the road: its own shelf, a wall of concrete on the river's side, a white rail
    const q0 = D.findIndex(p => p.v < wide + 20), q1 = D.findLastIndex(p => p.u < last), RAIL = new THREE.Color(0xf4f4f0), HALF = [[0.62, 0.03, TAR], [0.64, 0.03, WALL], [0.80, 0.03, WALL], [0.80, 0.34, RAIL], [0.86, 0.34, RAIL], [0.86, 0.02, WALL], [0.92, -0.95, WALL], [0.94, -0.97, MOSS], [3.4, -3.3, MOSS]], PR = [...HALF.map(([x, y, c]) => [-x, y, c]).reverse(), ...HALF], lift = (p) => Math.max(roadY(p.s), F.at(p.u, p.v) + 0.25);
    const YS = D.map(lift), flatB = Math.max(...D.map((p, i) => Math.abs(p.s - XB.s) < LB / 2 + 3 ? YS[i] : -1e9)); D.forEach((p, i) => { const w = smooth((Math.abs(p.s - XB.s) - LB / 2 - 3) / 24); YS[i] = Math.max(YS[i], lerp(flatB, YS[i], w)); }); for (let k = 0; k < 3; k++) for (let i = 2; i < YS.length - 2; i++) YS[i] = Math.max(YS[i] * 0.4 + (YS[i - 2] + YS[i - 1] + YS[i + 1] + YS[i + 2]) * 0.15, YS[i] - 0.02);
    const tar = skin(q1 - q0 + 1, PR.length, (i, j) => { const p = D[q0 + i], [x, y, c] = PR[j]; return [p.u - p.dv * x, YS[q0 + i] + y, p.v + p.du * x, c, S0.at(p.u, p.v) * 0.35 + 0.65, 0.9, 0, 0]; }, matOf(A, 'plain'), (i) => Math.abs(D[q0 + i].s + 1 - XB.s) > LB / 2); tar.name = 'valley road'; G.add(tar);
    // where the road changes sides: a bridge hung from two red bows of steel
    const k = new Kit(9), RED = 0xc4452f, PALE = 0xd9d6cc; const bi = D.indexOf(XB), bp = D[bi], by = YS[bi], bow = (t) => 5.0 * (1 - (2 * t - 1) ** 2);
    k.at(bp.u, by, bp.v, { ry: -Math.atan2(bp.dv, bp.du) }, () => { k.add(box(LB + 1, 0.34, 1.9, 0.03), PALE, PAINT, 0, -0.16, 0); k.add(box(LB + 1, 0.02, 1.26, 0.005), 0x8d9195, PAINT, 0, 0.03, 0); for (const z of [-1.05, 1.05]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([(i / 12 - 0.5) * LB, bow(i / 12) - 0.1, z]); k.add(tube(pts, 0.17, 24, 6), RED, METAL); for (let i = 1; i < 12; i++) rod(k, [(i / 12 - 0.5) * LB, 0, z], [(i / 12 - 0.5) * LB, bow(i / 12) - 0.1, z], 0.05, RED); k.add(box(LB + 3, 0.07, 0.07, 0.01), 0xf0efe9, METAL, 0, 0.5, z * 0.86); k.add(box(LB, 0.34, 0.16, 0.02), RED, METAL, 0, -0.14, z); }
      for (const t of [0.27, 0.39, 0.5, 0.61, 0.73]) k.add(box(0.12, 0.12, 2.1, 0.02), RED, METAL, (t - 0.5) * LB, bow(t) - 0.1, 0); for (const x of [-LB / 2, LB / 2]) k.add(box(1.6, 5.2, 2.3, 0.08), 0xb9b8b0, PAINT, x, -2.7, 0); });
    // where the river comes out of the lake: a weir of concrete with three red gates, a footway over them, white water below
    if (WR) { const a = Math.atan2(WR.v - lake.v, WR.u - lake.u), GREY = 0xb7b6ad, DARK = 0x9b9b92; k.at(WR.u, lake.y, WR.v, { ry: -Math.atan2(Math.cos(a), -Math.sin(a)) }, () => { for (const s of [-1, 1]) { k.add(box(17, 4.4, 2.6, 0.05), GREY, PAINT, s * 17.6, -1.6, 0); k.add(box(17, 0.16, 2.9, 0.03), DARK, PAINT, s * 17.6, 0.66, 0); } k.add(box(19, 3.4, 3.4, 0.05), DARK, PAINT, 0, -2.0, 0);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 6; k.add(box(1.1, 6.4, 3.8, 0.08), GREY, PAINT, x, -0.6, 0); if (i > 2) continue; k.add(box(4.9, 1.9, 0.22, 0.03), RED, METAL, x + 3, 0.95, 0.5); for (const e of [-0.5, 0.5]) k.add(box(4.9, 0.12, 0.4, 0.02), RED, METAL, x + 3, 0.95 + e, 0.5); k.add(box(1.3, 1.1, 1.0, 0.05), 0x8fae9c, PAINT, x + 3, 3.5, 0.3); k.add(box(4.9, 0.14, 3.0, 0.03), 0xf1f7f8, PAINT, x + 3, -0.75, 1.9, { rx: 0.42 }); k.add(box(4.9, 0.14, 2.6, 0.03), 0xf1f7f8, PAINT, x + 3, -1.75, 4.1, { rx: 0.16 }); }
      k.add(box(20.4, 0.26, 1.7, 0.03), GREY, PAINT, 0, 2.75, 0.2); for (const z of [-0.6, 1.0]) k.add(box(20.4, 0.07, 0.07, 0.01), 0xf0efe9, METAL, 0, 3.45, z); }); }
    // the village: low roofs with wide eaves, white walls, each its own way round but all along the road; rice in the shelf round it
    if (village) { const rice = [0x9fc94e, 0x8dbf4a, 0xb2d05a, 0xc9c45c, 0x97c552], K1 = new Kit(12), at = (s, x) => { const p = R.at(s); return [p.u - p.dv * x * VS, p.v + p.du * x * VS, Math.atan2(p.dv, p.du)]; };
      const wide = (s) => 40 * Math.sqrt(Math.max(0, 1 - ((s - VP.s) / 66) ** 2)); let n = 0; const spots = []; for (const [ds, x, w, tall, roofC, wall] of [[-21, 26, 2.8, 1, 0, 0], [-15.5, 30.5, 2.3, 0, 1, 1], [-14, 24.5, 2.4, 0, 0, 0], [-7.5, 27.5, 3.1, 1, 2, 0], [-8, 33.5, 1.5, 1, 1, 2], [-1, 25, 2.6, 0, 1, 1], [1.5, 31, 2.9, 1, 0, 0], [8, 26.5, 2.4, 0, 3, 0], [9.5, 33, 1.4, 1, 1, 2], [14.5, 25, 2.7, 1, 1, 0], [20, 29.5, 2.5, 0, 0, 1], [26, 25.5, 2.2, 0, 2, 0]]) { const [u, v, a] = at(VP.s + ds, x), y = F.at(u, v), d = w * 0.66, h = tall ? 1.75 : 1.05, R1 = [0x46525e, 0x55595f, 0x7c4a3a, 0x3f5a52][roofC], W1 = [0xece6d8, 0xa88462, 0xf4f1e8][wall]; spots.push([u, v]);
        K1.at(u, y, v, { ry: -a + (n++ % 3 - 1) * 0.10 }, () => { K1.add(box(w, h + 0.5, d, 0.02), W1, PAINT, 0, h / 2 - 0.25, 0); K1.add(box(w * 1.02, 0.42, d * 1.02, 0.02), 0x5d4636, PAINT, 0, 0.2, 0); if (tall && wall < 2) for (const s of [-1, 1]) K1.add(box(w + 0.7, 0.07, 0.62, 0.02), R1, PAINT, 0, 1.02, s * (d / 2 + 0.2), { rx: s * 0.42 }); for (const s of [-1, 1]) K1.add(box(w + 0.8, 0.11, d * 0.5 + 0.62, 0.03), R1, PAINT, 0, h + 0.30, s * (d * 0.25 + 0.14), { rx: s * 0.52 }); K1.add(box(w + 0.86, 0.15, 0.2, 0.04), 0x8b9298, PAINT, 0, h + 0.62, 0); }); }
      const P = [], N = [], C = [], I = [], cc = new THREE.Color(); for (let i = -9; i < 9; i++) for (let j = 0; j < 7; j++) { const s = VP.s + i * 7.4, x = 21.5 + j * 5.1; if (x + 5 > BED + wide(s + 3.7)) continue; if (Math.abs(i * 7.4 + 3) < 29 && j < 3) continue; const q = [[s + 0.35, x + 0.3], [s + 7.05, x + 0.3], [s + 7.05, x + 4.8], [s + 0.35, x + 4.8]].map(([a, b]) => at(a, b)), ys = q.map(e => F.at(e[0], e[1])), y = Math.max(...ys) + 0.12, b = P.length / 3; if (y > shelfY(s + 3.5) + 0.5 || y - Math.min(...ys) > 0.9) continue; cc.set(rice[Math.floor(r() * 5)]).multiplyScalar(0.92 + 0.16 * r()); for (const e of q) { P.push(e[0], y, e[1]); N.push(0, 1, 0); C.push(cc.r, cc.g, cc.b); } VS > 0 ? I.push(b, b + 2, b + 1, b, b + 3, b + 2) : I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const f = inAir(g, A, 'field'); f.name = 'rice'; G.add(f); const h = inAir(K1.geo(0), A); h.name = 'village'; G.add(h); G.userData.spots = spots; }
    const br = inAir(k.geo(0), A); br.name = 'red bridge'; G.add(br); }
  // ---- the woods, and some low trees between the houses
  const free = (u, v, d = 1.7) => river.at(u, v) > BED + 1.5 && road.at(u, v) > d && (road.at(u, v) > 7 || D.near(u, v).d > d) ? 1 : 0, wood = yield* plant(A, F, L, { u0: from + 2, u1: end, v0: -wide + 2, v1: wide - 2, kind: stands, plot, free, limit: (u, v) => Math.abs(v) < clear + 4 ? keep : 1e9, seed,
    more: (put, r) => { const S = G.userData.spots || []; for (const [u, v] of S) for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = 1.9 + r() * 1.6, x = u + Math.cos(a) * d, z = v + Math.sin(a) * d; if (!S.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.8) && free(x, z, 1.6)) put(x, z, 1.5 + r() * 0.9); } } }); G.add(wood.group);
  return { group: G, air: A, sun, h: (u, v) => F.at(u, v), river: R, road: D, trees: wood.trees, seen: L.seen, bedY, cut: cut_ };
}
