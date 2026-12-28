// Runs needles.html and keeps what it paints: ../needles.webp (tone, sky, thinness, cover) and ../needles_n.webp (which way it faces)
//   python3 -m http.server 8765 (in the repository's root), then   node needles.cjs [out folder] [only these cells: 0,1,...]
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), C = require('../../../../../../skills/dancing-line-fan-level/scripts/common.cjs');
const out = path.resolve(process.argv[2] || path.join(__dirname, '..')), only = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
(async () => { const b = await C.launch(), p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text())); await p.goto('http://localhost:8765/levels/your-name/shared/places/tex/src/needles.html'); await p.waitForFunction(() => window.ready);
  const r = await p.evaluate(o => window.paint(o), only); await b.close(); console.log(r.say);
  for (const [k, n] of [['c', 'needles'], ['n', 'needles_n']]) { const f = `/tmp/${n}.raw`; fs.writeFileSync(f, Buffer.from(r[k], 'base64')); execFileSync('python3', ['-c', `from PIL import Image; import sys; im = Image.frombytes('RGBA', (${r.W}, ${r.H}), open('${f}', 'rb').read()); im = im if '${k}' == 'c' else im.convert('RGB'); im.save('${out}/${n}.webp', quality=88, method=6, exact=True, alpha_quality=95)`]); console.log(n, fs.statSync(`${out}/${n}.webp`).size); }
})().catch(e => { console.error(e); process.exit(1); });
