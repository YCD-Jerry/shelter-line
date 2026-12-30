// The screens: title, play, pause, result, settings. They only show and ask; what happens is main.js's business (init).
// One look: thin white letters, one thin line in the line's own colour that is the loading, the best run and the result
// alike, one ring for what comes next, words for the rest. Nothing on the picture while playing but the pause sign.
import { Pace } from '../wait/comet.js';
import { t, apply, setLang, LANG } from './i18n.js';
import { load, save, saveFile } from './store.js';
import { SIDE } from './side.js';
import { pctAt } from './path.js';
import { CHART } from './chart.js';
import { skin, pick, locked } from './skinset.js';

const $ = (id) => document.getElementById(id), coarse = matchMedia('(pointer: coarse)').matches;
const CROWN = '<svg viewBox="0 0 24 24"><path d="M4.5 18 3 7.5l5 4 4-6.5 4 6.5 5-4L19.5 18Z"/></svg>';
export const SET = { quality: load('quality', 'auto'), guide: load('guide', false), calm: load('calm', matchMedia('(prefers-reduced-motion: reduce)').matches), auto: load('auto', 0) };      // (auto: 0, or the speed at which the level plays itself)
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 4];
let on = {}, skins = () => {}, back = 'title', now = 'title';

export function init(calls, music) {
  on = calls; apply(); $('hint').textContent = t(coarse ? 'touch' : 'key');
  const go = (id, f) => { $(id).onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); f(); }; };
  go('skipBtn', () => on.skip()); go('gear', settings); go('look', () => look(true)); go('unlook', () => look(false)); go('pauseBtn', () => on.pause()); go('goOn', () => on.resume()); go('pAgain', () => on.again()); go('pHome', () => on.home()); go('pSet', settings); { const b = $('pSide'), say = () => { b.textContent = t(SIDE.now === 'hers' ? 'hers' : 'his'); }; b.hidden = !on.sides; b.onclick = (e) => { e.stopPropagation(); b.blur(); SIDE.now = SIDE.now === 'hers' ? 'his' : 'hers'; say(); }; say(); }
  go('main', () => on.next()); go('cAgain', () => on.again()); go('cHome', () => on.home()); if (on.film()) for (const id of ['pHome', 'cHome']) { $(id).dataset.t = 'songs'; $(id).textContent = t('songs'); }      // (in the film page that is where the songs are chosen)
  go('tSet', settings); go('sBack', () => show(back));
  const seg = (id, get, set) => { const L = [...$(id).children], mark = () => L.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === get()))); L.forEach(b => { b.onclick = () => { set(b.dataset.v); mark(); }; }); mark(); return mark; };
  seg('lang', () => LANG, (v) => { setLang(v); $('hint').textContent = t(coarse ? 'touch' : 'key'); title(); lastly(); leapTo(); songSay(); opened(); });
  seg('quality', () => SET.quality, (v) => { SET.quality = v; save('quality', v); on.quality(); });
  { const F = round(); $('viewRow').hidden = !F; if (F) again.push(seg('view', () => F.view(), (v) => F.view(v))); }
  { const mark = seg('skin', () => skin, pick); skins = () => { mark(); for (const b of $('skin').children) b.disabled = locked(b.dataset.v); $('skinNote').hidden = !locked('phones'); }; }
  for (const k of ['guide', 'calm']) { const b = $(k), mark = () => b.setAttribute('aria-pressed', String(SET[k])); b.onclick = () => { SET[k] = !SET[k]; save(k, SET[k]); mark(); }; mark(); }
  const demos = [...document.querySelectorAll('.demo button')]; markAuto = () => { demos.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === SET.auto))); const e = $('demoTag'); e.hidden = !SET.auto; e.textContent = SET.auto + '×'; stay(); };
  demos.forEach(b => { b.onclick = (e) => { e.stopPropagation(); b.blur(); setAuto(+b.dataset.v); }; }); go('demoTag', () => setAuto(SPEEDS[(SPEEDS.indexOf(SET.auto) + 1) % SPEEDS.length])); markAuto();
  const range = (id, v, f, unit) => { const e = $(id), out = $(id + 'V'), put = () => { out.textContent = e.value + unit; e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min)); }; e.value = v; put(); e.oninput = () => { f(+e.value); put(); }; return (x) => { e.value = x; put(); }; };
  range('vol', Math.round(music.vol * 100), (v) => music.setVolume(v / 100), '');
  const setLat = range('lat', Math.round(music.latency * 1000), (v) => music.setLatency(v), ' ms');
  songPick(music);
  measure(music, (ms) => { music.setLatency(ms); setLat(ms); });
  leaps(); title();
}
// to any place (settings): of this chapter; played as one film, of any chapter or of the whole (on.film: the chapters' names, and
// which one this is; 0 is the whole). And, on the title, back to where one stopped the last time
let lastly = () => {}, leapTo = () => {};
function leaps() {
  const at = $('leapAt'), box = $('leapOf'); let F = null, of = 0;
  const say = () => { at.style.setProperty('--p', at.value / 99); $('leapSay').textContent = !F ? t('leap', { p: at.value }) : of ? t('leapIn', { n: F.names[of - 1], p: at.value }) : t('leapAll', { p: at.value }); at.setAttribute('aria-valuetext', at.value + '%'); for (const b of box.children) b.setAttribute('aria-pressed', String(+b.dataset.v === of)); };
  leapTo = () => { F = on.film(); box.hidden = !F; if (F) { of = F.at; box.replaceChildren(...[t('all'), ...F.names].map((n, i) => { const b = document.createElement('button'); b.dataset.v = i; b.textContent = n; b.onclick = () => { of = i; say(); }; return b; })); } at.value = F && !of ? 0 : Math.min(99, on.where()); say(); };
  at.oninput = say; $('leapGo').onclick = () => { $('leapGo').blur(); on.leap(+at.value, F ? of : null); };
  $('lastly').onclick = (e) => { e.stopPropagation(); on.leap(load('stopped', 0), null); }; lastly = () => { const s = load('stopped', 0); $('lastly').hidden = s < 2; $('lastly').textContent = t('lastly', { p: s }); };
}
// how far this run has come, for the next time the page is opened
export const stopped = (pct) => save('stopped', pct >= 99 ? 0 : pct);
// how long this opening took, step by step, and how much came over the net: a picture of this row says where a device is slow (../bring.js)
function opened() {
  const T = window.__bring && window.__bring.took; $('openedRow').hidden = !T; if (!T) return; const n = (v) => v < 10 ? v.toFixed(1) : Math.round(v); $('openedIn').textContent = t('openedIn', { s: Math.round(T.secs), m: n(T.down) });
}
// auto play on, off or at another speed, at any moment
let markAuto = () => {};
// (settings changed in another chapter while this one was waiting: two/shell.js, come)
const again = []; export function reread() { for (const k of Object.keys(SET)) SET[k] = load(k, SET[k]); setLang(load('lang', LANG)); for (const f of again) f(); }
// the film page round this one, if it can turn the picture (../../index.html, view)
const round = () => { try { return parent !== window && parent.film && parent.film.view ? parent.film : null; } catch { return null; } };
export function setAuto(v) { SET.auto = v; save('auto', v); markAuto(); on.auto(); }
// the song: chosen once by the player from their own files, kept in this browser (chart.json audio.ask: true)
function songPick(music) {
  const f = $('songFile'), b = $('song'); if (!CHART.audio.ask) return; b.hidden = $('songNote').hidden = false; const say = () => { b.textContent = t(music.own ? 'songOn' : 'song'); $('songNote').textContent = music.own ? '' : t('songNote'); }; songSay = say; say();
  b.onclick = (e) => { e.stopPropagation(); f.click(); };
  f.onchange = async () => { const q = f.files[0]; f.value = ''; if (!q) return; b.textContent = t('songRead'); const bytes = await q.arrayBuffer(), keep = bytes.slice(0); if (await music.use(bytes)) { saveFile(keep); say(); } else { b.textContent = t('song'); $('songNote').textContent = t('songNo'); } };
}
let songSay = () => {};
// how far you came, on the title
function title() {
  const b = load('best', null), e = $('bestRow'); e.innerHTML = ''; if (!b || !b.pct) return;
  const l = document.createElement('div'), p = document.createElement('p'); p.textContent = t('best', { p: b.pct }); e.append(l, p); run(l, b.pct, b.crowns);
}
// the thin line with its crowns: filled up to pct, the crowns you took lit
function run(e, pct, got, grow = false) {
  e.className = 'run'; e.innerHTML = '<div class="fill"></div>' + (CHART.crowns || []).map((c, i) => `<i class="${i < got ? 'got' : ''}" style="left:${pctAt(c.beat)}%">${CROWN}</i>`).join('');
  const f = e.firstChild; if (grow) { f.style.width = 0; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = pct + '%'; })); } else { f.style.transition = 'none'; f.style.width = pct + '%'; }
}
// (the line goes on evenly between two reports: ../wait/comet.js, Pace. A smaller k than the last one: another wait has begun)
let pace = null, paceAt = 0;
export function loading(k, secs) {
  const f = $('loadFill'); f.dataset.k = k; f.dataset.secs = secs.toFixed(2); if (k >= 1) { pace = null; f.style.transform = 'scaleX(1)'; $('title').classList.add('ready'); return; }
  if (pace) { if (k < pace.k - 0.02) pace.k = pace.x = k; pace.to(k, secs); return; } pace = new Pace(); pace.to(k, secs); paceAt = performance.now();
  const on = (t) => { if (!pace) return; f.style.transform = `scaleX(${pace.step(Math.min(0.1, Math.max(0, t - paceAt) / 1000)).toFixed(4)})`; paceAt = t; requestAnimationFrame(on); }; requestAnimationFrame(on);
}
// the bar at the lower edge: where we are, and dragged, where to go on from. a, z: the beats at its two ends; sec: the second a beat falls on
// While auto play is paused it stays, on every device; at any other time it comes when it is asked for (Jerry, 12-30)
let barOn = false, barOff = 0, dragging = false, stay = () => {}; const stays = () => now === 'pause' && !!SET.auto;
export function bar(a, z, sec, go, said) {
  const i = $('barAt'), s0 = sec(a), all = sec(z) - s0, clock = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, beat = () => a + (z - a) * i.value / 1000, say = (b) => { i.style.setProperty('--p', i.value / 1000); $('barNow').textContent = clock(sec(b) - s0); };
  const show = (on) => { clearTimeout(barOff); if (on === barOn || !on && stays()) return; barOn = on; document.body.classList.toggle('bar', on); said(on); }, later = (ms) => { clearTimeout(barOff); barOff = setTimeout(() => { if (!dragging) show(false); }, ms); }; $('barAll').textContent = clock(all); stay = () => { if (stays()) show(true); else if (barOn && !dragging) later(150); };
  const may = () => now !== 'title' && now !== 'settings' && !document.body.classList.contains('look'), low = (e) => e.clientY > innerHeight - (barOn ? 96 : 72) && (barOn || now === 'play' || e.clientX > 130 && e.clientX < innerWidth - 130);      // (the corners belong to the two names there)
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || dragging) return; if (low(e) && may()) show(true); else if (barOn) later(500); }); document.addEventListener('mouseleave', () => { if (barOn) later(500); });
  i.oninput = () => { dragging = true; say(beat()); go(beat(), false); }; i.onchange = () => { dragging = false; i.blur(); go(beat(), true); later(now === 'title' ? 0 : 1800); }; i.onkeydown = (e) => e.stopPropagation();
  return { at: (b) => { if (barOn && !dragging) { i.value = Math.round((b - a) / (z - a) * 1000); say(b); } }, edge: (e) => { if (e.pointerType === 'mouse' || !may() || e.clientY < innerHeight - 26) return false; show(true); later(4000); return true; } };
}
// a quiet passage, and what comes before the song: the way past it stands small in the corner, and only there
let pass = false, asked = false;
export function passing(v) { if (v !== pass) { pass = v; document.body.classList.toggle('pass', v); } }
// one line on the picture, LEVEL.says = [[from beat, to beat, { zh, en, ja }], ...]; null: none
let said = null; export function say(o) { if (o === said) return; said = o; if (o) $('say').textContent = o[LANG] || o.zh; $('say').classList.toggle('on', !!o); }
// time stands still until the player taps: after a moment one word says so
export function ask(v) { if (v !== asked) { asked = v; document.body.classList.toggle('ask', v); } }
export function show(name) {
  look(false); if (name !== now && (name === 'settings' || now === 'settings')) on.sheet(name === 'settings'); if (name === 'settings') { back = now; leapTo(); opened(); skins(); } now = name; document.body.dataset.ui = name;
  for (const id of ['title', 'pause', 'card', 'settings']) { const e = $(id), hide = id !== name; e.classList.toggle('off', hide); e.inert = hide; } if (name === 'title') { title(); lastly(); } songSay(); if (name !== 'settings') { for (const f of shut) f(); shut = []; } stay();
}
export const at = () => now;
// the settings, from any screen: out of the running song by way of the pause. closed(): waits until nobody is at them
export function settings() { if (now === 'settings') return; if (now === 'play') { on.pause(); if (on.starting()) return; } show('settings'); }
let shut = []; export const closed = () => now === 'settings' ? new Promise(r => shut.push(r)) : Promise.resolve();
// the paused picture alone. Answers whether anything has changed
let nearOff = 0; const B = document.body.classList, near = (v, ms = 0) => { clearTimeout(nearOff); B.toggle('near', v); if (ms) nearOff = setTimeout(near, ms, false); };
export function look(v) { if (v === B.contains('look') || v && now !== 'pause') return false; B.toggle('look', v); { const F = round(); if (F) F.alone(v); } near(v, 900); return true; }
addEventListener('pointermove', (e) => { if (B.contains('look') && e.pointerType === 'mouse') { if (e.clientX > innerWidth - 150 && e.clientY < 150) near(true); else if (B.contains('near')) near(true, 300); } }); addEventListener('pointerdown', (e) => { if (B.contains('look') && e.pointerType !== 'mouse') near(true, 4000); });
// r: main.js tally. At the end of the song it says perfect, or only that it is through
export const verdict = (r) => r.end ? t(r.why, r) : '';
export function card(r) {
  $('num').textContent = r.pct + '%'; run($('cRun'), r.pct, r.crowns, true); $('cWord').textContent = verdict(r);
  $('cGems').textContent = r.allGems ? `◆ ${r.gems} / ${r.allGems}` : ''; $('mainT').textContent = t(r.revive ? 'revive' : 'retry'); $('cAgain').hidden = !r.revive;
  const b = load('best', { pct: 0, crowns: 0 }); if (!r.auto && !r.jump) save('best', { pct: Math.max(b.pct, r.pct), crowns: Math.max(b.crowns, r.crowns) }); show('card');
}
export const pauseAt = (pct) => { $('pWhere').textContent = pct + '%'; };

// the sound's delay, measured: eight clicks, a tap on each; the middle one of how late the taps were
function measure(music, done) {
  const b = $('measure'); let T = null, L = [];
  const stop = () => { const d = L.sort((a, c) => a - c); T = null; b.classList.remove('live'); const mid = d[d.length >> 1]; if (d.length < 5 || d[d.length - 2] - d[1] > 0.12) { b.textContent = t('few'); return; } const ms = Math.max(-100, Math.min(400, Math.round(mid * 1000 / 5) * 5)); b.textContent = t('measured', { v: ms }); done(ms); };
  b.onpointerdown = async (e) => { e.stopPropagation(); if (T) { const x = e.timeStamp / 1000, n = T.reduce((a, c) => Math.abs(c - x) < Math.abs(a - x) ? c : a); if (Math.abs(n - x) < 0.35) L.push(x - n); return; }
    const c = music.open(); if (!c) return; await c.resume(); b.classList.add('live'); b.textContent = t('measuring'); L = []; const t0 = c.currentTime + 0.8, p0 = performance.now() / 1000 + 0.8; T = [];
    for (let i = 0; i < 8; i++) { music.click(t0 + i * 0.6); T.push(p0 + i * 0.6); } setTimeout(stop, 8 * 600 + 1000); };
}
