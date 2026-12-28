// The sounds of this passage, led by the beat of the picture (engine/ambient.js); the clock itself runs over silence.
import { SPB, END } from 'engine/path.js';
import { T } from './plan.js';
export async function render(offset) { const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil((offset + (END + 12) * SPB) * 8000), 8000); return C.startRendering(); }
const { sin, abs } = Math, hits = [];
// the bridge: he puts it to his ear; it calls, twice; then the line is dead
hits.push([1.2, 'rush', 0.010, 0, 900, 0.5], [3.7, 'ring', 0.030], [5.0, 'ring', 0.030]); for (let k = 0; k < 6; k++) hits.push([T.dead + 0.3 + k, 'tone', 0.018 * (1 - k / 9), 0, 400, 0.5]);
for (const [b, p] of [[1.6, -0.7], [8.3, 0.6], [12.6, -0.5], [14.9, 0.7]]) hits.push([b, 'rush', 0.030, p, 260, 3.2]);      // a car goes through under it
// the drawing: paper
hits.push([T.lift + 0.1, 'rush', 0.030, 0.1, 3200, 0.35], [T.lift + 0.7, 'rush', 0.018, 0.1, 2600, 0.3], [18.2, 'rush', 0.012, 0, 2800, 0.3]);
// drops from the tree; then in the cave, few, each one heard
for (let b = 39; b < T.mouth; b += 0.9 + abs(sin(b * 7.7)) * 1.6) hits.push([b, 'drip', 0.012, sin(b * 5.1) * 0.7, 700 + 500 * abs(sin(b * 3.3)), 0.07]);
for (const [b, f, p] of [[53.9, 820, 0.4], [55.6, 1050, -0.5], [57.9, 760, 0.2], [59.5, 980, 0.6], [62.9, 700, -0.3], [64.6, 900, 0.4]]) hits.push([b, 'drip', 0.035, p, f, 0.10]);
// the lid, the cup; and his heart, when he has drunk
hits.push([58.6, 'knock', 0.040, 0.05, 900, 0.07], [T.drink + 0.3, 'knock', 0.030, 0, 1100, 0.05]); for (let b = T.drink + 1.4; b < T.end; b += 1.15) hits.push([b, 'heart', 0.10 + 0.03 * (b - T.drink)]);
export const ambient = {
  gain: 1.0, hits, room: [[T.mouth - 0.6, 0], [T.cave + 0.4, 0.9], [T.end, 0.9]],
  air: [
    ['lowpass', 170, 0.3, [[0, 0.11], [T.far, 0.11], [T.lakes - 0.6, 0.09], [T.lakes + 0.8, 0]]],                                           // the town at dusk
    ['bandpass', 420, 0.7, [[T.lakes - 0.6, 0], [T.lakes + 1.4, 0.045], [T.up, 0.05], [T.up + 8, 0.11], [T.tree - 0.4, 0.09], [T.tree + 1, 0.04], [T.mouth - 1, 0.05], [T.cave, 0]], -0.2, 0.13],      // wind on the rim
    ['bandpass', 980, 1.1, [[T.up, 0], [T.up + 7, 0.022], [T.tree, 0.012], [T.mouth, 0.012], [T.cave, 0]], 0.4, 0.21],
    ['highpass', 2600, 0.3, [[T.lakes, 0], [T.lakes + 2, 0.008], [T.tree - 0.5, 0.010], [T.tree + 1, 0.034], [T.mouth - 0.8, 0.036], [T.cave + 0.6, 0.006], [57, 0.002], [T.end, 0]]],                      // rain
    ['lowpass', 700, 0.3, [[T.tree - 0.5, 0], [T.tree + 1, 0.045], [T.mouth - 0.8, 0.05], [T.cave + 0.6, 0.016], [T.end - 1, 0.010], [T.end, 0]]],                                                       // the same rain on earth, and through the rock
    ['lowpass', 110, 0.4, [[T.mouth, 0], [T.cave + 1, 0.10], [T.drink, 0.12], [T.end, 0.20]]],                                              // the rock itself
  ],
};
