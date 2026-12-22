// Records a whole perfect run by hand, headphones skin, as an mp4 with the song.
//   node record.js desk|phone --audio <shelter_film_version.mp3> --out <file.mp4> [--clear <clear.mp3>] [--frames N]
// The page's clock is stepped 1/30 s per frame, so the picture is smooth and in time however slow the machine is.
// Needs: playwright (or playwright-core with Chrome / Edge installed) and ffmpeg (or ffmpeg-static).
// Nothing in the game is changed: the skin is unlocked in this throw-away browser only.
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, spawnSync } = require('child_process');
const req = (...names) => { for (const n of names) { try { return require(require.resolve(n, { paths: [process.cwd(), __dirname] })); } catch {} } return null; };
const pw = req('playwright', 'playwright-core', '/opt/node-tools/node_modules/playwright');
const FFMPEG = req('ffmpeg-static') || 'ffmpeg';
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const mode = process.argv[2] === 'phone' ? 'phone' : 'desk', phone = mode === 'phone';
const OUT = path.resolve(arg('out', `shelter_${mode}.mp4`)), AUDIO = arg('audio'), CLEAR = arg('clear'), LIMIT = +arg('frames', 0);
const FPS = 30, END = 484, SPB = 0.6;
const chart = JSON.parse(fs.readFileSync(path.join(ROOT, 'chart/shelter.chart.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

(async () => {
  if (!pw) throw new Error('playwright not found');
  if (!AUDIO || !fs.existsSync(AUDIO)) throw new Error('--audio <mp3> is needed');
  const server = http.createServer((q, r) => {
    let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    if (f.endsWith(path.sep) || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, 'index.html');
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const soft = process.platform === 'linux';
  const b = await pw.chromium.launch({ channel: process.env.CHANNEL || undefined, headless: !process.env.HEADED,
    args: [...(soft ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11']), '--mute-audio', '--disable-background-timer-throttling'] });
  const [W, H] = phone ? [886, 1920] : [1920, 1080];
  const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: H / 844, isMobile: true, hasTouch: true, locale: 'zh-CN' } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: 'zh-CN' });
  await ctx.addInitScript(() => {
    localStorage.clear(); localStorage.setItem('shelter.perfect', '1');
    localStorage.setItem('shelter.settings', JSON.stringify({ q: 'high', calm: false, vib: false, fps: false, skin: 'phones', bars: 'hover' }));
    let s = 12345; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rNow = performance.now.bind(performance), rRAF = requestAnimationFrame.bind(window), rST = setTimeout.bind(window), rCT = clearTimeout.bind(window);
    const V = window.__V = { on: false, now: 0, raf: [], timers: [], id: 1e9, ts: null };
    performance.now = () => V.on ? V.now : rNow();
    window.requestAnimationFrame = cb => { V.raf.push(cb); return 1; };
    const pump = () => { if (V.on) return; const q = V.raf; V.raf = []; for (const f of q) f(rNow()); rRAF(pump); }; rRAF(pump);
    window.setTimeout = (f, ms, ...a) => { if (!V.on) return rST(f, ms, ...a); const id = V.id++; V.timers.push({ id, t: V.now + (ms || 0), f: () => f(...a) }); return id; };
    window.clearTimeout = id => { V.timers = V.timers.filter(x => x.id !== id); rCT(id); };
    const d = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp');
    Object.defineProperty(Event.prototype, 'timeStamp', { get() { return V.ts ?? d.get.call(this); }, configurable: true });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/game/v3/?mute`);
  await p.waitForFunction(() => window.__dbg && document.getElementById('mainMenu').classList.contains('live'), null, { timeout: 900000 });
  console.log('GPU:', await p.evaluate(() => { const g = __dbg.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
  await p.waitForTimeout(3000);
  await p.evaluate(({ taps, SPB }) => {
    const V = window.__V; V.now = 1e7; V.on = true;
    const key = t => { V.ts = t; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f' })); V.ts = null; };
    let k = 0, next = 0, p0 = null, end = null;
    window.__step = () => {
      V.now += 1000 / 30; k++;
      if (k === 45) key(V.now);                                   // 1.5 s of the title screen, then start
      if (p0 === null && window.__g && __g.state === 'play') p0 = __dbg.music.clock.p0;
      if (p0 !== null) while (next < taps.length) { const t = p0 + (taps[next] - __dbg.music.clock.startBeat) * SPB * 1000; if (t > V.now) break; key(t); next++; }
      const due = V.timers.filter(x => x.t <= V.now).sort((a, b) => a.t - b.t); V.timers = V.timers.filter(x => x.t > V.now); for (const x of due) x.f();
      const q = V.raf; V.raf = []; for (const f of q) f(V.now);
      for (const a of document.getAnimations()) { if (a.__t === undefined) { a.pause(); a.__t = 0; } else a.__t += 1000 / 30; try { a.currentTime = a.__t; } catch {} }   // CSS moves with the same clock
      const g = window.__g || {};
      if (g.state === 'end' && end === null) end = (V.now - 1e7) / 1000;
      return { state: g.state, beat: g.beat, good: g.good, gems: g.gems, fails: g.fails, p0: p0 === null ? null : (p0 - 1e7) / 1000, sb: __dbg.music.clock.startBeat, end };
    };
  }, { taps: chart.taps.map(t => +t.beat).filter(x => x >= 0 && x < END), SPB });

  const silent = OUT + '.video.mp4';
  const enc = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '9M', '-bufsize', '18M', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const encDone = new Promise((ok, no) => enc.on('exit', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
  const cdp = await ctx.newCDPSession(p);
  let last, n = 0, stop = 0, t0 = Date.now();
  for (;;) {
    last = await p.evaluate(() => __step()); n++;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true });
    if (!enc.stdin.write(Buffer.from(data, 'base64'))) await new Promise(ok => enc.stdin.once('drain', ok));
    if (n % 300 === 0) console.log(n, 'frames', JSON.stringify(last), ((Date.now() - t0) / n).toFixed(0) + ' ms/frame');
    if (last.state === 'fail') throw new Error('the run failed at beat ' + last.beat);
    if (last.end !== null && !stop) stop = n + 11 * FPS;          // the card and the meteors
    if ((stop && n >= stop) || (LIMIT && n >= LIMIT) || n > 12000) break;
  }
  enc.stdin.end(); await encDone; await b.close(); server.close();

  // the song: the game plays it from 49.4 s (beat 0 is at 49.638 s); video time of the start of the run is p0
  const off = chart.audio.offset_s, clip = chart.audio.clip_start_s, at = last.p0 - 1 / FPS + (clip - (off + last.sb * SPB));
  const endV = last.end === null ? n / FPS : last.end - 1 / FPS, ms = x => Math.max(0, Math.round(x * 1000));
  const inputs = ['-i', silent, '-ss', String(clip), '-i', AUDIO];
  let f = `[1:a]volume=0.9,adelay=${ms(at)}:all=1,afade=t=out:st=${endV.toFixed(3)}:d=2.6,apad[m]`, map = '[m]';
  if (CLEAR && fs.existsSync(CLEAR) && last.end !== null) { inputs.push('-i', CLEAR); f += `;[2:a]volume=0.9,adelay=${ms(endV + 1)}:all=1[c];[m][c]amix=inputs=2:duration=first:normalize=0[a]`; map = '[a]'; }
  const r = spawnSync(FFMPEG, ['-v', 'error', '-y', ...inputs, '-filter_complex', f, '-map', '0:v', '-map', map, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', (n / FPS).toFixed(3), '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  if (r.status) throw new Error('mux failed');
  fs.unlinkSync(silent);
  console.log('DONE', OUT, n, 'frames', JSON.stringify(last), 'errors', JSON.stringify(errs.slice(0, 5)), Math.round((Date.now() - t0) / 1000) + ' s');
})().catch(e => { console.error('FAILED', e); process.exit(1); });
