// Verse 2 (bars 49-56): bamboo shallows -> purple-night ice corridor. Storyboard: docs/storyboard/verse2.html
//
// Engine interface (docs/handoff.md "引擎接口"). What this section expects from ctx beyond that list:
//   ctx.camera   the THREE camera being rendered (used to keep stalks and shards off the camera-to-head line)
//   ctx.lights   optional { key: DirectionalLight, hemi: HemisphereLight }; the section recolours them
//                through the night change. Without it the section adds its own pair.
//   update()     please call it from beat 186 to 226: the road surfaces 4 beats ahead of the line, so the
//                first tiles rise during bar 48, and bar 57 beat 1 still shows the ice.
//   road         the section draws its own road (tiles that surface from their reflection), so it says
//                'hidden' and the engine should not draw one here. Judging stays the engine's.
//   tap          { index, beat, sec, bar, beatInBar, x, z, dir }, dir = the new direction after the turn.
// Camera hint (camera()): { height, distance, yaw, pitch, fov } — the camera sits `distance` m behind the
// head along the stair diagonal (+X+Z) turned by `yaw` degrees (positive swings toward +X), `height` m above
// the road top, aims at the head, then tilts its aim up by `pitch` degrees (the engine clamps it so the
// head stays in the centre box).
//
// Response language (storyboard): bamboo = water (ripple + white flower every tap, a shaft of light on
// each phrase's first tap); ice = ice (a crystal cluster grows at the corner + a ring of cold light in the
// ice; tall spire and the ice around the corner lighting up on each phrase's first tap). Memory point: bar 52, out of the grove.

const B_START = 192, B_END = 224;
const B_EXIT = 205.6;          // grove ends here along the path
const NIGHT0 = 204.6, NIGHT1 = 207.6;
const FREEZE_AT = 206.4;
const FIRST = [193, 196, 201, 208.75, 212, 216.75];
const LEAD = b => (b < 208 ? 4 : 2);
const ROAD_HALF = 1.0, TILE = 1.8, TILE_GAP = 0.09, WATER_Y = -0.12, SLAB = 0.35;
const S2 = Math.SQRT1_2;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const backOut = (t, s = 1.9) => { t = clamp(t, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
const near = (a, b, e = 0.04) => Math.abs(a - b) < e;

// small seeded random so every build looks the same
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const BAMBOO = { sky: '#0c1f18', fog: '#0f2a20', key: '#fff1c8', hemiSky: '#5f7a5a', hemiGround: '#0b1a12', keyI: 2.4, hemiI: 0.9, fogD: 0.026 };
const NIGHT = { sky: '#24123e', fog: '#3a1a4a', key: '#d6e2ff', hemiSky: '#a08ee0', hemiGround: '#4a2a5e', keyI: 1.9, hemiI: 1.7, fogD: 0.011 };

export default {
  id: 'verse2', bars: [49, 56], scene: 'bamboo',
  assets: {
    stalk: 'art/models/bamboo2_stalk.glb',
    leaves: 'art/models/bamboo2_leaves.glb',
    flower: 'art/models/bamboo2_flower.glb',
    bank: 'art/models/bamboo2_bank.glb',
    rock: 'art/models/bamboo2_rock.glb',
    block: 'art/models/icecliff2_block.glb',
    wall: 'art/models/icecliff2_wall.glb',
    shard: 'art/models/icecliff2_shard.glb',
  },
  road: 'hidden',
  palette: { sky: BAMBOO.sky, fog: BAMBOO.fog, key: BAMBOO.key },

  build(ctx) { this.s = build(ctx); },
  onTap(ctx, tap) { if (this.s) onTap(this.s, ctx, tap); },
  update(ctx, beat, dt) { if (this.s) update(this.s, ctx, beat, dt); },
  camera(ctx, beat) { return cameraHint(ctx, beat); },
  dispose(ctx) {
    if (!this.s) return;
    const S = this.s; this.s = null;
    ctx.scene.remove(S.root);
    S.root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => x.dispose());
    });
    if (S.ownLights) S.ownLights.forEach(l => ctx.scene.remove(l));
  },
};

// ------------------------------------------------------------------ path helpers
function pt(ctx, b) { const p = ctx.path.pointAt(b); return Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z }; }
function dirAt(ctx, b) { const d = ctx.path.dirAt(b); if (d === 'A' || d === 'B') return d; return Math.abs(d.x ?? d[0]) > 0.5 ? 'A' : 'B'; }
const vec = d => (d === 'A' ? { x: 1, z: 0 } : { x: 0, z: 1 });
const other = d => (d === 'A' ? 'B' : 'A');

function segments(ctx, b0, b1) {
  const cs = (ctx.path.corners || []).map(c => ({ beat: c.beat ?? c[0], x: c.x ?? c[1], z: c.z ?? c[2] }))
    .filter(c => c.beat > b0 && c.beat < b1);
  const pts = [{ beat: b0, ...pt(ctx, b0) }, ...cs, { beat: b1, ...pt(ctx, b1) }];
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    segs.push({ b0: a.beat, b1: b.beat, x0: a.x, z0: a.z, x1: b.x, z1: b.z, dir: dirAt(ctx, (a.beat + b.beat) / 2) });
  }
  return segs;
}
// nearest point of the path (within segs) -> { d, beat }
function nearest(segs, x, z) {
  let best = 1e9, bb = 0;
  for (const s of segs) {
    const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / L2, 0, 1);
    const ex = s.x0 + dx * t - x, ez = s.z0 + dz * t - z, d = ex * ex + ez * ez;
    if (d < best) { best = d; bb = s.b0 + (s.b1 - s.b0) * t; }
  }
  return { d: Math.sqrt(best), beat: bb };
}
function segDist2(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1);
  const ex = ax + dx * t - px, ez = az + dz * t - pz; return { d2: ex * ex + ez * ez, t };
}

// Does a vertical object (base x,z, height h, radius r) cover the head on screen while being nearer the lens?
const _a = { x: 0, y: 0, z: 0 };
function covers(THREE, cam, head, x, z, h, r) {
  const cp = cam.position;
  const dh = Math.hypot(head.x - cp.x, 0.5 - cp.y, head.z - cp.z), d = Math.hypot(x - cp.x, z - cp.z);
  if (d > dh - 0.5) return false;                              // behind the head: the head is drawn over it
  const v = covers.v || (covers.v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  v[0].set(head.x, 0.5, head.z).project(cam);
  v[1].set(x, 0, z).project(cam); v[2].set(x, h, z).project(cam);
  if (v[1].z > 1 && v[2].z > 1) return false;
  const ax = v[1].x, ay = v[1].y, bx = v[2].x, by = v[2].y, px = v[0].x, py = v[0].y;
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1);
  const ex = ax + dx * t - px, ey = (ay + dy * t - py) / cam.aspect;
  const rr = (r / Math.max(d, 0.5)) / Math.tan(cam.fov * Math.PI / 360) + 0.13;   // object half-width + a margin around the head
  return ex * ex + ey * ey < rr * rr;
}

// geometry + material out of a glTF scene (all meshes, world transform baked)
function parts(THREE, asset) {
  const root = asset.scene || asset; root.updateMatrixWorld(true);
  const out = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    const m = o.material.clone(); m.flatShading = true;
    out.push({ name: o.name, geometry: g, material: m });
  });
  return out;
}
// one InstancedMesh per part; returns { meshes, set(i, matrix) }
function instanced(THREE, root, ps, n) {
  const meshes = ps.map(p => { const m = new THREE.InstancedMesh(p.geometry, p.material, n); m.frustumCulled = false; root.add(m); return m; });
  return {
    meshes,
    set(i, M) { for (const m of meshes) m.setMatrixAt(i, M); },
    dirty() { for (const m of meshes) m.instanceMatrix.needsUpdate = true; },
  };
}

// sway in world space (stalks and leaves share it, so leaves stay on their stalk)
function addSway(mat, U, amp) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 ip = vec2(0.0);
      #endif
      float hh = max(mvPosition.y, 0.0);
      float ph = ip.x * 0.37 + ip.y * 0.23;
      float k = hh * hh * ${amp.toFixed(5)};
      mvPosition.x += (sin(uTime * 1.05 + ph) + 0.4 * sin(uTime * 2.3 + ph * 2.1)) * k;
      mvPosition.z += (cos(uTime * 0.87 + ph * 1.3) + 0.4 * sin(uTime * 1.9 + ph)) * k * 0.8;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
}

// ------------------------------------------------------------------ build
function build(ctx) {
  const THREE = ctx.THREE, A = ctx.assets, R = rng(4956);
  const low = ctx.quality === 'low';
  const root = new THREE.Group(); root.name = 'verse2'; ctx.scene.add(root);
  const U = { time: { value: 0 }, beat: { value: 0 } };
  const S = { root, U, THREE, tweens: [], low };
  const segs = segments(ctx, 184, 232);
  const segsBamboo = segs.filter(s => s.b0 < 208);
  S.segs = segs;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler();
  S.tmp = { M, Q, P, SC, E };
  const uw = (x, z) => [(x + z) * S2, (z - x) * S2];
  const exitP = pt(ctx, B_EXIT), [uExit] = uw(exitP.x, exitP.z);
  const p0 = pt(ctx, 186), p1 = pt(ctx, 228);
  const cx = (p0.x + p1.x) / 2, cz = (p0.z + p1.z) / 2;
  S.center = { x: cx, z: cz };

  // ---------------- lights (use the engine's if given)
  if (ctx.lights && ctx.lights.key) S.lights = ctx.lights;
  else {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1), key = new THREE.DirectionalLight(0xffffff, 1);
    ctx.scene.add(hemi, key, key.target); S.lights = { key, hemi }; S.ownLights = [hemi, key];
  }
  S.colA = {}; S.colB = {};
  for (const k of ['sky', 'fog', 'key', 'hemiSky', 'hemiGround']) { S.colA[k] = new THREE.Color(BAMBOO[k]); S.colB[k] = new THREE.Color(NIGHT[k]); }
  S.col = new THREE.Color();
  if (!ctx.scene.fog || !ctx.scene.fog.isFogExp2) ctx.scene.fog = new THREE.FogExp2(BAMBOO.fog, BAMBOO.fogD);

  // ---------------- sky dome (dark green canopy glow -> flat purple + crimson night with stars)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uNight: { value: 0 }, uTime: U.time, uFog: { value: new THREE.Color(BAMBOO.fog) } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform float uNight; uniform float uTime; uniform vec3 uFog; varying vec3 vDir;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main(){
        float e = vDir.y;
        vec3 top = vec3(0.022,0.010,0.060), mid = vec3(0.075,0.020,0.095), hor = vec3(0.50,0.06,0.15);
        vec3 night = mix(hor, mid, smoothstep(0.0, 0.22, e));
        night = mix(night, top, smoothstep(0.18, 0.75, e));
        // flat crimson cloud bands near the horizon
        float az = atan(vDir.z, vDir.x);
        float band = smoothstep(0.035, 0.0, abs(e - 0.07 - 0.025 * sin(az * 3.0 + 1.3))) * (0.6 + 0.4 * sin(az * 7.0 + uTime * 0.05));
        float band2 = smoothstep(0.022, 0.0, abs(e - 0.16 - 0.03 * sin(az * 2.0 - 0.7))) * 0.6;
        night = mix(night, vec3(0.70,0.10,0.22), band * 0.55);
        night = mix(night, vec3(0.22,0.04,0.16), band2 * 0.6);
        // stars
        vec2 g = vec2(az * 60.0, e * 120.0); vec2 c = floor(g);
        float s = step(0.985, h(c)) * smoothstep(0.08, 0.3, e);
        float tw = 0.6 + 0.4 * sin(uTime * (1.5 + 3.0 * h(c + 7.0)) + h(c) * 30.0);
        night += vec3(0.95,0.92,1.0) * s * tw * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * 1.4;
        vec3 day = uFog * (0.9 + 0.35 * smoothstep(0.0, 0.6, e));
        gl_FragColor = vec4(mix(day, night, uNight), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  S.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMat); S.sky.frustumCulled = false; S.sky.renderOrder = -10;
  root.add(S.sky);

  // ---------------- water / ice (one shader: dappled light, ripples, road reflections, freeze front)
  const NSEG = 8, segA = [], segB = [];
  const roadSegs = segs.filter(s => s.b1 > B_START - 0.01 && s.b0 < B_END + 0.01);
  for (let i = 0; i < NSEG; i++) { segA.push(new THREE.Vector4()); segB.push(new THREE.Vector4(-1e3, -1e3, 0, 0)); }
  // per frame only the few segments whose reflection is showing go to the shader
  S.ghostSegs = roadSegs.map(s => { const b0 = Math.max(s.b0, B_START), b1 = Math.min(s.b1, B_END);
    return { s, b0, b1, from: b0 - LEAD(b0) - 3.3, to: b1 - LEAD(b1) + 0.5 }; }).filter(g => g.b1 > g.b0);
  S.segA = segA; S.segB = segB;
  S.rip = []; for (let i = 0; i < 16; i++) S.rip.push(new THREE.Vector4(0, 0, -1e3, 0));
  S.ripI = 0;
  const waterMat = new THREE.ShaderMaterial({
    transparent: false, fog: false,
    uniforms: {
      uTime: U.time, uBeat: U.beat, uNight: { value: 0 }, uFreeze: { value: new THREE.Vector3(0, 0, -1e3) },
      uSegA: { value: segA }, uSegB: { value: segB }, uSegN: { value: 0 },
      uRip: { value: S.rip }, uFogC: { value: new THREE.Color(BAMBOO.fog) }, uFogD: { value: BAMBOO.fogD },
      uCam: { value: new THREE.Vector3() }, uShaft: { value: [] }, uShaftN: { value: 0 },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uTime, uBeat, uNight, uFogD; uniform vec3 uFreeze, uFogC, uCam;
      uniform vec4 uSegA[${NSEG}]; uniform vec4 uSegB[${NSEG}]; uniform int uSegN; uniform vec4 uRip[16];
      uniform vec4 uShaft[8]; uniform int uShaftN;
      varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      vec2 vor(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
        for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 o = vec2(hash(i+g), hash(i+g+19.3));
          float d = length(g + o - f); if (d < d1){ d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        return vec2(d1, d2); }
      float lead(float b){ return b < 208.0 ? 4.0 : 2.0; }
      void main(){
        vec2 p = vW.xz; float t = uTime;
        vec3 V = uCam - vW; float dist = length(V); vec3 v = V / dist;
        float fres = pow(1.0 - clamp(v.y, 0.0, 1.0), 4.0);
        // ---- bamboo water: near-black green, sky sheen at grazing angles, dappled sun flecks
        vec2 dr = vec2(t * 0.11, t * 0.07);
        float n1 = noise(p * 0.42 + dr), n2 = noise(p * 1.25 - dr * 1.7 + 3.1);
        float fleck = smoothstep(0.74, 0.86, n1 * 0.65 + n2 * 0.45);
        float pool = 0.0;
        for (int i = 0; i < 8; i++){ if (i >= uShaftN) break; vec4 s = uShaft[i]; pool += s.w * smoothstep(s.z, 0.0, length(p - s.xy)); }
        vec3 water = vec3(0.010, 0.030, 0.022) + vec3(0.03, 0.07, 0.05) * fres;
        water += vec3(0.86, 0.92, 0.50) * fleck * (0.06 + 0.7 * pool) + vec3(0.9, 0.92, 0.55) * pool * 0.12;
        water += vec3(0.008, 0.016, 0.010) * sin(p.x * 0.9 + t * 1.3) * sin(p.y * 1.1 - t);
        // ---- ice: deep violet glass reflecting the crimson horizon, cracks and sparkles
        float fd = length(p - uFreeze.xy);
        float frozen = 1.0 - smoothstep(uFreeze.z - 6.0, uFreeze.z, fd);
        vec3 ice = vec3(0.0);
        if (frozen > 0.001) {
          vec2 vo = vor(p * 0.32); float crack = smoothstep(0.07, 0.0, vo.y - vo.x);
          vec2 vo2 = vor(p * 1.1 + 5.0); float crack2 = smoothstep(0.05, 0.0, vo2.y - vo2.x);
          ice = mix(vec3(0.018, 0.012, 0.050), vec3(0.32, 0.05, 0.14), fres * 0.6);
          ice += vec3(0.55, 0.72, 1.0) * (crack * 0.025 + crack2 * 0.025);
          vec2 sc = floor(p * 2.0); float sp = step(0.992, hash(sc)) * (0.5 + 0.5 * sin(t * 4.0 + hash(sc + 3.0) * 40.0));
          ice += vec3(0.9, 0.95, 1.0) * sp * 0.8;
        }
        float edge = smoothstep(4.0, 0.0, abs(fd - uFreeze.z + 1.5)) * step(0.0, uFreeze.z);
        vec3 col = mix(water, ice, frozen);
        col += vec3(0.75, 0.88, 1.0) * edge * 0.9;
        // ---- ripples (water) / rings of cold light (ice)
        float r = 0.0;
        for (int i = 0; i < 16; i++){ vec4 q = uRip[i]; float age = t - q.z; if (age < 0.0 || age > 1.8) continue;
          float rad = age * (5.0 + 2.0 * q.w); float d = length(p - q.xy);
          r += q.w * exp(-pow((d - rad) / 0.22, 2.0)) * (1.0 - age / 1.8) * (1.0 - age / 1.8) + q.w * exp(-pow((d - rad * 0.6) / 0.18, 2.0)) * 0.3 * (1.0 - age / 1.8); }
        col += mix(vec3(0.42, 0.55, 0.42), vec3(0.5, 0.75, 1.0) * 0.75, frozen) * r;
        // ---- the road's reflection, shown under the surface before each tile rises
        float g = 0.0;
        for (int i = 0; i < ${NSEG}; i++){ if (i >= uSegN) break;
          vec4 a = uSegA[i]; vec4 bb = uSegB[i];
          vec2 lo = min(a.xy, a.zw) - 1.0, hi = max(a.xy, a.zw) + 1.0;
          float wob = 0.18 * sin(p.x * 2.3 + t * 3.0) * sin(p.y * 2.1 - t * 2.4);
          vec2 q = max(lo - p, p - hi); float out_ = max(q.x, q.y) + wob;
          if (out_ > 0.6) continue;
          float L = length(a.zw - a.xy); float tt = L > 0.0 ? clamp(dot(p - a.xy, a.zw - a.xy) / (L * L), 0.0, 1.0) : 0.0;
          float pb = mix(bb.x, bb.y, tt); if (pb < bb.x - 0.01 || pb > bb.y + 0.01) continue;
          float rise = pb - lead(pb);
          float vis = smoothstep(rise - 3.2, rise - 2.0, uBeat) * (1.0 - smoothstep(rise - 0.1, rise + 0.4, uBeat));
          float band = smoothstep(0.6, -0.4, out_);
          float shimmer = 0.75 + 0.25 * sin(pb * 9.0 - t * 6.0);
          g = max(g, vis * band * shimmer);
        }
        col += mix(vec3(0.55, 0.85, 0.66), vec3(0.55, 0.78, 1.0), frozen) * g * 0.75;
        // ---- fog (matches the scene's FogExp2)
        float f = 1.0 - exp(-uFogD * uFogD * dist * dist);
        gl_FragColor = vec4(mix(col, uFogC, f), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  S.water = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), waterMat);
  S.water.rotation.x = -Math.PI / 2; S.water.position.set(cx, WATER_Y, cz);
  root.add(S.water);
  S.shaftU = []; for (let i = 0; i < 8; i++) S.shaftU.push(new THREE.Vector4()); waterMat.uniforms.uShaft.value = S.shaftU;

  // ---------------- road tiles (stone in the grove, ice brick under the cliff)
  const tiles = [];
  for (const s of roadSegs) {
    const b0 = Math.max(s.b0, B_START), b1 = Math.min(s.b1, B_END + 0.5);
    if (b1 - b0 < 1e-3) continue;
    const a = pt(ctx, b0), b = pt(ctx, b1), L = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(L / TILE)), dv = vec(s.dir);
    for (let k = 0; k < n; k++) {
      let s0 = (k / n) * L, s1 = ((k + 1) / n) * L;
      if (k === 0 && b0 > B_START) s0 -= ROAD_HALF;     // fill the corner square
      if (k === n - 1) s1 += ROAD_HALF;
      const mid = (s0 + s1) / 2, len = s1 - s0;
      const bt = b0 + (Math.max(0, s0) / L) * (b1 - b0);
      tiles.push({ x: a.x + dv.x * mid, z: a.z + dv.z * mid, sx: dv.x ? len - TILE_GAP : 2 * ROAD_HALF - TILE_GAP,
        sz: dv.z ? len - TILE_GAP : 2 * ROAD_HALF - TILE_GAP, rise: bt - LEAD(bt), ice: bt >= 207.9, seed: R() });
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, -0.5, 0);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9d4bd, roughness: 0.85, flatShading: true });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.3, emissive: 0x9fb8ff, emissiveIntensity: 0.55, flatShading: true });
  S.tiles = tiles;
  S.tileStone = new THREE.InstancedMesh(box, stoneMat, tiles.filter(t => !t.ice).length || 1);
  S.tileIce = new THREE.InstancedMesh(box, iceMat, tiles.filter(t => t.ice).length || 1);
  for (const m of [S.tileStone, S.tileIce]) { m.frustumCulled = false; root.add(m); }
  let ks = 0, ki = 0; for (const t of tiles) t.slot = t.ice ? ki++ : ks++;

  // ---------------- bamboo grove
  const stalkParts = parts(THREE, A.stalk), leafParts = parts(THREE, A.leaves);
  for (const p of stalkParts) addSway(p.material, U, 0.0011);
  for (const p of leafParts) { addSway(p.material, U, 0.0011); p.material.side = THREE.DoubleSide; }
  // Corridor only (docs/handoff.md 建模范围): everything stands within CW m of the road; beyond it the fog
  // and the sky take over. Mossy banks at different heights fill the water on both sides, the bamboo grows
  // on them, river stones sit in the water next to the road.
  const CW = 24;
  const pb0 = pt(ctx, 184);
  const [u0] = uw(pb0.x, pb0.z);
  const banks = [], rocks = [], near_ = [];
  const addStalk = (x, z, y) => near_.push({ x, z, y, s: 0.8 + R() * 0.5, r: 0.9 + R() * 0.55, rot: R() * 6.28, lx: (R() - 0.5) * 0.07, lz: (R() - 0.5) * 0.07 });
  for (let u = u0 - 8; u < uExit + 4; u += 4.6) {
    for (let w = -70; w <= 100; w += 4.6) {
      const ju = u + (R() - 0.5) * 2.4, jw = w + (R() - 0.5) * 2.4;
      const x = (ju - jw) * S2, z = (ju + jw) * S2;
      const nn = nearest(segsBamboo, x, z);
      if (nn.d > CW || ju > uExit - R() * 4) continue;
      const fx = 2.6 + R() * 2.8, fz = 2.6 + R() * 2.8, rr = Math.max(fx, fz) / 2;
      if (nn.d - rr < 1.9) {                    // too close to the road for a bank: a stone, or a lone stalk
        if (nn.d > 2.5 && R() < 0.4) rocks.push({ x, z, s: 0.9 + R() * 1.2, h: 0.22 + R() * 0.25, rot: R() * 6.28 });
        else if (nn.d > 2.6 && R() < 0.35) addStalk(x, z, WATER_Y);
        continue;
      }
      if (R() < 0.2) continue;                  // a patch of open water
      const top = 0.12 + R() * 0.5 + clamp((nn.d - 4) / 20, 0, 1) * 1.8;
      banks.push({ x, z, fx, fz, top, rot: R() * 6.28 });
      const nst = (low ? 1 : 1 + Math.floor(R() * 2.6));
      for (let k = 0; k < nst; k++) { const a = R() * 6.28, r = R() * rr * 0.55; addStalk(x + Math.cos(a) * r, z + Math.sin(a) * r, WATER_Y + top - 0.05); }
    }
  }
  const bankI = instanced(THREE, root, parts(THREE, A.bank), Math.max(1, banks.length));
  banks.forEach((b, i) => { E.set(0, b.rot, 0); Q.setFromEuler(E); M.compose(P.set(b.x, WATER_Y - 1.2, b.z), Q, SC.set(b.fx, b.top + 1.2, b.fz)); bankI.set(i, M); });
  bankI.dirty();
  const rockI = instanced(THREE, root, parts(THREE, A.rock), Math.max(1, rocks.length));
  rocks.forEach((r, i) => { E.set(0, r.rot, 0); Q.setFromEuler(E); M.compose(P.set(r.x, WATER_Y - 0.3, r.z), Q, SC.set(r.s, r.h + 0.3, r.s * 0.8)); rockI.set(i, M); });
  rockI.dirty();
  S.banks = banks; S.rocks = rocks; S.bankI = bankI; S.rockI = rockI;
  S.stalks = near_; S.stalkI = instanced(THREE, root, stalkParts, near_.length);
  for (const st of near_) Object.assign(st, { push: 0, kick: -9, part: 0, partDir: 0, partAt: 1e9 });
  near_.forEach((st, i) => setStalk(S, i));
  S.stalkI.dirty();
  // leaf sprays: 2-3 per near stalk, between 4.5 and 13 m
  const leavesArr = [];
  near_.forEach((st, i) => {
    const n = low ? 1 : 2 + (R() < 0.4 ? 1 : 0);
    for (let k = 0; k < n; k++) leavesArr.push({ i, y: 4.5 + R() * 8.5, rot: R() * 6.28, s: 1.0 + R() * 0.6 });
  });
  S.leaves = leavesArr; S.leafI = instanced(THREE, root, leafParts, leavesArr.length);
  leavesArr.forEach((l, k) => setLeaf(S, k));
  S.leafI.dirty();

  // ambient flowers (pads + white flowers) on the water
  const flParts = parts(THREE, A.flower);
  const amb = [];
  for (let k = 0; k < (low ? 70 : 130); k++) {
    for (let tries = 0; tries < 20; tries++) {
      const b = 186 + R() * (B_EXIT - 186), h = pt(ctx, b), a = R() * 6.28, r = 2.6 + R() * 16;
      const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (nearest(segsBamboo, x, z).d < 2.4) continue;
      amb.push({ x, z, s: 0.55 + R() * 0.7, rot: R() * 6.28, ph: R() * 6.28, bloom: R() < 0.55 }); break;
    }
  }
  S.amb = amb;
  S.ambPad = instanced(THREE, root, flParts.filter(p => p.name.startsWith('pad')), amb.length);
  S.ambFl = instanced(THREE, root, flParts.filter(p => !p.name.startsWith('pad')), amb.length);
  // response flowers (popped on taps)
  S.popPad = instanced(THREE, root, flParts.filter(p => p.name.startsWith('pad')).map(p => ({ ...p, material: p.material.clone() })), 24);
  S.popFl = instanced(THREE, root, flParts.filter(p => !p.name.startsWith('pad')).map(p => ({ ...p, material: p.material.clone() })), 24);
  S.pops = []; for (let i = 0; i < 24; i++) S.pops.push({ t0: -1e9, x: 0, z: 0, s: 1, rot: 0 });
  M.makeScale(0, 0, 0); for (let i = 0; i < 24; i++) { S.popPad.set(i, M); S.popFl.set(i, M); }
  for (const fl of S.popFl.meshes) if (fl.material.emissive && fl.material.name.includes('flower') && !fl.material.name.includes('heart')) fl.material.emissiveIntensity = 0.6;

  // ---------------- light shafts (crossed additive planes + a pool of light on the water)
  const shaftGeo = new THREE.PlaneGeometry(1, 1, 1, 1); shaftGeo.translate(0, 0.5, 0);
  const shaftMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uI: { value: 0.5 }, uC: { value: new THREE.Color(1.0, 0.93, 0.7) }, uFogD: { value: BAMBOO.fogD }, uCam: { value: new THREE.Vector3() } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uI, uFogD; uniform vec3 uC, uCam; varying vec2 vUv; varying vec3 vW;
      void main(){ float x = abs(vUv.x - 0.5) * 2.0; float a = pow(1.0 - x, 1.6) * smoothstep(0.0, 0.25, vUv.y) * (0.35 + 0.65 * vUv.y);
        float d = length(uCam - vW); float f = exp(-uFogD * uFogD * d * d * 0.6);
        gl_FragColor = vec4(uC * a * uI * f * 0.22, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mkShaft = (x, z, w, hgt, tilt, yaw) => {
    const g = new THREE.Group(); const m = shaftMat();
    for (let k = 0; k < 2; k++) { const q = new THREE.Mesh(shaftGeo, m); q.rotation.y = k * Math.PI / 2; q.scale.set(w, hgt, 1); g.add(q); }
    g.position.set(x, WATER_Y, z); g.rotation.set(0, yaw, tilt, 'YXZ');
    root.add(g); return { g, m, x, z, w, base: 0.5, flash: -1e9 };
  };
  S.shafts = [];
  for (let b = 188; b < B_EXIT - 1; b += 1.15) {
    const h = pt(ctx, b), a = R() * 6.28, r = 3.5 + R() * 9;
    const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
    if (nearest(segsBamboo, x, z).d < 2.0) continue;
    const sh = mkShaft(x, z, 1.6 + R() * 2.6, 24 + R() * 10, 0.22 + R() * 0.1, -0.6 + R() * 0.3);
    sh.base = 0.35 + R() * 0.45; sh.ph = R() * 6.28; S.shafts.push(sh);
  }
  S.tapShafts = [];
  for (let i = 0; i < 4; i++) { const sh = mkShaft(0, 0, 3.2, 30, 0.24, -0.45); sh.g.visible = false; sh.base = 0; S.tapShafts.push(sh); }
  S.tapShaftI = 0;

  // ---------------- ice corridor: blocks on both sides of the road, rising toward a jagged ice wall at the
  // corridor's edge (no far cliffs: docs/handoff.md 建模范围). Each piece glows on its own (aGlow).
  const ICE_COL = { shade: ['#4c55a6', '#262c78'], snow: ['#b9c3ec', '#6c8ad6'], ice: ['#7f92d8', '#6c8ad6'] };
  const segsIceAll = segments(ctx, 203, 242);
  const pI0 = pt(ctx, 205.2), [uI0] = uw(pI0.x, pI0.z);
  const pI1 = pt(ctx, 232), [uI1] = uw(pI1.x, pI1.z);
  const iceB = [], iceW = [];
  for (let u = uI0 - 2; u < uI1 + 8; u += 3.3) {
    for (let w = -90; w <= 70; w += 3.3) {
      const ju = u + (R() - 0.5) * 1.8, jw = w + (R() - 0.5) * 1.8;
      const x = (ju - jw) * S2, z = (ju + jw) * S2;
      const nn = nearest(segsIceAll, x, z);
      if (nn.d > CW + 2 || nn.beat < 205.6 || nn.d < 3.0) continue;
      const hp = pt(ctx, nn.beat), rot = Math.atan2(hp.x - x, hp.z - z);
      if (nn.d > 19) {                           // the corridor's outer edge: wall slabs
        if (R() < 0.45) iceW.push({ x, z, sx: 1.5 + R() * 1.0, sz: 1.2 + R() * 0.7, sy: 6 + R() * 8, rot: rot + (R() - 0.5) * 0.3 });
        continue;
      }
      if (R() < 0.14) continue;
      const t = clamp((nn.d - 3) / 16, 0, 1), foot = 1.9 + R() * 1.4 + t * 1.6;
      if (nn.d - foot * 0.55 < 2.6) continue;
      iceB.push({ x, z, sx: foot, sz: foot * (0.75 + R() * 0.5), sy: 0.35 + t * t * 6.5 + R() * (0.5 + t * 2.5), rot: rot + R() * 6.28 });
    }
  }
  const glowInst = (asset, n) => {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1); attr.setUsage(THREE.DynamicDrawUsage);
    const meshes = parts(THREE, asset).map(p => {
      const g = p.geometry; g.setAttribute('aGlow', attr);
      const m = p.material, key = Object.keys(ICE_COL).find(k => (m.name || '').includes(k)) || 'ice';
      m.color.set(ICE_COL[key][0]); m.emissive = new THREE.Color(ICE_COL[key][1]); m.emissiveIntensity = key === 'shade' ? 0.6 : 1; m.roughness = 0.35;
      m.onBeforeCompile = sh => {
        sh.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGlow = aGlow;');
        sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vGlow;');
      };
      m.customProgramCacheKey = () => 'verse2-glow';
      const im = new THREE.InstancedMesh(g, m, Math.max(1, n)); im.frustumCulled = false; root.add(im); return im;
    });
    return { meshes, attr, set(i, Mx) { for (const m of meshes) m.setMatrixAt(i, Mx); }, dirty() { for (const m of meshes) m.instanceMatrix.needsUpdate = true; } };
  };
  S.iceBI = glowInst(A.block, iceB.length); S.iceWI = glowInst(A.wall, iceW.length);
  S.ice = [...iceB.map((o, i) => ({ ...o, inst: S.iceBI, i })), ...iceW.map((o, i) => ({ ...o, inst: S.iceWI, i }))];
  for (const o of S.ice) Object.assign(o, { flash: -1e9, sweepAt: 1e9, hide: 0 });
  S.ice.forEach(o => setIce(S, o));
  S.iceBI.dirty(); S.iceWI.dirty();

  // ambient crystals on the ice
  const shParts = parts(THREE, A.shard);
  const ambS = [];
  for (let k = 0; k < (low ? 36 : 64); k++) {
    for (let tries = 0; tries < 20; tries++) {
      const b = 206 + R() * 22, h = pt(ctx, b), a = R() * 6.28, r = 4 + R() * 24;
      const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (nearest(segs, x, z).d < 3.2) continue;
      ambS.push({ x, z, s: 0.5 + R() * 1.6, rot: R() * 6.28, lean: (R() - 0.5) * 0.4 }); break;
    }
  }
  S.ambS = ambS; S.ambSI = instanced(THREE, root, shParts.map(p => ({ ...p, material: p.material.clone() })), ambS.length);
  for (const m of S.ambSI.meshes) { if (!(m.material.name || '').endsWith('_glow')) m.material.color.set('#aebff2'); m.material.emissiveIntensity = (m.material.name || '').endsWith('_glow') ? 0.35 : 0; m.visible = false; }
  ambS.forEach((a, i) => { E.set(a.lean, a.rot, 0); Q.setFromEuler(E); M.compose(P.set(a.x, WATER_Y, a.z), Q, SC.setScalar(a.s)); S.ambSI.set(i, M); });
  S.ambSI.dirty();
  // response crystals: separate meshes so each can glow on its own
  S.shards = [];
  for (let i = 0; i < 22; i++) {
    const g = new THREE.Group(); const mats = [];
    for (const p of shParts) { const m = p.material.clone(); if (!(m.name || '').endsWith('_glow')) m.color.set('#aebff2'); mats.push(m); g.add(new THREE.Mesh(p.geometry, m)); }
    g.visible = false; root.add(g); S.shards.push({ g, mats, t0: -1e9, s: 1, x: 0, z: 0 });
  }
  S.shardI = 0;

  // ---------------- particles: falling leaves (grove) and drifting ice dust (night)
  const NP = low ? 220 : 420;
  const pg = new THREE.BufferGeometry();
  const seeds = new Float32Array(NP * 4); for (let i = 0; i < NP * 4; i++) seeds[i] = R();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: U.time, uNight: { value: 0 }, uC: { value: new THREE.Vector3() }, uPx: { value: 600 } },
    vertexShader: `attribute vec4 aSeed; uniform float uTime, uNight, uPx; uniform vec3 uC; varying float vA; varying float vLeaf;
      void main(){
        vec3 box = vec3(56.0, 16.0, 56.0);
        float leaf = step(0.5, aSeed.w); vLeaf = leaf;
        float fall = leaf * (1.0 - uNight) ;
        vec3 p = aSeed.xyz * box;
        p.y += mix(uTime * 0.35, -uTime * (0.9 + aSeed.x * 0.6), leaf);
        p.x += sin(uTime * (0.7 + aSeed.y) + aSeed.z * 20.0) * (0.8 + leaf);
        p.z += uTime * 0.3 * leaf + cos(uTime * 0.6 + aSeed.x * 17.0) * 0.6;
        p = mod(p - (uC - box * 0.5), box) + (uC - box * 0.5);
        p.y = mod(aSeed.y * box.y + mix(uTime * 0.35, -uTime * (0.9 + aSeed.x * 0.6), leaf), box.y) - 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float show = mix(uNight, 1.0 - uNight, leaf);
        vA = show * smoothstep(60.0, 8.0, -mv.z) * smoothstep(0.5, 3.0, -mv.z);
        gl_PointSize = uPx * mix(0.09, 0.16, leaf) / -mv.z;
      }`,
    fragmentShader: `uniform float uTime; varying float vA; varying float vLeaf;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q * vec2(1.0, mix(1.0, 2.2, vLeaf)));
        float a = smoothstep(0.5, 0.15, d) * vA; if (a < 0.01) discard;
        vec3 c = mix(vec3(0.85, 0.92, 1.0) * 1.6, vec3(0.55, 0.66, 0.28), vLeaf);
        gl_FragColor = vec4(c, a * mix(0.85, 0.9, vLeaf));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  S.parts = new THREE.Points(pg, pm); S.parts.frustumCulled = false; root.add(S.parts);

  S.lastBeat = -1e9; S.parted = false; S.freezeC = null; S.cliffSwept = false;
  // compile every shader now, so the ice (first seen in bar 52) does not stall the frame it appears
  if (ctx.renderer && ctx.camera) {
    const hidden = []; root.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { ctx.renderer.compile(ctx.scene, ctx.camera); } catch (e) { /* engine may not allow it here */ }
    for (const o of hidden) o.visible = false;
  }
  return S;
}

function setIce(S, o) {
  const { M, Q, P, SC, E } = S.tmp;
  E.set(0, o.rot, 0); Q.setFromEuler(E);
  M.compose(P.set(o.x, WATER_Y - 0.4, o.z), Q, SC.set(o.sx, Math.max(1e-3, (o.sy + 0.4) * (1 - o.hide)), o.sz));
  o.inst.set(o.i, M);
}
function setStalk(S, i) {
  const { M, Q, P, SC, E } = S.tmp, st = S.stalks[i];
  const sink = 1 - st.push;                                   // pushed stalks fold flat out of the shot
  const kick = st.kick > -5 ? Math.sin(st.kick * 14) * Math.exp(-st.kick * 3.5) * 0.06 : 0;
  E.set(st.lx + kick, st.rot, st.lz);
  Q.setFromEuler(E);
  // partDir leans the stalk sideways away from the path (rotate around the axis along the path)
  if (st.part > 0) { const q2 = new S.THREE.Quaternion().setFromAxisAngle(st.partAxis, st.part * 0.75); Q.premultiply(q2); }
  M.compose(P.set(st.x, st.y ?? WATER_Y, st.z), Q, SC.set(st.r * Math.max(sink, 0.001), st.s * Math.max(sink, 0.001), st.r * Math.max(sink, 0.001)));
  S.stalkI.set(i, M);
}
function setLeaf(S, k) {
  const { M, Q, P, SC, E } = S.tmp, l = S.leaves[k], st = S.stalks[l.i];
  const sink = Math.max((1 - st.push) * (l.near ?? 1), 0.001);
  // follow the stalk's lean (part) roughly: rotate the attach point
  let x = st.x, y = l.y * st.s, z = st.z;
  if (st.part > 0) { const v = new S.THREE.Vector3(0, y, 0).applyAxisAngle(st.partAxis, st.part * 0.75); x += v.x; y = v.y; z += v.z; }
  E.set(0, l.rot, 0); Q.setFromEuler(E);
  M.compose(P.set(x, (st.y ?? WATER_Y) + y * sink, z), Q, SC.setScalar(l.s * sink));
  S.leafI.set(k, M);
}

// ------------------------------------------------------------------ taps
function classify(b) {
  const bar = Math.floor(b / 4) + 1, bi = b - (bar - 1) * 4 + 1;
  if (FIRST.some(f => near(f, b, 0.12))) return 'big';
  if (near(b, 203.75, 0.12)) return 'exit';
  if ([201, 201.25, 209, 209.25, 217, 217.25].some(f => near(f, b, 0.08))) return 'mid';
  if (bi >= 4) return 'mid';
  return 'small';
}
function onTap(S, ctx, tap) {
  const THREE = S.THREE, b = tap.beat;
  const sec = tap.sec ?? b * 0.6;
  const dOut = tap.dir ? vec(tap.dir) : vec(dirAt(ctx, b + 0.02));
  const dIn = tap.dir ? vec(other(tap.dir)) : vec(dirAt(ctx, b - 0.02));
  const x = tap.x ?? pt(ctx, b).x, z = tap.z ?? pt(ctx, b).z;
  const ox = x + (dIn.x - dOut.x) * 2.7, oz = z + (dIn.z - dOut.z) * 2.7;     // outside of the turn
  const kind = classify(b);
  const ice = b >= 207.5;
  // ripple / ring of light
  const amp = kind === 'big' || kind === 'exit' ? 1.6 : kind === 'mid' ? 1.15 : 0.9;
  ripple(S, x, z, S.U.time.value, amp * (ice ? 1.2 : 1));
  if (!ice) {
    // a white flower opens outside the corner (bursts: two, side by side)
    const p = S.pops[S.popI = ((S.popI ?? -1) + 1) % S.pops.length];
    Object.assign(p, { t0: S.U.beat.value, x: ox, z: oz, s: kind === 'big' ? 1.9 : 1.45, rot: Math.random() * 6.28, b });
    if (kind === 'big') {
      const sh = S.tapShafts[S.tapShaftI = (S.tapShaftI + 1) % S.tapShafts.length];
      sh.g.position.set(ox - dIn.x * 0.6, WATER_Y, oz - dIn.z * 0.6); sh.g.visible = true; sh.flash = S.U.beat.value; sh.x = sh.g.position.x; sh.z = sh.g.position.z;
    }
    if (kind === 'mid' || kind === 'big') {
      // the nearest stalk outside the corner shakes, leaves fall
      let best = -1, bd = 1e9;
      S.stalks.forEach((st, i) => { const d = (st.x - ox) ** 2 + (st.z - oz) ** 2; if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && bd < 120) S.stalks[best].kick = 0;
    }
    if (kind === 'exit') partGrove(S, ctx, b);
  } else {
    const k = S.shards[S.shardI = (S.shardI + 1) % S.shards.length];
    let s = kind === 'big' ? 3.0 : kind === 'mid' ? 1.6 : 1.1;
    if (near(b, 209, 0.08) || near(b, 217, 0.08)) s = 1.7;
    if (near(b, 209.25, 0.08) || near(b, 217.25, 0.08)) s = 2.3;
    Object.assign(k, { t0: S.U.beat.value, x: ox, z: oz, s, rot: Math.random() * 6.28 });
    k.g.position.set(ox, WATER_Y, oz); k.g.rotation.y = k.rot; k.g.visible = true;
    if (kind === 'big' || near(b, 219.67, 0.1)) {
      // the ice around the corner lights up, rippling outward from it
      const many = near(b, 216.75, 0.1) || near(b, 219.67, 0.1);
      const byD = S.ice.map(o => ({ o, d: Math.hypot(o.x - x, o.z - z) })).filter(e => e.d < (many ? 22 : 15)).sort((a, b2) => a.d - b2.d);
      byD.slice(0, many ? 24 : 12).forEach(e => { e.o.flash = S.U.beat.value + e.d * 0.025; });
    }
  }
}
function ripple(S, x, z, t, amp) { const r = S.rip[S.ripI = (S.ripI + 1) % S.rip.length]; r.set(x, z, t, amp); }

function partGrove(S, ctx, b) {
  if (S.parted) return; S.parted = true;
  const THREE = S.THREE;
  const a = pt(ctx, b), e = pt(ctx, B_EXIT + 0.5);
  S.stalks.forEach(st => {
    const n = nearest(S.segs, st.x, st.z);
    if (n.beat < b - 0.3 || n.d > 11) return;
    const p = pt(ctx, n.beat), dx = st.x - p.x, dz = st.z - p.z, L = Math.hypot(dx, dz) || 1;
    // lean away from the path: rotate around the horizontal axis perpendicular to (dx, dz)
    st.partAxis = new THREE.Vector3(dz / L, 0, -dx / L);
    st.partAt = b + (n.beat - b) * 0.12 + Math.random() * 0.15;
    st.partAmt = 0.55 + 0.45 * (1 - n.d / 11);
  });
}

// ------------------------------------------------------------------ every frame
function update(S, ctx, beat, dt) {
  const THREE = S.THREE, U = S.U;
  U.beat.value = beat;
  const t = beat * 0.6; U.time.value = t;
  const cam = ctx.camera;
  const head = pt(ctx, clamp(beat, 180, 240));
  if (!S.parted && beat > 204.1) partGrove(S, ctx, 203.75);

  // ---- light and colour: grove -> night
  const n = smooth((beat - NIGHT0) / (NIGHT1 - NIGHT0));
  S.night = n;
  const C = S.col, A = S.colA, B = S.colB, L = S.lights;
  if (ctx.scene.fog) { ctx.scene.fog.color.copy(A.fog).lerp(B.fog, n); ctx.scene.fog.density = lerp(BAMBOO.fogD, NIGHT.fogD, n); }
  if (ctx.scene.background && ctx.scene.background.isColor) ctx.scene.background.copy(A.sky).lerp(B.sky, n);
  L.key.color.copy(A.key).lerp(B.key, n); L.key.intensity = lerp(BAMBOO.keyI, NIGHT.keyI, n);
  L.hemi.color.copy(A.hemiSky).lerp(B.hemiSky, n); L.hemi.groundColor.copy(A.hemiGround).lerp(B.hemiGround, n);
  L.hemi.intensity = lerp(BAMBOO.hemiI, NIGHT.hemiI, n);
  if (S.ownLights || ctx.lightsFollow !== false) {
    // key from high above the canopy in the grove, low and from ahead at night (rims the cliffs)
    const el = lerp(1.25, 0.42, n), az = lerp(-0.4, 0.95, n);
    L.key.position.set(head.x + Math.cos(az) * Math.cos(el) * 60, Math.sin(el) * 60, head.z + Math.sin(az) * Math.cos(el) * 60);
    L.key.target.position.set(head.x, 0, head.z); L.key.target.updateMatrixWorld();
  }
  const fogC = ctx.scene.fog ? ctx.scene.fog.color : A.fog, fogD = ctx.scene.fog ? ctx.scene.fog.density : BAMBOO.fogD;
  const sky = S.sky.material.uniforms; sky.uNight.value = n; sky.uFog.value.copy(fogC);
  if (cam) S.sky.position.copy(cam.position);
  const wu = S.water.material.uniforms;
  wu.uNight.value = n; wu.uFogC.value.copy(fogC); wu.uFogD.value = fogD; if (cam) wu.uCam.value.copy(cam.position);
  // freeze front from the head
  if (beat >= FREEZE_AT) {
    if (!S.freezeC) S.freezeC = pt(ctx, FREEZE_AT);
    wu.uFreeze.value.set(S.freezeC.x, S.freezeC.z, (beat - FREEZE_AT) * 34);
  } else { S.freezeC = null; wu.uFreeze.value.set(0, 0, -1e3); }
  { let k = 0;
    for (const g of S.ghostSegs) { if (k >= S.segA.length) break; if (beat < g.from || beat > g.to) continue;
      S.segA[k].set(g.s.x0, g.s.z0, g.s.x1, g.s.z1); S.segB[k].set(g.b0, g.b1, 0, 0); k++; }
    wu.uSegN.value = k; }
  // ambient ripples from falling drops (grove only)
  if (n < 0.6 && Math.floor(t * 3.2) !== S.dropT) { S.dropT = Math.floor(t * 3.2);
    const a = Math.random() * 6.28, r = 3 + Math.random() * 14; ripple(S, head.x + Math.cos(a) * r + 6, head.z + Math.sin(a) * r + 6, t, 0.16); }

  // ---- road tiles surface out of their reflection
  const { M, Q, P, SC } = S.tmp;
  Q.identity();
  for (const tl of S.tiles) {
    const k = (beat - tl.rise) / 0.55;
    const mesh = tl.ice ? S.tileIce : S.tileStone;
    if (k <= 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(tl.slot, M); continue; }
    const e = backOut(k, 2.2);
    const y = lerp(-1.6, 0, e) + (k > 1 ? 0 : 0);
    const sx = lerp(0.6, 1, clamp(k * 1.6, 0, 1));
    M.compose(P.set(tl.x, y, tl.z), Q, SC.set(tl.sx * sx, SLAB, tl.sz * sx));
    mesh.setMatrixAt(tl.slot, M);
  }
  S.tileStone.instanceMatrix.needsUpdate = true; S.tileIce.instanceMatrix.needsUpdate = true;
  S.tileStone.visible = beat < 212; S.tileIce.visible = beat > 202;

  // ---- grove: keep stalks off the camera-to-head line, shake, part
  const groveOn = n < 0.999 || beat < 209;
  for (const m of [...S.stalkI.meshes, ...S.leafI.meshes, ...S.bankI.meshes, ...S.rockI.meshes]) m.visible = groveOn;
  if (groveOn) {
    let dirty = false;
    const cx = cam ? cam.position.x : head.x, cz = cam ? cam.position.z : head.z, cy = cam ? cam.position.y : 3;
    for (let i = 0; i < S.stalks.length; i++) {
      const st = S.stalks[i];
      let want = 0;
      const dd = (st.x - head.x) ** 2 + (st.z - head.z) ** 2;
      if (dd < 900 && cam) {
        if (covers(THREE, cam, head, st.x, st.z, 15 * st.s, 0.3 * st.r)) want = 1;
        // also very close to the lens: fold away so the near plane never cuts a stalk
        if ((st.x - cx) ** 2 + (st.z - cz) ** 2 < 2.6 * 2.6 && 15 * st.s > cy - 3) want = 1;
      }
      const np = want ? Math.min(1, st.push + dt * 9) : Math.max(0, st.push - dt * 3);
      let ch = np !== st.push; st.push = np;
      if (st.kick > -5) { st.kick += dt; ch = true; if (st.kick > 1.6) st.kick = -9; }
      if (st.partAxis && beat >= st.partAt) {
        const k = clamp((beat - st.partAt) / 0.8, 0, 1), v = backOut(k, 1.4) * st.partAmt;
        if (Math.abs(v - st.part) > 1e-4) { st.part = v; ch = true; }
      }
      if (ch) { setStalk(S, i); dirty = true; st.leafDirty = true; }
    }
    // leaves right next to the lens (the top-down camera sits at canopy height) shrink away
    if (cam) {
      const cp = cam.position;
      for (let k = 0; k < S.leaves.length; k++) {
        const l = S.leaves[k], st = S.stalks[l.i];
        const d = Math.hypot(st.x - cp.x, l.y * st.s + WATER_Y - cp.y, st.z - cp.z);
        const f = smooth((d - 8) / 8);
        if (Math.abs(f - (l.near ?? 1)) > 0.01) { l.near = f; st.leafDirty = true; dirty = true; }
      }
    }
    if (dirty) {
      S.stalkI.dirty();
      for (let k = 0; k < S.leaves.length; k++) if (S.stalks[S.leaves[k].i].leafDirty) setLeaf(S, k);
      for (const st of S.stalks) st.leafDirty = false;
      S.leafI.dirty();
    }
  }

  // ---- flowers: ambient bob, response pops
  const { E } = S.tmp;
  if (n < 0.999) {
    S.amb.forEach((f, i) => {
      const bob = Math.sin(t * 1.3 + f.ph) * 0.04;
      E.set(Math.sin(t * 0.9 + f.ph) * 0.05, f.rot + Math.sin(t * 0.2 + f.ph) * 0.2, 0); Q.setFromEuler(E);
      M.compose(P.set(f.x, WATER_Y + 0.02 + bob, f.z), Q, SC.setScalar(f.s)); S.ambPad.set(i, M);
      M.compose(P.set(f.x, WATER_Y + 0.02 + bob, f.z), Q, SC.setScalar(f.bloom ? f.s * 0.9 : 0)); S.ambFl.set(i, M);
    });
    S.ambPad.dirty(); S.ambFl.dirty();
  }
  for (const m of [...S.ambPad.meshes, ...S.ambFl.meshes, ...S.popPad.meshes, ...S.popFl.meshes]) m.visible = n < 0.999;
  S.pops.forEach((p, i) => {
    const age = (beat - p.t0) * 0.6;                           // seconds
    if (age < 0 || age > 60) { M.makeScale(0, 0, 0); S.popPad.set(i, M); S.popFl.set(i, M); return; }
    const kp = backOut(age / 0.22, 2.4), kf = backOut((age - 0.05) / 0.28, 2.6);
    E.set(0, p.rot + age * 0.05, 0); Q.setFromEuler(E);
    const bob = Math.sin(t * 1.3 + i) * 0.04;
    M.compose(P.set(p.x, WATER_Y + 0.03 + bob, p.z), Q, SC.setScalar(Math.max(1e-3, p.s * kp))); S.popPad.set(i, M);
    M.compose(P.set(p.x, WATER_Y + 0.03 + bob, p.z), Q, SC.set(p.s * kf, p.s * Math.max(1e-3, kf) * (1 + 0.25 * Math.exp(-age * 5)), p.s * kf)); S.popFl.set(i, M);
  });
  S.popPad.dirty(); S.popFl.dirty();

  // ---- shafts: breathe; tap shafts flash then settle
  let ns = 0;
  const camP = cam ? cam.position : null;
  const fade = 1 - n;
  for (const sh of S.shafts) {
    const v = sh.base * (0.75 + 0.25 * Math.sin(t * 0.5 + sh.ph)) * fade;
    sh.m.uniforms.uI.value = v; sh.m.uniforms.uFogD.value = fogD; if (camP) sh.m.uniforms.uCam.value.copy(camP);
    sh.g.visible = v > 0.01;
  }
  // the 8 shafts nearest the head light pools on the water
  const pools = S.shafts.map(sh => ({ sh, d: (sh.x - head.x) ** 2 + (sh.z - head.z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, 5);
  for (const sh of S.tapShafts) {
    const age = beat - sh.flash;
    if (age < 0 || age > 40) continue;
    const v = (age < 0.25 ? lerp(0, 3.2, backOut(age / 0.25)) : lerp(0.9, 3.2, Math.exp(-(age - 0.25) * 1.6))) * fade;
    sh.m.uniforms.uI.value = v; sh.m.uniforms.uFogD.value = fogD; if (camP) sh.m.uniforms.uCam.value.copy(camP);
    sh.g.visible = v > 0.01;
    if (ns < 3) S.shaftU[ns++].set(sh.x, sh.z, 2.6, v * 0.5);
  }
  for (const o of pools) { if (ns >= 8) break; S.shaftU[ns++].set(o.sh.x, o.sh.z, o.sh.w * 1.2, o.sh.m.uniforms.uI.value * 0.6); }
  wu.uShaftN.value = ns;

  // ---- ice corridor: appears with the night, a sweep of light when the ice arrives, flashes on taps,
  // and any piece that would cover the head sinks for a moment
  const iceOn = beat > 203;
  for (const m of [...S.iceBI.meshes, ...S.iceWI.meshes]) m.visible = iceOn;
  for (const m of S.ambSI.meshes) m.visible = beat > 205.5;
  if (iceOn) {
    if (!S.cliffSwept && beat >= 206.6 && S.freezeC) {
      S.cliffSwept = true;
      for (const o of S.ice) o.sweepAt = 206.6 + Math.hypot(o.x - S.freezeC.x, o.z - S.freezeC.z) / 34;
    }
    let moved = false;
    for (const o of S.ice) {
      const sw = beat - o.sweepAt, fl = beat - o.flash;
      let g = 0.1 + 0.12 * n;
      if (sw > 0) g += 1.1 * Math.exp(-sw * 1.4) * smooth(sw / 0.15);
      if (fl > 0) g += 1.5 * Math.exp(-fl * 1.8) * smooth(fl / 0.12);
      o.inst.attr.array[o.i] = g;
      if (cam && (o.x - head.x) ** 2 + (o.z - head.z) ** 2 < 1200) {
        const want = covers(THREE, cam, head, o.x, o.z, o.sy, 0.5 * Math.max(o.sx, o.sz)) ? 1 : 0;
        const hd = want ? Math.min(1, o.hide + dt * 16) : Math.max(0, o.hide - dt * 2);
        if (hd !== o.hide) { o.hide = hd; setIce(S, o); moved = true; }
      }
    }
    S.iceBI.attr.needsUpdate = true; S.iceWI.attr.needsUpdate = true;
    if (moved) { S.iceBI.dirty(); S.iceWI.dirty(); }
  }
  // ---- ambient crystals also sink while they would cover the head
  if (beat > 205.5 && cam) {
    let ch = false;
    S.ambS.forEach((a, i) => {
      const want = covers(THREE, cam, head, a.x, a.z, 2.6 * a.s, 0.7 * a.s) ? 1 : 0;
      const h = want ? Math.min(1, (a.hide || 0) + dt * 16) : Math.max(0, (a.hide || 0) - dt * 2);
      if (h === (a.hide || 0)) return; a.hide = h; ch = true;
      E.set(a.lean, a.rot, 0); Q.setFromEuler(E); M.compose(P.set(a.x, WATER_Y, a.z), Q, SC.set(a.s, a.s * Math.max(1e-3, 1 - h), a.s)); S.ambSI.set(i, M);
    });
    if (ch) S.ambSI.dirty();
  }
  // ---- crystals grow on taps
  for (const k of S.shards) {
    if (!k.g.visible) continue;
    const age = (beat - k.t0) * 0.6;
    const gy = backOut(age / 0.26, 2.0), gx = lerp(0.45, 1, clamp(age / 0.2, 0, 1));
    k.g.scale.set(k.s * gx, Math.max(1e-3, k.s * gy), k.s * gx);
    const glow = 0.5 + 3.5 * Math.exp(-age * 2.2);
    for (const m of k.mats) m.emissiveIntensity = (m.name || '').endsWith('_glow') ? glow : 0;
    if (cam) {   // never between the lens and the head: it sinks back into the ice while it would be
      const want = covers(THREE, cam, head, k.x, k.z, 2.6 * k.s, 0.7 * k.s) ? 1 : 0;
      k.hide = want ? Math.min(1, (k.hide || 0) + dt * 16) : Math.max(0, (k.hide || 0) - dt * 2);
      if (k.hide > 0) k.g.scale.y *= Math.max(1e-3, 1 - k.hide);
    }
  }

  // ---- particles follow the head
  const pu = S.parts.material.uniforms; pu.uNight.value = n; pu.uC.value.set(head.x, 0, head.z);
  if (ctx.renderer) pu.uPx.value = ctx.renderer.domElement.height * 0.9;
  S.lastBeat = beat;
}

// ------------------------------------------------------------------ camera
// Camera rule (docs/handoff.md "镜头角度规则"): top-down by default (about 50 degrees down, 30+ m of road
// ahead visible); special angles only in the two tap-free runs, and back to top-down one beat before the
// next tap: bar 52 (last tap 203.75, next 208.75) and bar 56 (last tap 219.67, next 224.08).
const TOP = (yaw = 0) => [15.5, 13, yaw, 6, 56];
const KEYS = [
  // beat, height, distance, yaw(deg), pitch(deg), fov
  [186, ...TOP()],
  [203.9, ...TOP()],
  [204.7, 2.4, 11, 6, 6, 60],        // memory point: dive down through the parting grove to the water
  [205.9, 1.2, 14, 16, 7, 62],       // out of the grove: at water level, looking up at the night and the cliffs
  [206.7, 1.6, 14.5, 22, 7, 62],
  [207.4, ...TOP(18)],               // top-down again before bar 53's first tap (208.75)
  [211.8, ...TOP(22)],
  [212.6, ...TOP(-14)],
  [219.8, ...TOP(-14)],
  [220.6, 1.6, 16, -18, 7, 62],      // bar 56 (no taps): low, the night sky between the cliffs
  [222.2, 1.8, 16, -14, 7, 62],
  [223.0, ...TOP()],                 // top-down again a beat before bar 57's first tap (224.08)
  [228, ...TOP()],
];
function cameraHint(ctx, beat) {
  let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < beat) i++;
  const a = KEYS[i - 1], b = KEYS[i];
  const k = smooth((beat - a[0]) / (b[0] - a[0] || 1));
  const v = j => lerp(a[j], b[j], k);
  return { height: v(1), distance: v(2), yaw: v(3), pitch: v(4), fov: v(5) };
}
