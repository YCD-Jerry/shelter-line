// Minimal stand-in engine for the Drop 2 section until game/engine/ exists.
// It implements the engine side of docs/handoff.md "引擎接口": clock, path, judging (game/slice/core.js, read only),
// the line, the camera hint -> camera (head kept in the centre box), lights/fog from the palette, and a small post pass
// that honours the section's look() hint. Starts at the checkpoint respawn (beat 124, bar 32) and ends at beat 192.
// URL: ?mute (no audio at all)  ?auto (taps itself from the chart)  ?fps  ?at=BEAT (run to BEAT and hold)  ?from=BEAT
//      ?road (draw the plain judging rectangles)  ?low (phone quality)
import * as THREE from 'three';
import { walk, at as atPts, onRoad, Line, ROAD_HALF } from '../../slice/core.js';
const section = (await import('./section.js?v=' + (window.__v || 0))).default;

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), SHOW_FPS = Q.has('fps'), DEV_ROAD = Q.has('road');
const AT = Q.has('at') ? Number(Q.get('at')) : null;
const AUTO = Q.has('auto') || AT !== null;
const START = Q.has('from') ? Number(Q.get('from')) : 124, END = 192;
const ROOT = '../../../';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const H = Math.SQRT1_2, DEG = Math.PI / 180;
window.__errors = [];
addEventListener('error', e => window.__errors.push(String(e.message)));
addEventListener('unhandledrejection', e => window.__errors.push(String(e.reason)));

// ---------------------------------------------------------------- tiny GLB loader (meshes + node transforms + base colours)
async function loadGLB(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf);
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
    else if (type === 0x004E4942) bin = buf.slice(off + 8, off + 8 + len);
    off += 8 + len;
  }
  const CT = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = CT[a.componentType];
    return new THREE.BufferAttribute(new T(bin, (bv.byteOffset || 0) + (a.byteOffset || 0), a.count * NC[a.type]), NC[a.type]); };
  const mats = (json.materials || []).map(m => { const c = (m.pbrMetallicRoughness || {}).baseColorFactor || [1, 1, 1, 1];
    const mm = new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace) }); mm.name = m.name; return mm; });
  const node = i => {
    const n = json.nodes[i], o = new THREE.Group(); o.name = n.name || '';
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    if (n.mesh != null) for (const p of json.meshes[n.mesh].primitives) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', acc(p.attributes.POSITION));
      if (p.attributes.NORMAL != null) g.setAttribute('normal', acc(p.attributes.NORMAL));
      if (p.indices != null) g.setIndex(acc(p.indices));
      o.add(new THREE.Mesh(g, mats[p.material] || new THREE.MeshLambertMaterial()));
    }
    for (const c of n.children || []) o.add(node(c));
    return o;
  };
  const scene = new THREE.Group();
  for (const i of json.scenes[json.scene || 0].nodes) scene.add(node(i));
  return { scene, bytes: buf.byteLength };
}

// ---------------------------------------------------------------- renderer, post
const canvas = $('cv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const LOW = Q.has('low') || /Android|iPhone|iPad/i.test(navigator.userAgent);
let scale = Math.min(devicePixelRatio || 1, LOW ? 1.25 : 1.5);
renderer.setPixelRatio(scale);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); window.__scene = scene;
const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 12000);
let rt = null;
const post = new THREE.ShaderMaterial({
  uniforms: { tS: { value: null }, exposure: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, tear: { value: 0 }, seed: { value: 0 },
    split: { value: 0 }, desat: { value: 0 }, vig: { value: 0.22 }, fail: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tS; uniform float exposure, sat, con, tear, seed, split, desat, vig, fail; varying vec2 vUv;
    float h1(float n){ return fract(sin(n * 127.1 + seed * 13.7) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec2 uv = vUv;
      if (tear > 0.001) {
        float band = floor(uv.y * mix(9.0, 26.0, h1(1.0)) + h1(2.0) * 3.0);
        float r = h1(band);
        if (r < tear * 0.75) uv.x += (h1(band + 7.0) - 0.5) * 0.22 * tear;
        float fine = floor(uv.y * 120.0);
        if (h1(fine + 3.0) < tear * 0.12) uv.x += (h1(fine) - 0.5) * 0.05;
      }
      vec3 c = vec3(texture2D(tS, uv + vec2(split, 0.0)).r, texture2D(tS, uv).g, texture2D(tS, uv - vec2(split, 0.0)).b);
      c = aces(c * exposure * 0.92);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = l + (c - l) * sat * (1.0 - 0.7 * fail);
      c = (c - 0.45) * con + 0.45;
      if (desat > 0.001) { float bw = smoothstep(0.38, 0.52, l); c = mix(c, vec3(bw), desat); }
      float rr = length((vUv - 0.5) * vec2(1.0, 0.85)) * 1.3;
      c *= 1.0 - (vig + 0.3 * fail) * smoothstep(0.35, 1.05, rr);
      gl_FragColor = vec4(toSRGB(clamp(c, 0.0, 1.0)), 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.Mesh(g, post); m.frustumCulled = false; postScene.add(m); }
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  const w = Math.round(innerWidth * renderer.getPixelRatio()), h = Math.round(innerHeight * renderer.getPixelRatio());
  if (rt) rt.dispose();
  rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: LOW ? 0 : 4 });
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- lights (engine side: one key light + hemisphere + fog)
const P = section.palette;
scene.fog = new THREE.Fog(new THREE.Color(P.fog), 90, 260);   // style bible: ~60 m to ~220 m ahead of the head; set per frame
const hemi = new THREE.HemisphereLight(new THREE.Color(P.hemiSky || P.sky), new THREE.Color(P.hemiGround || '#6b8a3a'), 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(new THREE.Color(P.key), 2.8);
sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 400 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.15, 0.78, 0.6).normalize();   // from the B side, high, a little from behind

// ---------------------------------------------------------------- line, placeholders
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff86b0, roughness: 0.4, emissive: 0xff5c99, emissiveIntensity: 0.35 });
const unit = new THREE.BoxGeometry(1, 1, 1);
const lineMesh = new THREE.InstancedMesh(unit, lineMat, 300);
lineMesh.castShadow = true; lineMesh.frustumCulled = false; lineMesh.count = 0; scene.add(lineMesh);
const crown = new THREE.Group(), gem = new THREE.Group();   // filled with common_crown / common_shard in boot()
scene.add(crown, gem);

// ---------------------------------------------------------------- state
let chart, pts, road, line, ctx, state = 'loading', t0 = 0, failBeat = null, autoIdx = 0, tapList = [], audio = null;
let beatNow = START, frozenB = null, frozenLook = null;
function setStatus(t) { $('status').textContent = t; }

async function boot() {
  chart = await (await fetch(ROOT + 'chart/shelter.chart.json')).json();
  const mpb = chart.line.speed * 60 / chart.audio.bpm;
  tapList = chart.taps.map(t => +t.beat);
  const w = walk(tapList, -1e-4, 0, 0, chart.line.start_dir, 420, mpb);
  pts = w.pts;
  const dirAt = b => walk(tapList.filter(x => x < b), -1e-4, 0, 0, chart.line.start_dir, b, mpb).dir;
  // judging road for this run: from START to END + 4
  const rp = [{ beat: START, x: atPts(pts, START)[0], z: atPts(pts, START)[1] }, ...pts.filter(p => p.beat > START && p.beat < END + 4)];
  const e = atPts(pts, END + 4); rp.push({ beat: END + 4, x: e[0], z: e[1] });
  const rects = [];
  for (let i = 1; i < rp.length; i++) { const a = rp[i - 1], b = rp[i];
    rects.push({ x0: Math.min(a.x, b.x) - ROAD_HALF, x1: Math.max(a.x, b.x) + ROAD_HALF, z0: Math.min(a.z, b.z) - ROAD_HALF, z1: Math.max(a.z, b.z) + ROAD_HALF }); }
  road = { taps: tapList.filter(b => b > START && b <= END + 4), pts: rp, rects, mpb, startBeat: START, endBeat: END + 4 };
  if (DEV_ROAD) for (const r of rects) { const m = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true }));
    m.position.set((r.x0 + r.x1) / 2, 0.05, (r.z0 + r.z1) / 2); m.scale.set(r.x1 - r.x0, 0.1, r.z1 - r.z0); scene.add(m); }

  setStatus('正在加载模型……');
  const assets = {}; let bytes = 0;
  await Promise.all(Object.entries(section.assets).map(async ([k, u]) => { const g = await loadGLB(ROOT + u); assets[k] = g; bytes += g.bytes; }));
  window.__assetBytes = bytes;
  const cc = await loadGLB(ROOT + 'art/models/common_crown.glb'), cs = await loadGLB(ROOT + 'art/models/common_shard.glb');
  for (const [holder, g] of [[crown, cc], [gem, cs]]) g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true;
    if (/gem|core|shard_core/.test(o.material.name)) { o.material.emissive = o.material.color.clone(); o.material.emissiveIntensity = 0.6; } } });
  crown.add(cc.scene); gem.add(cs.scene); crown.scale.setScalar(1.1);
  ctx = { THREE, scene, camera: cam, renderer, assets, palette: section.palette, quality: LOW ? 'low' : 'high', fx: {},
    path: { pointAt: b => { const p = atPts(pts, b); return { x: p[0], z: p[1] }; }, corners: pts.slice(1), dirAt } };
  const tb = performance.now();
  section.build(ctx);
  window.__buildMs = Math.round(performance.now() - tb);
  const c = atPts(pts, 128); crown.position.set(c[0], 1.0, c[1]);
  const gm = chart.gems.find(g => g.section === 'meadow'); const gp = atPts(pts, gm.beat); gem.position.set(gp[0], 1.0, gp[1]); gem.userData.beat = gm.beat;
  reset();
  renderer.compile(scene, cam);
  if (AT !== null) { holdAt(AT); return; }
  if (AUTO) start(); else { setStatus('点一下屏幕，或按 F / 空格开始'); state = 'title'; }
}

function reset() {
  line = new Line(road, walk(tapList.filter(x => x < START), -1e-4, 0, 0, chart.line.start_dir, START, road.mpb).dir);
  failBeat = null; autoIdx = tapList.findIndex(b => b > START);
  section.update(ctx, START, 0);
}

async function start() {
  reset();
  $('title').classList.add('hidden'); $('card').classList.add('hidden');
  state = 'run';
  if (!MUTE && !audio) {
    try {
      const ac = new AudioContext(), data = await (await fetch(ROOT + chart.audio.file)).arrayBuffer();
      audio = { ac, buf: await ac.decodeAudioData(data) };
    } catch (e) { audio = null; }
  }
  if (audio) {
    const src = audio.ac.createBufferSource(); src.buffer = audio.buf; src.connect(audio.ac.destination);
    const off = chart.audio.offset_s + START * 0.6; src.start(audio.ac.currentTime + 0.1, off);
    audio.src = src; audio.t0 = audio.ac.currentTime + 0.1;
  } else t0 = performance.now();
}
function clockBeat() {
  if (audio && audio.t0) return START + (audio.ac.currentTime - audio.t0) / 0.6;
  return START + (performance.now() - t0) / 600;
}

function tap(b) {
  if (state !== 'run' || b < START) return;
  if (!line.tap(b)) return;
  const [x, z] = line.posAt(b);
  const bar = Math.floor(b / 4) + 1;
  section.onTap(ctx, { index: tapList.findIndex(t => Math.abs(t - b) < 0.5), beat: b, sec: chart.audio.offset_s + b * 0.6, bar, beatInBar: b - (bar - 1) * 4 + 1, x, z, dir: line.dir });
}
function input(e) {
  if (e.type === 'keydown') { if (e.repeat || !(e.code === 'KeyF' || e.code === 'Space')) return; e.preventDefault(); }
  if (state === 'title' || state === 'done' || state === 'failed') { start(); return; }
  if (!AUTO) tap(clockBeat());
}
addEventListener('keydown', input); canvas.addEventListener('pointerdown', input);
$('title').addEventListener('pointerdown', input); $('card').addEventListener('pointerdown', input);

function holdAt(b) {                        // debug: fire the chart taps up to b and hold there
  state = 'run';
  for (const t of tapList) if (t > START && t <= b) tap(t);
  for (let x = START; x <= b; x += 0.25) section.update(ctx, Math.min(x, b), 0.15);
  section.update(ctx, b, 0.016);
  state = 'hold'; beatNow = b;
  $('title').style.display = 'none';
}

// ---------------------------------------------------------------- per frame
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
function drawLine(b) {
  const cs = line.corners; let n = 0;
  const box = (b0, b1) => { if (b1 - b0 < 1e-4) return; const [x0, z0] = line.posAt(b0), [x1, z1] = line.posAt(b1);
    _p.set((x0 + x1) / 2, 0.5, (z0 + z1) / 2); _s.set(Math.abs(x1 - x0) + 1, 1, Math.abs(z1 - z0) + 1);
    _m.compose(_p, _q, _s); lineMesh.setMatrixAt(n++, _m); };
  let first = 0; while (first < cs.length - 1 && cs[first + 1].beat < b - 30) first++;
  for (let i = first; i < cs.length; i++) { const e = i + 1 < cs.length ? Math.min(cs[i + 1].beat, b) : b; if (cs[i].beat >= b) break; box(Math.max(cs[i].beat, b - 30), e); }
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
}
const camState = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), init: false };
function placeCamera(b, dt) {
  const h = section.camera(ctx, b) || {};
  const [hx, hz] = line.posAt(b);
  const yaw = (h.yaw ?? 0) * DEG, pitch = (h.pitch ?? 40) * DEG, dist = h.distance ?? 40;
  const fwd = new THREE.Vector3(Math.cos(yaw) * H + Math.sin(yaw) * H, 0, Math.cos(yaw) * H - Math.sin(yaw) * H);
  const lead = (h.lead ?? 4) * Math.min(1, cam.aspect * 1.4);
  const aim = new THREE.Vector3(hx + H * lead, 0.5 + (h.height ?? 0), hz + H * lead);
  // portrait: pull back so the horizontal view is not narrower than ~60 % of the 16:9 one
  const fovV = h.fov ?? 46;
  let fov = fovV;
  if (cam.aspect < 16 / 9) { const hf = 2 * Math.atan(Math.tan(fovV * DEG / 2) * 16 / 9); const want = Math.max(hf * (cam.aspect < 1 ? 0.72 : 1), 2 * Math.atan(Math.tan(fovV * DEG / 2) * cam.aspect));
    fov = Math.min(80, 2 * Math.atan(Math.tan(want / 2) / cam.aspect) / DEG); }
  const pos = aim.clone().addScaledVector(fwd, -Math.cos(pitch) * dist); pos.y += Math.sin(pitch) * dist;
  const k = camState.init ? 1 - Math.exp(-dt * 10) : 1; camState.init = true;
  camState.pos.lerp(pos, k); camState.aim.lerp(aim, k);
  cam.position.copy(camState.pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(camState.aim);
  // key light from the camera's upper left-back, 45° up (style bible)
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  SUN_DIR.copy(fwd).multiplyScalar(-1).addScaledVector(right, -1).normalize().setY(1.0).normalize();
  sun.position.set(hx, 0, hz).addScaledVector(SUN_DIR, 200); sun.target.position.set(hx, 0, hz);
  scene.fog.near = 60; scene.fog.far = 210;   // corridor rule: past the corridor the fog takes over
}

let last = performance.now(), frames = 0, fpsT = last, fpsShown = 0, slow = 0;
window.__fps = [];
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!ctx || state === 'loading' || state === 'title') { if (ctx) { section.update(ctx, START, dt); placeCamera(START, dt); render(START); } return; }
  let b = state === 'run' ? clockBeat() : beatNow;
  if (state === 'run') {
    if (AUTO) while (autoIdx >= 0 && autoIdx < tapList.length && tapList[autoIdx] <= b) { tap(tapList[autoIdx]); autoIdx++; }
    const f = line.judge(Math.min(b, END + 1));
    if (f !== null && !AUTO) { failBeat = f; state = 'failed'; beatNow = f;
      $('cardBig').textContent = '掉下去了'; $('cardSub').textContent = '第 ' + (Math.floor(f / 4) + 1) + ' 小节 · 点一下从皇冠前重来'; $('card').classList.remove('hidden'); }
    if (b >= END && state === 'run') { state = 'done'; beatNow = END; b = END; window.__done = true;
      $('cardBig').textContent = '第 49 小节'; $('cardSub').textContent = '草原段走完了 · 点一下再来'; $('card').classList.remove('hidden');
      if (audio && audio.src) try { audio.src.stop(); } catch (e) {} }
    beatNow = b;
  }
  if (state === 'failed') b = failBeat;
  const look = section.look ? section.look(ctx, b) : {};
  if (look.freeze && state === 'run') { render(frozenB ?? b, frozenLook ?? look); return; }   // hold the picture for a couple of frames
  frozenB = b; frozenLook = look;
  section.update(ctx, b, dt);
  drawLine(b);
  crown.visible = b < 128.05; crown.rotation.y = b * 1.5; crown.position.y = 1.0 + Math.sin(b * 2) * 0.15;
  gem.visible = b < gem.userData.beat; gem.rotation.y = b * 2;
  placeCamera(b, dt);
  post.uniforms.fail.value = state === 'failed' ? 1 : 0;
  render(b, look);
  $('hud').textContent = `第 ${Math.floor(b / 4) + 1} 小节 · 拍 ${b.toFixed(2)}${AUTO ? ' · auto' : ''}${MUTE ? ' · 静音' : ''}`;
  frames++;
  if (now - fpsT > 1000) { fpsShown = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; window.__fps.push(Math.round(fpsShown));
    if (SHOW_FPS) $('fps').textContent = fpsShown.toFixed(0) + ' fps · ' + renderer.info.render.triangles + ' 三角面 · ' + renderer.info.render.calls + ' 次绘制 · x' + scale.toFixed(2);
    if (state === 'run' && fpsShown < 45 && scale > 0.75) { slow++; if (slow >= 2) { scale = Math.max(0.75, scale - 0.25); renderer.setPixelRatio(scale); resize(); slow = 0; } } else slow = 0; }
}
function render(b, look = {}) {
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
  window.__sceneTris = renderer.info.render.triangles; window.__sceneCalls = renderer.info.render.calls;
  post.uniforms.tS.value = rt.texture;
  post.uniforms.exposure.value = look.exposure ?? 1; post.uniforms.sat.value = look.saturation ?? 1; post.uniforms.con.value = look.contrast ?? 1;
  post.uniforms.tear.value = look.tear ?? 0; post.uniforms.seed.value = look.tearSeed ?? 0; post.uniforms.split.value = look.split ?? 0;
  post.uniforms.desat.value = look.desat ?? 0;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
requestAnimationFrame(frame);
boot().catch(e => { window.__errors.push(String(e && e.stack || e)); setStatus('出错了：' + e); console.error(e); });

// Frame cost bench (works in a hidden tab): update + render + GPU sync at a few beats, ms per frame.
window.__bench = (beats = [126, 131, 145, 154, 161, 170, 178, 186, 191]) => {
  const gl = renderer.getContext(), px = new Uint8Array(4), out = {}, st = state;
  for (const b of beats) {
    state = 'run';
    for (const t of tapList) if (t > START && t <= b && !line.corners.some(c => Math.abs(c.beat - t) < 1e-6)) tap(t);
    const t0 = performance.now(); let n = 0;
    for (; n < 15; n++) { section.update(ctx, b, 1 / 60); drawLine(b); placeCamera(b, 1 / 60); render(b, section.look(ctx, b)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    out[b] = [+((performance.now() - t0) / n).toFixed(1), window.__sceneTris]; state = st;
  }
  out.triangles = window.__sceneTris; out.calls = window.__sceneCalls; out.px = [rt.width, rt.height];
  return out;
};
