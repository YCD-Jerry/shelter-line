// The painted pictures of tex/ as plain numbers. A browser's own way from a file to a texture mixes the colours with how much leaf
// there is at a dot, and makes each smaller copy of a cut-out picture thinner than the last, until far trees are bare: not here.
//
//   dots('trees')                    -> { width, height, data }, to be waited for at the top of a module
//   cutout(im, { xs, ys })           leaves on nothing: smaller copies cell by cell (xs, ys: where the cells begin and end, in dots), so that none runs into
//                                    its neighbour, each with as much leaf as the first. The colours come weighed by the leaf: a.rgb / a.a in the shader
//   cutout(im, { xs, ys, solid })    what goes with it and has no holes (which way things face)
//   surface(im, { colour })          a skin that closes on itself both ways: bark, rock
//   filled(im, across, up)           how much of a cell its picture really fills: whoever makes the cards cuts them down to that
import * as THREE from 'three';

// (what is kept is the file as it came: the plain numbers, some four megabytes a sheet, are made each time somebody asks for `data` and are nobody's afterwards)
class Dots {
  constructor(i) { this.i = i; this.width = i.naturalWidth; this.height = i.naturalHeight; }
  get data() { const c = document.createElement('canvas'); c.width = this.width; c.height = this.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }
}
export const dots = (n) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(new Dots(i)); i.onerror = () => no(new Error(n)); i.src = new URL(`./tex/${n}.webp`, import.meta.url).href; });
// several at once; a plain grey dot instead of what does not come
export const pictures = (names) => typeof window === 'undefined' ? names.map(() => null) : Promise.all(names.map(n => dots(n).catch(e => { console.warn('no picture', n, e); return { width: 1, height: 1, data: new Uint8ClampedArray([128, 128, 128, 255]) }; })));

const EDGE = 118;        // (from here on a dot counts as leaf)
export function cutout(im, { xs = [0, im.width], ys = [0, im.height], solid = false, least = 4 } = {}) {
  const { width: W, height: H } = im, A = im.data, D = new Uint8Array(W * H * 4), out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = solid ? 1 : A[s + 3] / 255; for (let k = 0; k < 3; k++) D[d + k] = A[s + k] * a; D[d + 3] = solid ? 255 : A[s + 3]; } out.push({ data: D, width: W, height: H });
  const nx = xs.length - 1, ny = ys.length - 1, small = Math.min(...xs.slice(1).map((x, i) => x - xs[i]), ...ys.slice(1).map((y, i) => y - ys[i])), full = []; let P = D, w = W, h = H;
  const cell = (i, r) => { const f = w / W; return [Math.round(xs[i] * f), Math.round(xs[i + 1] * f), Math.round(ys[r] * f), Math.round(ys[r + 1] * f)]; }, share = (Q, i, r, t) => { const [x0, x1, y0, y1] = cell(i, r); let s = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (Q[(y * w + x) * 4 + 3] >= t) s++; return s / ((x1 - x0) * (y1 - y0)); };
  if (!solid) for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) full.push(share(D, i, r, EDGE));
  // (leaves are made smaller with a filter that keeps strands apart, two dots for one and a little taken away on both sides; plain averages would run them together into a paddle)
  while (W > 1 && small * w / W > least) { const w0 = w, w2 = w >> 1, h2 = h >> 1, Q = new Uint8Array(w2 * h2 * 4), a = solid ? 0 : 0.09, b = 0.5 + a, T = new Float32Array(w2 * h * 4); for (let i = 0; i < nx; i++) for (let r = 0; r < ny; r++) { const [x0, x1, y0, y1] = cell(i, r), lo = x0 >> 1, hi = x1 >> 1, hx = (x) => Math.max(x0, Math.min(x1 - 1, x)) * 4, hy = (y) => Math.max(y0, Math.min(y1 - 1, y)) * w2 * 4;
      for (let y = y0; y < y1; y++) for (let x = lo; x < hi; x++) { const q = y * w0 * 4, A0 = q + hx(2 * x - 1), A1 = q + hx(2 * x), A2 = q + hx(2 * x + 1), A3 = q + hx(2 * x + 2), o = (y * w2 + x) * 4; for (let k = 0; k < 4; k++) T[o + k] = b * (P[A1 + k] + P[A2 + k]) - a * (P[A0 + k] + P[A3 + k]); }
      for (let y = y0 >> 1; y < y1 >> 1; y++) { const B0 = hy(2 * y - 1), B1 = hy(2 * y), B2 = hy(2 * y + 1), B3 = hy(2 * y + 2); for (let x = lo; x < hi; x++) { const o = (y * w2 + x) * 4, c = x * 4; for (let k = 3; k >= 0; k--) { const v = b * (T[B1 + c + k] + T[B2 + c + k]) - a * (T[B0 + c + k] + T[B3 + c + k]) + 0.5; Q[o + k] = v < 0 ? 0 : v > 255 ? 255 : v; } if (!solid) for (let k = 0; k < 3; k++) if (Q[o + k] > Q[o + 3]) Q[o + k] = Q[o + 3]; } } }
    w = w2; h = h2;
    if (!solid) for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const want = full[r * nx + i]; let lo = 8, hi = EDGE; for (let q = 0; q < 6; q++) { const m = (lo + hi) / 2; share(Q, i, r, m) > want ? lo = m : hi = m; } const g = EDGE / ((lo + hi) / 2), [x0, x1, y0, y1] = cell(i, r); if (g > 1.01) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * w + x) * 4, a = Q[o + 3], b = Math.min(255, a * g); if (a) { for (let k = 0; k < 3; k++) Q[o + k] = Math.min(255, Q[o + k] * b / a); Q[o + 3] = b; } } }
    out.push({ data: Q, width: w, height: h }); P = Q; }
  const t = new THREE.DataTexture(D, W, H); if (out.length > 1) t.mipmaps = out; t.generateMipmaps = false; t.magFilter = THREE.LinearFilter; t.minFilter = out.length > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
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
const SKINS = new WeakMap();          // (every kind of tree asks for its bark: the same picture goes to the card once)
export function surface(im, { colour = false } = {}) {
  let S = SKINS.get(im); if (!S) SKINS.set(im, S = {}); if (S[colour]) return S[colour];
  const { width: W, height: H, data: A } = im, D = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) D.set(A.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  const t = new THREE.DataTexture(D, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return S[colour] = t;
}
