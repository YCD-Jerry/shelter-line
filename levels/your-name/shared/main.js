// The game, one for all five chapters: loading, the run, the judging, falling and going on, the camera, the frame. What a
// chapter is made of is in its own level/ folder (its index.html says where), how a level is put together in engine/world.js.
//
// For checking (scripts/README.md): ?mute no sound, ?auto plays itself (?auto=2: twice as fast), ?from=<bar> starts there, ?at=<beat> runs to that
// beat and holds, ?fixed never lowers the sharpness and leaves out the rehearsal (?rehearse: with it all the same), ?guide shows the guide line, ?until=<beat> builds only the first stretch (two/shell.js) in the page itself, ?debug reports shader errors, ?times says how long the opening took and what was downloaded (so does ?debug), ?check looks through the whole chapter by
// itself (engine/check.js). window.__review is what the scripts read.
import './engine/handed.js';
import './page.js';
import * as THREE from 'three';
import { tick, tween, stopTweens, clamp, lerp, forget } from 'models/core.js';
import { Acts } from './engine/acts.js';
import { SIDE, met } from './engine/side.js';
import { secAt, P, MPB, TAPS, START, END, SPB, BPM, BAR, LINE_W, LASTC, HOPS, posAt, yAt, hopAt, distToPath, pctAt, lineAt, TAIL, OPEN, WATCH } from './engine/path.js';
import { CHART } from './engine/chart.js';
import { Steer, Judge, flip } from './engine/steer.js';
import { Skins } from './engine/skins.js';
import { lineMat, piece, place, SKINU, GHOST, LINETURN, lineTurn } from './engine/linelook.js';
import { OTHERS, lineColour } from './engine/two.js';
import { focusAt, poseAt, heroAt, heroPose, leadPose, breath } from './engine/camera.js';
import { World } from './engine/world.js';
import { LATE } from './engine/solids.js';
import { Music } from './engine/audio.js';
import { Post } from './engine/post.js';
import { SKY } from './engine/skies.js';
import { Guide } from './engine/guide.js';
import { LOOK, LOOKCFG, GRADE, cutByCard, cutting } from './engine/look.js';
import { early } from './engine/early.js';
import { Unready } from './engine/unready.js';
import { sunShadow } from './engine/shadow.js';
import { Rewind } from './engine/rewind.js';
import { Culler } from './engine/cull.js';
import { Twins } from './engine/twins.js';
import { joinWoods } from './engine/woods.js';
import { Stream, onCard } from './engine/stream.js';
import { smaller } from './engine/smaller.js';
import { pack, strip } from './engine/pack.js';
import { compileAll, Warmer } from './engine/warm.js';
import { Rehearsal, CURTAIN, caughtUp } from './engine/rehearse.js';
import { twoFaces } from './engine/faces.js';
import { kinds } from './engine/kinds.js';
import { Progress } from './engine/progress.js';
import { walk, rest, breath as breather, gated, tidy } from './engine/steps.js';
import * as ui from './engine/ui.js';
import { reel } from './reel.js';
import { save } from './engine/store.js';
import { LEVEL } from 'level/level.js';
import { PLACES } from 'level/places.js';

// Beside the page (two/shell.js): the same game in a helper. far: what it says to the page and hears from it. UNTIL: only the first stretch of the song is built,
// up to this beat, so that it can be played while the whole one is being built. BEHIND: this is the whole one, and nobody sees it yet
const Q = new URLSearchParams(location.search), num = (k) => Q.has(k) && Q.get(k) !== '' ? Number(Q.get(k)) : null;
const far = window.__far || null, FIRST = !!(far && far.given.until), BEHIND = !!far && far.given.behind, START1 = FIRST && far.given.short, EXACT = FIRST && far.given.exact; let UNTIL = far && far.given.until || num('until') || Infinity;
// SINCE: somebody wants to begin far into the song. Then this one builds only what is seen from there on, for a minute or so or to the song's end, and the whole is built meanwhile as ever.
// What lies before it is not there: who wants to go back to it is handed over to the whole (back)
const SINCE = far && far.given.since && far.given.place ? straight(beatOf(far.given.place.pct)) - 4 : num('since'), BASE = SINCE ?? OPEN, back = (f, a = []) => { far.say('back', { f, a }); };
const GUIDE = Q.has('guide');
const MUTE = Q.has('mute') || Q.has('check'), AT = num('at'), FROM = Q.has('from') ? Math.max(START, (num('from') - 1) * BAR - 4) : OPEN;
const WINDOW = LATE / SPB, GRACE = 0.035 / SPB, TWICE = 0.05;      // beats early or late; how long a tap may still arrive; two taps closer than this (s) are one finger bouncing
// What ends a run is what is seen: the line touches something that is drawn (solids.js). Being off the way is no fall by
// itself: with nothing there to stop it, a line further off the way than STRAY breaks there and then (Jerry, 12-30); up to BACK the right tap puts it on the way again
const STRAY = 2.5, BACK = 2.4;      // metres

// ---------------------------------------------------------------- the picture
const SET = ui.SET; if (Q.has('auto') || AT !== null) SET.auto = +Q.get('auto') || SET.auto || 1;      // (SET.auto: 0, or the speed at which the level plays itself)
const coarse = matchMedia('(pointer: coarse)').matches, low = () => SET.quality === 'low' || (SET.quality === 'auto' && coarse && (navigator.deviceMemory || 8) <= 3);
const canvas = document.getElementById('cv'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.localClippingEnabled = true; renderer.shadowMap.enabled = !low(); renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;             // (engine/post.js does both)
if (!Q.has('debug')) renderer.debug.checkShaderErrors = false;                                                 // (asking makes the browser wait for each program)
const post = new Post(renderer), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(44, 1, 0.5, 1000); LOOKCFG.low = low(); LOOKCFG.phone = coarse && SET.quality !== 'high'; LOOKCFG.big = !low() && renderer.capabilities.maxTextureSize >= 8192 && (SET.quality === 'high' || (!coarse && (navigator.deviceMemory || 8) >= 8)); SKY.fine.value = LOOKCFG.phone ? 0 : 1; post.useAO = !low() && !(coarse && SET.quality === 'auto');
// sharpness, in dots for each unit of the page: 2 on a computer, 2.5 on a phone, less on very big windows; the keeper (govern)
// may take some of it away. What is on a phone's screen is always as fine as the screen itself: post.js enlarges and sharpens
const STEPS = [1, 0.85, 0.72, 0.6, 0.5], E60 = 1000 / 60, E30 = 1000 / 30, phone = coarse && Math.min(innerWidth, innerHeight) < 500, most = (n) => Math.sqrt(n / Math.max(1, innerWidth * innerHeight));
// (an even 60 from the first picture on, on faster screens too: at 90 or 120 a second some pictures come in time and some do not, and just that is felt as a stutter. Jerry, 12-30)
const GOV = { on: !Q.has('fixed') && AT === null, i: 0, cap: !Q.has('fixed') && AT === null && SET.quality === 'auto' ? E60 : 0, ts: [], good: 0, skip: 40, trial: null, shut: false, top: 0 }, turned = { gaps: [], T: E60, last: 0 };
function resize() {
  const w = innerWidth, h = innerHeight, q = SET.quality, want = q === 'low' || low() ? (phone ? 1.25 : 1) : q === 'high' ? (phone ? 3.5 : 2) : Math.min(phone ? 2.5 : 2, most(phone ? 2.4e6 : 5e6));
  const pr = Math.min(devicePixelRatio, want) * STEPS[GOV.i], out = phone ? Math.max(pr, Math.min(devicePixelRatio, most(4.8e6))) : pr;
  if (renderer.getPixelRatio() !== out) renderer.setPixelRatio(out); if (canvas.width !== Math.floor(w * out) || canvas.height !== Math.floor(h * out)) { renderer.setSize(w, h, false); still = 0; }        // (setting it empties the screen: only when it changes; and a kept picture is shown again at once)
  post.resize(Math.round(w * pr), Math.round(h * pr), canvas.width, canvas.height); cam.aspect = w / h; cam.updateProjectionMatrix(); if (stream && stream.every && stream.tall !== h > w) stream.wider();
}
// An even step looks smoother than a high average: a picture shown for one turn of the screen, then two, then one is felt as
// a stutter, at 90 a second as much as at 45. So pictures are drawn at every turn of the screen, or at every second, third,
// and at no mixture (due; GOV.cap: the step wanted, in ms). govern counts the pictures that came late: too many on a fast
// screen, down to an even 60; still too many, fewer dots; if that did not help it was not the dots, and they come back; more
// than half late even so, an even 30. It never steps back up while the line runs, only at the start of a run, and once
const turns = () => Math.max(1, Math.round(GOV.cap / turned.T - 0.2));
function due(now) {
  const g = now - turned.last; turned.last = now;
  if (g > 3 && g < 60) { turned.gaps.push(g); if (turned.gaps.length >= 48) { const q = turned.gaps.sort((a, b) => a - b); turned.T = clamp(q[10], 4, 34); turned.gaps = []; } }
  return GOV.cap === 0 || now - seen >= turned.T * (turns() - 0.5);
}
function dots(i) { GOV.i = i; GOV.skip = 24; GOV.ts.length = 0; resize(); }
function govern(ms) {
  if (!GOV.on || SET.quality !== 'auto' || state !== 'play') {
    GOV.ts.length = 0; GOV.skip = 40; return; } if (GOV.skip > 0) { GOV.skip--; return; }
  if (ms < 1000) GOV.ts.push(ms); if (GOV.ts.length < (ms > 100 ? 12 : ms > 24 ? 45 : 80)) return;
  const want = clamp(turned.T * turns(), 8, GOV.cap === E30 ? 36 : 18), late = GOV.ts.filter(x => x > want * 1.3).length / GOV.ts.length, T = GOV.trial; GOV.ts.length = 0; GOV.trial = null;
  if (late < 0.04) GOV.good++; else if (late > 0.12) GOV.good = 0; if (late <= (UNTIL < END ? 0.3 : 0.12)) return;      // (UNTIL: the card has two to serve for a while; the odd late picture is no reason to draw less sharply then)
  if (want < 13) { GOV.cap = E60; GOV.skip = 12; return; }
  if (T && T.up) GOV.top = GOV.i + 1;                                                       // (the step up was too much: not again)
  if (T && T.down && late > T.late * 0.7) { if (GOV.i < STEPS.length - 1) { dots(STEPS.length - 1); GOV.trial = T; } else { GOV.shut = true; dots(T.from); } return; }
  if (GOV.i < STEPS.length - 1 && !GOV.shut) { const from = GOV.i; dots(Math.min(STEPS.length - 1, from + (late > 0.6 ? 2 : 1))); GOV.trial = { down: true, late, from }; } else if (late > 0.5 && GOV.cap < E30) { GOV.cap = E30; GOV.skip = 12; }
}
// Before the start: what the heaviest pictures of the part take on this card (rehearse below), so that the sharpness is right
// from the first beat on and need not be changed in the middle of the song, which is felt
// (a quarter of the time is left over: a card that is not driven that hard runs slower, and for a while there is another part to be built beside the play)
const gauge = { load: 0, ms: 0, js: 0 };
// (tapped, or time to begin: nothing more is given to the card, and a weighing that was broken off says nothing)
async function weigh(b) {
  const gl = renderer.getContext(); let best = 1e9, js = 0; for (let n = 0; n < 2; n++) { draw(b, 0); await caughtUp(gl, cut); if (cut()) return; const t = performance.now(); for (let i = 0; i < 4; i++) draw(b, 0); const j = (performance.now() - t) / 4; await caughtUp(gl, cut); if (cut()) return; const ms = (performance.now() - t) / 4; if (ms < best) { best = ms; js = j; } if (best < 12) break; }
  if (best > gauge.ms) { gauge.ms = best; gauge.js = js; }
}
function suit() {
  if (!GOV.on || SET.quality !== 'auto' || gauge.ms < 12) return; const at = (i) => gauge.js + (gauge.ms - gauge.js) * (0.35 + 0.65 * STEPS[i] ** 2);      // (about a third of the card's work does not depend on the dots)
  let i = STEPS.findIndex((_, i) => at(i) < 12); if (i < 0 && at(STEPS.length - 1) > 17) { GOV.cap = E30; i = STEPS.findIndex((_, i) => at(i) < 28); } dots(i < 0 ? STEPS.length - 1 : i);
}
function freshRun() { GOV.shut = false; if (GOV.on && GOV.good >= 5 && GOV.i > GOV.top) { dots(GOV.i - 1); GOV.trial = { up: true }; } GOV.good = 0; GOV.ts.length = 0; GOV.skip = 40; }

// ---------------------------------------------------------------- the line
const LINE = lineMat(LEVEL.who || LEVEL.line), lineGroup = new THREE.Group(), live = piece(LINE); lineGroup.add(live); scene.add(lineGroup);
const tail = TAIL ? piece(LINE) : null; if (tail) { const a = posAt(START - TAIL), b = posAt(START); place(tail, a.x, a.z, b.x, b.z, yAt(START), false); lineGroup.add(tail); }
let bars = [];
function drawLine() {
  const L = R.steer.pts, n = L.length, h = R.head, on = !!tail && R.cp.b <= START; if (tail) tail.visible = on;
  while (bars.length < n - 1) { const i = bars.length, a = L[i], b = L[i + 1], m = piece(LINE); if (b.gap) m.visible = false; else place(m, a.x, a.z, b.x, b.z, a.y, (i > 0 || on) && !a.gap); lineGroup.add(m); bars.push(m); }
  const a = L[n - 1]; if (hopAt(R.beat) && R.alive) place(live, h.x, h.z, h.x, h.z, h.y); else place(live, a.x, a.z, h.x, h.z, a.y, (n > 1 || on) && !a.gap);
  LINE.userData.head.value.set(h.x, h.y + LINE_W / 2, h.z); if (R.alive && lineGroup.visible) skins.at(0, h.x, h.y, h.z, h.dir === 'A', lineColour(R.beat)); else skins.off(0);
}
// the other line (two.js), a hair higher, where they cross
const OTHER = OTHERS.map(L => { const m = lineMat(LEVEL.who || LEVEL.line, true), g = new THREE.Group(); g.visible = false; g.userData.keep = true; for (let i = 1; i < L.pts.length; i++) g.add(piece(m)); scene.add(g); return { ...L, g, m }; });
const skins = new Skins(scene, lineGroup, 1 + OTHER.length, LEVEL.who ? [LEVEL.who.a, LEVEL.who.b] : [LEVEL.line]);      // what the heads wear
function drawOther(b) {
  LINETURN.value = lineTurn(LEVEL.who, b);
  for (const [n, L] of OTHER.entries()) {
    const on = b > L.from && b < L.gone; if (L.g.visible !== on) L.g.visible = on; if (!on) { skins.off(n + 1); continue; } GHOST.value = L.k * clamp((b - L.from) / L.fade) * (1 - clamp((b - L.to - 0.2) / Math.max(0.1, L.gone - L.to - 0.2)));
    const now = L.stop && b > L.to - 0.8 ? L.to - 0.8 * Math.exp(-(b - L.to + 0.8) / 0.8) : Math.min(b, L.to);      // (stop: it slows down and rests so many metres before its last point, and what it has drawn stays lying there)
    for (let i = 0; i < L.g.children.length; i++) { const p = L.pts[i], q = L.pts[i + 1], m = L.g.children[i], e = Math.min(now, q.beat - (i === L.pts.length - 2 && L.stop ? L.stop / MPB : 0)); if (e <= p.beat || q.beat < (L.stop ? now : b) - 9) { m.visible = false; continue; } m.visible = true; const k = (e - p.beat) / (q.beat - p.beat); const x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k; place(m, p.x, p.z, x, z, 0.012, i > 0); m.scale.y += 0.012; L.m.userData.head.value.set(x, LINE_W / 2, z); skins.at(n + 1, x, 0, z, Math.abs(q.x - p.x) > Math.abs(q.z - p.z), lineColour(b) === LEVEL.who?.a ? LEVEL.who.b : LEVEL.who?.a ?? LEVEL.line, GHOST.value); }
  }
}
// a fall: the head breaks into a few small blocks of the line's own colour
function burst({ x, y, z }) {
  for (let i = 0; i < 14; i++) { const m = piece(LINE), s = 0.2 + Math.random() * 0.25, vx = (Math.random() - 0.5) * 9, vz = (Math.random() - 0.5) * 9, vy = 3 + Math.random() * 6; m.scale.setScalar(s); lineGroup.add(m);
    tween(1.1, k => { const t = k * 1.1; m.position.set(x + vx * t, Math.max(s / 2, y + LINE_W / 2 + vy * t - 9.8 * t * t), z + vz * t); m.rotation.x = t * 6; if (k >= 1) lineGroup.remove(m); }); }
}
const guide = new Guide(scene, P, yAt, LINE_W), CLEAN = 0.06 / SPB;      // the guide line (settings; ?guide in the address): engine/guide.js. A corner within CLEAN of its beat lights the yellow square

// ---------------------------------------------------------------- the run
const music = new Music({ mute: MUTE }), judge = new Judge(WINDOW, SPB), world = new World(scene, PLACES, { low: low() }); if (!low()) sunShadow(renderer, world.sun); const unready = new Unready(renderer, scene, () => ahead); kinds(renderer); if (!Q.has('dots')) cutByCard(renderer); let state = 'load', since = 0, rewind, culler, stream, R, holdAt = AT, fails = 0, busy = null, holdB = null;
// (the card's programs, translated while the level is built: engine/early.js)
const ahead = Q.has('late') || Q.has('debug') || low() ? null : early(renderer.getContext(), Q.has('record') ? null : new URL('programs.json', document.baseURI), () => LOOKCFG.phone ? cutting() ? 'cut' : 'dots' : 'pc', { first: UNTIL < END, start: START1, none: SINCE !== null, many: coarse ? 6 : clamp((navigator.hardwareConcurrency || 8) - 4, 6, 12), ...far && { done: () => far.say('fed'), ...BEHIND && { turn: () => new Promise(r => far.on('feed', r)), kind: async (many) => { if (!played || hurried) { ahead.each = Infinity; return many; } await calm(); await new Promise(r => setTimeout(r, 40)); ahead.each = !coarse && (navigator.hardwareConcurrency || 2) >= 8 ? 2 : 1; return coarse ? 2 : 4; } } } });
const SAVES = [...(CHART.saves || CHART.checkpoints || []).map(s => ({ ...s })), ...(CHART.crowns || []).map(c => ({ ...c, crown: true }))].sort((a, b) => a.beat - b.beat);
// cp: where to start from: { b, own, crowns, gems } (own: from this beat on the player plays): what had been taken by then stays taken
let opened = false;      // (what comes before the song is seen once: after a fall one starts at the song)
const fresh = () => ({ b: AT !== null ? Math.max(OPEN, AT - 8) : FROM === OPEN && opened ? START : FROM, crowns: 0, gems: 0, first: true });
// (where this one begins: at the song's beginning, or, of a later stretch, at the place that was asked for)
const origin = () => SINCE !== null ? { b: SINCE, own: SINCE + 4, crowns: 0, gems: 0, jump: true } : fresh();
function newRun(cp) {
  R = { cp, steer: new Steer(Math.max(START, cp.b)), head: {}, beat: cp.b, alive: true, hop: 0, auto: false, crowns: cp.crowns, gems: cp.gems, save: SAVES.findIndex(s => s.beat > cp.b), last: null, tapped: -1e9, own: cp.own ?? -1e9, revived: !cp.first, jump: !!cp.jump };
  if (R.save < 0) R.save = SAVES.length; while (R.hop < HOPS.length && HOPS[R.hop].b <= cp.b) R.hop++;
  for (const c of [...lineGroup.children]) if (c !== live && c !== tail) lineGroup.remove(c); bars = []; R.steer.head(Math.max(START, cp.b), R.head);
}
// Back to a starting point, without building again (engine/rewind.js): a blink. All of it behind the result card
function reset(cp) {
  stopTweens(); for (const _ of rewind.back()); culler.back(); newRun(cp); if (cp.b > START) world.skipTo(cp.b);
  C.f = null; for (let i = 0; i < 2; i++) { world.update(cp.b, 0, R.head); aim(cp.b, 1); } culler.again(); stream.back(cp.b); stream.floor = cp.b; renderer.shadowMap.needsUpdate = true;
}
// Played as one film, the page around this one (../index.html) carries the player from chapter to chapter; alone, nobody answers
const film = (what, ...a) => { try { if (parent !== window && parent.film) { return parent.film[what](...a) || true; } } catch { /* somebody else's page */ } return false; };
const set = (s) => { state = s; since = performance.now(); if (far) told(); };
// After a fall the screen stays where it was: the place to go on from is put together behind the kept picture, which gives way
// to it, softly, only when the player asks to go on
const acts = new Acts(CHART.asks, SPB), ACTS = WATCH && acts.list.length && AT === null;      // (what the player does by hand in a quiet passage: engine/acts.js)
const SCORE = CHART.score, CUTB = SCORE ? (acts.list.find(a => a.cut) || { beat: 1e9 }).beat : 1e9; let cutNow = false; if (SCORE && SCORE.file && !MUTE) music.bed(SCORE.file);      // ("score": { file, beat }: comes in at that beat and breaks off with the tap of the ask that says "cut": true)
let held = false, veil = 0, still = 0;
const hold = () => { if (!held && state !== 'load' && (!BEHIND || drawn)) { post.keep(); held = true; still = 0; } }, release = () => { if (held) { held = false; veil = 1; } };
function lift(dt) { if (veil <= 0) return; veil = Math.max(0, veil - dt / 0.35); if (veil > 0) post.show(post.kept, veil * veil * (3 - 2 * veil)); else post.drop(); }
// Auto play switched on, off or to another speed, also in the middle of the song. A line that has left the way is put back on it
function auto() {
  if (SET.auto && R && R.alive && R.steer.free && (state === 'play' || state === 'pause')) { const { last, crowns, gems, revived, jump } = R, h = holdB; hold(); reset({ b: R.beat, crowns, gems, first: !revived, jump }); R.last = last; holdB = h; release(); }
  music.setRate(SET.auto || 1);
}
async function play() { film('playing'); set('starting'); holdB = null; acts.back(R.cp.b); ui.show('play'); if (far) await shown(); await music.start(R.cp.b); set('play'); }
// Sound, line and picture begin together: a slow card that still has work before it gets through that first, or the first beats would be heard over a picture that stands still. (ten seconds at the most; a quick one has nothing to wait for)
// (tapped before the heavy pictures could be weighed: then what the opening picture took says how many dots a slow card can manage. It is weighed while it stands there, before the tap (load); if there was
// no time for that either, now, for a second at the most; and if that is not enough, govern finds out in play)
async function glance(stop) {
  const gl = renderer.getContext(); for (let k = 0; k < 3 && !stop(); k++) { const n = performance.now(); draw(R.cp.b, 0); const js = performance.now() - n; await caughtUp(gl, stop); if (stop()) return; const ms = performance.now() - n; if (!gauge.first || ms < gauge.first.ms) gauge.first = { ms, js }; if (ms < 12 || k && ms > 200) return; }
}
// (drew: where the opening picture alone took longer than a second and a half, weighing after the tap would keep the player waiting for seconds: there govern() finds the sharpness in play)
async function shown() {
  let t = performance.now(); await caughtUp(renderer.getContext(), () => performance.now() - t > 10000); if (!GOV.on || SET.quality !== 'auto' || gauge.ms) return;
  t = performance.now(); if (!gauge.first && !(gauge.drew > 1500)) await glance(() => performance.now() - t > 1000); if (gauge.first) { gauge.ms = gauge.first.ms; gauge.js = gauge.first.js; suit(); }
}
function pause(card = true) { if (state !== 'play') return; ui.stopped(Math.round(pctAt(R.beat))); film('paused'); holdB = R.beat; music.stop(0.12); set('pause'); if (!card) return; ui.pauseAt(Math.round(pctAt(R.beat))); ui.show('pause'); }
async function resume() { if (state !== 'pause') return; if (R.moved) { R.moved = false; freshRun(); return play(); } const b = holdB; set('starting'); ui.show('play'); acts.back(b); await music.start(b - 2); holdB = b; set('play'); }     // (the music comes in two beats early, the line waits for its place)
function fall() {
  if (!R.alive) return; R.alive = false; fails++; music.stop(0.6, true); burst(R.head); set('dead'); const pct = Math.floor(pctAt(R.beat)), run = R; ui.stopped(pct);
  busy = new Promise(done => setTimeout(() => { if (R !== run) return done(); result(pct, false); setTimeout(() => { if (R === run && state === 'card') { hold(); reset(run.last || fresh()); } done(); }, 350); }, 700));
}
// how it went; why: what the card says at the end of the song. Perfect: in one go from the beginning, with every gem and crown
const tally = (pct, end) => {
  const all = (CHART.gems || []).length, why = R.auto ? 'demoDone' : R.jump || R.revived || R.gems < all ? 'done' : 'perfect';
  return { pct, end, crowns: R.crowns, gems: R.gems, allGems: all, why, perfect: end && why === 'perfect', revive: !!(R.last && !end), auto: R.auto, jump: R.jump };
};
function result(pct, end) { const r = tally(pct, end); set('card'); R.next = end ? fresh() : R.last || fresh(); ui.card(r); if (r.perfect) film('fest', +LEVEL.id.slice(-1) || 1); if (end) ui.stopped(0); }
async function begin(cp) { if (state === 'starting') return; if (far && cp.b < BASE - 0.01 && SINCE !== null) { back('again'); return; } if (busy) { const w = busy; busy = null; set('starting'); await w; } if (R.cp !== cp || R.beat !== cp.b || !R.alive) { hold(); reset(cp); } release(); freshRun(); play(); }
// To any place of the song (title, pause): the nearest stretch of the way that runs straight for a while, and a short run-up to
// it that plays itself. What stands there is the same as for someone who came all the way (reset). It is a run of its own: no best, not perfect
function straight(b) { let best = null, m = 1e9; for (let i = 0; i < LASTC; i++) { const q = P[i], n = P[i + 1], gap = n.beat - q.beat, at = q.beat + Math.min(gap / 2, 1.2), d = Math.abs(at - b) + 6 * Math.max(0, 0.9 - gap); if (d < m && at > START + 4 && !hopAt(at) && !hopAt(at - 4)) { m = d; best = at; } } return best; }
function beatOf(pct) { let a = START, z = END; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (pctAt(m) < pct) a = m; else z = m; } return a; }
function jump(pct) {
  if (state !== 'title' && state !== 'pause') return Math.round(pctAt(R.beat)); const to = pct > 0 ? straight(beatOf(pct)) : null, cp = to === null ? fresh() : { b: to - 4, own: to, crowns: 0, gems: 0, jump: true };
  hold(); reset(cp); if (cp.jump) R.last = cp; release(); if (state === 'pause') { holdB = null; R.moved = true; } C.f = null; return to === null ? 0 : Math.max(1, Math.min(99, Math.round(pctAt(to))));
}
let soon = null;
// From the settings and the title: there, and at once on from there. of: which chapter of the film (0: the whole of it; null: this one)
function leap(pct, of) {
  if (state === 'load') { if (of === null || film('leap', of, pct) === 'here') { soon = pct; ui.show('title'); } return; }      // (chosen while it is being built: it begins there)
  if (state === 'card' || state === 'end') set('title'); if (state !== 'title' && state !== 'pause' || of !== null && film('leap', of, pct) !== 'here') return; const was = state;
  if (WATCH) { hold(); reset(pct > 0 ? { b: beatOf(pct), crowns: 0, gems: 0, jump: true } : fresh()); release(); if (R.cp.jump) R.last = R.cp; holdB = null; } else jump(pct);
  if (was === 'title') begin(R.cp); else { R.moved = true; resume(); }
}
const again = () => begin(fresh()); globalThis.__again = again; const next = () => begin(R.next || R.last || R.cp);
function skip() { if (state === 'play' && R.beat < START) { opened = true; begin(fresh()); return; } if (WATCH && state === 'play' && !R.ended) { R.ended = R.told = true; music.stop(0.4); set('end'); over = true; } }      // (a quiet passage: straight on to the next song)
// The bar at the lower edge, for looking anything over: while it is dragged the picture follows, let go, everything goes on from
// exactly there. For someone who plays by hand the first beats, up to a straight stretch, play themselves
let seekAt = 0;
function scrub(b, done) {
  if (state === 'load' || state === 'starting' || state === 'title') return; if (state !== 'scrub') { music.stop(0.08); if (held) release(); veil = 0; post.drop(); busy = null; set('scrub'); ui.show('play'); }
  const now = performance.now(); if (!done && now - seekAt < 160) return; seekAt = now; b = Math.min(END - 0.5, Math.max(BASE, b)); const own = SET.auto || WATCH || b < START ? undefined : straight(b + 3);
  reset({ b, own: own === null ? undefined : own, crowns: 0, gems: 0, jump: true }); if (b < START) opened = false; R.last = R.cp; if (done) { freshRun(); play(); }
}
function home() { if (far && SINCE !== null) { back('home'); return; } music.stop(0.3); opened = false; hold(); reset(fresh()); release(); set('title'); ui.show('title'); film('home'); }

// ---------------------------------------------------------------- the tap
// A tap is judged at the moment the finger came down (the event's own time), against what was heard then, not at the next
// frame. It turns the line there and then, early or late: see engine/steer.js
function tapAt(bt) {
  if (!R.alive || bt < START || hopAt(bt) || bt < R.own - WINDOW || (bt - R.tapped) * SPB < TWICE) return; const S = R.steer, c = P[S.next]; R.tapped = bt;
  if (!S.free && S.next <= LASTC && judge.hit(bt, c.beat)) { judge.learn(bt, c.beat); turn(bt); return; }
  if (!S.free && S.next > LASTC) return;            // the last corner is behind it: what is left plays by itself, a slip of the finger does nothing
  if (S.free) {                                      // beside the way: a tap that turns it the way the route goes there puts it back on it
    let n = 1; while (n <= LASTC && P[n].beat <= bt) n++; const h = S.head(bt, {}), dir = flip(h.dir); if (P[n - 1].dir !== dir && n <= LASTC && P[n].beat - bt <= WINDOW) n++;      // (or a little before the next corner)
    if (P[n - 1].dir === dir && Math.abs(h.y - yAt(bt)) < 0.3 && distToPath(h.x, h.z, bt - 6, bt + 6) <= BACK) { S.join(bt, n); return; }
  }
  S.leave(bt, true);
}
function turn(b) { const k = R.steer.turn(b), p = R.steer.pts.at(-1); world.tap(k); skins.tap(); guide.hit(k, p.x, p.y, p.z, Math.abs(b - P[k].beat) < CLEAN); }
function stepLine(b) {
  if (b < START) { R.beat = b; return; } opened = true;      // (before the song: pictures only)
  const S = R.steer, x0 = R.head.x, z0 = R.head.z, b0 = R.beat; if (!R.alive) return;
  while (R.hop < HOPS.length && HOPS[R.hop].a <= b) { const h = HOPS[R.hop]; if (!R.up) { S.bend(h.a, false); R.up = true; } if (h.b > b) break; S.bend(h.b, true); skins.tap(); R.up = false; R.hop++; }
  const self = SET.auto || WATCH || CURTAIN.down; if (SET.auto) R.auto = true; if (self || b < R.own + 1) while (S.next <= LASTC && P[S.next].beat <= b && (self || P[S.next].beat < R.own - 1e-3)) turn(P[S.next].beat);      // (after a revive the run-up plays itself)
  if (!self && !S.free && S.next <= LASTC && judge.over(b, P[S.next].beat, GRACE)) S.leave(P[S.next].beat, false);
  S.head(b, R.head); R.beat = b; const h = R.head; if (self || b > END) return;
  const c = S.pts.at(-1), round = c.b > b0 && c.b < b, at = S.free ? h : c;      // (since the last picture it may have come round a corner. at: on its way a line is as far off as its last corner was; a tap may still come)
  if (distToPath(at.x, at.z) > STRAY || (!hopAt(b) && (round ? world.hits(x0, z0, c.x, c.z, b) || world.hits(c.x, c.z, h.x, h.z, b) : world.hits(x0, z0, h.x, h.z, b)))) fall();
}
// what a revive starts with: what was taken before the beat it goes back to; the rest stands there again
const taken = (list, had, to) => had + (list || []).filter(q => q.beat > R.cp.b && q.beat <= to).length;
// alive and past its beat: that is all a gem, a crown or a save point asks for
function collect(b) {
  for (const g of world.gems.pass(b)) { R.gems++; world.pickups.gem(g); } for (const c of world.crowns.pass(b)) { R.crowns++; world.pickups.crown(c); }
  while (R.save < SAVES.length && SAVES[R.save].beat <= b) { const s = SAVES[R.save++]; R.last = { jump: R.jump, b: s.respawn_beat, own: s.beat, crowns: taken(CHART.crowns, R.cp.crowns, s.respawn_beat), gems: taken(CHART.gems, R.cp.gems, s.respawn_beat) }; stream.floor = s.respawn_beat; }
}

// ---------------------------------------------------------------- the camera (engine/camera.js says where)
const C = { f: null, y: 0, hero: 1, pose: { p: [0, 0, 0], t: [0, 0, 0], fov: 44 }, over: null }, _f = {};
function aim(b, dt) {
  const tall = innerHeight > innerWidth, o = C.pose; o.far = 0; focusAt(b, tall, _f); if (!C.f) { C.f = { ..._f }; C.y = R.head.y || 0; }
  if (R.alive) { C.f.x = _f.x; C.f.z = _f.z; } else { const k = 1 - Math.exp(-dt * 2), s = 2.4; C.f.x += (R.head.x + s - C.f.x) * k; C.f.z += (R.head.z + s - C.f.z) * k; }
  C.y += ((hopAt(b) ? C.y : R.head.y || 0) - C.y) * (1 - Math.exp(-dt * 6)); poseAt(C.f, C.y, b, tall, o);
  C.hero = heroAt(b); if (C.hero > 0) { const t = SET.calm ? 0 : performance.now() / 1000; heroPose(o, b, tall, [Math.sin(t * 0.23) * 0.2, Math.sin(t * 0.17) * 0.1, Math.cos(t * 0.2) * 0.25]); } leadPose(o, b, tall);
  let fov = o.fov + (state === 'play' && !SET.calm && AT === null ? breath(b, BAR) : 0); const v = C.over; if (v) { o.p = [...v.pos]; o.t = [...v.look]; fov = v.fov || fov; }
  const far = o.far || (b < START ? 2600 : 1000);      // (before the song one may look down from the clouds; LEVEL.lead may ask for more)
  cam.position.fromArray(o.p); cam.lookAt(...o.t); if (Math.abs(cam.fov - fov) > 0.005 || cam.far !== far) { cam.fov = fov; cam.far = far; cam.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- the frame
let actsAt = 0, actB = 0, over = false, seen = performance.now(), fpsN = 0, fpsT = 0, fps = 0; const sunV = new THREE.Vector3();
const beatNow = (now) => { let b = music.beatAt(now) - music.latency * music.rate / SPB; if (ACTS && holdB === null && !checking && b > R.cp.b) { if (now !== actsAt) { actsAt = now; actB = acts.at(b, !!SET.auto); } return Math.max(R.cp.b, actB); } if (holdB !== null) { if (b < holdB) return holdB; holdB = null; } b = Math.max(R.cp.b, b); return holdAt !== null ? Math.min(b, holdAt) : b; };
function draw(b, dt) {
  bar.at(b); const L = world.look; L.instead = world.instead; L.vig = 0.24; L.fail = 0; L.grade = GRADE.k; L.gradeS = GRADE.shade; L.gradeL = GRADE.light; L.leak = GRADE.leak; L.leakC = GRADE.leakC; L.grain = 0.004; L.rush = rushAt(b);
  cam.updateMatrixWorld(); sunV.set(world.sunX, 34, world.sunZ).transformDirection(cam.matrixWorldInverse); const l = Math.hypot(sunV.x, sunV.y) || 1; L.leakD = _leak.set(sunV.x / l, sunV.y / l, world.st.t);      // (which side of the picture the sun is on)
  renderer.shadowMap.needsUpdate = culler.shadowNow = true; for (const f of world.pre) f(renderer, cam, scene); culler.lines = LOOKCFG.phone ? 0 : canvas.height; culler.begin(cam); try { post.render(scene, cam, L); } finally { culler.end(); }
}
const _leak = new THREE.Vector3(), RUSH = LEVEL.rush || [], ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, rushAt = (b) => { let k = 0; for (const [a, z, s, up = 0.8, down = 0.8] of RUSH) k = Math.max(k, s * ease((b - a) / up) * ease((z - b) / down)); return k; };      // (LEVEL.rush: [[from beat, to beat, how much, how long it takes to come, to go]]: great speed, the sides drawn out)
// was there anything to tap while the page was away? (a slow first picture, before the first tap of a song, stops nobody)
const missed = (now) => { const b = beatNow(now) + 0.3; return b - R.beat > 8 || TAPS.some(t => t.beat > R.beat - 0.3 && t.beat < b); };
// blind: everything goes on, but nothing is drawn (the check, between two pictures)
function frame(now, blind = false) {
  if (!due(now)) return; const gap = now - seen; seen = now; const dt = Math.min(0.1, Math.max(0, gap / 1000)) * music.rate; fpsN++; if (now - fpsT > 1000) { fps = fpsN * 1000 / (now - fpsT); fpsN = 0; fpsT = now; }
  if (state === 'load') return; if (held) { if (still++ < 4 || still % 30 === 0) post.show(post.kept); return; }      // (fallen: nothing moves, and the device rests)
  if (state === 'play' && gap > 700 && !SET.auto && !WATCH && missed(now)) { const here = !document.hidden && document.hasFocus(); pause(!here); if (here) resume(); return; }                // (the page was away: nobody can have played that. If only the device stood still for a moment, it goes on by itself from where the picture stopped)
  music.sync(now); let b = R.beat; if (state === 'play') { b = beatNow(now); if (b >= UNTIL && R.alive) { pause(false); if (far) far.say('wait'); return; } stepLine(b); if (R.alive) collect(b); if (b >= END && R.alive && !R.ended) { R.ended = true; if (!WATCH) music.stop(3 * SPB + 2.5); set('end'); if (LEVEL.hers && !R.jump) met(); } }
  else if (state === 'end') { if (!R.told && beatNow(now) >= END + 3) { R.told = true; over = true; }      // (the last picture is the player's for a moment, then come the numbers)
    b = Math.min(END + 9, Math.max(R.beat, beatNow(now))); R.steer.head(b, R.head); R.beat = b; }
  lineGroup.visible = b >= START && !(LEVEL.unseen && LEVEL.unseen(b));      // (level.js unseen(b): whoever we are with cannot see this line now)
  if (state !== 'pause') { LOOK.uLkHead.value.set(R.head.x, R.head.z); LOOK.uLkLine.value.set(lineColour(b)); world.update(b, dt, R.head); tick(dt); }
  if (ACTS) ui.ask(state === 'play' && acts.long); ui.passing(state === 'play' && (WATCH || b < START)); if (SCORE) { if (b < CUTB - 3) cutNow = false; music.score(state === 'play' && b >= SCORE.beat && b < CUTB && !cutNow ? (b - SCORE.beat) * SPB : null); } music.ambient(state === 'play' ? b : null); if (LEVEL.says) ui.say(state === 'play' ? (LEVEL.says.find(q => b >= q[0] && b < q[1]) || [])[2] || null : null);
  guide.update(b, (SET.guide || GUIDE) && state !== 'title', dt, R.head);
  SKINU.uSkP.value.x += dt; drawLine(); drawOther(b); aim(b, dt); if (!blind) draw(b, dt); lift(dt); if (over) { over = false; if (!WATCH && !R.jump && !R.auto) ui.stopped(0); const sum = tally(100, true); if (sum.perfect) save('perfect', true); if (!film('next', canvas, { ...sum, watch: WATCH, part: R.jump, all: sum.allGems, falls: fails, word: ui.verdict(sum), marks: (CHART.crowns || []).map(c => pctAt(c.beat)) })) { result(100, true); set('end'); } }      // (now, while the picture is still there to be kept)
  guide.look(renderer, post, cam, now, R.head); stream.tick(b); govern(gap); if (unready.on && known && (fpsN & 15) === 0 && !(ahead ? ahead.pending().size : unready.left)) { unready.on = false; if (ahead) ahead.settle(); } unready.left = 0;
}

let hidden = 0;      // (goes along unseen, two/shell.js: every third picture is enough then, or the one that is seen comes late)
const turning = (now) => { if (checking || asleep) return; requestAnimationFrame(turning); if (hidden && hidden++ % 3) return; if (far && turnedAt && now - turnedAt > turned.T * 1.6 + 1) late++; turnedAt = now; frame(now); if (far) told(true); else if (R) reel(R.beat, state, music.rate); };
let turnedAt = 0, late = 0;      // (how many turns of the screen were missed: too many, and what is built beside this one must wait, two/shell.js)
// the check takes the clock over and never makes a sound; in the film the next chapter goes on with it
let checking = false;
async function inspect() {
  if (checking || state !== 'title') return; checking = true; GOV.on = false; GOV.cap = 0; music.mute = true; music.ctx = music.buffer = null; SET.auto = 1; music.setRate(1);
  const { check, report } = await import('./engine/check.js'), r = await check(window.__review, num('check') || 1, Q.has('span') ? Q.get('span').split(',').map(Number) : []), all = film('checked', r); if (all !== 'on') report(Array.isArray(all) ? all : [r]);
}

// ---------------------------------------------------------------- hands
// A tap anywhere starts the level and turns the line. After a pause, a fall or the end only the buttons (or their keys) go on:
// a hand that is still tapping must not decide that.
const when = (t) => tapAt(music.beatAt(t) - music.latency / SPB);
function press(e, key = false) {
  if (state === 'play') { if (ACTS && acts.tap()) { ui.ask(false); if (SCORE && CUTB - R.beat < 1.5) { cutNow = true; music.score(null); } } if (WATCH || R.beat < START) return; if (SET.auto) pause(); else when(e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 500 ? e.timeStamp : performance.now()); return; }
  if (ui.at() === 'settings') return; if (state === 'title') begin(R.cp); else if (!key || ui.look(false)) return; else if (state === 'card' && performance.now() - since > 250) next(); else if (state === 'end' && R.told && performance.now() - since > 1200) again();
}
const bar = ui.bar(OPEN, END, secAt, scrub, (on) => film(on ? 'title' : state === 'play' ? 'playing' : 'paused'));
addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('button, input, a, #sheet, #bar')) return; if (bar.edge(e)) return; if (e.pointerType === 'mouse' && e.button) return; press(e); });
const typing = (e) => {
  if (e.repeat) return; const k = e.code; if (k === 'Escape' || k === 'KeyP') { if (ui.at() === 'settings') document.getElementById('sBack').click(); else if (state === 'play') pause(); else if (state === 'pause' && !ui.look(false)) resume(); return; }
  if (k === 'KeyA' && !e.ctrlKey && !e.metaKey) { ui.setAuto(SET.auto ? 0 : 1); return; } if (SET.auto && state === 'play' && (k === 'ArrowLeft' || k === 'ArrowRight')) { const i = ui.SPEEDS.indexOf(SET.auto) + (k === 'ArrowRight' ? 1 : -1); if (ui.SPEEDS[i]) ui.setAuto(ui.SPEEDS[i]); return; }      // (A: auto play; left and right: slower and faster)
  if (k === 'KeyF' || k === 'Space' || k === 'ArrowUp' || (k === 'Enter' && document.activeElement === document.body)) { if (k === 'Space' && document.activeElement !== document.body && state !== 'play') return; e.preventDefault(); press(e, true); }
}; addEventListener('keydown', typing);
let typed = ''; addEventListener('keydown', (e) => { typed = (typed + e.key).slice(-5); if (typed === 'check') inspect(); });
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { if (!SET.auto) setTimeout(() => { if (!document.hasFocus()) pause(); }, 120); }); addEventListener('pagehide', () => { pause(); music.stop(0.05); music.score(null); music.ambient(null); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', resize);

// ---------------------------------------------------------------- loading
const mark = (n) => performance.mark('load ' + n);      // (tools/load.cjs reads the marks)
// How much of a part may lie on the graphics card at once, in bytes. A computer takes all of it before the start; so does a
// large phone, nearly; a browser that does not say how much memory there is (an iPhone) is taken for a small one
const ROOM = coarse ? (navigator.deviceMemory >= 8 ? 480e6 : 200e6) : (navigator.deviceMemory || 8) >= 8 ? 1.5e9 : 450e6;
const REHEARSE = Q.has('rehearse') || !(Q.has('fixed') || Q.has('check') || AT !== null || Q.has('debug')), STRIDE = 0.25;      // (the tools look at single pictures, and the check wants a first run that is one)
const progress = new Progress(['build', 'pack', 'programs', 'send', 'warm', 'rehearse', 'fill'], ui.loading, START1 ? 'Start' : SINCE !== null ? 'Far' : UNTIL < END ? 'First' : BEHIND ? 'Behind' : '');
// The whole part once, before anybody sees it, in strides of a quarter of a beat (engine/rehearse.js). Then all of it goes back to where it was
// When a thing is first seen is not known from where it stands (the camera flies in, turns, a place opens): so the first forty beats are laid out once, nothing drawn, and written down which
// beat each material is first seen at. What is needed first is translated first (early.js, order) and drawn first (warm.js). Two thousandths of a second for each of thirty looks
const SEEN = { first: new Map(), upto: -Infinity };
// (from: the same for one that takes over at that beat: what is seen from there on)
function foresee(from = BASE) {
  const was = opened, to = from === BASE ? START + 40 : from + 24; if (from === BASE) newRun({ b: BASE, crowns: 0, gems: 0, first: true }); else reset({ b: from, crowns: 0, gems: 0 }); CURTAIN.down = true; const t = performance.now(), dt = secAt(BASE + 1.5) - secAt(BASE);
  for (let b = from === BASE ? BASE : from + 0.5; b < to; b += 1.5) {
    stepLine(b); collect(b); lineGroup.visible = b >= START; LOOK.uLkHead.value.set(R.head.x, R.head.z); LOOK.uLkLine.value.set(lineColour(b)); world.update(b, dt, R.head); tick(dt); aim(b, dt);
    culler.shadowNow = true; culler.begin(cam); try { for (const c of culler.root.children) c.traverse(o => { if (o.visible) for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) if (!SEEN.first.has(m)) SEEN.first.set(m, b - 1.5); }); } finally { culler.end(); }
    SEEN.upto = b; if (performance.now() - t > 400) break;
  }
  CURTAIN.down = false; opened = was; reset(origin()); mark('foreseen');
}
async function rehearse(T, onStep) {
  const gl = renderer.getContext(), was = opened, from = R.cp.b, to = Math.min(END + 6, UNTIL); newRun({ b: BASE, crowns: 0, gems: 0, first: true }); if (BASE > START) world.skipTo(BASE); let t = performance.now(), slow = t, shed = 0, js = 0; const t0 = t; culler.lines = LOOKCFG.phone ? 0 : canvas.height; CURTAIN.down = true;
  // (the strides that bring something new, engine/early.js; not known: all are looked at. sure: not a letter has been changed since they were written down, and this screen is no wider
  // than that one was: then these alone, in that one's view, and a phone need not look for its shapes either)
  const news = ahead && ahead.news, sure = !!news && SINCE === null && !!news.view && ahead.sure() && (innerHeight > innerWidth) === LOOKCFG.phone && cam.aspect <= news.view * 1.02, told = sure && LOOKCFG.phone ? stream.told(news.used) : null;
  const known = news && new Set(LOOKCFG.phone && (stream.whole || told) ? news.kinds : [...news.kinds, ...news.shapes]); let i = Math.round((BASE - OPEN) / STRIDE) - 1; if (sure) { cam.aspect = news.view; cam.updateProjectionMatrix(); }
  for (let b = BASE; b < to; b += STRIDE) { if (cut()) { T.cut = true; break; } i++; const look = !known || !sure && i % (SINCE !== null ? 2 : 4) === 0 || known.has(i);
    const dt = secAt(b + STRIDE) - secAt(b); if (b < END) { stepLine(b); collect(b); } else { R.steer.head(b, R.head); R.beat = b; }
    lineGroup.visible = b >= START; LOOK.uLkHead.value.set(R.head.x, R.head.z); LOOK.uLkLine.value.set(lineColour(b)); world.update(b, dt, R.head); tick(dt); guide.update(b, SET.guide || GUIDE, dt, R.head); if (look) { drawLine(); drawOther(b); aim(b, dt); const { made, kinds } = T;
    if (world.instead) draw(b, dt); else T.picture(scene, cam, culler, world.pre); T.note(i, made, kinds); }
    const load = look ? T.tris + T.calls * 600 : 0; if (BEHIND) gauge.most = Math.max(gauge.most || 0, load); else if (GOV.on && !document.hidden && load > Math.max(4e5, gauge.load * 1.2)) { gauge.load = load; await weigh(b); }
    if (!stream.whole && b > shed) { shed = b + 4; stream.shed(b, from); }
    const now = performance.now(); if (now - t > (BEHIND && !alone ? 8 : 24)) { js += now - t; onStep((b - BASE) / (to - BASE)); if (now - slow > 400) { await caughtUp(gl, cut); slow = performance.now(); } else await rest(); t = performance.now(); }
  }
  CURTAIN.down = false; if (Q.has('record')) { T.news.view = cam.aspect; T.news.used = stream.tell(T.used, T.worn); } if (ahead) ahead.heard(T.news); opened = was; await caughtUp(gl, cut); T.took = { script: Math.round(js), all: Math.round(performance.now() - t0), made: T.made, sure, cut: !!T.cut }; return told;
}
// FIRST: how much of the song is there to be before it begins. All that was planned (tools/first.cjs), or, on a quick device, less: as soon as what stands plays longer
// than the one after it still needs by the look of it, and a good deal over, for a guess may be wrong and a stop in the middle of the song is the last thing anybody wants
// The very beginning (START1): one place at the least, and more, up to the beat that was planned, while it is early enough.
// Jerry, 12-30: at most TEN SECONDS from the tap to the opening picture, ready or not; it stands there until the player taps once more, and until then everything goes on being got ready, first of all what
// the opening needs. So first the opening picture is drawn (load, the first picture), with what is seen in it; when all the rest is done too, or it is time, the page takes its waiting screen away ('stands').
// Whoever taps before all is done is not kept waiting: what is missing is done while the song plays. Programs that are not translated leave their things out of the picture until they are (unready.js), shapes
// and pictures go over as the line comes near them (stream.js), and what the rehearsal has not come to is met for the first time in play.
// waited: since the song was chosen, in ms (0: the menu is still open; null: nobody waits for this one). gone: the player has tapped. hurried: this one is built behind another whose end is near. cut(): time to go on with what there is
// JOINT: where the one that is played now ends. One built behind it is asked for nothing before that place: so what is seen from there on is translated and drawn first
const JOINT = BEHIND && far && far.given.joint ? Math.max(OPEN, far.given.joint - 4) : null;
const STANDS = 9000, given0 = far && far.given.waits !== null ? Math.max(0, far.given.chosen - far.given.waits) : 0; let tapped = far && far.given.waits !== null ? performance.now() - far.given.waits : null, hurried = 0, hurryAt = OPEN, gone = false, leapt = false, stood = 0, translated = false, behindhand = false, nearby = 0; const waited = () => far ? tapped === null ? 0 : performance.now() - tapped : inPage(), 
  // (hurried: what is needed first comes first, but all of it is done: what is left out is met for the first time in play, one stutter at every scene, and one longer stop is better than many. The song that stands still
  // waits for it, five seconds at the most, and less when all that is seen in the next beats has been drawn (nearby); and where not even the programs are translated fourteen seconds before the end of the beginning, a slow device, it is cut short at once, or the stop would last a minute. What is left out there is done in play, warmLater. Who has leapt to a place waits already, and goes on as soon as it can be shown)
  pressed = () => hurried > 0 && (leapt || behindhand || stood > 0 && performance.now() - stood > (nearby === 2 ? 0 : nearby ? 1500 : 5000)), cut = () => gone || pressed() || !PICTURE && waited() > (far ? STANDS : 25000) && !PATIENT;
// (in the page itself, where no helper can be had: all of it has to be built before anything can be seen. But then what is left is not gone on with for ever)
const PATIENT = ['record', 'rehearse', 'fixed', 'check', 'at', 'debug'].some(k => Q.has(k)), inPage = () => { let t; try { t = parent === window ? undefined : parent.tapped; } catch { /* in a page of another address */ } return t === 0 ? 0 : performance.now() - (t ? t - performance.timeOrigin : 0); };
if (far) { far.on('tapped', ({ ms }) => { if (tapped === null) tapped = performance.now() - ms; }); far.on('hurry', ({ b, leap }) => { leapt = !!leap; if (!hurried) { behindhand = !translated; hurried = performance.now(); hurryAt = b; if (ahead && stream && stream.pics) ahead.order(needed(b)); } }); { const t = setInterval(() => { if (R && state !== 'load') clearInterval(t); else far.say('beat'); }, 1000); } }      // (beat: it is alive)
// which program is needed first, from beat b on: the line and the sky, then thing by thing as the line comes to it, the large ones first; last of all what lies behind it
function needed(b) {
  const by = new Map(), prop = renderer.properties, note = (o, r) => o.traverse(q => { for (const m of [].concat(q.material || [], q.customDepthMaterial || [])) { const P = prop.has(m) && prop.get(m).programs; if (P) for (const p of P.values()) { const e = r > -1e5 && SEEN.upto > -1e9 ? SEEN.first.get(m) ?? Math.max(r, SEEN.upto) : r, was = by.get(p.program); if (was === undefined || e < was) by.set(p.program, e); } } });
  for (const c of scene.children) if (c !== world.root) note(c, -1e6); for (const a of world.aside()) a.scene.traverse(o => note(o, -1e6)); for (const it of stream.items) note(it.q.o, (it.b1 < b - 4 ? 1e6 : 0) + Math.max(b, it.b0) - Math.min(500, it.q.r) / 1000); return (p) => by.get(p) ?? 1e9;
}
const whenOf = (rank) => (o) => { const prop = renderer.properties; let r = -1e9; for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) { const P = prop.has(m) && prop.get(m).programs; if (P) for (const p of P.values()) r = Math.max(r, rank(p.program)); } return r; };
// what is still to be drawn for the first time (engine/warm.js): one thing after every fourth picture that came in time, those that come up in the next ten beats; the others now and then, for each may cost a picture
let onward = null;      // (one that takes over from another: when it has, adopt)
function warmLater(W, T) {
  let n = 0, was = late; const next = () => { if (!W.left.length || asleep || renderer.getContext().isContextLost()) { W.end(); T && T.end(); return; } requestAnimationFrame(next); if (state !== 'play' && state !== 'pause' && state !== 'title') return; if (late > was) { was = late; n = -2; return; } if (++n < (state === 'play' && W.next() > R.beat + 10 ? 40 : 4)) return; n = 0; setTimeout(() => W.one(), 0); };
  requestAnimationFrame(next);
}
// (is there a program that was asked for and is not ready?)
let known = true;      // (the rehearsal has gone through all of it: no program is missing from now on)
const unripe = (q) => ahead ? ahead.late(q) : !q.isReady(), missing = () => ahead ? ahead.pending().size > 0 : renderer.info.programs.some(unripe), PICTURE = !!far && (!BEHIND || START1);
const nearly = (b) => { if (ahead) for (const p of ahead.pending()) if (!(p.rank > b)) return false; return true; };
let behindSecs = Infinity; if (FIRST) far.on('behind', ({ secs }) => { behindSecs = secs; });
function enough(from) {
  const b = from - 4.01; if (b > UNTIL || SINCE !== null && secAt(b) - secAt(BASE) > (waited() > 3500 ? 25 : 75)) { UNTIL = Math.min(UNTIL, b); return true; } if (START1) { if (b < UNTIL - 0.1 && (secAt(b) - secAt(BASE) < 15 || waited() < 3500)) return false; UNTIL = b; return true; } if (EXACT) { if (b < UNTIL - 0.1) return false; UNTIL = b; return true; } if (secAt(b) - secAt(BASE) < 38) return false; const own = BEHIND ? 0 : (performance.now() - built) / 1000 * 0.7;      // (own: what this one still has to do before it can begin. The one in the middle takes over from one that is playing by then)
  if (own + secAt(b) - secAt(BASE) < behindSecs * 1.35 + 10) return false; UNTIL = b; return true;
}
let built = 0, swept = 0; const sweep = () => { const n = performance.now(); if (n - swept > 6000) { if (swept) tidy(); swept = n; } };
async function load() {
  const at = (name) => { mark(name); progress.at(name); }, step = (name) => (k) => progress.at(name, k);
  built = performance.now(); at('build'); document.body.classList.toggle('watch', WATCH); ui.init({ sides: !!LEVEL.hers, skip, pause, resume, again, home, next, auto, where: () => R ? Math.round(pctAt(R.beat)) : 0, leap, film: () => { const f = film('chapters'); return f && f.names ? f : null; }, quality: () => { if (state === 'load') return; GOV.i = 0; GOV.cap = GOV.on && SET.quality === 'auto' ? E60 : 0; resize(); }, starting: () => state === 'starting' || state === 'dead', sheet: (v) => film('sheet', v) }, music); document.documentElement.classList.add('loading'); { const c = film('chapters'); if (c) document.documentElement.classList.add('film', ...c.names ? ['four'] : []); } window.__settings = ui.settings; resize(); ui.show('title'); auto(); const tune = music.prepare((k) => progress.song(k));
  await walk(world.build(FIRST ? enough : UNTIL, BEHIND && !(ROOM > 1e9 && (navigator.hardwareConcurrency || 2) >= 8) ? sweep : null, SINCE ?? -Infinity), step('build')); if (FIRST) far.say('until', { b: UNTIL }); if (BEHIND) tidy();
  at('pack'); if (!Q.has('tiles')) await walk(joinWoods(scene, world.root)); progress.at('pack', 0.25); { const T = new Twins(world.root, START1 ? 6e4 : undefined); await walk(pack(world.root, (was, is) => T.of(was, is))); progress.at('pack', 0.5); await T.end(walk); } forget(); if (BEHIND && !hurried) tidy(); progress.at('pack', 0.75);
  world.update(OPEN, 0, { x: 0, y: 0, z: 0 }); twoFaces(renderer, (f) => scene.traverse(f)); rewind = new Rewind([world], [renderer, scene, lineGroup, guide.g, post]); culler = new Culler(scene, world.root, world.sun); renderer.setOpaqueSort(culler.order); await walk(rewind.take()); culler.mark();
  stream = new Stream(renderer, culler, OPEN, END, ROOM); newRun(origin()); if (R.cp.b > START) world.skipTo(R.cp.b); scene.updateMatrixWorld();
  if (PICTURE && REHEARSE && BASE === OPEN && ahead) foresee(); else if (JOINT !== null && REHEARSE && ahead && SINCE === null) foresee(JOINT);
  // (what the place needs where this one takes over has to be translated, six seconds of standstill at the most. Taken over without it, the song went on and the picture stood: on a real card for half a minute, Windows does one program after the other and draws nothing meanwhile)
  at('programs'); if (BEHIND) { stream.gentle = true; gated(async () => { if (alone || hurried) return breather(); await caughtUp(renderer.getContext()); if (played) await calm(); }); }      // (another part is being played: the card is given little at a time)
  { const from = () => hurried ? hurryAt : JOINT ?? R.cp.b; await compileAll(renderer, scene, cam, culler, step('programs'), BEHIND ? { few: 10, rest } : null, () => { if (ahead) ahead.order(needed(from())); }, () => { const near = !ahead || nearly(from() + (SEEN.upto > -1e9 ? 0.5 : 8)); return BEHIND && tapped === null && !PICTURE ? pressed() && (near || (leapt ? performance.now() - hurried > 4000 : stood > 0 && performance.now() - stood > 6000)) : PATIENT && !far ? false : ahead ? near || waited() > STANDS - 1500 : waited() > 5000; }, unripe, world.aside()); translated = true;
    unready.on = !!ahead; for (const c of scene.children) if (c !== world.root) c.traverse(o => { for (const m of [].concat(o.material || [])) unready.need(m); }); } strip(renderer, (f) => culler.shapes(f), null, unripe); if ((LOOKCFG.phone || low()) && !Q.has('whole')) smaller(renderer, scene); stream.learn();
  // the first picture: what is seen in it goes over first, and it stays on the screen while the rest is done
  const gl = renderer.getContext(); if (PICTURE) { at('send'); await stream.prime(R.cp.b, null, () => true); world.update(R.cp.b, 0, R.head); aim(R.cp.b, 1); const n0 = performance.now(); draw(R.cp.b, 0); await caughtUp(gl, () => waited() > STANDS); gauge.drew = performance.now() - n0; post.away = true; mark('picture');
    { const t = setInterval(() => { if (waited() > STANDS || state !== 'load') { clearInterval(t); far.say('stands'); } }, 50); }
    // (weighing the card takes a few pictures, seconds on a slow one: not while the ten seconds are nearly over, for nothing gets out meanwhile. Then it is done after the tap: shown)
    if (waited() + given0 > STANDS) { far.say('stands'); await rest(); } else if (GOV.on && SET.quality === 'auto' && waited() < STANDS - 2000) { const n = performance.now(), stop = () => gone || performance.now() - n > 4000; await caughtUp(gl, stop); await glance(stop); } }
  // (what was left out of it for want of its program: once more when they are there, or when it is to be shown)
  { const again = () => { if (!unready.left || !PICTURE) return; unready.left = 0; post.away = false; draw(R.cp.b, 0); post.away = true; }; let told = waited() + given0 > STANDS - 60; while (missing() && !cut()) { await new Promise(r => setTimeout(r, 20)); if (!told && waited() > STANDS - 60) { told = true; again(); } } if (!gone) again();
    // (a slow line: the files alone took so long that the ten seconds are over. The picture is whole: it is shown at once, and the rest is done behind it)
    if (PICTURE && waited() > 0 && waited() + given0 > STANDS) { far.say('stands'); await rest(); } }
  if (!missing()) { if (unready.on) strip(renderer, (f) => culler.shapes(f), onCard, unripe); unready.on = false; if (ahead) ahead.settle(); } else if (ahead) { ahead.pace(coarse ? 2 : 4); ahead.calm = () => state === 'play' ? R.beat + 14 : 1e9; }
  // (on Windows a program is only finished when something is drawn with it for the first time: so first of all, behind the opening picture, one thing of each kind that comes up in the first twenty beats, in the order they
  // come; the rest after the shapes and pictures have gone over; and what a tap cuts off is done in play, one at a time: warmLater)
  const T = REHEARSE ? new Rehearsal(renderer, post) : null, W = new Warmer(renderer, scene, culler, { T, rank: whenOf(needed(BEHIND && hurried ? hurryAt : JOINT ?? R.cp.b)), late: ahead ? unripe : null, aside: world.aside() }); if (PICTURE) { mark('warm first'); await W.run(6, { upto: R.cp.b + 20, stop: cut }); }
  at('send'); if (stream.whole) await (PICTURE ? stream.flush(step('send'), cut) : stream.prime(R.cp.b, step('send'), cut)); else { if (PICTURE) stream.back(R.cp.b); stream.hollow(scene, R.cp.b); }
  at('warm'); if (JOINT !== null) { await W.run(() => alone ? 12 : 2, { upto: (hurried ? hurryAt : JOINT) + 12, onStep: step('warm'), stop: cut }); nearby = cut() ? 0 : 1; } await W.run(() => BEHIND && !alone ? 2 : 12, { onStep: step('warm'), stop: cut });
  if (nearby && !W.left.length) nearby = 2;
  // (it is to take over in a moment, and is cut short: what is seen where that happens is drawn for the first time now, one thing after the other. (three seconds at the most once the song stands.) Else all of it comes in the one picture that everybody waits for, four seconds on a real card, and the other one, still playing, stands as well)
  if (BEHIND && hurried && !leapt && W.left.length) { W.order(whenOf(needed(hurryAt))); const t = performance.now(), per = () => alone ? 6 : 1, pause = () => { const t = performance.now(); return alone ? breather() : caughtUp(gl, () => alone || performance.now() - t > 40); };
    await W.near(hurryAt + 5.5, per, pause, () => performance.now() - t > (stood ? 3000 : 12000)); await W.near(hurryAt + 12, per, pause, () => stood > 0 || performance.now() - hurried > 8000); }      // (then it has some seconds left to take over while the other one still plays)
  at('rehearse'); if (T) { stream.tall = innerHeight > innerWidth; const told = await rehearse(T, step('rehearse')); if (!W.left.length) T.end(); window.__review.rehearsal = T.took; if (!stream.whole && !T.cut) stream.only(T.used, T.worn, told); reset(origin()); resize(); } else if (R.cp.b > START) reset(R.cp); else { world.update(R.cp.b, 0, R.head); aim(R.cp.b, 1); }
  // (a tap has cut the rehearsal short: something in play may still want a program that nobody has asked for yet. Nearly all of them lie ready, from the list, and are kept; one that isn't there is not waited for, half a second of standstill each)
  known = !(T && T.cut); if (!known && ahead) { unready.on = true; ahead.settle(false); }
  // (one that takes over and was cut short does not draw the beginning, which nobody will see from it: all that is in that picture for the first time held it up for up to seventeen seconds, and the page took it for dead)
  at('fill'); if (!stream.whole || stream.every) await stream.prime(R.cp.b, (k) => progress.at('fill', k * 0.7), cut); post.away = false; if (REHEARSE) suit(); if (REHEARSE && !(BEHIND && cut())) { draw(R.cp.b, 0); if (BEHIND) await rest(); if (!cut()) { post.keep(); post.show(post.kept, 0.5); post.drop(); draw(R.cp.b, 0); await caughtUp(gl, cut); } } stream.release(); if (BEHIND && !hurried) { await rest(); tidy(); }
  mark('song'); await tune; await reel.ready; if (ahead && known) ahead.end(); progress.end(REHEARSE && !cut()); if (!gone) { const shut = ui.closed(); if (far && !BEHIND) { await rest(); if (!START1) tidy(true); await rest(); } await shut; }      // (beside the page there is time for it while the page puts its loading screen away)
  document.documentElement.classList.remove('loading');
  if (!W.left.length) W.end(); else if (BEHIND) onward = () => warmLater(W, T); else warmLater(W, T);
  mark('ready'); { const B = window.__bring; if (B) { B.end(); if (Q.has('times') || Q.has('debug')) B.show(); } } set('title'); canvas.classList.add('on'); const on = film('ready', play, !!SET.auto, () => state === 'play' ? (secAt(END) - secAt(R.beat)) / music.rate : Infinity), goes = on === 'go' && await music.can(); if (on) document.body.classList.add('film'); const place = soon !== null ? { pct: soon } : on && film('place'); if (SINCE !== null) R.last = R.cp; else if (place && place.pct > 0) { if (WATCH) reset({ b: beatOf(place.pct), crowns: 0, gems: 0, jump: true }); else jump(place.pct); } if (on === 'go' && !goes) film('title');
  if (BEHIND) { gated(null); return; } requestAnimationFrame(turning); if (Q.has('check') || on === 'check') inspect(); else if (goes || WATCH && on && on !== 'rest' || SET.auto && (AT !== null || Q.has('go'))) play();      // (in the film one part goes on into the next by itself: the door opens on a line that already runs)
}

// ---------------------------------------------------------------- from one to the other (two/shell.js)
// carry: how the run stands, as plain numbers. adopt: the whole level is put where the first stretch is now, the last beats before it played once more
// unseen, so that what answered a tap or was set going there is on its way here too. take: only the run itself, a moment before the page shows this one instead
let asleep = BEHIND, drawn = 0, saidAt = 0;
// (BEHIND: what is being played goes first. played: whether anything is; quiet: until when this one leaves the card alone; alone: the other one sleeps, everybody waits for this one)
let alone = false, played = false, quiet = 0, gaveAt = 0; const calm = async () => { gaveAt = performance.now(); while (performance.now() < quiet) await new Promise(r => setTimeout(r, 16)); }; if (BEHIND) { far.on('played', ({ v }) => { played = v; }); far.on('alone', ({ v }) => { alone = v; stood = v ? performance.now() : 0; }); far.on('quiet', ({ ms }) => { const n = performance.now(); if (n - gaveAt < 120) quiet = n + ms; }); }      // (what this one has not caused it need not mend; and its programs go to the card 40 ms apart, `ahead` above, and up to four are on their way at once, or the whole would be late: a hundred within a second and a half held up the picture that was being played)
function told(frame = false) { const now = performance.now(); if (frame) drawn++; if (frame && now - saidAt < 80 && drawn > 12) return; saidAt = now; far.say('at', { state, b: R ? R.beat : OPEN, alive: !R || R.alive && !R.steer.free, drawn, late }); }
const carry = () => ({ R: { ...R, steer: null, head: { ...R.head } }, steer: { ...R.steer }, state, fails, opened, holdB, lean: judge.lean, gov: { i: GOV.i, cap: GOV.cap, top: GOV.top }, gauge: { ...gauge } });
function take(S) {
  R = { ...S.R, steer: Object.assign(new Steer(START), S.steer) }; ({ fails, opened, holdB } = S); judge.lean = S.lean; for (const c of [...lineGroup.children]) if (c !== live && c !== tail) lineGroup.remove(c); bars = [];
  set(S.state); stream.floor = R.last ? R.last.b : R.cp.b;
}
function adopt(S) {
  if (onward) { setTimeout(onward, 0); onward = null; }
  const b = S.R.beat, going = S.state === 'play' || S.state === 'pause', at = Math.max(OPEN, b - 8), m = S.gauge; asleep = true;
  if (GOV.on && m.load > 0) { gauge.ms = m.js + (m.ms - m.js) * Math.max(1, (gauge.most || 0) / m.load); gauge.js = m.js; suit(); }
  if (GOV.on) { if (GOV.i < S.gov.i) dots(S.gov.i); GOV.cap = Math.max(GOV.cap, S.gov.cap); GOV.top = Math.max(GOV.top, S.gov.top); }
  if (SINCE !== null) { set('title'); C.f = null; asleep = false; drawn = 0; seen = performance.now(); requestAnimationFrame(turning); return; }      // (a later stretch: the run that went on elsewhere is not carried here, the leap that asked for it follows)
  if (!going || b < START) reset({ ...S.R.cp, b }); else { reset({ b: at, crowns: 0, gems: 0 }); CURTAIN.down = true; for (let q = R.beat + STRIDE; q < b; q += STRIDE) { stepLine(q); collect(q); world.update(q, secAt(q) - secAt(q - STRIDE), R.head); tick(secAt(q) - secAt(q - STRIDE)); } CURTAIN.down = false; }
  take(S); world.update(R.beat, 0, R.head); C.f = null; asleep = false; drawn = 0; hidden = S.state === 'play' ? 1 : 0; seen = performance.now(); requestAnimationFrame(turning);
}
if (far) {
  const answer = (k, f) => far.on(k, (d) => far.say('answer', { id: d.id, v: f(d) }));
  answer('carry', carry); answer('adopt', (d) => { adopt(d.S); }); answer('take', (d) => { hidden = 0; take(d.S); }); far.on('sleep', () => { asleep = true; hidden = 0; });
  // (the first stretch is over and the whole not there yet: its last picture stays, and is drawn no more. Drawn on, it took a weak card from the one that is waited for. wake: somebody went back to where it can be played)
  far.on('wake', () => { if (!asleep) return; asleep = false; seen = performance.now(); turnedAt = 0; requestAnimationFrame(turning); }); if (FIRST) addEventListener('resize', () => { if (asleep && R && state !== 'load') requestAnimationFrame(() => draw(R.beat, 0)); });
  // (t: when the finger came down, by the page's clock. What was tapped while this one was being put in its place is done at its own beat)
  far.on('tap', ({ t, key }) => { t -= music.D; if (state !== 'play' || SET.auto || WATCH || R.beat < START) return press({ timeStamp: t }, key); const b = music.beatAt(t) - music.latency / SPB; if (b - R.beat > 0.3) { stepLine(b); if (R.alive) collect(b); } when(t); });
  far.on('key', ({ code, body, ...e }) => { document.activeElement = body ? document.body : null; typing({ ...e, code, timeStamp: performance.now(), preventDefault() {} }); }); far.on('go', () => { if (state === 'load') gone = true; else if (state === 'title') play(); });
}

window.__review = {
  THREE, scene, camera: cam, renderer, post, world, music, frame, fall, home, lineWidth: LINE_W, bpm: BPM, taps: TAPS, start: START, open: OPEN, end: END, line: lineGroup, ignore: [lineGroup, guide.g, world.sky, ...OTHER.map(o => o.g), ...skins.on.map(o => o.g)],
  beat: () => R ? R.beat : START, state: () => state === 'dead' ? 'fail' : state === 'card' ? 'fail' : state, head: () => ({ ...R.head }), pathAt: (b) => { const p = lineAt(b); return { x: p.x, y: yAt(b), z: p.z }; },
  hold: (b) => { holdAt = b; }, gems: () => ({ got: R.gems, total: (CHART.gems || []).length }), crowns: () => R.crowns, fails: () => fails, fps: () => fps, ready: () => state === 'title', camOverride: (v) => { C.over = v; },
  run: () => R, guide: () => guide, reset: (b) => { reset({ b, crowns: 0, gems: 0 }); }, points: () => R.steer.pts, tapAt, rewind: () => rewind, culler: () => culler, stream: () => stream, missed: () => world.missed, rules: { P, LASTC, Steer, hopAt, yAt, distToPath, STRAY },
};
// (a load that broke off would leave the page waiting for ever: two/shell.js, lost)
load().catch((e) => { if (!far) throw e; console.warn(e); far.say('lost', { why: String(e && e.message || e) }); }); if (far) canvas.addEventListener('webglcontextlost', () => { if (state === 'load') far.say('lost', { why: 'the card' }); });
