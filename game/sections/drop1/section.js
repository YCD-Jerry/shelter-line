// Drop 1 (bars 9-16), scene "build": the first world she makes. Storyboard: docs/storyboard/drop1.html.
//
// Only the screen-wide corridor along the road is built (docs/handoff.md "建模范围"): stone columns at
// uneven heights pave it, the road is the channel cut through them, the fog closes the frame.
// The road is stones that fly in and lock into place ahead of the line, and crumble away behind it.
// Response language: "拼" (a stone locks into place). On every tap the stone under the corner thumps
// and its seams glow, plus one response by the tap's place in the bar:
//   down  (beat 1)        a big stone drops out of the sky onto the ground ahead; the hero tower gains a storey
//   pair1/pair2 (2, 2.25) a ground block beside the corner snaps up, left then right
//   off   (2.75)          a handful of pebbles kicks up and tumbles away
//   pick  (pickups)       a little block house pops up beside the road (the film's block city builds itself)
//   run12 (bar 12)        four ground blocks ahead rise one after another, each higher
//   arm/cap (bar 16)      the tower's arms slide out and its spire drops: the cross is complete;
//                         a light pillar lands on it on the next downbeat (bar 17 beat 1)
// Memory point: bar 9 beat 1, the cloud bank tears open and the camera lifts to show the corridor.
//
// Everything is a function of the beat (responses keep the beat they started on), so seeking and
// replays are exact. Engine interface: docs/handoff.md "引擎接口". Coordinates: metres, Y up,
// road top y = 0, A = +X, B = +Z.

const B0 = 32, B1 = 64;                 // bar 9 beat 1 .. bar 17 beat 1
const SPB = 0.6;                        // seconds per beat (100 BPM)
const LEAD = 2.2, FLY = 1.6;            // road stones land LEAD beats before the line, after FLY beats in the air
const CRUMBLE = 4.5;                    // ... and fall away this many beats after the line passed
// The tower stands under the road just past the section's end (the line runs onto it at bar 17), so the
// default overhead camera sees it ahead. 7 storeys bring its top from -72 m up to -9 m under the road.
const STOREY_H = 9;                     // tower storey height in the kit (the game scales the tower by S.TS)
const R2 = Math.SQRT1_2;

export function kindOf(b) {
  const bar = Math.floor(b / 4) + 1, pos = +(b - (bar - 1) * 4).toFixed(3);
  if (Math.abs(b - B0) < 1e-3) return 'open';
  if (bar === 12) return 'run12';
  if (bar === 16) return pos === 0 ? 'down' : pos === 3.5 ? 'cap' : 'arm';
  return { 0: 'down', 1: 'pair1', 1.25: 'pair2', 1.75: 'off' }[pos] || 'pick';
}

// art/style-bible.md: weathered grey-brown stone #8a8272 #cdb88e #4a453f, overcast grey-blue sky
// #9aa9bf / fog #a7b1bf, the one accent is the light pillar's white #fff6e4. Keys of the shared
// palette (pal_*) map to the material names in the build_*.glb files.
const PALETTE = {
  sky: '#9aa9bf', horizon: '#c3c8cd', fog: '#a7b1bf', key: '#fff6e4',
  hemiSky: '#9aa9bf', hemiGround: '#45413a',
  pal_road: '#e2dccd', pal_road_side: '#aaa18e', pal_rock: '#8a8272', pal_stone: '#a69d8b',
  pal_stone_light: '#c2b08c', pal_stone_dark: '#4a453f', pal_cloud: '#dfe3e8',
  ground1: '#8a8272', ground2: '#9d9381', ground3: '#ad9e7f',     // the corridor's ground tones (the road stays brighter)
  pal_shard: '#d6ecff', pal_shard_core: '#ffe2b0', pal_beam: '#fff6e4', pal_beam_core: '#ffffff', pal_beam_ring: '#fff6e4',
  sand: '#a8977a', glow: '#fff6e4', dust: '#c9bea8',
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

// name -> { geometry, keys }: a node whose mesh has several materials (GLTFLoader makes it a group of
// meshes) is merged into one geometry with groups, so it can still be instanced.
function meshesOf(asset) {
  const root = asset && (asset.scene || asset);
  const out = {};
  if (!root || !root.children) return out;
  const visit = o => {
    if (o.isMesh && !out[o.name]) out[o.name] = { geometry: o.geometry, keys: [o.material.name] };
    else if (!o.isMesh && o.children.length && o.children.every(c => c.isMesh)) out[o.name] = merge(o.children);
    for (const c of o.children) if (!c.isMesh) visit(c);
  };
  for (const c of root.children) visit(c);
  return out;
}
function merge(meshes) {
  const parts = meshes.map(m => m.geometry.index ? m.geometry.toNonIndexed() : m.geometry);
  const g = new T.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    if (!parts.every(q => q.getAttribute(name))) continue;
    const sz = parts[0].getAttribute(name).itemSize, arr = [];
    for (const q of parts) { const a = q.getAttribute(name); for (let i = 0; i < a.count; i++) for (let k = 0; k < sz; k++) arr.push(a.getComponent(i, k)); }   // getComponent undoes normalised ints
    g.setAttribute(name, new T.Float32BufferAttribute(arr, sz));
  }
  let start = 0;
  parts.forEach((q, i) => { const n = q.getAttribute('position').count; g.addGroup(start, n, i); start += n; });
  S.own.push(g);
  return { geometry: g, keys: meshes.map(m => m.material.name) };
}

// Grey weathering in the vertex colours is multiplied with the palette colour. Darken it a little
// (Blender exports linear values; this brings the slits and undersides back to what the kit meant).
function prepGeom(g) {
  const c = g.getAttribute('color');
  if (c && !g.userData.drop1Prep) {
    for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) c.setComponent(i, k, c.getComponent(i, k) ** 1.25);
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
  for (const k of ['block', 'rock', 'tower', 'city', 'cloud', 'terrain']) Object.assign(A, meshesOf(ctx.assets && ctx.assets[k]));
  const geo = n => { if (!A[n]) throw new Error('drop1: missing mesh ' + n); const g = prepGeom(A[n].geometry); g.computeBoundingBox(); return g; };
  const lam = (hex, extra = {}) => { const m = new T.MeshLambertMaterial({ color: hex, vertexColors: true, ...extra }); S.own.push(m); return m; };
  const mat = {
    road: [lam(pal.pal_road), lam(pal.pal_road_side)], rock: lam(pal.pal_rock), tower: lam(pal.pal_stone),
    city: lam(pal.pal_stone_light), pillar: lam(pal.pal_stone_dark),
    cloud: lam(pal.pal_cloud, { emissive: new T.Color(pal.pal_cloud).multiplyScalar(0.22) }),
  };
  const LOW = ctx.quality === 'low';
  S.low = LOW;
  S.mat = mat;

  // chart taps of this section (and a bar before it), with their kinds
  S.taps = path.corners.filter(c => c.beat >= B0 - 0.01 && c.beat < B1).map(c => ({ ...c, kind: kindOf(c.beat) }));
  const tapAt = b => S.taps.find(t => Math.abs(t.beat - b) < 1e-3);

  // ---------------- sky: overcast above, fog colour below (holes in the ground show only haze)
  {
    const g = new T.SphereGeometry(2600, 32, 16);
    const col = [], top = new T.Color(pal.sky), hor = new T.Color(pal.fog);
    const p = g.getAttribute('position'), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 2600;
      c.copy(hor).lerp(top, y > 0 ? smooth(y ** 0.6) : 0);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false });
    S.sky = new T.Mesh(g, m); S.sky.renderOrder = -10; S.sky.frustumCulled = false;
    S.group.add(S.sky); S.own.push(g, m);
  }

  // ---------------- the corridor (docs/handoff.md "建模范围"): only the screen-wide strip along the road.
  // The ground is stone columns at uneven heights; the road is the channel cut through them.
  const pts = path.corners.filter(c => c.beat >= fromBeat - 8 && c.beat <= B1 + 8);
  const segs = [];
  { let prev = { x: path.at(fromBeat - 2).x, z: path.at(fromBeat - 2).z };
    for (const c of [...pts.filter(c => c.beat > fromBeat - 2), { ...path.at(B1 + 6) }]) { segs.push([prev, c]); prev = c; } }
  const distRoad = (x, z) => {                   // distance from a point to the road's centre line
    let best = 1e9;
    for (const [a, b] of segs) {
      const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1;
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1);
      const ex = a.x + dx * t - x, ez = a.z + dz * t - z;
      best = Math.min(best, ex * ex + ez * ez);
    }
    return Math.sqrt(best);
  };
  const onRoadCell = (x, z, h) => {              // does a cell (centre x,z, half size h) overlap the road strip?
    for (const [a, b] of segs) {
      const x0 = Math.min(a.x, b.x) - 1.15, x1 = Math.max(a.x, b.x) + 1.15, z0 = Math.min(a.z, b.z) - 1.15, z1 = Math.max(a.z, b.z) + 1.15;
      if (x + h > x0 && x - h < x1 && z + h > z0 && z - h < z1) return true;
    }
    return false;
  };
  const noise = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.11 + z * 0.05) + 0.17 * Math.sin(z * 0.13 - x * 0.07 + 1.7) + 0.08 * Math.sin((x + z) * 0.37);
  const at66 = path.at(B1 + 2);
  S.towerXZ = { x: at66.x - W.x * 13, z: at66.z - W.z * 13 };     // the hero tower, in the corridor just past the section
  const nearTower = (x, z) => Math.hypot(x - S.towerXZ.x, z - S.towerXZ.z) < 5.5;
  const uMin = uOf(path.at(fromBeat - 3).x, path.at(fromBeat - 3).z), uMax = uOf(at66.x, at66.z) + 30;
  S.cells = [];
  const WIDTH = LOW ? 20 : 30;
  const addCells = (size, dmin, dmax) => {
    const h = size / 2;
    const xs = pts.map(c => c.x), zs = pts.map(c => c.z);
    for (let x = Math.floor((Math.min(...xs) - 30) / size) * size + h; x < Math.max(...xs) + 30; x += size)
      for (let z = Math.floor((Math.min(...zs) - 30) / size) * size + h; z < Math.max(...zs) + 30; z += size) {
        const u = uOf(x, z); if (u < uMin || u > uMax) continue;
        const d = distRoad(x, z);
        if (d < dmin || d >= dmax || onRoadCell(x, z, h) || nearTower(x, z)) continue;
        const n = noise(x, z);
        if (d > 6 && n > 0.86) continue;                                 // a few holes down into the haze
        const rise = smooth((d - 2.5) / 12);
        let top = d < 3.6 ? -0.5 - 0.4 * n : -1.4 + 5.5 * (n - 0.38) * rise + (R() - 0.5) * 0.25;
        top = Math.round(top) - (d < 3.6 ? 0 : 0.3);                      // whole-metre steps read as calm blocks
        const tone = n > 0.62 ? 2 : n < 0.42 ? 0 : 1;
        S.cells.push({ x, z, size, top, d, tone, kind: R() < 0.18 ? 1 : 0, ry: Math.floor(R() * 4) * Math.PI / 2, dy: 0 });
      }
  };
  addCells(2, 0, 8);
  addCells(4, 9, WIDTH);
  const tcols = [new T.Color(pal.ground1), new T.Color(pal.ground2), new T.Color(pal.ground3)];   // all darker than the road
  const tmat = lam('#ffffff');
  const tn = [0, 0]; for (const c of S.cells) c.i = tn[c.kind]++;
  S.terrain = ['terrain_a', 'terrain_b'].map((n, k) => inst(geo(n), tmat, Math.max(1, tn[k]), { receive: true }));
  S.terrain.forEach(m => m.castShadow = true);
  for (const c of S.cells) S.terrain[c.kind].setColorAt(c.i, tcols[c.tone]);
  S.terrainTop = geo('terrain_a').boundingBox.max.y;
  S.putCell = c => put(S.terrain[c.kind], c.i, c.x, c.top + c.dy - S.terrainTop * 1, c.z, 0, c.ry, 0, c.size / 2, 1, c.size / 2);
  for (const c of S.cells) S.putCell(c);
  S.terrain.forEach(m => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  {                                                        // a dark floor under the corridor: gaps read as crevices
    const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new T.MeshLambertMaterial({ color: pal.pal_stone_dark });
    const fl = new T.Mesh(g, m), c = path.at((fromBeat + B1) / 2);
    fl.position.set(c.x, -9, c.z); fl.scale.set(600, 1, 600); S.group.add(fl); S.own.push(g, m);
  }
  // cells near a corner, for the responses that build the ground
  const near = (x, z, side, dmin, dmax, ahead = 1) => {
    let best = null, bd = 1e9;
    for (const c of S.cells) {
      if (c.used || c.d < dmin || c.d > dmax) continue;
      const w = (c.x - x) * W.x + (c.z - z) * W.z, u = (c.x - x) * U.x + (c.z - z) * U.z;
      if (side && Math.sign(w) !== side) continue;
      const dd = Math.hypot(w, u - ahead);
      if (dd < bd) { bd = dd; best = c; }
    }
    if (best) best.used = true;
    return best;
  };

  // ---------------- responses that build the corridor
  S.reacts = [];
  for (const t of S.taps) {
    if (t.kind === 'pair1' || t.kind === 'pair2') {        // a ground block beside the corner snaps up, left then right
      const c = near(t.x, t.z, t.kind === 'pair1' ? -1 : 1, 2.5, 5.5);
      if (c) { c.dy = -3.2; S.reacts.push({ tap: t.beat, cell: c, from: -3.2, to: 0, dur: 0.22 }); }
    } else if (t.kind === 'run12') {                       // four blocks ahead rise one after another, each higher
      const k = S.taps.filter(q => q.kind === 'run12').indexOf(t), p = path.at(t.beat + 1.3);
      const c = near(p.x, p.z, -1, 3, 7, 0);
      if (c) S.reacts.push({ tap: t.beat, cell: c, from: 0, to: 1.2 + 1.2 * k, dur: 0.3 });
    }
  }
  // downbeats: a big stone drops out of the sky onto a ground block ahead of the corner; picks: a little house pops up
  S.drops = []; S.houses = [];
  const houseKinds = ['house_a', 'house_b', 'house_c', 'house_d'];
  S.houseMesh = houseKinds.map(k => inst(geo(k), lam('#ffffff'), 24, { shadow: true }));
  const hn = [0, 0, 0, 0];
  for (const t of S.taps) {
    if (t.kind === 'down' || t.kind === 'open') {
      const c = near(t.x, t.z, -1, 4, 9, 5);
      if (c) S.drops.push({ tap: t.beat, cell: c, s: 0.62 });
    } else if (t.kind === 'pick') {
      const c = near(t.x, t.z, 0, 3.5, 7.5, 2);
      if (c) { const k = Math.floor(R() * 4); S.houses.push({ tap: t.beat, cell: c, k, i: hn[k]++, s: 0.3 + R() * 0.08, ry: Math.floor(R() * 4) * Math.PI / 2 }); }
    }
  }
  S.dropMesh = inst(geo('pillar_seg'), mat.tower, Math.max(1, S.drops.length), { shadow: true });
  // a still-standing little block city on some far cells (the film's 方块城), never next to the road
  {
    const tcity = new T.Color(pal.pal_stone_light);
    for (const c of S.cells) {
      if (c.used || c.d < 9 || R() > 0.16) continue;
      const k = Math.floor(R() * 4); if (hn[k] >= 24) continue;
      const i = hn[k]++;
      put(S.houseMesh[k], i, c.x, c.top, c.z, 0, Math.floor(R() * 4) * Math.PI / 2, 0, 0.32 + R() * 0.12);
      S.houseMesh[k].setColorAt(i, tcity);
      c.used = true;
    }
    for (const h of S.houses) S.houseMesh[h.k].setColorAt(h.i, tcity);
    S.houseMesh.forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }

  // ---------------- the hero: a plus-shaped tower inside the corridor, built storey by storey on the downbeats
  {
    const tx = S.towerXZ.x, tz = S.towerXZ.z, ry = Math.PI / 4;
    S.TS = 0.32;                                           // tower scale: a 2.9 m storey, 20 m when done
    S.storeyTaps = S.taps.filter(t => t.kind === 'down' || t.kind === 'open');
    S.storeys = inst(geo('tower_storey'), mat.tower, S.storeyTaps.length, { shadow: true });
    S.arms = inst(geo('tower_arm'), mat.tower, 4, { shadow: true });
    S.cap = inst(geo('tower_cap'), mat.tower, 1, { shadow: true });
    S.baseY = -8;                                          // it rises out of a pit beside the road, top ends ~12 m up
    S.topY = S.baseY + STOREY_H * S.TS * S.storeyTaps.length;
    S.armTaps = S.taps.filter(t => t.kind === 'arm');
    S.capTap = S.taps.find(t => t.kind === 'cap');
    S.towerRy = ry;
    const footMat = lam(pal.ground1);
    const foot = new T.Mesh(geo('terrain_a'), footMat);    // the plinth it stands on
    foot.scale.set(5.5, 1, 5.5); foot.position.set(tx, S.baseY - S.terrainTop, tz); foot.rotation.y = ry; S.group.add(foot);
  }

  // ---------------- the road: stones every 2 m along the chart path, and on every corner
  {
    const blocks = [];
    const mpb = 7.2;
    const startB = fromBeat, endB = B1 + 3.2;
    const corners = path.corners.filter(c => c.beat > startB && c.beat < endB).map(c => c.beat);
    const marks = [];
    for (let k = startB; k <= endB; k += 2 / mpb) marks.push(k);
    for (const c of corners) marks.push(c);
    marks.sort((a, b2) => a - b2);
    for (const k of marks) { const p = path.at(k); blocks.push({ b: k, x: p.x, z: p.z }); }
    S.blocks = blocks;
    const types = [0, 0, 1, 2];
    const counts = [0, 0, 0];
    blocks.forEach((bl, n) => {
      bl.type = types[Math.floor(R() * types.length)];
      bl.i = counts[bl.type]++;
      bl.ry = Math.floor(R() * 4) * Math.PI / 2;
      bl.dy = -0.004 * (n % 3);                           // overlapping tops never z-fight
      // flying in low over the ground from the far side (-W), tumbling
      const side = -(0.5 + R() * 0.7);
      bl.from = { x: W.x * side * 16 + U.x * (R() - 0.2) * 10, y: 4 + R() * 9, z: W.z * side * 16 + U.z * (R() - 0.2) * 10 };
      bl.spin = { x: (R() - 0.5) * 7, y: (R() - 0.5) * 7, z: (R() - 0.5) * 7 };
      bl.crumble = bl.b + CRUMBLE + R() * 1.2;
      bl.fall = { x: (R() - 0.5) * 2, z: (R() - 0.5) * 2, rx: (R() - 0.5) * 3, rz: (R() - 0.5) * 3 };
    });
    S.road = ['block_a', 'block_b', 'block_c'].map((n, k) => inst(geo(n), mat.road, Math.max(1, counts[k]), { shadow: true, receive: true }));
    S.roadTop = ['block_a', 'block_b', 'block_c'].map(n => geo(n).boundingBox.max.y);   // road top stays at y = 0
  }

  // ---------------- a few floating stones over the corridor, kicked pebbles, edge flyers
  {
    const g = ['rock_a', 'rock_b', 'rock_c', 'rock_d'].map(geo);
    const per = LOW ? 6 : 10;
    S.field = g.map(gg => ({ mesh: inst(gg, mat.rock, per, { shadow: true }), items: [] }));
    for (let k = 0; k < 4; k++) for (let i = 0; i < per; i++) {
      const b = fromBeat + R() * (B1 - fromBeat + 6), p = path.at(b), side = R() < 0.6 ? -1 : 1;
      const lat = side * (6 + R() * 12);
      S.field[k].items.push({ x: p.x + W.x * lat, z: p.z + W.z * lat, y: 5 + R() * 9, s: (k === 1 ? 1.2 : 0.8) * (0.6 + R() * 1.1),
        ph: R() * 6.28, sp: 0.3 + R() * 0.5, rx: R() * 6.28, ry: R() * 6.28, wr: (R() - 0.5) * 0.4 });
    }
    S.pebbles = inst(g[2], mat.rock, 96);
    S.pebbleNext = 0; S.bursts = [];
    S.flyers = inst(g[0], mat.rock, 6);
    S.flights = [];
    const cs = path.corners;
    for (let i = 1; i < cs.length; i++) {
      const a = cs[i - 1].beat, b = cs[i].beat;
      if (a >= B0 && a < B1 && b - a >= 1.5) S.flights.push({ b: a + (b - a) * 0.5, dur: 0.75, k: S.flights.length, s: 2.2 + R() * 1.6 });
    }
  }

  // ---------------- clouds: the bank the line bursts out of at bar 9 (nothing else: the fog closes the frame)
  {
    S.cloudMesh = [inst(geo('cloud_a'), mat.cloud, 40)];
    S.clouds = [];
    for (let i = 0; i < 34; i++) {
      const b = 28 + R() * 6, p = path.at(b), side = R() < 0.5 ? -1 : 1;
      const lat = side * (3.5 + R() * 16);
      S.clouds.push({ bank: true, x: p.x + W.x * lat + U.x * (R() - 0.5) * 6, z: p.z + W.z * lat + U.z * (R() - 0.5) * 6,
        y: -3 + R() * 10, s: 4 + R() * 7, side, push: 24 + R() * 26, ry: R() * 6.28, m: 0, i });
    }
  }

  // ---------------- light: shafts falling through the overcast, the final pillar, glows and dust
  {
    const grad = canvasTex(4, 128, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.85, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    // the final light pillar: the shared art/models/common_pillar.glb (unit beam + core + ground ring)
    const P = meshesOf(ctx.assets && ctx.assets.pillar);
    const beamMat = (hex, op, map) => { const m = new T.MeshBasicMaterial({ color: hex, alphaMap: map, transparent: true, opacity: op,
      blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); S.own.push(m); return m; };
    const pg = n => P[n] ? P[n].geometry : null;
    S.beam = new T.Group(); S.beam.position.set(S.towerXZ.x, S.topY, S.towerXZ.z); S.beam.visible = false; S.group.add(S.beam);
    S.beamBody = new T.Mesh(pg('common_pillar') || new T.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0), beamMat(pal.pal_beam, 0.2, grad));
    S.beamCore = new T.Mesh(pg('core') || new T.CylinderGeometry(0.45, 0.45, 1, 12, 1, true).translate(0, 0.5, 0), beamMat(pal.pal_beam_core, 0.4, grad));
    S.beamRing = new T.Mesh(pg('ring') || new T.RingGeometry(1.15, 1.9, 24).rotateX(-Math.PI / 2), beamMat(pal.pal_beam_ring, 0.8));
    S.beam.add(S.beamBody, S.beamCore, S.beamRing);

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
    if (gem && gem.beat >= B0 && gem.beat < B1) {             // the shared shard (art/models/common_shard.glb)
      const p = path.at(gem.beat);
      const sh = meshesOf(ctx.assets && ctx.assets.shard);
      const o = new T.Group(); o.position.set(p.x, 0.9, p.z); S.group.add(o);
      const shell = new T.MeshLambertMaterial({ color: pal.pal_shard, emissive: new T.Color(pal.pal_shard).multiplyScalar(0.35), transparent: true, opacity: 0.85 });
      const core = new T.MeshBasicMaterial({ color: pal.pal_shard_core });
      const sg = sh.shell || sh.common_shard, cg = sh.core;
      const body = new T.Mesh(sg ? sg.geometry : new T.OctahedronGeometry(0.55, 0), shell);
      o.add(body);
      if (cg) o.add(new T.Mesh(cg.geometry, core));
      const sm = new T.SpriteMaterial({ map: S.glowTex, color: pal.pal_shard_core, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
      const halo = new T.Sprite(sm); halo.scale.set(3.6, 3.6, 1); halo.position.y = 1.05; o.add(halo);
      S.own.push(shell, core, sm);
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
  const cam = ctx.camera ? ctx.camera.position : camPose(beat, head);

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
    let x = bl.x, y = -S.roadTop[bl.type] + bl.dy, z = bl.z, rx = 0, ry = bl.ry, rz = 0, s = 1;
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
      const y0 = S.baseY + k * STOREY_H * S.TS;
      if (fb === null || beat < fb) { hide(S.storeys, k); return; }
      const tt = (beat - fb) * SPB, fallT = 0.3;
      let y = y0;
      if (tt < fallT) y = y0 + 40 * (1 - inQuad(tt / fallT));
      else { y = y0 - 0.5 * Math.exp(-(tt - fallT) * 9) * Math.sin((tt - fallT) * 30); if (tt < fallT + 1.2) slam = { tt: tt - fallT, y: y0 }; }
      put(S.storeys, k, tx, y, tz, 0, ry + (k % 2) * 0.02, 0, S.TS);
    });
    S.storeys.instanceMatrix.needsUpdate = true;
    // arms: 61 -> -U, 62 -> +U, 63 -> both W arms
    const armY = S.topY - (STOREY_H / 2 + 3.6 * 1.15) * S.TS;   // arm mesh sits on its bottom; centre it on the top storey
    const dirs = [[-1, 0], [1, 0], [0, 1], [0, -1]];
    const armTap = [0, 1, 2, 2];
    for (let a = 0; a < 4; a++) {
      const t = S.armTaps[armTap[a]];
      const fb = t ? firedAt(t.beat) : null;
      if (fb === null || beat < fb) { hide(S.arms, a); continue; }
      const k = outBack(((beat - fb) * SPB) / 0.32);
      const d = dirs[a], ang = Math.atan2(-(d[0] * U.z + d[1] * W.z), d[0] * U.x + d[1] * W.x);
      put(S.arms, a, tx, armY, tz, 0, ang, 0, 2 * S.TS * Math.max(0.05, k), 1.15 * S.TS, 1.15 * S.TS);
    }
    S.arms.instanceMatrix.needsUpdate = true;
    const cf = S.capTap ? firedAt(S.capTap.beat) : null;
    if (cf === null || beat < cf) hide(S.cap, 0);
    else {
      const tt = (beat - cf) * SPB;
      const y = S.topY + 0.2 + (tt < 0.28 ? 35 * (1 - inQuad(tt / 0.28)) : -0.4 * Math.exp(-(tt - 0.28) * 9) * Math.sin((tt - 0.28) * 30));
      put(S.cap, 0, tx, y, tz, 0, ry, 0, S.TS);
      if (tt >= 0.28 && tt < 1.5) slam = { tt: tt - 0.28, y: S.topY };
    }
    S.cap.instanceMatrix.needsUpdate = true;
    const BD = S.bigDust, TF = S.towerFlash;
    if (slam) {
      BD.visible = true; BD.position.set(tx, slam.y + 0.3, tz); BD.scale.setScalar(5 + 11 * outCubic(slam.tt / 1.1));
      BD.material.opacity = 0.7 * (1 - smooth(slam.tt / 1.1));
      TF.visible = true; TF.position.set(tx, slam.y + 0.6, tz); TF.scale.setScalar(8 + 5 * slam.tt);
      TF.material.opacity = 0.9 * (1 - smooth(slam.tt / 0.6));
    } else { BD.visible = false; TF.visible = false; }
    // the light pillar on bar 17 beat 1, once the spire is on
    const on = cf !== null && beat >= B1 - 0.02;
    S.beam.visible = on;
    if (on) {                                                   // drops out of the clouds onto the spire
      const tt = (beat - B1) * SPB, k = outCubic(tt / 0.18), w = 2.6 * k * (1 + 0.4 * Math.exp(-tt * 4));
      S.beam.position.y = S.topY + 0.2;
      S.beamBody.scale.set(w, 900, w); S.beamCore.scale.set(w, 900, w);
      S.beamRing.scale.set(w * (1 + 1.5 * outCubic(tt / 0.8)), 1, w * (1 + 1.5 * outCubic(tt / 0.8)));
      S.beamBody.material.opacity = 0.08 + 0.22 * Math.exp(-tt * 3);
      S.beamCore.material.opacity = 0.2 + 0.35 * Math.exp(-tt * 3);
      S.beamRing.material.opacity = 0.5 * Math.exp(-tt * 2);
    }
  }

  // ---- the ground answering taps: blocks snap up, a stone drops from the sky, a house pops up
  let cellsDirty = false;
  for (const r of S.reacts) {
    const fb = firedAt(r.tap);
    const want = fb === null || beat < fb ? r.from : lerp(r.from, r.to, outBack(((beat - fb) * SPB) / r.dur));
    if (want !== r.cell.dy) { r.cell.dy = want; S.putCell(r.cell); cellsDirty = true; }
  }
  if (cellsDirty) S.terrain.forEach(m => (m.instanceMatrix.needsUpdate = true));
  S.drops.forEach((d, i) => {
    const fb = firedAt(d.tap);
    if (fb === null || beat < fb) { hide(S.dropMesh, i); return; }
    const tt = (beat - fb) * SPB, y0 = d.cell.top + d.cell.dy;
    const y = tt < 0.26 ? y0 + 30 * (1 - inQuad(tt / 0.26)) : y0 - 0.3 * Math.exp(-(tt - 0.26) * 9) * Math.sin((tt - 0.26) * 30);
    put(S.dropMesh, i, d.cell.x, y, d.cell.z, 0, d.cell.ry + 0.3, 0, d.s);
    if (tt >= 0.26 && tt < 1.2) {                                // its own dust ring where it lands
      const D = S.bigDust; D.visible = true; D.position.set(d.cell.x, y0 + 0.2, d.cell.z);
      D.scale.setScalar(3 + 4 * outCubic((tt - 0.26) / 0.9)); D.material.opacity = 0.7 * (1 - smooth((tt - 0.26) / 0.9));
    }
  });
  S.dropMesh.instanceMatrix.needsUpdate = true;
  for (const h of S.houses) {
    const fb = firedAt(h.tap), m = S.houseMesh[h.k];
    if (fb === null || beat < fb) { hide(m, h.i); continue; }
    const k = outBack(((beat - fb) * SPB) / 0.25);
    put(m, h.i, h.cell.x, h.cell.top + h.cell.dy, h.cell.z, 0, h.ry, 0, h.s * Math.max(0.01, k), h.s * Math.max(0.01, k) * (1 + 0.15 * (1 - k)), h.s * Math.max(0.01, k));
  }
  S.houseMesh.forEach(m => (m.instanceMatrix.needsUpdate = true));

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
    // overhead camera: the rock skims up one side edge of the frame, close to the lens, never over the line
    const C = ctx.camera;
    if (!C) continue;
    const depth = 11, side = fl.k % 2 ? 1 : -1;
    const tv = Math.tan(C.fov * Math.PI / 360), th = tv * C.aspect;
    V.set(side * th * depth * 0.88, (lerp(-1.3, 1.3, t)) * tv * depth, -depth).applyMatrix4(C.matrixWorld);
    put(S.flyers, fl.k % 6, V.x, V.y, V.z, t * 5, t * 3, t * 2, fl.s * 0.55);
  }
  S.flyers.instanceMatrix.needsUpdate = true;

  // ---- clouds
  const tear = smooth((beat - (B0 - 0.05)) / 1.6);
  S.cloudMesh.forEach(m => { for (let i = 0; i < 40; i++) hide(m, i); });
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
      g.o.visible = true; g.o.position.set(g.p.x, 0.9 + Math.sin(sec * 3) * 0.18, g.p.z);
      g.o.rotation.y = sec * 1.6; g.o.scale.setScalar(1); g.halo.material.opacity = 0.75 + 0.25 * Math.sin(sec * 5);
    } else if (t < 1.4) {                                            // taken: a flash, then it flies to the tower
      const k = smooth((t - 0.2) / 1.2);
      g.o.position.set(lerp(g.p.x, S.towerXZ.x, k), lerp(0.9, S.topY - 3, k) + Math.sin(k * Math.PI) * 10, lerp(g.p.z, S.towerXZ.z, k));
      g.o.scale.setScalar(t < 0.2 ? 1 + t * 5 : 2 * (1 - k) + 0.4);
      g.halo.material.opacity = 1;
    } else g.o.visible = false;
  }
  S.lastBeat = beat;
}

// ---------------------------------------------------------------- camera (storyboard section 3)
// yaw: degrees around the line head, 0 = behind it along the stairs, +90 = out on the B (+W) side.
// docs/handoff.md "镜头角度规则": overhead by default (pitch 40-60 deg, 2+ s of road ahead), special
// angles only where no tap comes for 1.5+ beats, back to overhead 1 beat before the next tap.
// Default: behind and above the head, pitch ~48 deg; it breathes a little with the bar.
function overhead(beat) {
  const into = beat - Math.floor(beat / 4) * 4;
  return { yaw: 20 + 6 * Math.sin(beat * Math.PI / 16), distance: 19, height: 21 + 0.6 * Math.cos(into * Math.PI / 2), pitch: 0, fov: 55 };
}
// The one special shot: the longest gap (bar 10, beats 37.75 -> 40): low and side-on with the tower
// rising ahead, back to overhead by beat 39.
const SPECIAL = [{ from: 37.75, to: 39, hint: () => ({ yaw: 72, distance: 18, height: 5, pitch: 3, fov: 56 }) }];
function blend(a, b, k) { const o = {}; for (const key of Object.keys(a)) o[key] = lerp(a[key], b[key], k); return o; }
function camera(ctx, beat) {
  if (!S) return null;
  let h = overhead(beat);
  if (beat >= B0 - 0.05 && beat < B0 + 1) {               // the reveal at bar 9: a high wide overhead, settling by beat 33
    const k = smooth((beat - B0) / 1);
    h = blend({ yaw: 26, distance: 30, height: 42, pitch: 0, fov: 58 }, h, k);
  }
  if (beat >= 60 && beat < B1 + 2) {                       // bar 16: lift a little to see the tower finished ahead
    const k = smooth((beat - 60) / 3);
    h = blend(h, { yaw: 18, distance: 24, height: 29, pitch: 0, fov: 56 }, k);
  }
  for (const sp of SPECIAL) {
    if (beat < sp.from || beat >= sp.to) continue;
    const k = smooth((beat - sp.from) / 0.35) * (1 - smooth((beat - (sp.to - 0.45)) / 0.45));
    h = blend(h, sp.hint(beat), k);
  }
  return h;
}
// share of the section's time that is overhead (pitch 40-60 deg): for the storyboard and the report
export function overheadShare(step = 1 / 48) {
  let n = 0, ok = 0;
  for (let b = B0; b < B1; b += step) {
    const h = camera(null, b); n++;
    const pitch = Math.atan2(h.height - 0.6, h.distance) * 180 / Math.PI;
    if (pitch >= 40 && pitch <= 60) ok++;
  }
  return ok / n;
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
    city: 'art/models/build_city.glb', cloud: 'art/models/build_cloud.glb', terrain: 'art/models/build_terrain.glb',
    shard: 'art/models/common_shard.glb', pillar: 'art/models/common_pillar.glb',
  },
  road: 'hidden',             // the road is this section's own flying stones; judging still uses the chart path
  palette: PALETTE,
  build, onTap, update, camera, dispose,
  // for the test page and the engine's debugging
  debug: () => S && { overhead: +overheadShare().toFixed(3), events: S.events.length, stats: { ...(S.stats || {}) }, fired: S.fired.size, taps: S.taps.length },
};
