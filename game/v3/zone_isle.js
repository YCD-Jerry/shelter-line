// The mirror (beats 438.1 to 456.5): an original scene for the level's last bright place. After the dark, the line
// comes out onto a sheet of still water as wide as the sky, and the water is the sky: blue overhead, pale rose at the
// horizon, slow clouds going by underfoot. Small islets of turf and reeds stand in it, a blossom tree on the larger
// ones; rings go out from the line as it runs. Nothing here comes from the meadow.
// world.js calls: isleBuild(ctx) inside finaleSet, isleUpdate(F, ...) every frame, makeReedTuft(r, ctx) for the corners.
import * as THREE from 'three';
import * as PL from './plants.js';

const TURF = [0x7cc46a, 0x8ad07a, 0x6db860], SAND = 0xf3e6cf, REED = [0x5f9f56, 0x76b464, 0x4f8f4c], BLOSSOM = [0xffdbe8, 0xfff1f5, 0xffc7db];
let G = null;
const geos = () => G || (G = {
  mound: new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  reed: new THREE.ConeGeometry(0.03, 1, 5).translate(0, 0.5, 0),
  head: new THREE.CylinderGeometry(0.035, 0.03, 0.22, 6).translate(0, 0.11, 0),
  ball: new THREE.SphereGeometry(1, 18, 12),
  petal: new THREE.SphereGeometry(1, 10, 6).scale(0.5, 0.16, 1).translate(0, 0, 1),
  trunk: new THREE.CylinderGeometry(0.1, 0.2, 1, 9, 4).translate(0, 0.5, 0),
  blade: new THREE.ConeGeometry(0.035, 0.34, 4).translate(0, 0.17, 0),
  disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
  stone: new THREE.IcosahedronGeometry(1, 2),
});
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const M = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

let SH = null;
function shadeMat() {
  if (SH) return SH;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 20, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return SH = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x2f6f78, transparent: true, opacity: 0.42, depthWrite: false, fog: false });
}
// a mound of turf standing out of the water, a rim of pale sand at the waterline, reeds on it
function mound(r, S, reeds = 5) {
  const g = new THREE.Group(), GG = geos();
  // its outline is its own: lobes and bays, a low back; greener in the hollows, paler on the crown
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28], am = [0.1 + r() * 0.12, 0.05 + r() * 0.08, 0.03 + r() * 0.04], out = (a) => 1 + am[0] * Math.sin(a * 2 + ph[0]) + am[1] * Math.sin(a * 3 + ph[1]) + am[2] * Math.sin(a * 5 + ph[2]);
  const shape = (sx, sy, sz, c0, c1) => { const ge = GG.mound.clone(), P = ge.attributes.position, C = new Float32Array(P.count * 3), ca = new THREE.Color(c0), cb = new THREE.Color(c1), cc = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = out(Math.atan2(z, x)), n = Math.sin(x * 7 + ph[0]) * Math.sin(z * 6 + ph[1]);
      P.setXYZ(i, x * k * sx, (y + n * 0.05 * (1 - y)) * sy * (0.85 + 0.15 * k), z * k * sz); cc.copy(ca).lerp(cb, Math.min(1, Math.max(0, y * 1.3 + n * 0.25))); C[i * 3] = cc.r; C[i * 3 + 1] = cc.g; C[i * 3 + 2] = cc.b; }
    ge.setAttribute('color', new THREE.BufferAttribute(C, 3)); ge.computeVertexNormals(); return ge; };
  const tc = TURF[Math.floor(r() * TURF.length)], th = S * (0.3 + r() * 0.1);
  g.add(M(shape(S * 1.15, S * 0.16, S * 1.1, 0xe2d2b6, SAND), std(0xffffff, { roughness: 0.95, vertexColors: true })));
  const turf = M(shape(S, th, S * 0.94, 0x4f9a52, tc), std(0xffffff, { vertexColors: true })); turf.position.y = 0.02; g.add(turf);
  // grass standing thick on it, longer toward the middle
  { const n = Math.round(26 * S * S + 10), im = new THREE.InstancedMesh(GG.blade, std(0xffffff), n), d = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.86, k = out(a), x = Math.cos(a) * q * k * S, z = Math.sin(a) * q * k * S * 0.94;
      d.position.set(x, 0.02 + th * Math.sqrt(Math.max(0, 1 - q * q)) - 0.03, z); d.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); d.scale.set(1, 0.6 + r() * 0.9 * (1.2 - q), 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.setHex(REED[Math.floor(r() * 3)]).lerp(new THREE.Color(0xa8dc80), r() * 0.5)); }
    im.castShadow = false; im.receiveShadow = true; g.add(im); }
  const sh = new THREE.Mesh(GG.disc, shadeMat()); sh.scale.set(S * 1.9, 1, S * 1.8); sh.position.y = 0.004; sh.renderOrder = 1; g.add(sh);   // its dark double in the water
  for (let i = 0, n = Math.round(S * 3); i < n; i++) { const a = r() * 6.28, d = S * (0.2 + r() * 0.55), f = M(GG.ball, std(r() < 0.6 ? 0xffffff : 0xffe07a, { roughness: 0.6 }), Math.cos(a) * d, th * Math.sqrt(Math.max(0, 1 - (d / S) * (d / S))) + 0.2, Math.sin(a) * d); f.scale.set(0.07, 0.035, 0.07); f.castShadow = false; g.add(f); }
  if (S > 1 || r() < 0.4) { const a = r() * 6.28, st = M(GG.stone, std(0xb9b3c4, { roughness: 0.9 }), Math.cos(a) * S * 0.95, 0.02, Math.sin(a) * S * 0.9); st.scale.set(0.22 + r() * 0.2, 0.14 + r() * 0.1, 0.2 + r() * 0.16); st.rotation.y = r() * 6; g.add(st); }
  for (let i = 0; i < reeds; i++) {
    const a = r() * 6.28, d = S * (0.25 + r() * 0.6), h = 0.5 + r() * 0.9, m = std(REED[Math.floor(r() * REED.length)]);
    const o = M(GG.reed, m, Math.cos(a) * d, S * 0.12, Math.sin(a) * d); o.scale.set(1 + r(), h, 1 + r()); o.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); g.add(o);
    if (r() < 0.4) { const hd = M(GG.head, std(0x8a6a48), 0, 0, 0); hd.position.copy(o.position).y += h * 0.92; hd.rotation.copy(o.rotation); g.add(hd); }
  }
  return g;
}
// a small tree in blossom: the game's own cherry (plants.js: a leaning trunk that forks, crooked limbs, clouds of
// blossom drawn flower by flower), so the trees here are the same kind of thing as the trees everywhere else
let BLM = null;
function blossomTree(r, H) {
  const g = new THREE.Group(), T = PL.broadTreeGeo(Math.floor(r() * 5) + 40, { H: 5.6, spread: 3.3, style: 'weep', lean: 0.3 }), k = H * 1.3 / 5.6;
  if (!BLM) BLM = PL.leafMat(PL.leafTex([0xf7c9da, 0xf0b0c8, 0xfbe0ea, 0xffeef4, 0xf4a6c0], 'blossom', 1));
  const w = M(T.wood, PL.barkMat(0x4e3a34)), lv = M(T.leaves, BLM); g.add(w, lv);
  g.scale.setScalar(k); g.rotation.y = r() * 6.28;
  return g;
}
// by a corner: a tuft of reeds on a little mound, one white flower among them that opens on the tap
export function makeReedTuft(r) {
  const GG = geos(), S = 0.55 + r() * 0.25, g = mound(r, S, 6), fl = new THREE.Group(), pm = std(0xffffff, { roughness: 0.6 }), petals = [];
  for (let i = 0; i < 6; i++) { const p = M(GG.petal, pm); p.scale.setScalar(0.16); p.rotation.order = 'YXZ'; p.rotation.y = i / 6 * 6.28; p.rotation.x = -1.2; fl.add(p); petals.push(p); }
  const eye = M(GG.ball, std(0xffc94a), 0, 0.03, 0); eye.scale.setScalar(0.05); fl.add(eye);
  fl.position.set((r() - 0.5) * S * 0.6, S * 0.36, (r() - 0.5) * S * 0.6); g.add(fl);
  let open = 0, t0 = -1;
  return { g, w: S * 2.3, d: S * 2.2, h: 1.2, kind: 'reed',
    react() { t0 = 0; },
    update(dt) { if (t0 < 0 || open >= 1) return; t0 += dt; open = Math.min(1, t0 / 0.5); const k = 1 - Math.pow(1 - open, 3); for (const p of petals) p.rotation.x = -1.2 + 1.05 * k; } };
}

// the water: it shows the sky. Reflection of the view ray in a nearly flat surface: horizon colour low, zenith high,
// clouds drifting in it, the sun's glitter; rings round the line's head; far off it meets the sky without a seam.
export function mirrorMat() {
  return new THREE.ShaderMaterial({ fog: false, clipping: true,
    uniforms: { uTop: { value: new THREE.Color(0x4a8ce6) }, uHor: { value: new THREE.Color(0xffe2ea) }, uSun: { value: new THREE.Vector3(-0.45, 0.5, -0.74).normalize() }, uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uK: { value: 1 }, uCl: { value: 1 }, uTap: { value: new THREE.Vector4(0, 0, -99, 0) } },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      uniform vec3 uTop, uHor, uSun, uHead; uniform vec4 uTap; uniform float uT, uK, uCl; varying vec3 vW;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n1(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main() {
        #include <clipping_planes_fragment>
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition);
        vec2 dh = vW.xz - uHead.xz; float d = length(dh);
        float ring = sin(d * 2.4 - uT * 3.2) * exp(-d * 0.22) * smoothstep(0.3, 1.2, d);            // rings going out from the line
        vec2 nrm = (d > 0.001 ? dh / d : vec2(0.0)) * ring * 0.05;
        nrm += (vec2(n1(vW.xz * 0.35 + uT * 0.12), n1(vW.zx * 0.35 - uT * 0.1)) - 0.5) * 0.012;       // the faintest breath of wind
        vec2 dt2 = vW.xz - uTap.xy; float td = length(dt2), ta = uT - uTap.z;                         // a tap: one bright ring opening from the corner
        float tr = exp(-(td - ta * 6.0) * (td - ta * 6.0) * 1.2) * exp(-ta * 1.3) * step(0.0, ta);
        nrm += (td > 0.001 ? dt2 / td : vec2(0.0)) * tr * 0.12;
        vec3 R = reflect(V, normalize(vec3(nrm.x, 1.0, nrm.y)));
        float e = max(R.y, 0.0);
        vec3 sky = mix(uHor, uTop, pow(smoothstep(0.0, 0.7, e), 0.55));
        vec2 q = R.xz / (R.y + 0.3) * 1.25 + vW.xz * 0.006 + vec2(uT * 0.008, uT * 0.003);
        float c = fb(q + 0.6 * vec2(fb(q * 0.6 + 3.0), fb(q * 0.6 - 2.0)));
        float cl = smoothstep(0.46, 0.6, c) * smoothstep(0.03, 0.3, e);
        vec3 cloudC = mix(vec3(1.0, 0.93, 0.95), vec3(1.0), smoothstep(0.55, 0.8, c));               // rose in their shade, white in their tops
        sky = mix(sky, cloudC, cl * 0.9 * uCl);
        float sd = max(dot(R, normalize(uSun)), 0.0);
        vec3 col = sky + vec3(1.0, 0.95, 0.86) * (pow(max(sd, 0.0), 220.0) * 1.6 + pow(max(sd, 0.0), 14.0) * 0.22) * uCl;
        float down = max(-V.y, 0.0);                                                                // looking straight down, a little of the water's own depth
        col = mix(col, col * vec3(0.8, 0.9, 0.97) + vec3(0.0, 0.02, 0.05), 0.3 * down * down);
        col += vec3(1.0) * (ring * 0.035 + tr * 0.22);
        col = mix(col, uHor, smoothstep(140.0, 460.0, dist));
        gl_FragColor = vec4(col * uK, 1.0);
        #include <colorspace_fragment>
      }` });
}

// ctx: { world, r, Y, add, mids, PX, PZ, F, cumulusTex, clear, ISLE, STARS, posAt, distToPath, P }
export function isleBuild(ctx) {
  const { r, Y, add, mids, PX, PZ, F, cumulusTex, clear, ISLE, STARS, world, distToPath, P } = ctx, zn = 'isle';
  const c = world.posAt((ISLE + STARS) / 2);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), mirrorMat()); sea.position.set(c.x, Y - 0.012, c.z); sea.frustumCulled = false; sea.receiveShadow = false;
  add(zn, sea, ISLE, 6, false); F.mirror = sea;
  // islets beside the way: a few larger ones with a blossom tree, more small ones, in loose groups, none in the way
  const all = mids(ISLE + 0.3, STARS - 0.5);
  let acc = 0;
  for (const m of all) {
    if ((acc -= 1) > 0) continue; acc = 3.5 + r() * 5;
    const sd = r() < 0.5 ? 1 : -1, big = r() < 0.5, n = big ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 3), lat0 = big ? 7 + r() * 6 : 4 + r() * 5;
    for (let i = 0; i < n; i++) {
      const S = big && i === 0 ? 2.2 + r() * 1.6 : 0.6 + r() * 0.9, lat = lat0 + (i ? (r() - 0.3) * 6 : 0), x = m.x + PX * sd * lat + (r() - 0.5) * 4, z = m.z + PZ * sd * lat + (r() - 0.5) * 4;
      if (distToPath(P, x, z) < S + 2.2) continue;
      const g = mound(r, S, big && i === 0 ? 9 : 4);
      if (big && i === 0) { const H = 2.4 + r() * 1.4; if (clear(x, z, 1.6, H + 1.6, m.beat, 1.6)) { const t = blossomTree(r, H); t.position.set((r() - 0.5) * S * 0.5, S * 0.3, (r() - 0.5) * S * 0.5); g.add(t); } }
      g.position.set(x, Y, z); g.rotation.y = r() * 6.28; add(zn, g, m.beat, 5, true);
    }
  }
  // petals afloat in loose drifts beside the way
  { const N = 520, pm = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2).scale(1, 1, 0.62), std(0xffffff, { roughness: 0.7, side: THREE.DoubleSide }), N), d = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
    for (let k = 0; k < 34 && all.length; k++) { const m = all[Math.floor(r() * all.length)], sd = r() < 0.5 ? 1 : -1, lat = 1.6 + r() * 9, cx = m.x + PX * sd * lat, cz = m.z + PZ * sd * lat, dir = r() * 3.14, L = 2 + r() * 4;
      for (let i = 0; i < 16 && n < N; i++) { const u = (r() - 0.5) * 2 * L, v = (r() - 0.5) * 1.2; d.position.set(cx + Math.cos(dir) * u - Math.sin(dir) * v, Y + 0.004 + r() * 0.004, cz + Math.sin(dir) * u + Math.cos(dir) * v); d.rotation.y = r() * 6.28; d.scale.setScalar(0.07 + r() * 0.07); d.updateMatrix(); pm.setMatrixAt(n, d.matrix); pm.setColorAt(n++, col.setHex(BLOSSOM[Math.floor(r() * 3)])); } }
    pm.count = n; pm.frustumCulled = false; pm.castShadow = false; add(zn, pm, ISLE, 6, false); }
  // white birds low over the water: a loose flight of them crosses ahead of the line twice
  // (modelled: a white bird with a long neck and bill, a fanned tail, long wings that bend at the wrist and end in dark feathers)
  { const NB = 11, pos = [], nor = [], cen = [], ph = [], aw = [], ak = [];
    const put = (ge, c, p0, kind, wf) => { const g2 = ge.index ? ge.toNonIndexed() : ge; g2.computeVertexNormals(); const P = g2.attributes.position, N = g2.attributes.normal;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); cen.push(...c); ph.push(p0); aw.push(wf ? wf(P.getX(i), P.getY(i), P.getZ(i)) : 0); ak.push(typeof kind === 'function' ? kind(P.getX(i), P.getY(i), P.getZ(i)) : kind); } };
    const ell = (sx, sy, sz, x, y, z, ws = 8, hs = 6) => new THREE.SphereGeometry(1, ws, hs).scale(sx, sy, sz).translate(x, y, z);
    const flat = (pts) => { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); return g2; };
    for (let i = 0; i < NB; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, c = [-row * 1.5 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.5, sd * row * 1.1 + (r() - 0.5) * 0.5], p0 = r() * 6.28, S = 0.85 + r() * 0.3;
      put(ell(0.25, 0.075, 0.08, 0, 0, 0, 10, 6), c, p0, 0);                                            // body
      put(new THREE.CylinderGeometry(0.022, 0.04, 0.24, 6).rotateZ(-Math.PI / 2 + 0.22).translate(0.31, 0.03, 0), c, p0, 0);   // neck, held out ahead
      put(ell(0.05, 0.04, 0.04, 0.44, 0.058, 0, 8, 5), c, p0, 0);                                       // head
      put(new THREE.ConeGeometry(0.016, 0.13, 5).rotateZ(-Math.PI / 2).translate(0.545, 0.05, 0), c, p0, 2);   // bill
      put(flat([[-0.2, 0.01, 0.05], [-0.2, 0.01, -0.05], [-0.46, 0.0, 0.11], [-0.2, 0.01, -0.05], [-0.46, 0.0, -0.11], [-0.46, 0.0, 0.11], [-0.46, 0, 0.11], [-0.46, 0, -0.11], [-0.5, 0, 0]]), c, p0, 0);   // tail fan
      for (const w of [1, -1]) {                                                                       // a wing: seven stations out along the span; fore edge swept, hind edge with feather steps
        const L = 0.86 * S, st = []; for (let k = 0; k <= 7; k++) { const t = k / 7, chord = 0.2 * (1 - 0.75 * t * t) + 0.02, sweep = -0.16 * t * t + 0.05 * Math.sin(t * 3.14); st.push([0.07 + sweep, t * L, chord, t]); }
        const tris = [], T = [];
        for (let k = 0; k < 7; k++) { const a = st[k], b = st[k + 1], notch = k % 2 ? 0.02 : 0;
          const A0 = [a[0], 0.015 * (1 - a[3]), a[1] * w], A1 = [a[0] - a[2], 0, a[1] * w], B0 = [b[0], 0.015 * (1 - b[3]), b[1] * w], B1 = [b[0] - b[2] - notch, 0, b[1] * w];
          const q = w > 0 ? [A0, B0, A1, B0, B1, A1] : [A0, A1, B0, B0, A1, B1]; tris.push(...q); T.push(a[3], b[3], a[3], b[3], b[3], a[3]); if (w < 0) { T.splice(-6, 6, a[3], a[3], b[3], b[3], a[3], b[3]); } }
        const wg = flat(tris); wg.computeVertexNormals(); const P = wg.attributes.position, N = wg.attributes.normal;
        for (let k = 0; k < P.count; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), Math.abs(N.getY(k)), N.getZ(k)); cen.push(...c); ph.push(p0); aw.push(T[k] * w); ak.push(T[k] > 0.8 ? 1 : 0); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ph, 1));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(aw, 1)); g.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 1));
    const bm = (ref) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: !!ref, depthWrite: !ref, uniforms: { uT: { value: 0 }, uRef: { value: ref ? 1 : 0 } },
      vertexShader: `attribute vec3 aC; attribute float aP, aW, aK; uniform float uT, uRef; varying float vS, vK;
        void main() { vec3 p = position; float ph = uT * 5.2 + aP, s = abs(aW), f = sin(ph), f2 = sin(ph - 0.9), wrist = max(s - 0.45, 0.0);
          float lift = s * (0.42 * f + 0.1) + wrist * (0.55 * f2 - 0.12);                          // the arm beats, the hand follows late
          p.y += lift * 0.86; p.z *= 1.0 - s * (0.1 + 0.1 * f * f) - wrist * 0.12 * (1.0 - f2);
          p.y -= (1.0 - step(0.001, s)) * 0.03 * f;                                                 // the body rides against the wings
          vec3 n = normalize(normal + vec3(0.0, 0.0, -sign(aW) * lift * 1.2)); vS = 0.62 + 0.38 * clamp(dot(n, normalize(vec3(-0.35, 0.8, -0.3))), 0.0, 1.0); vK = aK;
          p.y *= 1.0 - uRef; p += aC * vec3(1.0, 1.0 - uRef, 1.0); p.y += sin(uT * 1.3 + aP) * 0.12 * (1.0 - uRef);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uRef; varying float vS, vK; void main() { vec3 c = mix(vec3(0.6, 0.68, 0.84), vec3(1.0, 0.99, 0.97), vS);
          c = mix(c, vec3(0.2, 0.2, 0.27) * (0.7 + 0.5 * vS), smoothstep(0.5, 1.0, vK) * (1.0 - step(1.5, vK))); c = mix(c, vec3(0.95, 0.62, 0.25), step(1.5, vK));
          gl_FragColor = uRef > 0.5 ? vec4(0.16, 0.26, 0.42, 0.28) : vec4(c, 1.0); }` });
    F.birds = [];
    for (const [b0, sd] of [[443.2, 1], [450.6, -1]]) { const m = world.posAt(b0 + 2.2), o = new THREE.Mesh(g, bm(false)), sh = new THREE.Mesh(g, bm(true)); o.frustumCulled = sh.frustumCulled = false; o.scale.setScalar(1.15); sh.scale.setScalar(1.15); add(zn, o, ISLE, 6, false); add(zn, sh, ISLE, 6, false);
      F.birds.push({ o, sh, b0, x: m.x, z: m.z, ax: PX * sd, az: PZ * sd }); } }
  // clouds standing low along the horizon all round, far off (the water shows its own)
  const ct = cumulusTex();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.28 + r() * 0.3, R = 260 + r() * 140, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
    const W = 90 + r() * 110; s.scale.set(W, W * (0.45 + r() * 0.2), 1); s.position.set(c.x + Math.cos(a) * R, Y + W * 0.2 + r() * 14, c.z + Math.sin(a) * R); add(zn, s, ISLE, 6, false);
  }
}
export function isleUpdate(F, t, head, skyU, beat, ISLE) {
  if (!F.mirror || !F.mirror.visible) return;
  const u = F.mirror.material.uniforms; u.uT.value = t; if (head) u.uHead.value.set(head.x, 0, head.z);
  if (skyU) { u.uTop.value.copy(skyU.uTop.value); u.uHor.value.copy(skyU.uHor.value); }
  for (const B of F.birds || []) { const u = (beat - B.b0) / 5.2, on = u > 0 && u < 1 && F.mirror.visible; B.o.visible = on; if (on) { const d = (u - 0.5) * 64, h = 0.9 + 2.2 * u * u;       // across the way from one side to the other, climbing away at the end
      B.o.position.set(B.x + B.ax * d, F.mirror.position.y + h, B.z + B.az * d); B.o.rotation.y = Math.atan2(-B.az, B.ax); B.o.material.uniforms.uT.value = t;
      B.sh.visible = true; B.sh.position.set(B.o.position.x, F.mirror.position.y + 0.02, B.o.position.z); B.sh.rotation.y = B.o.rotation.y; B.sh.material.uniforms.uT.value = t; } else B.sh.visible = false; }
  const k = Math.min(1, Math.max(0, (beat - ISLE - 0.4) / 2.2)); u.uCl.value = 0.12 + 0.88 * k * k * (3 - 2 * k);     // the mist lifts: the clouds and the sun come into the water
}
export function isleTap(F, x, z, t) { if (F.mirror) F.mirror.material.uniforms.uTap.value.set(x, z, t, 0); }
// the sky over it (top, horizon), the mist it opens in, and the light once the mist has lifted
export const ISLE_SKY = [0x4a8ce6, 0xffd2de], ISLE_MIST = 0xe9e2ee;
export const isleSun = (k) => { k.sun = [0xfff3e2, 3.0, -20, -20]; k.hs = 0xe2ecff; k.hg = 0xc8b4d0; k.hi = 1.0; k.bg = 0xe6dcf0; k.cloud = [0xffffff, 0]; k.bloom = 0.6; k.sat = 1.06; k.fog = [70, 300]; };
