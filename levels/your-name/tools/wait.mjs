// The wait's comet (shared/wait/comet.js) without a browser: does it say what it is told, never go back, never show nonsense, and get out of the picture? A second.
//   node levels/your-name/tools/wait.mjs      exit 1: something is wrong
globalThis.document = {}; const { Comet } = await import('../shared/wait/comet.js'); let T = 0; const words = [];
const g = new Proxy({}, { get: (o, k) => k === 'fillText' ? (s) => words.push(s) : k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => (o[k] = v, true) });
function run(name, k, secs, total) {
  T = 0; let met = 0, prev = 0, bad = 0; const C = new Comet({ getContext: () => g, width: 0, height: 0 }, (m) => { if (m.met) met = T; }), out = []; C.now = () => T; C.say({ size: [1280, 720, 1], words: { left: '{n}s', x: 1, y: 1, size: 17, font: 'a' }, begin: true, show: true });
  for (let i = 0; T < total + 6 && !met; i++, T += 1 / 60) {
    if (T < total) { if (i % 6 === 0) C.say({ k: k(T / total), secs: secs(T) }); } else if (!C.done) C.say({ k: 1, secs: 0, done: true }); words.length = 0; C.frame();
    const said = parseInt(words[0]), told = Math.floor((T < total ? k(Math.floor(i / 6) * 6 / 60 / total) : 1) * 100 + 1e-6); if (!Number.isFinite(C.x) || C.x < prev - 1e-9 || said !== told) bad++; prev = C.x; if (i % Math.round(total * 6) === 0) out.push(words[0]);
  }
  if (bad || !met || out.some(w => /NaN|undefined|Infinity/.test(w))) process.exitCode = 1; console.log(name, '| wrong', bad, 'out after', (met - total).toFixed(1), '\n  ', out.join('  '));
}
run('as last time', t => t, t => 20 - t, 20); run('nothing known', t => t, () => -1, 20); run('busy for ten seconds', t => t < 0.3 ? t : t < 0.8 ? 0.3 : t, t => 20 - t, 20); run('nonsense for seconds', t => t, () => NaN, 20);
