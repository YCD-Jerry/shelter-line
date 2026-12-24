#!/usr/bin/env node
// Where the time goes between opening a chapter and its title: every script's own share, and the functions that take most.
//   node load.cjs --url http://localhost:8765/levels/your-name/ch2/ [--top 12] [--again]      (--again: opened a second time, with what the first left in the browser)
// Seconds of this machine, one processor and no graphics card; compare them only with each other. Run nothing else beside it.
const { flags, launch, withFlags } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
(async () => {
  const f = flags(process.argv.slice(2), { top: '12' }); if (!f.url) { console.error('usage: node load.cjs --url URL [--top 12] [--again]'); process.exit(2); }
  const browser = await launch(), ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const once = async (loud) => {
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); const t0 = Date.now();
    await page.goto(withFlags(f.url, { mute: true })); await page.waitForFunction(() => window.__review && window.__review.state() === 'title', null, { timeout: 600000, polling: 100 }); const all = (Date.now() - t0) / 1000, { profile: P } = await cdp.send('Profiler.stop'); await page.close(); if (!loud) return;
    const at = new Map(P.nodes.map(n => [n.id, n])), files = new Map(), funcs = new Map(), add = (M, k, t) => M.set(k, (M.get(k) || 0) + t); P.samples.forEach((id, i) => { const c = at.get(id).callFrame, t = P.timeDeltas[i] / 1e6, file = c.url ? c.url.replace(/^.*?\/levels\/your-name\//, '').replace(/\?.*/, '') : c.functionName; add(files, file, t); if (c.url) add(funcs, `${c.functionName || '(nameless)'}  ${file}:${c.lineNumber + 1}`, t); });
    const show = (M) => [...M].sort((a, b) => b[1] - a[1]).slice(0, +f.top).map(([k, t]) => `  ${t.toFixed(1).padStart(6)}  ${k}`).join('\n'); console.log(`${all.toFixed(1)} s to the title${f.again ? ', the second time' : ''}\nby script\n${show(files)}\nby function\n${show(funcs)}`);
  };
  if (f.again) await once(false); await once(true); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
