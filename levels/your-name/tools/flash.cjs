#!/usr/bin/env node
// A flash: one picture, or two, in which a good part of what one sees is brighter or darker than just before and just after. A still does not show it, and tools/blink.cjs, which asks what
// is drawn, does not either: here it is the light itself that jumps. (Found this way: the glow that runs along with the front of a change of place lights up whatever stands square to it at
// one stroke, the whole side of a train or the end wall of a room. Mended in the row of that place: frontColour: 0, seam: 0)
//   python3 -m http.server 8765                         in the repository's root, first
//   node tools/flash.cjs --ch ch4                       every change of place in the chapter, while its front runs (about a minute for each)
//   node tools/flash.cjs --ch ch4 --from -19 --to -17   one stretch, picture for picture
//   [--portrait] [--least 25] per cent of the picture    [--jump 10] how far the brightness goes there, of 255    [--out folder] the picture before, the flash and the picture after, side by side
//   [--part 1/2] every second change only, for two at a time
const fs = require('fs'), path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch1', least: '25', jump: '10', part: '1/1' }), b = await C.launch(); let bad = 0;
  const open = async (at, only) => (await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, from: C.fromBar(at), at, only: only.join() }, { viewport: f.portrait ? C.size('200x432') : C.size('384x216'), clock: true })).page;
  const run = async (from, to, name) => {
    const page = await open(from, [from - 0.5, to + 0.5]); await C.advance(page, from);
    // every picture small, 32 by 18 fields, and the last four of them kept: is the second (or the second and third) apart from both its neighbours to the same side?
    const list = await page.evaluate(async ({ to, least, jump, keep }) => {
      const V = window.__review, c = document.querySelector('canvas'), up = c.height > c.width, k = document.createElement('canvas'), w = k.width = up ? 18 : 32, h = k.height = up ? 32 : 18, g = k.getContext('2d', { willReadFrequently: true }), Q = [], out = []; g.imageSmoothingQuality = 'high'; V.hold(null);
      const apart = (a, m, z) => { let n = 0, s = 0; for (let i = 0; i < a.length; i++) { const u = m[i] - a[i], v = m[i] - z[i]; if (u * v > 0 && Math.min(Math.abs(u), Math.abs(v)) > jump) { n += Math.sign(u); s += u; } } return [Math.abs(n) / a.length * 100, n ? s / Math.abs(n) : 0]; };      // (what only moves is brighter here and darker there: that takes itself away)
      for (let n = 0; n < 2000 && V.beat() < to; n++) {
        window.__clock.step(1000 / 60, true); g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
        Q.push({ L, b: V.beat(), u: keep ? c.toDataURL('image/jpeg', 0.9) : 0 }); if (Q.length > 4) Q.shift(); if (Q.length < 4) continue;
        const [one, by] = apart(Q[0].L, Q[1].L, Q[2].L), [two, by2] = apart(Q[0].L, Q[1].L, Q[3].L); if (one >= least) out.push([Q[1].b, one, by, 1, keep && [Q[0].u, Q[1].u, Q[2].u]]); else if (two >= least && apart(Q[0].L, Q[2].L, Q[3].L)[0] >= least) out.push([Q[1].b, two, by2, 2, keep && [Q[0].u, Q[1].u, Q[3].u]]);
        if (n % 20 === 0) await new Promise(r => setTimeout(r, 0));
      } return out; }, { to, least: +f.least, jump: +f.jump, keep: !!f.out });
    for (const [beat, part, by, n, pics] of list) { bad++; console.log(`${f.ch}${f.portrait ? ' upright' : ''} ${beat.toFixed(3)}: ${part.toFixed(0)} % of the picture ${by > 0 ? 'brighter' : 'darker'} by ${Math.abs(by).toFixed(0)} for ${n === 1 ? 'one picture' : 'two pictures'}${name ? ` (into ${name})` : ''}`); if (pics) { fs.mkdirSync(f.out, { recursive: true }); pics.forEach((u, i) => fs.writeFileSync(path.join(f.out, `${f.ch}${f.portrait ? 'p' : ''}_${beat.toFixed(3)}_${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); } }
    await page.close(); return list.length; };
  if (f.from !== undefined && f.to !== undefined) { await run(+f.from, +f.to); console.log(`${f.ch} ${f.from} to ${f.to}: ${bad ? bad + ' flashes' : 'nothing flashes'}`); }
  else {
    // the changes of the chapter: when each front sets off and when it is through (from the world itself; built for one beat only, to be quick)
    const start = require(path.join(__dirname, '..', f.ch, 'level/chart.json')).start_beat ?? 0, page = await open(start + 1, [start, start + 0.5]), all = await page.evaluate(() => window.__review.world.fronts.map(F => [F.q.from - F.B, F.q.from + F.A, F.q.id])); await page.close();
    const [i, n] = f.part.split('/').map(Number), L = all.filter((_, k) => k % n === i - 1); for (const [from, to, name] of L) { const t = Date.now(); await run(from - 0.1, to + 0.1, name); if (f.talk) console.log(`  ${name} ${from.toFixed(2)} to ${to.toFixed(2)}, ${((Date.now() - t) / 1000).toFixed(0)} s`); }
    console.log(`${f.ch}: ${L.length} of ${all.length} changes of place, ${bad ? bad + ' flashes' : 'nothing flashes'}`);
  }
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
