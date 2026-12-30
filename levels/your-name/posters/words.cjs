// Puts the words on a poster (and the sparks where the two lines touch, on the third).
//   node levels/your-name/posters/words.cjs <1..5> <picture without words> <out.jpg> [clean]        clean: no words, only what belongs to the picture itself
// The words stand in the middle third and above the middle, so that they stay whole when the poster is cut to a square, 4:5, 9:16 or 21:9.
const path = require('path'), fs = require('fs'), c = require(path.join(__dirname, '../../../skills/dancing-line-fan-level/scripts/common.cjs'));
const [n, src, out, clean] = process.argv.slice(2), b64 = (f) => fs.readFileSync(f).toString('base64'), font = (f) => `data:font/woff2;base64,${b64(path.join(__dirname, 'fonts', f))}`;
const NAMES = [['梦灯笼', 'DREAM LANTERN'], ['前前前世', 'ZENZENZENSE'], ['火花', 'SPARKLE'], ['没什么大不了', 'NANDEMONAIYA'], ['你的名字', 'YOUR NAME']];
(async () => {
  const b = await c.launch(), p = await b.newPage(); p.setDefaultTimeout(0); await p.setContent('<canvas></canvas>');
  const url = await p.evaluate(async ([pic, cjk, latin, n, [title, below], clean, type]) => {
    for (const [name, data] of [['PosterC', cjk], ['PosterL', latin]]) { const f = new FontFace(name, `url(${data})`); await f.load(); document.fonts.add(f); }
    const im = new Image(); im.src = pic; await im.decode(); const q = document.querySelector('canvas'), x = q.getContext('2d'), W = q.width = im.width, H = q.height = im.height, k = H / 2160; x.drawImage(im, 0, 0);
    if (n === 3) sparks(x, W * 0.5, H * 0.7795, 250 * k);
    if (!clean) { x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const shade = [, 'rgba(6,16,44,.55)', 'rgba(10,60,130,.50)', 'rgba(70,30,90,.45)', 'rgba(30,90,150,.55)', 'rgba(10,20,70,.50)'][n], big = n === 5;
      const put = (s, X, y, size, font, space, a, blur, align = 'center') => { x.font = `${size * k}px ${font}`; x.letterSpacing = space * size * k + 'px'; x.textAlign = align; x.fillStyle = `rgba(255,255,255,${a})`; x.shadowColor = shade; for (const r of blur) { x.shadowBlur = r * k; x.fillText(s, X + (align === 'center' ? space * size * k / 2 : 0), y * k); } x.shadowBlur = 0; };
      put(title, W / 2, big ? 462 : 452, big ? 196 : 150, 'PosterC', big ? 0.18 : 0.20, 1, [60, 16]); put(below, W / 2, big ? 550 : 532, big ? 38 : 34, 'PosterL', 0.62, 0.96, [30, 8]);
      put('@ycdjry', 84 * k, 2160 - 76, 30, 'PosterL', 0.12, 0.95, [26, 10], 'left'); put('ycdjry.com', W - 84 * k, 2160 - 76, 30, 'PosterL', 0.12, 0.95, [26, 10], 'right'); put('原作《你的名字。》　音乐 RADWIMPS　非商业同人游戏', W / 2, 2160 - 74, 26, 'PosterL, PosterC', 0.16, 0.92, [26, 10, 5]); }
    return q.toDataURL(type, 0.95);
    // a hand-held sparkler: a white-hot drop, fine strokes that shoot out of it and burst at their ends
    function sparks(x, X, Y, R) { let a = 77771; const r = () => (a = a * 16807 % 2147483647) / 2147483647, TAU = Math.PI * 2; x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      const glow = (R, stops) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); };
      glow(R * 3.4, [[0, 'rgba(255,130,40,.30)'], [0.3, 'rgba(255,100,30,.12)'], [1, 'rgba(255,100,40,0)']]); glow(R * 0.9, [[0, 'rgba(255,190,100,.60)'], [0.25, 'rgba(255,140,50,.24)'], [1, 'rgba(255,130,50,0)']]);
      const line = (P, w, c0, c1) => { for (let i = 1; i < P.length; i++) { const t = i / (P.length - 1), m = (u, v) => Math.round(u + (v - u) * t); x.strokeStyle = `rgba(${m(c0[0], c1[0])},${m(c0[1], c1[1])},${m(c0[2], c1[2])},${c0[3] + (c1[3] - c0[3]) * t})`; x.lineWidth = w * (1 - 0.6 * t); x.beginPath(); x.moveTo(...P[i - 1]); x.lineTo(...P[i]); x.stroke(); } };
      const path = (x0, y0, a, L, bend, fall) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, b = a + bend * t; return [x0 + Math.cos(b) * L * t, y0 + Math.sin(b) * L * t + fall * t * t]; });
      for (let i = 0; i < 64; i++) { const an = i / 64 * TAU + r() * 0.12, L = R * (0.30 + 0.75 * r() ** 0.9), P = path(X, Y, an, L, (r() - 0.5) * 0.25, L * 0.10); line(P, R * 0.011, [255, 214, 130, 0.55], [255, 150, 50, 0.40]); if (r() < 0.62) { const [ex, ey] = P[12], m = 5 + Math.floor(r() * 5), a0 = r() * TAU, l = R * (0.06 + 0.12 * r()); for (let j = 0; j < m; j++) line(path(ex, ey, a0 + j / m * TAU + r() * 0.3, l * (0.6 + 0.5 * r()), 0, l * 0.15), R * 0.009, [255, 226, 150, 0.9], [255, 130, 40, 0.1]); } }
      for (let i = 0; i < 46; i++) { const an = r() * TAU, L = R * (0.5 + 1.2 * r()), s = R * (0.005 + 0.008 * r()); x.fillStyle = `rgba(255,${Math.round(180 + 60 * r())},110,${0.4 + 0.6 * r()})`; x.beginPath(); x.arc(X + Math.cos(an) * L, Y + Math.sin(an) * L * 0.85 + L * 0.06, s, 0, TAU); x.fill(); }
      glow(R * 0.16, [[0, 'rgba(255,255,245,1)'], [0.35, 'rgba(255,240,200,.95)'], [1, 'rgba(255,190,100,0)']]); x.restore(); }
  }, [`data:image/${/png$/.test(src) ? 'png' : 'jpeg'};base64,${b64(src)}`, font('title.woff2'), font('latin.woff2'), +n, NAMES[n - 1], !!clean, /png$/.test(out) ? 'image/png' : 'image/jpeg']);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
