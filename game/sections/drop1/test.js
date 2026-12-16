// Drop 1 test page: a stand-in for game/engine/ with the same section interface (docs/handoff.md "引擎接口").
// Clock, judging and the road come from game/slice/core.js (read only). When the engine exists the
// section plugs in unchanged.
// URL flags: ?mute (never makes a sound)  ?auto (taps itself from the chart)  ?fps
//            ?at=BEAT (run to that beat and hold, for screenshots)  ?lowq (phone settings on desktop)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeRoad, Line, at } from '../../slice/core.js';
import section from './section.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps') || Q.has('auto');
const AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;
const ROOT = '../../../';
const START = 26, JUDGE_END = 64, END = 67;    // run from bar 7 beat 3; the section is beats 32-64
const PLAYER_FROM = 31.8;                      // taps before this (the intro's) are made for you
const SPB = 0.6;
const $ = id => document.getElementById(id);
const coarse = matchMedia('(pointer: coarse)').matches || Q.has('lowq');

// ---------------------------------------------------------------- renderer, scene, lights
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let scale = Math.min(devicePixelRatio || 1, coarse ? 2 : 1.5);
renderer.setPixelRatio(scale);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const pal = section.palette;
scene.background = new THREE.Color(pal.sky);
scene.fog = new THREE.Fog(pal.fog, 30, 95);     // the corridor ends in fog: only the strip around the road is built
const cam = new THREE.PerspectiveCamera(56, 1, 0.3, 6000);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const hemi = new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, 0.75);
const key = new THREE.DirectionalLight(pal.key, 2.7);
key.castShadow = true;
key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
scene.add(hemi, key, key.target);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- the line (the engine draws it)
const lineMat = new THREE.MeshLambertMaterial({ color: '#f29bbd', emissive: new THREE.Color('#f29bbd').multiplyScalar(0.35) });
const lineMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lineMat, 256);
lineMesh.castShadow = true; lineMesh.frustumCulled = false;
scene.add(lineMesh);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
function drawLine(line, beat) {
  const pts = line.corners.map(c => [c.x, c.z]);
  pts.push(line.head(beat));
  let n = 0;
  const from = Math.max(0, pts.length - 120);
  for (let i = from + 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    _p.set((ax + bx) / 2, 0.5, (az + bz) / 2);
    _s.set(Math.abs(bx - ax) + 1, 1, Math.abs(bz - az) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m);
  }
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- music (optional; ?mute never plays)
const music = { ctx: null, buf: null, src: null };
async function loadMusic(chart) {
  if (MUTE || AUTO) return false;
  try {
    const r = await fetch(ROOT + chart.audio.file, { cache: 'no-store' });
    if (!r.ok) return false;
    const bytes = await r.arrayBuffer();
    music.ctx = new (window.AudioContext || window.webkitAudioContext)();
    music.buf = await music.ctx.decodeAudioData(bytes);
    return true;
  } catch (e) { return false; }
}
// returns a function: performance.now() -> beat
function startClock(chart, startBeat) {
  const lead = 0.25;
  if (music.buf && !MUTE) {
    const c = music.ctx; c.resume();
    const t0 = c.currentTime + lead;
    const src = c.createBufferSource(); src.buffer = music.buf; src.connect(c.destination);
    src.start(t0, chart.audio.offset_s + startBeat * SPB);
    music.src = src;
    const lat = c.outputLatency || c.baseLatency || 0;
    return () => startBeat + (c.currentTime - lat - t0) / SPB;
  }
  const p0 = performance.now() + lead * 1000;
  return now => startBeat + (now - p0) / 1000 / SPB;
}
function stopMusic() { if (music.src) { try { music.src.stop(); } catch (e) { /* ok */ } music.src = null; } }

// ---------------------------------------------------------------- loading
let chart, road, ctx, line, clock, state = 'loading', autoIdx = 0, failAt = null, frozen = null;
const camPos = new THREE.Vector3(), camAim = new THREE.Vector3();
let camFov = 56, camInit = false;

function pathFrom(road) {
  const tapSet = new Set(road.taps);
  return {
    corners: road.pts.filter(p => tapSet.has(p.beat)),
    pointAt: b => { const [x, z] = at(road.pts, b); return new THREE.Vector3(x, 0, z); },
    dirAt: b => { for (let i = 1; i < road.pts.length; i++) if (b < road.pts[i].beat) return road.pts[i].x !== road.pts[i - 1].x ? 'A' : 'B'; return 'B'; },
  };
}

async function load() {
  chart = await (await fetch(ROOT + 'chart/shelter.chart.json', { cache: 'no-store' })).json();
  road = makeRoad(chart, -2, 80);           // same walk as the slice and the realtime intro (beat 0 turns)
  const loader = new GLTFLoader();
  const assets = {};
  await Promise.all(Object.entries(section.assets).map(async ([k, url]) => { assets[k] = await loader.loadAsync(ROOT + url); }));
  ctx = { THREE, scene, path: pathFrom(road), assets, palette: pal, gems: chart.gems, fromBeat: START - 1, fx: null,
    camera: cam, lights: { key, hemi }, lightsFollow: true, renderer, chart, bpm: chart.audio.bpm, quality: coarse ? 'low' : 'high' };
  section.build(ctx);
  const found = await loadMusic(chart);
  $('status').textContent = AUTO ? '自动演示' + (MUTE ? '（静音）' : '') : found ? '音乐：本机的短片版' : (MUTE ? '静音' : '没找到音乐，安静地玩');
}

// ---------------------------------------------------------------- flow
function startRun() {
  line = new Line(road, chart.line.start_dir);
  const p = at(road.pts, START);
  // start mid-road at START with the chart's heading there
  const dir = ctx.path.dirAt(START);
  line.corners = [{ beat: START, x: p[0], z: p[1] }];
  line.dir = line.dir0 = dir; line.checked = START;
  autoIdx = road.taps.findIndex(b => b > START);
  failAt = null; camInit = false;
  section.dispose(ctx); section.build(ctx);
  stopMusic();
  clock = startClock(chart, START);
  state = 'play';
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  if (AUTO) $('title').style.display = 'none';
}
function doTap(beat) {
  if (!line.tap(beat)) return;
  const c = line.corners[line.corners.length - 1];
  const bar = Math.floor(beat / 4) + 1;
  section.onTap(ctx, { index: road.taps.findIndex(b => Math.abs(b - beat) < 0.2), beat, sec: chart.audio.offset_s + beat * SPB,
    bar, beatInBar: beat - (bar - 1) * 4 + 1, x: c.x, z: c.z, dir: line.dir });
}
function input(e) {
  if (e) e.preventDefault();
  if (state === 'ready') { startRun(); return; }
  if (state === 'play' && !AUTO) { const b = clock(performance.now()); if (b >= PLAYER_FROM) doTap(b); return; }
  if (state === 'done' && performance.now() - doneAt > 600) startRun();
}
let doneAt = 0;
function finish(ok, b) {
  state = 'done'; doneAt = performance.now(); stopMusic();
  const bar = Math.floor(b / 4) + 1, bi = Math.floor(b - (bar - 1) * 4) + 1;
  $('cardBig').textContent = ok ? '走完了' : '掉下去了';
  $('cardSub').textContent = ok ? '第 9 小节 → 第 17 小节第 1 拍' : `第 ${bar} 小节第 ${bi} 拍`;
  $('card').classList.remove('hidden');
}
canvas.addEventListener('pointerdown', input);
for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', input);
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) input(e); });

// ---------------------------------------------------------------- camera from the section's hints
const U = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), Wv = new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2);
function placeCamera(head, beat, dt, snap) {
  const h = section.camera(ctx, beat) || { yaw: 0, distance: 18, height: 6, pitch: 0, fov: 56 };
  const y = h.yaw * Math.PI / 180;
  const pos = new THREE.Vector3(head.x, 0, head.z)
    .addScaledVector(U, -Math.cos(y) * h.distance).addScaledVector(Wv, Math.sin(y) * h.distance);
  pos.y = h.height;
  const pitch = THREE.MathUtils.clamp(h.pitch || 0, -6, 6) * Math.PI / 180;
  const aim = new THREE.Vector3(head.x, 0.6 + Math.tan(pitch) * h.distance, head.z);
  if (snap || !camInit) { camPos.copy(pos); camAim.copy(aim); camFov = h.fov; camInit = true; }
  else {
    const k = 1 - Math.exp(-dt / 0.32);
    camPos.lerp(pos, k); camAim.lerp(aim, 1 - Math.exp(-dt / 0.12)); camFov += (h.fov - camFov) * k;
  }
  cam.position.copy(camPos); cam.fov = camFov; cam.updateProjectionMatrix(); cam.lookAt(camAim);
  // key light from the camera's upper left behind it, 45 degrees up (style bible)
  const bx = camPos.x - head.x, bz = camPos.z - head.z, bl = Math.hypot(bx, bz) || 1;
  const lx = (bx - bz) / bl * Math.SQRT1_2, lz = (bz + bx) / bl * Math.SQRT1_2;
  key.position.set(head.x + lx * 60, 60, head.z + lz * 60); key.target.position.set(head.x, 0, head.z);
}

// ---------------------------------------------------------------- frame loop
const perf = { frames: 0, slow: 0, t: 0, worst: 0, fps: 0, samples: [] };
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function step(beat, dt) {
  if (AUTO) while (autoIdx >= 0 && autoIdx < road.taps.length && road.taps[autoIdx] <= beat) doTap(road.taps[autoIdx++]);
  else while (autoIdx >= 0 && autoIdx < road.taps.length && road.taps[autoIdx] < PLAYER_FROM && road.taps[autoIdx] <= beat) doTap(road.taps[autoIdx++]);
  section.update(ctx, beat, dt);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (state === 'loading') return;
  let beat;
  if (state === 'play') {
    beat = frozen ?? clock(now);
    if (AT !== null && frozen === null && beat >= AT) frozen = beat = AT;
    if (failAt === null) {
      step(beat, dt);
      const f = line.judge(Math.min(beat, JUDGE_END));
      if (f !== null) { failAt = f; finish(false, f); }
      else if (beat >= END && frozen === null) finish(true, beat);
    }
  } else beat = state === 'done' && failAt !== null ? failAt : (state === 'done' ? END : START);
  const hb = state === 'ready' ? START : (failAt ?? beat);
  const head = line ? (() => { const [x, z] = line.head(Math.min(hb, failAt ?? 1e9)); return { x, z }; })() : (() => { const [x, z] = at(road.pts, START); return { x, z }; })();
  if (line) drawLine(line, Math.min(hb, failAt ?? 1e9));
  if (state !== 'ready') placeCamera(head, beat, dt, false);
  else { placeCamera(head, START, dt, true); section.update(ctx, START, dt); }
  renderer.render(scene, cam);
  $('bar').style.width = (100 * Math.max(0, Math.min(1, (beat - 32) / 32))) + '%';
  // frame stats
  fpsAcc += dt; fpsN++;
  if (state === 'play' && beat >= 32 && beat < 64 && frozen === null) { perf.frames++; perf.t += dt; if (dt > 1 / 45) perf.slow++; perf.worst = Math.max(perf.worst, dt); }
  if (fpsAcc > 0.5) {
    perf.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (SHOW_FPS) $('fps').textContent = `${perf.fps.toFixed(0)} fps · ${renderer.info.render.calls} draws · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris · beat ${beat.toFixed(2)}`;
  }
  window.__drop1 = { state, beat, failAt, debug: section.debug(), perf: { ...perf, avgFps: perf.frames / Math.max(1e-6, perf.t) } };
}

load().then(() => {
  requestAnimationFrame(frame);
  if (AUTO) startRun();
  else { state = 'ready'; $('hint').style.display = ''; }
  if (AT !== null) {       // jump: replay the beats up to AT in small steps so every response is in place
    for (let b = START; b < AT; b += 1 / 24) step(b, SPB / 24);
    frozen = AT; camInit = false;
    const f = line.judge(Math.min(AT, JUDGE_END));
    window.__drop1 = { state: f === null ? 'ok' : 'fail', beat: AT, failAt: f, debug: section.debug() };
  }
  // ms per frame (section.update + render), measured without depending on requestAnimationFrame
  window.__drop1Bench = (n = 120, from = 32, to = 64) => {
    const t0 = performance.now(); let worst = 0;
    for (let i = 0; i < n; i++) {
      const b = from + (to - from) * i / n, s = performance.now();
      section.update(ctx, b, 1 / 60);
      const [x, z] = at(road.pts, b); placeCamera({ x, z }, b, 1 / 60, true);
      renderer.render(scene, cam); renderer.getContext().finish();
      worst = Math.max(worst, performance.now() - s);
    }
    const avg = (performance.now() - t0) / n;
    return { avgMs: +avg.toFixed(2), worstMs: +worst.toFixed(2), fpsIfAvg: +(1000 / avg).toFixed(0), draws: renderer.info.render.calls, tris: renderer.info.render.triangles, px: [renderer.domElement.width, renderer.domElement.height] };
  };
}).catch(e => { $('status').textContent = '出错了：' + e.message; console.error(e); });
