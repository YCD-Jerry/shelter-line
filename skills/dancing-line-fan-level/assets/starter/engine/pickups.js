// Gems and crowns, and what picking one up looks like.
//   gem     a burst of white light with rays, small splinters that fall and roll, and one ball of light that catches the line
//           up, runs round its head once and leaves in an arc to the side;
//   crown   its outline waits on a round stone beside the way. Taken, the crown is a ball of light that stays with the head a
//           moment, then flies to the outline and fills it, for good: the level remembers.
// Both leave the line itself alone, and neither covers the next turn.
import * as THREE from 'three';
import { held, mat, mesh, glow, sphere, clamp, smooth } from 'models/core.js';
import { posAt, yAt } from './path.js';
import { CHART } from './chart.js';

const NB = 72, NS = 48, sm = smooth, out = k => 1 - (1 - k) ** 3;
const S2 = Math.SQRT1_2, WHITE = new THREE.Color(0xfffaf6);
// the crown's drawing, the same as on the screens (ui.js), 1.5 m wide. edge(d): the drawing made larger or smaller by d all
// round, its corners rounded, so that a line between two of them is equally thick everywhere
const CR = [[4.5, 18], [3, 7.5], [8, 11.5], [12, 5], [16, 11.5], [21, 7.5], [19.5, 18]].map(([x, y]) => [(x - 12) / 12, (11.9 - y) / 12]);
function edge(d, round = 0.075) {
  const n = CR.length, V = CR.map((p, i) => { const a = CR[(i + n - 1) % n], b = CR[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]), n1 = [-(p[1] - a[1]) / u, (p[0] - a[0]) / u], n2 = [-(b[1] - p[1]) / v, (b[0] - p[0]) / v], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return new THREE.Vector2(p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k); });
  const s = new THREE.Shape(); V.forEach((p, i) => { const to = q => p.clone().lerp(q, Math.min(0.45, round / p.distanceTo(q))), a = to(V[(i + n - 1) % n]), b = to(V[(i + 1) % n]); i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y); s.quadraticCurveTo(p.x, p.y, b.x, b.y); }); s.closePath(); return s;
}
const slab = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }).rotateX(-Math.PI / 2);
let MARK = null;
function markParts() {          // a thick round stone with a raised border, the crown's outline standing on it, and what fills it
  if (MARK) return MARK; const P = [[0, 0.1], [0.98, 0.1], [1.02, 0.115], [1.045, 0.16], [1.07, 0.18], [1.2, 0.18], [1.245, 0.165], [1.27, 0.12], [1.3, -0.08]].map(p => new THREE.Vector2(...p)).reverse(), line = edge(0.05); line.holes.push(new THREE.Path(edge(-0.05).getPoints(6)));
  return MARK = { stone: new THREE.LatheGeometry(P, 56), line: slab(line, 0.07, 0.016), full: slab(edge(-0.06), 0.05, 0.014) };
}

const GEMS = CHART.gems || [], CROWNS = CHART.crowns || [];
// A gem and a crown count when the line, alive, passes their beat: nothing has to be touched. A player who does well must
// not lose one to a few centimetres
class Row {
  constructor(W, list, make, ahead) { this.ahead = ahead; this.list = list.map(d => { const p = posAt(d.beat), o = make(); o.g.position.set(p.x, yAt(d.beat), p.z); o.g.visible = false; W.root.add(o.g); return held({ ...d, ...o, taken: false }); }); }
  update(beat, t) { for (const o of this.list) { const on = !o.taken && beat > o.beat - this.ahead && beat < o.beat + 2; if (o.g.visible !== on) o.g.visible = on; if (!on) continue; o.c.rotation.y = t * 1.3; o.c.position.y = o.y + Math.sin(t * 2.2) * 0.1; } }
  // the ones the line has just passed
  pass(beat) { const out = []; for (const o of this.list) if (!o.taken && beat >= o.beat) { o.taken = true; o.g.visible = false; out.push(o); } return out; }
  skipTo(b) { for (const o of this.list) if (o.beat < b) { o.passed = true; o.g.visible = false; o.taken = true; } }
}
export class Gems extends Row {
  constructor(W) { super(W, GEMS, () => { const g = new THREE.Group(), c = mesh(new THREE.OctahedronGeometry(0.55, 0), mat(0xffe6f0, { unique: true, e: 0xff8fbf, ei: 1.2, r: 0.2 }), 0, 1.35, 0); c.scale.set(0.72, 1.08, 0.72); const h = glow(0xffa6cc, 2.7, 0.7); h.position.y = 1.35; g.add(c, h); return { g, c, y: 1.35 }; }, 14); }
}
export class Crowns extends Row {
  constructor(W) { super(W, CROWNS, makeCrown, 14); }
}
function makeCrown() {          // a plain band with five points, pearl white
  const g = new THREE.Group(), m = mat(0xfff4f2, { unique: true, r: 0.3, m: 0.1, e: 0xffd9e4, ei: 0.45, side: THREE.DoubleSide }), pts = [], N = 60, I = [];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = Math.abs((i / N * 5) % 1 - 0.5) * 2, R = 0.72 + 0.1 * k; pts.push(Math.cos(a) * 0.66, -0.34, Math.sin(a) * 0.66, Math.cos(a) * R, 0.02 + 0.5 * k ** 1.5, Math.sin(a) * R); if (i < N) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); b.setIndex(I); b.computeVertexNormals(); const c = new THREE.Group(); c.add(mesh(b, m));
  const rim = mesh(new THREE.TorusGeometry(0.665, 0.05, 8, 40).rotateX(Math.PI / 2), m, 0, -0.32, 0); c.add(rim); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = mesh(sphere(12), m, Math.cos(a) * 0.82, 0.58, Math.sin(a) * 0.82); p.scale.setScalar(0.09); c.add(p); }
  const h = glow(0xffe3ec, 4.2, 0.5); h.position.y = 1.5; g.add(c, h); return { g, c, y: 1.5 };
}

export class Pickups {
  constructor(W) {
    this.S = held({ run: [], bits: [] }); const root = W.root;
    // lights: soft balls and rayed bursts, always facing us, and drawn as if a little nearer than they are, so the floor
    // never cuts one off in a straight line
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4); this.K = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2), 2);
    for (const a of [this.A, this.C, this.K]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.A); g.setAttribute('iC', this.C); g.setAttribute('iK', this.K); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iA, iC; attribute vec2 iK; varying vec2 vU; varying vec4 vC; varying vec2 vK;
        void main() { vU = position.xy; vC = iC; vK = iK; vec4 p = viewMatrix * vec4(iA.xyz, 1.0); p.xy += position.xy * iA.w; gl_Position = projectionMatrix * p;
          vec4 n = projectionMatrix * vec4(p.xy, min(-0.6, p.z + iA.w * 1.1 + 0.6), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec2 vK;
        void main() { float r = length(vU); if (r > 1.0) discard; float f = 1.0 - r, a = f * f * f * 0.9 + smoothstep(0.34, 0.12, r);
          if (vK.x > 0.5) { float t = atan(vU.y, vU.x) + vK.y, q = pow(abs(cos(t * 3.0)), 26.0) + 0.6 * pow(abs(cos(t * 2.0 + 0.9)), 40.0); a = f * f * f + smoothstep(0.3, 0.08, r) + q * f * f * 0.85; }
          a = min(1.0, a) * vC.a; vec3 c = mix(vC.rgb, vec3(1.0, 1.0, 0.98), smoothstep(0.45, 0.1, r) * 0.85);
          gl_FragColor = vec4(c * a * 1.35, a * 0.8); }` });
    this.lights = new THREE.Mesh(g, m); this.lights.frustumCulled = false; this.lights.renderOrder = 8; root.add(this.lights);
    this.sh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.2, emissive: 0x6fbdf0, emissiveIntensity: 0.55, flatShading: true }), NS); this.sh.count = 0; this.sh.frustumCulled = false; root.add(this.sh);
    this.n = 0; this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    // the crowns' marks: a round stone let into the ground beside the way
    // (chart.json crowns[].mark: [metres ahead, metres to the right] of the crown: a clear, level spot, in the picture on both kinds of screen)
    this.marks = W.crowns.list.map(cr => {
      const [f, r] = cr.mark || [4.5, 3.2], c = W.side(cr.beat, f, r), P = markParts(), g = new THREE.Group(), h = new THREE.Group(), lm = mat(cr.lines || 0x8d8096, { unique: true, r: 0.55 }), fm = mat(0xff8fb4, { unique: true, r: 0.35, e: 0xff5f95, ei: 0 });
      const full = mesh(P.full, fm, 0, 0, 0, false); h.rotation.y = -Math.PI * 0.75; h.add(mesh(P.line, lm, 0, 0.1, 0), full); g.add(mesh(P.stone, mat(cr.plate || 0xf3efe6, { unique: true, r: 0.8 })), h);
      g.position.set(c.x, yAt(cr.beat), c.z); g.visible = false; root.add(g); return held({ cr, g, fm, lm, full, from: lm.color.clone(), R: 1.3, fill: 0, flash: 0 });
    });
  }
  gem(gm) { const p = gm.g.position; this.S.run.push({ kind: 'gem', t: 0, x: p.x, y: p.y + 1.1, z: p.z, floor: p.y, a: Math.random() * 6 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + Math.random() * 0.4, s = 1.6 + Math.random() * 3.6; this.S.bits.push({ x: p.x, y: p.y + 1.1, z: p.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2.2 + Math.random() * 3.6, r: Math.random() * 6, w: 5 + Math.random() * 9, s: 0.6 + Math.random() * 0.9, f: p.y + 0.07, t: 0, L: 0.9 + Math.random() * 0.6 }); }
    while (this.S.bits.length > NS) this.S.bits.shift(); }
  crown(cr) { const p = cr.g.position; this.S.run.push({ kind: 'crown', t: 0, x: p.x, y: p.y + 1.3, z: p.z, mark: this.marks.find(m => m.cr === cr), a: 0 }); }
  put(x, y, z, size, r, g, b, a, ray = 0, turn = 0) { const i = this.n; if (i >= NB || a <= 0.003) return; this.A.setXYZW(i, x, y, z, size); this.C.setXYZW(i, r, g, b, a); this.K.setXY(i, ray, turn); this.n++; }
  update(beat, dt, head) {
    this.n = 0; const { M, q, e, v, s } = this;
    for (const o of this.S.run) { o.t += dt; const t = o.t;
      if (o.kind === 'gem') {
        const k = t / 0.5; if (k < 1) { const up = Math.min(1, k / 0.16), a = 1 - sm((k - 0.3) / 0.7); this.put(o.x, o.y, o.z, 0.8 + 2.3 * out(up), 0.72, 0.9, 1, a, 1, o.a + t * 1.2); this.put(o.x, o.y, o.z, 1.0 + 0.9 * k, 0.85, 0.95, 1, a * 0.9); }
        // the ball: 0.3-0.75 s after the head, then once round it, then away to the right and up
        const u = t - 0.3; if (u > 0 && u < 1.5) { const c = sm(u / 0.42), w = u * 6.2 + o.a, rad = 0.95 * sm(u / 0.3), go = Math.max(0, u - 0.85);
          const hx = head.x + Math.cos(w) * rad, hy = (head.y || 0) + 1.05 + 0.25 * Math.sin(w * 1.3), hz = head.z + Math.sin(w) * rad, x = o.x + (hx - o.x) * c - S2 * go * go * 26, y = o.y + (hy - o.y) * c + 3.2 * go - 3 * go * go, z = o.z + (hz - o.z) * c + S2 * go * go * 26, a = Math.min(1, u * 8) * (1 - sm((u - 1.2) / 0.3));
          this.put(x, y, z, 0.62, 0.7, 0.9, 1, a); (o.tr || (o.tr = [])).push([x, y, z, 0]); }
        if (o.tr) { for (const p of o.tr) p[3] += dt; o.tr = o.tr.filter(p => p[3] < 0.36); o.tr.forEach((p, i) => { if (i % 2 === 0) this.put(p[0], p[1], p[2], 0.3 * (1 - p[3] / 0.36), 0.75, 0.92, 1, 0.55 * (1 - p[3] / 0.36)); }); }
        if (t > 2.2) o.done = true;
      } else {
        const T0 = 0.42, T1 = 0.5, m = o.mark, u = clamp((t - T0) / T1, 0, 1), c = u * u * (3 - 2 * u), px = m.g.position.x, py = m.g.position.y + 0.3, pz = m.g.position.z;
        if (t < T0) { const f = sm(t / 0.3); o.hx = o.x + (head.x - o.x) * f; o.hy = o.y + ((head.y || 0) + 1.25 - o.y) * f; o.hz = o.z + (head.z - o.z) * f; }
        const x = o.hx + (px - o.hx) * c, y = o.hy + (py - o.hy) * c + 1.7 * Math.sin(Math.PI * u) * (1 - 0.3 * u), z = o.hz + (pz - o.hz) * c, gone = 1 - sm((t - T0 - T1) / 0.35);
        if (gone > 0) { this.put(x, y, z, 1.9 * out(Math.min(1, t / 0.12)) * (1 - 0.35 * c), 1, 0.72, 0.84, gone); this.put(x, y, z, 2.9 * out(Math.min(1, t / 0.14)), 1, 0.9, 0.95, (1 - sm(t / 0.5)) * 0.9, 1, t); }
        (o.tr || (o.tr = [])); if (u > 0 && u < 1) o.tr.push([x, y, z, 0]); for (const p of o.tr) p[3] += dt; o.tr = o.tr.filter(p => p[3] < 0.4); o.tr.forEach((p, i) => { if (i % 2 === 0) this.put(p[0], p[1], p[2], 0.75 * (1 - p[3] / 0.4), 1, 0.75, 0.86, 0.6 * (1 - p[3] / 0.4)); });
        const l = t - T0 - T1; m.fill = clamp((l + 0.06) / 0.4, 0, 1); m.flash = l > 0 ? Math.exp(-l * 3.2) : 0;
        if (l > 0 && l < 0.7) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2, d = m.R * (0.7 + 1.1 * out(l / 0.7)); this.put(px + Math.cos(a) * d, py + 0.9 * Math.sin(Math.PI * l / 0.7), pz + Math.sin(a) * d, 0.2, 1, 0.88, 0.94, 1 - l / 0.7); }
        if (t > 2.5) o.done = true;
      } }
    if (this.S.run.some(o => o.done)) this.S.run = this.S.run.filter(o => !o.done);
    this.lights.geometry.instanceCount = this.n; this.lights.visible = this.n > 0; if (this.n) for (const a of [this.A, this.C, this.K]) a.needsUpdate = true;
    this.S.bits = this.S.bits.filter(p => (p.t += dt) < p.L); this.S.bits.forEach((p, i) => { p.vy -= 15 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < p.f) { p.y = p.f; p.vy *= -0.36; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.6; } p.r += p.w * dt;
      this.sh.setMatrixAt(i, M.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.r, p.r * 0.7, 0)), s.setScalar(p.s * clamp((p.L - p.t) / 0.3, 0, 1) + 1e-4))); });
    this.sh.count = this.S.bits.length; this.sh.visible = this.S.bits.length > 0; if (this.S.bits.length) this.sh.instanceMatrix.needsUpdate = true;
    for (const m of this.marks) { const b = m.cr.beat, on = beat > b - 3.2 && beat < b + 9; m.g.visible = on; if (!on) continue;
      if (m.cr.taken && !this.S.run.some(o => o.mark === m)) { m.fill = 1; m.flash = 0; }          // (come back to after a fall: it is still filled)
      const k = sm((beat - (b - 5)) / 1.2); m.g.scale.setScalar(Math.max(0.001, k)); const f = sm(m.fill || 0); m.full.visible = f > 0; m.full.position.y = -0.02 + 0.135 * f; m.fm.emissiveIntensity = 0.12 + 1.4 * (m.flash || 0); m.lm.color.copy(m.from).lerp(WHITE, f); }
  }
}
