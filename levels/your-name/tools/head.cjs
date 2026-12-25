#!/usr/bin/env node
// Where does the head of the line stand in the picture, and is the way still in it one, two and three beats on? Worked out for a wide screen and for an upright phone at every half
// beat, from the camera's own sums: no world is built, a whole chapter takes seconds. (Seen from close by or low down, the head used to lie on the lower edge of an upright phone,
// under the phone's own bar: 170 half beats in four chapters.)
//   node tools/head.cjs --ch ch4 [--from -17 --to 0] [--step 0.5] [--all] [--set '{"17":{"tallSide":-1.8}}'] [--url http://localhost:8765/levels/your-name/]
//   all   every beat, not only those where something is out of the picture       set   try another view without touching the file: { beat of the view in VIEWS: what is different }
// x and y in per cent of the picture, 0 0 the upper left corner. Stretches where the camera stands still on purpose (LEVEL.still, LEVEL.close) and the title are left out.
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch1', step: '0.5' }), T = require(path.join(__dirname, '..', f.ch, 'level/chart.json')).taps.map((t) => t.beat), b = await C.launch(), p = await b.newPage();
  p.on('pageerror', (e) => console.log('!', e.message)); await p.route('**/main.js', (r) => r.abort()); await p.goto(`${f.url}${f.ch}/?mute`, { waitUntil: 'domcontentloaded' });
  const R = await p.evaluate(async ({ from, to, step, set }) => {
    const L = await import('level/level.js'), views = L.LEVEL.views || L.VIEWS; for (const [k, o] of Object.entries(set)) for (const V of views) if (String(V.b) === k) Object.assign(V, o);
    const { poseAt, focusAt, heroAt } = await import('engine/camera.js'), { lineAt } = await import('engine/path.js'), THREE = await import('three'), out = [];
    const own = (b) => heroAt(b) > 0.02 || (L.LEVEL.still || []).some((c) => b > c.from - (c.ease ?? 3) && b < c.to + (c.out ?? c.ease ?? 3)) || (L.LEVEL.close || []).some((c) => b > c.b - c.ease);
    for (let b = from; b <= to; b += step) { if (own(b)) continue; out.push([b, ...[false, true].map((tall) => { const o = poseAt(focusAt(b, tall), 0, b, tall), cam = new THREE.PerspectiveCamera(o.fov, tall ? 390 / 844 : 16 / 9, 0.1, 5000); cam.position.set(...o.p); cam.lookAt(...o.t); cam.updateMatrixWorld();
      return [o.p[1], ...[0, 1, 2, 3].map((d) => { const q = lineAt(b + d), v = new THREE.Vector3(q.x, 0.4, q.z).project(cam); return v.z > 1 ? [9, 9] : [(v.x + 1) / 2, (1 - v.y) / 2]; })]; })]); }
    return out; }, { from: +(f.from ?? T[0]), to: +(f.to ?? T[T.length - 1]), step: +f.step, set: JSON.parse(f.set || '{}') });
  let bad = 0; const n = (v) => String(Math.round(v * 100)).padStart(4), wrong = ([, h, ...on]) => [h[0] < 0.04 || h[0] > 0.96 ? 'head at the side' : '', h[1] > 0.93 || h[1] < 0.04 ? 'head at the edge' : '', ...on.map(([x, y], i) => x < 0 || x > 1 || y > 1 || y < 0 ? `+${i + 1} outside` : '')].filter(Boolean).join(', ');
  for (const [at, ...both] of R) { const w = both.map(wrong); if (w.some((s) => /head/.test(s))) bad++; if (f.all !== undefined || w.some(Boolean)) console.log(`${f.ch} ${at.toFixed(1).padStart(6)}   ` + both.map((q, i) => `${i ? 'tall' : 'wide'} height ${q[0].toFixed(1).padStart(5)}  head${n(q[1][0])}${n(q[1][1])}  ${w[i].padEnd(40)}`).join(' | ').trimEnd()); }
  console.log(`${f.ch}: ${R.length} looks, ${bad ? bad + ' times the head is at the edge or out of the picture' : 'the head is always in the picture'}`); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
