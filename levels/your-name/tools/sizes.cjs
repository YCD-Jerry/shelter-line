// Is everybody as big as everybody else? Lists every figure of a chapter by place, how many times life size it stands in the
// world, and marks whoever is more than 15 percent off the measure (shared/places/size.js); a place built big as a whole says
// so in its figure's stand(..., { size }) or userData.big.
//   node tools/sizes.cjs http://localhost:8765/levels/your-name/ch1/ [...]
const c = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
(async () => {
  const br = await c.launch(); let bad = 0;
  for (const url of process.argv.slice(2)) {
    const { page } = await c.openGame(br, url, { mute: true, auto: true, fixed: true }, { viewport: { width: 480, height: 270 }, scale: 1, clock: true });
    const L = await page.evaluate(() => { const W = window.__review.world, out = [], names = W.places.map(q => q.id); W.scene.updateMatrixWorld(true);
      W.scene.traverse(o => { if (!/^(taki|mitsuha|person|people)$/.test(o.name) || (o.parent && /^(taki|mitsuha|person|people)$/.test(o.parent.name))) return; const e = o.matrixWorld.elements; let p = o, i; while (p) { if (p.userData.place !== undefined) { i = p.userData.place; break; } p = p.parent; }
        let k = Math.hypot(e[4], e[5], e[6]); const many = o.isInstancedMesh; if (many) { const a = o.instanceMatrix.array; let lo = 1e9, hi = 0; for (let j = 0; j < o.count; j++) { const h = Math.hypot(a[j * 16 + 4], a[j * 16 + 5], a[j * 16 + 6]); lo = Math.min(lo, h); hi = Math.max(hi, h); } if (!o.count) return; k = [lo, hi]; }
        out.push({ place: names[i] ?? '?', who: o.name, k, big: !!o.userData.big, st: o.userData.stands, n: many ? o.count : 1 }); }); return out; });
    const by = {}; for (const q of L) (by[q.place] ||= []).push(q);
    console.log(url.replace(/.*(ch\d).*/, '$1')); for (const [p, a] of Object.entries(by)) { const s = a.map(q => { const ks = [].concat(q.k), off = !q.big && ks.some(k => Math.abs(k / 1.8 - 1) > 0.15); if (off) bad++; return `${off ? '!' : ''}${q.who} ${ks.map(k => k.toFixed(2)).join('-')}${q.st ? ` @${q.st.b} x${q.st.x.toFixed(2)} ${q.st.head.toFixed(2)}-${q.st.foot}` : ''}`; }), n = {}; s.forEach(t => n[t] = (n[t] || 0) + 1); console.log(`  ${p}: ${Object.entries(n).map(([t, k]) => k > 1 ? `${t} (${k})` : t).join(', ')}`); }
    await page.close();
  }
  await br.close(); console.log(bad ? `${bad} not of the measure` : 'all of one measure'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(2); });
