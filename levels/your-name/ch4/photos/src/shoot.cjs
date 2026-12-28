// The photographs in his book, taken in our own Itomori (never from the film), without the line, its way or any sign in them.
//   node shoot.cjs <folder for the pictures> [name,name]      (http.server 8765 in the repository's root)
// Take them again when the town has changed, then lay out the pages: pages.cjs. The camera is measured from the line's head: l to the left, up, ahead.
const C = require('../../../../../skills/dancing-line-fan-level/scripts/common.cjs'), path = require('path'), fs = require('fs'), URL = 'http://localhost:8765/levels/your-name/bench/';
const WIDE = [960, 640], TALL = [640, 853], SHOTS = [
  { name: 'lake', show: 'town', beat: 10, size: WIDE, cam: [90, 90, -40, -120, -10, 60, 50] },          // the whole round lake, a summer morning
  { name: 'street', show: 'town', beat: 10, size: TALL, cam: [3, 4.4, -17, -12, 8, 30, 62] },
  { name: 'gate', show: 'town', beat: 10, size: WIDE, cam: [-10, 50, -60, 30, -20, 80, 50] },
  { name: 'school', show: 'town', beat: 10, size: WIDE, cam: [20, 34, -24, -70, -8, 60, 50] },
  { name: 'comet', show: 'festival', beat: 8, size: TALL, cam: [1, 3, -14, -8, 9, 30, 62] },            // the night of the festival
  { name: 'lanterns', show: 'festival', beat: 8, size: TALL, cam: [36, 36, -26, -40, -6, 40, 56] },
  { name: 'after', show: 'gone', beat: 12, size: WIDE, cam: [-30, 90, -60, 10, -10, 70, 54] },           // the road ends in the lake: for the newspaper
  { name: 'dusk', show: 'town', beat: 30, size: WIDE, cam: [40, 60, -50, -70, -12, 60, 52] },           // the last page: from here he goes into the picture (places.js 'town')
];
(async () => {
  const [out, only] = process.argv.slice(2), want = SHOTS.filter(s => !only || only.split(',').includes(s.name)), b = await C.launch(); fs.mkdirSync(out, { recursive: true });
  for (const { name, show, beat, size: [width, height], cam } of want) {
    const { page, errors } = await C.openGame(b, URL, { mute: true, auto: true, debug: true, fixed: true, show, from: C.fromBar(beat), at: beat }, { viewport: { width, height }, scale: 2, clock: true });
    await page.evaluate(q => window.__review.hold(q), beat); await C.advance(page, beat);
    await page.evaluate(([l, y, i, l2, y2, i2, fov]) => { const V = window.__review, h = V.pathAt(V.beat()), K = Math.SQRT1_2, at = (a, u, c) => [h.x + (c + a) * K, u, h.z + (c - a) * K]; V.camOverride({ pos: at(l, y, i), look: at(l2, y2, i2), fov });
      V.scene.traverse(o => { if (/^the way|^way|sign %|percent|gem|crown|print|stretch ahead/i.test(o.name || '')) o.visible = false; }); for (const g of V.ignore) if (g !== V.world.sky) g.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.visible = false; }); });
      document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector('canvas')) e.style.opacity = 0; }); }, cam);
    await C.shoot(page, path.join(out, name + '.jpg'), 0.96); console.log(name, errors.join(' | ').slice(0, 200)); await page.close(); }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
