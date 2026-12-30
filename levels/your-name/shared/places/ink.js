// Drawn figures: bodies, clothes and hair as smooth sheets, coloured the way the film colours its people. Every surface has two
// tones and nothing between: its own colour, and a lighter one in a hard-edged band along the side the light comes from. Thin
// dark lines run round the outside and along the folds. (duo.js makes the two of them out of it.)
//
//   const b = new Ink(); b.surf(f, nu, nv, { col: [shade, light] }); b.line(f, [[u, v], ...], width); const o = b.figure();
import * as THREE from 'three';
import { once } from 'models/core.js';
import { SKY } from '../engine/skies.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const pw = (t, e) => e === 1 ? t : Math.sign(t) * Math.pow(Math.abs(t), e), cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// a smooth sheet through rings. ring: { c: middle, x: half its width as a vector, z: half its depth as a vector, e: 2 round .. 4 nearly square, k: turn -> factor }
// u goes round (0 the +x side, 0.25 the front, 0.5 the -x side, 0.75 the back), v from the first ring to the last
export function loft(rings) {
  const n = rings.length - 1, G = new Float64Array(rings.length * 9), rows = [0, 1, 2].map(() => ({ v: NaN, q: new Float64Array(9), i: 0, f: 0 })); let at = 0; rings.forEach((r, i) => G.set([r.c.x, r.c.y, r.c.z, r.x.x, r.x.y, r.x.z, r.z.x, r.z.y, r.z.z], i * 9));
  // (whoever draws a sheet goes round it: the same three v over and over, so what a v needs is worked out once)
  const row = (v) => { const o = rows[at = (at + 1) % 3], t = Math.max(0, Math.min(1, v)) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = Math.max(0, i - 1) * 9, b = i * 9, c = b + 9, d = Math.min(n, i + 2) * 9, q = o.q; for (let k = 0; k < 9; k++) q[k] = cr(G[a + k], G[b + k], G[c + k], G[d + k], f); o.v = v; o.i = i; o.f = f; return o; };
  return (u, v) => { const o = rows[0].v === v ? rows[0] : rows[1].v === v ? rows[1] : rows[2].v === v ? rows[2] : row(v), { q, i, f } = o;
    const A = rings[i], B = rings[i + 1], e = 2 / ((A.e || 2) * (1 - f) + (B.e || 2) * f), th = u * TAU, r = (A.k ? A.k(u) : 1) * (1 - f) + (B.k ? B.k(u) : 1) * f, x = pw(Math.cos(th), e) * r, z = pw(Math.sin(th), e) * r; return V(q[0] + q[3] * x + q[6] * z, q[1] + q[4] * x + q[7] * z, q[2] + q[5] * x + q[8] * z); };
}
// a limb: a tube along points that bends softly, radii [[t, across, deep], ...] along it. front: which way its deep side looks;
// carry: that is so at its start only, from there it turns with the limb (a sleeve: its back at the shoulder is its under side at the wrist)
export function limb(pts, radii, front = V(0, 0, 1), n = 12, carry = false) {
  const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), R = [], rad = (t) => { let i = 0; while (i < radii.length - 2 && radii[i + 1][0] < t) i++; const a = radii[i], b = radii[i + 1], f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), s = f * f * (3 - 2 * f); return [a[1] + (b[1] - a[1]) * s, (a[2] ?? a[1]) + ((b[2] ?? b[1]) - (a[2] ?? a[1])) * s]; };
  let q = front.clone(); for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), x = V().crossVectors(d, q).normalize().negate(), z = V().crossVectors(x, d).normalize().negate(), [a, b] = rad(t); if (z.dot(q) < 0) z.negate(); if (carry) q = z.clone(); R.push({ c: p, x: x.multiplyScalar(a), z: z.multiplyScalar(b) }); }
  return loft(R);
}
const pair = (c) => (Array.isArray(c) ? c : [c, c]).map(q => { const k = new THREE.Color(q); return [k.r, k.g, k.b]; });

export class Ink {
  constructor() { this.P = []; this.N = []; this.O = []; this.E = []; this.C = []; this.L = []; this.W = []; this.I = []; this.J = []; this.X = null; this.belongs = null; this.onto = 'trunk'; this.chains = {}; }       // (J: the lines: they have no outline of their own)
  // what f draws belongs to this part of the body: rig.js moves it with that bone. Kept only if belongs is an array. chain: points [root .. tip] of something that hangs and swings: { on: the part it hangs from, pts } or { on, ring: [pts, ...] }
  as(part, f, chain = null) { if (!this.belongs) { f(); return this; } const was = this.onto; this.onto = part; if (chain && !this.chains[part]) this.chains[part] = chain; f(); this.onto = was; return this; }
  // tex(u, v, point) -> [across, up, which]: a place in a picture laid over it (heads.js), kept only if X is an array
  // edge: the colour of the line round it. mid: light it as if it were a ball round this point (locks of hair: one band over all of them)
  // f(u, v) -> point. wrap: it closes round u. col: [colour, colour in the light], or a function (u, v) of that. sway(u, v) -> metres it moves in the wind
  surf(f, nu, nv, { col, wrap = true, sway = null, phase = 0, u0 = 0, u1 = 1, v0 = 0, v1 = 1, out = null, line = true, edge = null, mid = null, soft = 0.7, tex = null } = {}) {
    const base = this.P.length / 3, A = [], E = 1e-3, one = typeof col === 'function' ? null : pair(col), rim = (c) => c.map((c, i) => c * 0.16 + [0.010, 0.009, 0.014][i]), line1 = edge ? pair(edge)[0] : one ? rim(one[0]) : null, t = V(); let turn = 0; const D = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv, p = f(u, v), du = f(u + E, v).sub(f(u - E, v)), v2 = Math.max(0.004, Math.min(0.996, v)), dv = f(u, v2 + E).sub(f(u, v2 - E)); if (du.lengthSq() < 1e-14) du.copy(f(u + E, v2).sub(f(u - E, v2))); const n = du.cross(dv).normalize();
      A.push(p); D.push(n); }
    // which side is out: away from the middle of its own ring, unless told
    for (let j = 0; j <= nv; j++) { const m = V(); for (let i = 0; i <= nu; i++) m.add(A[j * (nu + 1) + i]); m.multiplyScalar(1 / (nu + 1)); for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i; turn += out ? D[k].dot(out) : D[k].dot(t.copy(A[k]).sub(m)) * 20; } } const s = turn < 0 ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv, p = A[k], n = D[k].multiplyScalar(s), q = one || pair(col(u, v)), e = line1 || rim(q[0]), so = typeof soft === 'function' ? soft(p) : soft, l = mid ? V().copy(p).sub(mid).normalize().multiplyScalar(so).addScaledVector(n, 1 - so).normalize() : n; this.P.push(p.x, p.y, p.z); this.N.push(l.x, l.y, l.z); this.O.push(n.x, n.y, n.z); this.E.push(...e); this.C.push(...q[0]); this.L.push(...q[1]); this.W.push(sway ? sway(u, v) : 0, phase); if (this.X) this.X.push(...(tex ? tex(u, v, p) : [0, 0, 0])); if (this.belongs) this.belongs.push(this.onto); }
    const T = line ? this.I : this.J; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (s > 0) T.push(a, b, c, b, d, c); else T.push(a, c, b, b, c, d); } return this;
  }
  // a drawn line on a sheet: through the points [u, v], w metres wide in the middle, pointed at both ends
  line(f, pts, w = 0.0035, { col = 0x1c1a24, lift = 0.0016, n = 12, blunt = false, sway = null, phase = 0 } = {}) {
    if (this.X) w *= 0.72; const Q = [], q = pair(col), at = (t) => { const k = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), g = k - i, p = (a) => pts[Math.max(0, Math.min(pts.length - 1, a))]; return [cr(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0], g), cr(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1], g)]; }, E = 1e-3, base = this.P.length / 3;
    for (let i = 0; i <= n; i++) { const [u, v] = at(i / n), p = f(u, v), nn = f(u + E, v).sub(f(u - E, v)).cross(f(u, Math.min(1, v + E)).sub(f(u, Math.max(0, v - E)))).normalize(); Q.push([p, nn, u, v]); } const m = V(); for (const [p] of Q) m.add(p);
    const mid = V(); for (let i = 0; i < 8; i++) mid.add(f(i / 8, pts[0][1])); mid.multiplyScalar(1 / 8); if (Q[0][1].dot(V().copy(Q[0][0]).sub(mid)) < 0) for (const a of Q) a[1].negate();
    for (let i = 0; i <= n; i++) { const d = V().copy(Q[Math.min(n, i + 1)][0]).sub(Q[Math.max(0, i - 1)][0]).normalize(), x = V().crossVectors(d, Q[i][1]).normalize(), k = blunt ? 1 : Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * i / n)), 0.7); for (const s of [-1, 1]) { const p = V().copy(Q[i][0]).addScaledVector(Q[i][1], lift).addScaledVector(x, s * w * k / 2); this.P.push(p.x, p.y, p.z); this.N.push(Q[i][1].x, Q[i][1].y, Q[i][1].z); this.O.push(0, 0, 0); this.E.push(0, 0, 0); this.C.push(...q[0]); this.L.push(...q[1]); this.W.push(sway ? sway(Q[i][2], Q[i][3]) : 0, phase); if (this.X) this.X.push(0, 0, 0); if (this.belongs) this.belongs.push(this.onto); } }
    for (let i = 0; i < n; i++) { const a = base + i * 2; this.J.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } return this;
  }
  // a lock of hair, a ribbon's end, a leaf: along points, w wide, thick deep, pointed at its end. up: which way its flat side looks
  lock(pts, w, thick, up, { col, start = 0.55, sway = 0, phase = 0, n = 7, tip = 0.02, fat = 0.35, ...o } = {}) {
    return this.surf(this.lockShape(pts, w, thick, up, { start, tip, fat }, n), 6, n, { col, sway: sway ? (u, v) => sway * v * v : null, phase, ...o });
  }
  lockShape(pts, w, thick, up, { start = 0.55, tip = 0.02, fat = 0.35 } = {}, n = 7) {
    const C = new THREE.CatmullRomCurve3(pts), R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), d = C.getTangent(t), x = V().crossVectors(d, up).normalize(), z = V().crossVectors(x, d).normalize(), k = (t < fat ? start + (1 - start) * Math.sin(t / fat * Math.PI / 2) : Math.pow(Math.max(0, 1 - ((t - fat) / (1 - fat)) ** 1.7), 0.9)) * (1 - tip) + tip; R.push({ c: p, x: x.multiplyScalar(w / 2 * k), z: z.multiplyScalar(thick / 2 * k), e: 1.6 }); }
    return loft(R);
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['aLit', this.L, 3], ['aSway', this.W, 2], ['aOut', this.O, 3], ['aEdge', this.E, 3], ...(this.X ? [['aTex', this.X, 3]] : [])]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex([...this.I, ...this.J]); g.userData.skin = this.I.length; g.computeBoundingSphere(); return g; }
  figure(name = 'figure') { return drawn(this.geometry(), name); }
}
// the same shape twice: once coloured, once a little larger, dark and turned inside out, which leaves a line round it
// bones: a skeleton (rig.js): both of them are moved by it
export function drawn(g, name, skin = SKIN(), bones = null) {
  const mesh = (g, m) => { if (!bones) return new THREE.Mesh(g, m); const q = new THREE.SkinnedMesh(g, m); q.bindMode = 'detached'; q.bind(bones, new THREE.Matrix4()); q.boundingSphere = g.boundingSphere.clone(); q.boundingBox = g.boundingBox; return q; }, o = new THREE.Group(), a = mesh(g, skin), h = g.userData.line || (g.userData.line = (() => { const q = new THREE.BufferGeometry(); for (const [k, a] of [['position', 'position'], ['normal', 'aOut'], ['color', 'aEdge'], ['aSway', 'aSway'], ['skinIndex', 'skinIndex'], ['skinWeight', 'skinWeight']]) if (g.attributes[a]) q.setAttribute(k, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, g.userData.skin), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; g.deleteAttribute('aOut'); g.deleteAttribute('aEdge'); return q; })()), b = mesh(h, EDGE());
  a.castShadow = true; a.receiveShadow = b.castShadow = b.receiveShadow = false; a.name = name; b.name = name + ' outline'; o.name = name; o.add(a, b); return o;
}
const MOVE = '\n transformed += vec3(0.75, 0.10, 0.65) * aSway.x * (sin(skT * 1.9 + aSway.y) + 0.45 * sin(skT * 3.7 + aSway.y * 1.7));';
// the line round them is about as thin on the screen near by as further off
const LINE = `\n { mat4 mm_ = modelMatrix;
   #ifdef USE_INSTANCING
     mm_ = modelMatrix * instanceMatrix;
   #endif
   transformed += objectNormal * clamp(-(viewMatrix * mm_ * vec4(transformed, 1.0)).z / length(mm_[0].xyz) * 0.0011, 0.0013, 0.0038); }`;
// how strong the light of the place falls on them: what it does to the ground, without the ground's own shading
const LEVEL = `vec3 sky_ = vec3(0.0), key_ = vec3(0.0), to_ = vec3(0.0, 0.0, 1.0);
  #if NUM_HEMI_LIGHTS > 0
    sky_ = (hemisphereLights[0].skyColor * 0.62 + hemisphereLights[0].groundColor * 0.38) * RECIPROCAL_PI;
  #endif
  #if NUM_DIR_LIGHTS > 0
    key_ = directionalLights[0].color * RECIPROCAL_PI; to_ = directionalLights[0].direction;
  #endif
  // under a low warm sun the shaded side goes violet and dark, the way the film paints an evening
  float warm_ = clamp(1.0 - key_.b / max(key_.r, 0.001), 0.0, 1.0) * smoothstep(0.02, 0.2, key_.r); vec3 all_ = sky_ * 1.25 + key_ * 0.34, glow_ = all_; all_ = mix(all_, dot(all_, vec3(0.3, 0.55, 0.15)) * vec3(0.88, 0.74, 1.24), 0.62 * warm_) * (1.0 - 0.22 * warm_);`;
// x: what somebody else's figures add to it (folk.js): uniforms, head (declarations of the vertex shader), normal, begin and vertex (after three's own), decl, front (how far the light may come round), bias (d_: how much a pixel faces it) and colour (own_ and lit_)
export const SKIN = (key = '', x = {}) => once('ink skin' + key, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }); m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'ink skin' + (x.program || '');
  m.onBeforeCompile = (s) => { s.uniforms.skT = SKY.t; Object.assign(s.uniforms, x.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aLit; attribute vec2 aSway; varying vec3 vLit; uniform float skT;' + (x.head || '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (x.normal || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = aLit;' + (x.begin || '') + MOVE + (x.vertex || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit;' + (x.decl || '')).replace('#include <opaque_fragment>', `{ ${LEVEL}
        vec3 n_ = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0); vec2 side_ = to_.xy; float len_ = length(side_); side_ = len_ > 0.05 ? side_ / len_ : vec2(0.7, 0.7); vec3 l_ = normalize(vec3(side_ * 0.80, clamp(to_.z, -0.75, ${(x.front ?? -0.30).toFixed(2)})));     // the light is always taken a little from behind: that leaves a band and not a half. front: how far it may come round to the viewer's side
        float d_ = dot(n_, l_), w_ = fwidth(d_) * 0.8 + 0.004; ${x.bias || ''} float on_ = smoothstep(0.16 - w_, 0.16 + w_, d_) * (gl_FrontFacing ? 1.0 : 0.0);
        vec3 own_ = vColor, lit_ = vLit; ${x.colour || ''}
        // round, not cut out of paper: what looks up takes the colour of the sky, what looks down that of the ground, a little darker; the light is softest where the
        // band begins; and along the edge a thin bright rim, of the sun on its side, of the sky from above, as the film gives everybody who stands against one
        vec3 up_ = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), v_ = normalize(vViewPosition); float h_ = dot(n_, up_) * 0.5 + 0.5, edge_ = smoothstep(0.55, 0.80, 1.0 - abs(dot(n_, v_))) * (gl_FrontFacing ? 1.0 : 0.0), rim_ = edge_ * smoothstep(0.05, 0.35, d_)${x.rim ? ' * ' + x.rim : ''}, air_ = edge_ * smoothstep(0.40, 0.75, h_)${x.rim ? ' * ' + x.rim : ''}; vec3 round_ = vec3(1.0);
        #if NUM_HEMI_LIGHTS > 0
          round_ = clamp(mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, h_) / max(sky_ / RECIPROCAL_PI, vec3(0.001)), 0.55, 1.45); round_ = mix(vec3(1.0), round_, 0.55);
        #endif
        round_ *= 0.92 + 0.18 * h_;
        outgoingLight = mix(own_ * (gl_FrontFacing ? 1.0 : 0.62) * all_ * round_, lit_ * (glow_ * 0.85 + key_ * 0.42) * mix(0.90, 1.06, smoothstep(0.16, 0.85, d_)), on_);
        float ink_ = smoothstep(0.015, 0.06, dot(lit_, vec3(0.3, 0.55, 0.15)));      // (a drawn line stays dark)
        outgoingLight += (lit_ * 0.60 + 0.16 * ink_) * key_ * 0.60 * rim_ + (lit_ * 0.7 + 0.10 * ink_) * sky_ * 0.75 * air_ * (1.0 - rim_); }
      #include <opaque_fragment>`); };
  return m;
});
export const EDGE = (key = '', x = {}) => once('ink edge' + key, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.BackSide, roughness: 1 }); m.defines = { LOOK_GROUND: '' }; m.customProgramCacheKey = () => 'ink edge' + (x.program || '');
  m.onBeforeCompile = (s) => { s.uniforms.skT = SKY.t; Object.assign(s.uniforms, x.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSway; uniform float skT;' + (x.head || '')).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (x.normal || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (x.begin || '') + MOVE + (x.line ? `\n transformed += objectNormal * ${x.line.toFixed(4)};` : LINE) + (x.vertex || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ ${LEVEL}
        outgoingLight = vColor * all_; }
      #include <opaque_fragment>`); };
  return m;
});
