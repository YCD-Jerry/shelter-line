#!/usr/bin/env node
// Does every tap get an answer? For each corner the game plays itself to just before it and holds the
// beat there; the state of everything near the corner (position, rotation, scale, visibility, opacity,
// glow) is noted twice, a moment apart: that is what moves anyway (wind, breathing lights). Then the hold
// moves to just after the corner, the tap happens, and the state is noted twice again: what moves now and
// did not before is the tap's answer. (Something the beat itself sets going in that third of a beat can
// pass for an answer: the check finds taps with no answer, it does not prove a good one.)
// Needs __review.hold (see README.md). Shader-only answers (rings on water drawn by a uniform) are not
// seen: such corners are listed for a look by eye.
//   node tapcheck.cjs --url http://localhost:8765/game/ --bars 1-8 [--radius 9] [--adapter a.js]
const { flags, launch, openGame, waitBeat, fromBar } = require('./common.cjs');

(async () => {
  const f = flags(process.argv.slice(2), { bars: '1-8', radius: '9', wait: '300', bpb: '4' });
  if (!f.url) { console.error('usage: node tapcheck.cjs --url URL --bars 1-8 [--adapter a.js]'); process.exit(2); }
  const [b0, b1] = f.bars.split('-').map(Number), bpb = +f.bpb, R = +f.radius, T = +f.wait;
  const lo = (b0 - 1) * bpb, hi = (b1 || b0) * bpb;
  const browser = await launch();
  const probeAt = Math.max(0, lo - 0.6);
  const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, from: fromBar(probeAt + 2.5, bpb), at: probeAt, fixed: true }, { adapter: f.adapter });
  const taps = (await page.evaluate(() => window.__review.taps.slice())).filter(b => b >= lo && b < hi);
  if (!(await page.evaluate(() => typeof window.__review.hold === 'function'))) { console.error('tapcheck needs __review.hold(beat)'); process.exit(2); }
  await waitBeat(page, probeAt);
  // the state of everything within R metres (on the ground plane) of the corner, keyed by object (and instance)
  const state = (bt) => page.evaluate(({ bt, R }) => {
    const V = window.__review, { THREE, scene } = V, c = V.pathAt(bt), out = {}, m4 = new THREE.Matrix4(), p = new THREE.Vector3();
    const skip = new Set(); for (const o of V.ignore || []) if (o) o.traverse(x => skip.add(x));
    const r3 = (a) => Array.from(a, x => Math.round(x * 200) / 200).join(',');
    scene.updateMatrixWorld();
    scene.traverse(o => {
      if (skip.has(o) || !(o.isMesh || o.isPoints || o.isSprite)) return;
      const id = (o.name || o.type) + '#' + o.id;
      const mats = [].concat(o.material || []);
      const look = mats.map(m => [m.opacity, m.emissiveIntensity, m.color && m.color.getHex(), m.emissive && m.emissive.getHex()].join('/')).join(';');
      if (o.isInstancedMesh && o.count <= 4000) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); p.setFromMatrixPosition(m4);
          if (Math.hypot(p.x - c.x, p.z - c.z) < R) out[id + ':' + i] = r3(m4.elements) + '|' + o.visible + '|' + look;
        }
        return;
      }
      o.getWorldPosition(p);
      if (Math.hypot(p.x - c.x, p.z - c.z) < R) out[id] = r3(o.matrixWorld.elements) + '|' + o.visible + '|' + look + '|' + (o.morphTargetInfluences ? r3(o.morphTargetInfluences) : '');
    });
    return out;
  }, { bt, R });
  const diff = (a, b) => Object.keys({ ...a, ...b }).filter(k => a[k] !== b[k]);
  const rows = [];
  for (const c of taps) {
    // held just before the corner: what moves anyway (wind, breathing lights, tweens already running)
    await page.evaluate(b => window.__review.hold(b), c - 0.04); await waitBeat(page, c - 0.04); await page.waitForTimeout(T * 0.6);
    const a0 = await state(c); await page.waitForTimeout(T); const a1 = await state(c);
    // held just after it: the same, plus whatever the tap set going
    await page.evaluate(b => window.__review.hold(b), c + 0.3); await waitBeat(page, c + 0.3);
    const b0 = await state(c); await page.waitForTimeout(T); const b1 = await state(c);
    const anyway = new Set(diff(a0, a1)), answer = diff(b0, b1).filter(k => !anyway.has(k));
    const st = await page.evaluate(() => window.__review.state ? window.__review.state() : 'play');
    rows.push({ beat: +c.toFixed(3), answered: answer.length > 0, n: answer.length, what: [...new Set(answer.map(k => k.split('#')[0]))].slice(0, 4), state: st, ...(f.verbose ? { keys: answer.slice(0, 6).map(k => k + ' ' + (b0[k] || '').slice(0, 60) + ' -> ' + (b1[k] || '').slice(0, 60)) } : {}) });
    console.log(JSON.stringify(rows[rows.length - 1]));
    if (st !== 'play') break;
  }
  await browser.close();
  const none = rows.filter(r => !r.answered);
  console.log(`\n${rows.length - none.length} of ${rows.length} taps answered` + (none.length ? `; look at these by eye: ${none.map(r => r.beat).join(', ')}` : '') + (errors.length ? `\npage errors: ${errors.slice(0, 3).join(' | ')}` : ''));
})().catch(e => { console.error(e); process.exit(1); });
