// Draws a poster, without words.   In the repository's root:  python3 -m http.server 8765
//   node levels/your-name/posters/render.cjs <1..5> <width> <height> <samples> <out.jpg|png> [extra address, like &x=1]
// The same picture is drawn <samples> times, each time moved by a part of a dot, and averaged: clean edges on a machine without a graphics card.
const path = require('path'), fs = require('fs'), c = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
const [n = '1', w = '1600', h = '900', k = '1', out = 'out.jpg', more = ''] = process.argv.slice(2), W = +w, H = +h, K = +k, BASE = process.env.GAME || 'http://localhost:8765/';
(async () => {
  const t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(0) + 's', b = await c.launch(), BEAT = +(process.env.BEAT || 9);
  // (the mirror in the water is a small picture in the game; here it may be as fine as the poster)
  const B = { newPage: async (o) => { const p = await b.newPage(o); await p.route('**/engine/mirror.js', async q => { const s = await q.fetch(); await q.fulfill({ response: s, body: (await s.text()).replace('WebGLRenderTarget(640, 360', `WebGLRenderTarget(${W}, ${H}`) }); }); return p; } };
  const { page, errors } = await c.openGame(B, `${BASE}levels/your-name/posters/?show=${n}${more}`, { mute: true, auto: true, debug: true, at: BEAT, fixed: true }, { viewport: { width: 640, height: Math.round(640 * H / W) }, scale: 1, clock: true });
  page.setDefaultTimeout(0); await c.advance(page, BEAT); if (process.env.WAIT) await c.wait(page, +process.env.WAIT);
  await page.evaluate(([W, H]) => { const V = window.__review, r = V.renderer; V.camOverride(window.__poster.show); r.setPixelRatio(1); r.setSize(W, H, false); V.camera.aspect = W / H; V.post.resize(W, H, W, H); window.__sum = new Uint32Array(W * H * 3); }, [W, H]);
  for (let i = 0; i < K; i++) { await page.evaluate(([W, H, i, K]) => { const V = window.__review, r = V.renderer, g = r.getContext(), f = (n, b) => { let q = 0, d = 1; for (; n; n = Math.floor(n / b)) q += (n % b) / (d *= b); return q; };
      V.camera.setViewOffset(W, H, K > 1 ? f(i + 1, 2) - 0.5 : 0, K > 1 ? f(i + 1, 3) - 0.5 : 0, W, H); window.__clock.step(0.01, true);
      const p = window.__px || (window.__px = new Uint8Array(W * H * 4)), s = window.__sum; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, p); for (let a = 0, q = 0; a < p.length; a += 4, q += 3) { s[q] += p[a]; s[q + 1] += p[a + 1]; s[q + 2] += p[a + 2]; } }, [W, H, i, K]); if (i < 1 || i === K - 1) console.log(i + 1, el()); }
  const url = await page.evaluate(([W, H, K, type]) => { const q = document.createElement('canvas'); q.width = W; q.height = H; const x = q.getContext('2d'), d = x.createImageData(W, H), s = window.__sum; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const a = ((H - 1 - y) * W + i) * 3, o = (y * W + i) * 4; for (let j = 0; j < 3; j++) d.data[o + j] = s[a + j] / K + (K > 1 ? Math.random() : 0.5); d.data[o + 3] = 255; } x.putImageData(d, 0, 0); return q.toDataURL(type, 0.95); }, [W, H, K, /png$/.test(out) ? 'image/png' : 'image/jpeg']);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, el(), [...new Set(errors)].slice(0, 5).join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
