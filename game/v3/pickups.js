// Gems and crowns, picked up (Jerry 2026-12-22: the gem's motion after the official game, and a taken crown leaves its
// mark at the side). Read off the official levels frame by frame (地球 39.7 s and 42.2 s, 情人节 56.5 s):
//   a gem goes up in a burst of white light with rays and breaks into small splinters that fall and roll; out of the burst
//   comes one small ball of light, which catches the line up, runs round its head and leaves in an arc to the side;
//   a crown's outline is on the ground beside the way from the start. Taken, the crown is a ball of gold light that stays
//   with the head a moment, then flies to the outline and fills it with gold, for good.
import * as THREE from 'three';
import { yAt } from './path.js';
import { clearSpot, dressed, FRONT } from './signs.js';

const NB = 72, NS = 48, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = k => 1 - (1 - k) ** 3;
const S2 = Math.SQRT1_2;
// the mark, as in the official levels (Jerry 2026-12-22: the plate with rings and pearls was wrong, look how they do it):
// nothing but a crown in one thin straight-edged line, drawn on what is there; taken, it is filled with plain gold
const HALF = [[0.6, -0.74], [0.6, -0.52], [0.52, -0.52], [0.93, 0.46], [0.6, 0.24], [0.56, 0.02], [0.36, -0.08], [0.13, 0.13], [0.21, 0.42]];
const RIM = [...HALF, [0, 0.66], ...HALF.map(([x, y]) => [-x, y]).reverse()];
let GEO = null;
function markGeos() {
  if (GEO) return GEO; const w = 0.02, L = [], n = RIM.length;
  for (let i = 0; i < n; i++) { const [ax, ay] = RIM[i], [bx, by] = RIM[(i + 1) % n], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d * w, uy = (by - ay) / d * w, x0 = ax - ux, y0 = ay - uy, x1 = bx + ux, y1 = by + uy;
    L.push(x0 + uy, y0 - ux, 0, x1 + uy, y1 - ux, 0, x1 - uy, y1 + ux, 0, x0 + uy, y0 - ux, 0, x1 - uy, y1 + ux, 0, x0 - uy, y0 + ux, 0); }
  const line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); line.computeVertexNormals();
  return GEO = { line, fill: new THREE.ShapeGeometry(new THREE.Shape(RIM.map(p => new THREE.Vector2(...p)))) };
}
const INK = { 128: 0x3a352b, 224: 0x4a4a4c, 288: 0x33185f };      // the line, dark on each place's own ground

const SPOTS = { 128: [5, 3.5], 224: [9, -5.5], 288: [8.5, 1] };      // metres ahead and to the right of the crown, clear and in the picture on a wide screen and an upright phone alike
export class Pickups {
  constructor(W, kit = {}) {
    this.W = W; this.run = []; const root = W.root;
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
    this.bits = []; this.n = 0; this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    // the crowns' marks: flat on the ground beside the way; in the meadow, where the grass would hide it, on the face of a stone
    this.marks = W.crowns.map(cr => {
      const p = W.posAt(cr.beat), y = yAt(W.P, cr.beat), R = 1.25, onStone = cr.beat === 128;
      const at = SPOTS[cr.beat], at0 = at && { x: p.x + S2 * (at[0] - at[1]), z: p.z + S2 * (at[0] + at[1]) }, c = at ? clearSpot(W, at0.x, at0.z, [S2, S2], [-S2, S2], R * 0.85, R * 0.85, cr.beat, { reach: 3.5, lane: 0.6 }) || at0 : clearSpot(W, p.x + S2 * 5.1, p.z - S2 * 2.1, [S2, S2], [-S2, S2], R * 0.8, R * 0.8, cr.beat, { side: { ...p, s: -1 }, reach: 4.5, lane: 0.95 }) || { x: p.x + S2 * 4.4, z: p.z - S2 * 2.4 };
      const gy = W.groundAt(c.x, c.z), g = new THREE.Group(), T = markGeos(), h = new THREE.Group(), K = 1.2, u = { uF: { value: 0 }, uG: { value: 0 } };
      const flat = (o, k) => new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - 2 * k, polygonOffsetUnits: -4 - 2 * k, ...o });
      const gm = flat({ color: 0xffc21e, roughness: 0.6, emissive: 0xffa410, emissiveIntensity: 0.4 }, 0), line = new THREE.Mesh(T.line, flat({ color: INK[cr.beat] || INK[128] }, 1));
      gm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCr = position.xy;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr; uniform float uF, uG;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (length(vCr) > uF * 1.3) discard; totalEmissiveRadiance *= 1.0 + 3.0 * uG;'); };
      gm.customProgramCacheKey = () => 'crownGold';
      const fill = new THREE.Mesh(T.fill, gm); fill.position.z = 0.01; line.position.z = 0.014; fill.renderOrder = 5; line.renderOrder = 6; fill.receiveShadow = line.receiveShadow = true;      // (after the wet floors, which are drawn late too)
      h.scale.set(K, K, 1); h.add(fill, line); const at3 = { x: c.x, y: y + 0.3, z: c.z };
      if (onStone && kit.menhir) {
        const D = 1.5, st = new THREE.Mesh(dressed(kit.menhir), kit.rock), lean = new THREE.Group(), turn = new THREE.Group(); st.scale.set(3.9, 4.0, D); st.position.y = -0.75; st.castShadow = st.receiveShadow = true;
        h.position.set(0, 1.35, FRONT * D + 0.004); lean.rotation.x = -0.62; lean.add(st, h); turn.rotation.y = -Math.PI * 0.75; turn.add(lean); g.add(turn); at3.y = y + 1.5;
      } else { const turn = new THREE.Group(); h.rotation.x = -Math.PI / 2; turn.rotation.y = -Math.PI * 0.75; h.position.y = 0.02; turn.add(h); g.add(turn); }
      g.position.set(c.x, y, c.z); g.visible = false; root.add(g); return { cr, g, fm: { uniforms: u }, at3 };
    });
  }
  gem(gm) { const p = gm.g.position; this.run.push({ kind: 'gem', t: 0, x: p.x, y: p.y + 1.1, z: p.z, floor: p.y, a: Math.random() * 6 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + Math.random() * 0.4, s = 1.6 + Math.random() * 3.6; this.bits.push({ x: p.x, y: p.y + 1.1, z: p.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2.2 + Math.random() * 3.6, r: Math.random() * 6, w: 5 + Math.random() * 9, s: 0.6 + Math.random() * 0.9, f: p.y + 0.07, t: 0, L: 0.9 + Math.random() * 0.6 }); }
    while (this.bits.length > NS) this.bits.shift(); }
  crown(cr) { const p = cr.g.position; this.run.push({ kind: 'crown', t: 0, x: p.x, y: p.y + 1.3, z: p.z, mark: this.marks.find(m => m.cr === cr), a: 0 }); }
  put(x, y, z, size, r, g, b, a, ray = 0, turn = 0) { const i = this.n; if (i >= NB || a <= 0.003) return; this.A.setXYZW(i, x, y, z, size); this.C.setXYZW(i, r, g, b, a); this.K.setXY(i, ray, turn); this.n++; }
  update(beat, dt, head) {
    this.n = 0; const { M, q, e, v, s } = this;
    for (const o of this.run) { o.t += dt; const t = o.t;
      if (o.kind === 'gem') {
        const k = t / 0.5; if (k < 1) { const up = Math.min(1, k / 0.16), a = 1 - sm((k - 0.3) / 0.7); this.put(o.x, o.y, o.z, 0.8 + 2.3 * out(up), 0.72, 0.9, 1, a, 1, o.a + t * 1.2); this.put(o.x, o.y, o.z, 1.0 + 0.9 * k, 0.85, 0.95, 1, a * 0.9); }
        // the ball: 0.3-0.75 s after the head, then once round it, then away to the right and up
        const u = t - 0.3; if (u > 0 && u < 1.5) { const c = sm(u / 0.42), w = u * 6.2 + o.a, rad = 0.95 * sm(u / 0.3), go = Math.max(0, u - 0.85);
          const hx = head.x + Math.cos(w) * rad, hy = (head.y || 0) + 1.05 + 0.25 * Math.sin(w * 1.3), hz = head.z + Math.sin(w) * rad, x = o.x + (hx - o.x) * c - S2 * go * go * 26, y = o.y + (hy - o.y) * c + 3.2 * go - 3 * go * go, z = o.z + (hz - o.z) * c + S2 * go * go * 26, a = Math.min(1, u * 8) * (1 - sm((u - 1.2) / 0.3));
          this.put(x, y, z, 0.62, 0.7, 0.9, 1, a); (o.tr || (o.tr = [])).push([x, y, z, 0]); }
        if (o.tr) { for (const p of o.tr) p[3] += dt; o.tr = o.tr.filter(p => p[3] < 0.36); o.tr.forEach((p, i) => { if (i % 2 === 0) this.put(p[0], p[1], p[2], 0.3 * (1 - p[3] / 0.36), 0.75, 0.92, 1, 0.55 * (1 - p[3] / 0.36)); }); }
        if (t > 2.2) o.done = true;
      } else {
        const T0 = 0.42, T1 = 0.5, m = o.mark, u = clamp((t - T0) / T1, 0, 1), c = u * u * (3 - 2 * u), px = m.at3.x, py = m.at3.y, pz = m.at3.z;
        if (t < T0) { const f = sm(t / 0.3); o.hx = o.x + (head.x - o.x) * f; o.hy = o.y + ((head.y || 0) + 1.25 - o.y) * f; o.hz = o.z + (head.z - o.z) * f; }
        const x = o.hx + (px - o.hx) * c, y = o.hy + (py - o.hy) * c + 1.7 * Math.sin(Math.PI * u) * (1 - 0.3 * u), z = o.hz + (pz - o.hz) * c, gone = 1 - sm((t - T0 - T1) / 0.35);
        if (gone > 0) { this.put(x, y, z, 2.3 * out(Math.min(1, t / 0.12)) * (1 - 0.35 * c), 1, 0.6, 0.06, gone); }
        (o.tr || (o.tr = [])); if (u > 0 && u < 1) o.tr.push([x, y, z, 0]); for (const p of o.tr) p[3] += dt; o.tr = o.tr.filter(p => p[3] < 0.4); o.tr.forEach((p, i) => { if (i % 2 === 0) this.put(p[0], p[1], p[2], 0.75 * (1 - p[3] / 0.4), 1, 0.62, 0.08, 0.6 * (1 - p[3] / 0.4)); });
        const l = t - T0 - T1; m.fill = clamp((l + 0.06) / 0.4, 0, 1); m.flash = l > 0 ? Math.exp(-l * 3.2) : 0;
        if (t > 2.5) o.done = true;
      } }
    if (this.run.some(o => o.done)) this.run = this.run.filter(o => !o.done);
    this.lights.geometry.instanceCount = this.n; this.lights.visible = this.n > 0; if (this.n) for (const a of [this.A, this.C, this.K]) a.needsUpdate = true;
    this.bits = this.bits.filter(p => (p.t += dt) < p.L); this.bits.forEach((p, i) => { p.vy -= 15 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < p.f) { p.y = p.f; p.vy *= -0.36; p.vx *= 0.6; p.vz *= 0.6; p.w *= 0.6; } p.r += p.w * dt;
      this.sh.setMatrixAt(i, M.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.r, p.r * 0.7, 0)), s.setScalar(p.s * clamp((p.L - p.t) / 0.3, 0, 1) + 1e-4))); });
    this.sh.count = this.bits.length; this.sh.visible = this.bits.length > 0; if (this.bits.length) this.sh.instanceMatrix.needsUpdate = true;
    for (const m of this.marks) { const b = m.cr.beat, on = beat > b - 5 && beat < b + (b === 288 ? 2.6 : 9); m.g.visible = on; if (!on) continue;
      if (m.cr.taken && !this.run.some(o => o.mark === m)) { m.fill = 1; m.flash = 0; }          // (come back to after a fall: it is still gold)
      const k = sm((beat - (b - 5)) / 1.2) * (b === 288 ? 1 - sm((beat - (b + 1.6)) / 1) : 1); m.g.scale.setScalar(Math.max(0.001, k)); m.fm.uniforms.uF.value = m.fill || 0; m.fm.uniforms.uG.value = m.flash || 0; }
  }
}
