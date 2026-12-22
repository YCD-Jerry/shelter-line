// The game: loading, the run, the judging, falling and going on, the camera, the frame. What stands in the level is in
// level/, how a level is put together in engine/world.js.
//
// For checking (scripts/README.md): ?mute no sound, ?auto plays itself, ?from=<bar> starts there, ?at=<beat> runs to that
// beat and holds, ?fixed never lowers the sharpness, ?debug reports shader errors. window.__review is what the scripts read.
import * as THREE from 'three';
import { tick, tween, stopTweens, clamp, lerp } from 'models/core.js';
import { P, TAPS, START, END, SPB, MPB, BPM, BAR, LINE_W, LASTC, HOPS, posAt, yAt, hopAt, distToPath, pctAt, lineAt } from './engine/path.js';
import { CHART } from './engine/chart.js';
import { Steer, Judge } from './engine/steer.js';
import { lineMat, piece, place, GHOST } from './engine/linelook.js';
import { LINE as WHO, LIVE } from './level/story.js';
import { focusAt, poseAt, heroAt, heroPose, breath } from './engine/camera.js';
import { World } from './engine/world.js';
import { Music } from './engine/audio.js';
import { Post } from './engine/post.js';
import { LOOK, LOOKCFG, GRADE } from './engine/look.js';
import { Rewind } from './engine/rewind.js';
import { Culler } from './engine/cull.js';
import { Stream } from './engine/stream.js';
import { pack, strip } from './engine/pack.js';
import { compileAll, warmUp } from './engine/warm.js';
import * as ui from './engine/ui.js';
import { LEVEL } from './level/level.js';
import { PLACES } from './level/places.js';

const Q = new URLSearchParams(location.search), num = (k) => Q.has(k) && Q.get(k) !== '' ? Number(Q.get(k)) : null;
const MUTE = Q.has('mute'), AT = num('at'), AUTO = Q.has('auto') || AT !== null, FROM = Q.has('from') ? Math.max(START, (num('from') - 1) * BAR - 4) : START;
const WINDOW = 0.13 / SPB, GRACE = 0.035 / SPB, STRAY = 1.6, TWICE = 0.05;      // beats early or late; how long a tap may still arrive; metres off the way; two taps closer than this (s) are one finger bouncing

// ---------------------------------------------------------------- the picture
const SET = ui.SET, coarse = matchMedia('(pointer: coarse)').matches, low = () => SET.quality === 'low' || (SET.quality === 'auto' && coarse && (navigator.deviceMemory || 8) <= 3);
const canvas = document.getElementById('cv'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = !low(); renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;             // (engine/post.js does both)
if (!Q.has('debug')) renderer.debug.checkShaderErrors = false;                                                 // (asking makes the browser wait for each program)
const post = new Post(renderer), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(44, 1, 0.5, 500); LOOKCFG.low = low(); post.useAO = !low() && !(coarse && SET.quality === 'auto');
// sharpness: the screen's own, at most 2, less on very big windows; the keeper below may take some of it away
const STEPS = [1, 0.85, 0.7, 0.58], GOV = { i: 0, ts: [], skip: 45, good: 0, on: !Q.has('fixed') && AT === null };
function resize() {
  const w = innerWidth, h = innerHeight, top = low() ? 1 : 2, pr = Math.min(devicePixelRatio, top, SET.quality === 'high' ? 9 : Math.sqrt(5e6 / (w * h))) * STEPS[GOV.i];
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(Math.round(w * pr), Math.round(h * pr)); cam.aspect = w / h; cam.updateProjectionMatrix();
}
// keeps the frame rate: three quarters of the last frames slower than 22 ms, one step less sharp; steady for long, one back
function govern(ms) {
  if (!GOV.on || SET.quality !== 'auto' || state !== 'play') { GOV.ts.length = 0; GOV.skip = 45; return; } if (GOV.skip-- > 0) return;
  GOV.ts.push(ms); if (GOV.ts.length < 80) return; const q = GOV.ts.sort((a, b) => a - b), slow = q[60] > 22, fine = q[72] < 18.5; GOV.ts = [];
  if (slow && GOV.i < STEPS.length - 1) { GOV.i++; GOV.good = 0; GOV.skip = 20; resize(); } else if (fine && GOV.i > 0 && ++GOV.good > 6) { GOV.i--; GOV.good = -20; GOV.skip = 20; resize(); }
}

// ---------------------------------------------------------------- the line
const LINE = lineMat(WHO), lineGroup = new THREE.Group(), live = piece(LINE); lineGroup.add(live); scene.add(lineGroup);
let bars = [];
function drawLine() {
  const L = R.steer.pts, n = L.length, h = R.head;
  while (bars.length < n - 1) { const i = bars.length, a = L[i], b = L[i + 1], m = piece(LINE); if (b.gap) m.visible = false; else place(m, a.x, a.z, b.x, b.z, a.y, i > 0 && !a.gap); lineGroup.add(m); bars.push(m); }
  const a = L[n - 1]; if (hopAt(R.beat) && R.alive) place(live, h.x, h.z, h.x, h.z, h.y); else place(live, a.x, a.z, h.x, h.z, a.y, n > 1 && !a.gap);
}
// the other line: it comes and goes by itself, and stands as high as this one (a hair higher, where they cross)
const OTHER = LIVE.map(L => { const m = lineMat(WHO, true), g = new THREE.Group(); g.visible = false; g.userData.keep = true; for (let i = 1; i < L.pts.length; i++) g.add(piece(m)); scene.add(g); return { ...L, g }; });
function drawOther(b) {
  for (const L of OTHER) {
    const on = b > L.from && b < L.gone; if (L.g.visible !== on) L.g.visible = on; if (!on) continue; GHOST.value = (L.k || 1) * Math.max(0, Math.min(1, (b - L.ghost[0]) / (L.ghost[1] - L.ghost[0]))) * (1 - Math.max(0, Math.min(1, (b - L.to - 0.2) / (L.gone - L.to - 0.2))));
    const n = L.pts.length - 1, cut = Math.max(L.pts[0].beat, b - 9), at = L.stop ? L.to - 0.8 * Math.exp(-(b - L.to + 0.8) / 0.8) : L.to, now = L.stop && b > L.to - 0.8 ? at : Math.min(b, L.to); let left = L.stop ? L.stop / MPB : 0;
    for (let i = 0; i < n; i++) { const p = L.pts[i], q = L.pts[i + 1], m = L.g.children[i], e = Math.min(now, q.beat - (i === n - 1 ? left : 0)); if (e <= p.beat || q.beat < cut) { m.visible = false; continue; } m.visible = true; const k = (e - p.beat) / (q.beat - p.beat); place(m, p.x, p.z, p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k, 0.012, i > 0); m.scale.y += 0.012; }
  }
}
// a fall: the head breaks into a few small blocks of the line's own colour
function burst({ x, y, z }) {
  for (let i = 0; i < 14; i++) { const m = piece(LINE), s = 0.2 + Math.random() * 0.25, vx = (Math.random() - 0.5) * 9, vz = (Math.random() - 0.5) * 9, vy = 3 + Math.random() * 6; m.scale.setScalar(s); lineGroup.add(m);
    tween(1.1, k => { const t = k * 1.1; m.position.set(x + vx * t, Math.max(s / 2, y + LINE_W / 2 + vy * t - 9.8 * t * t), z + vz * t); m.rotation.x = t * 6; if (k >= 1) lineGroup.remove(m); }); }
}
// the guide line (settings): the way ahead, thin on the ground
const guide = new THREE.Group(), GM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), GB = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); scene.add(guide);
for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], m = new THREE.Mesh(GB, GM); m.scale.set(b.x - a.x || 0.12, 1, b.z - a.z || 0.12); m.position.set((a.x + b.x) / 2, 0.06, (a.z + b.z) / 2); guide.add(m); }

// ---------------------------------------------------------------- the run
const music = new Music({ mute: MUTE }), judge = new Judge(WINDOW, SPB), world = new World(scene, PLACES, { low: low() }); let state = 'load', since = 0, rewind, culler, stream, R, holdAt = AT, fails = 0, busy = null, holdB = null;
const SAVES = [...(CHART.saves || CHART.checkpoints || []).map(s => ({ ...s })), ...(CHART.crowns || []).map(c => ({ ...c, crown: true }))].sort((a, b) => a.beat - b.beat);
// cp: where to start from: { b, own, crowns, gems } (own: from this beat on the player plays): what had been taken by then stays taken
const fresh = () => ({ b: AT !== null ? Math.max(START, AT - 8) : FROM, crowns: 0, gems: 0, first: true });
function newRun(cp) {
  R = { cp, steer: new Steer(cp.b), head: {}, beat: cp.b, alive: true, hop: 0, crowns: cp.crowns, gems: cp.gems, save: SAVES.findIndex(s => s.beat > cp.b), last: null, tapped: -9, own: cp.own ?? -1e9, revived: !cp.first };
  if (R.save < 0) R.save = SAVES.length; while (R.hop < HOPS.length && HOPS[R.hop].b <= cp.b) R.hop++;
  for (const c of [...lineGroup.children]) if (c !== live) lineGroup.remove(c); bars = []; R.steer.head(cp.b, R.head);
}
// Back to a starting point, without building again (engine/rewind.js): a blink. All of it behind the result card
function reset(cp) {
  stopTweens(); for (const _ of rewind.back()); culler.back(); newRun(cp); if (cp.b > START) world.skipTo(cp.b);
  C.f = null; for (let i = 0; i < 2; i++) { world.update(cp.b, 0, R.head); aim(cp.b, 1); } culler.again(); stream.back(cp.b); stream.floor = cp.b; renderer.shadowMap.needsUpdate = true;
}
const set = (s) => { state = s; since = performance.now(); };
async function play() { set('starting'); holdB = null; ui.show('play'); await music.start(R.cp.b); set('play'); }
function pause() { if (state !== 'play') return; holdB = R.beat; music.stop(0.12); set('pause'); ui.pauseAt(Math.round(pctAt(R.beat))); ui.show('pause'); }
async function resume() { if (state !== 'pause') return; const b = holdB; set('starting'); ui.show('play'); await music.start(b - 2); holdB = b; set('play'); }     // (the music comes in two beats early, the line waits for its place)
function fall() {
  if (!R.alive) return; R.alive = false; fails++; music.stop(0.6, true); burst(R.head); set('dead'); const pct = Math.floor(pctAt(R.beat)), run = R;
  busy = new Promise(done => setTimeout(() => { if (R !== run) return done(); result(pct, false); setTimeout(() => { if (R === run && state === 'card') reset(run.last || fresh()); done(); }, 350); }, 700));
}
function result(pct, end) { set('card'); const all = (CHART.gems || []).length; R.next = end ? fresh() : R.last || fresh(); ui.card({ pct, end, crowns: R.crowns, gems: R.gems, allGems: all, perfect: end && !R.revived && R.gems === all, revived: R.revived, revive: !!(R.last && !end), auto: AUTO }); }
async function begin(cp) { if (state === 'starting') return; if (busy) { const w = busy; busy = null; set('starting'); await w; } if (R.cp !== cp || R.beat !== cp.b || !R.alive) reset(cp); play(); }
const again = () => begin(fresh()), next = () => begin(R.next || R.last || R.cp);
function home() { music.stop(0.3); reset(fresh()); set('title'); ui.show('title'); }

// ---------------------------------------------------------------- the tap
// A tap is judged at the moment the finger came down (the event's own time), against what was heard then, not at the next
// frame. It turns the line there and then, early or late: see engine/steer.js
function tapAt(bt) {
  if (!R.alive || hopAt(bt) || bt < R.own - WINDOW || (bt - R.tapped) * SPB < TWICE) return; const S = R.steer, c = P[S.next]; R.tapped = bt;
  if (!S.free && S.next <= LASTC && judge.hit(bt, c.beat)) { judge.learn(bt, c.beat); turn(bt); return; }
  if (S.free) {                                      // beside the way: a tap that turns it the way the route goes there puts it back on it
    let n = 1; while (n <= LASTC && P[n].beat <= bt) n++; const h = S.head(bt, {}); if (P[n - 1].dir !== h.dir && distToPath(h.x, h.z, bt - 1, bt + 1) < STRAY) { S.join(bt, n); return; }
  }
  S.leave(bt, true);
}
function turn(b) { const k = R.steer.turn(b); world.tap(k); }
function stepLine(b) {
  const S = R.steer; if (!R.alive) return;
  while (R.hop < HOPS.length && HOPS[R.hop].a <= b) { const h = HOPS[R.hop]; if (!R.up) { S.bend(h.a, false); R.up = true; } if (h.b > b) break; S.bend(h.b, true); R.up = false; R.hop++; }
  if (AUTO || b < R.own + 1) while (S.next <= LASTC && P[S.next].beat <= b && (AUTO || P[S.next].beat < R.own - 1e-3)) turn(P[S.next].beat);      // (after a revive the run-up plays itself)
  if (!AUTO && !S.free && S.next <= LASTC && judge.over(b, P[S.next].beat, GRACE)) S.leave(P[S.next].beat, false);
  S.head(b, R.head); R.beat = b; const h = R.head; if (AUTO || b > END) return;
  if (distToPath(h.x, h.z, b - 3, b + 3) > STRAY || (!hopAt(b) && world.hits(h.x, h.z, b))) fall();
}
// what a revive starts with: what was taken before the beat it goes back to; the rest stands there again
const taken = (list, had, to) => had + (list || []).filter(q => q.beat > R.cp.b && q.beat <= to).length;
// alive and past its beat: that is all a gem, a crown or a save point asks for
function collect(b) {
  for (const g of world.gems.pass(b)) { R.gems++; world.pickups.gem(g); } for (const c of world.crowns.pass(b)) { R.crowns++; world.pickups.crown(c); }
  while (R.save < SAVES.length && SAVES[R.save].beat <= b) { const s = SAVES[R.save++]; R.last = { b: s.respawn_beat, own: s.beat, crowns: taken(CHART.crowns, R.cp.crowns, s.respawn_beat), gems: taken(CHART.gems, R.cp.gems, s.respawn_beat) }; stream.floor = s.respawn_beat; }
}

// ---------------------------------------------------------------- the camera (engine/camera.js says where)
const C = { f: null, y: 0, hero: 1, pose: { p: [0, 0, 0], t: [0, 0, 0], fov: 44 }, over: null }, _f = {};
function aim(b, dt) {
  const tall = innerHeight > innerWidth, o = C.pose; focusAt(b, tall, _f); if (!C.f) { C.f = { ..._f }; C.y = R.head.y || 0; }
  if (R.alive) { C.f.x = _f.x; C.f.z = _f.z; } else { const k = 1 - Math.exp(-dt * 2), s = 2.4; C.f.x += (R.head.x + s - C.f.x) * k; C.f.z += (R.head.z + s - C.f.z) * k; }
  C.y += ((hopAt(b) ? C.y : R.head.y || 0) - C.y) * (1 - Math.exp(-dt * 6)); poseAt(C.f, C.y, b, tall, o);
  C.hero = heroAt(b); if (C.hero > 0) { const t = SET.calm ? 0 : performance.now() / 1000; heroPose(o, b, tall, [Math.sin(t * 0.23) * 0.2, Math.sin(t * 0.17) * 0.1, Math.cos(t * 0.2) * 0.25]); }
  let fov = o.fov + (state === 'play' && !SET.calm && AT === null ? breath(b, BAR) : 0); const v = C.over; if (v) { o.p = [...v.pos]; o.t = [...v.look]; fov = v.fov || fov; }
  cam.position.fromArray(o.p); cam.lookAt(...o.t); if (Math.abs(cam.fov - fov) > 0.005) { cam.fov = fov; cam.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- the frame
let seen = performance.now(), fpsN = 0, fpsT = 0, fps = 0, shN = 0; const sunV = new THREE.Vector3();
const beatNow = (now) => { let b = music.beatAt(now) - music.latency / SPB; if (holdB !== null) { if (b < holdB) return holdB; holdB = null; } b = Math.max(R.cp.b, b); return holdAt !== null ? Math.min(b, holdAt) : b; };
function draw(b, dt) {
  const L = world.look; L.vig = 0.24; L.fail = 0; L.grade = GRADE.k; L.gradeS = GRADE.shade; L.gradeL = GRADE.light; L.leak = GRADE.leak; L.leakC = GRADE.leakC; L.grain = 0.004;
  cam.updateMatrixWorld(); sunV.set(world.sunX, 34, world.sunZ).transformDirection(cam.matrixWorldInverse); const l = Math.hypot(sunV.x, sunV.y) || 1; L.leakD = _leak.set(sunV.x / l, sunV.y / l, world.st.t);      // (which side of the picture the sun is on)
  renderer.shadowMap.needsUpdate = culler.shadowNow = GOV.i < 1 || shN++ % 2 === 0; for (const f of world.pre) f(renderer, cam, scene); culler.begin(cam); try { post.render(scene, cam, L); } finally { culler.end(); }
}
const _leak = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame); const gap = now - seen; seen = now; const dt = Math.min(0.1, Math.max(0, gap / 1000)); fpsN++; if (now - fpsT > 1000) { fps = fpsN * 1000 / (now - fpsT); fpsN = 0; fpsT = now; }
  if (state === 'load') return; if (state === 'play' && gap > 700 && !AUTO) { pause(); return; }                // (the page was away: nobody can have played that)
  music.sync(now); let b = R.beat; if (state === 'play') { b = beatNow(now); stepLine(b); if (R.alive) collect(b); if (b >= END && R.alive && !R.ended) { R.ended = true; set('end'); } }
  else if (state === 'end') { if (!R.told && beatNow(now) >= END + 3.4) { R.told = true; result(100, true); set('end'); }        // (the last picture is theirs for a moment, then come the numbers)
    b = Math.min(END + 9, Math.max(R.beat, beatNow(now))); R.steer.head(b, R.head); R.beat = b; }
  if (state !== 'pause') { LOOK.uLkHead.value.set(R.head.x, R.head.z); world.update(b, dt, R.head); tick(dt); }
  guide.visible = SET.guide && state === 'play'; if (guide.visible) guide.children.forEach((m, i) => { m.visible = P[i + 1].beat > b && P[i].beat < b + 10; });
  drawLine(); drawOther(b); aim(b, dt); draw(b, dt); stream.tick(b); govern(gap);
}

// ---------------------------------------------------------------- hands
// A tap anywhere starts the level and turns the line. After a pause, a fall or the end only the buttons (or their keys) go on:
// a hand that is still tapping must not decide that.
function press(e, key = false) {
  if (state === 'play') { if (AUTO) pause(); else tapAt(music.beatAt(e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 500 ? e.timeStamp : performance.now()) - music.latency / SPB); return; }
  if (ui.at() === 'settings') return; if (state === 'title') begin(R.cp); else if (!key) return; else if (state === 'card' && performance.now() - since > 250) next(); else if (state === 'end' && R.told && performance.now() - since > 1200) again();
}
addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('button, input, #sheet')) return; if (e.pointerType === 'mouse' && e.button) return; press(e); });
addEventListener('keydown', (e) => {
  if (e.repeat) return; const k = e.code; if (k === 'Escape' || k === 'KeyP') { if (ui.at() === 'settings') document.getElementById('sBack').click(); else if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (k === 'KeyF' || k === 'Space' || k === 'ArrowUp' || (k === 'Enter' && document.activeElement === document.body)) { if (k === 'Space' && document.activeElement !== document.body && state !== 'play') return; e.preventDefault(); press(e, true); }
});
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { if (!AUTO) pause(); }); addEventListener('pagehide', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', resize);

// ---------------------------------------------------------------- loading
const breathe = () => new Promise(r => setTimeout(r, 0));
async function load() {
  ui.init({ pause, resume, again, home, next, quality: () => { GOV.i = 0; resize(); } }, music); resize(); ui.show('title'); const tune = music.prepare();
  let t = performance.now(); for (const k of world.build()) if (performance.now() - t > 24) { ui.loading(0.5 * k); await breathe(); t = performance.now(); }
  for (const _ of pack(world.root)) await breathe();
  world.update(START, 0, { x: 0, y: 0, z: 0 }); rewind = new Rewind([world], [renderer, scene, lineGroup, guide, post]); culler = new Culler(scene, world.root, world.sun); for (const _ of rewind.take()) await breathe(); culler.mark();
  stream = new Stream(renderer, culler, START, END); newRun(fresh()); scene.updateMatrixWorld();
  await compileAll(renderer, scene, cam, culler, (k) => ui.loading(0.5 + 0.3 * k)); strip(renderer, (f) => culler.shapes(f)); stream.learn(); await warmUp(renderer, scene, culler, 260, (k) => ui.loading(0.8 + 0.1 * k));
  if (R.cp.b > START) reset(R.cp); else { world.update(START, 0, R.head); aim(START, 1); } await stream.prime(R.cp.b, (k) => ui.loading(0.9 + 0.1 * k)); await tune;
  set('title'); ui.loading(1); canvas.classList.add('on'); requestAnimationFrame(frame); if (AUTO && (AT !== null || Q.has('go'))) play();
}

window.__review = {
  THREE, scene, camera: cam, renderer, world, music, lineWidth: LINE_W, bpm: BPM, taps: TAPS, start: START, end: END, line: lineGroup, ignore: [lineGroup, guide, world.sky, ...OTHER.map(o => o.g)], other: OTHER,
  beat: () => R ? R.beat : START, state: () => state === 'dead' ? 'fail' : state === 'card' ? 'fail' : state, head: () => ({ ...R.head }), pathAt: (b) => { const p = lineAt(b); return { x: p.x, y: yAt(b), z: p.z }; },
  hold: (b) => { holdAt = b; }, gems: () => ({ got: R.gems, total: (CHART.gems || []).length }), crowns: () => R.crowns, fails: () => fails, fps: () => fps, ready: () => state === 'title', camOverride: (v) => { C.over = v; },
  run: () => R, reset: (b) => { reset({ b, crowns: 0, gems: 0 }); }, points: () => R.steer.pts, tapAt, rewind: () => rewind, missed: () => world.missed,
};
load();
