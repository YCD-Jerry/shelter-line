#!/usr/bin/env node
// Writes chN/programs.json: the texts of all programs (shaders) a chapter asks the graphics card for, so that the card can
// translate them while the level is still being built (shared/engine/early.js). Run it before a page goes out, if anything about materials or shaders has changed;
// a text that is out of date does no harm, it is only waited for as before. And news: which strides of the rehearsal (rehearse.js) bring something
// the card has not drawn yet: the others are passed over. As long as nothing at all in the chapter has been changed since (code: files.cjs), these alone are
// looked at; otherwise one at every whole beat besides, which takes about twice as long. So: run it last, then files.cjs, then publish.
//   python3 -m http.server 8765                                       in the repository's root, first
//   node levels/your-name/tools/programs.cjs [--ch 1,2,3,4] [--url http://localhost:8765/levels/your-name/] [--check]
// (first: the programs of a chapter's first stretch, start: those of its very beginning, where these are built by themselves: first.cjs)
// Each chapter is opened three times (and as often again for each of these two), since three kinds of device ask for different texts: cut (a phone whose card can cut
// triangles: look.js), dots (another phone), pc. Two at once, two to four minutes a chapter. --check writes nothing and says how many are missing (ends with 1 if more than one in ten).
const fs = require('fs'), path = require('path'), { launch, flags } = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const o = flags(process.argv.slice(2), { ch: '1,2,3,4', url: 'http://localhost:8765/levels/your-name/' }), KINDS = { cut: [true, '&rehearse'], dots: [true, '&dots'], pc: [false, '&rehearse'] }, { code } = require('./files.cjs'), FIRST = require('./first.cjs');
(async () => {
  const b = await launch(), texts = {}, news = {}, spare = {}, jobs = [];
  // (where the first stretch is the very beginning itself, it is recorded once)
  const alike = (c) => FIRST['ch' + c] === FIRST.start['ch' + c][0];
  // --start: only the very beginning is recorded, after another number in first.cjs; the rest is taken from the file as it is (so only where no scene has changed)
  function kept(c, k) { const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ch' + c, 'programs.json'), 'utf8')), X = D.texts.map(R => { const L = []; let at = 0; for (let i = 0; i < R.length; i += 2) { at += R[i]; for (let j = 0; j < R[i + 1]; j++) L.push(D.lines[at++]); } return L.join('\n'); }), say = (S) => S.map(i => { const [v, f, a] = D.programs[i]; return [X[v], X[f], ...a ? [a] : []]; });
    texts[c + k] = say(D.sets[k]); texts[c + k + '1'] = say(D.first[k]); news[c + k] = k === 'pc' ? D.news.pc : D.news.phone; }
  for (const c of String(o.ch).split(',')) for (const k in KINDS) { if (o.start) { kept(c, k); jobs.push([c, k, '2']); continue; } jobs.push([c, k, '']); if (FIRST['ch' + c]) { if (!alike(c)) jobs.push([c, k, '1']); jobs.push([c, k, '2']); } } let bad = 0;
  const one = async ([c, k, first]) => {
    const [phone, more] = KINDS[k], ctx = await b.newContext(phone ? { viewport: { width: 412, height: 732 }, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 540 } }), page = await ctx.newPage(); await page.goto(`${o.url}ch${c}/?mute&fixed&record${more}${first && `&until=${first === '1' ? FIRST['ch' + c] : FIRST.start['ch' + c][0]}`}`);
    // (from the moment the scene stands nothing need be painted: it is the texts we want. Before that the page paints a little to find out what the card can do: look.js)
    await page.waitForFunction(() => performance.getEntriesByName('load pack').length, null, { timeout: 900000, polling: 100 }); await page.evaluate(() => { const P = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) P[k] = () => {}; });
    await page.waitForFunction(() => window.__review && ['title', 'play'].includes(window.__review.state()), null, { timeout: 900000, polling: 200 }); await page.waitForTimeout(1500);
    // (in the order they are needed: those of the shadows, which the first picture has already, then beat by beat: main.js, needed)
    await page.evaluate(() => { const first = (t) => /DEPTH_PACKING/.test(t[1]) ? -1e3 : t.rank ?? 1e9; window.sorted = () => window.__early.texts.map(t => [first(t), t]).sort((a, b) => a[0] - b[0]).map(e => e[1]); });
    [texts[c + k + first], news[c + k + first], spare[c + k + first]] = await page.evaluate(() => [sorted(), window.__early.news, [...window.__spare || []]]); if (first === '2' && alike(c)) texts[c + k + '1'] = texts[c + k + '2']; await ctx.close(); if (Object.keys(KINDS).every(k => texts[c + k] && (texts[c + k + '1'] && texts[c + k + '2'] || !FIRST['ch' + c]))) write(c);
  };
  const write = (c) => {
    const lines = [], where = new Map(), T = new Map(), runs = [], programs = new Map(), sets = {}, file = path.join(__dirname, '..', 'ch' + c, 'programs.json');
    // a text is a list of stretches of the lines already there, the longest that fit; what is nowhere yet (or only in crumbs) goes to the end of the lines
    const text = (t) => { if (T.has(t)) return T.get(t); const R = [], L = t.split('\n'); let at = 0; const take = (a, n) => { if (n && a === at) R[R.length - 1] += n; else R.push(a - at, n); at = a + n; };
      R.push(0, 0); for (let i = 0; i < L.length;) { let best = 0, from = 0; for (const a of where.get(L[i]) || []) { let n = 1; while (i + n < L.length && a + n < lines.length && lines[a + n] === L[i + n]) n++; if (n > best) { best = n; from = a; } }
        if (best > 3 || best === L.length - i && best) { take(from, best); i += best; } else { if (!where.has(L[i])) where.set(L[i], []); const W = where.get(L[i]); if (W.length < 200) W.push(lines.length); lines.push(L[i]); take(lines.length - 1, 1); i++; } }
      T.set(t, runs.push(R) - 1); return runs.length - 1; };
    const all = (L) => [...new Set(L.map(([v, f, a]) => { const q = JSON.stringify([text(v), text(f), ...(a ? [a] : [])]); if (!programs.has(q)) programs.set(q, programs.size); return programs.get(q); }))], first = {}, start = {}; for (const k in KINDS) { sets[k] = all(texts[c + k]); if (FIRST['ch' + c]) { first[k] = all(texts[c + k + '1']); start[k] = all(texts[c + k + '2']); } }
    const out = JSON.stringify({ note: 'made by tools/programs.cjs; do not edit', code: code['ch' + c], news: { phone: news[c + 'cut'], pc: news[c + 'pc'] }, spare: FIRST['ch' + c] ? spare[c + 'cut2'].filter(n => spare[c + 'dots2'].includes(n) && spare[c + 'pc2'].includes(n)).sort() : undefined, sets, first, start, programs: [...programs.keys()].map(q => JSON.parse(q)), texts: runs, lines }), say = `strides with a new kind ${news[c + 'cut'].kinds.length}, another shape ${news[c + 'cut'].shapes.length}; ` + Object.entries(sets).map(([k, S]) => `${k} ${S.length}`).join(', ') + (FIRST['ch' + c] ? `; the first stretch: ${Object.values(first).map(S => S.length).join(', ')}; the beginning: ${Object.values(start).map(S => S.length).join(', ')}` : '');
    if (o.check) { const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null, full = (D) => { const X = D.texts.map(R => { const L = []; let at = 0; for (let k = 0; k < R.length; k += 2) { at += R[k]; for (let j = 0; j < R[k + 1]; j++) L.push(D.lines[at++]); } return L.join('\n'); }); return (k) => D.sets[k].map(i => { const [v, f, a] = D.programs[i]; return X[v] + '\0' + X[f] + '\0' + (a || ''); }); };
      const now = full(JSON.parse(out)), was = old && full(old); for (const k in KINDS) { const W = new Set(was ? was(k) : []), N = now(k), miss = N.filter(t => !W.has(t)).length; console.log(`ch${c} ${k}: ${miss} of ${N.length} not in the file`); if (miss > N.length / 10) bad = 1; } return; }
    fs.writeFileSync(file, out); console.log(`ch${c}: ${say}; ${lines.length} lines, ${(out.length / 1000).toFixed(0)} KB, ${(require('zlib').gzipSync(out).length / 1000).toFixed(0)} packed`);
  };
  const run = async () => { while (jobs.length) await one(jobs.shift()); }; await Promise.all([run(), run()]); await b.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
