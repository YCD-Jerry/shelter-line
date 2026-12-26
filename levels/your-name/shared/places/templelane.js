// The last street before the long stairs, after the quarter they stand in: Wakaba and Suga-cho in Yotsuya, where one temple stands beside the next along the edge of the high ground.
// On the right the clay wall of a temple, cream between dark posts under its tiles; the gate stands open, over the wall a black pine, blossom, the great roof of the hall. On the left a
// walk of small bricks under cherry trees and a white rail, and beyond it nothing but the valley and its roofs, house for house as the survey has them, up to the towers of Shinjuku.
// The lane goes round the temple's corner, past the foot of a side lane, and opens before the stairs.
//
//   const S = yield* templeLane(W, b0, b1)       the way must end at the foot of the stairs (ch4/level/places.js)
//   S = { up(u, v) -> { x, z }: metres up the hill and to the left of the stairs, foot, HT, air, L, seen }
//
// A metre is about 1.9 here for whatever one could touch (size.js): the lane is five and a half metres wide in truth. Measured from the middle of the way, to the right:
//   -12.6 rail   -12.3 .. -6.6 the walk under the trees   -6.2 kerb and gutter   -5.3 white line .. 5.2 white line   green strip   6.7 .. 7.5 the lids of the ditch   moss   9.8 the wall
import * as THREE from 'three';
import { mesh, Kit, craft, box, once, canvasTex, tween, METAL, PAINT as FLAT } from 'models/core.js';
import { makeCornerMirror, makeVendingMachine } from 'models/street.js';
import { makeBench } from 'models/play.js';
import { makePlanter } from 'models/plants.js';
import { cherry, farCherry } from 'models/cherry.js';
import { broad, farBroad } from 'models/broad.js';
import { plantOut } from 'models/leaves.js';
import { laneHouse, aged } from 'models/lanehouse.js';
import { cornerShop, postBox, lotBoard, wheelStop, blockWall, SHOP } from 'models/cornershop.js';
import { hillHouse, KINDS } from 'models/hillhouse.js';
import { lanePole, poleWet, slopePost, notices, stoneLantern, stoneStub } from 'models/laneposts.js';
import { groundMat } from '../engine/ground.js';
import { reflects, MIRROR, MIRROR_GLSL } from '../engine/mirror.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { END } from '../engine/path.js';
import { midline, corners, rng, posAt, lerp, PI, TAU, S2 } from './land.js';
import { car } from './streetkit.js';
import { bicycle } from './kerbside.js';
import { hedge } from './hedge.js';
import { sunMap, shaded } from './cityskin.js';
import { sunOf, ROAD, eyeAt } from './streetside.js';
import { matsu, conifers } from './conifers.js';
import { PETALS, flurry } from './petals.js';
import { BAY, earthWall, wallWet, templeGate, templeHall, belfry } from './temple.js';
import { spare, onlyWet } from './lightshade.js';
import { birds, wires } from './city.js';
import { farwest } from './farwest.js';
import { real } from './realcity.js';
import quarter from './real/wakaba.js';
import { crowd, person } from './folk.js';
import { LIFE } from './size.js';
import { bow, cat } from './touches.js';
import { pocketPark } from './pocketpark.js';
import { ringBench } from './littlesquare.js';
import { steps } from './steps.js';
import { way } from './way.js';

const { sin, cos, hypot, atan2, max, min, abs, round, floor, sign } = Math;
const RAIL = -12.6, WALL = 10.3, DEEP = -10, WIND = 'vec2(0.80, 0.60)';
// where things are along it, in beats from its end: the gate, the bell, the hall behind the corner; the side lane; where the drop on the left ends and the square begins
const GATE = 17.4, BELL = 19.6, HALLAT = 15.05, SIDE = 12.0, EDGE = 3.4, SMALL = 0.86;      // (the hall a little smaller than drawn: the yard is no deeper)
// the corner on the left, where the way opens: the park lies with its back to the drop; the houses stand round its far end ([left, into, turn]: steps.js)
const PARK = { right: -37, look: { w: 30, d: 12, hedge: [4, 9] }, lots: [[49.5, -13, 1], [50.5, -23.5, 1], [51.5, -34, 1], [60, -17, 0], [61.5, -28, 1], [62.5, -39, 1], [71, -20, 0], [73, -33, 1]] };
// the tree of the square before the stairs, a round bench about it; the second line runs past behind it, so does he. In the measures of the right end (sq): to the left, up the hill
const ROUND = [22.7, -7.65];
const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')})`; };

// ---------------------------------------------------------------- the ground. A paint finds vL here: metres along the lane, metres to the right; it may set pudK (standing water), ptK (petals, which float on it)
const TOOLS = PETALS + /* glsl */`
  varying vec2 vL; float pudK = 0.0, dampK = 0.0, ptK = 0.0;
  float from_(float x, float a, float b, float e) { return smoothstep(a - e, a + e, x) * (1.0 - smoothstep(b - e, b + e, x)); }
  float hump(float x, float at, float w) { float q = (x - at) / w; return exp(-q * q); }
  // a pool that lies along the lane: at metres to the right, w wide; sd: where along it there are some; rare 0..1
  float pool(float s, float r, float at, float w, float sd, float rare) { float a = smoothstep(rare, rare + 0.16, gN(vec2(s * 0.115 + sd, sd * 3.7))); return a * hump(r, at + 0.9 * (gN(vec2(s * 0.27, sd + 2.0)) - 0.5), w * (0.35 + 0.65 * a) * (0.6 + 0.8 * gN(vec2(s * 0.45, sd + 9.0)))); }`;
const WET = /* glsl */`
  if (pudK + dampK > 0.01) { vec2 wp = vGp.xz; vec3 v = normalize(vGp - cameraPosition); vec2 rp = vec2(texture2D(skN, wp * 0.35 + skT * 0.02).b, texture2D(skN, wp.yx * 0.35 - skT * 0.017).b) - 0.5; vec3 N = normalize(vec3(rp.x * 0.05, 1.0, rp.y * 0.05)), q = reflect(v, N); q.y = abs(q.y);
    float f = 0.05 + 0.95 * pow(clamp(1.0 + dot(v, N), 0.0, 1.0), 2.6), flat_ = smoothstep(0.08, 0.42, f); vec4 mm = mirrorAt(vGp, rp * 0.014); vec3 sk = vec3(0.0); if (mm.a < 0.995) sk = skyCol(normalize(q), 0.0) + skSunC * skAmt.w * pow(max(dot(q, skSunV), 0.0), 90.0) * 0.8; sk = mix(vec3(dot(sk, vec3(0.3, 0.5, 0.2))), sk, 0.40 + 0.60 * flat_); sk = mix(sk, mm.rgb / max(mm.a, 0.001), clamp(mm.a, 0.0, 1.0));      // (from above one looks through it at the wet tar, and it is hardly blue)
    { float nl = 1.0 - smoothstep(4.0, 15.0, length(wp - uLkHead)); sk = mix(sk, mix(vec3(dot(sk, vec3(0.3, 0.5, 0.2))), skMid, 0.5) * 0.30 + skZen * vec3(0.24, 0.18, 0.15), 0.55 * nl); }      // (still water round the line: what is mirrored there would cut it up)
    outgoingLight = mix(outgoingLight * (1.0 - 0.42 * pudK * (1.0 - ptK)), sk, pudK * (1.0 - ptK) * clamp(f * 1.6, 0.0, 0.92)); outgoingLight = mix(outgoingLight, sk, 0.22 * f * dampK * (1.0 - pudK) * (1.0 - ptK)); }`;
function laneMat(paint, sm, { colour, name }) {
  const m = shaded(groundMat(paint, { colour, name: 'temple lane ' + name, tools: TOOLS, uniforms: { ...skyUniforms(), ...MIRROR } }), sm), was = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL; varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = aL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKY_GLSL + MIRROR_GLSL).replace('#include <opaque_fragment>', WET + '\n#include <opaque_fragment>'); };
  return m;
}
const FALLEN = (much) => `{ vec4 pt = petals(p, ${much}); c = mix(c, pt.rgb, pt.a); rough = mix(rough, 1.0, pt.a); ptK = pt.a; }`;
// tar, polished by wheels; white lines, worn; a strip for those on foot, painted green; on the left a gutter cast in pieces, on the right a ditch under lids, now and then a grating; and the earth at the foot of the wall
const LANE = (end) => ROAD + `{ float s = vL.x, r = vL.y + 0.07 * (gN(vec2(vL.x * 0.35, 3.0)) - 0.5), e = max(0.6 * fwidth(vL.y), 0.004), on = 1.0 - smoothstep(${(end - 2.5).toFixed(1)}, ${(end + 0.5).toFixed(1)}, s);
  float tr = exp(-pow((abs(r + 0.1) - 2.3) / 0.8, 2.0)); c *= 1.0 + 0.09 * tr * on; rough -= 0.06 * tr * on; float w1 = gN(p * 2.3) * 0.45 + gN(p * 7.7) * 0.35 + gN(p * 23.0) * 0.20 * fine;
  float gb = from_(r, 5.36, 6.70, e) * on * smoothstep(0.18, 0.40, w1 + 0.30 * (gN(p * 0.4) - 0.4)); c = mix(c, ${lin(0x54806a)} * (0.80 + 0.36 * w1), gb * 0.82);
  float ln = (from_(r, -5.42, -5.17, e) + from_(r, 5.06, 5.31, e)) * on * smoothstep(0.17, 0.36, w1 + 0.08); c = mix(c, ${lin(0xe9e8e2)} * (0.88 + 0.22 * w1), ln * 0.94);
  float cell = floor(s / 1.15), u = fract(s / 1.15) * 1.15, ju = min(u, 1.15 - u), id = gH(vec2(cell, 3.0)), pu = max(fwidth(s), 0.004); vec3 co = ${lin(0xb4b0a6)} * (0.78 + 0.30 * gN(p * 1.7) + 0.18 * (gN(p * 21.0) - 0.5) * fine);
  float gu = (1.0 - smoothstep(-5.74 - e, -5.74 + e, r)) * on; vec3 g1 = co * (1.0 - 0.50 * gLine(ju, 0.013) * fine) * (1.0 - 0.45 * smoothstep(-6.00, -6.22, r)); c = mix(c, g1 * (0.92 + 0.14 * id), gu); c *= 1.0 - 0.42 * on * gLine(abs(r + 5.74), 0.016) * (0.4 + 0.6 * fine);
  float ld = from_(r, 6.74, 7.52, e) * on, y = r - 7.13; vec3 g2 = co * (0.84 + 0.24 * id) * (1.0 - 0.62 * gLine(ju, 0.018) * (0.35 + 0.65 * fine)); g2 *= 1.0 - 0.75 * fine * (1.0 - smoothstep(0.055, 0.080, length(vec2(ju, y * 0.6)))); g2 *= 1.0 - 0.35 * gLine(0.36 - abs(y), 0.02) * fine;
  float gr = step(mod(cell, 9.0), 0.5), bar = smoothstep(0.30, 0.42, abs(fract(u / 0.115) - 0.5) * 2.0); vec3 g3 = mix(vec3(0.012, 0.013, 0.014), ${lin(0x8d9294)}, mix(0.45, bar, 1.0 - smoothstep(0.02, 0.09, pu))) ; g3 = mix(g3, ${lin(0x7d8284)}, step(0.29, abs(y))); c = mix(c, mix(g2, g3, gr), ld);
  float so = smoothstep(7.52 - e, 7.52 + e, r) * on, mo = smoothstep(0.38, 0.62, gN(p * 0.9 + 7.0) * 0.55 + gN(p * 3.3) * 0.45 + 0.10 * (r - 8.6)); vec3 ea = mix(${lin(0x7c6a54)}, ${lin(0x6f7f3a)}, mo) * (0.74 + 0.42 * gN(p * 5.1) + 0.26 * (gN(p * 17.0) - 0.5) * fine); c = mix(c, ea, so); bump += so * fine * 0.22 * (vec2(gN(p * 6.0 + vec2(0.3, 0.0)), gN(p * 6.0 + vec2(0.0, 0.3))) - gN(p * 6.0)); rough = mix(rough, 0.95, max(so, ld));
  // what is left of the rain: here and there a pool in the gutter, on the green strip, in the hollows the wheels have made, none of them longer than a few steps; more of them before the stairs
  float n1 = gN(vec2(s * 0.61 + 2.0, r * 1.7 + 40.0)), q = max(max(pool(s, r, -5.25, 0.85, 3.1, 0.56), pool(s, r, 5.85, 0.50, 11.7, 0.72)), max(pool(s, r, -2.5, 0.62, 23.0, 0.66), pool(s, r, 2.2, 0.55, 37.0, 0.70))) * on; q = max(q, (1.0 - on) * smoothstep(0.52, 0.74, gN(p * 0.075 + 31.0)) * (0.55 + 0.6 * gN(p * 0.31))) + 0.62 * (n1 - 0.5) + 0.30 * (gN(p * 2.7) - 0.5) + 0.12 * (gN(p * 9.0) - 0.5) * fine;
  float ok = mix(1.0, smoothstep(-6.22, -6.12, r) * (1.0 - smoothstep(6.68, 6.72, r)), on); pudK = smoothstep(0.40, 0.44, q) * ok; dampK = smoothstep(0.16, 0.42, q) * ok; c *= 1.0 - 0.26 * dampK; }`
  + FALLEN(`((0.015 + 0.20 * ptStreak(p, ${WIND})) * (1.0 - 0.75 * exp(-pow((abs(vL.y + 0.1) - 2.3) / 0.9, 2.0))) + (1.0 - smoothstep(${(end - 2.5).toFixed(1)}, ${(end + 0.5).toFixed(1)}, vL.x)) * (0.70 * hump(vL.y, -6.02, 0.30) * smoothstep(0.30, 0.62, gN(vec2(vL.x * 0.4, 8.0))) + 0.20 * hump(vL.y, -5.4, 0.8) + 0.10 * smoothstep(-2.5, -6.0, vL.y) + 0.44 * hump(vL.y, 7.35, 0.6) * smoothstep(0.35, 0.60, gN(vec2(vL.x * 0.23, 5.0)))))`);
// the walk: bricks in three tones, a darker border along both edges; petals lie thick there
const WALK = `{ float s = vL.x, r = vL.y; vec2 q = vec2(r / 0.44, s / 0.22); q.x += 0.5 * mod(floor(q.y), 2.0); float ed = max(from_(r, -7.10, -6.60, 0.01), from_(r, -12.4, -11.86, 0.01)); if (ed > 0.5) q = vec2((r + 6.60) / 0.25, s / 0.50 + 0.5 * mod(floor((r + 6.60) / 0.25), 2.0)); vec2 id = floor(q), f = fract(q), m = min(f, 1.0 - f) * (ed > 0.5 ? vec2(0.25, 0.50) : vec2(0.44, 0.22)); float h = gH(id + 3.0), near = 1.0 - smoothstep(0.05, 0.16, fwidth(s));
  vec3 br = h < 0.42 ? ${lin(0xb9aa9a)} : h < 0.78 ? ${lin(0xa89c94)} : ${lin(0xae8f7e)}; br = mix(${lin(0xb0a195)}, br, 0.30 + 0.70 * near); br = mix(br, ${lin(0x7d7672)} * (0.85 + 0.3 * h), ed); c = br * (0.80 + 0.26 * gN(p * 0.7) + 0.16 * (gN(p * 13.0) - 0.5) * fine) * (1.0 - 0.42 * gLine(min(m.x, m.y), 0.016) * near); c *= 1.0 - 0.18 * smoothstep(0.55, 0.80, gN(p * 0.33 + 23.0)); rough = 0.85; }`
  + FALLEN(`(0.12 + 0.46 * ptStreak(p, ${WIND}) + 0.40 * hump(vL.y, -6.75, 0.35) * gN(vec2(vL.x * 0.5, 4.0)) + 0.36 * hump(vL.y, -11.9, 0.7))`);
// the square before the stairs: brick laid in fields, a band of grey setts between them, square to the stairs; rings of setts round the tree. o: where its measures begin, t: its tree (to the left, up the hill)
const SQUARE = (o, t) => `{ vec2 d = p - 500.0 - vec2(${o.x.toFixed(2)}, ${o.z.toFixed(2)}), v = vec2(d.x - d.y, d.x + d.y) * 0.70710678, tv = v - vec2(${t[0].toFixed(2)}, ${t[1].toFixed(2)}); float R = length(tv), ro = 1.0 - smoothstep(6.18, 6.22, R), near = 1.0 - smoothstep(0.05, 0.16, fwidth(v.x));
  vec2 g = mod(v + vec2(1.1, 0.4), 5.6), gm = min(g, 5.6 - g); float bd = 1.0 - smoothstep(0.30, 0.32, min(gm.x, gm.y)), od = mod(floor((v.x + 1.1) / 5.6) + floor((v.y + 0.4) / 5.6), 2.0);
  vec2 w = od > 0.5 ? v.yx : v, q = vec2(w.x / 0.44, w.y / 0.22); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), f = fract(q), m = min(f, 1.0 - f) * vec2(0.44, 0.22); float h = gH(id + 3.0);
  vec3 br = h < 0.42 ? ${lin(0xbba692)} : h < 0.78 ? ${lin(0xab9a8f)} : ${lin(0xb18d79)}; br = mix(${lin(0xb29f90)}, br, 0.30 + 0.70 * near) * (od > 0.5 ? 1.05 : 0.95);
  float an = atan(tv.y, tv.x), ring = floor(R / 0.62), cells = floor(ring * 6.2832 * 0.62 / 0.62 + 6.0), ua = (an / 6.2831853 + 0.5) * cells; vec2 rf = vec2(fract(ua), fract(R / 0.62)), rm = min(rf, 1.0 - rf) * 0.62; float rh = gH(vec2(floor(ua), ring + 40.0)), dk = mod(ring, 3.0) < 0.5 ? 1.0 : 0.0; vec3 st = mix(${lin(0xb3a89a)}, ${lin(0x8a827c)}, dk) * (0.86 + 0.26 * rh);
  vec2 sq_ = fract(v / 0.30), sm_ = min(sq_, 1.0 - sq_) * 0.30; vec3 se = ${lin(0x8b8580)} * (0.80 + 0.34 * gH(floor(v / 0.30) + 7.0)); vec3 a = mix(br * (1.0 - 0.42 * gLine(min(m.x, m.y), 0.016) * near), se * (1.0 - 0.45 * gLine(min(sm_.x, sm_.y), 0.02) * near), bd); a = mix(a, st * (1.0 - 0.45 * gLine(min(rm.x, rm.y), 0.02) * near), ro);
  c = a * (0.80 + 0.26 * gN(p * 0.7) + 0.16 * (gN(p * 13.0) - 0.5) * fine); c *= 1.0 - 0.18 * smoothstep(0.55, 0.80, gN(p * 0.33 + 23.0)); float ea = 1.0 - smoothstep(1.52, 1.62, R); c = mix(c, mix(${lin(0x6c5a45)}, ${lin(0x6f7f3a)}, smoothstep(0.4, 0.6, gN(p * 1.9))) * (0.74 + 0.5 * gN(p * 5.1)), ea); rough = 0.88; }`
  + FALLEN(`(0.10 + 0.40 * ptStreak(p, ${WIND}) + 0.42 * hump(vL.y, -6.75, 0.35) * gN(vec2(vL.x * 0.5, 4.0)) + 0.40 * exp(-pow(length(p - 500.0 - vec2(${(o.x + (t[0] + t[1]) * S2).toFixed(2)}, ${(o.z + (t[1] - t[0]) * S2).toFixed(2)})) / 4.6, 2.0)))`);
// behind the wall: moss under the trees, raked gravel, a way of flat stones from the gate to the hall. g: the gate, h: the steps of the hall, metres along
const YARD = (g, h) => `{ float s = vL.x, r = vL.y, a = abs(s - ${g.toFixed(1)}), pa = max(from_(a, -9.0, 1.5, 0.02) * from_(r, 10.0, 27.5, 0.02), from_(abs(r - 26.0), -9.0, 1.5, 0.02) * from_(s, ${(g - 1.5).toFixed(1)}, ${h.toFixed(1)}, 0.02)), edge = 13.6 + 3.2 * gN(vec2(s * 0.13, 7.0)), ms = 1.0 - smoothstep(edge - 0.10, edge + 0.10, r); ms = max(ms, smoothstep(0.60, 0.64, gN(vec2(s * 0.075 + 3.0, r * 0.085)))); ms *= 1.0 - smoothstep(-0.8, -0.4, -abs(a - 1.5) - 9.0 * step(27.5, r));
  float rk = sin((r + 0.5 * sin(s * 0.21)) * 17.5); vec3 gv = ${lin(0xcdc6b6)} * (0.86 + 0.14 * gN(p * 0.5) + 0.34 * (gN(p * 15.0) - 0.5) * fine) * (1.0 + 0.10 * rk * fine), gm = mix(${lin(0x5f7434)}, ${lin(0x8a9446)}, gN(p * 0.8)) * (0.70 + 0.50 * gN(p * 4.7)); c = mix(gv, gm, ms); bump += vec2(0.7071) * cos((r + 0.5 * sin(s * 0.21)) * 17.5) * 0.16 * fine * (1.0 - ms);
  vec2 q = r < 27.5 && a < 1.5 ? vec2((s - ${g.toFixed(1)} + 1.5) / 1.5, r / 1.7) : vec2((r - 24.5) / 1.5, s / 1.7); q.y += 0.5 * mod(floor(q.x), 2.0); vec2 f = fract(q), m = min(f, 1.0 - f) * vec2(1.5, 1.7); vec3 sl = ${lin(0xaaa79d)} * (0.80 + 0.30 * gH(floor(q) + 9.0) + 0.16 * gN(p * 2.1)) * (1.0 - 0.5 * gLine(min(m.x, m.y), 0.03)); c = mix(c, sl, pa); rough = 0.95; }`
  + FALLEN(`(0.10 + 0.34 * ptStreak(p, ${WIND}) + 0.30 * hump(vL.y, 12.5, 2.2))`);
// the plots on the right, before the stairs. They lie square to the stairs: vL.x metres toward them (negative: before them), vL.y to the right. The mouth of the side lane; concrete before the shop;
// a plot where cars stand, its lines, the stains of oil under them; earth behind
const SIDELANE = [-76.6, -70.0], PLOT = [-57.9, -37.4], BAYW = 4.85, BACK = 27.6;
const PLOTS = ROAD + `{ float i = vL.x, r = vL.y, e = max(0.6 * fwidth(r), 0.004), w1 = gN(p * 2.3) * 0.45 + gN(p * 7.7) * 0.35 + gN(p * 23.0) * 0.20 * fine;
  float lot = from_(i, ${PLOT[0].toFixed(1)}, ${PLOT[1].toFixed(1)}, e) * (1.0 - smoothstep(${BACK.toFixed(1)}, ${(BACK + 0.1).toFixed(1)}, r)), yard = max(from_(i, ${SIDELANE[1].toFixed(1)}, ${PLOT[0].toFixed(1)}, e), 0.0), rest = max(max(1.0 - smoothstep(${SIDELANE[0].toFixed(1)} - e, ${SIDELANE[0].toFixed(1)} + e, i), smoothstep(${PLOT[1].toFixed(1)} - e, ${PLOT[1].toFixed(1)} + e, i)), smoothstep(${BACK.toFixed(1)}, ${(BACK + 0.1).toFixed(1)}, r) * step(${PLOT[0].toFixed(1)}, i));
  c *= 1.0 - 0.17 * lot; float u = (i - ${PLOT[0].toFixed(1)} - 0.15) / ${BAYW}, d = abs(fract(u + 0.5) - 0.5) * ${BAYW}, ln = (1.0 - smoothstep(0.075 - e, 0.075 + e, d)) * from_(r, 16.2, 26.0, e) * lot; float oil = smoothstep(1.3, 0.3, length(vec2((fract(u) - 0.5) * ${BAYW}, (r - 19.0) * 0.7)) + 1.2 * (gN(p * 1.3) - 0.5)) * lot; c *= 1.0 - 0.34 * oil; rough -= 0.22 * oil;
  ln = max(ln, from_(r, -3.7, -2.9, e) * from_(i, ${(SIDELANE[0] + 0.5).toFixed(1)}, ${(SIDELANE[0] + 3.4).toFixed(1)}, e)); c = mix(c, ${lin(0xe9e8e2)} * (0.88 + 0.22 * w1), ln * smoothstep(0.17, 0.36, w1 + 0.06) * 0.94);
  vec2 q = vec2(i, r) / vec2(2.9, 2.4), f = fract(q); vec3 sl = ${lin(0xbab5a9)} * (0.76 + 0.20 * gN(p * 0.9) + 0.16 * gH(floor(q)) + 0.14 * (gN(p * 19.0) - 0.5) * fine); sl *= 1.0 - 0.5 * gLine(min(min(f.x, 1.0 - f.x) * 2.9, min(f.y, 1.0 - f.y) * 2.4), 0.02); c = mix(c, sl, yard); rough = mix(rough, 0.9, yard);
  vec3 ea = mix(${lin(0x7c6a54)}, ${lin(0x6f7f3a)}, smoothstep(0.34, 0.60, gN(p * 0.7 + 7.0) * 0.6 + gN(p * 3.3) * 0.4)) * (0.74 + 0.42 * gN(p * 5.1) + 0.26 * (gN(p * 17.0) - 0.5) * fine); c = mix(c, ea, rest); rough = mix(rough, 0.95, rest); }`
  + FALLEN(`(0.02 + 0.22 * ptStreak(p, ${WIND}) + 0.30 * hump(vL.x, ${PLOT[0].toFixed(1)}, 0.7) * smoothstep(0.35, 0.6, gN(vec2(vL.y * 0.3, 5.0))) + 0.22 * hump(vL.y, 26.6, 0.9))`);
// the side lane climbs: concrete with rings pressed into it, so that nobody slips
const RAMP = `{ c = ${lin(0xb9b4a8)} * (0.76 + 0.26 * gN(p * 0.8) + 0.16 * (gN(p * 19.0) - 0.5) * fine); vec2 q = fract(vL / 0.66) - 0.5; c *= 1.0 - 0.42 * fine * (1.0 - smoothstep(0.035, 0.075, abs(length(q) - 0.31))); c *= 1.0 - 0.35 * gLine(abs(fract(vL.y / 7.0) - 0.5) * 7.0, 0.03); rough = 0.9; }` + FALLEN(`(0.02 + 0.22 * ptStreak(p, ${WIND}))`);
// a wall that holds the ground: stones set on their corners, dark joints, moss in them. vL: metres along it, metres up
const STONEWALL = `{ vec2 q = vec2(vL.x + vL.y, vL.x - vL.y) / 0.86, id = floor(q), f = fract(q) - 0.5; float h = gH(id + 5.0), d = 0.5 - max(abs(f.x), abs(f.y)); c = mix(${lin(0x9d978a)}, ${lin(0x84857f)}, h) * (0.74 + 0.34 * gH(id + 11.0) + 0.22 * (gN(vL * 5.0) - 0.5)); c *= 1.0 - 0.60 * (1.0 - smoothstep(0.02, 0.09, d + 0.04 * (gN(vL * 6.0) - 0.5))); c = mix(c, ${lin(0x5b6b3a)} * (0.7 + 0.5 * h), 0.55 * smoothstep(0.52, 0.74, gN(vL * vec2(0.5, 0.9)) * 0.7 + gN(vL * 3.0) * 0.3)); rough = 0.95; }`;
// the bank under the rail: grass, earth where it is steep, petals the wind has carried over
const BANK = `{ float g = gN(p * 0.55) * 0.5 + gN(p * 2.3) * 0.3 + gN(p * 9.0) * 0.2; c = mix(${lin(0x5d7434)}, ${lin(0x93a24e)}, g) * (0.70 + 0.5 * gN(p * 4.1)); c = mix(c, ${lin(0x80694e)} * (0.7 + 0.5 * g), 0.75 * smoothstep(0.60, 0.72, gN(p * 0.27 + 3.0) * 0.7 + gN(p * 1.9) * 0.3)); rough = 0.95; }` + FALLEN(`(0.12 + 0.34 * ptStreak(p, ${WIND}))`);
// the kerb of cut stone, the low upstand under the rail
const STONES = (len, hex) => `{ float u = fract(vL.x / ${len.toFixed(2)}) * ${len.toFixed(2)}, id = gH(vec2(floor(vL.x / ${len.toFixed(2)}), 5.0)); c = ${lin(hex)} * (0.84 + 0.22 * id + 0.20 * (gN(p * 9.0) - 0.5) + 0.16 * (gN(p * 27.0) - 0.5) * fine) * (1.0 - 0.55 * gLine(min(u, ${len.toFixed(2)} - u), 0.018) * fine); c *= 0.88 + 0.12 * smoothstep(0.0, 0.2, vGp.y); }`;

export function* templeLane(W, B0, B1) {
  const L = midline(B0, B1, { w: 2 }), A = B0 - 10, E = B1 - EDGE, r = rng(160), seen = [], late = [], sun = sunOf(W), P = posAt(B1), foot = { x: P.x + 5.2, z: P.z + 5.2 };
  way(W, B0 - 1.2, B1, { kind: 'city', y: 0.03 }); yield;
  // metres along it, by the beat; and back
  const T = [0]; { let p = L.mid(A); for (let i = 1; i <= (B1 + 16 - A) / 0.05; i++) { const q = L.mid(A + i * 0.05); T.push(T[i - 1] + hypot(q.x - p.x, q.z - p.z)); p = q; } } const along = (b) => { const t = max(0, min(T.length - 1.001, (b - A) / 0.05)), i = floor(t); return lerp(T[i], T[i + 1], t - i); };
  const strip = (b0, b1, section, mat, name, { step = 0.1, shadow = false } = {}) => { const V = [], N = [], K = [], I = [], n = max(1, round((b1 - b0) / step)); for (let j = 1; j < section.length; j++) { const [r0, y0] = section[j - 1], [r1, y1] = section[j], l = hypot(r1 - r0, y1 - y0), up = (r1 - r0) / l, out = -(y1 - y0) / l; for (let i = 0; i <= n; i++) { const b = b0 + (b1 - b0) * i / n, m = L.mid(b), k = V.length / 3; for (const [q, y] of [[r0, y0], [r1, y1]]) { V.push(m.x - m.dz * q, y, m.z + m.dx * q); N.push(-m.dz * out, up, m.dx * out); K.push(along(b), q); } if (i < n) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); const o = mesh(g, mat, 0, 0, 0, shadow); o.receiveShadow = true; o.name = name; return W.add(o); };
  // set end to end, each `size` long, on a curve q metres to the right of the way, from a point there on to beat `to` (forward or back). ry: along the lane
  const laid = (q, from, to, size) => { const out = [], e = sign(to - from.b); let p = from, t = from.b; while ((to - t) * e > 0) { let v = t + e * 0.3, k = L.bank(v, q); while (hypot(k.x - p.x, k.z - p.z) < size) k = L.bank(v += e * 0.004, q); out.push({ x: (p.x + k.x) / 2, z: (p.z + k.z) / 2, ry: atan2((k.x - p.x) * e, (k.z - p.z) * e), b: (t + v) / 2 }); p = k; t = v; } return out; };
  const at = (b, q) => L.bank(b, q), G = B1 - GATE, H = B1 - HALLAT, side = B1 - SIDE;

  // ---- the temple: where its wall, its gate and its houses stand (all of them look to the lane, only the hall looks back along it)
  const gate = at(G, WALL), dir = [sin(gate.ry), cos(gate.ry)], end = (e) => { const x = gate.x + dir[0] * 4.5 * e, z = gate.z + dir[1] * 4.5 * e; return { x, z, b: G + e * 4.5 / (along(G + 0.5) - along(G - 0.5)) }; }, bays = [...laid(WALL, end(-1), B0 - 7, BAY), ...laid(WALL, end(1), side - 1.55, BAY)], hall = at(H, 27), bell = at(B1 - BELL, 19.5);
  const last = bays.reduce((m, q) => q.b > m.b ? q : m), turnAt = { x: last.x + sin(last.ry) * BAY / 2, z: last.z + cos(last.ry) * BAY / 2, ry: last.ry }, back = Array.from({ length: 9 }, (_, i) => { const d = (i + 0.5) * BAY; return { x: turnAt.x - cos(turnAt.ry) * d, z: turnAt.z + sin(turnAt.ry) * d, ry: turnAt.ry - PI / 2, y: 0.14 * max(0, d - 4.6) }; });      // (round the corner it climbs with the side lane)

  // the right end lies square to the stairs, like everything round their foot: sq(left, up the hill), in metres from a spot before them and to their right. The shop at the corner of the side lane looks at the lane; the side lane climbs past its flank
  const sq = (l, i) => ({ x: foot.x + (l + i - 24.4) * S2, z: foot.z + (i - l) * S2 }), LEFTWARD = -PI / 4, SH = { l: -8.0, i: -65.3 }, shop = (x, z) => sq(SH.l - z, SH.i + x), rise = (r_) => { const t = max(0, r_ - 9); return 0.14 * (t < 4 ? t * t / 8 : t - 2); };
  const TERRACE = [[14.4, 25.4, 0], [25.4, 37.2, 2], [37.2, 49.6, 8]].map(([a, b, n]) => ({ r: (a + b) / 2, w: b - a, y: rise((a + b) / 2), n })), BEHIND = [[-34.6, -50.7, 4], [-34.2, -37.2, 9], [-43.8, -26.4, 1], [-47, -48, 3], [-49.5, -37.6, 6]], big = (n) => hillHouse(n).userData.size;

  // ---- poles, before the trees: on the right as far as the shop, then on the left, across the lane
  const POLES = [[B0 - 3.2, 8.55, true, 1], [B1 - 16.6, 8.55, true, 1], [B1 - 11.55, -6.32, false, -1], [B1 - 8.25, -6.32, false, -1]].filter(([b, q]) => { const p = at(b, q); return W.clear(p.x, p.z, { hw: 0.45, H: 15 }); }).map(([b, q, trafo, e]) => ({ ...at(b, q), b, q, trafo, e }));

  // ---- trees first: the shade they throw is painted on the ground (cityskin.js sunMap)
  const HUE = 0.02, SEEDS = [1, 5, 9, 2], CH = [], fit = (x, y, z, want, least) => { for (let s = want; s >= least; s *= 0.93) if (W.clear(x, z, { hw: 4.1 * s, H: 7.4 * s, y, low: 2.3 * s }) && eyeAt(W, x, z) > 4.6 * s) return s; return 0; };
  const tree = (b, q, y, want, least, room) => { const p = at(b, q); if (W.gap(p.x, p.z) < 4 || y > -3 && POLES.some((o) => hypot(o.x - p.x, o.z - p.z) < 4.6) || CH.some((c) => hypot(c[0] - p.x, c[2] - p.z) < room * (abs(c[1] - y) < 3 ? 1 : 0.5))) return; const s = fit(p.x, y, p.z, want, least), t = s && r() * TAU, d = [p.x - hall.x, p.z - hall.z], c = cos(hall.ry), n = sin(hall.ry); if (s && !(y > -3 && abs(d[0] * c - d[1] * n) < 9.6 + 5.6 * s && abs(d[0] * n + d[1] * c) < 7.8 + 5.6 * s)) CH.push([p.x, y, p.z, t, s]); };
  for (let b = A + 1; b < E - 0.6; b += 1.05 + 0.45 * r()) tree(b, -10.6 - 0.8 * r(), 0.24, 1.18, 0.62, 7.6);
  for (let b = A + 1; b < E; b += 0.9 + 0.5 * r()) tree(b, -19 - 5 * r(), DEEP, 1.72, 1.2, 9);      // (on the slope below the rail: one looks down on their crowns)
  for (let b = B0 - 6; b < side - 1.6; b += 0.7 + 0.5 * r()) if (abs(b - G) > 1.4) tree(b, 14.6 + 3.2 * r() + 7 * max(0, min(1, (b - (B1 - 16.6)) / 1.2)), 0, 1.42, 0.82, 8.5);      // (the last ones further back: past them one sees the shop)
  const sunny = (list) => list.map(([x, y, z, , s]) => [x, z, 3.9 * s, 4.9 * s + y]).filter((q) => q[3] > 2); yield;
  const c0 = L.mid(B0 + 10), near = (o) => ({ ...o, x: o.x, z: o.z }), sm = sunMap([...bays.map((q) => ({ x: q.x, z: q.z, w: BAY, d: 1.7, ry: q.ry - PI / 2, h: 4.75 })), near({ x: gate.x, z: gate.z, w: 9, d: 5.4, ry: gate.ry - PI / 2, h: 7 }), { x: hall.x, z: hall.z, w: 22 * SMALL, d: 18 * SMALL, ry: hall.ry, h: 7.4 * SMALL }, { x: hall.x, z: hall.z, w: 17 * SMALL, d: 9 * SMALL, ry: hall.ry, h: 12.4 * SMALL }, { x: hall.x, z: hall.z, w: 15 * SMALL, d: 2, ry: hall.ry, h: 15.2 * SMALL }, { x: bell.x, z: bell.z, w: 6, d: 6, ry: bell.ry, h: 8 }, { ...shop(0, 0), w: SHOP.w + 1.2, d: SHOP.d + 1.2, ry: LEFTWARD, h: 7.9 }, { ...shop(0, 0), w: SHOP.w + 1.2, d: 3.8, ry: LEFTWARD, h: 9.2 }, { ...shop(0, -SHOP.d / 2 - 1.1), w: SHOP.w + 0.6, d: 2.5, ry: LEFTWARD, h: 4.4 }, ...TERRACE.map((t) => ({ ...sq(-t.r, -64.6), w: big(t.n)[0], d: big(t.n)[1], ry: PI / 4, h: big(t.n)[2] * 0.86 + t.y })), ...BEHIND.map(([l, i, n]) => ({ ...sq(l, i), w: big(n)[0], d: big(n)[1], ry: LEFTWARD, h: big(n)[2] * 0.86 }))], sun, { x0: c0.x - 120, z0: c0.z - 120, size: 240, n: 1100, leaves: sunny(CH) }); yield;

  // ---- the ground itself
  const end_ = along(E), road = laneMat(LANE(end_), sm, { colour: 0x74757a, name: 'road' }), walk = laneMat(WALK, sm, { colour: 0xb0a195, name: 'walk' }), kerb = laneMat(STONES(1.9, 0xb6b2a8), sm, { colour: 0xb6b2a8, name: 'kerb' }), upstand = laneMat(STONES(2.4, 0xbdb9ae), sm, { colour: 0xbdb9ae, name: 'upstand' });
  const cut = last.b + 0.28; strip(A, cut, [[-6.2, 0], [WALL + 0.1, 0]], road, 'street'); strip(cut, E, [[-6.2, 0], [7.53, 0]], road, 'street'); strip(A, E, [[RAIL + 0.35, 0.24], [-6.62, 0.24]], walk, 'pavement'); strip(A, E, [[-6.62, 0.25], [-6.24, 0.25], [-6.19, 0.20], [-6.19, -0.02]], kerb, 'kerb'); strip(A, E, [[RAIL - 0.35, -0.3], [RAIL - 0.35, 0.62], [RAIL + 0.35, 0.62], [RAIL + 0.35, 0.2]], upstand, 'kerb', { shadow: true });
  strip(A, cut, [[WALL, 0.02], [62, 0.02]], laneMat(YARD(along(G), along(H) - 8.4), sm, { colour: 0xcdc6b6, name: 'yard' }), 'temple yard'); strip(E, B1 + 14, [[-60, 0.24], [-6.62, 0.24]], laneMat(SQUARE(sq(0, 0), ROUND), sm, { colour: 0xb29f90, name: 'square' }), 'pavement'); strip(E, B1 + 14, [[-6.62, 0.25], [-6.24, 0.25], [-6.19, 0.20], [-6.19, -0.02]], kerb, 'kerb'); yield;
  const m = L.mid(E), ryE = atan2(m.dx, m.dz); { const g = new THREE.PlaneGeometry(420, 200).rotateX(-PI / 2).translate(0, 0, 100), q = g.attributes.position, K = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) { K[i * 2] = end_ + 1 + q.getZ(i); K[i * 2 + 1] = -q.getX(i); } g.setAttribute('aL', new THREE.BufferAttribute(K, 2)); const o = mesh(g, road, 0, 0, 0, false); o.name = 'street'; o.receiveShadow = true; W.add(o, m.x, m.z, { ry: ryE }); }

  const flat = (l0, l1, i0, i1, y, mat, name) => { const q = [sq(l0, i0), sq(l1, i0), sq(l0, i1), sq(l1, i1)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((v) => [v.x, y, v.z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute([[l0, i0], [l1, i0], [l0, i1], [l1, i1]].flatMap(([l, i]) => [i, -l]), 2)); g.setIndex([0, 1, 2, 1, 3, 2]); const o = mesh(g, mat, 0, 0, 0, false); o.receiveShadow = true; o.name = name; return W.add(o); };
  flat(8, -74, -78.4, -6, -0.03, laneMat(PLOTS, sm, { colour: 0x74757a, name: 'plots' }), 'street');
  // the side lane, climbing; and walls that hold the ground: under the rail where the square begins (its foot in the valley), under the temple's back wall
  { const V = [], N = [], K = [], I = [], n = 27; for (let j = 0; j <= n; j++) { const q = 9 + j * 2, s = 0.14 * min(1, (q - 9) / 4), u = 1 / hypot(1, s); for (const i of SIDELANE) { const p = sq(-q, i), k = -s * u * S2; V.push(p.x, rise(q) + 0.005, p.z); N.push(-k, u, k); K.push(i, q); } if (j < n) I.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); } const g = new THREE.BufferGeometry(); for (const [a, l, m_] of [['position', V, 3], ['normal', N, 3], ['aL', K, 2]]) g.setAttribute(a, new THREE.Float32BufferAttribute(l, m_)); g.setIndex(I); const o = mesh(g, laneMat(RAMP, sm, { colour: 0xb9b4a8, name: 'side lane' }), 0, 0, 0, false); o.receiveShadow = true; o.name = 'street'; W.add(o); }
  const stones = laneMat(STONEWALL, sm, { colour: 0x9d978a, name: 'stone wall' }), holds = (P_, out, name) => { const V = [], N = [], K = [], I = []; let u = 0; P_.forEach(([x, z, y0, y1], j) => { if (j) u += hypot(x - P_[j - 1][0], z - P_[j - 1][1]); for (const y of [y0, y1]) { V.push(x, y, z); N.push(out[0], 0.08, out[1]); K.push(u, y); } if (j) { const p = P_[j - 1], [a, b] = out[0] * (z - p[1]) - out[1] * (x - p[0]) < 0 ? [j * 2 - 1, j * 2] : [j * 2, j * 2 - 1]; I.push(j * 2 - 2, a, b, j * 2 + 1, b, a); } }); const g = new THREE.BufferGeometry(); for (const [a, l, m_] of [['position', V, 3], ['normal', N, 3], ['aL', K, 2]]) g.setAttribute(a, new THREE.Float32BufferAttribute(l, m_)); g.setIndex(I); const o = mesh(g, stones, 0, 0, 0, false); o.receiveShadow = true; o.name = name; W.add(o); };
  holds([[-RAIL, 0], [-RAIL + 74, 0]].map(([q]) => { const b = at(E, -q); return [b.x - m.dx * 0.35, b.z - m.dz * 0.35, DEEP - 1, 0.3]; }), [-m.dx, -m.dz], 'wall under the square');
  holds(back.map((q) => [q.x, q.z, -0.1, q.y + 0.05]).concat([[back[back.length - 1].x, back[back.length - 1].z, -0.1, back[back.length - 1].y + 0.05]]), [cos(turnAt.ry + PI / 2), -sin(turnAt.ry + PI / 2)], 'wall under the wall');
  strip(A, E + 0.02, [[-29, DEEP - 0.6], [-15.4, -2.0], [-13.6, -0.35], [RAIL - 0.33, -0.05]], laneMat(BANK, sm, { colour: 0x7d8c46, name: 'bank' }), 'bank'); yield;

  // ---- the rail: three white pipes on posts; it turns the corner with the edge of the square
  const white = once('white rail pipe', () => new THREE.MeshStandardMaterial({ color: 0xf1f3f0, roughness: 0.45 })), pipe = (y, q) => { const V = []; for (let b = A; b <= E + 1e-6; b += 0.2) { const p = at(min(E, b), RAIL); V.push(new THREE.Vector3(p.x, y, p.z)); } const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V), V.length * 2, q, 7), white, 0, 0, 0, y > 1.7); o.name = 'railing'; W.add(o, 0, 0, { solid: y > 1.7 }); }; pipe(2.02, 0.085); pipe(1.52, 0.05); pipe(1.05, 0.05);
  { const k = new Kit(2); k.add(new THREE.CylinderGeometry(0.085, 0.085, 1.5, 10), 0xf1f3f0, METAL, 0, 1.30, 0); k.add(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 10), 0xd9d8d2, METAL, 0, 0.66, 0); const g = new THREE.Group(); g.add(craft(k.geo(0))); g.name = 'uprights'; W.many(g, laid(RAIL, { ...at(A, RAIL), b: A }, E, 2.2).map((q) => [q.x, 0, q.z, q.ry]));
    const e = new Kit(3), w = 74, x = -RAIL + w / 2; for (const [y, q] of [[2.02, 0.085], [1.52, 0.05], [1.05, 0.05]]) e.add(new THREE.CylinderGeometry(q, q, w, 8, 1, true).rotateZ(PI / 2), 0xf1f3f0, METAL, x, y, 0); for (let i = 0; i <= w / 2.2; i++) e.add(new THREE.CylinderGeometry(0.085, 0.085, 1.5, 8), 0xf1f3f0, METAL, -RAIL + i * 2.2, 1.30, 0); e.add(box(w, 0.85, 0.7, 0.05), 0xc6c2b7, FLAT, x, 0.20, 0); const o = craft(e.geo(0)); o.name = 'railing'; W.add(o, m.x, m.z, { ry: ryE }); } yield;

  // ---- the temple stands
  const facing = (q) => q.ry - PI / 2; { const near = bays.filter((q) => q.b > B0 - 2).map((q) => [q.x, 0, q.z, facing(q)]); W.many(earthWall(), near); seen.push(...onlyWet(W, wallWet(), near)); } W.many(earthWall(true), [...bays.filter((q) => q.b <= B0 - 2).map((q) => [q.x, 0, q.z, facing(q)]), ...back.map((q) => [q.x, q.y, q.z, facing(q)])]); yield;
  const door = templeGate().clone(); W.add(door, gate.x, gate.z, { ry: facing(gate) }); seen.push(door); { const t = canvasName('結縁院'); t.position.set(...door.userData.board); t.rotation.x = 0.10; door.add(t); } yield;
  W.add(templeHall().clone(), hall.x, hall.z, { ry: hall.ry, s: SMALL }); yield; const bellhouse = belfry().clone(), beam = bellhouse.getObjectByName('beam on ropes'); W.add(bellhouse, bell.x, bell.z, { ry: facing(bell) }); yield;
  for (const [b, q] of [[G - 0.42, 14.5], [G + 0.42, 14.5], [H - 1.72, 23.6], [H - 1.72, 30.4]]) { const p = at(b, q); W.add(stoneLantern(), p.x, p.z, { ry: p.ry }); }
  { const p = at(G - 1.15, WALL - 1.35); W.add(notices(['一期一会', '花まつり']), p.x, p.z, { ry: facing(p) }); }

  // ---- what grows
  const plant = (list, shapes, o) => shapes.flatMap((t, j) => { const l = list.filter((_, i) => i % shapes.length === j); return l.length ? plantOut(W, t, l, { shadow: false, hard: false, ...o }) : []; });
  { const p = sq(...ROUND), s = fit(p.x, 0.24, p.z, 1.12, 0.8); if (s) CH.push([p.x, 0.24, p.z, 0.7, s]); }
  seen.push(...plant(CH, SEEDS.map((seed) => cherry({ seed, hue: HUE })), { shadow: true, apart: true })); yield;
  { const p = at(G - 0.55, 21.5), pine = matsu({ kind: 'black', seed: 3, height: 10.5, lean: 0.4, wide: 4.4, bole: 0.34, colour: 0x3a5a34 }); conifers(W, pine, [[p.x, 0, p.z, 2.2, 1]], { shadow: true }); } yield;
  { const B = []; for (let b = B0 - 4; b < side - 1.8; b += 0.5 + 0.7 * r()) { const p = at(b, 12.4 + 2.4 * r()); if (abs(b - G) > 0.9) B.push([p.x, 0, p.z, r() * TAU, 0.85 + 0.5 * r()]); } for (const [b, q] of [[H - 1.6, 19.5], [H - 1.6, 33.5], [G + 0.75, 20], [G - 0.75, 21.5], [G - 1.5, 26], [G - 0.7, 30.5]]) { const p = at(b, q); B.push([p.x, 0, p.z, r() * TAU, 1.3 + 0.3 * r()]); } plant(B, [broad({ kind: 'bush', seed: 1, hue: 0.10 }), broad({ kind: 'bush', seed: 4, hue: 0.14 })], { light: true });
    { const Q = []; for (let b = A; b < E - 0.3; b += 0.22 + 0.4 * r()) { const q = -14.6 - 8.5 * r() ** 1.3, p = at(b, q), t = r() * TAU, s = 0.9 + 0.8 * r(); if (b < E - 0.26 * s - 0.05) Q.push([p.x, -0.35 + (q + 13.6) * 0.72 - (q < -15.4 ? 0 : -0.2), p.z, t, s]); } plant(Q, [broad({ kind: 'bush', seed: 1, hue: 0.10 }), broad({ kind: 'bush', seed: 4, hue: 0.22 }), broad({ kind: 'bush', seed: 7, hue: 0.16 })], { light: true }); }
    const O = []; for (let b = B0 - 5; b < side - 1.8; b += 1.15 + 0.5 * r()) { const p = at(b, 45 + 9 * r()); O.push([p.x, 0, p.z, r() * TAU, 1.0 + 0.35 * r()]); } for (const [b, q, k] of [[H + 0.9, 41.5, 1.15], [G - 3.6, 28, 1.0], [G - 5.0, 31, 1.1]]) { const p = at(b, q); O.push([p.x, 0, p.z, r() * TAU, k]); } plant(O, [broad({ kind: 'oak', seed: 2, hue: 0.06 }), broad({ kind: 'keyaki', seed: 4, hue: 0.24 }), broad({ kind: 'oak', seed: 8, hue: 0.03 })], { light: true, shadow: true }); } yield;

  // ---- the stairs and what stands round their foot
  const hill = yield* steps(W, { ...foot, ry: PI / 4, roofs: [0, 30], lots: PARK.lots, flats: false }, late), up = (u, v = 0) => hill.at(v, u), HT = hill.HT; yield;
  { const q = at(E, PARK.right); yield* pocketPark(W, { x: q.x, z: q.z, ry: ryE, ...PARK.look }); }

  // ---- the valley and the city: the survey's houses, their ground too; the towers of Shinjuku on the edge of the sky
  const c = at(B0 + 4, -140), low = mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-PI / 2), groundMat(`{ float n = gN(p * 0.05) * 0.6 + gN(p * 0.21) * 0.4; c *= 0.80 + 0.36 * n; c = mix(c, ${lin(0x8b9a68)}, 0.7 * smoothstep(0.52, 0.64, n)); }`, { colour: 0xa7a9a4, name: 'valley' }), 0, 0, 0, false); low.name = 'the city below'; W.add(low, c.x, c.z, { y: DEEP - 0.5 }); W.whole(low);
  const M = 1.25, o = L.mid(B0 + 3), turn = atan2(o.dx, o.dz) + 0.42, place = (u, s) => ({ x: o.x + sin(turn) * u - cos(turn) * s, z: o.z + cos(turn) * u + sin(turn) * s }), free = (b) => { const q = place(b.u * M, b.s * M), l = L.loc(q.x, q.z), k = max(b.w, b.d) * 0.6, a = q.x - foot.x, e = q.z - foot.z, left = (a - e) * S2, into = (a + e) * S2; if (into > -44 - k && into < 96 + k && abs(left) < 90 + k) return false; return l.r < -67 - k || l.r > 66 + k; };
  real(W, quarter, { at: place }, { k: M, y: 1.0, keep: free, lit: 0.02, air: 0.55, gain: 1.12, name: 'Wakaba' }); yield; yield* farwest(W, { x: o.x, z: o.z, a: PI / 4 - 0.70, d: 470, y: -10, k: 0.5, lit: 0.02, air: 0.8, gain: 1.2, wide: 0.76 });
  // close below the rail: whole houses, none like the next, a temple's roof among them
  { const N = [], t = at(B1 - 13, -49); W.add(templeHall().clone(), t.x, t.z, { y: DEEP, ry: t.ry + 0.5 }); let i = 0; for (const [q0, step, wild] of [[-43, 1.95, 2], [-58.5, 2.0, 3]]) for (let b = A; b < E - 1.2; b += step + 0.5 * r()) { const p = at(b, q0 + (r() - 0.5) * wild); if (hypot(p.x - t.x, p.z - t.z) < 19) continue; const h = [i++ % KINDS === 4 ? 8 : (i - 1) % KINDS, [p.x, DEEP, p.z, p.ry + [PI / 2, 0, PI / 2, PI][i % 4] + (r() - 0.5) * 0.25, 1.05]]; if (b < E - 1.9) N.push(h); } for (let j = 0; j < KINDS; j++) { const l = N.filter((n) => n[0] === j).map((n) => n[1]); if (l.length) W.many(hillHouse(j), l, { shadow: false }); } } yield;

  // ---- the hill on both sides of the stairs is lived in: another house on every plot, a tree between two of them
  { const N = [], K = [[], [], []], put = (l, y, i, j, ry, s) => { const q = up(i, l); N.push([j, [q.x, y, q.z, PI / 4 + ry, s]]); }; let j = 3; for (const [y, i, a, z] of [[0, 1.6, 33, 84], [5.2, 7.6, 31, 84], [10.2, 15.4, 25, 84], [HT, 26, 34, 86], [0, 7.4, -57, -86], [10.6, 18.4, -44, -86], [HT, 27, -56, -92], [HT, 41, 14, 90], [HT, 48, -14, -90], [HT, 56, 8, 92], [HT, 57, -8, -92]]) { const e = sign(z); for (let l = a; abs(l) < abs(z); ) { j = (j * 7 + 3 + floor(r() * 3)) % KINDS; if (y < HT - 1 && j === 7) j = 1; const s = 0.98 + 0.14 * r(), w = hillHouse(j).userData.size[0] * s; put(l + e * w / 2, y, i + (r() - 0.5) * 1.4, j, (r() - 0.5) * 0.16, s); l += e * (w + 1.0 + 3.2 * r()); if (r() < 0.62) { const q = up(i - 2.4 - 1.5 * r(), l - e * 1.2); K[floor(r() * 3)].push([q.x, y, q.z, r() * TAU, 0.62 + 0.4 * r()]); } } }
    const GR = []; for (const [i, l0, l1, d] of [[31, -13, -47, 5.4], [36, -10, -52, 5.8], [42, -14, -50, 6.2]]) for (let l = l0; l > l1; l -= d * (0.85 + 0.4 * r())) { const q = up(i + (r() - 0.5) * 2.4, l); GR.push([q.x, HT - 0.4, q.z, r() * TAU, 0.95 + 0.5 * r()]); } plant(GR, [farBroad('oak', undefined, { hue: 0.02, which: 0 }), farBroad('oak', undefined, { hue: 0.06, which: 1 }), farBroad('keyaki', undefined, { hue: 0.16 })]);
    for (let n = 0; n < KINDS; n++) { const l = N.filter((q) => q[0] === n).map((q) => q[1]); if (l.length) W.many(hillHouse(n), l, { shadow: false }); } plant(K[0], [farBroad('oak', undefined, { hue: 0.05 })]); plant(K[1], [farBroad('keyaki', undefined, { hue: 0.20 })]); plant(K[2], [farCherry(2, undefined, { hue: HUE }), farCherry(0, undefined, { hue: HUE })]); } yield;

  // ---- the poles and what hangs between them: from the right side it goes over the lane to the left one, and away over the park
  { const S = POLES.map((p) => { const o = lanePole({ trafo: p.trafo, lamp: 1, sign: '若葉一丁目' }), ry = p.ry - (p.e > 0 ? PI : 0); W.add(o, p.x, p.z, { y: p.q > 0 ? 0 : 0.1, ry, solid: [0.9, 0.9] }); seen.push(...onlyWet(W, poleWet(!!p.trafo), [[p.x, p.q > 0 ? 0 : 0.1, p.z, ry]])); return { ...p, ry, w: o.userData.wires }; }), hang = (s, [x, y, z]) => [s.x + cos(s.ry) * x + sin(s.ry) * z, y, s.z - sin(s.ry) * x + cos(s.ry) * z];
    { const p = at(E + 1.3, -56), q = S[S.length - 1], ry = atan2(p.x - q.x, p.z - q.z), o = lanePole({ trafo: true, lamp: 1, sign: '若葉一丁目' }); W.add(o, p.x, p.z, { y: 0.1, ry }); S.push({ ...p, e: -1, ry, w: o.userData.wires }); }      // (the last one, at the far side of the square)
    const line = (k, i) => S.map((s) => hang(s, s.w[k][s.e > 0 ? i : 2 - i])); W.add(wires([0, 1, 2].flatMap((i) => [line('high', i), line('low', i)]), { sag: 0.8, w: 0.022, near: 6 })); W.add(wires([S.map((s) => hang(s, s.w.tel))], { sag: 0.7, w: 0.05, near: 6 })); } yield;

  // ---- the corner behind the temple: the slope's name, a mirror; then the shop, where one waits for fish of batter filled with sweet beans
  { const u = (d, f) => ({ x: turnAt.x - cos(turnAt.ry) * d + sin(turnAt.ry) * f, z: turnAt.z + sin(turnAt.ry) * d + cos(turnAt.ry) * f }), p = u(-1.0, 1.0); W.add(slopePost('天王坂'), p.x, p.z, { ry: turnAt.ry - 0.5 }); const q = sq(1.9, SIDELANE[1] + 0.5); if (W.clear(q.x, q.z, { hw: 0.6, H: 4.3 })) W.add(makeCornerMirror({}), q.x, q.z, { ry: PI / 4 + 2.6 }); }
  { const c0 = shop(0, 0), o = cornerShop({ name: '若葉堂' }), put = (o, x, z, ry) => { const p = shop(x, z); W.add(o, p.x, p.z, { ry: LEFTWARD + ry }); }; W.add(o, c0.x, c0.z, { ry: LEFTWARD }); put(postBox(), -5.75, -5.5, 0.25); [[-2.6, 0x4c8a5a, 0.1], [-1.7, 0xe8e6df, -0.06], [-0.7, 0x2f6fb0, 0.16]].forEach(([z, c, t]) => put(bicycle(c).clone(), -5.95, z, PI / 2 + t)); put(makeVendingMachine({ variant: 2, seed: 2 }), 6.3, -3.6, PI); } yield;
  // the houses above it, each on a terrace of its own
  { const k = new Kit(14); for (const t of TERRACE) { k.add(box(t.w, t.y + 0.5, 11.4, 0.05), 0xb2ada2, FLAT, t.r, t.y / 2 - 0.25, 0, { v: 0.06 }); for (const e of [-1, 1]) { k.add(box(t.w + 0.1, 0.16, 0.5, 0.03), 0xc3beb2, FLAT, t.r, t.y + 0.05, e * 5.5); for (let i = 0; i < t.w / 2.4; i++) k.add(box(0.18, 0.18, 0.05, 0.02), 0x4f4d48, FLAT, t.r - t.w / 2 + 1.2 + i * 2.4, t.y * 0.45, e * 5.72); } const p = sq(-t.r, -64.6); W.add(hillHouse(t.n), p.x, p.z, { y: t.y, ry: PI / 4 }); } const o = new THREE.Mesh(k.geo(0.1), aged(0.9)), p = sq(0, -64.3); o.castShadow = o.receiveShadow = true; o.name = 'terrace'; W.add(o, p.x, p.z, { ry: PI / 4 + PI }); }

  // ---- the plot beside it, where cars stand by the month: a board, a hedge along the ditch, a wall of blocks round it, houses that look over it
  { const p = sq(-13.6, PLOT[1] - 1.3); W.add(lotBoard('月極駐車場'), p.x, p.z, { ry: LEFTWARD + 0.95 }); [['car', 0xf1f2f0], ['van', 0xdfe3e2], null, ['car', 0x31507c]].forEach((c, j) => { const i = PLOT[0] + 0.15 + (j + 0.5) * BAYW; for (const e of [-0.95, 0.95]) { const w = sq(-25.2, i + e); W.add(wheelStop(), w.x, w.z, { ry: LEFTWARD }); } if (!c) return; const w = sq(-20.6, i + 0.1); W.add(car(c[0], c[1]).clone(), w.x, w.z, { ry: LEFTWARD + PI + (j - 1) * 0.02 }); });
    { const o = cat(), w = sq(-19.6, PLOT[0] + 0.15 + 0.5 * BAYW); o.scale.setScalar(0.95); W.add(o, w.x, w.z, { y: 2.72, ry: 1.9 }); }
    const l = PLOT[1] - PLOT[0], b = sq(-BACK - 0.1, (PLOT[0] + PLOT[1]) / 2), f = sq(-(11.2 + BACK) / 2, PLOT[0] - 0.15), g = sq(-(12.5 + BACK) / 2, PLOT[1] + 0.15); W.add(blockWall(l), b.x, b.z, { ry: LEFTWARD }); W.add(blockWall(BACK - 11.2), f.x, f.z, { ry: PI / 4 + PI }); W.add(blockWall(BACK - 12.5), g.x, g.z, { ry: PI / 4 });
    const AZ = []; for (const [b0, b1, seed] of [[213.95, 215.05, 3], [216.35, 217.35, 8]]) { const line = Array.from({ length: 5 }, (_, i) => { const p = at(B1 - 224 + lerp(b0, b1, i / 4), 8.95); return [p.x, p.z]; }); strip(B1 - 224 + b0 - 0.06, B1 - 224 + b1 + 0.06, [[8.1, 0], [8.1, 0.24], [9.8, 0.24], [9.8, -0.05]], kerb, 'kerb'); AZ.push(...line.map(([x, z], i) => [x, 0.16, z, i * 1.7 + seed, 0.98 + 0.16 * r()])); }
    plant(AZ, [broad({ kind: 'bush', seed: 1, hue: 0.10 }), broad({ kind: 'bush', seed: 4, hue: 0.14 })], { light: true, shadow: true });
    // between the plot and the square: a house behind its garden, a clipped hedge round it, stones to step on
    { const c0 = sq(-26.4, -30.2), o = laneHouse({ w: 9.6, d: 8.2, h: 7.4, roof: 'gable', tone: 0xe8dfcb, trim: 0x6b5442, tile: 0x4f6272, door: 'f', seed: 31, near: 40 }), j = [[-20.8, -36.4], [-12.8, -36.4], [-13.6, -31.6]].map(([a, i]) => { const p = sq(a, i); return [p.x, p.z]; }), g_ = [[-14.2, -29.0], [-15.2, -24.0], [-21.0, -24.0]].map(([a, i]) => { const p = sq(a, i); return [p.x, p.z]; }); W.add(o, c0.x, c0.z, { ry: LEFTWARD }); for (const q of [j, g_]) W.add(hedge(q, { h: 1.5, w: 1.15, seed: 5, thick: 15, leaf: [0x46662f, 0x36532a, 0x557a3a, 0x688c46] }), 0, 0);
      const k = new Kit(21); for (let i = 0; i < 5; i++) k.add(new THREE.CylinderGeometry(0.52, 0.56, 0.12, 9).scale(1, 1, 0.8), 0xaba69a, FLAT, 0.3 * (i % 2 ? 1 : -1), 0.03, -5.6 - i * 1.35, { ry: i }); const q = craft(k.geo(0.05)); q.name = 'stepping stones'; W.add(q, c0.x, c0.z, { ry: LEFTWARD }); plant([[-17.2, -33.8, 0.44], [-18.6, -26.4, 0.40]].map(([a, i, k_]) => { const p = sq(a, i); return [p.x, 0, p.z, i, k_]; }), [broad({ kind: 'garden', seed: 3, hue: 0.12 })], { light: true, shadow: true }); }
    BEHIND.forEach(([l_, i, n]) => { const p = sq(l_, i); W.add(hillHouse(n), p.x, p.z, { ry: LEFTWARD }); }); plant([[-43.6, -55.6, 0.62], [-53.5, -26.8, 1.0], [-57.5, -50, 1.3], [-61, -34, 1.2], [-58, -66, 1.3]].map(([l_, i, k]) => { const p = sq(l_, i); return [p.x, 0, p.z, i, k]; }), [broad({ kind: 'oak', seed: 2, hue: 0.04 })], { light: true }); } yield;

  // ---- things on the walk
  const rest = (o, b, q, ry = -PI / 2) => { const p = at(b, q); W.add(o, p.x, p.z, { y: 0.24, ry: p.ry + ry, solid: true }); return p; };
  { const b = spare(makeBench({ seed: 2 })), w = bow(1.1); w.position.set(0.95, 1.05, 0.42); b.add(w); rest(b, B1 - 13.6, -8.6, PI / 2); } rest(spare(makeBench({ seed: 1 })), B1 - 17.2, -8.6, PI / 2); rest(spare(makeBench({ seed: 1 })), B1 - 8.6, -8.6, PI / 2);

  // the square: the round bench, stubs of granite where the pavement meets the tar, boxes with pansies between them
  { const p = sq(...ROUND); W.add(ringBench().clone(), p.x, p.z, { y: 0.24, solid: [2.4, 2.4] }); const S = [], P_ = []; [221.0, 221.55, 222.1, 222.65, 223.2].forEach((b, i) => { const a = at(B1 - 224 + b, -7.05), m = at(B1 - 224 + b + 0.27, -7.15); S.push([a.x, 0.24, a.z, i, 1]); if (i < 4 && i !== 2) P_.push([m.x, 0.24, m.z, m.ry + PI / 2]); }); W.many(stoneStub(), S); for (const [x, y, z, ry] of P_) W.add(makePlanter({ seed: 3 }), x, z, { y, ry, s: 1.15 }); }

  // ---- people: under the trees, on the benches, and before the shop, where one always waits a little
  { const F = [], some = (b, q, ry, go, own) => { const p = at(b, q); F.push([p.x, p.z, p.ry + ry, go, 1, own, q < -6.2 ? 0.24 : 0]); }, there = ([x, y, z, t], own) => { const p = shop(x, z); F.push([p.x, p.z, LEFTWARD + t, 0, 1, own, y]); };
    some(B1 - 18.6, -9.6, 0, 1); some(B1 - 15.4, -8.0, PI, 1); some(B1 - 11.6, -9.4, 0, 1, { who: 'schoolF', with: { who: 'schoolF' }, how: 'talk' }); some(B1 - 16.0, -10.6, -PI / 2, 0, { pose: 'photo' }); some(B1 - 9.9, -10.6, -PI / 2, 0, { who: 'casualF', pose: 'sky' }); some(G + 0.05, 8.2, PI / 2, 0, { who: 'oldF', pose: 'stand' }); some(B1 - 5.4, -9.2, PI, 1);
    for (const [e, who, pose] of [[-0.75, 'oldM', 'sit'], [0.75, 'oldF', 'rest']]) { const p = at(B1 - 8.6, -8.6 - 0.47), ry = p.ry + PI / 2; F.push([p.x + cos(ry) * e, p.z - sin(ry) * e, ry, 0, 1, { who, pose }, 0.24]); }
    there(SHOP.queue[0], { who: 'casualM', pose: 'stand' }); there(SHOP.queue[1], { who: 'summerF', with: { who: 'kidF', pose: 'stand' }, how: 'hand', pose: 'stand' }); there(SHOP.queue[2], { who: 'schoolM', pose: 'phone' }); there(SHOP.seats[0], { who: 'schoolF', pose: 'sit' }); there(SHOP.seats[1], { who: 'schoolF', pose: 'rest' });
    // on the square: he reads on the round bench, she shows her child the valley, two have met
    const o = sq(...ROUND), here = (l, i, tl, ti, go, own) => { const p = sq(l, i); F.push([p.x, p.z, atan2(tl + ti, ti - tl), go, 1, own, 0.24]); }; for (const [a, own] of [[-2.62, { who: 'oldM', pose: 'read' }], [-1.57, { who: 'casualF', pose: 'sit' }]]) F.push([o.x + sin(a) * 2.62, o.z + cos(a) * 2.62, a, 0, 1, own, 0.24]);
    { const p = at(E, -15.2); F.push([p.x + sin(ryE) * 1.5, p.z + cos(ryE) * 1.5, ryE + PI, 0, 1, { who: 'summerF', with: { who: 'kidM', pose: 'sky' }, how: 'hand', pose: 'sky' }, 0.24]); } here(13.4, -11.6, -1, 0.4, 0, { who: 'schoolF', with: { who: 'schoolM' }, how: 'talk', pose: 'stand' });
    seen.push(...crowd(W, F, { seed: 7, wear: 'town' }));
    // (who bakes stands inside the shop, where the rules of a crowd let nobody be: he is put there by himself)
    { const [x, y, z, t] = SHOP.cook[0], p = shop(x, z); W.add(person({ who: 'cook', pose: 'cook', seed: 2 }), p.x, p.z, { y, ry: LEFTWARD + t, s: LIFE }); } } yield;

  // ---- a tap: a gust goes through the trees and shakes the nearest one, pigeons go up, the beam swings against the bell
  const air = flurry(W, { wind: [1.0, 0.75], fall: 0.5, seed: 5, n: 520, size: 0.075, box: [46, 13, 46] });
  const flocks = []; corners(B0 + 0.5, B1).forEach((q, i) => { const t = CH.filter((k) => abs(k[1]) < 1).reduce((m, k) => { const d = hypot(k[0] - q.x, k[2] - q.z); return !m || d < m[0] ? [d, k] : m; }, null), p = q.ahead(3.4), fly = i % 5 === 2 && birds(W, p.x, p.z, { seed: i + 1, n: 7 }); if (fly) flocks.push([fly, q.beat]); W.onTap(q.beat, () => { air.gust(0.5); if (t && t[0] < 22) air.burst(t[1][0], 4.6 * t[1][4], t[1][2], { wide: 3.0 * t[1][4], up: -0.5, last: 4 }); air.burst(q.x, 0.3, q.z, { wide: 1.2, up: 1.9 }); if (fly) fly.fly(); if (i % 6 === 3) tween(2.6, (t) => { beam.rotation.x = 0.32 * sin(t * PI * 4) * (1 - t) ** 1.5; }); }); });
  W.each((b) => { for (const [o, at] of flocks) { o.visible = b < at + 5; o.castShadow = b > at - 8 && b < at; } });      // (flown is gone; far off nobody sees what shadow a pigeon throws, and in the air it would sweep over the way)
  // (what stands by the stairs, a hundred metres off, no pool in the lane has room for: only those of the square show it. reflects() begins nine beats before it is told to)
  { const end = B1 >= END ? 1e9 : B1; reflects(W, [...seen, W.sun, W.sun.target, W.hemi], B0, end); reflects(W, late, B1 - 2, end); }
  return { up, foot: { x: P.x, z: P.z }, HT, air, L, seen: [...seen, ...late] };
}

// the name over the gate, gold on black, read from right to left as such boards are
const canvasName = (words) => { const w = 1.76, h = 0.62, t = canvasTex(352, 124, (g, W, H) => { g.fillStyle = '#2b2420'; g.fillRect(0, 0, W, H); g.fillStyle = '#e0b765'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${H * 0.80}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP","Noto Serif JP",serif`; [...words].reverse().forEach((c, i) => g.fillText(c, W * (0.5 + (i - 1) * 0.31), H * 0.53)); }), o = mesh(new THREE.PlaneGeometry(w, h).rotateY(PI), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, 0, false); o.name = 'name of the temple'; return o; };
