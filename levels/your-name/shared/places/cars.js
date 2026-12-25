// Two commuter trains side by side, as at the end of the film: silver cars with a coloured band under the windows and a thin
// one over them, doors with tall panes and the green running man on the glass, long benches, racks, rows of white strap handles.
// The roofs are off, so that one looks in from above. The floor is the way. Every car is straight; where
// the way swings, the next car stands at a slight angle and a bellows joins the two. Outside, a yard full of trains (yard.js) runs
// backward, and slows down before the door opens.
//
//   const T = yield* trains(W, b0, b1, { time: 'morning' })     morning   sun, cherry blossom       evening   dark, lamps drawn out into streaks
//     see     the beat they see each other: the glass lights up from the two doors between them outward (leave out: nothing)
//     open    the beat the door at the far end opens: the line is through it 0.7 beats later, on a stretch without taps, and comes
//             out on a platform (leave out: no door, the train runs on past b1)
//     beside  a second train, moved by (-beside, +beside) in x and z, which is to the right (12.4; false: only this one). The other line: beside: -12.4
//     part    from here on the second train falls back along its track and out of the picture (b1)
//     riders  how many ride along in each of them, standing by the doors and under the handles (20)      where   (x, z) => false: nobody there
//     cut     -1 | 1: this one has no wall, no seats and no handles on its left | right, so that a camera may come in from there
//     hold    [from, to]: only between these beats must the way keep its distance from the walls; the cars follow it more closely there
//     outside  what the place outside is told (yard.js); place: another one than the yard: cutting (cutting.js), a bank in April with rape blossom and cherries
//     seat, stripe      the colours of this one (blue, orange)      seat2, stripe2   of the other (red, yellow)
//   Gives back { at(s, r), sOf(b), slip(b) }: a point s metres along the track and r to its right; where on it the line is; how far the second train has fallen back
// Give the place a light of its own: light.morning by day, light.evening after dark.
import * as THREE from 'three';
import { Kit, craft, box, rod, tube, sheet as skinOf, mesh, glow, once, rng, held, tween, ease, clamp, canvasTex, METAL, CLOTH, GLAZE, PAINT } from 'models/core.js';
import { corners, ring, smooth, PI, S2 } from './land.js';
import { way } from './way.js';
import { groundMat } from '../engine/ground.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';
import { LOOK } from '../engine/look.js';
import { STEEL as SHEET } from 'models/railcar.js';
import { yard, BED } from './yard.js';
import { motes } from './air.js';
import { crowd } from './folk.js';
import { canopy, board, nameSign, seats, bin, kiosk, stationHouse, platformMat } from 'models/platform.js';
import { P, START, MPB, posAt } from '../engine/path.js';

// metres. HALF: from the middle to the inside of a wall; ROOM: what the line needs from the middle of its way to a wall that
// stands at 45 degrees to it (a late tap before a corner puts it off in both directions at once)
const HALF = 7.5, T = 0.24, TOP = 3.62, ROOM = 3.2, GAP = 2.6, CAR = 28, SEAT = 1.4, DOOR = 2.5, SILL = 1.42, HEAD = 3.02, PIPE = 3.36;

// ---------------------------------------------------------------- where the cars stand
// Straight cars of one length, laid so that the way keeps to the middle of them: from the far end backward, each at a small
// angle to the last. A few hundred little steps downhill; the same beats give the same train every time
function lay(a, e, exit, hold) {
  const Q = [], K = []; for (let b = a; b <= e + 1e-6; b += 0.05) { Q.push(posAt(Math.max(START, b))); K.push(!hold ? 1 : b < hold[0] || b > hold[1] ? 0.1 : 4); } K.reverse(); const A = Q[0], E = Q[Q.length - 1], D = Math.hypot(E.x - A.x, E.z - A.z), dx = (E.x - A.x) / D, dz = (E.z - A.z) / D;
  const q = Q.map(p => [(p.x - E.x) * dx + (p.z - E.z) * dz, (p.z - E.z) * dx - (p.x - E.x) * dz]).reverse(), n = Math.max(1, Math.round(D / CAR)), L = D / n, V = new Array(n + 1).fill(0), lim = HALF - ROOM, most = 0.26;
  const nodes = () => { let u = 0, r = V[0]; const N = [[u, r]]; for (let i = 1; i <= n; i++) { u -= Math.cos(V[i]) * L; r -= Math.sin(V[i]) * L; N.push([u, r]); } return N; };
  const cost = () => { const N = nodes(); let s = exit ? 40 * Math.max(0, Math.abs(V[0]) - 0.9) ** 2 : 0, k = 0; for (let i = 0; i < q.length; i++) { const [u, r] = q[i]; while (k < n - 1 && u < N[k + 1][0]) k++; const d = (r - N[k][1]) * Math.cos(V[k + 1]) - (u - N[k][0]) * Math.sin(V[k + 1]), o = Math.max(0, Math.abs(d) - lim); s += o * o * 30 * K[i] + d * d * 0.002; }
    for (let i = 2; i <= n; i++) { const w = V[i] - V[i - 1]; s += w * w * 100 + Math.max(0, Math.abs(w) - most) ** 2 * 2e5; } return s; };
  let best = cost(); for (const st of [0.3, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005]) for (let it = 0, on = true; on && it < 80; it++) { on = false; for (let i = 0; i <= n; i++) for (const g of [-1, 1]) for (const tail of [0, 1]) { const was = V.slice(); if (tail && i) for (let j = i; j <= n; j++) V[j] += g * st; else V[i] += g * st * (i ? 1 : 10); const s = cost(); if (s < best - 1e-6) { best = s; on = true; } else for (let j = 0; j <= n; j++) V[j] = was[j]; } }
  const N = nodes().map(([u, r]) => ({ x: E.x + dx * u - dz * r, z: E.z + dz * u + dx * r })).reverse(), turn = V.slice(1).reverse().map(v => Math.atan2(dx * Math.cos(v) - dz * Math.sin(v), dz * Math.cos(v) + dx * Math.sin(v)));
  return { N, turn, n, L, long: L - GAP };                      // N: the joints, first to last; turn[i]: the way car i looks
}
// the track: the same line with its corners rounded. at(s, r): s metres along it from its rear end, r to the right
function track({ N, turn, n, L }) {
  const len = n * L, raw = (s) => { const i = clamp(Math.floor(s / L), 0, n - 1), d = s - i * L; return [N[i].x + Math.sin(turn[i]) * d, N[i].z + Math.cos(turn[i]) * d]; }, X = [], A0 = -60, H = 1.5, C = Math.ceil((len + 160) / H);
  for (let i = 0; i <= C; i++) { let x = 0, z = 0; for (let k = -6; k <= 6; k++) { const p = raw(A0 + (i + k) * H * 0.9 + i * H * 0.1); x += p[0]; z += p[1]; } X.push([x / 13, z / 13]); }
  const at = (s, r = 0) => { const t = clamp((s - A0) / H, 0, C - 1.001), i = Math.floor(t), k = t - i, p = X[i], q = X[i + 1], u = X[Math.max(0, i - 1)], v = X[Math.min(C, i + 2)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), dx = (v[0] - u[0]) / l, dz = (v[1] - u[1]) / l, over = (s - A0) / H - t; return { x: p[0] + (q[0] - p[0]) * (k + over) - dz * r, z: p[1] + (q[1] - p[1]) * (k + over) + dx * r, ry: Math.atan2(dx, dz) }; };
  const near = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < X.length; i++) { const w = (X[i][0] - x) ** 2 + (X[i][1] - z) ** 2; if (w < d) { d = w; k = i; } } return A0 + k * H; }; return { at, near, len };
}

// ---------------------------------------------------------------- what a car is made of. z along it, x across, both sides alike
const HELP = `float kH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float kN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(kH(i), kH(i + vec2(1, 0)), f.x), mix(kH(i + vec2(0, 1)), kH(i + vec2(1, 1)), f.x), f.y); }
  float kR(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
  // how far a spot on a side wall, (metres along it, height), is from the edge of the nearest pane; less than 0 behind glass. (x: that of a window, y: that of a door)
  vec2 openings(vec2 p) { float w = 1e3; for (int i = 0; i < 6; i++) w = min(w, kR(p - vec2(0.5 * (uWin[i].x + uWin[i].y), ${((SILL + HEAD) / 2).toFixed(3)}), vec2(0.5 * (uWin[i].y - uWin[i].x), ${((HEAD - SILL) / 2).toFixed(3)}), 0.2));
    float z = abs(p.x) > LONG * 0.165 ? abs(p.x) - LONG * 0.33 : p.x; return vec2(w, kR(vec2(abs(z) - ${(DOOR / 4).toFixed(3)}, p.y - 2.03), vec2(0.40, 0.83), 0.14)); }`;
const go = held({ value: 0 }), rush = held({ value: 1 });        // how far the world outside has run back, in metres; how fast it runs (1: at full speed)
// a skin painted in the car's own metres (q), outside and inside of the same sheet
function painted(name, paint, { uniforms = {}, ground = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6 }); if (ground) m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'car ' + name;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), uniforms, { uGo: go }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vM, vV, vWp, vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vQ = position; vM = normal; { vec4 w = vec4(position, 1.0); mat3 k = mat3(modelMatrix);
    #ifdef USE_INSTANCING
      w = instanceMatrix * w; k = k * mat3(instanceMatrix);
    #endif
    vWp = (modelMatrix * w).xyz; vWn = k * normal; vV = (vWp - cameraPosition) * k; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ, vM, vV, vWp, vWn; uniform vec3 band; uniform vec2 uWin[6]; uniform float uGo, LONG;\n${SKY_GLSL}\n${SHEET}\n${HELP}`).replace('#include <color_fragment>', `#include <color_fragment>\n vec3 c = vec3(0.6), light = vec3(0.0); float rough = 0.6, metal = 0.0, own = 0.0; { vec3 q = vQ; float fine = 1.0 - smoothstep(16.0, 60.0, length(vViewPosition)), out_ = vM.x * q.x; ${paint} } diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += light;')
      .replace('#include <opaque_fragment>', 'if (own > 0.5) outgoingLight = c * (0.40 + 0.55 * clamp(dot(outgoingLight / max(c, vec3(0.05)), vec3(0.333)), 0.0, 1.05)) + light;\n#include <opaque_fragment>'); };      // (own: a sheet of steel, whose colour is what it mirrors)
  return m;
}
const WALL = `float sg = sign(q.x), z = q.z * sg, bay = LONG * 0.33, dz = min(abs(z), abs(abs(z) - bay)), door = step(dz, ${(DOOR / 2 + 0.02).toFixed(2)}); vec2 o = openings(vec2(z, q.y));
  if (out_ > 0.5) { // brushed steel, the band and the thin one, beads along the foot, the seams round a door; what goes by slides over it
    vec3 N = normalize(vWn); c = rcSteel(vWp, N, N, vec2(z * 0.6, q.y * 0.55), uGo * 0.3); float lum = dot(c, vec3(0.333)), low = step(0.44, q.y) * step(q.y, 0.94), thin = max(step(0.34, q.y) * step(q.y, 0.385), step(3.26, q.y) * step(q.y, 3.40));
    for (int i = 0; i < 2; i++) { float y = q.y - 0.03 - 0.12 * float(i); c *= 1.0 - 0.26 * rcE(y, 0.012); } c = mix(c, band * (0.26 + 1.0 * lum), max(low, thin)); c *= 1.0 - 0.42 * rcE(dz - ${(DOOR / 2 + 0.05).toFixed(2)}, 0.022) * step(q.y, 3.26); c *= 1.0 - 0.22 * rcE(dz - ${(DOOR / 2 + 0.42).toFixed(2)}, 0.010); c *= mix(vec3(0.50, 0.47, 0.56), vec3(1.0), smoothstep(-0.35, 0.7, q.y));
    c = mix(c, vec3(0.030, 0.030, 0.036), smoothstep(0.075, 0.055, abs(o.x - 0.03)) + smoothstep(0.060, 0.045, abs(o.y - 0.02)) * door); own = 1.0;
  } else if (out_ < -0.5) { // cream panels with a rail along their foot, rubber round the panes, over the windows a row of notices, over the doors a lit board, the doors of bare steel
    c = vec3(0.735, 0.725, 0.690) * (0.97 + 0.04 * kN(vec2(z, q.y) * 1.3)); rough = 0.45; c *= 1.0 - 0.16 * rcE(abs(z - floor(z / (bay * 0.5) + 0.5) * bay * 0.5) - 0.0, 0.012); if (q.y < 0.26) c = vec3(0.30, 0.31, 0.34); c *= 1.0 - 0.30 * smoothstep(0.55, 0.20, q.y);
    if (door > 0.5) { c = vec3(0.60, 0.615, 0.64) * (0.94 + 0.08 * kN(vec2(z * 0.6, q.y * 30.0)) * fine) * (0.82 + 0.25 * smoothstep(0.0, 2.4, q.y)); metal = 0.35; rough = 0.35; float s = z - floor(z / bay + 0.5) * bay; c = mix(c, vec3(0.06), smoothstep(0.035, 0.022, abs(s))); c = mix(c, vec3(0.93, 0.74, 0.10), step(abs(abs(s) - 0.095), 0.028) * step(q.y, 3.1)); }
    c = mix(c, vec3(0.055, 0.057, 0.065), smoothstep(0.070, 0.050, abs(o.x - 0.03)) * (1.0 - door)); c = mix(c, vec3(0.055, 0.057, 0.065), smoothstep(0.055, 0.040, abs(o.y - 0.02)) * door);
    float n = floor(z / 1.24), f = fract(z / 1.24); if (q.y > 3.12 && q.y < 3.56 && door < 0.5) { float h = kH(vec2(n, sg + 4.0)), g = fract(h * 7.3); vec2 a = vec2(f, (q.y - 3.12) / 0.44); vec3 paper = mix(vec3(0.93, 0.92, 0.88), 0.62 + 0.30 * cos(6.28 * (vec3(0.02, 0.30, 0.58) + h * 1.7)), step(0.25, g)), ink = 0.30 + 0.24 * cos(6.28 * (vec3(0.5, 0.75, 0.05) + g));
      c = paper; c = mix(c, ink, step(abs(a.y - 0.30), 0.10) * step(abs(a.x - 0.40), 0.28) * step(0.30, kN(vec2(a.x * 26.0, n * 3.0))) * fine); c = mix(c, ink, step(abs(a.y - 0.66), 0.055) * step(abs(a.x - 0.34), 0.20) * step(0.36, kN(vec2(a.x * 40.0, n * 5.0 + 9.0))) * fine); c = mix(c, mix(ink, paper, 0.35), smoothstep(0.02, 0.0, kR(a - vec2(0.80, 0.5), vec2(0.13, 0.36), 0.05))); c *= 1.0 - 0.6 * (1.0 - step(0.025, min(f, 1.0 - f))) - 0.25 * step(abs(a.y - 0.5), 0.5) * step(0.46, abs(a.y - 0.5)); }
    if (q.y > 3.22 && q.y < 3.54 && door > 0.5) { float s = z - floor(z / bay + 0.5) * bay; c = vec3(0.05, 0.055, 0.07); float a = kR(vec2(abs(s) - 0.56, q.y - 3.38), vec2(0.42, 0.12), 0.02); light = vec3(0.32, 0.52, 0.70) * smoothstep(0.02, 0.0, a) * (0.55 + 0.6 * step(0.5, kN(vec2(s * 11.0, floor(q.y * 18.0) * 2.0)))); }
  } else { c = vec3(0.13, 0.135, 0.15); rough = 0.5; }`;
// sheets of a mottled warm grey, darker along the seats; at the doors a tread of steel and the yellow of "mind the gap"; what is bright on the wall beyond lies in its polish
const FLOOR = `float bay = LONG * 0.33, dz = min(abs(q.z), abs(abs(q.z) - bay)), wide = ${HALF.toFixed(2)} - abs(q.x); c = vec3(0.485, 0.478, 0.470) * (0.95 + 0.08 * kN(q.xz * 0.45)); { float a = kH(floor(q.xz * 13.0)), e = kH(floor(q.xz * 13.0 + 0.5) + 31.0); c *= 1.0 + fine * (0.13 * step(0.84, a) - 0.13 * step(0.88, e)); } rough = 0.42;
  float edge = smoothstep(1.98, 1.95, wide); c = mix(c, c * vec3(0.74, 0.755, 0.82), edge); c *= 1.0 - 0.34 * rcE(wide - 1.96, 0.012) * fine; c *= 1.0 - 0.20 * rcE(abs(q.x) - 2.6, 0.007) * fine; c *= 1.0 - 0.20 * rcE(mod(q.z, bay * 0.5) - bay * 0.25, 0.007) * fine;
  float at = step(dz, ${(DOOR / 2 - 0.06).toFixed(2)}); if (at > 0.5 && wide < 0.42) { c = vec3(0.50, 0.505, 0.52) * (0.8 + 0.35 * step(0.5, fract(q.z * 9.0)) * fine); metal = 0.4; } vec2 k = fract(q.xz * 7.0) - 0.5; c = mix(c, vec3(0.84, 0.62, 0.07) * (0.86 + 0.26 * smoothstep(0.32, 0.2, length(k)) * fine), at * step(0.50, wide) * step(wide, 0.98));
  { vec3 r = normalize(vV); r.y = abs(r.y); float t = (${HALF.toFixed(2)} * sign(r.x) - q.x) / (abs(r.x) < 0.02 ? 0.02 : r.x), y = r.y * t, z2 = (q.z + r.z * t) * sign(r.x), e = min(openings(vec2(z2, y)).x, openings(vec2(z2, y)).y), dull = 1.0 / (1.0 + 0.18 * t); vec3 seen = mix(vec3(0.30, 0.295, 0.28), vec3(0.95, 0.93, 0.86), smoothstep(0.10 + 0.05 * t, -0.10 - 0.05 * t, e)) * step(y, ${TOP.toFixed(2)}); light = seen * skHor * dull * (0.13 + 0.60 * pow(1.0 - r.y, 3.0)); }`;
// the shade of a roof that is not there: it lies over floor and way alike and leaves free only what the sun reaches through the panes, along its own slant. Posts that go by outside run through it
const SHADED = (uniforms) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, uniforms: { ...uniforms, uGo: go, uSun: LOOK.uLkSunD }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    uniform vec2 uSun; varying vec3 vQ; varying vec2 vS; varying float vFar; void main() { vQ = position; mat4 k = modelMatrix * instanceMatrix; vS = vec2(dot(uSun, k[0].xz), dot(uSun, k[2].xz)); vec4 mvPosition = viewMatrix * k * vec4(position, 1.0); vFar = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <common>
    #include <clipping_planes_pars_fragment>
    uniform vec2 uWin[6]; uniform float LONG, uGo; uniform vec3 uDim, uLit; varying vec3 vQ; varying vec2 vS; varying float vFar;
    ${HELP}
    void main() {
    #include <clipping_planes_fragment>
    float s = sign(vS.x), y = (${HALF.toFixed(2)} - s * vQ.x) / max(0.02, abs(vS.x)), z = (vQ.z + vS.y * y) * s; vec2 o = openings(vec2(z, y)); float soft = 0.02 + 0.014 * y + 0.0007 * vFar, on = smoothstep(soft, -soft, min(o.x, o.y)), u = z * s + uGo;
    float post = smoothstep(0.35, 0.8, abs(fract(u / 38.6) - 0.5) * 24.0) * (0.55 + 0.45 * smoothstep(0.32, 0.44, kN(vec2(u * 0.045, 3.0)))); gl_FragColor = vec4(mix(uDim, uLit, on * post), 1.0); }` });

const rect = (H, x0, y0, x1, y1, r) => { const h = new H(); h.moveTo(x0 + r, y0); h.lineTo(x1 - r, y0); h.quadraticCurveTo(x1, y0, x1, y0 + r); h.lineTo(x1, y1 - r); h.quadraticCurveTo(x1, y1, x1 - r, y1); h.lineTo(x0 + r, y1); h.quadraticCurveTo(x0, y1, x0, y1 - r); h.lineTo(x0, y0 + r); h.quadraticCurveTo(x0, y0, x0 + r, y0); return h; };
// a flat sheet with holes, t thick, standing along z; its outer face at x
const slab = (shape, t, x) => { const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 3 }), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { p.setXYZ(i, x - p.getZ(i), p.getY(i), p.getX(i)); n.setXYZ(i, -n.getZ(i), n.getY(i), n.getX(i)); } return g; };
const join = (list, flip = false) => { const P = [], N = [], I = []; for (const g of list) for (const s of [1, -1]) { const p = g.attributes.position, n = g.attributes.normal, k = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) * s, p.getY(i), p.getZ(i) * s); N.push(n.getX(i) * s, n.getY(i), n.getZ(i) * s); } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) I.push(k + (g.index ? g.index.getX(i) : i)); }      // (the other side is this one turned half round)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; };
const panes = (long) => { const bay = long * 0.33, mid = bay / 2, half = (bay - DOOR) / 2 - 0.62, end = [bay + DOOR / 2 + 0.55, long / 2 - 0.55]; return { bay, doors: [-bay, 0, bay], win: [...[-mid, mid].flatMap(m => [[m - half, m - half + (half * 2 - 0.14) * 0.62], [m - half + (half * 2 - 0.14) * 0.62 + 0.14, m + half]]), end, [-end[1], -end[0]]], benches: [[-mid, bay - DOOR - 0.55, 7], [mid, bay - DOOR - 0.55, 7], [(bay + DOOR / 2 + long / 2) / 2, long / 2 - bay - DOOR / 2 - 0.5, 3], [-(bay + DOOR / 2 + long / 2) / 2, long / 2 - bay - DOOR / 2 - 0.5, 3]] }; };

function shell(long) {
  return once('car shell' + long.toFixed(2), () => { const { doors, win } = panes(long), s = new THREE.Shape(), z = long / 2, D = DOOR / 2; s.moveTo(-z, -0.42); s.lineTo(z, -0.42); s.lineTo(z, TOP); s.lineTo(-z, TOP); s.lineTo(-z, -0.42);
    for (const d of doors) s.holes.push(rect(THREE.Path, d - D, 0.0, d + D, 3.2, 0.08)); for (const [a, b] of win) s.holes.push(rect(THREE.Path, a, SILL, b, HEAD, 0.2)); const L = [slab(s, T, HALF + T)];
    for (const d of doors) for (const k of [-1, 1]) { const m = d + k * D / 2, w = D / 2 - 0.012, l = rect(THREE.Shape, m - w, 0.01, m + w, 3.19, 0.03); l.holes.push(rect(THREE.Path, m - 0.40, 1.2, m + 0.40, 2.86, 0.14)); L.push(slab(l, 0.09, HALF + 0.17)); } return join(L); });
}
const quad = (x, z0, z1, y0, y1) => { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0).rotateY(PI / 2).translate(x, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
const glassGeo = (long) => once('car glass' + long.toFixed(2), () => { const { doors, win } = panes(long); return join([...win.map(([a, b]) => quad(HALF + 0.12, a, b, SILL, HEAD)), ...doors.flatMap(d => [-1, 1].map(k => quad(HALF + 0.125, d + k * DOOR / 4 - 0.4, d + k * DOOR / 4 + 0.4, 1.2, 2.86)))]); });
// the notice on the door panes: somebody running for a door that is shutting
const NOTICE = () => once('car notice', () => { const t = canvasTex(256, 256, (g) => { const r = (x, y, w, h, q) => { g.beginPath(); g.roundRect(x, y, w, h, q); }; const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#cfe6f4'); l.addColorStop(0.45, '#cfe9d6'); l.addColorStop(1, '#eaf3f2'); r(8, 8, 240, 240, 18); g.fillStyle = l; g.fill();
    g.fillStyle = '#7d9cc8'; for (let i = 0; i < 9; i++) g.fillRect(38 + i * 20.5, 28, 15, 13); g.lineWidth = 7; g.strokeStyle = '#3a4048'; r(66, 60, 124, 122, 9); g.stroke(); g.lineWidth = 4; for (const x of [107, 149]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x, 182); g.stroke(); } for (const x of [76, 159]) { r(x, 74, 21, 40, 6); g.stroke(); }
    g.strokeStyle = g.fillStyle = '#3fa56c'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(134, 84, 12, 0, 7); g.fill(); g.lineWidth = 15; g.beginPath(); g.moveTo(127, 106); g.lineTo(119, 136); g.stroke(); g.lineWidth = 9; for (const q of [[[126, 106], [106, 112], [94, 128]], [[126, 106], [142, 120], [156, 112]], [[119, 138], [136, 152], [134, 174]], [[117, 138], [104, 156], [80, 160]]]) { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    g.fillStyle = '#d0555e'; for (const s of [1, -1]) { g.beginPath(); const x = s > 0 ? 84 : 172; g.moveTo(x + 16 * s, 134); g.lineTo(x, 122); g.lineTo(x, 130); g.lineTo(x - 14 * s, 130); g.lineTo(x - 14 * s, 138); g.lineTo(x, 138); g.lineTo(x, 146); g.fill(); } g.fillStyle = '#8a98a4'; for (const [y, w] of [[196, 120], [208, 170], [220, 130]]) g.fillRect(128 - w / 2, y, w, 5); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); });
const noticeGeo = (long) => once('car notices' + long.toFixed(2), () => { const P = [], N = [], U = [], I = []; for (const d of panes(long).doors) for (const s of [1, -1]) { const k = P.length / 3, z = d + DOOR / 4, x = HALF + 0.13; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x * s, 1.32 + v * 0.62, (z + (0.5 - u) * 0.62) * s); N.push(s, 0, 0); U.push(u, v); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; });

// the wall across the end of a car, open in the middle: open metres to each side. With no roof there is no beam over the way either
const portal = (open) => once(`car end ${open}`, () => { const W = HALF + T, up = 4.06, L = [], side = () => { const s = new THREE.Shape(); s.moveTo(open, -0.42); s.lineTo(W, -0.42); s.lineTo(W, TOP - 0.1); s.quadraticCurveTo(W, up, W - 0.72, up); if (open < W - 1.2) { s.lineTo(open + 0.5, up); s.quadraticCurveTo(open, up, open, up - 0.5); } else s.lineTo(open, up - 0.12); s.lineTo(open, -0.42); return s; };
  if (open < 1) { const s = new THREE.Shape(); s.moveTo(-W, -0.42); s.lineTo(W, -0.42); s.lineTo(W, TOP - 0.1); s.quadraticCurveTo(W, up, W - 0.72, up); s.lineTo(-W + 0.72, up); s.quadraticCurveTo(-W, up, -W, TOP - 0.1); s.lineTo(-W, -0.42); for (const [a, b, y] of [[-6.9, -2.6, 1.3], [-1.7, 1.7, 0.9], [2.6, 6.9, 1.3]]) s.holes.push(rect(THREE.Path, a, y, b, 3.1, 0.25)); L.push(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.08)); }
  else { const g = new THREE.ExtrudeGeometry(side(), { depth: 0.16, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.08); L.push(g, g.clone().rotateY(PI)); }
  const P = [], N = []; for (const g of L) { const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; });
// everything that stands still in a car and is not wall or bench: ends, the edge of the roof, racks, pipes, what hangs under the floor
function fittings(long, ends) {
  return once(`car fittings ${long.toFixed(2)} ${ends}`, () => { const k = new Kit(3), Z = long / 2, { bay, benches } = panes(long), CREAM = 0xe6e4dd, STEEL = 0xc4cfdc, cove = skinOf('car cove' + long.toFixed(2), 5, 1, (u, v) => [HALF + T - 0.02 - 0.72 * (1 - Math.cos(u * PI / 2)), TOP - 0.02 + 0.42 * Math.sin(u * PI / 2), (v - 0.5) * long]);
    k.add(portal(ends[0]), CREAM, PAINT, 0, 0, Z - 0.08); k.add(portal(ends[1]), CREAM, PAINT, 0, 0, -Z + 0.08);
    for (const s of [1, -1]) { k.add(cove, 0xd4dae2, PAINT, 0, 0, 0, { ry: s > 0 ? 0 : PI }); k.add(new THREE.BoxGeometry(0.12, 0.1, long), CREAM, PAINT, s * (HALF - 0.5), 4.02, 0);
      k.add(box(0.11, 0.11, long - 0.4, 0.04), STEEL, METAL, s * (HALF - 1.78), PIPE, 0);
      for (const [z, w] of benches) { for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.05, 0.05, w + 0.3), STEEL, METAL, s * (HALF - 0.2 - i * 0.24), 3.12, z); for (const e of [-1, 1]) k.add(new THREE.BoxGeometry(1.0, 0.09, 0.05), STEEL, METAL, s * (HALF - 0.5), 3.08, z + e * (w / 2 + 0.05)); }
      k.add(box(0.5, 0.6, long * 0.3, 0.05), 0x3c4048, PAINT, s * (HALF - 0.5), -0.86, 0); for (const z of [-long * 0.36, long * 0.36]) { k.add(box(0.5, 0.5, 4.2, 0.08), 0x30343c, PAINT, s * (HALF - 1.0), -1.25, z); for (const e of [-1.3, 1.3]) k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 14).rotateZ(PI / 2), 0x4a4e57, METAL, s * (HALF - 1.1), BED + 0.66, z + e); } }
    if (ends[0] < 1) { const N = new THREE.Shape(), W = HALF + T; N.moveTo(-W, 0); N.lineTo(W, 0); N.quadraticCurveTo(W, 1.5, W - 1.4, 1.6); N.lineTo(-W + 1.4, 1.6); N.quadraticCurveTo(-W, 1.5, -W, 0); k.add(new THREE.ExtrudeGeometry(N, { depth: 1.3, bevelEnabled: false, curveSegments: 5 }).rotateX(PI / 2), 0xd9dde3, PAINT, 0, 0.9, Z); k.add(box(HALF * 2 - 1.6, 1.9, 0.14, 0.05), 0x1c2430, METAL, 0, 2.2, Z + 1.35, { rx: -0.12 }); for (const s of [1, -1]) k.add(box(1.0, 0.34, 0.1, 0.04), 0xfff6e0, PAINT, s * 5.2, 0.45, Z + 1.62); }      // the driver's place: a desk of steel behind a black pane
    for (const z of [-bay * 1.5, -bay / 2, bay / 2, bay * 1.5]) for (const s of [1, -1]) if (Math.abs(z) < Z - 0.5) k.add(new THREE.BoxGeometry(0.10, 4.0 - PIPE, 0.10), CREAM, PAINT, s * (HALF - 1.78), (4.0 + PIPE) / 2, z), k.add(new THREE.BoxGeometry(1.4, 0.10, 0.13), CREAM, PAINT, s * (HALF - 1.12), 3.98, z);
    return k.geo(0); });
}
// the handles: a sleeve on the pipe, a belt, a rounded triangle
function strapGeo(long) {
  return once('car straps' + long.toFixed(2), () => { const k = new Kit(5), ringG = new THREE.TorusGeometry(0.155, 0.030, 3, 3).rotateZ(PI / 2).rotateY(PI / 2), sleeve = new THREE.BoxGeometry(0.15, 0.2, 0.12), belt = new THREE.BoxGeometry(0.03, 0.36, 0.07), N = Math.floor((long - 1) / 0.66); for (const s of [1, -1]) for (let i = 0; i <= N; i++) { const z = -long / 2 + 0.5 + i * 0.66, x = s * (HALF - 1.78); k.add(sleeve, 0xe9ebee, PAINT, x, PIPE, z); k.add(belt, 0xd8d6cf, PAINT, x, PIPE - 0.26, z); k.add(ringG, 0xf0efe9, PAINT, x, PIPE - 0.56, z); } return k.geo(0); });
}
// a cushion: a box with its edges taken off, 44 triangles, shaded round
function pad(w, h, d, r) {
  return once(`car pad ${w.toFixed(3)} ${h.toFixed(3)} ${d.toFixed(3)} ${r}`, () => { const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = (s, a) => ((s[0] > 0 ? 1 : 0) | (s[1] > 0 ? 2 : 0) | (s[2] > 0 ? 4 : 0)) * 3 + a, S = []; for (let i = 0; i < 8; i++) S.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]); for (const s of S) for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) { P.push(s[k] * (k === a ? H[k] : H[k] - r)); N.push(k === a ? s[k] : 0); }
    const tri = (a, b, c) => { const v = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = v(a), B = v(b), C = v(c), u = B.map((x, i) => x - A[i]), q = C.map((x, i) => x - A[i]), n = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]], m = A.map((x, i) => x + B[i] + C[i]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0) I.push(a, b, c); else I.push(a, c, b); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const e of [-1, 1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const s = []; s[a] = e; s[b] = x; s[c] = y; return id(s, a); }); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); for (const f of [-1, 1]) { const at = (h, k) => { const s = []; s[b] = e; s[c] = f; s[a] = h; return id(s, k); }; tri(at(-1, b), at(1, b), at(1, c)); tri(at(-1, b), at(1, c), at(-1, c)); } } } for (const s of S) tri(id(s, 0), id(s, 1), id(s, 2));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });
}
// a bench for n: a cushion and a back for each, a grille of warm air under them, at the ends a white wall with a pane in it and a bent pole
function bench(w, n, col) {
  return once(`car bench ${w.toFixed(2)} ${n} ${col}`, () => { const k = new Kit(9), X = HALF, F = X - SEAT, u = w / n, c = new THREE.Color(col), dark = c.clone().multiplyScalar(0.72).getHex(), pole = [[F - 0.09, 0.3, 0], [F - 0.1, 1.3, 0], [F + 0.02, 2.0, 0], [F - 0.2, 2.6, 0], [X - 1.78, PIPE, 0]], STEEL = 0xd3dae2;
    for (let i = 0; i < n; i++) { const z = (i + 0.5) * u - w / 2; k.add(pad(1.08, 0.22, u - 0.035, 0.09), col, CLOTH, X - 0.78, 0.79, z, { rz: 0.07 }); k.add(pad(0.20, 0.98, u - 0.035, 0.09), col, CLOTH, X - 0.23, 1.27, z, { rz: -0.17 }); k.add(pad(0.10, 0.52, u * 0.62, 0.05), dark, CLOTH, X - 0.325, 1.22, z, { rz: -0.17 }); }
    k.add(new THREE.BoxGeometry(0.95, 0.46, w), 0x5a5e66, PAINT, X - 0.60, 0.44, 0); for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.03, 0.035, w - 0.2), 0x9aa0a8, METAL, X - 1.08, 0.32 + i * 0.085, 0); k.add(new THREE.BoxGeometry(0.16, 0.10, w), 0xc9ccd0, PAINT, X - 0.06, 1.78, 0);
    const e = new THREE.Shape(); e.moveTo(X - 0.02, 0.22); e.lineTo(F + 0.05, 0.22); e.quadraticCurveTo(F - 0.06, 0.24, F - 0.05, 0.42); e.lineTo(F - 0.05, 1.3); e.quadraticCurveTo(F - 0.02, 2.24, F + 0.62, 2.26); e.lineTo(X - 0.02, 2.26); e.lineTo(X - 0.02, 0.22); e.holes.push(rect(THREE.Path, F + 0.22, 1.34, X - 0.16, 2.08, 0.16)); const end = new THREE.ExtrudeGeometry(e, { depth: 0.08, bevelEnabled: false, curveSegments: 5 }), glass = new THREE.ShapeGeometry(rect(THREE.Shape, F + 0.2, 1.32, X - 0.14, 2.10, 0.16), 3), behind = glass.clone(); behind.setIndex([...glass.index.array].reverse()); behind.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; });
    for (const s of [-1, 1]) { const z = s * (w / 2 + 0.06); k.add(end, 0xe7e5de, PAINT, 0, 0, z - 0.04); k.add(glass, 0xa9c6d2, GLAZE, 0, 0, z + 0.004); k.add(behind, 0xa9c6d2, GLAZE, 0, 0, z - 0.004); k.add(tube(pole, 0.042, 8, 5), STEEL, METAL, 0, 0, z); }
    if (n > 4) for (const z of [-w * 0.215, w * 0.215]) k.add(tube([[F + 0.06, 0.72, 0], [F - 0.2, 1.2, 0], [F - 0.24, 2.4, 0], [X - 1.78, PIPE, 0]], 0.042, 8, 5), STEEL, METAL, 0, 0, z); return k.geo(0); });
}
// where the way comes too near for a bench: a padded bar to lean on, for w metres of wall
const lean = (w, col) => once(`car lean ${w.toFixed(2)} ${col}`, () => { const k = new Kit(4), X = HALF, n = Math.max(1, Math.round(w / 1.5)); for (let i = 0; i < n; i++) k.add(pad(0.16, 0.36, w / n - 0.12, 0.07), col, CLOTH, X - 0.20, 1.13, (i + 0.5) * w / n - w / 2, { rz: -0.10 }); k.add(new THREE.CylinderGeometry(0.035, 0.035, w - 0.1, 6).rotateX(PI / 2), 0xd3dae2, METAL, X - 0.26, 0.72, 0); for (let i = 0; i <= n; i++) k.add(new THREE.BoxGeometry(0.24, 0.05, 0.05), 0xb9c0c8, METAL, X - 0.13, 0.72, (i / n - 0.5) * (w - 0.3)); return k.geo(0); });
// the plate one steps over between two cars, and the pleats round it: from the end of one to the end of the other
function plate(a, b) {
  const V = [], C = [], I = [], at = (p, x, on) => [p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * on, p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * on], n = 9; for (let i = 0; i <= n; i++) for (const h of [0, 1]) { const x = HALF * (1 - 2 * h), p = at(a, x, -0.25), q = at(b, x, 0.25), t = i / n; V.push(p[0] + (q[0] - p[0]) * t, i === 0 || i === n ? 0.004 : 0.02, p[1] + (q[1] - p[1]) * t); const c = i % 3 === 0 || i % 3 === 1 ? 0.21 : 0.17; C.push(c, c * 1.01, c * 1.06); if (i < n) { const k = i * 2; if (!h) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function bellows(a, b, cut = 0) {
  const V = [], C = [], I = [], F = 9, both = cut ? [cut] : [1, -1], side = [[HALF - 0.05, 0.02], [HALF + 0.02, 1.3], [HALF + 0.02, 2.7], [HALF - 0.05, 3.5], [HALF - 0.3, 3.9], [HALF - 0.8, 4.0]], at = (p, x, z = 0) => [p.x + Math.cos(p.ry) * x, p.z - Math.sin(p.ry) * x];
  for (const s of both) for (let i = 0; i <= F; i++) for (const [x, y] of side) { const t = i / F, o = i % 2 ? 0.16 : -0.1, X = s * (x + (y < 3.95 ? o : 0)), p = at(a, X), q = at(b, X); V.push(p[0] + (q[0] - p[0]) * t, y + (y > 3.95 ? o : 0), p[1] + (q[1] - p[1]) * t); const d = i % 2 ? 0.17 : 0.07; C.push(d, d * 1.02, d * 1.1); }
  const m = side.length; for (let h = 0; h < both.length; h++) for (let i = 0; i < F; i++) for (let j = 0; j < m - 1; j++) { const k = h * (F + 1) * m + i * m + j; I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// what lies on one side of a car alone (a car's x runs to its left: side 1 is the left one)
const halves = new Map(), oneSide = (g, side) => { const key = g.uuid + side; if (halves.has(key)) return halves.get(key); const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, I = []; for (let i = 0; i + 2 < n; i += 3) { const t = [0, 1, 2].map((k) => ix ? ix.getX(i + k) : i + k); if (t.reduce((a, k) => a + p.getX(k), 0) / 3 * side > -1.2) I.push(...t); } const o = g.clone(); o.setIndex(I); halves.set(key, o); return o; };

// ---------------------------------------------------------------- one train
// ends: [the last car's far end open so wide, or 0 for the driver's place]
function* train(W, C, K, { from = [0, 0], seat, stripe, sway, glass, day, exit, cut = 0 }) {
  const parts = [], floors = [], G = [], n = C.n, long = C.long, half = C.L / 2, car = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), hers = from[0] !== 0;
  for (let i = 0; i < n; i++) { const c = { x: C.N[i].x + Math.sin(C.turn[i]) * half + from[0], z: C.N[i].z + Math.cos(C.turn[i]) * half + from[1], ry: C.turn[i] }; c.s = K.near(c.x - from[0], c.z - from[1]); c.m = new THREE.Matrix4().compose(v.set(c.x, 0, c.z), Q.setFromAxisAngle(up, c.ry), one).clone(); car.push(c); }
  // list: [car, matrix in the car or null]
  const put = (geo, mat, list, name, { shadow = true, solid = false } = {}) => { const im = new THREE.InstancedMesh(cut && !/floor|shade|bench|lean/.test(name) ? oneSide(geo, cut) : geo, mat, list.length); list.forEach(([c, m], i) => im.setMatrixAt(i, m ? M.multiplyMatrices(car[c].m, m) : car[c].m)); im.castShadow = shadow; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); W.add(im); if (name !== 'car floor') parts.push(im); else floors.push(im); if (hers) im.frustumCulled = false; else if (solid) W.solids.add(im, W.cur, { fix: true }); G.push([im, list]); return im; };
  const all = car.map((_, i) => [i, null]), u = { band: { value: new THREE.Color(stripe) }, LONG: { value: long }, uWin: { value: panes(long).win.map(([a, b]) => new THREE.Vector2(a, b)) } }, wall = painted('wall', WALL, { uniforms: u }), floor = painted('floor', FLOOR, { uniforms: u, ground: true }), kit = craft(new THREE.BufferGeometry()).material;
  put(shell(long), wall, all, 'car wall', { solid: true, shadow: false }); put(once('car floor' + long.toFixed(2), () => new THREE.PlaneGeometry(HALF * 2 + 0.1, long).rotateX(-PI / 2)), floor, all, 'car floor', { shadow: false }); { const o = put(once('car shade' + long.toFixed(2), () => new THREE.PlaneGeometry(HALF * 2, long + 0.5).rotateX(-PI / 2).translate(0, 0.058, 0)), SHADED({ ...u, uDim: { value: new THREE.Vector3(...(day ? [0.50, 0.52, 0.66] : [0.50, 0.46, 0.68])) }, uLit: { value: new THREE.Vector3(...(day ? [2.35, 1.66, 0.92] : [2.0, 1.12, 0.62])) } }), all, 'car floor', { shadow: false }); o.renderOrder = 1; o.receiveShadow = false; } yield;
  const last = all.slice(-1), rest = all.slice(0, -1), wide = HALF - 0.6; if (rest.length) put(fittings(long, [wide, wide]), kit, rest, 'car fittings', { solid: true, shadow: false }); put(fittings(long, [exit ? 4.3 : hers ? 0.02 : wide, wide]), kit, last, 'car fittings', { solid: true, shadow: false }); yield;
  put(noticeGeo(long), NOTICE(), all, 'car notice', { shadow: false }); const pane = put(glassGeo(long), glass, all, 'car glass', { shadow: false }); pane.renderOrder = 2;
  put(strapGeo(long), once('car strap mat', () => { const t = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); t.onBeforeCompile = (s) => { s.uniforms.sway = sway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 sway;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { float h = max(0.0, ${(PIPE - 0.1).toFixed(2)} - position.y), a = sway.x * sin(sway.y + position.z * 0.11) + 0.045 * sin(sway.z + position.z * 0.05); transformed.x += h * sin(a); transformed.y += h * (1.0 - cos(a)); }`); }; t.customProgramCacheKey = () => 'car strap'; return t; }), all, 'straps', { shadow: false });
  { const lamp = once('car lamp' + day, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(...(day ? [1.25, 1.22, 1.12] : [2.4, 2.1, 1.7])) })); put(once('car lamps' + long.toFixed(2), () => join([box(0.13, 0.05, long - 0.6, 0.01).clone().translate(HALF - 0.6, 3.95, 0)])), lamp, all, 'car lamps', { shadow: false }); } yield;
  // the benches, wherever the way leaves room for one
  const lists = new Map(), leans = new Map(), m4 = (z, s) => new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI).premultiply(new THREE.Matrix4().makeTranslation(0, 0, z)); car.forEach((c, i) => { for (const [z, w, seats] of panes(long).benches) for (const s of [1, -1]) { if (s === -cut) continue; let ok = true; for (const x of [HALF - SEAT - 0.15, HALF - 0.6]) for (let t = -1; ok && t <= 1; t += 0.25) { v.set(s * x, 0, z + t * (w / 2 + 0.12)).applyMatrix4(c.m); if (W.solids.gap(v.x - from[0], v.z - from[1]) < 0) ok = false; } if (ok) { const k = seats; (lists.get(k) || lists.set(k, [w, []]).get(k))[1].push([i, m4(z, s)]); } else { let ok = true; for (let t = -1; ok && t <= 1; t += 0.25) { v.set(s * (HALF - 0.45), 0, z + t * w / 2).applyMatrix4(c.m); if (W.solids.gap(v.x - from[0], v.z - from[1]) < 0) ok = false; } if (ok) (leans.get(w) || leans.set(w, []).get(w)).push([i, m4(z, s)]); } } });
  for (const [seats, [w, list]] of lists) put(bench(w, seats, seat), kit, list, 'car bench', { solid: true, shadow: false }); for (const [w, list] of leans) put(lean(w, seat), kit, list, 'car lean', { shadow: false }); yield;
  // between the cars
  const joints = [], rubber = once('car bellows', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })), end = (c, s) => ({ x: c.x + Math.sin(c.ry) * s * long / 2, z: c.z + Math.cos(c.ry) * s * long / 2, ry: c.ry });
  for (let i = 1; i < n; i++) { const e0 = end(car[i - 1], 1), e1 = end(car[i], -1), o = mesh(bellows(e0, e1, cut), rubber, 0, 0, 0, false), pl = mesh(plate(e0, e1), rubber, 0, 0, 0, false); pl.receiveShadow = true; pl.name = 'step between the cars'; W.add(pl); floors.push(pl); o.name = 'bellows'; W.add(o); parts.push(o); if (!hers) W.solids.add(o, W.cur, { fix: true }); else { o.frustumCulled = false; const s = (car[i - 1].s + car[i].s) / 2; joints.push([o, s, new THREE.Matrix4()]); } }
  const spot = (s, m) => { const p = K.at(s); return m.compose(v.set(p.x + from[0], 0, p.z + from[1]), Q.setFromAxisAngle(up, p.ry), one); }; for (const j of joints) { spot(j[1], j[2]).invert(); j[0].matrixAutoUpdate = false; }
  // d metres back along the track from where it was laid. (`was` is what the matrices show, so rewind.js must not touch it)
  let was = 0; const base = car.map(c => [new THREE.Matrix4().copy(c.m), spot(c.s, new THREE.Matrix4()).invert().multiply(c.m)]);
  const back = (d) => { if (d === was) return; was = d; car.forEach((c, i) => d ? spot(c.s - d, c.m).multiply(base[i][1]) : c.m.copy(base[i][0])); for (const [im, list] of G) { list.forEach(([c, m], i) => im.setMatrixAt(i, m ? M.multiplyMatrices(car[c].m, m) : car[c].m)); im.instanceMatrix.needsUpdate = true; } for (const [o, s, inv] of joints) { spot(s - d, o.matrix).multiply(inv); o.matrixWorldNeedsUpdate = true; } };
  return { car, back, parts, floors };
}

// ---------------------------------------------------------------- what lies outside
// after dark: the lamps of the city drawn out into streaks, faster the nearer they are
function night(W, K, inner, outer, headOf) {
  const r = rng(77), n = 420, P0 = [], A = [], C = [], I = [], tone = [[1.0, 0.72, 0.4], [0.55, 0.75, 1.0], [1.0, 0.94, 0.84], [1.0, 0.36, 0.28]];
  for (let i = 0; i < n; i++) { const s = r() < 0.5 ? -1 : 1, d = 1.5 + 46 * r() * r(), lat = s < 0 ? inner - d : outer + d, y = -1.0 + r() * (2 + d * 0.3), len = 3 + r() * 9, c = tone[Math.floor(r() * 4)], k = P0.length / 3, h = 0.05 + d * 0.004; for (const [e, u] of [[0, -h], [1, -h], [1, h], [0, h]]) { P0.push(0, y + u, 0); A.push(lat, e * len, i / n * 150, 2.4 / (1 + d * 0.05)); C.push(...c); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const u = { uGo: go, at: { value: new THREE.Vector4() } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    attribute vec4 aA; attribute vec3 aC; uniform float uGo; uniform vec4 at; varying vec3 vC; varying float vE; void main() { float u = mod(aA.z - uGo * aA.w, 150.0) - 45.0; vE = aA.y > 0.0 ? 1.0 : 0.0; vC = aC * smoothstep(-45.0, -20.0, u) * smoothstep(105.0, 60.0, u); u += aA.y;
    vec2 d = at.zw, q = at.xy + d * u + vec2(-d.y, d.x) * aA.x; vec4 mvPosition = viewMatrix * vec4(q.x, position.y, q.y, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec3 vC; varying float vE; void main() {
    #include <clipping_planes_fragment>
    gl_FragColor = vec4(vC * (0.15 + 0.85 * (1.0 - vE)) * 0.9, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'lamps going by'; o.renderOrder = 3; W.add(o); return (head) => { const p = K.at(head); u.at.value.set(p.x, p.z, Math.sin(p.ry), Math.cos(p.ry)); };
}

export function* trains(W, B0, B1, { time = 'morning', see = null, open = null, part = B1, beside = 12.4, seat = 0x5b7796, stripe = 0xe8862a, seat2 = 0xb0575a, stripe2 = 0xe6c21e, dazzle = 1, riders = 20, where = null, outside = {}, hold = null, cut = 0 } = {}) {
  const day = time !== 'evening', BY = beside || 0, far = BY / S2, out = open === null ? B1 + 6 : open + 0.7, C = lay(B0 - 7, out, open !== null, hold), K = track(C), sOf = (b) => { const p = posAt(Math.max(START, b)); return K.near(p.x, p.z); };
  const sw = held({ v: new THREE.Vector3(0, 0, 0) }), sway = { value: sw.v }, heads = []; for (let b = B0 - 3; b <= B1 + 3; b += 0.25) heads.push(sOf(b)); for (let i = 1; i < heads.length; i++) heads[i] = Math.max(heads[i], heads[i - 1]);
  const headAt = (b) => { const t = clamp((b - B0 + 3) * 4, 0, heads.length - 1.001), i = Math.floor(t); return heads[i] + (heads[i + 1] - heads[i]) * (t - i); };
  // the world outside runs back 10 metres a beat; before the door opens the train brakes
  const V = 10, stop = open === null ? 1e9 : open - 0.3, brake = 5, run = (b) => { const t = b - (stop - brake); return V * (b - B0) - (t <= 0 ? 0 : t < brake ? V * t * t / (2 * brake) : V * (t - brake / 2)); }, slip = (b) => b <= part ? 0 : 1.3 * (b - part) ** 2;
  const pane = (c) => { const k = held({ value: 0.10 }), wave = held({ value: -99 }), s = see === null ? { x: 0, z: 0 } : posAt(see); return { k, wave, m: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, clipping: true, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(c) }, k, wave, uGo: go, at: { value: new THREE.Vector2(s.x - BY / 2, s.z + BY / 2) } }, vertexShader: `#include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vP, vQ; void main() { vQ = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
    }`, fragmentShader: `#include <clipping_planes_pars_fragment>
    uniform vec3 col; uniform vec2 at; uniform float k, wave, uGo; varying vec3 vP, vQ; void main() {
    #include <clipping_planes_fragment>
    float u = (vQ.z + uGo) * 0.055 + vQ.y * 0.16, s = smoothstep(0.30, 0.42, abs(fract(u) - 0.5)) + 0.6 * smoothstep(0.42, 0.48, abs(fract(u * 0.61 + 0.3) - 0.5)), d = length(vP.xz - at), f = smoothstep(wave, wave - 9.0, d) * exp(-d * 0.028); gl_FragColor = vec4(col * (k * (0.35 + 0.9 * s) + f * 1.15 * (0.75 + 0.25 * s)), 1.0); }` }) }; };
  const mine = pane(0xcfe2ff), hers = pane(0xffe2c4); { const L = way(W, B0 - 2.5, open === null ? B1 + 6 : out, { kind: 'city', y: 0.03 }); if (!day) for (const o of L) o.traverse((m) => { m.receiveShadow = false; }); } yield;      // (the sun is so low that heads would throw round spots on the way)
  const own = yield* train(W, C, K, { seat, stripe, sway, glass: mine.m, day, exit: open !== null, cut }), other = beside ? yield* train(W, C, K, { from: [-BY, BY], seat: seat2, stripe: stripe2, sway, glass: hers.m, day, exit: false }) : null;
  // ---- whoever rides along: by the doors, or before a bench with one hand near the straps; never where the way needs room
  const ride = (t, dx, dz, seed) => { const r = rng(seed), F = [], { doors } = panes(C.long); for (let i = 0; i < 1600 && F.length < riders; i++) { const c = t.car[Math.floor(r() * t.car.length)], sd = r() < 0.84 ? 1 : -1, byDoor = r() < 0.6, x = sd * (HALF - (byDoor ? 0.75 + r() * 1.3 : 2.15 + r() * 0.35)), z = byDoor ? doors[Math.floor(r() * 3)] + (r() - 0.5) * 2.6 : (r() - 0.5) * (C.long - 2), X = c.x + Math.cos(c.ry) * x + Math.sin(c.ry) * z, Z = c.z - Math.sin(c.ry) * x + Math.cos(c.ry) * z; if (W.gap(X - dx, Z - dz) < 2.05 || where && !where(X - dx, Z - dz) || F.some((f) => Math.hypot(f[0] - X, f[1] - Z) < 1.15)) continue; F.push([X, Z, c.ry + sd * PI / 2 + (r() - 0.5) * (byDoor ? 2.2 : 0.5) + (byDoor && r() < 0.3 ? PI : 0), 0, 0.86 + r() * 0.05]); }
    const o = crowd(W, F, { seed, y: 0.03, wear: 'office', do: ['stand', 'phone', 'stand', 'phone', 'turn'], cuts: 6, fine: 30, tiny: 90 }); t.parts.push(...o.all); };
  if (riders) { ride(own, 0, 0, 21); yield; if (other) { ride(other, -BY, BY, 35); for (const o of other.parts) o.frustumCulled = false; yield; } }
  // ---- outside
  const world = yield* (outside.place || yard)(W, K, { go, still: rush, far, day, end: run(1e8), ...outside }), lamps = day ? null : night(W, K, -11, far + 11); yield;
  // ---- the door at the far end, and the platform that comes up to it
  const arrive = [];
  if (open !== null) {
    const e = { x: C.N[C.n].x, z: C.N[C.n].z, ry: C.turn[C.n - 1] }, f = [Math.sin(e.ry), Math.cos(e.ry)], put = (o, x, z) => { o.rotation.y = e.ry; return W.add(o, e.x + f[1] * x + f[0] * z, e.z - f[0] * x + f[1] * z, { ry: e.ry }); }, zd = -GAP / 2 - 0.14;
    const leaf = (s) => { const k = new Kit(7), o = rect(THREE.Shape, -1.09, 0.02, 1.09, 3.7, 0.04); o.holes.push(rect(THREE.Path, -0.78, 0.9, 0.78, 3.3, 0.2)); k.add(new THREE.ExtrudeGeometry(o, { depth: 0.08, bevelEnabled: false, curveSegments: 3 }), 0xc9d0d8, METAL, 0, 0, -0.04); k.add(box(0.05, 0.7, 0.14, 0.02), 0x5c6470, METAL, -s * 0.9, 1.7, 0); return craft(k.geo(0)); };
    const glassy = new THREE.MeshBasicMaterial({ color: 0xbfd8f0, transparent: true, opacity: 0.32, depthWrite: false }), L = []; for (const s of [-1, 1]) for (const i of [0, 1]) { const g = new THREE.Group(); g.add(leaf(s)); g.add(mesh(new THREE.PlaneGeometry(1.56, 2.4), glassy, 0, 2.1, 0, false)); g.name = 'leaf of the door'; const x0 = s * (1.1 + i * 2.18); put(g, x0, zd - i * 0.12); L.push({ g: held(g), x0, x1: s * (5.45 + i * 0.15), z: zd - i * 0.12 }); }
    const sun = held(glow(0xfff6e4, 9, 0)); sun.name = 'daylight'; W.add(sun, e.x + f[0] * 1.5, e.z + f[1] * 1.5, { y: 2.6 }); const lamp = W.lamp(e.x, e.z, { colour: 0xfff0d0, reach: 16, k: 1.6 });
    W.at(open, () => { lamp.light(0.8); tween(0.42, (t) => { const q = ease.inOut(t); for (const { g, x0, x1, z } of L) { const x = x0 + (x1 - x0) * q; g.position.set(e.x + f[1] * x + f[0] * z, 0, e.z - f[0] * x + f[1] * z); } }); tween(1.6, (t) => { sun.material.opacity = 0.34 * Math.min(1, t * 5) * (1 - t); }); });
    // the platform at the end of the tracks, trains on either side of it. It stands still from the moment ours does. (x to the left of the way we came, z on)
    const from = -GAP / 2 + 0.5, L0 = 16.4, R0 = far + 11.4, mid = (L0 - R0) / 2, half = (L0 + R0) / 2, deep = 78, g = new THREE.Group(), roofX = [L0 - 7.2 - mid, -6.5 - mid];
    { const o = mesh(new THREE.PlaneGeometry(half * 2, deep).rotateX(-PI / 2), platformMat({ half, tone: day ? 0xb7b0a4 : 0x4a5274, roofs: day ? [[roofX[0], 3.7]] : [] }), mid, -0.005, from + deep / 2, false); o.name = 'platform'; g.add(o); const k = new Kit(12); k.add(new THREE.BoxGeometry(half * 2, 1.9, 0.6), 0xa9a498, PAINT, mid, -0.97, from + 0.3); for (const s of [L0, -R0]) k.add(new THREE.BoxGeometry(0.6, 1.9, deep), 0xa9a498, PAINT, s - Math.sign(s) * 0.3, -0.97, from + deep / 2); k.add(new THREE.BoxGeometry(half * 2, 0.04, 0.7), 0xe9e6dc, PAINT, mid, 0.0, from + 0.35); k.add(new THREE.BoxGeometry(half * 2, 0.04, 0.9), 0xd8c48c, PAINT, mid, 0.0, from + 2.3); for (const s of [L0 - 5.6, -far / 2 - 3, -far - 5]) { k.add(box(5.2, 0.8, 0.8, 0.06), 0xd8b024, PAINT, s, -0.6, from - 0.4); for (const e of [-1.5, 1.5]) k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 12).rotateX(PI / 2), 0x3a3d44, METAL, s + e, -0.6, from - 1.1); } const trim = craft(k.geo(0)); trim.castShadow = false; g.add(trim); }
    const stand = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, from + z); o.rotation.y = ry; g.add(o); return o; }, open_ = (x, z, need) => { const X = e.x + f[1] * x + f[0] * (from + z), Z = e.z - f[0] * x + f[1] * (from + z); return W.gap(X, Z) > need ? [X, Z] : null; };
    stand(canopy(7), L0 - 7.2, 38); stand(canopy(4), -6.5, 56); for (const [i, x, z] of [[0, L0 - 9.1, 14], [2, L0 - 5.3, 27], [1, L0 - 9.1, 40], [3, L0 - 5.3, 54], [2, -8.4, 46], [0, -4.6, 58], [4, -8.4, 66]]) stand(board(i), x, z, 0, 6.0);
    stand(nameSign('新宿'), L0 - 12.6, 10.5, -0.5 + PI); stand(kiosk(), L0 - 7.4, 31, PI); stand(seats(4), L0 - 6.2, 19.5, -PI / 2); stand(seats(4), L0 - 6.2, 46, -PI / 2); stand(bin(), L0 - 7.2, 24.6, PI); stand(stationHouse('新宿駅'), mid, deep - 1); 
    const F = [], r = rng(83); for (let i = 0; i < 900 && F.length < 46; i++) { const x = r() < 0.55 ? L0 - 3.2 - r() * 11 : -r() * (R0 + 2) + 2, z = 4 + r() * (deep - 10), q = open_(x, z, 2.6); if (!q || F.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.4) || Math.hypot(x - L0 + 7.4, z - 31) < 4.4) continue; F.push([q[0], q[1], e.ry + (r() < 0.6 ? 0 : PI) + (r() - 0.5) * 0.6, r() < 0.7 ? 0.8 : 0, 0.86 + r() * 0.05]); }
    arrive.push(...crowd(W, F, { seed: 83, wear: 'office', do: ['stand', 'phone', 'stand', 'talk'] }).all);
    g.name = 'platform'; put(g, 0, 0); arrive.push(g, ...way(W, out, B1 + 6, { kind: 'city', y: 0.03 })); for (const o of arrive) o.userData.home = o.position.clone(); arrive.f = f;
  }
  W.each((b, dt, t) => { if (b < B0 - 3 || b > B1 + 3) return; go.value = run(b); rush.value = b < stop - brake ? 1 : Math.max(0, 1 - (b - stop + brake) / brake); sw.v.z = t * 2.1; const h = headAt(b); world(h, go.value, b - B0); if (lamps) lamps(h); if (other) other.back(slip(b)); const d = run(1e8) < 1e8 ? run(1e8) - go.value : 0; for (const o of arrive) o.position.set(o.userData.home.x + arrive.f[0] * d, o.userData.home.y, o.userData.home.z + arrive.f[1] * d); });
  // ---- a tap: the way ahead lights up, and every strap in both trains swings
  const air = motes(W, { colour: day ? 0xffe0b0 : 0xffd0a0, seed: 8, size: 0.09, op: 0.5, n: 60, drift: [-0.4, 0.05, -0.4], up: 3 });
  for (const q of corners(B0 + 0.4, B1)) { const o = ring(W, q.x, q.z, { R: 6, colour: 0xffd8a0, power: 0.6, y: 0.05 }), l = W.lamp(q.x, q.z, { colour: 0xffc890, reach: 6, k: day ? 0.22 : 0.5 }); W.onTap(q.beat, () => { o.go(); l.light(0.4); air.burst(q.x, 0.5, q.z, 10); const s0 = sw.v.x; tween(1.6, t => { sw.v.x = Math.max(s0 * (1 - t), 0.36 * (1 - t) ** 2); sw.v.y = t * 9.5; }); }); }
  // ---- they see each other: the light starts at the panes between them and runs out along both trains
  if (see !== null) { W.at(see - 0.3, () => tween(3.0, (t) => { const k = (1 - t) ** 1.5; for (const g of [mine, hers]) { g.wave.value = t >= 1 || dazzle < 1 ? -99 : 90 * smooth(Math.min(1, t * 2.4)); g.k.value = 0.10 + 0.8 * dazzle * k * smooth(Math.min(1, t * 6)); if (t >= 1) g.k.value = 0.10; } })); const s = posAt(see); W.at(see, () => { air.burst(s.x, 1, s.z, 60); if (beside) air.burst(s.x - BY, 1, s.z + BY, 60); }); }
  return { at: K.at, sOf, slip, ours: own.parts, hers: other ? [...other.parts, ...other.floors] : [], cars: own.car, long: C.long };
}
