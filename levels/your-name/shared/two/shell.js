// Played while it is being built. A chapter takes a minute to stand, and the first stretch of its song a quarter of that. So the game
// runs beside the page, in helpers (play.js): one builds only the first stretch, up to beat `until`, and the song begins; another builds the whole
// chapter meanwhile, as it always was built. When that one stands, it is put where the run is, goes along unseen for a few pictures, and is then
// shown instead; the first one goes, with all it held. From then on everything is as if the whole chapter had been waited for.
// The next chapter is built ahead, up to the end of its first stretch, in a page of its own under the one that is played (../../index.html, keep). There this script is `held`:
// one helper alone, in small steps while somebody plays, and nothing is drawn or heard. come() makes an ordinary chapter of it.
// The page keeps what only a page can do: the screens, the sound, the hand, the net, and what is remembered between visits.
// It goes by a relay (CHAIN; plan, tools/first.cjs): the first builds only the very beginning, one or two places, so that the song begins soon after the tap (Jerry, 12-30: finished scenes from the
// first picture on, nothing plain that fills up later); the next builds a longer stretch, the last the whole. As soon as the scenes of one stand the next is begun, three at a time at most. Whoever is ready takes over; one that is overtaken goes.
// If the player gets to the end of a stretch before the next one stands, the song waits there.
//   run({ play, until, page, code })     play: the address of the game as one file; until: 0, if nothing may begin before all is there
// Whoever begins far into the song (a leap to so many percent) gets that place first: a helper that builds only what is seen from there on (main.js, SINCE), and the whole meanwhile as ever.
// A device that cannot do this, or on which it went wrong once, gets the chapter in the page itself, as ever (../boot.js).
import '../page.js';
import * as ui from '../engine/ui.js';
import { Music } from '../engine/audio.js';
import { OPEN, END, START, SPB, secAt, pctAt } from '../engine/path.js';
import { skin } from '../engine/skinset.js';
import { reel } from '../reel.js';

const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), KEPT = /^your-name/, SHOWN = 6;      // (so many pictures it goes along unseen)
const outside = () => (window.frameElement && window.frameElement.film) || parent.film;      // (a page that is held hears of the film only what concerns it)
const film = (what, ...a) => { try { if (parent !== window && outside()) { return outside()[what](...a) || true; } } catch { /* somebody else's page */ } return false; };
// (whether a page round this one takes over when the song is over. A song put on the web by itself ends on its own card: ../../index.html, ONE)
const follows = () => { try { return parent !== window && !!parent.film.next; } catch { return false; } };
const music = new Music({ mute: Q.has('mute') }), coarse = matchMedia('(pointer: coarse)').matches; let given, now, next = null, after = null, handing = false, waiting = false, goal = null, tune, heard = 0, over = false, held = false, stood = false;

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
      case 'here': { const c = this.canvas.transferControlToOffscreen(); this.w.postMessage({ k: 'begin', page: given.page, search: location.search, canvas: c, ...size(), coarse, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, kept: kept(), set: { ...ui.SET }, lat: music.latency, n: performance.now(), code: given.code, film: !!film('chapters'), follows: follows(), place: this.o.place || null, until: this.o.until, since: !!this.o.since, short: !!this.o.short, spare: this.o.short && given.spare || null, exact: !!this.o.exact, behind: this.o.behind, gentle: !!this.o.behind && gentle(this) }, [c]); this.say('heard', { v: heard }); break; }
      case 'answer': { const f = this.asked.get(d.id); this.asked.delete(d.id); if (f) f(d.v); break; }
      case 'at': if (mine && next) kind(d, this.st); this.st = d; for (const f of this.bells.splice(0)) f(); break;
      case 'ui': if (d.f === 'loading') { [this.k, this.secs, this.guess] = d.a; if (mine && !waiting && !holds() || waiting && this === next) ui.loading(this.k, this.secs); { const p = this === next ? now : this === after ? next : null; if (p && !p.ready && performance.now() - this.told > 200) { this.told = performance.now(); p.say('behind', { secs: this.guess }); } } } else if (mine && ui[d.f] && !(waiting && d.f === 'show')) ui[d.f](...d.a); break;
      case 'music': if (mine) music[d.f](...d.a); break;
      case 'start': if (mine) await music.start(d.beat); answer(clock()); break;
      case 'tune': await music.soon; await reel.ready; answer(); break;
      case 'can': answer(await music.can()); break;
      case 'closed': if (mine) await ui.closed(); answer(); break;
      case 'want': answer(await fetch(d.u).then(r => r.ok ? r.blob() : null).catch(() => null)); break;
      case 'keep': if (mine) { try { localStorage.setItem(d.n, d.v); } catch { /* not kept */ } for (const r of [next, after]) if (r) r.say('kept', { all: { ...kept(), [d.n]: d.v } }); } break;
      case 'mark': if (d.n === 'load pack') { this.packed = true; if (pair && !held) { if (plan.length) more(); else if (mine && !next && !this.o.short) behind(); } } if (mine && !this.ready) performance.mark(d.n, { startTime: Math.max(0, d.at - performance.timeOrigin) }); break;
      case 'film': if (mine) film(d.f, d.v); break;
      case 'canvas': if (mine) this.canvas.classList.add(d.n); break;
      case 'next': if (mine) { d.got.word = ui.verdict(d.got); film('next', { toBlob: (f) => f(d.b) }, d.got); } break;
      case 'until': d.b = Math.min(d.b, END + 20); this.o.until = d.b; if (mine) { given.until = d.b; if (this.o.short && plan.length && d.b < given.start - 1 && secAt(d.b) - secAt(OPEN) < 40) plan.unshift(given.start); } if (next && next.o.until && next.o.until < now.o.until + 12) skip(); break;      // (the second would reach hardly further than the first does)
      case 'fed': this.fed = true; turns(); break;
      case 'ready': this.ready = this.fed = true; turns(); if (mine) begin(); else { if (!this.o.until) all = true; more(); hand(); } break;
      case 'wait': if (mine) wait(); break;
      // (what was asked for lies before the stretch that this one has: the whole does it)
      case 'back': if (mine) { goal = { f: d.f, a: d.a }; if (stands() === 'play') now.say('do', { f: 'pause', a: [false] }); if (!next) behind(); wait(); } break;
    }
  }
}
const rests = (s) => s === 'title' || s === 'pause' || s === 'card', stands = () => now.st.state, beat = () => now.st.b;

// ---------------------------------------------------------------- the opening
export async function run(o) {
  given = o; held = !!(film('chapters') && outside().held); if (!held) note(!document.hidden); const at = !held && film('chapters') && film('place'), pct = at && at.pct > 0 ? at.pct : 0, far = !!o.until && pct > 0 && beatOf(pct) > (o.start || o.until) - 12;
  // (what a button asks goes to the one that is shown)
  const to = (f) => (...a) => { flush(); now.say('do', { f, a }); };
  ui.init({ sides: false, skip: to('skip'), pause: to('pause'), resume: to('resume'), again: to('again'), home: to('home'), next: to('next'), auto: () => { music.setRate(ui.SET.auto || 1); to('auto')(); }, quality: to('quality'), leap, where: () => Math.round(pctAt(beat())), film: () => { const f = film('chapters'); return f && f.names ? f : null; }, starting: () => ['starting', 'dead'].includes(stands()), sheet }, music);
  document.documentElement.classList.add('loading'); if (film('chapters')) document.documentElement.classList.add('film'); window.__settings = ui.settings; window.__again = to('again'); ui.show('title');
  tune = music.prepare((v) => { heard = v; for (const r of [now, next, after]) if (r) r.say('heard', { v }); });
  bar = ui.bar(OPEN, END, secAt, (b, done) => { flush(); if (!next || done && here(b)) now.say('scrub', { b, done }); else if (done) leap(pctAt(b), null); }, (on) => film(on ? 'title' : stands() === 'play' ? 'playing' : 'paused'));
  const start = held && !!outside().start, whole = !o.until && !o.start, chain = CHAIN && !!o.start && !pct && (!held || start); if (chain) { plan = o.plan.slice(1); given.until = o.start; } now = new Runner({ w: o.first, canvas: $('cv'), until: chain ? o.start : whole ? 0 : far ? END + 20 : o.until, since: far, short: chain, behind: held, place: at || null }); if (far) given.until = END + 20; pair = !whole; if (held) { now.turn = true; now.say('feed'); watch(); } else if (pair && MANY && !chain) behind(); if (chain && !held) hold(); hands(); requestAnimationFrame(turn);
  window.__come = come;
}
// (a processor with few cores: the first stretch is built first, and only what comes after that goes on side by side)
const MANY = (navigator.hardwareConcurrency || 4) > 5; let pair = false, plan = [];
// (not on a phone: three at once take more memory there, and one stop in the middle of the song costs more than the three seconds won before it)
const CHAIN = Q.get('two') !== '2';
// (built while a song is played: its first second, all pictures unpacked at once and three helpers of its own, is what made the pictures late. So one after the other then, and one helper)
const gentle = (r) => { try { return !now || r === now ? held && film('front').state === 'play' : now.ready; } catch { return false; } };
function behind(until = 0) { const exact = plan.length > 1; const c = document.createElement('canvas'); c.style.cssText = 'transition:none;opacity:1;visibility:hidden'; (next ? next.canvas : $('cv')).before(c); const r = new Runner({ canvas: c, until, exact, behind: true }); if (next) after = r; else next = r; turns(); }
// (the chain: the second is begun as soon as the scenes of the first stand, the third when the second is ready: never two that build at once beside the one that is played)
function more() { if (held || after || !plan.length || !(next || now).packed || next && !next.ready) return; const o = plan.shift(); behind(o); }
// the second one is not needed any more, or cannot go on: the third moves up
function skip() { const r = next; next = after; after = null; r.gone(); r.canvas.remove(); if (!next) behind(plan.length ? plan.shift() : 0); else more(); turns(); }
// one card serves them all. The programs of the first one are made first, then those of the next (engine/early.js); while the song plays the one behind
// goes in small steps, and whenever a picture comes late it leaves the card alone for a while, longer each time it happens again. It gets as much time as it
// gives away, and all of it when the end of the first stretch comes near: to stop there and wait would be worse than any picture that is late
let hush = 0, until = 0; function turns() { const L = [now, next, after]; for (let i = 1; i < 3; i++) if (L[i] && L[i - 1].fed && !L[i].turn) { L[i].turn = true; L[i].say('feed'); } if (next && next.fed && !now.ready) now.say('all fed'); }
// held: the page that is played is looked at from here, and the card left to it in the same way
let looks = 0; function watch() { let was = { state: '', late: 0 }; looks = setInterval(() => { const st = film('front'); if (!st || !st.state) return; const on = st.state === 'play', t = performance.now(); if (on !== (was.state === 'play')) now.say('played', { v: on });
  if (on && st.late > was.late && t > until + hush) { hush = t - until < 3000 ? Math.min(600, hush * 2) : 100; until = t + hush; now.say('quiet', { ms: hush }); } was = { state: st.state, late: st.late }; }, 50); }
// it is this chapter's turn. What was chosen meanwhile in another chapter's settings is taken over. to: { pct }, where to begin
let first = 0; function come(to) {
  if (!held || over) return; held = false; clearInterval(looks); note(!document.hidden); ui.reread(); music.reread(); now.say('kept', { all: kept() }); now.say('played', { v: false }); now.say('alone', { v: true }); first = to && to.pct > 0 ? to.pct : 0; if (pair) { if (now.o.short) { since = performance.now(); if (!first) hold(); more(); } else behind(0); } if (stood) begin();
}
function kind(d, was) { const on = d.state === 'play'; const rest = after ? [next, after] : [next]; if (on !== (was.state === 'play')) for (const r of rest) r.say('played', { v: on }); const t = performance.now(); if (!on || d.late <= was.late || t < until + hush) return;
  if ((secAt(given.until) - secAt(d.b)) / music.rate < next.guess * 1.25 + 4) return; hush = t - until < 3000 ? Math.min(600, hush * 2) : 100; until = t + hush; for (const r of rest) r.say('quiet', { ms: hush }); }
// the first one stands: as main.js does it at the end of its load()
// (Jerry, 12-30, after playing on his phone: rather a longer wait than a song that stutters, but no more than twelve seconds from the tap. So the song does not begin as soon as its beginning stands, but when
// the whole stands, or HOLD ms after the tap: whatever is built before that is not built beside the play. And all its files are to be there, the song itself as well, for which a slow net gets until FILES ms.
// While the menu is open there is all the time in the world. Meanwhile the bar goes on: half for what is done, half for the time)
const HOLD = 11500, FILES = 20000; let all = false, since = 0, filed = false, bar1 = 0, tells = 0; const holds = () => tells !== 0, waitedFor = () => { let t; try { t = parent === window ? undefined : parent.tapped; } catch { /* in a page of another address */ } return t === 0 ? 0 : performance.now() - Math.max(since, t ? t - performance.timeOrigin : 0); };      // (parent.tapped: when a song was chosen on the menu; 0: it is still open)
function tell() { if (over || held) return; const e = Math.min(1, waitedFor() / HOLD), part = since ? 0 : 0.45; bar1 = Math.max(bar1, Math.min(0.99, all && filed ? 0.99 : part * (now.ready ? 1 : now.k) + (1 - part) * e)); ui.loading(bar1, Math.max(0.5, (HOLD - waitedFor()) / 1000), Math.max(0.5, (HOLD - waitedFor()) / 1000)); }
function hold() { if (tells) return; const B = window.__bring; Promise.all([tune, B && B.all].map(p => Promise.resolve(p).catch(() => {}))).then(() => { filed = true; }); tells = setInterval(tell, 100); }
const enough = async () => { while (!over && !((all || waitedFor() > HOLD) && (filed || waitedFor() > FILES))) await nap(50); clearInterval(tells); tells = 0; };
async function begin() {
  if (held) { stood = true; film('ready'); return; } if (tells) await enough(); else if (!pair) await Promise.race([Promise.all([tune, window.__bring && window.__bring.all]).catch(() => {}), nap(FILES)]); if (over) return; if (now.o.behind) now.say('wake');
  const B = window.__bring; if (!pair) setTimeout(safe, 5000); if (B) { B.end(); if (Q.has('times')) B.show(); }
  open(); if (first) { const p = first; first = 0; leap(p, null); }
}
function open() {
  document.documentElement.classList.remove('loading'); const on = film('ready', () => now.say('go'), !!ui.SET.auto, () => stands() === 'play' ? (secAt(END) - secAt(beat())) / music.rate : Infinity); if (on) document.body.classList.add('film');
}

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
      now = B; up(); const first = B.ask('adopt', { S }); if (waiting) { waiting = false; $('title').classList.add('ready'); if (goal !== null) { B.say('do', goal); goal = null; } else B.say('do', { f: 'resume' }); }
      await first; if (S.state === 'card' && !B.o.until) setTimeout(() => { if (!over) film('whole'); }, 5000);      // (whoever lingers at the card: the next chapter need not wait for that)
      while (B.st.state === 'card' || B.st.drawn < 2) await B.news(); show(old, B, S.state === 'card'); return;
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
function up() { next = after; after = null; if (now.o.until) given.until = now.o.until; if (next && stands() === 'play') next.say('played', { v: true }); more(); }
// a note on the device that this is being tried. It goes when all is well, or when the player leaves: if it is still there next time, the page fell over here, most
// likely for want of memory, and the chapter is built in the page itself (../bring.js, fell)
let sound = false; const note = (on) => { try { if (on) localStorage.setItem('your-name.plain', `${given.code} ${Date.now()}`); else localStorage.removeItem('your-name.plain'); } catch { /* a private window */ } }, safe = () => { if (!over) { sound = true; note(false); film('whole'); } };      // (whole: the next chapter may be built ahead now)
const nap = (ms) => new Promise(r => setTimeout(r, ms));
function show(old, B, soft) {
  B.canvas.style.visibility = ''; old.canvas.id = ''; B.canvas.id = 'cv'; B.canvas.classList.add('on'); old.say('sleep'); const c = old.canvas; c.style.transition = soft ? 'opacity .35s' : 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 0; setTimeout(() => { c.remove(); old.gone(); }, soft ? 500 : 120); }));
  handing = false; performance.mark('two shown'); if (!B.o.until) { setTimeout(safe, 5000); two.shown = performance.now(); } else if (next) hand();
}
// the first stretch is over, or somebody wants to go further than it reaches, and the whole is not there yet: then it is waited for, as at the start
// The one that has been played sleeps meanwhile, under its last picture, and the other has the card to itself
function wait() { if (!next) return lost(now, 'nothing after the first stretch'); waiting = true; now.say('sleep'); next.say('alone', { v: true }); $('title').classList.remove('ready'); ui.show('title'); ui.loading(next.k, next.secs); if (next.ready) hand(); }
function leap(pct, of) {
  if (of !== null && film('leap', of, pct) !== 'here') return; if (pair && !next && !two.shown) behind(); while (next && next.o.until && !next.o.since && beatOf(pct) >= next.o.until - 12 && beatOf(pct) >= given.until - 12 && !handing) skip(); if (!next || !now.o.since && beatOf(pct) < given.until - 12) { if (waiting) { waiting = false; goal = null; $('title').classList.add('ready'); now.say('wake'); next.say('alone', { v: false }); } flush(); now.say('do', { f: 'leap', a: [pct, null] }); return; }
  goal = { f: 'leap', a: [pct, null] }; if (stands() === 'play') now.say('do', { f: 'pause', a: [false] }); nearer(pct); wait();
}
// the whole will be a while: the place that was asked for is built by itself, in front of it
function nearer(pct) {
  if (!CHAIN || !next || next.ready || handing || next.k > 0.8) return; if (next.o.until) { const r = next; next = after; after = null; r.gone(); r.canvas.remove(); if (!next) behind(); }
  const c = document.createElement('canvas'); c.style.cssText = 'transition:none;opacity:1;visibility:hidden'; now.canvas.before(c); after = next; next = new Runner({ canvas: c, until: END + 20, since: true, behind: true, place: { pct } }); after.say('played', { v: true }); turns();
}
// (is that beat in what is built already? While it is not all there, the picture does not follow the hand along the bar: it goes to the place when the hand lets go, and what is not built yet is waited for, as after a jump in the settings)
const here = (b) => now.o.since ? !!now.o.place && b > beatOf(now.o.place.pct) : b < given.until - 12;
const beatOf = (pct) => { let a = START, z = END; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (pctAt(m) < pct) a = m; else z = m; } return a; };
// one of the two could not go on. The one nobody sees: tried once more, and then no more. The one that is shown: the page begins again, and builds the chapter itself
function lost(r, why) { console.warn('beside the page:', why); if (r.dead || over) return; if (held) { over = true; clearInterval(looks); r.gone(); film('gone'); return; } if (r !== now && !(waiting && r === next) && stands() !== 'load') { r.gone(); r.canvas.remove(); if (r === next) { next = after; handing = false; } after = null; if (!next && !again++) behind(); else if (next) { if (next.o.until && !again++) behind(); turns(); if (next.ready) hand(); } return; } over = true; for (const q of [now, next, after]) if (q) q.gone(); note(true); location.reload(); }
let again = 0;

// ---------------------------------------------------------------- what the page tells, picture by picture
let bar, was = {}, wore = skin; const watched = ['quality', 'guide', 'calm', 'auto'];
function flush() { for (const n of watched) if (was[n] !== ui.SET[n]) { was[n] = ui.SET[n]; for (const r of [now, next, after]) if (r) r.say('set', { n, v: was[n] }); } if (wore !== skin) { wore = skin; for (const r of [now, next, after]) if (r) r.say('kept', { all: kept() }); } }
function turn(t) { if (over) return; requestAnimationFrame(turn); music.sync(t); flush(); const c = { ...clock(), k: 'clock' }; for (const r of [now, next, after]) if (r && r.st.state !== 'load') r.post(c); bar.at(beat()); reel(beat(), stands(), music.rate); }
// (the settings lie over the game: it must know, or a key would go to both)
function sheet(on) { film('sheet', on); Promise.resolve().then(() => { now.say('at', { at: ui.at() }); }); }

// ---------------------------------------------------------------- the hand (main.js: the same rules)
function hands() {
  const wake = () => { if (!music.mute) { const c = music.open(); if (c && c.state !== 'running') c.resume().catch(() => {}); } }, busy = () => held || waiting || holds() || stands() === 'load', all = (d) => { now.tap(d); if (next && handing) next.tap(d); };
  addEventListener('pointerdown', (e) => { wake(); if (e.target.closest && e.target.closest('button, input, a, #sheet, #bar')) return; if (bar.edge(e)) return; if (e.pointerType === 'mouse' && e.button || busy() || ui.at() === 'settings') return; all({ t: e.timeStamp > 0 && Math.abs(e.timeStamp - performance.now()) < 500 ? e.timeStamp : performance.now(), key: false }); });
  addEventListener('keydown', (e) => {
    if (e.repeat) return; wake(); const k = e.code, body = document.activeElement === document.body, state = stands(), back = k === 'Escape' || k === 'KeyP'; if (ui.at() === 'settings') { if (back) $('sBack').click(); return; } if (busy()) return;
    const go = k === 'KeyF' || k === 'Space' || k === 'ArrowUp' || k === 'Enter' && body; if (go) { if (k === 'Space' && !body && state !== 'play') return; e.preventDefault(); if (state !== 'play' && state !== 'title' && ui.look(false)) return; all({ t: e.timeStamp > 0 ? e.timeStamp : performance.now(), key: true }); return; }
    if (back && state === 'pause' && ui.look(false)) return; flush(); now.say('key', { code: k, key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, body });
  });
  addEventListener('contextmenu', (e) => e.preventDefault()); const seen = () => { for (const r of [now, next, after]) if (r) r.say('seen', { hidden: document.hidden, focus: document.hasFocus() }); }, pause = () => { if (busy()) return; now.say('do', { f: 'pause' }); };
  addEventListener('focus', seen); addEventListener('blur', () => { seen(); if (!ui.SET.auto) setTimeout(() => { if (!document.hasFocus()) pause(); }, 120); }); document.addEventListener('visibilitychange', () => { seen(); if (!over && !sound && !held) note(!document.hidden); if (document.hidden) pause(); });
  addEventListener('pagehide', () => { if (!over && !held) note(false); pause(); music.stop(0.05); });
  addEventListener('resize', () => { for (const r of [now, next, after]) if (r) r.say('size', size()); });
}
// (for the tools: which one is shown, and when the change was)
export const two = window.__two = { get now() { return now; }, get next() { return next; }, get after() { return after; }, music, leap, shown: 0 };
