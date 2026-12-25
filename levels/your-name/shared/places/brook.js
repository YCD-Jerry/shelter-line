// A brook between its stones: it comes down in short steps, white where it falls, clear and dark in between, and what is seen in it are the
// trees that stand over it, not only the sky. Its bed is the ground's; ask level() for the height of the water.
//
//   const B = brookLine([[x, z], ...], { y0, y1, step })          its middle from where it leaves us to where it comes from; y0, y1: how high the water stands at both ends; step: metres between two falls; last: one more so many metres from its upper end, `fall` metres high
//   B.level(x, z)      the water's height there          B.at(x, z)  { d: metres from its middle, s: metres along }          B.falls  [[x, z, along x, along z, how high], ...]
//   brook(W, B, { wide, trees: [colours of what stands over it], open, deep, name })     the water itself, `wide` metres to both sides (the banks cover what is too much)
//      open   how much sky there is over it, 0..1
import * as THREE from 'three';
import { waterMat } from '../engine/water.js';

const { max, min, hypot, floor, round, sqrt } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, hash = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

export function brookLine(pts, { y0 = 0, y1 = 0, step = 11, last = 0, fall = 0 } = {}) {
  const P = [], S = [0]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = max(1, round(hypot(c - a, d - b) / 2)); for (let k = 0; k < n; k++) P.push([a + (c - a) * k / n, b + (d - b) * k / n]); } P.push(pts[pts.length - 1]); for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const long = S[S.length - 1];
  const cuts = []; for (let s = step * 0.6, i = 0; s < long - step * 0.4; i++) { cuts.push(s); s += step * (0.65 + 0.8 * hash(i)); } if (last) { while (cuts.length && cuts[cuts.length - 1] > long - last - 4) cuts.pop(); cuts.push(long - last); } const share = cuts.map((c, i) => (i + 1 < cuts.length ? cuts[i + 1] : long) - c), top = last && fall ? cuts.length - 1 : -1, all = share.reduce((a, b, i) => i === top ? a : a + b, 0) || 1, high = share.map((q, i) => i === top ? fall : (y1 - y0 - (top < 0 ? 0 : fall)) * q / all), FALL = 0.55;
  const yAt = (s) => { let y = y0; for (let i = 0; i < cuts.length; i++) { if (s < cuts[i] - FALL) break; y += high[i] * smooth((s - cuts[i] + FALL) / (2 * FALL)); } return y; };
  const at = (x, z) => { let best = 1e9, s = 0; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], dx = P[i + 1][0] - a, dz = P[i + 1][1] - b, l = dx * dx + dz * dz, t = clamp(((x - a) * dx + (z - b) * dz) / l), d = hypot(x - a - dx * t, z - b - dz * t); if (d < best) { best = d; s = S[i] + sqrt(l) * t; } } return { d: best, s }; };
  const point = (s) => { let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; const t = clamp((s - S[i]) / (S[i + 1] - S[i])), dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = hypot(dx, dz); return [P[i][0] + dx * t, P[i][1] + dz * t, dx / l, dz / l]; };
  return { long, at, point, yAt, level: (x, z) => yAt(at(x, z).s), cuts, falls: cuts.map((c, i) => [...point(c), high[i]]) };
}

export function brook(W, B, { wide = 6, trees = [0xd0701c, 0xd6a02a, 0xa03a18, 0x4a5a26], open = 0.35, deep = 0x20281c, clear = 0.75, name = 'brook' } = {}) {
  const V = [], I = [], F = [], n0 = round(wide), row = (s) => { const [x, z, dx, dz] = B.point(s), y = B.yAt(s); for (let j = -n0; j <= n0; j++) { const u = j / n0 * wide; V.push(x - dz * u, y, z + dx * u); } }, stops = []; for (let s = 0; s < B.long; s += 2.4) stops.push(s); for (const c of B.cuts) for (const q of [-0.55, -0.28, 0, 0.28, 0.55]) stops.push(c + q); stops.push(B.long); stops.sort((a, b) => a - b);
  stops.forEach(row); const m = 2 * n0 + 1; for (let i = 0; i < stops.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeBoundingSphere(); const N = max(4, B.falls.length); for (let i = 0; i < N; i++) { const f = B.falls[i]; F.push(f ? new THREE.Vector4(f[0], f[1], f[2], f[3]) : new THREE.Vector4(1e6, 1e6, 1, 0)); }
  const T = trees.map(c => new THREE.Color(c)); while (T.length < 4) T.push(T[T.length - 1]);
  const o = new THREE.Mesh(g, waterMat({ deep, clear, ripple: 0.10, scale: 0.15, glint: 0.8, name, uniforms: { bkF: { value: F }, bkT: { value: T }, bkO: { value: open } }, extra: /* glsl */`
    { // what stands over it: crowns, one colour beside the other, drawn out downwards by the ripples; the sky only where they part
      float az = atan(r.z, r.x), up = r.y + 0.10 * (texture2D(skN, vec2(az * 0.7958, 0.2)).a - 0.5); vec4 t1 = texture2D(skN, vec2(az * 0.4775, r.y * 0.35)), t2 = texture2D(skN, vec2(az * 1.9099 + 0.3, r.y * 1.3)); float k1 = clamp((t1.a - 0.35) * 3.2, 0.0, 1.0), k2 = clamp((t2.r - 0.35) * 3.0, 0.0, 1.0);
      vec4 t3 = texture2D(skN, vec2(az * 4.9338, r.y * 3.1)); vec3 tr = mix(mix(bkT[0], bkT[1], smoothstep(0.2, 0.8, k1 + 0.6 * (t3.r - 0.5))), mix(bkT[2], bkT[3], smoothstep(0.25, 0.85, k1 + 0.5 * (t3.a - 0.5))), smoothstep(0.30, 0.80, k2 + 0.5 * (t3.b - 0.5))) * (0.40 + 0.6 * t2.b + 0.5 * t3.a); float sky0 = smoothstep(1.02 - 0.75 * bkO, 1.10 - 0.55 * bkO, up + 0.35 * (t2.a - 0.5));
      vec3 own = mix(wDeep * (0.6 + 0.6 * (skMid + skHor) * 0.5), tr * (0.30 + 0.62 * dot(skHor, vec3(0.333))), clamp(f * 1.5 + 0.14, 0.0, 1.0)); c = mix(own, c, max(sky0, 0.03)); c = mix(c, bkBed(v, wDeep), bkInto(v));
      // where it falls, and below every fall for some metres: white
      vec3 gn = normalize(cross(dFdx(vW), dFdy(vW))); float fall = smoothstep(0.02, 0.16, 1.0 - abs(gn.y)), foam = 0.0; vec2 at = vec2(1e3); for (int i = 0; i < ${N}; i++) { vec2 e2 = vW.xz - bkF[i].xy; float a = -dot(e2, bkF[i].zw); if (abs(a) < 6.0 && dot(e2, e2) < 120.0) { float u = dot(e2, vec2(-bkF[i].w, bkF[i].z)), k = smoothstep(-0.7, 0.2, a) * exp(-max(a, 0.0) / 1.5); if (k > foam) { foam = k; at = vec2(u, a); } } }
      vec2 st = vec2(dot(vW.xz, vec2(1.7, 0.4)), dot(vW.xz, vec2(-0.4, 1.7))); float n1 = texture2D(skN, st * 0.16 + vec2(0.0, skT * 0.10)).r * 0.55 + texture2D(skN, st * 0.47 + vec2(skT * 0.13, skT * 0.31)).b * 0.45; 
      // (threads of water beside one another, thick here and thin there, the dark stone between them; below the fall they run out into streaks)
      float thr = texture2D(skN, vec2(at.x * 0.19 + 0.3, skT * 0.22 - at.y * 0.05)).r * 0.55 + texture2D(skN, vec2(at.x * 0.53, skT * 0.41 - at.y * 0.11 + 0.5)).b * 0.45, big = texture2D(skN, vec2(at.x * 0.041 + bkF[0].x * 0.01, 0.37)).r;
      float fine = texture2D(skN, vec2(at.x * 1.55 + 0.7, skT * 0.62 - at.y * 0.16)).b, w0 = clamp(fall * smoothstep(0.30, 0.62, thr * 0.62 + fine * 0.42 + 0.7 * (big - 0.42)) * 1.15 + smoothstep(0.66 - 0.36 * foam, 0.90 - 0.34 * foam, n1 * 0.45 + thr * 0.2 + fine * 0.35) * foam, 0.0, 1.0); c = mix(c, (vec3(0.22, 0.30, 0.36) + 0.55 * thr + 0.75 * fine) * (0.35 + 0.65 * skHor), w0 * 0.90); }` }));
  o.material.fragmentShader = o.material.fragmentShader.replace('void main() {', `uniform vec4 bkF[${N}]; uniform vec3 bkT[4]; uniform float bkO;
      // straight down one looks into it: stones, and leaves that have sunk, each a little lighter than the dark between them
      vec3 bkBed(vec3 v, vec3 own) { vec2 p = vW.xz + v.xz / max(-v.y, 0.3) * 0.7; float a = texture2D(skN, p * 0.031).a, b = texture2D(skN, p * 0.093 + 0.3).b, d = texture2D(skN, p * 0.29 + 0.1).r, e = texture2D(skN, p * 0.61 + 0.6).b, deepr = smoothstep(0.30, 0.70, a * 0.5 + b * 0.5);
        return mix(own * 0.75, own * 0.7 + vec3(0.030, 0.034, 0.018), deepr) + vec3(0.075, 0.040, 0.012) * smoothstep(0.50, 0.68, d * 0.55 + e * 0.45) * (0.25 + 0.75 * deepr); }
      float bkInto(vec3 v) { return 0.82 * smoothstep(0.26, 0.70, -v.y); }
      void main() {`); o.name = name; W.add(o); return o;
}
