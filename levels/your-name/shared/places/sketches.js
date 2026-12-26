// His pencil drawings. They are our own places, photographed without the line and drawn over in pencil (how: tex/src/pencil.py),
// so whoever has played the first three chapters knows every one of them again: that is what he cannot explain.
//
//   SHEETS[n]     six drawings, 640 by 448: LAKE, GATE, TOWN, FIELD, GIRL, ROAD
//   PINNED        one picture of 1024 by 716 with four towers and two views of streets, for a wall; TOWER(n), VIEW(n): where they are in it
import * as THREE from 'three';

export const LAKE = 0, GATE = 1, TOWN = 2, FIELD = 3, GIRL = 4, ROAD = 5;
export const TOWER = (n) => [n % 4 * 256, 0, 256, 358], VIEW = (n) => [n % 2 * 512, 358, 512, 358];
const cut = (i, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (i) g.drawImage(i, x, y, w, h, 0, 0, w, h); else { g.fillStyle = '#ece8df'; g.fillRect(0, 0, w, h); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const load = async (n) => { try { return await createImageBitmap(await (await fetch(new URL(`./tex/${n}.webp`, import.meta.url))).blob()); } catch (e) { console.warn('no picture ' + n, e); return null; } };
const [A, B] = typeof window === 'undefined' ? [null, null] : await Promise.all(['sketches', 'pinned'].map(load));
export const SHEETS = typeof window === 'undefined' ? [] : [0, 1, 2, 3, 4, 5].map(n => cut(A, n % 2 * 640, Math.floor(n / 2) * 448, 640, 448));
export const PINNED = typeof window === 'undefined' ? null : cut(B, 0, 0, 1024, 716);
