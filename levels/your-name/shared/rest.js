// The picture behind the result of a song while the next one is being built (../index.html). One thing happens in it, slowly, and nobody has to wait for it: in the
// classroom after the last lesson the afternoon turns to dusk. Two pictures lie on each other and the second comes up; only opacity and size change, which the
// browser does beside the building of the next song.
//   bring(name)         a few seconds into the song: fetches rest/<name>-day-<way>.webp and -dusk-, for the way the screen is held (wide, tall). They are kept in
//                       here, since the page's host may forbid the browser to keep anything
//   show(name, card, last)   lays them into the card, over its veil and under its words. A second later the song's last picture goes over into the first of
//                       them, and is then put away (or it would come through once more when the card fades). Not here yet, or not to be had: nothing happens
//   hide()              the card goes: lets go of everything
// The pictures are taken by rest/src/lesson.cjs. Its two places keep free what the card needs: the middle, and the line at the foot that says how to go on.
const LIGHTS = ['day', 'dusk'], kept = new Map(), way = () => innerWidth > innerHeight ? 'wide' : 'tall'; let now = null;

export async function bring(name) {
  const key = `${name}-${way()}`; if (kept.has(key)) return; kept.set(key, null); const got = [];
  try { for (const l of LIGHTS) { const r = await fetch(new URL(`rest/${name}-${l}-${key.slice(name.length + 1)}.webp`, import.meta.url), { priority: 'low' }); if (!r.ok) throw new Error(r.status); got.push(await r.blob()); } kept.set(key, got); } catch { kept.delete(key); }
}

export async function show(name, card, last) {
  const got = kept.get(`${name}-${way()}`) || kept.get(`${name}-wide`) || kept.get(`${name}-tall`); if (!got) return; hide(); dress();      // (turned round since: the other one, cut to fit)
  const box = document.createElement('div'), urls = got.map(b => URL.createObjectURL(b)), pics = urls.map(u => { const i = new Image(); i.alt = ''; i.src = u; return i; }), me = now = { box, urls, last }; box.className = 'rest';
  try { await Promise.all(pics.map(i => i.decode())); } catch { if (now === me) hide(); return; } if (now !== me) return;
  box.append(document.createElement('div'), document.createElement('i')); box.firstChild.append(...pics); card.prepend(box);
  box.addEventListener('animationend', (e) => { if (e.target === box && now === me && last) last.style.opacity = 0; });
}

export function hide() { const me = now; now = null; if (me) setTimeout(() => { me.box.remove(); me.urls.forEach(u => URL.revokeObjectURL(u)); if (!now && me.last) me.last.style.opacity = ''; }, 1000); }      // (once the card has faded, and it with it)

// the veil: dark behind the words of the card (min(420px, 74vw) wide, a little above the middle) and behind the line at the foot, clear toward the rim
let dressed = false; function dress() {
  if (dressed) return; dressed = true; const s = document.createElement('style'); s.textContent = `
.rest, .rest * { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .rest { z-index: -1; overflow: hidden; opacity: 0; animation: rest-in 1.8s ease 1s forwards; }
.rest div { animation: rest-near 30s ease-out 1s both; } .rest img { object-fit: cover; } .rest img + img { opacity: 0; animation: rest-in 12s ease-in-out 4s forwards; }
.rest i { background: radial-gradient(ellipse min(340px, 60vw) clamp(190px, 36vh, 300px) at 50% calc(50% - 44px), rgba(12,18,38,.70), rgba(12,18,38,.60) 45%, rgba(12,18,38,.26) 76%, rgba(12,18,38,0)), radial-gradient(ellipse 190px 74px at 50% calc(100% - 97px - env(safe-area-inset-bottom, 0px)), rgba(12,18,38,.62), rgba(12,18,38,.40) 50%, rgba(12,18,38,0)); }
@keyframes rest-in { to { opacity: 1; } } @keyframes rest-near { to { transform: scale(1.04); } }
@media (prefers-reduced-motion: reduce) { .rest div { animation: none; } .rest img + img { opacity: 1; animation: none; } }`; document.head.append(s);
}
