#!/usr/bin/env node
// Two runs of the whole level (or from a bar):
//  1. auto: the game plays itself; it must reach the end with no fails, every gem taken and no errors;
//  2. no taps: start it with one key press and never tap again; it must fail soon after the first corner
//     (if it doesn't, the level can be "played" without playing).
//   node playthrough.cjs --url http://localhost:8765/game/ [--from 1] [--out shots/run_] [--every 20]
//   options: --size 960x540  --key f  --adapter a.js  --timeout 600 (seconds per run)  --skip-notap
const { flags, size, launch, openGame, ensureDir } = require('./common.cjs');

const ENDED = ['fail', 'end', 'ready'];
(async () => {
  const f = flags(process.argv.slice(2), { size: '960x540', key: 'f', timeout: '600' });
  if (!f.url) { console.error('usage: node playthrough.cjs --url URL [--from BAR] [--out prefix] [--adapter a.js]'); process.exit(2); }
  const vp = size(f.size), limit = +f.timeout * 1000, out = f.out || null;
  if (out) ensureDir(out);
  const browser = await launch(), report = {};
  const snap = (page) => page.evaluate(() => {
    const R = window.__review, s = R.state ? R.state() : null;
    return { beat: +R.beat().toFixed(2), state: s, gems: R.gems ? R.gems() : null, fails: R.fails ? R.fails() : null, fps: R.fps ? R.fps() : null };
  });

  // 1. auto
  {
    const t0 = Date.now();
    const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, from: f.from }, { viewport: vp, adapter: f.adapter });
    let g = await snap(page), minFps = Infinity, lastShot = 0, firstFail = null;
    while (Date.now() - t0 < limit) {
      g = await snap(page);
      if (g.fps) minFps = Math.min(minFps, g.fps);
      if (g.fails && !firstFail) firstFail = g.beat;
      if (out && f.every && (Date.now() - lastShot) / 1000 >= +f.every) { lastShot = Date.now(); await page.screenshot({ path: `${out}auto_${g.beat}.jpg`, type: 'jpeg', quality: 80 }); }
      if (ENDED.includes(g.state)) break;
      await page.waitForTimeout(1000);
    }
    if (out) { await page.waitForTimeout(1500); await page.screenshot({ path: `${out}auto_end.jpg`, type: 'jpeg', quality: 85 }); }
    const ok = g.state === 'end' && !g.fails && (!g.gems || g.gems.got === g.gems.total) && errors.length === 0;
    report.auto = { ok, ...g, minFps: isFinite(minFps) ? minFps : null, firstFail, seconds: Math.round((Date.now() - t0) / 1000), errors: errors.slice(0, 6) };
    console.log('auto  ', JSON.stringify(report.auto));
    await page.close();
  }

  // 2. no taps
  if (!f['skip-notap']) {
    const t0 = Date.now();
    const { page, errors } = await openGame(browser, f.url, { mute: true, from: f.from }, { viewport: vp, adapter: f.adapter });
    await page.waitForFunction(() => { const R = window.__review; return R.ready ? R.ready() : (R.state && R.state() === 'title'); }, null, { timeout: 180000 });
    await page.waitForTimeout(500);
    await page.keyboard.press(f.key);
    let g = await snap(page);
    while (Date.now() - t0 < limit) { g = await snap(page); if (ENDED.includes(g.state)) break; await page.waitForTimeout(250); }
    const first = await page.evaluate((from) => { const t = window.__review.taps; return t.find(b => b > from) ?? t[0]; }, f.from ? (+f.from - 1) * 4 : -1e9);
    const after = +(g.beat - first).toFixed(2);
    report.notap = { ok: g.state !== 'end' && after <= 1.0, ...g, firstCorner: first, failedAfterCorner: after, errors: errors.slice(0, 6) };
    console.log('no-tap', JSON.stringify(report.notap));
    await page.close();
  }
  await browser.close();
  console.log(`\nauto ${report.auto.ok ? 'PASS' : 'FAIL'}` + (report.notap ? `, no-tap ${report.notap.ok ? 'PASS' : 'FAIL'} (failed ${report.notap.failedAfterCorner} beats after the first corner)` : ''));
  process.exit(report.auto.ok && (!report.notap || report.notap.ok) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
