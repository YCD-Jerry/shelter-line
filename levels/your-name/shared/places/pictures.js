// The painted pictures of tex/ as plain numbers. A browser's own way from a file to a texture mixes the colours with how much leaf
// there is at a dot, and makes each smaller copy of a cut-out picture thinner than the last, until far trees are bare: not here.
//
//   dots('trees')                    -> { width, height, data }, to be waited for at the top of a module
//   cutout(im, { xs, ys })           leaves on nothing: smaller copies cell by cell (xs, ys: where the cells begin and end, in dots), so that none runs into
//                                    its neighbour, each with as much leaf as the first. The colours come weighed by the leaf: a.rgb / a.a in the shader
//   cutout(im, { xs, ys, solid })    what goes with it and has no holes (which way things face)
//   surface(im, { colour })          a skin that closes on itself both ways: bark, rock
//   sheet('trees', texture, kind)    a texture straight from its file, by one of the ways of picturemath.js
//   filled(im, across, up)           how much of a cell its picture really fills: whoever makes the cards cuts them down to that
import * as THREE from 'three';
import { beside } from '../engine/beside.js';
import { copies, fromFile, sizes, upright } from './picturemath.js';

// (what is kept is the file as it came: the plain numbers, some four megabytes a sheet, are made each time somebody asks for `data` and are nobody's afterwards)
class Dots {
  constructor(i, blob = null) { this.i = i; this.blob = blob; this.width = i.naturalWidth; this.height = i.naturalHeight; }
  get data() { const c = document.createElement('canvas'); c.width = this.width; c.height = this.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }
}
// (the file itself is kept beside the picture: whoever works it out beside the page unpacks it there too. Handing over the picture would unpack it here first)
export async function dots(n) { const u = new URL(`./tex/${n}.webp`, import.meta.url).href;
  const blob = await fetch(u).then(r => r.ok ? r.blob() : null).catch(() => null), show = (src) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error(n)); i.src = src; });
  if (blob) { const a = URL.createObjectURL(blob); try { return new Dots(await show(a), blob); } catch { /* a page that may not show it so: from its own address */ } finally { URL.revokeObjectURL(a); } } return new Dots(await show(u));
}
// Whoever builds only the very beginning of a song (two/shell.js) does not wait for the pictures that beginning has no use for: `spare`, written down by tools/programs.cjs (window.__spare) and good for exactly these scripts.
// Those are then a plain grey dot, and nobody looks at them. An answer to `then` is no use of it: a promise asks for that
const GREY = { width: 1, height: 1, data: new Uint8ClampedArray([128, 128, 128, 255]) }, spare = typeof window !== 'undefined' && window.__far && window.__far.given.spare, unused = typeof window !== 'undefined' && new URLSearchParams(location.search).has('record') ? window.__spare = new Set() : null;
const none = (n) => new Proxy({}, { get: (_, k) => { if (k in GREY) console.warn('the beginning does use', n); return GREY[k]; } }), SEEN = new Set(), seen = (n, o) => { if (!unused) return o; if (!SEEN.has(n)) unused.add(n); return new Proxy(o, { get: (o, k) => { if (k !== 'then') { SEEN.add(n); unused.delete(n); } return o[k]; } }); };
// several at once (one after the other in what is built while a song is played: two/shell.js, gentle: so many); a plain grey dot instead of what does not come
const GENTLE = typeof window !== 'undefined' && window.__far && window.__far.given.gentle; const lanes = Array(+GENTLE || 1).fill(Promise.resolve()); let lane = 0; const turn = (f) => { if (!GENTLE) return f(); const i = lane++ % lanes.length, p = lanes[i].then(f); lanes[i] = p.catch(() => {}); return p; };
export const pictures = (names) => typeof window === 'undefined' ? names.map(() => null) : Promise.all(names.map(n => spare && spare.includes(n) ? none(n) : turn(() => dots(n)).then(o => seen(n, o)).catch(e => { console.warn('no picture', n, e); return { width: 1, height: 1, data: new Uint8ClampedArray([128, 128, 128, 255]) }; })));

// (the page goes on at once: somebody beside it makes the copies meanwhile, and they are laid in when they are there, long before the first picture is drawn)
const fileOf = (im) => { if (!im.blob || typeof OffscreenCanvas === 'undefined') throw new Error('not here'); return im.blob; };
// own: a sheet with the smaller copies painted by hand (tex/src/mips.py), one under the other, from the second copy (a quarter as wide) on: there leaves stay leaves, however far off
export function cutout(im, { xs = [0, im.width], ys = [0, im.height], solid = false, least = 4, own = null } = {}) {
  const { width: W, height: H } = im, how = { xs, ys, solid, least }, out = sizes(W, H, how).map(([width, height]) => ({ data: null, width, height }));
  const t = new THREE.DataTexture(null, W, H); if (out.length > 1) t.mipmaps = out; t.generateMipmaps = false; t.magFilter = THREE.LinearFilter; t.minFilter = out.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4;
  beside('copies', () => ({ data: { blob: fileOf(im), ...how } }), () => copies(im.data, W, H, how)).then(L => { L.forEach((q, i) => { out[i].data = q.data; }); if (own) painted(own, out, solid); t.image.data = L[0].data; t.needsUpdate = true; }); return t;
}
function painted(own, out, solid) { if (own.width < 8) return; const A = own.data, W = own.width, X0 = solid ? W / 2 : 0; let y0 = 0; for (const q of out) { if (q.width > W / 2 || y0 + q.height > own.height) continue; const { width: w, height: h } = q, D = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y0 + h - 1 - y) * W + X0 + x) * 4, d = (y * w + x) * 4, a = solid ? 1 : A[s + 3] / 255; for (let k = 0; k < 3; k++) D[d + k] = A[s + k] * a; D[d + 3] = solid ? 255 : A[s + 3]; } q.data = D; y0 += h; } }
// How much of a cell is filled: filled(im, across, up) looks at the sheet once and gives (x, y, w, h) => [left, right, bottom, top], all in parts of that cell; the cell itself as
// everywhere in parts of the sheet, from below. A tuft of needles covers a fifth of its cell, and on a phone a dot of a card where nothing is costs nearly as much as one with a
// needle on it: it is worked out and thrown away. A card cut down to its picture shows the same for half the work.
// (asked at half the sheet's size, with room to spare: the small copies for afar are a little wider than the first)
export function filled(im, across, up, room = 0.025) {
  if (!im || !im.i || im.width < 32 * across) return () => [0, 1, 0, 1];
  const W = im.width >> 1, H = im.height >> 1, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im.i, 0, 0, W, H); const A = g.getImageData(0, 0, W, H).data, B = new Map();
  const cell = (i, j) => { const k = j * across + i; if (B.has(k)) return B.get(k); let l = 2, r = -1, b = 2, t = -1; for (let y = Math.round(j * H / up); y < Math.round((j + 1) * H / up); y++) for (let x = Math.round(i * W / across); x < Math.round((i + 1) * W / across); x++) if (A[((H - 1 - y) * W + x) * 4 + 3] > 10) { l = Math.min(l, x / W); r = Math.max(r, (x + 1) / W); b = Math.min(b, y / H); t = Math.max(t, (y + 1) / H); } const q = [l, r, b, t]; B.set(k, q); return q; };
  return (x, y, w, h) => { let l = 2, r = -1, b = 2, t = -1; for (let j = Math.round(y * up); j < Math.round((y + h) * up); j++) for (let i = Math.round(x * across); i < Math.round((x + w) * across); i++) { const q = cell(i, j); l = Math.min(l, q[0]); r = Math.max(r, q[1]); b = Math.min(b, q[2]); t = Math.max(t, q[3]); }
    return r > l ? [(l - x) / w - room, (r - x) / w + room, (b - y) / h - room, (t - y) / h + room].map(v => Math.max(0, Math.min(1, v))) : [0, 1, 0, 1]; };
}
// The texture t with the numbers of the file n, as `kind` of picturemath.js makes them (how: what else it wants to know). To be waited for: it is there as soon as the file is, its numbers a little later
export async function sheet(n, t, kind, how = {}) { const r = await fetch(new URL(`./tex/${n}.webp`, import.meta.url));
  if (!r.ok) throw new Error(`${n} ${r.status}`); const blob = await r.blob();
  beside('file', () => ({ data: { blob, kind, how } }), () => fromFile(blob, kind, how)).then(L => { t.image = L[0]; if (L.length > 1) t.mipmaps = L; t.needsUpdate = true; }); t.anisotropy = 4; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const SKINS = new WeakMap();          // (every kind of tree asks for its bark: the same picture goes to the card once)
export function surface(im, { colour = false } = {}) {
  let S = SKINS.get(im); if (!S) SKINS.set(im, S = {}); if (S[colour]) return S[colour];
  const { width: W, height: H } = im, t = new THREE.DataTexture(null, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; beside('upright', () => ({ data: { blob: fileOf(im) } }), () => upright(im.data, W, H)).then(D => { t.image.data = D; t.needsUpdate = true; }); return S[colour] = t;
}
