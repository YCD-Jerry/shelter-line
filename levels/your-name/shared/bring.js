// Everything a chapter is made of is asked for at once, in its page before main.js:   <script src="../shared/bring.js"></script>
// Left to itself the browser finds out five times over: a script asks for scripts, those ask for more, and only then for their pictures. What
// is needed stands in files.json (made by tools/files.cjs): the scripts first, the pictures as soon as most of those are here, the song after them.
// The scenes need to know nothing of it: a picture somebody asks for (fetch, or an <img>) is the one that is on its way already, never fetched twice.
//   - what the film page has fetched beforehand, while the part before was played, is taken from there (../index.html, handed);
//   - where the page's host forbids the browser to keep files (no-store), or has it ask again every time, the pictures are laid by on the device
//     here, each with its mark from files.json: a picture that has been changed has another mark, and the old one is thrown away.
//   - if the chapter is to be played while it is being built (two/shell.js), two files take the place of all the scripts: two, for boot.js.
// Whatever fails (no files.json, no room on the device, a private window): then it is fetched as ever, and nobody notices.
// ?one: without all this, for comparing. ?times: how long the opening took and how much was really downloaded, on the title (the settings say it too, in the player's words).
(() => {
  // (a song opened by itself: what somebody who passed the address on has added to it goes, ?fbclid, ?utm_source, WeChat's ?from=singlemessage. In the film page ../index.html does it, the same list)
  if (parent === window) try { const q = new URLSearchParams(location.search), was = String(q); for (const [k, v] of [...q]) if (!/^(?:ahead|at|auto|ch|check|debug|dots|fixed|from|go|guide|late|mute|nobake|one|only|p|part|record|rehearse|side|since|span|tiles|times|two|until|whole|claude.*)$/.test(k) || /^(?:at|from|since|until)$/.test(k) && isNaN(v)) q.delete(k); if (String(q) !== was) window.history.replaceState(null, '', location.pathname + (String(q) && '?' + q) + location.hash); } catch { /* it stays as it is */ }
  const Q = new URLSearchParams(location.search), root = new URL('..', document.baseURI), part = document.baseURI.split(/[?#]/)[0].split('/').slice(-2)[0], own = window.fetch.bind(window), PICTURE = /\.(?:webp|jpe?g|png)$/;
  // A file, and never waited for without an end: a telephone that changes from one net to another leaves a request hanging for minutes. No byte of it for eight seconds, and none of the others either: it is asked for again, twice
  let came = 0; const sure = async (u, how = {}, tries = 3) => { for (let i = 1; ; i++) { const C = new AbortController(); let mine = came = performance.now(); const t = setInterval(() => { const n = performance.now(); if (n - mine > 8000 && n - came > 4000 || n - mine > 25000 * i) C.abort(); }, 500);
    try { const r = await own(u, { ...how, signal: C.signal }); if (!r.ok || !r.body) return r; const L = [], from = r.body.getReader(); for (;;) { mine = came = performance.now(); const { done, value } = await from.read(); if (done) break; L.push(value); } return new Response(new Blob(L, { type: r.headers.get('content-type') || '' }), { headers: { 'content-type': r.headers.get('content-type') || '', 'cache-control': r.headers.get('cache-control') || '' } }); }
    catch (e) { if (i >= tries) throw e; } finally { clearInterval(t); } } }, soon1 = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, 'late'))]);
  const share = (() => { try { return JSON.parse(localStorage.getItem(`${part.replace('ch', 'your-name-')}.share`)) || 0.06; } catch { return 0.06; } })(), me = window.__bring = { k: 0, kept: 0, handed: 0, laid: 0, bytes: 0, took: null, sure, end() { got.clear(); done = true; tidy(); const L = steps(); me.took = { secs: L.reduce((a, q) => a + q[1], 0), steps: L, ...sum() }; }, sum, show }, got = new Map(); let done = false, marks = null, shelf = null;
  try { performance.setResourceTimingBufferSize(2000); } catch { /* counted as far as it goes */ }
  // early: the pictures without which nothing can be built are here: the song and a take of film are asked for only now (engine/audio.js, reel.js), so that they take nothing away from those. now(): they are wanted first (two/shell.js, the film before)
  let soon; me.early = new Promise(r => { soon = me.now = r; }); setTimeout(soon, 9000); let here1; me.all = new Promise(r => { here1 = r; });      // (all: every picture of the chapter is here)
  if (Q.has('one')) { soon(); return; } me.on = true;
  // may this chapter be played while it is being built? Not where the address asks for something (a tool that looks at the page's own scene), or where it went wrong before. small: there is little memory, or few processors: then never three of them side by side
  let small = false; const may = () => { const coarse = matchMedia('(pointer: coarse)').matches, light = Q.get('two') !== '2'; small = light && ((navigator.deviceMemory || (coarse ? 4 : 8)) < 8 || (navigator.hardwareConcurrency || 4) < 4); if (Q.has('two')) return true; for (const k of Q.keys()) if (!/^(?:ch|part|go|times|ahead|claude.*)$/.test(k)) return false; return true; };
  // (the note is laid down when it begins and taken away when all went well, two/shell.js: found here, the page fell over last time. It counts for a week, or until the chapter has been changed)
  const fell = () => { try { const [code, day] = (localStorage.getItem('your-name.plain') || '').split(' '); return code === me.code && Date.now() - day < 7 * 864e5; } catch { return false; } };
  let chosen, not; if (may() && window.Worker && window.OffscreenCanvas && HTMLCanvasElement.prototype.transferControlToOffscreen) { me.two = new Promise((yes, no) => { chosen = yes; not = no; }); me.two.catch(() => {}); }
  const film = (() => { try { return parent !== window && parent.film && parent.film.handed ? parent.film : null; } catch { return null; } })();       // (null: somebody else's page around this one)
  const list = sure(new URL('files.json', root), { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(begin).catch(() => { soon(); marks = marks || new Map(); if (not) not('no list'); });

  // a telephone or a tablet gets the half-size pictures (tex/half), under the large ones' names, so that nobody else needs to know. Not if its player asked for the best picture, nor with ?whole
  const less = new Map(), finger = () => { let q = null; try { q = JSON.parse(localStorage.getItem('your-name.quality')); } catch { /* as it comes */ } return matchMedia('(pointer: coarse)').matches && q !== 'high' && !Q.has('whole'); };
  function begin(L) {
    const mine = (L.parts[part] || []).map(i => [new URL(L.files[i], root).href, (L.marks || [])[i]]), code = mine.filter(([u]) => u.endsWith('.js') && !/work\.js$|bring\.js$/.test(u)), all = mine.filter(([u]) => PICTURE.test(u)), spare = (L.made || {})[part]?.spare, name = (u) => u.replace(/^.*\/|\.\w+$/g, ''), early1 = (L.early || {})[part] || 0; let pictures = all, early = early1; marks = new Map(L.files.map((f, i) => [new URL(f, root).href, (L.marks || [])[i]])); me.code = (L.code || {})[part] || null; if (L.small && finger()) for (const i in L.small) { const u = new URL(L.files[i], root).href; less.set(u, u.replace('/tex/', '/tex/half/')); marks.set(u, L.small[i][1]); }      // (code: what the part is made of now: engine/early.js, sure)
    const made = (L.made || {})[part], plain = fell(); if (not && (!made || plain && !Q.has('two'))) { not('no such file'); not = null; }
    // (spare: what the very beginning can do without of the pictures that are waited for; the others first, then the song, then these)
    if (not && spare && Q.get('two') !== '2') { const now = all.slice(0, early1).filter(([u]) => !spare.includes(name(u))); pictures = [...now, ...all.filter(q => !now.includes(q))]; early = now.length; }
    let here = 0, going = false; const line = pictures.slice(); let wait = early, left = pictures.length; if (!wait) soon(); if (!left) here1();
    const go = () => { if (going) return; going = true; for (let i = 0; i < 10; i++) one(); }, one = () => { const q = line.shift(), first = pictures.length - line.length <= early; if (q) take(q[0]).catch(() => {}).then(() => { if (first && !--wait) soon(); if (!--left) here1(); one(); }); };
    if (not) { me.light = Q.get('two') !== '2'; const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = new URL(made.shell, root).href; document.head.append(l); const u = new URL(made.play, root).href, get = () => sure(u, { priority: 'high' }).then(r => r.ok ? r.text() : Promise.reject(r.status)), had = film && film.played && film.played(u); (had ? soon1(had, 12000).catch(get) : get()).then(t => { me.k = share; go();
      const base = `self.__base=${JSON.stringify(root.href)};`; window.__base = root.href; window.__level = made.level; chosen({ shell: new URL(made.shell, root).href, play: URL.createObjectURL(new Blob([base, t], { type: 'text/javascript' })), until: small ? 0 : made.until, start: made.start, plan: made.plan && small ? [made.start, 0] : made.plan, page: new URL('.', document.baseURI).href, code: me.code, spare: made.spare || null }); }).catch(not); return; }
    if (!document.createElement('link').relList.supports('modulepreload')) return go();
    for (const [u] of code) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = u; l.onload = l.onerror = () => { l.remove(); me.k = Math.max(me.k, share * (here + 1) / code.length); if (++here > code.length * 0.85) go(); }; document.head.append(l); } setTimeout(go, 2500);
  }
  // a picture: on its way already, or it sets out now
  const take = (u) => { let p = got.get(u); if (!p) { p = find(u, marks && marks.get(u)); if (!done) got.set(u, p); p.catch(() => got.delete(u)); } return p; };
  async function find(u, mark) {
    const given = film && film.handed(u); if (given) { me.handed++; lay(u, mark, given); return given; }
    const s = mark && await place(), r = s && await s.match(`${u}?${mark}`).catch(() => null); if (r) { const b = await r.blob(); if (b.size) { me.kept++; me.bytes += b.size; return b; } }
    const s2 = less.get(u); let f = s2 && await sure(s2, { priority: 'low' }).catch(() => null); if (!f || !f.ok) f = await sure(u, { priority: 'low' }); if (!f.ok) throw new Error(f.status); const b = await f.blob(), how = f.headers.get('cache-control') || '', age = /max-age=(\d+)/.exec(how); if (/no-store|no-cache/.test(how) || age && +age[1] < 3600) lay(u, mark, b); return b;
  }
  const place = () => shelf || (shelf = (async () => { try { return await Promise.race([caches.open('your-name'), new Promise(r => setTimeout(r, 1000, null))]); } catch { return null; } })());
  const lay = async (u, mark, b) => { try { const s = mark && await place(); if (!s) return; await s.put(`${u}?${mark}`, new Response(b, { headers: { 'content-type': b.type } })); me.laid++; } catch { shelf = Promise.resolve(null); } };
  // what has another mark by now, or belongs to nothing any more
  async function tidy() { try { const s = marks && marks.size && await place(); if (s) for (const q of await s.keys()) { const [u, m] = q.url.split('?'); if (marks.get(u) !== m) await s.delete(q); } } catch { /* next time */ } }

  // the two ways a scene asks for a picture
  const known = async (u) => { await list; return marks.has(u) || film && film.handed(u) ? take(u) : null; }, full = (u) => { try { return new URL(u, document.baseURI).href; } catch { return ''; } };
  window.fetch = (what, how) => { const u = typeof what === 'string' || what instanceof URL ? full(what) : ''; if (!PICTURE.test(u)) { const b = u && film ? film.handed(u) : null; return b ? Promise.resolve(new Response(b)) : own(what, how); } return known(u).then(b => b ? new Response(b) : own(what, how), () => own(what, how)); };
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { const u = full(v); if (!PICTURE.test(u) || !u.startsWith(root.href)) { src.set.call(this, v); return; } const plain = () => src.set.call(this, v);
    known(u).then(b => { if (!b) return plain(); const a = URL.createObjectURL(b), off = (e) => { URL.revokeObjectURL(a); this.removeEventListener('load', off, true); this.removeEventListener('error', off, true); if (e.type === 'error') { e.stopImmediatePropagation(); plain(); } };
      this.addEventListener('load', off, true); this.addEventListener('error', off, true); src.set.call(this, a); }, plain); } });      // (a page that may not show a blob: from its own address, and nobody hears of it)

  // what this opening took: files asked for, megabytes really downloaded (a file the browser had itself counts nothing), megabytes that lay on the device
  function sum() { const R = performance.getEntriesByType('resource'); return { files: R.length, down: R.reduce((a, r) => a + r.transferSize, 0) / 1e6, had: (me.bytes + R.reduce((a, r) => a + (r.transferSize ? 0 : r.encodedBodySize), 0)) / 1e6, laid: me.laid, handed: me.handed }; }
  // the steps (main.js mark) and how many seconds each took: [['files', 1.2], ...]
  function steps() { const M = performance.getEntriesByType('mark').filter(m => m.name.startsWith('load ')); return M.map((m, i) => [i ? M[i - 1].name.slice(5) : 'files', (m.startTime - (i ? M[i - 1].startTime : 0)) / 1000]); }
  function show() {
    const s = me.took, box = document.createElement('div'), L = [`${s.files} files, downloaded ${s.down.toFixed(1)} MB, from the device ${s.had.toFixed(1)} MB, laid by ${s.laid}, handed ${s.handed}`, ...s.steps.map(([n, t]) => `${n.padEnd(9)} ${t.toFixed(1)}`), `${'all'.padEnd(9)} ${s.secs.toFixed(1)} s`];
    box.id = 'times'; box.textContent = L.join('\n'); box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;white-space:pre-wrap;font:12px/1.35 monospace;color:#fff;background:rgba(0,0,0,.6);padding:8px;pointer-events:none;max-width:92vw'; document.body.append(box); console.log(L.join('\n')); addEventListener('pointerdown', () => box.remove(), { once: true });
  }
})();
