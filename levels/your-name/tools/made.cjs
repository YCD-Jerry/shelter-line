#!/usr/bin/env node
// Makes the files with which a chapter is played while it is being built (shared/two/shell.js):
//   chN/play.made.js       the whole game of chapter N as one file, for a helper beside the page (a helper knows no import map)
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
  return out;
}
make().then((o) => process.stdout.write(JSON.stringify(o)), (e) => { console.error('no files for playing while building:', e.message); for (const f of ['shared/shell.made.js', ...PARTS.map(p => `${p}/play.made.js`)]) fs.rmSync(path.join(root, f), { force: true }); process.stdout.write('{}'); });
