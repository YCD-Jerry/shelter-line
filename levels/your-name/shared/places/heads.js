// Their heads: the face as the film draws it (large eyes with a coloured iris, dark above and light below; a small nose; a
// narrow chin), painted on a smooth shape, and the hair in locks with the strands and the band of light painted on.
// duo.js puts them on the bodies.
//
//   head(b, K, 'her' | 'him')     then one of   tied  bob  long  his  (b, K)        b: an Ink, K: bones()
import * as THREE from 'three';
import { once, rng } from 'models/core.js';
import { SKIN, loft, limb, V, TAU } from './ink.js';

const M4 = THREE.Matrix4, mix = (a, b, t) => a + (b - a) * t, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// [its own colour, in the light]
export const SKIN_M = [0xeeb698, 0xffd3ae], SKIN_T = [0xe4a67c, 0xffc896], HAIR_M = [0x4c434a, 0x5a5052], HAIR_T = [0x57463e, 0x66554a], CORD = [0xc02c1e, 0xf2622e];
const UNDER = { her: [0xd59880, 0xe6ae96], him: [0xc4825f, 0xd8a07c] }, PIT = { her: [0xb87c68, 0xd49a80], him: [0xa8684a, 0xc98a66] };

// ---------------------------------------------------------------- the painted face: 16 cm across and high, 3.2 pixels to the millimetre
const PX = 512, MM = PX / 0.16;
// an eye, in millimetres from its middle, x outward: the edge of the upper lid, of the lower one; the iris [x, y, half its width, half its height]: narrow and tall, its top under the lid
const EYE = {
  her: { up: [[-16.4, -4.0], [-14.6, 4.4], [-8.6, 11.4], [0.4, 13.8], [9.4, 11.8], [15.8, 5.0], [18.4, -1.6]], low: [[15.6, -7.0], [9.4, -12.0], [0.4, -13.8], [-8.8, -12.0], [-14.4, -7.8]], iris: [-0.4, 0.4, 9.6, 14.0], tone: ['#38242a', '#66453f', '#a98374'], pupil: '#2a181a', lash: 4.2, fold: 4.4, brow: [[-18, 23.0], [-7, 27.0], [6, 26.6], [18, 21.4]], thick: 3.0, skin: '#e8a988', deep: '#c98a72', mouth: '#a5564c', blush: 0.16 },
  him: { up: [[-16.2, -3.4], [-14.6, 2.6], [-8.4, 7.8], [0.6, 10.0], [9.6, 9.0], [16.2, 4.0], [18.6, -1.6]], low: [[15.6, -6.0], [9.2, -9.8], [0.4, -11.0], [-8.6, -9.8], [-14.2, -6.8]], iris: [-0.4, 0.0, 8.6, 11.2], tone: ['#10151f', '#1f2b39', '#72899a'], pupil: '#10131c', lash: 4.5, fold: 4.0, brow: [[-20.0, 13.4], [-8, 17.4], [7, 20.4], [21, 16.8]], thick: 5.0, skin: '#d9976c', deep: '#b06f4c', mouth: '#8c4e3e', blush: 0.05 },
};
EYE.grown = { ...EYE.her, up: EYE.her.up.map(([x, y]) => [x, y * 0.90]), low: EYE.her.low.map(([x, y]) => [x, y * 0.87]), iris: [-0.4, 0.4, 9.0, 12.6], tone: ['#33211f', '#5f4238', '#ab8472'], thick: 3.2, blush: 0.10, brow: [[-18, 21.0], [-7, 24.6], [6, 24.0], [18, 19.0]] };
// where the eyes sit: [middle of each from the middle of the face, height], the mouth's height
const PLACE = { her: [0.0402, 0.0850], him: [0.0396, 0.0860], grown: [0.0400, 0.0880] }, LIPS = { her: 0.0285, him: 0.0290, grown: 0.0290 };
// what they feel. open: how far the lids are apart, low: how much the lower lid comes up, iris: its size, brow: [its inner end, its outer end] higher by so many mm, mouth: what it does, wet: tears; glare: how far the brow presses the inner half of the upper lid down
export const MOODS = {
  calm: {}, wide: { open: 1.20, iris: 0.86, brow: [4.5, 3.5], mouth: 'gasp' }, call: { open: 1.10, iris: 0.92, brow: [3.5, -1.0], mouth: 'call' }, smile: { open: 0.92, low: 2.0, brow: [2.0, 0.5], mouth: 'smile', blush: 2.0 },
  tears: { open: 0.94, low: 1.8, iris: 1.06, brow: [4.8, -2.2], mouth: 'tremble', wet: true, blush: 2.6 }, closed: { shut: true, brow: [0.5, -1.2] },
  shout: { open: 1.0, iris: 0.76, brow: [-11.5, 3.0], glare: 8.0, mouth: 'shout', blush: 2.2 },
};
// everything is drawn twice, once in its colours over skin and once in white over black: the second is how much of it covers
function paintFace(who, skin, mood) {
  const E = EYE[who], F = MOODS[mood], girl = who !== 'him', grown = who === 'grown', [cx, cy] = PLACE[who], ly = LIPS[who], [b0, b1] = F.brow || [0, 0], run = (mask) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const c = cv.getContext('2d', { willReadFrequently: true }), X = (x) => (x + 0.08) * MM, Y = (y) => PX - (y + 0.01) * MM, ink = (q) => mask ? '#fff' : q; c.fillStyle = mask ? '#000' : '#' + new THREE.Color(skin).getHexString(); c.fillRect(0, 0, PX, PX); c.lineCap = c.lineJoin = 'round';
    // a smooth line through points; a brush stroke is one drawn with a width that swells and ends in a point
    const curve = (P, n = 40) => { const C = new THREE.CatmullRomCurve3(P.map(([x, y]) => V(x, y, 0)), false, 'centripetal'); return Array.from({ length: n + 1 }, (_, i) => { const p = C.getPoint(i / n); return [p.x, p.y]; }); }, path = (P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); };
    const stroke = (P, w, q, swell = (t) => Math.pow(Math.sin(Math.PI * clamp(t, 0.02, 0.98)), 0.6), a = 1) => { const L = curve(P), A = [], B = []; L.forEach(([x, y], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w / 2 * swell(i / (L.length - 1)), nx = -(b[1] - a[1]) / l * k, ny = (b[0] - a[0]) / l * k; A.push([x + nx, y + ny]); B.unshift([x - nx, y - ny]); }); path([...A, ...B]); c.closePath(); c.globalAlpha = a; c.fillStyle = ink(q); c.fill(); c.globalAlpha = 1; };
    const fill = (P, q, a = 1) => { path(P); c.closePath(); c.globalAlpha = a; c.fillStyle = ink(q); c.fill(); c.globalAlpha = 1; }, on = (P, x, y) => P.map(([a, b]) => [x + a * 0.001, y + b * 0.001]);
    // a flush on the cheeks; what the nose throws
    const flush = E.blush * (F.blush || 1); for (const s of [1, -1]) { const g = c.createRadialGradient(X(s * 0.041), Y(0.066), 0, X(s * 0.041), Y(0.066), 0.016 * MM); g.addColorStop(0, mask ? `rgba(255,255,255,${flush})` : `rgba(240,132,112,${flush})`); g.addColorStop(1, mask ? 'rgba(255,255,255,0)' : 'rgba(240,132,112,0)'); c.fillStyle = g; c.fillRect(0, 0, PX, PX); if (F.wet) for (let i = 0; i < 4; i++) stroke([[s * (0.034 + i * 0.005), 0.0655], [s * (0.0370 + i * 0.005), 0.0700]], 0.0008, '#dc8674'); }
    // what the hair throws on the brow, one hard edge a little below its own
    { const H = FRINGE[who].edge.map(([x, y]) => [x * 0.001 + 0.0015, y * 0.001 - 0.0055]); fill([[-0.079, 0.149], ...H, [0.079, 0.149]], E.skin); }
    const ny = NOSE[girl ? 'her' : 'him']; fill(on(girl ? [[0.4, 7.0], [3.6, 0.0], [3.0, -2.6], [-1.6, -2.2]] : [[0.4, 13], [5.6, -0.6], [4.4, -4.0], [-2.0, -3.4]], 0, ny), E.deep, 0.85); stroke(on([[-2.6, -3.2], [0.8, -4.0], [3.6, -3.0]], 0, ny), 0.0010, E.deep);
    // the mouth
    const lip = (P, w, q = E.mouth, f) => stroke(on(P, 0, ly), w, q, f), under = (y, w = 4.5) => lip([[-w, y + 0.6], [0, y], [w, y + 0.6]], 0.0013, E.skin), wm = girl ? 1.0 : 1.2;
    const mouth = (top, low, teeth, tongue) => { const T = curve(on(top, 0, ly)), L = curve(on(low, 0, ly)); c.save(); path([...T, ...L]); c.closePath(); c.fillStyle = ink(tongue > 1 ? '#8a3029' : '#6a2622'); c.fill(); c.clip(); if (tongue) { c.beginPath(); c.ellipse(X(0), Y(ly + (low[Math.floor(low.length / 2)][1] - 0.6) * 0.001), (tongue > 1 ? 14 : 7) * wm * 0.001 * MM, (tongue > 1 ? 0.0125 : 0.0040) * MM, 0, 0, TAU); c.fillStyle = ink(tongue > 1 ? '#d2705c' : '#c26a5c'); c.fill(); } if (teeth) { path([...T, ...T.slice().reverse().map(([x, y]) => [x, y - teeth * 0.001])]); c.closePath(); c.fillStyle = ink('#f7f1ee'); c.fill(); } c.restore(); stroke(on(top, 0, ly), 0.0016, E.mouth); stroke(on(low, 0, ly), 0.0012, E.mouth); };
    if (F.mouth === 'gasp') { mouth([[-9.5 * wm, -0.6], [-4.6, 2.6], [0, 3.4], [4.6, 2.6], [9.5 * wm, -0.6]], [[9.5 * wm, -0.6], [5.6, -4.2], [0, -5.2], [-5.6, -4.2], [-9.5 * wm, -0.6]], 2.4); under(-10); }
    else if (F.mouth === 'call') { mouth([[-12.5 * wm, 1.0], [-7, 5.6], [0, 6.2], [7, 5.6], [12.5 * wm, 1.0]], [[12.5 * wm, 1.0], [11.5 * wm, -6.4], [6.5, -9.4], [0, -9.9], [-6.5, -9.4], [-11.5 * wm, -6.4], [-12.5 * wm, 1.0]], 3.6, true); under(-14.5, 6.5); }
    // shouting: the jaw as far down as it goes, both rows of teeth, the cheeks drawn into a fold on either side, two creases between the brows
    else if (F.mouth === 'shout') { const k = girl ? 1.22 : 1.30; mouth([[-15.5, 0.6], [-12.2, 7.4], [-4.5, 9.8], [0, 9.0], [4.5, 9.8], [12.2, 7.4], [15.5, 0.6]].map(([x, y]) => [x * k, y]), [[15.5, 0.6], [14.6, -9.6], [10.4, -18.0], [4.6, -21.4], [0, -21.8], [-4.6, -21.4], [-10.4, -18.0], [-14.6, -9.6], [-15.5, 0.6]].map(([x, y]) => [x * k, y]), 4.6, 2); under(-24.4, 5.5); for (const s of [1, -1]) { stroke(on([[s * 19.5, 19.0], [s * 25.0, 12.0], [s * 24.6, 2.0]], 0, ly), 0.0014, E.deep); stroke([[s * 0.0044, cy + 0.0170], [s * 0.0030, cy + 0.0125], [s * 0.0046, cy + 0.0085]], 0.0011, E.deep); } }
    else if (F.mouth === 'tremble') { mouth([[-10.5 * wm, 2.8], [-5.5, 0.6], [0, 1.0], [5.5, 0.6], [10.5 * wm, 2.8]], [[10.5 * wm, 2.8], [6, -2.0], [0, -3.4], [-6, -2.0], [-10.5 * wm, 2.8]], 2.0); under(-7.4); }
    else if (F.mouth === 'smile') { lip([[-14 * wm, 3.0], [-7.0, 0.1], [0, -0.7], [7.0, 0.1], [14 * wm, 3.0]], 0.0019); under(-7.2); }
    else { lip([[-13 * wm, 0.7], [-5.6, -0.1], [0, 0.4], [5.6, -0.1], [13 * wm, 0.7]], 0.0019); under(-7.6); }
    for (const s of [1, -1]) { const M = (P) => P.map(([x, y]) => [s * (cx + x * 0.001), cy + y * 0.001]), op = F.open || 1, U = E.up.map(([x, y], i) => [x, y > 0 ? Math.max(0.6, y * op - (F.glare || 0) * clamp((9 - x) / 24, 0, 1)) : y]), Lw = E.low.map(([x, y]) => [x, y + (F.low || 0) * (1 - (x / 15) ** 2) * 1.2 - (op > 1 ? 1 : 0)]);
      if (F.shut) {        // the lashes lie on the cheek: a line that hangs down, thicker outward
        const arc = [[-16.2, -1.0], [-9.4, -5.6], [0.6, -7.8], [10.4, -6.2], [18.4, -1.6]]; stroke(M(arc), E.lash * 0.00096, '#2a1a1c', (t) => 0.35 + 0.95 * Math.pow(t, 0.7) * (t > 0.9 ? Math.max(0.05, (1 - t) / 0.1) : 1)); for (const [x, y] of [[8, -7.0], [12.6, -5.4], [16.6, -2.8]]) stroke(M([[x, y], [x + 1.6, y - 1.6], [x + 3.6, y - 2.4]]), 0.0013, '#2a1a1c', (t) => 1 - t * 0.96); stroke(M([[-13.6, 5.0], [-5, 7.6], [5, 7.6], [15, 3.8]]), 0.0010, E.deep); if (F.wet) stroke(M([[11, -5], [12, -14], [11, -24]]), 0.0015, '#e6f2fa'); }
      else {
        stroke(M(U.slice(0, 6).map(([x, y], i) => [x + (i > 4 ? -1.5 : 0), y + E.fold - (i === 0 ? 1 : i > 4 ? 0.6 : 0)])), 0.0010, E.deep);        // (the fold of the lid)
        const up = curve(U), low = curve(Lw), [ix, iy, rx0, ry0] = E.iris, k = F.iris || 1, rx = rx0 * k, ry = ry0 * k, top = 1.5 * (op - 1) * 6; fill(M([...up, ...low]), '#fcfafb'); c.save(); path(M([...up, ...low])); c.closePath(); c.clip();
        const q = (x, y) => [X(s * (cx + (ix + x * rx * s) * 0.001)), Y(cy + (iy + top * 0.2 + y * ry) * 0.001)], disc = (kx, ky, col, dx = 0, dy = 0, a = 1) => { c.beginPath(); c.ellipse(...q(dx, dy), rx * kx * 0.001 * MM, ry * ky * 0.001 * MM, 0, 0, TAU); c.globalAlpha = mask ? 1 : a; c.fillStyle = mask ? '#fff' : col; c.fill(); c.globalAlpha = 1; };
        const g = c.createLinearGradient(0, q(0, 1)[1], 0, q(0, -1)[1]); g.addColorStop(0.10, E.tone[0]); g.addColorStop(0.60, E.tone[1]); g.addColorStop(1.0, E.tone[2]); disc(1, 1, E.tone[0]); disc(0.86, 0.92, g); disc(0.44, 0.52, E.pupil, 0, 0.08, 0.92); disc(0.50, 0.20, E.tone[2], 0, -0.66, 0.75);
        // the lid's shadow lies over the white and the top of the iris; one light in each eye, on the same side of both
        path(M([...up, ...up.slice().reverse().map(([x, y]) => [x, y - 3.6])])); c.closePath(); c.globalAlpha = mask ? 1 : 0.42; c.fillStyle = ink('#5d5068'); c.fill(); c.globalAlpha = 1;
        disc(0.42, 0.27, '#ffffff', 0.46, 0.40); if (F.wet) { disc(0.26, 0.16, '#ffffff', -0.40, -0.50); disc(0.16, 0.10, '#ffffff', 0.30, -0.66); path(M([...low, ...low.slice().reverse().map(([x, y]) => [x, y + 2.6])])); c.closePath(); c.globalAlpha = mask ? 1 : 0.85; c.fillStyle = ink('#eaf4fc'); c.fill(); c.globalAlpha = 1; } else disc(0.14, 0.09, '#ffffff', -0.42, -0.48, 0.85); c.restore();
        // the lashes: thin at the nose, thick over the iris and outward, bent down past the corner
        const L = E.lash * 0.001, end = U[6]; stroke(M([...U, [end[0] + 1.4, end[1] - 2.2]]), L, '#2a1a1c', (t) => 0.34 + 0.86 * Math.pow(Math.min(1, t * 1.3), 0.9) * (t > 0.86 ? Math.max(0.02, (1 - t) / 0.14) : 1)); if (girl) { stroke(M([[9.6, U[4][1] - 0.6], [13.4, U[4][1] - 1.6], [17.0, U[4][1] - 0.2]]), 0.0018, '#2a1a1c', (t) => 1 - t * 0.96); stroke(M([[12.8, U[5][1] + 0.2], [16.0, U[5][1] - 1.4], [19.0, U[5][1] - 1.4]]), 0.0017, '#2a1a1c', (t) => 1 - t * 0.96); }
        stroke(M(Lw.slice(0, 4)), girl ? 0.0012 : 0.0011, girl ? '#8a5a50' : '#7a4c3c', (t) => 1.15 - t);
        if (F.wet) { stroke(M([[9.0, -11.0], [10.6, -17], [10.2, -26], [7.6, -36]]), 0.0015, '#e2f0fa', (t) => 0.45 + 0.55 * t); fill(M(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [7.4 + Math.cos(a) * 1.2, -37.0 + Math.sin(a) * 1.9]; })), '#f2f9ff'); } }
      stroke(M(E.brow.map(([x, y], i) => [x, y + mix(b0, b1, i / 3)])), E.thick * (F.glare ? 1.35 : 1) * 0.001, girl ? '#43302f' : '#3c2a24', girl ? undefined : (t) => t < 0.72 ? 0.80 + 0.28 * t : (1 - t) * 3.58); }
    return c.getImageData(0, 0, PX, PX).data; };
  const a = run(false), m = run(true), d = new Uint8Array(PX * PX * 4); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const i = (y * PX + x) * 4, o = ((PX - 1 - y) * PX + x) * 4; d[o] = a[i]; d[o + 1] = a[i + 1]; d[o + 2] = a[i + 2]; d[o + 3] = m[i]; }
  return texture(d, PX, PX, THREE.SRGBColorSpace);
}
function texture(d, w, h, space, wrap = THREE.ClampToEdgeWrapping) { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapS = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (space) t.colorSpace = space; t.needsUpdate = true; return t; }
// hair: from the crown (top) down; it repeats sideways. R: the dark between strands, G: the band of light, B: how far each strand shifts the edge of the light
const hairTex = () => once('duo hair', () => {
  const W = 512, H = 256, r = rng(12), layer = (n, f) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { const [x, y0, y1, w, k, bend] = f(i); for (const o of [-W, 0, W]) { c.beginPath(); c.moveTo(x + o, y0); c.quadraticCurveTo(x + o + w + bend, (y0 + y1) / 2, x + o + bend, y1); c.quadraticCurveTo(x + o - w + bend, (y0 + y1) / 2, x + o, y0); c.fillStyle = `rgba(255,255,255,${k})`; c.fill(); } } return c.getImageData(0, 0, W, H).data; };
  const dark = layer(30, () => { const y = 20 + r() * H * 0.8, l = 40 + 110 * r() * r(); return [r() * W, y, y + l, 1.0 + 1.5 * r(), 0.45 + 0.4 * r(), (r() - 0.5) * 7]; });
  const light = layer(7, (i) => { const y = 40 + [4, 0, 9, 3, 12, 6, 1][i]; return [([0.05, 0.13, 0.31, 0.47, 0.55, 0.74, 0.90][i]) * W, y, y + [13, 9, 15, 12, 8, 14, 9][i], [8, 6, 9, 8, 5, 9, 6][i], 1, (r() - 0.5) * 3]; });
  const step = layer(110, () => { const y = r() * H * 1.2 - 50; return [r() * W, y, y + 60 + 130 * r(), 5 + 10 * r(), 0.4 + 0.6 * r(), (r() - 0.5) * 6]; }), d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4; d[o] = dark[i]; d[o + 1] = light[i]; d[o + 2] = step[i]; d[o + 3] = 255; }
  return texture(d, W, H, null, THREE.RepeatWrapping);
});
// what they are drawn with: the ink of ink.js, with the two pictures laid over it (in the evening light hair stays dark: it does not turn red). aTex: where in the picture, and which: 1 the face, 2 the hair
// back: the light stays behind them (a room with the sun in its windows): they are in shade, with a bright edge
export const skinOf = (who, mood = 'calm', back = false) => once(`duo ${who} ${mood}${back ? ' back' : ''}`, () => SKIN(`duo ${who} ${mood}${back ? ' back' : ''}`, { program: back ? 'duo back' : 'duo', front: back ? -0.70 : 0.42, uniforms: { uFace: { value: paintFace(who, (who !== 'him' ? SKIN_M : SKIN_T)[0], mood) }, uHair: { value: hairTex() } }, head: '\nattribute vec3 aTex; varying vec3 vTex;', begin: ' vTex = aTex;', decl: '\nvarying vec3 vTex; uniform sampler2D uFace, uHair;',
  // a face has no shadow under the eyes or the nose: it is lit from the side alone, one clean edge from the brow to the chin
  bias: `{ float fa_ = step(0.25, vTex.z) * step(vTex.z, 1.5); vec3 f_ = normalize(vec3(l_.x, l_.y * 0.15, ${back ? 'l_.z' : 'max(l_.z, -0.2) + 0.10'})); d_ = mix(d_, dot(n_, f_), fa_); } vec4 hr_ = texture2D(uHair, vTex.xy) * step(1.5, vTex.z), fc_ = texture2D(uFace, vTex.xy) * step(0.5, vTex.z) * step(vTex.z, 1.5); d_ += (hr_.b - 0.4) * 0.15 * step(1.5, vTex.z) * smoothstep(0.97, 0.84, vTex.y);${back ? ' d_ -= 0.24;' : ''}`,
  colour: `own_ = mix(own_ * (1.0 - 0.34 * hr_.r), vLit * 1.7 + 0.05, hr_.g * 0.8); lit_ = mix(lit_ * (1.0 - 0.26 * hr_.r), vLit * 1.8 + 0.06, hr_.g * 0.8); own_ = mix(own_, fc_.rgb, fc_.a); lit_ = mix(lit_, fc_.rgb * 1.04, fc_.a);${back ? ' own_ *= vec3(0.86, 0.85, 0.96);' : ''} { float ev_ = warm_ * step(1.5, vTex.z); own_ *= mix(vec3(1.0), vec3(0.62, 0.78, 1.0), ev_); lit_ *= mix(vec3(1.0), vec3(0.50, 0.62, 0.95), ev_); }` }));

// ---------------------------------------------------------------- the shape. In its own frame: the chin at 0, the crown at 0.21, z forward from the ears
// [height, front, back, half its width, where it is widest, how square its front is]
const NOSE = { her: 0.0620, him: 0.0600 };
const FACES = {
  her: [[-0.0066, 0.0500, 0.0470, 0.0004, 0.048, 2], [-0.0058, 0.0560, 0.038, 0.0095, 0.047, 2.1], [-0.0010, 0.0626, 0.026, 0.0185, 0.044, 2.2], [0.008, 0.0668, 0.009, 0.0318, 0.036, 2.3], [0.020, 0.0676, -0.011, 0.0468, 0.024, 2.4], [0.034, 0.0694, -0.032, 0.0575, 0.010, 2.6], [0.050, 0.0708, -0.056, 0.0655, 0.000, 2.8], [0.068, 0.0722, -0.078, 0.0692, -0.006, 3.0], [0.088, 0.0700, -0.091, 0.0702, -0.010, 3.0], [0.108, 0.0738, -0.097, 0.0715, -0.012, 2.7], [0.130, 0.0775, -0.099, 0.0725, -0.012, 2.4], [0.155, 0.0735, -0.095, 0.0710, -0.012, 2.2], [0.178, 0.0580, -0.078, 0.0580, -0.012, 2], [0.196, 0.0300, -0.046, 0.0330, -0.010, 2], [0.2035, 0.002, -0.014, 0.004, -0.008, 2]],
  him: [[-0.0080, 0.0500, 0.0470, 0.0004, 0.048, 2.2], [-0.0070, 0.0570, 0.037, 0.0115, 0.047, 2.3], [-0.002, 0.0640, 0.024, 0.0200, 0.043, 2.3], [0.008, 0.0684, 0.007, 0.0330, 0.034, 2.3], [0.020, 0.0690, -0.013, 0.0480, 0.022, 2.4], [0.034, 0.0704, -0.034, 0.0570, 0.008, 2.6], [0.050, 0.0716, -0.058, 0.0640, 0.000, 2.8], [0.068, 0.0732, -0.080, 0.0682, -0.006, 2.9], [0.088, 0.0702, -0.092, 0.0694, -0.010, 3.0], [0.108, 0.0760, -0.098, 0.0710, -0.012, 2.7], [0.130, 0.0785, -0.100, 0.0730, -0.012, 2.4], [0.155, 0.0735, -0.096, 0.0710, -0.012, 2.2], [0.178, 0.0580, -0.079, 0.0575, -0.012, 2], [0.196, 0.0300, -0.046, 0.0330, -0.010, 2], [0.2035, 0.002, -0.014, 0.004, -0.008, 2]],
};
// grown up: less of a child's cheek
FACES.grown = FACES.her.map(([y, f, k, w, z, e]) => [y, f, k, w * mix(0.91, 1, S(0.02, 0.075, y)), z, e]);
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pw = (t, e) => Math.sign(t) * Math.pow(Math.abs(t), e);
function shape(who) {
  const T = FACES[who], n = T.length - 1, girl = who !== 'him', far = girl ? 0.0124 : 0.0168, tip = NOSE[girl ? 'her' : 'him'], lip = 0.0365 - LIPS[who];
  return (u, v) => { const t = clamp(v) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, [y, zf, zb, w, zc, e] = [0, 1, 2, 3, 4, 5].map(k => spline(T[Math.max(0, i - 1)][k], T[i][k], T[i + 1][k], T[Math.min(n, i + 2)][k], f)), th = u * TAU, sn = Math.sin(th), k = sn > 0 ? 2 / e : 1, p = V(Math.max(0, w) * pw(Math.cos(th), k), y, zc + (sn > 0 ? (zf - zc) : (zc - zb)) * pw(sn, k));
    if (sn > 0) { const front = S(0.02, 0.055, p.z), up = clamp((0.105 - y) / (0.105 - tip)), nose = far * (y > tip ? Math.pow(up, 1.35) : S(tip - 0.0075, tip, y)) * Math.exp(-((p.x / mix(0.0060, 0.0092, up)) ** 2)), lips = Math.exp(-((p.x / 0.013) ** 2)) * (0.0020 * Math.exp(-(((y - 0.0415 + lip) / 0.0042) ** 2)) + 0.0019 * Math.exp(-(((y - 0.0315 + lip) / 0.0042) ** 2)) - 0.0010 * Math.exp(-(((y - 0.0365 + lip) / 0.0020) ** 2))); p.z += front * (nose + lips); }
    return p; };
}
// how far round for a step of the mesh: the front has most of them
const turn = (t) => { const q = ((t - 0.25 + 0.5) % 1 + 1) % 1 - 0.5, a = Math.abs(q) * 2; return 0.25 + Math.sign(q) * 0.5 * (0.42 * a + 0.58 * Math.pow(a, 2.3)); };
export function head(b, K, who, o) { b.as('skull', () => skull(b, K, who, o)); b.as('neck', () => neck(b, K, who)); b.as('skull', () => ears(b, K, who)); }
function skull(b, K, who, { lips } = {}) {
  const col = K.D.skin, at = shape(who), f = (u, v) => at(u, v).applyMatrix4(K.skull), mid = V(0, 0.085, -0.03).applyMatrix4(K.skull), face = (u, v) => { const p = at(turn(u), v); return p.z > 0.0 ? [p.x / 0.16 + 0.5, (p.y + 0.01) / 0.16, 1] : [0.02, 0.02, 0]; };
  const ball = (t, v) => { const q = Math.floor(t); return f(turn(t - q) + q, v); }; b.surf(ball, 36, 20, { col, mid, soft: 0.66, tex: face, v1: 0.74 }); b.surf(ball, 24, 4, { col, mid, soft: 0.66, v0: 0.74, line: false });
  if (lips) { const l = LIPS[who]; for (const [y, w, x] of [[l + 0.0016, 0.0034, 0.0112], [l - 0.0024, 0.0044, 0.0090]]) { const P = (u) => { const q = (u - 0.5) * 2 * x; return [q, y - 0.0016 * (y > l ? 1 - Math.abs(u - 0.5) * 2 : -Math.abs(u - 0.5) * 2)]; }, on = (px, py) => { const v = vOf(FACES[who], py); let a = 0.25; for (let i = 0; i < 6; i++) { const p = at(a, v); a += (p.x - px) * 2.2; } return at(a, v).add(V(0, 0, 0.0010)).applyMatrix4(K.skull); }; b.surf((u, v) => { const [px, py] = P(u), k = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7); return on(px, py + (v - 0.5) * w * k); }, 8, 2, { col: lips, wrap: false, line: false, out: V(0, 0, 1).transformDirection(K.skull) }); } }
}
// short, it leans forward out of the collar; the chin's shadow on the upper part of it
function neck(b, K, who) {
  const col = K.D.skin, q = K.D.neckR, girl = who !== 'him', nb = V(0, K.D.neck - 0.045, girl ? -0.010 : -0.006).applyMatrix4(K.chest), nt = V(0, 0.050, -0.027).applyMatrix4(K.skull), dark = UNDER[girl ? 'her' : 'him']; b.surf(limb([nb, nb.clone().lerp(nt, 0.4), nt], [[0, q * 1.22, q * 1.30], [0.22, q * 1.10, q * 1.16], [0.5, q, q * 1.04], [1, q * 1.06]], V(0, 0, 1).transformDirection(K.chest), 8), 16, 9, { col: (u, v) => v > 0.14 + 0.08 * Math.sin(u * TAU) ? dark : col });
}
// a rim, the fold under it and the hollow, each with its own hard edge. In millimetres [toward the face, up] from its middle
function ears(b, K, who) {
  const col = K.D.skin, girl = who !== 'him', big = girl ? 0.86 : 0.98, pit_ = PIT[girl ? 'her' : 'him'], ring = (P) => { const C = new THREE.CatmullRomCurve3(P.map(([z, y]) => V(0, y, z)), true, 'centripetal'); return (u) => { const p = C.getPoint(((u % 1) + 1) % 1); return [p.z, p.y]; }; };
  const RIM = ring([[8, 8], [6, 19], [0, 26], [-9, 26.5], [-15.5, 20], [-17, 9], [-14, -4], [-8.5, -15], [-2.5, -23], [3.5, -23], [6.5, -15], [7, -4]]), HOLLOW = ring([[4.4, 7.6], [0, 3.6], [-3.4, -4.4], [-2.2, -11.6], [0.8, -16.4], [3.4, -15.4], [2.8, -9.8], [4.6, -5.5], [6.6, -1.6], [6.6, 3.6]]);
  for (const s of [1, -1]) { const o = V(s, 0, 0).transformDirection(K.skull), at = (z, y, lift = 0) => V(s * ((girl ? 0.0668 : 0.0664) + 0.00034 * (8 - z) * big + lift), 0.080 + y * 0.001 * big, -0.021 + z * 0.001 * big).applyMatrix4(K.skull), to = (R, cz, cy) => (u, v) => { const [z, y] = R(u); return [mix(cz, z, v), mix(cy, y, v)]; }, disc = to(RIM, -3, 2), pit = to(HOLLOW, 1.5, -4);
    b.surf((u, v) => at(...disc(u, v), 0.0016 * Math.sin(Math.PI * Math.min(1, v * 0.9))), 22, 3, { col, out: o }); b.surf((u, v) => { const [z, y] = disc(u, 1 - 0.30 * v); return at(z, y, -0.0125 * v); }, 22, 1, { col, out: o.clone().negate() });
    b.surf((u, v) => at(...pit(u, v), 0.0026), 16, 1, { col: pit_, out: o, line: false }); b.line((u, v) => at(mix(8, -17, v), mix(-23, 26, u), 0.0012), [[0.62, 0.10], [0.75, 0.24], [0.79, 0.44], [0.70, 0.62], [0.50, 0.66]], 0.0050, { col: pit_, n: 14 }); }
}

// ---------------------------------------------------------------- hair
export const HAIR = [[-0.05, 0.030, -0.074, 0.068], [0, 0.048, -0.087, 0.077], [0.05, 0.068, -0.103, 0.0840], [0.10, 0.0790, -0.113, 0.0885], [0.145, 0.0845, -0.115, 0.0900], [0.180, 0.0795, -0.104, 0.0825], [0.205, 0.0590, -0.078, 0.0620], [0.2205, 0.0230, -0.040, 0.0310], [0.2245, -0.004, -0.012, 0.004]];
const HAIR_HIM = HAIR.map(([y, f, k, w]) => [y, f + 0.003 * S(0.05, 0.12, y) * (1 - S(0.19, 0.22, y)), k - 0.006 * S(0.02, 0.1, y) * (1 - S(0.19, 0.22, y)), w]);
// tuck: behind the ears it lies close to the head
const slices = (T, m) => { const f = loft(T.map(([y, f, k, w]) => ({ c: V(0, y, (f + k) / 2), x: V(w, 0, 0), z: V(0, 0, (f - k) / 2), e: 2.12 }))); return (u, v) => { const p = f(u, v), d = Math.abs(((u - 0.25 + 1.5) % 1) - 0.5), k = 1 - 0.20 * S(0.225, 0.262, d) * (1 - S(0.315, 0.40, d)) * (1 - S(0.095, 0.125, p.y)); p.x *= k; return p.applyMatrix4(m); }; };
const vOf = (T, y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; return (i + (y - T[i][0]) / (T[i + 1][0] - T[i][0])) / (T.length - 1); };
// the lower edge of the hair, all round: [how far from the middle of the face (0..0.5 of a turn), height]
const edge = (P) => (u) => { const d = Math.abs(((u - 0.25 + 1.5) % 1) - 0.5); let i = 0; while (i < P.length - 2 && P[i + 1][0] < d) i++; return mix(P[i][1], P[i + 1][1], S(P[i][0], P[i + 1][0], d)); };
// a sheet over the skull from `low(u)` (a height) to the crown, and locks laid along it: [[u, y], ...] with how far each point stands off
function mane(b, K, col, low, { sway = 0, form = HAIR } = {}) {
  const f = slices(form, K.skull), v = (y) => vOf(form, y), inv = K.skull.clone().invert(), mid = V(0, 0.09, -0.012).applyMatrix4(K.skull), sheet = (u, t) => f(u, mix(v(low(u)), 1, t));
  // where a point of the hair lies in the picture of it: round the head, and from the crown down (0.36 m to the bottom)
  const down = (p) => { const y = p.y - 0.10, R = Math.hypot(p.x, p.z + 0.012), a = Math.atan2(R, y); return y > 0 ? a / (Math.PI / 2) * 0.13 : 0.13 - y; }, spot = (p, near) => { const q = p.clone().applyMatrix4(inv); let a = Math.atan2(q.x, q.z + 0.012) / TAU; if (near !== undefined) a = near + ((a - near + 1.5) % 1 - 0.5); return [a * 3, 1 - clamp(down(q) / 0.42, 0, 0.995), 2]; };
  b.surf(sheet, 32, 9, { col, mid, soft: 0.5, tex: (u, t, p) => { const q = spot(p); return [(0.25 - u) * 3, q[1], 2]; } });
  const lockTex = (P) => { const c = P[1].clone().applyMatrix4(inv), a = Math.atan2(c.x, c.z + 0.012) / TAU; return (u, t, p) => spot(p, a); };
  const free = (P, w, o = {}) => b.lock(P, w, o.thick || w * 0.42, o.up || P[1].clone().sub(mid).normalize(), { col, sway: o.sway ?? sway, phase: o.phase || 0, start: o.start ?? 0.6, n: o.n || 6, fat: o.fat ?? 0.35, mid, soft: o.soft ?? 0.75, line: !!o.edge, edge: o.edge, tex: lockTex(P) });
  const lay = (pts, w, o = {}) => { const P = pts.map(([u, y, off = 0], i) => { if (!i) off = Math.min(off, -0.011); const p = f(u, Math.max(0, v(y))), n = p.clone().sub(mid).normalize(); if (y < -0.05) p.addScaledVector(V(0, 1, 0).transformDirection(K.skull), y + 0.05); return p.addScaledVector(n, off); }); P.forEach((q, i) => q.addScaledVector(K.wind, (i / (P.length - 1)) ** 2 * clamp((0.13 - pts[i][1]) * 7))); free(P, w, o); };
  // single hairs that have come loose
  const loose = (list, w = 0.0030) => { for (const P of list) free(P, w, { thick: w * 0.7, start: 0.8, fat: 0.3, n: 5, sway: 0.012, phase: P[0].x * 90 }); };
  return { K, f, v, lay, mid, free, loose, to: (x, y, z) => V(x, y, z).applyMatrix4(K.skull), spot };
}
// The hair over the brow is cut out of one sheet, the way it is drawn: its edge runs through these points (millimetres from the
// middle of the face as one looks at it, and above the chin), a tip, the notch beside it, the next tip; skin shows in the notches.
// Every strand runs from the parting to its place on the edge
const FRINGE = {
  her: { part: -34, hold: 0.30, edge: [[-70, 92], [-60, 122], [-50, 112], [-41, 138], [-24, 120], [-13, 103], [-12, 119], [0, 108], [11, 100], [12.5, 117], [23, 108], [34, 97], [35.5, 114], [46, 102], [56, 88], [58, 106], [70, 74]] },
  grown: { part: -28, hold: 0.22, edge: [[-74, 34], [-66, 74], [-60, 100], [-49, 130], [-30, 166], [-21, 146], [-6, 126], [15, 108], [16, 121], [27, 110], [37, 97], [38.5, 113], [47, 98], [54, 80], [56, 102], [64, 80], [70, 48]] },
  him: { part: -4, hold: 0.55, edge: [[-74, 80], [-62, 116], [-54, 101], [-44, 134], [-34, 118], [-26, 105], [-22, 124], [-12, 104], [-3, 84], [4, 112], [15, 98], [19, 122], [26, 114], [33, 106], [38, 137], [52, 100], [60, 118], [73, 82]] },
};
const BROW = {        // and on top of it a few thin locks by themselves: [root (part of a turn, 0.25 the middle, less is her left), its height, tip, its height, width, how far it stands off]
  her: [[0.318, 0.200, 0.238, 0.110, 0.013, 0.004], [0.300, 0.202, 0.166, 0.104, 0.014, 0.004], [0.350, 0.194, 0.372, 0.104, 0.014, 0.003]],
  grown: [[0.318, 0.200, 0.200, 0.106, 0.014, 0.004], [0.306, 0.200, 0.262, 0.134, 0.007, 0.003], [0.330, 0.198, 0.366, 0.096, 0.012, 0.003]],
  him: [[0.272, 0.206, 0.282, 0.106, 0.018, 0.005], [0.228, 0.206, 0.214, 0.102, 0.018, 0.005], [0.300, 0.204, 0.336, 0.110, 0.018, 0.004]],
};
function fringe(b, h, r, who, col) {
  const { part, hold, edge: E } = FRINGE[who], turn = ([x]) => 0.25 - Math.asin(clamp(x / 0.0885 / 1000, -0.97, 0.97)) / TAU, P = E.map(e => [turn(e), e[1] / 1000]), u0 = turn([part]), n = E.length - 1, K = 3;
  // how much a place on the edge is a tip (1) or a notch (0): tips stand off a little, notches lie on the skin
  const tip = E.map((e, i) => { const a = E[Math.max(0, i - 1)][1], c = E[Math.min(n, i + 1)][1]; return e[1] <= a && e[1] <= c ? 1 : e[1] >= a && e[1] >= c ? 0 : 0.6; });
  const at = (u, v) => { const t = clamp(u) * n, i = Math.min(n - 1, Math.floor(t)), g = t - i, eu = mix(P[i][0], P[i + 1][0], g), ey = mix(P[i][1], P[i + 1][1], g), k = mix(tip[i], tip[i + 1], g), side = mix(hold, 0.9, S(0.085, 0.165, Math.abs(eu - 0.25))), uu = mix(mix(u0, eu, side), eu, 1 - Math.pow(1 - clamp(v), 1.7)), y = mix(0.207, ey, v), p = h.f(uu, h.v(y)), d = p.clone().sub(h.mid).normalize(); return p.addScaledVector(d, mix(-0.009, 0.001, S(0, 0.22, v)) + 0.0035 * Math.sin(Math.PI * Math.min(1, v * 0.8)) + (k - 0.5) * 0.0045 * v); };
  b.surf(at, n * K, 7, { col, wrap: false, out: V(0, 0.2, 1).transformDirection(h.K.skull), mid: h.mid, soft: 0.6, edge: 0x1c181a, tex: (u, v, p) => { const q = h.spot(p), t = clamp(u) * n, i = Math.min(n - 1, Math.floor(t)); return [(0.25 - mix(P[i][0], P[i + 1][0], t - i)) * 3, q[1], 2]; } });
  for (const [u0, y0, u1, y1, w, off] of BROW[who]) { const at = (t, o, k = t) => [mix(u0, u1, k), mix(y0, y1, t), o]; h.lay([at(0, -0.012), at(0.30, 0.003 + off, 0.16), at(0.68, 0.005 + off * 1.3, 0.56), at(1, 0.003 + off * 1.5)], w, { sway: 0.004, phase: r() * 6, start: 0.6, fat: 0.55, thick: w * 0.3, n: 9 }); }
}
// a ribbon of cord along points of the head's own frame
const cordOf = (b, K, h, back = V(0, 0, -1)) => (pts, w = 0.0045, sway = 0, ph = 0, n = 12) => b.surf(limb(pts.map((p, i) => h.to(...p).addScaledVector(K.wind, sway ? (i / (pts.length - 1)) ** 1.5 * 1.25 : 0)), [[0, w], [1, w]], back, 18), 5, n, { col: CORD, sway: sway ? (u, v) => sway * v * v : null, phase: ph });

// on bones (rig.js) it goes with the head; what hangs and swings from it has a name of its own
const onHead = (f) => (b, K, ...a) => b.as('skull', () => f(b, K, ...a));

// the ends of the cord round her hair: light, but they hang and stream behind her, they don't stand up when she comes down on her foot
export const CORDS = { stiff: 9, down: 0.65, air: 3, damp: 6 };
// school: a fringe, a long lock before each ear, everything else drawn back in braids to a knot with the red cord round it
export const tied = onHead((b, K) => {
  const r = rng(4), h = mane(b, K, HAIR_M, edge([[0, 0.158], [0.095, 0.150], [0.140, 0.100], [0.190, 0.100], [0.225, 0.112], [0.262, 0.104], [0.300, 0.050], [0.40, 0.040], [0.5, 0.036]])), T = h.to;
  fringe(b, h, r, 'her', HAIR_M);
  // before each ear a long lock, straight and pointed, down past the chin; a strand over the top of the ear; short ends that stand out
  for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.160), 0.190, -0.004], [u(0.184), 0.135, 0.001], [u(0.192), 0.070, 0.002], [u(0.188), 0.010, 0.001], [u(0.174), -0.040, 0.000]], 0.046, { thick: 0.011, sway: 0.010, phase: s, start: 0.8, fat: 0.80, n: 10 }); h.lay([[u(0.175), 0.18, -0.003], [u(0.186), 0.12, 0.003], [u(0.180), 0.05, 0.006], [u(0.168), -0.014, 0.006]], 0.016, { sway: 0.010, phase: s + 1, fat: 0.5 });
    h.lay([[u(0.190), 0.168, -0.004], [u(0.236), 0.132, 0.004], [u(0.290), 0.108, 0.010], [u(0.350), 0.098, 0.004]], 0.040, { start: 0.6, fat: 0.5, n: 8 }); h.lay([[u(0.300), 0.120, 0.000], [u(0.318), 0.085, 0.006], [u(0.322), 0.050, 0.010], [u(0.310), 0.022, 0.022]], 0.020, { sway: 0.006, phase: s * 2, fat: 0.45 }); }
  // drawn back to the knot in smooth strands
  for (let i = 0; i < 11; i++) { const a = (i - 5) / 5; h.lay([[0.75 + a * 0.32, 0.205 - Math.abs(a) * 0.05, 0.001], [0.75 + a * 0.23, 0.192 - Math.abs(a) * 0.062, 0.004], [0.75 + a * 0.11, 0.172 - Math.abs(a) * 0.050, 0.006], [0.75 + a * 0.02, 0.148, 0.004]], 0.027, { start: 0.4, fat: 0.4 }); }
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) h.lay([[0.75 + s * 0.13, 0.046 + i * 0.016, 0.0], [0.75 + s * 0.09, 0.058 + i * 0.012, 0.004], [0.75 + s * 0.02, 0.080, 0.006]], 0.034, { start: 0.5 });
  // the braid from each side, wound into two coils low at the back
  const ball = (c, a, k = [1, 0.92, 0.85], tex = 0) => b.surf((u, v) => { const th = u * TAU, ph = v * Math.PI; return V(Math.sin(ph) * Math.cos(th) * k[0], Math.cos(ph) * k[1], Math.sin(ph) * Math.sin(th) * k[2]).multiplyScalar(a).transformDirection(K.skull).multiplyScalar(a * Math.hypot(Math.sin(ph) * Math.cos(th) * k[0], Math.cos(ph) * k[1], Math.sin(ph) * Math.sin(th) * k[2])).add(c); }, 9, 6, { col: HAIR_M, edge: 0x1c181a, mid: c.clone().lerp(h.mid, 0.4), soft: 0.5, tex: (u, v) => [u * 0.7 + tex, 0.42 - 0.2 * v, 2] });
  for (const s of [1, -1]) { const C = new THREE.CatmullRomCurve3([T(s * 0.080, 0.128, -0.036), T(s * 0.078, 0.108, -0.070), T(s * 0.064, 0.080, -0.100), T(s * 0.036, 0.056, -0.114), T(s * 0.006, 0.062, -0.120)]); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; ball(C.getPoint(t), mix(0.0165, 0.0225, t), [1, 0.9, 0.85], i * 0.13); } }
  ball(T(0, 0.092, -0.114), 0.034, [1.15, 1, 0.8], 0.3); ball(T(0, 0.146, -0.110), 0.027, [1, 1, 0.9], 0.6);
  // the tail: broad pointed leaves, up and back
  const root = T(0, 0.146, -0.118), up = V(0, 1, 0.2).transformDirection(K.skull), leaf = ([x, y, z, w]) => { const e = T(x, y, z), d = e.clone().sub(root), m = root.clone().addScaledVector(d, 0.52).addScaledVector(up, 0.014), c = r(), out = d.clone().cross(V(1, 0, 0).transformDirection(K.skull)).normalize().addScaledVector(V(1, 0, 0).transformDirection(K.skull), x * 9); b.lock([root.clone().addScaledVector(d, 0.02), m, e], w, w * 0.72, out.normalize(), { col: HAIR_M, sway: 0.010, phase: r() * 6, start: 0.45, fat: 0.52, mid: h.mid, soft: 0.6, edge: 0x1c181a, n: 7, tex: (u, v) => [c + u * 0.10, 0.52 - 0.16 * v, 2] }); };
  [[0.000, 0.226, -0.166, 0.046], [-0.036, 0.216, -0.182, 0.044], [0.034, 0.212, -0.184, 0.044], [-0.052, 0.182, -0.190, 0.040], [0.052, 0.176, -0.192, 0.040], [0.004, 0.194, -0.210, 0.048], [-0.032, 0.156, -0.208, 0.040], [0.034, 0.148, -0.206, 0.040], [-0.060, 0.150, -0.178, 0.030], [0.012, 0.236, -0.150, 0.026]].forEach(leaf);
  // short hairs at the nape and the temples
  h.loose([[T(0.024, 0.040, -0.088), T(0.030, 0.012, -0.090), T(0.036, -0.020, -0.084)], [T(-0.020, 0.040, -0.090), T(-0.024, 0.010, -0.094), T(-0.020, -0.018, -0.090)], [T(0.004, 0.038, -0.092), T(0.002, 0.012, -0.098), T(0.008, -0.010, -0.098)], [T(0.070, 0.120, 0.004), T(0.079, 0.078, 0.000), T(0.077, 0.036, 0.006)], [T(-0.070, 0.120, 0.004), T(-0.079, 0.080, 0.002), T(-0.080, 0.040, 0.012)]]);
  // the cord: twice round the knot, one loop at each side, two ends with their little tassels
  const cord = cordOf(b, K, h); for (const k of [0, 1]) cord(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * TAU; return [0.0275 * Math.cos(t), 0.150 + 0.0265 * Math.sin(t) + k * 0.007, -0.126 + 0.006 * Math.sin(t) - k * 0.004]; }), 0.0042); for (const s of [1, -1]) cord([[s * 0.010, 0.172, -0.136], [s * 0.036, 0.168, -0.144], [s * 0.046, 0.146, -0.150], [s * 0.034, 0.128, -0.146], [s * 0.012, 0.130, -0.140]], 0.0042);
  for (const [s, L, ph] of [[-1, 0.150, 0.4], [1, 0.128, 2.1]]) { const e = [s * 0.066, 0.146 - L, -0.168], P = [[s * 0.012, 0.128, -0.142], [s * 0.034, 0.108, -0.164], [s * 0.054, 0.078, -0.172], [s * 0.060, 0.044, -0.166], e], c = T(...e).addScaledVector(K.wind, 1.25); b.as(s > 0 ? 'cordL' : 'cordR', () => { cord(P, 0.0036, 0.022, ph); b.surf((u, v) => { const th = u * TAU, p = v * Math.PI, k = Math.sin(p) * (v > 0.6 ? 1 - 0.75 * (v - 0.6) / 0.4 : 1); return c.clone().add(V(k * Math.cos(th) * 0.0110, Math.cos(p) * 0.0145 - 0.011, k * Math.sin(th) * 0.0110)); }, 8, 7, { col: CORD, sway: () => 0.022, phase: ph }); }, { on: 'skull', pts: P.map((p, i) => T(...p).addScaledVector(K.wind, (i / 4) ** 1.5 * 1.25)), swing: CORDS }); }
});
// cut short: to the jaw, the ends turned a little, no two as long
export const bob = onHead((b, K, under = false) => {      // (under: a helmet goes over it, only what looks out below is drawn)
  const r = rng(9), h = mane(b, K, HAIR_M, edge([[0, 0.158], [0.095, 0.150], [0.145, 0.096], [0.190, 0.104], [0.232, 0.114], [0.262, 0.106], [0.300, 0.050], [0.5, 0.034]]));
  if (!under) fringe(b, h, r, 'her', HAIR_M);
  // a lock before each ear, to the chin; behind the ears all round to the same height, turned in a little
  for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.140), 0.195, -0.004], [u(0.172), 0.130, 0.001], [u(0.184), 0.060, 0.003], [u(0.176), -0.004, 0.002]], 0.038, { thick: 0.012, sway: 0.010, phase: s, fat: 0.62, start: 0.5, n: 9 }); h.lay([[u(0.165), 0.18, -0.003], [u(0.202), 0.115, 0.002], [u(0.206), 0.055, 0.004], [u(0.198), 0.012, 0.002]], 0.020, { sway: 0.008, phase: s + 1, fat: 0.5 }); h.lay([[u(0.215), 0.185, -0.006], [u(0.262), 0.140, -0.001], [u(0.296), 0.100, 0.004], [u(0.304), 0.060, 0.006]], 0.042, { thick: 0.012, sway: 0.004, phase: s + 3, fat: 0.5, n: 8 }); }
  for (let i = 0; i < 22; i++) { const d = 0.292 + i / 21 * 0.416, u = 0.25 + d, back = S(0.29, 0.44, Math.min(d, 1 - d)), end = mix(0.012, 0.000, back) + 0.016 * (r() - 0.5), j = (r() - 0.5) * 0.03; h.lay([[u, 0.185, -0.008], [u + j * 0.2, 0.130, 0.000], [u + j * 0.4, 0.082, 0.011], [u + j * 0.7, 0.040, 0.014], [u + j, end, 0.004 + 0.007 * r()]], 0.036 + 0.012 * r(), { sway: 0.010, phase: d * 9, start: 0.8, fat: 0.74, thick: 0.014, n: 10 }); }
});
// the shrine maiden: drawn back over the ears, tied low at the nape in white paper, a long tail with a red cord wound into it down her back
export function low(b, K) {
  const r = rng(14), h = mane(b, K, HAIR_M, edge([[0, 0.158], [0.095, 0.150], [0.140, 0.100], [0.190, 0.106], [0.232, 0.116], [0.270, 0.100], [0.310, 0.046], [0.40, 0.022], [0.5, 0.016]])), T = h.to, hang = K.chest.clone().multiply(new M4().makeTranslation(0, K.D.chin, 0)), fall = (x, y, z) => T(x, y, z).lerp(V(x, y, z).applyMatrix4(hang), S(0.03, -0.10, y)).addScaledVector(K.wind, S(0.0, -0.5, y) * 1.6);
  fringe(b, h, r, 'her', HAIR_M);
  for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.140), 0.195, -0.004], [u(0.172), 0.140, 0.000], [u(0.186), 0.070, 0.003], [u(0.182), 0.010, 0.003], [u(0.172), -0.048, 0.002]], 0.046, { thick: 0.011, sway: 0.010, phase: s, fat: 0.72, n: 10 }); h.lay([[u(0.165), 0.18, -0.003], [u(0.202), 0.12, 0.001], [u(0.208), 0.06, 0.003], [u(0.200), 0.000, 0.002]], 0.018, { sway: 0.008, phase: s + 1, fat: 0.5 }); }
  // smooth strands to the nape
  for (let i = 0; i < 12; i++) { const a = (i - 5.5) / 5.5; h.lay([[0.75 + a * 0.30, 0.200 - Math.abs(a) * 0.04, 0.000], [0.75 + a * 0.24, 0.140 - Math.abs(a) * 0.030, 0.004], [0.75 + a * 0.13, 0.076 - Math.abs(a) * 0.016, 0.005], [0.75 + a * 0.02, 0.026, 0.006]], 0.034, { start: 0.5, fat: 0.5 }); }
  const tail = [[0.026, -0.096, 0.018, 0.016], [0.004, -0.118, 0.021, 0.018], [-0.060, -0.140, 0.027, 0.020], [-0.180, -0.158, 0.030, 0.019], [-0.330, -0.160, 0.027, 0.016], [-0.460, -0.156, 0.016, 0.010], [-0.520, -0.152, 0.003, 0.003]], sheet = loft(tail.map(([y, z, w, d]) => { const c = fall(0, y, z); return { c, x: fall(w, y, z).sub(c), z: fall(0, y, z + d).sub(c), e: 2.2 }; })), sway = (u, v) => 0.022 * v * v; b.surf(sheet, 12, 16, { col: HAIR_M, sway, mid: h.mid, soft: 0.25, edge: 0x1c181a, tex: (u, v) => [u * 0.5, 0.66 - 0.60 * v, 2] });
  for (let i = 0; i < 5; i++) { const a = (i - 2) / 2, c = r(); b.lock([[a * 0.016, -0.04, -0.140], [a * 0.030, -0.20, -0.166], [a * 0.032, -0.36, -0.166], [a * 0.030, -0.50 - 0.05 * r(), -0.156]].map(q => fall(...q)), 0.016, 0.010, V(0, 0, -1).transformDirection(K.chest), { col: HAIR_M, sway: 0.024, phase: a, start: 0.5, fat: 0.6, n: 8, mid: h.mid, soft: 0.3, line: false, tex: (u, v) => [c + u * 0.1, 0.6 - 0.5 * v, 2] }); }
  // the paper: a sleeve round the root, two stiff ends standing off to the sides
  const PAPER = [0xd8d0e2, 0xffffff], at = (y, z, w) => { const c = fall(0, y, z); return { c, x: fall(w, y, z).sub(c), z: fall(0, y, z + w * 0.86).sub(c), e: 2.6 }; }; b.surf(loft([at(0.034, -0.102, 0.012), at(0.034, -0.102, 0.0225), at(0.006, -0.116, 0.0235), at(0.004, -0.117, 0.014)]), 12, 3, { col: PAPER }); for (const s of [1, -1]) b.surf(loft([[0.012, 0.004, 0.022], [0.030, 0.010, 0.020], [0.056, 0.015, 0.014], [0.058, 0.004, 0.014]].map(([x, w, y]) => ({ c: fall(s * x, y, -0.120), x: fall(s * x, y + w, -0.120).sub(fall(s * x, y, -0.120)), z: fall(s * x, y, -0.117).sub(fall(s * x, y, -0.120)), e: 3 }))), 8, 4, { col: PAPER });
  // the cord wound into the tail
  const C = Array.from({ length: 15 }, (_, i) => { const t = i / 14, y = mix(-0.05, -0.44, t), a = t * 9; return fall(Math.sin(a) * 0.027, y, -0.156 - Math.cos(a) * 0.020); }); b.surf(limb(C, [[0, 0.0036], [1, 0.0036]], V(0, 0, -1), 34), 4, 34, { col: CORD, sway, line: false });
}
// grown up: down to the shoulder blades, a braid from each temple drawn back and tied with the red cord
export const long = onHead((b, K) => {
  const r = rng(31), h = mane(b, K, HAIR_M, edge([[0, 0.158], [0.095, 0.150], [0.140, 0.090], [0.20, 0.040], [0.25, 0.0], [0.5, 0.0]])), T = h.to, hang = K.chest.clone().multiply(new M4().makeTranslation(0, K.D.chin, 0)), fall = (x, y, z) => T(x, y, z).lerp(V(x, y, z).applyMatrix4(hang), S(0.0, -0.14, y)).addScaledVector(K.wind, S(0.0, -0.34, y) * 1.3), inv = hang.clone().invert();
  const strip = (c) => (u, v, p) => [c + u * 0.16, 0.66 - 0.60 * v, 2];
  const sheet = loft([[0.10, 0.084, -0.050, 0.056], [0.03, 0.082, -0.066, 0.044], [-0.05, 0.078, -0.080, 0.036], [-0.13, 0.077, -0.098, 0.030], [-0.22, 0.070, -0.108, 0.026], [-0.285, 0.054, -0.108, 0.020], [-0.31, 0.030, -0.106, 0.010]].map(([y, w, z, d]) => { const c = fall(0, y, z); return { c, x: fall(w, y, z).sub(c), z: fall(0, y, z + d).sub(c), e: 2.4 }; }));
  const strand = (P, w, o = {}) => b.lock(P.map(p => fall(...p)), w, w * 0.4, V(P[1][0] * 2, 0, P[1][2]).normalize().transformDirection(K.chest), { col: HAIR_M, sway: 0.018, phase: r() * 6, start: 0.7, fat: 0.6, n: 8, mid: h.mid, soft: 0.4, line: false, tex: strip(r()), ...o });
  b.as('hair', () => { b.surf(sheet, 20, 9, { col: HAIR_M, sway: (u, v) => 0.016 * v * v, mid: h.mid, soft: 0.3, tex: (u, v) => [u * 3, 0.66 - 0.60 * v, 2] });
    for (let i = 0; i < 12; i++) { const a = (i - 5.5) / 5.5; strand([[a * 0.064, 0.045, -0.094 + a * a * 0.03], [a * 0.074, -0.09, -0.122 + a * a * 0.03], [a * 0.077, -0.20, -0.136 + a * a * 0.02], [a * 0.066 + (r() - 0.5) * 0.024, -0.305 - r() * 0.055 + a * a * 0.03, -0.128]], 0.024 + 0.012 * r()); }
    for (let i = 0; i < 7; i++) { const a = r() * 2 - 1; strand([[a * 0.066, -0.05, -0.104 + a * a * 0.03], [a * 0.080, -0.16, -0.142 + a * a * 0.02], [a * 0.084 + (r() - 0.5) * 0.02, -0.27 - 0.05 * r(), -0.146]], 0.007, { fat: 0.4 }); } }, { on: 'skull', pts: [[0, 0.05, -0.096], [0, -0.06, -0.120], [0, -0.18, -0.134], [0, -0.31, -0.128]].map(p => fall(...p)) });
  // the locks that fall in front of the shoulders
  for (const s of [1, -1]) b.as(s > 0 ? 'lockL' : 'lockR', () => { strand([[s * 0.060, 0.175, 0.008], [s * 0.079, 0.09, 0.004], [s * 0.086, 0.0, 0.012], [s * 0.090, -0.10, 0.058], [s * 0.078, -0.225, 0.080]], 0.046, { edge: 0x1c181c, line: true }); strand([[s * 0.064, 0.165, -0.020], [s * 0.082, 0.06, -0.018], [s * 0.093, -0.03, -0.010], [s * 0.106, -0.10, 0.018], [s * 0.099, -0.195, 0.040]], 0.040, { edge: 0x1c181c, line: true }); strand([[s * 0.058, 0.165, 0.024], [s * 0.076, 0.08, 0.020], [s * 0.080, 0.0, 0.030], [s * 0.076, -0.09, 0.070], [s * 0.066, -0.185, 0.092]], 0.010); strand([[s * 0.088, 0.02, -0.004], [s * 0.100, -0.08, 0.026], [s * 0.094, -0.16, 0.056], [s * 0.096, -0.245, 0.062]], 0.010); }, { on: 'skull', pts: [[0.079, 0.09, 0.004], [0.086, 0, 0.012], [0.090, -0.10, 0.058], [0.078, -0.235, 0.080]].map(([x, y, z]) => fall(s * x, y, z)) });
  // the same fringe as at school, a little longer: out of a parting on one side, over the brow to the other temple
  fringe(b, h, r, 'grown', HAIR_M);
  for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.140), 0.196, -0.004], [u(0.172), 0.140, 0.004], [u(0.184), 0.085, 0.007], [u(0.182), 0.020, 0.007]], 0.044, { sway: 0.006, phase: s, start: 0.7, fat: 0.6, n: 9 }); }
  // the braid from each temple to the cord
  for (const s of [1, -1]) { const C = new THREE.CatmullRomCurve3([T(s * 0.0745, 0.134, 0.000), T(s * 0.0800, 0.112, -0.036), T(s * 0.0700, 0.082, -0.080), T(s * 0.038, 0.050, -0.117), T(0, 0.036, -0.127)]); for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11, p = C.getPoint(t), d = C.getTangent(t), out = p.clone().sub(h.mid).normalize(), x = V().crossVectors(d, out), tw = (i % 2 ? 1 : -1) * 0.55, a = d.clone().multiplyScalar(0.0125).addScaledVector(x, tw * 0.010), q = x.clone().multiplyScalar(0.0130).addScaledVector(d, -tw * 0.006); b.surf((u, v) => { const th = u * TAU, ph = v * Math.PI; return p.clone().addScaledVector(a, Math.cos(ph)).addScaledVector(q, Math.sin(ph) * Math.cos(th)).addScaledVector(out, Math.sin(ph) * Math.sin(th) * 0.0075 + 0.001); }, 6, 4, { col: HAIR_M, edge: 0x4a4044, mid: h.mid, soft: 0.4, tex: (u, v) => [u * 0.2 + i * 0.13, 0.30 + 0.12 * v, 2] }); } }
  const cord = cordOf(b, K, h); for (const s of [1, -1]) { cord([[0, 0.038, -0.134], [s * 0.020, 0.054, -0.139], [s * 0.028, 0.036, -0.138], [0, 0.034, -0.136]], 0.0034, 0.004); cord([[0, 0.036, -0.136], [s * 0.008, 0.014, -0.142], [s * 0.016, -0.016, -0.146], [s * 0.012, -0.050, -0.150]], 0.0030, 0.008); }
});
// his: thick locks that lie down from the whorl, layer over layer, their points standing off all round; a fringe down to the brows
export const his = onHead((b, K) => {
  const r = rng(21), h = mane(b, K, HAIR_T, edge([[0, 0.140], [0.060, 0.140], [0.080, 0.146], [0.110, 0.130], [0.150, 0.090], [0.190, 0.086], [0.225, 0.110], [0.262, 0.104], [0.300, 0.050], [0.5, 0.026]]), { form: HAIR_HIM }), T = h.to, up = V(0, 1, 0).transformDirection(K.skull);
  const band = (n, a, z, y0, y1, w, off, drift) => { for (let i = 0; i < n; i++) { const u = mix(a, z, (i + 0.5) / n) + (r() - 0.5) * 0.024, d = (r() - 0.5) * drift, e = y1 + (r() - 0.5) * 0.026, k = 0.6 + 0.8 * r(); h.lay([[u, y0, -0.008], [u + d * 0.25, mix(y0, e, 0.35), 0.003], [u + d * 0.6, mix(y0, e, 0.70), 0.003 + off * 0.45 * k], [u + d, e, off * k]], w * (0.85 + 0.3 * r()), { start: 0.6, fat: 0.46, thick: w * 0.30, n: 6, sway: 0.003, phase: u * 20 }); } };
  // the nape, down to the collar; the back of the head; under the crown, where they stand off most
  band(9, 0.56, 0.94, 0.085, -0.012, 0.042, 0.006, 0.05); band(9, 0.53, 0.97, 0.140, 0.046, 0.048, 0.014, 0.07); band(10, 0.48, 1.02, 0.182, 0.096, 0.050, 0.024, 0.09); band(11, 0.41, 1.09, 0.208, 0.146, 0.050, 0.030, 0.10);
  // the crown: broad tufts all round the whorl, and a few that stand up and break the outline
  const wh = V(0.006, 0.2215, -0.030); for (let i = 0; i < 9; i++) { const a = (i + 0.3 + 0.4 * r()) / 9 * TAU, c = Math.cos(a), q = Math.sin(a), R1 = 0.054 + 0.012 * r(), k = 0.9 + 0.2 * r(); h.free([T(wh.x + c * 0.004, wh.y - 0.005, wh.z + q * 0.004), T(wh.x + c * R1 * 0.5, wh.y + 0.0035, wh.z + q * R1 * 0.6), T(wh.x + c * R1, wh.y - 0.0110, wh.z + q * R1 * 1.2), T(wh.x + c * R1 * 1.42, wh.y - 0.0330 * k, wh.z + q * R1 * 1.62)], 0.042, { thick: 0.013, up, start: 0.35, fat: 0.55, n: 6, soft: 0.9 }); }
  for (const [x0, z0, x1, y1, z1, x2, y2, z2, w] of [[-0.044, -0.026, -0.024, 0.2280, -0.026, 0.004, 0.2400, -0.022, 0.034], [0.006, -0.030, 0.034, 0.2270, -0.030, 0.064, 0.2260, -0.026, 0.034], [-0.020, -0.020, -0.050, 0.2220, -0.018, -0.082, 0.2110, -0.012, 0.036], [0.004, -0.036, 0.004, 0.2260, -0.064, -0.002, 0.2210, -0.100, 0.036], [0.036, -0.040, 0.062, 0.2120, -0.044, 0.096, 0.1960, -0.048, 0.036]]) h.free([T(x0, 0.212, z0), T(x1, y1, z1), T(x2, y2, z2)], w, { thick: w * 0.55, up: V(0, 0.9, 0.4).transformDirection(K.skull), start: 0.8, fat: 0.35, n: 5, soft: 0.85, sway: 0.003 });
  fringe(b, h, r, 'him', HAIR_T);
  // the great pointed lock before the ear, in three ends; the hair over the top of the ear; what comes down behind it
  for (const s of [1, -1]) { const u = (d) => 0.25 - s * d; h.lay([[u(0.160), 0.188, 0.000], [u(0.196), 0.140, 0.006], [u(0.210), 0.095, 0.006], [u(0.206), 0.050, 0.003]], 0.044, { sway: 0.003, fat: 0.55, n: 8 }); h.lay([[u(0.135), 0.185, 0.000], [u(0.150), 0.140, 0.006], [u(0.152), 0.100, 0.006], [u(0.146), 0.062, 0.004]], 0.030, { sway: 0.003, fat: 0.5, n: 7 });
    h.lay([[u(0.205), 0.188, 0.000], [u(0.240), 0.150, 0.007], [u(0.262), 0.120, 0.012], [u(0.276), 0.092, 0.014]], 0.048, { sway: 0.003, fat: 0.5, n: 7 }); h.lay([[u(0.265), 0.170, 0.000], [u(0.300), 0.120, 0.006], [u(0.312), 0.068, 0.010], [u(0.308), 0.012, 0.008]], 0.044, { sway: 0.003, fat: 0.5, n: 8 }); h.lay([[u(0.300), 0.120, 0.000], [u(0.330), 0.070, 0.006], [u(0.340), 0.030, 0.008], [u(0.338), -0.012, 0.006]], 0.036, { sway: 0.003, n: 7 }); }
});
// for a head of hair that is told elsewhere (mid3/level/cast.js)
export { mane, fringe, edge };
