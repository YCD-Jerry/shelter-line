// Chapter 2, Zenzenzense: two people live each other's days, one after the other and quicker and quicker, till each of them
// looks up from a day of their own and misses the other. Nothing else is told while this song runs (../SCRIPT.md, "新分法").
// The colour of the line is whose mind it is, the place is whose body: red she, blue he.
// The beats at which the days change over, all of them where a sung line or the band begins, never on a tap:
import { shot } from 'engine/shots.js';
import { TERRACE } from 'places/cafe.js';
import { DAYVIEW } from 'places/day.js';
import { climbViews } from './climbview.js';

// The song stands here whole since 2026-12-25 (Jerry): 16 beats before beat 0, 132 after beat 132, 48 near the end. Beat 0 is
// where it always was; what the shorter version called beat b is now b (up to 132), b + 132 (up to 221), b + 180 (from 225 on)
export const T = { LESSON: -20, OUTSIDE: 0, FIRST: 15.5, CITY: 32, BACK: 56, NOTES: 72, LAKE1: 87, CITY1: 92.5, LAKE2: 98, CITY2: 102.5,
  // each lives the other's life, and lives it well: always first the village, then the town, from the same side
  GYM: 107, SERVE: 114.4, LOGS: 121.6,
  // the second verse and its refrain: the walk up to the body of the god (climb.js)
  // (each begins where the singing takes breath: the red valley, cedars, her cords, the leaf on the water; with the refrain the rim, and down into the bowl)
  CLIMB: 130.5, CEDARS: 154.5, CORDS: 178.5, LEAF: 195.5, RIM: 211.3, BOWL: 230.2, CAFE: 262,
  // the band is quiet: what one does for the other at night, when nobody sees it
  SEW: 271.6, MOON: 279.8,
  // days of their own, and something is missing in them: the glass in the morning, the way to school
  COMB: 287.7, TIE: 295.5, WAYI: 303.7, WAYT: 311.7,
  // a whole day in a few seconds, the camera does not stir
  LAKED: 319.7, CITYD: 327.7, ROOF: 335.5,
  // the last refrain, the last day: evening comes to both of them, and it is the same sky
  // (his city and her lane in turn, a sung line each, and every time the evening has gone on a little)
  DUSKI: 343.6, DUSKT: 352.4, HALLWAY: 359.2, TRACKS: 367.6, HOMEWARD: 375.2, NIGHTT: 382.8, NIGHTI: 392.2, LATET: 401.2, SKY: 410.4, STOP: 427, END: 429 };

// the day over the tracks of Shinjuku, from the hour before sunrise to late at night
export const CITYDAY = [T.CITYD + 0.8, T.ROOF - 0.8];

// where the line is when the camera halts for the last picture, and how many metres before it the lens then stands
export const HALT = 416, LENS = 16.6;

export const LEVEL = {
  id: 'your-name-2', title: { zh: '前前前世', en: 'Zenzenzense', ja: '前前前世' }, sub: { zh: '第二章', en: 'Chapter two', ja: '第二章' },
  line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [T.FIRST, T.CITY, T.NOTES, 76, 80, 84, T.LAKE1, T.CITY1, T.LAKE2, T.CITY2, T.GYM, T.SERVE, T.LOGS, T.CAFE, T.MOON, T.COMB, T.TIE, T.WAYI, T.WAYT, T.CITYD, T.ROOF, T.DUSKI, T.DUSKT, T.HALLWAY, T.TRACKS, T.HOMEWARD, T.NIGHTT, T.NIGHTI, T.LATET] },
  // from behind the red pencil's end over the whole desk (lesson.js)
  hero: { beats: 4.7, wide: { p: [-16, 150, -46], t: [52, 0, 33], fov: 47 }, tall: { p: [-40, 158, -62], t: [58, 0, 28], fov: 60 } },
  still: [{ from: T.CITYD + 2.5, beat: T.CITYD - 1.7, to: T.ROOF - 0.3, ease: 4.6, out: 4.6, ...DAYVIEW },
    // the last picture (lastsky.js): after the last tap the camera halts, the line runs on between the two houses; then the head goes back
    { from: HALT + 0.4, beat: HALT, to: 450, ease: 4.2, wide: { p: [-13.5, 3.9, -10.0], t: [7.7, 7.1, 11.2], fov: 56 }, tall: { p: [-14.1, 7.2, -11.1], t: [7.1, 11.8, 10.1], fov: 75 } },
    { from: 425, beat: HALT, to: 450, ease: 7.4, wide: { p: [-13.5, 3.9, -10.0], t: [7.7, 13.5, 11.2], fov: 58 }, tall: { p: [-14.1, 7.2, -11.1], t: [7.1, 19.3, 10.1], fov: 76 } }],
};

// up the street of the café, the way in the middle of the picture
const STREET = { turn: -4, tall: -5, sky: 0.31, tallSky: 0.35, line: 0.75, tallLine: 0.74, far: 1.0, tallFar: 1.05, fov: 8 };
// Moves only where the story turns; in between the camera shows the way
const PAIR = { turn: 3, tall: 2, sky: 0.36, line: 0.74, far: 2.0, tallFar: 1.4, fov: 4 };
// the two halves of a pair are seen from the same side, at the same height: only what stands there is another life
const HALL = { turn: 12, tall: -16, sky: 0.36, line: 0.74, far: 1.25, tallFar: 1.05, fov: 10 }, NIGHT = { turn: -8, tall: -6, sky: 0.40, line: 0.76, far: 0.9, tallFar: 0.9, fov: 8 };
// down the slope of Roppongi (keyakizaka.js): the head back so far that all of the tower at its end stands in the picture
// before the south exit: the front with its letters on the right, the lights of the road on the left, the three glass roofs between them
const EXIT = { turn: -16, tall: 7, sky: 0.45, line: 0.78, tallSky: 0.44, tallLine: 0.75, far: 0.95, tallFar: 0.95, fov: 8 };
const SLOPE = { turn: -8, tall: -12, sky: 0.44, line: 0.78, tallSky: 0.42, tallLine: 0.75, far: 0.9, tallFar: 0.9, fov: 8 };
const GLASS = { turn: 0, tall: 0, sky: 0.54, line: 0.82, tallSky: 0.46, tallLine: 0.7, far: 0.95, fov: 10 }, SCHOOL = shot('low', { turn: 10, tall: 4, sky: 0.46, far: 0.95, tallSide: 0.8 }), DAY = { turn: 20, tall: 12, sky: 0.44, line: 0.76, far: 2.3, tallFar: 1.6, fov: 2 }, NOON = { turn: -8, tall: -4, sky: 0.40, line: 0.76, far: 2, tallFar: 1.7, fov: -14 }, DUSK = shot('tele', { turn: -12, tall: -8 });
// the evening over the crossing of Shibuya: straight up the street behind it, the head back, so that the sky stands between the two round houses
const EVENING = { turn: -4, tall: -8, sky: 0.635, line: 0.87, tallSky: 0.41, tallLine: 0.745, far: 1.45, tallFar: 1.36, fov: 8 };
// the moat: over the railing to the water and the trains on the other bank, the lit house in the middle
const MOAT = { turn: -8, tall: -13, sky: 0.50, line: 0.86, tallSky: 0.42, tallLine: 0.76, far: 1.42, tallFar: 1.50, fov: 8 };
// evening in the valley: the head up a little, so that the pass and the sun over it stand in the picture; and the second pair of a day, the same shot with more sky, since the light is in it
const VILLAGE = { turn: -8, tall: -6, sky: 0.60, line: 0.85, tallSky: 0.55, tallLine: 0.80, far: 0.95, tallFar: 0.95, fov: 8 }, LATE = { ...PAIR, sky: 0.50, line: 0.78, tallSky: 0.48 };
// low on the road, the head back: the great gate against the stars; and from the lake's side back up at the town, the whole day going over it
const GATEUP = { turn: -4, tall: -4, sky: 0.71, line: 0.885, tallSky: 0.68, tallLine: 0.82, far: 1.0, tallFar: 1.0, fov: 18 }, LAKESIDE = { turn: -36, tall: -30, sky: 0.36, line: 0.76, tallSky: 0.42, tallLine: 0.70, far: 1.9, tallFar: 1.7, tallSide: -5, fov: 4 };
// up the red gully, a little from the right, the crowns over us; then the head goes back, to the top of the fall, and on the bridge we look round at it
const GULLY = { turn: -6, tall: -6, sky: 0.36, tallSky: 0.32, line: 0.76, far: 1.15, fov: 10 }, FALL = { turn: -14, tall: -27, sky: 0.46, tallSky: 0.36, line: 0.80, far: 1.2, fov: 14 }, FOOT = { ...FALL, turn: -34, tall: -50, far: 1.1 };
// low between the old stems, so that they go up out of the picture; to the oldest one, back to the way, and slowly round to the rope between the last two
const WOOD = { sky: 0.42, line: 0.80, far: 1.0, tallSky: 0.40, tallLine: 0.75, tallFar: 1.0, fov: 12 }, ROPE = { ...WOOD, sky: 0.46, tallSky: 0.43, far: 1.05 };
// at night over the roofs of the town, the school and the stars in the lake
const LAKENIGHT = { turn: 16, tall: 14, sky: 0.36, line: 0.76, tallSky: 0.40, tallLine: 0.72, far: 1.9, tallFar: 1.6, fov: 4 };
export const VIEWS = [
  // one place, one picture (../STORY.md): never the same shot twice running
  // over her desk; as the page rises, one looks up at it (lesson.js)
  { b: -13.5, turn: -3, tall: -4, sky: 0.42, line: 0.78, tallSky: 0.42, tallLine: 0.74, far: 1.0, tallFar: 0.95, fov: 14 },
  { b: -2.6, turn: -3, tall: -4, sky: 0.42, line: 0.78, tallSky: 0.42, tallLine: 0.74, far: 1.0, tallFar: 0.95, fov: 14 },
  // the gate: the picture doesn't change, only the head goes back, a sixth of the picture in the whole day. (turn: takes back the camera's own drift)
  { b: -0.6, turn: 0, tall: 0, sky: 0.61, line: 0.83, tallSky: 0.56, tallLine: 0.80, far: 0.95, tallFar: 0.9, fov: 14 },
  { b: 15.2, turn: -2.3, tall: -2.3, sky: 0.755, line: 0.885, tallSky: 0.68, tallLine: 0.86, far: 0.95, tallFar: 0.9, fov: 14, ease: 15.8 },
  { b: 17, turn: -2, tall: -3, sky: 0.33, line: 0.80, far: 1.2, tallSky: 0.42, tallLine: 0.72, tallFar: 1.1, fov: 12, ease: 2.6 },   // in her room, in her: near
  // the first look at the city, the head back; the crossing stands still and the line walks through it (crossing.js). Then one looks down again and goes
  { b: 33.4, turn: 10.4, tall: -0.4, sky: 0.71, line: 0.855, tallSky: 0.68, tallLine: 0.77, far: 1.289, tallFar: 1.368, tallSide: 1.6, fov: 23, ease: 2 },
  { b: 41.5, turn: 11, tall: 0.2, sky: 0.705, line: 0.86, tallSky: 0.675, tallLine: 0.775, far: 1.289, tallFar: 1.368, tallSide: 1.2, fov: 23, ease: 8 },
  { b: 47, turn: -1, tall: 0.8, sky: 0.61, line: 0.86, tallSky: 0.66, tallLine: 0.78, far: 1.289, tallFar: 1.368, tallSide: 0.8, fov: 22, ease: 5.5 },            // before the quick run of taps: round to the left, so that the way goes up the middle over the stripes
  { b: 52.5, turn: 5, tall: 4, sky: 0.52, line: 0.78, tallSky: 0.5, tallLine: 0.74, far: 1.35, tallFar: 1.0, tallSide: 0, fov: 14, ease: 5 },
  // along the platform, never square at it (then floor, train and slope lie across the picture like the bands of a flag): the way runs off into the depth, the train beside it
  { b: 59, turn: -8, tall: -8, sky: 0.42, line: 0.80, tallSky: 0.42, tallLine: 0.74, far: 0.90, tallFar: 1.0, fov: 8, ease: 3.4 },
  { b: 76, turn: 0, tall: 0, sky: 0.46, line: 0.78, tallLine: 0.7, far: 0.95, fov: 10, ease: 5 },   // over the page, between the telephones
  // the refrain, from day to day: her lake and his city, always the same shot
  { b: 89, ...PAIR, ease: 4 }, { b: 96.4, ...PAIR }, { b: 99.4, ...LATE, ease: 3 }, { b: 106, ...LATE },
  { b: 109.6, ...HALL, ease: 4 }, { b: 121, ...HALL },
  { b: 124.4, ...TERRACE, ease: 4 }, { b: 126.4, ...TERRACE },
  // the climb (climb.js, climb2.js)
  { b: T.CLIMB + 2.4, ...GULLY, ease: 3 }, { b: T.CLIMB + 11, ...GULLY }, { b: T.CEDARS - 6, ...FALL, ease: 6 }, { b: T.CEDARS - 1.8, ...FOOT, ease: 4 }, { b: T.CEDARS - 0.4, ...FOOT },
  { b: T.CEDARS + 3, turn: -2, tall: -9, ...WOOD, ease: 3.4 }, { b: 161.4, turn: -18, tall: -23, ...WOOD, ease: 4 }, { b: 166.5, turn: 0, tall: 0, ...WOOD, ease: 4 }, { b: T.CORDS - 2.6, turn: -25, tall: -24, ...ROPE, ease: 7 }, { b: T.CORDS - 0.4, turn: -26, tall: -25, ...ROPE },
  ...climbViews({ cords: T.CORDS, leaf: T.LEAF, rim: T.RIM, bowl: T.BOWL, end: T.CAFE - 1 }),
  // to the crown the line crosses the whole street without a tap: meanwhile the picture turns to look up the street, so that one sees where it goes on
  { b: 262.2, ...STREET, ease: 3.8 }, { b: 265.4, ...STREET }, { b: 269.4, ...TERRACE, ease: 4 }, { b: 270.6, ...TERRACE },
  { b: 274.4, ...GLASS, ease: 3.8 }, { b: 278.6, ...GLASS }, { b: 281.8, ...GATEUP, ease: 3.2 }, { b: 286.6, ...GATEUP },
  { b: 289.6, ...GLASS, ease: 3.4 }, { b: 302.6, ...GLASS },
  { b: 305.6, ...SCHOOL, ease: 3.4 }, { b: 317.2, ...SCHOOL },
  { b: 321.8, ...LAKESIDE, ease: 4.6 }, { b: 325.6, ...LAKESIDE }, { b: 330.2, ...DAY, ease: 4.6 }, { b: 334.6, ...DAY },      // (it rests while evening falls, and only then turns back)
  { b: 337.6, ...NOON, ease: 2.4 }, { b: 342.6, ...NOON },
  { b: 345.4, ...VILLAGE, ease: 2.8 }, { b: 350.6, ...VILLAGE }, { b: 353.6, ...EVENING, ease: 3 }, { b: 357.6, ...EVENING }, { b: 361.6, ...DUSK, ease: 4 }, { b: 366.4, ...DUSK },
  { b: 370, ...MOAT, ease: 3.6 }, { b: 373.6, ...MOAT }, { b: 377.6, ...PAIR, ease: 4 }, { b: 381.4, ...PAIR }, { b: 385.4, ...SLOPE, ease: 4.4 }, { b: 390.6, ...SLOPE },
  { b: 394.8, ...LAKENIGHT, ease: 4.4 }, { b: 399.4, ...LAKENIGHT }, { b: 403.6, ...EXIT, ease: 4.4 }, { b: 409, ...EXIT, turn: 2, tall: 10, ease: 5.4 },      // (over the school and the dark water, then a street again; it looks after the hall a little as we pass)
  // the last tap is at 412.75; from there on LEVEL.still
  { b: 413.6, turn: -52.5, tall: -52.5, sky: 0.60, line: 0.80, far: 1.0, tallFar: 1.0, fov: 12, ease: 4.4 },
];
