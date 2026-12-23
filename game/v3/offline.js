// The web page as an app (Jerry 2026-12-23: friends with an iPhone, an iPad or a Mac). There is no file to download for
// them: Safari's "Add to Home Screen" (on a Mac "Add to Dock") makes the page an app with its own icon, full screen, and
// this keeps the game on the device so that it also opens without a network. Not in the packed Windows and Android apps,
// which carry their files, nor where the page sits inside another page.
const HERE = /^https?:$/.test(location.protocol) && location.hostname !== 'appassets.androidplatform.net' && window.top === window.self;
export async function keepOffline() {            // call it once the game has loaded
  if (!HERE || !('serviceWorker' in navigator)) return;
  try {
    const first = !navigator.serviceWorker.controller;
    await navigator.serviceWorker.register('sw.js');
    const box = await caches.open('shelter');
    // Music and the clear sound also need to be available on the first offline launch.
    const audio = ['../../audio/shelter_film_version.mp3', '../../audio/clear.mp3'].map(u => new URL(u, location.href).href);
    await Promise.all(audio.map(async u => { if (!(await box.match(u))) await box.add(u).catch(() => {}); }));
    if (!first) return;                          // (sw.js has seen every file of this visit itself)
    // the first visit was loaded before sw.js was there: keep what it used, and what it may need later
    const later = ['./', 'ui/places.webp', 'ui/skins.webp', 'ui/jost.woff2', ...['sc', 'jp'].flatMap(l => [`ui/${l}-300.woff2`, `ui/${l}-400.woff2`])].map(u => new URL(u, location.href).href);
    const used = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin + '/') && !u.includes('/audio/') && !u.endsWith('/sw.js'));
    await Promise.all([...new Set([...later, ...used])].map(u => fetch(u).then(r => r.ok && box.put(u.split('?')[0], r)).catch(() => {})));
  } catch { /* a private window: it plays, it is only not kept */ }
}
// iPhone and iPad, in the browser: how to get it full screen (the settings say so)
export const canPin = navigator.standalone === false && matchMedia('(pointer: coarse)').matches;
