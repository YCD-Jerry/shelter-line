// The game beside the page (shell.js, what for and how). A helper (Worker) has no page: no document, no window, no key, no sound. What the
// game asks of them is made up here, or asked of the page. First in the bundle (tools/made.cjs): all that comes after it waits for what the page
// says in the beginning, so it finds everything in its place and needs to know nothing.
const ears = new Map(), early = new Map(), asked = new Map(); let no = 0, tell; const first = new Promise(r => { tell = r; });
self.onmessage = ({ data: d }) => { if (d.k === 'begin') tell(d); else if (d.k === 'answer') { const f = asked.get(d.id); asked.delete(d.id); if (f) f(d.v); } else { const f = ears.get(d.k); if (f) f(d); else early.set(d.k, [...early.get(d.k) || [], d]); } };
//   far.on(kind, f)  what the page says     far.say(kind, { ... }, [handed over])     await far.ask(kind, { ... })  the page's answer
export const far = {
  on(k, f) { ears.set(k, f); for (const d of early.get(k) || []) f(d); early.delete(k); },
  say: (k, o = {}, give = []) => postMessage({ ...o, k }, give),
  ask: (k, o = {}) => new Promise(r => { asked.set(++no, r); postMessage({ ...o, k, id: no }); }),
};
far.say('here');
export const G = far.given = await first;       // shell.js begin(): { base, page, search, canvas, w, h, dots, coarse, calm, kept, set, lat, until, film, ... }

const here = globalThis, set = (o) => { for (const k in o) Object.defineProperty(here, k, { value: o[k], writable: true, configurable: true }); };
// something that takes every call and does nothing
const mute = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: {}, dataset: {}, append() {}, remove() {}, setAttribute() {}, addEventListener() {}, insertAdjacentHTML() {}, getContext: () => null });
const canvas = G.canvas; canvas.classList = { add: (n) => far.say('canvas', { n }), remove() {}, toggle() {} }; canvas.style = {};
const body = mute(), make = (t) => t === 'canvas' ? new OffscreenCanvas(300, 150) : mute();
set({ window: here, __here: { search: G.search, href: G.page + G.search }, innerWidth: G.w, innerHeight: G.h, devicePixelRatio: G.dots, HTMLCanvasElement: OffscreenCanvas,
  matchMedia: (q) => ({ matches: /coarse/.test(q) ? G.coarse : /reduced/.test(q) ? G.calm : false, addEventListener() {} }),
  document: { baseURI: G.page, hidden: false, focus: true, hasFocus() { return this.focus; }, title: '', body, activeElement: body, documentElement: mute(), head: mute(), createElement: make, createElementNS: (_, t) => make(t), getElementById: (id) => id === 'cv' ? canvas : mute(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
  // what the page keeps between visits: here as it was in the beginning, and what is written goes to the page
  localStorage: { getItem: (k) => k in G.kept ? G.kept[k] : null, setItem(k, v) { G.kept[k] = String(v); far.say('keep', { n: k, v: String(v) }); }, removeItem(k) { delete G.kept[k]; } },
  __bring: { code: G.code, end() {}, show() {} }, __far: far });
// the film page round the chapter: main.js film()
const film = {}; for (const k of ['playing', 'paused', 'title', 'home', 'fest', 'sheet']) film[k] = (v) => { far.say('film', { f: k, v }); };
film.ready = (play, auto) => { far.say('ready', { auto }); return G.film; }; film.place = () => G.place; film.leap = () => 'here'; film.chapters = () => null;
// (nobody there to take over: there is no next, and main.js shows the result itself)
if (G.follows) film.next = (cv, got) => { cv.convertToBlob({ type: 'image/jpeg', quality: 0.92 }).catch(() => null).then(b => far.say('next', { b, got })); return G.film; };
set({ parent: { film } });

// pictures: the page fetches them (../bring.js: once for all, from the device if they lie there)
const own = here.fetch.bind(here), PICTURE = /\.(?:webp|jpe?g|png)$/, full = (u) => new URL(u, G.page).href;
set({ fetch: async (u, how) => { const a = full(u); if (!PICTURE.test(a)) return own(a, how); const b = await far.ask('want', { u: a }); return b ? new Response(b) : new Response(null, { status: 404 }); } });
// (a picture that came very small, ../bring.js: at the size of the one it stands for)
{ const open = here.createImageBitmap.bind(here); set({ createImageBitmap: (b, ...a) => { const m = b instanceof Blob && /;\s*w=(\d+);\s*h=(\d+)/.exec(b.type); return m ? open(b, { ...a[0], resizeWidth: +m[1], resizeHeight: +m[2], resizeQuality: 'high' }) : open(b, ...a); } }); }
// an <img>: a canvas that has the picture on it, so it can be drawn from and sent to the card like one
class Img extends OffscreenCanvas {
  constructor() { super(1, 1); this.complete = false; }
  get naturalWidth() { return this.width; } get naturalHeight() { return this.height; } get src() { return this.from; }
  set src(u) { this.from = u; (/^blob:/.test(u) ? own(u) : fetch(u)).then(r => r.ok ? r.blob() : Promise.reject(u)).then(b => createImageBitmap(b)).then(i => { this.width = i.width; this.height = i.height; this.getContext('2d').drawImage(i, 0, 0); i.close(); this.complete = true; if (this.onload) this.onload(); }).catch(() => { if (this.onerror) this.onerror(); }); }
  decode() { return new Promise((yes, no) => { this.onload = yes; this.onerror = no; }); }
}
set({ Image: Img, HTMLImageElement: Img });

// (what goes wrong in here without anybody waiting for it: the page is told, shell.js)
self.addEventListener('unhandledrejection', (e) => { far.say('oops', { why: String(e.reason && e.reason.message || e.reason) }); });
// A browser whose helpers have no pictures to count by (an old one inside another app), or where they stand still: then the clock does it, sixty times a second
{ const raf = here.requestAnimationFrame && here.requestAnimationFrame.bind(here); let beats = false; const timed = (f) => setTimeout(() => f(performance.now()), 16); if (raf) raf(() => { beats = true; set({ requestAnimationFrame: raf }); }); let waited = 0; const t = setInterval(() => { if (beats || ++waited > 20) clearInterval(t); if (!beats && waited > 20 && !document.hidden) set({ requestAnimationFrame: timed }); }, 100); if (!raf) set({ requestAnimationFrame: timed }); }

// the steps of the opening (../bring.js counts them in the page)
const mark = performance.mark.bind(performance); performance.mark = (n, o) => { far.say('mark', { n, at: performance.timeOrigin + performance.now() }); return mark(n, o); };
// the window's size, whether anybody is looking, and the hand
far.on('size', ({ w, h, dots }) => { set({ innerWidth: w, innerHeight: h, devicePixelRatio: dots }); dispatchEvent(new Event('resize')); });
far.on('kept', ({ all }) => { G.kept = all; dispatchEvent(new Event('storage')); });
far.on('seen', ({ hidden, focus }) => { document.hidden = hidden; document.focus = focus; });
