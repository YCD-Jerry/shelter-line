// The look of the screens (2026-12-22, Jerry: "现在ui不太行"). One idea runs through all of them: the screens are made of the
// line you play with. The name of the game and the percentages are written by it, in right angles, as a solid body lit
// from above; in every menu it comes down the side and turns into the row you are on; the loading, the progress, the
// sliders and the switches are the line and its head. index.html has the layout and the colours, main.js the behaviour.
// Nothing here knows about the game: it only draws what it is given.
const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- typefaces (ui/make_fonts.py cuts them to the words of i18n.js)
// (added here and not in the style sheet so that the packed builds, which follow new URL(..., import.meta.url), carry them)
for (const [family, url, d] of [
  ['Sora', new URL('./ui/sora.woff2', import.meta.url), { weight: '100 800' }],
  ['Shelter SC', new URL('./ui/sc-500.woff2', import.meta.url), { weight: '500' }],
  ['Shelter SC', new URL('./ui/sc-700.woff2', import.meta.url), { weight: '700' }],
  ['Shelter JP', new URL('./ui/jp-500.woff2', import.meta.url), { weight: '500' }],
  ['Shelter JP', new URL('./ui/jp-700.woff2', import.meta.url), { weight: '700' }],
]) try { document.fonts.add(new FontFace(family, `url(${url.href}) format("woff2")`, { ...d, display: 'swap' })); } catch { /* the system's own typeface does */ }

// ---------------------------------------------------------------- writing with the line
// Each sign is a path of straight strokes in a box H high (y down), W its width; the stroke is T thick.
const H = 50, T = 11;
const G = {
  S: [32, 'M36 0H0V25H32V50H-4'], H: [32, 'M0-5.5V55.5M32-5.5V55.5M0 25H32'], E: [28, 'M31 0H0V50H31M0 25H28'], L: [27, 'M0-5.5V50H30'], T: [34, 'M-3 0H37M17 0V55.5'],
  R: [32, 'M0 55.5V0H31V26H0M15 26L31.5 55'],
  0: [31, 'M0 0H31V50H0Z'], 1: [10, 'M-5.5 0H10V55.5'], 2: [31, 'M-4 0H31V25H0V50H35'], 3: [30, 'M-4 0H30V50H-4M2 25H30'], 4: [31, 'M0-5.5V27H31M31-5.5V55.5'],
  5: [31, 'M35 0H0V25H31V50H-4'], 6: [31, 'M33 0H0V50H31V24H0'], 7: [29, 'M-5.5 0H29V55.5'], 8: [31, 'M0 0H31V50H0ZM0 25H31'], 9: [31, 'M31 26H0V0H31V50H-2'],
  '%': [40, 'M0 0H11V13H0ZM29 37H40V50H29ZM36-2L4 52'],
};
const KERN = { LT: -13 };
const DEEP = 7;                          // how far the body goes down behind the face
let nWrite = 0;
/** The string s as an SVG picture of the line's body: a lit face and a deeper side. */
export function lineText(s, { gap = 19, deep = DEEP } = {}) {
  let x = 0, d = '', was = '';
  for (const c of String(s)) { const g = G[c]; x += KERN[was + c] || 0; was = c; if (!g) { x += 22; continue; } d += `<path transform="translate(${x} 0)" d="${g[1]}"${c === '%' ? ' class="thin"' : ''}/>`; x += g[0] + gap; }
  const p = T / 2 + 0.5, w = x - gap + 2 * p + deep, h = H + 2 * p + deep, id = 'lt' + (++nWrite);
  let side = ''; for (let i = deep; i > 0; i--) side += `<use href="#${id}" x="${i}" y="${i}"/>`;
  return `<svg class="lt" viewBox="${-p} ${-p} ${w} ${h}" style="aspect-ratio:${w.toFixed(1)}/${h.toFixed(1)}" fill="none" stroke-width="${T}" aria-hidden="true"><defs><g id="${id}">${d}</g></defs><g class="side">${side}</g><use class="face" href="#${id}"/></svg>`;
}
{ const h = $('word'); h.innerHTML = lineText('SHELTER') + `<span class="fill"><span>${lineText('SHELTER')}</span></span>`; }

// the percentage counts up while the bar runs to it
let cnt = 0;
export function countTo(el, pct, ms = 1000) {
  const my = ++cnt, t0 = performance.now(), set = v => { el.innerHTML = lineText(v + '%', { gap: 18 }); };
  el.setAttribute('aria-label', pct + '%'); set(0); let shown = 0;
  const step = () => { if (my !== cnt) return; const k = Math.min(1, (performance.now() - t0) / ms), v = Math.round(pct * (1 - (1 - k) ** 3)); if (v !== shown) set(shown = v); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- menus: the line comes down the side and turns into the row you are on
function rail(menu) {
  const line = document.createElement('i'); line.className = 'rail'; menu.prepend(line);
  const rows = () => [...menu.querySelectorAll('.mi')].filter(e => e.offsetParent !== null);
  let at = null;
  const to = (el) => {
    const all = rows(); if (!all.length) return; if (!el || !all.includes(el)) el = all.find(e => e.classList.contains('main')) || all[0];
    at = el; for (const e of all) e.classList.toggle('at', e === el);
    const from = $(menu.dataset.from);          // the line it comes down from (the one under the name, the progress bar), or the top of the menu
    const up = from && getComputedStyle(from.parentNode).display !== 'grid' ? menu.getBoundingClientRect().top - from.getBoundingClientRect().top : 0;
    line.style.setProperty('--up', Math.max(0, up) + 'px'); line.style.setProperty('--y', el.offsetTop + el.offsetHeight / 2 + 'px');
  };
  menu.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const el = e.target.closest('.mi'); if (el) to(el); } });
  menu.addEventListener('pointerleave', () => { if (!menu.contains(document.activeElement)) to(null); });
  menu.addEventListener('focusin', e => { const el = e.target.closest('.mi'); if (el) to(el); });
  const again = () => to(at && at.offsetParent !== null ? at : null);
  new ResizeObserver(again).observe(menu);
  return { menu, rows, to, again, move(d) { const all = rows(); if (!all.length) return; const i = all.indexOf(document.activeElement), n = i < 0 ? (d > 0 ? Math.min(1, all.length - 1) : all.length - 1) : (i + d + all.length) % all.length; all[n].focus(); } };
}
const rails = [...document.querySelectorAll('.menu')].map(rail);
export const railsReset = () => { for (const r of rails) r.to(null); };

// what is on the screen, for the style sheet: body[data-ui] = title / play / pause / card
const LAYERS = ['title', 'pause', 'card'];
export const screenNow = () => { const up = LAYERS.filter(id => !$(id).classList.contains('hidden')); return up.includes('pause') ? 'pause' : up[0] || 'play'; };
let due = false;
const mark = () => { const s = screenNow();
  if (s !== 'play' && !due) { due = true; requestAnimationFrame(() => { due = false; for (const r of rails) r.again(); }); }      // (a line of words came or went: the way down is longer or shorter)
  if (document.body.dataset.ui !== s) { document.body.dataset.ui = s; if (document.activeElement && document.activeElement.closest('.menu')) document.activeElement.blur(); requestAnimationFrame(railsReset); } };
new MutationObserver(mark).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); mark();

// up and down go through the menu, Enter takes the row (a button does that by itself)
addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  if (!$('settings').classList.contains('hidden')) return;
  const r = rails.find(x => x.rows().length && x.menu.closest('.layer') === $(screenNow())); if (!r) return;
  e.preventDefault(); r.move(e.key === 'ArrowDown' ? 1 : -1);
});

// ---------------------------------------------------------------- loading: the line runs under the name and fills it
let own = false, atK = 0;
export function loadTo(k) {
  if (k <= atK) return; atK = k; const box = $('title');
  if (!own) { own = true; const x = getComputedStyle($('loadFill')).transform.match(/matrix\(([-\d.e]+)/); box.style.setProperty('--k', x ? x[1] : 0.02); box.classList.add('own'); void box.offsetWidth; }
  box.style.setProperty('--k', k);
  if (k >= 1) setTimeout(() => box.classList.add('loaded'), 420);
}

// ---------------------------------------------------------------- sliders: the part already passed is the line
export const paint = (el) => { const v = (el.value - el.min) / (el.max - el.min || 1); el.style.setProperty('--p', v.toFixed(4)); };

// ---------------------------------------------------------------- the sheet (settings, places): pages behind tabs
export function openPage(name) {
  const sheet = $('sheet'); sheet.dataset.page = name; const set = name !== 'places';
  for (const p of sheet.querySelectorAll('[data-pane]')) p.hidden = p.dataset.pane !== name;
  for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.v === name); b.setAttribute('aria-selected', b.dataset.v === name); }
  $('tabs').hidden = !set; $('sheetName').dataset.i18n = set ? 'settings' : 'places'; $('sheetBody').scrollTop = 0;
}
for (const b of $('tabs').children) b.addEventListener('click', e => { e.stopPropagation(); openPage(b.dataset.v); });
openPage('play');

// the places: one picture each, cut from one sheet (ui/places.webp, 4 across; ui/make_places.sh)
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

// ---------------------------------------------------------------- the skins' pictures: the head and a turn of the line, as it looks in play
const ISO = (x, y, a, b, h, c) => {      // a box on the floor seen from the corner: (x, y) its near lower corner, a along right, b along left, h up
  const ax = a * 0.87, ay = -a * 0.5, bx = -b * 0.87, by = -b * 0.5;
  return `<path fill="${c[2]}" d="M${x} ${y}l${ax} ${ay}v${-h}l${-ax} ${-ay}Z"/><path fill="${c[1]}" d="M${x} ${y}l${bx} ${by}v${-h}l${-bx} ${-by}Z"/><path fill="${c[0]}" d="M${x} ${y - h}l${ax} ${ay}l${bx} ${by}l${-ax} ${-ay}Z"/>`; };
export function skinPic(kind) {
  const c = kind === 'plain' ? ['#f59cbd', '#c96f98', '#a9527f'] : ['#ffb4d2', '#f77fb0', '#d9558f'];
  let s = '<svg viewBox="0 0 120 84" aria-hidden="true">';
  if (kind === 'glow') s += '<defs><radialGradient id="skg"><stop offset="0" stop-color="#ff8fc0" stop-opacity=".95"/><stop offset="1" stop-color="#ff8fc0" stop-opacity="0"/></radialGradient></defs><ellipse cx="46" cy="54" rx="46" ry="30" fill="url(#skg)"/>';
  if (kind === 'flow') s += '<defs><linearGradient id="skf" gradientUnits="userSpaceOnUse" x1="40" y1="60" x2="106" y2="22"><stop offset="0" stop-color="#ffe3ef"/><stop offset=".45" stop-color="#ff9cc6"/><stop offset="1" stop-color="#e873a8"/></linearGradient><radialGradient id="skh"><stop offset="0" stop-color="#ff8fc0" stop-opacity=".9"/><stop offset="1" stop-color="#ff8fc0" stop-opacity="0"/></radialGradient></defs><ellipse cx="44" cy="54" rx="44" ry="32" fill="url(#skh)"/><path d="M43 58L98 27" stroke="#d9558f" stroke-width="30" stroke-linecap="round"/><path d="M42 53L97 22" stroke="url(#skf)" stroke-width="23" stroke-linecap="round"/>';
  else s += ISO(46, 74, 70, 24, 24, c);
  if (kind === 'phones') s += '<path d="M58 48C64 6 36 2 36 33" fill="none" stroke="#c9ccd4" stroke-width="5"/><g transform="translate(58 53) skewY(-28)"><ellipse rx="9" ry="11.5" fill="#33353d"/><ellipse cx="2.5" rx="7.5" ry="10" fill="#6b6f7a"/><ellipse cx="2.5" rx="3" ry="4" fill="#3b3e47"/></g><g fill="#ffd9e8"><ellipse cx="13" cy="28" rx="5" ry="3.6" transform="rotate(-20 13 28)"/><path d="M15 27V8h3c1 5 6 6 8 10-3-2-6-2.5-8-2.5V27Z"/></g>';
  return s + '</svg>';
}
for (const b of $('skinSeg').children) b.insertAdjacentHTML('afterbegin', skinPic(b.dataset.v));

// ---------------------------------------------------------------- the diamonds of a run, one mark each
export const gemRow = (got, all) => Array.from({ length: all }, (_, i) => `<i class="${i < got ? 'got' : ''}"></i>`).join('') + `<b>${got}/${all}</b>`;

// ---------------------------------------------------------------- the author's page on X (Jerry 2026-12-22: the app where there is one, else the website; on a computer the website)
// An iPhone, and the packed Android app, hand an ordinary x.com link to the X app by themselves when it is installed.
// Chrome on Android often keeps it in the browser: there the link names the app, with the website to fall back on.
// (Not inside another page's frame: a frame may not be allowed to open apps, and the link would do nothing.)
{ const a = $('authorGo'), ua = navigator.userAgent;
  if (/Android/i.test(ua) && !/; wv\)/.test(ua) && window.top === window) { a.href = `intent://${a.host}${a.pathname}#Intent;scheme=https;package=com.twitter.android;S.browser_fallback_url=${encodeURIComponent(a.href)};end`; a.removeAttribute('target'); } }
