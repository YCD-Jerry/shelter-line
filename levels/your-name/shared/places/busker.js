// Somebody who plays the guitar and sings in the street, as they do before the south exit of Shinjuku station, and those who have stopped to listen.
//
//   const list = busker(W, x, z, ry, { y, name, who, room, crowd: 9, from, to, seed })      ry: which way he looks (0 is +z)
//       puts him there, twice life size like everybody, with his guitar, a microphone, a small loudspeaker, the open case and a board with his name (models/busker.js)
//       room     metres round him that are his; the listeners stand in part of a ring outside it, from `from` to `to` (radians to his left from where he looks; -1.15 to 1.15)
//   Gives back the listeners, entries for the list of the place's own crowd(W, [...list, ...], ...) (folk.js).
import { MOVES } from './folkrig.js';
import { person } from './folk.js';
import { LIFE } from './size.js';
import { guitar, micStand, smallAmp, openCase, nameBoard, onGuitar } from 'models/busker.js';
import { rng } from 'models/core.js';

const { sin, cos, PI, max } = Math;

// How he plays: his right hand goes over the strings twice in a round, down and up, a little further every other time; his left holds a chord at the second fret and goes to another one half way round.
// (Where the hands are: palms toward him, the fingers of the left up over the board from in front)
const chord = (t) => { const k = t < 0.5 ? 0 : 1, e = t % 0.5, m = max(0, 1 - e / 0.05); return [k ? 1 - m * m * (3 - 2 * m) : m * m * (3 - 2 * m), 4 * e * (0.05 - e) / 0.0025 * (e < 0.05 ? 1 : 0)]; };
MOVES.strum ||= {
  of: [['stand', 1]], pitch: [1, 3, 13, 9], turn: [0, 7], lean: 1, n: 64, secs: 2.857, nod: (t) => 2.4 * sin(t * 8 * PI), exact: true,
  R: { path: (t) => { const w = cos(t * 16 * PI), far = 0.78 + 0.22 * sin(t * 4 * PI + 0.6); return onGuitar(0.300 + 0.012 * w, -0.012 - 0.066 * w * far, 0.026 + 0.010 * (1 - w * w)); }, tip: [0.90, -0.030, 0.010], flat: 1, el: [0.80, -0.55, -0.45], f: [0.80, -0.52, 0.10], n: [0.10, 0.12, -0.98], grip: [38, 44, 30] },
  L: { path: (t) => { const [k, up] = chord(t); return onGuitar(0.790 - 0.062 * k, -0.018, 0.018 + 0.016 * up); }, tip: [0.62, -0.040, 0], flat: 1, el: [0.62, -1, -0.10], f: [-0.34, 0.86, 0.10], n: [0.10, 0.16, -0.97], grip: [52, 62, 26] },
};

// who listens: what they do, two of them together, somebody with his telephone up, one who only turns his head as he waits
const LISTEN = [{ pose: 'stand' }, { who: 'casualF', pose: 'hands' }, { who: 'officeM', pose: 'bag' }, { who: 'casualM', pose: 'photo' }, { who: 'schoolF', with: { who: 'schoolF', pose: 'stand' }, how: 'talk', pose: 'stand' }, { who: 'summerF', pose: 'easy' }, { who: 'oldM', pose: 'stand' }, { who: 'summerF', with: { who: 'kidM', pose: 'stand' }, how: 'hand', pose: 'stand' }, { who: 'casualM', pose: 'folded' }, { who: 'officeF', pose: 'stand' }, { who: 'schoolM', pose: 'inPockets' }];

export function busker(W, x, z, ry, { y = 0, name = 'ひなた', who = 'casualM', a = 0xd9c9a2, b = 0x3a4a63, room = 5.4, crowd = 9, from = -1.15, to = 1.15, seed = 4 } = {}) {
  const r = rng(seed * 31 + 7), at = (u, s) => ({ x: x + cos(ry) * u * LIFE + sin(ry) * s * LIFE, z: z - sin(ry) * u * LIFE + cos(ry) * s * LIFE }), put = (o, u, s, t = 0) => { const p = at(u, s); return W.add(o, p.x, p.z, { y, ry: ry + t, s: LIFE }); };
  put(person({ who, pose: 'strum', seed, a, b }), 0, 0); put(guitar().clone(), 0, 0); put(micStand().clone(), 0, 0); put(smallAmp().clone(), 0.86, -0.18, -0.22); put(openCase().clone(), -0.10, 1.32, 0.06); put(nameBoard({ name }).clone(), -0.92, 0.62, 0.24);
  // half a ring before him, denser in its middle; who comes later stands behind the first
  const L = []; for (let i = 0; i < crowd; i++) { const own = LISTEN[(i * 3 + seed) % LISTEN.length], back = i % 3 === 2 ? 1 : 0, t = from + (to - from) * i / max(1, crowd - 1) + (r() - 0.5) * 0.10, d = room + back * 2.3 + r() * 0.5, X = x + sin(ry + t) * d, Z = z + cos(ry + t) * d; L.push([X, Z, ry + t + PI + (r() - 0.5) * 0.24, 0, 1, own, y]); }
  return L;
}
