// Keeps the game on the device (offline.js). With a network every file is asked for as before, so a new version is there at
// once and nothing has to be numbered; a copy is kept. Only when the page itself cannot be fetched (no network, or none
// that answers in 5 seconds) is this visit played from the copies, all of them, so that old and new files never mix.
const BOX = 'shelter', kept = new Set();         // (kept: the pages that run on the copies)
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
const net = async (req, wait) => {
  const stop = new AbortController(), id = wait && setTimeout(() => stop.abort(), wait);
  try {
    const r = await fetch(req, wait ? { signal: stop.signal } : undefined);
    if (r.status === 200 && r.type === 'basic') { const copy = r.clone(); caches.open(BOX).then(b => b.put(req.url.split('?')[0], copy)).catch(() => {}); }
    return r;
  } finally { clearTimeout(id); }
};
const copyOf = req => caches.open(BOX).then(b => b.match(req.url.split('?')[0]));
addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/audio/')) return;
  if (req.mode === 'navigate') e.respondWith((async () => {
    const copy = await copyOf(req);
    try { return await net(req, copy ? 5000 : 0); }
    catch (err) { if (!copy) throw err; kept.add(e.resultingClientId); return copy; }
  })());
  else e.respondWith((async () => {
    if (kept.has(e.clientId)) { const copy = await copyOf(req); if (copy) return copy; }
    try { return await net(req); } catch (err) { const copy = await copyOf(req); if (copy) return copy; throw err; }
  })());
});
