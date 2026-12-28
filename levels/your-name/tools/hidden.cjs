// Does somebody stand between the player and the corner he has to turn at next? (ahead.cjs only asks whether a corner is in the picture, not what is in front of it.)
//   node tools/hidden.cjs --ch ch3 [--from 304 --to 358] [--portrait] [--step 0.125] [--before 1.3] [--least 0.1] [--url http://localhost:8765/levels/your-name/]
// Plays the chapter by itself, stops at every `step` beats, and holds everybody in the picture (passers-by, those who are placed one by one, the leads who run) against each corner that comes
// within `before` seconds: a body is a strip from the feet to the crown, 0.3 of its height wide. Listed: every corner that is hidden for more than `least` seconds in all, when, and by whom.
// Not looked at: houses, poles, trees (look at the pictures for those), and whoever the front of a scene change has taken away already.
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));

const inPage = async ({ w, h, before }) => {
  const V = window.__review, T = V.THREE, W = V.world, F = await import('places/folk.js'), Lanes = await import('places/folklanes.js'), { NOW } = await import('places/folkpaint.js'), { secAt } = await import('engine/path.js');
  const lo = new T.Vector3(), hi = new T.Vector3(), at = { x: 0, y: 0, z: 0 }, shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, clip = (o) => { for (; o; o = o.parent) if (o.userData.clip) return o.userData.clip; return []; }, taps = V.taps.map(t => typeof t === 'number' ? t : t.b ?? t.beat ?? t[0]);
  window.__hidden = (b) => { const cam = V.camera, P = [], out = []; cam.updateMatrixWorld(true); const k = h / 2 / Math.tan(cam.fov * Math.PI / 360);
    const put = (x, y, z, H, id, cuts) => { if (cuts.some((c) => c.distanceToPoint(hi.set(x, y + H / 2, z)) < 0)) return; lo.set(x, y + 0.08 * H, z).applyMatrix4(cam.matrixWorldInverse); hi.set(x, y + 0.98 * H, z).applyMatrix4(cam.matrixWorldInverse); if (lo.z > -0.5 || hi.z > -0.5) return; P.push({ id, d: -(lo.z + hi.z) / 2, a: [lo.x / -lo.z * k, lo.y / -lo.z * k], b: [hi.x / -hi.z * k, hi.y / -hi.z * k], r: 0.15 * H * k / -lo.z }); };
    W.root.traverse((o) => { const { does, ran } = o.userData; if (!(does || ran) || !shown(o)) return; let H = 0; o.traverse((m) => { H = Math.max(H, m.userData.one?.tall || 0); }); o.updateWorldMatrix(true, false); const s = o.getWorldScale(new T.Vector3()).y, p = o.getWorldPosition(new T.Vector3()); put(p.x, p.y, p.z, (H || 1.62) * s, does ? `alone.${o.id} ${does.who}` : `lead.${o.id} ${o.name}`, clip(o)); });
    const S = F.STAGES.get(W.root); for (const [n, K] of S ? S.crowds.entries() : []) { const o = K.all[0], cuts = clip(o); if (!shown(o)) continue; for (const p of K.P) if (!p.gone && !p.away) { let { x, y, z } = p; if (p.go > 0) { Lanes.where(p, NOW.value, at); x = at.x; z = at.z; y += at.y; } put(x + o.position.x, y + o.position.y, z + o.position.z, p.tall, `${n}.${p.n} ${p.who}`, cuts); } }
    for (const q of taps) { const s = secAt(q) - secAt(b); if (s < 0 || s > before) continue; const c = V.pathAt(q); lo.set(c.x, c.y + 0.1, c.z).applyMatrix4(cam.matrixWorldInverse); if (lo.z > 0) continue; const X = lo.x / -lo.z * k, Y = lo.y / -lo.z * k; if (Math.abs(X) > w / 2 || Math.abs(Y) > h / 2) continue;
      for (const p of P) { if (p.d > -lo.z - 0.4) continue; const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], u = Math.max(0, Math.min(1, ((X - p.a[0]) * dx + (Y - p.a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(p.a[0] + dx * u - X, p.a[1] + dy * u - Y) < p.r) out.push([q, s, p.id]); } }
    return { n: P.length, out }; };
};

(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch4', step: '0.125', before: '1.3', least: '0.1' }), chart = require(path.join(__dirname, '..', f.ch, 'level/chart.json')), a = f.from !== undefined ? +f.from : (chart.start_beat ?? 0) + 3, z = f.to !== undefined ? +f.to : chart.end_beat ?? 1e4, size = f.portrait ? C.size('390x844') : C.size('1280x720'), b = await C.launch();
  const { page, errors } = await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, from: C.fromBar(a), at: a, ...(f.from !== undefined ? { only: `${a - 6},${z + 6}` } : {}) }, { viewport: size, clock: true, timeout: 240000 });
  await page.evaluate(inPage, { w: size.width, h: size.height, before: +f.before }); const found = new Map(); let most = 0, last = null;
  for (let t = a; t <= z + 1e-6; t += +f.step) { await page.evaluate((v) => window.__review.hold(v), t); await C.advance(page, t); const { n, out } = await page.evaluate((v) => window.__hidden(v), t); most = Math.max(most, n); for (const [q, s, id] of out) { const g = found.get(q) || { at: [], who: new Set() }; if (g.at.at(-1) !== s) g.at.push(s); g.who.add(id); found.set(q, g); } last = t; }
  const one = await page.evaluate(async ([b, step]) => { const { secAt } = await import('engine/path.js'); return secAt(b + step) - secAt(b); }, [a, +f.step]), L = [...found].filter(([, g]) => g.at.length * one > +f.least).sort((u, v) => u[0] - v[0]);
  console.log(`${f.ch} ${a}..${last} ${f.portrait ? 'upright' : 'wide'}: at most ${most} people near the picture; ${L.length} corners hidden by somebody for more than ${f.least} s of their last ${f.before} s`);
  for (const [q, g] of L) console.log(`  corner ${(+q).toFixed(2)}: ${(g.at.length * one).toFixed(2)} s in all, between ${g.at[0].toFixed(2)} s and ${g.at.at(-1).toFixed(2)} s before its tap, by ${[...g.who].join(', ')}`);
  if (errors.length) console.log([...new Set(errors)].slice(0, 4).join('\n')); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(2); });
