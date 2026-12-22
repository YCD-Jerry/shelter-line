// Only inside the Android app (pack/android): pack/stage.py --android puts this first in game/v3/index.html.
// The page is the same game as on the web; this file only fits it to the phone app around it (MainActivity.java).
//  - The app is always full screen, so the page's own full-screen switch has nothing to do: reporting that the page
//    cannot go full screen makes main.js hide that row of the settings.
//  - The camera cut-out: the app always draws under it; MainActivity passes the cut-out's safe margins (CSS px) to
//    __appSafe(), which sets the --app-s* the page's own styles read (index.html), so its buttons and bars keep clear of it.
//  - The phone's back button: MainActivity asks __appBack(). It does what Esc does on a computer (open or close the
//    settings; pause and go on in a run). On the title, with nothing open, it answers
//    'exit' and the app goes to the background.
(() => {
  try { Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false, configurable: true }); } catch (e) { /* keep the switch */ }

  window.__appSafe = (top, right, bottom, left) => {
    const s = document.documentElement.style;
    s.setProperty('--app-st', top + 'px'); s.setProperty('--app-sr', right + 'px');
    s.setProperty('--app-sb', bottom + 'px'); s.setProperty('--app-sl', left + 'px');
  };

  const open = id => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
  window.__appBack = () => {
    const state = (window.__g && window.__g.state) || 'title';
    if (state === 'title' && !open('settings')) return 'exit';
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    return 'ok';
  };
})();
