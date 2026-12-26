// Cars without end over a crossing, as in a film that runs too fast: they come in packs while their lights are green, and the line goes on between them.
// The whole of it is laid out while the place is built and is a function of the beat from then on: it can be wound back, and nothing is left to chance.
//
//   const cars = yield* rushhour({ lanes, way, eyes, B0, B1, kinds, seed })
//     lanes   [{ P: [[u, s], ...], pace, near, open(b), stop, most, bus }, ...]     P: where it runs, from where it comes to where it goes; pace: metres to a beat (the line has 7.2);
//             open(b): may one of them pass the spot `near` at that beat; stop: [u, s] where they halt instead, one behind the other, at most so many; bus: what share of them are buses
//     kinds   ['taxi', 'car', 'van', ...]     each car has i, its place in this list (-1: a bus)
//     way     [[beat, u, s], ...] the line's way in small steps
//     eyes    (beat) => [[u, s, y], ...] where the camera is, lying and upright
//   A car is only let in if over its whole drive it keeps clear of the line that is drawn, of the few metres right before its head, of all cars let in before, and never comes between the camera
//   and the head or the next corners. So whatever the lanes say, nothing is run through.
//   cars.each(b, f)      f(car, [u, s, hu, hs], k, d) for everyone on the road at that beat, k from 0; d: how far it has come
import * as THREE from 'three';
import { rng } from './land.js';
import { track } from './crossroads.js';

const { hypot, abs, min, max, exp, floor } = Math, STEP = 0.1, SIZE = { car: [4.5, 1.75, 2.9], van: [4.5, 1.75, 3.9], taxi: [4.5, 1.75, 3.2], bus: [10.6, 2.35, 5.8] };
// how far a point lies from a car that stands at q: 0 inside it
const from = (q, [l, w], u, s) => { const x = u - q[0], y = s - q[1], a = max(0, abs(x * q[2] + y * q[3]) - l), b = max(0, abs(y * q[2] - x * q[3]) - w); return hypot(a, b); };
// two cars, each a little larger than it is: do they touch? (they do if no side of either lies between them)
const touch = (p, [pl, pw], q, [ql, qw], room) => { const x = q[0] - p[0], y = q[1] - p[1]; if (x * x + y * y > (pl + ql + 3) ** 2) return false; const c = abs(p[2] * q[2] + p[3] * q[3]), n = abs(p[2] * q[3] - p[3] * q[2]);
  for (const [h, l, w, m, k] of [[p, pl, pw, ql, qw], [q, ql, qw, pl, pw]]) if (abs(x * h[2] + y * h[3]) > l + m * c + k * n + room * 2.5 || abs(y * h[2] - x * h[3]) > w + m * n + k * c + room) return false; return true; };

export function* rushhour({ lanes, way, eyes, B0, B1, kinds, seed = 5 }) {
  const r = rng(seed), n = Math.ceil((B1 - B0) / STEP), all = [], cam = Array.from({ length: n + 1 }, (_, i) => eyes(B0 + i * STEP)), spot = (b) => way[max(0, min(way.length - 1, Math.round((b - way[0][0]) / (way[1][0] - way[0][0]))))];
  const drawn = Array.from({ length: n + 1 }, (_, i) => way.filter((q) => q[0] <= B0 + i * STEP + 0.6)), ahead = Array.from({ length: n + 1 }, (_, i) => [0, 0.5, 1, 1.6, 2.2, 2.7].map((d) => spot(B0 + i * STEP + d)));
  const fits = (c) => { c.Q = new Array(n + 1).fill(null); let seen = 0; for (let i = 0; i <= n; i++) { const d = c.d(B0 + i * STEP); if (d < 1 || d > c.T.L - 1) continue; const q = c.T.at(d), z = c.size; seen++;
      for (const p of drawn[i]) if (abs(p[1] - q[0]) < 14 && abs(p[2] - q[1]) < 14 && from(q, z, p[1], p[2]) < 1.25) return false;
      for (const e of cam[i]) { if (from(q, z, e[0], e[1]) < 3 && e[2] < z[2] + 3) return false; const f = (z[2] - 0.5) / max(0.6, e[2] - 0.5); for (const p of ahead[i]) for (const t of [0.33, 0.66, 1]) if (from(q, z, p[1] + (e[0] - p[1]) * f * t, p[2] + (e[1] - p[2]) * f * t) < 0.25) return false; }
      for (const o of all) if (o.Q[i] && touch(q, z, o.Q[i], o.size, 0.5)) return false; c.Q[i] = q; }
    return seen > 3; };
  for (const L of lanes) { const T = track(L.P); let near = 0, best = 1e9; for (let d = 0; d < T.L; d += 1) { const [u, s] = T.at(d), q = hypot(u - L.near[0], s - L.near[1]); if (q < best) { best = q; near = d; } }
    const rest = L.stop && (() => { let k = 0, m = 1e9; for (let d = 0; d < T.L; d += 0.5) { const [u, s] = T.at(d), q = hypot(u - L.stop[0], s - L.stop[1]); if (q < m) { m = q; k = d; } } return k; })();
    let row = 0; for (let b = B0; b < B1 + 3; ) { const kind = L.bus && r() < L.bus ? 'bus' : null, i = kind ? -1 : floor(r() * kinds.length), size = SIZE[kind || kinds[i]], t = b; let c = null;
      if (L.stop) { const halt = rest - size[0] - row * 11.4, e = 16; c = { T, i, size, d: (x) => { const d = halt + (x - t) * L.pace; return d < halt - e ? d : halt - e * exp(-(d - halt + e) / e); } }; } else if (L.open(b)) c = { T, i, size, d: (x) => near + (x - t) * L.pace };
      if (c && fits(c)) { all.push(c); row++; b += (size[0] * 2 + 2.6 + r() * 5) / L.pace; } else b += 0.13; if (L.stop && row >= L.most) break; }
    yield; }
  for (const c of all) delete c.Q;
  return { all, each(b, f) { let k = 0; for (const c of all) { const d = c.d(b); if (d > 1 && d < c.T.L - 1) f(c, c.T.at(d), k++, d); } } };
}

// The light that a lamp leaves behind it on a long exposure: next(k)(a, b, width, colour, power at a, power at b), a and b: [x, y, z]; done() after the last one of a picture
export class Trails {
  constructor(W, n) { const q = new THREE.InstancedBufferGeometry(), of = (s) => new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); q.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.A = of(4); this.B = of(4); this.C = of(4); q.setAttribute('iA', this.A); q.setAttribute('iB', this.B); q.setAttribute('iC', this.C); q.instanceCount = n; this.n = 0; this.most = n;
    const m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec4 iA, iB, iC; varying vec4 vC; void main() { vec3 a = (modelViewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (modelViewMatrix * vec4(iB.xyz, 1.0)).xyz, p = mix(a, b, position.x), e = cross(b - a, p); vC = vec4(iC.rgb * mix(iA.w, iB.w, position.x), position.y); vec4 mvPosition = vec4(p + e / max(length(e), 1e-4) * position.y * iC.w, 1.0);
      #include <clipping_planes_vertex>
      gl_Position = projectionMatrix * mvPosition; }`, fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      varying vec4 vC; void main() {
      #include <clipping_planes_fragment>
      float y = abs(vC.w); gl_FragColor = vec4(vC.rgb * (exp(-y * y * 26.0) + 0.16 * (1.0 - y) * (1.0 - y)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.mesh = new THREE.Mesh(q, m); this.mesh.name = 'light on a long exposure'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.c = new THREE.Color(); W.add(this.mesh); }
  add(a, b, w, colour, p, q) { if (this.n >= this.most) return; const i = this.n++; this.c.set(colour); this.A.setXYZW(i, ...a, p); this.B.setXYZW(i, ...b, q); this.C.setXYZW(i, this.c.r, this.c.g, this.c.b, w); }
  done() { for (let i = this.n; i < (this.last ?? this.most); i++) this.C.setXYZW(i, 0, 0, 0, 0); this.last = this.n; this.n = 0; this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; }
}
