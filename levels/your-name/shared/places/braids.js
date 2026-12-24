// Braided cords one can stand on: flat ones for the way, round ones to hang. Made after the common kinds of Japanese braiding, by
// their rule and not by a picture: every strand is reckoned where it lies on top and where it dives, so it stays sharp however near
// the camera comes, and shows its silk, its shade and its loose fibres.
//
//   cord({ L: 60, w: 5, pattern: 'arrow', colours: [0xb8322a, 0xb8322a, 0xe8d8b8] })        one cord along z, from z = 0 to L, the middle of its upper face at y = 0
//   cords({ n: 5, L: 60, w: 5, gap: 0.12, kinds: [{ pattern, colours, ... }, ...] })          a row of them side by side, along x, each of the next kind; flat enough that the line runs on y = 0
//        L how long      w how wide      across: how many columns of strands lie side by side      flat: how thick it is, as a part of its width (1: a round cord)
//        pattern   'arrow'    columns of slanting strands that meet in points (arrow feathers)
//                  'twill'    two sets of strands crossing, two over two under (lozenges, if the two sets differ in colour)
//        colours   the strands one after the other, over and over; colours2: the other set of a twill
//        path      [[x, y, z], ...] instead of L: the cord lies along these points
//        fuzz      0..1 loose fibres      shine   0 cotton .. 1 silk      tassel  true: its ends are bound and hang open
import * as THREE from 'three';
import { rngOf, Strips, strips } from 'models/core.js';

const { PI, min, max, abs, sin, cos, pow, floor, round, sqrt, hypot, sign } = Math, TAU = PI * 2;
const POOL = new Map(), once = (k, f) => { let v = POOL.get(k); if (!v) POOL.set(k, v = f()); return v; };

function braidMat({ pattern, w, across, pitch, colours, colours2, shine }) {
  return once(JSON.stringify(['m', pattern, w, across, pitch, colours, colours2, shine]), () => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.8 - 0.28 * shine, metalness: 0 }), list = (c) => { const L = Array.from({ length: 12 }, (_, i) => new THREE.Color(c[i % c.length])); return L; }, mean = (c) => { const o = new THREE.Color(0, 0, 0); for (const q of c) o.add(new THREE.Color(q)); return o.multiplyScalar(1 / c.length); };
    const U = { bA: { value: list(colours) }, bB: { value: list(colours2 || colours) }, bN: { value: new THREE.Vector2(colours.length, (colours2 || colours).length) }, bK: { value: new THREE.Vector4(w, w / across, pitch, shine) }, bM: { value: mean([...colours, ...(colours2 || colours)]) } };
    m.customProgramCacheKey = () => 'braid ' + pattern; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aC; varying vec3 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = aC;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vC; uniform vec3 bA[12]; uniform vec3 bB[12]; uniform vec2 bN; uniform vec4 bK; uniform vec3 bM; vec2 bG; float bFar;
        float bH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float bV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + vec2(1, 1)), f.x), f.y); }
        vec3 bPick(int set, float id) { int k = int(mod(id + 0.5, set == 0 ? bN.x : bN.y)); return set == 0 ? bA[k] : bB[k]; }
        // what lies on top at a place: its height (in strand radii), its slope, where in the strand one is (along, across), which way across it is, which strand
        struct Top { float h; vec2 g; vec2 q; vec2 n; float id; float set; };
        ${pattern === 'twill' ? `
        void bTry(inout Top t, vec2 d, vec2 n, float ac, float al, float bob, float dbob, float id, float set) { float k = 1.0 - ac * ac; if (k <= 0.0) return; float z = sqrt(k), h = z + bob; if (h > t.h) { t.h = h; t.g = -n * ac / max(z, 0.30) + d * dbob; t.q = vec2(al, ac); t.n = n; t.id = id; t.set = set; } }
        Top bTop(vec2 p) { Top t = Top(-9.0, vec2(0.0), vec2(0.0), vec2(0.0), 0.0, 0.0); float s = bK.z, c = 0.70710678; vec2 e = vec2((p.y + p.x) * c, (p.y - p.x) * c) / s; float i = floor(e.y), j = floor(e.x), a = e.x - i - 1.0, b = j - e.y;
          vec2 dp = vec2(c, c), dm = vec2(-c, c); float A = 0.62;
          for (float o = -1.0; o < 1.5; o += 1.0) { float ii = i + o; float ph = 1.5707963 * (e.x - ii - 1.0); bTry(t, dp, dm, (e.y - ii - 0.5) * 1.92, e.x * 2.0, A * cos(ph), -A * sin(ph) * 0.785, ii, 0.0); float jj = j + o; ph = 1.5707963 * (jj - e.y); bTry(t, dm, dp, (e.x - jj - 0.5) * 1.92, e.y * 2.0, -A * cos(ph), -A * sin(ph) * 0.785, jj, 1.0); }
          return t; }` : `
        Top bTop(vec2 p) { Top t = Top(-9.0, vec2(0.0), vec2(0.0), vec2(0.0), 0.0, 0.0); float cw = bK.y, s = bK.z, x = p.x / cw, col = floor(x), f = x - col, near = f < 0.5 ? -1.0 : 1.0;
          for (float o = 0.0; o < 1.5; o += 1.0) { float c = col + o * near, sg = mod(c, 2.0) < 0.5 ? 1.0 : -1.0; vec2 d = normalize(vec2(1.0, sg * 0.92)), n = vec2(-d.y, d.x) * sg; float r = 0.5 * s * d.x * 1.10, half_ = 0.5 * cw / d.x * 1.06 - r * 0.45, sh = mod(c, 2.0) * 0.5;
            float cx = (c + 0.5) * cw, yy = p.y - (p.x - cx) * d.y / d.x, k0 = floor(yy / s - sh + 0.5);
            for (float q = -1.0; q < 1.5; q += 1.0) { float k = k0 + q; vec2 rel = p - vec2(cx, (k + sh) * s); float al = dot(rel, d), ac = dot(rel, n), ex = max(abs(al) - half_, 0.0) * sign(al); vec2 v = vec2(ex, ac) / r; float z2 = 1.0 - dot(v, v); if (z2 <= 0.0) continue;
              float z = sqrt(z2), lean = al / half_, h = z - 0.42 * lean * sg - 0.30 * lean * lean; if (h > t.h) { t.h = h; t.g = (-(v.x * d + v.y * n) / max(z, 0.30)) - d * (0.42 * sg + 0.60 * lean) * r / half_; t.q = vec2(al / r, ac / r); t.n = n; t.id = k; t.set = 0.0; } } }
          return t; }`}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 bP = vC.xy, bW = fwidth(bP); float bR = 0.5 * bK.z, bPx = max(bW.x, bW.y) / bK.z; bFar = smoothstep(0.16, 0.62, bPx); Top bT = bTop(bP); float bDeep = clamp((bT.h + 0.25) / 1.15, 0.0, 1.0);
        { vec3 c = bPick(int(bT.set), bT.id); vec2 q = bT.q; float seed = bH(vec2(bT.id, bT.set * 7.0 + floor(bP.x / bK.y))); float tw = asin(clamp(q.y, -0.98, 0.98)) * 3.6 + q.x * 0.16 + 0.25 * sin(q.x * 1.3 + seed * 9.0), fd = 1.0 - smoothstep(0.012, 0.055, bPx), ff = 1.0 - smoothstep(0.004, 0.022, bPx);
          // the threads a strand is made of, a slow twist in them, and the single fibres
          float yf = fract(tw) - 0.5, yarn = sqrt(max(0.0, 1.0 - 3.7 * yf * yf)), yid = floor(tw), fib = bV(vec2(q.y * 46.0 + q.x * 6.0 + seed * 40.0, q.x * 1.7 + seed * 9.0)), fine = bV(vec2(q.y * 150.0 + q.x * 21.0, q.x * 3.0 + seed * 5.0));
          c *= 0.93 + 0.14 * seed; c *= mix(1.0, (0.55 + 0.50 * yarn) * (0.94 + 0.12 * bH(vec2(yid, seed))), fd); c *= mix(1.0, 0.80 + 0.40 * fib, fd); c *= mix(1.0, 0.82 + 0.36 * fine, ff * 0.8);
          c *= mix(mix(0.16, 1.0, smoothstep(0.0, 0.85, bDeep)), 0.80, bFar); diffuseColor.rgb = mix(c, bM * 0.80, smoothstep(0.8, 2.2, bPx));
          bG = bT.g * (1.0 - bFar) + bT.n * (fd * yf * 1.9 / max(yarn, 0.35) * 0.55 + ff * 0.5 * (fib - 0.5)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.9, 1.0 - bDeep);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), c1 = cross(q1, normal), c0 = cross(normal, q0); vec2 s0 = dFdx(vC.xy), s1 = dFdy(vC.xy); vec3 T = c1 * s0.x + c0 * s1.x, B = c1 * s0.y + c0 * s1.y; float dt = max(dot(T, T), dot(B, B));
          if (dt > 1e-20) { float iv = inversesqrt(dt); normal = normalize(normal - 0.62 * (T * iv * clamp(bG.x, -1.7, 1.7) + B * iv * clamp(bG.y, -1.7, 1.7))); }
          // the down of loose fibres: seen edge on it catches the light
          float ed = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.05 * bM + 0.015, pow(ed, 2.5) * 0.75); }`); };
    return m; });
}

// the way round a flat cord with round edges, from under one edge over the top to under the other: [x, y, nx, ny, how far round]. y = 0 is the top
function section(w, t, n = 4) {
  const r = t / 2, X = w / 2 - r, P = [], crown = min(0.010 * w, 0.05) * (t < w * 0.9 ? 1 : 0), top = 4; for (let i = 0; i <= n; i++) { const lo = t > w * 0.6 ? 0.5 : 0.42, a = -PI * lo + i / n * PI * (lo + 0.5);      // (a round one is closed underneath)
     P.push([-X - cos(a) * r, sin(a) * r, -cos(a), sin(a)]); }
  if (X > 1e-3) for (let i = 1; i < top; i++) { const x = -X + 2 * X * i / top; P.push([x, r + crown * (1 - pow(x / X, 2)) , 2 * crown * x / (X * X), 1]); }
  for (let i = n; i >= 0; i--) { const [x, y, a, b] = P[i]; P.push([-x, y, -a, b]); }
  let s = 0; const o = P.map((p, i) => { if (i) s += hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); const l = hypot(p[2], p[3]); return [p[0], p[1] - r - crown, p[2] / l, p[3] / l, s]; }), m = s / 2; for (const p of o) p[4] -= m; return { P: o, round: s };
}

const mix2 = (P, i) => { const a = P[floor(i)], b = P[min(P.length - 1, floor(i) + 1)], f = i - floor(i); return a.map((v, j) => v + (b[j] - v) * f); };
export function cord({ L = 40, w = 4, across = 4, flat = 0.16, pattern = 'arrow', colours = [0xb8322a], colours2 = null, path = null, fuzz = 0.6, shine = 0.6, tassel = false, seed = 1, piece = 36 } = {}) {
  const G = new THREE.Group(), r = rngOf(seed * 577 + 13), t = w * flat, S = section(w, t, flat > 0.6 ? 8 : 4), N = pattern === 'twill' ? max(2, 2 * round(across)) : max(2, 2 * round(across / 2)), pitch = pattern === 'twill' ? S.round / (N * Math.SQRT2) / (flat > 0.6 ? 1 : 1.15) : w / N * 0.62;
  const curve = path ? new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))) : null, len = curve ? curve.getLength() : L, m = braidMat({ pattern, w, across: N, pitch, colours, colours2, shine });
  const up = new THREE.Vector3(0, 1, 0), at = (v) => { if (!curve) return { p: new THREE.Vector3(0, 0, v), x: new THREE.Vector3(-1, 0, 0), y: up }; const u = min(1, max(0, v / len)), p = curve.getPointAt(u), d = curve.getTangentAt(u), x = new THREE.Vector3().crossVectors(d, up).normalize(); return { p, x, y: new THREE.Vector3().crossVectors(x, d).normalize() }; };
  // the edge strands stand out one by one: a wave along both sides, one swell to a strand
  const step = pitch / 3, pieces = max(1, round(len / piece)), wave = (v, side) => 0.16 * pitch * (abs(sin(PI * (v / pitch + (side > 0 ? 0.5 : 0)))) - 0.6);
  for (let c = 0; c < pieces; c++) { const v0 = len * c / pieces, v1 = len * (c + 1) / pieces, rows = max(2, min(1600, round((v1 - v0) / step))), P = [], Q = [], C = [], I = [], k = S.P.length, mid = at((v0 + v1) / 2).p;
    for (let i = 0; i <= rows; i++) { const v = v0 + (v1 - v0) * i / rows, F = at(v); for (const [x, y, nx, ny, s] of S.P) { const e = pow(min(1, abs(x) / (w / 2)), 6) * wave(v, sign(x)), X = x + sign(x) * e, p = F.p.clone().addScaledVector(F.x, X).addScaledVector(F.y, y), n = new THREE.Vector3().addScaledVector(F.x, nx).addScaledVector(F.y, ny); P.push(p.x - mid.x, p.y - mid.y, p.z - mid.z); Q.push(n.x, n.y, n.z); C.push(s + w / 2, v, 0); } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < k - 1; j++) { const a = i * k + j, b = a + k; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m); o.position.copy(mid); o.name = 'braided cord'; o.castShadow = !!path || flat > 0.6; o.receiveShadow = true; G.add(o); }
  // fibres that have worked loose: along the edges most, a few on top. In short lengths of their own: further off than a few strands nobody sees them
  if (fuzz) { const parts = max(1, round(len / (pitch * 22))); for (let c = 0; c < parts; c++) { const v0 = len * c / parts, v1 = len * (c + 1) / parts, k = S.P.length, mid = at((v0 + v1) / 2).p, Z = new Strips(), n = round(fuzz * (v1 - v0) / pitch * 46), light = colours.map(q => new THREE.Color(q).lerp(new THREE.Color(0xfff4e4), 0.30).getHex());
      for (let i = 0; i < n; i++) { const v = v0 + r() * (v1 - v0), F = at(v), edge = r() < 0.66, long = r() < 0.09, s = edge ? mix2(S.P, r() < 0.5 ? 1.5 + r() * 4 : k - 2.5 - r() * 4) : mix2(S.P, 4 + r() * (k - 9)), base = F.p.clone().addScaledVector(F.x, s[0]).addScaledVector(F.y, s[1] - 0.004 * w), out = new THREE.Vector3().addScaledVector(F.x, s[2]).addScaledVector(F.y, s[3]), l = pitch * (long ? 0.4 + 0.7 * r() * r() : 0.09 + 0.17 * r()) * (edge ? 1 : 0.7), side = new THREE.Vector3().crossVectors(F.x, F.y).multiplyScalar(r() < 0.5 ? -1 : 1), a = (r() - 0.5) * 1.6, b = 0.5 + r(), pts = [];
        const K = long ? 5 : 2; for (let q = 0; q <= K; q++) { const u = q / K, y = base.clone().addScaledVector(out, l * u * (1 - 0.45 * u)).addScaledVector(side, l * b * u * u).addScaledVector(F.y, l * a * 0.3 * sin(u * 3)); pts.push([y.x - mid.x, y.y - mid.y, y.z - mid.z]); }
        const f = new THREE.Vector3().crossVectors(out, side); Z.strip(pts, (u) => pitch * 0.007 * (1 - 0.7 * u), [f.x + 0.3 * r(), f.y + 0.3, f.z], light[floor(r() * light.length)], light[floor(r() * light.length)], 0.5); }
      if (Z.P.length) { const h = new THREE.Mesh(Z.geo(), strips([0, 0], 0.7)); h.position.copy(mid); h.name = 'loose fibres'; h.castShadow = false; h.receiveShadow = true; h.userData.reach = pitch * 26 + (v1 - v0) / 2; G.add(h); } } }
  if (tassel) for (const e of [0, 1]) { const v = e * len, F = at(v), d = new THREE.Vector3().crossVectors(F.y, F.x).multiplyScalar(e ? -1 : 1).negate(), Z = new Strips(), K = w * 0.95, cs = [...colours, ...(colours2 || [])]; if (curve) d.copy(curve.getTangentAt(e)).multiplyScalar(e ? 1 : -1); else d.set(0, 0, e ? 1 : -1);
    for (let i = 0; i < 340; i++) { const x = (r() - 0.5) * w * 0.94, y = -t * (0.15 + 0.75 * r()), l = K * (0.7 + 0.35 * r()), sx = (r() - 0.5) * 0.28 * w + x * 0.12, dy = -t * 0.1 * r(), pts = []; for (let q = 0; q <= 5; q++) { const u = q / 5, p = F.p.clone().addScaledVector(F.x, x + sx * u * u).addScaledVector(F.y, y + dy * u + 0.10 * t * sin(u * 5 + i)).addScaledVector(d, l * u - 0.02 * w); pts.push([p.x, p.y, p.z]); } Z.strip(pts, () => w * 0.0055, F.x, cs[floor(r() * cs.length)], cs[floor(r() * cs.length)], 0.7); }
    const h = new THREE.Mesh(Z.geo(), strips([0, 0], 0.6)); h.name = 'tassel'; h.castShadow = h.receiveShadow = true; G.add(h);
    // the thread it is bound with
    const wrap = cord({ w: w * 0.13, flat: 0.5, across: 2, L: 1, path: S.P.filter((_, i) => i % 1 === 0).map(([x, y, nx, ny]) => F.p.clone().addScaledVector(F.x, x + nx * 0.012 * w).addScaledVector(F.y, y + 0.03 * w).addScaledVector(d, -0.06 * w).toArray()), colours: [cs[0]], fuzz: 0, pattern: 'twill', shine }); G.add(wrap); }
  G.name = 'cord'; return G;
}

export const KINDS = [      // (common pairings: crimson and ivory, indigo and white, tea, moss, plum)
  { pattern: 'arrow', across: 6, colours: [0xb4302a, 0xb4302a, 0xb4302a, 0xecdcc0] }, { pattern: 'twill', across: 4, colours: [0x2c4a78], colours2: [0xe6e0d0] }, { pattern: 'arrow', across: 4, colours: [0xd89a3c, 0xd89a3c, 0x9c402c] },
  { pattern: 'twill', across: 5, colours: [0x54703c, 0x54703c, 0xe4d8b0], colours2: [0x54703c] }, { pattern: 'arrow', across: 8, colours: [0x6a3a66, 0x6a3a66, 0xd8b0c0, 0xefe6dc] }];
export function cords({ n = 5, L = 60, w = 5, gap = 0.06, kinds = KINDS, seed = 1, ...rest } = {}) {
  const G = new THREE.Group(); for (let i = 0; i < n; i++) { const o = cord({ L, w, seed: seed * 31 + i, ...rest, ...kinds[i % kinds.length] }); o.position.x = (i - (n - 1) / 2) * w * (1 + gap); G.add(o); }
  G.name = 'row of cords'; G.userData.wide = n * w * (1 + gap); return G;
}
