// Can the way be read in time? Two questions about every tap, answered from a run on its own (no sound):
//   python3 -m http.server 8765                                    in the repository's root, first
//   node levels/your-name/tools/ahead.cjs --ch ch3 [--from 0] [--to 80] [--tall] [--colour 4] [--least 1]
// 1. How many seconds before its tap does a corner come into the picture and stay there? Named: every tap with less than
//    --least seconds. (What stands in front of the corner is not looked at: look at the picture for that.)
// 2. --colour N: every N beats a picture is taken, and the strip of the way is held against the ground 1.6 m beside it, for
//    the next half to three beats. The number is the distance of the two colours (CIE Lab): 5 can hardly be told apart, 20 is
//    clear, the streets of Tokyo have 50 to 80. Named: every beat under 20.
// With --from and --to only the places of that stretch are built, so it is quick.
// tools/head.cjs asks where in the picture the head of the line is; this one asks what lies before it.
const c = require('../../../skills/dancing-line-fan-level/scripts/common.cjs');
const argv = process.argv.slice(2), tall = argv.includes('--tall'), o = c.flags(argv.filter(a => a !== '--tall'), { ch: 'ch1', from: '', to: '', least: '1', colour: '0', url: 'http://localhost:8765/levels/your-name/' });

// one second of the run in the page: for every tap within eight beats, whether its corner is in the picture
const look = ({ to }) => {
  const R = window.__review, C = window.__clock, cam = R.camera, V = new R.THREE.Vector3(), T = R.taps.map(t => typeof t === 'number' ? t : t.b ?? t.beat ?? t[0]);
  const S = window.__ahead = window.__ahead || T.map(() => ({ from: null, last: null }));
  C.free = false;
  for (let n = 0; n < 30 && R.beat() < to - 0.01; n++) {
    C.step(1000 / 30); cam.updateMatrixWorld(); const b = R.beat();
    T.forEach((t, i) => {
      if (t < b || t > b + 8) return;
      const p = R.pathAt(t); V.set(p.x, p.y, p.z).project(cam);
      if (Math.abs(V.x) < 1 && Math.abs(V.y) < 1 && V.z < 1) { if (S[i].from === null) S[i].from = b; } else if (S[i].from !== null) { S[i].last = S[i].from; S[i].from = null; }
    });
  }
  return { beat: R.beat(), bpm: R.bpm, taps: T.map((t, i) => [t, S[i].from ?? S[i].last]) };
};

// the way against the ground beside it, in the picture that has just been drawn
const colour = () => {
  const R = window.__review, cam = R.camera, V = new R.THREE.Vector3(), k = document.querySelector('canvas');
  window.__clock.step(0.01, true);
  const t = document.createElement('canvas'), g = t.getContext('2d'); t.width = k.width; t.height = k.height; g.drawImage(k, 0, 0);
  const I = g.getImageData(0, 0, t.width, t.height).data, lin = v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const lab = (x, y, z) => {
    V.set(x, y, z).project(cam); if (Math.abs(V.x) > 0.98 || Math.abs(V.y) > 0.98 || V.z > 1) return null;
    const i = (Math.round((1 - V.y) / 2 * t.height) * t.width + Math.round((V.x + 1) / 2 * t.width)) * 4, r = lin(I[i]), gr = lin(I[i + 1]), b = lin(I[i + 2]);
    const X = f((0.4124 * r + 0.3576 * gr + 0.1805 * b) / 0.95047), Y = f(0.2126 * r + 0.7152 * gr + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * gr + 0.9505 * b) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  };
  const b0 = R.beat(), out = [];
  for (let d = 0.5; d <= 3; d += 0.05) {
    const p = R.pathAt(b0 + d), q = R.pathAt(b0 + d + 0.02), n = Math.hypot(q.x - p.x, q.z - p.z); if (n < 1e-4) continue;
    const a = lab(p.x, p.y, p.z); if (!a) continue;
    for (const s of [1.6, -1.6]) { const e = lab(p.x - (q.z - p.z) / n * s, p.y, p.z + (q.x - p.x) / n * s); if (e) out.push(Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2])); }
  }
  out.sort((x, y) => x - y); return out.length ? out[out.length >> 1] : null;
};

(async () => {
  const chart = require(`../${o.ch}/level/chart.json`), first = Math.min(...chart.taps.map(t => typeof t === 'number' ? t : t.b ?? t.beat ?? t[0]));
  const from = o.from === '' ? Math.min(0, first - 1) : +o.from, to = o.to === '' ? chart.end_beat : +o.to, every = +o.colour;
  const br = await c.launch(), { page } = await c.openGame(br, `${o.url}${o.ch}/`, { mute: true, auto: true, at: from, fixed: true, ...(o.from !== '' && o.to !== '' ? { only: `${from - 2},${to + 6}` } : {}) }, { viewport: tall ? { width: 360, height: 720 } : { width: 960, height: 540 }, clock: true });
  let r, faint = [];
  if (every) for (let b = from; b <= to; b += every) {
    await page.evaluate(b => window.__review.hold(b), b); await c.advance(page, b); await c.wait(page, 100);
    const d = await page.evaluate(colour); if (d !== null && d < 20) faint.push(`${b} (${d.toFixed(0)})`);
  } else {
    await page.evaluate(b => window.__review.hold(b), to); let was = -1e9;
    do { if (r) was = r.beat; r = await page.evaluate(look, { to }); } while (r.beat < to - 0.02 && r.beat > was);
  }
  await br.close();
  if (every) return console.log(`${o.ch} ${tall ? 'upright' : 'wide'}: the way is hard to tell from the ground at ${faint.length ? faint.join(', ') : 'no beat'}`);
  // the first beats after the start are left out: there was no time to see them
  const T = r.taps.filter(([t]) => t > from + 3 && t <= to), late = T.map(([t, s]) => [t, s === null ? 0 : (t - s) * 60 / r.bpm]).filter(([, s]) => s < +o.least);
  console.log(`${o.ch} ${tall ? 'upright' : 'wide'}, ${T.length} taps: in the picture for less than ${o.least} s: ${late.length ? late.map(([t, s]) => `${+t.toFixed(1)} (${s.toFixed(2)} s)`).join(', ') : 'none'}`);
})().catch(e => { console.error(e.message.slice(0, 400)); process.exit(1); });
