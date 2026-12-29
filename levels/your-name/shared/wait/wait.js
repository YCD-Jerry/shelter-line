// The wait, while a song is being built (../../index.html): one comet goes over the name of the song (comet.js). It has crossed the sky when the song is ready.
//
//   const w = await wait(box, words)      box: an element over the whole screen, clear when it is hidden, with one [data-left] where the numbers go; words: {};
//   w.words(v)       other words      w.begin()      a song begins to be built      w.at(k, secs)   how much of it is there, 0..1, and the seconds still to go (-1: not known); what is shown goes on evenly
//   w.show(on)       to be seen or not. It goes on counting when it is not      await w.meet()   it is ready: resolves when the comet has gone

export async function wait(box, words) {
  const url = (f) => new URL(f, import.meta.url).href; let met = null, shown = false;
  const hear = (v) => { if (v.met && met) { met(); met = null; } };
  // in a worker, if there is one and it answers; or here
  const fresh = () => { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; box.prepend(c); return c; }; let say = null;
  try { const w = new Worker(url('comet.js'), { type: 'module' }); await new Promise((yes, no) => { w.onmessage = yes; w.onerror = no; setTimeout(no, 4000); }); const c = fresh().transferControlToOffscreen(); w.onmessage = (e) => hear(e.data); w.postMessage({ canvas: c, font: url('../vendor/jost.woff2') }, [c]); say = (m) => w.postMessage(m); }
  catch { box.querySelectorAll('canvas').forEach(c => c.remove()); const { Comet } = await import('./comet.js'), C = new Comet(fresh(), hear), turn = () => { C.frame(); requestAnimationFrame(turn); }; say = (m) => C.say(m); turn(); }
  // (the numbers are drawn with the comet, or they would stand still while the page is busy: `spot` keeps their place in the page's own layout)
  const spot = box.querySelector('[data-left]'), fit = () => { const w = box.clientWidth, h = box.clientHeight, s = getComputedStyle(spot); if (!w || !h) return; say({ size: [w, h, Math.min(2, devicePixelRatio || 1)], words: { ...words, x: w / 2, y: spot.offsetTop + spot.offsetHeight * 0.72, size: parseFloat(s.fontSize), font: s.fontFamily } }); };
  new ResizeObserver(fit).observe(box); fit();
  return {
    words(v) { words = v; fit(); }, begin: () => say({ begin: true }),
    at: (k, secs) => say({ k, secs }), show(on) { shown = on; if (on) fit(); say({ show: on }); },
    meet: () => shown ? new Promise(r => { met = r; say({ done: true }); setTimeout(() => { if (met === r) { met = null; r(); } }, 3500); }) : Promise.resolve(),
  };
}
