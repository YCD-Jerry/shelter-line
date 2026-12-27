// A take of film before the song, shown as film: it lies over the game's picture, under the screens, and goes by the same clock as the
// music (in the page itself, not in a helper). Which one: chart.json, "film": { "file": "audio/opening.mp4", "beats": 34.2 }. Like the song it is never in here, only put beside the
// page it is for. Without it, or where it cannot be shown, one sees what lies under it: the sky over the first place.
//   reel(b, state, rate)     every picture: the beat, what the game does (main.js), how fast it goes
//   reel.ready               it is all there and can be shown, or it never will be
import { CHART } from './engine/chart.js';
import { OPEN, secAt } from './engine/path.js';

const F = !window.__far && CHART.film && CHART.film.file ? CHART.film : null, SOFT = 1.0;      // (so many seconds it takes to go over into the game's own picture)
let v = null, good = false, seen = -1;
const between = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function open() {
  v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, disablePictureInPicture: true, preload: 'auto' }); v.id = 'reel'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;visibility:hidden'; document.getElementById('cv').after(v);
  // (all of it first, so that one can go to and fro in it wherever it is kept)
  const r = await fetch(new URL(F.file, document.baseURI)); if (!r.ok) throw new Error(`${F.file}: ${r.status}`); v.src = URL.createObjectURL(new Blob([await r.blob()], { type: r.headers.get('content-type') || 'video/mp4' }));
  await new Promise((done, no) => { v.oncanplay = done; v.onerror = () => no(v.error); setTimeout(() => no(new Error('late')), 8000); }); good = true;
  await v.play().then(() => v.pause()).catch(() => {}); v.currentTime = 0;      // (an iPhone draws nothing of it before it has run once)
}

export function reel(b, state, rate = 1) {
  if (!good) return; const t = secAt(b) - secAt(OPEN), end = secAt(OPEN + F.beats) - secAt(OPEN), k = document.getElementById('cv').classList.contains('on') ? 1 - between(end - SOFT, end, t) : 0;
  if (k !== seen) { seen = k; v.style.opacity = k; v.style.visibility = k > 0 ? '' : 'hidden'; }
  v.style.objectPosition = `${69 - 24 * between(2.5, 6, t) + 5 * between(20, 23, t)}% 50%`;      // (upright one sees a third of its width: the comet, the sun beside it, the lake)
  if (k === 0) { if (!v.paused) v.pause(); return; }
  const off = t - v.currentTime, on = state === 'play' && t < v.duration - 0.05;
  if (!on) { if (!v.paused) v.pause(); if (Math.abs(off) > 0.05 && !v.seeking && t < v.duration) v.currentTime = Math.max(0, t); return; }
  if (Math.abs(off) > 0.4) { if (!v.seeking) v.currentTime = t; } else v.playbackRate = rate * (1 + Math.max(-0.06, Math.min(0.06, off * 0.4)));      // (a little out of step: a little faster or slower, never a jump)
  if (v.paused) v.play().catch(() => {});
}
reel.ready = F ? open().catch((e) => { console.warn('no film: ' + (e && e.message || e)); good = false; if (v) v.remove(); }) : Promise.resolve();
