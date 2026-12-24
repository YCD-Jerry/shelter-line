// Draws the pages of the notebook (../notebook-a.webp, the lesson; ../notebook-b.webp, the page somebody else has written on), with the
// After drawing, both are made darker, for the sun on her desk: convert notebook-a.webp -gamma 0.45 -quality 88 notebook-a.webp
// letters already in them, so that they look the same on every machine.
//   node notebook.cjs <folder with the packages @fontsource/klee-one and @fontsource/zen-kurenaido, unpacked>      (both SIL Open Font License)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), dir = path.resolve(process.argv[2]), out = path.join(__dirname, '..');
const W = 1024, H = 1448, css = ['klee-one', 'zen-kurenaido'].map((p) => fs.readFileSync(path.join(dir, p, '400.css'), 'utf8').replace(/url\(\.\//g, `url(file://${dir}/${p}/`)).join('\n');
let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const LINE = 52, TOP = 150, ruled = Array.from({ length: 24 }, (_, i) => `<div style="position:absolute;left:0;right:0;top:${TOP + i * LINE}px;height:2px;background:#8fb4d4;opacity:.62"></div>`).join('') + `<div style="position:absolute;left:0;right:0;top:${TOP - 6}px;height:2px;background:#8fb4d4;opacity:.62"></div>`;
const page = (id, inner) => `<div id="${id}" style="position:relative;width:${W}px;height:${H}px;background:#fbf9f2;overflow:hidden">${ruled}${inner}</div>`;
// her own hand: small, even, a pencil. Each line a little off the last
const write = (L, x = 90) => L.map(([i, t, o = '']) => `<div style="position:absolute;left:${x + r() * 8}px;top:${TOP + i * LINE - 45 + r() * 3}px;font:400 38px/44px 'Klee One';color:#4b4c57;letter-spacing:${1 + r() * 1.5}px;white-space:nowrap;transform:rotate(${(r() - 0.5) * 0.5}deg);transform-origin:0 100%;${o}">${t}</div>`).join('');
const mark = (i, x, w) => `<div style="position:absolute;left:${x}px;top:${TOP + i * LINE - 20}px;width:${w}px;height:16px;border-radius:8px;background:#ffb7a8;opacity:.6"></div>`;
const LEFT = mark(2, 90, 180) + write([[0, '国語　　古い言葉、いまの言葉', 'font-size:42px'], [2, '黄昏　　夕方。昼でも夜でもない時間。'], [4, '誰そ彼　むこうにいるのは、だれ。'], [5, '　　　　顔が見えなくなるころの、よびかけ。'], [7, '彼は誰　明け方のほうに使う。'], [9, 'かたわれ時'], [10, '　　　　このあたりの言い方。'], [11, '　　　　うちのおばあちゃんも言う。'], [14, '○ ひとの輪かくがぼやける'], [15, '○ この世でないものに会うかもしれない'], [18, '来週　音読　二十三ページから']]);
const RIGHT = write([[0, 'たそがれ　を使って文をつくる', 'font-size:42px'], [2, '・たそがれの湖を、鳥が一羽わたっていった。'], [4, '・たそがれに、名前をよばれた気がした。'], [6, '・']]) + `<svg style="position:absolute;left:560px;top:820px" width="380" height="330" fill="none" stroke="#5a5a66" stroke-width="4" stroke-linecap="round"><path d="M20 210q80-120 150-60t170-20"/><path d="M40 250q150 60 300 0M70 270q120 34 240 0"/><path d="M60 214q130-34 270 0"/><path d="M230 90a34 34 0 1 1 .1 0"/></svg>`;
// the other hand: large, across the lines, pressed hard into the paper
const rough = (id, seed, d) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${d}"/></filter>`;
const grain = `<filter id="grain" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`;
const G = [['お', 60, 560, 330, -5], ['前', 350, 540, 350, 3], ['は', 664, 580, 320, -3], ['誰', 90, 990, 372, 4], ['だ', 430, 1000, 330, -4], ['？', 716, 985, 330, 6]];
const pass = (f, w, o, dx) => `<g filter="url(#${f})" opacity="${o}">${G.map(([c, x, y, z, a]) => `<text x="${x + dx}" y="${y + dx}" transform="rotate(${a} ${x + z / 2} ${y - z / 3})" font-family="Zen Kurenaido" font-size="${z}" fill="#26262c" stroke="#26262c" stroke-width="${w}" stroke-linejoin="round">${c}</text>`).join('')}</g>`;
const WHO = `<svg style="position:absolute;inset:0" width="${W}" height="${H}">${rough('a', 3, 26)}${rough('b', 9, 30)}${rough('c', 21, 22)}${grain}<g filter="url(#grain)">${pass('a', 1.5, 0.95, 0)}${pass('b', 0, 0.85, 9)}${pass('c', 0, 0.75, -8)}</g></svg>`;
const BACK = write([[0, '音読のところ', 'font-size:42px'], [2, 'ゆふぐれは、雲のはたてに物ぞ思ふ'], [3, '　　　あまつ空なる人を恋ふとて'], [6, '会えない人を、空を見て思っている。'], [8, '雲のはたて　＝　雲の、いちばん遠いところ']]);
(async () => {
  const tmp = path.join(require('os').tmpdir(), 'notebook.html'); fs.writeFileSync(tmp, `<meta charset="utf-8"><style>${css} body{margin:0} .s{display:flex;width:${2 * W}px}</style><div class="s" id="a">${page('l', LEFT)}${page('r', RIGHT)}</div><div class="s" id="b">${page('k', BACK)}${page('w', WHO)}</div>`);
  const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 2 * W, height: 2 * H } }); await g.goto('file://' + tmp); await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(800);
  for (const id of ['a', 'b']) await (await g.$('#' + id)).screenshot({ path: `/tmp/notebook-${id}.png` }); await b.close();
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image\nfor n, w in (('a', 1024), ('b', 1536)):\n i = Image.open('/tmp/notebook-' + n + '.png').convert('RGB'); i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).save('${out}/notebook-' + n + '.webp', quality=88, method=6)`]);
})();
