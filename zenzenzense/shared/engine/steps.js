// While a level is built, the page must draw its loading bar and hear a tap in between. A timer is the wrong way to let
// it: a browser makes every one of them wait at least four thousandths of a second, and a second in a page that lies
// behind another; a level takes some hundreds. A message to oneself comes back at once.
const bell = new MessageChannel(), asleep = []; bell.port1.onmessage = () => asleep.shift()();
export const breath = () => new Promise(r => { asleep.push(r); bell.port2.postMessage(0); });
// (gated: while another part is being played, one that is built beside it lets the card finish what it was given before it goes on: rehearse.js caughtUp)
let gate = null; export const gated = (f) => { gate = f; }; export const rest = () => gate ? gate() : breath();
// goes through a generator's steps and rests when a picture's time has gone by; each(k): what a step handed out, when it does
export async function walk(steps, each = null, ms = 24) { let t = performance.now(); for (const k of steps) if (performance.now() - t > ms) { if (each) each(k); await rest(); t = performance.now(); } }
// What nobody holds any more is cleared away now. A browser does that when it thinks fit, and lets a level that is being built take twice the room it needs, which a
// phone may not have. There is no way to ask for it, but whoever wants more room than there is makes it look: so such a wish it is, and it is refused.
// quickly: once over, a quarter of a second, instead of until nothing more is found (it is given the room, never touches it, and is startled by how much there is now)
export const tidy = (quickly = false) => { try { new ArrayBuffer(quickly ? 1e9 : 3e10); } catch { /* as it should be */ } };
