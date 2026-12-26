// The sample head (places/xiaoman.js) by itself: drag to go round her. The three switches turn off what places/face.js does,
// so that the same head can be seen without it.  ?sheet=1 draws nothing by itself: tests call window.shot(...)
import * as THREE from 'three';
import { xiaoman } from 'places/xiaoman.js';

const { PI, sin, cos, min, max } = Math, RAD = PI / 180, Q = new URLSearchParams(location.search);
// three lights chosen for this page; how light falls on a figure is the level's own way (ink.js)
const HOURS = { day: { name: '白天', bg: ['#6fa8dc', '#dcecf5'], sun: 0xfff2d8, s: 3.6, sky: 0x9cc4fa, ground: 0x8f8a84, h: 1.3, el: 40 }, dusk: { name: '黄昏', bg: ['#5b4a86', '#f3a878'], sun: 0xffa060, s: 3.0, sky: 0x8d86c8, ground: 0x7a5a5c, h: 1.15, el: 14 }, night: { name: '夜里', bg: ['#0c1638', '#33508c'], sun: 0x9fb8ff, s: 1.5, sky: 0x4a62a8, ground: 0x20263c, h: 1.0, el: 50 } };
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('sheet') }); R.toneMapping = THREE.ACESFilmicToneMapping; window.errors = []; R.debug.onShaderError = (gl, p, v, f) => window.errors.push((gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f)).slice(0, 1500));
const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), cam = new THREE.PerspectiveCamera(30, 1, 0.02, 60), girl = xiaoman(); scene.add(hemi, sun, sun.target, girl.group);
const paint = (c) => { const e = document.createElement('canvas'); e.width = 4; e.height = 256; const g = e.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, c[0]); k.addColorStop(1, c[1]); g.fillStyle = k; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t; }, SKYS = Object.fromEntries(Object.entries(HOURS).map(([k, h]) => [k, paint(h.bg)]));
const st = { yaw: -20, el: 4, dist: 0.95, fov: 30, hour: 'day', light: 38, turn: 1, flat: 1, shade: 1, auto: true };
const dir = (az, el) => new THREE.Vector3(sin(az * RAD) * cos(el * RAD), sin(el * RAD), cos(az * RAD) * cos(el * RAD));
function draw(o, w, h) {
  const H = HOURS[o.hour]; scene.background = SKYS[o.hour]; hemi.color.set(H.sky); hemi.groundColor.set(H.ground); hemi.intensity = H.h; sun.color.set(H.sun); sun.intensity = H.s;
  const d = dir(o.yaw, o.el), c = new THREE.Vector3(0, 0.085, 0), L = dir(o.free ? o.light : o.yaw + o.light, H.el); sun.position.copy(L).multiplyScalar(5);
  cam.fov = o.fov; cam.aspect = w / h; cam.position.copy(c).addScaledVector(d, o.dist); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  girl.on.turn = o.turn; girl.on.flat = o.flat; girl.on.light = o.shade; girl.look.shut = o.shut || 0; girl.see(cam, L); R.render(scene, cam);
}
window.shot = (list, w, h, cols = list.length) => { R.setPixelRatio(1); const rows = Math.ceil(list.length / cols); R.setSize(w * cols, h * rows); R.setScissorTest(true); list.forEach((o, i) => { const x = i % cols * w, y = (rows - 1 - Math.floor(i / cols)) * h; R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); draw({ ...st, ...o }, w, h); }); return R.domElement.toDataURL('image/jpeg', 0.93); };
window.info = () => ({ triangles: R.info.render.triangles, calls: R.info.render.calls });
if (!Q.has('sheet')) {
  document.body.append(R.domElement); const bar = document.createElement('div'); bar.className = 'bar'; document.body.append(bar);
  const size = () => { R.setPixelRatio(min(2, devicePixelRatio)); R.setSize(innerWidth, innerHeight); }; addEventListener('resize', size); size();
  const button = (text, on, f) => { const b = document.createElement('button'); b.textContent = text; const set = () => b.setAttribute('aria-pressed', on()); b.onclick = () => { f(); for (const q of bar.querySelectorAll('button')) q.set(); }; b.set = set; set(); return b; }, group = (...L) => { const d = document.createElement('div'); d.append(...L); bar.append(d); };
  group(button('脸跟着角度变', () => !!st.turn, () => { st.turn = +!st.turn; }), button('长焦画头', () => !!st.flat, () => { st.flat = +!st.flat; }), button('影子画出来', () => !!st.shade, () => { st.shade = +!st.shade; }));
  group(...Object.entries(HOURS).map(([k, h]) => button(h.name, () => st.hour === k, () => { st.hour = k; })), button('自己转', () => st.auto, () => { st.auto = !st.auto; }));
  let at = null; const el = R.domElement; el.onpointerdown = (e) => { at = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); st.auto = false; for (const q of bar.querySelectorAll('button')) q.set(); }; el.onpointermove = (e) => { if (!at) return; st.yaw -= (e.clientX - at[0]) * 0.35; st.el = max(-25, min(55, st.el + (e.clientY - at[1]) * 0.25)); at = [e.clientX, e.clientY]; }; el.onpointerup = el.onpointercancel = () => { at = null; };
  el.addEventListener('wheel', (e) => { e.preventDefault(); st.dist = max(0.45, min(3, st.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; if (still) st.auto = false; let last = 0;
  requestAnimationFrame(function loop(t) { const dt = min(0.05, (t - last) / 1000); last = t; if (st.auto) st.yaw = 100 * sin(t / 1000 * 0.42 - 0.2); const b = t / 1000 % 4.3; st.shut = b < 0.16 ? sin(b / 0.16 * PI) : 0; draw({ ...st, dist: st.dist * max(1, innerHeight / innerWidth * 0.72) }, innerWidth, innerHeight); requestAnimationFrame(loop); });
}
window.READY = 1;
