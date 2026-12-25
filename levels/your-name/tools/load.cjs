#!/usr/bin/env node
// Where the time goes between opening a chapter and its title, or from the end of one part to the beginning of the next.
//   node load.cjs --url http://localhost:8765/levels/your-name/ch2/ [--net 50] [--again] [--top 12]
//   node load.cjs --url http://localhost:8765/levels/your-name/ --from mid1 [--net 50]         the change from mid1 to the part after it, in the film page
//   --net 50     the net brings so many Mbit a second (and answers after 40 ms: --lag); without it, as fast as this machine
//   --again      opened a second time, with what the first left in the browser
//   --top 12     every script's own share too, and the functions that take most (this makes it slower itself)
// Stages: files (nothing can be built before the scripts and the pictures they ask for are here), build, pack, programs, warm
// (each program drawn once), send (what the first beats show goes to the card), song (waiting for it to be decoded).
// Seconds of this machine, one processor and no graphics card; compare them only with each other. Run nothing else beside it.
const { flags, launch, withFlags } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const STAGES = ['files', 'build', 'pack', 'programs', 'warm', 'send', 'song'], shown = () => window.__review && ['title', 'play', 'starting'].includes(window.__review.state());
(async () => {
  const f = flags(process.argv.slice(2), { lag: '40', wait: '120' }); if (!f.url) { console.error('usage: node load.cjs --url URL [--net 50] [--again] [--top 12] [--from PART]'); process.exit(2); }
  const more = process.env.CHROME_ARGS, browser = more ? await require('playwright').chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...more.split(' ')] }) : await launch(), ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const once = async (loud) => {
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), net = new Map(); let bytes = 0, files = 0, last = 0; await cdp.send('Network.enable');
    if (f.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: +f.lag, downloadThroughput: f.net * 125000, uploadThroughput: f.net * 125000 });
    cdp.on('Network.requestWillBeSent', e => net.set(e.requestId, e.request.url)); cdp.on('Network.loadingFinished', e => { if (e.encodedDataLength > 0) { files++; bytes += e.encodedDataLength; last = Date.now(); } });
    const profile = async (on) => { if (!f.top) return null; if (on) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); return null; } return (await cdp.send('Profiler.stop')).profile; };
    let t0, frame = page, name = '', ready = '';
    if (f.from) {
      const u = new URL(f.url); u.searchParams.set('part', f.from); if (!f.sound) u.searchParams.set('mute', ''); await page.goto(u.href); const at = () => page.frames().find(q => q !== page.mainFrame());
      await page.waitForFunction(() => { const w = document.getElementById('chapter').contentWindow; return w.__review && ['title', 'play'].includes(w.__review.state()); }, null, { timeout: 600000, polling: 100 });
      // the part runs, and what it can fetch of the next one meanwhile is fetched
      const t = Date.now(); await page.waitForFunction(() => !window.film.ahead || window.film.ahead().done, null, { timeout: f.wait * 1000, polling: 200 }).catch(() => {}); ready = `; ${files} files fetched ahead by then (${((Date.now() - t) / 1000).toFixed(1)} s after its title)`;
      await profile(true); files = bytes = 0; last = 0; t0 = Date.now(); const was = at().url();
      await page.evaluate(() => { const w = document.getElementById('chapter').contentWindow; w.film = undefined; window.film.next(w.document.querySelector('canvas'), { part: true }); });
      await page.waitForFunction((was) => { const w = document.getElementById('chapter').contentWindow; try { return w.location.href !== was && w.__review && ['title', 'play', 'starting'].includes(w.__review.state()); } catch { return false; } }, was, { timeout: 600000, polling: 50 }); frame = at(); name = `from ${f.from} to ${new URL(frame.url()).pathname.split('/').slice(-2)[0]}: `;
    } else { await profile(true); t0 = Date.now(); await page.goto(f.sound ? f.url : withFlags(f.url, { mute: true })); await page.waitForFunction(shown, null, { timeout: 600000, polling: 50 }); name = new URL(f.url).pathname.split('/').slice(-2)[0] + ': '; }
    const all = (Date.now() - t0) / 1000, P = await profile(false), M = await frame.evaluate(() => performance.getEntriesByType('mark').filter(m => m.name.startsWith('load ')).map(m => [m.name.slice(5), (performance.timeOrigin + m.startTime)])); await page.close(); if (!loud) return;
    const S = STAGES.map((n, i) => { const a = n === 'files' ? t0 : (M.find(m => m[0] === n) || [])[1], z = (M.find(m => m[0] === (STAGES[i + 1] || 'ready')) || [])[1]; return `${n} ${a && z ? ((z - a) / 1000).toFixed(1) : '?'}`; });
    console.log(`${name}${all.toFixed(1)} s${f.net ? ` at ${f.net} Mbit/s` : ''}${f.again ? ', the second time' : ''}${ready}\n  ${S.join(', ')}\n  over the net: ${files} files, ${(bytes / 1e6).toFixed(1)} MB${last ? `, the last after ${((last - t0) / 1000).toFixed(1)} s` : ''}`);
    if (!P) return;
    const at = new Map(P.nodes.map(n => [n.id, n])), by = new Map(), funcs = new Map(), add = (Q, k, t) => Q.set(k, (Q.get(k) || 0) + t); P.samples.forEach((id, i) => { const c = at.get(id).callFrame, t = P.timeDeltas[i] / 1e6, file = c.url ? c.url.replace(/^.*?\/levels\/your-name\//, '').replace(/\?.*/, '') : c.functionName; add(by, file, t); if (c.url) add(funcs, `${c.functionName || '(nameless)'}  ${file}:${c.lineNumber + 1}`, t); });
    const show = (Q) => [...Q].sort((a, b) => b[1] - a[1]).slice(0, +f.top).map(([k, t]) => `  ${t.toFixed(1).padStart(6)}  ${k}`).join('\n'); console.log(`by script\n${show(by)}\nby function\n${show(funcs)}`);
  };
  if (f.again) await once(false); await once(true); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
