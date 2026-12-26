// A file the film page (../../index.html) has fetched beforehand, while the part before was played, and which the browser was
// not allowed to keep, is taken from there. Everything else is fetched as ever. Imported first, before anything is fetched.
// (A chapter's page that has ../bring.js does this there.)
const film = (() => { try { return parent !== window && parent.film && parent.film.handed && !(window.__bring && window.__bring.on) ? parent.film : null; } catch { return null; } })();       // (somebody else's page around this one)
if (film) {
  const own = window.fetch.bind(window);
  window.fetch = (what, how) => { const b = typeof what === 'string' || what instanceof URL ? film.handed(new URL(what, document.baseURI).href) : null; return b ? Promise.resolve(new Response(b)) : own(what, how); };
}
