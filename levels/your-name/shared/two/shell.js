// Played while it is being built. A chapter takes a minute to stand, and the first stretch of its song a quarter of that. So the game
// runs beside the page, in helpers (play.js): one builds only the first stretch, up to beat `until`, and the song begins; another builds the whole
// chapter meanwhile, as it always was built. When that one stands, it is put where the run is, goes along unseen for a few pictures, and is then
// shown instead; the first one goes, with all it held. From then on everything is as if the whole chapter had been waited for.
// A chapter that opens with a take of film (../reel.js) need not even wait for the first one: film and song play in the page, and the game is built behind them (ahead).
// The page keeps what only a page can do: the screens, the sound, the hand, the net, and what is remembered between visits.
// Where there are processors enough (CHAIN), three of them hand the run on: the first builds only the very beginning, some twenty seconds of the song (main.js, enough: more, if
// this device needs longer for what comes next), the second the first stretch, the third the whole. Whoever is ready takes over; if the third overtakes the second, that one goes.
//   run({ play, until, page, code })     play: the address of the game as one file; until: 0, if nothing may begin before all is there
// A device that cannot do this, or on which it went wrong once, gets the chapter in the page itself, as ever (../boot.js).
import '../page.js';
import * as ui from '../engine/ui.js';
import { Music } from '../engine/audio.js';
import { OPEN, END, START, SPB, secAt, pctAt } from '../engine/path.js';
import { skin } from '../engine/skinset.js';
import { reel } from '../reel.js';

const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), KEPT = /^your-name/, SHOWN = 6;      // (so many pictures it goes along unseen)
const film = (what, ...a) => { try { if (parent !== window && parent.film) { return parent.film[what](...a) || true; } } catch { /* somebody else's page */ } return false; };
// (whether a page round this one takes over when the song is over. A song put on the web by itself ends on its own card: ../../index.html, ONE)
const follows = () => { try { return parent !== window && !!parent.film.next; } catch { return false; } };
const music = new Music({ mute: Q.has('mute') }), coarse = matchMedia('(pointer: coarse)').matches; let given, now, next = null, after = null, handing = false, waiting = false, goal = null, tune, heard = 0, over = false;

const clock = () => { const n = performance.now(), k = music.clock; return { n, clock: { ...k }, off: k.mode === 'ctx' ? music.off ?? music.heard(n) - n / 1000 : 0, rate: music.rate, lat: music.latency }; };
const size = () => ({ w: innerWidth, h: innerHeight, dots: devicePixelRatio }), kept = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (KEPT.test(k)) o[k] = localStorage.getItem(k); } } catch { /* a private window */ } return o; };

// one helper with the game in it, and the picture it draws
class Runner {
  constructor(o) {
    this.o = o; this.st = { state: 'load', b: OPEN, alive: true, drawn: 0, late: 0 }; this.asked = new Map(); this.no = 0; this.said = 0; this.k = 0; this.secs = -1; this.guess = 60; this.told = 0; this.ready = false; this.bells = []; this.kept = null;
    this.canvas = o.canvas; this.w = o.w || new Worker(given.play, { type: 'module' }); this.w.onmessage = ({ data }) => this.hear(data); this.w.onerror = (e) => { e.preventDefault(); lost(this, e.message); }; this.w.onmessageerror = () => lost(this, 'message'); if (o.w) this.hear({ k: 'here' });
  }
  say(k, o = {}, give = []) { this.said++; this.w.postMessage({ ...o, k }, give); }
  post(o) { this.w.postMessage(o); }
  ask(k, o = {}) { return new Promise(r => { this.asked.set(++this.no, r); this.w.postMessage({ ...o, k, id: this.no }); }); }
  // what is tapped goes to it at once, or, while a run is on its way to it, right after that
  tap(d) { if (this.kept) this.kept.push(d); else this.say('tap', d); }
  flush() { const L = this.kept || []; this.kept = null; for (const d of L) this.say('tap', d); }
  news() { return new Promise(r => this.bells.push(r)); }
  gone() { this.dead = true; this.w.terminate(); }
  async hear(d) {
    if (this.dead) return; const answer = (v) => { if (!this.dead) this.w.postMessage({ k: 'answer', id: d.id, v }); }, mine = this === now;
    switch (d.k) {
      case 'here': { const c = this.canvas.transferControlToOffscreen(); this.w.postMessage({ k: 'begin', page: given.page, search: location.search, canvas: c, ...size(), coarse, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, kept: kept(), set: { ...ui.SET }, lat: music.latency, n: performance.now(), code: given.code, film: !!film('chapters'), follows: follows(), place: this.o.place || null, until: this.o.until, short: !!this.o.short, behind: this.o.behind }, [c]); this.say('heard', { v: heard }); break; }
      case 'answer': { const f = this.asked.get(d.id); this.asked.delete(d.id); if (f) f(d.v); break; }
      case 'at': if (mine && next) kind(d, this.st); this.st = d; if (mine && pre && pre.sent && d.state === 'play' && d.b > pre.b - 2) drop(); for (const f of this.bells.splice(0)) f(); break;
      case 'ui': if (d.f === 'loading') { [this.k, this.secs, this.guess] = d.a; if (pre ? mine && pre.state === 'wait' : mine && !waiting && !early || waiting && this === next) ui.loading(this.k, this.secs); { const p = this === next ? now : this === after ? next : null; if (p && !p.ready && performance.now() - this.told > 200) { this.told = performance.now(); p.say('behind', { secs: this.guess }); } } } else if (mine && ui[d.f] && !((waiting || pre || early) && d.f === 'show')) ui[d.f](...d.a); break;
      case 'music': if (mine) music[d.f](...d.a); break;
      case 'start': if (mine && !pre) await music.start(d.beat); answer(clock()); break;
      case 'tune': await tune; await reel.ready; answer(); break;
      case 'can': answer(await music.can()); break;
      case 'closed': if (mine) await ui.closed(); answer(); break;
      case 'want': answer(await fetch(d.u).then(r => r.ok ? r.blob() : null).catch(() => null)); break;
      case 'keep': if (mine) { try { localStorage.setItem(d.n, d.v); } catch { /* not kept */ } for (const r of [next, after]) if (r) r.say('kept', { all: { ...kept(), [d.n]: d.v } }); } break;
      case 'mark': if (mine && pair && d.n === 'load pack') { if (!next) behind(); else if (this.o.short && !after) behind(); } if (mine && !this.ready) performance.mark(d.n, { startTime: Math.max(0, d.at - performance.timeOrigin) }); break;
      case 'film': if (mine && !pre) film(d.f, d.v); break;
      case 'canvas': if (mine) this.canvas.classList.add(d.n); break;
      case 'next': if (mine) { d.got.word = ui.verdict(d.got); film('next', { toBlob: (f) => f(d.b) }, d.got); } break;
      case 'until': this.o.until = d.b; if (mine) given.until = d.b; if (next && next.o.until && next.o.until < now.o.until + 12) skip(); break;      // (the second would reach hardly further than the first does)
      case 'fed': this.fed = true; turns(); break;
      case 'ready': this.ready = this.fed = true; turns(); if (mine) begin(); else hand(); break;
      case 'wait': if (mine) wait(); break;
    }
  }
}
const rests = (s) => s === 'title' || s === 'pause' || s === 'card', stands = () => pre ? pre.state : now.st.state, beat = () => pre ? pre.b : now.st.b;

// ---------------------------------------------------------------- the opening
export async function run(o) {
  given = o; note(!document.hidden); const at = film('chapters') && film('place'), pct = at && at.pct > 0 ? at.pct : 0, far = pct > 0 && beatOf(pct) > o.until - 12;
  // (what a button asks goes to the one that is shown)
  const to = (f) => (...a) => { flush(); if (pre && before[f]) before[f](); else now.say('do', { f, a }); };
  ui.init({ sides: false, skip: to('skip'), pause: to('pause'), resume: to('resume'), again: to('again'), home: to('home'), next: to('next'), auto: () => { music.setRate(ui.SET.auto || 1); to('auto')(); }, quality: to('quality'), leap, where: () => Math.round(pctAt(beat())), film: () => { const f = film('chapters'); return f && f.names ? f : null; }, starting: () => ['starting', 'dead'].includes(stands()), sheet }, music);
  document.documentElement.classList.add('loading'); if (film('chapters')) document.documentElement.classList.add('film'); window.__settings = ui.settings; ui.show('title');
  tune = music.prepare((v) => { heard = v; for (const r of [now, next, after]) if (r) r.say('heard', { v }); });
  bar = ui.bar(OPEN, END, secAt, (b, done) => { flush(); if (pre) { if (done) leap(Math.max(0, pctAt(b)), null); return; } now.say('scrub', { b: next ? Math.min(b, given.until - 8) : b, done }); }, (on) => film(on ? 'title' : stands() === 'play' ? 'playing' : 'paused'));
  const whole = !o.until || far, chain = CHAIN && !whole && !pct; now = new Runner({ w: o.first, canvas: $('cv'), until: whole ? 0 : o.until, short: chain, behind: false, place: at || null }); pair = !whole; if (pair && (MANY || chain)) behind(chain ? o.until : 0); hands(); requestAnimationFrame(turn);
  if (reel.opens && pair && !(pct > 0) && !Q.has('check') && !Q.has('times')) ahead();
}
// (a processor with few cores: the first stretch is built first, and only what comes after that goes on side by side)
const MANY = (navigator.hardwareConcurrency || 4) > 5; let pair = false;
// (not on a phone: three at once take more memory there, and one stop in the middle of the song costs more than the three seconds won before it)
const CHAIN = MANY && !coarse || Q.get('two') === '3';
function behind(until = 0) { const c = document.createElement('canvas'); c.style.cssText = 'transition:none;opacity:1;visibility:hidden'; (next ? next.canvas : $('cv')).before(c); const r = new Runner({ canvas: c, until, behind: true }); if (next) after = r; else next = r; turns(); }
// the second one is not needed any more, or cannot go on: the third moves up
function skip() { const r = next; next = after; after = null; r.gone(); r.canvas.remove(); if (!next) behind(); turns(); }
// one card serves them all. The programs of the first one are made first, then those of the next (engine/early.js); while the song plays the one behind
// goes in small steps, and whenever a picture comes late it leaves the card alone for a while, longer each time it happens again. It gets as much time as it
// gives away, and all of it when the end of the first stretch comes near: to stop there and wait would be worse than any picture that is late
let hush = 0, until = 0; function turns() { const L = [now, next, after]; for (let i = 1; i < 3; i++) if (L[i] && L[i - 1].fed && !L[i].turn) { L[i].turn = true; L[i].say('feed'); } if (next && next.fed && !now.ready) now.say('all fed'); }
function kind(d, was) { const on = d.state === 'play'; const rest = after ? [next, after] : [next]; if (on !== (was.state === 'play')) for (const r of rest) r.say('played', { v: on }); const t = performance.now(); if (!on || d.late <= was.late || t < until + hush) return;
  if ((secAt(given.until) - secAt(d.b)) / music.rate < next.guess * 1.4 + 8) return; hush = t - until < 3000 ? Math.min(600, hush * 2) : 100; until = t + hush; for (const r of rest) r.say('quiet', { ms: hush }); }
// the first one stands: as main.js does it at the end of its load()
function begin() {
  const B = window.__bring; if (!pair) setTimeout(safe, 5000); if (B) { B.end(); if (Q.has('times')) B.show(); }
  early = false; if (pre) join(); else open();
}
function open() {
  document.documentElement.classList.remove('loading'); const on = film('ready', () => { if (pre) before.go(OPEN); else now.say('go'); }, !!ui.SET.auto, () => stands() === 'play' ? (secAt(END) - secAt(beat())) / music.rate : Infinity); if (on) document.body.classList.add('film');
}

// ---------------------------------------------------------------- the film before
// Film and song need nothing of the game. As soon as they are here, and what is still to be built takes, by a guess that is rather high, less time than the film does, the title stands. What is
// done there and while the film plays is done here (before), and the first helper, when it is ready, is put where the song is: under the film, nobody sees it come.
// Not ready when the film ends: then it is waited for there, as at the end of the first stretch.
//   pre: { state: 'title' | 'starting' | 'play' | 'pause' | 'wait', b: the beat; from: where the music was begun; sent: the game is on its way; skip: straight to the song }
let pre = null, early = false, told = 0; const LAST = reel.till - 2.6 / SPB;      // (by then the game must stand: the film begins to go over into it)
async function ahead() {
  early = true; if (window.__bring && window.__bring.now) window.__bring.now(); const long = secAt(LAST) - secAt(OPEN); let here = false; Promise.all([tune, reel.ready]).then(() => { here = true; });
  for (;;) { if (!early || over) return; const more = now.guess * 0.8 - long; if (here && more <= 0) break; ui.loading(Math.min(0.97, heard * 0.7 + (here ? 0.2 : 0)), here ? more : -1); await nap(60); }
  if (!reel.good()) { early = false; ui.loading(now.k, now.secs); return; }
  pre = { state: 'title', b: OPEN }; reel.alone = true; ui.loading(1, 0); open();
}
const before = {
  async go(b) { film('playing'); pre.state = 'starting'; pre.b = pre.from = b; ui.show('play'); ui.passing(true); await music.start(b); if (!pre) return; pre.state = 'play'; if (now.ready) join(); },
  pause() { if (pre.state !== 'play' || pre.sent) return; film('paused'); music.stop(0.12); pre.state = 'pause'; ui.passing(false); ui.pauseAt(0); ui.show('pause'); },
  resume() { if (pre.state === 'pause') before.go(pre.b); }, again() { if (pre.state === 'pause') before.go(OPEN); }, next() {},
  home() { music.stop(0.3); pre.state = 'title'; pre.b = OPEN; ui.passing(false); ui.show('title'); film('title'); },
  skip() { if (pre.state !== 'play' || pre.sent) return; if (now.ready) { drop(); now.say('straight'); } else { pre.skip = true; stay(); } },
  tap() { if (pre.state === 'title') before.go(OPEN); }, key(k) { if (k === 'Escape' || k === 'KeyP') before[pre.state === 'pause' ? 'resume' : 'pause'](); else if (k === 'KeyA') ui.setAuto(ui.SET.auto ? 0 : 1); },
  at(t) { if (pre.state === 'wait' && t - told > 500) { told = t; now.say('all fed'); } if (pre.state !== 'play') return;      // (waited for: it need not run smoothly first, main.js steady)
    pre.b = Math.max(pre.from, music.beatAt(t) - music.latency * music.rate / SPB); if (pre.b >= LAST && !pre.sent) stay(); },
};
// the first one stands: it goes where the song is (the clock it is given is the one that runs already, 'start'), or takes up what was waiting for it
function join() { if (pre.skip) { drop(); ui.show('play'); now.say('straight'); } else if (pre.state === 'play') { if (!pre.sent) { pre.sent = true; now.say('go'); } } else if (pre.state === 'wait') before.go(LAST); }
// the film is over, or was passed by, and the game does not stand yet
function stay() { music.stop(0.3); pre.state = 'wait'; ui.passing(false); $('title').classList.remove('ready'); ui.show('title'); ui.loading(Math.min(0.99, now.k), now.secs); }
// from here on it is the game's own business
function drop() { if (!pre) return; if (!pre.sent) music.stop(0.1); pre = null; reel.alone = false; }

// ---------------------------------------------------------------- from the one to the other
// At rest it is simple: the run is carried over, and the picture changes when the new one has drawn. In the middle of the song the new one is put where the
// run is, gets every tap the old one gets, and is shown once it has drawn a few pictures of its own; both pictures are the same by then
async function hand() {
  if (!handing && after && after.ready) skip(); if (handing || !next || !next.ready || !now.ready) return; handing = true; const old = now, B = next;
  while (now === old && !over) {
    const state = stands();
    if (rests(state)) {
      const n = old.said, S = await old.ask('carry'); if (old.said !== n || !rests(S.state) || !S.R.alive) {      // (fallen: the place to go on from is put together a moment after the card)
        await nap(30); continue; }
      now = B; up(); const first = B.ask('adopt', { S }); if (waiting) { waiting = false; $('title').classList.add('ready'); if (goal !== null) { B.say('do', { f: 'leap', a: [goal, null] }); goal = null; } else B.say('do', { f: 'resume' }); }
      await first; while (B.st.state === 'card' || B.st.drawn < 2) await B.news(); show(old, B, S.state === 'card'); return;
    }
    if (state === 'play' && old.st.alive && old.st.b > START && old.st.b < (old.o.until || END) - 1) {
      B.kept = []; const S = await old.ask('carry'); if (S.state !== 'play') { B.kept = null; continue; } B.ask('adopt', { S }); B.flush();
      const from = performance.now(); while (stands() === 'play' && old.st.alive && B.st.drawn < SHOWN && performance.now() - from < 4000) await Promise.race([B.news(), nap(100)]);
      const good = () => stands() === 'play' && old.st.alive && B.st.state === 'play' && B.st.alive && B.st.drawn >= SHOWN; if (!good()) { B.say('sleep'); await nap(400); continue; }
      B.kept = []; const n = old.said, S2 = await old.ask('carry'); if (S2.state !== 'play' || !S2.R.alive) { B.flush(); B.say('sleep'); continue; }
      B.ask('take', { S: S2 }); B.flush(); now = B; up(); const seen = B.st.drawn + 2; while (B.st.drawn < seen) await B.news(); show(old, B, false); return;
    }
    await Promise.race([old.news(), nap(200)]);
  }
  handing = false;
}
// the next one is the last one now, or there is none
function up() { next = after; after = null; if (now.o.until) given.until = now.o.until; if (next && stands() === 'play') next.say('played', { v: true }); }
// a note on the device that this is being tried. It goes when all is well, or when the player leaves: if it is still there next time, the page fell over here, most
// likely for want of memory, and the chapter is built in the page itself (../bring.js, fell)
let sound = false; const note = (on) => { try { if (on) localStorage.setItem('your-name.plain', `${given.code} ${Date.now()}`); else localStorage.removeItem('your-name.plain'); } catch { /* a private window */ } }, safe = () => { if (!over) { sound = true; note(false); } };
const nap = (ms) => new Promise(r => setTimeout(r, ms));
function show(old, B, soft) {
  B.canvas.style.visibility = ''; old.canvas.id = ''; B.canvas.id = 'cv'; B.canvas.classList.add('on'); old.say('sleep'); const c = old.canvas; c.style.transition = soft ? 'opacity .35s' : 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 0; setTimeout(() => { c.remove(); old.gone(); }, soft ? 500 : 120); }));
  handing = false; performance.mark('two shown'); if (!B.o.until) { setTimeout(safe, 5000); two.shown = performance.now(); } else if (next) hand();
}
// the first stretch is over, or somebody wants to go further than it reaches, and the whole is not there yet: then it is waited for, as at the start
// The one that has been played sleeps meanwhile, under its last picture, and the other has the card to itself
function wait() { if (!next) return lost(now, 'nothing after the first stretch'); waiting = true; now.say('sleep'); next.say('alone', { v: true }); $('title').classList.remove('ready'); ui.show('title'); ui.loading(next.k, next.secs); if (next.ready) hand(); }
function leap(pct, of) {
  if (of !== null && film('leap', of, pct) !== 'here') return; if (pre) { drop(); ui.passing(false); if (!now.ready) $('title').classList.remove('ready'); } early = false; if (pair && !next && !two.shown) behind(); if (next && next.o.until && beatOf(pct) >= next.o.until - 12 && beatOf(pct) >= given.until - 12 && !handing) skip(); if (!next || beatOf(pct) < given.until - 12) { if (waiting) { waiting = false; goal = null; $('title').classList.add('ready'); now.say('wake'); next.say('alone', { v: false }); } flush(); now.say('do', { f: 'leap', a: [pct, null] }); return; }
  goal = pct; if (stands() === 'play') now.say('do', { f: 'pause', a: [false] }); wait();
}
const beatOf = (pct) => { let a = START, z = END; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (pctAt(m) < pct) a = m; else z = m; } return a; };
// one of the two could not go on. The one nobody sees: tried once more, and then no more. The one that is shown: the page begins again, and builds the chapter itself
function lost(r, why) { console.warn('beside the page:', why); if (r.dead || over) return; if (r !== now && !(waiting && r === next) && stands() !== 'load') { r.gone(); r.canvas.remove(); if (r === next) { next = after; handing = false; } after = null; if (!next && !again++) behind(); else if (next) { if (next.o.until && !again++) behind(); turns(); if (next.ready) hand(); } return; } over = true; for (const q of [now, next, after]) if (q) q.gone(); note(true); location.reload(); }
let again = 0;

// ---------------------------------------------------------------- what the page tells, picture by picture
let bar, was = {}, wore = skin; const watched = ['quality', 'guide', 'calm', 'auto'];
function flush() { for (const n of watched) if (was[n] !== ui.SET[n]) { was[n] = ui.SET[n]; for (const r of [now, next, after]) if (r) r.say('set', { n, v: was[n] }); } if (wore !== skin) { wore = skin; for (const r of [now, next, after]) if (r) r.say('kept', { all: kept() }); } }
function turn(t) { if (over) return; requestAnimationFrame(turn); music.sync(t); flush(); const c = { ...clock(), k: 'clock' }; for (const r of [now, next, after]) if (r && r.st.state !== 'load') r.post(c); if (pre) before.at(t); bar.at(beat()); reel(beat(), stands(), music.rate); }
// (the settings lie over the game: it must know, or a key would go to both)
function sheet(on) { film('sheet', on); Promise.resolve().then(() => { now.say('at', { at: ui.at() }); }); }

// ---------------------------------------------------------------- the hand (main.js: the same rules)
function hands() {
  const wake = () => { if (!music.mute) { const c = music.open(); if (c && c.state !== 'running') c.resume().catch(() => {}); } }, busy = () => waiting || stands() === 'load' || pre && pre.state === 'wait', all = (d) => { if (pre) return before.tap(); now.tap(d); if (next && handing) next.tap(d); };
  addEventListener('pointerdown', (e) => { wake(); if (e.target.closest && e.target.closest('button, input, a, #sheet, #bar')) return; if (bar.edge(e)) return; if (e.pointerType === 'mouse' && e.button || busy() || ui.at() === 'settings') return; all({ t: e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 500 ? e.timeStamp : performance.now(), key: false }); });
  addEventListener('keydown', (e) => {
    if (e.repeat) return; wake(); const k = e.code, body = document.activeElement === document.body, state = stands(), back = k === 'Escape' || k === 'KeyP'; if (ui.at() === 'settings') { if (back) $('sBack').click(); return; } if (busy()) return;
    const go = k === 'KeyF' || k === 'Space' || k === 'ArrowUp' || k === 'Enter' && body; if (go) { if (k === 'Space' && !body && state !== 'play') return; e.preventDefault(); if (state !== 'play' && state !== 'title' && ui.look(false)) return; all({ t: e.timeStamp > 0 ? e.timeStamp : performance.now(), key: true }); return; }
    if (back && state === 'pause' && ui.look(false)) return; flush(); if (pre) before.key(k); else now.say('key', { code: k, key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, body });
  });
  addEventListener('contextmenu', (e) => e.preventDefault()); const seen = () => { for (const r of [now, next, after]) if (r) r.say('seen', { hidden: document.hidden, focus: document.hasFocus() }); }, pause = () => { if (busy()) return; if (pre) before.pause(); else now.say('do', { f: 'pause' }); };
  addEventListener('focus', seen); addEventListener('blur', () => { seen(); if (!ui.SET.auto) setTimeout(() => { if (!document.hasFocus()) pause(); }, 120); }); document.addEventListener('visibilitychange', () => { seen(); if (!over && !sound) note(!document.hidden); if (document.hidden) pause(); });
  addEventListener('pagehide', () => { if (!over) note(false); pause(); music.stop(0.05); });
  addEventListener('resize', () => { for (const r of [now, next, after]) if (r) r.say('size', size()); });
}
// (for the tools: which one is shown, and when the change was)
export const two = window.__two = { get now() { return now; }, get next() { return next; }, get after() { return after; }, music, leap, shown: 0 };
