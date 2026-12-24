// Where the passers-by of a chapter walk, and who had to stand because there was no way for him (shared/places/folklanes.js).
//   node levels/your-name/tools/ways.cjs http://localhost:8765/levels/your-name/ch2/ [--out plans/ch2_] [--place 3,5]
// One line for each place. With --out also a plan from above for each: black what is in the way, grey no ground there, pink too near the line's own way,
// blue everybody's way (its green end is where he is going), red those who stand, orange those who took a step aside, violet those who were to walk and stand now.
const fs = require('fs'), path = require('path'), c = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = c.flags(process.argv.slice(2), {}), url = f._[0]; if (!url) { console.error('which page?'); process.exit(2); }
  const br = await c.launch(), only = f.place === undefined ? null : String(f.place).split(','), old = br.newContext.bind(br); br.newContext = async (o) => { const x = await old(o); await x.addInitScript(() => { window.__ways = []; }); return x; };
  const { page, errors } = await c.openGame(br, url, { mute: true, auto: true, debug: true, fixed: true }, { viewport: { width: 320, height: 180 }, scale: 1, clock: true });
  const L = await page.evaluate(() => window.__ways.map(({ W, go, still, place, line }) => ({ place, id: W.places[place]?.id || '', y: +(go[0] || still[0]).y.toFixed(1), asked: go.length, walk: go.filter(w => w.p.go > 0).length, stand: still.length, aside: still.filter(w => w.aside).length, near: go.filter(w => w.p.go > 0 && line(w.x, w.z) < 2).length })));
  for (const [i, q] of L.entries()) {
    if (only && !only.includes(String(q.place))) continue; console.log(`place ${q.place} ${q.id}, height ${q.y}: ${q.walk} of ${q.asked} walk, ${q.stand} stand, ${q.aside} of them took a step aside`); if (!f.out) continue;
    const png = await page.evaluate(async (i) => { const { where, comesBy } = await import(new URL('../shared/places/folklanes.js', location.href).href), { G, go, still, line } = window.__ways[i], z = 2, C = 0.2, cv = document.createElement('canvas'); cv.width = G.nx * z; cv.height = G.nz * z; const g = cv.getContext('2d'), im = g.createImageData(cv.width, cv.height);
      for (let j = 0; j < G.nz; j++) for (let q = 0; q < G.nx; q++) { const e = j * G.nx + q, near = G.near[Math.floor(j / 8) * G.tx + Math.floor(q / 8)], h = G.hard[e], y = G.floor[e]; let col = !near ? [255, 255, 255] : h ? [20, 20, 25] : line(G.x0 + q * C, G.z0 + j * C) < 2.6 ? [250, 200, 215] : y < -1e8 ? [150, 150, 150] : [212, 217, 225]; if (near && !h && G.room[e] < 0.52) col = col.map(v => v * 0.75); for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) im.data.set([...col, 255], ((j * z + a) * cv.width + q * z + b) * 4); }
      g.putImageData(im, 0, 0); const X = (x) => (x - G.x0) / C * z, Z = (y) => (y - G.z0) / C * z, o = { x: 0, y: 0, z: 0 }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Z(y), r, 0, 7); g.fill(); };
      for (const w of still) dot(w.x, w.z, 3, w.aside ? '#ff9900' : '#d02020');
      for (const w of go) { const p = w.p; if (!(p.go > 0)) { dot(w.x, w.z, 4, '#c000c0'); continue; } const tm = comesBy(w.x, w.z) - 2 - p.off / p.go; g.strokeStyle = '#1060e0'; g.lineWidth = 1.5; g.beginPath(); for (let a = 0; a <= 40; a++) { where(p, tm + (a / 40 - 0.5) * 0.99 * (p.long ?? 10.4) / p.go, o); g[a ? 'lineTo' : 'moveTo'](X(o.x + w.ox), Z(o.z + w.oz)); } g.stroke(); dot(o.x + w.ox, o.z + w.oz, 2.5, '#10a030'); }
      return cv.toDataURL('image/png'); }, i); const name = `${f.out}${q.place}_${q.id}${q.y ? '_' + q.y : ''}.png`; fs.mkdirSync(path.dirname(path.resolve(name)), { recursive: true }); fs.writeFileSync(name, Buffer.from(png.split(',')[1], 'base64')); }
  if (errors.length) console.log([...new Set(errors)].slice(0, 5).join('\n')); await br.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
