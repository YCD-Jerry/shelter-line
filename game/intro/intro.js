// Shelter · 前奏, real-time version (docs/storyboard/intro.html).
// Judging and the music clock are the slice's (core.js, audio.js); everything you see is real-time 3D.
// URL flags: ?mute  ?auto (taps itself from the chart)  ?fps  ?road (show the plain judging road everywhere)
//            ?at=BEAT (debug: run to that beat and hold)
import * as THREE from 'three';
import { makeRoad, Line, at } from '../slice/core.js';
import { Music } from './audio.js';
import { Post } from './post.js';
import { World, FLOOR, STEP_H, BED_EDGE_BEAT, DOME_C, DOME_R, updateTweens, ease } from './world.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps'), DEV_ROAD = Q.has('road');
const AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;
const START_BEAT = -2, END_BEAT = 33, DONE_BEAT = 32;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const H = Math.SQRT1_2;
const U = new THREE.Vector3(H, 0, H);

// ---------------------------------------------------------------- renderer
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// Render scale adapts to the device: starts at the screen's pixel ratio (max 1.5) and steps down
// while the frame rate stays under 45, so phones stay smooth.
let renderScale = Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(renderScale);
renderer.autoClear = false;
renderer.info.autoReset = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a1638, 0.0022);
const cam = new THREE.PerspectiveCamera(56, 1, 0.3, 6000);
const post = new Post(renderer);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  const dpr = renderer.getPixelRatio();
  post.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr));
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------------------------------------------------------------- state
let chart, road, world, music, line = null;
let state = 'loading', stateSince = 0, runStart = 0, failAt = null, autoIdx = 0, ready = false;
function setStatus(t) { $('status').textContent = t; }

// ---------------------------------------------------------------- where the line walks, in height
// Judging is flat (x, z only). On screen the line walks on the bed (bars 1-4), drops to the floor at
// the bed's edge (bar 5) and climbs the four steps (bar 8).
function roadY(b) {
  if (b < BED_EDGE_BEAT) return 0;
  const F = FLOOR + 0.15;                     // on the plank road
  // a beat-fraction of run-off past the edge before falling, so the line clears the mattress
  if (b < 28) { const k = clamp((b - BED_EDGE_BEAT - 0.12) / 0.45, 0, 1); return lerp(0, F, ease.bounce(k)); }
  const n = Math.min(4, Math.floor(b - 27));
  const prev = FLOOR + STEP_H * (n - 1), cur = FLOOR + STEP_H * n;
  return b >= 32 ? FLOOR + STEP_H * 4 : lerp(prev, cur, smooth((b - (27 + n)) / 0.14));
}

// ---------------------------------------------------------------- the line and the road
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff86b0, roughness: 0.35, emissive: 0xff5c99, emissiveIntensity: 0.55 });
const unit = new THREE.BoxGeometry(1, 1, 1);
const lineMesh = new THREE.InstancedMesh(unit, lineMat, 400);
lineMesh.castShadow = true; lineMesh.frustumCulled = false; lineMesh.count = 0;
scene.add(lineMesh);
const headGlow = new THREE.PointLight(0xff7aa8, 30, 14, 2); scene.add(headGlow);
const fallCube = new THREE.Mesh(unit, lineMat); fallCube.castShadow = true; fallCube.visible = false; scene.add(fallCube);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
const BREAKS = [BED_EDGE_BEAT, 28, 29, 30, 31, 32];
function drawLine(beat) {
  const cs = line.corners; let n = 0;
  const box = (b0, b1) => {
    if (b1 - b0 < 1e-4 || n >= 399) return;
    const [x0, z0] = line.posAt(b0), [x1, z1] = line.posAt(b1);
    const y = roadY(b1 - 1e-3) + 0.5;
    _p.set((x0 + x1) / 2, y, (z0 + z1) / 2); _s.set(Math.abs(x1 - x0) + 1, 1, Math.abs(z1 - z0) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m);
  };
  const pieces = (b0, b1) => {          // split where the height changes
    let a = b0;
    for (const k of BREAKS) if (k > a && k < b1) { box(a, k); a = k; }
    box(a, b1);
  };
  for (let i = 1; i < cs.length && cs[i].beat <= beat; i++) pieces(cs[i - 1].beat, cs[i].beat);
  let i = cs.length - 1; while (i > 0 && cs[i].beat > beat) i--;
  pieces(cs[i].beat, Math.max(beat, cs[i].beat));
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
  const [hx, hz] = line.posAt(beat);
  return new THREE.Vector3(hx, roadY(beat) + 0.5, hz);
}
// Three looks: a glowing path of light on the bed (bars 1-4), a pale plank on the floor (5-7),
// and for bar 8 the steps themselves (world.js). ?road shows the plain road everywhere.
const roadPieces = [];
function buildRoad() {
  const lightMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.6, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xfbf3ee, roughness: 0.5, transparent: true, opacity: 0.0 });
  const devMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.15 });
  road.rects.forEach((r, i) => {
    const b0 = road.pts[i].beat, b1 = road.pts[i + 1].beat;
    const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    if (DEV_ROAD) {
      const y = roadY((b0 + b1) / 2);
      const m = new THREE.Mesh(unit, devMat); m.scale.set(w, 0.3, d); m.position.set(cx, y - 0.15, cz); m.receiveShadow = true;
      scene.add(m);
      return;
    }
    if (b1 <= 16.001 || b0 >= 32) {           // light road (and the bridge out of the door)
      const m = new THREE.Mesh(unit, lightMat());
      const y = b0 >= 32 ? FLOOR + STEP_H * 4 : 0;
      m.scale.set(w, 0.06, d); m.position.set(cx, y - 0.05, cz);
      scene.add(m); roadPieces.push({ m, b0, kind: 'light' });
    } else if (b0 < 28) {                      // plank on the floor
      const m = new THREE.Mesh(unit, plankMat.clone());
      m.scale.set(w, 0.12, d); m.position.set(cx, FLOOR + 0.06, cz); m.receiveShadow = true;
      scene.add(m); roadPieces.push({ m, b0, kind: 'plank' });
    }
  });
}
function updateRoad(beat) {
  for (const p of roadPieces) {
    const k = smooth((beat + 3.2 - p.b0) / 1.2);      // spreads forward ahead of the line
    if (p.kind === 'light') p.m.material.opacity = 0.55 * k * (p.b0 >= 32 ? 1 : 1 - 0.7 * world.dawn);
    else p.m.material.opacity = 0.55 + 0.45 * k;
  }
}

// ---------------------------------------------------------------- camera (storyboard, section 3)
// Per bar: distance behind the head, height above it, yaw around it (0 = straight behind along the
// stairs, + = swing to the B side), how far above the head to aim, and lens.
const SHOTS = [
  { dist: 15, h: 3.2, yaw: 0, aim: 1.6, fov: 60 },     // bar 1: low, skimming the blanket, looking up
  { dist: 18, h: 4.5, yaw: -8, aim: 2.0, fov: 58 },    // bar 2: easing back, the lamp in frame
  { dist: 21, h: 7.5, yaw: -12, aim: 3, fov: 58 },     // bar 3: rising, the dome fills the top half
  { dist: 28, h: 12, yaw: -16, aim: 6, fov: 64 },      // bar 4: high enough for the whole constellation
  { dist: 24, h: 14, yaw: 110, aim: 1.5, fov: 56 },     // bar 5: orbit ~45 degrees with the sunrise, ending beyond
                                                        // the bed edge so the line never drops out of sight
  { dist: 26, h: 13, yaw: 72, aim: 1.2, fov: 54 },    // bar 6: eye level, side-on
  { dist: 26, h: 13, yaw: 78, aim: 1.2, fov: 54 },    // bar 7: same; the door shows on the right
  { dist: 15, h: 2.2, yaw: 12, aim: 4.5, fov: 64 },    // bar 8: behind the line, tilting up to the door
];
const camPos = new THREE.Vector3(), camAim = new THREE.Vector3();
let camInit = false;
const SWING_AT = 15.25;
function shotAt(beat) {
  // the sunrise swing starts just after the last tap of bar 4, so the camera is already round
  // beyond the bed edge when the line drops off it
  let bar = clamp(Math.floor(beat / 4), 0, 7), from = bar * 4;
  if (beat >= SWING_AT && beat < 16) { bar = 4; from = SWING_AT; }
  else if (bar === 4) from = SWING_AT;
  const a = SHOTS[Math.max(0, bar - 1)], b = SHOTS[bar];
  const t = bar === 0 ? 1 : smooth((beat - from) / (bar === 4 ? 2.6 : 1.6));
  const o = {}; for (const k in b) o[k] = lerp(a[k], b[k], t);
  return o;
}
function shotPose(head, s) {
  const yaw = THREE.MathUtils.degToRad(s.yaw);
  const back = U.clone().multiplyScalar(-1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const pos = head.clone().addScaledVector(back, s.dist); pos.y += s.h;
  // never inside the bed or below the floor
  if (pos.x > -27 && pos.x < 77 && pos.z > -15 && pos.z < 51) pos.y = Math.max(pos.y, 3.5);
  pos.y = Math.max(pos.y, FLOOR + 2);
  // keep the head inside the centre box: aim at most ~11 % of the view height above it
  const maxAim = 0.22 * Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * s.dist;
  const aim = head.clone(); aim.y += Math.min(s.aim, maxAim);
  return { pos, aim, fov: s.fov };
}
function overview(t) {          // the floating dome from far away, slowly turning
  const a = -2.3 + t * 0.05;
  const c = new THREE.Vector3(DOME_C.x, FLOOR + 25, DOME_C.y);
  return { pos: new THREE.Vector3(c.x + Math.cos(a) * 330, FLOOR + 150, c.z + Math.sin(a) * 330), aim: c, fov: 46 };
}
function placeCamera(pose, dt, follow) {
  if (!camInit || !follow) { camPos.copy(pose.pos); camAim.copy(pose.aim); camInit = true; }
  else {
    const k = 1 - Math.exp(-dt / 0.28);
    camPos.lerp(pose.pos, k); camAim.copy(pose.aim);           // the aim is not smoothed: the head stays put
  }
  // the storyboard lenses are for landscape; a phone held upright gets a taller lens so it still
  // sees the room around the line, not just a sliver
  const fov = cam.aspect < 1 ? Math.min(pose.fov * (1 + 0.9 * (1 - cam.aspect)), 90) : pose.fov;
  cam.position.copy(camPos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(camAim);
}
function blendPose(a, b, t) {
  return { pos: a.pos.clone().lerp(b.pos, t), aim: a.aim.clone().lerp(b.aim, t), fov: lerp(a.fov, b.fov, t) };
}

// ---------------------------------------------------------------- flow
async function startRun() {
  if (!music) return;
  world.resetResponses();
  line = new Line(road, chart.line.start_dir);
  failAt = null; autoIdx = 0; fallCube.visible = false;
  state = 'play'; stateSince = runStart = performance.now(); camInit = false;
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  if (AT !== null) $('title').style.display = 'none';
  await music.start(START_BEAT);
}
function tapNow(beat) {
  const ok = line.tap(beat);
  if (!ok) return;
  const i = line.corners.length - 2;                  // the i-th tap of this run answers the i-th chart tap
  if (i < road.taps.length && road.taps[i] <= DONE_BEAT) world.respond(i, road.taps[i]);
}
function onTap(perf) {
  if (state === 'title') { if (ready) startRun(); return; }
  if (state === 'play') { if (!AUTO) tapNow(music.beatAt(perf) - music.latency / music.spb); return; }
  if ((state === 'fail' || state === 'end') && performance.now() - stateSince > 700) startRun();
}
function fail(b) {
  state = 'fail'; failAt = b; stateSince = performance.now();
  music.stop(0.5);
  $('cardBig').textContent = clamp(Math.floor(b / DONE_BEAT * 100), 0, 99) + '%';
  $('cardSub').textContent = `第 ${Math.max(1, Math.floor(b / 4) + 1)} 小节掉下去了`;
  setTimeout(() => { if (state === 'fail') $('card').classList.remove('hidden'); }, 650);
  const [x, z] = line.posAt(b);
  fallCube.position.set(x, roadY(b) + 0.5, z); fallCube.visible = true;
  fallCube.userData = { vx: line.dir === 'A' ? 6 : 0, vz: line.dir === 'A' ? 0 : 6, vy: 2 };
}
function finish() {
  state = 'end'; stateSince = performance.now();
  music.stop(3.2);
  $('cardBig').textContent = '100%'; $('cardSub').textContent = '前奏 · 完成';
  setTimeout(() => { if (state === 'end') $('card').classList.remove('hidden'); }, 3600);
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('label,button')) return; e.preventDefault(); onTap(e.timeStamp); });
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) { e.preventDefault(); onTap(e.timeStamp); } });
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  const bytes = await f.arrayBuffer();
  try { await music.useBytes(bytes); music.save(f.name, bytes); setStatus('音乐：' + f.name); showReady(); } catch (err) { setStatus('这个文件解码失败：' + err.message); }
});
$('silent').addEventListener('click', e => { e.stopPropagation(); setStatus('无声试玩（节拍照走）'); showReady(); });
function showReady() { ready = true; $('pickLabel').style.display = 'none'; $('silent').style.display = 'none'; $('hint').style.display = ''; }

// ---------------------------------------------------------------- frame
let last = performance.now(), fpsAcc = 0, fpsN = 0, fps = 0, lastDay = null, slow = 0;
function adapt(f) {
  if (state !== 'play' && state !== 'title') return;
  slow = f < 45 ? slow + 1 : 0;
  if (slow >= 3 && renderScale > 0.6) { renderScale = Math.max(0.6, renderScale - 0.15); renderer.setPixelRatio(renderScale); resize(); slow = 0; }
}
const fpsHist = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; adapt(fps); fpsHist.push(fps); if (fpsHist.length > 120) fpsHist.shift(); fpsAcc = 0; fpsN = 0; if (SHOW_FPS) $('fps').textContent = fps.toFixed(0) + ' fps'; }
  if (state === 'loading') return;

  let beat = START_BEAT;
  if (state !== 'title') {
    beat = AT !== null ? Math.min(AT, START_BEAT + 3 * (now - runStart) / 1000 / music.spb) : music.beatAt(now);   // debug: 3x fast-forward
    if (state === 'play') {
      if (AUTO) while (autoIdx < road.taps.length && road.taps[autoIdx] <= beat) tapNow(road.taps[autoIdx++]);
      const f = line.judge(Math.min(beat, DONE_BEAT));
      if (f !== null) fail(f);
      else if (beat >= DONE_BEAT) finish();
    }
  }
  const shown = state === 'fail' ? failAt : state === 'end' ? Math.min(beat, END_BEAT + 1.5) : Math.max(beat, START_BEAT);
  let head;
  if (line) head = drawLine(shown);
  else { const [x, z] = at(road.pts, START_BEAT); head = new THREE.Vector3(x, 0.5, z); lineMesh.count = 0; }
  headGlow.position.copy(head); headGlow.intensity = state === 'title' ? 0 : lerp(40, 12, world.dawn);
  if (state === 'fail' && fallCube.visible) {
    const d = fallCube.userData; d.vy -= 30 * dt;
    fallCube.position.x += d.vx * dt; fallCube.position.z += d.vz * dt; fallCube.position.y += d.vy * dt;
    fallCube.rotation.x += dt * 2.4; fallCube.rotation.z += dt * 1.6;
    if (fallCube.position.y < FLOOR - 40) fallCube.visible = false;
  }

  renderer.info.reset();
  updateTweens(dt);
  world.update(dt, Math.max(shown, START_BEAT), head, cam);
  updateRoad(shown);

  // camera
  const tS = (now - stateSince) / 1000;
  if (state === 'title') placeCamera(overview(now / 1000), dt, false);
  else {
    const play = shotPose(head, shotAt(Math.max(shown, 0)));
    let pose = play;
    const tIn = (now - runStart) / 1000 / 1.4;
    if (tIn < 1) pose = blendPose(overview(runStart / 1000), play, ease.inOut(tIn));
    if (state === 'end') pose = blendPose(play, overview(now / 1000), ease.inOut((tS - 0.4) / 4.5));
    placeCamera(pose, dt, tIn >= 1 && state !== 'end');
  }

  const d = world.dawn;
  scene.fog.color.lerpColors(new THREE.Color(0x15122e), new THREE.Color(0xdcecf2), d);
  scene.fog.density = lerp(0.0016, 0.0006, d);
  const sinceSun = world.sunriseAt != null ? world.time - world.sunriseAt : 9;
  post.render(scene, cam, {
    exposure: lerp(1.25, 0.9, d), bloom: lerp(0.85, 0.5, d), thr: lerp(0.9, 1.4, d), vig: lerp(0.38, 0.14, d),
    sat: lerp(1.1, 1.04, d), lift: lerp(0.0, 0.03, d), tint: [lerp(0.95, 1.0, d), lerp(0.95, 0.99, d), lerp(1.08, 0.98, d)],
    flash: 0.6 * Math.exp(-sinceSun * 2.2) * (sinceSun < 3 ? 1 : 0),
    fail: state === 'fail' ? smooth(tS / 0.6) * 0.8 : 0, fade: state === 'end' ? smooth((tS - 4) / 3) * 0.2 : 0,
  });

  const day = d > 0.5;
  if (day !== lastDay) { lastDay = day; document.body.classList.toggle('day', day); }
  $('bar').style.width = (state === 'play' ? clamp(beat / DONE_BEAT, 0, 1) * 100 : state === 'end' ? 100 : 0) + '%';
  $('bar').style.opacity = state === 'title' ? 0 : 1;
  window.__intro = { state, beat: +beat.toFixed(3), failBeat: failAt, fps: +fps.toFixed(1), clock: music.clock.mode,
    fpsMin: fpsHist.length > 4 ? +Math.min(...fpsHist.slice(4)).toFixed(1) : 0, dawn: +d.toFixed(2),
    taps: line ? line.corners.length - 1 : 0, calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
    scale: renderScale, px: [innerWidth, innerHeight] };
}

// ---------------------------------------------------------------- boot
(async function boot() {
  try {
    chart = await (await fetch('../../chart/shelter.chart.json', { cache: 'no-cache' })).json();
    road = makeRoad(chart, START_BEAT, END_BEAT);
    music = new Music(chart, { mute: MUTE, localUrl: '../../audio/shelter_film_version.mp3' });
    world = new World(scene, road, chart);
    resize();
    await world.build(p => setStatus(`正在搭房间 ${Math.round(p * 100)}%`));
    buildRoad();
    renderer.compile(scene, cam);
    window.__dbg = { renderer, scene, post, world, cam, THREE, shotPose, shotAt, roadY, road, at, SHOTS };
    // Debug: which beats would the set hide the line head from the storyboard camera?
    window.__occl = () => {
      const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== world.sky && o !== world.clouds && o !== world.glass && !(o.material.transparent && (o.material.blending === THREE.AdditiveBlending || o.material.opacity < 0.9))) meshes.push(o); });
      const out = [];
      for (let b = 0; b <= 32; b += 0.25) {
        const [x, z] = at(road.pts, b); const head = new THREE.Vector3(x, roadY(b) + 0.5, z);
        const pose = shotPose(head, shotAt(b)); const dir = head.clone().sub(pose.pos); const dist = dir.length();
        const hit = new THREE.Raycaster(pose.pos, dir.normalize(), 0, dist - 0.8).intersectObjects(meshes, false)[0];
        if (hit) out.push(b + ':' + (hit.object.name || hit.object.geometry.type));
      }
      return out;
    };
    state = 'title'; stateSince = performance.now();
    requestAnimationFrame(frame);
    if (AUTO) { ready = true; setStatus('自动演示'); startRun(); }
    const found = await music.find();
    if (!AUTO) {
      if (found) { setStatus('音乐：' + found + (MUTE ? '（静音）' : '')); showReady(); }
      else { setStatus('音乐只在你自己的设备上读取，不会上传。选一次，下次自动用。'); $('pickLabel').style.display = ''; $('silent').style.display = ''; }
    }
  } catch (err) { console.error(err); setStatus('载入失败：' + err.message); }
})();
