// Films the whole of it: the choice, "from beginning to end", all four songs, every card, and what comes after the last one. One mp4 with the songs.
//   node tools/record.cjs --page <folder with the page's index.html and the songs, chN/audio/song.mp3> --out <file.mp4>
//     [--fps 60] [--songs 4] [--only 1,3: stop after so many songs] [--seconds N: stop early] [--every K: keep every Kth picture] [--blind: draw nothing (to try the way through)]
// The page's clock is moved on by one picture at a time, so nothing stutters however slow the machine is; what is loaded in between takes no time in the film.
// The turns are made where the chart has them. Nothing in the page is changed, and what the player has stored in a browser is not touched: it runs in one of its own.
// The songs are laid under the pictures afterwards, by the chart's own times; nothing is heard while it runs. The sounds of the effects are not in it.
// Needs: playwright or playwright-core, Chrome or Edge (CHANNEL=chrome or msedge: only they can show the short take in song 3), ffmpeg (or ffmpeg-static; FFMPEG=path).
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, spawnSync } = require('child_process');
const req = (...names) => { for (const n of names) { try { return require(require.resolve(n, { paths: [process.cwd(), __dirname] })); } catch { /* the next one */ } } return null; };
const pw = req('playwright', 'playwright-core', '/opt/node-tools/node_modules/playwright'), FFMPEG = process.env.FFMPEG || req('ffmpeg-static') || 'ffmpeg';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, has = (n) => process.argv.includes('--' + n);
const ROOT = path.resolve(arg('page', '.')) + path.sep, OUT = path.resolve(arg('out', 'your-name.mp4')), FPS = +arg('fps', 60), SONGS = +arg('songs', 4), LIMIT = +arg('seconds', 0), EVERY = +arg('every', 1), BLIND = has('blind');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const chart = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, `ch${n}/level/chart.json`), 'utf8'));
const secAt = (A, b) => { const M = A.map; let i = 0; while (i < M.length - 2 && M[i + 1][0] <= b) i++; const [a, s] = M[i], [c, t] = M[i + 1]; return s + (b - a) * (t - s) / (c - a); };

// in every page: a clock that can be taken over. The chapter's is given over when it is built, so it builds in real time
function clock(blind) {
  const rNow = performance.now.bind(performance), rRAF = requestAnimationFrame.bind(window), rST = setTimeout.bind(window), rCT = clearTimeout.bind(window), top_ = window === top;
  const V = window.__V = { on: false, now: 0, raf: [], timers: [], id: 1e9, take() { if (!V.on) { V.now = rNow(); V.on = true; } } };
  performance.now = () => V.on ? V.now : rNow();
  window.requestAnimationFrame = (f) => { V.raf.push(f); return V.raf.length; };
  const pump = () => { if (!V.on) { const q = V.raf; V.raf = []; for (const f of q) f(rNow()); } rRAF(pump); }; rRAF(pump);
  window.setTimeout = (f, ms, ...a) => { if (!V.on) return rST(f, ms, ...a); const id = V.id++; V.timers.push({ id, t: V.now + (ms || 0), f: () => f(...a) }); return id; };
  window.clearTimeout = (id) => { V.timers = V.timers.filter(x => x.id !== id); rCT(id); };
  const d = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp'); Object.defineProperty(Event.prototype, 'timeStamp', { get() { return V.on ? V.now : d.get.call(this); }, configurable: true });
  if (blind) for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer']) WebGL2RenderingContext.prototype[n] = () => {};
  if (top_) { const W = Worker; window.Worker = class extends W { constructor(u, o) { if (/fest\.js/.test(u)) throw new Error('on the page'); super(u, o); } }; }      // (the effects run on this clock too)
  // a take of film: it stands, and is moved on picture by picture
  const M = HTMLMediaElement.prototype, cur = Object.getOwnPropertyDescriptor(M, 'currentTime'), pau = Object.getOwnPropertyDescriptor(M, 'paused'), rate = Object.getOwnPropertyDescriptor(M, 'playbackRate'), play = M.play, pause = M.pause, F = new Set();
  M.play = function () { if (!V.on) return play.call(this); this.__t ??= cur.get.call(this); this.__on = true; F.add(this); return Promise.resolve(); };
  M.pause = function () { this.__on = false; pause.call(this); };
  Object.defineProperty(M, 'paused', { get() { return V.on ? !this.__on : pau.get.call(this); }, configurable: true });
  Object.defineProperty(M, 'currentTime', { get() { return V.on && this.__t !== undefined ? this.__t : cur.get.call(this); }, set(t) { if (V.on) { this.__t = t; F.add(this); } else cur.set.call(this, t); }, configurable: true });
  V.step = async (ms) => {
    V.now += ms; const due = V.timers.filter(x => x.t <= V.now).sort((a, b) => a.t - b.t); V.timers = V.timers.filter(x => x.t > V.now); for (const x of due) x.f();
    if (V.before) V.before(V.now); const q = V.raf; V.raf = []; for (const f of q) try { f(V.now); } catch (e) { console.error(e); }
    for (const a of document.getAnimations()) { const end = a.effect ? a.effect.getComputedTiming().endTime : 0; if (a.__t === undefined) { a.pause(); a.__t = 0; } else a.__t += ms; try { if (a.__t >= end) a.finish(); else a.currentTime = a.__t; } catch { /* gone */ } }
    for (const v of F) { if (v.__on) v.__t += ms / 1000 * rate.get.call(v); if (Math.abs(cur.get.call(v) - v.__t) > 0.004 && v.readyState && v.__t < v.duration) await new Promise(ok => { v.addEventListener('seeked', ok, { once: true }); rST(ok, 1500); cur.set.call(v, v.__t); }); }
  };
}
// in the page around the chapters: one picture further, and what is to be pressed
function director() {
  const V = window.__V, D = window.__D = { n: 0, t: 0, log: [], card: 0, end: 0, ready: 0 }, film = window.film, ready = film.ready, next = film.next, child = () => document.getElementById('chapter').contentWindow;
  const key = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }));
  film.ready = function (...a) { const w = child(), R = w.__review; w.__V.take(); let k = 0; const T = [...R.taps];
    w.__V.before = (now) => { if (R.state() !== 'play') return; const b = R.music.beatAt(now); if (Math.abs(b - R.beat()) > 3) return; if (!w.__said && b > R.start) { w.__said = true; D.log.push({ song: now_(), t: D.t, beat: b }); } while (k < T.length && T[k] <= b) R.tapAt(T[k++]); };
    D.ready++; return ready.apply(this, a); };
  film.next = function (...a) { D.card = D.t; D.got = a[1]; D.sums = [...(D.sums || []), { gems: a[1].gems, all: a[1].all, perfect: a[1].perfect, falls: a[1].falls }]; return next.apply(this, a); };
  const now_ = () => +/ch(\d)\/index/.exec(child().location.pathname)[1];
  D.step = async (ms) => {
    if (!D.n) V.take(); D.n++; D.t += ms / 1000; if (D.t > 2.5 && !D.went) { D.went = true; document.getElementById('mAll').click(); }
    if (D.card && D.t - D.card > 8.5 && (D.sums.length < 4)) { if (D.ready <= D.sums.length) { D.t -= ms / 1000; return { wait: true }; } D.card = 0; V.now += 0; key(); }
    await V.step(ms); const w = child(), C = w.__V; if (C && C.on) await C.step(ms);
    let s = '', b = 0; try { s = w.__review.state(); b = w.__review.beat(); } catch { /* it is being built */ }
    return { t: D.t, state: s, beat: b, songs: D.sums ? D.sums.length : 0, since: D.card ? D.t - D.card : 0, grand: document.getElementById('end').classList.contains('grand') };
  };
}

(async () => {
  if (!pw) throw new Error('playwright not found'); if (!fs.existsSync(ROOT + 'files.json')) throw new Error('--page: no such page there'); for (let n = 1; n <= SONGS; n++) if (!fs.existsSync(`${ROOT}ch${n}/audio/song.mp3`)) throw new Error(`song ${n} is missing`);
  const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith(path.sep)) f += 'index.html';
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } const h = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); if (m) { const a = +m[1], z = m[2] ? Math.min(+m[2], d.length - 1) : d.length - 1; r.writeHead(206, { ...h, 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${d.length}` }); return r.end(d.subarray(a, z + 1)); } r.writeHead(200, { ...h, 'content-length': d.length }); r.end(d); }); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const soft = process.platform === 'linux';
  const b = await pw.chromium.launch({ channel: process.env.CHANNEL || undefined, headless: !process.env.HEADED, args: [...(soft ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-angle-features=warmUpPipelineCacheAtLink,warmUpPreRasterizationPipelineLibraryAtLink'] : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11']), '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: soft ? 0.5 : 1.5, locale: 'zh-CN' }); await ctx.addInitScript(clock, BLIND); await ctx.addInitScript(() => { if (window === top) { localStorage.clear(); localStorage.setItem('your-name.quality', '"high"'); } addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#full, #gear, #pauseBtn { display: none !important; } * { cursor: none !important; }'; document.head.append(s); }); });      // (nothing on the picture that is only there to be pressed)
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?mute&one&fixed&ahead=0`); await p.waitForFunction(() => window.film); await p.evaluate(director); await p.waitForFunction(() => __D.ready === 1, null, { timeout: 900000 });
  console.log('GPU:', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })); await p.waitForTimeout(1500);
  const silent = OUT + '.video.mp4', enc = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS / EVERY), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => { enc.on('error', no); enc.on('exit', c => c ? no(new Error('ffmpeg ' + c)) : ok()); }); done.catch(() => {}); const cdp = await ctx.newCDPSession(p); let last = {}, n = 0, stop = 0; const T0 = Date.now(); let told = T0;
  for (;;) {
    const s = await p.evaluate((ms) => __D.step(ms), 1000 / FPS); if (s.wait) { await p.waitForTimeout(200); continue; } last = s; n++;
    if (n % EVERY === 0) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true }); if (!enc.stdin.write(Buffer.from(data, 'base64'))) await new Promise(ok => enc.stdin.once('drain', ok)); }
    if (Date.now() - told > 20000) { told = Date.now(); console.log(`${Math.round((told - T0) / 1000)} s: ${n} pictures, film ${s.t.toFixed(1)} s, songs done ${s.songs}, ${s.state} beat ${(+s.beat).toFixed(1)}`); }
    if (s.state === 'fail') throw new Error(`the run failed in song ${s.songs + 1} at beat ${s.beat}`); if (!stop && s.songs >= SONGS) stop = s.t + (s.grand ? 16 : 9); if (stop && s.t >= stop || LIMIT && s.t >= LIMIT) break;
  }
  enc.stdin.end(); await done; const D = await p.evaluate(() => ({ log: __D.log, sums: __D.sums })); await b.close(); server.close(); const len = Math.floor(n / EVERY) * EVERY / FPS;
  // the songs: where each one's first moment lies in the film
  const inp = [], f = []; D.log.forEach((l, i) => { const A = chart(l.song).audio, at = l.t - 1 / FPS - secAt(A, l.beat), ms = Math.round(at * 1000); console.log(`song ${l.song} begins at ${at.toFixed(3)} s`); inp.push('-i', `${ROOT}ch${l.song}/audio/song.mp3`); const n2 = D.log[i + 1], end = Math.min(len, n2 ? n2.t - 0.5 : len) - at;
    f.push(`[${i + 1}:a]aresample=48000,${ms < 0 ? `atrim=start=${-ms / 1000},asetpts=PTS-STARTPTS,` : ''}volume=0.9${`,afade=t=out:st=${(Math.min(A.length_s + 1, end) - 2.5).toFixed(3)}:d=2.5`}${ms > 0 ? `,adelay=${ms}:all=1` : ''}[s${i}]`); });
  if (inp.length) { f.push(`${D.log.map((l, i) => `[s${i}]`).join('')}amix=inputs=${D.log.length}:duration=longest:normalize=0,apad[a]`); const r = spawnSync(FFMPEG, ['-v', 'error', '-y', '-i', silent, ...inp, '-filter_complex', f.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', len.toFixed(3), '-movflags', '+faststart', OUT], { stdio: 'inherit' }); if (r.status) throw new Error('the songs could not be laid under it'); fs.unlinkSync(silent); }
  console.log('DONE', OUT, `${len.toFixed(1)} s`, JSON.stringify(D.sums), 'errors', JSON.stringify([...new Set(errs)].slice(0, 6)), Math.round((Date.now() - T0) / 1000) + ' s');
})().catch(e => { console.error('FAILED', e); process.exit(1); });
