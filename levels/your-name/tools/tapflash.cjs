#!/usr/bin/env node
// Does the road flash when it is tapped? (Jerry, 2026-12-25: it must not, in no level.) A chapter is played twice side by side, once as it is and once with
// every answer to a tap taken out; a tenth of a beat and a third of a beat after a tap both pictures are compared where the way lies, for three beats ahead
// (every tenth of a beat; the second largest change counts, since one tap lights no more than the short piece up to the next bend).
//   node tools/tapflash.cjs --ch ch4 [--from 10 --to 60] [--each 4] [--portrait] [--url http://localhost:8765/levels/your-name/] [--most 4]
//   each   only every so-manieth tap       most   a change of the road's brightness up to so many per cent is none
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch1', each: '4', most: '4' }), chart = require(path.join(__dirname, '..', f.ch, 'level/chart.json')), T = chart.taps.map(t => t.beat).filter(b => b >= (f.from === undefined ? -1e9 : +f.from) && b <= (f.to === undefined ? 1e9 : +f.to)).filter((b, i) => i % +f.each === 0);
  const b = await C.launch(), open = async (bare) => { const { page } = await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, from: C.fromBar(T[0]), at: T[0] - 0.1, ...(f.from !== undefined && { only: `${+f.from - 4},${+f.to + 4}` }) }, { viewport: f.portrait ? C.size('240x520') : C.size('480x270'), clock: true }); if (bare) await page.evaluate(() => window.__review.world.answers.clear()); return page; };
  const P = [await open(false), await open(true)], look = async (page, at) => {      // (two pages, not one wound back: cars and trains go on by the clock and would not stand in the same place)
    await page.evaluate(v => window.__review.hold(v), at); await C.advance(page, at);
    return page.evaluate((at) => { window.__clock.free = false; window.__clock.step(0.01, true); const V = window.__review, c = document.querySelector('canvas'), k = document.createElement('canvas'), w = k.width = c.width, h = k.height = c.height, g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const v = new V.THREE.Vector3(), out = [];
      for (let d = 0.2; d < 3; d += 0.1) { const p = V.pathAt(at + d); v.set(p.x, p.y + 0.03, p.z).project(V.camera); const x = (v.x + 1) / 2 * w | 0, y = (1 - v.y) / 2 * h | 0; if (v.z > 1 || x < 3 || y < 3 || x > w - 4 || y > h - 4) continue; const q = g.getImageData(x - 2, y - 2, 5, 5).data; let s = 0; for (let i = 0; i < q.length; i += 4) s += q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11; out.push(s / 25); } return out; }, at); };
  const AT = T.flatMap(t => [t + 0.1, t + 0.33]).sort((u, v) => u - v), A = [], Z = []; for (const at of AT) { const [a, z] = await Promise.all(P.map(p => look(p, at))); A.push(a); Z.push(z); }
  let bad = 0; AT.forEach((at, k) => { const D = A[k].map((v, i) => (v - Z[k][i]) / Math.max(20, Z[k][i]) * 100).sort((u, v) => Math.abs(v) - Math.abs(u)), worst = D[Math.min(1, D.length - 1)] || 0; if (Math.abs(worst) > +f.most) { bad++; console.log(`${f.ch} ${at.toFixed(2)}: the road ${worst > 0 ? 'brighter' : 'darker'} by ${Math.abs(worst).toFixed(0)} %`); } });
  console.log(`${f.ch}: ${T.length} taps, ${bad ? bad + ' times the road changed' : 'the road never changes'}`); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
