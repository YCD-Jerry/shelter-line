// Gems and crowns, picked up (Jerry 2026-12-22: the gem's motion after the official game, and a taken crown leaves its
// mark at the side). Read off the official levels frame by frame (地球 39.7 s and 42.2 s, 情人节 56.5 s):
//   a gem goes up in a burst of white light with rays and breaks into small splinters that fall and roll; out of the burst
//   comes one small ball of light, which catches the line up, runs round its head and leaves in an arc to the side;
//   a crown's outline is on the ground beside the way from the start. Taken, the crown is a ball of gold light that stays
//   with the head a moment, then flies to the outline and fills it with gold, for good.
import * as THREE from 'three';
import { yAt } from './path.js';
import { clearSpot } from './signs.js';

const NB = 72, NS = 48, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = k => 1 - (1 - k) ** 3;
const S2 = Math.SQRT1_2;
// the crown, drawn once (about 2 wide) and used three times: sunk in the stone, its fine edge, and the gold that fills it.
// (Jerry 2026-12-22: make the mark more beautiful.) Three points with a pearl on each, the sides sweeping in, a band under it
const crownShapes = () => {
  const s = new THREE.Shape(); s.moveTo(-0.66, -0.36); s.quadraticCurveTo(-0.72, 0.06, -0.93, 0.4); s.quadraticCurveTo(-0.62, 0.22, -0.42, 0.02); s.quadraticCurveTo(-0.14, 0.26, 0, 0.7);
  s.quadraticCurveTo(0.14, 0.26, 0.42, 0.02); s.quadraticCurveTo(0.62, 0.22, 0.93, 0.4); s.quadraticCurveTo(0.72, 0.06, 0.66, -0.36); s.quadraticCurveTo(0, -0.47, -0.66, -0.36);
  const band = new THREE.Shape(); band.moveTo(-0.65, -0.47); band.quadraticCurveTo(0, -0.58, 0.65, -0.47); band.lineTo(0.62, -0.66); band.quadraticCurveTo(0, -0.77, -0.62, -0.66); band.closePath();
  const pearl = (x, y, r) => { const c = new THREE.Shape(); c.absarc(x, y, r, 0, Math.PI * 2); return c; };
  return [s, band, pearl(-0.97, 0.53, 0.1), pearl(0, 0.86, 0.12), pearl(0.97, 0.53, 0.1)];
};
let GEO = null;
const flat = g => g.rotateX(-Math.PI / 2);
function markGeos() {
  if (GEO) return GEO; const sh = crownShapes(), lines = [];
  for (const s of sh) { const p = s.getPoints(14); if (p[0].distanceTo(p[p.length - 1]) < 1e-4) p.pop(); const n = p.length;      // a hairline round each part
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d * 0.017, ny = (b.x - a.x) / d * 0.017; lines.push(a.x + nx, a.y + ny, 0, a.x - nx, a.y - ny, 0, b.x + nx, b.y + ny, 0, b.x + nx, b.y + ny, 0, a.x - nx, a.y - ny, 0, b.x - nx, b.y - ny, 0); } }
  const edge = new THREE.BufferGeometry(); edge.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); edge.computeVertexNormals();
  const gold = flat(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelOffset: -0.035, bevelSegments: 2, curveSegments: 10 }));
  // the stone: a round plate with a soft edge and a shallow bowl in it; on it a fine ring, and four small lozenges
  const plate = new THREE.LatheGeometry([[0, 0.075], [0.8, 0.075], [0.835, 0.12], [0.95, 0.12], [0.985, 0.105], [1, 0.07], [1.03, -0.3]].map(q => new THREE.Vector2(...q)).reverse(), 72);
  const loz = new THREE.OctahedronGeometry(0.05).scale(1, 0.35, 1.5);
  return GEO = { slot: flat(new THREE.ShapeGeometry(sh, 10)), edge: flat(edge), gold, plate, ring: new THREE.TorusGeometry(0.892, 0.013, 6, 88).rotateX(Math.PI / 2), loz };
}
const LOOKS = { 128: [0xb9b5a8, 0x5c574c], 224: [0xf3efe6, 0x7fa596], 288: [0xeee6fa, 0x9a7cc6] };      // the plate's stone, and its rim and lines

const SPOTS = { 128: [5, 3.5], 224: [5, 0.9] };      // metres ahead and to the right of the crown, clear and in the picture on a wide screen and an upright phone alike
export class Pickups {
  constructor(W) {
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
    // the crowns' marks: a flat round plate let into the ground beside the way
    this.marks = W.crowns.map(cr => {
      const p = W.posAt(cr.beat), y = yAt(W.P, cr.beat), R = 1.25;
      const at = SPOTS[cr.beat], at0 = at && { x: p.x + S2 * (at[0] - at[1]), z: p.z + S2 * (at[0] + at[1]) }, c = at ? clearSpot(W, at0.x, at0.z, [S2, S2], [-S2, S2], R * 0.85, R * 0.85, cr.beat, { reach: 3.5, lane: 0.6 }) || at0 : clearSpot(W, p.x + S2 * 5.1, p.z - S2 * 2.1, [S2, S2], [-S2, S2], R * 0.8, R * 0.8, cr.beat, { side: { ...p, s: -1 }, reach: 4.5, lane: 0.95 }) || { x: p.x + S2 * 4.4, z: p.z - S2 * 2.4 };
      const [st, ln] = LOOKS[cr.beat] || LOOKS[128], g = new THREE.Group(), T = markGeos(), std = (o) => new THREE.MeshStandardMaterial(o), h = new THREE.Group(), K = R * 0.6, u = { uF: { value: 0 }, uG: { value: 0 } };
      const plate = new THREE.Mesh(T.plate, std({ color: st, roughness: 0.75 })); plate.scale.set(R, 1.2, R); plate.receiveShadow = plate.castShadow = true;
      const metal = std({ color: ln, roughness: 0.45 }), ring = new THREE.Mesh(T.ring, metal); ring.scale.set(R, R, R); ring.position.y = 0.146;
      const slot = new THREE.Mesh(T.slot, std({ color: new THREE.Color(st).lerp(new THREE.Color(ln), 0.42), roughness: 0.95 })), edge = new THREE.Mesh(T.edge, std({ color: ln, roughness: 0.6, side: THREE.DoubleSide }));
      for (const [m, y0] of [[slot, 0.096], [edge, 0.1]]) { m.scale.setScalar(K); m.position.set(0, y0, 0); m.receiveShadow = true; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -2; }
      // the gold runs out from the middle until the sunk crown is full, and stands a little out of it
      const gm = std({ color: 0xffc23c, roughness: 0.3, metalness: 0.35, emissive: 0xff9a1a, emissiveIntensity: 0.28 });
      gm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCr = position.xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCr; uniform float uF, uG;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (length(vCr) > uF * 1.3) discard; totalEmissiveRadiance *= 1.0 + 4.0 * uG;'); };
      gm.customProgramCacheKey = () => 'crownGold';
      const gold = new THREE.Mesh(T.gold, gm); gold.scale.setScalar(K); gold.position.set(0, 0.092, 0); const fm = { uniforms: u };
      h.rotation.y = -Math.PI * 0.75; h.add(slot, edge, gold); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, l = new THREE.Mesh(T.loz, metal); l.scale.setScalar(R); l.position.set(Math.sin(a) * R * 0.892, 0.15, Math.cos(a) * R * 0.892); l.rotation.y = a + Math.PI / 2; h.add(l); }
      g.add(plate, ring, h);
      g.position.set(c.x, y + (cr.beat === 128 ? 0.18 : 0), c.z);          // (in the meadow it stands clear of the grass) g.visible = false; root.add(g); return { cr, g, fm, plate, R };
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
        const T0 = 0.42, T1 = 0.5, m = o.mark, u = clamp((t - T0) / T1, 0, 1), c = u * u * (3 - 2 * u), px = m.g.position.x, py = m.g.position.y + 0.3, pz = m.g.position.z;
        if (t < T0) { const f = sm(t / 0.3); o.hx = o.x + (head.x - o.x) * f; o.hy = o.y + ((head.y || 0) + 1.25 - o.y) * f; o.hz = o.z + (head.z - o.z) * f; }
        const x = o.hx + (px - o.hx) * c, y = o.hy + (py - o.hy) * c + 1.7 * Math.sin(Math.PI * u) * (1 - 0.3 * u), z = o.hz + (pz - o.hz) * c, gone = 1 - sm((t - T0 - T1) / 0.35);
        if (gone > 0) { this.put(x, y, z, 1.9 * out(Math.min(1, t / 0.12)) * (1 - 0.35 * c), 1, 0.6, 0.06, gone); this.put(x, y, z, 2.9 * out(Math.min(1, t / 0.14)), 1, 0.85, 0.35, (1 - sm(t / 0.5)) * 0.9, 1, t); }
        (o.tr || (o.tr = [])); if (u > 0 && u < 1) o.tr.push([x, y, z, 0]); for (const p of o.tr) p[3] += dt; o.tr = o.tr.filter(p => p[3] < 0.4); o.tr.forEach((p, i) => { if (i % 2 === 0) this.put(p[0], p[1], p[2], 0.75 * (1 - p[3] / 0.4), 1, 0.62, 0.08, 0.6 * (1 - p[3] / 0.4)); });
        const l = t - T0 - T1; m.fill = clamp((l + 0.06) / 0.4, 0, 1); m.flash = l > 0 ? Math.exp(-l * 3.2) : 0;
        if (l > 0 && l < 0.7) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2, d = m.R * (0.7 + 1.1 * out(l / 0.7)); this.put(px + Math.cos(a) * d, py + 0.9 * Math.sin(Math.PI * l / 0.7), pz + Math.sin(a) * d, 0.2, 1, 0.85, 0.4, 1 - l / 0.7); }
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
