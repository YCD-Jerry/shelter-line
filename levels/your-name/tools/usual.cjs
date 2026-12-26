#!/usr/bin/env node
// Writes shared/engine/usual.js: how long each stage of the loading takes in each chapter, and how it goes within it (shared/engine/progress.js). Only for the first time a chapter is opened on a device:
// after that its own times count. What matters is how the chapters and the stages stand to each other. When a chapter has become much heavier or lighter:
//   python3 -m http.server 8765                                    in the repository's root, first
//   node levels/your-name/tools/usual.cjs [--ch 1,2,3,4] [--url http://localhost:8765/levels/your-name/]        one after the other, one to three minutes a chapter
const fs = require('fs'), path = require('path'), { launch, flags } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs'), o = flags(process.argv.slice(2), { ch: '1,2,3,4', url: 'http://localhost:8765/levels/your-name/' }), file = path.join(__dirname, '../shared/engine/usual.js');
(async () => {
  const b = await launch(), all = new Function('return ' + fs.readFileSync(file, 'utf8').replace(/^[^{]*/, ''))();
  for (const c of String(o.ch).split(',')) { const x = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await x.newPage(); await p.goto(`${o.url}ch${c}/`); await p.waitForFunction(() => window.__review && window.__review.state() === 'title', null, { timeout: 600000, polling: 500 });
    const { of, pace } = await p.evaluate(() => JSON.parse(localStorage.getItem('your-name.paceAny')));
    // (there is no graphics card here: what is painted takes many times as long as anywhere else. A fifth of it is a guess, till a real one has been measured)
    pace.rehearse.secs = +(pace.rehearse.secs / 5).toFixed(2); pace.warm.secs = Math.min(pace.warm.secs, 3); all[of] = pace; await x.close(); console.log(of, Object.entries(pace).map(([k, v]) => `${k} ${v.secs}`).join('  ')); fs.writeFileSync(file, `// made by tools/usual.cjs; do not edit\nexport default ${JSON.stringify(all).replace(/"(\w+)":/g, '$1:').replace(/("your-name-\d"):/g, '\n  $1: ').replace(/\}$/, '\n}')};\n`); }
  await b.close();
})();
