// 峡谷段的最小测试页：引擎（game/engine/）还没好时，自己搭时钟、线、判定、镜头和光，按引擎接口调用 section.js。
// 只读引用 game/slice/core.js（路径、判定）。网址参数：
//   ?mute 不放声音（节拍照走）  ?auto 按谱面自己点  ?fps 显示帧率  ?road 显示判定用的平路
//   ?at=BEAT 快进到这一拍停住（截图用）  ?from=BEAT 从这一拍出发（默认 62，第 17 小节前 2 拍）
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { walk, at, Line, ROAD_HALF } from '../../slice/core.js';
import section from './section.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps') || Q.has('auto'), DEV_ROAD = Q.has('road');
const AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;
const START = Q.has('from') ? Number(Q.get('from')) : 62, DONE = 96, END = 98;
const REPO = '../../../';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const errors = [];
addEventListener('error', e => errors.push(String(e.message)));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));

// ---------------------------------------------------------------- renderer
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let renderScale = Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(renderScale);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(56, 1, 0.3, 5000);
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------------------------------------------------------------- chart, path, judging road
let chart, mpb, spb, tapBeats, pts, road, line = null, ctx;
function dirAt(b) {
  for (let i = 1; i < pts.length; i++) if (b < pts[i].beat) return Math.abs(pts[i].x - pts[i - 1].x) > 1e-6 ? 'A' : 'B';
  return 'A';
}
function makeRoad(b0, b1) {           // like core.makeRoad, but in the whole level's coordinates
  const [sx, sz] = at(pts, b0), d = dirAt(b0 + 1e-6);
  const taps = tapBeats.filter(b => b > b0 && b <= b1);
  const w = walk(taps, b0, sx, sz, d, b1, mpb);
  const rects = [];
  for (let i = 1; i < w.pts.length; i++) {
    const a = w.pts[i - 1], b = w.pts[i];
    rects.push({ x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF, z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF });
  }
  return { taps, pts: w.pts, rects, mpb, startBeat: b0, endBeat: b1, dir0: d };
}

// ---------------------------------------------------------------- line
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff86b0, roughness: 0.4, emissive: 0xff5c99, emissiveIntensity: 0.45 });
const unit = new THREE.BoxGeometry(1, 1, 1);
const lineMesh = new THREE.InstancedMesh(unit, lineMat, 200);
lineMesh.castShadow = true; lineMesh.frustumCulled = false; lineMesh.count = 0; scene.add(lineMesh);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
function drawLine(beat) {
  const cs = line.corners; let n = 0;
  const box = (b0, b1) => {
    if (b1 - b0 < 1e-4 || n >= 199) return;
    const [x0, z0] = line.posAt(b0), [x1, z1] = line.posAt(b1);
    _p.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2); _s.set(Math.abs(x1 - x0) + 1, 1, Math.abs(z1 - z0) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m);
  };
  for (let i = 1; i < cs.length && cs[i].beat <= beat; i++) box(cs[i - 1].beat, cs[i].beat);
  let i = cs.length - 1; while (i > 0 && cs[i].beat > beat) i--;
  box(cs[i].beat, Math.max(beat, cs[i].beat));
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
  const [hx, hz] = line.posAt(beat);
  return new THREE.Vector3(hx, 0.5, hz);
}

// ---------------------------------------------------------------- light (what the engine will do from section.palette)
let sun, hemi;
function setupLight(pal) {
  scene.fog = new THREE.FogExp2(pal.fog, pal.fogDensity ?? 0.0013);
  scene.background = new THREE.Color(pal.sky);
  hemi = new THREE.HemisphereLight(pal.hemiSky ?? pal.sky, pal.hemiGround ?? '#553322', 1.25); scene.add(hemi);
  sun = new THREE.DirectionalLight(pal.key, 2.7);
  sun.userData.dir = new THREE.Vector3(...(pal.sun ?? [0.4, 1, 0.3])).normalize();
  sun.castShadow = true;
  const big = Math.min(innerWidth, innerHeight) > 700;
  sun.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
}

// ---------------------------------------------------------------- camera from the section's hint
const U = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), W = new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2);
const camPos = new THREE.Vector3(); let camInit = false;
function placeCamera(head, h, dt) {
  const portrait = innerWidth / innerHeight < 0.8;
  const fov = h.fov + (portrait ? 6 : 0);
  const y = THREE.MathUtils.degToRad(h.yaw);
  const back = U.clone().multiplyScalar(-Math.cos(y)).addScaledVector(W, Math.sin(y));
  const pos = head.clone().addScaledVector(back, h.distance); pos.y = head.y + h.height;
  pos.y = Math.max(pos.y, 1.2);
  const maxAim = 0.22 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * h.distance;
  const aim = head.clone(); aim.y += Math.min(h.aim, maxAim);
  if (!camInit) { camPos.copy(pos); camInit = true; } else camPos.lerp(pos, 1 - Math.exp(-dt / 0.3));
  cam.position.copy(camPos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(aim);
}

// ---------------------------------------------------------------- music (off with ?mute: no audio at all)
const audio = { ctx: null, buf: null, src: null };
async function loadMusic() {
  if (MUTE) return;
  try {
    const r = await fetch(REPO + 'audio/shelter_film_version.mp3');
    if (!r.ok) return;
    audio.ctx = new AudioContext(); audio.buf = await audio.ctx.decodeAudioData(await r.arrayBuffer());
  } catch (e) { audio.buf = null; }
}
let clock = { t0: 0, beat0: 0, ctxT0: null };
function beatNow(perf) {
  if (clock.ctxT0 !== null && audio.ctx) return clock.beat0 + (audio.ctx.currentTime - clock.ctxT0) / spb;
  return clock.beat0 + (perf - clock.t0) / 1000 / spb;
}
function startClock(b) {
  clock = { t0: performance.now() + 150, beat0: b, ctxT0: null };
  stopMusic();
  if (audio.buf && audio.ctx) {
    audio.ctx.resume();
    const when = audio.ctx.currentTime + 0.15;
    const src = audio.ctx.createBufferSource(); src.buffer = audio.buf; src.connect(audio.ctx.destination);
    src.start(when, chart.audio.offset_s + b * spb); audio.src = src; clock.ctxT0 = when;
  }
}
function stopMusic() { try { audio.src?.stop(); } catch (e) { /* stopped */ } audio.src = null; }

// ---------------------------------------------------------------- flow
let state = 'loading', stateSince = 0, failAt = null, autoIdx = 0, ready = false, responded = 0;
function startRun() {
  line = new Line(road, road.dir0);
  failAt = null; autoIdx = 0; camInit = false; responded = 0;
  state = 'play'; stateSince = performance.now();
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  startClock(START);
}
function tapNow(beat) {
  if (!line.tap(beat)) return;
  const i = line.corners.length - 2;
  const [x, z] = line.posAt(beat);
  const bar = Math.floor(beat / 4) + 1;
  if (beat > 64 && beat < DONE + 0.5) responded++;
  section.onTap(ctx, { index: i, beat, sec: chart.audio.offset_s + beat * spb, bar, beatInBar: beat - (bar - 1) * 4 + 1, x, z, dir: line.dir });
}
function onTap(perf) {
  if (state === 'title') { if (ready) startRun(); return; }
  if (state === 'play') { if (!AUTO) tapNow(beatNow(perf)); return; }
  if ((state === 'fail' || state === 'end') && performance.now() - stateSince > 700) startRun();
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) { e.preventDefault(); onTap(e.timeStamp); } });
function fail(b) {
  state = 'fail'; failAt = b; stateSince = performance.now(); stopMusic();
  $('cardBig').textContent = clamp(Math.floor((b - 64) / 32 * 100), 0, 99) + '%';
  $('cardSub').textContent = `第 ${Math.floor(b / 4) + 1} 小节掉下去了`;
  setTimeout(() => { if (state === 'fail') $('card').classList.remove('hidden'); }, 500);
}
function finish() {
  state = 'end'; stateSince = performance.now();
  $('cardBig').textContent = '100%'; $('cardSub').textContent = '主歌 1 · 峡谷 · 完成';
  setTimeout(() => { if (state === 'end') $('card').classList.remove('hidden'); }, 2600);
}

// ---------------------------------------------------------------- frame
let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 0, slow = 0, runT = 0;
const fpsHist = [];
let devRoad = null;
function frame(now) { requestAnimationFrame(frame); if (!simOn) tick(now); }
// Test hook: window.__sim(n) steps n frames of 1/60 s (with ?at=…), independent of the browser's frame rate.
let simOn = false, simNow = 0;
window.__sim = n => { simOn = true; if (!simNow) simNow = last; for (let i = 0; i < n; i++) { simNow += 1000 / 60; tick(simNow); } return window.__canyon; };
function tick(now) {
  const rawDt = Math.max(0, Math.min(1, (now - last) / 1000)), dt = Math.min(0.1, rawDt); last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) {
    fps = fpsN / fpsAcc; fpsHist.push(fps); if (fpsHist.length > 200) fpsHist.shift();
    slow = fps < 45 ? slow + 1 : 0;
    if (slow >= 3 && renderScale > 0.6 && !AUTO) { renderScale = Math.max(0.6, renderScale - 0.15); renderer.setPixelRatio(renderScale); resize(); slow = 0; }
    fpsAcc = 0; fpsN = 0; if (SHOW_FPS) $('fps').textContent = fps.toFixed(0) + ' fps';
  }
  if (state === 'loading') return;
  let beat = START;
  if (state !== 'title') {
    if (AT !== null) { runT += rawDt; beat = Math.min(AT, START + 3 * runT / spb); } else beat = beatNow(now);
    if (state === 'play') {
      if (AUTO) while (autoIdx < road.taps.length && road.taps[autoIdx] <= beat) tapNow(road.taps[autoIdx++]);
      const f = line.judge(Math.min(beat, DONE));
      if (f !== null) fail(f); else if (beat >= DONE) finish();
    }
  }
  const shown = state === 'fail' ? failAt : Math.min(beat, END);
  let head;
  if (line) head = drawLine(shown); else { const [x, z] = at(pts, START); head = new THREE.Vector3(x, 0.5, z); }
  renderer.info.reset();
  section.update(ctx, shown, state === 'fail' ? dt * 0.3 : dt);
  placeCamera(head, section.camera(ctx, Math.max(shown, 64)), dt);
  sun.position.copy(head).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(head);
  renderer.render(scene, cam);
  $('bar').style.width = (state === 'play' ? clamp((beat - 64) / 32, 0, 1) * 100 : state === 'end' ? 100 : 0) + '%';
  window.__canyon = {
    state, beat: +beat.toFixed(3), failBeat: failAt, fps: +fps.toFixed(1),
    fpsMin: fpsHist.length > 6 ? +Math.min(...fpsHist.slice(6)).toFixed(1) : 0,
    fpsAvg: fpsHist.length > 6 ? +(fpsHist.slice(6).reduce((a, b) => a + b, 0) / (fpsHist.length - 6)).toFixed(1) : 0,
    taps: line ? line.corners.length - 1 : 0, responded, risen: ctx.canyon ? ctx.canyon.taps.filter(t => t.t !== null).length : 0,
    sectionTaps: ctx.canyon?.taps.length, calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
    scale: renderScale, px: [innerWidth, innerHeight], errors: errors.slice(),
  };
}

// ---------------------------------------------------------------- boot
(async function boot() {
  try {
    chart = await (await fetch(REPO + 'chart/shelter.chart.json', { cache: 'no-cache' })).json();
    spb = 60 / chart.audio.bpm; mpb = chart.line.speed * spb;
    tapBeats = chart.taps.map(t => +t.beat);
    pts = walk(tapBeats, -2, -2 * mpb, 0, chart.line.start_dir, 110, mpb).pts;   // same start as game/slice
    road = makeRoad(START, END);
    const loader = new GLTFLoader();
    const assets = {};
    const keys = Object.keys(section.assets);
    let done = 0;
    await Promise.all(keys.map(async k => {
      assets[k] = await loader.loadAsync(REPO + section.assets[k]);
      $('status').textContent = `正在搭峡谷 ${Math.round(++done / keys.length * 100)}%`;
    }));
    ctx = {
      THREE, scene, assets, palette: section.palette, camera: cam, chart, bpm: chart.audio.bpm,
      path: { pointAt: b => { const [x, z] = at(pts, b); return { x, z }; }, dirAt, corners: pts.slice(1, -1) },
    };
    setupLight(section.palette);
    resize();
    section.build(ctx);
    if (DEV_ROAD) {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.2 });
      for (const r of road.rects) { const b = new THREE.Mesh(unit, m); b.scale.set(r.x1 - r.x0, 0.1, r.z1 - r.z0); b.position.set((r.x0 + r.x1) / 2, 0.06, (r.z0 + r.z1) / 2); scene.add(b); }
    }
    renderer.compile(scene, cam);
    window.__dbg = { THREE, scene, cam, renderer, ctx, section, road, pts };
    state = 'title'; stateSince = performance.now();
    requestAnimationFrame(frame);
    await loadMusic();
    ready = true;
    if (AUTO) startRun();
    else { $('hint').style.display = ''; $('status').textContent = MUTE ? '静音（节拍照走）' : (audio.buf ? '音乐：本机的短片版' : '没找到音乐文件，无声试玩'); }
  } catch (err) { console.error(err); errors.push(String(err)); $('status').textContent = '载入失败：' + err.message; }
})();
