// While a level is built, the page must draw its loading bar and hear a tap in between. A timer is the wrong way to let
// it: a browser makes every one of them wait at least four thousandths of a second, and a second in a page that lies
// behind another; a level takes some hundreds. A message to oneself comes back at once.
const bell = new MessageChannel(), asleep = []; bell.port1.onmessage = () => asleep.shift()();
export const rest = () => new Promise(r => { asleep.push(r); bell.port2.postMessage(0); });
// goes through a generator's steps and rests when a picture's time has gone by; each(k): what a step handed out, when it does
export async function walk(steps, each = null, ms = 24) { let t = performance.now(); for (const k of steps) if (performance.now() - t > ms) { if (each) each(k); await rest(); t = performance.now(); } }
