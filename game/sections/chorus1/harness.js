// Minimal stand-in for game/engine/ so the chorus-1 section runs on its own (test.html).
// It does what the engine interface promises: clock, chart path, judging (game/slice/core.js,
// read only), the line, a 'steps' road, the camera from section.camera() hints, bloom, loading.
// URL: ?mute (no audio at all, clock from performance.now)  ?auto (taps itself)  ?from=92  ?until=130
//      ?at=115 (fast-forward to beat 115 and freeze, for screenshots)  ?fps (show frame rate)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as core from '../../slice/core.js';
import section from './section.js';

const Q = new URLSearchParams(location.search);
const MUTE = Q.has('mute'), AUTO = Q.has('auto') || Q.has('at'), SHOW_FPS = Q.has('fps');
const FROM = +(Q.get('from') ?? 92), UNTIL = +(Q.get('until') ?? 130), AT = Q.has('at') ? +Q.get('at') : null;
const REPO = '../../../';
const LEAD = 2.0;        // steps rise this many beats ahead of the line
const stats = window.__c1 = { ready: false, beat: FROM, frames: 0, ms: 0, worst: 0, taps: 0, sectionTaps: 0, fail: null, errors: [], ndc: [9, -9, 9, -9], done: false };
addEventListener('error', e => stats.errors.push(String(e.message)));

const $ = id => document.getElementById(id);
const hud = $('hud'), cover = $('cover');

// ---------- chart & path ----------
const chart = await (await fetch(REPO + 'chart/shelter.chart.json')).json();
const mpb = core.metersPerBeat(chart), spb = 60 / chart.audio.bpm, OFF = chart.audio.offset_s;
const allTaps = chart.taps.map(t => +t.beat);
const G = core.walk(allTaps, -2, -2 * mpb, 0, chart.line.start_dir, 500, mpb).pts;
const dirAt = b => { for (let i = 1; i < G.length; i++) if (b < G[i].beat) return G[i].x !== G[i - 1].x ? 'A' : 'B'; return 'A'; };
const path = {
  pointAt: b => { const [x, z] = core.at(G, b); return { x, z }; },
  dirAt, corners: G.slice(1, -1).map(p => ({ beat: p.beat, x: p.x, z: p.z })),
};
const p0 = path.pointAt(FROM), d0 = dirAt(FROM + 1e-6);
const roadTaps = allTaps.filter(b => b > FROM && b <= UNTIL);
const rp = core.walk(roadTaps, FROM, p0.x, p0.z, d0, UNTIL, mpb).pts;
const road = { taps: roadTaps, pts: rp, mpb, startBeat: FROM, endBeat: UNTIL, rects: [] };
for (let i = 1; i < rp.length; i++) { const a = rp[i - 1], b = rp[i];
  road.rects.push({ x0: Math.min(a.x, b.x) - 1, x1: Math.max(a.x, b.x) + 1, z0: Math.min(a.z, b.z) - 1, z1: Math.max(a.z, b.z) + 1 }); }
const line = new core.Line(road, d0);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: false, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(DPR);
const scene = new THREE.Scene();
const pal = section.palette;
scene.background = new THREE.Color(pal.sky);
scene.fog = new THREE.Fog(new THREE.Color(pal.fog), 60, 220);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 4000);
const key = new THREE.DirectionalLight(pal.key, 0.4); key.position.set(-30, 60, -20);
const hemi = new THREE.HemisphereLight(0x223344, 0x05070c, 0.4);
scene.add(key, key.target, hemi);

// ---------- post: bloom + ACES + vignette ----------
const FSV = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const pscene = new THREE.Scene(); pscene.add(quad);
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const mBright = pass(`uniform sampler2D t; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb;
  float l = max(c.r, max(c.g, c.b)); float k = max(l - thr, 0.0); k = k * k / (k + 0.6); gl_FragColor = vec4(min(c * k / max(l, 1e-4), vec3(20.0)), 1.0); }`, { t: { value: null }, thr: { value: 0.85 } });
const mDown = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){
  vec3 c = texture2D(t, vUv).rgb * 4.0 + texture2D(t, vUv + px * vec2(-1,-1)).rgb + texture2D(t, vUv + px * vec2(1,-1)).rgb
    + texture2D(t, vUv + px * vec2(-1,1)).rgb + texture2D(t, vUv + px * vec2(1,1)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const mUp = pass(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px; varying vec2 vUv; void main(){
  vec3 c = texture2D(t, vUv + px * vec2(-1, 0)).rgb * 2.0 + texture2D(t, vUv + px * vec2(1, 0)).rgb * 2.0 + texture2D(t, vUv + px * vec2(0, -1)).rgb * 2.0
    + texture2D(t, vUv + px * vec2(0, 1)).rgb * 2.0 + texture2D(t, vUv + px * vec2(-1,-1)).rgb + texture2D(t, vUv + px * vec2(1,-1)).rgb
    + texture2D(t, vUv + px * vec2(-1, 1)).rgb + texture2D(t, vUv + px * vec2(1, 1)).rgb;
  gl_FragColor = vec4(c / 12.0 + texture2D(b, vUv).rgb, 1.0); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
const mOut = pass(`uniform sampler2D t; uniform sampler2D bl; uniform float k; uniform vec2 res; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(bl, vUv).rgb * k;
    c = aces(c * 1.05);
    vec2 q = vUv - 0.5; c *= 1.0 - 0.35 * dot(q, q) * 2.2;
    c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, bl: { value: null }, k: { value: 0.9 }, res: { value: new THREE.Vector2() } });
let rtMain, mips = [];
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const W = Math.floor(w * DPR), H = Math.floor(h * DPR);
  rtMain?.dispose(); mips.forEach(m => { m.d.dispose(); m.u.dispose(); });
  rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  mips = [];
  let mw = W >> 1, mh = H >> 1;
  for (let i = 0; i < 6 && mw > 4 && mh > 4; i++, mw >>= 1, mh >>= 1) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    mips.push({ d: new THREE.WebGLRenderTarget(mw, mh, o), u: new THREE.WebGLRenderTarget(mw, mh, o), w: mw, h: mh });
  }
}
function blit(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(pscene, oc); }
function render() {
  renderer.setRenderTarget(rtMain); renderer.render(scene, camera);
  mBright.uniforms.t.value = rtMain.texture; blit(mBright, mips[0].d);
  for (let i = 1; i < mips.length; i++) { mDown.uniforms.t.value = mips[i - 1].d.texture; mDown.uniforms.px.value.set(1 / mips[i - 1].w, 1 / mips[i - 1].h); blit(mDown, mips[i].d); }
  let src = mips[mips.length - 1].d;
  for (let i = mips.length - 2; i >= 0; i--) { mUp.uniforms.t.value = src.texture; mUp.uniforms.b.value = mips[i].d.texture; mUp.uniforms.px.value.set(1 / mips[i + 1].w, 1 / mips[i + 1].h); blit(mUp, mips[i].u); src = mips[i].u; }
  mOut.uniforms.t.value = rtMain.texture; mOut.uniforms.bl.value = src.texture; blit(mOut, null);
}
addEventListener('resize', resize); resize();
// GPU cost without the browser's frame pacing (a hidden tab is throttled): n synchronous renders.
window.__bench = (n = 60) => { const gl = renderer.getContext(), px = new Uint8Array(4);
  render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const t = performance.now(); for (let i = 0; i < n; i++) { render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const ms = (performance.now() - t) / n; const info = renderer.info.render;
  return { msPerFrame: +ms.toFixed(2), fps: +(1000 / ms).toFixed(0), size: [renderer.domElement.width, renderer.domElement.height], calls: info.calls, triangles: info.triangles }; };

// ---------- the line (pink boxes from corner to corner) ----------
const lineMat = new THREE.MeshStandardMaterial({ color: 0xff7aa8, emissive: 0xff4d8d, emissiveIntensity: 1.1, roughness: 0.5, flatShading: true });
const lineMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lineMat, 80); lineMesh.frustumCulled = false; scene.add(lineMesh);
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q0 = new THREE.Quaternion();
function drawLine(beat) {
  const cs = line.corners, start = Math.max(0, cs.length - 79); let n = 0;
  for (let i = start; i < cs.length; i++) {
    const a = cs[i], [bx, bz] = i + 1 < cs.length ? [cs[i + 1].x, cs[i + 1].z] : line.head(Math.min(beat, line.failBeat ?? beat));
    v3.set((a.x + bx) / 2, 0.5, (a.z + bz) / 2); s3.set(Math.abs(bx - a.x) + 1, 1, Math.abs(bz - a.z) + 1);
    lineMesh.setMatrixAt(n++, m4.compose(v3, q0, s3));
  }
  lineMesh.count = n; lineMesh.instanceMatrix.needsUpdate = true;
}

// ---------- 'steps' road: slabs of about a sixteenth note rise ahead of the line ----------
const cells = [];
for (let i = 1; i < rp.length; i++) {
  const a = rp[i - 1], b = rp[i], L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / (L || 1), dz = (b.z - a.z) / (L || 1);
  cells.push({ x: a.x, z: a.z, sx: 2, sz: 2, beat: a.beat, y0: 0.004 });
  const inner = L - 2; if (inner <= 0.05) continue;
  const n = Math.max(1, Math.round(inner / 1.8)), cl = inner / n;
  for (let k = 0; k < n; k++) {
    const d = 1 + cl * (k + 0.5);
    cells.push({ x: a.x + dx * d, z: a.z + dz * d, sx: dx ? cl - 0.12 : 2, sz: dz ? cl - 0.12 : 2, beat: a.beat + d / mpb, y0: 0 });
  }
}
const stepMat = new THREE.MeshStandardMaterial({ color: pal.road, emissive: pal.roadGlow, emissiveIntensity: 0.14, roughness: 0.35, flatShading: true });
const stepMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stepMat, cells.length); stepMesh.frustumCulled = false; scene.add(stepMesh);
const easeOutBack = t => { const c = 1.7; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
function drawSteps(beat) {
  cells.forEach((c, i) => {
    const p = Math.min(1, Math.max(0, (beat - (c.beat - LEAD)) / 0.5));
    if (p <= 0) { m4.makeScale(0, 0, 0); stepMesh.setMatrixAt(i, m4); return; }
    const e = easeOutBack(p), k = 0.55 + 0.45 * Math.min(1, p * 1.4);
    v3.set(c.x, -0.175 + c.y0 + (1 - e) * -7, c.z); s3.set(c.sx * k, 0.35, c.sz * k);
    stepMesh.setMatrixAt(i, m4.compose(v3, q0, s3));
  });
  stepMesh.instanceMatrix.needsUpdate = true;
}

// ---------- load the section ----------
const loader = new GLTFLoader();
const assets = {};
await Promise.all(Object.entries(section.assets).map(async ([k, url]) => { assets[k] = (await loader.loadAsync(REPO + url)).scene; }));
const ctx = { THREE, scene, camera, path, assets, palette: pal, lights: { key, hemi } };
section.build(ctx);

// ---------- camera from hints ----------
const smooth = { p: null, h: null };
const fwd = new THREE.Vector3();
function placeCamera(beat, dt) {
  const hp = line.head(Math.min(beat, line.failBeat ?? beat)), head = new THREE.Vector3(hp[0], 0, hp[1]);
  const h = section.camera(ctx, beat);
  if (!smooth.p) { smooth.p = head.clone(); smooth.h = { ...h }; }
  const a = 1 - Math.exp(-dt * 5), b = 1 - Math.exp(-dt * 7);
  smooth.p.lerp(head, a);
  for (const k of Object.keys(h)) smooth.h[k] += (h[k] - smooth.h[k]) * b;
  const H = smooth.h, yaw = H.yaw * Math.PI / 180;
  fwd.set(Math.cos(yaw), 0, Math.sin(yaw));
  camera.position.copy(smooth.p).addScaledVector(fwd, -H.distance).setY(H.height);
  camera.lookAt(head.x, 0.5, head.z); camera.rotateX(H.pitch * Math.PI / 180);
  const fov = Math.max(H.fov, 2 * Math.atan(Math.tan(26 * Math.PI / 180) / camera.aspect) * 180 / Math.PI);
  if (Math.abs(camera.fov - Math.min(fov, 100)) > 0.01) { camera.fov = Math.min(fov, 100); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
  const n = new THREE.Vector3(head.x, 0.5, head.z).project(camera);
  if (beat > FROM + 2 && beat < UNTIL) { stats.ndc[0] = Math.min(stats.ndc[0], n.x); stats.ndc[1] = Math.max(stats.ndc[1], n.x); stats.ndc[2] = Math.min(stats.ndc[2], n.y); stats.ndc[3] = Math.max(stats.ndc[3], n.y); }
}

// ---------- clock, input, loop ----------
let audio = null, started = false, t0 = 0, simBeat = FROM;
const B0 = section.bars[0] * 4 - 4, B1 = section.bars[1] * 4;
function fireTap(b) {
  if (!line.tap(b)) return;
  stats.taps++;
  if (b >= B0 - 1e-6 && b < B1 - 1e-6) {
    const c = line.corners[line.corners.length - 1], bar = Math.floor(b / 4) + 1;
    section.onTap(ctx, { index: stats.taps - 1, beat: b, sec: OFF + b * spb, bar, beatInBar: b - (bar - 1) * 4 + 1, x: c.x, z: c.z, dir: line.dir });
    stats.sectionTaps++;
  }
}
function start() {
  if (started) return; started = true; cover.classList.add('hidden');
  if (!MUTE) { audio = new Audio(REPO + chart.audio.file); audio.currentTime = OFF + FROM * spb; audio.play().catch(() => {}); }
  t0 = performance.now();
}
function nowBeat() {
  if (AT !== null) return simBeat;
  if (!started) return FROM;
  if (audio && !audio.paused) return (audio.currentTime - OFF) / spb;
  return FROM + (performance.now() - t0) / 1000 / spb;
}
function input(e) {
  if (e.type === 'keydown' && !(e.code === 'KeyF' || e.code === 'Space')) return;
  if (e.type === 'keydown' && e.repeat) return;
  e.preventDefault?.();
  if (!started) { start(); return; }
  if (!AUTO) fireTap(nowBeat());
}
addEventListener('keydown', input); addEventListener('pointerdown', input);
let nextTap = 0;
function step(beat, dt) {
  if (AUTO) while (nextTap < roadTaps.length && roadTaps[nextTap] <= beat) fireTap(roadTaps[nextTap++]);
  if (line.judge(Math.min(beat, UNTIL)) !== null && stats.fail === null) { stats.fail = line.failBeat; hud.dataset.fail = '1'; }
  section.update(ctx, beat, dt);
  drawSteps(beat); drawLine(beat); placeCamera(beat, dt);
}
if (AT !== null) {           // fast-forward for screenshots, then freeze
  started = true; cover.classList.add('hidden');
  const dt = 1 / 60;
  while (simBeat < AT) { simBeat = Math.min(AT, simBeat + dt / spb); step(simBeat, dt); }
} else if (AUTO) start();
stats.ready = true;
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsShow = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const beat = nowBeat();
  if (AT === null) step(beat, started ? dt : 0);
  render();
  stats.beat = beat;
  if (started && beat > FROM + 0.5 && beat < UNTIL && AT === null) { stats.frames++; stats.ms += dt * 1000; stats.worst = Math.max(stats.worst, dt * 1000); }
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { fpsShow = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  const bar = Math.floor(beat / 4) + 1, bb = beat - (bar - 1) * 4 + 1;
  hud.textContent = `第 ${bar} 小节 第 ${bb.toFixed(2)} 拍` + (SHOW_FPS ? ` · ${fpsShow.toFixed(0)} fps` : '') + (stats.fail !== null ? ' · 掉下去了' : '');
  if (beat >= UNTIL && !stats.done) { stats.done = true; if (audio) audio.pause(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
