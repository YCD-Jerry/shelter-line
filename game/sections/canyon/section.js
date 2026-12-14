// 主歌 1「红岩峡谷」（第 17–24 小节，拍 64–96）。分镜表：docs/storyboard/canyon.html，数据：plan.js。
// 回应语言：光落下，岩升起。每一下点击：拐角外侧落一道细光、升起一根石笋、扬一圈红沙、路角亮一下；
// 每句人声开头：远处再落一道光柱，一座台地从光里升起来。动画全部由拍算出（倒回、复活都对得上）。
//
// 按 docs/handoff.md 的引擎接口写。只用 ctx.THREE、ctx.scene、ctx.path、ctx.assets；可选 ctx.camera
// （有它就把挡住线头、贴近镜头的石笋压低）、ctx.bpm / ctx.chart（没有就按 100 BPM）。
// 路自己画（米白砂岩石板，线到之前 2.5 拍从沙里升起），所以 road 写 'hidden'，让引擎不画路。
import { PLAN } from './plan.js';

const R2 = Math.SQRT1_2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const outCubic = t => { t = clamp(t, 0, 1); return 1 - (1 - t) ** 3; };
const outBack = (t, s = 0.9) => { t = clamp(t, 0, 1) - 1; return 1 + (s + 1) * t ** 3 + s * t * t; };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export const COLORS = {
  pal_rock_dark: '#5e2416', pal_rock: '#a2462a', pal_rock_band: '#c97a4c', pal_rock_cap: '#8c6a3e',
  pal_bark: '#4a2e22', pal_leaf_dark: '#1c4029', pal_leaf: '#2f6a3a', pal_shrub: '#3a5a2c', pal_cloud: '#ffffff',
  sand: '#93432a', sand_light: '#a9573a', road_top: '#f3e3d0', road_side: '#c98f68',
  light: '#fff0d2', dust: '#c0714a',
};

// ---------------------------------------------------------------- path adapter (tolerant of the engine's shapes)
function pathOf(ctx) {
  const p = ctx.path;
  const xz = v => Array.isArray(v) ? (v.length >= 3 ? [v[0], v[2]] : [v[0], v[1]]) : [v.x, v.z];
  const at = b => xz(p.pointAt(b));
  const dir = b => {
    if (p.dirAt) { const d = p.dirAt(b); if (d === 'A' || d === 'B') return d; if (d && typeof d === 'object') return Math.abs(d.x ?? d[0]) > 0.5 ? 'A' : 'B'; }
    const [x0, z0] = at(b - 0.02), [x1, z1] = at(b + 0.02);
    return Math.abs(x1 - x0) >= Math.abs(z1 - z0) ? 'A' : 'B';
  };
  const corners = (p.corners || []).map(c => Array.isArray(c) ? { beat: c[0], x: c[1], z: c[2] } : { beat: c.beat, x: c.x, z: c.z });
  return { at, dir, corners };
}
const U_of = (x, z) => (x + z) * R2, W_of = (x, z) => (z - x) * R2;
const XZ_of = (u, w) => [(u - w) * R2, (u + w) * R2];

// ---------------------------------------------------------------- shared shader bits
// Rock, ground and road materials get: cloud shadows sliding over the land, a band of sunlight that can
// sweep along the canyon (uSweep = position along u), and a warm grade for the finale.
function patchLand(mat, U, { shadows = true } = {}) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vCW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 cw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cw = instanceMatrix * cw;
      #endif
      vCW = (modelMatrix * cw).xyz;`);
    sh.fragmentShader = `varying vec3 vCW; uniform float uTime, uSweep, uSweepW, uSweepAmt, uWarm, uCloudAmt;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 q = vCW.xz / 150.0 + vec2(-0.7071, -0.7071) * uTime * 0.022;
        float n = vn(q) * 0.65 + vn(q * 2.3 + 7.1) * 0.35;
        float cloud = ${shadows ? 'smoothstep(0.56, 0.7, n) * uCloudAmt' : '0.0'};
        diffuseColor.rgb *= 1.0 - 0.38 * cloud;
        float su = (vCW.x + vCW.z) * 0.70710678;
        float band = exp(-pow((su - uSweep) / uSweepW, 2.0)) * uSweepAmt;
        diffuseColor.rgb *= 1.0 + band * vec3(1.0, 0.85, 0.6);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.14, 1.02, 0.86), uWarm);
      }`);
  };
  mat.customProgramCacheKey = () => 'canyonLand' + (shadows ? 1 : 0);
  return mat;
}

const SHAFT_VS = `varying float vY; varying vec3 vN; varying vec3 vV;
  void main(){ vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const SHAFT_FS = `uniform vec3 uColor; uniform float uAlpha, uFall; varying float vY; varying vec3 vN; varying vec3 vV;
  void main(){ float e = abs(dot(normalize(vN), normalize(vV))); e = pow(e, 1.6);
    float top = 1.0 - uFall; if (vY < top) discard;
    float fade = pow(1.0 - vY, 0.8) * smoothstep(top, top + 0.04, vY);
    gl_FragColor = vec4(uColor * e * fade * uAlpha, 1.0); }`;

// ---------------------------------------------------------------- instancing helper
function instanced(THREE, node, count, matFor, { cast = false, receive = false } = {}) {
  const parts = [];
  node.updateMatrixWorld(true);
  const inv = node.matrixWorld.clone().invert();
  node.traverse(o => { if (o.isMesh) parts.push(o); });
  const meshes = parts.map(p => {
    const g = p.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(p.matrixWorld));
    const m = new THREE.InstancedMesh(g, matFor(p.material.name), count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive;
    return m;
  });
  const box = new THREE.Box3(); for (const m of meshes) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  return {
    meshes, box, count,
    set(i, mat) { for (const m of meshes) m.setMatrixAt(i, mat); },
    commit() { for (const m of meshes) m.instanceMatrix.needsUpdate = true; },
  };
}

// ---------------------------------------------------------------- the section
function build(ctx) {
  const THREE = ctx.THREE;
  const P = pathOf(ctx);
  const bpm = ctx.bpm || ctx.chart?.audio?.bpm || 100;
  const spb = 60 / bpm;
  const R = rng(2417);
  const G = new THREE.Group(); G.name = 'canyon';
  ctx.scene.add(G);
  const own = [];                        // geometries/materials to dispose
  const keep = x => (own.push(x), x);

  const U = {
    uTime: { value: 0 }, uSweep: { value: -1e5 }, uSweepW: { value: 40 }, uSweepAmt: { value: 0 },
    uWarm: { value: 0 }, uCloudAmt: { value: 1 },
  };
  const mats = {};
  const matFor = name => {
    if (mats[name]) return mats[name];
    const col = COLORS[name] || '#ff00ff';
    let m;
    if (name === 'pal_cloud') m = new THREE.MeshLambertMaterial({ color: col, emissive: '#c9d8f0', emissiveIntensity: 0.35, flatShading: true, fog: false });
    else m = patchLand(new THREE.MeshLambertMaterial({ color: col, flatShading: true }), U, { shadows: !name.startsWith('pal_leaf') });
    return (mats[name] = keep(m));
  };

  // --- where things are
  const corners = P.corners.filter(c => c.beat > PLAN.from - 1e-6 && c.beat < PLAN.to - 1e-6);
  const samples = [];
  for (let b = PLAN.from - 8; b <= PLAN.to + 8; b += 0.25) { const [x, z] = P.at(b); samples.push([x, z, U_of(x, z), W_of(x, z)]); }
  const distPath = (x, z) => { let d = 1e9; for (const s of samples) d = Math.min(d, (s[0] - x) ** 2 + (s[1] - z) ** 2); return Math.sqrt(d); };
  // canyon centre line: least-squares w = a + b u over the section
  let su = 0, sw = 0, suu = 0, suw = 0;
  for (const s of samples) { su += s[2]; sw += s[3]; suu += s[2] * s[2]; suw += s[2] * s[3]; }
  const n = samples.length, slope = (n * suw - su * sw) / (n * suu - su * su), icpt = (sw - slope * su) / n;
  const cw = u => icpt + slope * u;
  const [hx0, hz0] = P.at(PLAN.from), [hx1, hz1] = P.at(PLAN.to);
  const u0 = U_of(hx0, hz0), u1 = U_of(hx1, hz1);
  const phrase = b => { let k = -1; PLAN.phrases.forEach((p, i) => { if (p <= b + 1e-6) k = i; }); return k; };
  const unit = d => d === 'A' ? [1, 0] : [0, 1];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const compose = (x, y, z, yaw, sx, sy, sz) => { _e.set(0, yaw, 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz); return _m.compose(_p, _q, _s); };

  // --- assets
  const root = a => a?.scene || a;
  const node = (a, name) => root(a)?.getObjectByName(name);
  const A = ctx.assets || {};

  // --- one entry per tap: hoodoo spot, and the mesa if it starts a phrase
  const taps = corners.map((c, i) => {
    const o = unit(P.dir(c.beat - 0.02)), nn = unit(P.dir(c.beat + 0.02));
    const k = phrase(c.beat), inPhrase = corners.filter(d => d.beat > (PLAN.phrases[k] ?? -1) - 1e-6 && d.beat <= c.beat + 1e-6).length;
    const d = 4.2 + R() * 1.4, e = 4.2 + R() * 1.6;              // outer corner quadrant: never on the road
    return {
      i, beat: c.beat, x: c.x, z: c.z, hx: c.x + o[0] * d - nn[0] * e, hz: c.z + o[1] * d - nn[1] * e,
      h: Math.min(6, 2.0 + 0.8 * inPhrase) * (0.9 + 0.2 * R()), yaw: R() * 6.28, sc: 0.75 + 0.3 * R(),
      heavy: PLAN.phrases.some(p => Math.abs(p - c.beat) < 1e-3), t: null, sink: 0,
    };
  });

  // mesas: same placement rule as make_storyboard.py (push ahead until clear of the road and each other)
  const mesaR = { mesa: 24, butte: 15 }, mesaH = { mesa: 34, butte: 56 };
  const mesas = [];
  for (const m of PLAN.mesas) {
    const [x0, z0] = P.at(m.beat); const hu = U_of(x0, z0), hw = W_of(x0, z0);
    const r = mesaR[m.kind] * m.s; let ahead = m.ahead, x, z;
    for (let k = 0; k < 12; k++) {
      [x, z] = XZ_of(hu + ahead, hw + m.lat);
      if (distPath(x, z) > r + 8 && mesas.every(o => Math.hypot(x - o.x, z - o.z) > r + o.r + 6)) break;
      ahead += 20;
    }
    mesas.push({ ...m, x, z, r, H: mesaH[m.kind] * m.s * 1.08, yaw: R() * 6.28, t: null });
  }
  const tapFor = b => taps.find(t => Math.abs(t.beat - b) < 1e-3);
  for (const m of mesas) { const t = tapFor(m.beat); if (t) t.mesa = m; }

  // --- sky dome (gradient, sun glow; warms up for the finale)
  const sunDir = new THREE.Vector3(...(PALETTE.sun)).normalize();
  const skyU = { uWarm: U.uWarm, uSun: { value: sunDir } };
  const skyMat = keep(new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uWarm; uniform vec3 uSun; varying vec3 vW;
      void main(){ vec3 d = normalize(vW - cameraPosition); float y = d.y;
        vec3 zen = vec3(0.07, 0.19, 0.50), mid = vec3(0.20, 0.42, 0.80), hor = vec3(0.64, 0.76, 0.90), gnd = vec3(0.66, 0.62, 0.62);
        vec3 c = y > 0.0 ? mix(hor, mid, smoothstep(0.0, 0.22, y)) : mix(hor, gnd, smoothstep(0.0, -0.08, y));
        c = mix(c, zen, smoothstep(0.22, 0.8, y));
        vec3 warmHor = vec3(1.0, 0.80, 0.52);
        c = mix(c, warmHor, uWarm * 0.75 * (1.0 - smoothstep(0.0, 0.35, abs(y))));
        float s = max(dot(d, uSun), 0.0);
        c += vec3(1.0, 0.86, 0.62) * (pow(s, 24.0) * 0.35 + pow(s, 600.0) * 2.5) * (1.0 + uWarm);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(1900, 32, 16)), skyMat);
  { const [sx, sz] = XZ_of((u0 + u1) / 2, cw((u0 + u1) / 2)); sky.position.set(sx, 0, sz); }
  sky.renderOrder = -10; sky.frustumCulled = false; G.add(sky);

  // --- ground: low-poly sand in a grid that follows the canyon, flat on the road, rising to the walls
  {
    const du = 15, dw = 15, ua = u0 - 220, ub = u1 + 950, wa = -300, wb = 300;
    const nu = Math.ceil((ub - ua) / du), nw = Math.ceil((wb - wa) / dw);
    const hgt = [], pos = [], col = [];
    const r2 = rng(77);
    const sand = new THREE.Color(COLORS.sand), sandL = new THREE.Color(COLORS.sand_light), dark = new THREE.Color(COLORS.pal_rock_dark);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) {
      const u = ua + i * du + (j % 2) * du * 0.5, w = cw(u) + wa + j * dw + (r2() - 0.5) * 6;
      const [x, z] = XZ_of(u + (r2() - 0.5) * 5, w);
      const d = distPath(x, z), side = Math.abs(w - cw(u));
      let y = -0.42;
      if (d > 7) y += smooth((d - 7) / 30) * (r2() * 2.2 - 0.6);
      y += smooth((side - 60) / 50) * (6 + r2() * 8);
      hgt.push([x, y, z]);
    }
    const V = (i, j) => hgt[i * (nw + 1) + j];
    const c = new THREE.Color();
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
      const a = V(i, j), b = V(i + 1, j), cc = V(i + 1, j + 1), d = V(i, j + 1);
      for (const tri of [[a, cc, b], [a, d, cc]]) {
        const k = r2();
        c.copy(sand).lerp(sandL, k * 0.6); if (k > 0.93) c.lerp(dark, 0.35);
        for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = keep(patchLand(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), U));
    const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; ground.name = 'canyon_ground';
    G.add(ground);
  }

  // --- the road: cream sandstone slabs that rise out of the sand ahead of the line
  const slabs = [];
  {
    const top = keep(patchLand(new THREE.MeshLambertMaterial({ color: COLORS.road_top }), U, { shadows: true }));
    const side = keep(patchLand(new THREE.MeshLambertMaterial({ color: COLORS.road_side, flatShading: true }), U));
    const box = keep(new THREE.BoxGeometry(1, 1, 1));
    const all = P.corners.slice().sort((a, b) => a.beat - b.beat);
    const pts = [{ beat: PLAN.from - 6, ...(([x, z]) => ({ x, z }))(P.at(PLAN.from - 6)) },
      ...all.filter(c => c.beat > PLAN.from - 6 && c.beat < PLAN.to + 1.5),
      { beat: PLAN.to + 1.5, ...(([x, z]) => ({ x, z }))(P.at(PLAN.to + 1.5)) }];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const w = Math.abs(b.x - a.x) + 2, d = Math.abs(b.z - a.z) + 2;
      const m = new THREE.Mesh(box, [side, side, top, side, side, side]);
      m.scale.set(w, 1.4, d); m.receiveShadow = true;
      m.userData = { b0: a.beat, cx: (a.x + b.x) / 2, cz: (a.z + b.z) / 2 };
      m.position.set(m.userData.cx, -0.7, m.userData.cz);
      G.add(m); slabs.push(m);
    }
  }

  // --- canyon walls: two rows each side, rise in a wave at the start of the section
  const walls = [];
  let wallI = null;
  if (node(A.wall, 'wall')) {
    for (const s of [-1, 1]) for (const [off, step, sc0, sc1] of [[62, 78, 0.85, 1.2], [100, 96, 1.3, 1.8]]) {
      for (let u = u0 - 160; u < u1 + 1000; u += step * (0.85 + 0.3 * R())) {
        const sc = lerp(sc0, sc1, R()), [x, z] = XZ_of(u, cw(u) + s * (off + R() * 14));
        walls.push({ x, z, u, yaw: -Math.PI / 4 + (R() - 0.5) * 0.35, sx: sc * (0.9 + 0.3 * R()), sy: sc * (0.8 + 0.5 * R()), sz: sc, t: 0 });
      }
    }
    wallI = instanced(THREE, node(A.wall, 'wall'), walls.length, matFor, { receive: true });
    wallI.meshes.forEach(m => G.add(m));
  }

  // --- mesas, hoodoos, scatter, clouds, tree
  const mesaI = {};
  for (const kind of ['mesa', 'butte']) {
    const list = mesas.filter(m => m.kind === kind);
    if (!list.length || !node(A.mesa, kind)) continue;
    mesaI[kind] = instanced(THREE, node(A.mesa, kind), list.length, matFor, { receive: true });
    mesaI[kind].meshes.forEach(m => G.add(m));
    list.forEach((m, i) => { m.slot = i; });
  }
  const hoodooI = node(A.props, 'hoodoo') ? instanced(THREE, node(A.props, 'hoodoo'), taps.length, matFor, { cast: true, receive: true }) : null;
  hoodooI?.meshes.forEach(m => G.add(m));
  const hoodooH = hoodooI ? hoodooI.box.max.y : 6;

  const scatter = [];
  {
    const avoid = [...taps.map(t => [t.hx, t.hz, 2.6]), ...mesas.map(m => [m.x, m.z, m.r + 2])];
    for (let k = 0; k < 900 && scatter.length < 260; k++) {
      const u = lerp(u0 - 60, u1 + 160, R()), w = cw(u) + (R() - 0.5) * 2 * 52;
      const [x, z] = XZ_of(u, w);
      const kind = R() < 0.55 ? 'shrub' : 'rock', dp = distPath(x, z);
      if (dp < (kind === 'shrub' ? 7 : 3.4) || avoid.some(a => Math.hypot(a[0] - x, a[1] - z) < a[2])) continue;
      scatter.push({ x, z, kind, s: (0.7 + R() * 1.6) * (dp < 12 ? 0.6 : 1), yaw: R() * 6.28 });
    }
    for (const kind of ['shrub', 'rock']) {
      const list = scatter.filter(s => s.kind === kind), nd = node(A.props, kind);
      if (!nd || !list.length) continue;
      const I = instanced(THREE, nd, list.length, matFor, { cast: kind === 'shrub', receive: true });
      list.forEach((s, i) => I.set(i, compose(s.x, -0.42, s.z, s.yaw, s.s, s.s * (kind === 'rock' ? 0.8 : 1), s.s)));
      I.commit(); I.meshes.forEach(m => G.add(m));
    }
  }
  const clouds = [];
  let cloudI = null;
  if (node(A.props, 'cloud')) {
    for (let k = 0; k < 16; k++) {
      const u = lerp(u0 - 100, u1 + 1100, R()), w = cw(u) + (R() - 0.5) * 900;
      clouds.push({ u, w, y: 80 + R() * 110, s: 0.9 + R() * 1.4, yaw: R() * 6.28, sp: 2 + R() * 2.5 });
    }
    cloudI = instanced(THREE, node(A.props, 'cloud'), clouds.length, matFor);
    cloudI.meshes.forEach(m => G.add(m));
  }
  let tree = null, canopy = null;
  if (node(A.tree, 'trunk')) {
    const [x0, z0] = P.at(PLAN.tree.beat); const [x, z] = XZ_of(U_of(x0, z0), W_of(x0, z0) + PLAN.tree.lat);
    tree = new THREE.Group(); tree.position.set(x, -0.42, z); tree.scale.setScalar(1.3); tree.rotation.y = 2.2;
    const conv = o => { o.traverse(c => { if (c.isMesh) { c.material = matFor(c.material.name); c.castShadow = true; c.receiveShadow = true; } }); return o; };
    tree.add(conv(node(A.tree, 'trunk').clone()));
    canopy = conv(node(A.tree, 'canopy').clone()); tree.add(canopy);
    G.add(tree);
  }

  // --- light: shafts, ground flashes, corner glows
  const shaftGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0));
  const mkShaft = () => {
    const m = new THREE.Mesh(shaftGeo, keep(new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(COLORS.light).multiplyScalar(2.2) }, uAlpha: { value: 0 }, uFall: { value: 0 } },
      vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    })));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 5; G.add(m); return m;
  };
  const bigShafts = mesas.map(mkShaft), smallShafts = taps.map(mkShaft);
  const glowGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const glowMat = () => keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(COLORS.light).multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const glows = taps.map(() => { const m = new THREE.Mesh(glowGeo, glowMat()); m.visible = false; m.renderOrder = 4; G.add(m); return m; });
  const ringGeo = keep(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2));
  const rings = mesas.map(() => { const m = new THREE.Mesh(ringGeo, glowMat()); m.visible = false; m.renderOrder = 4; G.add(m); return m; });
  // god rays under the tree for the finale
  const rays = [];
  if (tree) for (let k = 0; k < 5; k++) {
    const m = mkShaft(); m.userData.k = k;
    m.position.set(tree.position.x + (R() - 0.5) * 14, -0.4, tree.position.z + (R() - 0.5) * 14);
    m.rotation.set((R() - 0.5) * 0.5, 0, 0.35 + (R() - 0.5) * 0.3);
    m.scale.set(0.5 + R() * 0.6, 16, 0.5 + R() * 0.6); rays.push(m);
  }

  // --- particles: sand bits (and leaves in bar 24), plus slow motes of light around the head
  const NB = 420;
  const bitGeo = keep(new THREE.OctahedronGeometry(0.5, 0));
  const bitMat = keep(new THREE.MeshLambertMaterial({ flatShading: true }));
  const bits = new THREE.InstancedMesh(bitGeo, bitMat, NB);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bits.frustumCulled = false; bits.count = 0;
  bits.setColorAt(0, new THREE.Color()); G.add(bits);
  const B = [];          // {x,y,z,vx,vy,vz,age,life,s,g,col}
  const motesN = 180, motePos = new Float32Array(motesN * 3), moteSeed = [];
  for (let k = 0; k < motesN; k++) moteSeed.push([R() * 60 - 30, R() * 14, R() * 60 - 30, 0.3 + R() * 0.8, R() * 6.28]);
  const motesGeo = keep(new THREE.BufferGeometry()); motesGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(motesGeo, keep(new THREE.PointsMaterial({ color: '#ffe6b8', size: 0.16, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })));
  motes.frustumCulled = false; G.add(motes);

  const S = {
    THREE, P, spb, G, own, U, taps, mesas, mesaI, walls, wallI, hoodooI, hoodooH, clouds, cloudI, tree, canopy,
    slabs, bigShafts, smallShafts, glows, rings, rays, bits, B, motes, motePos, moteSeed, compose, cw, u0, u1,
    lastBeat: -1e9, lastSpawnLeaf: 0, time: 0, finaleAt: null,
  };
  ctx.canyon = S;
  return S;
}

function spawn(S, x, y, z, n, { speed = 4, up = 4, size = 0.35, life = 0.9, col = COLORS.dust, g = 11, spread = 1 } = {}) {
  const c = new S.THREE.Color(col);
  for (let k = 0; k < n && S.B.length < 420; k++) {
    const a = Math.random() * 6.283, sp = speed * (0.4 + Math.random() * 0.8);
    S.B.push({ x: x + Math.cos(a) * spread, y, z: z + Math.sin(a) * spread, vx: Math.cos(a) * sp, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * sp,
      age: 0, life: life * (0.7 + Math.random() * 0.6), s: size * (0.6 + Math.random() * 0.8), g, col: c, rx: Math.random() * 6, ry: Math.random() * 6 });
  }
}

function trigger(S, t, beat, quiet = false) {
  t.t = beat;
  if (t.mesa) t.mesa.t = beat;
  if (quiet) return;
  spawn(S, t.hx, -0.3, t.hz, 14, { speed: 3.2, up: 3.5, size: 0.32, life: 0.9, spread: 0.9 });
  if (t.mesa) {
    const m = t.mesa;
    spawn(S, m.x, 0, m.z, 46, { speed: 14, up: 7, size: 1.6, life: 1.6, spread: m.r * 0.9, g: 9 });
    if (Math.abs(m.beat - 95.25) < 1e-3) S.finaleAt = beat;
  }
}

const SECTION = {
  id: 'verse1', bars: [17, 24], scene: 'canyon',
  assets: {
    mesa: 'art/models/canyon_mesa.glb', wall: 'art/models/canyon_wall.glb',
    tree: 'art/models/canyon_tree.glb', props: 'art/models/canyon_props.glb',
  },
  road: 'hidden',                 // 路由本段自己画：砂岩石板，提前 2.5 拍从沙里升起（见 update）
  palette: null,                  // filled below
  build(ctx) { return build(ctx); },

  onTap(ctx, tap) {
    const S = ctx.canyon; if (!S) return;
    let best = null;
    for (const t of S.taps) if (t.t === null && Math.abs(t.beat - tap.beat) < 0.6 && (!best || Math.abs(t.beat - tap.beat) < Math.abs(best.beat - tap.beat))) best = t;
    if (!best) return;
    trigger(S, best, tap.beat);
    best.cx = tap.x ?? best.x; best.cz = tap.z ?? best.z;
  },

  update(ctx, beat, dt) {
    const S = ctx.canyon; if (!S) return;
    const { THREE, spb, compose } = S;
    S.time += dt; S.U.uTime.value = S.time;
    // rewind (respawn / restart): forget responses after the new beat
    if (beat < S.lastBeat - 0.5) {
      for (const t of S.taps) if (t.t !== null && t.t > beat - 0.05) { t.t = null; if (t.mesa) t.mesa.t = null; }
      if (S.finaleAt !== null && S.finaleAt > beat) S.finaleAt = null;
      S.B.length = 0;
    }
    S.lastBeat = beat;
    // catch up (started mid-section): anything well past is simply there
    for (const t of S.taps) if (t.t === null && beat > t.beat + 0.75) trigger(S, t, t.beat - 8, true);
    const sec = b => (beat - b) * spb;          // seconds since beat b

    // camera-aware tidying (optional ctx.camera): hoodoos never block the head or touch the lens
    const cam = ctx.camera;
    const [hx, hz] = S.P.at(beat);

    // road slabs
    for (const m of S.slabs) {
      const k = outBack(smooth((beat - (m.userData.b0 - 2.6)) / 0.85), 0.6);
      m.position.y = lerp(-1.75, -0.7, k);
      m.visible = k > 0.001;
    }
    // walls: a wave from the line to the horizon on the first downbeat of the section
    if (S.wallI) {
      const hu = (S.u0);
      S.walls.forEach((w, i) => {
        const t0 = PLAN.from - 0.1 + clamp((w.u - hu + 80) / 900, 0, 1) * 1.4;
        const k = outCubic((beat - t0) * spb / 1.0);
        const y = lerp(-46 * w.sy, 0, k);
        S.wallI.set(i, compose(w.x, y - 1, w.z, w.yaw, k > 0 ? w.sx : 0.0001, w.sy, w.sz));
      });
      S.wallI.commit();
    }
    // the sweeping band of sunlight: entry wave, the breath in bar 20, the finale
    let swU = -1e5, swA = 0, swW = 40;
    const sweepAt = (b0, b1, du0, du1, amt, wid) => { if (beat > b0 && beat < b1) { const k = (beat - b0) / (b1 - b0); swU = S.u0 + lerp(du0, du1, smooth(k)) ; swA = amt * Math.sin(Math.PI * k); swW = wid; } };
    sweepAt(PLAN.from - 0.1, PLAN.from + 1.6, -20, 900, 0.9, 60);
    const [bx, bz] = S.P.at(PLAN.breath[0][0]);
    if (beat > 76.4 && beat < 79.8) { const k = (beat - 76.4) / 3.4; swU = (bx + bz) * R2 + lerp(-10, 420, smooth(k)); swA = 0.55 * Math.sin(Math.PI * k); swW = 45; }
    if (S.finaleAt !== null) { const k = (beat - S.finaleAt) / 2.2, hu = (hx + hz) * R2; if (k < 1) { swU = lerp(hu + 700, hu - 30, smooth(k)); swA = 0.7 * Math.sin(Math.PI * clamp(k, 0, 1)); swW = 90; } }
    S.U.uSweep.value = swU; S.U.uSweepAmt.value = swA; S.U.uSweepW.value = swW;
    const warm = S.finaleAt !== null ? smooth(sec(S.finaleAt) / 1.6) : 0;
    S.U.uWarm.value = warm;

    // mesas + their pillars
    const bySlot = { mesa: 0, butte: 0 };
    S.mesas.forEach((m, i) => {
      const I = S.mesaI[m.kind]; const sh = S.bigShafts[i], ring = S.rings[i];
      if (m.t === null) { I?.set(m.slot, compose(m.x, -1e4, m.z, 0, 1e-4, 1e-4, 1e-4)); sh.visible = false; ring.visible = false; return; }
      const s = sec(m.t);
      const k = outBack(s / 1.15, 0.35);
      I?.set(m.slot, compose(m.x, lerp(-m.H - 2, -0.6, k), m.z, m.yaw, m.s, m.s * 1.08, m.s));
      // pillar: falls in 0.14 s, glows, fades over ~2 s
      const big = Math.abs(m.beat - 95.25) < 1e-3;
      sh.visible = s < 3.5;
      if (sh.visible) {
        sh.position.set(m.x, -0.5, m.z);
        const r = m.r * (big ? 0.7 : 0.95) * (1 + 0.15 * smooth(s / 2));
        sh.scale.set(r, 520, r);
        sh.material.uniforms.uFall.value = clamp(s / 0.14, 0, 1);
        sh.material.uniforms.uAlpha.value = (big ? 1.5 : 1.0) * (s < 0.14 ? 1.2 : 1.2 * Math.exp(-(s - 0.14) * (big ? 0.8 : 1.35)));
      }
      ring.visible = s < 1.6;
      if (ring.visible) { const rr = m.r * (1 + 1.4 * outCubic(s / 1.6)); ring.position.set(m.x, 0.2, m.z); ring.scale.set(rr, 1, rr); ring.material.opacity = 0.8 * (1 - s / 1.6); }
    });
    for (const k in S.mesaI) S.mesaI[k].commit();

    // hoodoos, thin shafts, corner glows
    S.taps.forEach((t, i) => {
      const sh = S.smallShafts[i], gl = S.glows[i];
      if (t.t === null) { S.hoodooI?.set(i, compose(t.hx, -1e4, t.hz, 0, 1e-4, 1e-4, 1e-4)); sh.visible = false; gl.visible = false; return; }
      const s = sec(t.t);
      let want = 0;
      if (cam) {          // block the line of sight to the head, or too close to the lens? sink it
        const dx = cam.position.x - t.hx, dz = cam.position.z - t.hz;
        if (dx * dx + dz * dz < (2.2 * t.sc + 6) ** 2) want = 1;
        const vx = hx - cam.position.x, vz = hz - cam.position.z, L = Math.hypot(vx, vz);
        const f = ((t.hx - cam.position.x) * vx + (t.hz - cam.position.z) * vz) / (L * L);
        if (f > 0 && f < 1) { const px = cam.position.x + vx * f - t.hx, pz = cam.position.z + vz * f - t.hz; const yRay = lerp(cam.position.y, 0.5, f); if (Math.hypot(px, pz) < 1.6 * t.sc + 0.6 && yRay < t.h + 0.5) want = 1; }
      }
      t.sink += (want - t.sink) * (1 - Math.exp(-dt / 0.15));
      const k = outBack(s / 0.34, 0.8);
      const hs = t.h / S.hoodooH;
      S.hoodooI?.set(i, compose(t.hx, lerp(-t.h - 1, -0.45, k) - t.sink * t.h * 0.85, t.hz, t.yaw, t.sc, hs, t.sc));
      sh.visible = s < 0.9;
      if (sh.visible) {
        sh.position.set(t.hx, -0.4, t.hz); sh.scale.set(1.7 * t.sc, 140, 1.7 * t.sc);
        sh.material.uniforms.uFall.value = clamp(s / 0.09, 0, 1);
        sh.material.uniforms.uAlpha.value = (t.heavy ? 1.3 : 0.9) * Math.exp(-s * 4.2);
      }
      gl.visible = s < 0.6;
      if (gl.visible) { gl.position.set(t.cx ?? t.x, 0.03, t.cz ?? t.z); const g = 2.3 + 1.2 * outCubic(s / 0.6); gl.scale.set(g, 1, g); gl.material.opacity = 0.75 * (1 - s / 0.6) ** 1.5; }
    });
    S.hoodooI?.commit();

    // clouds drift toward the camera, wrap around
    if (S.cloudI) {
      S.clouds.forEach((c, i) => {
        c.u -= c.sp * dt; if (c.u < S.u0 - 200) c.u += 1300;
        const [x, z] = XZ_of(c.u, c.w);
        S.cloudI.set(i, compose(x, c.y, z, c.yaw, c.s, c.s * 0.8, c.s));
      });
      S.cloudI.commit();
    }
    // tree: the canopy breathes in the wind; leaves drift across the road in bar 24; light through the leaves at the end
    if (S.canopy) {
      const w = Math.sin(S.time * 1.3) * 0.025 + Math.sin(S.time * 2.9) * 0.01;
      S.canopy.rotation.set(w * 0.6, 0, w);
      if (beat > PLAN.breath[1][0] - 2 && beat < PLAN.to + 1 && S.time - S.lastSpawnLeaf > 0.07) {
        S.lastSpawnLeaf = S.time;
        const p = S.tree.position;
        spawn(S, p.x + (Math.random() - 0.5) * 22, 10 + Math.random() * 6, p.z + (Math.random() - 0.5) * 22, 1,
          { speed: 0.6, up: 0, size: 0.32, life: 4.5, col: Math.random() < 0.5 ? COLORS.pal_leaf : '#6f9a3c', g: 0.9, spread: 0 });
        const b = S.B[S.B.length - 1]; if (b) { b.vx += 2.2; b.vz += 0.8; b.leaf = true; }
      }
    }
    S.rays.forEach((r, k) => {
      const a = S.finaleAt === null ? 0 : smooth(sec(S.finaleAt + 0.1 * k) / 0.8) * (0.32 + 0.1 * Math.sin(S.time * 1.7 + k));
      r.visible = a > 0.01; r.material.uniforms.uFall.value = 1; r.material.uniforms.uAlpha.value = a;
    });
    // particles
    let n = 0;
    const B = S.B;
    for (let k = B.length - 1; k >= 0; k--) {
      const b = B[k]; b.age += dt;
      if (b.age > b.life) { B.splice(k, 1); continue; }
      b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.leaf) { b.vx += Math.sin(S.time * 3 + k) * 0.05; b.rx += dt * 3; b.ry += dt * 2; }
      if (b.y < -0.4) { b.y = -0.4; b.vy *= -0.25; b.vx *= 0.6; b.vz *= 0.6; }
      const life = b.age / b.life, s = b.s * (life < 0.1 ? life / 0.1 : 1 - smooth((life - 0.6) / 0.4));
      S.bits.setMatrixAt(n, compose(b.x, b.y, b.z, b.ry, s, s * (b.leaf ? 0.25 : 1), s));
      S.bits.setColorAt(n, b.col); n++;
    }
    S.bits.count = n; S.bits.instanceMatrix.needsUpdate = true; if (S.bits.instanceColor) S.bits.instanceColor.needsUpdate = true;
    // motes of light drifting around the head
    for (let k = 0; k < S.moteSeed.length; k++) {
      const m = S.moteSeed[k];
      const wrap = (v, c) => c + ((((v - c) % 60) + 90) % 60) - 30;
      S.motePos[k * 3] = wrap(m[0] + S.time * m[3] * 1.4, hx);
      S.motePos[k * 3 + 1] = 0.5 + ((m[1] + S.time * m[3] * 0.5) % 14);
      S.motePos[k * 3 + 2] = wrap(m[2] + Math.sin(S.time * 0.5 + m[4]) * 2, hz);
    }
    S.motes.geometry.attributes.position.needsUpdate = true;
    if (ctx.scene.fog && S.finaleAt !== null) ctx.scene.fog.color.lerpColors(new THREE.Color(PALETTE.fog), new THREE.Color('#e9cfa6'), warm * 0.6);
  },

  // camera hint: per bar from PLAN.shots, eased over the first 1.6 beats of the bar (bar 20: 2.6); the
  // last tap (95.25) cranes up. pitch = how far the lens looks down at the aim point, degrees.
  camera(ctx, beat) {
    const shots = PLAN.shots;
    const bar = clamp(Math.floor(beat / 4) + 1, 17, 24);
    const cur = shots.find(s => s.bar === bar), prev = shots.find(s => s.bar === bar - 1) || cur;
    const t = bar === 17 ? smooth((beat - 64) / 4) : smooth((beat - (bar - 1) * 4) / (bar === 20 ? 2.6 : 1.6));
    const o = {};
    const from = bar === 17 ? { ...cur, dist: 30, h: 13 } : prev;
    for (const k of ['dist', 'h', 'yaw', 'aim', 'fov']) o[k] = lerp(from[k], cur[k], t);
    const fin = ctx.canyon?.finaleAt ?? (beat >= 95.25 ? 95.25 : null);
    if (fin !== null && beat >= fin) {
      const last = shots[shots.length - 1], k = smooth((beat - fin) / 1.6);
      for (const key of ['dist', 'h', 'yaw', 'aim', 'fov']) o[key] = lerp(o[key], last[key], k);
    }
    return { distance: o.dist, height: o.h, yaw: o.yaw, aim: o.aim, fov: o.fov, pitch: Math.atan2(o.h - o.aim, o.dist) * 180 / Math.PI };
  },

  dispose(ctx) {
    const S = ctx.canyon; if (!S) return;
    ctx.scene.remove(S.G);
    S.G.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose?.(); } });
    for (const x of S.own) x.dispose?.();
    delete ctx.canyon;
  },
};

// 这段的天色、雾、主光（引擎按它打一盏主光 + 半球光 + 雾）。sun = 光从哪个方向来（指向太阳）。
const PALETTE = { sky: '#3a6cc0', fog: '#a9c3e3', key: '#ffe0b8', hemiSky: '#7fa3e0', hemiGround: '#7a3420', sun: [-0.72, 0.62, -0.12], fogDensity: 0.0013 };
SECTION.palette = PALETTE;
export default SECTION;
