// Sets the name and the credits on the key picture (the game's own thin letters).
//   node levels/your-name/keyart/title.cjs <picture.png> <out.jpg> [clean]      clean: no words, only the change to jpg
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [src, out, clean] = process.argv.slice(2), JP = path.join(__dirname, 'title-ja.woff2'), F = path.join(__dirname, '../../../game/v3/ui/'), b64 = (f) => fs.readFileSync(f).toString('base64');
const png = fs.readFileSync(src), W = png.readUInt32BE(16), H = png.readUInt32BE(20), u = Math.min(W / 1600, H / 900);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(`<meta charset=utf-8><style>@font-face{font-family:Jo;src:url(data:font/woff2;base64,${b64(F + 'jost.woff2')});font-weight:100 900}
    @font-face{font-family:Jp;src:url(data:font/woff2;base64,${b64(JP)})}@font-face{font-family:Js;src:url(data:font/woff2;base64,${b64(path.join(__dirname, 'credits-ja.woff2'))})}
    *{margin:0}body{width:${W}px;height:${H}px;overflow:hidden;color:#fff;font-family:Jo,Js;font-weight:300}img{position:absolute;inset:0;width:100%;height:100%}div{position:absolute;white-space:nowrap}
    .n{left:0;right:0;top:${32 * u}px;text-align:center;font-family:Jp;font-size:${100 * u}px;letter-spacing:.16em;text-indent:.5em;line-height:1;text-shadow:0 0 ${34 * u}px rgba(30,30,120,.6),0 0 ${5 * u}px rgba(40,40,130,.3)}
    .e{left:0;right:0;top:${149 * u}px;text-align:center;font-size:${28 * u}px;letter-spacing:.52em;text-indent:.52em;word-spacing:-.1em;line-height:1;font-weight:400;text-shadow:0 0 ${12 * u}px rgba(30,30,110,.9),0 0 ${3 * u}px rgba(30,30,110,.6)}
    .t{left:0;right:0;top:${193 * u}px;text-align:center;font-size:${15 * u}px;letter-spacing:.2em;text-indent:.2em;line-height:1;font-weight:400;text-shadow:0 0 ${10 * u}px rgba(30,30,110,.9),0 0 ${3 * u}px rgba(30,30,110,.6)}
    .c{bottom:${30 * u}px;font-size:${14.5 * u}px;letter-spacing:.07em;line-height:1.75;opacity:.92;text-shadow:0 0 ${8 * u}px rgba(20,14,60,.7)}.r{text-align:right}i{display:inline-block;width:1.1em}</style><img src="data:image/png;base64,${png.toString('base64')}">` + (clean ? '' : `<div class=n>君の名は。</div><div class=e>YOUR NAME</div><div class=t>ycdjry.com/yourname</div><div class="c r" style="right:${290 * u}px">音楽<i></i>RADWIMPS<br>制作<i></i>Claude Opus 5.6</div><div class="c r" style="right:${36 * u}px">2026年12月<br>Jerry<i></i>@ycdjry<i></i>ycdjry.com</div>`));
  await p.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()])); await p.screenshot({ path: out, ...(/jpg$/.test(out) ? { type: 'jpeg', quality: 94 } : {}) }); console.log(out, W, H); await b.close();
})();
