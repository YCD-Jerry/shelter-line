// The shots of the film: how a place is looked at. One place, one shot, and never the same one twice running: a level
// that is always seen from behind the line at the same height looks like one place, whatever is built in it.
//   VIEWS = [{ b: 0, ...shot('wide') }, { b: 32, ease: 6, ...shot('tele', { turn: -8 }) }, …]
// The second argument changes what the place needs changed. All of them can be played: the way ahead stays in the picture.
const SHOTS = {
  follow: { sky: 0.33, turn: 8, far: 1.1, fov: 8 },                                                       // behind the line, the everyday one: at most a third of a chapter
  wide:   { sky: 0.42, turn: 14, far: 2.2, fov: 2, line: 0.72, tallFar: 1.5 },                            // the line small in a big country: arriving, being alone
  tele:   { sky: 0.4, turn: -6, far: 2.4, fov: -20, line: 0.74, tall: -4, tallFar: 1.5 },                 // a long lens: what stands far off comes near and big. A torii, the tree, the tower, the moon, the comet
  side:   { sky: 0.42, turn: 50, far: 1.25, fov: 2, line: 0.7, tall: 24, tallFar: 1.15 },                 // from the side: the place passes by like a frieze. Walking, running, a train, two people face to face
  above:  { tilt: 30, turn: -20, far: 1.7, tall: -10, tallTilt: 20, tallFar: 1.25 },                      // looking down: roofs, a crossing, umbrellas, a crowd, a wheel of flowers. 8 to 16 beats at a time
  low:    { sky: 0.55, turn: -24, far: 0.75, fov: 12, line: 0.78, tall: -12, tallSky: 0.45, tallFar: 0.8 }, // near the ground, flowers in front of the lens, much sky: close to a person, a fall, wonder
  brink:  { sky: 0.355, turn: 90, far: 2.35, fov: 7, line: 0.75, tall: 74, tallSky: 0.36, tallLine: 0.74, tallFar: 2.3 },   // from out over the slope, across the way and into the bowl behind it: only for the rim of the crater
  bridge: { sky: 0.45, turn: 86, far: 2.0, fov: 3, line: 0.73, tall: 72, tallSky: 0.42, tallFar: 1.7 },   // across a long bridge that lies straight over the picture, and out over the city behind it
  signals: { sky: 0.66, turn: -10, far: 1.15, fov: 20, line: 0.86, tall: -6, tallSky: 0.55, tallFar: 1.0 },   // low, the head put back: tall houses over a crossing. 6 to 10 beats
  front:  { sky: 0.40, turn: 62, far: 1.75, fov: 6, line: 0.74, tall: 54, tallSky: 0.38, tallFar: 1.6 },    // along the front of a big house: its open hall and its board fill the right half, the street goes away on the left
};
export const shot = (name, own) => { if (!SHOTS[name]) throw new Error(`no shot called ${name}`); return { ...SHOTS[name], ...own }; };
