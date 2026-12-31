// Only inside the Android app: pack/apps/yourname/build.sh puts this first in index.html (the page round the songs).
//  - The app is always full screen: without fullscreenEnabled the page leaves its own switch for that out.
//  - The back button (MainActivity asks __appBack): closes the leaderboard or the settings, pauses a song and goes on with it. On the
//    albums, with nothing open, it answers 'exit' and the app goes to the background.
//  - Leaving the app (__appLeave): the song, which runs in a frame, pauses.
// The camera cut-out needs nothing: the WebView fills the screen, so the page's own env(safe-area-inset-*) know it.
(() => {
  try { for (const n of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(Document.prototype, n, { get: () => false, configurable: true }); } catch { /* keep the switch */ }
  const inner = () => { try { return document.getElementById('chapter').contentWindow; } catch { return null; } };
  const escape = (w, at) => at.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  window.__appBack = () => {
    const is = (c) => document.body.classList.contains(c), w = inner();
    if (is('board')) { escape(window, document.getElementById('board')); return 'ok'; }
    if (is('menu') && !is('sheet')) return 'exit';
    if (!is('sheet') && document.querySelector('.on:is(#wait, #sum, #end)')) escape(window, document.body);
    else if (w && w.document.body) escape(w, w.document.body);
    return 'ok';
  };
  window.__appLeave = () => { const w = inner(); for (const x of [window, w]) if (x) x.dispatchEvent(new x.Event('blur')); };
})();
