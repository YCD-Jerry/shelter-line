// Shelter · 前奏 (bars 1-8): the playable slice.
// The set is pre-rendered by Cycles into screen-aligned plates (bake/bake_wake.py); the road and
// the line are real-time. All motion is a pure function of the music beat (core.js).
// URL flags: ?mute (timing runs, volume 0)  ?auto (the line taps itself from the chart)  ?fps
//            ?at=BEAT (debug: run to that beat and hold there, for screenshots)
import * as THREE from 'three';
import { makeRoad, Line, at } from './core.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps');
const AT = Q.has('at') ? Number(Q.get('at')) : null;    // debug: freeze at this beat (implies auto)
const AUTO = Q.has('auto') || AT !== null;
const ASSETS = './assets/wake/';
const CHART_URL = '../../chart/shelter.chart.json';
const LOCAL_AUDIO = '../../audio/shelter_film_version.mp3';   // only exists on a dev machine (gitignored)
const $ = id => document.getElementById(id);

const PITCH = THREE.MathUtils.degToRad(40), SP = Math.sin(PITCH), CP = Math.cos(PITCH), H = Math.SQRT1_2;
const FWD = new THREE.Vector3(CP * H, -SP, CP * H);
const CAM_BACK = 400, NEAR = 50, FAR = 1000;
const END_BAR_BEAT = 32;                 // bar 9 downbeat: the slice is complete here
const VIEW_LAND = 36, VIEW_PORT = 34;    // metres visible across (landscape) / down (portrait), as the previews
const BOX = 0.12;                        // the line head stays within ±12 % of the view around the centre

// Look of the previews (art/blender/hq_wake.py NIGHT_LOOK / DREAMY, applied by hq_lib.dreamy()).
const LOOK_NIGHT = { bloom: 0.9, thr: 0.66, tint: [1.0, 0.85, 0.6], contrast: 1.2, pivot: 0.3, sat: 1.15, gain: 0.6,
  vig: 0.3, shadowCol: '#140e22', split: 0.45, highCol: '#eef8fc', splitHi: 0.0 };
const LOOK_DAY = { bloom: 0.5, thr: 0.85, tint: [0.95, 1.0, 1.0], contrast: 1.05, pivot: 0.6, sat: 1.05, gain: 1.0,
  vig: 0.08, shadowCol: '#5a6a7a', split: 0.15, highCol: '#eef8fc', splitHi: 0.2 };
const CLEAR_NIGHT = [0.075, 0.06, 0.15], CLEAR_DAY = [0.86, 0.92, 0.94];

// ---------------------------------------------------------------- small helpers
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeIO = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const screenOf = (x, y, z) => [H * (x - z), SP * H * (x + z) + CP * y];
const groundOf = (sx, sy) => { const u = sy / SP, w = -sx; return [H * (u - w), H * (u + w)]; };
function hexDisplay(h) {          // '#rrggbb' -> the value hq_lib.dreamy uses: linear ** (1 / 2.2)
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return c.map(v => Math.pow(v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), 1 / 2.2));
}
function loadImage(url) {
  return new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = () => no(new Error(url)); im.src = url; });
}

// ---------------------------------------------------------------- renderer
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);

// AgX + exposure + sRGB encode for the real-time objects (they render into a linear target, the plates
// are already display-referred, so both meet in display space before the grade).
const AGX = /* glsl */`
vec3 slAgxContrast(vec3 x){ vec3 x2=x*x; vec3 x4=x2*x2;
  return 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232; }
vec3 slAgX(vec3 c){
  const mat3 toRec2020 = mat3(vec3(0.6274,0.0691,0.0164), vec3(0.3293,0.9195,0.0880), vec3(0.0433,0.0113,0.8956));
  const mat3 toSRGB = mat3(vec3(1.6605,-0.1246,-0.0182), vec3(-0.5876,1.1329,-0.1006), vec3(-0.0728,-0.0083,1.1187));
  const mat3 inset = mat3(vec3(0.856627153315983,0.137318972929847,0.11189821299995),
    vec3(0.0951212405381588,0.761241990602591,0.0767994186031903), vec3(0.0482516061458583,0.101439036467562,0.811302368396859));
  const mat3 outset = mat3(vec3(1.1271005818144368,-0.1413297634984383,-0.14132976349843826),
    vec3(-0.11060664309660323,1.157823702216272,-0.11060664309660294), vec3(-0.016493938717834573,-0.016493938717834257,1.2519364065950405));
  c = inset * (toRec2020 * c);
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.49999, 0.0, 1.0);
  c = outset * slAgxContrast(c);
  c = pow(max(c, 0.0), vec3(2.2));
  c = clamp(toSRGB * c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
}`;
const EXPOSURE = Math.pow(2, 0.2);     // hq_lib.cycles(): exposure +0.2
function agxMaterial(params) {
  const m = new THREE.MeshStandardMaterial(params);
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', AGX + '\nvoid main() {')
      .replace('#include <colorspace_fragment>', `gl_FragColor.rgb = slAgX(gl_FragColor.rgb * ${EXPOSURE.toFixed(4)});`);
  };
  return m;
}

// ---------------------------------------------------------------- lights for the real-time road and line
const sun = new THREE.DirectionalLight(0xffffff, 3.8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 300 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.0);
scene.add(sky);
let SUN_DIR = new THREE.Vector3(-0.18, -0.5, 0.85).normalize();

// ---------------------------------------------------------------- state
let chart, road, plates, spb = 0.6, mpb = 7.2;
let state = 'loading';          // loading | title | play | fail | end
let line = null, failAt = null, endAt = null, autoIdx = 0;
let runStartPerf = 0, stateSince = 0;
const plateMeshes = [];
let widePlates = null;

// ---------------------------------------------------------------- audio and the music clock
let actx = null, buffer = null, beat0File = 49.638, clipStart = 49.4, music = null, musicGain = null;
const clock = { mode: 'perf', t0: 0, p0: 0 };
const latency = (Number(localStorage.getItem('shelter-lat')) || 0) / 1000;   // set by the rhythm demo's calibration
function ensureCtx() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return actx; }
function heardCtxTime(perfNow) {         // same as game/demo/index.html: the context time the ears hear now
  if (actx.getOutputTimestamp) {
    const ts = actx.getOutputTimestamp();
    if (ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (perfNow - ts.performanceTime) / 1000;
  }
  return actx.currentTime - (actx.outputLatency || actx.baseLatency || 0) - (performance.now() - perfNow) / 1000;
}
function beatAt(perfNow) {
  const start = road ? road.startBeat : -2;
  if (clock.mode === 'ctx') return start + (heardCtxTime(perfNow) - clock.t0) / spb;
  return start + (perfNow - clock.p0) / 1000 / spb;
}
// The rhythm demo stores the chosen file in IndexedDB 'shelter-demo'; same site, same store.
function idb() { return new Promise((ok, no) => { const r = indexedDB.open('shelter-demo', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function saveAudio(name, bytes) { try { const d = await idb(); d.transaction('f', 'readwrite').objectStore('f').put({ name, bytes }, 'audio'); } catch (e) { /* private mode */ } }
async function loadSaved() { try { const d = await idb(); return await new Promise(ok => { const q = d.transaction('f').objectStore('f').get('audio'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } }
async function useBytes(name, bytes) {
  ensureCtx();
  setStatus('正在解码音乐……');
  buffer = await actx.decodeAudioData(bytes.slice(0));
  if (buffer.duration > 300) { beat0File = chart.audio.offset_s; clipStart = chart.audio.clip_start_s ?? beat0File - 0.24; }
  else { beat0File = 0.32; clipStart = Math.max(0, beat0File - 0.24); }  // standard version: same bars 1-80, first beat at 0.32 s
  setStatus(`音乐：${name}` + (MUTE ? '（静音模式）' : ''));
  showReady();
}
async function findAudio() {
  const s = await loadSaved();
  if (s && s.bytes) { try { await useBytes(s.name + '（上次选的）', s.bytes); return; } catch (e) { /* fall through */ } }
  try {
    const r = await fetch(LOCAL_AUDIO, { cache: 'no-store' });
    if (r.ok && (r.headers.get('content-type') || '').includes('audio')) { await useBytes('本机的短片版', await r.arrayBuffer()); return; }
  } catch (e) { /* not on this machine */ }
  setStatus('音乐只在你自己的设备上读取，不会上传。选一次，下次自动用。');
  $('pickLabel').style.display = ''; $('silent').style.display = '';
}
$('file').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  const bytes = await f.arrayBuffer();
  try { await useBytes(f.name, bytes); saveAudio(f.name, bytes); } catch (err) { setStatus('这个文件解码失败：' + err.message); }
});
$('silent').addEventListener('click', e => { e.stopPropagation(); setStatus('无声试玩（节拍照走）'); showReady(); });
function setStatus(t) { $('status').textContent = t; }
let ready = false;
function showReady() {
  if (state !== 'title') return;
  ready = true;
  $('pickLabel').style.display = 'none'; $('silent').style.display = 'none'; $('hint').style.display = '';
}

function startMusic() {
  stopMusic(0);
  if (!buffer || clock.mode !== 'ctx') return;
  const src = actx.createBufferSource(); src.buffer = buffer;
  const g = actx.createGain(); g.gain.value = MUTE ? 0 : 0.9;
  src.connect(g).connect(actx.destination);
  const clipBeat = (clipStart - beat0File) / spb;                 // ≈ -0.4: the music enters here
  const when = clock.t0 + (clipBeat - road.startBeat) * spb;
  src.start(Math.max(actx.currentTime, when), clipStart + Math.max(0, actx.currentTime - when));
  music = src; musicGain = g;
}
function stopMusic(fade) {
  if (!music) return;
  const src = music, g = musicGain; music = null;
  const t = actx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
  try { src.stop(t + Math.max(0.03, fade) + 0.05); } catch (e) { /* already stopped */ }
}

// ---------------------------------------------------------------- road and line (real time)
const roadMat = agxMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.18 });
const lineMat = agxMaterial({ color: 0xff86b0, roughness: 0.35, emissive: 0xff86b0, emissiveIntensity: 0.3 });
const unitBox = new THREE.BoxGeometry(1, 1, 1);
let lineMesh, fallCube;
function buildRoad() {
  const g = new THREE.InstancedMesh(unitBox, roadMat, road.rects.length);
  const m = new THREE.Matrix4();
  road.rects.forEach((r, i) => {
    m.compose(new THREE.Vector3((r.x0 + r.x1) / 2, -0.175, (r.z0 + r.z1) / 2), new THREE.Quaternion(),
      new THREE.Vector3(r.x1 - r.x0, 0.35, r.z1 - r.z0));
    g.setMatrixAt(i, m);
  });
  g.receiveShadow = true;
  scene.add(g);
  lineMesh = new THREE.InstancedMesh(unitBox, lineMat, 256);
  lineMesh.castShadow = true; lineMesh.receiveShadow = true; lineMesh.count = 0;
  lineMesh.frustumCulled = false;
  scene.add(lineMesh);
  fallCube = new THREE.Mesh(unitBox, lineMat);
  fallCube.castShadow = true; fallCube.visible = false;
  scene.add(fallCube);
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
function drawLine(beat) {
  const cs = line.corners;
  let n = 0;
  const seg = (ax, az, bx, bz) => {
    _p.set((ax + bx) / 2, 0.5, (az + bz) / 2);
    _s.set(Math.abs(bx - ax) + 1, 1, Math.abs(bz - az) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m);
  };
  for (let i = 1; i < cs.length && n < 255; i++) {
    if (cs[i].beat > beat) break;
    seg(cs[i - 1].x, cs[i - 1].z, cs[i].x, cs[i].z);
  }
  let i = cs.length - 1; while (i > 0 && cs[i].beat > beat) i--;
  const [hx, hz] = line.posAt(Math.max(beat, road.startBeat));
  seg(cs[i].x, cs[i].z, hx, hz);
  lineMesh.count = n;
  lineMesh.instanceMatrix.needsUpdate = true;
  return [hx, hz];
}

// ---------------------------------------------------------------- the plates
const plateVS = /* glsl */`
varying vec2 vUv; varying vec3 vWorld;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const plateFS = /* glsl */`
uniform sampler2D tA, tB, tH, tShadow;
uniform float uMix, uHasA, uHasB, uHasH, uInvSP, uDepthK, uShadowOn, uEdge;
uniform vec3 uFwd, uShadowTint, uClear;
uniform mat4 uShadowMat;
varying vec2 vUv; varying vec3 vWorld;
void main(){
  vec3 a = texture2D(tA, vUv).rgb, b = texture2D(tB, vUv).rgb;
  vec3 c = uHasA > 0.5 ? (uHasB > 0.5 ? mix(a, b, uMix) : a) : b;
  float h = uHasH > 0.5 ? texture2D(tH, vUv).r * 25.6 - 12.8 : -12.8;
  float t = h * uInvSP;                     // the visible surface is this much closer than the road plane
  gl_FragDepth = clamp(gl_FragCoord.z - t * uDepthK, 0.0, 1.0);
  if (uShadowOn > 0.5) {                    // the line's shadow on the set
    vec4 s = uShadowMat * vec4(vWorld - uFwd * t, 1.0);
    vec3 sc = s.xyz / s.w * 0.5 + 0.5;
    if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0) {
      float sh = 0.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
        sh += step(texture2D(tShadow, sc.xy + vec2(float(i), float(j)) / 1024.0).r, sc.z - 0.0015);
      c *= mix(vec3(1.0), uShadowTint, sh / 9.0);
    }
  }
  if (uEdge > 0.0) {                        // soft edge of the wide plate into the sky colour
    vec2 e = min(vUv, 1.0 - vUv);
    c = mix(uClear, c, smoothstep(0.0, uEdge, min(e.x, e.y)));
  }
  gl_FragColor = vec4(c, 1.0);
}`;
const shadowRT = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: true });
shadowRT.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType);
const shadowCam = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 400);
const shadowMat = new THREE.Matrix4();
const blankTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blankTex.needsUpdate = true;
const clearColor = new THREE.Vector3();
function plateMaterial(extra) {
  return new THREE.ShaderMaterial({
    vertexShader: plateVS, fragmentShader: plateFS, side: THREE.DoubleSide,
    uniforms: {
      tA: { value: blankTex }, tB: { value: blankTex }, tH: { value: blankTex }, tShadow: { value: shadowRT.depthTexture },
      uMix: { value: 0 }, uHasA: { value: 0 }, uHasB: { value: 0 }, uHasH: { value: 0 },
      uInvSP: { value: 1 / SP }, uDepthK: { value: 1 / (FAR - NEAR) }, uShadowOn: { value: 1 }, uEdge: { value: 0 },
      uFwd: { value: FWD }, uShadowTint: { value: new THREE.Vector3(0.8, 0.83, 0.92) }, uClear: { value: clearColor },
      uShadowMat: { value: shadowMat }, ...extra,
    },
  });
}
// A quad on the road plane that shows exactly the screen rectangle [sx0,sx1] x [sy0,sy1].
function screenQuad(sx0, sy0, sx1, sy1) {
  const g = new THREE.BufferGeometry();
  const P = [[sx0, sy0], [sx1, sy0], [sx1, sy1], [sx0, sy1]].map(([sx, sy]) => { const [x, z] = groundOf(sx, sy); return [x, 0, z]; });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  // Blender's (and Three's) camera puts +sx on the LEFT of the image (screen right is H*(z - x)),
  // so the image runs from sx1 at its left edge to sx0 at its right edge.
  g.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, 1, 1, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeBoundingSphere();
  return g;
}
function makeTex(img, color) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  if (color) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; }
  else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  t.needsUpdate = true;
  return t;
}
async function loadPlates(progress) {
  plates = await (await fetch(ASSETS + 'plates.json', { cache: 'no-cache' })).json();
  if (plates.sun_dir) SUN_DIR = new THREE.Vector3(...plates.sun_dir).normalize();
  const T = plates.tile_m;
  const jobs = [];
  const add = (key, url) => jobs.push({ key, url });
  for (const t of plates.tiles) {
    if (t.night) add(`night_${t.i}_${t.j}`, `${ASSETS}night_${t.i}_${t.j}.webp`);
    if (t.day) add(`day_${t.i}_${t.j}`, `${ASSETS}day_${t.i}_${t.j}.webp`);
    if (t.h) add(`h_${t.i}_${t.j}`, `${ASSETS}h_${t.i}_${t.j}.png`);
  }
  add('wide_night', ASSETS + 'wide_night.webp'); add('wide_day', ASSETS + 'wide_day.webp');
  const imgs = {}; let done = 0;
  await Promise.all(jobs.map(j => loadImage(j.url).then(im => { imgs[j.key] = im; }, () => {}).finally(() => progress(++done / jobs.length))));
  // Wide plate: always resident, drawn first, no depth.
  const wd = plates.wide;
  const wm = plateMaterial({});
  wm.uniforms.uShadowOn.value = 0; wm.uniforms.uEdge.value = 0.06;
  wm.depthWrite = false;
  if (imgs.wide_night) { wm.uniforms.tA.value = makeTex(imgs.wide_night, true); wm.uniforms.uHasA.value = 1; }
  if (imgs.wide_day) { wm.uniforms.tB.value = makeTex(imgs.wide_day, true); wm.uniforms.uHasB.value = 1; }
  const wmesh = new THREE.Mesh(screenQuad(wd.cx - wd.w / 2, wd.cy - wd.h / 2, wd.cx + wd.w / 2, wd.cy + wd.h / 2), wm);
  wmesh.renderOrder = -10; wmesh.frustumCulled = false;
  scene.add(wmesh);
  widePlates = wmesh;
  // Detail tiles: textures uploaded only around the beats where the camera needs them.
  for (const t of plates.tiles) {
    const m = plateMaterial({});
    const mesh = new THREE.Mesh(screenQuad(t.i * T, t.j * T, (t.i + 1) * T, (t.j + 1) * T), m);
    mesh.renderOrder = -5; mesh.visible = false;
    scene.add(mesh);
    plateMeshes.push({ t, mesh, m, imgs: { A: imgs[`night_${t.i}_${t.j}`], B: imgs[`day_${t.i}_${t.j}`], H: imgs[`h_${t.i}_${t.j}`] },
      tex: null, need: [Infinity, -Infinity] });
  }
}
// Which beats each tile is on screen for (same rule as slice_layout.tiles_for, a bit wider).
function tileNeeds() {
  const T = plates.tile_m;
  const byKey = new Map(plateMeshes.map(p => [`${p.t.i},${p.t.j}`, p]));
  for (let b = road.startBeat - 1; b <= road.endBeat + 1; b += 0.1) {
    const [x, z] = at(road.pts, Math.max(b, road.startBeat));
    const [sx, sy] = screenOf(x, 0.5, z);
    for (let i = Math.floor((sx - 26) / T); i <= Math.floor((sx + 26) / T); i++)
      for (let j = Math.floor((sy - 24) / T); j <= Math.floor((sy + 24) / T); j++) {
        const p = byKey.get(`${i},${j}`);
        if (p) { p.need[0] = Math.min(p.need[0], b); p.need[1] = Math.max(p.need[1], b); }
      }
  }
}
function residency(beat, budget) {
  for (const p of plateMeshes) {
    const want = beat >= p.need[0] - 7 && beat <= p.need[1] + 4;
    if (want && !p.tex && budget > 0) {
      budget--;
      const tex = {};
      if (p.imgs.A) tex.A = makeTex(p.imgs.A, true);
      if (p.imgs.B) tex.B = makeTex(p.imgs.B, true);
      if (p.imgs.H) { tex.H = makeTex(p.imgs.H, false); tex.H.format = THREE.RedFormat; tex.H.internalFormat = 'R8'; }
      for (const k in tex) renderer.initTexture(tex[k]);
      const u = p.m.uniforms;
      u.tA.value = tex.A || blankTex; u.uHasA.value = tex.A ? 1 : 0;
      u.tB.value = tex.B || blankTex; u.uHasB.value = tex.B ? 1 : 0;
      u.tH.value = tex.H || blankTex; u.uHasH.value = tex.H ? 1 : 0;
      p.tex = tex; p.mesh.visible = true;
    } else if (!want && p.tex) {
      for (const k in p.tex) p.tex[k].dispose();
      p.tex = null; p.mesh.visible = false;
    }
  }
  return budget;
}

// ---------------------------------------------------------------- floating motes (soft sparkles)
let motes;
function buildMotes() {
  const n = 170, pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
  let r = 12345; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const u = -25 + rnd() * 210, w = -55 + rnd() * 75;
    pos[i * 3] = H * (u - w); pos[i * 3 + 1] = -8 + rnd() * 30; pos[i * 3 + 2] = H * (u + w);
    seed[i * 2] = rnd(); seed[i * 2 + 1] = 0.06 + rnd() * 0.12;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPxPerM: { value: 40 }, uGlow: { value: 1 } },
    vertexShader: `attribute vec2 seed; uniform float uTime, uPxPerM; varying float vA;
      void main(){ vec3 p = position; float t = uTime * 0.25 + seed.x * 40.0;
        p += vec3(sin(t) * 1.2, sin(t * 0.7 + 1.3) * 0.8 + uTime * 0.15 * (0.5 + seed.x), cos(t * 0.8) * 1.2);
        p.y = mod(p.y + 8.0, 30.0) - 8.0;
        vA = 0.55 + 0.45 * sin(uTime * 1.3 + seed.x * 30.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(2.0, seed.y * uPxPerM * 3.2); }`,
    fragmentShader: `uniform float uGlow; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 5.0) * vA * uGlow;
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.92) * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  motes = new THREE.Points(g, m);
  motes.frustumCulled = false; motes.renderOrder = 10;
  scene.add(motes);
}

// ---------------------------------------------------------------- post: bloom + the preview grade
let rtScene, rtB2, rtB2b, rtB4, rtB8, rtB8b, rtB16, rtB16b;
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FS_VS = `varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
function pass(fs, uniforms) {
  const m = new THREE.ShaderMaterial({ vertexShader: FS_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const s = new THREE.Scene(); const mesh = new THREE.Mesh(fsGeo, m); mesh.frustumCulled = false; s.add(mesh);
  return { s, m, u: uniforms };
}
const brightPass = pass(`uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
  void main(){ vec3 c = 0.25 * (texture2D(t, vUv + px * vec2(-0.5,-0.5)).rgb + texture2D(t, vUv + px * vec2(0.5,-0.5)).rgb
    + texture2D(t, vUv + px * vec2(-0.5,0.5)).rgb + texture2D(t, vUv + px * vec2(0.5,0.5)).rgb);
    gl_FragColor = vec4(max(c - thr, 0.0) * 1.8, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0.8 } });
const downPass = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
  void main(){ gl_FragColor = 0.25 * (texture2D(t, vUv + px * vec2(-1.0,-1.0)) + texture2D(t, vUv + px * vec2(1.0,-1.0))
    + texture2D(t, vUv + px * vec2(-1.0,1.0)) + texture2D(t, vUv + px * vec2(1.0,1.0))); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const blurPass = pass(`uniform sampler2D t; uniform vec2 dir; uniform float sigma; varying vec2 vUv;
  void main(){ vec3 acc = vec3(0.0); float wsum = 0.0; float r = ceil(sigma * 2.5);
    for (int i = -16; i <= 16; i++) { float x = float(i); if (abs(x) > r) continue;
      float w = exp(-0.5 * x * x / (sigma * sigma)); acc += texture2D(t, vUv + dir * x).rgb * w; wsum += w; }
    gl_FragColor = vec4(acc / wsum, 1.0); }`, { t: { value: null }, dir: { value: new THREE.Vector2() }, sigma: { value: 2 } });
const gradePass = pass(`uniform sampler2D tScene, tB1, tB2, tB3;
  uniform float bloom, contrast, pivot, sat, gain, vig, split, splitHi, fail, fade;
  uniform vec3 tint, shadowCol, highCol, fadeCol; uniform vec2 aspect; varying vec2 vUv;
  void main(){
    vec3 px = texture2D(tScene, vUv).rgb;
    vec3 b = texture2D(tB1, vUv).rgb * 0.5 + texture2D(tB2, vUv).rgb * 0.35 + texture2D(tB3, vUv).rgb * 0.3;
    px += b * tint * bloom;
    float lum = (px.r + px.g + px.b) / 3.0;
    float sh = clamp(1.0 - lum / 0.6, 0.0, 1.0);
    px = px * (1.0 - 0.35 * sh) + px * vec3(0.86, 0.9, 1.0) * 0.35 * sh;
    px *= gain;
    px = max((px - pivot) * contrast + pivot, 0.0);
    lum = dot(px, vec3(0.2126, 0.7152, 0.0722));
    float k = clamp(1.0 - lum / 0.45, 0.0, 1.0) * split;
    px = px * (1.0 - k) + shadowCol * lum / max((shadowCol.r + shadowCol.g + shadowCol.b) / 3.0, 1e-3) * k;
    k = clamp((lum - 0.55) / 0.45, 0.0, 1.0) * splitHi;
    px = px * (1.0 - k) + highCol * k;
    lum = dot(px, vec3(0.2126, 0.7152, 0.0722));
    px = lum + (px - lum) * sat * (1.0 - 0.6 * fail);
    float r = length((vUv - 0.5) * 2.0) / 1.41421;
    px *= 1.0 - (vig + 0.25 * fail) * pow(clamp(r - 0.3, 0.0, 1.0), 1.5);
    px = mix(px, fadeCol, fade);
    gl_FragColor = vec4(clamp(px, 0.0, 1.0), 1.0);
  }`, {
  tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
  bloom: { value: 0.5 }, contrast: { value: 1 }, pivot: { value: 0.5 }, sat: { value: 1 }, gain: { value: 1 }, vig: { value: 0.1 },
  split: { value: 0 }, splitHi: { value: 0 }, fail: { value: 0 }, fade: { value: 0 },
  tint: { value: new THREE.Vector3(1, 1, 1) }, shadowCol: { value: new THREE.Vector3() }, highCol: { value: new THREE.Vector3() },
  fadeCol: { value: new THREE.Vector3(1, 1, 1) }, aspect: { value: new THREE.Vector2(1, 1) },
});
let W = 1, Hh = 1, viewDim = 1;
function makeRT(w, h, opts = {}) {
  return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.UnsignedByteType, depthBuffer: false, ...opts });
}
function resize() {
  const dpr = renderer.getPixelRatio();
  renderer.setSize(innerWidth, innerHeight, false);
  W = Math.round(innerWidth * dpr); Hh = Math.round(innerHeight * dpr);
  viewDim = Math.max(W, Hh);
  for (const r of [rtScene, rtB2, rtB2b, rtB4, rtB8, rtB8b, rtB16, rtB16b]) if (r) r.dispose();
  rtScene = makeRT(W, Hh, { depthBuffer: true, samples: 4 });
  rtB2 = makeRT(W >> 1, Hh >> 1); rtB2b = makeRT(W >> 1, Hh >> 1);
  rtB4 = makeRT(W >> 2, Hh >> 2);
  rtB8 = makeRT(W >> 3, Hh >> 3); rtB8b = makeRT(W >> 3, Hh >> 3);
  rtB16 = makeRT(W >> 4, Hh >> 4); rtB16b = makeRT(W >> 4, Hh >> 4);
}
addEventListener('resize', resize);
function run(p, target) { renderer.setRenderTarget(target); renderer.render(p.s, fsCam); }
function blur(src, tmp, sigma) {
  blurPass.u.sigma.value = Math.max(0.6, Math.min(sigma, 6));
  blurPass.u.t.value = src.texture; blurPass.u.dir.value.set(1 / src.width, 0); run(blurPass, tmp);
  blurPass.u.t.value = tmp.texture; blurPass.u.dir.value.set(0, 1 / src.height); run(blurPass, src);
}
function post(look) {
  const s = viewDim / 1920;
  brightPass.u.t.value = rtScene.texture; brightPass.u.px.value.set(1 / W, 1 / Hh); brightPass.u.thr.value = look.thr;
  run(brightPass, rtB2);
  downPass.u.t.value = rtB2.texture; downPass.u.px.value.set(1 / rtB2.width, 1 / rtB2.height); run(downPass, rtB4);
  downPass.u.t.value = rtB4.texture; downPass.u.px.value.set(1 / rtB4.width, 1 / rtB4.height); run(downPass, rtB8);
  downPass.u.t.value = rtB8.texture; downPass.u.px.value.set(1 / rtB8.width, 1 / rtB8.height); run(downPass, rtB16);
  blur(rtB2, rtB2b, 6.5 * s / 2); blur(rtB8, rtB8b, 22.5 * s / 8); blur(rtB16, rtB16b, 60.5 * s / 16);
  const u = gradePass.u;
  u.tScene.value = rtScene.texture; u.tB1.value = rtB2.texture; u.tB2.value = rtB8.texture; u.tB3.value = rtB16.texture;
  for (const k of ['bloom', 'contrast', 'pivot', 'sat', 'gain', 'vig', 'split', 'splitHi']) u[k].value = look[k];
  u.tint.value.set(...look.tint); u.shadowCol.value.set(...look.shadowColV); u.highCol.value.set(...look.highColV);
  run(gradePass, null);
}
function mixLook(a, b, t) {
  const o = {};
  for (const k of ['bloom', 'thr', 'contrast', 'pivot', 'sat', 'gain', 'vig', 'split', 'splitHi']) o[k] = lerp(a[k], b[k], t);
  o.tint = a.tint.map((v, i) => lerp(v, b.tint[i], t));
  const sa = hexDisplay(a.shadowCol), sb = hexDisplay(b.shadowCol), ha = hexDisplay(a.highCol), hb = hexDisplay(b.highCol);
  o.shadowColV = sa.map((v, i) => lerp(v, sb[i], t)); o.highColV = ha.map((v, i) => lerp(v, hb[i], t));
  return o;
}

// ---------------------------------------------------------------- camera
const camState = { sx: 0, sy: 0, zoom: 1, shake: 0 };
let titleView, endView;
function viewSize(zoom) {
  const asp = W / Hh;
  if (asp >= 1) { const w = VIEW_LAND * zoom; return [w, Math.max(w / asp, 0)]; }
  const h = VIEW_PORT * zoom; return [h * asp, h];
}
function placeCamera(sx, sy, zoom) {
  const [gx, gz] = groundOf(sx, sy);
  const target = new THREE.Vector3(gx, 0, gz);
  cam.position.copy(target).addScaledVector(FWD, -CAM_BACK);
  cam.up.set(0, 1, 0); cam.lookAt(target);
  const [vw, vh] = viewSize(zoom);
  cam.left = -vw / 2; cam.right = vw / 2; cam.top = vh / 2; cam.bottom = -vh / 2;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (motes) motes.material.uniforms.uPxPerM.value = W / vw;
}
// Gentle pull-backs during play (never so far that the line gets hard to read).
function playZoom(beat) {
  let z = 1;
  z += 0.16 * smooth((beat - 13) / 3) * (1 - smooth((beat - 19) / 2.5));   // the dawn
  z += 0.18 * smooth((beat - 22) / 4);                                       // out of the dome, over the clouds
  return z;
}
function followHead(hx, hz, dt, zoom) {
  const [hsx, hsy] = screenOf(hx, 0.5, hz);
  const kx = 1 - Math.exp(-dt / 0.45), ky = 1 - Math.exp(-dt / 0.12);
  camState.sx += (hsx - camState.sx) * kx; camState.sy += (hsy - camState.sy) * ky;
  const [vw, vh] = viewSize(zoom);
  camState.sx = clamp(camState.sx, hsx - BOX * vw, hsx + BOX * vw);
  camState.sy = clamp(camState.sy, hsy - BOX * vh, hsy + BOX * vh);
}

// ---------------------------------------------------------------- game flow
function dawnAt(beat) { return smooth((beat - plates.dawn[0]) / (plates.dawn[1] - plates.dawn[0])); }
async function startRun() {
  ensureCtx();
  const resumed = actx.resume().catch(() => {});
  await Promise.race([resumed, new Promise(r => setTimeout(r, 250))]);
  const lead = 0.15;
  if (actx.state === 'running') { clock.mode = 'ctx'; clock.t0 = actx.currentTime + lead + (actx.outputLatency || actx.baseLatency || 0); }
  else { clock.mode = 'perf'; }
  clock.p0 = performance.now() + lead * 1000;
  line = new Line(road, chart.line.start_dir);
  failAt = null; endAt = null; autoIdx = 0;
  fallCube.visible = false;
  state = 'play'; stateSince = performance.now(); runStartPerf = performance.now();
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  startMusic();
}
function onTap(perf) {
  if (state === 'title') { if (ready) startRun(); return; }
  if (state === 'play') { if (!AUTO) line.tap(beatAt(perf) - latency / spb); return; }
  if ((state === 'fail' || state === 'end') && performance.now() - stateSince > 700) startRun();
}
function fail(b) {
  state = 'fail'; failAt = b; stateSince = performance.now();
  stopMusic(0.5);
  const pct = clamp(Math.floor((b - 0) / END_BAR_BEAT * 100), 0, 99);
  $('cardBig').textContent = pct + '%';
  $('cardSub').textContent = `第 ${Math.max(1, Math.floor(b / 4) + 1)} 小节掉下去了`;
  setTimeout(() => { if (state === 'fail') $('card').classList.remove('hidden'); }, 650);
  const [x, z] = line.posAt(b);
  fallCube.position.set(x, 0.5, z); fallCube.visible = true;
  fallCube.userData = { vx: line.dir === 'A' ? 12 : 0, vz: line.dir === 'A' ? 0 : 12, vy: 0 };
  camState.shake = 1;
}
function finish(b) {
  state = 'end'; endAt = b; stateSince = performance.now();
  stopMusic(2.6);
  $('cardBig').textContent = '100%';
  $('cardSub').textContent = '前奏 · 完成';
  setTimeout(() => { if (state === 'end') $('card').classList.remove('hidden'); }, 2400);
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); onTap(e.timeStamp); });
for (const id of ['title', 'card']) $(id).addEventListener('pointerdown', e => { if (e.target.closest('label,button')) return; e.preventDefault(); onTap(e.timeStamp); });
addEventListener('keydown', e => {
  if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && !e.repeat) { e.preventDefault(); onTap(e.timeStamp); }
});

// ---------------------------------------------------------------- frame
let lastDark = null, lastPerf = performance.now(), fpsAcc = 0, fpsN = 0, fpsShown = 0;
const fpsHist = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastPerf) / 1000); lastPerf = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { fpsShown = fpsN / fpsAcc; fpsHist.push(fpsShown); if (fpsHist.length > 240) fpsHist.shift(); fpsAcc = 0; fpsN = 0; if (SHOW_FPS) $('fps').textContent = fpsShown.toFixed(0) + ' fps'; }
  if (state === 'loading') return;

  let beat = road.startBeat, hx, hz;
  if (state === 'title') {
    beat = road.startBeat;
  } else {
    beat = AT !== null ? Math.min(AT, (now - runStartPerf) / 1000 / spb + road.startBeat) : beatAt(now);
    if (state === 'play') {
      if (AUTO) while (autoIdx < road.taps.length && road.taps[autoIdx] <= beat) line.tap(road.taps[autoIdx++]);
      const f = line.judge(Math.min(beat, END_BAR_BEAT));
      if (f !== null) fail(f);
      else if (beat >= END_BAR_BEAT) finish(beat);
    }
  }
  const shown = state === 'fail' ? failAt : state === 'end' ? Math.min(beat, road.endBeat) : Math.max(beat, road.startBeat);
  if (line) [hx, hz] = drawLine(shown); else { [hx, hz] = at(road.pts, road.startBeat); lineMesh.count = 0; }
  if (state === 'fail' && fallCube.visible) {
    const d = fallCube.userData; d.vy -= 30 * dt;
    fallCube.position.x += d.vx * dt * 0.5; fallCube.position.z += d.vz * dt * 0.5; fallCube.position.y += d.vy * dt;
    fallCube.rotation.x += dt * 2; fallCube.rotation.z += dt * 1.4;
    if (fallCube.position.y < -40) fallCube.visible = false;
  }

  // Camera: title = night panorama; start = swoop in; play = follow; end = pull back to the panorama.
  const tState = (now - stateSince) / 1000;
  let zoom = 1;
  if (state === 'title') {
    const drift = Math.sin(now / 9000) * 3;
    camState.sx = titleView.sx + drift; camState.sy = titleView.sy; zoom = titleView.zoom;
  } else if (state === 'play' || state === 'fail') {
    const zp = playZoom(shown);
    followHead(hx, hz, dt, zp);
    const tIn = easeIO((now - runStartPerf) / 1000 / 1.15);
    if (tIn < 1) {
      const [hsx, hsy] = screenOf(hx, 0.5, hz);
      camState.sx = lerp(titleView.sx, hsx, tIn); camState.sy = lerp(titleView.sy, hsy, tIn);
      zoom = Math.exp(lerp(Math.log(titleView.zoom), Math.log(zp), tIn));
    } else zoom = zp;
  } else if (state === 'end') {
    const [hsx, hsy] = screenOf(hx, 0.5, hz);
    const t = easeIO((tState - 0.3) / 4.2);
    if (t <= 0) followHead(hx, hz, dt, playZoom(shown));
    const base = t <= 0 ? [camState.sx, camState.sy] : [lerp(hsx, endView.sx, t), lerp(hsy, endView.sy, t)];
    camState.sx = base[0]; camState.sy = base[1];
    zoom = Math.exp(lerp(Math.log(playZoom(shown)), Math.log(endView.zoom), Math.max(0, t)));
  }
  camState.shake = Math.max(0, camState.shake - dt * 3);
  const sh = camState.shake * camState.shake * 0.35;
  placeCamera(camState.sx + (Math.random() - 0.5) * sh, camState.sy + (Math.random() - 0.5) * sh, zoom);

  // Night -> morning.
  const dawn = state === 'title' ? 0 : dawnAt(shown);
  for (const p of plateMeshes) p.m.uniforms.uMix.value = dawn;
  widePlates.material.uniforms.uMix.value = dawn;
  const sunCol = new THREE.Color().lerpColors(new THREE.Color(0xb4c8ff), new THREE.Color(0xfff0e2), dawn);
  sun.color.copy(sunCol); sun.intensity = lerp(0.9, 3.8, dawn);
  sky.color.lerpColors(new THREE.Color(0x2a2450), new THREE.Color(0xd9f0fa), dawn);
  sky.groundColor.lerpColors(new THREE.Color(0x1a1630), new THREE.Color(0xc8d4dc), dawn);
  sky.intensity = lerp(1.6, 3.6, dawn);
  clearColor.set(...CLEAR_NIGHT.map((v, i) => lerp(v, CLEAR_DAY[i], dawn)));
  const shadowTint = [lerp(0.82, 0.74, dawn), lerp(0.84, 0.79, dawn), lerp(0.92, 0.9, dawn)];
  for (const p of plateMeshes) p.m.uniforms.uShadowTint.value.set(...shadowTint);

  // Sun and its shadows follow the head.
  const head = new THREE.Vector3(hx, 0.5, hz);
  sun.target.position.copy(head); sun.position.copy(head).addScaledVector(SUN_DIR, -120);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  shadowCam.position.copy(head).addScaledVector(SUN_DIR, -150); shadowCam.up.set(0, 1, 0); shadowCam.lookAt(head);
  shadowCam.updateMatrixWorld(); shadowMat.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse);

  residency(shown, state === 'play' ? 1 : 3);
  if (motes) { motes.material.uniforms.uTime.value = now / 1000; motes.material.uniforms.uGlow.value = lerp(0.7, 1.0, dawn); }

  // Line shadow depth for the plates: only the line and the falling cube.
  const vis = scene.children.map(o => o.visible);
  scene.children.forEach(o => { o.visible = o === lineMesh || (o === fallCube && fallCube.visible); });
  renderer.setRenderTarget(shadowRT); renderer.setClearColor(0xffffff, 1); renderer.clear();
  renderer.render(scene, shadowCam);
  scene.children.forEach((o, i) => { o.visible = vis[i]; });

  renderer.setRenderTarget(rtScene);
  renderer.setClearColor(new THREE.Color().setRGB(clearColor.x, clearColor.y, clearColor.z, THREE.LinearSRGBColorSpace), 1);
  renderer.clear();
  renderer.render(scene, cam);
  const look = mixLook(LOOK_NIGHT, LOOK_DAY, dawn);
  gradePass.u.fail.value = state === 'fail' ? smooth(tState / 0.6) * 0.8 : 0;
  gradePass.u.fade.value = state === 'end' ? smooth((tState - 3.2) / 2.5) * 0.25 : 0;
  post(look);

  const dark = dawn > 0.5;
  if (dark !== lastDark) { lastDark = dark; document.body.classList.toggle('day', dark); }
  $('bar').style.width = (state === 'play' ? clamp(beat / END_BAR_BEAT, 0, 1) * 100 : state === 'end' ? 100 : 0) + '%';
  $('bar').style.opacity = state === 'title' ? 0 : 1;
  window.__dbg = { camState, hx, hz, head: screenOf(hx, 0.5, hz), zoom };
  window.__slice = { state, beat: +beat.toFixed(3), failBeat: failAt, fps: +fpsShown.toFixed(1), clock: clock.mode,
    fpsMin: fpsHist.length ? Math.min(...fpsHist.slice(-40)) : 0, resident: plateMeshes.filter(p => p.tex).length };
}

// ---------------------------------------------------------------- boot
(async function boot() {
  try {
    chart = await (await fetch(CHART_URL, { cache: 'no-cache' })).json();
    spb = 60 / chart.audio.bpm; beat0File = chart.audio.offset_s; clipStart = chart.audio.clip_start_s ?? beat0File - 0.24;
    await loadPlates(p => setStatus(`正在载入画面 ${Math.round(p * 100)}%`));
    road = makeRoad(chart, plates.start_beat, plates.end_beat);
    mpb = road.mpb;
    const baked = plates.baked_taps || [];
    if (baked.length !== road.taps.length || baked.some((b, i) => Math.abs(b - road.taps[i]) > 1e-6))
      console.warn('谱面第 1–8 小节和烘焙画面时的不一样了：路照新谱面画，但布景可能对不上，需要重新烘焙。');
    buildRoad(); buildMotes(); tileNeeds(); resize();
    const [dsx, dsy] = screenOf(plates.dome.c[0], plates.floor_y, plates.dome.c[1]);
    const asp = innerWidth / innerHeight;
    titleView = { sx: dsx, sy: dsy + 6, zoom: asp >= 1 ? 190 / VIEW_LAND : 175 / VIEW_PORT };
    const e = at(road.pts, road.endBeat), [esx, esy] = screenOf(e[0], 0, e[1]);
    endView = { sx: lerp(dsx, esx, 0.3), sy: lerp(dsy, esy, 0.3) + 8, zoom: asp >= 1 ? 200 / VIEW_LAND : 200 / VIEW_PORT };
    const [hx, hz] = at(road.pts, road.startBeat); [camState.sx, camState.sy] = screenOf(hx, 0.5, hz);
    while (residency(road.startBeat, 4) === 0) { /* upload the first tiles */ }
    state = 'title';
    requestAnimationFrame(frame);
    if (AUTO) { ready = true; setStatus('自动演示'); startRun(); }
    findAudio();
  } catch (err) {
    console.error(err);
    setStatus('载入失败：' + err.message);
  }
})();
