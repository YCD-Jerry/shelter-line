// The light of whole streets, worked out beforehand in Blender (Cycles): under the eaves it gets dark, a lit window lies warm on the wall
// across the lane, a sunny wall gives its colour to the shade opposite. For every five quarters of a metre of a place there is a
// point that knows how much sky it sees and what its lamps (or, by day, the sun's own reflections) give it, and from which side.
// All the points of a chapter are one small picture (chN/level/bake.webp, made by tools/bake), one block of numbers on the card,
// and every dot drawn asks it once for each of the two (look.js, LK_BAKE).
//
//   PLACES.bake = BAKE;                          chN/level/places.js, from its bake.js
//   { id, from, ..., glow: { lamp: 1, open: 1, lift: 1.3 } }     a place's own measure of it: a number, or (beat) => number
//     lamp: how strong its lamps are; open: how much the shade under eaves and trees shows (0: not at all); lift: how much brighter the open sky is
import * as THREE from 'three';
import { BAKELIGHT, LOOK } from './look.js';

// (the picture is fetched when the script is read, and laid in when it has come, long before the first picture is drawn; without it everything is as it was)
export const baked = (src, places) => ({ places, picture: typeof window === 'undefined' && typeof self === 'undefined' ? null : fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(im => { const c = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(im.width, im.height); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close?.(); return { w: c.width, d: g.getImageData(0, 0, c.width, c.height).data }; }).catch(e => { console.warn('no baked light', e); return null; }) });

const DEEP = 256, val = (v, b, or) => v === undefined ? or : typeof v === 'function' ? v(b) : v;
export class Baked {
  constructor(W, B) {
    this.W = W; const L = this.L = [], ids = W.places.map(p => p.id); let nu = 1, nv = 1; for (const id in B.places) { const m = B.places[id], i = ids.indexOf(id); if (i < 0) continue; L.push({ ...m, i }); nu = Math.max(nu, m.n[0]); nv = Math.max(nv, m.n[1]); }
    // blocks stand on each other, and beside each other when they would be higher than a card allows
    let z = 0, col = 0, deep = 0; for (const m of L) { const h = m.n[2] * 2; if (z + h > DEEP) { z = 0; col++; } m.at = [0, col * nv, z]; z += h; deep = Math.max(deep, z); }
    const w = nu, h = nv * (col + 1), D = new Uint8Array(w * h * deep * 4).fill(128), t = this.t = new THREE.Data3DTexture(D, w, h, deep); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.by = new Map(L.map(m => [m.i, m]));
    for (let i = 3; i < D.length; i += 4) D[i] = 0;
    BAKELIGHT.on = true; BAKELIGHT.uLkBakeT.value = t; BAKELIGHT.uLkBakeS.value.set(1 / w, 1 / h, 1 / deep);
    this.ready = B.picture?.then(p => { if (!p) return; let x = 0, y = 0, row = 0, k = 0; for (const id in B.places) { const m = B.places[id], q = L.find(l => l.i === ids.indexOf(id)), [a, b, c] = m.n;
      for (let j = 0; j < c; j++) for (let s = 0; s < 3; s++, k++) { if (x + a > p.w) { x = 0; y += row; row = 0; } row = Math.max(row, b); if (q) for (let v = 0; v < b; v++) for (let u = 0; u < a; u++) { const f = ((y + v) * p.w + x + u) * 4, to = (lay) => (((q.at[2] + lay * c + j) * h + q.at[1] + v) * w + u) * 4; if (s < 2) { const o = to(s); D[o] = p.d[f]; D[o + 1] = p.d[f + 1]; D[o + 2] = p.d[f + 2]; } else { D[to(0) + 3] = p.d[f]; D[to(1) + 3] = p.d[f + 1]; } } x += a; } }
      t.needsUpdate = true; this.full = true; });
  }
  slot(s, i, beat) {
    const { uLkBakeO: O, uLkBakeF: F, uLkBakeN: N, uLkBakeA: A, uLkBakeK: K, uLkBakeC: C } = BAKELIGHT, m = this.full ? this.by.get(i) : null; if (!m) { K.value[s].set(0, 0, 0, 0); return; }
    const g = this.W.places[i].glow || {}, sun = this.W.sun; O.value[s].set(m.o[0], m.o[1], m.o[2], 1 / m.layer); F.value[s].set(m.f[0], m.f[1], 1 / m.cell, 0); N.value[s].set(...m.n); A.value[s].set(...m.at);
    const k = (m.sun ? sun.intensity / Math.PI * val(g.sun, beat, 1) : val(g.lamp, beat, 1)) * m.hi; K.value[s].set(1, val(g.open, beat, 1), val(g.lift, beat, 1.3), k); C.value[s].set(...m.c); if (m.sun) C.value[s].multiply(sun.color);
  }
  update(beat) { const f = this.W.fronts, F = f.findIndex(q => beat < q.q.from + q.A), at = F < 0 ? f.length : F, moving = LOOK.uLkSweep.value.z > 0.5; this.slot(0, at, beat); this.slot(1, moving ? Math.min(at + 1, f.length) : at, beat); }
}
