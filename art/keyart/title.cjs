// Sets the name and the credits on the key picture (the game's own thin letters).
//   node art/keyart/title.cjs <picture.png> <out.jpg|png> <zh|en>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [src, out, lang = 'zh'] = process.argv.slice(2), F = path.join(__dirname, '../../game/v3/ui/'), b64 = (f) => fs.readFileSync(f).toString('base64');
const png = fs.readFileSync(src), W = png.readUInt32BE(16), H = png.readUInt32BE(20), T = { zh: '粉丝自制', en: 'Fan-made' }[lang];
const u = Math.min(W / 1600, H / 900);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(`<meta charset=utf-8><style>@font-face{font-family:Jo;src:url(data:font/woff2;base64,${b64(F + 'jost.woff2')});font-weight:100 900}@font-face{font-family:SC;src:url(data:font/woff2;base64,${b64(F + 'sc-300.woff2')})}
    *{margin:0}body{width:${W}px;height:${H}px;overflow:hidden;color:#fff;font-family:Jo,SC;font-weight:300}img{position:absolute;inset:0;width:100%;height:100%}div{position:absolute;white-space:nowrap}
    .n{left:0;right:0;top:${44 * u}px;text-align:center;font-size:${88 * u}px;font-weight:270;letter-spacing:.4em;text-indent:.4em;line-height:1;text-shadow:0 0 ${34 * u}px rgba(70,30,120,.55),0 0 ${5 * u}px rgba(90,40,130,.28)}
    .t{left:0;right:0;top:${146 * u}px;text-align:center;font-size:${18 * u}px;letter-spacing:.2em;text-indent:.2em;font-weight:400;text-shadow:0 0 ${10 * u}px rgba(80,30,110,.9),0 0 ${3 * u}px rgba(80,30,110,.6)}
    .c{bottom:${30 * u}px;font-size:${14.5 * u}px;letter-spacing:.07em;line-height:1.75;opacity:.92;text-shadow:0 0 ${8 * u}px rgba(20,14,60,.7)}.r{text-align:right}i{display:inline-block;width:1.1em}</style><img src="data:image/png;base64,${png.toString('base64')}"><div class=n>SHELTER</div><div class=t>ycdjry.com/shelter</div><div class=c style="left:${36 * u}px">Music: Porter Robinson &amp; Madeon - Shelter<br>${T}</div><div class="c r" style="right:${36 * u}px">December 2026<br>Jerry<i></i>@ycdjry<i></i>ycdjry.com</div>`);
  await p.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()])); await p.screenshot({ path: out, ...(/jpg$/.test(out) ? { type: 'jpeg', quality: 94 } : {}) }); console.log(out, W, H); await b.close();
})();
