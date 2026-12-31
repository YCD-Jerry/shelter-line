#!/usr/bin/env node
// Writes files.json: which files each part of the film needs, and how large they are. While one part plays, the film page
// (index.html) fetches those of the next. Run it after every change, before the page is updated: a second, no browser.
//   node files.cjs            writes ../files.json
//   node files.cjs --check    only says whether it is still right (exit 1 if not)
// Scripts are followed from the part's page through its imports. A picture counts if a script that builds a picture's
// address (new URL(`./tex/${name}.webp`, import.meta.url)) is among them and its name stands in quotes there, or in a script that takes the loader from there.
// marks: eight letters for what is in each file: a picture laid by on a player's device is taken only as long as its mark is the same
// (shared/bring.js). A file missing here is fetched when its part is built, as before; one too many costs its bytes. The songs are not in it:
// the page reads their names in the parts' charts.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), rel = (f) => path.relative(root, f).split(path.sep).join('/');
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), PARTS = JSON.parse(page.match(/const PARTS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const texts = new Map(), text = (f) => { if (!texts.has(f)) texts.set(f, fs.readFileSync(f, 'utf8')); return texts.get(f); }, is = (f) => fs.existsSync(f) && fs.statSync(f).isFile();

function part(p) {
  const dir = path.join(root, p), html = path.join(dir, 'index.html'), own = text(html), map = JSON.parse(own.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports, all = new Set([html]);
  const find = (name, from) => { if (/^\.{0,2}\//.test(name)) return path.join(path.dirname(from), name); for (const k of Object.keys(map).sort((a, b) => b.length - a.length)) if (name === k || k.endsWith('/') && name.startsWith(k)) return path.join(dir, map[k] + name.slice(k.length)); return null; };
  const add = (f) => { if (f && !all.has(f) && is(f)) { all.add(f); return true; } return false; }, code = [];
  const walk = (f) => { if (!add(f)) return; const s = text(f); if (!/vendor\//.test(rel(f))) code.push([f, s]); for (const m of s.matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[\w*{][^'"`;()]*?\s*from\s*)?['"]([^'"\n]+)['"]/g)) walk(find(m[1], f)); if (f.endsWith('boot.js')) walk(find('./main.js', f)); };
  for (const m of own.matchAll(/<script(?: type="module")? src="([^"]+)"/g)) walk(path.join(dir, m[1]));
  for (const m of own.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) { const css = path.join(dir, m[1]); add(css); for (const u of text(css).matchAll(/url\(([^)]+)\)/g)) add(path.join(path.dirname(css), u[1].replace(/['"]/g, ''))); }
  add(find('level/chart.json', html)); add(path.join(dir, 'programs.json'));
  for (const [f, s] of [...code]) for (const m of s.matchAll(/new Worker\(new URL\('([^']+)'/g)) walk(path.join(path.dirname(f), m[1]));
  // the pictures
  const PIC = /new URL\(\s*(['"`])([^'"`]+\.(?:webp|jpe?g|png))\1\s*,\s*import\.meta\.url\)/g, words = (L) => new Set(L.flatMap(s => [...s.matchAll(/(['"`])([\w-]{2,40})\1/g)].map(m => m[2])));
  // which scripts say the names of the pictures that f brings: f, and whoever imports a function of f that builds the address (or calls one that does)
  const said = (f, s) => {
    const F = new Set(), L = s.split('\n').filter(l => !/^\s*\/\//.test(l)); for (let n = -1; n < F.size;) { n = F.size; for (const l of L) if (l.match(PIC) || [...F].some(k => new RegExp(`\\b${k}\\b`).test(l))) for (const m of l.matchAll(/(?:function (\w+)\(|(\w+) = (?:async )?(?:\([^()]*\)|\w+) =>)/g)) F.add(m[1] || m[2]); }
    return words([s, ...code.filter(([g, t]) => g !== f && [...t.matchAll(/(?:^|[;\s}])import\s*\{([^}]*)\}\s*from\s*['"]([^'"\n]+)['"]/g)].some(m => m[1].split(',').some(n => F.has(n.trim().split(/\s+as\s+/)[0])) && path.normalize(find(m[2], g) || '') === path.normalize(f))).map(q => q[1])]);
  };
  for (const [f, s] of code) { let has = null; for (const m of s.matchAll(PIC)) {
    const t = m[2], k = t.indexOf('${'); if (k < 0) { add(path.join(path.dirname(f), t)); continue; } if (!has) has = said(f, s);
    const at = path.join(path.dirname(f), t.slice(0, k) + 'x'), folder = path.dirname(at), head = path.basename(at).slice(0, -1), tail = t.slice(t.lastIndexOf('}') + 1); if (!fs.existsSync(folder)) continue;
    for (const n of fs.readdirSync(folder)) { if (!n.startsWith(head) || !n.endsWith(tail)) continue; const w = n.slice(head.length, n.length - tail.length); if (has.has(w) || has.has(w.replace(/_n$/, ''))) add(path.join(folder, n)); }
  } }
  return [...all].map(rel);
}
// how long each part lasts, in seconds (a jump to so much of the whole film: index.html)
const secs = {}; for (const p of PARTS) { const C = JSON.parse(text(path.join(root, p, 'level/chart.json'))), M = C.audio.map, at = (b) => { if (!M) return b * 60 / C.audio.bpm; let i = 0; while (i < M.length - 2 && b > M[i + 1][0]) i++; const [a, z] = [M[i], M[i + 1]]; return a[1] + (b - a[0]) * (z[1] - a[1]) / (z[0] - a[0]); }; secs[p] = Math.round(at(C.end_beat) - at(C.start_beat - (C.lead_beats || 0))); }
const files = [], sizes = [], marks = [], no = new Map(), parts = {}, mark = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
for (const p of PARTS) parts[p] = part(p).map(f => { if (!no.has(f)) { no.set(f, files.length); files.push(f); sizes.push(fs.statSync(path.join(root, f)).size); marks.push(mark(path.join(root, f))); } return no.get(f); });
// early: so many of a part's pictures are waited for before anything at all is built (a script that says `await` as it is read: cherry.js, railcar.js, ...). They stand first in its list,
// and are fetched before the others, the song and a take of film (shared/bring.js)
const early = {}; for (const p of PARTS) {
  const S = new Set(); for (const i of parts[p]) if (files[i].endsWith('.js') && !/vendor\//.test(files[i])) for (const l of text(path.join(root, files[i])).split('\n')) if (/^(?:export )?(?:const|let) .*\bawait\b|^await /.test(l)) { for (const m of l.matchAll(/['"`\/]([\w-]{2,40})(?:['"`]|\.(?:webp|jpg|png))/g)) S.add(m[1]); const f = /^await (\w+)\(/.exec(l); if (f) S.add(f[1]); }
  const is1 = (i) => /\.(?:webp|jpe?g|png)$/.test(files[i]) && S.has(path.basename(files[i]).replace(/\.\w+$/, '')); early[p] = parts[p].filter(is1).length; parts[p] = [...parts[p].filter(i => !/\.(?:webp|jpe?g|png)$/.test(files[i])), ...parts[p].filter(is1), ...parts[p].filter(i => /\.(?:webp|jpe?g|png)$/.test(files[i]) && !is1(i))]; }
// code: ten letters for all that a part's scenes are made of: what was written down about them (programs.json) holds as long as they are the same. The screens over the picture and the sound have no say in it
const APART = /\/programs\.json$|\.(?:css|html|woff2)$|\/(?:boot|bring|page|handed|ui|i18n|audio|ambient|progress|usual|check)\.js$/, code = {}; for (const p of PARTS) code[p] = crypto.createHash('sha1').update(parts[p].filter(i => !APART.test(files[i])).map(i => files[i] + ' ' + marks[i]).sort().join('\n')).digest('hex').slice(0, 10);
if (require.main !== module) { module.exports = { code }; return; }
// made: the files with which a chapter is played while it is being built (tools/made.cjs), instead of all its scripts; they are made anew each time
const made = JSON.parse(require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'made.cjs')], { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1e8 }));
// spare: the pictures among the early ones that the very beginning can do without, as written down with the list of programs, if that is of these scripts (places/pictures.js)
for (const p in made) { try { const D = JSON.parse(fs.readFileSync(path.join(root, p, 'programs.json'), 'utf8')); if (D.spare && D.code === code[p]) made[p].spare = D.spare; } catch { /* no list yet: it waits for all of them */ } }
// tiny: the pictures of the beginning in one small file, for a slow line (tools/tiny.py)
for (const p in made) if (is(path.join(root, p, 'tiny.bin'))) made[p].tiny = `${p}/tiny.bin`;
for (const p in made) for (const f of [made[p].play, made[p].shell, made[p].tiny, made[p].common, made[p].rest].filter(Boolean)) { if (!no.has(f)) { no.set(f, files.length); files.push(f); sizes.push(fs.statSync(path.join(root, f)).size); marks.push(mark(path.join(root, f))); } }
// small: the pictures a telephone fetches instead, half as wide and half as high (places/tex/half, made by tex/src/half.py): number of the large one -> [bytes, mark]. They bear the large one's name everywhere else
const HALF = 'shared/places/tex/half/', small = {}; files.forEach((f, i) => { const h = HALF + path.basename(f), at = path.join(root, h); if (path.dirname(f) === 'shared/places/tex' && is(at)) small[i] = [fs.statSync(at).size, mark(at)]; });
const out = JSON.stringify({ note: 'made by tools/files.cjs; do not edit', secs, code, early, made, parts, sizes, marks, small, files }).replace('"parts":{', '"parts":{\n').replace(/\],"/g, '],\n"').replace(/("files":\[)/, '$1\n').replace(/","/g, '",\n"').replace(/\]\}$/, '\n]}\n'), to = path.join(root, 'files.json');
JSON.parse(out); if (process.argv.includes('--check')) { const same = is(to) && fs.readFileSync(to, 'utf8') === out; console.log(same ? 'files.json is right' : 'files.json is out of date: node tools/files.cjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(to, out); for (const p of PARTS) console.log(p.padEnd(6), String(parts[p].length).padStart(4), 'files', (parts[p].reduce((a, i) => a + sizes[i], 0) / 1e6).toFixed(1), 'MB, on a phone', (parts[p].reduce((a, i) => a + (small[i] ? small[i][0] : sizes[i]), 0) / 1e6).toFixed(1), 'MB');
