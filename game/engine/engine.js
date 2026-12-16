// Shelter · the engine (docs/handoff.md "引擎接口"). Strings the sections together in chart order:
// music clock, the chart path, judging (game/slice/core.js), the line, the road modes, the camera
// from each section's hints (head kept in the centre box), lights and fog from each palette, the
// post look, loading, the title / fail / finish cards.
//
// URL: ?from=<section id, folder name or beat>  ?mute (no audio at all)  ?auto (taps itself)
//      ?until=BEAT (finish there)  ?at=BEAT (3x fast-forward to BEAT, then hold: for screenshots)
//      ?fps  ?low (phone quality)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { walk, at, makeRoad, metersPerBeat, Line, ROAD_HALF } from '../slice/core.js';
import { Music } from './audio.js';
import { Post } from './post.js';
import { fx, updateTweens, clearTweens, clamp, lerp, smooth } from './tween.js';
import { poseFromHint, lensFor, blendPose } from './camera.js';
import { COMPAT } from './compat.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps'), LOW = Q.has('low') || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600);
const AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;      // ?auto starts by itself; the 自动 button switches it any time
const UNTIL = Q.has('until') ? Number(Q.get('until')) : null;
const PRE = 8, POST = 4;           // a section is built and updated from 8 beats before its first bar to 4 after its last
// The default camera (docs/handoff.md "镜头角度规则"): top-down from behind and above the head, 52° down, aimed
// 4 m ahead of the head so about 3 s of road ahead is in view. A section's own camera() hint is used only
// while the next tap is more than ~1.5 beats away; from there the engine blends back to this, so the view
// is top-down by 1 beat before every tap whatever the section asks for.
const DEFAULT_CAM = { yaw: 0, pitch: 52, distance: 34, height: 0, lead: 4, fov: 50 };
const GUARD_FREE = 1.75, GUARD_DEFAULT = 1.15;   // beats before the next tap: hint fully allowed / fully default
const CAMSTATS = Q.has('camstats');
const DEFAULT_FOG = [45, 100];        // metres from the camera: the default camera sits ~40 m from the head
const TOP_HAZE = 0.32;                // the top of the picture fades softly into the fog colour (look.topHaze / palette.topHaze)
const HANDOVER = 2.0;              // beats the camera takes to blend from one section's shots into the next
const LEAD = 2.0;                  // 'steps' road: a slab is in place this many beats before the line gets there
const $ = id => document.getElementById(id);
const errors = [];
const errOnce = new Set();
function safe(label, fn) {
  try { return fn(); } catch (e) {
    if (!errOnce.has(label)) { errOnce.add(label); errors.push(label + ': ' + e.message); console.error(label, e); }
    return undefined;
  }
}

// ---------------------------------------------------------------- placeholder for a section not delivered yet
function placeholder(cs) {
  let S = null;
  return {
    id: cs.id, bars: cs.bars, scene: cs.scene, placeholder: true, road: 'visible',
    palette: { sky: '#1d2129', fog: '#1d2129', fogDensity: 0.006, key: '#fff4e6', hemiSky: '#8a96aa', hemiGround: '#2a2a30', road: '#d9d4ca' },
    build(ctx) {
      const T = ctx.THREE, B0 = (cs.bars[0] - 1) * 4, B1 = cs.bars[1] * 4;
      const a = ctx.path.pointAt(B0), b = ctx.path.pointAt(B1);
      const g = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: '#2c313b', roughness: 1 }));
      g.rotation.x = -Math.PI / 2; g.receiveShadow = true;
      g.scale.set(Math.abs(b.x - a.x) + 120, Math.abs(b.z - a.z) + 120, 1); g.position.set((a.x + b.x) / 2, -0.36, (a.z + b.z) / 2);
      ctx.scene.add(g);
      const cube = new T.Mesh(new T.BoxGeometry(1.4, 1.4, 1.4), new T.MeshStandardMaterial({ color: '#c9c2b4', emissive: '#000000', roughness: 0.6 }));
      cube.castShadow = true; cube.visible = false; ctx.scene.add(cube);
      S = { cube, pool: [] };
    },
    onTap(ctx, tap) {                               // something answers every tap even here
      const c = S.cube.clone(); c.material = S.cube.material.clone();
      const side = tap.dir === 'A' ? new ctx.THREE.Vector3(0, 0, -2.4) : new ctx.THREE.Vector3(-2.4, 0, 0);
      c.position.set(tap.x, 0.7, tap.z).add(side); ctx.scene.add(c); S.pool.push(c);
      if (S.pool.length > 24) { const o = S.pool.shift(); ctx.scene.remove(o); }
      ctx.fx.pop(c); ctx.fx.glow(c.material, { peak: 1.2, dur: 0.5, color: new ctx.THREE.Color('#ffd9a8') });
    },
    camera() { return { height: 9, distance: 20, yaw: 0, pitch: 3, fov: 56 }; },
  };
}

// ---------------------------------------------------------------- boot
export async function boot({ root = '../', sections: manifest = {}, ui = {} } = {}) {
  const setStatus = t => { if ($('status')) $('status').textContent = t; };
  window.addEventListener('error', e => errors.push('window: ' + e.message));
  window.addEventListener('unhandledrejection', e => errors.push('promise: ' + (e.reason && e.reason.message || e.reason)));

  // ---------- chart and the whole-level path
  const chart = await (await fetch(root + 'chart/shelter.chart.json', { cache: 'no-cache' })).json();
  const mpb = metersPerBeat(chart), spb = 60 / chart.audio.bpm, OFF = chart.audio.offset_s;
  const allTaps = chart.taps.map(t => +t.beat).sort((a, b) => a - b);
  const secs = chart.sections.map(cs => ({ cs, id: cs.id, B0: (cs.bars[0] - 1) * 4, B1: cs.bars[1] * 4 }));
  const SONG_END = secs[secs.length - 1].B1;
  const G = walk(allTaps, -2, -2 * mpb, 0, chart.line.start_dir, SONG_END + 16, mpb).pts;
  const pointAt = b => { const [x, z] = at(G, b); return new THREE.Vector3(x, 0, z); };
  const dirAt = b => { for (let i = 1; i < G.length; i++) if (b < G[i].beat) return G[i].x !== G[i - 1].x ? 'A' : 'B'; return 'A'; };
  const path = { pointAt, at: pointAt, dirAt, corners: G.slice(1, -1).map(p => ({ beat: p.beat, x: p.x, z: p.z })) };

  // ---------- the section modules (a missing or broken one becomes a flat placeholder)
  setStatus('正在读段落……');
  for (const s of secs) {
    const url = manifest[s.id];
    if (url) {
      try { s.def = (await import(new URL(url, location.href).href)).default; } catch (e) { errors.push(`import ${s.id}: ${e.message}`); console.error(e); }
    }
    if (!s.def) s.def = placeholder(s.cs);
    s.folder = url ? url.split('/').slice(-2, -1)[0] : s.id;
    s.compat = COMPAT[s.id] || {};
    s.mode = s.def.cameraMode || s.compat.cameraMode || 'diag';
  }
  const secAt = b => secs.find(s => b >= s.B0 && b < s.B1) || (b < 0 ? secs[0] : secs[secs.length - 1]);

  // ---------- where this run starts and ends
  const fromQ = Q.get('from');
  let START = -2;
  if (fromQ !== null && fromQ !== '') {
    if (!isNaN(+fromQ)) START = +fromQ;
    else { const s = secs.find(x => x.id === fromQ || x.folder === fromQ); if (s) START = s.B0 === 0 ? -2 : s.B0 - 4; }
  }
  const START0 = START;
  const lastDelivered = [...secs].reverse().find(s => !s.def.placeholder);
  const END = UNTIL ?? SONG_END;

  // ---------- renderer, scene, lights, post
  const canvas = $('cv');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let renderScale = Math.min(devicePixelRatio || 1, LOW ? 1.25 : 1.5);
  renderer.setPixelRatio(renderScale);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#15122e');
  scene.fog = new THREE.FogExp2(0x15122e, 0.002);
  const cam = new THREE.PerspectiveCamera(56, 1, 0.3, 6000);
  const post = new Post(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.castShadow = true; key.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 0.6);
  scene.add(key, key.target, hemi);
  const lights = { key, hemi };
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    const dpr = renderer.getPixelRatio();
    post.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr));
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- the line (room for a second one: the father's amber line, bars 73-96, docs/handoff.md)
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const mkLine = color => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: 0.5 });
    const mesh = new THREE.InstancedMesh(unit, mat, 200); mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = 0;
    scene.add(mesh); return { mesh, mat, offset: new THREE.Vector3() };
  };
  const lines = [mkLine(0xff86b0)];             // lines[1] (amber, offset sideways) is added at bar 73 later
  const controlled = 0;                          // which line the judging and the camera follow
  const headLight = new THREE.PointLight(0xff7aa8, 20, 14, 2); scene.add(headLight);
  const fallCube = new THREE.Mesh(unit, lines[0].mat); fallCube.visible = false; scene.add(fallCube);
  const HEAD = new THREE.Vector3();

  const lineY = b => { const s = secAt(b); return s.def.lineY ? (safe(s.id + '.lineY', () => s.def.lineY(b)) ?? 0) : 0; };
  const breaks = secs.flatMap(s => s.def.lineBreaks || []);
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
  function drawLine(line, beat) {
    const cs = line.corners, L = lines[controlled]; let n = 0;
    let i0 = 0; while (i0 < cs.length - 1 && cs[i0 + 1].beat < beat - 60) i0++;
    const box = (b0, b1) => {
      if (b1 - b0 < 1e-4 || n >= 199) return;
      const [x0, z0] = line.posAt(b0), [x1, z1] = line.posAt(b1);
      _p.set((x0 + x1) / 2, lineY(b1 - 1e-3) + 0.5, (z0 + z1) / 2); _s.set(Math.abs(x1 - x0) + 1, 1, Math.abs(z1 - z0) + 1);
      _m.compose(_p, _q, _s); L.mesh.setMatrixAt(n++, _m);
    };
    const pieces = (b0, b1) => { let a = b0; for (const k of breaks) if (k > a && k < b1) { box(a, k); a = k; } box(a, b1); };
    for (let i = i0 + 1; i < cs.length && cs[i].beat <= beat; i++) pieces(cs[i - 1].beat, cs[i].beat);
    let i = cs.length - 1; while (i > 0 && cs[i].beat > beat) i--;
    pieces(Math.max(cs[i].beat, cs[i0].beat), Math.max(beat, cs[i].beat));
    L.mesh.count = n; L.mesh.instanceMatrix.needsUpdate = true;
    const [hx, hz] = line.posAt(beat);
    return HEAD.set(hx, lineY(beat) + 0.5, hz);
  }

  // ---------- road modes drawn by the engine: 'visible' (pale slabs) and 'steps' (slabs rising ahead)
  function buildEngineRoad(s) {
    const mode = s.def.road ?? 'visible';
    if (mode !== 'visible' && mode !== 'steps') return;
    const segs = [];
    for (let i = 1; i < G.length; i++) {
      const a = G[i - 1], b = G[i];
      if (b.beat <= s.B0 - (s.B0 === 0 ? 3 : 0) || a.beat >= s.B1) continue;
      segs.push({ b0: a.beat, x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF, z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF });
    }
    const pal = s.def.palette || {};
    const mat = new THREE.MeshStandardMaterial({ color: pal.road || '#d9d4ca', roughness: 0.6,
      emissive: pal.roadGlow || '#000000', emissiveIntensity: pal.roadGlow ? 0.25 : 0 });
    const mesh = new THREE.InstancedMesh(unit, mat, Math.max(1, segs.length)); mesh.receiveShadow = true; mesh.frustumCulled = false;
    s.group.add(mesh);
    s.road = { mode, segs, mesh };
    placeRoad(s, -1e9);
  }
  function placeRoad(s, beat) {
    const r = s.road; if (!r) return;
    r.segs.forEach((g, i) => {
      const k = r.mode === 'steps' ? smooth((beat + LEAD + 1 - g.b0) / 1) : 1;
      _p.set((g.x0 + g.x1) / 2, -0.175 - 9 * (1 - k), (g.z0 + g.z1) / 2); _s.set(g.x1 - g.x0, 0.35, g.z1 - g.z0);
      if (r.mode === 'steps' && k <= 0) _s.set(1e-4, 1e-4, 1e-4);
      _m.compose(_p, _q, _s); r.mesh.setMatrixAt(i, _m);
    });
    r.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- a scene group per section; fog / background / environment pass through to the real scene
  // Only the section leading the music ("on stage") reaches the real fog, sky and lights. A section that is
  // warming up before its first bar or winding down after its last gets stand-ins, so it can keep animating
  // its own fog and lights without fighting the one on stage.
  let stage = null;
  function sectionGroup(s) {
    const g = new THREE.Group();
    s.shadow = { fog: null, background: null, environment: null,
      lights: { key: new THREE.DirectionalLight(), hemi: new THREE.HemisphereLight() }, headLight: new THREE.PointLight() };
    for (const k of ['fog', 'background', 'environment'])
      Object.defineProperty(g, k, { get: () => stage === s ? scene[k] : s.shadow[k],
        set: v => { if (stage === s) scene[k] = v; else s.shadow[k] = v; }, configurable: true });
    g.visible = false; scene.add(g); return g;
  }
  function fogFor(s) {
    const p = s.def.palette || {}, fc = s.compat.fog || {};
    const col = new THREE.Color(p.fog || p.sky || '#000000');
    if (p.fogDensity != null || (fc.density != null && p.fogNear == null)) return new THREE.FogExp2(col, p.fogDensity ?? fc.density);
    // the default: close linear fog fitted to the top-down camera, so the corridor along the road is all
    // there is and the top of the picture melts into the sky colour (docs/handoff.md "建模范围")
    return new THREE.Fog(col, p.fogNear ?? fc.near ?? DEFAULT_FOG[0], p.fogFar ?? fc.far ?? DEFAULT_FOG[1]);
  }
  function offStage(s) {                 // give a section its own stand-in fog and sky when it leaves the stage
    if (!s || !s.shadow) return;
    s.shadow.fog = scene.fog && scene.fog.clone ? scene.fog.clone() : fogFor(s);
    s.shadow.background = scene.background && scene.background.clone ? scene.background.clone() : null;
  }

  // ---------- palette: lights, fog, sky and the base look, applied when a section takes over
  const sunDir = new THREE.Vector3();
  // A snapshot of everything a palette sets, so a hand-over between sections can crossfade.
  function snap() {
    const f = scene.fog;
    return { bg: scene.background && scene.background.isColor ? scene.background.clone() : null,
      fogC: f ? f.color.clone() : new THREE.Color(0), near: f && f.isFog ? f.near : 0,
      far: f ? (f.isFog ? f.far : Math.min(4000, 2.3 / Math.max(1e-5, f.density))) : 4000,
      dens: f ? (f.isFogExp2 ? f.density : 2.3 / Math.max(1, f.far)) : 0,
      keyC: key.color.clone(), keyI: key.intensity, hemiC: hemi.color.clone(), hemiG: hemi.groundColor.clone(), hemiI: hemi.intensity,
      sun: sunDir.clone() };
  }
  let trans = null;
  const SEAM = 1.4;                       // seconds a hand-over crossfades the sky, fog and light
  function applyPalette(s, blend = false) {
    const from = blend ? snap() : null;
    offStage(stage);
    stage = s;
    const p = s.def.palette || {}, c = s.compat;
    scene.fog = fogFor(s);
    scene.background = new THREE.Color(p.sky || p.fog || '#000000');      // the section's sky colour, no horizon
    key.color.set(c.keyColor || p.key || '#ffffff'); key.intensity = p.keyIntensity ?? c.key ?? 1.8;
    key.castShadow = p.shadows !== false;
    hemi.color.set(p.hemiSky || c.hemiSky || p.sky || '#ffffff'); hemi.groundColor.set(p.hemiGround || c.hemiGround || '#333333');
    hemi.intensity = p.hemiIntensity ?? c.hemi ?? 1.2;
    headLight.intensity = p.headLight ?? 20;
    const sd = p.sun || c.sun || [-0.4, 1.1, -0.6];
    sunDir.set(...sd).normalize();
    trans = blend ? { t0: performance.now(), from, to: snap(), bg: new THREE.Color() } : null;
    s.baseLook = { topHaze: p.topHaze ?? TOP_HAZE, exposure: p.exposure ?? c.exposure ?? 1.0, aces: p.aces ?? c.aces ?? 0, bloom: p.bloom ?? 0.45, thr: p.bloomThr ?? c.bloomThr ?? 1.0,
      vig: 0.22, sat: 1.0, lift: 0, tint: [1, 1, 1], flash: 0, con: 1, desat: 0, split: 0, tear: 0, seed: 0 };
  }

  function runTransition(now) {
    if (!trans) return;
    const k = smooth((now - trans.t0) / 1000 / SEAM), A = trans.from, B = trans.to;
    if (A.bg && B.bg && scene.background && scene.background.isColor) scene.background.lerpColors(A.bg, B.bg, k);
    const f = scene.fog;
    if (f) {
      f.color.lerpColors(A.fogC, B.fogC, k);
      if (f.isFog) { f.near = lerp(A.near, B.near, k); f.far = lerp(A.far, B.far, k); }
      else f.density = Math.exp(lerp(Math.log(Math.max(1e-6, A.dens)), Math.log(Math.max(1e-6, B.dens)), k));
    }
    key.color.lerpColors(A.keyC, B.keyC, k); key.intensity = lerp(A.keyI, B.keyI, k);
    hemi.color.lerpColors(A.hemiC, B.hemiC, k); hemi.groundColor.lerpColors(A.hemiG, B.hemiG, k); hemi.intensity = lerp(A.hemiI, B.hemiI, k);
    sunDir.copy(A.sun).lerp(B.sun, k).normalize();
    if (k >= 1) trans = null;
  }

  // ---------- load and build every section this run reaches
  const loader = new GLTFLoader();
  const gltfCache = new Map();
  const loadGLB = url => { if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(root + url)); return gltfCache.get(url); };
  const need = secs.filter(s => s.B1 + POST > START);
  let loaded = 0, total = 0;
  for (const s of need) total += Object.keys(s.def.assets || {}).length;
  setStatus('正在加载模型……');
  await Promise.all(need.map(async s => {
    s.assets = {};
    await Promise.all(Object.entries(s.def.assets || {}).map(async ([k, url]) => {
      try { s.assets[k] = await loadGLB(url); } catch (e) { errors.push(`asset ${s.id}.${k}: ${e.message}`); console.error(e); }
      loaded++; setStatus(`正在加载模型 ${loaded}/${total}`);
    }));
  }));
  const ctxBase = {
    THREE, path, camera: cam, renderer, lights, chart, bpm: chart.audio.bpm, gems: chart.gems || [], quality: LOW ? 'low' : 'high',
    fx, fromBeat: START, lightsFollow: true, head: HEAD, headLight, lines, realScene: scene,
    makeRoad: (a, b) => makeRoad(chart, a, b),
  };
  async function buildSection(s) {
    applyPalette(s);                                    // so a section that reads the fog while building sees its own
    s.built = false;
    if (s.def.build) {
      try { await s.def.build(s.ctx); s.built = true; }
      catch (e) {
        errors.push(`build ${s.id}: ${e.message}`); console.error(e);
        if (!s.def.placeholder) {                     // keep the level playable: this section becomes flat road
          s.group.clear(); s.broken = true; s.def = placeholder(s.cs); s.mode = 'diag'; s.ctx.palette = s.def.palette;
          applyPalette(s);
          try { s.def.build(s.ctx); s.built = true; } catch (e2) { console.error(e2); }
        }
      }
    } else s.built = true;
    if (s.built) buildEngineRoad(s);
    s.touched = false;
  }
  for (const s of need) {
    s.group = sectionGroup(s);
    s.ctx = Object.assign({}, ctxBase, { scene: s.group, assets: s.assets, palette: s.def.palette || {},
      section: { id: s.id, bars: s.cs.bars, startBeat: s.B0, endBeat: s.B1 },
      progress: p => setStatus(`正在搭 ${s.id} ${Math.round(p * 100)}%`) });
    Object.defineProperty(s.ctx, 'lights', { get: () => stage === s ? lights : s.shadow.lights, enumerable: true });
    Object.defineProperty(s.ctx, 'headLight', { get: () => stage === s ? headLight : s.shadow.headLight, enumerable: true });
    setStatus(`正在搭 ${s.id}……`);
    await buildSection(s);
    await new Promise(r => setTimeout(r, 0));
  }
  renderer.compile(scene, cam);

  // ---------- judging road and line for this run
  let road, line, firstTapIdx, autoIdx;
  function newRun() {
    const p0 = pointAt(START), d0 = dirAt(START + 1e-6);
    const taps = allTaps.filter(b => b > START && b <= END);
    const pts = walk(taps, START, p0.x, p0.z, d0, END + 2, mpb).pts;
    const rects = [];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i];
      rects.push({ x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF, z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF }); }
    road = { taps, pts, rects, mpb, startBeat: START, endBeat: END + 2 };
    line = new Line(road, d0);
    firstTapIdx = allTaps.findIndex(b => b > START); autoIdx = 0;
  }
  newRun();

  // ---------- music
  const music = new Music(chart, { mute: MUTE, localUrl: root + 'audio/shelter_film_version.mp3' });
  let ready = false;
  function showReady() { ready = true; for (const id of ['pickLabel', 'silent']) if ($(id)) $(id).style.display = 'none'; if ($('hint')) $('hint').style.display = ''; }
  if (MUTE) { setStatus('静音'); showReady(); }
  else {
    const found = await music.find();
    if (found) { setStatus('音乐：' + found); showReady(); }
    else { setStatus('音乐只在你自己的设备上读取，不会上传。选一次，下次自动用。'); $('pickLabel').style.display = ''; $('silent').style.display = ''; }
  }

  // ---------- flow
  let state = 'title', stateSince = performance.now(), runStart = 0, failAt = null, owner = secAt(Math.max(START, 0));
  let auto = AUTO, swoop = true;
  const autoBtn = $('autoBtn');
  function showAuto() { if (autoBtn) { autoBtn.textContent = auto ? '自动：开' : '自动：关'; autoBtn.classList.toggle('on', auto); } }
  function setAuto(on) {
    auto = on; showAuto();
    if (auto && line) { const lastC = line.corners[line.corners.length - 1].beat; autoIdx = road.taps.findIndex(b => b > lastC + 1e-6); if (autoIdx < 0) autoIdx = road.taps.length; }
  }
  if (autoBtn) {
    autoBtn.addEventListener('pointerdown', e => e.stopPropagation());
    autoBtn.addEventListener('click', e => { e.stopPropagation(); setAuto(!auto); autoBtn.blur(); });
  }
  showAuto();
  function deliverTap(beat) {
    if (!line.tap(beat)) return;
    const idx = firstTapIdx + line.corners.length - 2, chartBeat = allTaps[idx] ?? beat;
    const c = line.corners[line.corners.length - 1], bar = Math.floor(chartBeat / 4) + 1;
    const tap = { index: idx, beat, chartBeat, sec: OFF + beat * spb, bar, beatInBar: chartBeat - (bar - 1) * 4 + 1, x: c.x, z: c.z, dir: line.dir };
    for (const s of need) {
      if (!s.built || !s.def.onTap) continue;
      if ((chartBeat >= s.B0 && chartBeat < s.B1) || Math.abs(chartBeat - s.B1) < 1e-6) safe(s.id + '.onTap', () => s.def.onTap(s.ctx, tap));
    }
  }
  async function startRun() {
    state = 'play'; stateSince = runStart = performance.now(); failAt = null;
    $('title').classList.add('hidden'); $('card').classList.add('hidden');
    if (AT !== null) $('title').style.display = 'none';
    if (!MUTE) await music.start(START); else { music.clock.mode = 'perf'; music.clock.startBeat = START; music.clock.p0 = performance.now() + 150; }
  }
  function fail(b) {
    state = 'fail'; failAt = b; stateSince = performance.now();
    if (!MUTE) music.stop(0.5);
    const cp = (chart.checkpoints || []).filter(c => c.beat > START && c.beat < b).pop();
    $('cardBig').textContent = clamp(Math.floor(Math.max(0, b) / SONG_END * 100), 0, 99) + '%';
    $('cardSub').textContent = `第 ${Math.max(1, Math.floor(b / 4) + 1)} 小节掉下去了` + (cp ? ' · 从皇冠处重来' : '');
    fail.restart = cp ? cp.respawn_beat : START;
    setTimeout(() => { if (state === 'fail') $('card').classList.remove('hidden'); }, 650);
    const [x, z] = line.posAt(b);
    fallCube.position.set(x, lineY(b) + 0.5, z); fallCube.visible = true;
    fallCube.userData = { vx: line.dir === 'A' ? 6 : 0, vz: line.dir === 'A' ? 0 : 6, vy: 2 };
  }
  function finish() {
    state = 'end'; stateSince = performance.now();
    if (!MUTE) music.stop(3.2);
    $('cardBig').textContent = END >= SONG_END ? '100%' : clamp(Math.floor(END / SONG_END * 100), 0, 99) + '%';
    $('cardSub').textContent = `到第 ${Math.floor(END / 4) + 1} 小节`;
    setTimeout(() => { if (state === 'end') $('card').classList.remove('hidden'); }, 2400);
  }
  // Start again from `beat` in place (no reload). A section that has a rewind(ctx, beat) is asked to forget
  // what happened after that beat; any other section that has already played is rebuilt in its own group.
  async function restartFrom(beat) {
    if (state === 'loading') return;
    state = 'loading'; stateSince = performance.now();
    START = beat; clearTweens();
    for (const s of need) {
      if (!s.built || s.B1 + POST <= beat) continue;
      if (s.def.rewind) { safe(s.id + '.rewind', () => s.def.rewind(s.ctx, beat)); continue; }
      if (!s.touched) continue;
      safe(s.id + '.dispose', () => s.def.dispose && s.def.dispose(s.ctx));
      s.group.clear(); s.road = null; s.ctx.fromBeat = beat;
      await buildSection(s);
    }
    owner = secAt(Math.max(beat, 0)); applyPalette(owner);
    newRun(); fallCube.visible = false; camInit = false; swoop = false; gIdx = 0; camW = 0;
    await startRun();
  }
  function onTap(perf) {
    if (state === 'title') { if (ready) startRun(); return; }
    if (state === 'play') { if (!auto) deliverTap(music.beatAt(perf) - music.latency / music.spb); return; }
    if (state === 'loading') return;
    if (performance.now() - stateSince < 700) return;
    if (state === 'fail') restartFrom(fail.restart);
    else if (state === 'end') restartFrom(START0);
  }
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
  for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('label,button')) return; e.preventDefault(); onTap(e.timeStamp); });
  addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) { e.preventDefault(); onTap(e.timeStamp); } });
  if ($('file')) $('file').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const bytes = await f.arrayBuffer();
    try { await music.useBytes(bytes); music.save(f.name, bytes); setStatus('音乐：' + f.name); showReady(); } catch (err) { setStatus('这个文件解码失败：' + err.message); }
  });
  if ($('silent')) $('silent').addEventListener('click', e => { e.stopPropagation(); setStatus('无声试玩（节拍照走）'); showReady(); });

  // ---------- camera
  const camPos = new THREE.Vector3(), camAim = new THREE.Vector3(); let camFov = 56, camInit = false, seamAt = -1e9;
  let gIdx = 0, camW = 0;
  // ?camstats: per section, the share of play time the camera is really top-down (looking 35° or more down,
  // within 40° of straight along the stairs) and the share the guard held it on the default.
  const camStats = {};
  let camStatsEl = null;
  if (CAMSTATS) { camStatsEl = document.createElement('pre'); camStatsEl.id = 'camstats';
    Object.assign(camStatsEl.style, { position: 'fixed', left: '8px', bottom: '6px', margin: 0, font: '12px/1.4 ui-monospace, monospace',
      color: '#fff', background: 'rgba(0,0,0,.45)', padding: '6px 8px', borderRadius: '6px', pointerEvents: 'none', zIndex: 6 });
    document.body.appendChild(camStatsEl); }
  const _d = new THREE.Vector3();
  function countCam(id, dt) {
    _d.copy(camAim).sub(camPos);
    const down = Math.atan2(-_d.y, Math.hypot(_d.x, _d.z)) * 180 / Math.PI;
    const head = Math.abs(Math.atan2(_d.z, _d.x) * 180 / Math.PI - 45);
    const c = camStats[id] || (camStats[id] = { t: 0, top: 0, held: 0 });
    c.t += dt; if (down >= 35 && head <= 40) c.top += dt; if (camW < 0.1) c.held += dt;
  }
  function placeCamera(pose, dt, follow) {
    if (!camInit || !follow) { camPos.copy(pose.pos); camAim.copy(pose.aim); camFov = pose.fov; camInit = true; }
    else {
      const tau = lerp(0.9, 0.3, smooth((performance.now() - seamAt) / 1000 / 1.6));   // a slower glide at hand-overs
      camPos.lerp(pose.pos, 1 - Math.exp(-dt / tau));
      camAim.lerp(pose.aim, 1 - Math.exp(-dt / 0.08));
      camFov += (pose.fov - camFov) * (1 - Math.exp(-dt / 0.3));
    }
    cam.position.copy(camPos); cam.fov = lensFor(camFov, cam.aspect); cam.updateProjectionMatrix(); cam.lookAt(camAim);
  }
  function hintPose(s, beat, head) {
    const h = s.built && s.def.camera ? safe(s.id + '.camera', () => s.def.camera(s.ctx, beat)) : null;
    return poseFromHint(h, head, lineY(beat), s.mode);
  }

  // ---------- frame
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 0, slow = 0; const fpsHist = [];
  let lookAces = owner.compat.aces ?? 0, lastLook = null; const lookS = {};
  function adapt(f) {
    if (state !== 'play') return;
    slow = f < 45 ? slow + 1 : 0;
    if (slow >= 3 && renderScale > 0.6) { renderScale = Math.max(0.6, renderScale - 0.15); renderer.setPixelRatio(renderScale); resize(); slow = 0; }
  }
  applyPalette(owner);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; adapt(fps); fpsHist.push(fps); if (fpsHist.length > 400) fpsHist.shift(); fpsAcc = 0; fpsN = 0; if (SHOW_FPS) $('fps').textContent = fps.toFixed(0) + ' fps · ' + owner.id; }

    let beat = START;
    if (state !== 'title' && state !== 'loading') {
      beat = AT !== null ? Math.min(AT, START + 3 * (now - runStart) / 1000 / spb) : music.beatAt(now);
      if (state === 'play') {
        if (auto) while (autoIdx < road.taps.length && road.taps[autoIdx] <= beat) deliverTap(road.taps[autoIdx++]);
        const f = line.judge(Math.min(beat, END));
        if (f !== null) fail(f);
        else if (beat >= END) finish();
      }
    }
    const shown = state === 'fail' ? failAt : state === 'end' ? Math.min(beat, END + 1.5) : Math.max(beat, START);
    const head = drawLine(line, shown);
    headLight.position.copy(head);

    // which section leads now; which ones are live (built, visible, updated)
    const own = secAt(shown);
    if (own !== owner) { owner = own; applyPalette(owner, state === 'play'); seamAt = now; }
    runTransition(now);
    if (fallCube.visible) {
      const d = fallCube.userData; d.vy -= 30 * dt;
      fallCube.position.x += d.vx * dt; fallCube.position.z += d.vz * dt; fallCube.position.y += d.vy * dt;
      fallCube.rotation.x += dt * 2.4; fallCube.rotation.z += dt * 1.6;
      if (fallCube.position.y < head.y - 40) fallCube.visible = false;
    }
    if (owner.compat.keyFromCamera) {        // drop1's style bible: key light from the camera's upper left, 45° up
      const bx = camPos.x - head.x, bz = camPos.z - head.z, bl = Math.hypot(bx, bz) || 1;
      key.position.set(head.x + (bx - bz) / bl * Math.SQRT1_2 * 60, head.y + 60, head.z + (bz + bx) / bl * Math.SQRT1_2 * 60);
    } else key.position.copy(head).addScaledVector(sunDir, 150);
    key.target.position.copy(head);

    updateTweens(dt);
    const live = need.filter(s => s.built && shown >= s.B0 - PRE && shown <= s.B1 + POST);
    for (const s of need) if (s.group) s.group.visible = live.includes(s);
    for (const s of live.filter(x => x !== owner).concat(live.includes(owner) ? [owner] : [])) {
      if (s.road) placeRoad(s, shown);
      if (typeof s.def.road === 'function') safe(s.id + '.road', () => s.def.road(s.ctx, shown));
      if (s.def.update) safe(s.id + '.update', () => s.def.update(s.ctx, shown, dt));
      if (state === 'play') s.touched = true;
    }

    // camera: the leading section's hint; a swoop in from the title view at the start
    let play = hintPose(owner, shown, head);
    // hand-over: for the first beats of a section the camera blends out of the previous section's hint, so a
    // big moment on the seam (drop1's last light pillar lands on bar 17 beat 1) is still in the picture
    const into = shown - owner.B0, prev = secs[secs.indexOf(owner) - 1];
    if (prev && prev.built && into >= 0 && into < HANDOVER && state !== 'title') {
      play = blendPose(hintPose(prev, shown, head), play, smooth(into / HANDOVER));
    }
    if (state === 'play' || state === 'fail') {
      while (gIdx < road.taps.length && road.taps[gIdx] <= shown) gIdx++;
      const gap = gIdx < road.taps.length ? road.taps[gIdx] - shown : 1e9;
      const wT = gap >= GUARD_FREE ? 1 : smooth((gap - GUARD_DEFAULT) / (GUARD_FREE - GUARD_DEFAULT));
      camW = wT < camW ? wT : camW + (wT - camW) * (1 - Math.exp(-dt / 0.35));      // back to top-down at once, out of it gently
      // where the road ahead drops (the intro's bed edge), look down more steeply so the road below stays in view
      let low = lineY(shown); for (let k = 0.5; k <= 3; k += 0.5) low = Math.min(low, lineY(shown + k));
      const steep = clamp((lineY(shown) - low) * 1.5, 0, 20);
      play = blendPose(poseFromHint(steep > 0 ? { ...DEFAULT_CAM, pitch: DEFAULT_CAM.pitch + steep } : DEFAULT_CAM, head, lineY(shown), 'orbit'), play, camW);
    }
    let pose = play;
    if (state === 'title') {
      const first = secAt(Math.max(START, 0));
      pose = first.def.titleCamera ? (safe(first.id + '.titleCamera', () => first.def.titleCamera(first.ctx, now / 1000)) || play) : play;
    } else {
      const tIn = (now - runStart) / 1000 / 1.4;
      if (swoop && tIn < 1 && secAt(Math.max(START, 0)).def.titleCamera) {
        const first = secAt(Math.max(START, 0));
        const from = safe(first.id + '.titleCamera', () => first.def.titleCamera(first.ctx, runStart / 1000));
        if (from) pose = blendPose(from, play, tIn < 0 ? 0 : tIn * tIn * (3 - 2 * tIn));
      }
    }
    placeCamera(pose, dt, state !== 'title' && (!swoop || (now - runStart) / 1000 > 1.4));
    if (state === 'play' && dt > 0 && (!swoop || (now - runStart) / 1000 > 1.4)) countCam(owner.id, dt);
    if (camStatsEl && fpsN === 0) camStatsEl.textContent = '俯视占比（目标 ≥ 80%）\n' + Object.entries(camStats).map(([k, c]) =>
      `${k.padEnd(8)} ${(c.top / c.t * 100).toFixed(0).padStart(3)}%  引擎压回 ${(c.held / c.t * 100).toFixed(0).padStart(3)}%  ${c.t.toFixed(0)}s`).join('\n');

    // the look: palette base, then the section's own look() on top; tone maps crossfade
    const base = owner.baseLook || {};
    const own2 = owner.def.look ? safe(owner.id + '.look', () => owner.def.look(owner.ctx, shown)) || {} : {};
    const look = Object.assign({}, base, own2);
    if (own2.saturation != null) look.sat = own2.saturation;
    if (own2.contrast != null) look.con = own2.contrast;
    if (own2.tearSeed != null) look.seed = own2.tearSeed;
    lookAces += ((look.aces ?? 0) - lookAces) * (1 - Math.exp(-dt / 0.4)); look.aces = lookAces;
    for (const k of ['exposure', 'bloom', 'thr', 'vig', 'sat', 'lift', 'con']) {     // glide, so a hand-over never pops
      if (look[k] == null) continue;
      lookS[k] = lookS[k] == null ? look[k] : lookS[k] + (look[k] - lookS[k]) * (1 - Math.exp(-dt / 0.35));
      look[k] = lookS[k];
    }
    const tS = (now - stateSince) / 1000;
    look.fail = state === 'fail' ? smooth(tS / 0.6) * 0.8 : 0;
    look.fade = state === 'end' ? smooth((tS - 1.5) / 2) * 0.2 : 0;
    if (scene.fog) look.hazeCol = scene.fog.color;
    if (!(own2.freeze && lastLook)) post.render(scene, cam, look);
    lastLook = look;

    const isDay = (scene.background && scene.background.isColor) ? scene.background.getHSL({}).l > 0.5 : false;
    document.body.classList.toggle('day', isDay);
    $('bar').style.width = (state === 'play' ? clamp((beat - START) / (END - START), 0, 1) * 100 : state === 'end' ? 100 : 0) + '%';
    $('bar').style.opacity = state === 'title' ? 0 : 1;
    window.__eng = { state, auto, camW: +camW.toFixed(2),
      camstats: Object.fromEntries(Object.entries(camStats).map(([k, c]) => [k, { top: +(c.top / c.t).toFixed(3), held: +(c.held / c.t).toFixed(3), secs: +c.t.toFixed(1) }])), beat: +beat.toFixed(3), failBeat: failAt, owner: owner.id, taps: line.corners.length - 1,
      fps: +fps.toFixed(1), fpsMin: fpsHist.length > 4 ? +Math.min(...fpsHist.slice(4)).toFixed(1) : 0,
      start: START, end: END, lastDelivered: lastDelivered && lastDelivered.id, errors,
      sections: secs.map(s => ({ id: s.id, folder: s.folder, placeholder: !!s.def.placeholder, broken: !!s.broken, built: !!s.built, live: !!(s.group && s.group.visible) })),
      calls: renderer.info.render.calls, scale: renderScale };
  }
  window.__dbg = { THREE, scene, cam, renderer, secs, path, post };
  setStatus(ready ? (MUTE ? '静音' : $('status').textContent) : $('status').textContent);
  $('title').classList.remove('loading');
  requestAnimationFrame(frame);
  if (AUTO) { ready = true; startRun(); }
  window.__eng_restart = b => restartFrom(b);
  return window.__eng;
}
