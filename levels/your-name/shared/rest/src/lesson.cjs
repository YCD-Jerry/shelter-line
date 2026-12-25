// Takes the picture for the pause after the first song: the classroom after the last lesson (level/places.js), by afternoon and at dusk, once lying and once
// upright, into ../lesson-day-wide.webp and so on. Each is many pictures added up, each a part of a dot and a hair of the sun aside, so that no edge has steps
// and shadows are as soft as the sun is wide. With a server in the repository's folder (python3 -m http.server 8765), from anywhere:
//   node lesson.cjs [--only dusk-wide,day-tall] [--n 48] [--scale 1] [--q 0.82] [--out folder] [--url http://localhost:8765]        about four minutes a picture
// What is seen, out of focus, behind the desk the line runs over: node lesson.cjs --only desk-room --out /tmp --q 0.98 (then ../../../ch2/level/tex/src/room.py)
// Another studio, the lake of the wait (../../wait/src): node lesson.cjs --studio shared/wait/src --name lake --only dusk-wide,night-wide,dusk-tall,night-tall --at 17 --out ../../wait
const fs = require('fs'), path = require('path'), C = require('../../../../../skills/dancing-line-fan-level/scripts/common.cjs');
const f = C.flags(process.argv.slice(2), { only: 'day-wide,dusk-wide,day-tall,dusk-tall', n: '48', scale: '1', q: '0.82', out: path.join(__dirname, '..'), url: 'http://localhost:8765', studio: 'shared/rest/src', name: 'lesson', at: '6' });
const SIZE = { wide: [2560, 1440], tall: [1080, 2160], room: [2046, 1364] }, SUN = 0.011;      // (dots; how far the sun is moved, in radians)
const halton = (i, b) => { let r = 0, k = 1 / b; for (; i > 0; i = Math.floor(i / b), k /= b) r += k * (i % b); return r; };

(async () => {
  const b = await C.launch();
  for (const name of f.only.split(',')) { const [light, way] = name.split('-'), [w, h] = SIZE[way].map(v => Math.round(v * f.scale)), t0 = Date.now();
    const { page, errors } = await C.openGame(b, `${f.url}/levels/your-name/${f.studio}/`, { mute: true, auto: true, at: +f.at, fixed: true, light }, { viewport: { width: w, height: h }, clock: true });
    await page.evaluate(async ([way, b]) => { const V = window.__review, P = await import('level/plan.js'), v = P.VIEW[way]; V.camOverride({ pos: P.at(...v.eye), look: P.at(...v.look), fov: v.fov }); V.hold(b); }, [way, +f.at]); await C.advance(page, +f.at);
    for (let i = 0; i < +f.n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / f.n) * SUN;
      await page.evaluate(({ dx, dy, sun, first }) => {
        const V = window.__review, c = V.renderer.domElement, g = V.renderer.getContext(), W = c.width, H = c.height; window.__sun = sun; V.camera.setViewOffset(W, H, dx, dy, W, H); window.__clock.step(0.01, true);
        if (first) window.__sum = { a: new Float32Array(W * H * 3), d: new Uint8Array(W * H * 4), n: 0, lin: Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) };
        const S = window.__sum, { a, d, lin } = S; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d); for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { a[j] += lin[d[i]]; a[j + 1] += lin[d[i + 1]]; a[j + 2] += lin[d[i + 2]]; } S.n++;
      }, { dx: (halton(i + 1, 2) - 0.5) * 1.3, dy: (halton(i + 1, 3) - 0.5) * 1.3, sun: [r * Math.cos(a), r * Math.sin(a) * 0.7], first: !i }); }
    const url = await page.evaluate(async (q) => {
      const { a, n } = window.__sum, c = window.__review.renderer.domElement, W = c.width, H = c.height, o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d'), im = g.createImageData(W, H), d = im.data; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 3; for (let k = 0; k < 3; k++) { const v = a[j + k] / n; d[i + k] = (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255 + rnd() - rnd() + 0.5; } d[i + 3] = 255; }      // (the noise of one step: a smooth sky shows no bands)
      g.putImageData(im, 0, 0); return o.toDataURL('image/webp', q);
    }, +f.q);
    fs.mkdirSync(f.out, { recursive: true }); const file = path.join(f.out, `${f.name}-${name}.webp`); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(name, w + 'x' + h, Math.round(fs.statSync(file).size / 1024) + ' KB', Math.round((Date.now() - t0) / 1000) + ' s', errors.join(' | ')); await page.close(); }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
