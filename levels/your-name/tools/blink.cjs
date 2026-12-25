// What flashes up. A still cannot show it: something that is there (or gone) for one picture and then not, twelve times a second.
//   node tools/blink.cjs --ch ch4 [--from 157 --to 168] [--portrait] [--url http://localhost:8765/levels/your-name/] [--short 3]
// Plays the chapter by itself with a clock of sixty pictures a second, draws nothing, and before each picture asks of every mesh: would it be drawn now, and how
// many of it? Whatever changes and is back as it was within `short` pictures is listed: its name, its place, the first beat, how often. (First found this way: the
// passengers of a train that was hidden, set visible again every fifth picture by the code that settles who is drawn how finely.)
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch4', short: '3', fps: '60' }), b = await C.launch(), t = f.from !== undefined ? +f.from : (require(path.join(__dirname, '..', f.ch, 'level/chart.json')).start ?? 0);
  const { page, errors } = await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, from: C.fromBar(t), at: t, ...Object.fromEntries(new URLSearchParams(f.q || '')) }, { viewport: f.portrait ? C.size('390x844') : C.size('640x360'), clock: true });
  await C.advance(page, t); await page.evaluate(() => window.__review.hold(null));
  await page.evaluate((SHORT) => {
    const S = window.__blink = { n: 0, seen: new Map(), list: new Map() };
    const on = (o) => { if (o.isInstancedMesh && !o.count || !o.layers.mask) return false; for (let q = o; q; q = q.parent) if (!q.visible) return false; const m = o.material; return !(m && !Array.isArray(m) && m.visible === false); };
    S.look = () => { const V = window.__review, beat = V.beat(); S.n++; V.scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; const v = on(o), e = S.seen.get(o); if (!e) { S.seen.set(o, { v, at: S.n, was: 1e9 }); return; } if (v === e.v) return;
      const run = S.n - e.at; if (run <= SHORT && e.was < 1e8) { const k = `${v ? 'gone' : 'there'} for ${run} | ${o.name || o.type} | place ${o.userData.place ?? (o.parent && o.parent.userData.place) ?? '-'} | in ${o.parent ? o.parent.name || o.parent.type : '-'}`, q = S.list.get(k) || { n: 0, first: beat, last: beat }; q.n++; q.last = beat; S.list.set(k, q); }
      e.was = run; e.v = v; e.at = S.n; }); };
  }, +f.short);
  let last = -1e9, same = 0; for (;;) { const g = await page.evaluate(({ ms, to }) => { const V = window.__review; for (let i = 0; i < 90; i++) { window.__clock.step(ms); window.__blink.look(); if (V.beat() >= to || (V.state && V.state() !== 'play' && V.state() !== 'starting')) break; } return { b: V.beat(), s: V.state ? V.state() : 'play', n: window.__blink.n }; }, { ms: 1000 / +f.fps, to: f.to !== undefined ? +f.to : 1e9 });
    if (process.stdout.isTTY || f.talk) console.log(g.n, g.b.toFixed(2), g.s); if ((f.to !== undefined && g.b >= +f.to) || !['play', 'starting'].includes(g.s)) break; if (g.b === last) { if (++same > 40) break; } else same = 0; last = g.b; }
  const L = await page.evaluate(() => [...window.__blink.list].map(([k, q]) => [k, q.n, q.first, q.last]).sort((a, b) => b[1] - a[1])); console.log(`${f.ch}${f.portrait ? ' upright' : ''}: ${await page.evaluate(() => window.__blink.n)} pictures up to beat ${last.toFixed(1)}, ${L.length ? L.length + ' things flash' : 'nothing flashes'}`);
  for (const [k, n, a, z] of L.slice(0, +(f.most || 40))) console.log(`  ${String(n).padStart(4)} times, beat ${a.toFixed(2)} to ${z.toFixed(2)}: ${k}`); if (errors.length) console.log('errors', errors.slice(0, 3)); await b.close(); process.exit(L.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
