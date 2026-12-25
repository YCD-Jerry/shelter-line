#!/usr/bin/env node
// Two things about a road that can be measured. Does everybody drive on the left, as one does in Japan: is whoever comes toward a car on that car's right? (Shinjuku and Shibuya had it the wrong way round for a
// day, cars, painted arrows and stop lines, and nobody saw it.) And does every percent sign lie beside the way, with a third of a metre of air, not under the line?
//   node tools/road.cjs --ch ch2 [--only 91,103] [--url http://localhost:8765/levels/your-name/]
// A car is found by its name: car, taxi, van, lorry, bus, coach, or an instanced mesh 'cars ...'. In a car park, or round an island with a bus on either side, oncoming on the left is right: look before you change it.
// The arrows on the road are paint and can't be asked: for whoever looks along the street, the left half's arrows point away and the right half's arrows point at him.
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const f = C.flags(process.argv.slice(2), { url: 'http://localhost:8765/levels/your-name/', ch: 'ch1' }), b = await C.launch(), { page, errors } = await C.openGame(b, `${f.url}${f.ch}/${f.only ? `?only=${f.only}&x=` : ''}`, { mute: true, auto: true, fixed: true }, { viewport: { width: 480, height: 270 }, scale: 1, clock: true });
  const R = await page.evaluate(async () => {
    const { THREE, world: W } = window.__review, { distToPath, LINE_W } = await import('engine/path.js'), v = new THREE.Vector3(), q = new THREE.Vector3(), m = new THREE.Matrix4(), cars = [], signs = [], names = W.places.map((p) => p.id), placeOf = (o) => { for (; o; o = o.parent) if (o.userData.place !== undefined) return o.userData.place; };
    W.root.updateMatrixWorld(true); W.root.traverse((o) => {
      if (o.name === 'sign') { const p = o.geometry.attributes.position; let d = 1e9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); d = Math.min(d, distToPath(v.x, v.z)); } signs.push(d - LINE_W / 2); return; }
      if (!/^(car|taxi|van|lorry|bus|coach)$|^cars /.test(o.name)) return;
      const one = (M) => { v.setFromMatrixPosition(M); q.set(0, 0, 1).transformDirection(M); cars.push({ name: o.name, x: v.x, y: v.y, z: v.z, fx: q.x, fz: q.z, place: placeOf(o) }); }; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); one(m.premultiply(o.matrixWorld)); } else one(o.matrixWorld);
    });
    // (same road: no more than 24 m to the side and 45 m along, the same height)
    const wrong = {}; let met = 0; for (const a of cars) { let left = 0, right = 0; for (const c of cars) { if (a === c || a.place !== c.place || Math.abs(a.y - c.y) > 3 || a.fx * c.fx + a.fz * c.fz > -0.985) continue; const x = c.x - a.x, z = c.z - a.z, along = Math.abs(x * a.fx + z * a.fz), side = z * a.fx - x * a.fz; if (along > 45 || Math.abs(side) < 1.5 || Math.abs(side) > 24) continue; if (side > 0) right++; else left++; } if (left + right) met++; if (left) (wrong[names[a.place]] ||= []).push(`${a.name} at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`); }
    return { cars: cars.length, met, wrong, signs };
  });
  let bad = 0; console.log(`${f.ch}: ${R.cars} cars, ${R.met} of them meet somebody`); for (const [p, L] of Object.entries(R.wrong)) { bad += L.length; console.log(`! ${p}: ${L.length} with oncoming cars on the left: ${L.slice(0, 4).join('; ')}${L.length > 4 ? ' ...' : ''}`); }
  const P = require(path.join(__dirname, '..', f.ch, 'level/chart.json')).signs || []; R.signs.forEach((d, i) => { if (d >= 0.35) return; bad++; console.log(`! ${P[i].percent}%: ${d < 0 ? 'under the way' : `${d.toFixed(2)} m from the way`} (at ${P[i].at}, forward ${P[i].forward}, right ${P[i].right})`); });
  for (const e of errors) console.log('error', String(e).slice(0, 200)); console.log(bad ? `${bad} to look at` : 'all of it is right'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
