// The wait, while a song is being built (../../index.html): the round lake from the hill, the evening going over into the night, and two lines that come toward each
// other over the water (lake.js). They meet when the song is ready. A tap makes them turn, and sets a paper lantern on the water: whoever waits is already playing.
//
//   const w = await lake(box, words, KEY)      box: an element over the whole screen, clear when it is hidden; words: { left: '... {n} ...', soon, near };
//   w.begin(id)      a song begins to be built (id: which, for how long it took the last time)      w.at(k, secs)   how much of it is there, 0..1, and the seconds still to go, if the song knows them (else they are reckoned from the last time)
//   w.show(on)       to be seen or not. It goes on counting when it is not      w.tap()      await w.meet()   it is ready: resolves when the two have met
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: only not remembered */ } };

export async function lake(box, words, KEY) {
  const url = (f) => new URL(f, import.meta.url).href, way = () => innerWidth > innerHeight ? 'wide' : 'tall', css = document.createElement('style');
  css.textContent = `.lk, .lk > * { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .lk > img { object-fit: cover; } .lk > img:not([src]) { visibility: hidden; } .lk::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(14,22,50,.46), rgba(14,22,50,.30) 18%, rgba(14,22,50,0) 40%, rgba(14,22,50,0) 84%, rgba(14,22,50,.42)); } .lk > img + img { opacity: 0; transition: opacity 1s linear; }`; document.head.append(css);
  const stage = document.createElement('div'), day = new Image(), night = new Image(); stage.className = 'lk'; day.alt = night.alt = ''; stage.append(day, night); box.prepend(stage);
  let now = '', id = '', met = null, shown = false; const pictures = () => { if (now === way()) return null; now = way(); day.src = url(`lake-dusk-${now}.webp`); night.src = url(`lake-night-${now}.webp`); return Promise.all([day.decode(), night.decode()]).catch(() => {}); };
  const hear = (v) => { if ('x' in v) night.style.opacity = Math.min(1, Math.max(0, v.x * 1.15 - 0.08)).toFixed(3); if (v.marks && v.marks.length === 11) save(`${KEY}.${id}`, v.marks); if (v.met && met) { met(); met = null; } };
  // in a worker, if there is one and it answers; or here
  const fresh = () => { const c = document.createElement('canvas'); stage.append(c); c.style.zIndex = 1; return c; }; let say = null;
  try { const w = new Worker(url('lake.js'), { type: 'module' }); await new Promise((yes, no) => { w.onmessage = yes; w.onerror = no; setTimeout(no, 4000); }); const c = fresh().transferControlToOffscreen(); w.onmessage = (e) => hear(e.data); w.postMessage({ canvas: c, font: url('../vendor/jost.woff2') }, [c]); say = (m) => w.postMessage(m); }
  catch { stage.querySelectorAll('canvas').forEach(c => c.remove()); const { Lake } = await import('./lake.js'), L = new Lake(fresh(), hear), turn = () => { L.frame(); requestAnimationFrame(turn); }; say = (m) => L.say(m); turn(); }
  // (the seconds are drawn with the lines, or they would stand still while the page is busy: `spot` keeps their place in the page's own layout)
  const spot = box.querySelector('[data-left]'), fit = () => { const r = spot.getBoundingClientRect(), s = getComputedStyle(spot); say({ size: [innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)], words: { ...words, x: innerWidth / 2, y: r.top + r.height * 0.72, size: parseFloat(s.fontSize), font: s.fontFamily } }); pictures(); };
  addEventListener('resize', fit); const first = pictures(); fit();
  return {
    begin(which) { id = which; night.style.transition = 'none'; night.style.opacity = 0; void night.offsetWidth; night.style.transition = ''; const past = load(`${KEY}.${id}`); say({ begin: { past: Array.isArray(past) && past.length === 11 ? past : null } }); },
    at: (k, secs) => say({ k, secs }), tap: () => say({ tap: true }), show(on) { shown = on; if (on) fit(); say({ show: on }); }, ready: first,
    meet: () => shown ? new Promise(r => { met = r; say({ done: true }); setTimeout(() => { if (met === r) { met = null; r(); } }, 3500); }) : Promise.resolve(),
  };
}
