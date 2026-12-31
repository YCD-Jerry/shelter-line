#!/usr/bin/env node
// One song by itself, as a folder that can be put on any web host: the page (index.html with one part in PARTS), the
// files that song needs (as files.cjs finds them) and the song. Nothing of the other songs goes with it.
//   node levels/your-name/tools/single.cjs --part ch2 --song /path/ch2.mp3 --out /path/zenzenzense [--extra folder: icons, cover.jpg, laid beside index.html]
// Several songs that follow one another: --part ch1,ch2,ch3,ch4 --song a.mp3,b.mp3,c.mp3,d.mp3 --title "你的名字" --name "Your Name". --films folder: takes of film (shared/reel.js),
// with films.json = { "ch1": the "film" entry of that song's chart.json, its file one of that folder }; like the songs they are never in the repository.
// The leaderboard of all four in one go: --board /api/your-name/board --server folder (functions/… for Cloudflare is written there, server/README.md). Without --board it stays on each player's own device.
// The folder is emptied first. Run it on a clean commit: version.json says which one it is.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..');
const o = { part: 'ch2' }; process.argv.slice(2).forEach((a, i, L) => { if (a.startsWith('--')) o[a.slice(2)] = L[i + 1]; });
if (!o.song || !o.out) { console.error('--song and --out are needed'); process.exit(2); }
const out = path.resolve(o.out), PARTS = o.part.split(','), SONGS = o.song.split(','), git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
if (root.startsWith(out)) { console.error('not into the level itself'); process.exit(2); }
execFileSync(process.execPath, [path.join(__dirname, 'files.cjs'), '--check'], { stdio: 'inherit' });
fs.rmSync(out, { recursive: true, force: true });
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), s); }, copy = (f) => write(f, fs.readFileSync(path.join(root, f)));
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('not once in the page: ' + a); return s.replace(a, () => b); };

if (SONGS.length !== PARTS.length) { console.error('one song for every part'); process.exit(2); }

// the files of these songs, each of them once
const list = JSON.parse(read('files.json')), made = Object.fromEntries(PARTS.filter(p => (list.made || {})[p]).map(p => [p, list.made[p]])), only = (o) => Object.fromEntries(PARTS.map(p => [p, o[p]]));
const keep = [...new Set([...PARTS.flatMap(p => list.parts[p]), ...Object.values(made).flatMap(m => [m.play, m.shell, ...[m.tiny, m.common, m.rest].filter(Boolean)]).map(f => list.files.indexOf(f))])], own = {}; keep.forEach((k, i) => own[k] = i); keep.forEach(k => copy(list.files[k]));
const small = {}; for (const k of keep) if ((list.small || {})[k]) { small[own[k]] = list.small[k]; copy(list.files[k].replace('/tex/', '/tex/half/')); }      // (a telephone's pictures)
// what the page itself brings, and what is asked for only when it is needed (the tune instead of the song, if that cannot be fetched; the room behind the first card, if another song follows)
for (const f of ['shared/wait/wait.js', 'shared/wait/comet.js', 'shared/fest.js', ...(PARTS.length > 1 ? ['shared/board.js'] : []), ...PARTS.map(p => `${p}/level/music.js`)]) copy(f);
if (PARTS.length > 1 && PARTS.includes('ch1')) for (const f of ['shared/rest.js', ...fs.readdirSync(path.join(root, 'shared/rest')).filter(f => f.endsWith('.webp')).map(f => 'shared/rest/' + f)]) copy(f);
write('files.json', JSON.stringify({ secs: only(list.secs), early: only(list.early), ...(Object.keys(made).length ? { made } : {}), parts: Object.fromEntries(PARTS.map(p => [p, list.parts[p].map(k => own[k])])), sizes: keep.map(k => list.sizes[k]), marks: keep.map(k => list.marks[k]), small, files: keep.map(k => list.files[k]), code: only(list.code) }));

// the songs, the takes of film, and the notes to ourselves out of the charts
const films = o.films ? JSON.parse(fs.readFileSync(path.join(o.films, 'films.json'), 'utf8')) : {};
PARTS.forEach((p, i) => { const chart = JSON.parse(read(`${p}/level/chart.json`)); chart.audio.file = 'song.mp3'; delete chart.note; delete chart.draft; for (const t of chart.taps) delete t.why;
  if (films[p]) { chart.film = films[p]; write(`${p}/${films[p].file}`, fs.readFileSync(path.join(o.films, films[p].file))); }
  write(`${p}/level/chart.json`, JSON.stringify(chart)); write(`${p}/song.mp3`, fs.readFileSync(SONGS[i])); });

if (o.server) { const rules = read('shared/board.js').split('// ---- the rules for a name\n')[1].split('// ---- where they are kept')[0].replace(/^export /gm, ''), f = path.join(path.resolve(o.server), 'functions', ...(o.board || '/api/your-name/board').split('/').filter(Boolean)) + '.js'; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, swap(read('server/board.js'), "import { wrong, same, clean } from '../shared/board.js';\n", rules)); console.log(f); }

const title = o.title ? [0, o.title, o.name || ''] : /title: \{ zh: '([^']+)', en: '([^']+)'/.exec(read(`${PARTS[0]}/level/level.js`)), has = (f) => o.extra && fs.existsSync(path.join(o.extra, f)); if (o.extra) for (const f of fs.readdirSync(o.extra)) write(f, fs.readFileSync(path.join(o.extra, f)));
let page = read('index.html'); page = swap(page, /const PARTS = \[[^\]]*\]/.exec(page)[0], `const PARTS = [${PARTS.map(p => `'${p}'`).join(', ')}]`);
page = swap(page, '<title>你的名字</title>', [`<title>${title[1]}</title>`, ...(has('icon-180.png') ? ['<link rel="icon" type="image/png" href="icon-180.png">', '<link rel="apple-touch-icon" href="icon-180.png">', '<link rel="manifest" href="app.webmanifest">'] : []),
  `<meta property="og:title" content="${title[1]} ${title[2]}">`, ...(has('cover.jpg') && o.url ? [`<meta property="og:image" content="${new URL('cover.jpg', o.url)}">`, '<meta name="twitter:card" content="summary_large_image">'] : [])].join('\n')); if (o.board) page = swap(page, "const BOARD = '';", `const BOARD = '${o.board}';`); write('index.html', page);
if (has('icon-180.png')) write('app.webmanifest', JSON.stringify({ name: title[1], short_name: title[1], id: './', start_url: './', scope: './', display: 'fullscreen', orientation: 'any', background_color: '#0b1024', theme_color: '#141d38', icons: [180, 512].filter(n => has(`icon-${n}.png`)).map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }, null, 2));
// (how long the opening took, step by step, is for us)
for (const p of PARTS) write(`${p}/index.html`, swap(read(`${p}/index.html`), '</head>', '<style>#openedRow { display: none; }</style>\n</head>'));
write('version.json', JSON.stringify({ part: PARTS.join(','), commit: git('rev-parse', 'HEAD'), clean: !git('status', '--porcelain', '--', '.') }) + '\n');
let n = 0, b = 0; const sum = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) sum(f); else { n++; b += fs.statSync(f).size; } } }; sum(out);
console.log(`${out}: ${n} files, ${(b / 1e6).toFixed(1)} MB`);
