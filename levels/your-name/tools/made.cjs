#!/usr/bin/env node
// Makes the files with which a chapter is played while it is being built (shared/two/shell.js):
//   chN/play.made.js       the whole game of chapter N as one file, for a helper beside the page (a helper knows no import map)
//   shared/common.made.js, chN/rest.made.json   the same game in two: what at least three of the chapters have, fetched once, and what else this one has (parted, below). Joined again, letter for letter, in
//                          shared/bring.js. Whoever chooses another song on the menu then has a third of it already
//   shared/shell.made.js   what stays in the page: screens, sound, the hand; the same for all chapters
// tools/files.cjs calls it every time, so they are never older than the scripts. They are not kept in git, but they belong to the page that is
// published. Without them, or if esbuild cannot be fetched (npm, into ~/.cache), nothing breaks: the chapter is then built whole before the start, as ever.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..'), shared = path.join(root, 'shared');
const VERSION = '0.25.0', UNTIL = require('./first.cjs'), PARTS = JSON.parse(fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/const PARTS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
function esbuild() {
  const at = path.join(os.homedir(), '.cache', 'your-name-made'), it = path.join(at, 'node_modules', 'esbuild'); if (!fs.existsSync(path.join(it, 'package.json')) || require(path.join(it, 'package.json')).version !== VERSION) { fs.mkdirSync(at, { recursive: true }); fs.writeFileSync(path.join(at, 'package.json'), '{"private":true}'); execFileSync('npm', ['i', '--silent', `esbuild@${VERSION}`], { cwd: at, stdio: ['ignore', 'ignore', 'inherit'] }); }
  return require(it);
}
const rel = (f) => path.relative(root, f).split(path.sep).join('/'), js = (contents) => ({ contents, loader: 'js', resolveDir: shared });
const names = (part) => ({ name: 'names', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(shared, 'vendor/three.module.min.js') })); b.onResolve({ filter: /^(?:models|engine|places)\// }, (a) => ({ path: path.join(shared, a.path) })); b.onResolve({ filter: /^node:/ }, (a) => ({ path: a.path, external: true }));
  b.onResolve({ filter: /^level\// }, (a) => part ? { path: path.join(root, part, a.path) } : a.path === 'level/level.js' ? { path: a.path, namespace: 'given' } : { path: a.path, external: true });
  b.onLoad({ filter: /.*/, namespace: 'given' }, () => js('export const LEVEL = self.__level;'));
  // in a helper: the page's own parts are left out, the screens and the sound are stand-ins, and `location` is the page's
  if (part) { b.onResolve({ filter: /^\.\/(?:page|engine\/(?:handed|check))\.js$/ }, (a) => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => js('')); b.onResolve({ filter: /^\.\/engine\/(?:ui|audio)\.js$/ }, (a) => ({ path: path.join(shared, 'two', path.basename(a.path)) })); }
  // (a script asks for what lies beside it: where that is, is said by the page, bring.js)
  b.onLoad({ filter: /\.js$/ }, (a) => { const t = fs.readFileSync(a.path, 'utf8'); return !t.includes('import.meta') ? undefined : { loader: 'js', contents: t.replace(/import\.meta\.resolve\('level\/chart\.json'\)/g, part ? `(self.__base + '${part}/level/chart.json')` : `import.meta.resolve('level/chart.json')`).replace(/import\.meta\.url/g, `(self.__base + ${JSON.stringify(rel(a.path))})`) }; });
} });
async function make() {
  // (names are not shortened: three.js tells one change of a material from another by the text of its function)
  const E = esbuild(), how = { bundle: true, format: 'esm', target: 'es2022', minifyWhitespace: true, legalComments: 'none', charset: 'utf8', logLevel: 'warning' }, out = {}, level = (p) => { const t = fs.readFileSync(path.join(root, p, 'level/level.js'), 'utf8'), id = t.match(/\bid: '([^']+)'/), title = t.match(/\btitle: (\{[^}]*\})/); return { id: id[1], title: Function(`return ${title[1]}`)() }; };
  await E.build({ ...how, entryPoints: [path.join(shared, 'two/shell.js')], outfile: path.join(shared, 'shell.made.js'), plugins: [names(null)] });
  for (const p of PARTS) { await E.build({ ...how, define: { location: '__here' }, entryPoints: [path.join(shared, 'two/play.js')], outfile: path.join(root, p, 'play.made.js'), plugins: [names(p)] }); out[p] = { play: `${p}/play.made.js`, shell: 'shared/shell.made.js', until: UNTIL[p] || 0, start: (UNTIL.start[p] || [0])[0], plan: UNTIL.start[p] ? [...new Set([...UNTIL.start[p], UNTIL[p], 0])] : null, level: level(p) }; }
  parted(out); return out;
}
// The texts are cut after every ; and }: what stands in three of them goes into the common one. rest: { c: [letters of its own, how far on from the last place in the common text, how many letters from there, ...], t: its own letters, n: how long the whole is }
function parted(out) {
  const P = PARTS.map(p => fs.readFileSync(path.join(root, p, 'play.made.js'), 'utf8').split(/(?<=[;}])/)), many = new Map(), at = new Map(); if (PARTS.length < 3) return; let C = ''; for (const L of P) for (const s of new Set(L)) many.set(s, (many.get(s) || 0) + 1);
  for (const L of P) for (const s of L) if (many.get(s) > 2 && s.length > 12 && !at.has(s)) { at.set(s, C.length); C += s; }
  fs.writeFileSync(path.join(shared, 'common.made.js'), C); P.forEach((L, i) => {
    const c = []; let t = '', own = 0, end = 0, from = -1; for (const s of L) { const a = at.get(s); if (a === undefined) { t += s; own += s.length; from = -1; } else if (from === a) { c[c.length - 1] += s.length; end = from = a + s.length; } else { c.push(own, a - end, s.length); own = 0; end = from = a + s.length; } }
    const n = L.reduce((q, s) => q + s.length, 0), R = { c, t, n }; if (join(C, R) !== L.join('')) throw new Error(`${PARTS[i]}: the two do not make the whole`); fs.writeFileSync(path.join(root, PARTS[i], 'rest.made.json'), JSON.stringify(R)); Object.assign(out[PARTS[i]], { common: 'shared/common.made.js', rest: `${PARTS[i]}/rest.made.json` }); });
}
// (the same lines in shared/bring.js)
const join = (C, { c, t }) => { const L = []; let own = 0, at = 0; for (let i = 0; i < c.length; i += 3) { L.push(t.slice(own, own += c[i])); at += c[i + 1]; L.push(C.slice(at, at += c[i + 2])); } L.push(t.slice(own)); return L.join(''); };
make().then((o) => process.stdout.write(JSON.stringify(o)), (e) => { console.error('no files for playing while building:', e.message); for (const f of ['shared/shell.made.js', 'shared/common.made.js', ...PARTS.flatMap(p => [`${p}/play.made.js`, `${p}/rest.made.json`])]) fs.rmSync(path.join(root, f), { force: true }); process.stdout.write('{}'); });
