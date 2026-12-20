#!/usr/bin/env node
// Does the world move between taps? At each beat (pick straight runs with no tap) the game plays itself
// there and holds the beat: the line and the camera stop, the world's own time goes on (wind, water,
// breathing lights). Two stills 0.8 s apart; motiondiff.py says how much of the picture changed.
//   node motion.cjs --url http://localhost:8765/game/ --beats 30.5,77 --out shots/mo_ [--adapter a.js]
//   options: --size 960x540  --gap 800 (ms)  --settle 4000 (ms)  --bpb 4
const path = require('path');
const { execFileSync } = require('child_process');
const { flags, beatList, size, launch, openGame, waitBeat, fromBar, ensureDir } = require('./common.cjs');

(async () => {
  const f = flags(process.argv.slice(2), { size: '960x540', gap: '800', settle: '4000', bpb: '4' });
  if (!f.url || !f.beats || !f.out) { console.error('usage: node motion.cjs --url URL --beats 30.5,77 --out prefix [--adapter a.js]'); process.exit(2); }
  ensureDir(f.out);
  const browser = await launch();
  for (const bt of beatList(f.beats)) {
    const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, from: fromBar(bt, +f.bpb), at: bt, fixed: true }, { viewport: size(f.size), adapter: f.adapter });
    await waitBeat(page, bt);
    await page.waitForTimeout(+f.settle);            // (the camera settles on the held beat)
    const a = `${f.out}${bt}_a.png`, b = `${f.out}${bt}_b.png`;
    await page.screenshot({ path: a }); await page.waitForTimeout(+f.gap); await page.screenshot({ path: b });
    let res = '';
    try { res = execFileSync('python3', [path.join(__dirname, 'motiondiff.py'), a, b], { encoding: 'utf8' }).trim(); } catch (e) { res = 'run: python3 motiondiff.py ' + a + ' ' + b; }
    console.log(bt, res, errors.length ? 'errors: ' + errors.slice(0, 2).join(' | ') : '');
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
