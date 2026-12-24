// The check (shared/engine/check.js) on a real graphics card, where no page of ours can be opened: a browser that is not signed
// in cannot see the private pages, and the repository serves only its main branch. This fetches the files of one commit
// from GitHub and runs the chapters in the page it is pasted into. No song is in them, and nothing sounds.
//   In the Claude app's own browser: open https://ycd-jerry.github.io/shelter-line/game/v3/app.webmanifest (a page with nothing
//   on it) and run this there, SHA being the whole name of the commit that was pushed:
//     fetch('https://raw.githubusercontent.com/YCD-Jerry/shelter-line/SHA/levels/your-name/tools/card.js').then(r => r.text()).then(t => (0, eval)(t.replace("'COMMIT'", "'SHA'")))
//   Then ask for __checks.said until it is 'done' (four chapters, every second beat: 5 minutes on a laptop's own graphics);
//   __checks.all has the findings, and the page shows them with all the pictures. Close the tab at the end, it is heavy
(() => {
  const SHA = 'COMMIT', CHAPTERS = [1, 2, 3, 4], EVERY = 2, RAW = `https://raw.githubusercontent.com/YCD-Jerry/shelter-line/${SHA}/levels/your-name/`, texts = new Map(), R = window.__checks = { said: 'loading', all: [] };
  const text = (u) => { if (!texts.has(u)) texts.set(u, fetch(u).then(r => { if (!r.ok) throw new Error(`${r.status} ${u}`); return r.text(); })); return texts.get(u); };
  async function chapter(n) {
    const S = RAW + 'shared/', L = `${RAW}ch${n}/level/`, roots = { 'models/': S + 'models/', 'engine/': S + 'engine/', 'places/': S + 'places/', 'level/': L }, blobs = {}, asked = new Set();
    const full = (spec, from) => spec === 'three' ? S + 'vendor/three.module.min.js' : /^\.{0,2}\//.test(spec) ? new URL(spec, from).href : roots[spec.split('/')[0] + '/'] ? roots[spec.split('/')[0] + '/'] + spec.slice(spec.indexOf('/') + 1) : null;
    async function take(u) {
      if (asked.has(u)) return; asked.add(u); const deps = []; let s = await text(u);
      if (!u.includes('/vendor/')) s = s.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\n]+\.js|three)\2/g, (all, a, q, spec) => { const f = full(spec, u); if (!f) return all; deps.push(f); return a + q + f + q; });
      s = s.replaceAll('import.meta.url', JSON.stringify(u)).replaceAll('new Image()', "Object.assign(new Image(), { crossOrigin: 'anonymous' })").replace('new URLSearchParams(location.search)', `new URLSearchParams("check=${EVERY}")`);
      await Promise.all(deps.map(take)); blobs[u] = URL.createObjectURL(new Blob([s], { type: 'text/javascript' }));
    }
    await take(S + 'main.js'); const css = (await text(S + 'page.css')).replace(/url\((['"]?)(?!data:)([^)'"]+)\1\)/g, (_, q, f) => `url(${new URL(f, S + 'page.css').href})`);
    // (in a page nobody sees the timers sleep and no picture is ever asked for, sometimes without the page being told that it is
    // hidden; the loading needs both)
    const awake = `const st = setTimeout, raf = requestAnimationFrame, ch = new MessageChannel(), q = [], soon = (f) => { q.push(f); ch.port2.postMessage(0); return 0; }; ch.port1.onmessage = () => { const f = q.shift(); if (f) f(); }; window.setTimeout = (f, d = 0, ...a) => d > 4 ? st(f, d, ...a) : soon(() => f(...a)); window.requestAnimationFrame = (f) => { let on = true; const go = () => { if (on) { on = false; f(performance.now()); } }; if (document.hidden) return soon(go); raf(go); st(go, 200); return 0; };`;
    const page = document.createElement('iframe'); page.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99'; document.querySelectorAll('iframe').forEach(f => f.remove());
    page.srcdoc = `<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"><base href="${RAW}ch${n}/"><script>${awake}</` + `script><script type="importmap">${JSON.stringify({ imports: { ...blobs, 'level/': L } })}</` + `script><style>${css}</style></head><body><script type="module">import ${JSON.stringify(S + 'main.js')};</` + `script></body></html>`; document.body.append(page);
    page.contentWindow.addEventListener('error', (e) => { R.said = 'broke: ' + e.message; });
  }
  let at = 0; const go = () => { R.said = `chapter ${CHAPTERS[at]}`; chapter(CHAPTERS[at]).catch(e => { R.said = 'broke: ' + e.message; }); };
  // (it answers the chapters as the film's own page does)
  window.film = { ready: () => 'check', title() {}, playing() {}, next() {}, checked(r) { R.all.push(r); if (++at === CHAPTERS.length) { R.said = 'done'; return R.all; } setTimeout(go, 0); return 'on'; } }; go(); return R.said;
})();
