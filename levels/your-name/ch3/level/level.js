// Chapter 3, Sparkle: the light is gone and so is the other one. He calls, and the name slips from him; she runs down to the
// town with it. (STORY.md; how they met is the quiet passage before this song, mid2c.)
// The line in your hand is his (blue) up to beat 46 and hers (red) from there to the end.
import { shot } from 'engine/shots.js';

export const HERS = 46, SPLIT = 176, TRIP = 266, FALL = 267.6, HAND = 268.4, SIGNS = [272.666, 272.999, 273.332], AWAY = 280.4, FROM = 456.8, STRIKE = 467.4, BLANK = 471, OVER = 474;       // (FROM: the piece comes down, a film, ../../shared/reel.js: chart.json's `film` on the page; STRIKE: it is in the lake; BLANK: all is white, and white it stays: the quiet passage after this song, mid3, begins in it)

export const LEVEL = {
  id: 'your-name-3', title: { zh: '火花', en: 'Sparkle', ja: 'スパークル' }, sub: { zh: '第三章', en: 'Chapter three', ja: '第三章' },
  line: 0x2f8fff, who: { a: 0x2f8fff, b: 0xe62a2a, swaps: [[HERS - 1.5, HERS + 2.5]] },
  pale: [[BLANK - 0.4, OVER + 1, 1]],      // the white it ends in, on purpose: the check (shared/engine/check.js) lets it pass
  // the clear road over the clouds that chapter 2 ended on
  hero: { wide: { p: [-10, 2.6, -8.5], t: [9, 4.4, 4.5], fov: 46 }, tall: { p: [-13, 3.4, -7.5], t: [8, 5.2, 1.5], fov: 64 } },
};

// Every place has a shot of its own (engine/shots.js), and no two beside each other are alike. The slow turns lie where one place
// becomes the next
export const VIEWS = [
  { b: 0, ...shot('brink', { tall: 40 }) },                                                          // the whole bowl, empty; he calls into it
  { b: 16, ease: 11, ...shot('wide', { turn: 6, far: 1.5 }) },                                       // along the edge, and nobody comes
  { b: 29, ease: 11, sky: 0.58, turn: -62, far: 1.05, line: 0.86, fov: -7.5, tall: -54, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // from the side: he on the left, and on the right the place where she stood
  { b: 45, ease: 8, sky: 0.35, turn: -12, far: 0.85, line: 0.8, fov: 6, tall: -8, tallSky: 0.34, tallFar: 0.86, tallLine: 0.74 },          // close behind it, along the ridge: the sea of clouds on one side, the dark bowl on the other; it turns red
  { b: 56, ease: 9, sky: 0.57, turn: -56, far: 0.95, line: 0.86, fov: -8, tall: -52, tallSky: 0.46, tallFar: 1.35, tallLine: 0.8 },          // the same picture: she on the right, and on the left nobody
  { b: 70, ease: 8, sky: 0.54, turn: 2, far: 1.15, fov: 8 },                                      // a thin comet, a moon; she runs
  { b: 89, ease: 9, ...shot('side', { turn: 6, sky: 0.27, far: 1.1 }) },                          // she runs down: the trunks go by
  { b: 105, ease: 8, ...shot('low', { turn: -6, sky: 0.46, far: 0.95 }) },                         // where the wood opens: the comet
  { b: 120.5, ease: 7, sky: 0.5, turn: 13, far: 0.7, line: 0.84, fov: 8, tall: 6, tallSky: 0.44, tallFar: 0.9, tallLine: 0.8 },      // low over the rail, close behind the motorbike: the wall comes up on the other side
  { b: 132.5, ease: 7.5, sky: 0.42, turn: -42, far: 0.95, line: 0.78, fov: 8, tall: -36, tallSky: 0.4, tallFar: 1.1, tallLine: 0.76 },      // from the side of the wall, out over the water: the lights of the other shore
  { b: 143.5, ease: 9, sky: 0.33, turn: -10, far: 2.3, line: 0.8, fov: 6, tallSky: 0.33, tallFar: 1.9, tallLine: 0.78 },                        // slowly up: the road runs in among the lights
  { b: 151, ease: 8, sky: -0.16, turn: -4, far: 1.7, line: 0.72, tallSky: -0.2, tallLine: 0.74, tallFar: 1.45 },                         // the festival from above, and it goes out
  { b: 162, ease: 7, ...shot('low', { turn: -8, sky: 0.42, far: 0.9 }) },                          // down among them while the lamps still burn; then they go out
  { b: 177, ease: 6, sky: 0.6, turn: -2, far: 1.15, fov: 10, line: 0.86, tallSky: 0.55, tallFar: 0.92, tallLine: 0.8 },           // the head put back: it comes apart
  { b: 195, ease: 8, sky: 0.5, turn: -12, far: 0.9, line: 0.84, fov: 6, tall: -8, tallSky: 0.44, tallFar: 0.9, tallLine: 0.8 },           // the chorus: through all those who stand and look up
  { b: 206.5, ease: 7.5, sky: 0.46, turn: 57, far: 0.78, line: 0.8, fov: 9, tall: 64, tallSky: 0.42, tallFar: 1.0, tallLine: 0.8 },          // low beside the rail, the lake and the comet behind it: the posts fly past
  { b: 224, ease: 9, sky: 0.4, turn: 126, far: 1.04, line: 0.71, fov: 10, tall: 122, tallSky: 0.36, tallFar: 1.1, tallLine: 0.74 },       // round before her: she comes at us along the rail, past all those who stand and look up, their shadows on the road
  { b: 236, ease: 9, sky: 0.27, turn: 114, far: 3.1, line: 0.8, fov: 8, tall: 118, tallSky: 0.28, tallFar: 2.6, tallLine: 0.8 },           // high up: the round lake with the comet in it, she no bigger than a spark
  { b: 245.6, ease: 7.6, sky: 0.5, turn: 30, far: 0.82, line: 0.84, fov: 10, tall: 28, tallSky: 0.44, tallFar: 0.95, tallLine: 0.8 },           // low, by the boathouses
  { b: 267.5, ease: 2.6, turn: 37, tilt: 10, far: 0.92, line: 0.7, fov: -4, tall: 37, tallTilt: 8, tallFar: 0.95, tallLine: 0.7 },      // she falls, close by
  { b: 270.2, ease: 2.7, turn: 40, tilt: 12, far: 4.6, fov: -20, tall: 40, tallTilt: 8, tallFar: 3.2 },      // she has fallen: over her head, down at her hand
  { b: 278.8, ease: 4.6, turn: 40, tilt: 12, far: 4.6, fov: -20, tall: 40, tallTilt: 8, tallFar: 3.4, tallSide: 3 },
  { b: 285.4, ease: 6.6, sky: 0.5, turn: -20, far: 1.1, line: 0.82, fov: 4 },                          // out along her finger, and the head goes up
  { b: 289.4, ease: 4, sky: 0.5, turn: -14, far: 1.2, line: 0.82, fov: 4 },                                            // slowly back from her: the rock, the rail, the water
  { b: 299, ease: 9.6, sky: 0.44, turn: 86, far: 0.92, line: 0.66, fov: 4, tall: 50, tallSky: 0.4, tallFar: 1.15, tallLine: 0.7 },         // beside her face
  { b: 304, ease: 5, sky: 0.42, turn: 62, far: 0.98, line: 0.87, fov: 6, tall: 54, tallSky: 0.4, tallFar: 1.12, tallLine: 0.77 },         // the first lamp of the hamlet, near the lens, and the lake behind it
  { b: 312, ease: 7.5, sky: 0.42, turn: -4, far: 1.05, line: 0.82, fov: 6 },                          // into the dark hamlet, between its eaves
  { b: 322, ease: 9, sky: 0.42, turn: 16, far: 1.7, line: 0.8, fov: 10, tallSky: 0.36, tallFar: 1.35 },                          // over the roofs: one light after another
  { b: 337, ease: 8, sky: 0.46, turn: -5, far: 1.0, line: 0.86, fov: 8, tallSky: 0.42, tallLine: 0.82 },                         // the steep end of it: the hall stands over the last roofs
  { b: 356, ease: 8, ...shot('low', { sky: 0.47, turn: -3, far: 0.92, line: 0.72, fov: 4 }) },     // into the dark town
  { b: 375, ease: 8, sky: 0.46, turn: -24, far: 0.7, line: 0.86, fov: 10, tall: -14, tallSky: 0.42, tallFar: 0.95, tallLine: 0.82 },        // the empty lane, by the rail: the lamps still burn close by, and nobody stands under them
  { b: 386, ease: 9, sky: 0.44, turn: 0, far: 0.8, line: 0.84, fov: 8, tall: 8, tallSky: 0.42, tallFar: 0.98, tallLine: 0.8 },             // she runs along the other side, under the comet
  { b: 398, ease: 9, sky: 0.3, turn: -4, far: 2.2, line: 0.84, fov: 10, tall: 2, tallSky: 0.32, tallFar: 1.9, tallLine: 0.8 },               // up over the roofs: all of the lane, down to its end
  { b: 407, ease: 7, sky: 0.33, turn: 13, far: 2.4, line: 0.84, fov: 11, tall: 10, tallSky: 0.34, tallFar: 2.0, tallLine: 0.8 },            // still further up: her small light in all that dark
  { b: 412, ease: 5, sky: 0.42, turn: 8, far: 1.75, line: 0.8, fov: 8, tallSky: 0.4, tallFar: 1.6, tallLine: 0.78 },       // the long way up to the town hall, at its end the one lit house: from high up, and from here on lower and closer with every phrase
  { b: 425, ease: 9, sky: 0.46, turn: 15, far: 1.3, line: 0.82, fov: 6, tallSky: 0.42, tallFar: 1.3, tallLine: 0.78 },
  { b: 439, ease: 10, sky: 0.51, turn: 18, far: 1.0, line: 0.84, fov: 5, tallSky: 0.44, tallFar: 1.1, tallLine: 0.8 },       // between the walls
  { b: 454, ease: 11, sky: 0.56, turn: 38, far: 0.78, line: 0.8, fov: 0, tallSky: 0.48, tallFar: 0.95, tallLine: 0.82 },    // straight at the door: red light, and she before it
  { b: 459, ease: 2, sky: 0.46, turn: 60, far: 1.4, fov: 6 },                                     // (unseen under the film: it goes to where it is seen from. The trees keep out of its way from here on)
  { b: 463, ease: 2, sky: 0.40, turn: 84, far: 3.4, fov: 8, line: 0.9, tall: 70, tallSky: 0.4, tallFar: 3.2, tallLine: 0.86 },                                     // over the lake
];
