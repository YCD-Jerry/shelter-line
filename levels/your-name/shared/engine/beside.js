// Work beside the page. A phone has eight cores, and a page that builds its level uses one. Whatever is plain numbers in and plain
// numbers out (the far twins of a shape, the smaller copies of a picture of leaves) goes to up to three helpers here,
// while the page goes on building; what comes back is laid in when it is there.
//   beside(kind, send, here)     -> a promise of the result. kind: its name in besidework.js; send(): what goes along, { data, give } or a promise of
//                                   that (give: what is handed over and not copied); here(): the same work done by the page itself
//   await settled(walk)          everything asked for so far is there. The page lends a hand with what still stands in line
//   dismiss()                    the helpers go home
// Where no helper is allowed, or none answers, the page does it all itself: nobody notices but the clock.
// window.__besideOff = true before the page's scripts: without helpers, for comparing.
const COUNT = { done: 0, here: 0 }, free = [], line = [], out = new Map(); let all = [], no = 0, bell = () => {};
if (typeof window !== 'undefined' && typeof Worker !== 'undefined' && !window.__besideOff) for (let i = window.__far && window.__far.given.gentle ? 1 : Math.min(3, (navigator.hardwareConcurrency || 2) - 1); i > 0; i--) try {
  const w = new Worker(new URL('./besidework.js', import.meta.url), { type: 'module' }); all.push(w); w.onerror = (e) => { e.preventDefault(); lost(w); };
  w.onmessage = ({ data: d }) => { if (!d.ready) { const j = out.get(d.k); out.delete(d.k); COUNT.done++; if (j) d.failed ? again(j) : j.ok(d.r); bell(); } free.push(w); next(); };
} catch { break; }
// (what a helper could not do, or took along when it fell silent, is the page's own)
const again = (j) => { j.mine = true; line.push(j); };
function lost(w) { all = all.filter(v => v !== w); if (free.includes(w)) free.splice(free.indexOf(w), 1); w.terminate(); for (const [k, j] of out) if (j.w === w) { out.delete(k); again(j); } bell(); }
function next() {
  for (let i = 0; free.length && i < line.length;) { const j = line[i]; if (j.mine) { i++; continue; } line.splice(i, 1); const w = j.w = free.pop(), k = ++no; out.set(k, j);
    const back = () => { if (!out.delete(k)) return; again(j); if (all.includes(w)) free.push(w); bell(); next(); };          // (it could not even be handed over)
    try { Promise.resolve(j.send()).then(({ data, give = [] }) => { if (out.has(k)) w.postMessage({ k, kind: j.kind, data }, give); }).catch(back); } catch { back(); } }
}
export const beside = (kind, send, here) => new Promise(ok => { line.push({ kind, send, here, ok }); next(); });
function* own() { while (line.length) { const j = line.pop(), k = ++no; out.set(k, j); new Promise(ok => ok(j.here())).then(r => { COUNT.here++; j.ok(r); }).catch(e => console.warn('beside the page:', j.kind, e)).then(() => { out.delete(k); bell(); }); yield; } }
export async function settled(walk) {
  let had = COUNT.done, since = performance.now();
  for (await walk(own()); out.size || line.length; await walk(own())) { await new Promise(r => { bell = r; setTimeout(r, 300); }); if (COUNT.done !== had) { had = COUNT.done; since = performance.now(); } else if (performance.now() - since > 4000) for (const w of [...all]) lost(w); }      // (a helper that is silent for so long is given up)
  return COUNT;
}
export function dismiss() { for (const w of all) w.terminate(); all = []; free.length = 0; }
