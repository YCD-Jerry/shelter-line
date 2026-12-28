// Runs stands.html and keeps what it paints: ../maples.webp (hue, sky, thinness, cover) and ../maples_n.webp (which way it faces); for the broad-leaved trees ../broads*.webp, for the cherries ../cherrys*.webp
//   python3 -m http.server 8765 (in the repository's root), then   node stands.cjs maple|broad|cherry [out folder]
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), C = require('../../../../../../skills/dancing-line-fan-level/scripts/common.cjs');
const of = process.argv[2] || 'maple', out = path.resolve(process.argv[3] || path.join(__dirname, '..'));
(async () => { const b = await C.launch(), p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text())); await p.goto('http://localhost:8765/levels/your-name/shared/places/tex/src/stands.html?of=' + of); await p.waitForFunction(() => window.ready);
  const r = await p.evaluate(() => window.paint()); await b.close(); console.log(r.say);
  for (const [k, n] of [['c', of + 's'], ['n', of + 's_n']]) { const f = `/tmp/${n}.raw`; fs.writeFileSync(f, Buffer.from(r[k], 'base64')); execFileSync('python3', ['-c', `from PIL import Image; im = Image.frombytes('RGBA', (${r.W}, ${r.H}), open('${f}', 'rb').read()); im = im if '${k}' == 'c' else im.convert('RGB'); im.save('${out}/${n}.webp', quality=88, method=6, exact=True, alpha_quality=95)`]); console.log(n, fs.statSync(`${out}/${n}.webp`).size); }
})().catch(e => { console.error(e); process.exit(1); });
