// What pictures.js makes of a painted picture, as plain numbers: no three.js, so that a helper beside the page can do it (engine/beside.js)

// a picture's dots
export const dotsOf = (bitmap) => { const c = new OffscreenCanvas(bitmap.width, bitmap.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bitmap, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
// its lowest row first, as the card has it
export function upright(A, W, H) { const D = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) D.set(A.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return D; }
// how large each copy is, the first one first (xs, ys: where the cells begin and end; the smallest copy still has some dots of every cell)
export function sizes(W, H, { xs, ys, least }) { const small = Math.min(...xs.slice(1).map((x, i) => x - xs[i]), ...ys.slice(1).map((y, i) => y - ys[i])), L = [[W, H]]; let w = W, h = H; while (W > 1 && small * w / W > least) L.push([w >>= 1, h >>= 1]); return L; }

const EDGE = 118;        // (from here on a dot counts as leaf)
export function copies(A, W, H, { xs, ys, solid, least }) {
  const D = new Uint8Array(W * H * 4), out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = solid ? 1 : A[s + 3] / 255; for (let k = 0; k < 3; k++) D[d + k] = A[s + k] * a; D[d + 3] = solid ? 255 : A[s + 3]; } out.push({ data: D, width: W, height: H });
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
  return out;
}

// ---------------------------------------------------------------- the sheets of the woods and of the far mountains (grove.js, horizon.js), straight from their files
async function bare(blob) { const i = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = typeof document === 'undefined' ? new OffscreenCanvas(i.width, i.height) : Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); }
const CELL = 256, WIDE = 2048, COLS = [0, 128, 256, 384, 512, 768, 1024, 1280, 1536, 1792, 2048];
// Smaller and smaller copies, made cell by cell: no tree runs into its neighbour, and none gets thinner the further off it is
// (each copy keeps as much leaf as the first one has). Colours are weighed by how much leaf there is
function stands(A, W, H, solid) {
  const D = new Uint8Array(W * H * 4), out = [], cell = CELL * W / WIDE; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = solid ? 1 : A[s + 3] / 255; for (let k = 0; k < 3; k++) D[d + k] = A[s + k] * a; D[d + 3] = solid ? 255 : A[s + 3]; } out.push({ data: D, width: W, height: H });
  const cols = COLS.map(c => c * W / WIDE), full = []; let P = D, w = W, h = H;
  const share = (Q, w, h, i, r, t) => { const f = w / W, x0 = Math.round(cols[i] * f), x1 = Math.round(cols[i + 1] * f), n = Math.round(cell * f); let s = 0; for (let y = r * n; y < (r + 1) * n; y++) for (let x = x0; x < x1; x++) if (Q[(y * w + x) * 4 + 3] >= t) s++; return s / ((x1 - x0) * n); };
  if (!solid) for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) full.push(share(D, W, H, i, r, 118));
  while (w * CELL / WIDE * (WIDE / W) > 0 && cell * w / W > 4) { const w2 = w >> 1, h2 = h >> 1, Q = new Uint8Array(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let k = 0; k < 4; k++) { const o = (y * 2 * w + x * 2) * 4 + k; Q[(y * w2 + x) * 4 + k] = (P[o] + P[o + 4] + P[o + w * 4] + P[o + w * 4 + 4] + 2) >> 2; }
    if (!solid) for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const want = full[r * 10 + i]; let lo = 8, hi = 118; for (let q = 0; q < 6; q++) { const m = (lo + hi) / 2; share(Q, w2, h2, i, r, m) > want ? lo = m : hi = m; } const g = 118 / ((lo + hi) / 2), f = w2 / W, x0 = Math.round(cols[i] * f), x1 = Math.round(cols[i + 1] * f), n = Math.round(cell * f); if (g > 1.01) for (let y = r * n; y < (r + 1) * n; y++) for (let x = x0; x < x1; x++) { const o = (y * w2 + x) * 4, a = Q[o + 3], b = Math.min(255, a * g); if (a) { for (let k = 0; k < 3; k++) Q[o + k] = Math.min(255, Q[o + k] * b / a); Q[o + 3] = b; } } }
    out.push({ data: Q, width: w2, height: h2 }); P = Q; w = w2; h = h2; }
  return out;
}
// (four grey pictures, two beside two, become the four colours of one)
function patch(A, H) { const n = H, D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = ((n - 1 - y) * n + x) * 4, a = (y * 2 * n + x) * 4, b = a + n * 4; D[d] = A[a]; D[d + 1] = A[a + 1]; D[d + 2] = A[b]; D[d + 3] = A[b + 1]; } return [{ data: D, width: n, height: n }]; }
const WAYS = { stands: ({ data, width, height }, { solid = false }) => stands(data, width, height, solid), patch: ({ data, height }) => patch(data, height), whole: ({ data, width, height }) => [{ data: upright(data, width, height), width, height }] };
export const fromFile = async (blob, kind, how) => WAYS[kind](await bare(blob), how);
