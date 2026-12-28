// A take of film before the song, or in the middle of it where nobody taps, shown as film: it lies over the game's picture, under the screens, and goes by the same clock as the
// music (in the page itself, not in a helper). Which one: chart.json, "film": { "file": "audio/opening.mp4", "beats": 34.2 }. Like the song it is never in here, only put beside the
// page it is for. Without it, or where it cannot be shown, one sees what lies under it: the sky over the first place.
// "from": the beat it is cut to (else it opens the chapter); "soft": so many seconds it takes to go over into the game's own picture;
// "pan": [[second, which part of it an upright screen shows, 0 its left edge, 1 its right], ...]
// "meet": what is bright in its last picture is laid upon the same thing in the game's own picture while the one goes over into the other: { "at": where it is in the film,
// "wide" and "tall": [where it is in the game's picture on such a screen, how much larger, how many degrees to turn] }, places as parts of the width and the height
//   reel(b, state, rate)     every picture: the beat, what the game does (main.js), how fast it goes
//   reel.opens, reel.good()  a take opens this chapter; it can be shown. reel.alone: it is shown though nothing stands under it yet (two/shell.js)
//   reel.ready               it is all there and can be shown, or it never will be
import { CHART } from './engine/chart.js';
import { OPEN, secAt } from './engine/path.js';

const F = !window.__far && CHART.film && CHART.film.file ? CHART.film : null, MEET = 2.6;      // (so many seconds it takes to come to lie upon the game's own picture)
const FROM = F && (F.from ?? OPEN), SOFT = F && (F.soft ?? 1.3), PAN = F && (F.pan || [[0, 0.5]]);
let v = null, good = false, seen = -1;
const between = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function open() {
  v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, disablePictureInPicture: true, preload: 'auto' }); v.id = 'reel'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.style.cssText = 'position:fixed;max-width:none;object-fit:fill;pointer-events:none;opacity:0;visibility:hidden'; document.getElementById('cv').after(v);
  // As it comes in, where the host gives out a file in parts, so that one can go to and fro in it; else all of it first
  const u = new URL(F.file, document.baseURI).href; if (window.__bring) await window.__bring.early; const part = await fetch(u, { headers: { range: 'bytes=0-1' } }).catch(() => null), some = !!part && part.status === 206; if (part && part.body) part.body.cancel().catch(() => {});
  if (some) v.src = u; else { const r = await fetch(u); if (!r.ok) throw new Error(`${F.file}: ${r.status}`); v.src = URL.createObjectURL(new Blob([await r.blob()], { type: r.headers.get('content-type') || 'video/mp4' })); }
  await new Promise((done, no) => { v[some ? 'oncanplaythrough' : 'oncanplay'] = done; v.onerror = () => no(v.error); setTimeout(() => no(new Error('late')), 8000); }); good = true;
  await v.play().then(() => v.pause()).catch(() => {}); v.currentTime = 0;      // (an iPhone draws nothing of it before it has run once)
}

// It covers the screen; on an upright one a third of its width is seen, `pan` says which. k: 0 the film as it is, 1 its bright streak lies upon the game's
function lay(pan, k) {
  const W = innerWidth, H = innerHeight, full = Math.max(W / 16, H / 9), w = 16 * full, h = 9 * full, left = (W - w) * pan, top = (H - h) / 2, S = v.style; S.width = `${w}px`; S.height = `${h}px`; S.left = `${left}px`; S.top = `${top}px`;
  if (!k) { S.transform = ''; return; } const [to, size, turn] = F.meet[H > W ? 'tall' : 'wide'], x = F.meet.at[0] * w, y = F.meet.at[1] * h; S.transformOrigin = `${x}px ${y}px`;
  S.transform = `translate(${(to[0] * W - left - x) * k}px, ${(to[1] * H - top - y) * k}px) rotate(${turn * k}deg) scale(${1 + (size - 1) * k})`;
}

export function reel(b, state, rate = 1) {
  if (!asked) { asked = true; setTimeout(bring, 6000); }
  if (!good) return; const t = secAt(b) - secAt(FROM), end = secAt(FROM + F.beats) - secAt(FROM), k = (F.from === undefined || t >= 0) && (reel.alone || document.getElementById('cv').classList.contains('on')) ? 1 - between(end - SOFT, end, t) : 0;
  if (k !== seen) { seen = k; v.style.opacity = k; v.style.visibility = k > 0 ? '' : 'hidden'; }
  lay(PAN.reduce((p, [s, v], i) => i ? p + (v - PAN[i - 1][1]) * between(PAN[i - 1][0], s, t) : v, 0), F.meet ? between(end - MEET, end - 0.7, t) : 0);      // (upright: the comet, the sun beside it, the lake)
  if (k === 0) { if (!v.paused) v.pause(); return; }
  const off = t - v.currentTime, on = state === 'play' && t < v.duration - 0.05;
  if (!on) { if (!v.paused) v.pause(); if (Math.abs(off) > 0.05 && !v.seeking && t < v.duration) v.currentTime = Math.max(0, t); return; }
  if (Math.abs(off) > 0.4) { if (!v.seeking) v.currentTime = t; } else v.playbackRate = rate * (1 + Math.max(-0.06, Math.min(0.06, off * 0.4)));      // (a little out of step: a little faster or slower, never a jump)
  if (v.paused) v.play().catch(() => {});
}
// (a take in the middle of a chapter is fetched once the chapter stands: nobody waits for it)
const bring = () => open().catch((e) => { console.warn('no film: ' + (e && e.message || e)); good = false; if (v) v.remove(); });
reel.opens = !!F && F.from === undefined; reel.good = () => good; reel.till = F ? FROM + F.beats : 0; reel.ready = reel.opens ? bring() : Promise.resolve(); let asked = !F || F.from === undefined;
