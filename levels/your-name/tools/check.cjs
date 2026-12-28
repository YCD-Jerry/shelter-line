// Looks through the chapters before a new version of a page goes out (shared/engine/check.js does the looking):
//   python3 -m http.server 8765                                       in the repository's root, first
//   node levels/your-name/tools/check.cjs [--ch 2,3] [--every 4] [--span 150,165: only this stretch is built and looked at] [--out /tmp/check_] [--url http://localhost:8765/levels/your-name/]
// It names every passage that is one white or one black sheet, that has broken numbers in it, or that looks different after a
// fall, and ends with 1 if there is one. out + chN.jpg: every picture of the run, what was found in red; chN.json: the numbers.
// Run over all parts, it also brings files.json up to date (files.cjs): publish that with the page.
const fs = require('fs'), c = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const o = c.flags(process.argv.slice(2), { ch: '1,2,3,4', every: '4', out: '/tmp/check_', url: 'http://localhost:8765/levels/your-name/', size: '480x270' });
const [from, to] = String(o.span || '').split(',').map(Number), stretch = o.span && { span: o.span, only: `${from - 3},${to + 3}` };
const name = (n) => /^\d/.test(n) ? 'ch' + n : n;      // (3: chapter 3; another folder by its name)
if (!process.argv.includes('--ch')) { require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'files.cjs')]); console.log('files.json is up to date: publish it with the page'); }
(async () => {
  c.ensureDir(o.out); const br = await c.launch(); let bad = 0;
  await Promise.all(String(o.ch).split(',').map(async (n) => {
    const page = await br.newPage({ viewport: c.size(o.size) }), errors = []; page.on('pageerror', e => errors.push(e.message.slice(0, 300)));
    await page.goto(c.withFlags(`${o.url}${name(n)}/`, { check: o.every, ...stretch })); await page.waitForFunction(() => window.__check && document.getElementById('check'), null, { timeout: 0, polling: 500 });
    const r = await page.evaluate(() => { const { rows, ...r } = window.__check; return { ...r, rows: rows.map(({ pic, ...q }) => q) }; });
    const lines = [...r.faults.map(f => f.say), ...errors.map(e => 'error: ' + e)]; bad += lines.length; console.log(`${name(n)}: ${lines.length ? '' : 'nothing found'} (${r.rows.length} pictures, ${r.seconds} s)${lines.map(l => '\n  ' + l).join('')}`);
    fs.writeFileSync(`${o.out}${name(n)}.json`, JSON.stringify(r)); await page.setViewportSize({ width: 1400, height: 900 }); await page.locator('#check').screenshot({ path: `${o.out}${name(n)}.jpg`, type: 'jpeg', quality: 80 }); await page.close();
  }));
  await br.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
