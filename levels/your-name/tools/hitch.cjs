#!/usr/bin/env node
// Where a chapter stops for a moment while it is played. It plays by itself, every picture of it, 60 a second by the page's
// own clock; nothing is painted (the draw calls themselves are left out, so a machine without a graphics card can do it), but
// everything a picture asks of the browser and the card is done and written down:
//   node hitch.cjs --url http://localhost:8765/levels/your-name/ch1/ [--on pc,phone] [--beats 0-200] [--fps 60] [--top 12] [--out f.json] [--plain: without the rehearsal]
//   script     ms this machine worked on the picture before anything was drawn; the slowest pictures by name of their beat
//   sent       bytes of shapes and pictures sent to the card during play
//   first      draws in a state the card has not seen before: a driver may build something for each (d3d: Windows; all: the others)
//   programs   programs built during play          targets   surfaces made anew (a change of sharpness)
//   dropped    things taken off the card           litter    MB a second the browser has to clear away, and how often it did
// A picture that is late here is late anywhere; whether one that is not is drawn in time only a real card can say.
const fs = require('fs'), { flags, withFlags, openGame } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');

const watch = () => {
  const P = WebGL2RenderingContext.prototype, D = window.__h = { on: false, who: '', seen: new Set(), seenD3D: new Set(), F: null, zero() { this.F = { shapes: 0, pictures: 0, programs: 0, targets: 0, dropped: 0, first: 0, d3d: 0, calls: 0, asks: 0, mips: 0, names: [] }; } }; D.zero();
  const st = { p: 0, fb: 0, vao: 0, on: new Set(), blend: '', depth: '', eq: '', cull: '', mask: '', dw: 1 }, ids = new WeakMap(); let n = 0; const id = (o) => { if (!o) return 0; let i = ids.get(o); if (!i) ids.set(o, i = ++n); return i; };
  const vaos = new Map(), fbs = new Map(), rbs = new Map(), txs = new Map(), at = {}; let rb = 0, tx = 0; const sigV = (v) => { let s = vaos.get(v); if (!s) vaos.set(v, s = {}); return s; }, sigF = (f) => { let s = fbs.get(f); if (!s) fbs.set(f, s = {}); return s; };
  const pre = (k, f) => { const o = P[k]; P[k] = function (...a) { f(a); return o.apply(this, a); }; }, note = (s) => { if (D.on && D.F.names.length < 40) D.F.names.push(s); };
  pre('useProgram', ([p]) => { st.p = id(p); }); pre('bindFramebuffer', ([, f]) => { st.fb = id(f); }); pre('bindVertexArray', ([v]) => { st.vao = id(v); });
  pre('enable', ([c]) => { st.on.add(c); }); pre('disable', ([c]) => { st.on.delete(c); }); pre('blendFuncSeparate', (a) => { st.blend = a.join(); }); pre('blendFunc', (a) => { st.blend = a.join(); }); pre('blendEquation', (a) => { st.eq = a.join(); }); pre('depthFunc', (a) => { st.depth = a[0]; }); pre('depthMask', (a) => { st.dw = +a[0]; }); pre('cullFace', (a) => { st.cull = a[0]; }); pre('colorMask', (a) => { st.mask = a.map(Number).join(''); });
  pre('bindRenderbuffer', ([, r]) => { rb = id(r); }); pre('bindTexture', ([t, x]) => { tx = id(x); });
  pre('vertexAttribPointer', ([i, s, t, m, str]) => { sigV(st.vao)[i] = `${s}.${t}.${+m}.${str}`; }); pre('vertexAttribIPointer', ([i, s, t, str]) => { sigV(st.vao)[i] = `i${s}.${t}.${str}`; }); pre('vertexAttribDivisor', ([i, d]) => { sigV(st.vao)['d' + i] = d; });
  pre('renderbufferStorage', ([, f]) => { rbs.set(rb, f + 'x1'); D.F.targets++; }); pre('renderbufferStorageMultisample', ([, s, f]) => { rbs.set(rb, f + 'x' + s); D.F.targets++; });
  pre('framebufferRenderbuffer', ([, a, , r]) => { sigF(st.fb)[a] = rbs.get(id(r)); }); pre('framebufferTexture2D', ([, a, , t]) => { sigF(st.fb)[a] = txs.get(id(t)) || 't'; });
  pre('bufferData', ([, d]) => { const b = typeof d === 'number' ? d : d.byteLength; D.F.shapes += b; }); pre('bufferSubData', (a) => { const d = a[2]; D.F.asks += 0; D.F.sub = (D.F.sub || 0) + (a[4] ? a[4] * d.BYTES_PER_ELEMENT : d.byteLength); });
  pre('texStorage2D', ([, , f, w, h]) => { txs.set(tx, f); if (w * h > 65536) note(`room for a picture ${w}x${h}`); }); const pic = (a) => { let w, h; if (a[0] === 0x0de1 && a.length >= 9) { w = a[a.length === 10 && 0 ? 0 : (a[4] > 8 ? 4 : 3)]; } const s = a[a.length - 1] && a[a.length - 1].width ? a[a.length - 1] : null; return s ? s.width * s.height * 4 : ArrayBuffer.isView(a[a.length - 1]) ? a[a.length - 1].byteLength : 0; };
  pre('texImage2D', (a) => { txs.set(tx, a[2]); D.F.pictures += pic(a); if (!a[a.length - 1] && a.length >= 9) D.F.targets++; }); pre('texSubImage2D', (a) => { const rows = a.length >= 9 ? a[4] * a[5] * 4 : 0; D.F.pictures += rows || pic(a); }); pre('generateMipmap', () => { D.F.mips++; });
  pre('linkProgram', () => { D.F.programs++; note('program: ' + D.who); }); for (const k of ['deleteBuffer', 'deleteTexture', 'deleteVertexArray', 'deleteFramebuffer', 'deleteRenderbuffer', 'deleteProgram']) pre(k, () => { D.F.dropped++; }); for (const k of ['readPixels', 'finish', 'getError', 'clientWaitSync', 'getProgramParameter', 'checkFramebufferStatus']) pre(k, () => { D.F.asks++; });
  const C = { cull: 0x0b44, blend: 0x0be2, depth: 0x0b71, off: 0x8037, a2c: 0x809e }, draw = (mode) => {
    D.F.calls++; const v = sigV(st.vao), f = st.fb ? sigF(st.fb) : { s: 1 }, vs = v.k && v.n === Object.keys(v).length ? v.k : (v.n = Object.keys(v).length + 2, v.k = Object.entries(v).filter(([k]) => k !== 'k' && k !== 'n').join(';')), fs = Object.entries(f).join(';');
    const d = `${st.p}|${vs}|${fs}`, a = `${d}|${mode}|${st.on.has(C.cull) ? st.cull : 0}|${st.on.has(C.blend) ? st.blend + st.eq : 0}|${st.on.has(C.depth) ? st.depth : 0}|${st.dw}|${st.mask}|${st.on.has(C.off)}|${st.on.has(C.a2c)}`;
    if (!D.seenD3D.has(d)) { D.seenD3D.add(d); D.F.d3d++; note('first, d3d: ' + D.who); } if (!D.seen.has(a)) { D.seen.add(a); D.F.first++; if (D.F.names.length < 6) note('first: ' + D.who); } };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'multiDrawElementsWEBGL']) { const o = P[k]; if (o) P[k] = function (...a) { draw(a[0]); if (!D.on) return o.apply(this, a); }; }
};
const inPage = () => {
  const V = window.__review, r = V.renderer, D = window.__h, now = (() => { const d = Object.getPrototypeOf(performance).now; return () => d.call(performance); })(), draws = r.__own || r.render.bind(r); r.render = (...a) => { if (window.__clock.draw) draws(...a); };
  const nameOf = (o, m) => { let n = ''; for (let q = o; q && q !== V.world.root && !n; q = q.parent) n = q.name; return `${n || o.type}/${m.name || m.type}`; }, own = r.renderBufferDirect; r.renderBufferDirect = function (c, s, g, m, o, gr) { D.who = nameOf(o, m); return own.call(this, c, s, g, m, o, gr); };
  D.on = true; const heap = () => performance.memory ? performance.memory.usedJSHeapSize : 0;
  window.__run = (to, ms) => { const C = window.__clock, rows = [], T = now(); C.free = false; let going = true; while (now() - T < 1500 && going) { D.zero(); const h0 = heap(), t0 = now(); C.step(ms, true); const F = D.F, t = now() - t0, h = heap() - h0, s = V.state(); rows.push([+V.beat().toFixed(2), +t.toFixed(1), F.shapes, F.pictures, F.programs, F.targets, F.dropped, F.first, F.d3d, F.calls, h, F.names, F.asks, F.sub || 0]); going = V.beat() < to && ['play', 'starting'].includes(s); } return { rows, going, state: V.state(), beat: V.beat() }; };
};

(async () => {
  const f = flags(process.argv.slice(2), { on: 'pc,phone', fps: '60', top: '12' }); if (!f.url) { console.error('usage: node hitch.cjs --url URL [--on pc,phone] [--beats 0-200]'); process.exit(2); }
  const { chromium } = require('playwright'), out = {}, mid = (L, q = 0.5) => L.slice().sort((a, b) => a - b)[Math.floor(L.length * q)] || 0;
  await Promise.all(f.on.split(',').map(async (on) => {
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] }), plain = browser.newPage.bind(browser); browser.newPage = async (o) => { const p = await plain(o); await p.addInitScript(watch); return p; };
    const tall = on === 'phone', [a, z] = f.beats ? f.beats.match(/^(-?[\d.]+)-(-?[\d.]+)$/).slice(1).map(Number) : [null, 1e9], { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, fixed: true, rehearse: f.plain ? undefined : true, from: a === null ? undefined : Math.max(1, Math.floor(a / 4) + 1) }, { viewport: tall ? { width: 412, height: 915 } : { width: 1280, height: 720 }, touch: tall, clock: true, timeout: 240000 });
    await page.waitForFunction(() => window.__review.ready(), null, { timeout: 240000, polling: 100 }); const built = await page.evaluate(() => window.__h.seen.size + '/' + window.__h.seenD3D.size + ', programs ' + window.__review.renderer.info.programs.length + ', at once ' + (window.__review.stream().bytes / 1e6).toFixed(0) + ' MB' + (window.__review.stream().whole ? ' (all of it)' : '') + '; rehearsal ' + JSON.stringify(window.__review.rehearsal || 0) + '; ' + performance.getEntriesByType('mark').filter(m => m.name.startsWith('load ')).map((m, i, L) => m.name.slice(5) + ' ' + (L[i + 1] ? ((L[i + 1].startTime - m.startTime) / 1000).toFixed(1) : '')).join(' ')); await page.evaluate(inPage); await page.keyboard.press('f'); await page.waitForTimeout(400);
    let rows = []; for (;;) { const g = await page.evaluate(([to, ms]) => window.__run(to, ms), [z, 1000 / +f.fps]); rows.push(...g.rows); if (!g.going) { if (g.state !== 'end' && g.beat < z) console.log(`${on}: stopped at beat ${g.beat.toFixed(1)}, ${g.state}`); break; } }
    await browser.close(); out[on] = rows; const sum = (i) => rows.reduce((s, r) => s + r[i], 0), MB = (n) => (n / 1e6).toFixed(1) + ' MB', ms = rows.map(r => r[1]), secs = rows.length / +f.fps, gc = rows.filter(r => r[10] < -3e6), L = [];
    L.push(`\n${on}: ${rows.length} pictures (${secs.toFixed(0)} s), states drawn before the start ${built}${errors.length ? '; errors: ' + errors.slice(0, 3).join(' | ') : ''}`);
    L.push(`  script: middle ${mid(ms)} ms, 99 of 100 under ${mid(ms, 0.99)}, 999 of 1000 under ${mid(ms, 0.999)}, worst ${Math.max(...ms)}; over 12 ms ${ms.filter(x => x > 12).length}, over 25 ms ${ms.filter(x => x > 25).length}`);
    L.push(`  sent: shapes ${MB(sum(2))}, pictures ${MB(sum(3))}, in ${rows.filter(r => r[2] + r[3] > 2e5).length} pictures over 0.2 MB, ${rows.filter(r => r[2] + r[3] > 1.6e6).length} over 1.6; written anew as it goes ${MB(sum(13) / secs)} a second`);
    L.push(`  programs ${sum(4)}, first draws ${sum(7)} (d3d ${sum(8)}) in ${rows.filter(r => r[7]).length} pictures, targets ${sum(5)}, dropped ${sum(6)} in ${rows.filter(r => r[6]).length} pictures, questions to the card ${sum(12)}`);
    L.push(`  litter ${MB(rows.reduce((s, r) => s + Math.max(0, r[10]), 0) / secs)} a second, cleared ${gc.length} times`);
    const show = (t, k, min) => { const T = rows.map((r, i) => [k(r), r, i]).filter(e => e[0] >= min).sort((a, b) => b[0] - a[0]).slice(0, +f.top).sort((a, b) => a[2] - b[2]); if (T.length) { L.push(`  ${t}:`); for (const [v, r] of T) L.push(`    beat ${String(r[0]).padStart(6)}  ${typeof v === 'number' && v > 9999 ? MB(v) : v}  script ${r[1]} ms, sent ${MB(r[2])}+${MB(r[3])}, dropped ${r[6]}, first ${r[7]}/${r[8]}, heap ${(r[10] / 1e6).toFixed(1)}  ${[...new Set(r[11])].slice(0, 4).join('; ').slice(0, 220)}`); } };
    show('slowest', r => r[1], 12); show('most sent', r => r[2] + r[3], 1e6); show('first draws', r => r[7], 1); show('programs built', r => r[4], 1);
    console.log(L.join('\n'));
  }));
  if (f.out) fs.writeFileSync(f.out, JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
