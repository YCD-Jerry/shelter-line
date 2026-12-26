#!/usr/bin/env node
// How much work the dots of each picture are (weight.cjs counts triangles and calls; on a phone the dots are the other
// half, and often the larger one). The chapter plays by itself; at every so many beats the world is drawn twice, whole and
// with nearly all of the picture cut away. The difference is what the dots cost. This machine has no graphics card and
// draws on its processor, so milliseconds mean nothing; the unit is one plain sheet, lit but without shadows on it, laid over the whole picture.
//   node paint.cjs --url http://localhost:8765/levels/your-name/ch1/ [--on phone] [--beats 0-200] [--step 8]
//   node paint.cjs --url … --look 112,176 [--top 12]      what in these pictures costs it: each thing is left out once
//   node paint.cjs --url … --try change.js                a change to be tried: the file sets window.__try = (on) => { … }; each picture
//                                                         is measured without and with it
// Run nothing else beside it: other work on the machine disturbs the clock. A phone's measure: up to about 12 sheets.
const { flags, launch, openGame, advance, beatList } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');

const inPage = () => {
  const V = window.__review, r = V.renderer, gl = r.getContext(), now = (() => { const d = Object.getPrototypeOf(performance).now; return () => d.call(performance); })(), px = new Uint8Array(4);
  const settle = () => { const f = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, f); };
  let world = 0, shade = false, small = false, skip = null, list = null, sheet = null; const own = r.__own || r.render.bind(r), shadows = r.shadowMap.render.bind(r.shadowMap), direct = r.renderBufferDirect;
  const nameOf = (o, m) => { let n = ''; for (let q = o; q && q !== V.world.root && !n; q = q.parent) n = q.name; return `${n || o.type}${m.name && m.name !== n ? ' / ' + m.name : ''}${m.transparent ? ' (see-through)' : ''}`; };
  // the shadows are drawn before the clock starts: their dots are the same few in every picture
  r.shadowMap.render = (...a) => { shade = true; try { shadows(...a); } finally { shade = false; } settle(); world = now(); };
  r.renderBufferDirect = function (cam, scene, g, m, o, group) { if (!shade && scene === V.scene) { const n = nameOf(o, m); if (list) list.set(n, (list.get(n) || 0) + 1); if (skip === n || skip === '*' && o !== sheet) return; } return direct.call(this, cam, scene, g, m, o, group); };
  r.render = (scene, cam) => {
    if (!window.__clock.draw) return; const t = scene === V.scene ? r.getRenderTarget() : null; if (!t) return own(scene, cam);      // (V.scene from another eye: the world in the water)
    t.scissorTest = small; if (small) t.scissor.set(t.width >> 1, t.height >> 1, 4, 4); r.setRenderTarget(t); own(scene, cam); settle(); window.__took += now() - world; t.scissorTest = false; t.scissor.set(0, 0, t.width, t.height);
  };
  const time = (s, n = 3) => { small = s; let k = Infinity; for (let i = 0; i < n; i++) { window.__took = 0; window.__clock.step(0.0001, true); k = Math.min(k, window.__took); } small = false; return k; }, dots = (n) => time(false, n) - time(true, n);
  window.__sheet = () => { const THREE = V.THREE, S = V.scene, C = V.camera, o = sheet = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0x888888 })); o.frustumCulled = false; o.position.set(0, 0, -1); C.add(o); const had = C.parent; if (!had) S.add(C); skip = '*'; time(false, 2); const k = dots(5); skip = null; C.remove(o); if (!had) S.remove(C); sheet = null; return k; };
  window.__paint = () => { time(false, 1); return dots(); };
  window.__parts = () => { list = new Map(); time(false, 1); const L = [...list]; list = null; const all = dots(4), rows = L.map(([n, c]) => { skip = n; const k = dots(2); skip = null; return [n, c, all - k]; }); return { all, rows: rows.sort((a, b) => b[2] - a[2]) }; };
};

(async () => {
  const f = flags(process.argv.slice(2), { on: 'phone', step: '8', top: '12', scale: '' }); if (!f.url) { console.error('usage: node paint.cjs --url URL [--on phone|pc] [--beats 0-200] [--step 8] [--look 12,40]'); process.exit(2); }
  const tall = f.on === 'phone', look = f.look ? beatList(f.look) : null, first = look ? look[0] : f.beats ? +f.beats.match(/^-?[\d.]+/)[0] : 0, browser = await launch();
  const { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, fixed: true, from: first < 0 ? undefined : Math.floor(first / 4) + 1 }, { viewport: tall ? { width: 412, height: 915 } : { width: 1280, height: 720 }, scale: +f.scale || (tall ? 2.5 : 1), touch: tall, clock: true, timeout: 240000 });
  await page.waitForFunction(() => window.__review.ready(), null, { timeout: 240000, polling: 100 }); await page.evaluate(inPage); if (f.try) await page.addScriptTag({ path: f.try });
  const one = await page.evaluate(() => window.__sheet()), [a, z] = await page.evaluate(() => [window.__review.start, window.__review.end]), sheets = (ms) => (ms / one).toFixed(1).padStart(5); await page.keyboard.press('f');
  const [from, to] = f.beats ? f.beats.match(/^(-?[\d.]+)-(-?[\d.]+)$/).slice(1).map(Number) : [a, z], L = look || Array.from({ length: Math.floor((to - Math.ceil(Math.max(a, from))) / +f.step) + 1 }, (_, i) => Math.ceil(Math.max(a, from)) + i * +f.step), all = [], before = [], say = (L) => { L.sort((x, y) => x - y); return `in the middle ${L[L.length >> 1].toFixed(1)}, at most ${L[L.length - 1].toFixed(1)} sheets`; };
  for (const b of L) {
    const g = await advance(page, b); let was = ''; if (f.try) { await page.evaluate(() => window.__try(false)); if (!look) { const ms = await page.evaluate(() => window.__paint()); was = sheets(ms) + ' ->'; before.push(ms / one); } await page.evaluate(() => window.__try(true)); }
    if (look) { const r = await page.evaluate(() => window.__parts()); console.log(`\nbeat ${b}: ${sheets(r.all).trim()} sheets`); for (const [n, c, ms] of r.rows.slice(0, +f.top)) console.log(`  ${sheets(ms)}  ${n}${c > 1 ? ` (${c} calls)` : ''}`); }
    else { const ms = await page.evaluate(() => window.__paint()); all.push(ms / one); console.log(`${String(b).padStart(5)} ${was}${sheets(ms)} ${'#'.repeat(Math.max(0, Math.round(ms / one * 2)))}`); }
    if (g.state !== 'play' && b < to - 2) { console.log(`stopped at beat ${g.beat}, ${g.state}`); break; }
  }
  if (before.length) console.log('without: ' + say(before)); if (all.length) console.log((before.length ? 'with: ' : '') + say(all)); if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 3)); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
