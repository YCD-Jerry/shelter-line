// The sounds of this passage, led by the beat of the picture (engine/ambient.js); the clock itself runs over silence.
// Under the painted part there is a breath and the thread: almost nothing, and what belongs to each picture (vision/vision.js, SCRIPT).
import { SPB, END } from 'engine/path.js';
import { T } from './plan.js';
export async function render(offset) { const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil((offset + (END + 12) * SPB) * 8000), 8000); return C.startRendering(); }
const hits = [], beats = (from, to, step, v) => { for (let b = from; b < to; b += step) hits.push([b, 'heart', v]); };
beats(0.6, 6, 1.2, 0.13); beats(12.6, 20.8, 1.0, 0.15);                                                   // his heart; then a smaller, quicker one: hers, before she is born
hits.push([2.4, 'bell', 0.016, -0.2], [4.8, 'bell', 0.010, 0.3, 2600], [8.2, 'rush', 0.05, 0.2, 300, 2.2], [11.0, 'rush', 0.16, 0, 130, 2.6]);      // the thread; it breaks in two; it comes down
hits.push([21.4, 'knock', 0.05, 0.1, 1900, 0.05], [21.46, 'bell', 0.018, 0.1, 2000]);                     // cut
hits.push([24.6, 'bird', 0.010, 0.5, 2900], [26.0, 'bird', 0.008, -0.4, 3200]);                           // a garden, three of them
for (let k = 0; k < 7; k++) hits.push([27.2 + k * 0.52, 'knock', 0.016 * (1 - k / 9), 0.3 + k * 0.08, 210, 0.10]);      // steps that go away
for (let k = 0; k < 6; k++) hits.push([30.9 + k * 0.5, 'knock', 0.018, k % 2 ? 0.2 : -0.2, k % 2 ? 620 : 540, 0.06]);   // the round stand of the cords
hits.push([33.9, 'tone', 0.010, 0, 1200, 0.07], [34.05, 'tone', 0.010, 0, 1500, 0.09]); hits.push([35.6, 'rush', 0.030, -0.5, 260, 2.0]);          // her telephone; the bridge
for (let b = 37.2; b < 41.8; b += 1.05) hits.push([b, 'rail', 0.05, -0.1]); hits.push([40.9, 'bell', 0.016, 0.2]);      // the train, and the cord goes over
hits.push([42.4, 'rush', 0.030, 0.1, 3800, 0.18], [42.8, 'rush', 0.030, 0.1, 3600, 0.18]);                // scissors
hits.push([44.8, 'rush', 0.10, 0.3, 240, 3.4], [46.4, 'rush', 0.12, -0.2, 150, 3.0]);                     // it tears over the sky
// morning, the last day: birds outside, the paper doors by her hand
hits.push([50.3, 'rush', 0.030, 0, 700, 0.7]); for (const [b, f, p, v] of [[50.9, 2800, 0.5, 0.012], [52.1, 3300, -0.6, 0.010], [55.4, 3000, 0.6, 0.016], [57.4, 3400, -0.5, 0.020], [59.0, 2700, 0.4, 0.018], [60.7, 3100, -0.2, 0.014]]) hits.push([b, 'bird', v, p, f]);
hits.push([T.open + 0.05, 'rush', 0.09, 0, 1700, 0.55], [T.open + 0.62, 'knock', 0.06, 0.2, 420, 0.10]);
export const ambient = {
  gain: 1.0, hits, room: [[0, 0.8], [T.room - 0.4, 0.8], [T.room, 0]],
  air: [
    ['lowpass', 110, 0.4, [[0, 0.20], [6, 0.12], [9.8, 0.16], [11.6, 0.34], [13.4, 0.12], [23.6, 0.05], [44, 0.06], [46.5, 0.26], [T.room - 0.3, 0.34], [T.room, 0]]],
    ['bandpass', 520, 1.2, [[0, 0.012], [3, 0.030], [6, 0.018], [12, 0.024], [17, 0.022], [24, 0.032], [36, 0.034], [42, 0.026], [47.6, 0.05], [T.room - 0.3, 0.10], [T.room, 0]], 0, 0.17],
    ['lowpass', 420, 0.3, [[36.6, 0], [37.4, 0.07], [41.6, 0.07], [42.4, 0]]],                                                              // the carriage
    ['bandpass', 480, 0.7, [[T.room, 0], [T.room + 0.6, 0.010], [T.open, 0.012], [T.open + 0.8, 0.045], [T.town + 1, 0.075], [T.stop, 0.06], [T.end, 0.02]], -0.2, 0.15],      // the air of the valley, once the door is open
    ['highpass', 5200, 0.8, [[T.room, 0], [T.open, 0.0015], [T.open + 0.8, 0.005], [T.town + 1, 0.007], [T.stop, 0.006], [T.end, 0]], 0.3],
  ],
};
