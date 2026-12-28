#!/usr/bin/env node
// What ought to be in the picture and is not drawn. Before each picture engine/cull.js leaves out whatever has its ball outside the picture. The ball of a thing that is put somewhere else inside a
// group is looked at again only in turn, about once a second, and until then the thing may be gone from the middle of the picture (found this way: a big figure, each time he changes his clothes).
//   python3 -m http.server 8765                                in the repository's root, first
//   node tools/missing.cjs --ch ch1 [--from 100 --to 140] [--tall] [--fps 60] [--url http://localhost:8765/levels/your-name/]
// The whole chapter is loaded (with only a stretch of it every ball has its turn many times a second, and nothing is found), and it plays by itself without being drawn. In every picture each thing that
// was left out, and in which something was moved or shown during the last two seconds, is measured anew: a part of it that lies in the picture (it may stand behind something: that is not asked) and is
// not cut off by the front of a change of place is missing. Told: which thing, from which beat, for how many pictures. Several minutes a chapter, two pages at once at most.
const path = require('path'), C = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
(async () => {
  const argv = process.argv.slice(2), tall = argv.includes('--tall'), f = C.flags(argv.filter(a => a !== '--tall'), { ch: 'ch1', url: 'http://localhost:8765/levels/your-name/', fps: '60' }), chart = require(path.join(__dirname, '..', f.ch, 'level/chart.json'));
  const from = f.from !== undefined ? +f.from : chart.start_beat ?? 0, to = f.to !== undefined ? +f.to : chart.end_beat, b = await C.launch();
  const { page } = await C.openGame(b, `${f.url}${f.ch}/`, { mute: true, auto: true, fixed: true, at: from }, { viewport: C.size(tall ? '390x844' : '1280x720'), touch: tall, clock: true, timeout: 280000 });
  await C.advance(page, from); await page.evaluate(() => window.__review.hold(null));
  const out = await page.evaluate(async ({ to, ms }) => {
    const V = window.__review, T = V.THREE, K = V.culler(), root = V.world.root, cam = V.camera, S = new T.Sphere(), F = new T.Frustum(), M = new T.Matrix4(), known = new WeakMap(), found = new Map(); let n = 0, asked = 0;
    // has anything in it been moved, turned, shown or written anew since the last picture?
    const sum = (q) => { let s = 0, i = 1; for (const o of q.all) { i += 1.37; const p = o.position, r = o.rotation, k = o.scale, e = o.matrixAutoUpdate ? null : o.matrix.elements; s += ((o.visible ? 7.31 : 0) + p.x + 1.7 * p.y + 2.3 * p.z + 3.1 * r.x + 4.3 * r.y + 5.9 * r.z + 6.7 * k.x + (e ? e[12] + 1.3 * e[13] + 1.9 * e[14] : 0) + (o.isInstancedMesh ? 11.3 * o.instanceMatrix.version + 0.71 * o.count : 0)) * i; } return s; };
    while (V.beat() < to && n < 60000) {
      window.__clock.step(ms, false); n++; const all = root.children.slice(); cam.updateMatrixWorld(); K.shadowNow = true; K.begin(cam); const kept = new Set(root.children); K.end(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const fog = K.scene.fog ? K.scene.fog.far : 1e9, eye = cam.matrixWorld.elements;
      for (const top of all) {
        let q = known.get(top); if (!q) { q = { all: [], parts: [], s: null, since: 1e9 }; top.traverse(o => { q.all.push(o); if (o.isMesh || o.isSprite) q.parts.push(o); }); known.set(top, q); }
        const s = sum(q); if (q.s !== null && s !== q.s) q.since = 0; else q.since++; q.s = s; if (!top.visible || kept.has(top) || q.since * ms > 2000) continue;
        const rec = K.rec.get(top); if (!rec || rec.strips || rec.clip && rec.clip.some(p => p.constant < -1e7)) continue; asked++; top.updateMatrixWorld();
        for (const o of q.parts) {
          let shown = true; for (let p = o; p && p !== root; p = p.parent) if (!p.visible) { shown = false; break; } if (!shown || o.isInstancedMesh && !o.count) continue;
          if (o.isSprite) { S.center.setFromMatrixPosition(o.matrixWorld); S.radius = 0.5 * o.matrixWorld.getMaxScaleOnAxis(); }
          else { const g = o.geometry; if (o.isInstancedMesh) { const was = o.boundingSphere; o.boundingSphere = null; o.computeBoundingSphere(); S.copy(o.boundingSphere); o.boundingSphere = was; } else { if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere); } if (!(S.radius > 0)) continue; S.applyMatrix4(o.matrixWorld); }
          const d = Math.hypot(S.center.x - eye[12], S.center.y - eye[13], S.center.z - eye[14]); S.radius *= 0.6;      // (a ball is wider than what is in it: only what lies well within the picture counts)
          if (!F.intersectsSphere(S) || rec.foggy && d > fog || d > rec.reach || rec.clip && rec.clip.some(p => p.distanceToPoint(S.center) < 0) || S.radius / d < 0.004) continue;
          const name = (top.name || top.type) + (o !== top && o.name && o.name !== top.name ? ' / ' + o.name : ''), w = found.get(top.id), at = V.beat(); if (!w) found.set(top.id, { name, first: at, last: at, n: 1, place: top.userData.place }); else { w.n++; w.last = at; } break;
        }
      }
      if (n % 60 === 0) { if (n % 1200 === 0) console.log('at beat ' + V.beat().toFixed(1)); await new Promise(r => setTimeout(r, 0)); }
    }
    return { n, asked, tops: root.children.length, list: [...found.values()] };
  }, { to, ms: 1000 / +f.fps });
  for (const q of out.list) console.log(`${f.ch}${tall ? ' upright' : ''}: "${q.name}" (place ${q.place}) is not drawn at ${q.first.toFixed(2)}${q.last - q.first > 0.01 ? '-' + q.last.toFixed(2) : ''}: ${q.n} pictures`);
  console.log(`${f.ch}${tall ? ' upright' : ''} ${from} to ${to}: ${out.list.length || 'nothing'} missing (${out.n} pictures, ${out.tops} things, ${out.asked} questions)`); await b.close(); process.exit(0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
