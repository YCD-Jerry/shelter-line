// Shelter up to the first crown (bars 1-32), third try: invisible road, close camera, every tap answered.
// Bars 1-8 her room in the morning, 9-16 night and the room coming apart into pixels, 17-24 the red rock canyon,
// 25-26 the golden tree in the snow, 27-30 the icicle cave, 31-32 the aurora.
// URL: ?mute (no audio at all)  ?auto (the line turns by itself)  ?from=<bar 1-32>  ?low (lighter, for weak phones)
import * as THREE from 'three';
import { Music } from '../engine/audio.js';
import { Post } from '../engine/post.js';
import { updateTweens, clearTweens, clamp, lerp, ease, tween } from '../engine/tween.js';
import { MPB, SPB, LINE_W, buildPath, posAt, distToPath } from './path.js';
import { World, DROP, CANYON, SNOW, CAVE, AURORA, glow } from './world.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute');
let AUTO = Q.has('auto');
const LOW = Q.has('low') || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 500);
const RUN_IN = 2;                  // the line runs 2 beats before bar 1
const END = 128;                   // bar 33 beat 1: the first crown
const WIN = 0.13 / SPB;            // a tap counts if it is within 0.13 s of the corner
const STRAY = 1.6;                 // off the route by more than this (metres) = out
const FROM = Q.has('from') ? clamp(parseInt(Q.get('from')) || 1, 1, 32) : 1;
const START = (FROM - 1) * 4 - RUN_IN;
const $ = id => document.getElementById(id);
const setStatus = t => { $('status').textContent = t; };

const chart = await fetch('../../chart/shelter.chart.json', { cache: 'no-store' }).then(r => r.json());
const taps = chart.taps.map(t => +t.beat).filter(b => b >= 0 && b < END);
const P = buildPath(taps, -RUN_IN, END + 10);
const LASTC = P.length - 2;                                  // P[1..LASTC] are the corners
const GEMS = (chart.gems || []).filter(g => g.beat < END);

// ---------------------------------------------------------------- renderer
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const post = new Post(renderer);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xeed9cf, 30, 95);
const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 500);
function resize() {
  const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio();
  renderer.setSize(w, h, false); post.resize(Math.round(w * pr), Math.round(h * pr));
  cam.aspect = w / h; cam.fov = w >= h ? 44 : 58; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- the line
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff9fc2, emissive: 0xff6fa8, emissiveIntensity: 0.45, roughness: 0.4 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xffe0ec, emissive: 0xff8fbd, emissiveIntensity: 1.0, roughness: 0.3 });
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const lineGroup = new THREE.Group(); scene.add(lineGroup);
const live = new THREE.Mesh(UNIT, lineMat); live.castShadow = true;
const head = new THREE.Mesh(UNIT, headMat); head.castShadow = true; head.scale.setScalar(LINE_W * 1.04);
const headGlow = glow(0xff9cc6, 3.2, 0.6);
function placeSeg(m, ax, az, bx, bz) {
  m.scale.set(Math.abs(bx - ax) + LINE_W, LINE_W, Math.abs(bz - az) + LINE_W);
  m.position.set((ax + bx) / 2, LINE_W / 2, (az + bz) / 2);
}

// ---------------------------------------------------------------- one run
let world = null, R = null;
const cs = { x: 0, z: 0, init: false, shake: 0 };   // camera state
function newRun() {
  clearTweens();
  if (world) world.dispose();
  world = new World(scene, P, { startBeat: START, endBeat: END + 10, gems: GEMS, low: LOW });
  lineGroup.clear(); lineGroup.add(live, head, headGlow);
  const p = posAt(P, START);
  let next = 1; while (next <= LASTC && P[next].beat <= START) next++;
  R = { mode: 'path', next, autoK: next, consumed: new Set(), free: null, corners: [{ x: p.x, z: p.z }],
    head: { x: p.x, z: p.z }, dir: p.dir, alive: true, good: 0, gems: 0, lastB: START };
  for (const gm of world.gems) if (gm.beat < START) { gm.taken = true; gm.g.visible = false; }
  head.visible = true; headGlow.visible = true; live.visible = true;
  placeSeg(live, p.x, p.z, p.x, p.z); head.position.set(p.x, LINE_W / 2, p.z);
  cs.init = false; look.fail = 0; look.fade = 0; look.flash = 0;
}
function addCorner(x, z) {
  const c = R.corners[R.corners.length - 1];
  const m = new THREE.Mesh(UNIT, lineMat); m.castShadow = true; placeSeg(m, c.x, c.z, x, z); lineGroup.add(m);
  R.corners.push({ x, z });
}
// where the head is at beat b; the line follows the route exactly while you keep up
function stepLine(b) {
  if (R.mode === 'path') {
    for (;;) {
      const k = R.next;
      if (k > LASTC || b < P[k].beat) { const p = posAt(P, b); R.head.x = p.x; R.head.z = p.z; R.dir = p.dir; break; }
      const c = P[k];
      if (R.consumed.has(k)) { addCorner(c.x, c.z); R.next++; continue; }
      const din = P[k - 1].dir;
      if (b <= c.beat + WIN) {        // a little late is still fine: keep going straight for now
        const s = (b - c.beat) * MPB; R.head.x = c.x + (din === 'A' ? s : 0); R.head.z = c.z + (din === 'B' ? s : 0); R.dir = din; break;
      }
      R.mode = 'free'; R.free = { x: c.x, z: c.z, beat: c.beat, dir: din };   // missed it
      break;
    }
  }
  if (R.mode === 'free') {
    const f = R.free, s = Math.max(0, b - f.beat) * MPB;
    R.head.x = f.x + (f.dir === 'A' ? s : 0); R.head.z = f.z + (f.dir === 'B' ? s : 0); R.dir = f.dir;
  }
}
const flip = d => d === 'A' ? 'B' : 'A';
function tapAt(bt) {
  if (!R.alive) return;
  pulseHead();
  if (R.mode === 'path') {
    for (let j = R.next; j <= LASTC && P[j].beat <= bt + WIN; j++) {
      if (R.consumed.has(j)) continue;
      if (Math.abs(bt - P[j].beat) <= WIN) { R.consumed.add(j); R.good++; world.react(j); return; }
      break;
    }
  }
  // a tap with no corner to go with it: the line turns right here, off the route
  stepLine(Math.max(bt, R.lastB));
  addCorner(R.head.x, R.head.z);
  R.mode = 'free'; R.free = { x: R.head.x, z: R.head.z, beat: Math.max(bt, R.lastB), dir: flip(R.dir) };
  world.ripple(R.head.x, R.head.z, bt >= DROP);
}
function pulseHead() {
  tween(0.25, k => { const a = Math.exp(-6 * k); headMat.emissiveIntensity = 1 + 3 * a; head.scale.setScalar(LINE_W * (1.04 + 0.25 * a)); headGlow.material.opacity = 0.6 + 0.4 * a; });
}

// ---------------------------------------------------------------- music and flow
const music = new Music(chart, { mute: MUTE, localUrl: '../../audio/shelter_film_version.mp3' });
let state = 'title', since = performance.now(), silent = MUTE;
const look = { exposure: 1, bloom: 0.55, thr: 1.0, vig: 0.3, sat: 1.0, aces: 0.35, con: 1.03, lift: 0, flash: 0, fade: 0, fail: 0, tint: [1, 1, 1] };
function ready() {
  for (const id of ['pickLabel', 'silent']) $(id).style.display = 'none';
  $('hint').style.display = '';
}
newRun();
if (MUTE) { setStatus('静音测试'); ready(); }
else {
  const found = await music.find();
  if (found) { setStatus('音乐：' + found); ready(); }
  else { setStatus('音乐只在你自己的设备上读取，不会上传。选一次，下次自动用。'); $('pickLabel').style.display = ''; $('silent').style.display = ''; }
}
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  const bytes = await f.arrayBuffer();
  try { await music.useBytes(bytes); music.save(f.name, bytes); setStatus('音乐：' + f.name); silent = false; ready(); }
  catch (err) { setStatus('这个文件解码失败：' + err.message); }
});
$('silent').addEventListener('click', e => { e.stopPropagation(); silent = true; setStatus('没有音乐，只看画面'); ready(); });

async function startRun() {
  state = 'starting';
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  if (silent) { music.clock.mode = 'perf'; music.clock.startBeat = START; music.clock.p0 = performance.now() + 150; }
  else await music.start(START);
  state = 'play'; since = performance.now();
}
function fail(b) {
  R.alive = false; state = 'fail'; since = performance.now();
  if (!silent) music.stop(0.6);
  head.visible = false; headGlow.visible = false;
  burst(R.head.x, R.head.z);
  cs.shake = 0.6;
  tween(0.5, k => { look.fail = ease.out(k); });
  const pct = clamp(Math.floor((b + RUN_IN) / (END + RUN_IN) * 100), 0, 99);
  $('cardBig').textContent = pct + '%';
  $('cardSub').textContent = `第 ${Math.max(1, Math.floor(b / 4) + 1)} 小节` + (R.mode === 'free' && b > 0 ? '' : '');
  setTimeout(() => { if (state === 'fail') $('card').classList.remove('hidden'); }, 700);
}
function finish() {
  state = 'end'; since = performance.now();
  if (!silent) music.stop(2.6);
  tween(1.8, k => { look.fade = ease.inOut(k) * 0.85; });
  $('cardBig').textContent = '第一顶皇冠';
  $('cardSub').textContent = `通过 · 记忆碎片 ${R.gems} / ${GEMS.filter(g => g.beat >= START).length}`;
  setTimeout(() => { if (state === 'end') $('card').classList.remove('hidden'); }, 1300);
}
function burst(x, z) {
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(UNIT, headMat); const s = 0.2 + Math.random() * 0.25; m.scale.setScalar(s);
    m.position.set(x, LINE_W / 2, z); lineGroup.add(m);
    const vx = (Math.random() - 0.5) * 9, vz = (Math.random() - 0.5) * 9, vy = 3 + Math.random() * 6;
    tween(1.1, k => { const t = k * 1.1; m.position.set(x + vx * t, Math.max(s / 2, LINE_W / 2 + vy * t - 9.8 * t * t), z + vz * t); m.rotation.x = t * 6; if (k >= 1) lineGroup.remove(m); });
  }
}
function onTap(perf) {
  if (state === 'title') { if ($('hint').style.display !== 'none') startRun(); return; }
  if (state === 'play') { if (!AUTO) tapAt(music.beatAt(perf) - music.latency / SPB); return; }
  if (state === 'starting') return;
  if (performance.now() - since < 700) return;
  if (state === 'fail' || state === 'end') { newRun(); startRun(); }
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('label,button')) return; e.preventDefault(); onTap(e.timeStamp); });
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) { e.preventDefault(); onTap(e.timeStamp); } });
const autoBtn = $('autoBtn');
function showAuto() { autoBtn.textContent = AUTO ? '自动：开' : '自动：关'; autoBtn.classList.toggle('on', AUTO); }
autoBtn.addEventListener('pointerdown', e => e.stopPropagation());
autoBtn.addEventListener('click', e => { e.stopPropagation(); AUTO = !AUTO; if (R) R.autoK = R.next; showAuto(); autoBtn.blur(); });
showAuto();
if (Q.has('auto') && MUTE) startRun();

// ---------------------------------------------------------------- camera: close, mostly top-down, follows the route's middle
const FWD = Math.SQRT1_2;
function routeMid(b) {     // the average of the route around now: no zigzag, no lag
  let x = 0, z = 0, n = 0;
  for (let t = -0.9; t <= 0.9001; t += 0.3) { const p = posAt(P, b + t); x += p.x; z += p.z; n++; }
  return { x: x / n, z: z / n };
}
function updateCam(b, dt) {
  const portrait = innerHeight > innerWidth;
  const m = R.alive ? routeMid(b) : { x: R.head.x, z: R.head.z };
  const lead = portrait ? 8.5 : 5.5;            // the line sits low; most of the picture is the way ahead
  const tx = m.x + FWD * lead, tz = m.z + FWD * lead;
  if (!cs.init) { cs.x = tx; cs.z = tz; cs.init = true; }
  const k = 1 - Math.exp(-dt * (R.alive ? 10 : 2)); cs.x += (tx - cs.x) * k; cs.z += (tz - cs.z) * k;
  const dropK = b > DROP - 0.5 && b < DROP + 3 ? Math.exp(-Math.max(0, b - DROP) * 1.2) * smoothIn(b - (DROP - 0.5), 0.5) : 0;
  const D = (portrait ? 29 : 24) * (1 - 0.07 * dropK), pitch = THREE.MathUtils.degToRad(portrait ? 46 : 40);
  cs.shake *= Math.exp(-dt * 6);
  const sx = (Math.random() - 0.5) * cs.shake, sz = (Math.random() - 0.5) * cs.shake;
  const yaw = Math.PI / 4 + 0.1 + Math.sin(b * 0.06) * 0.05;     // a little off the diagonal, drifting slowly: never a flat plan view
  cam.position.set(cs.x - Math.cos(pitch) * D * Math.cos(yaw) + sx, Math.sin(pitch) * D, cs.z - Math.cos(pitch) * D * Math.sin(yaw) + sz);
  cam.lookAt(cs.x + sx, 0, cs.z + sz);
}
const smoothIn = (v, w) => clamp(v / w, 0, 1);

// ---------------------------------------------------------------- loop
let last = performance.now(), fpsT = 0, fpsN = 0;
const stats = { frames: 0, fails: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  let b = R.lastB;
  if (state === 'play') {
    b = music.beatAt(now) - music.latency / SPB;
    if (AUTO) while (R.autoK <= LASTC && P[R.autoK].beat <= b) { tapAt(P[R.autoK].beat); R.autoK++; }
    stepLine(b);
    if (R.mode === 'free') {
      const d = distToPath(P, R.head.x, R.head.z, b - 6, b + 6);
      if (d > STRAY || world.hit(R.head.x, R.head.z, LINE_W / 2 - 0.04)) { stats.fails++; fail(b); }
    }
    for (const gm of world.gems) if (!gm.taken && R.mode === 'path' && b >= gm.beat) { world.takeGem(gm); R.gems++; toast(gm.memory); }
    if (R.lastB < DROP && b >= DROP) look.flash = 0.5;
    if (R.lastB < CANYON && b >= CANYON) look.flash = 0.8;
    if (R.lastB < SNOW && b >= SNOW) look.flash = 0.7;
    if (R.lastB < CAVE && b >= CAVE) look.flash = 0.3;
    if (R.lastB < AURORA && b >= AURORA) look.flash = 0.5;
    if (R.alive && b >= END) finish();
    R.lastB = b;
  }
  if (state === 'end') b = R.lastB = music.beatAt(now) - music.latency / SPB;
  // line meshes
  if (R.alive) {
    const c = R.corners[R.corners.length - 1];
    placeSeg(live, c.x, c.z, R.head.x, R.head.z);
    head.position.set(R.head.x, LINE_W / 2, R.head.z);
    headGlow.position.set(R.head.x, LINE_W + 0.3, R.head.z);
  }
  const L = world.update(b, dt, R.head, cam.position);
  scene.fog.color.copy(L.bg); scene.background = scene.fog.color;
  const dark = L.night || L.cave || L.aurora;
  look.exposure = L.ex; look.bloom = dark ? 0.95 : L.canyon ? 0.4 : L.snow ? 0.45 : 0.5; look.aces = dark ? 0.2 : L.canyon || L.snow ? 0.5 : 0.35; look.sat = dark ? 1.0 : L.canyon ? 1.05 : L.snow ? 0.95 : 0.9;
  look.flash *= Math.exp(-dt * 6);
  updateTweens(dt);
  updateCam(b, dt);
  post.render(scene, cam, look);
  $('bar').style.width = (clamp((b + RUN_IN) / (END + RUN_IN), 0, 1) * 100) + '%';
  stats.frames++;
  fpsN++; fpsT += dt; if (fpsT > 1) { window.__fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }
  window.__g = { state, beat: +b.toFixed(2), mode: R.mode, alive: R.alive, good: R.good, gems: R.gems, fails: stats.fails, props: world.props.length, fps: window.__fps };
}
let toastT = null;
function toast(text) {
  const el = $('toast'); el.innerHTML = `<small>记忆碎片</small>${text}`; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200);
}
window.__dbg = { scene, cam, renderer, look, get world() { return world; }, get R() { return R; } };
renderer.compile(scene, cam);
requestAnimationFrame(frame);
