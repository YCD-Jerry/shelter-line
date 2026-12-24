// Where one part hands over to the next: the last picture of the one beside the first of the other, wide above, tall below. All the
// parts of the film, or some; what is missing is named, never passed over.
//   python3 -m http.server 8765                                                          in the repository's root, first
//   node levels/your-name/tools/relay.cjs [--parts ch1,mid1] [--out /mnt/project-files/your-name/review/relay/] [--url http://localhost:8765/levels/your-name/]
const fs = require('fs'), path = require('path'), c = require('../../../skills/dancing-line-fan-level/scripts/common.cjs'), HERE = path.join(__dirname, '..');
const ORDER = ['ch1', 'mid1', 'ch2', 'mid2', 'mid2b', 'mid2d', 'mid2c', 'ch3', 'mid3', 'ch4'];
const o = c.flags(process.argv.slice(2), { parts: ORDER.join(','), out: '/mnt/project-files/your-name/review/relay/', url: 'http://localhost:8765/levels/your-name/' }), want = String(o.parts).split(','), SHOTS = [['wide', { width: 960, height: 540 }], ['tall', { width: 360, height: 720 }]];
(async () => {
  c.ensureDir(o.out); const there = ORDER.filter(p => fs.existsSync(path.join(HERE, p, 'level/chart.json'))), gone = ORDER.filter(p => !there.includes(p)), P = {}, jobs = want.filter(p => there.includes(p)), miss = [];
  const one = async (p) => {
    const C = JSON.parse(fs.readFileSync(path.join(HERE, p, 'level/chart.json'))), a = C.start_beat + 0.05, z = C.end_beat - 0.05; P[p] = {};
    const br = await c.launch(), { page, errors } = await c.openGame(br, `${o.url}${p}/`, { mute: true, auto: true, at: a, fixed: true }, { viewport: SHOTS[0][1], clock: true });
    for (const [when, b] of [['first', a], ['last', z]]) { await page.evaluate(b => window.__review.hold(b), b); await c.advance(page, b); for (const [size, vp] of SHOTS) { await page.setViewportSize(vp); await c.wait(page, 200); const f = `/tmp/relay_${p}_${when}_${size}.jpg`; await c.shoot(page, f); P[p][when + size] = 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'); } }
    const e = errors.filter(e => !/404/.test(e)); if (e.length) console.log(`${p}: ${e[0]}`); await br.close();
  };
  const next = async () => { const p = jobs.shift(); if (!p) return; await one(p).catch(e => console.log(`${p}: ${e.message}`)); return next(); }; await Promise.all([next(), next()])      // (a browser for each: a chapter fills one)
  const br = await c.launch(), page = await br.newPage(); for (let i = 0; i < ORDER.length - 1; i++) {
    const [p, q] = [ORDER[i], ORDER[i + 1]], A = P[p], B = P[q]; if (!want.includes(p) || !want.includes(q)) continue; if (!A?.lasttall || !B?.firsttall) { miss.push(`${p}-${q}`); continue; }
    const url = await page.evaluate(async (S) => { const I = await Promise.all(S.map(async s => { const i = new Image(); i.src = s; await i.decode(); return i; })), k = document.createElement('canvas'); k.width = 1930; k.height = 1270; const g = k.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, 1930, 1270); g.drawImage(I[0], 0, 0); g.drawImage(I[1], 970, 0); g.drawImage(I[2], 595, 550); g.drawImage(I[3], 975, 550); return k.toDataURL('image/jpeg', 0.9); }, [A.lastwide, B.firstwide, A.lasttall, B.firsttall]);
    fs.writeFileSync(`${o.out}${p}-${q}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.log(`${p}-${q}.jpg`);
  }
  await br.close(); if (gone.length) console.log(`not there yet: ${gone.join(', ')}`); if (miss.length) console.log(`MISSING PAIRS: ${miss.join(', ')}`);
})().catch(e => { console.error(e); process.exit(1); });
