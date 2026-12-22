// The 28 pictures of "Choose a place" (places.webp, 4 across, 320 x 200 each), taken from the game itself.
//   python3 -m http.server 8765        (in the repository's root)
//   node game/v3/ui/make_places.cjs    (needs Playwright; about 4 minutes without a graphics card)
//   node game/v3/ui/make_places.cjs 1  (only the second group again; stills are kept in /tmp/places)
// Run it again when the look of the places has changed. One beat for each entry of STAGES in main.js, in its order. The
// page's clock is stepped by hand, so each picture is the same however slow the machine is.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BEATS = [8, 40, 56, 84, 106.4, 112, 124, 164.5, 200, 214, 228, 238, 250, 262, 275.5, 281.5, 288.7, 299, 310, 318, 327, 341, 356, 374, 392, 415, 446, 474];
const RUNS = [[1, 0, 7], [38, 7, 14], [64, 14, 23], [88, 23, 28]];             // from bar, first picture, one past the last
const DIR = '/tmp/places', URL = process.env.GAME || 'http://localhost:8765/game/v3/';
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const only = process.argv[2], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (const [bar, i0, i1] of RUNS.filter((_, i) => only === undefined || i === +only)) {
    const p = await b.newPage({ viewport: { width: 640, height: 400 } }); p.setDefaultTimeout(600000);
    p.on('pageerror', e => console.log('error:', e.message));
    await p.addInitScript(() => {
      let T = 0, man = false; const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), q = [];
      performance.now = () => man ? T : now();
      window.requestAnimationFrame = f => man ? (q.push(f), 1) : raf(t => { if (man) q.push(f); else f(t); });
      Object.defineProperty(window, '__dbg', { configurable: true, set(v) { T = now(); man = true; Object.defineProperty(window, '__dbg', { value: v }); } });      // (main.js sets it last, just before the run starts)
      window.__step = ms => { T += ms; for (const f of q.splice(0)) f(T); }; window.__man = () => man;
    });
    await p.route('**/warm.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export const compileAll = () => Promise.resolve(); export const warmUp = () => Promise.resolve();' }));   // (nothing has to be smooth here)
    await p.goto(`${URL}?mute&auto&fixed&from=${bar}`); await p.waitForFunction(() => __man(), null, { polling: 200 });
    await p.evaluate(async () => { for (let i = 0; i < 400 && !(window.__g && __g.state === 'play'); i++) { __step(5); await new Promise(r => setTimeout(r, 20)); }
      const r = __dbg.renderer, o = r.render.bind(r); window.__draw = false; r.render = (...a) => { if (__draw) o(...a); }; });
    for (let i = i0; i < i1; i++) {
      const [beat, url] = await p.evaluate(async bt => {
        for (let n = 0; __g.beat < bt - 0.02 && n < 9000; n++) { __step(Math.min(40, Math.max(2, (bt - __g.beat) * 600))); if (n % 60 === 0) await new Promise(r => setTimeout(r, 0)); }
        __dbg.renderer.shadowMap.needsUpdate = true; __draw = true; __step(1); __step(1); __step(1); const u = __dbg.renderer.domElement.toDataURL('image/png'); __draw = false; return [__g.beat, u]; }, BEATS[i]);
      if (Math.abs(beat - BEATS[i]) > 0.3) console.log('picture', i, 'is of beat', beat, 'instead of', BEATS[i]);
      fs.writeFileSync(path.join(DIR, i + '.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(i, beat);
    }
    await p.close();
  }
  if (BEATS.every((_, i) => fs.existsSync(path.join(DIR, i + '.png')))) {
    const p = await b.newPage(), src = BEATS.map((_, i) => 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, i + '.png')).toString('base64'));
    const url = await p.evaluate(async src => { const c = document.createElement('canvas'); c.width = 1280; c.height = 200 * Math.ceil(src.length / 4); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      for (let i = 0; i < src.length; i++) { const m = new Image(); m.src = src[i]; await m.decode(); g.drawImage(m, i % 4 * 320, Math.floor(i / 4) * 200, 320, 200); } return c.toDataURL('image/webp', 0.8); }, src);
    fs.writeFileSync(path.join(__dirname, 'places.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log('places.webp', Math.round(fs.statSync(path.join(__dirname, 'places.webp')).size / 1024) + ' KB');
  }
  await b.close();
})();
