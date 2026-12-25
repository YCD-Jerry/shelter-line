#!/usr/bin/env node
// The passers-by (shared/places/folk*.js): to look at them from every side, to measure whether their clothes keep closed while they move,
// and to find out who comes nearest to the camera in a chapter. Needs a server for the repository:  python3 -m http.server 8765
//
//   node people.cjs look out.jpg 'coatM carry brief' 'yukataF yukata flower@205,38' ... [--cols 7] [--cell 270x440] [--at 0.2] [--lod 0..2] [--a 3a4152] [--b 6b5a4a]
//        each: who, way of moving (joined with _ where it has several words), what he carries; behind the @ from where: azimuth (0 his front, 90 his left), height in degrees,
//        distance, height he is looked at. umbrella=navy,A,2 is one with its colour, the way it is held and how much snow lies on it (0..3); walk_hand_L_1.16 a way of going with somebody.
//        --wind 1,180,0 how strong, where to (degrees from his front: 180 into his face), at which second; --strip 0.2: each cell shows him 0.2 s later than the one before.
//        'all' instead of a list: every outfit with the things it can carry. The game's camera looks down at about 38 degrees: look from there, and from behind.
//   node people.cjs seen out.json [--who coatM,officeM] [--moves walk,carry] [--lods 0,1,2] [--times 4] [--than before.json]
//        how many cm2 of what lies well under his clothes at rest show while he moves (eight sides, the largest of them). All outfits and all ways of moving take about 3 minutes.
//        bare: skin that a simpler shape (--lods 1,2) shows in the middle of cloth where the finest shows none: a leg through a skirt, an arm through its sleeve
//        (All: those that are always there. With an umbrella or with somebody they are asked for by name: --moves walk_under_A,talk_under_B,walk_share_L_1.16)
//        --wind 1.6,0,90,180,270: in a gust of that strength, toward these sides (degrees from his front), one at each of the --times. 1.6 is the most there is
//        --than: what has got worse or better since an earlier run. A few cm2 are a dot in the game; from 20 on look at it
//   node people.cjs near 'http://localhost:8765/levels/your-name/ch4/?only=130,148' out.jpg [--from 130] [--to 148] [--top 14] [--portrait]
//        plays the chapter without drawing and cuts out those who are drawn largest, each at his best moment, at double size (without a graphics card 10 seconds for each
//        moment; ?only= builds only the places between two beats, which saves a minute)
const path = require('path'), fs = require('fs'), { flags, launch, openGame, advance, fromBar } = require(path.join(__dirname, '../../../../skills/dancing-line-fan-level/scripts/common.cjs'));
const f = flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', cols: '7' }), [job, ...rest] = f._, save = (file, url) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };

async function open(b) {
  const p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); await p.goto(new URL('tools/people/', f.url).href); await p.waitForFunction(() => window.READY, null, { timeout: 60000 });
  const r = await p.evaluate(() => window.READY); if (r !== 1) throw new Error(r); return [p, await p.evaluate(() => window.LISTS)];
}
// what each can carry, for a look at all of them
const LOADS = { officeM: ['carry brief', 'walk shoulder'], officeF: ['walk tote', 'walk shoulder'], shirtM: ['walk shoulder'], blouseF: ['walk tote'], summerF: ['walk shoulder'], summerM: ['walk pack'], casualF: ['walk scarf'], casualM: ['walk shoulder cap'], coatF: ['walk scarf', 'walk tote'], coatM: ['carry brief'], schoolF: ['walk shoulder'], schoolM: ['walk shoulder'], summerSchoolF: ['walk pack'], summerSchoolM: ['walk pack'], yukataF: ['yukata flower'], yukataM: ['yukataM'], kidYukata: ['yukata flower'], kidF: ['walk pack'], kidM: ['walk pack cap'], oldF: ['old shoulder'], oldM: ['old cap'], waiterM: ['tray tray'], waiterF: ['tray tray'] };
const CLOTHES = [['#33384a', '#8a3b3b'], ['#6b7280', '#2d4a72'], ['#d8c3c9', '#4b4f63'], ['#9fb7c9', '#55627a'], ['#c46e5c', '#44506a'], ['#c9b79c', '#3a3a46'], ['#5f8a6a', '#4a443e'], ['#8a7f9b', '#5a4f56']];

async function look([out, ...L]) {
  const b = await launch(), [p, has] = await open(b); if (L[0] === 'all') L = has.who.flatMap(w => (LOADS[w] || ['walk']).map(l => w + ' ' + l + (f.from ? '@' + f.from : '')));
  const list = L.map((s, n) => { const i = f.strip ? +(f.cut || 0) : n, [what, from = ''] = s.split('@'), [who, move = 'stand', ...kits] = what.trim().split(/\s+/), [az, el, dist, y] = from.split(',').map(v => v === '' || v === undefined ? undefined : +v), [a, c] = CLOTHES[i % CLOTHES.length]; for (const k of kits) if (!has.kits.includes(k.split('=')[0])) throw new Error(`nobody carries ${k}. There are: ${has.kits.join(' ')}`); if (!has.who.includes(who)) throw new Error(`no ${who}. There are: ${has.who.join(' ')}`);
    return { who, move: move.replace(/_/g, ' '), kits, az, el, dist, y, lod: +(f.lod || 0), at: f.at ? +f.at : (i * 0.37) % 1, later: f.strip ? n * f.strip : undefined, wind: f.wind ? String(f.wind).split(',').map(Number) : null, a: f.a ? '#' + f.a : a, b: f.b ? '#' + f.b : c, cut: i % 3, face: i % 8 }; });
  const [w, h] = (f.cell || '270x440').split('x').map(Number), r = await p.evaluate(([l, o]) => window.look(l, o), [list, { cols: +f.cols, w, h }]); save(out, r.url); if (r.errors.length) console.error(r.errors[0]); await b.close();
}

async function seen([out]) {
  const b = await launch(), [p0, has] = await open(b), t0 = Date.now(), W = f.who ? f.who.split(',') : has.who, M = f.moves ? f.moves.split(',').map(m => m.replace(/_/g, ' ')) : has.moves, D = String(f.lods || '0,1,2').split(',').map(Number), R = [], jobs = [...W]; await p0.close();
  await Promise.all([0, 1, 2].slice(0, W.length).map(async () => { const c = await b.newContext(), [p] = await open(c); for (let w; (w = jobs.shift());) for (const l of D) for (let i = 0; i < M.length; i += 8) R.push(...await p.evaluate(([w, M, l, n, air]) => M.map(m => { try { return { who: w, move: m, lod: l, list: [...window.seen(w, m, l, n, air), ...(l && !air ? window.bare(w, m, l, n) : [])] }; } catch (e) { return { who: w, move: m, lod: l, error: e.message, list: [] }; } }), [w, M.slice(i, i + 8), l, +(f.times || 4), f.wind ? String(f.wind).split(',').map(Number) : null])); }));
  R.sort((a, b) => W.indexOf(a.who) - W.indexOf(b.who) || a.lod - b.lod || M.indexOf(a.move) - M.indexOf(b.move)); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R)); await b.close();
  const sum = (L) => L.reduce((s, r) => s + r.list.reduce((s, q) => s + q.cm2, 0), 0), flat = (L) => new Map(L.flatMap(r => r.list.map(q => [`${r.who} lod ${r.lod} ${r.move}: ${q.piece}`, q]))); for (const r of R) if (r.error) console.log(r.who, r.move, r.error); console.log(`${R.length} looked at in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${sum(R).toFixed(0)} cm2 in all`);
  if (!f.than) { for (const [k, q] of [...flat(R)].sort((a, b) => b[1].cm2 - a[1].cm2).slice(0, 25)) console.log(String(q.cm2).padStart(7), k, `at height ${q.y} from ${q.side} degrees, row ${q.row}`); return; }
  const old = JSON.parse(fs.readFileSync(f.than)), key = (r) => r.who + r.lod + r.move, both = new Set(old.map(key)), A = old.filter(r => R.some(q => key(q) === key(r))), a = flat(A), n = flat(R.filter(r => both.has(key(r)))), D2 = [...new Set([...a.keys(), ...n.keys()])].map(k => [k, a.get(k)?.cm2 || 0, n.get(k)?.cm2 || 0]).sort((x, y) => (y[2] - y[1]) - (x[2] - x[1])); console.log(`what both have: ${sum(A).toFixed(0)} -> ${sum(R.filter(r => both.has(key(r)))).toFixed(0)} cm2`);
  for (const [t, L] of [['worse', D2.filter(q => q[2] - q[1] > 3).slice(0, 15)], ['better', D2.filter(q => q[1] - q[2] > 3).slice(-15).reverse()]]) { console.log(t + ':'); for (const [k, x, y] of L) console.log(`  ${x} -> ${y}  ${k}`); }
}

// in the game's page: how high everybody is drawn at this beat, if his head is in the picture; the best moment of each is kept
const watch = async () => {
  const at = performance.getEntriesByType('resource').map(e => e.name).find(n => /places\/folk\.js/.test(n)); if (!at) return false; const { STAGES } = await import(at), { where } = await import(at.replace('folk.js', 'folklanes.js')), { NOW } = await import(at.replace('folk.js', 'folkpaint.js')), { Vector3 } = window.__review.THREE, v = new Vector3(), u = new Vector3(), best = new Map(); let S; window.__review.scene.traverse(o => { S ||= STAGES.get(o); }); if (!S) return false; window.__best = best;
  window.__look = (beat) => { const cam = window.__review.camera; let id = 0; cam.updateMatrixWorld();
    for (const C of S.crowds) { let on = true; for (let q = C.all[0]; q; q = q.parent) on &&= q.visible; const o = C.all[0].position, front = C.all[0].material.clippingPlanes || [];            // (a place that is still coming in, or already gone, is cut off at its front)
      for (const p of C.P) { id++; if (p.gone || p.away || !on) continue; const at = { x: p.x, y: 0, z: p.z }; if (p.go) where(p, NOW.value, at); const x = at.x + o.x, y = p.y + at.y + o.y, z = at.z + o.z; if (front.some(q => q.distanceToPoint(v.set(x, y + 1, z)) < 0)) continue; v.set(x, y + 1.6 * p.s, z).project(cam); u.set(x, y, z).project(cam); if (v.z > 1 || u.z > 1 || Math.abs(v.x) > 0.97 || v.y > 0.99 || v.y < -0.8) continue;
        const px = (v.y - u.y) / 2 * innerHeight; if (px > (best.get(id)?.px || 0)) best.set(id, { px, beat, who: p.who, move: p.move, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }); } } }; return true;
};
async function near([url, out]) {
  const b = await launch(), size = f.portrait ? { width: 390, height: 844 } : { width: 1280, height: 720 }, go = async (from, scale) => { const g = await openGame(b, url, { mute: true, auto: true, debug: true, fixed: true, from: from === undefined ? 1 : fromBar(from, 4) }, { viewport: size, scale, clock: true }); await g.page.waitForFunction(() => window.__review.ready(), null, { timeout: 240000, polling: 100 }); await g.page.keyboard.press('f'); return g; };
  const { page } = await go(f.from && +f.from, 1), [a, z] = await page.evaluate(() => [window.__review.start, window.__review.end]); if (!await page.evaluate(watch)) { console.log('no passers-by there'); await b.close(); return; }
  for (let t = Math.ceil(f.from ? +f.from : a); t <= (f.to ? +f.to : z); t++) { const g = await advance(page, t); await page.evaluate(t => window.__look(t), t); if (g.state !== 'play') break; }
  const L = await page.evaluate(n => [...window.__best.values()].sort((a, b) => b.px - a.px).slice(0, n), +(f.top || 14)); await page.context().close(); if (!L.length) { console.log('nobody comes near'); await b.close(); return; }
  L.sort((a, b) => a.beat - b.beat); const { page: q } = await go(Math.max(a, L[0].beat - 4), 2), cuts = []; let drawn = null; for (const p of L) { if (p.beat !== drawn) await advance(q, p.beat); cuts.push(await q.evaluate(([p, again]) => { if (!again) { window.__clock.free = false; window.__clock.step(0.01, true); const g = [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0], s = window.__shot = document.createElement('canvas'); s.width = g.width; s.height = g.height; s.getContext('2d').drawImage(g, 0, 0); } const c = window.__shot, k = c.width / innerWidth, h = p.px * k * 1.3, w = h * 9 / 14, o = document.createElement('canvas'); o.width = 360; o.height = 560; const g = o.getContext('2d'); g.drawImage(c, p.x * k - w / 2, p.y * k - p.px * k * 0.12, w, h, 0, 0, 360, 560); g.fillStyle = '#ff00ff'; g.font = '16px sans-serif'; g.fillText(`${p.beat}  ${p.who} ${p.move}  ${p.px.toFixed(0)}`, 6, 18); return o.toDataURL('image/jpeg', 0.92); }, [p, p.beat === drawn])); drawn = p.beat; console.log(`beat ${p.beat}: ${p.who} ${p.move}, ${p.px.toFixed(0)} dots high`); }
  save(out, await q.evaluate(async ([L, n]) => { const I = await Promise.all(L.map(s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = s; }))), o = document.createElement('canvas'); o.width = 360 * Math.min(n, I.length); o.height = 560 * Math.ceil(I.length / n); const g = o.getContext('2d'); I.forEach((i, k) => g.drawImage(i, k % n * 360, Math.floor(k / n) * 560)); return o.toDataURL('image/jpeg', 0.92); }, [cuts, +f.cols])); await b.close();
}

const DO = { look, seen, near }; if (!DO[job] || !rest.length) { const L = fs.readFileSync(__filename, 'utf8').split('\n').slice(1); console.error(L.slice(0, L.findIndex(l => !l.startsWith('//'))).join('\n')); process.exit(2); } DO[job](rest).catch(e => { console.error(String(e.message).slice(0, 900)); process.exit(1); });
