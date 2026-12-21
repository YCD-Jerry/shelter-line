#!/usr/bin/env node
// Stills at chosen beats, each with numbers (line width, head position, beats of the way in sight,
// what hides it, a rough count of things in view). Each beat gets a fresh page that plays itself
// from a bar or so earlier and then holds the picture on that beat (?at), so what you see is what a
// player sees at that moment.
//
//   node stills.cjs --url http://localhost:8765/game/ --beats 12,40.5,96 --out shots/r5_
//   node stills.cjs --url ... --beats 0-32:4 --out shots/r5p_ --portrait
//   options: --size 1280x720  --portrait (390x844)  --scale 2  --settle 1500  --bpb 4  --png
//            --adapter my-adapter.js   (builds window.__review for a game that has none)
//            --one-page                (one page, moving the hold on with __review.hold: faster, less faithful)
const fs = require('fs');
const path = require('path');
const { flags, beatList, size, launch, openGame, waitBeat, fromBar, ensureDir } = require('./common.cjs');

(async () => {
  const f = flags(process.argv.slice(2), { size: '1280x720', settle: '1500', bpb: '4' });
  if (!f.url || !f.beats || !f.out) { console.error('usage: node stills.cjs --url URL --beats 12,40.5 --out prefix [--portrait] [--adapter a.js]'); process.exit(2); }
  const beats = beatList(f.beats).sort((a, b) => a - b), vp = f.portrait ? size('390x844') : size(f.size), bpb = +f.bpb, settle = +f.settle;
  const tag = f.portrait ? '_p' : '', ext = f.png ? 'png' : 'jpg';
  ensureDir(f.out);
  const browser = await launch(), all = [];
  const shoot = async (page, errors, bt) => {
    await page.waitForTimeout(settle);
    await page.addScriptTag({ path: path.join(__dirname, 'metrics.js') });
    const m = await page.evaluate(() => { try { return window.__reviewMetrics(); } catch (e) { return { error: e.message }; } });
    const file = `${f.out}${bt}${tag}.${ext}`;
    await page.screenshot({ path: file, type: f.png ? 'png' : 'jpeg', ...(f.png ? {} : { quality: 85 }) });
    const row = { at: bt, file, ...m, errors: errors.splice(0) };
    all.push(row); console.log(JSON.stringify(row));
  };
  if (f['one-page']) {
    const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, from: fromBar(beats[0], bpb), at: beats[0], fixed: true }, { viewport: vp, scale: +f.scale || 1, adapter: f.adapter });
    for (const bt of beats) {
      await page.evaluate(b => window.__review.hold && window.__review.hold(b), bt);
      await waitBeat(page, bt); await shoot(page, errors, bt);
    }
    await page.close();
  } else {
    for (const bt of beats) {
      const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, from: fromBar(bt, bpb), at: bt, fixed: true }, { viewport: vp, scale: +f.scale || 1, adapter: f.adapter });
      await waitBeat(page, bt); await shoot(page, errors, bt);
      await page.close();
    }
  }
  await browser.close();
  fs.writeFileSync(`${f.out}metrics${tag}.json`, JSON.stringify(all, null, 1));
  // the thresholds from references/self-review.md
  const bad = all.filter(r => !r.error && (r.lwPct < 4 || r.lwPct > 9 || r.head[1] < 0.45 || r.head[1] > 0.65 || (r.aheadS !== null ? r.aheadS < 2 : r.ahead < 3) || r.headHiddenBy || r.hidden2 > 0));
  console.log(`\n${all.length} stills, ${bad.length} outside the line/head/ahead thresholds` + (bad.length ? ': ' + bad.map(r => r.at).join(', ') : ''));
})().catch(e => { console.error(e); process.exit(1); });
