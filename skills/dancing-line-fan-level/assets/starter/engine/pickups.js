// Gems and crowns, and what picking one up looks like.
//   gem     a burst of white light with rays, small splinters that fall and roll, and one ball of light that catches the line
//           up, runs round its head once and leaves in an arc to the side;
//   crown   its outline waits on a plate beside the way. Taken, the crown is a ball of light that stays with the head a
//           moment, then flies to the outline and fills it, for good: the level remembers.
// Both leave the line itself alone, and neither covers the next turn.
import * as THREE from 'three';
import { held, mat, mesh, glow, sphere, clamp, smooth } from 'models/core.js';
import { posAt, yAt } from './path.js';
import { CHART } from './chart.js';

const NB = 72, NS = 48, sm = smooth, out = k => 1 - (1 - k) ** 3;
const S2 = Math.SQRT1_2;
// the crown as a flat drawing, in a box about 2 wide
const CR = [[-0.82, -0.62], [-1, 0.5], [-0.46, 0.06], [0, 0.82], [0.46, 0.06], [1, 0.5], [0.82, -0.62]];
let MARK = null;
function markTex() {            // red: the outline; green: the inside; blue: the cut's shadow
  if (MARK) return MARK; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
  const path = (dx, dy) => { g.beginPath(); CR.forEach(([x, y], i) => { const X = 128 + x * 92 + dx, Y = 134 - y * 92 + dy; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
  path(0, 0); g.fillStyle = '#0f0'; g.fill(); path(0, 0); g.strokeStyle = '#f00'; g.lineWidth = 9; g.stroke(); path(3, 5); g.strokeStyle = '#00f'; g.lineWidth = 9; g.stroke();
  MARK = new THREE.CanvasTexture(c); MARK.anisotropy = 8; return MARK;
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
    // the crowns' marks: a flat round plate let into the ground beside the way
    // (chart.json crowns[].mark: [metres ahead, metres to the right] of the crown: a clear, level spot, in the picture on both kinds of screen)
    this.marks = W.crowns.list.map(cr => {
      const [f, r] = cr.mark || [4.5, 3.2], c = W.side(cr.beat, f, r), y = yAt(cr.beat), R = 1.25, st = cr.plate || '#f3efe6', ln = cr.lines || '#8a7f92', g = new THREE.Group(), plate = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.06, 0.16, 44), new THREE.MeshStandardMaterial({ color: st, roughness: 0.8 })), rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, 0.035, 6, 56).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: ln, roughness: 0.6 }));
      plate.position.y = 0.04; rim.position.y = 0.12; plate.receiveShadow = plate.castShadow = true;
      const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { map: { value: markTex() }, uF: { value: 0 }, uG: { value: 0 }, uL: { value: new THREE.Color(ln).multiplyScalar(0.55) } },
        vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D map; uniform float uF, uG; uniform vec3 uL; varying vec2 vU;
          void main() { vec3 t = texture2D(map, vU).rgb; float r = length(vU - vec2(0.5, 0.48)), f = t.g * smoothstep(0.0, 0.12, uF * 0.75 - r);
            vec3 full = mix(vec3(1.0, 0.44, 0.62), vec3(1.0, 0.66, 0.78), vU.y) * (1.0 + 0.9 * uG); vec3 c = mix(uL, full, f * (1.0 - t.r)); c = mix(c, vec3(1.0), t.r * uF);
            float a = max(t.r, f); if (a < 0.01) discard; gl_FragColor = vec4(c, a); }` });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(R * 1.5, R * 1.5), fm); face.rotation.set(-Math.PI / 2, 0, 0); const h = new THREE.Group(); h.rotation.y = -Math.PI * 0.75; h.add(face); h.position.y = 0.126; g.add(plate, rim, h);
      g.position.set(c.x, y, c.z); g.visible = false; root.add(g); return held({ cr, g, fm, R, fill: 0, flash: 0 });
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
      const k = sm((beat - (b - 5)) / 1.2); m.g.scale.setScalar(Math.max(0.001, k)); m.fm.uniforms.uF.value = m.fill || 0; m.fm.uniforms.uG.value = m.flash || 0; }
  }
}
