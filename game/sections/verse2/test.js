// Minimal stand-in for the engine, only to run game/sections/verse2/section.js until game/engine/ exists.
// It plays the engine's part of the interface (docs/handoff.md): clock, chart path, judging (read-only use of
// game/slice/core.js), the pink line, the camera from the section's hints, asset loading, the road before
// bar 49 (Drop 2's) and placeholder gem. Everything you see in bars 49-56 comes from section.js.
//
// URL flags: ?mute (no audio at all)  ?auto (taps itself from the chart)  ?fps  ?low (phone quality)
//            ?at=BEAT (fast-forward to that beat and hold; implies auto)  ?box (show the centre box)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { walk, at, onRoad, Line, metersPerBeat, ROAD_HALF } from '../../slice/core.js';
import section from './section.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps') || Q.has('auto'), AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;
const LOW = Q.has('low') || matchMedia('(pointer: coarse)').matches;
const START = 188, END = 224;          // one bar of Drop 2 as run-in, then bars 49-56, stop on bar 57 beat 1
const REPO = '../../../';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const errors = [];
addEventListener('error', e => errors.push(String(e.message)));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));
if (Q.has('box')) $('box').style.display = 'block';

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1 : 1.5));
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(section.palette.sky);
scene.fog = new THREE.FogExp2(section.palette.fog, 0.02);
const cam = new THREE.PerspectiveCamera(58, 1, 0.25, 2400);
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const hemi = new THREE.HemisphereLight(0xffffff, 0x223322, 1), key = new THREE.DirectionalLight(0xffffff, 2);
scene.add(hemi, key, key.target);

// ---------------------------------------------------------------- chart, path
const chart = await (await fetch(REPO + 'chart/shelter.chart.json', { cache: 'no-store' })).json();
const mpb = metersPerBeat(chart), spb = 60 / chart.audio.bpm;
const tapBeats = chart.taps.map(t => +t.beat);
const { pts } = walk(tapBeats, 0, 0, 0, chart.line.start_dir, 400, mpb);     // same as chart/linepath.py main_path
const dirAt = b => { for (let i = 1; i < pts.length; i++) if (b <= pts[i].beat) return pts[i].x !== pts[i - 1].x ? 'A' : 'B'; return 'A'; };
const path = { pointAt: b => { const [x, z] = at(pts, b); return { x, z }; }, dirAt, corners: pts.filter(p => p.beat > 0) };
// judging road: the chart path from START to END + a little
const sub = pts.filter(p => p.beat > START && p.beat < END + 2);
const p0 = path.pointAt(START), pE = path.pointAt(END + 2);
const rpts = [{ beat: START, ...p0 }, ...sub, { beat: END + 2, ...pE }];
const road = { pts: rpts, rects: [], mpb, startBeat: START, endBeat: END };
for (let i = 1; i < rpts.length; i++) {
  const a = rpts[i - 1], b = rpts[i];
  road.rects.push({ x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF, z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF });
}
const taps = chart.taps.filter(t => t.beat > START && t.beat <= END);

// ---------------------------------------------------------------- assets
$('status').textContent = '正在加载模型……';
const loader = new GLTFLoader();
const assets = {}; let bytes = 0;
await Promise.all(Object.entries(section.assets).map(async ([k, url]) => {
  const buf = await (await fetch(REPO + url)).arrayBuffer(); bytes += buf.byteLength;
  assets[k] = await loader.parseAsync(buf, '');
}));

// ---------------------------------------------------------------- the engine's bits: Drop 2's road before bar 49, line, gem
const plainRoad = new THREE.Group(); scene.add(plainRoad);
{
  const m = new THREE.MeshStandardMaterial({ color: 0xbfcab5, roughness: 0.9, flatShading: true });
  for (let i = 1; i < rpts.length; i++) {
    const a = rpts[i - 1], b = rpts[i]; if (a.beat >= 192) break;
    const e = b.beat > 192 ? path.pointAt(192) : b;
    const g = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(e.x - a.x) + 2, 0.35, Math.abs(e.z - a.z) + 2), m);
    g.position.set((a.x + e.x) / 2, -0.175, (a.z + e.z) / 2); plainRoad.add(g);
  }
}
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff8fb6, roughness: 0.35, emissive: 0xff4f8f, emissiveIntensity: 0.9 });
const unit = new THREE.BoxGeometry(1, 1, 1);
const lineMesh = new THREE.InstancedMesh(unit, lineMat, 200); lineMesh.frustumCulled = false; scene.add(lineMesh);
const headLight = new THREE.PointLight(0xff7aa8, 6, 8, 2); scene.add(headLight);
const gemB = (chart.gems || []).find(g => g.section === 'bamboo')?.beat;
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: 0x9feaff, emissive: 0x4fc8ff, emissiveIntensity: 1.2, flatShading: true }));
if (gemB) { const g = path.pointAt(gemB); gem.position.set(g.x, 1.4, g.z); scene.add(gem); }

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
function drawLine(line, beat) {
  const cs = line.corners; let n = 0;
  const stops = cs.map(c => c.beat).filter(b => b < beat).concat([beat]);
  for (let i = 1; i < stops.length && n < 199; i++) {
    const [x0, z0] = line.posAt(stops[i - 1]), [x1, z1] = line.posAt(stops[i] - 1e-6);
    _p.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2); _s.set(Math.abs(x1 - x0) + 1, 1, Math.abs(z1 - z0) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m);
  }
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- the section
const ctx = { THREE, scene, path, assets, palette: section.palette, camera: cam, renderer, lights: { key, hemi }, quality: LOW ? 'low' : 'high' };
$('status').textContent = '正在搭竹林……';
section.build(ctx);
window.__sec = section;

// ---------------------------------------------------------------- camera (engine's job: smooth the hints, keep the head in the box)
const camS = { h: 3, d: 10, yaw: 0, pitch: 3, fov: 58, tx: 0, tz: 0, init: false };
function placeCamera(beat, headX, headZ, dt) {
  const hint = section.camera(ctx, beat);
  const k = camS.init ? 1 - Math.exp(-dt * 4) : 1, kt = camS.init ? 1 - Math.exp(-dt * 9) : 1;
  for (const [a, b] of [['h', 'height'], ['d', 'distance'], ['yaw', 'yaw'], ['pitch', 'pitch'], ['fov', 'fov']]) camS[a] += (hint[b] - camS[a]) * k;
  camS.tx += (headX - camS.tx) * kt; camS.tz += (headZ - camS.tz) * kt; camS.init = true;
  const ang = Math.PI / 4 - camS.yaw * Math.PI / 180;           // heading: +yaw swings toward +X
  const hx = Math.cos(ang), hz = Math.sin(ang);
  const ty = 0.5;
  cam.position.set(camS.tx - hx * camS.d, ty + camS.h, camS.tz - hz * camS.d);
  const portrait = cam.aspect < 1;
  cam.fov = Math.min(84, camS.fov * (portrait ? 1.32 : 1)); cam.updateProjectionMatrix();
  // aim at the head, then tilt up by pitch but never so far that the head leaves the centre box (12%)
  const maxP = Math.atan(0.22 * Math.tan(cam.fov * Math.PI / 360)) * 180 / Math.PI;
  const pitch = clamp(camS.pitch, -maxP, maxP) * Math.PI / 180;
  const dx = camS.tx - cam.position.x, dy = ty - cam.position.y, dz = camS.tz - cam.position.z;
  const el = Math.atan2(dy, Math.hypot(dx, dz)) + pitch, az = Math.atan2(dz, dx);
  cam.lookAt(cam.position.x + Math.cos(az) * Math.cos(el), cam.position.y + Math.sin(el), cam.position.z + Math.sin(az) * Math.cos(el));
}

// ---------------------------------------------------------------- audio (only without ?mute)
let audio = null;
async function startAudio(beat) {
  if (MUTE) return null;
  try {
    const ac = new AudioContext();
    const buf = await ac.decodeAudioData(await (await fetch(REPO + chart.audio.file)).arrayBuffer());
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination);
    const lead = 0.2, t0 = ac.currentTime + lead;
    src.start(t0, chart.audio.offset_s + beat * spb);
    return { ac, src, t0, beat };
  } catch (e) { console.warn('no audio', e); return null; }
}

// ---------------------------------------------------------------- run state
let line, state = 'title', autoI = 0, clock = null, lastBeat = START, held = false;
const px1 = new Uint8Array(4);
const stats = { work: [], frames: 0, t0: 0, worst: 0, win: [], fpsMin: 999, taps: 0, fails: 0 };
function beatNow() {
  if (held) return lastBeat;
  if (audio) return audio.beat + (audio.ac.currentTime - audio.t0) / spb;
  if (!clock) return START;
  return clock.b0 + (performance.now() - clock.p0) / 1000 / spb;
}
function tapAt(b) {
  if (!line || state !== 'run') return;
  if (!line.tap(b)) return;
  stats.taps++;
  const [x, z] = line.posAt(b);
  const bar = Math.floor(b / 4) + 1;
  section.onTap(ctx, { index: tapBeats.findIndex(t => Math.abs(t - b) < 0.3), beat: b, sec: chart.audio.offset_s + b * spb, bar, beatInBar: b - (bar - 1) * 4 + 1, x, z, dir: line.dir });
}
async function start() {
  line = new Line(road, dirAt(START + 0.01));
  autoI = 0; state = 'run'; held = false;
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  gem.visible = true;
  if (audio) { try { audio.src.stop(); audio.ac.close(); } catch (e) { /* */ } audio = null; }
  audio = await startAudio(START - 1);
  clock = { b0: START - 1, p0: performance.now() };
  stats.t0 = performance.now(); stats.frames = 0; stats.work = [];
}
function input(e) {
  if (e && e.type === 'keydown') { if (e.code !== 'KeyF' && e.code !== 'Space') return; e.preventDefault(); }
  if (state === 'title' || state === 'over') { start(); return; }
  if (!AUTO) tapAt(beatNow());
}
addEventListener('pointerdown', input); addEventListener('keydown', input);

function finish(ok, b) {
  state = 'over';
  $('cardBig').textContent = ok ? '到第 57 小节了' : '掉下去了';
  $('cardSub').textContent = ok ? `${stats.taps} 下点击 · 皇冠 2 在这里` : `第 ${Math.floor(b / 4) + 1} 小节第 ${(b % 4 + 1).toFixed(2)} 拍`;
  $('card').classList.remove('hidden');
  if (!ok) stats.fails++;
  const dur = (performance.now() - stats.t0) / 1000;
  window.__v2 = { done: ok, failBeat: ok ? null : b, taps: stats.taps, chartTaps: taps.length, fpsAvg: +(stats.frames / dur).toFixed(1), fpsMin: stats.fpsMin, work: workStats(), camera: { topShare: +(camStat.top / Math.max(camStat.all, 1e-9) * 100).toFixed(1), seconds: +(camStat.all * spb).toFixed(1), notTopNearTap: camStat.bad }, covered: { frames: cover.frames, of: cover.checked, at: cover.beats }, errors: errors.slice(), info: infoNow() };
  console.log('VERSE2', JSON.stringify(window.__v2));
}
// is anything of the section between the lens and the head? (raycast; sway is ignored, so it is approximate)
const ray = new THREE.Raycaster(), _h = new THREE.Vector3();
const cover = { frames: 0, checked: 0, beats: [] };
function coverTargets() {
  const S = section.s; if (!S) return [];
  const list = [...S.stalkI.meshes, ...S.leafI.meshes, ...S.ambSI.meshes, ...S.iceBI.meshes, ...S.iceWI.meshes, ...S.bankI.meshes];
  for (const k of S.shards) list.push(k.g);
  return list.filter(o => o.visible);
}
function checkCover(b, hx, hz) {
  _h.set(hx, 0.5, hz); const d = _h.distanceTo(cam.position);
  ray.set(cam.position, _h.clone().sub(cam.position).normalize()); ray.far = d - 0.7; ray.near = cam.near;
  const hits = ray.intersectObjects(coverTargets(), true).filter(h => !(h.object.isMesh && h.object.scale.y < 0.01));
  cover.checked++;
  if (hits.length) { cover.frames++; if (cover.beats.length < 20) cover.beats.push(+b.toFixed(2) + ':' + (hits[0].object.parent?.name || hits[0].object.material?.name || '?')); }
}
// camera rule (docs/handoff.md 镜头角度规则): share of bars 49-56 that is top-down, and any frame within one
// beat of a tap that is not. Top-down = the view looks down at the head by 38 degrees or more.
const camStat = { top: 0, all: 0, bad: [], lastB: null };
function camRule(b, hx, hz) {
  const prev = camStat.lastB; camStat.lastB = b;
  if (prev === null || b <= 192 || b > 224) return;
  const db = b - prev; if (db <= 0) return;
  const dx = hx - cam.position.x, dz = hz - cam.position.z, dy = 0.5 - cam.position.y;
  const down = Math.atan2(-dy, Math.hypot(dx, dz)) * 180 / Math.PI;
  const top = down >= 38;
  camStat.all += db; if (top) camStat.top += db;
  const next = taps.find(t => t.beat > b);
  if (!top && next && next.beat - b <= 1 && camStat.bad.length < 20) camStat.bad.push(+b.toFixed(2) + '→' + next.beat + ' (' + down.toFixed(0) + '°)');
}
function workStats() { const w = stats.work.slice().sort((a, b) => a - b); if (!w.length) return null;
  const avg = w.reduce((a, b) => a + b, 0) / w.length, p95 = w[Math.floor(w.length * 0.95)];
  return { msAvg: +avg.toFixed(1), msP95: +p95.toFixed(1), fpsCapAvg: Math.round(1000 / avg), fpsCapP95: Math.round(1000 / p95), px: renderer.domElement.width + 'x' + renderer.domElement.height }; }
function infoNow() { const i = renderer.info.render; return { calls: i.calls, tris: i.triangles, assetsKB: Math.round(bytes / 1024) }; }

// ---------------------------------------------------------------- frame
let prevT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prevT) / 1000); prevT = now;
  let b = beatNow();
  if (state === 'run') {
    if (AUTO) while (autoI < taps.length && taps[autoI].beat <= b) tapAt(taps[autoI++].beat);
    const f = line.judge(Math.min(b, END));
    if (f !== null) { finish(false, f); b = f; }
    else if (b >= END) { b = END; finish(true, END); }
    if (AT !== null && b >= AT) { b = AT; held = true; lastBeat = AT; }
    stats.frames++;
    stats.win.push(now); while (stats.win.length && now - stats.win[0] > 1000) stats.win.shift();
    if (now - stats.t0 > 1500 && stats.win.length) stats.fpsMin = Math.min(stats.fpsMin, stats.win.length);
  }
  if (!held) lastBeat = b;
  const hb = line ? Math.min(b, line.failBeat ?? 1e9, END) : START;
  const [hx, hz] = line ? line.posAt(hb) : [p0.x, p0.z];
  if (line) drawLine(line, hb);
  headLight.position.set(hx, 1.6, hz);
  if (gemB) { gem.rotation.y += dt * 2; if (hb >= gemB) gem.visible = false; }
  placeCamera(b, hx, hz, dt);
  renderer.info.reset();
  const w0 = performance.now();
  section.update(ctx, b, dt);
  plainRoad.visible = b < 200;
  renderer.render(scene, cam);
  // frame cost including the GPU: a 1-pixel read waits for the frame to finish (only for measuring)
  renderer.getContext().readPixels(0, 0, 1, 1, renderer.getContext().RGBA, renderer.getContext().UNSIGNED_BYTE, px1);
  if (state === 'run') stats.work.push(performance.now() - w0);
  if (state === 'run' && (stats.frames % 3 === 0)) checkCover(b, hx, hz);
  if (state === 'run') camRule(b, hx, hz);
  if (SHOW_FPS) $('hud').textContent = `拍 ${b.toFixed(2)}  小节 ${Math.floor(b / 4) + 1}  点击 ${stats.taps}/${taps.length}  ${stats.win.length} fps  ${(stats.work.at(-1)||0).toFixed(1)}ms  调用 ${renderer.info.render.calls}  三角 ${(renderer.info.render.triangles / 1000).toFixed(0)}k`;
}
requestAnimationFrame(frame);

// ready
window.__v2 = { ready: true };
if (AUTO && MUTE) start();
else { $('status').textContent = MUTE ? '点一下屏幕，或按 F 开始（静音）' : '点一下屏幕，或按 F 开始'; }
