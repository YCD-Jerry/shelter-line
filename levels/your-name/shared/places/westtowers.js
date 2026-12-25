// Two houses west of Shinjuku's station that everybody knows who has ever crossed the footbridge there, for whoever stands at their feet by night. Both on their real outline
// (the government's survey), in the city's skin (cityskin.js): sills, frames and stripes stand out of the wall, and behind every pane is a room.
//
//   roundHouse({ words, on })     fifteen floors in small grey tiles, long windows that run round its bent front; its narrow end has none, there a banner hangs under a lamp
//   stripeTower({ on })           thirty floors in stripes of grey stone and glass, its front drawn back in steps, on a foot of blue glass; a lit floor is a white line
//     Measured like the bridge one sees them from (shintoshin.js): local z runs along its deck, local x to the left of it. put(o, U0 + o.userData.at[0], o.userData.at[1], ground, 0) stands it
//     where the survey has it. o.userData.lamps: [[x, y, z, size, colour, power], ...] what glows about it (Glows in rails.js)
import * as THREE from 'three';
import { canvasTex, mesh, once } from 'models/core.js';
import { Skin, skinMat, PLAIN, TILE, PANEL, LOUVRE, OFFICE } from './cityskin.js';
import { facade } from './highrise.js';

const { atan2, hypot, max, min, round } = Math;
// the outlines, [along the deck, to its right], in metres of the game
const ROUND = [[157, 37], [167, 30], [202, 84], [187, 93], [173, 85], [161, 77], [154, 66], [150, 57]], STEPS = [[295, -3], [323, 1], [309, 99], [211, 86], [215, 58], [226, 59], [228, 45], [247, 47], [249, 37], [275, 40], [280, 6], [293, 8]];
const middle = (R) => [0, 1].map((i) => (min(...R.map((p) => p[i])) + max(...R.map((p) => p[i]))) / 2);
const area = (R) => R.reduce((a, p, i) => { const q = R[(i + 1) % R.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
// tells k to draw on the wall from p to q of a house whose middle is o; way: 1 or -1, on which side of it outside is. What comes back: how long it is
const side = (k, o, way, p, q, out = 0) => { const du = q[0] - p[0], ds = q[1] - p[1], l = hypot(du, ds), nu = way * ds / l, ns = -way * du / l; k.on(atan2(-ns, nu), out, o[1] - (p[1] + q[1]) / 2, (p[0] + q[0]) / 2 - o[0]); return l; };
// a smooth line through some points, n pieces of one length
const smooth = (P, n) => new THREE.CatmullRomCurve3(P.map(([u, s]) => new THREE.Vector3(u, 0, s)), false, 'centripetal').getSpacedPoints(n).map((v) => [v.x, v.z]);

// ---------------------------------------------------------------- a long cloth down the wall, words written downward; the lamp over it is brighter at the top
const banner = (words) => once('banner ' + words, () => { const t = canvasTex(128, 1536, (g, w, h) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#a5392c'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26); g.textAlign = 'center'; g.textBaseline = 'middle'; let y = 100; for (const [i, word] of words.split(' ').entries()) { g.fillStyle = i % 2 ? '#a5392c' : '#2c3a5a'; g.font = '700 84px "Noto Sans CJK JP", "Hiragino Sans", "Yu Gothic", sans-serif'; for (const c of word) { g.save(); g.translate(w / 2, y); if (c === 'ー') g.rotate(Math.PI / 2); g.fillText(c, 0, 4); g.restore(); y += 92; } y += 58; }
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(20,14,10,0)'); f.addColorStop(0.25, 'rgba(20,14,10,.16)'); f.addColorStop(1, 'rgba(20,14,10,.62)'); g.fillStyle = f; g.fillRect(0, 0, w, h); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffe0b4, emissiveMap: t, emissiveIntensity: 0.62 }); });

export function roundHouse({ words = 'ナナホシ予備校 冬期講習 受付中', on = 0.16, warm = 0.35 } = {}) {
  const k = new Skin(), o = middle(ROUND), way = Math.sign(area(ROUND)), G = 7, FH = 6.9, N = 15, H = G + N * FH, SILL = 3.45, top = H + 3.2, GREY = 0x9b9ea6, DARK = 0x70747c, FRAME = 0xb8bcc4; k.dirt = 0.5; k.seed = 3.1;
  // a line across the wall, without ends that would catch the light
  const line = (y, w, h, o_, col) => { const C = new THREE.Color(col); k.q([[-w / 2, y, o_], [w / 2, y, o_], [w / 2, y + h, o_], [-w / 2, y + h, o_]], [0, 0, 1], C, 1, [PLAIN, 1, 0, 0], [[0, 0], [w, 0], [w, h], [0, h]]); };
  // the bent front: the first pieces of it are wall as well
  const B = smooth([ROUND[0], ROUND[7], ROUND[6], ROUND[5], ROUND[4], ROUND[3]], 20), blank = 3; let sum = 0;
  for (let i = 0; i < 20; i++) { const w = side(k, o, -way, B[i], B[i + 1]) + 0.05; if (i < blank) { k.box(0, 0, 0, w, top, 0.7, GREY, TILE, { ao: 0.25 }); for (let f = 0; f < N; f++) line(G + f * FH, w, 0.10, 0.71, DARK); continue; }
    for (let f = 0; f < N; f++) { const y = G + f * FH; k.box(0, y, 0, w, SILL, 0.7, GREY, TILE, { ao: 0.12 }); line(y + SILL - 0.14, w, 0.14, 0.71, FRAME); line(y + 0.02, w, 0.10, 0.71, DARK); for (const e of [-0.25, 0.25]) k.pane(e * w, y + SILL + 0.08, 0.10, w / 2, FH - SILL - 0.2, OFFICE, 40 + f * 60 + ((i * 2 + (e > 0)) / (3 + f * 7 % 4) | 0), 0xdce6f0); k.box(w / 2, y + SILL, 0, 0.20, FH - SILL, 0.42, FRAME, PLAIN, { ao: 0 }); }
    k.box(0, H, 0, w, 3.2, 0.7, GREY, TILE, { ao: 0, back: true }); k.box(0, top, 0, w, 0.24, 0.95, FRAME, PLAIN, { ao: 0, back: true }); k.box(0, 0, 0, w, 0.9, 0.7, DARK, PANEL); k.pane(0, 0.9, 0.05, w - 0.3, G - 1.9, OFFICE, 0, 0xffffff); k.box(w / 2, 0, 0, 0.5, G, 0.8, DARK, PANEL); k.box(0, G - 1.0, 0, w, 1.0, 1.9, FRAME, PLAIN); }
  // the narrow end: tiles, a joint at every floor, two pipes, the banner
  const l = side(k, o, -way, ROUND[1], ROUND[0]); k.box(0, 0, 0, l + 1.2, top, 0.7, GREY, TILE, { ao: 0.25 }); for (let f = 0; f < N; f++) line(G + f * FH, l + 1.2, 0.10, 0.71, DARK); k.box(0, top, 0, l + 1.2, 0.24, 0.95, FRAME, PLAIN, { ao: 0 }); for (const a of [-l / 2 + 1.0, -l / 2 + 1.9]) k.box(a, 0, 0.7, 0.26, H, 0.26, 0xc6cad0, PLAIN, { ao: 0.2 });
  const BW = 5.0, BH = 60, BY = 30, turn = atan2(k.s, k.c), bx = k.x + k.c * 0.9 + k.s * 1.0, bz = k.z - k.s * 0.9 + k.c * 1.0; k.box(0.9, BY + BH + 1.2, 0.6, BW + 0.8, 0.5, 2.3, 0xc6cad0, PLAIN, { ao: 0 }); for (const e of [-1, 1]) k.box(0.9 + e * (BW / 2 + 0.15), BY, 0.6, 0.16, BH, 0.36, 0xc6cad0, PLAIN, { ao: 0 });
  // the long flat side and the short one behind: plain rows of windows
  for (const [p, q, seed] of [[ROUND[1], ROUND[2], 7], [ROUND[2], ROUND[3], 9]]) { const w = side(k, o, way, p, q); facade(k, { kind: 'stone', w, n: N, fh: FH, g: G, seed, share: 3, bay: 5.0, panes: 2, pier: [1.5, 0.7], sill: [SILL, 0.7], head: 0.3, ledge: 0.05, deep: 0.7, corner: 4, col: GREY, trim: DARK, skin: TILE }); k.box(0, 0, 0, w, G, 0.7, DARK, PANEL); k.box(0, H, 0, w, 3.4, 0.7, GREY, TILE, { back: true }); }
  k.on(0.98, 0, 2, -2); k.box(0, H, 0, 34, 10, 14, DARK, LOUVRE, { back: true });
  const g = new THREE.Group(); g.add(k.mesh('round house', skinMat(null, { night: 1, on, warm, name: 'round house' }))); { const b = mesh(new THREE.PlaneGeometry(BW, BH), banner(words), bx, BY + BH / 2, bz, false); b.rotation.y = turn; b.name = 'banner'; g.add(b); }
  const sin_ = Math.sin(turn), cos_ = Math.cos(turn); g.userData.at = o; g.userData.lamps = [-1.4, 0, 1.4].map((a) => [bx + cos_ * a + sin_ * 1.6, BY + BH + 0.9, bz - sin_ * a + cos_ * 1.6, 2.6, 0xffe2b4, 1.5]); g.userData.lamps.push([bx + sin_ * 2, BY + BH - 6, bz + cos_ * 2, 26, 0xffc27a, 0.5]); g.name = 'round house'; return g;
}

export function stripeTower({ on = 0.62, warm = 0.16 } = {}) {
  const k = new Skin(), o = middle(STEPS), way = Math.sign(area(STEPS)), F = 30, FH = 7.6, N = 26, n = STEPS.length; k.dirt = 0.4;
  STEPS.forEach((p, i) => { const q = STEPS[(i + 1) % n], w = side(k, o, way, p, q), far = i === 1 || i === 2;
    facade(k, { kind: 'bands', w, n: N, fh: FH, g: F, seed: 3 + i, share: 4, bay: far ? 7.6 : 3.8, pier: [0.22, 0.40], sill: [3.5, 1.1], head: 0.45, ledge: 0.22, deep: 1.1, corner: 1.3, col: 0x81858d, trim: 0xa9aeb6, tint: 0xcfe0f2 });
    facade(k, { kind: 'glass', w, n: 4, fh: F / 4, g: 0, seed: 40 + i, share: 3, bay: 3.8, pier: [0.18, 0.4], sill: [1.1, 0.2], ledge: 0.1, deep: 0.8, corner: 0.8, col: 0x2a3a50, trim: 0x5a7290, tint: 0x8fbdf0 });
    k.box(0, F + N * FH, 0, w, 5, 1.1, 0x81858d, PANEL, { back: true }); k.box(0, F - 0.4, 0, w + 0.6, 0.9, 1.8, 0xa9aeb6, PLAIN); });
  const g = new THREE.Group(); g.add(k.mesh('striped tower', skinMat(null, { night: 1, on, warm, name: 'striped tower' }))); g.userData.at = o; g.userData.lamps = []; g.name = 'striped tower'; return g;
}
