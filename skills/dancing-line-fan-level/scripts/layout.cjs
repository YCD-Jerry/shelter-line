#!/usr/bin/env node
// Where everything stands, as a file; and what moved between two such files. A random run that is asked for one number
// more shifts everything placed after it: compare before and after any change to a place.
//   node layout.cjs --url URL --out now.json [--with before.json] [--by 0.05 (metres)]
const fs = require('fs'); const { flags, launch, openGame } = require('./common.cjs');
(async () => {
  const f = flags(process.argv.slice(2), { by: '0.05' }); if (!f.url || !f.out) { console.error('usage: node layout.cjs --url URL --out now.json [--with before.json]'); process.exit(2); }
  const browser = await launch(), { page } = await openGame(browser, f.url, { mute: true, fixed: true }, { viewport: { width: 320, height: 180 }, adapter: f.adapter, clock: true });
  const now = await page.evaluate(() => { const V = window.__review, r = (x) => Math.round(x * 100) / 100, root = V.world ? V.world.root : V.scene; return { blocked: V.world && V.world.blocked ? V.world.blocked() : [], things: root.children.filter(o => !o.isLight).map(o => { let id = o.name || (o.userData && o.userData.id) || (o.children[0] && (o.children[0].name || o.children[0].userData.id)) || o.type; const p = o.position; return [id, r(p.x), r(p.y), r(p.z), r(o.rotation.y), r(o.scale.x)]; }) }; });
  await browser.close(); fs.writeFileSync(f.out, JSON.stringify(now)); console.log(`${now.things.length} things; standing in the way: ${now.blocked.length ? JSON.stringify(now.blocked.slice(0, 12)) : 'none'}`);
  if (f.with) { const old = JSON.parse(fs.readFileSync(f.with, 'utf8')).things, by = {}; for (const t of old) (by[t[0]] || (by[t[0]] = [])).push(t); let moved = 0, fresh = 0;
    for (const t of now.things) { const L = by[t[0]] || []; let bi = -1, bd = 1e9; L.forEach((o, i) => { const d = Math.hypot(o[1] - t[1], o[2] - t[2], o[3] - t[3]); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) { fresh++; console.log('new  ', ...t); continue; } L.splice(bi, 1); if (bd > +f.by) { moved++; console.log('moved', bd.toFixed(2), ...t); } }
    const gone = Object.values(by).flat(); gone.forEach(t => console.log('gone ', ...t)); console.log(`${moved} moved, ${fresh} new, ${gone.length} gone`); }
})().catch(e => { console.error(e); process.exit(1); });
