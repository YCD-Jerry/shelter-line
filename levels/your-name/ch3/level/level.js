// Chapter 3, Sparkle: the light is gone and so is the other one. He calls, and the name slips from him; she runs down to the
// town with it. (STORY.md; how they met is the quiet passage before this song, mid2c.)
// The line in your hand is his (blue) up to beat 46 and hers (red) from there; in the pale place after the end it slowly turns
// blue again, and with that chapter 4 begins.
import { shot } from 'engine/shots.js';

export const HERS = 46, SPLIT = 176, FALL = 267.6, HAND = 268.4, SIGNS = [272.666, 272.999, 273.332], AWAY = 280.4, FROM = 456.8, STRIKE = 463.4, BLANK = 467, WAKE = 473.2, OVER = 467;       // (FROM: the three pictures begin; STRIKE: it is in the lake; BLANK: the pale place comes)

export const LEVEL = {
  id: 'your-name-3', title: { zh: '火花', en: 'Sparkle', ja: 'スパークル' }, sub: { zh: '第三章', en: 'Chapter three', ja: '第三章' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [[HERS - 1.5, HERS + 2.5], [OVER + 3, OVER + 14]] },
  pale: [[STRIKE - 0.5, STRIKE + 0.2, 1], [BLANK - 0.4, BLANK + 0.5, 1]],      // two white flashes on purpose, a quarter of a second each: the check (shared/engine/check.js) lets these pass
  // the clear road over the clouds that chapter 2 ended on
  hero: { wide: { p: [-10, 2.6, -8.5], t: [9, 4.4, 4.5], fov: 46 }, tall: { p: [-13, 3.4, -7.5], t: [8, 5.2, 1.5], fov: 64 } },
};

// Every place has a shot of its own (engine/shots.js), and no two beside each other are alike. The slow turns lie where one place
// becomes the next
export const VIEWS = [
  { b: 0, ...shot('brink', { tall: 40 }) },                                                          // the whole bowl, empty; he calls into it
  { b: 16, ease: 11, ...shot('wide', { turn: 6, far: 1.5 }) },                                       // along the edge, and nobody comes
  { b: 29, ease: 11, sky: 0.58, turn: -62, far: 0.86, line: 0.86, fov: -10, tall: -54, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // from the side: he on the left, and on the right the place where she stood
  { b: 45, ease: 6, ...shot('above', { turn: -14, tilt: 24, far: 1.2 }) },                         // only one line, from above; it turns red
  { b: 56, ease: 9, sky: 0.57, turn: -56, far: 0.86, line: 0.86, fov: -10, tall: -52, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // the same picture: she on the right, and on the left nobody
  { b: 70, ease: 8, sky: 0.54, turn: 2, far: 1.15, fov: 8 },                                      // a thin comet, a moon; she runs
  { b: 89, ease: 9, ...shot('side', { turn: 6, sky: 0.27, far: 1.1 }) },                          // she runs down: the trunks go by
  { b: 105, ease: 8, ...shot('low', { turn: -6, sky: 0.46, far: 0.95 }) },                         // where the wood opens: the comet
  { b: 122, ease: 7, sky: 0.50, turn: -9, far: 0.92, line: 0.84, fov: 4, tall: -15, tallSky: 0.44, tallFar: 0.95, tallLine: 0.8 },      // low behind the motorbike, the lights of the town over the rail
  { b: 137, ease: 9, ...shot('wide', { turn: -10, sky: 0.54, far: 1.45, line: 0.8, fov: 4 }) },                        // the lake opens
  { b: 151, ease: 8, sky: -0.16, turn: -4, far: 1.7, line: 0.72, tallSky: -0.2, tallLine: 0.74, tallFar: 1.45 },                         // the festival from above, and it goes out
  { b: 167, ease: 7, ...shot('low', { turn: -8, sky: 0.42, far: 0.9 }) },                          // down among them: nobody moves
  { b: 177, ease: 6, sky: 0.6, turn: -2, far: 1.15, fov: 10, line: 0.86, tallSky: 0.55, tallFar: 0.92, tallLine: 0.8 },           // the head put back: it comes apart
  { b: 193, ease: 8, ...shot('side', { turn: 27, sky: 0.55, far: 1.1, line: 0.8, fov: 4 }) },                         // the chorus: beside her, the rail and the lake go by
  { b: 212, ease: 8, ...shot('low', { turn: 8, sky: 0.56, line: 0.84 }) },
  { b: 229, ease: 9, ...shot('wide', { turn: 20, sky: 0.55, line: 0.8, fov: 4 }) },                                   // round the bend
  { b: 246, ease: 9, ...shot('side', { turn: 34, sky: 0.55, far: 1.05, line: 0.8, fov: 4 }) },
  { b: 268.8, ease: 6, sky: 0.40, turn: -42, far: 0.72, line: 0.80, fov: 6, tall: -40, tallSky: 0.42, tallFar: 0.75, tallLine: 0.78 },      // she has fallen: down to the road, and before us a hand, shut
  { b: 273, ease: 4, sky: 0.02, turn: -44, far: 1.35, line: 0.80, fov: 6, tall: -50, tallSky: 0.10, tallFar: 1.4, tallLine: 0.78 },         // over the open hand: what is written in it
  { b: 276, ease: 1, sky: 0.02, turn: -44, far: 1.35, line: 0.80, fov: 6, tall: -50, tallSky: 0.10, tallFar: 1.4, tallLine: 0.78 },
  { b: 281, ease: 5, sky: 0.5, turn: -20, far: 1.1, line: 0.82, fov: 4 },                          // out along her finger, and the head goes up
  { b: 290, ease: 12, sky: 0.5, turn: -14, far: 1.2, line: 0.82, fov: 4 },                                            // slowly back from her: the rock, the rail, the water
  { b: 320, ease: 8, ...shot('wide', { turn: 10, sky: 0.55, far: 1.6, line: 0.8, fov: 4 }) },                                    // and on
  { b: 332, ease: 9, ...shot('side', { turn: 24, sky: 0.55, far: 1.3, line: 0.8, fov: 4 }) },
  { b: 356, ease: 8, ...shot('low', { sky: 0.47, turn: -3, far: 0.92, line: 0.72, fov: 4 }) },     // into the dark town
  { b: 376, ease: 7, ...shot('above', { turn: -14, tilt: 22, far: 1.4 }) },                        // the empty lane: lanterns on the ground
  { b: 386, ease: 8, ...shot('follow', { turn: -22, sky: 0.42, far: 1.1 }) },                                               // and she runs along it
  { b: 397, ease: 8, sky: 0.36, turn: 28, tall: 26, tallSky: 0.36, far: 2.5, tallFar: 2.1, line: 0.86, tallLine: 0.8, fov: 12 },          // from high up the slope: the whole round lake, the town, and her small light in it
  { b: 412, ease: 9, ...shot('wide', { turn: 16, sky: 0.52 }) },                                             // the long way up to the town hall
  { b: 428, ease: 8, ...shot('low', { turn: 26, line: 0.82, far: 1, sky: 0.54, fov: 4 }) },                            // from below, up the long way
  { b: 442, ease: 9, sky: 0.56, turn: 40, far: 1.2, fov: 2, line: 0.88 },                           // straight at the door: red light, and she before it
  { b: 459, ease: 2, sky: 0.46, turn: 60, far: 1.4, fov: 6 },                                     // and where it comes down
  { b: 463, ease: 2, sky: 0.40, turn: 84, far: 3.4, fov: 8, line: 0.9, tall: 70, tallSky: 0.4, tallFar: 3.2, tallLine: 0.86 },                                     // over the lake
  { b: 468.4, ease: 2.5, sky: 0.42, turn: 34, far: 2.1, fov: 2, line: 0.78 },                        // the empty edge, he very small
  { b: 476, ease: 5, sky: 0.5, turn: 0, far: 1.12, tallFar: 1.5, fov: 4 },
];
