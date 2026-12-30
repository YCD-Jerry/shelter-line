// Draws the key picture. In the repository's root:  python3 -m http.server 8765
//   node levels/your-name/keyart/render.cjs <width> <height> <samples> <out.png|jpg> [shadow map size]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [w = '1600', h = '900', n = '4', out = 'out.png', sm = '2048'] = process.argv.slice(2), BASE = process.env.GAME || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.setDefaultTimeout(0); p.on('pageerror', e => console.log('error:', e.stack.slice(0, 600))); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1500)); });
  await p.route('**/keyart/page.html*', q => q.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><body><script type="importmap">{"imports":{"three":"../shared/vendor/three.module.min.js","models/":"../shared/models/","engine/":"../shared/engine/","places/":"../shared/places/","level/":"../ch1/level/"}}</script><script type="module" src="scene.js"></script>' }));
  const t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  await p.goto(`${BASE}levels/your-name/keyart/page.html?w=${w}&h=${h}&sm=${sm}`); await p.waitForFunction(() => window.__ready, null, { polling: 200, timeout: 240000 }); await p.evaluate(() => { __sample(0, 1); }); await p.waitForTimeout(+process.env.WAIT || 4000); await p.evaluate(() => __reset()); console.log('built', el());      // (the pictures on the leaves and walls come in after the first drawing)
  if (process.env.EV) await p.evaluate(process.env.EV);
  for (let i = 0; i < +n; i++) { await p.evaluate(([i, n]) => { __sample(i, n); __wait(); }, [i, +n]); if (i < 2 || i % 4 === 3) console.log(i + 1, el()); }
  const url = await p.evaluate(o => __develop(o), { type: /jpg$/.test(out) ? 'image/jpeg' : 'image/png' }).catch(e => console.log(e.message)); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, el()); await b.close();
})();
