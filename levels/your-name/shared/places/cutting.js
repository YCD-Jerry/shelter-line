// A railway line through a quarter of Tokyo in the first days of April, as one sees it from the train: on the right a bank that is yellow with rape blossom from its foot
// to its top, and up there along a lane one old cherry behind another, a beat apart; behind them the houses, far behind those the towers. On our left the yellow runs along
// right beside us. At the end trains stand before the bank, and the platform comes up (places/cars.js). After the line at Higashi-Nakano, where in that week
// everybody who loves trains stands on the footbridge.
//
//   trains(W, b0, b1, { ..., outside: { place: cutting } })        instead of the yard (yard.js); called in the same way:
//   const out = yield* cutting(W, K, { go, still, far, end })      then, every frame:   out(head, run)
//     end    how many metres the world will have run back when our train stands
//
// Our trains lie along the line's own way, which swings; the world does not swing with them. What stands outside is one piece of ground that runs back in a straight line,
// along the last car and the platform, so that flowers, trees, lane and houses pass one another as they do for whoever looks out of a window. Only the ballast under the two
// trains and the strip beside ours follow their bends. Measures as in cars.js: metres, the floor of a train at y = 0, the ballast at BED.
import * as THREE from 'three';
import { Kit, craft, rod, tube, mesh, once, rng, METAL, PAINT } from 'models/core.js';
import { cherry } from 'models/cherry.js';
import { broad } from 'models/broad.js';
import { nanohana, shokatsu, bed } from 'models/nanohana.js';
import { DEPTH } from 'models/leaves.js';
import { rowCar, rowMat } from 'models/railcar.js';
import { groundMat } from '../engine/ground.js';
import { Blocks, HOUSE, FLATS, GALLERY, PUNCH, RIBBON, GLASS, GRID } from './skyline.js';
import { PETALS, strewn, flurry } from './petals.js';
import { BED, beyond } from './yard.js';
import { corners } from './land.js';
import { farwest } from './farwest.js';
import { light } from './lights.js';

const { sin, cos, min, max, floor, round, abs, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); }, noise = (x, z) => { const i = floor(x), j = floor(z), a = smooth(x - i), b = smooth(z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };

// ---------------------------------------------------------------- the bank. x: metres from its foot, away from the trains; Z: along the line
const LOW = -0.80, HIGH = 4.4, TREE = 10.6, FENCE = 12.0, LANE = [12.6, 18.2], SEG = 40, NEXT = 10, BACK = 60, AHEAD = 440;         // (NEXT: from tree to tree: what the world runs back in one beat; AHEAD: so far that no tree is seen to come into being)
const rise = (x, Z) => x < -0.03 ? BED - 0.12 + 0.05 * smooth((x + 6) / 6) : x < 0.38 ? LOW : x < FENCE ? LOW - 0.05 + (HIGH - LOW) * (smooth((x - 0.4) / 11.2) * 0.55 + 0.45 * clamp((x - 0.4) / 11.2)) + 0.75 * (noise(Z * 0.13, x * 0.24) - 0.5) * sin(PI * clamp((x - 0.4) / 11.6)) : x < LANE[0] ? HIGH : x < LANE[1] ? HIGH - 0.10 : HIGH + 0.02;
// how thick the flowers stand: long waves, thinner toward the trees' shade
const much = (x, Z) => clamp(0.42 + 1.5 * (noise(Z * 0.045 + 3, 1.7) - 0.36) + 0.5 * (noise(Z * 0.16, x * 0.3 + 9) - 0.5) - 0.55 * smooth((x - 8.2) / 3), 0.05, 1);
const XS = [-26, -12, -7, -3.5, -1.2, -0.03, 0, 0.38, 0.40, 1.4, 2.8, 4.2, 5.6, 7.0, 8.4, 9.8, 11.0, FENCE, LANE[0], LANE[0] + 0.02, 15.4, LANE[1], LANE[1] + 0.02, 30, 52, 78];
const BANK = `{ vec2 q = vAt + vec2(900.0, 60.0); float x = vAt.y, n1 = gN(q * 0.9), n2 = gN(q * 2.7), n3 = gN(q * vec2(0.13, 0.31)), few = 0.0;
    if (x < -0.05) { vec3 st = vec3(0.47, 0.415, 0.345) * (0.74 + 0.22 * n1 + 0.30 * mix(0.5, gN(q * 6.0), fine)); st = mix(st, st * vec3(0.76, 0.66, 0.56), smoothstep(0.45, 0.75, n3)); float a = abs(x - uRow), web = 1.0 - smoothstep(0.10, 0.30, abs(a - 1.26));       // (gravel, and the track of the trains that stand there)
      st *= 1.0 - 0.45 * web; st = mix(st, vec3(0.80, 0.78, 0.74), 1.0 - smoothstep(0.05, 0.13, abs(a - 1.26))); float weed = smoothstep(0.52, 0.70, n1 * 0.40 + n2 * 0.18 + n3 * 0.38 + 0.26 * smoothstep(-6.0, 0.0, x)) * smoothstep(3.0, 4.6, a); c = mix(st, mix(vec3(0.17, 0.25, 0.075), vec3(0.36, 0.40, 0.10), n2) * (0.66 + 0.6 * gN(q * 5.0)), weed * 0.92); c *= 1.0 - 0.60 * smoothstep(5.2, 3.0, a) * step(-300.0, uRow); few = 0.05; }
    else if (x < 0.39) { c = vec3(0.60, 0.575, 0.53) * (0.74 + 0.30 * n1) * (0.80 + 0.25 * smoothstep(-2.1, -0.9, vGp.y)); c *= 1.0 - 0.5 * gLine(abs(fract(q.x / 5.0) - 0.5) * 5.0, 0.05); c = mix(c, vec3(0.20, 0.23, 0.13), 0.5 * smoothstep(0.55, 0.8, gN(q * vec2(0.5, 0.2)))); few = 0.25; }
    else if (x < ${(FENCE + 0.45).toFixed(2)}) { c *= 0.62 + 0.36 * n2 + 0.26 * gN(q * vec2(7.0, 4.0)); c = mix(c, vec3(0.30, 0.235, 0.15) * (0.7 + 0.5 * n2), smoothstep(0.66, 0.80, n1 * 0.6 + n3 * 0.4) * 0.7); few = 0.10 + 0.5 * smoothstep(7.0, 11.0, x); }
    else if (x < ${(LANE[1] + 0.01).toFixed(2)}) { c = vec3(0.335, 0.33, 0.335) * (0.84 + 0.20 * n1 + 0.10 * n3); c = mix(c, vec3(0.80), gLine(abs(x - ${(LANE[1] - 0.8).toFixed(1)}), 0.13) * 0.8); few = 0.30 + 0.45 * smoothstep(0.45, 0.7, gN(q * vec2(0.16, 0.7))); }
    else { c = mix(vec3(0.50, 0.48, 0.44), vec3(0.36, 0.355, 0.35), step(0.5, gH(floor(q / vec2(13.0, 17.0))))) * (0.82 + 0.3 * n1); c = mix(c, vec3(0.16, 0.24, 0.08), smoothstep(0.60, 0.72, n1 * 0.5 + n3 * 0.5)); }
    if (few > 0.01) { vec2 p = q; ${strewn('few')} } }`;
const bankMat = (row) => groundMat(BANK, { tools: PETALS, name: 'the bank of a railway line', uniforms: { uRow: { value: row } } });
function bankGeo(Z0) {
  return once('railway bank ' + Z0, () => { const P = [], N = [], C = [], A = [], I = [], n = 16, dark = new THREE.Color(0.085, 0.165, 0.045), lush = new THREE.Color(0.26, 0.33, 0.055), c = new THREE.Color();
    for (let j = 1; j < XS.length; j++) { const a = XS[j - 1], b = XS[j], soft = a > 0.39 && b < FENCE + 0.01, k = P.length / 3; for (let i = 0; i <= n; i++) for (const x of [a, b]) { const Z = Z0 + (i / n - 0.5) * SEG, e = x === a ? 1e-4 : -1e-4, y = rise(x + e, Z), dx = soft ? (rise(min(x + 0.4, FENCE - 0.01), Z) - rise(max(x - 0.4, 0.41), Z)) / 0.8 : (rise(b - 1e-4, Z) - rise(a + 1e-4, Z)) / (b - a), dz = soft ? (rise(x + e, Z + 0.5) - rise(x + e, Z - 0.5)) : 0, l = Math.hypot(dx, 1, dz);
      P.push(-x, y, Z - Z0); N.push(dx / l, 1 / l, -dz / l); A.push(Z, x); c.copy(dark).lerp(lush, much(x, Z)); C.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) { const o = k + i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; });
}
// a material that is told by its mesh where a dot lies: (along the line, across it)
const told = (m, more = '') => { const was = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.vertexShader = 'attribute vec2 aAt; varying vec2 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = aAt;'); s.fragmentShader = 'varying vec2 vAt; ' + more + '\n' + s.fragmentShader; }; return m; };

// ---------------------------------------------------------------- under the trains, and beside ours: it follows their bends
// (uGo: how far the world has run back; fast: what is small is drawn out along the track. From uEnd on it is all ballast: there the station begins)
// In the station one looks down on it, right beside our train (SIDE: the track next to ours, BAY: the one after it, where a train stands). So there every stone, every sleeper
// is to be seen, and the rails are real ones, RAIL high. Speed takes something of their edges, no more: where it had drawn out everything the ground was a river of mud
const SIDE = -12.6, BAY = -20.5, RAIL = 0.30, GAUGE = 1.26, HEAD = 0.085;
const YARD = `{ float t = r > ${((SIDE + BAY) / 2).toFixed(2)} ? ${SIDE.toFixed(2)} : ${BAY.toFixed(2)}, a = abs(r - t), e = abs(a - ${GAUGE.toFixed(2)}), px = max(fwidth(r), 0.02), run = 0.30 * uRush; vec2 g = q * 10.5, w = floor(g - 0.5); vec3 near = vec3(9.0, 9.0, 0.0);
      if (e < ${(HEAD + 0.01).toFixed(3)} && (vGp.y > ${(BED + RAIL - 0.03).toFixed(2)} || abs(n.y) < 0.4)) { if (here < 0.5) discard; bool top = abs(n.y) > 0.4; c = top ? vec3(0.86, 0.87, 0.89) * (1.0 - 0.5 * smoothstep(${(HEAD - 0.030).toFixed(3)}, ${(HEAD - 0.005).toFixed(3)}, e) * step(px, 0.05)) : mix(vec3(0.15, 0.10, 0.075), vec3(0.36, 0.25, 0.18), smoothstep(${(BED + 0.10).toFixed(2)}, ${(BED + RAIL).toFixed(2)}, vGp.y)); rough = top ? 0.28 : 0.9; }
      else { for (int i = 0; i < 4; i++) { vec2 k = w + vec2(float(i & 1), float(i >> 1)); float d = distance(g, k + 0.5 + 0.80 * (vec2(gH(k), gH(k + 17.0)) - 0.5)); near = d < near.x ? vec3(d, near.x, gH(k + 5.0)) : vec3(near.x, min(near.y, d), near.z); }       // (every stone a shape of its own)
        float seen = 1.0 - smoothstep(0.05, 0.12, px), stone = mix(1.0, (0.66 + 0.60 * near.z) * (0.62 + 0.42 * smoothstep(0.02, 0.30, near.y - near.x)), seen), drawn = 0.72 + 0.50 * gN(q * vec2(1.4, 9.0)); vec3 st = mix(vec3(0.455, 0.435, 0.405), vec3(0.36, 0.33, 0.31), gN(q * vec2(0.11, 0.45))) * mix(stone, drawn, 0.42 * uRush);
        st = mix(st, st * vec3(0.78, 0.60, 0.47), 0.85 * smoothstep(1.15, 0.15, e));                                                      // (iron, rained down by the brakes)
        float s1 = fract(q.x / 1.16), u = px * 0.4 + run * 0.35, bar = smoothstep(0.28 - u, 0.30 + u, s1) * smoothstep(0.72 + u, 0.70 - u, s1), lip = smoothstep(0.70, 0.73, s1) * smoothstep(0.93, 0.80, s1), tie = smoothstep(2.16, 2.12, a), id = gH(vec2(floor(q.x / 1.16), 3.0 + t));
        st *= 1.0 - 0.50 * lip * tie * (1.0 - 0.6 * uRush); vec3 beam = vec3(0.66, 0.645, 0.60) * (0.84 + 0.20 * id) * (0.92 + 0.12 * gN(q * vec2(2.0, 9.0))) * (1.0 - 0.18 * smoothstep(0.45, 0.10, a)); beam = mix(beam, beam * vec3(0.78, 0.62, 0.50), 0.8 * smoothstep(0.55, 0.12, e)); beam *= 1.0 - 0.55 * smoothstep(0.30, 0.24, e) * smoothstep(0.16, 0.10, abs(s1 - 0.5)) * seen; st = mix(st, beam, bar * tie);
        st *= 1.0 - 0.42 * smoothstep(0.42, 0.06, r - t - ${GAUGE.toFixed(2)}) * step(0.0, r - t - ${GAUGE.toFixed(2)}) - 0.42 * smoothstep(0.42, 0.06, r - t + ${GAUGE.toFixed(2)}) * step(0.0, r - t + ${GAUGE.toFixed(2)});                                     // (the shade of the rails)
        float lid = smoothstep(0.38, 0.35, abs(r - ${((SIDE + BAY) / 2 - 0.05).toFixed(2)})), cut = abs(fract(q.x / 1.4) - 0.5) * 1.4; st = mix(st, vec3(0.62, 0.61, 0.585) * (0.86 + 0.18 * gH(vec2(floor(q.x / 1.4 + 0.5), 7.0))) * (1.0 - 0.55 * gLine(0.7 - cut, 0.05 + 0.10 * uRush)), lid); st *= 1.0 - 0.35 * smoothstep(0.62, 0.40, abs(r - ${((SIDE + BAY) / 2 - 0.05).toFixed(2)})) * (1.0 - lid);      // (the lids of the trough the cables lie in)
        c = mix(c, st * (1.0 - 0.40 * smoothstep(-10.5, -7.4, r)), here); rough = 0.92; } }`;
const BALLAST = `{ vec2 q = vec2(vAt.x + uGo + 400.0, vAt.y); float still = 1.0 - uRush, sharp = mix(0.55, 1.0, still), r = vAt.y, at = vAt.x + uGo; vec3 n = normalize(cross(dFdx(vGp), dFdy(vGp)));
    float grit = gN(q * vec2(mix(1.2, 5.0, still), 5.0)) * 0.6 + gN(q * vec2(mix(2.0, 11.0, still), 11.0)) * 0.4, wide = gN(q * vec2(0.09, 0.31)), here = smoothstep(uEnd - 4.0, uEnd + 6.0, at + 8.0 * (wide - 0.5)); c = vec3(0.50, 0.44, 0.365) * (0.74 + 0.40 * grit * fine + 0.20 * (1.0 - fine)) * (0.84 + 0.30 * wide); c = mix(c, c * vec3(0.80, 0.66, 0.52), smoothstep(0.45, 0.75, gN(q * vec2(0.035, 0.22) + 9.0)) * 0.6);
    if (abs(n.y) < 0.4 && r < -26.0) { float f = fract(q.x / 7.0) * 7.0, j = min(f, 7.0 - f); c = vec3(0.62, 0.57, 0.47) * (0.80 + 0.26 * gN(vec2(q.x * 0.35, vGp.y * 1.6))); c *= 1.0 - 0.4 * gLine(j, 0.10) * sharp; c *= 0.62 + 0.38 * smoothstep(-2.0, 1.6, vGp.y); }
    else if (vGp.y > 1.0) c = vec3(0.45, 0.43, 0.38) * (0.84 + 0.26 * gN(q * vec2(0.25, 0.6)));
    else { float a = min(abs(r), abs(r - uFar)); 
      float tie = smoothstep(2.36, 2.30, a), bar = smoothstep(0.30, 0.36, fract(q.x / 1.16)) * smoothstep(0.80, 0.74, fract(q.x / 1.16)), rail = 1.0 - smoothstep(0.05, 0.13, abs(a - 1.26)), web = 1.0 - smoothstep(0.10, 0.30, abs(a - 1.26));
      c = mix(c, c * vec3(0.66, 0.58, 0.52), smoothstep(2.0, 0.3, a) * 0.55); c = mix(c, vec3(0.56, 0.535, 0.49) * (0.8 + 0.3 * gH(vec2(floor(q.x / 1.16), 3.0))), tie * mix(0.42, bar, sharp) * 0.85); c *= 1.0 - 0.45 * web; c = mix(c, vec3(0.30, 0.20, 0.13), web * 0.55); c = mix(c, vec3(0.80, 0.78, 0.74), rail); rough = mix(rough, 0.3, rail);
      c *= 1.0 - 0.62 * smoothstep(12.0, 7.2, abs(r)); c *= 1.0 - 0.62 * smoothstep(11.0, 7.2, abs(r - uFar));      // (dark under the two trains, and beside them)
      // left of us the green, with a ragged edge; at the right edge the lids of a cable duct
      float g = gN(q * vec2(mix(0.30, 1.1, still), 1.1)), on = smoothstep(-11.0, -11.9, r + 1.5 * (g - 0.5)) * (1.0 - here); c = mix(c, mix(vec3(0.10, 0.18, 0.05), vec3(0.27, 0.33, 0.07), gN(q * vec2(0.055, 0.2)) * 0.6 + 0.4 * g) * (0.62 + 0.75 * gN(q * vec2(mix(0.8, 4.0, still), 4.0))), on);
      // beside us, while we run: stones drawn out into streaks, and between them and the green the lids of a trough. What lies along the track stays sharp at any speed
      if (r < -4.0 && here < 1.0) { float z1 = gN(q * vec2(mix(0.45, 6.0, still), 7.0)), z2 = gN(q * vec2(mix(0.9, 13.0, still), 19.0)), o = abs(r + 9.9), duct = smoothstep(0.47, 0.43, o); vec3 st = mix(vec3(0.41, 0.395, 0.375), vec3(0.56, 0.535, 0.49), z1 * 0.62 + z2 * 0.38) * (0.88 + 0.24 * wide); st *= 1.0 - 0.50 * smoothstep(0.86, 0.47, o);
        st = mix(st, vec3(0.70, 0.69, 0.655) * (0.90 + 0.14 * z1) * (1.0 - 0.32 * smoothstep(0.27, 0.30, o) * smoothstep(0.37, 0.34, o)) * (1.0 - 0.4 * gLine(fract(q.x / 1.4) * 1.4, 0.06) * sharp * still), duct); c = mix(mix(st * (1.0 - 0.58 * smoothstep(-9.6, -6.8, r)), c, on), c, here); }
      if (r < -4.0) ${YARD}
      { vec2 k = vec2(q.x * mix(0.30, 5.0, still), q.y * 6.0); float m = smoothstep(0.80, 0.90, gN(k)) * smoothstep(0.35, 0.75, gN(q * vec2(0.06, 0.35) + 3.0)) * smoothstep(1.6, 4.0, a); c = mix(c, vec3(0.95, 0.74, 0.74), 0.55 * m); }
      float lid = smoothstep(uFar + 8.15, uFar + 8.2, r); c = mix(c, vec3(0.60, 0.585, 0.55) * (0.86 + 0.2 * g) * (1.0 - 0.4 * gLine(fract(q.x / 1.9) * 1.9, 0.07) * sharp), lid); } }`;
function ballast(W, K, far, u) {
  const F = [[-150, 5.0], [-34, 3.2], [-27.4, 3.0], [-27, 2.9], [-27, BED], [-11, BED], [8, BED], [far + 8.9, BED], [far + 8.9, BED - 0.4]], G = [[100, 3.2], [far + 260, 5.0]], rails = [SIDE, BAY].flatMap(t => [-GAUGE, GAUGE].map(e => [[t + e - HEAD, BED], [t + e - HEAD, BED + RAIL], [t + e + HEAD, BED + RAIL], [t + e + HEAD, BED]])), P = [], A = [], I = [], S = []; for (let s = -90; s <= K.len + 170; s += 4) S.push(s);
  for (const L of [F, G, ...rails]) for (let j = 1; j < L.length; j++) for (const s of S) { const k = P.length / 3; for (const [r, y] of [L[j - 1], L[j]]) { const p = K.at(s, r); P.push(p.x, y, p.z); A.push(s, r); } if (s !== S[S.length - 1]) I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = told(groundMat(BALLAST, { colour: 0xffffff, name: 'ballast and green', uniforms: u }), 'uniform float uGo, uRush, uFar, uEnd;'); m.side = THREE.DoubleSide; const o = mesh(g, m, 0, 0, 0, false); o.name = 'ballast'; W.add(o); return o;
}

// ---------------------------------------------------------------- what stands on the bank
// a mast of blue grey pipe with an arm over the track, and the lines from it to the next, SEG metres on
const mast = () => once('bank mast', () => { const k = new Kit(8), C = 0x93a0ac, S = 0x77828e, H = 13; k.add(new THREE.CylinderGeometry(0.20, 0.27, H, 10), C, PAINT, 0, H / 2, 0); k.add(new THREE.CylinderGeometry(0.55, 0.62, 0.5, 8), 0xa7a39a, PAINT, 0, 0.2, 0); for (const y of [4.2, 8.2, 10.6]) k.add(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 10), S, METAL, 0, y, 0);
  rod(k, [0, 9.6, 0], [5.6, 9.6, 0], 0.075, C, PAINT); rod(k, [0, 11.6, 0], [4.6, 9.7, 0], 0.05, S, METAL); rod(k, [5.2, 9.6, 0], [5.2, 8.1, 0], 0.05, S, METAL); rod(k, [-1.2, 12.5, 0], [1.2, 12.5, 0], 0.07, C, PAINT); for (const [x, y] of [[4.9, 9.75], [-1.0, 12.65], [1.0, 12.65]]) for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 7), 0xe6e1d6, PAINT, x, y + i * 0.12, 0); const o = craft(k.geo(0)); o.name = 'mast'; return o; });
const lines = () => once('bank lines', () => { const P = [], I = [], w = 0.032, put = (x, y, sag) => { for (let i = 0; i < 8; i++) { const k = P.length / 3; for (const [e, h] of [[0, -w], [0, w], [1, -w], [1, w]]) { const f = (i + e) / 8; P.push(x, y - sag * 4 * f * (1 - f) + h, f * SEG); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }; put(5.2, 8.1, 0); put(5.2, 9.5, 1.0); put(-1.0, 13.0, 0.6); put(1.0, 13.0, 0.6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, new THREE.MeshBasicMaterial({ color: 0x4e535c, side: THREE.DoubleSide }), 0, 0, 0, false); });
// ten metres of a green fence along the lane
const fence = () => once('bank fence', () => { const k = new Kit(4), C = 0x5f8d74; for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.10, 2.1, 0.10), C, PAINT, 0, 1.05, (i - 1.5) * 2.5); for (const y of [0.35, 2.05]) k.add(new THREE.BoxGeometry(0.07, 0.07, 10), C, PAINT, 0, y, 0); for (let i = 0; i < 34; i++) k.add(new THREE.BoxGeometry(0.025, 1.7, 0.035), 0x79a58c, PAINT, 0, 1.2, (i + 0.5) / 34 * 10 - 5); const o = craft(k.geo(0)); o.name = 'fence'; return o; });

// a clear morning in the first days of April: the sun low behind our left shoulder, on the whole face of the bank; the air blue white, nothing yellow in it but the flowers
const [DAWN] = light.morning, [, NOON] = light.crossing;
export const APRIL = [{ ...DAWN, con: 1.24, exposure: 1.05, sat: 1.13, bloom: 0.36, sun: { colour: 0xffeed0, k: 5.2, x: 26, z: -15, y: 17 }, sky: 0xaec4f0, ground: 0xa4947c, hemi: 0.84, air: 0xdbe7f4, top: 0x7fb0e4, fog: [90, 560], film: { ...DAWN.film, zen: 0x2f74ca, mid: 0x77b1ea, hor: 0xd6e8f6, lit: 0xffffff, litK: 1.12, sh: 0xa6b8dc, sunC: 0xfff0d2, sunE: 0.40, cum: 0.75, high: 0.35, flare: 0 } }, { ...NOON, shade: [0.89, 0.90, 1.07], shadeK: 0.85, lift: 0.18, leak: 0.035, leakC: 0xfff4de }];

const M = new THREE.Matrix4();
export function* cutting(W, K, { go, still, far = 0, day = true, end = 0, marks = null, seed = 1 } = {}) {
  // ---- the ground's own measures: X to the right of the line the last car stands on, Z along it, both 0 at its end
  const E = K.at(K.len), f = [sin(E.ry), cos(E.ry)], side = (s) => { const p = K.at(s); return (p.x - E.x) * -f[1] + (p.z - E.z) * f[0]; }; let most = 0; for (let s = -60; s <= K.len; s += 2) most = max(most, side(s)); const FOOT = most + far + 10, r = rng(seed * 53 + 7), out = [];      // (FOOT: the bank is as near as the second train lets it)
  const base = new THREE.Matrix4().makeRotationY(E.ry).setPosition(E.x, 0, E.z), from = -(K.len + end) - 20, to = 96;
  // many of one model, [X, y, Z, turn, size, lean]: those beside us are drawn, each moved as far as the world still has to run
  const many = (model, list, name, { cast = false, light = false, ahead = AHEAD } = {}) => {
    const L = list.map(([X, y, Z, a = 0, k = 1, lean = 0]) => ({ Z, m: base.clone().multiply(M.makeTranslation(-X, y, Z)).multiply(M.makeRotationZ(-lean)).multiply(M.makeRotationY(a)).multiply(M.makeScale(k, k, k)) })).sort((a, b) => a.Z - b.Z); let n = 1; for (let i = 0, j = 0; i < L.length; i++) { while (L[i].Z - L[j].Z > BACK + ahead) j++; n = max(n, i - j + 1); } const own = [];
    model.traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, n); for (let i = 0; i < n; i++) im.setMatrixAt(i, L[min(i, L.length - 1)].m); im.name = name; im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = o.receiveShadow; if (DEPTH.has(o.material)) im.customDepthMaterial = DEPTH.get(o.material); const v = light && o.geometry.userData.levels?.at(-1), R = v && { start: v[0], count: v[1] }; if (R) im.onBeforeRender = (a, b, c, g) => { g.drawRange = R; }; W.add(im); own.push(im); });
    out.push((head, d) => { const lo = head - K.len - d - BACK, hi = lo + BACK + ahead; let c = 0; for (const q of L) { if (q.Z < lo) continue; if (q.Z > hi || c >= n) break; M.copy(q.m); M.elements[12] += f[0] * d; M.elements[14] += f[1] * d; for (const im of own) im.setMatrixAt(c, M); c++; } for (const im of own) { im.count = c; im.instanceMatrix.needsUpdate = true; } }); return own;
  };
  // one thing of its own
  const one = (o, X, y, Z, name) => { const x = E.x - f[1] * X + f[0] * Z, z = E.z + f[0] * X + f[1] * Z; if (name) o.name = name; W.add(o, x, z, { y, ry: E.ry }); out.push((head, d) => { o.position.set(x + f[0] * d, y, z + f[1] * d); }); return o; };

  // ---- under the trains and beside ours
  const stop = K.len + end - 52; ballast(W, K, far, { uGo: go, uRush: still, uFar: { value: far }, uEnd: { value: stop } }); yield;
  // ---- the bank, forty metres at a time
  const soil = told(bankMat(33 - FOOT), 'uniform float uRow;'); for (let Z = to - SEG / 2; Z > from - SEG / 2; Z -= SEG) { const o = mesh(bankGeo(Z), soil, 0, 0, 0, false); one(o, FOOT, 0, Z, 'bank going by'); } yield;
  // the flowers on it: ten metres at a time, five kinds of bed, from all yellow to nearly green
  { const B = [1, 0.8, 0.62, 0.42, 0.16].map((k, i) => nanohana(bed(10.4, 11.2, { seed: seed * 9 + i, dense: 1.55, y: (x, z) => rise(6.0 - x, 5e3 + z) , much: (x, z) => k - 0.5 * smooth((6.0 - x - 8.4) / 3) + 0.5 * (noise(z * 0.3 + i * 7, x * 0.3) - 0.5) }), { seed: i + 1, own: 0, hue: 0.06 * (i % 2) - 0.03 })), L = B.map(() => []); for (let Z = to - 5; Z > from; Z -= 10) { const k = much(5, Z), i = clamp(round((1 - k) * 4.6 + (r() - 0.5) * 0.8), 0, 4); L[i].push([FOOT + 6.0, 0, Z]); } L.forEach((l, i) => { if (l.length) many(B[i], l, 'flowers going by'); }); } yield;
  // under the trees, where the yellow stops, the violet that grows along every line here in these weeks
  { const B = [0.40, 0.52].map((k, i) => shokatsu(bed(4.4, 10.8, { seed: seed * 3 + 40 + i, dense: 3.4, y: (x, z) => rise(9.6 - x, 5e3 + z), much: () => 0.9, on: (x, z) => noise(z * 0.24 + i * 13, x * 0.34 + 5) > k + 0.16 * abs(x) / 2.2 }), { seed: i + 21, own: 0, hue: 0.10 * i - 0.05 })), L = [[], []]; for (let Z = to - 5, i = 0; Z > from; Z -= 10, i++) L[i % 5 === 2 || i % 5 === 4 ? 1 : 0].push([FOOT + 9.6, 0, Z]); L.forEach((l, i) => many(B[i], l, 'flowers going by')); } yield;
  // ---- the cherries, one a beat, their boughs out over the slope
  const T = [[], [], []]; for (let Z = to - 4, i = 0; Z > from; Z -= NEXT, i++) { const X = TREE + (r() - 0.5) * 0.9, k = 1.78 + 0.26 * r(); T[(i * 2 + (i % 5 === 3 ? 1 : 0)) % 3].push([FOOT + X, rise(X, Z) - 0.1, Z + (r() - 0.5) * 0.9, r() * 6.28, k, 0.09 + 0.09 * r()]); } T.forEach((l, i) => many(cherry({ seed: [1, 5, 9][i], own: 0, hue: [0.12, 0.20, 0.28][i] }), l, 'cherries going by', { cast: true, light: true })); yield;
  // ---- fence, masts, lines
  { const L = [], Q = []; for (let Z = to - 5; Z > from; Z -= 10) L.push([FOOT + FENCE, HIGH, Z]); for (let Z = to - 30; Z > from; Z -= SEG) Q.push([FOOT - 1.0, BED - 0.1, Z]); many(fence(), L, 'fence going by', { ahead: 200 }); many(mast(), Q, 'mast going by', { cast: true }); many(lines(), Q, 'lines of a mast going by'); } yield;
  // ---- the quarter behind the lane: small houses with tiled roofs, between them blocks of flats
  for (let Z1 = to; Z1 > from; Z1 -= 80) { const k = new Blocks({ seed: seed * 7 + round(Z1) }), q = rng(round(Z1) + 900); for (const [x0, st, tall] of [[19.4, 11.6, 0.06], [33, 12.6, 0.16], [47, 15, 0.36], [66, 18, 0.56]]) for (let z = Z1 - st * q(); z > Z1 - 80; z -= st * (0.86 + 0.3 * q())) { const s = 1.42, big = q() < tall, w = (big ? 9 + 6 * q() : 6.4 + 2.6 * q()), d = big ? 9 + 3 * q() : 7 + 2 * q(), h = big ? (x0 > 40 ? 17 + 15 * q() : 10 + 6 * q()) : 5.8 + (q() < 0.55 ? 2.4 : 0) + 0.6 * q(); k.at(-(x0 + d * s / 2 + 1.6 * q()), z - Z1 + 40, PI / 2 + (q() - 0.5) * 0.06, { y: HIGH - 0.1, s });
      if (big) k.mid(w * (x0 > 40 ? 1.25 : 1), d, h, { sort: [FLATS, GALLERY, FLATS, RIBBON, FLATS, PUNCH, GLASS, GRID][floor(q() * 8)], col: [0xf2ece0, 0xc9886a, 0xe4d6c2, 0xd9dfe4, 0xb9775e, 0xefe9df, 0xcfd6d2, 0xe9cfae][floor(q() * 8)], step: q() < 0.35 }); else { k.box(0, 0, 0, w, h, d, [0xe9e4d8, 0xd9d2c4, 0xf1eee6, 0xcfc9bf, 0xe2d8c6][floor(q() * 5)], HOUSE); k.gable(0, h, 0, w + 1.1, 1.8 + 0.8 * q(), d + 1.1, [0x66707f, 0x7d6658, 0x55695f, 0x50555f, 0x8f6c58, 0x6d7584][floor(q() * 6)], { turn: q() < 0.5 ? PI / 2 : 0 }); } }
    one(k.mesh('houses going by', { lit: 0.02, air: 0.8, ground: HIGH }), FOOT, 0, Z1 - 40, 'houses going by'); yield; }
  // in the gardens between them a tree in its new leaves, here and there
  { const A = [], B = []; for (let Z = to - 11, i = 0; Z > from; Z -= 13 + 17 * r(), i++) { const l = i % 3 === 1 ? B : A; l.push([FOOT + (i % 3 === 1 ? 20.6 : 22 + 9 * r()), HIGH - 0.1, Z, r() * 6.28, i % 3 === 1 ? 1.5 + 0.3 * r() : 1.35 + 0.35 * r()]); } many(broad({ kind: 'keyaki', seed: 4, own: 0, hue: 0.31 }), A, 'trees going by', { light: true }); many(broad({ kind: 'oak', seed: 2, own: 0, hue: 0.13 }), B, 'trees going by', { light: true }); } yield;
  // ---- the trains that wait at the station: one on our left, one before the bank
  { const SC = [2.55, 1.82, 1.62], SLOT = 19.7 * SC[2], OR = new THREE.Color(0xf08018), cars = [[], [], []], put = (X, Z, L) => [...L].forEach((q, i) => cars[q === '<' || q === '>' ? 2 : q === 'P' ? 1 : 0].push([X, Z - i * SLOT, q === '<' ? PI : 0, ((i * 7 + (X > 0 ? 3 : 0)) % 11) / 11])); put(-20.5, 60, '>=P==<'); put(33, 60, '>=P<');
    const mat = rowMat({ run: go, pane: [1.30, 1.20, 0.98], tone: [1.12, 1.04, 0.90] }), g = new THREE.Group(); cars.forEach((L, kind) => { const q = rowCar(kind).clone(), A = new Float32Array(L.length * 3), id = new Float32Array(L.length), im = new THREE.InstancedMesh(q, mat, L.length); L.forEach(([X, Z, a, n], i) => { OR.toArray(A, i * 3); id[i] = n; im.setMatrixAt(i, M.makeRotationY(a).scale(new THREE.Vector3(...SC)).setPosition(-X, BED + 1.13 * SC[1] + 0.12, Z)); }); q.setAttribute('aB', new THREE.InstancedBufferAttribute(A, 3)); q.setAttribute('aR', new THREE.InstancedBufferAttribute(id, 1)); im.name = 'trains at the station'; im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }); one(g, 0, 0, 0, 'trains at the station'); } yield;
  // ---- the yellow right beside us, on our left: it bends with the train
  { const A = []; for (let s = -100; s <= K.len + 160; s += 2) { let a = 0; for (let k = -3; k <= 3; k++) { let v = K.at(s + k * 2).ry - E.ry; v -= 2 * PI * round(v / (2 * PI)); a += v; } const p = K.at(s); A.push([p.x, p.z, E.ry + a / 7]); } const beside = (s, x) => { const t = clamp((s + 100) / 2, 0, A.length - 1.001), i = floor(t), k = t - i, p = A[i], q = A[i + 1], ry = lerp(p[2], q[2], k); return [lerp(p[0], q[0], k) - cos(ry) * x, lerp(p[1], q[1], k) + sin(ry) * x, ry]; };
    const B = [1.1, 0.95, 0.8].map((k, i) => nanohana(bed(9, 10.6, { seed: seed * 5 + 20 + i, dense: 2.7, y: () => BED, much: (x, z) => k + 0.6 * (noise(z * 0.3 + i * 5, x * 0.35) - 0.5) - 0.4 * smooth((x - 2.6) / 1.6), on: (x, z) => x < 4.2 - 1.6 * noise(z * 0.5 + i * 9, 4.4) }), { seed: i + 7, own: 0, hue: 0.04 * i, size: 1.4 })), N = 24, L = []; for (let q = -90, i = 0; q < stop - 10; q += 9.8, i++) L.push([q, clamp(floor((1 - much(3, q + 77)) * 3.4), 0, 2)]);
    const own = B.map((b) => { const im = new THREE.InstancedMesh(b.geometry, b.material, N); im.name = 'flowers going by'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; for (let i = 0; i < N; i++) im.setMatrixAt(i, M.makeTranslation(0, -99, 0)); W.add(im); return im; }); const c = [0, 0, 0];
    out.push((head, d, run) => { c.fill(0); for (const [q, k] of L) { const s = q - run; if (s < head - 40 || s > head + 170 || c[k] >= N) continue; const [x, z, ry] = beside(s, -16.0); own[k].setMatrixAt(c[k]++, M.makeRotationY(ry).setPosition(x, 0, z)); } own.forEach((im, k) => { im.count = c[k]; im.instanceMatrix.needsUpdate = true; }); }); } yield;
  // ---- petals: they come down from the trees over the slope and the two trains, and stay behind with the bank
  const ride = new THREE.Vector2(), air = flurry(W, { n: 1100, store: 1, box: [96, 17, 96], size: 0.17, most: 0.013, fall: 0.6, wind: [f[1] * 1.3 - f[0] * 0.5, -f[0] * 1.3 - f[1] * 0.5], ride, only: [-f[1], f[0], f[0] * E.z - f[1] * E.x + FOOT - 8, 6], seed: seed + 3 }); air.name = 'petals going by';
  out.push((head, d) => { ride.set(f[0] * d, f[1] * d); }); { const i = W.places.indexOf(W.cur); for (const q of corners(W.cur.from + 0.4, W.places[i + 1]?.from ?? W.cur.from + 28)) W.onTap(q.beat, () => air.gust(0.45)); }
  // ---- far off the houses of the town, and over them the towers of Shinjuku, where our train is going
  beyond(W, K, far + 92.5, { day, marks: marks || [], rows: [[14, 15, 9, 20], [36, 18, 11, 26], [70, 24, 14, 40]] }); { const c = K.at(K.len * 0.45); yield* farwest(W, { x: c.x, z: c.z, a: 98 * PI / 180, d: 470, y: HIGH, k: 0.29, lit: 0.02, air: 0.62, gain: 1.1 }); }
  return (head, run) => { const d = end - run; for (const q of out) q(head, d, run); };
}
