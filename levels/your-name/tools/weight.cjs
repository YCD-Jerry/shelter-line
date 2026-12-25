#!/usr/bin/env node
// What each picture of a chapter costs, on a computer and on a phone held upright. The chapter plays by itself; at every
// beat one frame is worked out as in play, but instead of drawing, what would be drawn is counted. So it is quick, and the
// counts are exact; how long a real card takes for them it cannot say.
//   node weight.cjs --url http://localhost:8765/levels/your-name/ch1/ [--on pc,phone] [--beats 0-200] [--step 1] [--top 8] [--out ch1_weight.json]
//   triangles, calls   of the whole picture; in brackets the part that only the shadows cost
//   kinds              how few calls it could be, if all things of one shape and one material were drawn by one
//   script             ms this machine needs for the frame before anything is drawn (a phone needs about three times as long)
//   held               MB of shapes and of pictures on the card at that moment
//   late               shapes and pictures that were only sent when they were needed: each may be felt as a hitch
// A phone's measure (Snapdragon 8 of 2024, 60 a second): 500 000 triangles, better not over 1 000 000; 400 calls; 250 MB held.
const fs = require('fs'), { flags, launch, openGame, advance } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');

// what the card holds: every buffer and picture is written down as it is made and struck off as it goes
const ledger = () => {
  const P = WebGL2RenderingContext.prototype, A = window.__card = { shapes: 0, pictures: 0, targets: 0, made: 0 }, bufs = new Map(), texs = new Map(), at = {}; let tex = null;
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { const r = o.apply(this, a); f(a, r); return r; }; };
  const B = { [0x8058]: 4, [0x8c43]: 4, [0x8229]: 1, [0x822b]: 2, [0x881a]: 8, [0x8814]: 16, [0x822d]: 2, [0x822f]: 4, [0x81a6]: 4, [0x88f0]: 4, [0x8cac]: 4 };
  wrap('bindBuffer', ([t, b]) => { at[t] = b; }); wrap('bindVertexArray', () => { at[0x8893] = null; });
  wrap('bufferData', ([t, d]) => { const b = at[t]; if (!b) return; const n = typeof d === 'number' ? d : d.byteLength; A.shapes += n - (bufs.get(b) || 0); bufs.set(b, n); A.made += n; });
  wrap('deleteBuffer', ([b]) => { A.shapes -= bufs.get(b) || 0; bufs.delete(b); });
  wrap('bindTexture', ([, t]) => { tex = t; }); wrap('deleteTexture', ([t]) => { A.pictures -= texs.get(t) || 0; texs.delete(t); });
  const note = (n) => { if (!tex) return; A.pictures += n - (texs.get(tex) || 0); texs.set(tex, n); };
  wrap('texStorage2D', ([, l, f, w, h]) => note(w * h * (B[f] || 4) * (l > 1 ? 4 / 3 : 1)));
  wrap('texImage2D', (a) => { if (a.length >= 9 && a[1] === 0) note(a[3] * a[4] * (B[a[2]] || 4)); });
};

const inPage = () => {
  const V = window.__review, r = V.renderer, W = V.world, now = (() => { const d = Object.getPrototypeOf(performance).now; return () => d.call(performance); })(), info = r.info, prop = r.properties;
  info.autoReset = false; let shade = false, S = { late: [], tris: 0, calls: 0, shTris: 0, shCalls: 0 }, names = new Map(), kinds = new Set(); const inShadow = r.shadowMap.render.bind(r.shadowMap); r.shadowMap.render = (...a) => { shade = true; try { inShadow(...a); } finally { shade = false; } };
  const nameOf = (o) => { let n = ''; for (let q = o; q && q !== W.root && !n; q = q.parent) n = q.name; return n || o.type; };
  const late = (m) => { for (const U of [m, prop.has(m) ? prop.get(m).uniforms : null, m.uniforms]) if (U) for (const k in U) { const t = U[k] && (U[k].isTexture ? U[k] : U[k].value); if (t && t.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.version > 0 && t.image && t.image.width && (!prop.get(t).__webglTexture || prop.get(t).__version === -1)) { S.late.push(`${t.name || m.name || 'picture'} ${t.image.width}x${t.image.height}${prop.get(t).__webglTexture ? ' (half over)' : ''}`); r.initTexture(t); } } };
  r.renderBufferDirect = (cam, scene, g, m, o, group) => {
    const all = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0, a = Math.max(g.drawRange.start, group ? group.start : 0), z = Math.min(all, g.drawRange.start + g.drawRange.count, group ? group.start + group.count : Infinity), n = Math.max(0, z - a) / 3 * (o.isMesh ? 1 : 0) * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? (g.instanceCount === Infinity ? g._maxInstanceCount || 1 : g.instanceCount) : 1);
    if (!shade && !m.isShaderMaterial) late(m); S.tris += n; S.calls++; if (shade) { S.shTris += n; S.shCalls++; } const k = nameOf(o) + (shade ? ' (shadow)' : ''), e = names.get(k) || [0, 0]; e[0] += n; e[1]++; names.set(k, e); kinds.add(`${shade}|${g.id}|${m.id}`);
  };
  const draws = r.__own || r.render.bind(r); if (r.__own) r.render = (...a) => { if (window.__clock.draw) draws(...a); };
  window.__weigh = (b, top) => {
    S = { b, tris: 0, calls: 0, shTris: 0, shCalls: 0, late: [], ms: 0 }; names = new Map(); kinds = new Set(); const g0 = info.memory.geometries, t0 = now(); window.__clock.step(1000 / 60, true); S.ms = now() - t0;
    const C0 = window.__card; S.shapesMB = Math.round(C0.shapes / 1048576); S.picturesMB = Math.round(C0.pictures / 1048576); S.kinds = kinds.size; S.newShapes = info.memory.geometries - g0;
    const L = [...names].sort((x, y) => y[1][0] - x[1][0]).slice(0, top).map(([k, v]) => [k, Math.round(v[0]), v[1]]), C = [...names].sort((x, y) => y[1][1] - x[1][1]).slice(0, top).map(([k, v]) => [k, Math.round(v[0]), v[1]]);
    return { ...S, tris: Math.round(S.tris), shTris: Math.round(S.shTris), L, C };
  };
};

(async () => {
  const f = flags(process.argv.slice(2), { on: 'pc,phone', step: '1', top: '8' }); if (!f.url) { console.error('usage: node weight.cjs --url URL [--on pc,phone] [--beats 0-200]'); process.exit(2); }
  const out = {};
  for (const on of f.on.split(',')) {
    const browser = await launch(), plain = browser.newPage.bind(browser); browser.newPage = async (o) => { const p = await plain(o); await p.addInitScript(ledger); return p; }; const tall = on === 'phone', { page, errors } = await openGame(browser, f.url, { mute: true, auto: true, fixed: true, ...(f.beats && +f.beats.match(/^-?[\d.]+/)[0] < 4 ? {} : { from: f.beats ? Math.floor(+f.beats.match(/^-?[\d.]+/)[0] / 4) + 1 : 1 }) }, { viewport: tall ? { width: 412, height: 915 } : { width: 1280, height: 720 }, touch: tall, clock: true, timeout: 240000 }), rows = [];
    const [a, z] = await page.evaluate(() => [window.__review.start, window.__review.end]), [from, to] = f.beats ? f.beats.match(/^(-?[\d.]+)-(-?[\d.]+)$/).slice(1).map(Number) : [a, z];
    await page.waitForFunction(() => window.__review.ready(), null, { timeout: 240000, polling: 100 }); await page.evaluate(inPage); await page.keyboard.press('f');
    for (let b = Math.ceil(Math.max(a, from)); b <= to; b += +f.step) { const g = await advance(page, b); rows.push(await page.evaluate(([b, n]) => window.__weigh(b, n), [b, +f.top])); if (g.state !== 'play') { if (b < to - 2) console.log(`${on}: stopped at beat ${g.beat}, ${g.state}`); break; } }
    await browser.close(); out[on] = rows; const k = (n) => (n / 1000).toFixed(0).padStart(5) + 'k', mid = (key) => { const L = rows.map(r => r[key]).sort((x, y) => x - y); return L[L.length >> 1]; };
    console.log(`\n${on}: ${rows.length} beats. In the middle ${k(mid('tris'))} triangles, ${mid('calls')} calls, script ${mid('ms').toFixed(1)} ms; held at most ${Math.max(...rows.map(r => r.shapesMB))} MB of shapes, ${Math.max(...rows.map(r => r.picturesMB))} MB of pictures${errors.length ? '; errors: ' + errors.slice(0, 3).join(' | ') : ''}`);
    const by = {}; for (const r of rows) { const q = Math.floor(r.b / 8) * 8; const e = by[q] || (by[q] = r); if (r.tris > e.tris) by[q] = r; }
    for (const q of Object.keys(by).map(Number).sort((x, y) => x - y)) { const r = by[q]; console.log(`${String(r.b).padStart(5)} ${k(r.tris)} (${k(r.shTris)}) ${String(r.calls).padStart(5)} (${String(r.shCalls).padStart(4)}) calls, ${String(r.kinds).padStart(3)} kinds ${r.ms.toFixed(1).padStart(5)} ms  ${String(r.shapesMB).padStart(4)}+${String(r.picturesMB).padEnd(4)}MB  ${r.L.slice(0, 3).map(([n, t, c]) => `${n} ${Math.round(t / 1000)}k`).join(', ')}`); }
  }
  for (const on in out) { const L = out[on].flatMap(r => r.late.map(t => `${r.b}: ${t}`)); if (L.length) console.log(`\n${on}, sent late (${L.length}): ${L.slice(0, 12).join('; ')}`); }
  if (f.out) fs.writeFileSync(f.out, JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
