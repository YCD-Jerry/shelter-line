// The way (PLAN.md, the players' first rule: it can be told from its surroundings at a glance). Two things, one on the other:
//   the road   smooth, with bends a cart could take, of what the place is made of: flagstones, trodden earth, worn rock,
//              boards (engine/road.js says where it runs). In a street the street itself is the road, there is none
//   the track  a narrow inlay in it exactly under the route, corner for corner, a little brighter than the road, brightest
//              in the next few beats. Nothing round on it, no dots in the corners (Jerry, 2026-12-24): the bend itself says where
// It lies flat: nothing on it can be touched. Every place in this folder lays its own; call it yourself only where you
// build the ground yourself.
//
//   way(W, b0, b1, { kind: 'stone' })
//   kind   stone    flagstones in a village lane, a temple path   asphalt  a painted stripe on a country road
//          city     the yellow line of studs on a pavement        earth    trodden ground through grass, ragged at the edge
//          boards   a landing stage, a bridge                     rock     worn ledge on bare rock
//          stones   flat stones in water: the only way over it    light    where there is no ground at all
//          tile     pale tiles laid into the floor of a hall, dark-edged
//          cord     a braided cord, pale, with a gold thread
//          sash     a woven sash laid over the mats of a room: violet with feathers of arrows in it, gold threads along the edge
//          pencil   a blue pencil went to and fro here: strokes aslant, wood or paper shows between them; the track is where it pressed harder
//   half   half the track's width in metres (its kind's own)      tint     the road's colour, if the kind's own will not do
//   glow   0..1: how much light of its own it has: nothing by day, 0.2 in a night without lamps
//   edge   a dark colour: a band of it along both sides of the track, for a pale floor under a pale way
//   matte  no gloss in it, whatever its kind: for a road one looks along toward a low sun, where a yellow line would turn white
//   moon   [x, z] the way to a low moon or sun beside the road: the grass on that side throws its shade over the road's edge, the other side lies in the light
//   y      its height over the ground, 0.02                       h(x, z)  the ground's height, where it isn't level
import * as THREE from 'three';
import { rng, once, mesh } from 'models/core.js';
import { P, HOPS, MPB, START, posAt, paced } from '../engine/path.js';
import { sections, toXZ } from '../engine/road.js';
import { groundMat } from '../engine/ground.js';

// road: the paint of the road (s metres along, d across, m metres from its middle, e metres to its edge); tint, ragged: how far
// its edge is eaten into. track: the paint of the inlay (d from its middle, w half its width), line: its colour
const EDGE = 'c *= 1.0 - 0.30 * gLine(abs(e - 0.03), 0.06); c *= 1.0 + 0.07 * step(e, 0.30);';
const KINDS = {
  stone: { tint: 0xb9b3a6, line: 0xe6e0d2, half: 0.78,
    road: `{ float R = 1.05, row = floor(s / R), W = 1.15 + 0.7 * gH(vec2(row, 3.0)), o = gH(vec2(row, 8.0)) * W, id = gH(vec2(row, floor((d + o) / W))); vec2 f = vec2(fract(s / R) * R, mod(d + o, W)), q = min(f, vec2(R, W) - f); float j = min(q.x, q.y) + 0.05 * (gN(p * 3.0) - 0.5);
      c *= mix(vec3(0.80, 0.83, 0.88), vec3(1.10, 1.06, 0.98), id) * (0.86 + 0.18 * gN(p * 1.7) + 0.08 * gN(p * 11.0) * fine); float joint = gLine(j, 0.06); c = mix(c, c * vec3(0.44, 0.52, 0.40), joint * (0.45 + 0.55 * fine)); rough = 0.8; } ` + EDGE,
    track: `{ float R = 0.92, f = fract(s / R) * R, id = gH(vec2(floor(s / R), 4.0)); c *= (0.92 + 0.12 * id) * (0.94 + 0.08 * gN(p * 9.0) * fine); c *= 1.0 - 0.34 * gLine(min(f, R - f), 0.04) * (0.4 + 0.6 * fine); rough = 0.7; } c *= 1.0 - 0.4 * gLine(abs(e - 0.02), 0.04);` },
  asphalt: { line: 0xf0efe9, half: 0.62, track: `{ float worn = gN(p * 2.2) * 0.6 + gN(p * 9.0) * 0.4; c *= 0.94 + 0.08 * gN(p * 1.3); c *= 0.80 + 0.20 * smoothstep(0.12, 0.34, worn); rough = 0.8; }` },
  city: { line: 0xe0ac1e, half: 0.52,
    track: `{ float B = 0.52, f = fract(s / B) * B; vec2 k = vec2(fract(s / B * 2.0) - 0.5, d * 7.2); float bar = smoothstep(0.34, 0.24, abs(fract(k.y) - 0.5)) * smoothstep(0.46, 0.38, abs(f / B - 0.5)); c *= 0.90 + 0.10 * gN(p * 1.2); c *= mix(1.0, 0.86 + 0.30 * bar, fine); c *= 1.0 - 0.35 * gLine(min(f, B - f), 0.02) * fine; rough = 0.6; }` },
  earth: { tint: 0xa98c62, line: 0xdcc296, half: 0.72, ragged: 1.0, soft: 0.34,
    road: `{ float crumb = gN(p * 19.0); c *= 0.78 + 0.22 * gN(p * 0.7) + 0.13 * gN(p * 4.0) + 0.10 * crumb * fine; float rut = exp(-pow((abs(m) - 1.05) / 0.30, 2.0)); c *= 1.0 - 0.13 * rut * (0.6 + 0.8 * gN(p * 1.3)); c *= mix(vec3(1.0), vec3(1.10, 1.03, 0.92), smoothstep(0.45, 0.75, gN(p * 0.33 + 5.0)));
      ${[[1.7, 0.86, 0.26], [3.9, 0.80, 0.27]].map(([k, many, big], n) => `{ vec2 g = p * ${k.toFixed(1)} + ${n}.37, i = floor(g), f = fract(g) - 0.5; float a = gH(i), b = gH(i + 7.3), q = ${big.toFixed(2)} * (0.45 + 0.55 * b), on = step(${many.toFixed(2)}, a + 0.35 * smoothstep(1.1, 0.2, e)) * fine; f -= (vec2(b, gH(i + 3.1)) - 0.5) * 0.36; f = vec2(f.x + 0.4 * (a - 0.5) * f.y, f.y * (1.0 + 0.5 * b)); float l = length(f) + 0.05 * (gN(p * 23.0) - 0.5); c *= 1.0 - 0.24 * on * smoothstep(q + 0.12, q - 0.06, length(f - vec2(0.05, 0.04))); { vec3 st = mix(c, vec3(dot(c, vec3(0.36))), 0.55) * (0.95 + 0.40 * gH(i + 1.7)) * (0.86 + 0.42 * smoothstep(q, -q, f.x + f.y)); c = mix(c, st, on * smoothstep(q, q - 0.08, l)); } }`).join(' ')}
      c = mix(c * vec3(0.62, 0.76, 0.46), c, smoothstep(0.0, 1.5, e + 0.8 * gN(p * 1.6) + 0.5 * (gN(p * 7.0) - 0.5))); rough = 0.95; }`,
    track: `{ c *= 0.86 + 0.12 * gN(p * 1.1) + 0.08 * gN(p * 6.0) + 0.10 * (gN(p * 17.0) - 0.4) * fine; vec2 g = p * 3.6, i = floor(g), f = fract(g) - 0.5 - (vec2(gH(i + 7.3), gH(i + 3.1)) - 0.5) * 0.4; float q = 0.10 + 0.12 * gH(i); c *= 1.0 - 0.22 * step(0.72, gH(i + 5.0)) * fine * smoothstep(q, q - 0.06, length(f)); rough = 0.95; }` },
  rock: { tint: 0xa3937f, line: 0xe2d3bd, half: 0.72, ragged: 0.9, soft: 0.30,
    road: `{ float n = gN(p * 0.7) * 0.6 + gN(p * 2.3) * 0.4, a = abs(gN(p * 0.8 + 9.0) - 0.5) * 2.0; c *= 0.76 + 0.34 * n + 0.08 * gN(p * 13.0) * fine; c *= 1.0 - 0.20 * gLine(a, 0.05) * fine; rough = 0.92; }`,
    track: `{ c *= 0.88 + 0.14 * gN(p * 0.9) + 0.07 * gN(p * 7.0); rough = 0.85; }` },
  boards: { tint: 0x9c754e, line: 0xd9ae78, half: 0.78,
    road: `{ float B = 0.46, row = floor(s / B), id = gH(vec2(row, 2.0)), f = fract(s / B) * B, g = gN(vec2(d * 1.1 + id * 30.0, s * 15.0)) * 0.6 + gN(vec2(d * 4.0, s * 40.0)) * 0.4; c *= mix(0.82, 1.14, id) * (0.86 + 0.24 * g * fine); c *= 1.0 - 0.6 * gLine(min(f, B - f), 0.022); if (e < 0.26) c *= 0.74; rough = 0.62; }`,
    track: `{ float g = gN(vec2(d * 14.0, s * 1.1)) * 0.6 + gN(vec2(d * 38.0, s * 2.6)) * 0.4; c *= 0.90 + 0.18 * g * fine; c *= 1.0 - 0.42 * gLine(abs(e - 0.09), 0.03); rough = 0.5; }` },
  light: { line: 0xeaf2ff, half: 1.15, glow: 0.55, track: `{ c *= 0.55 + 0.45 * smoothstep(0.0, 0.5, w - e); rough = 0.5; }` },
  // (a band of pale tiles laid into a floor, two abreast, a dark edge along both sides: half is one tile)
  tile: { line: 0xf2e8d4, half: 0.63,
    track: `{ float f = fract(s / w) * w, id = gH(vec2(floor(s / w), step(0.0, d) + 3.0)); c *= (0.93 + 0.10 * id) * (0.92 + 0.10 * gN(p * 1.6) + 0.05 * gN(p * 7.0) * fine); c *= 1.0 - 0.16 * smoothstep(0.62, 0.70, gN(p * vec2(1.3, 2.9) + 4.0)) * fine; c *= 1.0 - 0.30 * gLine(min(min(f, w - f), abs(d)), 0.022) * (0.3 + 0.7 * fine); c = mix(c, vec3(0.05, 0.06, 0.07), 0.9 * gLine(e, 0.075)); rough = 0.34; }` },
  sash: { tint: 0x746f92, line: 0xf6ead2, half: 0.70, cloth: true, deep: 0.35,
    road: `{ vec2 q = vec2(s, d) / vec2(2.6, 1.3); float col = floor(q.y), f = fract(q.y) - 0.5, up = mod(col, 2.0) < 0.5 ? 1.0 : -1.0, a = fract(q.x + up * abs(f) * 0.9 + col * 0.5), feather = smoothstep(0.47, 0.50, a) * (1.0 - smoothstep(0.97, 1.0, a)), px = fwidth(s) + fwidth(d); c = mix(c * 0.90, c * vec3(1.26, 1.20, 1.16), feather * 0.62); c *= 1.0 - 0.30 * gLine(abs(f), 0.03) * fine;
      c *= 0.90 + 0.16 * gN(vec2(s * 0.9, d * 0.5)); c *= 1.0 + (1.0 - smoothstep(0.03, 0.12, px)) * (0.14 * sin(s * 95.0) * sin(d * 95.0)); float g1 = 1.0 - smoothstep(0.05, 0.08, abs(e - 0.40)), g2 = 1.0 - smoothstep(0.03, 0.05, abs(e - 0.62)); c = mix(c, vec3(0.80, 0.60, 0.26), max(g1, 0.8 * g2)); c *= 1.0 - 0.45 * smoothstep(0.12, 0.0, e); rough = 1.0; }`,
    track: `{ c *= 0.95 + 0.06 * gN(p * 1.2); c *= 1.0 - 0.10 * smoothstep(0.35, 0.5, abs(fract(s * 1.9) - 0.5)) * fine; c = mix(c, vec3(0.72, 0.34, 0.26), 0.85 * gLine(abs(e - 0.10), 0.035)); rough = 1.0; }` },
  // (a braided cord, laid exactly where one goes: three strands over and under each other, a gold thread in every third)
  cord: { line: 0xfff6e4, half: 1.05, cloth: true,
    track: `{ float L = 1.5, t = s / L, r = abs(d) / w, u = t + (d > 0.0 ? 1.0 : -1.0) * r * 0.55, k = fract(u * 2.0), id = mod(floor(u * 2.0), 3.0); float ply = 0.5 + 0.5 * sin((s * (d > 0.0 ? 1.0 : -1.0) + d * 1.4) * 26.0); c *= (0.92 + 0.24 * sin(k * 3.14159)) * mix(1.0, 0.92 + 0.16 * ply, fine) * (1.0 - 0.22 * r * r * r); if (id < 0.5) c *= vec3(1.02, 0.86, 0.58); c *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.10, abs(d))); rough = 0.9; }` },
  // (clear: what lies under it is seen between the strokes; dim: how much of the glow the track has, here little: dark against the strokes)
  pencil: { tint: 0x5b90f8, line: 0x1630b4, half: 0.66, glow: 0.24, dim: 0.2, clear: true, cloth: true,
    road: `{ vec2 q = vec2(s * 0.62 + d * 0.785, d * 0.62 - s * 0.785); q.y += 0.30 * gN(q * vec2(0.22, 0.5)); float B = 0.42, row = floor(q.y / B), id = gH(vec2(row, 3.0)), k = abs(fract(q.y / B) - 0.5) * 2.0, hard = gN(vec2(q.x * 0.45 + id * 30.0, row * 3.7)), tooth = gN(p * 6.0) * 0.55 + gN(p * 15.0) * 0.45;
      float on = 0.46 + 0.26 * id + 0.26 * (hard - 0.5) - 0.30 * smoothstep(0.55, 1.0, k); on = mix(0.48, on, 0.35 + 0.65 * fine); on *= mix(1.0, smoothstep(0.10, 0.55, tooth + 0.55 * on), fine); on *= smoothstep(0.0, 0.16, e - 0.55 * gH(vec2(row, 9.0)) + 0.12 * gN(p * 5.0)); c *= 0.90 + 0.20 * id; diffuseColor.a = clamp(on, 0.0, 0.94); rough = 0.85; }`,
    track: `{ float tooth = gN(p * 7.0) * 0.6 + gN(p * 16.0) * 0.4; c *= 0.94 + 0.08 * gN(vec2(s * 0.8, d * 3.0)); diffuseColor.a = 0.94 * smoothstep(0.0, 0.10, e - 0.10 * gN(p * 4.0)) * mix(1.0, smoothstep(0.02, 0.36, tooth), fine); rough = 0.85; }` },
  stones: { tint: 0xb9bcb8 },
};
const head = { value: -1e9 };                                    // how far along the way the line is: x + z, in metres

// the pieces of the way between two beats, without the leaps: there is nothing under a leap
function pieces(b0, b1) {
  const cut = [b0, ...P.map(q => q.beat).filter(b => b > b0 && b < b1), ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > b0 && b < b1), b1].sort((a, b) => a - b), L = [];
  for (let i = 1; i < cut.length; i++) { const a = cut[i - 1], b = cut[i], m = (a + b) / 2; if (b - a < 1e-6 || HOPS.some(h => m > h.a && m < h.b)) continue; const p = posAt(a), A = posAt(m).dir === 'A', l = (paced(b) - paced(a)) * MPB; if (l < 1e-6) continue; L.push({ x: p.x, z: p.z, A, l, s: p.x + p.z }); }
  return L;
}
// cloth has no mirror in it, not even when one looks along it towards the sun; and where the sun lies on it, its colours have to
// stay what they are: white zigzags on a white patch would be no way at all. So it takes strong light more softly than the floor;
// deep: and its ground only so much of it, for a deep colour that has to stay deep beside the pale track
const CLOTH = '#include <lights_physical_fragment>\n material.specularF90 = 0.0; material.specularColor = vec3(0.0);';
const SUNLIT = (deep) => `#include <lights_fragment_end>\n { vec3 d = reflectedLight.directDiffuse * ${deep.toFixed(2)}; reflectedLight.directDiffuse = d / (1.0 + 0.9 * max(d.r, max(d.g, d.b))); }`;
// a ground material that knows where it is on the way. attr: the attribute that says so; lift: over what it lies
function wayMat(paint, colour, glow, name, lift, cloth, clear, edge, deep = 1) {
  const t = groundMat(paint, { colour, uniforms: { wHead: head }, name, tools: edge ? 'float wDark = 1.0;' : '' }), was = t.onBeforeCompile; if (glow) { t.emissive = new THREE.Color(colour); t.emissiveIntensity = glow; }
  t.polygonOffset = true; t.polygonOffsetFactor = t.polygonOffsetUnits = -lift; t.side = THREE.DoubleSide; if (clear) { t.transparent = true; t.depthWrite = false; }
  t.onBeforeCompile = function (sh, r) { was.call(this, sh, r); sh.vertexShader = 'attribute vec4 aWay; varying vec4 vWay;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWay = aWay;'); sh.fragmentShader = 'varying vec4 vWay; uniform float wHead;\n' + (cloth ? sh.fragmentShader.replace('#include <lights_physical_fragment>', CLOTH).replace('#include <lights_fragment_end>', SUNLIT(deep)) : sh.fragmentShader); if (edge) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= wDark;'); }; return t;      // (its dark edge has no light of its own)
}
const flat = (pos, loc, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(loc, 4)); g.setIndex(ix); return g; };
const TOLD = `float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)};`;            // (beats until the line is there)

// (each spot looks toward the light for the tuft at the road's edge that stands before it: so the shadows lie aslant, as long as their tufts are high)
const lee = ([x, z]) => { const l = Math.hypot(x, z), a = (x + z) / l * Math.SQRT1_2, c = (z - x) / l * Math.SQRT1_2; return `{ float q = m * ${c.toFixed(4)} > 0.0 ? e : 9.0, u = s + q * ${(a / Math.max(0.2, Math.abs(c))).toFixed(4)}, H = (0.30 + 0.70 * gN(vec2(u * 0.50, 3.0))) * (0.55 + 0.60 * gN(vec2(u * 3.3, 7.0)) + 0.40 * gN(vec2(u * 9.0, 9.0)));
      c *= mix(vec3(1.0 + 0.30 * smoothstep(0.6, 2.4, q)), vec3(0.34, 0.42, 0.56), 1.0 - smoothstep(-0.16, 0.22, q - 1.9 * H)); }`; };
// (beside a low light every notch in the track's edge would stand out: there it goes over softly into the road)
const fades = (tint) => { const c = new THREE.Color(tint); return `c = mix(vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4))}) * (0.86 + 0.20 * gN(p * 0.7)), c, smoothstep(0.02, 0.34, e - 0.22 * gN(p * 1.7)));`; };
const rim = (edge) => { const c = new THREE.Color(edge); return `wDark = smoothstep(0.13, 0.17, e); c = mix(vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4))}), c, wDark);`; };
export function way(W, b0, b1, { kind = 'stone', half, tint, line, glow, moon = null, edge = null, matte = false, y = 0.02, h: up = null, name = 'the way' } = {}) {
  const K = KINDS[kind], dull = matte ? ' matte' : '', B0 = Math.max(START - 0, b0), out = [], g0 = glow ?? K.glow ?? 0; half ??= K.half; if (!W.wayHead) { W.wayHead = true; W.each((b, dt, t, h) => { head.value = h.x + h.z; }); }
  // (on ground that isn't level: short pieces, or the long ones would go through its rises)
  const L = up ? pieces(B0, b1).flatMap(q => { const n = Math.ceil(q.l / 0.6), l = q.l / n; return Array.from({ length: n }, (_, i) => ({ ...q, x: q.x + (q.A ? i * l : 0), z: q.z + (q.A ? 0 : i * l), l, s: q.s + i * l })); }) : pieces(B0, b1), Y = up || (() => 0), put = (g, m, h, n) => { const o = mesh(g, m, 0, 0, 0, false); o.receiveShadow = true; o.name = n; W.add(o, 0, 0, { y: h }); out.push(o); return o; }; if (kind === 'stones') { out.push(stones(W, L, 1.7, tint ?? K.tint, y, g0)); return out; }
  // the road, piece by piece between the leaps
  if (K.road) { const cuts = [B0 <= START ? START - 24 : B0, ...HOPS.flatMap(h => [h.a, h.b]).filter(b => b > B0 && b < b1), b1], pos = [], loc = [], ix = [];
    for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], md = (a + b) / 2; if (b - a < 1e-3 || HOPS.some(h => md > h.a && md < h.b)) continue; const S = sections(a, b), k0 = pos.length / 3;
      S.forEach(({ u, lo, hi }, n) => { const c = (lo + hi) / 2, h = (hi - lo) / 2, in1 = Math.min(1.2, h * 0.6); for (const v of [lo, lo + in1, c, hi - in1, hi]) { const [x, z] = toXZ(u, v); pos.push(x, Y(x, z), z); loc.push(u + 500, v + 500, h - Math.abs(v - c), v - c); } if (n) for (let q = 0; q < 4; q++) { const A = k0 + (n - 1) * 5 + q, B = A + 5; ix.push(A, A + 1, B, B, A + 1, B + 1); } }); }
    if (ix.length) put(flat(pos, loc, ix), once(`road ${kind} ${tint} ${g0} ${moon}`, () => wayMat(`{ float s = vWay.x, d = vWay.y, e = vWay.z, m = vWay.w; ${K.ragged ? `if (e < ${K.ragged.toFixed(2)} * (0.65 * gN(p * 0.9) + 0.35 * gN(p * 3.7))) discard;` : ''} ${K.road} ${moon ? lee(moon) : ''} }`, tint ?? K.tint, g0 * 0.6, `road ${kind} ${moon || ''}`, 2, K.cloth, K.clear, false, K.deep)), y, name + ' road').renderOrder = K.clear ? 0.1 : 0; }
  // The track. Its left edge is the route itself moved by (half, -half), its right edge the route moved the other way: so it
  // never folds over itself, however close the corners are. Before the start it goes on straight, for the first picture
  const pos = [], loc = [], ix = []; if (B0 <= START && L.length) { const p = L[0]; L.unshift({ x: p.x - (p.A ? 26 : 0), z: p.z - (p.A ? 0 : 26), A: p.A, l: 26, s: p.s - 26 }); }
  for (const q of L) { const k = pos.length / 3, x1 = q.x + (q.A ? q.l : 0), z1 = q.z + (q.A ? 0 : q.l);
    for (const [x, z] of [[q.x, q.z], [x1, z1]]) for (const e of [-1, 1]) { pos.push(x - e * half, Y(x - e * half, z + e * half), z + e * half); loc.push((q.A ? x - e * half : z + e * half) + 500, (q.A ? 1 : -1) * e * half, 0, 0); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const col = line ?? (K.road ? K.line : tint ?? K.line);
  put(flat(pos, loc, ix), once(`track ${kind} ${half} ${col} ${g0} ${!!moon} ${edge}${dull}`, () => wayMat(`{ float s = vWay.x, d = vWay.y, w = ${half.toFixed(2)}, e = w - abs(d); ${K.soft && !moon ? `if (e < ${K.soft} * (0.5 * gN(p * 2.0) + 0.5 * gN(p * 6.0))) discard;` : ''} ${K.track} ${K.soft && moon ? fades(tint ?? K.tint) : ''} ${edge !== null ? rim(edge) : ''}
      ${TOLD} c *= 1.0 + 0.26 * smoothstep(-0.1, 0.5, to) * (1.0 - smoothstep(2.5, 6.0, to)); }`, col, g0 * (K.dim ?? 1), `track ${kind} ${half} ${!!moon} ${edge}${dull}`, 4, matte || K.cloth, K.clear, edge !== null)), y + 0.006, name).renderOrder = K.clear ? 0.2 : 0;
  return out;
}

// flat stones across water, worn round, each a long step from the last, one always lying in the corner
function stones(W, L, half, tint, y, glow = 0) {
  const kinds = [1, 2, 3].map(k => once('way stone' + k, () => { const r = rng(k * 7), n = 14, R = Array.from({ length: n }, () => 0.86 + r() * 0.2), P0 = [0, 0, 0], I = [], ring = (f, h) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P0.push(Math.cos(a) * R[i] * f, h, Math.sin(a) * R[i] * f); } };
    ring(0.93, 0); ring(1, -0.07); ring(1.04, -0.9); for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + j, 1 + i); for (const q of [1, 1 + n]) I.push(q + i, q + j, q + n + i, q + j, q + n + j, q + n + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }));
  const at = [[], [], []], r = rng(5), put = (x, z, s) => at[Math.floor(r() * 3)].push([x, 0, z, r() * 6.28, s]);
  for (const q of L) { const n = Math.max(1, Math.round(q.l / 2.7)); for (let i = 0; i < n; i++) { const k = i / n * q.l, off = i ? (r() - 0.5) * 0.35 : 0; put(q.x + (q.A ? k : off), q.z + (q.A ? off : k), half * (i ? 0.74 + r() * 0.12 : 0.92)); } }
  const m = once(`way stones ${tint} ${glow}`, () => { const t = groundMat(`{ float up = smoothstep(0.6, 0.95, (vec4(normalize(vNormal), 0.0) * viewMatrix).y), n = gN(p * 1.7) * 0.6 + gN(p * 6.0) * 0.4; c *= 0.80 + 0.30 * n; c = mix(c * vec3(0.42, 0.47, 0.44), c, up); c = mix(c, c * vec3(0.72, 0.9, 0.62), smoothstep(0.6, 0.75, gN(p * 0.9 + 4.0)) * up * 0.6); rough = 0.7;
      float to = (vGp.x + vGp.z - wHead) / ${MPB.toFixed(3)}; c *= 1.0 + 0.22 * smoothstep(-0.1, 0.6, to) * (1.0 - smoothstep(1.6, 4.0, to)) * up; }`, { colour: tint, uniforms: { wHead: head }, name: 'way stones ' + glow }), was = t.onBeforeCompile; t.onBeforeCompile = function (s, q) { was.call(this, s, q); s.fragmentShader = 'uniform float wHead;\n' + (glow ? s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += c * ${glow.toFixed(3)};`) : s.fragmentShader); }; return t; });
  const g = new THREE.Group(); kinds.forEach((geo, i) => { if (!at[i].length) return; const im = new THREE.InstancedMesh(geo, m, at[i].length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), k = new THREE.Vector3(); at[i].forEach(([x, , z, a, s], j) => im.setMatrixAt(j, M.compose(v.set(x, 0, z), Q.setFromAxisAngle(up, a), k.set(s, 1, s)))); im.receiveShadow = im.castShadow = true; im.computeBoundingSphere(); g.add(im); });
  g.name = 'flat stones'; return W.add(g, 0, 0, { y: y - 0.01 });
}
