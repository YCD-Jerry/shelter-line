// Draws the signs of the café on the water (../moat.webp), with the letters already in them. The café, its name and its prices are made up.
//   node moat.cjs <folder with the @fontsource packages, unpacked>       Fonts: all SIL Open Font License.       Where each piece lies: moatdeck.js (PX)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), dir = path.resolve(process.argv[2]), W = { 'noto-sans-jp': [700, 900], montserrat: [700, 900], 'playfair-display': [400, 700], 'rocknroll-one': [400], 'shippori-mincho': [800] };
const at = (x, y, w, h, style, inner = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${inner}</div>`, line = (t, font, size, colour, top, more = '') => `<div class="l" style="top:${top}px"><b class="fit" style="font-family:'${font}';font-size:${size}px;line-height:${Math.round(size * 1.15)}px;color:${colour};${more}">${t}</b></div>`;
// two oars crossed, and under them three waves
const oars = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" fill="${c}" stroke-linecap="round">${[1, -1].map((e) => `<g transform="rotate(${e * 38})"><path d="M0-40V30" stroke-width="4"/><path d="M-7-40q7-12 14 0v20q-7 8-14 0z" stroke="none"/><path d="M-6 30h12" stroke-width="5"/></g>`).join('')}<g fill="none" stroke-width="3.4">${[44, 53].map((q) => `<path d="M-34 ${q}q8.500-7 17 0t17 0 17 0 17 0"/>`).join('')}</g></g>`;
const signs = [
  // the hem of the long green awning
  at(0, 0, 1024, 72, 'background:#1e4436', `${line('水上カフェ　みなも', 'Shippori Mincho', 46, '#fbf7ea', 9, 'letter-spacing:6px')}<b style="left:70px;top:22px;font-family:'Playfair Display';font-size:25px;letter-spacing:5px;color:#e6dcc0">MINAMO</b><b style="right:64px;top:22px;font-family:'Playfair Display';font-size:25px;letter-spacing:3px;color:#e6dcc0">CAFÉ &amp; BOATS</b><svg width="1024" height="72"><path d="M0 4h1024M0 68h1024" stroke="#e6dcc0" stroke-width="2"/></svg>`),
  // two flags
  at(0, 80, 128, 256, 'background:#f7f5ee', `<svg width="128" height="256"><path d="M0 14h128M0 242h128" stroke="#2c4f86" stroke-width="8"/>${oars(64, 104, 1.15, '#2c4f86')}</svg>${line('MINAMO', 'Montserrat', 21, '#2c4f86', 188, 'letter-spacing:2px')}`),
  at(136, 80, 128, 256, 'background:#f7f1e4', `<svg width="128" height="256">${[0, 1, 2, 3].map((i) => `<path d="M${i * 36.6} 0h18.300v256h-18.300z" fill="#d9703f"/>`).join('')}<circle cx="64" cy="118" r="46" fill="#f7f1e4"/></svg>${line('喫茶', 'Shippori Mincho', 34, '#7a3a20', 97)}`),
  // boats for hire
  at(272, 80, 224, 256, 'background:#fbfaf5;border:5px solid #2c4f86', `<svg width="214" height="90" style="left:0;top:58px"><path d="M34 46h146q-10 28-34 28H66q-24 0-32-28z" fill="#d9503f"/><path d="M44 46h126" stroke="#fff" stroke-width="5"/><path d="M62 34L122 78M150 34L92 78" stroke="#a87a4a" stroke-width="5" stroke-linecap="round"/><path d="M12 82q12-9 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#3f86b8" stroke-width="4"/></svg>${line('貸しボート', 'RocknRoll One', 37, '#2c4f86', 10)}${line('30分　700円', 'Noto Sans JP', 25, '#23262c', 156)}${line('60分　1,200円', 'Noto Sans JP', 25, '#23262c', 188)}${line('受付は日没まで', 'Noto Sans JP', 17, '#d9503f', 222)}`),
  // what there is tonight, in chalk
  at(504, 80, 176, 256, 'background:#26352f;border:7px solid #8a6240', `${line('今夜の一皿', 'RocknRoll One', 22, '#ffe9a0', 8)}${[['茄子のピザ', '#fff'], ['鱸の香草焼き', '#fff'], ['桃の冷製', '#f8c4cc'], ['檸檬ソーダ', '#ffe28a'], ['珈琲', '#fff']].map(([t, c], i) => line(t, 'RocknRoll One', 19, c, 48 + i * 34)).join('')}<svg width="162" height="242"><path d="M22 40q58 6 118-1" stroke="#ffe9a0" stroke-width="2" fill="none"/></svg>`),
  // over the door
  at(688, 80, 336, 120, 'background:#faf8f0;border:5px solid #1e4436', `<svg width="326" height="110">${oars(52, 50, 0.72, '#1e4436')}</svg><b style="left:112px;top:12px;font-family:'Shippori Mincho';font-size:54px;letter-spacing:8px;color:#1e4436">みなも</b><b style="left:116px;top:78px;font-size:15px;color:#6b5a48">水の上の喫茶と貸しボート</b>`),
  // a clock: ten to seven
  at(688, 208, 128, 128, 'background:#f1eee6', `<svg width="128" height="128"><circle cx="64" cy="64" r="58" fill="#fffdf4" stroke="#1e4436" stroke-width="7"/>${Array.from({ length: 12 }, (_, i) => `<path d="M64 14v${i % 3 ? 7 : 13}" transform="rotate(${i * 30} 64 64)" stroke="#23262c" stroke-width="${i % 3 ? 3 : 5}"/>`).join('')}<path d="M64 64V34" transform="rotate(205 64 64)" stroke="#23262c" stroke-width="7" stroke-linecap="round"/><path d="M64 64V20" transform="rotate(300 64 64)" stroke="#23262c" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="64" r="5" fill="#d9503f"/></svg>`),
  // a card that stands on a table
  at(824, 208, 88, 128, 'background:#fbf6e8', `<svg width="88" height="128"><path d="M0 0h88v34h-88z" fill="#1e4436"/><path d="M14 54h60M14 70h60M14 86h44M14 102h52" stroke="#8a7a62" stroke-width="4"/></svg>${line('MENU', 'Playfair Display', 20, '#f3ead6', 5)}`),
].join('');
(async () => {
  const css = Object.entries(W).flatMap(([p, w]) => w.map((x) => fs.readFileSync(path.join(dir, p, x + '.css'), 'utf8').replace(/url\(\.\//g, `url(file://${dir}/${p}/`))).join('\n');
  const html = `<!doctype html><meta charset="utf-8"><style>${css}
*{font-synthesis:none;box-sizing:border-box;margin:0;padding:0} body{width:1024px;background:#000;font-family:"Noto Sans JP";font-weight:900;-webkit-font-smoothing:antialiased}
.sheet{width:1024px;height:344px;position:relative;overflow:hidden} .a{position:absolute;overflow:hidden} .a *{position:absolute;white-space:nowrap} svg *{position:static} .a>svg{left:0;top:0}
.l{left:0;width:100%;display:flex;justify-content:center} .l>b{position:static!important}
</style><div class="sheet" id="moat">${signs}</div>`, tmp = path.join(dir, 'moat.tmp.html'); fs.writeFileSync(tmp, html);
  const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1024, height: 400 } }); await g.goto('file://' + tmp); await g.evaluate(() => document.fonts.ready);
  await g.evaluate(() => { for (const e of document.querySelectorAll('.fit')) { const w = e.parentElement.clientWidth * 0.94, k = w / e.scrollWidth; if (k < 1) e.style.transform = `scaleX(${k})`; } });
  await (await g.$('#moat')).screenshot({ path: path.join(dir, 'moat.png') }); await b.close();
  require('child_process').execFileSync('python3', ['-c', `from PIL import Image\nImage.open('${dir}/moat.png').convert('RGB').save('${path.join(__dirname, '..')}/moat.webp',quality=90,method=6)`]);
})();
