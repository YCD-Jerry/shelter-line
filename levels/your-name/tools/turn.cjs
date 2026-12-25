// How fast does the camera turn? A run on its own (no sound); the turn is measured between pictures, in degrees a second.
//   node levels/your-name/tools/turn.cjs --ch ch2 [--from 300] [--to 340] [--tall] [--most 45]
// Named: every stretch in which it turns faster than --most, with its peak; and the whole angle of each turn of more than 25 degrees.
// With --from and --to only the places of that stretch are built, so it is quick.
// (the director's measure: at most 45 degrees a second while there is something to tap)
const c = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const argv = process.argv.slice(2), tall = argv.includes('--tall'), o = c.flags(argv.filter(a => a !== '--tall'), { ch: 'ch2', from: '', to: '', most: '45', url: 'http://localhost:8765/levels/your-name/' });

const look = ({ to }) => {
  const R = window.__review, C = window.__clock, V = new R.THREE.Vector3(), out = []; C.free = false;
  for (let n = 0; n < 30 && R.beat() < to - 0.01; n++) { C.step(1000 / 30); R.camera.updateMatrixWorld(); R.camera.getWorldDirection(V); out.push([R.beat(), V.x, V.y, V.z]); }
  return { beat: R.beat(), bpm: R.bpm, out };
};

(async () => {
  const chart = require(`../${o.ch}/level/chart.json`), from = o.from === '' ? chart.start_beat ?? 0 : +o.from, to = o.to === '' ? chart.end_beat : +o.to;
  const br = await c.launch(), { page } = await c.openGame(br, `${o.url}${o.ch}/`, { mute: true, auto: true, at: from, fixed: true, ...(o.from !== '' && o.to !== '' ? { only: `${from - 2},${to + 6}` } : {}) }, { viewport: tall ? { width: 360, height: 720 } : { width: 960, height: 540 }, clock: true });
  let P = [], r; await page.evaluate(b => window.__review.hold(b), to);
  do { const was = r ? r.beat : -1e9; r = await page.evaluate(look, { to }); P.push(...r.out); if (r.beat <= was) break; } while (r.beat < to - 0.02);
  await br.close();
  const s = 60 / r.bpm, deg = (a, b) => Math.acos(Math.min(1, a[1] * b[1] + a[2] * b[2] + a[3] * b[3])) * 180 / Math.PI, fast = [], turns = []; let f = null, t = null;
  for (let i = 3; i < P.length; i++) {
    const a = P[i - 3], b = P[i], dt = (b[0] - a[0]) * s; if (dt <= 0 || b[0] < from + 1) continue; const v = deg(a, b) / dt;      // over a tenth of a second
    if (v > +o.most) { if (!f) fast.push(f = { from: a[0], peak: 0 }); f.to = b[0]; f.peak = Math.max(f.peak, v); } else f = null;
    if (v > 4) { if (!t) turns.push(t = { from: a, peak: 0 }); t.to = b; t.peak = Math.max(t.peak, v); } else t = null;
  }
  const n = (b) => b.toFixed(1);
  console.log(`${o.ch} ${tall ? 'upright' : 'wide'}, faster than ${o.most} degrees a second: ${fast.length ? fast.map(q => `${n(q.from)}-${n(q.to)} (${q.peak.toFixed(0)})`).join(', ') : 'nowhere'}`);
  const big = turns.map(q => ({ ...q, a: deg(q.from, q.to) })).filter(q => q.a > 25); console.log(`turns: ${big.length ? big.map(q => `${n(q.from[0])}-${n(q.to[0])} ${q.a.toFixed(0)} deg in ${((q.to[0] - q.from[0]) * s).toFixed(1)} s, peak ${q.peak.toFixed(0)}`).join('; ') : 'none over 25 degrees'}`);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
