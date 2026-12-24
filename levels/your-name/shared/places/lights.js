// The light of every hour in the story: sun, sky, air and finish. One hour has one light in all five chapters.
// In a chapter's places.js:   keys: [[16, ...light.morning]]      or with changes:   [16, { ...light.morning[0], sat: 1.0 }, light.morning[1]]
//
// The camera looks along +x +z, so a sun with x + z above 0 stands in front of us: everything here is lit from behind, as
// the film does it. film: the sky (engine/skies.js), which water, glass and cloud read too.
// the shade is blue in all of them, never grey and never black
const SHADE = { shade: [0.80, 0.90, 1.12], shadeK: 0.95, lift: 0.12, grain: 0.08, air: 0.05 };
const DAY = { ...SHADE, rim: [1, 0.95, 0.82], rimK: 0.85, cloud: 0.8, wind: 1, pool: 0.18, leak: 0.1, leakC: 0xfff0c8 };
const DUSK = { ...SHADE, shade: [0.92, 0.76, 1.02], rim: [1, 0.72, 0.42], rimK: 1.15, cloud: 0.6, wind: 1, pool: 0.12, leak: 0.15, leakC: 0xffb060 };
const DARK = { ...SHADE, shade: [0.78, 0.86, 1.2], lift: 0.16, rim: [0.6, 0.8, 1], rimK: 0.9, pool: 0.4 };

const ROOM = { con: 1.28, sun: { colour: 0xffdcb0, k: 4.8, x: 12, z: 34, y: 19 }, sky: 0xa9c4f2, ground: 0x9a8066, hemi: 0.8, air: 0xc6d8ec, top: 0x8fb6e4, exposure: 1.1, bloom: 0.42, aces: 0.35, sat: 1.12, fog: [130, 700], film: { zen: 0x2468c6, mid: 0x5ea6ea, hor: 0xc4def4, lit: 0xfff6e6, litK: 1.25, sh: 0x93acd8, sunC: 0xffdcaa, sunE: 0.30, cum: 0.9, high: 0.3, flare: 0.6 } };
const MORNING = { con: 1.3, sun: { colour: 0xfff0cc, k: 4.7, x: 30, z: 20, y: 25 }, sky: 0x9cc4fa, ground: 0x6f8a54, hemi: 0.78, air: 0xb9d8f2, top: 0x4f94dc, exposure: 1.14, bloom: 0.4, aces: 0.35, sat: 1.2, fog: [170, 1000], film: { zen: 0x2c5ea4, mid: 0x4a8cc8, hor: 0x9cdcf0, lit: 0xffffff, litK: 1.1, sh: 0x7098cc, sunC: 0xfff0c8, sunE: 0.42, cum: 0.8, high: 0.52, deck: 0.0, flare: 0.5 } };
const FLIGHT = { ...MORNING, sun: { ...MORNING.sun, x: 34, z: 6, y: 20 }, exposure: 1.12, sat: 1.2, fog: [160, 900], film: { ...MORNING.film, zen: 0x1c5fc0, mid: 0x4f9ae4, hor: 0xb9dcf6, sunE: 0.3, flare: 0.7, cum: 1.0 } };
const RAIN = { con: 1.32, sun: { colour: 0xfff0d2, k: 6.4, x: -6, z: 34, y: 40 }, sky: 0xb8cdea, ground: 0x8a909c, hemi: 0.58, air: 0xe4f0fb, top: 0x5c9ae0, exposure: 1.16, bloom: 0.4, aces: 0.35, sat: 1.16, fog: [130, 760], film: { zen: 0x2c66b4, mid: 0x5c9cd6, hor: 0xcfe8f4, lit: 0xffffff, litK: 1.12, sh: 0x7c9ecc, sunC: 0xfff2d0, sunE: 0.36, cum: 0.7, high: 0.55, flare: 0.6 } };
const EVENING = { con: 1.2, sun: { colour: 0xffa070, k: 2.2, line: 3.2, x: 26, z: 20, y: 12 }, sky: 0x8a94e0, ground: 0x5a5a86, hemi: 0.75, air: 0x8a86c8, top: 0x3a4aa0, exposure: 1.12, bloom: 0.6, aces: 0.35, sat: 1.14, fog: [120, 620], film: { zen: 0x10246e, mid: 0x4a5cc0, hor: 0xffa27c, lit: 0xffb498, litK: 1.2, sh: 0x3f4890, sunC: 0xff8a50, squeeze: 1.7, sunE: 0.06, cum: 0.6, high: 0.6, star: 0.45, disc: 0, flare: 0 } };
// the city when the sun has just gone behind the towers: a violet sky with burning edges on the cloud, windows already lit
const CITYDUSK = { ...EVENING, con: 1.18, sat: 1.0, sun: { colour: 0xffa478, k: 2.4, line: 3.2, x: 26, z: 22, y: 11 }, sky: 0x8c8cc0, ground: 0x5e5874, hemi: 0.78, air: 0xb08aa4, top: 0x4c5a90, exposure: 1.1, bloom: 0.62, fog: [140, 700], film: { ...EVENING.film, zen: 0x3a4a7c, mid: 0x8a7ea6, hor: 0xffb488, lit: 0xffb08c, litK: 1.15, sh: 0x5c5a86, squeeze: 1.6, cum: 0.5, high: 0.62, star: 0.05 } };
// the city before the sun is up: a steel blue street, a rose edge under the cloud
const CITYDAWN = { ...CITYDUSK, exposure: 1.1, sun: { colour: 0xffb48c, k: 2.2, line: 3.2, x: 28, z: 14, y: 10 }, sky: 0x7c90c4, air: 0x8a90b0, film: { ...CITYDUSK.film, zen: 0x1c2c4e, mid: 0x46587f, hor: 0xf0a68e, lit: 0xd89a9a, sh: 0x3c4868, squeeze: 1.5, sunE: 0.03, cum: 0.35, star: 0.35, flare: 0.4 } };
// over the footbridge: the sun goes down in front of us, at the end of the avenue; above it is night already
const BRIDGEDUSK = { ...CITYDUSK, exposure: 1.12, sun: { colour: 0xff9a62, k: 3.0, line: 3.2, x: -20, z: 26, y: 9 }, sky: 0x7884b8, film: { ...CITYDUSK.film, zen: 0x22385e, mid: 0x5c6c9c, hor: 0xffa66e, lit: 0xf09a88, sh: 0x4c5680, squeeze: 2.0, sunE: 0.05, disc: 1, cum: 0.3, high: 0.55, star: 0.6, flare: 0.5, column: 0.3 } };
const NOON = { ...MORNING, con: 1.42, exposure: 1.02, sat: 1.06, sun: { colour: 0xfff6e0, k: 4.2, x: 20, z: 24, y: 26 }, ground: 0x6f9a50, air: 0xdcf0fb, film: { ...MORNING.film, zen: 0x1f62c4, mid: 0x58a2ea, cum: 1.0, high: 0.35, sunE: 0.45, flare: 0.5 } };
// a big crossing on a summer afternoon, the sun behind our left shoulder: whole fronts of houses stand in warm light, the shade of
// others is cut across the road, and in front of us the sky is at its deepest, with a heaped white cloud over the hill
export const CROSSING = { con: 1.16, sun: { colour: 0xffdfb0, k: 5.8, x: 7, z: -33, y: 27 }, sky: 0xaabce4, ground: 0xb09a8c, hemi: 0.92, air: 0xb4d4f2, top: 0x3f86dc, exposure: 1.02, bloom: 0.42, aces: 0.4, sat: 1.12, fog: [150, 900], film: { zen: 0x1552b8, mid: 0x4a9aec, hor: 0xb6dcf6, lit: 0xfffaf0, litK: 1.2, sh: 0x86a8dc, sunC: 0xfff0cc, sunE: 0.45, cum: 0.8, heapAt: 0.325, heapWide: 2, high: 0.36, flare: 0 } };
const CAVE = { con: 1.12, sun: { colour: 0x9cc4e0, k: 1.9, line: 3, x: 16, z: 30, y: 30 }, sky: 0x5a7296, ground: 0x4a4038, hemi: 0.55, air: 0x10151f, top: 0x0a1020, exposure: 1.1, bloom: 0.75, aces: 0.4, sat: 1.08, fog: [22, 80], film: { zen: 0x05070e, mid: 0x0a0e1a, hor: 0x121a2a, lit: 0x2a5a80, sh: 0x0c1830, sunC: 0x000000, cum: 0, high: 0, star: 0, disc: 0 } };
const FALL = { ...CAVE, air: 0x120f2c, sky: 0x6a70b8, hemi: 0.7, fog: [40, 160], film: { ...CAVE.film, zen: 0x070616, mid: 0x120f34, hor: 0x33245e, star: 1 } };
// falling out of it: the dark goes violet, then rose, before there is a hill again
const WAKING = { ...FALL, sun: { colour: 0xffb08a, k: 3.6, x: 24, z: 24, y: 14 }, air: 0xc07aa0, sky: 0xb8a0e0, ground: 0x8a6a5a, hemi: 0.9, fog: [60, 260], film: { ...FALL.film, zen: 0x2c2f88, mid: 0x9a5cb4, hor: 0xff9c8c, lit: 0xffcdb4, sh: 0x9468b4, squeeze: 2.0, star: 0.6 } };
const GOLD = { con: 1.24, sun: { colour: 0xffc27a, k: 4.4, x: 24, z: 24, y: 14 }, sky: 0xa9a8e0, ground: 0x8a6a5a, hemi: 0.62, air: 0xf4d4b8, top: 0x6f8fd0, exposure: 1.06, bloom: 0.5, aces: 0.4, sat: 1.16, fog: [140, 800], film: { zen: 0x3a62b0, mid: 0x8c9cd4, hor: 0xffce8c, lit: 0xffe8c0, litK: 1.12, sh: 0x8478b8, sunC: 0xffc070, sunE: 0.20, cum: 0.7, high: 0.52, deck: 0.0, flare: 0.8, column: 0.35 } };
// the rim an hour before: the sun low behind our left shoulder, a clear sky that goes from deep blue through lilac to cream
const BRINK = { ...GOLD, con: 1.2, sat: 1.08, sun: { colour: 0xffd8a0, k: 6.4, x: 33, z: 4, y: 19 }, sky: 0xa8a4d8, ground: 0x9a7a70, hemi: 0.72, air: 0xf6d8c0, top: 0x3f6f9c, exposure: 1.14, fog: [300, 1600], film: { zen: 0x365872, mid: 0xc6aadc, hor: 0xffd890, lit: 0xb4d0ea, sh: 0x8a88bc, sunC: 0xffc88a, squeeze: 3.0, sunE: 0.24, cum: 0, high: 0.38, deck: 0, flare: 0.2, column: 0 } };
const TWILIGHT = { ...GOLD, exposure: 1.18, sun: { colour: 0xff9a5a, k: 4.0, x: 24, z: 24, y: 10 }, sky: 0x9a8ae0, ground: 0x7a4f6a, hemi: 0.66, air: 0xffa468, top: 0x5a5ab0, bloom: 0.6, film: { zen: 0x665890, mid: 0xcc9090, hor: 0xffcf7c, lit: 0xf4b4a0, sh: 0x8a6498, sunC: 0xffb060, squeeze: 1.6, sunE: 0.05, cum: 0.10, high: 0.42, deck: 0.0, star: 0.0, flare: 0.5, column: 1 } };
const AFTERGLOW = { ...TWILIGHT, sun: { colour: 0xd07ab0, k: 2.6, line: 3.4, x: 24, z: 24, y: 12 }, sky: 0x7a7ad8, air: 0xc87a94, film: { zen: 0x24366e, mid: 0x54549a, hor: 0xd88a8c, lit: 0xc8889c, sh: 0x5a5690, sunC: 0xff8a60, squeeze: 1.9, sunE: -0.02, cum: 0.16, high: 0.40, deck: 0.0, star: 0.5, disc: 0, flare: 0 } };
const NIGHT = { con: 1.16, sun: { colour: 0xa8c0f0, k: 2.3, line: 3, x: 22, z: 26, y: 24 }, sky: 0x8c9cd0, ground: 0x48506e, hemi: 0.5, air: 0x26425a, top: 0x14222e, exposure: 1.05, bloom: 0.75, aces: 0.4, sat: 1.04, fog: [40, 300], film: { zen: 0x1b2c3a, mid: 0x223f4c, hor: 0x335568, lit: 0x5c8490, sh: 0x2a4452, sunC: 0x6fa0c0, sunE: 0.3, cum: 0.42, high: 0.42, deck: 0.0, star: 1, disc: 0 } };
// the minute after: colder and stiller than the festival
const HUSH = { ...NIGHT, sun: { ...NIGHT.sun, colour: 0x86a4ff, k: 1.7 }, ground: 0x2e3a5c, hemi: 0.42, exposure: 1.0, sat: 0.8, film: { ...NIGHT.film, mid: 0x1d3648, hor: 0x3a6078, lit: 0x567888, sh: 0x263e50, cum: 0.3, high: 0.34 } };
const SPRING = { ...RAIN, hemi: 0.74, sat: 1.24, air: 0xeaf0fb, sun: { colour: 0xffecca, k: 5.6, x: -2, z: 34, y: 44 }, film: { ...RAIN.film, zen: 0x3a7cce, mid: 0x7ab0e4, hor: 0xe2ecf4, sunE: 0.3, cum: 0.45, high: 0.0, deck: 0.80, beams: 0.8 } };
// the last light: the same afternoon, later; warmer the nearer the stairs
const HOME = { ...SPRING, sun: { colour: 0xffe4bc, k: 5.8, x: -29.7, z: 7, y: 26 }, sky: 0xbcc8ec, air: 0xf4eaf0, sat: 1.28, fog: [110, 560], exposure: 1.14, film: { ...SPRING.film, zen: 0x3f86d6, mid: 0x93c2ee, hor: 0xffeedd, sunC: 0xffe2b0, sunE: 0.34, cum: 0.95, high: 0.4 } };
const WINTER = { ...RAIN, con: 1.26, sat: 0.94, exposure: 1.1, sun: { colour: 0xffe8d0, k: 4.6, x: 16, z: 32, y: 20 }, sky: 0xb4c6e4, ground: 0x7a8092, hemi: 0.66, air: 0xdde6f0, top: 0x86a8d0, fog: [90, 520], film: { ...RAIN.film, zen: 0x5a86bc, mid: 0x9ab8d8, hor: 0xf2ece6, lit: 0xf8f8fc, sh: 0xa4b2cc, sunC: 0xffe6c8, sunE: 0.2, cum: 0.45, high: 0.8 } };
const CITYNIGHT = { ...NIGHT, sun: { ...NIGHT.sun, colour: 0x9ab0ea, k: 1.9 }, sky: 0x7c86c4, ground: 0x4a4c6c, hemi: 0.55, air: 0x2c3258, top: 0x161c40, exposure: 1.1, bloom: 0.8, sat: 1.1, fog: [60, 360], film: { ...NIGHT.film, mid: 0x1c2660, hor: 0x5a5c98, star: 0.35, cum: 0.5 } };
// deep in the hills in the rain: everything goes blue-green and near
const MIST = { con: 1.16, sun: { colour: 0xd8ece8, k: 2.6, line: 2.6, x: 10, z: 34, y: 40 }, sky: 0x9cc0c4, ground: 0x4c6a5c, hemi: 0.95, air: 0xa9c8c8, top: 0x86a9b0, exposure: 1.06, bloom: 0.4, aces: 0.35, sat: 1.02, fog: [48, 330], film: { zen: 0x6d97a6, mid: 0x8fb4bc, hor: 0xb4d0ce, lit: 0xc8dedc, litK: 1.05, sh: 0x86a6ac, sunC: 0xd8ece8, sunE: 0.6, cum: 0.6, high: 1.0, star: 0, disc: 0, flare: 0 } };

export const light = {
  room: [ROOM, { ...SHADE, rim: [1, 0.85, 0.6], rimK: 0.7, pool: 0.3 }],                // her room, the sun just over the hill
  morning: [MORNING, { ...DAY, cloudAt: [3.1, 2.2] }], flight: [FLIGHT, DAY], noon: [NOON, { ...DAY, cloud: 0.8 }],
  exit: [{ ...NOON, sun: { colour: 0xfff2d6, k: 4.4, x: 36, z: -4, y: 30 }, sat: 1.1 }, { ...DAY, cloud: 0.55 }],        // washed by the rain, the sun over our shoulder: the front of the stations in the last chapter
  crossing: [CROSSING, { ...DAY, shade: [0.90, 0.88, 1.04], shadeK: 0.8, lift: 0.22, cloud: 0.0, rim: [1, 0.95, 0.85], rimK: 0.5, leak: 0.05, pool: 0.12 }],
  mist: [MIST, { ...SHADE, shade: [0.72, 0.92, 1.04], rim: [0.86, 1, 1], rimK: 0.5, pool: 0.3, wind: 0.6 }],         // rain in the hills
  cave: [CAVE, DARK], fall: [FALL, DARK], waking: [WAKING, DARK],                          // in the rock, out of time, and out again
  cityDawn: [CITYDAWN, { ...DUSK, shade: [0.80, 0.86, 1.12] }], bridgeDusk: [BRIDGEDUSK, { ...DUSK, shade: [0.80, 0.82, 1.10] }], bridgeSnow: [{ ...WINTER, fog: [150, 700], sun: { ...WINTER.sun, x: -12, z: 32 }, film: { ...WINTER.film, zen: 0x8a9cb8, mid: 0xb4c0d0, hor: 0xe8e8ea, cum: 0.2, high: 0.9, deck: 0.5 } }, { ...DAY, cloud: 0.1, pool: 0.2, leak: 0.04 }],
  cityDusk: [CITYDUSK, { ...DUSK, shade: [0.82, 0.82, 1.08] }],
  brink: [BRINK, { ...DUSK, shade: [0.82, 0.80, 1.10], leak: 0.03 }], gold: [GOLD, DUSK], twilight: [TWILIGHT, DUSK], afterglow: [AFTERGLOW, { ...DUSK, rim: [1, 0.6, 0.7] }],              // one evening, from the low sun to the first stars
  festival: [NIGHT, { ...DARK, moon: 1 }], hush: [HUSH, { ...DARK, moon: 1 }],                                               // the night of the comet, and the minute after
  rain: [RAIN, { ...DAY, cloud: 0.5, pool: 0.55, shade: [0.76, 0.84, 1.08] }],            // Tokyo, just after rain
  evening: [EVENING, { ...DARK, rim: [1, 0.72, 0.5], rimK: 0.8, pool: 0.2 }],             // Tokyo, the lamps come on
  winter: [WINTER, { ...DAY, cloud: 0.2, pool: 0.3, rim: [1, 0.93, 0.84], leak: 0.08 }], cityNight: [CITYNIGHT, { ...DARK, pool: 0.35, moon: 0.7 }],
  spring: [SPRING, { ...DAY, cloud: 0.4, pool: 0.35, leak: 0.1 }], home: [HOME, { ...DAY, cloud: 0.2, leak: 0.05 }],
};
