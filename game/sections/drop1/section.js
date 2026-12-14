// Drop 1 (bars 9-16), scene "build": the first world she makes. Storyboard: docs/storyboard/drop1.html.
//
// The road is stones that fly in and lock into place ahead of the line, and crumble away behind it.
// Response language: "拼" (a stone locks into place). On every tap the stone under the corner thumps
// and its seams glow pale gold, plus one response by the tap's place in the bar:
//   down  (beat 1)        a whole storey of the plus-shaped tower drops from the clouds and slams on
//   pair1/pair2 (2, 2.25) a floating rock docks against the road, left then right
//   off   (2.75)          a handful of pebbles kicks up and tumbles into the void
//   pick  (pickups)       a stone stack under the road grows one stone
//   run12 (bar 12)        four stacks rise ahead of the line, each higher
//   arm/cap (bar 16)      the tower's arms slide out and its spire drops: the cross is complete;
//                         a light pillar lands on it on the next downbeat (bar 17 beat 1)
// Memory point: bar 9 beat 1, the cloud bank tears open and the camera pulls back to show it all.
//
// Everything is a function of the beat (responses keep the beat they started on), so seeking and
// replays are exact. Engine interface: docs/handoff.md "引擎接口". Coordinates: metres, Y up,
// road top y = 0, A = +X, B = +Z.

const B0 = 32, B1 = 64;                 // bar 9 beat 1 .. bar 17 beat 1
const SPB = 0.6;                        // seconds per beat (100 BPM)
const LEAD = 2.2, FLY = 1.6;            // road stones land LEAD beats before the line, after FLY beats in the air
const CRUMBLE = 4.5;                    // ... and fall away this many beats after the line passed
const GROUND_Y = -95;                   // the desert
const STOREY_H = 9, BASE_TOP = GROUND_Y + 80;
const R2 = Math.SQRT1_2;

export function kindOf(b) {
  const bar = Math.floor(b / 4) + 1, pos = +(b - (bar - 1) * 4).toFixed(3);
  if (Math.abs(b - B0) < 1e-3) return 'open';
  if (bar === 12) return 'run12';
  if (bar === 16) return pos === 0 ? 'down' : pos === 3.5 ? 'cap' : 'arm';
  return { 0: 'down', 1: 'pair1', 1.25: 'pair2', 1.75: 'off' }[pos] || 'pick';
}

const PALETTE = {
  sky: '#8696ad', horizon: '#c6ccd3', fog: '#bcc3cb', key: '#fff1dc',
  hemiSky: '#b4bfcd', hemiGround: '#8a7d68',
  road: '#d6cfbf', rock: '#a39a89', tower: '#bdb4a3', city: '#aea493', pillar: '#a09684',
  sand: '#a99472', cloud: '#dfe3e8', glow: '#e9c77c', dust: '#c9bea8',
};

// ---------------------------------------------------------------- small helpers
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const outCubic = t => 1 - (1 - clamp(t, 0, 1)) ** 3;
const outBack = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const inQuad = t => clamp(t, 0, 1) ** 2;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const xz = p => Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z };

let T = null;                            // THREE
let S = null;                            // this section's state (one instance at a time)

function meshesOf(asset) {
  const root = asset && (asset.scene || asset);
  const out = {};
  if (root && root.traverse) root.traverse(o => { if (o.isMesh) out[o.name] = o; });
  return out;
}

// Grey weathering in the vertex colours is multiplied with the palette colour. Darken it a little
// (Blender exports linear values; this brings the slits and undersides back to what the kit meant).
function prepGeom(g) {
  const c = g.getAttribute('color');
  if (c && !g.userData.drop1Prep) {
    for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) c.setComponent(i, k, c.getComponent(i, k) ** 1.5);
    g.userData.drop1Prep = true;
  }
  return g;
}

const _m = () => new T.Matrix4(), _q = () => new T.Quaternion(), _v = () => new T.Vector3(), _e = () => new T.Euler();
let M, Q, V, SC, E;
function put(mesh, i, x, y, z, rx, ry, rz, s, sy, sz) {
  E.set(rx, ry, rz); Q.setFromEuler(E); V.set(x, y, z);
  SC.set(s, sy ?? s, sz ?? s);
  M.compose(V, Q, SC); mesh.setMatrixAt(i, M);
}
function hide(mesh, i) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); }

function inst(geom, mat, n, { shadow = false, receive = false } = {}) {
  const m = new T.InstancedMesh(geom, mat, n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = receive;
  for (let i = 0; i < n; i++) hide(m, i);
  S.group.add(m);
  return m;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  S.own.push(t);
  return t;
}

// ---------------------------------------------------------------- path
function makePath(ctx) {
  const p = ctx.path;
  const corners = (p.corners || []).map(c => ({ beat: +c.beat, x: +c.x, z: +c.z }));
  const at = b => xz(p.pointAt(b));
  return { corners, at };
}
function uOf(x, z) { return (x + z) * R2; }

// ---------------------------------------------------------------- build
function build(ctx) {
  T = ctx.THREE;
  M = _m(); Q = _q(); V = _v(); SC = _v(); E = _e();
  const pal = { ...PALETTE, ...(ctx.palette || {}) };
  const path = makePath(ctx);
  const fromBeat = ctx.fromBeat ?? 31;
  S = { ctx, pal, path, fromBeat, group: new T.Group(), own: [], events: [], fired: new Set(), lastBeat: -1e9 };
  S.group.name = 'drop1';
  ctx.scene.add(S.group);
  const U = new T.Vector3(R2, 0, R2), W = new T.Vector3(-R2, 0, R2);
  S.U = U; S.W = W;
  const R = rng(9016);

  const A = {};
  for (const k of ['block', 'rock', 'tower', 'city', 'cloud']) Object.assign(A, meshesOf(ctx.assets && ctx.assets[k]));
  const geo = n => { if (!A[n]) throw new Error('drop1: missing mesh ' + n); return prepGeom(A[n].geometry); };
  const lam = (hex, extra = {}) => { const m = new T.MeshLambertMaterial({ color: hex, vertexColors: true, ...extra }); S.own.push(m); return m; };
  const mat = {
    road: lam(pal.road), rock: lam(pal.rock), tower: lam(pal.tower), city: lam(pal.city), pillar: lam(pal.pillar),
    cloud: lam(pal.cloud, { emissive: new T.Color(pal.cloud).multiplyScalar(0.22) }),
  };
  S.mat = mat;

  // chart taps of this section (and a bar before it), with their kinds
  S.taps = path.corners.filter(c => c.beat >= B0 - 0.01 && c.beat < B1).map(c => ({ ...c, kind: kindOf(c.beat) }));
  const tapAt = b => S.taps.find(t => Math.abs(t.beat - b) < 1e-3);

  // ---------------- sky dome and the desert
  {
    const g = new T.SphereGeometry(2600, 32, 16);
    const col = [], top = new T.Color(pal.sky), hor = new T.Color(pal.horizon), low = new T.Color(pal.sand).lerp(hor, 0.55);
    const p = g.getAttribute('position'), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 2600;
      if (y >= 0) c.copy(hor).lerp(top, smooth(y ** 0.6)); else c.copy(hor).lerp(low, smooth(-y * 6));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false });
    S.sky = new T.Mesh(g, m); S.sky.renderOrder = -10; S.sky.frustumCulled = false;
    S.group.add(S.sky); S.own.push(g, m);
  }
  const mid = path.at((B0 + B1) / 2);
  S.mid = mid;
  {
    const g = new T.PlaneGeometry(2600, 2600, 72, 72).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    const p = g.getAttribute('position'), col = [], base = new T.Color(pal.sand), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + mid.x, z = p.getZ(i) + mid.z;
      const h = Math.sin(x * 0.012) * 3.2 + Math.sin(z * 0.017 + 1.3) * 2.6 + Math.sin((x - z) * 0.031) * 1.2;
      p.setY(i, h);
    }
    for (let i = 0; i < p.count; i += 3) {
      const n = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      c.copy(base).multiplyScalar(0.9 + y * 0.025 + n * 0.04);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    const d = new T.Mesh(g, m); d.position.set(mid.x, GROUND_Y, mid.z);
    S.group.add(d); S.own.push(g, m);
  }

  // ---------------- the tower: far on the -W side, level with the end of the section
  {
    const e = path.at(56);
    S.towerXZ = { x: e.x - W.x * 150 + U.x * 10, z: e.z - W.z * 150 + U.z * 10 };
    const tx = S.towerXZ.x, tz = S.towerXZ.z, ry = Math.PI / 4;
    const base = new T.Mesh(geo('tower_base'), mat.tower);
    base.position.set(tx, GROUND_Y, tz); base.rotation.y = ry; S.group.add(base);
    S.storeyTaps = S.taps.filter(t => t.kind === 'down' || t.kind === 'open');
    S.storeys = inst(geo('tower_storey'), mat.tower, S.storeyTaps.length);
    S.arms = inst(geo('tower_arm'), mat.tower, 4);
    S.cap = inst(geo('tower_cap'), mat.tower, 1);
    S.topY = BASE_TOP + STOREY_H * S.storeyTaps.length;
    S.armTaps = S.taps.filter(t => t.kind === 'arm');
    S.capTap = S.taps.find(t => t.kind === 'cap');
    S.towerRy = ry;
  }

  // ---------------- the block city on the sand, and stone stacks rising from it
  {
    const kinds = ['house_a', 'house_b', 'house_c', 'house_d'];
    const per = 70;
    const meshes = kinds.map(k => inst(geo(k), mat.city, per));
    const used = kinds.map(() => 0);
    const putHouse = (k, x, y, z, ry, s) => { const m = meshes[k]; if (used[k] >= per) return; put(m, used[k]++, x, y, z, 0, ry, 0, s); };
    // clusters around the route, a big one around the tower foot
    const clusters = [{ x: S.towerXZ.x, z: S.towerXZ.z, r: 90, n: 70 }];
    for (let i = 0; i < 7; i++) {
      const b = B0 - 4 + i * 6.5, p = path.at(b), side = i % 2 ? -1 : 1;
      const lat = side * (40 + R() * 120);
      clusters.push({ x: p.x + W.x * lat, z: p.z + W.z * lat, r: 40 + R() * 40, n: 22 });
    }
    for (const c of clusters) for (let i = 0; i < c.n; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * c.r;
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (c.r === 90 && r < 16) continue;            // keep the tower foot clear
      const k = Math.floor(R() * 4), ry = Math.floor(R() * 4) * Math.PI / 2 + (R() - 0.5) * 0.1, s = 0.8 + R() * 0.8;
      putHouse(k, x, GROUND_Y + 1, z, ry, s);
      if (R() < 0.22) putHouse(Math.floor(R() * 3), x + (R() - 0.5) * 2, GROUND_Y + 1 + 6.5 * s, z + (R() - 0.5) * 2, ry, s * 0.7);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }

  // stone stacks: tall ones from the desert (static), plus the ones that answer taps
  {
    const statics = [];
    for (let i = 0; i < 16; i++) {                      // stones going up from the sand toward the road, all below it
      const b = B0 - 4 + (i + R() * 0.8) * (B1 - B0 + 8) / 16, p = path.at(b), side = i % 3 === 0 ? 1 : -1;
      const lat = side * (22 + R() * 70);
      const s = 1.0 + R() * 0.7, top = -10 - R() * 34;
      const n = Math.max(3, Math.floor((top - GROUND_Y) / (4.5 * s)));
      statics.push({ x: p.x + W.x * lat + (R() - 0.5) * 8, z: p.z + W.z * lat + (R() - 0.5) * 8, n, s, top: GROUND_Y });
    }
    // reactive stacks: one per pick tap (beside the corner, -W side), four for the run in bar 12
    S.stacks = [];
    for (const t of S.taps.filter(t => t.kind === 'pick')) {
      S.stacks.push({ tap: t.beat, x: t.x - W.x * 4.8 + U.x * 1.2, z: t.z - W.z * 4.8 + U.z * 1.2, s: 0.75, segs: 7, add: 1, topTo: -1.8 });
    }
    S.taps.filter(t => t.kind === 'run12').forEach((t, k) => {
      const p = path.at(t.beat + 1.4);
      S.stacks.push({ tap: t.beat, x: p.x - W.x * 6.5, z: p.z - W.z * 6.5, s: 0.9, segs: 6, add: 2, topTo: [-6.5, -4.4, -2.2, 0][k] });
    });
    let count = statics.reduce((a, s) => a + s.n, 0) + S.stacks.reduce((a, s) => a + s.segs + s.add, 0);
    S.pillars = inst(geo('pillar_seg'), mat.pillar, count);
    let i = 0;
    const segH = 4.5;
    for (const s of statics) {
      for (let k = 0; k < s.n; k++) put(S.pillars, i++, s.x + (R() - 0.5) * 0.6, s.top + k * segH * s.s, s.z + (R() - 0.5) * 0.6, 0, R() * 0.5, 0, s.s);
    }
    for (const s of S.stacks) {
      s.h = segH * s.s;
      s.base = s.topTo - (s.segs + s.add) * s.h;      // bottom of the stack
      s.i0 = i; s.rot = [];
      for (let k = 0; k < s.segs + s.add; k++) { s.rot.push((R() - 0.5) * 0.4); if (k < s.segs) put(S.pillars, i, s.x, s.base + k * s.h, s.z, 0, s.rot[k], 0, s.s); i++; }
    }
    S.pillars.instanceMatrix.needsUpdate = true;
  }

  // ---------------- the road: stones every 2 m along the chart path, and on every corner
  {
    const pts = path.corners.filter(c => c.beat >= fromBeat - 8 && c.beat <= B1 + 4);
    const blocks = [];
    const mpb = 7.2;
    const startB = fromBeat, endB = B1 + 3.2;
    const add = (b, x, z) => blocks.push({ b, x, z });
    // walk the path from startB to endB in 2 m steps, and add every corner exactly
    const corners = path.corners.filter(c => c.beat > startB && c.beat < endB).map(c => c.beat);
    let b = startB;
    const step = 2 / mpb;
    const marks = [];
    for (let k = b; k <= endB; k += step) marks.push(k);
    for (const c of corners) marks.push(c);
    marks.sort((a, b2) => a - b2);
    for (const k of marks) { const p = path.at(k); add(k, p.x, p.z); }
    S.blocks = blocks;
    const types = [0, 0, 1, 2];
    const counts = [0, 0, 0];
    for (const bl of blocks) {
      bl.type = types[Math.floor(R() * types.length)];
      bl.i = counts[bl.type]++;
      bl.ry = Math.floor(R() * 4) * Math.PI / 2;
      bl.dy = -0.004 * (blocks.indexOf(bl) % 3);     // overlapping tops never z-fight
      // flying in from the far side (-W), from below or above, tumbling
      const side = -(0.4 + R() * 0.8);
      bl.from = { x: W.x * side * 30 + U.x * (R() - 0.3) * 16, y: (R() < 0.7 ? -1 : 1) * (8 + R() * 18), z: W.z * side * 30 + U.z * (R() - 0.3) * 16 };
      bl.spin = { x: (R() - 0.5) * 7, y: (R() - 0.5) * 7, z: (R() - 0.5) * 7 };
      bl.crumble = bl.b + CRUMBLE + R() * 1.2;
      bl.fall = { x: (R() - 0.5) * 2, z: (R() - 0.5) * 2, rx: (R() - 0.5) * 3, rz: (R() - 0.5) * 3 };
    }
    S.road = ['block_a', 'block_b', 'block_c'].map((n, k) => inst(geo(n), mat.road, Math.max(1, counts[k]), { shadow: true, receive: true }));
  }

  // ---------------- floating debris all around, the docking pairs, kicked pebbles, foreground flyers
  {
    const g = ['rock_a', 'rock_b', 'rock_c', 'rock_d'].map(geo);
    const per = 24;
    S.field = g.map(gg => ({ mesh: inst(gg, mat.rock, per), items: [] }));
    for (let k = 0; k < 4; k++) for (let i = 0; i < per; i++) {
      const b = fromBeat - 4 + R() * (B1 - fromBeat + 16), p = path.at(b), side = R() < 0.7 ? -1 : 1;
      const lat = side * (10 + R() ** 1.3 * 110);
      const far = Math.abs(lat) > 35;
      S.field[k].items.push({
        x: p.x + W.x * lat, z: p.z + W.z * lat,
        y: far ? -45 + R() * 80 : (R() < 0.55 ? -5 - R() * 25 : 6 + R() * 18),
        s: (k === 1 ? 1.5 : 1) * (far ? 1.6 + R() * 4 : 0.5 + R() * 1.3), ph: R() * 6.28, sp: 0.3 + R() * 0.5,
        rx: R() * 6.28, ry: R() * 6.28, wr: (R() - 0.5) * 0.4,
      });
    }
    // pairs: one big floating island per pair tap, waiting beside its corner
    S.pairs = [];
    const pairTaps = S.taps.filter(t => t.kind === 'pair1' || t.kind === 'pair2');
    S.pairMesh = inst(g[1], mat.rock, Math.max(1, pairTaps.length), { shadow: true });
    pairTaps.forEach((t, i) => {
      const sd = t.kind === 'pair1' ? -1 : 1;
      S.pairs.push({ tap: t.beat, i, sd, x: t.x, z: t.z, ph: R() * 6.28, ry: R() * 6.28 });
    });
    S.pebbles = inst(g[2], mat.rock, 96);
    S.pebbleNext = 0; S.bursts = [];
    S.flyers = inst(g[0], mat.rock, 6);
    // long straights get a rock across the foreground (only between corners, never over one)
    S.flights = [];
    const cs = path.corners;
    for (let i = 1; i < cs.length; i++) {
      const a = cs[i - 1].beat, b = cs[i].beat;
      if (a >= B0 && a < B1 && b - a >= 1.5) S.flights.push({ b: a + (b - a) * 0.5, dur: 0.75, k: S.flights.length, s: 2.2 + R() * 1.6 });
    }
  }

  // ---------------- clouds: a bank the line bursts out of at bar 9, and a sea below the road
  {
    const g = [geo('cloud_a'), geo('cloud_b')];
    S.cloudMesh = g.map(gg => inst(gg, mat.cloud, 50));
    S.clouds = [];
    for (let i = 0; i < 36; i++) {                    // the bank, around beats 28-34
      const b = 28 + R() * 6, p = path.at(b), side = R() < 0.5 ? -1 : 1;
      const lat = side * (3.5 + R() * 22);
      S.clouds.push({ bank: true, x: p.x + W.x * lat + U.x * (R() - 0.5) * 6, z: p.z + W.z * lat + U.z * (R() - 0.5) * 6,
        y: -8 + R() * 16, s: 5 + R() * 9, side, push: 30 + R() * 40, ry: R() * 6.28 });
    }
    for (let i = 0; i < 28; i++) {                    // a thin sea, low between the road and the desert
      const b = fromBeat - 6 + R() * (B1 - fromBeat + 20), p = path.at(b), lat = (R() - 0.5) * 380;
      S.clouds.push({ bank: false, x: p.x + W.x * lat, z: p.z + W.z * lat, y: -52 - R() * 22, s: 10 + R() * 16, ry: R() * 6.28, drift: 0.6 + R() * 1.2 });
    }
    S.clouds.forEach((c, i) => { c.m = i % 2; c.i = Math.floor(i / 2); });
  }

  // ---------------- light: shafts falling through the overcast, the final pillar, glows and dust
  {
    const grad = canvasTex(4, 128, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.85, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    const shaft = (r, h) => {
      const g = new T.CylinderGeometry(r, r * 1.25, h, 20, 1, true); g.translate(0, h / 2, 0);
      const m = new T.MeshBasicMaterial({ color: pal.glow, alphaMap: grad, transparent: true, opacity: 0.06, blending: T.AdditiveBlending,
        depthWrite: false, side: T.DoubleSide, fog: false });
      S.own.push(g, m); const o = new T.Mesh(g, m); S.group.add(o); return o;
    };
    S.beam = shaft(7, 900); S.beam.position.set(S.towerXZ.x, S.topY, S.towerXZ.z); S.beam.visible = false;
    S.beamCore = shaft(2.6, 900); S.beamCore.position.copy(S.beam.position); S.beamCore.visible = false;
    S.beamCore.material.color.set('#fff6e2');

    const frame = canvasTex(64, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(255,255,255,${0.12 + k * 0.15})`; c.lineWidth = 7 - k; c.strokeRect(5 + k * 0.5, 5 + k * 0.5, w - 10 - k, h - 10 - k); }
    });
    const ringTex = canvasTex(64, 64, (c, w, h) => {
      const gr = c.createRadialGradient(32, 32, 18, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    S.glowTex = canvasTex(64, 64, (c, w, h) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    const pool = (n, make) => Array.from({ length: n }, make);
    const plane = (size, tex, color, additive) => {
      const g = new T.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2);
      const m = new T.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0,
        blending: additive ? T.AdditiveBlending : T.NormalBlending, fog: !additive });
      S.own.push(g, m); const o = new T.Mesh(g, m); o.visible = false; S.group.add(o); return o;
    };
    S.locks = pool(10, () => plane(2.5, frame, pal.glow, true));
    S.dusts = pool(10, () => plane(2.4, ringTex, pal.dust, false));
    S.bigDust = plane(2.4, ringTex, pal.dust, false);
    S.towerFlash = plane(2.4, S.glowTex, pal.glow, true);
  }

  // ---------------- the memory shard (placeholder until the shared gem model exists)
  {
    const gem = (ctx.gems || []).find(g => g.section === 'build') || (ctx.gem) || null;
    S.gem = null;
    if (gem && gem.beat >= B0 && gem.beat < B1) {
      const p = path.at(gem.beat);
      const g = new T.OctahedronGeometry(0.55, 0);
      const m = new T.MeshBasicMaterial({ color: pal.glow });
      const o = new T.Mesh(g, m); o.position.set(p.x, 1.7, p.z); S.group.add(o);
      const sm = new T.SpriteMaterial({ map: S.glowTex, color: pal.glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      const halo = new T.Sprite(sm); halo.scale.set(3.4, 3.4, 1); o.add(halo);
      S.own.push(g, m, sm);
      S.gem = { beat: gem.beat, o, halo, p };
    }
  }

  // ---------------- fog: dense inside the cloud bank, clearing at bar 9
  const f = ctx.scene.fog;
  S.fog0 = f ? (f.isFog ? { near: f.near, far: f.far } : { density: f.density }) : null;
  S.fogCol0 = f ? f.color.clone() : null;
}

// ---------------------------------------------------------------- taps
function onTap(ctx, tap) {
  if (!S) return;
  let k = 'off', near = null;
  for (const t of S.taps) if (Math.abs(t.beat - tap.beat) < 0.2 && (!near || Math.abs(t.beat - tap.beat) < Math.abs(near.beat - tap.beat))) near = t;
  if (near) k = near.kind;
  if (tap.beat < B0 - 0.2 || tap.beat >= B1 + 0.2) k = 'none';
  const ev = { kind: k, beat: tap.beat, x: tap.x, z: tap.z, chart: near ? near.beat : null };
  S.events.push(ev);
  if (near) S.fired.add(near.beat);
  // pools (round robin)
  S.lockNext = ((S.lockNext || 0) + 1) % S.locks.length; ev.lock = S.lockNext;
  if (k === 'off') {
    const R = rng(Math.round(tap.beat * 1000));
    const b = { beat: tap.beat, x: tap.x, z: tap.z, items: [] };
    for (let i = 0; i < 12; i++) {
      const a = R() * Math.PI * 2, sp = 1.5 + R() * 3.2;
      b.items.push({ i: S.pebbleNext, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 3.5 + R() * 3.5, s: 0.25 + R() * 0.5, r: R() * 9 });
      S.pebbleNext = (S.pebbleNext + 1) % 96;
    }
    S.bursts.push(b);
  }
  S.stats = S.stats || {}; S.stats[k] = (S.stats[k] || 0) + 1;
}
// when did the chart tap at beat b actually fire (its response start), or null
function firedAt(b) {
  for (let i = S.events.length - 1; i >= 0; i--) if (S.events[i].chart === b) return S.events[i].beat;
  return null;
}

// ---------------------------------------------------------------- per frame
function update(ctx, beat, dt) {
  if (!S) return;
  const pal = S.pal, U = S.U, W = S.W;
  const sec = beat * SPB;
  const head = S.path.at(beat);
  const cam = camPose(beat, head);

  // fog: inside the clouds until bar 9, then torn open
  const f = ctx.scene.fog;
  if (f && S.fog0) {
    const k = smooth((beat - (B0 - 0.15)) / 0.9);
    if (f.isFog) { f.near = lerp(0.5, S.fog0.near, k); f.far = lerp(34, S.fog0.far, k); }
    else f.density = lerp(0.05, S.fog0.density, k);
    f.color.copy(S.fogCol0).lerp(new T.Color('#e9ecef'), 1 - k);
  }
  S.sky.position.set(head.x, 0, head.z);

  // ---- road stones
  const dips = S.events.filter(e => beat - e.beat < 1 && beat >= e.beat);
  for (const bl of S.blocks) {
    const mesh = S.road[bl.type];
    const land = bl.b - LEAD, start = land - FLY;
    if (beat < start) { hide(mesh, bl.i); continue; }
    let x = bl.x, y = -1.2 + bl.dy, z = bl.z, rx = 0, ry = bl.ry, rz = 0, s = 1;
    if (beat < land) {
      const k = (beat - start) / FLY, e = outCubic(k), r = 1 - e;
      x += bl.from.x * r; y += bl.from.y * r; z += bl.from.z * r;
      rx = bl.spin.x * r; ry += bl.spin.y * r; rz = bl.spin.z * r; s = lerp(0.6, 1, e);
    } else if (beat < land + 0.5) {
      y -= 0.12 * Math.sin(Math.PI * (beat - land) / 0.5);           // a small settle as it locks
    }
    if (beat > bl.crumble) {
      const t = (beat - bl.crumble) * SPB;
      if (t > 3.2) { hide(mesh, bl.i); continue; }
      y -= 0.5 * 9.8 * t * t * 0.55; x += bl.fall.x * t; z += bl.fall.z * t; rx += bl.fall.rx * t; rz += bl.fall.rz * t;
      s *= 1 - smooth((t - 2.4) / 0.8);
    }
    for (const e of dips) {                                          // the thump under a tapped corner
      const d = Math.max(Math.abs(e.x - bl.x), Math.abs(e.z - bl.z));
      if (d < 2.4) { const t = (beat - e.beat) * SPB; y -= 0.26 * (1 - 0.6 * d / 2.4) * Math.exp(-t * 10) * Math.sin(t * 20); }
    }
    put(mesh, bl.i, x, y, z, rx, ry, rz, s);
  }
  for (const m of S.road) m.instanceMatrix.needsUpdate = true;

  // ---- tap glow (seams light up) and dust rings
  for (const o of S.locks) o.visible = false;
  for (const o of S.dusts) o.visible = false;
  S.events.forEach((e, n) => {
    const t = (beat - e.beat) * SPB;
    if (t < 0 || t > 0.9 || e.kind === 'none') return;
    const L = S.locks[n % S.locks.length], D = S.dusts[n % S.dusts.length];
    L.visible = true; L.position.set(e.x, 0.03, e.z); L.scale.setScalar(1 + 0.35 * outCubic(t / 0.5));
    L.material.opacity = (t < 0.05 ? t / 0.05 : 1) * (1 - smooth(t / 0.7)) * 1.4;
    D.visible = true; D.position.set(e.x, 0.05, e.z); D.scale.setScalar(1 + 3.2 * outCubic(t / 0.8));
    D.material.opacity = 0.55 * (1 - smooth(t / 0.85));
  });

  // ---- tower: storeys drop on the downbeats, arms slide out, the spire lands
  {
    const tx = S.towerXZ.x, tz = S.towerXZ.z, ry = S.towerRy;
    let slam = null;
    S.storeyTaps.forEach((t, k) => {
      const fb = firedAt(t.beat);
      const y0 = BASE_TOP + k * STOREY_H;
      if (fb === null || beat < fb) { hide(S.storeys, k); return; }
      const tt = (beat - fb) * SPB, fallT = 0.3;
      let y = y0;
      if (tt < fallT) y = y0 + 90 * (1 - inQuad(tt / fallT));
      else { y = y0 - 1.2 * Math.exp(-(tt - fallT) * 9) * Math.sin((tt - fallT) * 30); if (tt < fallT + 1.2) slam = { tt: tt - fallT, y: y0 }; }
      put(S.storeys, k, tx, y, tz, 0, ry + (k % 2) * 0.02, 0, 1);
    });
    S.storeys.instanceMatrix.needsUpdate = true;
    // arms: 61 -> -U, 62 -> +U, 63 -> both W arms
    const armY = S.topY - STOREY_H / 2;
    const dirs = [[-1, 0], [1, 0], [0, 1], [0, -1]];
    const armTap = [0, 1, 2, 2];
    for (let a = 0; a < 4; a++) {
      const t = S.armTaps[armTap[a]];
      const fb = t ? firedAt(t.beat) : null;
      if (fb === null || beat < fb) { hide(S.arms, a); continue; }
      const k = outBack(((beat - fb) * SPB) / 0.32);
      const d = dirs[a], ang = Math.atan2(-(d[0] * U.z + d[1] * W.z), d[0] * U.x + d[1] * W.x);
      put(S.arms, a, tx, armY, tz, 0, ang, 0, 2 * Math.max(0.05, k), 1.15, 1.15);
    }
    S.arms.instanceMatrix.needsUpdate = true;
    const cf = S.capTap ? firedAt(S.capTap.beat) : null;
    if (cf === null || beat < cf) hide(S.cap, 0);
    else {
      const tt = (beat - cf) * SPB;
      const y = S.topY + 0.5 + (tt < 0.28 ? 70 * (1 - inQuad(tt / 0.28)) : -0.8 * Math.exp(-(tt - 0.28) * 9) * Math.sin((tt - 0.28) * 30));
      put(S.cap, 0, tx, y, tz, 0, ry, 0, 1.3);
      if (tt >= 0.28 && tt < 1.5) slam = { tt: tt - 0.28, y: S.topY };
    }
    S.cap.instanceMatrix.needsUpdate = true;
    const BD = S.bigDust, TF = S.towerFlash;
    if (slam) {
      BD.visible = true; BD.position.set(tx, slam.y + 0.3, tz); BD.scale.setScalar(12 + 26 * outCubic(slam.tt / 1.1));
      BD.material.opacity = 0.7 * (1 - smooth(slam.tt / 1.1));
      TF.visible = true; TF.position.set(tx, slam.y + 0.6, tz); TF.scale.setScalar(18 + 10 * slam.tt);
      TF.material.opacity = 0.9 * (1 - smooth(slam.tt / 0.6));
    } else { BD.visible = false; TF.visible = false; }
    // the light pillar on bar 17 beat 1, once the spire is on
    const on = cf !== null && beat >= B1 - 0.02;
    S.beam.visible = S.beamCore.visible = on;
    if (on) {
      const tt = (beat - B1) * SPB, k = outCubic(tt / 0.18);
      const y = S.topY + 12;
      S.beam.position.y = S.beamCore.position.y = y;
      S.beam.scale.set(k * (1 + 0.5 * Math.exp(-tt * 4)), 1, k * (1 + 0.5 * Math.exp(-tt * 4)));
      S.beamCore.scale.set(k, 1, k);
      S.beam.material.opacity = 0.22 + 0.5 * Math.exp(-tt * 3);
      S.beamCore.material.opacity = 0.5 + 0.5 * Math.exp(-tt * 3);
    }
  }

  // ---- stone stacks that answer taps
  for (const s of S.stacks) {
    const fb = firedAt(s.tap);
    for (let a = 0; a < s.add; a++) {
      const k = s.segs + a, i = s.i0 + k, y0 = s.base + k * s.h;
      if (fb === null || beat < fb) { hide(S.pillars, i); continue; }
      const tt = (beat - fb) * SPB - a * 0.09;
      const e = outBack(tt / 0.3);
      if (tt < 0) { hide(S.pillars, i); continue; }
      put(S.pillars, i, s.x, y0 - (1 - e) * 22, s.z, 0, s.rot[k], 0, s.s);
    }
  }
  S.pillars.instanceMatrix.needsUpdate = true;

  // ---- floating debris (hidden where it would come between the camera and the line)
  const cx = cam.x, cy = cam.y, cz = cam.z, hx = head.x, hz = head.z;
  const occl = (x, y, z, r) => {
    const dx = hx - cx, dy = 0.5 - cy, dz = hz - cz, L2 = dx * dx + dy * dy + dz * dz;
    const t = clamp(((x - cx) * dx + (y - cy) * dy + (z - cz) * dz) / L2, 0, 1);
    const px = cx + dx * t - x, py = cy + dy * t - y, pz = cz + dz * t - z;
    return px * px + py * py + pz * pz < (r + 1.6) ** 2 && t > 0.04 && t < 0.98;
  };
  for (const F of S.field) {
    F.items.forEach((it, i) => {
      const y = it.y + Math.sin(sec * it.sp + it.ph) * 0.7;
      if (occl(it.x, y, it.z, it.s * 1.2)) { hide(F.mesh, i); return; }
      put(F.mesh, i, it.x, y, it.z, it.rx + sec * it.wr, it.ry + sec * it.wr * 0.7, 0, it.s);
    });
    F.mesh.instanceMatrix.needsUpdate = true;
  }
  // pairs dock against the road edge on their tap
  for (const p of S.pairs) {
    const fb = firedAt(p.tap);
    const wait = { x: p.x + W.x * p.sd * 11 + U.x * 1.5, y: -2.6 + Math.sin(sec * 0.8 + p.ph) * 0.6, z: p.z + W.z * p.sd * 11 + U.z * 1.5 };
    const dock = { x: p.x + W.x * p.sd * 3.4 + U.x * 1.0, y: p.sd > 0 ? -2.4 : -1.75, z: p.z + W.z * p.sd * 3.4 + U.z * 1.0 };
    let x = wait.x, y = wait.y, z = wait.z, ry = p.ry + sec * 0.1;
    if (fb !== null && beat >= fb) {
      const k = outBack(((beat - fb) * SPB) / 0.22);
      x = lerp(wait.x, dock.x, k); y = lerp(wait.y, dock.y, Math.min(1, k)); z = lerp(wait.z, dock.z, k); ry = p.ry;
      const crum = p.tap + CRUMBLE + 0.8;                      // and go down with the road
      if (beat > crum) { const t = (beat - crum) * SPB; y -= 0.5 * 9.8 * t * t * 0.5; if (t > 3) { hide(S.pairMesh, p.i); continue; } }
    } else if (beat < p.tap - 10) { hide(S.pairMesh, p.i); continue; }
    if (occl(x, y, z, 2.2) && !(fb !== null && beat >= fb)) { hide(S.pairMesh, p.i); continue; }
    put(S.pairMesh, p.i, x, y, z, 0, ry, 0, p.sd > 0 ? 1.7 : 2.0);
  }
  S.pairMesh.instanceMatrix.needsUpdate = true;
  // kicked pebbles
  for (let i = 0; i < 96; i++) hide(S.pebbles, i);
  S.bursts = S.bursts.filter(b => (beat - b.beat) * SPB < 3.2);
  for (const b of S.bursts) {
    const t = (beat - b.beat) * SPB;
    if (t < 0) continue;
    for (const it of b.items) put(S.pebbles, it.i, b.x + it.vx * t, 0.3 + it.vy * t - 4.9 * t * t, b.z + it.vz * t, it.r * t, it.r * t * 0.7, 0, it.s * (1 - smooth((t - 2.6) / 0.6)));
  }
  S.pebbles.instanceMatrix.needsUpdate = true;
  // foreground flyers on the long straights: across the upper part of the frame, between camera and line
  for (let i = 0; i < 6; i++) hide(S.flyers, i);
  for (const fl of S.flights) {
    const t = (beat - fl.b) * SPB / fl.dur;
    if (t < 0 || t > 1) continue;
    const p = S.path.at(fl.b);
    const c = camPose(fl.b, p);
    const mx = lerp(c.x, p.x, 0.42), mz = lerp(c.z, p.z, 0.42), my = lerp(c.y, 0.5, 0.42) + 2.6 + fl.s * 0.5;
    const sx = -(p.z - c.z), sz = p.x - c.x, sl = Math.hypot(sx, sz) || 1;
    const across = (t - 0.5) * 34;
    put(S.flyers, fl.k % 6, mx + sx / sl * across, my - (t - 0.5) * 3, mz + sz / sl * across, t * 5, t * 3, t * 2, fl.s);
  }
  S.flyers.instanceMatrix.needsUpdate = true;

  // ---- clouds
  const tear = smooth((beat - (B0 - 0.05)) / 1.6);
  S.cloudMesh.forEach(m => { for (let i = 0; i < 50; i++) hide(m, i); });
  for (const c of S.clouds) {
    const m = S.cloudMesh[c.m];
    if (c.bank) {
      if (tear >= 1) continue;
      const push = c.push * outCubic(tear);
      put(m, c.i, c.x + W.x * c.side * push, c.y - 14 * tear * tear, c.z + W.z * c.side * push, 0, c.ry, 0, c.s * (1 - 0.6 * tear), c.s * 0.55 * (1 - 0.6 * tear), c.s * (1 - 0.6 * tear));
    } else {
      put(m, c.i, c.x + sec * c.drift, c.y, c.z + sec * c.drift * 0.3, 0, c.ry, 0, c.s, c.s * 0.32, c.s);
    }
  }
  S.cloudMesh.forEach(m => (m.instanceMatrix.needsUpdate = true));

  // ---- memory shard
  if (S.gem) {
    const g = S.gem, t = (beat - g.beat) * SPB;
    if (t < 0) {
      g.o.visible = true; g.o.position.set(g.p.x, 1.7 + Math.sin(sec * 3) * 0.18, g.p.z);
      g.o.rotation.y = sec * 1.6; g.o.scale.setScalar(1); g.halo.material.opacity = 0.75 + 0.25 * Math.sin(sec * 5);
    } else if (t < 1.4) {                                            // taken: a flash, then it flies to the tower
      const k = smooth((t - 0.2) / 1.2);
      g.o.position.set(lerp(g.p.x, S.towerXZ.x, k), lerp(1.7, S.topY - 10, k) + Math.sin(k * Math.PI) * 25, lerp(g.p.z, S.towerXZ.z, k));
      g.o.scale.setScalar(t < 0.2 ? 1 + t * 5 : 2 * (1 - k) + 0.4);
      g.halo.material.opacity = 1;
    } else g.o.visible = false;
  }
  S.lastBeat = beat;
}

// ---------------------------------------------------------------- camera (storyboard section 3)
// yaw: degrees around the line head, 0 = behind it along the stairs, +90 = out on the B (+W) side.
function yawToTower(beat) {
  const h = S.path.at(beat), dx = S.towerXZ.x - h.x, dz = S.towerXZ.z - h.z;
  const ox = -dx, oz = -dz;                       // the camera sits opposite the tower: tower behind the line
  const cu = -(ox * S.U.x + oz * S.U.z), sw = ox * S.W.x + oz * S.W.z;
  return clamp(Math.atan2(sw, cu) * 180 / Math.PI, 35, 112);
}
function shot(bar, beat) {
  const yT = yawToTower(beat);
  switch (bar) {
    case 9: return { yaw: yT - lerp(25, 8, smooth((beat - 32) / 4)), distance: 50, height: lerp(30, 20, smooth((beat - 33) / 3)), pitch: 4, fov: 54 };
    case 10: return { yaw: yT, distance: 21, height: 4.5, pitch: 3, fov: 56 };
    case 11: return { yaw: yT, distance: 17, height: 3.6, pitch: 4, fov: 56 };
    case 12: { const f = smooth((beat - 44) / 4); return { yaw: yT, distance: 20 + 4 * f, height: 5 + 9 * f, pitch: 2 - 2 * f, fov: 56 }; }
    case 13: return { yaw: yT - 12, distance: 14, height: 2.4, pitch: 5, fov: 60 };
    case 14: return { yaw: 22, distance: 17, height: 9, pitch: 0, fov: 56 };
    case 15: return { yaw: yT, distance: 19, height: 5, pitch: 3, fov: 56 };
    case 16: { const f = smooth((beat - 60.5) / 3.6); return { yaw: yT, distance: 20 + 44 * f, height: 6 + 28 * f, pitch: 2 - 2 * f, fov: 56 - 4 * f }; }
    default: return bar < 9 ? { yaw: 8, distance: 10, height: 2.6, pitch: 2, fov: 64 } : { yaw: yT, distance: 64, height: 34, pitch: 0, fov: 52 };
  }
}
function camera(ctx, beat) {
  if (!S) return null;
  const bar = Math.floor(beat / 4) + 1;
  const cur = shot(bar, beat);
  if (bar === 9 || bar === 10 || bar > 17) return cur;   // bar 9 cuts (the engine's smoothing makes the pull); 10 eases below
  const into = beat - (bar - 1) * 4;
  const k = smooth(into / (bar === 16 ? 0.5 : 1));
  if (k >= 1) return cur;
  const prev = shot(bar - 1, beat);
  const o = {};
  for (const key of Object.keys(cur)) o[key] = lerp(prev[key], cur[key], k);
  return o;
}
// where that hint puts the camera (for occlusion and foreground flyers); the engine smooths its own
function camPose(beat, head) {
  const h = camera(null, beat) || { yaw: 0, distance: 20, height: 5 };
  const y = h.yaw * Math.PI / 180;
  const ox = -S.U.x * Math.cos(y) + S.W.x * Math.sin(y), oz = -S.U.z * Math.cos(y) + S.W.z * Math.sin(y);
  return { x: head.x + ox * h.distance, y: h.height, z: head.z + oz * h.distance };
}

function dispose(ctx) {
  if (!S) return;
  ctx.scene.remove(S.group);
  S.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  for (const o of S.own) o.dispose && o.dispose();
  const f = ctx.scene.fog;
  if (f && S.fog0) { Object.assign(f, S.fog0); f.color.copy(S.fogCol0); }
  S = null;
}

export default {
  id: 'drop1', bars: [9, 16], scene: 'build',
  assets: {
    block: 'art/models/build_block.glb', rock: 'art/models/build_rock.glb', tower: 'art/models/build_tower.glb',
    city: 'art/models/build_city.glb', cloud: 'art/models/build_cloud.glb',
  },
  road: 'hidden',             // the road is this section's own flying stones; judging still uses the chart path
  palette: PALETTE,
  build, onTap, update, camera, dispose,
  // for the test page and the engine's debugging
  debug: () => S && { events: S.events.length, stats: { ...(S.stats || {}) }, fired: S.fired.size, taps: S.taps.length },
};
