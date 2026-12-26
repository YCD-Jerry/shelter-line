// Beside the page: work comes in, what came of it goes back (beside.js). No three.js in here: a helper knows no import map, and would fetch it once more
import { family } from './twinmath.js';
import { copies, dotsOf, fromFile, upright } from '../places/picturemath.js';
import { blades } from '../places/swardmath.js';

const bytes = (L) => L.map(q => q.data.buffer);
const WORK = {
  twins: (g) => { const F = family(g); return [F, F.flatMap(t => [t.P.buffer, t.I.buffer, ...Object.values(t.at).map(a => a.buffer)])]; },
  copies: async ({ blob, ...how }) => { const bitmap = await createImageBitmap(blob), L = copies(dotsOf(bitmap), bitmap.width, bitmap.height, how); return [L, bytes(L)]; },
  upright: async ({ blob }) => { const bitmap = await createImageBitmap(blob), D = upright(dotsOf(bitmap), bitmap.width, bitmap.height); return [D, [D.buffer]]; },
  file: async ({ blob, kind, how }) => { const L = await fromFile(blob, kind, how); return [L, bytes(L)]; },
  blades: ({ n }) => { const c = new OffscreenCanvas(n, n); blades(c.getContext('2d'), n); const b = c.transferToImageBitmap(); return [b, [b]]; },
};
self.onmessage = async ({ data: { k, kind, data } }) => { try { const [r, give] = await WORK[kind](data); self.postMessage({ k, r }, give); } catch { self.postMessage({ k, failed: true }); } };
self.postMessage({ ready: true });
