#!/usr/bin/env node
// How many people are in the picture, beat by beat. A new rail, other poles or things laid beside the road can shut the way for those who run or walk there, and then they stay away without a word
// (chapter 3's town went from 18 villagers to one like that): ask after every change of a road and after every merge.
//   node tools/people/howmany.cjs --ch ch3 [--from 356 --to 408] [--step 4] [--far 90] [--portrait] [--than howmany.json] [--out howmany.json] [--url http://localhost:8765/levels/your-name/]
// One line for every beat: those of the crowds, and those who are placed one by one (runners, whoever sits on a bench or stands in a shop), all nearer than `far` metres.
// howmany.json beside this file holds the numbers of all four chapters as they should be. --than FILE lists the beats that have lost a third of their people, and at least three; --out FILE writes the
// numbers into the file (what it says about other chapters and other beats stays): do that when the change was meant.
const path = require('path'), fs = require('fs'), C = require(path.join(__dirname, '../../../../skills/dancing-line-fan-level/scripts/common.cjs'));

const inPage = async (far) => {
  const V = window.__review, T = V.THREE, W = V.world, F = await import('places/folk.js'), Lanes = await import('places/folklanes.js'), { NOW } = await import('places/folkpaint.js'), v = new T.Vector3(), at = { x: 0, y: 0, z: 0 };
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, clip = (o) => { for (; o; o = o.parent) if (o.userData.clip) return o.userData.clip; return []; };
  const seen = (x, y, z, cuts) => { v.set(x, y + 1.6, z); if (cuts.some((c) => c.distanceToPoint(v) < 0) || v.distanceTo(V.camera.position) > far) return false; v.project(V.camera); return v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; };
  window.__howmany = () => { V.camera.updateMatrixWorld(true); let crowd = 0, alone = 0;
    W.root.traverse((o) => { if (!o.userData.does || !shown(o)) return; const p = o.getWorldPosition(new T.Vector3()); if (seen(p.x, p.y, p.z, clip(o))) alone++; });
    const S = F.STAGES.get(W.root); for (const K of S ? S.crowds : []) { const o = K.all[0], cuts = clip(o); if (!shown(o)) continue;
      for (const p of K.P) if (!p.gone && !p.away) { let { x, y, z } = p; if (p.go > 0) { Lanes.where(p, NOW.value, at); x = at.x; z = at.z; y += at.y; } if (seen(x + o.position.x, y + o.position.y, z + o.position.z, cuts)) crowd++; } }
    return [crowd, alone]; };
};

(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch3', step: '4', far: '90' }), chart = require(path.join(__dirname, '../..', f.ch, 'level/chart.json')), key = f.ch + (f.portrait ? ' upright' : '');
  const whole = f.from === undefined, a = whole ? Math.ceil((chart.start_beat ?? 0) + 3) : +f.from, z = f.to !== undefined ? +f.to : Math.floor((chart.stop_beat ?? chart.end_beat) - 1), step = +f.step, first = Math.ceil(a / step) * step, b = await C.launch();
  const { page, errors } = await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, from: C.fromBar(first), at: first, ...(whole ? {} : { only: `${a - 6},${z + 6}` }) }, { viewport: C.size(f.portrait ? '390x844' : '1280x720'), clock: true, timeout: 280000 });
  await page.evaluate(inPage, +f.far); const now = {}, was = f.than ? (JSON.parse(fs.readFileSync(f.than, 'utf8'))[key] || {}) : {}, lost = [];
  for (let t = first; t <= z; t += step) { await page.evaluate((v) => window.__review.hold(v), t); await C.advance(page, t); const [crowd, alone] = now[t] = await page.evaluate(() => window.__howmany()), w = was[t], n = crowd + alone, m = w ? w[0] + w[1] : 0;
    console.log(`${key} ${t}: ${n} (${crowd} in crowds, ${alone} one by one)${w && m !== n ? `, was ${m} (${w[0]}, ${w[1]})` : ''}`); if (m - n >= 3 && n < m * 2 / 3) lost.push(`${t} (${m} -> ${n})`); }
  if (f.than) console.log(lost.length ? `FEWER PEOPLE at beats ${lost.join(', ')}` : 'nobody is missing');
  if (f.out) { const L = fs.existsSync(f.out) ? JSON.parse(fs.readFileSync(f.out, 'utf8')) : {}; L[key] = Object.fromEntries(Object.entries({ ...L[key], ...now }).sort((p, q) => p[0] - q[0])); fs.writeFileSync(f.out, '{\n' + Object.keys(L).sort().map((k) => `${JSON.stringify(k)}: ${JSON.stringify(L[k])}`).join(',\n') + '\n}\n'); }
  if (errors.length) console.log([...new Set(errors)].slice(0, 4).join('\n')); await b.close(); process.exit(lost.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
