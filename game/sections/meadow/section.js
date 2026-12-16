// Shelter · Drop 2 "meadow" (bars 33-48, beats 128..192; bar 32 = beats 124..128 is the tap-free run-up).
// Storyboard: docs/storyboard/meadow.html. Engine interface: docs/handoff.md "引擎接口".
//
// One response language: WIND. Every tap is a gust; what it blows changes with the four phrases:
//   bars 33-36 grass  : grass waves roll out from the corner, flowers pop, petals fly downwind
//   bars 37-40 pillar : the meadow collapses at bar 37, the road stands on stone pillars over a 75 m chasm
//   bars 41-44 tree   : the giant tree with the swing; crown shakes, leaves fly, the swing is pushed
//   bars 45-48 tear   : the picture tears (look().tear), grass patches turn black and white, glitch blocks rise
//
// Everything that moves is a pure function of the beat plus the beats of the taps heard so far, so a
// respawn (rewind) or a seek just works. Judging stays flat at y = 0 (road top); heights are scenery only.
// The section draws its own road (road: 'hidden' tells the engine not to draw one).

const SPB = 0.6;                         // seconds per beat (100 BPM)
const B_START = 128, B_END = 192;        // bar 33 downbeat .. bar 49 downbeat
const B_CLIFF = 143.6, B_HILL = 159.6;   // chasm from here (bar 36 end) to here (bar 41 downbeat)
const VALLEY = -75;
const H = Math.SQRT1_2;
const RUN_BARS = new Set([36, 40, 44, 48]);

const PAL = {                            // defaults; ctx.palette overrides by key
  sky: '#4a7fd6', skyHigh: '#2f62c0', horizon: '#8fb2e6', fog: '#8fb2e6', key: '#fff1da',
  pal_grass: '#8cc23c', grass_a: '#6fb030', grass_b: '#bce85a', grass_c: '#d8e070', grass_valley: '#4f8a2a',
  earth: '#6e5a40', pal_stone: '#cfc6b4', pal_stone_dark: '#9c927f', pal_moss: '#86b43c',
  pal_petal: '#fbfaf2', pal_petal_yellow: '#ffd64a', pal_flower_eye: '#f2b21c', pal_stem: '#6e9b34',
  pal_bark: '#6b5444', pal_bark_dark: '#4d3c31', pal_leaf: '#3f7a35', pal_leaf_light: '#79b046',
  pal_grass_top: '#8cc23c', pal_earth: '#7a5c3e', pal_path: '#d9c9a3',
  pal_road: '#f3ecdc', pal_road_side: '#cfc4ae',
};

// ---------------------------------------------------------------- small math
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOutBack = (t, s = 1.7) => { t = clamp(t, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
const pulse = (t, dur) => (t < 0 || t > dur) ? 0 : Math.sin(Math.PI * t / dur);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy) * 2 - 1; }
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 - 3) * 0.28 + vnoise(x * 4.3 - 11, y * 4.3 + 5) * 0.17;

// Which kind of tap this is (same rules as the storyboard generator).
function classify(b) {
  const bar = Math.floor(b / 4) + 1, pos = Math.round((b - (bar - 1) * 4) * 1000) / 1000;
  const phase = bar <= 36 ? 'grass' : bar <= 40 ? 'pillar' : bar <= 44 ? 'tree' : 'tear';
  if (RUN_BARS.has(bar) && [0, 1, 2, 3].includes(pos)) return { bar, phase, kind: 'run', n: pos + 1 };
  if (pos === 0) return { bar, phase, kind: 'down', n: 0 };
  if (pos === 0.75 || pos === 1) return { bar, phase, kind: 'pair1', n: 0 };
  if (pos === 1.25) return { bar, phase, kind: 'pair2', n: 0 };
  if (pos >= 1.5 && pos < 2.5) return { bar, phase, kind: 'small', n: 0 };
  return { bar, phase, kind: 'pickup', n: 0 };
}
const STRENGTH = { down: 1, pair1: 0.55, pair2: 0.55, small: 0.35, pickup: -0.3, run: 0.65 };

// ---------------------------------------------------------------- shaders: wind for grass/flowers, patches for all ground
const N_GUST = 8, N_TEAR = 8;
function makeUniforms(THREE) {
  return {
    uTime: { value: 0 }, uWind: { value: new THREE.Vector2(0.92, 0.38) },
    uGust: { value: Array.from({ length: N_GUST }, () => new THREE.Vector4(0, 0, -999, 0)) },
    uTear: { value: Array.from({ length: N_TEAR }, () => new THREE.Vector4(0, 0, -999, 0)) },
  };
}
const GLSL_COMMON = /* glsl */`
uniform float uTime; uniform vec2 uWind; uniform vec4 uGust[${N_GUST}]; uniform vec4 uTear[${N_TEAR}];
varying vec3 vWPos; varying float vK; varying float vLit;
`;
function patchMaterial(mat, U, { sway = 0, height = 0.7, fall = false, bob = false } = {}) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = GLSL_COMMON + (fall ? 'attribute float aFall;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', /* glsl */`
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelMatrix * mvPosition;          // world
      vK = clamp(position.y / ${height.toFixed(3)}, 0.0, 1.0);
      vLit = 0.0;
      ${sway ? `
      float k2 = vK * vK;
      vec2 wp = mvPosition.xz;
      float band = pow(max(0.0, sin(dot(wp, uWind) * 0.045 - uTime * 1.7 + 0.6 * sin(wp.x * 0.01))), 5.0);
      vec2 off = uWind * (0.10 + 0.07 * sin(uTime * 2.3 + dot(wp, vec2(0.21, 0.17))) + 0.32 * band);
      vLit += band * 0.55;
      for (int i = 0; i < ${N_GUST}; i++) {
        vec4 g = uGust[i]; float age = uTime - g.z;
        if (age < 0.0 || age > 6.0) continue;
        vec2 d = wp - g.xy; float r = length(d) + 1e-3;
        float speed = abs(g.w) > 1.5 ? 34.0 : 15.0;
        float front = age * speed;
        float wv = exp(-pow((r - front) / (3.0 + age * 1.5), 2.0)) * g.w * exp(-age * (abs(g.w) > 1.5 ? 0.35 : 0.9));
        if (g.w < 0.0) wv = exp(-r * r / 30.0) * g.w * pulse01(age, 0.45);
        off += d / r * wv * 0.75;
        vLit += abs(wv) * 0.9;
      }
      mvPosition.xz += off * k2 * ${sway.toFixed(3)};
      mvPosition.y -= length(off) * k2 * 0.25 * ${sway.toFixed(3)};` : ''}
      ${bob ? `{                                       // ground blocks: a ring wave lifts and lights them from each tap
        #ifdef USE_INSTANCING
          vec3 ctr = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 ctr = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float lift = 0.0;
        for (int i = 0; i < ${N_GUST}; i++) {
          vec4 g = uGust[i]; float age = uTime - g.z;
          if (age < 0.0 || age > 5.0 || g.w <= 0.0) continue;
          float r = length(ctr.xz - g.xy), front = age * (g.w > 1.5 ? 30.0 : 16.0);
          lift += exp(-pow((r - front) / 2.6, 2.0)) * min(g.w, 1.6) * exp(-age * (g.w > 1.5 ? 0.45 : 1.1));
        }
        mvPosition.y += lift * 0.4; vLit = lift;
      }` : ''}
      ${fall ? `{ float fa = uTime - aFall; if (fa > 0.0) mvPosition.y -= 12.5 * fa * fa; }` : ''}
      vWPos = mvPosition.xyz;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`)
      .replace('void main() {', 'float pulse01(float t, float d) { return (t < 0.0 || t > d) ? 0.0 : sin(3.14159 * t / d); }\nvoid main() {');
    sh.fragmentShader = GLSL_COMMON + sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`
      #include <color_fragment>
      ${bob ? `diffuseColor.rgb += vec3(0.30, 0.27, 0.06) * clamp(vLit, 0.0, 1.2) * step(0.97, vK);` : ''}
      ${sway ? `diffuseColor.rgb *= mix(0.66, 1.1, vK);
      diffuseColor.rgb += vec3(0.30, 0.26, 0.02) * clamp(vLit, 0.0, 1.2) * vK;` : ''}
      float tm = 0.0;
      for (int i = 0; i < ${N_TEAR}; i++) {
        vec4 t = uTear[i]; float age = uTime - t.z;
        if (age < 0.0) continue;
        float r = t.w * clamp(age / 0.25, 0.0, 1.0);
        vec2 q = floor(vWPos.xz * 1.1) / 1.1;            // blocky edge
        float d = length(q - t.xy) + 2.0 * fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453) - 1.0;
        tm = max(tm, step(d, r));
      }
      if (tm > 0.0) {
        float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float bw = step(0.34, l + 0.08 * sin(vWPos.x * 3.1 + vWPos.z * 2.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03 + 0.9 * bw), tm);
      }`);
  };
  mat.customProgramCacheKey = () => `meadow2-${sway}-${height}-${fall}-${bob}`;
  return mat;
}

// ---------------------------------------------------------------- particles (petals, leaves, dust, glitch squares)
const P_MAX = 2400;
function makeParticles(THREE, U) {
  const g = new THREE.BufferGeometry();
  const A = (n) => new THREE.BufferAttribute(new Float32Array(P_MAX * n), n);
  const at = { aOrigin: A(3), aVel: A(3), aT0: A(1), aLife: A(1), aSeed: A(1), aColor: A(3), aSize: A(1), aKind: A(1) };
  at.aT0.array.fill(-1e6);
  for (const [k, v] of Object.entries(at)) { v.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, v); }
  g.setAttribute('position', A(3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.uTime, uWind: U.uWind, uScale: { value: 800 } },
    vertexShader: /* glsl */`
      uniform float uTime, uScale; uniform vec2 uWind;
      attribute vec3 aOrigin, aVel, aColor; attribute float aT0, aLife, aSeed, aSize, aKind;
      varying vec3 vC; varying float vA, vRot, vKind;
      void main() {
        float age = uTime - aT0;
        if (age < 0.0 || age > aLife) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        float drag = aKind > 2.5 ? 2.5 : 0.9;
        vec3 p = aOrigin + aVel * (1.0 - exp(-drag * age)) / drag;
        float windK = aKind > 1.5 && aKind < 2.5 ? 0.0 : (aKind > 2.5 ? 2.0 : 6.5);
        p.xz += uWind * windK * age;
        float grav = aKind > 1.5 && aKind < 2.5 ? 0.0 : (aKind > 2.5 ? -0.4 : 0.55);
        p.y -= grav * age * age;
        if (aKind < 1.5) { p.x += sin(age * 4.0 + aSeed * 30.0) * 0.5; p.z += cos(age * 3.3 + aSeed * 21.0) * 0.5; p.y += sin(age * 5.0 + aSeed * 9.0) * 0.25; }
        if (aKind > 1.5 && aKind < 2.5) { p.x += (floor(fract(aSeed * 7.0 + floor(age * 12.0) * 0.37) * 3.0) - 1.0) * 0.35; }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / -mv.z, 0.0, 90.0);
        vC = aColor; vKind = aKind; vRot = aSeed * 6.28 + age * (1.5 + aSeed * 3.0);
        float fin = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(aLife * 0.7, aLife, age));
        vA = aKind > 2.5 ? fin * 0.55 : fin;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying float vA, vRot, vKind;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        if (vKind > 1.5 && vKind < 2.5) { gl_FragColor = vec4(vC, vA); return; }       // glitch square
        float c = cos(vRot), s = sin(vRot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
        float e = vKind > 2.5 ? length(q) * 2.0 : (vKind > 0.5 ? length(q * vec2(1.0, 2.6)) * 2.0 : length(q * vec2(1.0, 1.7)) * 2.0);
        if (e > 1.0) discard;
        float a = vKind > 2.5 ? (1.0 - e) * vA : vA;
        gl_FragColor = vec4(vC * (vKind > 2.5 ? 1.0 : 0.92 + 0.08 * (1.0 - e)), a);
      }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5;
  let head = 0;
  const C = new THREE.Color();
  function spawn(o) {
    const i = head; head = (head + 1) % P_MAX;
    at.aOrigin.setXYZ(i, o.x, o.y, o.z); at.aVel.setXYZ(i, o.vx || 0, o.vy || 0, o.vz || 0);
    at.aT0.setX(i, o.t0); at.aLife.setX(i, o.life); at.aSeed.setX(i, o.seed);
    C.set(o.color); at.aColor.setXYZ(i, C.r, C.g, C.b); at.aSize.setX(i, o.size); at.aKind.setX(i, o.kind);
    for (const v of Object.values(at)) v.needsUpdate = true;
  }
  function clearAfter(t) { const a = at.aT0.array; for (let i = 0; i < P_MAX; i++) if (a[i] > t) a[i] = -1e6; at.aT0.needsUpdate = true; }
  return { pts, spawn, clearAfter, mat };
}

// ---------------------------------------------------------------- asset helpers
function rootOf(a) { return (a && a.scene) || a; }
function meshesUnder(obj) { const out = []; obj && obj.traverse(o => { if (o.isMesh) out.push(o); }); return out; }
// Geometry of one named node, baked into node space, split by material: [{ geo, matName }]
function partsOf(THREE, asset, name) {
  const root = rootOf(asset); root.updateMatrixWorld(true);
  const node = name ? root.getObjectByName(name) : root;
  if (!node) throw new Error('meadow: missing node ' + name);
  const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
  return meshesUnder(node).map(m => {
    const geo = m.geometry.clone(); geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    return { geo, matName: m.material.name };
  });
}

// ---------------------------------------------------------------- the section
let S = null;

const section = {
  id: 'drop2', bars: [33, 48], scene: 'meadow',
  assets: {
    grass: 'art/models/meadow2_grass.glb', flower: 'art/models/meadow2_flower.glb', pillar: 'art/models/meadow2_pillar.glb',
    tree: 'art/models/meadow2_tree.glb', rock: 'art/models/meadow2_rock.glb',
    block: 'art/models/meadow2_block.glb', block_stone: 'art/models/meadow2_block_stone.glb',
    tree_round: 'art/models/meadow2_tree_round.glb', tree_tall: 'art/models/meadow2_tree_tall.glb', bush: 'art/models/meadow2_bush.glb',
  },
  road: 'hidden',                      // the section draws its own road (stone slabs; pillar tops over the chasm)
  palette: { sky: '#4a7fd6', fog: '#8fb2e6', key: '#fff1da', hemiSky: '#7fa8e8', hemiGround: '#5a7a30' },

  build(ctx) {
    const THREE = ctx.THREE;
    const pal = Object.assign({}, PAL, ctx.palette || {});
    const col = k => new THREE.Color(pal[k]);
    const U = makeUniforms(THREE);
    const group = new THREE.Group(); group.name = 'meadow2'; ctx.scene.add(group);
    const disposables = [];
    const keep = x => (disposables.push(x), x);
    const lambert = (k, extra = {}) => keep(new THREE.MeshLambertMaterial(Object.assign({ color: col(k), flatShading: true }, extra)));
    const R = rng(20261215);

    // ------------------------------------------------ path helpers
    const P = b => { const p = ctx.path.pointAt(b); return Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z }; };
    const corners = ctx.path.corners.map(c => Array.isArray(c) ? { beat: c[0], x: c[1], z: c[2] } : c)
      .filter(c => c.beat > 108 && c.beat < 204);
    const poly = [{ beat: 108, ...P(108) }, ...corners, { beat: 204, ...P(204) }];
    const taps = corners.filter(c => c.beat >= B_START && c.beat < B_END).map((c, i, arr) => {
      const prev = poly[poly.indexOf(c) - 1], next = poly[poly.indexOf(c) + 1];
      const din = norm2(c.x - prev.x, c.z - prev.z), dout = norm2(next.x - c.x, next.z - c.z);
      return Object.assign({ beat: c.beat, x: c.x, z: c.z, i, din, dout,
        outer: norm2(din.x - dout.x, din.z - dout.z), inner: norm2(dout.x - din.x, dout.z - din.z) }, classify(c.beat));
    });
    function norm2(x, z) { const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; }
    function nearest(x, z) {                          // distance to the path, its beat and side (+1 camera side = +w)
      let best = 1e9, bb = 0, side = 1;
      for (let i = 1; i < poly.length; i++) {
        const a = poly[i - 1], b = poly[i];
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L2, 0, 1);
        const px = a.x + dx * t, pz = a.z + dz * t, d = Math.hypot(x - px, z - pz);
        if (d < best) { best = d; bb = lerp(a.beat, b.beat, t); side = ((z - x) - (pz - px)) >= 0 ? 1 : -1; }
      }
      return { d: best, b: bb, side };
    }
    const uOf = (x, z) => (x + z) * H, wOf = (x, z) => (z - x) * H;
    const W = { x: -H, z: H };                        // +w (camera side)
    const p144 = P(144), p165 = P(165.5);
    const treePos = { x: p165.x - W.x * 13, z: p165.z - W.z * 13 };   // beside the road, far side (top of the screen)

    // ------------------------------------------------ the corridor: ground blocks along the road (docs/handoff.md "建模范围")
    // One screen wide, stepped up and down; the road is cut through it. Past the corridor the fog / sky colour takes over.
    const valleyB = b => smooth(B_CLIFF - 0.2, B_CLIFF + 0.15, b) * (1 - smooth(B_HILL - 0.15, B_HILL + 0.2, b));
    const fallAt = (x, z) => 144 + Math.hypot(x - p144.x, z - p144.z) / 40 / SPB + 0.35 * hash2(Math.floor(x / 7), Math.floor(z / 7));
    const CELL = 3, CORRIDOR = ctx.quality === 'low' ? 21 : 25;
    function groundTop(x, z, n) {                     // top of the ground block here (quantised terraces)
      if (n.d < 2.3) return -0.36;                     // the cut for the road
      const k = Math.floor(x / CELL) * 7 + Math.floor(z / CELL) * 13;
      let h;
      if (n.side < 0) h = -0.4 + 0.2 * Math.max(0, n.d - 3.5) + 1.6 * fbm(x * 0.05, z * 0.05);   // far side climbs (frames the top of the screen)
      else h = -0.4 - 0.18 * Math.max(0, n.d - 5) + 0.9 * fbm(x * 0.06, z * 0.06);              // camera side steps down (never hides the line)
      if (n.d < 5) h = Math.min(h, n.side < 0 ? 0.8 : 0.2);
      const tdx = x - treePos.x, tdz = z - treePos.z;
      h += 2.2 * Math.exp(-(tdx * tdx + tdz * tdz) / (2 * 9 * 9));                              // the swing tree's knoll
      h = Math.round(h / 0.6) * 0.6 + (hash2(k, 5) < 0.18 ? 0.6 : 0);
      return Math.max(-6, Math.min(5.4, h));
    }
    const cells = new Map();                           // "ix,iz" -> cell
    {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const p of poly) if (p.beat >= 112 && p.beat <= 200) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      for (let ix = Math.floor((x0 - CORRIDOR) / CELL); ix <= Math.ceil((x1 + CORRIDOR) / CELL); ix++)
        for (let iz = Math.floor((z0 - CORRIDOR) / CELL); iz <= Math.ceil((z1 + CORRIDOR) / CELL); iz++) {
          const x = (ix + 0.5) * CELL, z = (iz + 0.5) * CELL, n = nearest(x, z);
          if (n.d > (n.side < 0 ? CORRIDOR + 8 : CORRIDOR) || n.b < 114 || n.b > 198) continue;
          const top = groundTop(x, z, n), chasm = valleyB(n.b) > 0.5;
          const h = hash2(ix, iz);
          cells.set(ix + ',' + iz, { ix, iz, x, z, n, top, chasm, fall: chasm ? fallAt(x, z) : 1e6,
            stone: n.d > 2.3 && !chasm && h < 0.02, shade: fbm(x * 0.035 + 4, z * 0.035) });
        }
    }
    const cellAt = (x, z) => cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL));
    function heightAt(x, z) { const c = cellAt(x, z); return { h: c ? c.top : -6, c }; }
    const blockMeshes = [];
    {
      const parts = { grass: partsOf(THREE, ctx.assets.block, 'meadow2_block'), stone: partsOf(THREE, ctx.assets.block_stone, 'meadow2_block_stone') };
      const mats = {};
      const bmat = k => mats[k] || (mats[k] = patchMaterial(lambert(k, k === 'pal_grass_top' ? { color: 0xffffff } : {}), U, { bob: true, height: 6, fall: true }));
      const shades = [col('grass_a'), col('pal_grass_top'), col('grass_b')];
      const buckets = new Map();
      for (const c of cells.values()) { const key = Math.floor((c.n.b - 112) / 6) + (c.stone ? 's' : 'g');
        if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(c); }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(CELL, 1, CELL);
      for (const [key, list] of buckets) {
        const kind = key.endsWith('s') ? 'stone' : 'grass';
        for (const part of parts[kind]) {
          const geo = keep(part.geo.clone()), fallA = new Float32Array(list.length);
          const im = new THREE.InstancedMesh(geo, bmat(part.matName in pal ? part.matName : 'pal_grass_top'), list.length);
          list.forEach((c, i) => { m.compose(v.set(c.x, c.top - 6, c.z), q, sc); im.setMatrixAt(i, m); fallA[i] = c.fall * SPB;
            if (part.matName === 'pal_grass_top') im.setColorAt(i, c.n.d < 2.3 ? col('pal_path') : shades[c.shade > 0.28 ? 2 : c.shade > -0.12 ? 1 : 0]); });
          geo.setAttribute('aFall', new THREE.InstancedBufferAttribute(fallA, 1));
          im.computeBoundingSphere(); im.boundingSphere.radius += 8;
          im.receiveShadow = true; im.castShadow = false; im.name = 'meadow2_ground'; group.add(im); blockMeshes.push(im);
        }
      }
    }

    // ------------------------------------------------ sky dome (cobalt to pale horizon)
    {
      const c = { x: (poly[0].x + poly.at(-1).x) / 2, z: (poly[0].z + poly.at(-1).z) / 2 };
      const mat = keep(new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: col('skyHigh') }, mid: { value: col('sky') }, hor: { value: col('horizon') }, uDim: { value: 0 } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top, mid, hor; uniform float uDim; varying vec3 vP;
          void main(){ float y = vP.y; vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, y)); c = mix(c, top, smoothstep(0.22, 0.75, y));
            c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * 0.6, uDim); gl_FragColor = vec4(c, 1.0); }`,
      }));
      const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(5000, 32, 16)), mat);
      sky.position.set(c.x, 0, c.z); sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky);
      S_sky = mat;
    }

    // ------------------------------------------------ road slabs (instanced boxes, one per segment)
    const slabGeo = keep(new THREE.BoxGeometry(1, 1, 1));
    {
      const cTop = col('pal_road'), cSide = col('pal_road_side');
      const pos = slabGeo.attributes.position, nrm = slabGeo.attributes.normal, cs = [];
      for (let i = 0; i < pos.count; i++) { const c = nrm.getY(i) > 0.5 ? cTop : cSide; cs.push(c.r, c.g, c.b); }
      slabGeo.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    }
    const segs = [];
    for (let i = 1; i < poly.length; i++) {
      const a = poly[i - 1], b = poly[i];
      if (b.beat < 112 || a.beat > 200) continue;
      segs.push({ a, b, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, sx: Math.abs(b.x - a.x) + 2, sz: Math.abs(b.z - a.z) + 2,
        rise: (b.beat >= 152 && b.beat < B_HILL) ? b.beat - 4 : null });
    }
    const slabMat = keep(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const slabs = new THREE.InstancedMesh(slabGeo, slabMat, segs.length);
    slabs.castShadow = true; slabs.receiveShadow = true; slabs.name = 'meadow2_road';
    slabs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    slabs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(segs.length * 3).fill(1), 3);
    group.add(slabs);

    // ------------------------------------------------ pillars: under the road over the chasm, decor in the chasm, the four of bar 36
    const pillarParts = partsOf(THREE, ctx.assets.pillar, 'meadow2_pillar');
    const pillarMats = pillarParts.map(p => lambert(p.matName in pal ? p.matName : 'pal_stone'));
    const pillarList = [];
    const addPillar = (x, z, top, r, opts = {}) => pillarList.push(Object.assign({ x, z, top, r, rot: R() * 6.28, sy: (top - VALLEY + 6) / 40.35, tap: null }, opts));
    for (const c of corners) if (c.beat >= 144 && c.beat < B_HILL)
      addPillar(c.x, c.z, -0.36, 0.86, { corner: c.beat, rise: c.beat >= 152 ? c.beat - 4 : null });
    for (const s of segs) {                           // long spans get a slimmer middle pillar
      if (s.a.beat < 143.9 || s.b.beat > B_HILL) continue;
      const L = Math.max(s.sx, s.sz) - 2;
      if (L > 8.5) addPillar(s.x, s.z, -0.36, 0.62, { rise: s.rise, corner: s.b.beat });
    }
    for (let k = 0; k < 4; k++) {                     // bar 36: four pillars break out of the meadow ahead, taller each time
      const p = P(146 + k * 2.2);
      addPillar(p.x - W.x * (9 + k * 3), p.z - W.z * (9 + k * 3), 1.6 + k * 1.5, 0.95 + k * 0.06, { run36: 140 + k });
    }
    {                                                 // decor pillars down in the chasm (some rise on pickups)
      const rr = rng(77); let made = 0, tries = 0;
      while (made < 9 && tries++ < 4000) {
        const b = lerp(B_CLIFF + 1, B_HILL - 1, rr()), p = P(b), side = rr() < 0.7 ? -1 : 1, off = lerp(7, 20, rr());
        const x = p.x + W.x * off * side + (rr() - 0.5) * 6, z = p.z + W.z * off * side + (rr() - 0.5) * 6;
        const n = nearest(x, z); if (n.d < 6.5 || valleyB(n.b) < 0.9 || n.d > 20 || (n.side > 0 && n.d < 12)) continue;
        addPillar(x, z, lerp(-30, -3, rr() ** 1.5), lerp(0.7, 1.25, rr()), { decor: true });
        made++;
      }
    }
    const pillarIM = pillarParts.map((p, i) => {
      const im = new THREE.InstancedMesh(keep(p.geo), pillarMats[i], pillarList.length);
      im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);   // 63 pillars: no shadow pass (triangle budget)
      im.frustumCulled = false; group.add(im); return im;
    });
    // which decor pillars answer the pickups of bars 37-40: the nearest unclaimed one ahead
    const decor = pillarList.filter(p => p.decor);
    for (const t of taps) if (t.phase === 'pillar' && t.kind === 'pickup') {
      let best = null, bd = 1e9;
      for (const p of decor) if (!p.pick) { const d = Math.hypot(p.x - (t.x + t.dout.x * 14), p.z - (t.z + t.dout.z * 14)); if (d < bd) { bd = d; best = p; } }
      if (best) { best.pick = t.i; best.top0 = best.top; best.top = Math.min(-1, best.top + 12); best.sy = (best.top - VALLEY + 6) / 40.35; }
    }

    // ------------------------------------------------ the giant tree with the swing
    const treeRoot = new THREE.Group(); treeRoot.name = 'meadow2_tree';
    const treeH = heightAt(treePos.x, treePos.z).h;
    treeRoot.position.set(treePos.x, treeH - 0.3, treePos.z);
    treeRoot.rotation.y = Math.atan2(-W.z, W.x);      // local +X (the swing branch) points to the road
    treeRoot.scale.setScalar(0.48);
    const treeNodes = {};
    for (const name of ['tree_trunk', 'tree_crown', 'tree_swing']) {
      const node = rootOf(ctx.assets.tree).getObjectByName(name);
      const holder = new THREE.Group(); holder.position.copy(node.position); holder.quaternion.copy(node.quaternion);
      for (const p of partsOf(THREE, ctx.assets.tree, name)) {
        const k = p.matName in pal ? p.matName : 'pal_leaf';
        const m = new THREE.Mesh(keep(p.geo), lambert(k, name === 'tree_crown' ? { emissive: col(k), emissiveIntensity: 0.28 } : {}));
        m.castShadow = true; m.receiveShadow = name !== 'tree_crown'; holder.add(m);
      }
      treeRoot.add(holder); treeNodes[name] = holder;
    }
    group.add(treeRoot);

    // ------------------------------------------------ trees and bushes in the corridor (big ones close to the camera make the line small)
    const plants = { tree_round: [], tree_tall: [], bush: [] };
    {
      for (const c of cells.values()) {
        const h = hash2(c.ix * 3 + 1, c.iz * 5 + 2), d = c.n.d;
        if (c.chasm || d < 3.4) continue;
        const r = hash2(c.ix + 77, c.iz - 31);
        const spot = { x: c.x + (r - 0.5) * 1.6, y: c.top, z: c.z + (hash2(c.iz, c.ix + 9) - 0.5) * 1.6, rot: r * 6.28, fall: c.fall * SPB };
        if (Math.hypot(spot.x - treePos.x, spot.z - treePos.z) < 13) { if (h < 0.08) plants.bush.push(Object.assign(spot, { s: lerp(0.9, 1.4, r) })); continue; }
        if (d > 8 && h < (c.n.side < 0 ? 0.06 : 0.035)) {
          const tall = c.n.side < 0 && r < 0.45;                               // tall ones only on the far side
          plants[tall ? 'tree_tall' : 'tree_round'].push(Object.assign(spot, { s: c.n.side < 0 ? lerp(1.1, 1.7, r) : lerp(0.9, 1.15, r) }));
        } else if (d < 9 && h < 0.05) plants.bush.push(Object.assign(spot, { s: lerp(0.7, 1.3, r) }));
      }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
      for (const [name, list] of Object.entries(plants)) {
        if (!list.length) continue;
        for (const part of partsOf(THREE, ctx.assets[name], 'meadow2_' + name)) {
          const geo = keep(part.geo), fallA = new Float32Array(list.length);
          const im = new THREE.InstancedMesh(geo, patchMaterial(lambert(part.matName in pal ? part.matName : 'pal_leaf'), U, { fall: true }), list.length);
          list.forEach((t, i) => { e.set(0, t.rot, 0); q.setFromEuler(e); m.compose(v.set(t.x, t.y, t.z), q, sv.setScalar(t.s)); im.setMatrixAt(i, m); fallA[i] = t.fall; });
          geo.setAttribute('aFall', new THREE.InstancedBufferAttribute(fallA, 1));
          im.castShadow = name !== 'bush'; im.receiveShadow = true; im.name = 'meadow2_' + name; group.add(im);
        }
      }
    }

    // ------------------------------------------------ grass, static flowers
    const grassParts = partsOf(THREE, ctx.assets.grass, 'meadow2_grass');
    const grassGeo = keep(grassParts[0].geo);
    { const n = grassGeo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
    const flowerParts = partsOf(THREE, ctx.assets.flower, 'meadow2_flower');
    const grassSpots = [], flowerSpots = [], lidDust = [];
    {
      const rr = rng(4242);
      let tries = 0;
      const want = ctx.quality === 'low' ? 1200 : 2000;
      while (grassSpots.length < want && tries++ < want * 8) {
        const b = lerp(114, 198, rr()), p = P(b);
        const off = lerp(-11, 11, rr());
        const x = p.x + W.x * off + (rr() - 0.5) * 6, z = p.z + W.z * off + (rr() - 0.5) * 6;
        const c = cellAt(x, z);
        if (!c || c.n.d < 2.4 || c.stone) continue;
        const fall = c.chasm ? c.fall * SPB : 1e6;
        grassSpots.push({ b, x, y: c.top - 0.02, z, s: lerp(0.8, 1.3, rr()), r: rr() * 6.28, fall });
        if (c.chasm && rr() < 0.12) lidDust.push({ x, y: c.top, z, fall: c.fall });
        if (rr() < 0.12) flowerSpots.push({ x: x + 0.3, y: c.top, z: z + 0.2, s: lerp(1.0, 1.6, rr()), r: rr() * 6.28, yellow: rr() < 0.3, fall });
      }
    }
    const grassMat = patchMaterial(lambert('pal_grass', { flatShading: false }), U, { sway: 1, height: 0.7, fall: true });
    grassMat.side = THREE.DoubleSide;
    const grassBuckets = new Map(), grassMeshes = [];
    grassSpots.forEach(g => { const k = Math.floor((g.b - 112) / 6); if (!grassBuckets.has(k)) grassBuckets.set(k, []); grassBuckets.get(k).push(g); });
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      for (const list of grassBuckets.values()) {
        const geo = keep(grassGeo.clone()), fallA = new Float32Array(list.length);
        const im = new THREE.InstancedMesh(geo, grassMat, list.length);
        list.forEach((g, i) => { e.set(0, g.r, 0); q.setFromEuler(e); m.compose(v.set(g.x, g.y, g.z), q, s.set(g.s, g.s * lerp(0.85, 1.25, hash2(i, 3)), g.s)); im.setMatrixAt(i, m); fallA[i] = g.fall; });
        geo.setAttribute('aFall', new THREE.InstancedBufferAttribute(fallA, 1));
        im.computeBoundingSphere(); im.boundingSphere.radius += 3;
        im.receiveShadow = true; im.name = 'meadow2_grass'; group.add(im); grassMeshes.push(im);
      }
    }

    const flowerMats = {};
    const fmat = k => flowerMats[k] || (flowerMats[k] = patchMaterial(lambert(k, { flatShading: false, side: THREE.DoubleSide }), U, { sway: 0.8, height: 0.45, fall: true }));
    function flowerInstanced(count) {
      return flowerParts.map(p => {
        const geo = p.geo.clone(); keep(geo);
        geo.setAttribute('aFall', new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1e6), 1));
        const im = new THREE.InstancedMesh(geo, fmat(p.matName in pal ? p.matName : 'pal_petal'), count);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; group.add(im); return im;
      });
    }
    const petalIndex = flowerParts.findIndex(p => p.matName === 'pal_petal');
    const staticFlowers = flowerInstanced(flowerSpots.length);
    {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      const cw = col('pal_petal'), cy = col('pal_petal_yellow');
      flowerSpots.forEach((f, i) => { e.set(0, f.r, 0); q.setFromEuler(e); m.compose(v.set(f.x, f.y, f.z), q, s.setScalar(f.s));
        for (const im of staticFlowers) { im.setMatrixAt(i, m); im.geometry.attributes.aFall.array[i] = f.fall; }
        if (petalIndex >= 0) staticFlowers[petalIndex].setColorAt(i, f.yellow ? cy : cw); });
    }

    // pop flowers: clusters at the tap corners of the grass and tree phrases, and four rings under the tree (bar 44)
    const pops = [];
    {
      const rr = rng(99);
      for (const t of taps) {
        if (t.phase !== 'grass' && t.phase !== 'tree') continue;
        if (t.kind === 'run' && t.phase === 'grass') continue;
        const n = t.kind === 'down' ? 11 : t.kind === 'pair1' || t.kind === 'pair2' ? 6 : t.kind === 'small' ? 3 : t.kind === 'run' ? 0 : 0;
        const dir = t.kind === 'pair2' ? t.inner : t.outer;
        for (let k = 0; k < n; k++) {
          const dist = lerp(1.9, t.kind === 'down' ? 5.5 : 3.6, rr()), spread = (rr() - 0.5) * 2.4;
          const x = t.x + dir.x * dist + dir.z * spread, z = t.z + dir.z * dist - dir.x * spread;
          if (nearest(x, z).d < 1.35) continue;
          pops.push({ x, z, y: heightAt(x, z).h, tap: t.i, delay: k * 0.035 + rr() * 0.05, s: lerp(1.1, 2.0, rr()),
            yellow: t.kind === 'pair2' ? rr() < 0.8 : rr() < 0.15 });
        }
      }
      const runT = taps.filter(t => t.phase === 'tree' && t.kind === 'run');
      runT.forEach((t, ri) => {
        const rad = 7 + ri * 4.5, n = 14 + ri * 7;
        for (let k = 0; k < n; k++) {
          const a = (k + rr() * 0.6) / n * Math.PI * 2, x = treePos.x + Math.cos(a) * rad, z = treePos.z + Math.sin(a) * rad;
          if (nearest(x, z).d < 1.4) continue;
          pops.push({ x, z, y: heightAt(x, z).h, tap: t.i, delay: (a / 6.283) * 0.12, s: lerp(1.6, 2.6, rr()), yellow: ri % 2 === 1 });
        }
      });
    }
    const popIM = flowerInstanced(Math.max(1, pops.length));
    {
      const cw = col('pal_petal'), cy = col('pal_petal_yellow');
      const m = new THREE.Matrix4().makeScale(0, 0, 0);
      pops.forEach((f, i) => { for (const im of popIM) im.setMatrixAt(i, m); if (petalIndex >= 0) popIM[petalIndex].setColorAt(i, f.yellow ? cy : cw); });
    }

    // ------------------------------------------------ rocks (debris) and glitch blocks
    const rockParts = partsOf(THREE, ctx.assets.rock, 'meadow2_rock');
    const ROCKS = 220;
    const rockIM = rockParts.map(p => { const im = new THREE.InstancedMesh(keep(p.geo), lambert(p.matName in pal ? p.matName : 'pal_stone'), ROCKS);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = true; im.frustumCulled = false; im.count = 0; group.add(im); return im; });
    const BLOCKS = 160;
    const blockIM = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), BLOCKS);
    blockIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); blockIM.frustumCulled = false; blockIM.count = 0;
    blockIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BLOCKS * 3), 3);
    group.add(blockIM);

    const parts = makeParticles(THREE, U); group.add(parts.pts); keep(parts.pts.geometry); keep(parts.mat);

    S = { ctx, THREE, group, U, disposables, pal, col, taps, corners, poly, P, W, nearest, heightAt, segs, slabs, pillarList, pillarIM,
      lidDust, grassMeshes, blockMeshes, treeRoot, treeNodes, treePos, pops, popIM, rockIM, blockIM, parts,
      fired: [], rocks: [], blocks: [], gusts: [], tears: [], lastBeat: -1e9, ambientNext: 0, sky: S_sky,
      M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), V: new THREE.Vector3(), SC: new THREE.Vector3() };
    section.update(ctx, 124, 0);
    return S;
  },

  // ---------------------------------------------------------------- every tap
  onTap(ctx, tap) {
    if (!S || tap.beat < 120 || tap.beat >= B_END + 0.5) return;
    // map the heard tap to the chart corner it answers (nearest within half a beat)
    let t = null, bd = 0.5;
    for (const c of S.taps) { const d = Math.abs(c.beat - tap.beat); if (d < bd) { bd = d; t = c; } }
    if (!t || S.fired.some(f => f.t === t)) return;
    const b = tap.beat, sec = b * SPB, x = tap.x ?? t.x, z = tap.z ?? t.z;
    S.fired.push({ t, b });
    const R = rng(Math.round(b * 1000));
    const strength = STRENGTH[t.kind] * (t.beat === B_START || t.beat === 160 ? 2.4 : 1);
    const spawn = S.parts.spawn;
    if (t.phase === 'grass' || t.phase === 'tree') {
      S.gusts.push([x, z, sec, strength]);
      const nP = t.beat === B_START || t.beat === 160 ? 140 : t.kind === 'down' ? 26 : t.kind === 'small' ? 18 : 8;
      for (let k = 0; k < nP; k++) {
        const big = nP > 100, a = R() * 6.283, sp = big ? lerp(3, 14, R()) : lerp(1, 4, R());
        spawn({ x: x + (R() - 0.5) * (big ? 10 : 2), y: lerp(0.3, big ? 3 : 1.4, R()), z: z + (R() - 0.5) * (big ? 10 : 2),
          vx: Math.cos(a) * sp, vy: lerp(2, big ? 9 : 5, R()), vz: Math.sin(a) * sp,
          t0: sec + R() * 0.08, life: lerp(2.5, big ? 6 : 4, R()), seed: R(), size: lerp(0.16, 0.28, R()),
          color: R() < 0.22 ? S.pal.pal_petal_yellow : S.pal.pal_petal, kind: 0 });
      }
    }
    if (t.phase === 'grass' && t.kind === 'run') {      // a pillar breaks out of the meadow: dust
      const p = S.pillarList.find(q => q.run36 === t.beat);
      if (p) for (let k = 0; k < 30; k++) { const a = R() * 6.283, r = p.r * 2.6;
        spawn({ x: p.x + Math.cos(a) * r, y: lerp(-0.4, 1, R()), z: p.z + Math.sin(a) * r, vx: Math.cos(a) * 3, vy: lerp(1, 4, R()), vz: Math.sin(a) * 3,
          t0: sec, life: lerp(1.5, 3, R()), seed: R(), size: lerp(1.2, 2.4, R()), color: '#d9cdb0', kind: 3 }); }
      S.gusts.push([x, z, sec, 0.6]);
    }
    if (t.phase === 'pillar') {
      const big = t.kind === 'down' || t.kind === 'run';
      const p = S.pillarList.find(q => q.corner === t.beat && q.r > 0.8);
      if (p) p.tap = b;
      const runK = t.kind === 'run' ? t.n : 0;
      const nD = big ? 26 + runK * 10 : 10;
      for (let k = 0; k < nD; k++) { const a = R() * 6.283, r = lerp(1.8, 3.2, R());
        spawn({ x: x + Math.cos(a) * r, y: lerp(-0.6, 0.4, R()), z: z + Math.sin(a) * r,
          vx: Math.cos(a) * lerp(2, 5 + runK, R()), vy: lerp(0.5, 3, R()), vz: Math.sin(a) * lerp(2, 5 + runK, R()),
          t0: sec, life: lerp(1.2, 2.6, R()), seed: R(), size: lerp(0.9, 2.0 + runK * 0.3, R()), color: '#e3d8bf', kind: 3 }); }
      const nR = big ? 7 + runK * 2 : t.kind === 'pickup' ? 0 : 4;
      for (let k = 0; k < nR; k++) { const a = R() * 6.283;
        S.rocks.push({ x: x + Math.cos(a) * 2.6, z: z + Math.sin(a) * 2.6, y: -0.5, vx: Math.cos(a) * lerp(1, 3, R()), vz: Math.sin(a) * lerp(1, 3, R()),
          vy: lerp(1, 4, R()), t0: b, s: lerp(0.35, 0.9, R()), spin: lerp(2, 6, R()), seed: R() }); }
      if (t.kind === 'pickup') {
        const p2 = S.pillarList.find(q => q.pick === t.i); if (p2) p2.pickAt = b;
      }
    }
    if (t.phase === 'tree') {
      S.crownHits = S.crownHits || [];
      S.crownHits.push({ b, a: t.kind === 'down' ? 1 : t.kind === 'run' ? 0.5 : 0.45, side: t.kind === 'pair2' ? -1 : 1 });
      if (t.kind === 'down' || t.kind === 'pickup') { S.swingHits = S.swingHits || []; S.swingHits.push({ b, a: t.kind === 'down' ? (t.beat === 160 ? 0.75 : 0.42) : -0.18 }); }
      const tp = S.treePos, nL = t.beat === 160 ? 120 : t.kind === 'down' ? 40 : t.kind === 'small' ? 6 : 16;
      for (let k = 0; k < nL; k++) { const a = R() * 6.283, r = lerp(6, 24, R()), sideOff = t.kind === 'pair2' ? -8 : t.kind === 'pair1' ? 8 : 0;
        spawn({ x: tp.x + Math.cos(a) * r + sideOff, y: lerp(14, 28, R()), z: tp.z + Math.sin(a) * r, vx: lerp(-2, 6, R()), vy: lerp(-1, 2, R()), vz: lerp(-2, 6, R()),
          t0: sec + R() * 0.1, life: lerp(3, 6, R()), seed: R(), size: lerp(0.35, 0.7, R()) * (t.kind === 'small' ? 2.2 : 1),
          color: R() < 0.5 ? S.pal.pal_leaf_light : S.pal.pal_leaf, kind: 1 }); }
      if (t.kind === 'small') {                       // one big leaf across the lens: spawn it near the camera path
        const p = S.P(t.beat + 1.2);
        spawn({ x: p.x + S.W.x * 10, y: 3, z: p.z + S.W.z * 10, vx: 2, vy: 0.5, vz: 2, t0: sec, life: 2.6, seed: R(), size: 2.6, color: S.pal.pal_leaf_light, kind: 1 });
      }
    }
    if (t.phase === 'tear') {
      const big = t.kind === 'down' || t.kind === 'run';
      if (t.kind !== 'pair1' && t.kind !== 'pair2' && t.kind !== 'pickup')
        S.tears.push([x + t.outer.x * 2.5, z + t.outer.z * 2.5, sec, big ? 4.5 + (t.kind === 'run' ? t.n * 1.2 : 0) : 2.2]);
      const nB = big ? 6 + (t.kind === 'run' ? t.n * 2 : 0) : t.kind === 'small' ? 2 : 0;
      for (let k = 0; k < nB; k++) { const a = R() * 6.283, r = lerp(2.5, 9, R());
        S.blocks.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, t0: b, s: lerp(0.5, 1.8, R()), h: lerp(0.8, 4, R()), black: R() < 0.55, seed: R(), life: t.kind === 'small' ? 1.6 : 99 }); }
      S.tearHits = S.tearHits || [];
      S.tearHits.push({ b, a: t.kind === 'down' ? 0.75 : t.kind === 'run' ? 0.45 + t.n * 0.17 : t.kind === 'pickup' ? 0 : t.kind === 'small' ? 0.2 : 0.35,
        drain: t.kind === 'pickup' ? 1 : 0, seed: R() * 100, first: t.beat === 176, last: t.beat === 191 });
      for (let k = 0; k < (big ? 24 : 6); k++) spawn({ x: x + (R() - 0.5) * 8, y: lerp(0, 3, R()), z: z + (R() - 0.5) * 8, vx: 0, vy: lerp(0.3, 1.5, R()), vz: 0,
        t0: sec, life: lerp(0.5, 1.4, R()), seed: R(), size: lerp(0.25, 0.6, R()), color: R() < 0.5 ? '#ffffff' : '#0b0b0b', kind: 2 });
    }
  },

  // ---------------------------------------------------------------- every frame
  update(ctx, beat, dt) {
    if (!S) return;
    const { THREE, M, Q, E, V, SC } = S;
    if (beat < S.lastBeat - 0.25) rewind(beat);
    S.lastBeat = beat;
    const sec = beat * SPB;
    S.U.uTime.value = sec;
    // wind uniforms: newest gusts / tears
    const G = S.U.uGust.value, gl = S.gusts.slice(-N_GUST);
    for (let i = 0; i < N_GUST; i++) { const g = gl[i]; if (g) G[i].fromArray(g); else G[i].z = -999; }
    const T = S.U.uTear.value, tl = S.tears.slice(-N_TEAR);
    for (let i = 0; i < N_TEAR; i++) { const g = tl[i]; if (g) T[i].fromArray(g); else T[i].z = -999; }
    if (ctx.camera) for (const g of S.blockMeshes) g.visible = ctx.camera.position.distanceTo(g.boundingSphere.center) - g.boundingSphere.radius < 200;
    if (ctx.camera) for (const g of S.grassMeshes) g.visible = ctx.camera.position.distanceTo(g.boundingSphere.center) - g.boundingSphere.radius < 110;   // past this the fog has it
    if (ctx.camera && ctx.renderer) S.parts.mat.uniforms.uScale.value = ctx.renderer.domElement.height / (2 * Math.tan(ctx.camera.fov * Math.PI / 360));

    // road slabs: rise ahead over the late chasm; flash on the tear taps
    const tearNow = tearAmount(beat);
    S.segs.forEach((s, i) => {
      let y = -0.175, k = 1;
      if (s.rise !== null) { const t = (beat - s.rise) / 1.1; k = t <= 0 ? 0 : 1; y = lerp(-60, -0.175, easeOutBack(t, 1.2)); }
      let ox = 0;
      if (tearNow.a > 0.05 && beat >= 176) { const h = hash2(i, Math.floor(beat * 12)); if (h < tearNow.a * 0.35) ox = (h - 0.5) * 2.2 * tearNow.a; }
      M.compose(V.set(s.x + ox, y, s.z), Q.identity(), SC.set(s.sx * k + 1e-4, 0.35 * k + 1e-4, s.sz * k + 1e-4));
      S.slabs.setMatrixAt(i, M);
    });
    S.slabs.instanceMatrix.needsUpdate = true;

    // pillars
    S.pillarList.forEach((p, i) => {
      let top = p.top, sxz = p.r, extra = 0;
      if (p.rise != null) { const t = (beat - p.rise) / 1.1; top = t <= 0 ? -200 : lerp(-70, p.top, easeOutBack(t, 1.4)); }
      if (p.run36 != null) { const t = (beat - p.run36) / 0.5; top = t <= 0 ? -3 : lerp(-3, p.top, easeOutBack(t, 1.6)); }
      if (p.pick != null) { const t = p.pickAt != null ? (beat - p.pickAt) / 0.9 : 0; top = lerp(p.top0, p.top, easeOutBack(t, 1.3)); }
      if (p.tap != null && beat >= p.tap) { const a = beat - p.tap; extra = 0.07 * Math.sin(a * 18) * Math.exp(-a * 7); }
      if (p.decor && p.pick == null) top += Math.sin(sec * 0.4 + i) * 0.4;
      const sy = (top - VALLEY + 6) / 40.35;
      E.set(0, p.rot, 0); Q.setFromEuler(E);
      M.compose(V.set(p.x, top - 40.35 * sy, p.z), Q, SC.set(sxz * (1 + extra), Math.max(1e-4, sy), sxz * (1 + extra)));
      for (const im of S.pillarIM) im.setMatrixAt(i, M);
    });
    for (const im of S.pillarIM) im.instanceMatrix.needsUpdate = true;

    if (!S.collapseDust && beat >= 144) {               // a sheet of dust when the meadow drops
      S.collapseDust = true; const R = rng(144);
      for (const c of S.lidDust) if (R() < 0.6) S.parts.spawn({ x: c.x, y: c.y, z: c.z, vx: (R() - 0.5) * 2, vy: lerp(0.5, 3, R()), vz: (R() - 0.5) * 2,
        t0: c.fall * SPB, life: lerp(1.5, 3, R()), seed: R(), size: lerp(3, 6, R()), color: '#e9dfc4', kind: 3 });
    }

    // pop flowers
    const fired = new Map(S.fired.map(f => [f.t.i, f.b]));
    let popDirty = false;
    S.pops.forEach((f, i) => {
      const tb = fired.get(f.tap);
      const t = tb == null ? -1 : (beat - tb) * SPB - f.delay;
      if (t < 0 && !f.shown) return;
      const k = t < 0 ? 0 : easeOutBack(t / 0.28, 2.2);
      f.shown = t >= 0 && k > 0;
      if (f.k === k) return;
      f.k = k; popDirty = true;
      E.set(0, i * 2.4, 0); Q.setFromEuler(E);
      M.compose(V.set(f.x, f.y, f.z), Q, SC.setScalar(Math.max(1e-4, k * f.s)));
      for (const im of S.popIM) im.setMatrixAt(i, M);
    });
    if (popDirty) for (const im of S.popIM) im.instanceMatrix.needsUpdate = true;

    // the tree: crown shakes, the swing is pushed (damped pendulum)
    {
      let rx = Math.sin(sec * 0.9) * 0.004, rz = Math.sin(sec * 0.7 + 1) * 0.005, sc = 1;
      for (const h of S.crownHits || []) { if (beat < h.b) continue; const a = (beat - h.b) * SPB, e = Math.exp(-a * 5) * h.a;
        rz += 0.022 * Math.sin(a * 22) * e * h.side; rx += 0.012 * Math.sin(a * 19 + 1) * e; sc += 0.025 * e * Math.max(0, Math.cos(a * 16)); }
      const cr = S.treeNodes.tree_crown; cr.rotation.set(rx, 0, rz); cr.scale.setScalar(sc);
      let ang = Math.sin(sec * 1.3) * 0.05;
      for (const h of S.swingHits || []) { if (beat < h.b) continue; const a = (beat - h.b) * SPB; ang += h.a * Math.sin(a * 2.6) * Math.exp(-a * 0.45); }
      S.treeNodes.tree_swing.rotation.set(0, 0, clamp(ang, -1.1, 1.1));
    }

    S.sky.uniforms.uDim.value = 0.35 * smooth(176, 192, beat) + 0.25 * tearNow.drain;

    // falling rocks
    S.rocks = S.rocks.filter(r => beat - r.t0 < 8 && beat >= r.t0);
    const nr = Math.min(S.rocks.length, 220);
    for (let i = 0; i < nr; i++) {
      const r = S.rocks[S.rocks.length - 1 - i], a = (beat - r.t0) * SPB;
      E.set(a * r.spin, a * r.spin * 0.7, 0); Q.setFromEuler(E);
      M.compose(V.set(r.x + r.vx * a, r.y + r.vy * a - 9.8 * a * a, r.z + r.vz * a), Q, SC.setScalar(r.s));
      for (const im of S.rockIM) im.setMatrixAt(i, M);
    }
    for (const im of S.rockIM) { im.count = nr; im.instanceMatrix.needsUpdate = true; }

    // glitch blocks
    S.blocks = S.blocks.filter(k => beat >= k.t0 && beat - k.t0 < k.life);
    const nb = Math.min(S.blocks.length, 160), C = new THREE.Color();
    for (let i = 0; i < nb; i++) {
      const k = S.blocks[S.blocks.length - 1 - i], a = (beat - k.t0);
      const q = Math.floor(beat * 8 + k.seed * 10);
      const rise = easeOutBack(a / 0.35, 2) * k.h;
      const jx = (hash2(q, i) - 0.5) * 0.5 * (hash2(q, i + 5) < 0.25 ? 1 : 0);
      const vis = k.life < 10 ? (1 - smooth(k.life - 0.5, k.life, a)) : 1;
      M.compose(V.set(k.x + jx, rise - 0.4 + Math.sin(beat * 2 + k.seed * 9) * 0.15, k.z), Q.identity(), SC.setScalar(Math.max(1e-4, k.s * vis)));
      S.blockIM.setMatrixAt(i, M);
      const flick = hash2(q, i + 31) < 0.08;
      S.blockIM.setColorAt(i, C.set((k.black !== flick) ? '#0a0a0a' : '#f4f4f0'));
    }
    S.blockIM.count = nb; S.blockIM.instanceMatrix.needsUpdate = true; if (S.blockIM.instanceColor) S.blockIM.instanceColor.needsUpdate = true;

    // ambient: petals and seeds blowing across the frame on long straights (never an empty frame)
    if (beat >= S.ambientNext) {
      const R = rng(Math.floor(beat * 8));
      const step = 0.25;
      S.ambientNext = Math.floor(beat / step) * step + step;
      const p = S.P(beat + 2.5), tear = beat >= 176;
      for (let k = 0; k < (beat >= 144 && beat < B_HILL ? 2 : 3); k++) {
        S.parts.spawn({ x: p.x + (R() - 0.5) * 40 - 14, y: lerp(0.5, 9, R()), z: p.z + (R() - 0.5) * 40 - 6, vx: 0, vy: 0, vz: 0,
          t0: beat * SPB, life: lerp(3, 5, R()), seed: R(), size: lerp(0.12, 0.24, R()),
          color: tear && R() < 0.5 ? (R() < 0.5 ? '#ffffff' : '#111111') : (R() < 0.25 ? S.pal.pal_petal_yellow : S.pal.pal_petal), kind: tear && R() < 0.3 ? 2 : 0 });
      }
    }
  },

  // ---------------------------------------------------------------- camera hint (engine keeps the head in the centre box)
  // yaw: horizontal look direction in degrees; 0 = along the stairs (+X+Z, the default top-down view's heading),
  //      90 = looking across from the B side (+Z-X), so the line runs left -> right. pitch: degrees down (negative = up).
  // distance: metres from the aim point; height: aim point above the head; fov: vertical degrees (16:9);
  // lead: metres the aim point sits ahead of the head along the stairs.
  camera(ctx, beat) {
    // docs/handoff.md "镜头角度规则": top-down (pitch 40-60) is the default; special angles only in
    // tap-free gaps of >= 1.5 beats, and back to top-down 1 beat before the next tap.
    const TOP = [                                    // [from beat, top-down hint, blend beats] - varies only within top-down
      [-1e9, { yaw: 14, pitch: 42, distance: 38, height: 0, fov: 46, lead: 7 }],
      [144, { yaw: 8, pitch: 52, distance: 42, height: 0, fov: 46, lead: 7 }, 1],     // look down into the chasm
      [160, { yaw: 24, pitch: 41, distance: 44, height: 2, fov: 48, lead: 8 }, 1],    // shallower: the giant tree and the horizon
      [176, { yaw: 6, pitch: 47, distance: 36, height: 0, fov: 46, lead: 6 }, 1],     // the tear
      [188, { yaw: 4, pitch: 50, distance: 32, height: 0, fov: 45, lead: 6 }, 3],
    ];
    const SPECIAL = [                                // [in, fully in, start out, back to top-down (<= next tap - 1), hint]
      [-1e9, 124, 126.2, 127.0, { yaw: 62, pitch: 14, distance: 34, height: 1, fov: 46, lead: 6 }],        // bar 32 run-up: side view, horizon
      [161.8, 162.05, 162.25, 162.58, { yaw: 54, pitch: 9, distance: 50, height: 6, fov: 50, lead: 9 }],  // memory point: the tree from low
    ];
    let cur = TOP[0][1];
    for (let i = 1; i < TOP.length; i++) {
      const [b, h, dur] = TOP[i];
      if (beat < b) break;
      const t = smooth(0, 1, (beat - b) / dur), o = {};
      for (const k in h) o[k] = lerp(cur[k], h[k], t);
      cur = o;
    }
    for (const [a, a1, b0, b1, h] of SPECIAL) {
      const w = (a < -1e8 ? 1 : smooth(a, a1, beat)) * (1 - smooth(b0, b1, beat));
      if (w <= 0) continue;
      const o = {}; for (const k in cur) o[k] = lerp(cur[k], h[k], w); cur = o;
    }
    const s = beat * SPB, tr = tearAmount(beat).a;
    return Object.assign({}, cur, { yaw: cur.yaw + Math.sin(s * 0.5) * 1.0 + tr * (hash2(7, Math.floor(beat * 12)) - 0.5) * 3,
      pitch: cur.pitch + Math.sin(s * 0.37 + 1) * 0.5 });
  },

  // ---------------------------------------------------------------- post-process hint (proposed engine extension)
  // { exposure, saturation, contrast, tear: 0..1 band displacement, tearSeed, split: RGB split in uv, desat: 0..1, freeze: bool }
  look(ctx, beat) {
    const t = tearAmount(beat);
    const pre = smooth(174, 191.9, beat);
    return {
      exposure: 1.0 - 0.06 * pre, saturation: lerp(1.12, 0.72, pre) * (1 - t.drain * 0.45), contrast: 1.04 + 0.12 * pre,
      tear: t.a, tearSeed: t.seed, split: 0.012 * t.a + 0.0015 * pre, desat: t.bw, freeze: t.freeze,
    };
  },

  dispose(ctx) {
    if (!S) return;
    ctx.scene.remove(S.group);
    for (const d of S.disposables) d.dispose && d.dispose();
    S.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    S = null;
  },
};
let S_sky = null;

function tearAmount(beat) {
  let a = 0, drain = 0, seed = 0, bw = 0, freeze = false;
  for (const h of (S && S.tearHits) || []) {
    if (beat < h.b) continue;
    const d = beat - h.b;
    const k = Math.exp(-d * SPB * 9) * (d * SPB < 0.3 ? 1 : 0.4);
    if (h.a * k > a) { a = h.a * k; seed = h.seed + Math.floor(d * 16); }
    drain = Math.max(drain, h.drain * pulse(d * SPB, 0.4));
    if (h.first && d * SPB < 0.07) freeze = true;
    if (h.last) bw = Math.max(bw, Math.exp(-d * SPB * 4));
    if (h.first) bw = Math.max(bw, 0.6 * Math.exp(-d * SPB * 10));
  }
  return { a, drain, seed, bw, freeze };
}

function rewind(beat) {               // respawn / seek backwards: forget every response after `beat`
  S.fired = S.fired.filter(f => f.b <= beat);
  const sec = beat * SPB;
  S.gusts = S.gusts.filter(g => g[2] <= sec); S.tears = S.tears.filter(g => g[2] <= sec);
  for (const k of ['crownHits', 'swingHits', 'tearHits']) if (S[k]) S[k] = S[k].filter(h => h.b <= beat);
  S.rocks = S.rocks.filter(r => r.t0 <= beat); S.blocks = S.blocks.filter(k => k.t0 <= beat);
  for (const p of S.pillarList) { if (p.tap != null && p.tap > beat) p.tap = null; if (p.pickAt != null && p.pickAt > beat) p.pickAt = null; }
  for (const f of S.pops) { f.k = -1; f.shown = true; }
  if (beat < 144) S.collapseDust = false;
  S.parts.clearAfter(sec);
  S.ambientNext = beat;
}

export default section;
