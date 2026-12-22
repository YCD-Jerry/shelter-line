// The look of the screens (2026-12-22, second time). Jerry 02:26: stay close to the original game, simple and light, not
// like a pixel game. So: the thin, round lettering and the open space of the first Dancing Line; dark ink on a warm, pale
// wash over the picture (white where the picture is behind a pause or a result); hairlines, thin rings and one soft pink.
// index.html has the layout and the colours, main.js the behaviour. Nothing here knows about the game.
const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- typefaces (ui/make_fonts.py cuts them to the words of i18n.js)
// (added here and not in the style sheet so that the packed builds, which follow new URL(..., import.meta.url), carry them)
for (const [family, url, weight] of [
  ['Poiret One', new URL('./ui/poiret.woff2', import.meta.url), '400'],
  ['Jost', new URL('./ui/jost.woff2', import.meta.url), '100 900'],
  ['Shelter SC', new URL('./ui/sc-300.woff2', import.meta.url), '300'],
  ['Shelter SC', new URL('./ui/sc-400.woff2', import.meta.url), '400'],
  ['Shelter JP', new URL('./ui/jp-300.woff2', import.meta.url), '300'],
  ['Shelter JP', new URL('./ui/jp-400.woff2', import.meta.url), '400'],
]) try { document.fonts.add(new FontFace(family, `url(${url.href}) format("woff2")`, { weight, display: 'swap' })); } catch { /* the system's own typeface does */ }

// ---------------------------------------------------------------- the percentage counts up while the bar runs to it
let cnt = 0;
export function countTo(el, pct, ms = 1000) {
  const my = ++cnt, t0 = performance.now(); el.setAttribute('aria-label', pct + '%');
  const set = v => { el.textContent = v + '%'; }; set(0);
  const step = () => { if (my !== cnt) return; const k = Math.min(1, (performance.now() - t0) / ms); set(Math.round(pct * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- what is on the screen, for the style sheet: body[data-ui] = title / play / pause / card
const LAYERS = ['title', 'pause', 'card'];
export const screenNow = () => { const up = LAYERS.filter(id => !$(id).classList.contains('hidden')); return up.includes('pause') ? 'pause' : up[0] || 'play'; };
const mark = () => { const s = screenNow(); if (document.body.dataset.ui === s) return; document.body.dataset.ui = s; if (document.activeElement && document.activeElement.closest('.menu')) document.activeElement.blur(); };
new MutationObserver(mark).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); mark();

// the arrow keys go through the buttons of a screen, Enter takes one (a button does that by itself)
addEventListener('keydown', e => {
  const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d || !$('settings').classList.contains('hidden') || screenNow() === 'play') return;
  const all = [...$(screenNow()).querySelectorAll('.menu button')].filter(b => b.offsetParent !== null); if (!all.length) return;
  e.preventDefault(); const i = all.indexOf(document.activeElement); all[i < 0 ? 0 : (i + d + all.length) % all.length].focus();
});

// ---------------------------------------------------------------- loading: a hairline under the name. It creeps by itself while the
// world is being built (the page stands still then, a transform goes on), and follows the real steps from the first one
let own = false, atK = 0;
export function loadTo(k) {
  if (k <= atK) return; atK = k; const f = $('loadFill');
  if (!own) { own = true; const x = getComputedStyle(f).transform; f.style.animation = 'none'; f.style.transform = x === 'none' ? 'scaleX(.02)' : x; void f.offsetWidth; }
  f.style.transform = `scaleX(${k})`;
  if (k >= 1) setTimeout(() => $('title').classList.add('loaded'), 420);
}

// ---------------------------------------------------------------- sliders: the part already passed is coloured
export const paint = (el) => { const v = (el.value - el.min) / (el.max - el.min || 1); el.style.setProperty('--p', v.toFixed(4)); };

// ---------------------------------------------------------------- the song's line at the top and auto play's bar at the bottom: 'hover'
// (they come out when the mouse is at that edge, and in the pause), 'always' or 'never'; the style sheet reads both marks
export const showBars = mode => { document.body.dataset.bars = mode; };
{ let off = 0; const peek = (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const c = document.body.classList;      // (a bar being dragged stays)
    c.toggle('peek-top', e.clientY < 64); const low = e.clientY > innerHeight - 96; if (low) { clearTimeout(off); off = 0; c.add('peek-low'); } else if (!off && c.contains('peek-low')) off = setTimeout(() => { off = 0; c.remove('peek-low'); }, 500); };
  addEventListener('pointermove', peek, { passive: true }); addEventListener('pointerup', peek, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { clearTimeout(off); off = 0; document.body.classList.remove('peek-top', 'peek-low'); }); }

// ---------------------------------------------------------------- the sheet (settings, places): pages behind tabs
export function openPage(name) {
  const sheet = $('sheet'); sheet.dataset.page = name; const set = name !== 'places';
  for (const p of sheet.querySelectorAll('[data-pane]')) p.hidden = p.dataset.pane !== name;
  for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.v === name); b.setAttribute('aria-selected', b.dataset.v === name); }
  $('tabs').hidden = !set; $('sheetName').dataset.i18n = set ? 'settings' : 'places'; $('sheetBody').scrollTop = 0;
}
for (const b of $('tabs').children) b.addEventListener('click', e => { e.stopPropagation(); openPage(b.dataset.v); });
openPage('play');

// the places: one picture each, cut from one sheet (ui/places.webp, 4 across; ui/make_places.cjs)
const PICS = new URL('./ui/places.webp', import.meta.url).href;
export function drawPlaces(box, n, { cur, locked, name, go }) {
  box.innerHTML = ''; box.classList.toggle('locked', locked); const rows = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) {
    const b = document.createElement('button'), im = document.createElement('i'), s = document.createElement('span');
    b.className = 'place' + (i === cur ? ' on' : ''); b.dataset.i = i; b.disabled = locked; s.textContent = name(i);
    im.style.backgroundImage = `url(${PICS})`; im.style.backgroundPosition = `${(i % 4) / 3 * 100}% ${Math.floor(i / 4) / (rows - 1) * 100}%`; im.style.backgroundSize = `400% ${rows * 100}%`;
    b.append(im, s); b.addEventListener('click', e => { e.stopPropagation(); go(i); }); box.appendChild(b);
  }
}

// ---------------------------------------------------------------- the skins' pictures: a turn of the line seen from above, its lit top and its side
const LOCK = '<svg class="lock" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 9V6.7a4 4 0 0 1 8 0V9M4 9h12v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';
export function skinPic(kind) {
  const round = kind === 'flow', way = 'M22 70 60 48 32 32 66 12', j = round ? 'round' : 'miter';
  const pen = (c, w, dy = 0, more = '') => `<path d="${way}" transform="translate(0 ${dy})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="${j}" stroke-linecap="${round ? 'round' : 'butt'}" ${more}/>`;
  let s = '<svg viewBox="0 0 96 88" aria-hidden="true">';
  if (round) s += pen('#ff9cc6', 26, 2, 'opacity=".22"') + pen('#ff9cc6', 19, 2, 'opacity=".3"');
  if (kind === 'glow') s += '<defs><radialGradient id="skg"><stop offset="0" stop-color="#ff8fc0" stop-opacity=".75"/><stop offset="1" stop-color="#ff8fc0" stop-opacity="0"/></radialGradient></defs><circle cx="64" cy="14" r="22" fill="url(#skg)"/>';
  s += round ? pen('#f58ab6', 12, 2) + pen('#ffc0da', 7, 0) : pen('#d26c9c', 11, 6) + pen('#d26c9c', 11, 3) + pen(kind === 'plain' ? '#f3a3c2' : '#ff9cc4', 11, 0);
  if (kind === 'phones') s += '<g fill="none" stroke="#5b4a57" stroke-linecap="round"><path d="M55 20C53 4 71-2 76 11" stroke-width="2"/><path d="M55 19v5M76.5 10v5" stroke-width="5.5"/></g><path d="M84 32V20.5l6 2" fill="none" stroke="#e8739f" stroke-width="1.3"/><circle cx="82.3" cy="32" r="2" fill="#e8739f"/>';
  return s + '</svg>';
}
for (const b of $('skinSeg').children) b.insertAdjacentHTML('afterbegin', skinPic(b.dataset.v) + LOCK);

// ---------------------------------------------------------------- the diamonds of a run
export const gemRow = (got, all) => `<svg viewBox="0 0 22 20" aria-hidden="true"><path d="M5.5 2h11L21 7.5 11 18.5 1 7.5ZM1 7.5h20M7.5 7.5 11 18.5l3.5-11L11 2 7.5 7.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg><b>${got}/${all}</b>`;

// ---------------------------------------------------------------- the author's page on X (Jerry 2026-12-22: the app where there is one, else the website; on a computer the website)
// An iPhone, and the packed Android app, hand an ordinary x.com link to the X app by themselves when it is installed.
// Chrome on Android often keeps it in the browser: there the link names the app, with the website to fall back on.
// (Not inside another page's frame: a frame may not be allowed to open apps, and the link would do nothing.)
{ const a = $('authorGo'), ua = navigator.userAgent;
  if (/Android/i.test(ua) && !/; wv\)/.test(ua) && window.top === window) { a.href = `intent://${a.host}${a.pathname}#Intent;scheme=https;package=com.twitter.android;S.browser_fallback_url=${encodeURIComponent(a.href)};end`; a.removeAttribute('target'); } }
