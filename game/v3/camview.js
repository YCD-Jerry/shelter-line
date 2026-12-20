// The everyday camera's view, section by section (round 10, 2026-12-19, after the official level 情人节 studied frame
// by frame). There the camera never cuts and never runs off for a close-up and back: each place has a view of its own
// (the bedroom seen side on along its wall, the piers low toward the sun, the waiting hall from high up along the
// aisle), and between places the camera turns slowly over to the next view (about 90 degrees in three seconds round
// the wardrobe) while you keep playing, the head of the line near the middle and the next turns always in sight.
//
// Here each section has a view: turn (degrees off our usual diagonal look; + looks more along +Z (B), - more along +X (A)), tilt (degrees down from level; the usual is 40 wide / 46 tall) and far (distance
// times the usual). Between two keys the view eases over `ease` beats, ending on the second key's beat.
// main.js (updateCam) and world.js (camGuess, which places trees and lamps out of the sight lines) both read it.
export const VIEWS = [
  { b: 0, turn: 0, tilt: 0, far: 1 },              // her room in the morning, the glass room at night: the high everyday view
  { b: 22.6, turn: -6, tilt: -9, far: 1.1, ease: 4 }, // bar 6.4: her room's walls go and the glass grows up round it: a little lower and back, to see it rise
  { b: 28, turn: 0, tilt: -6, far: 1.04, ease: 4 },  // (and on under the glass, low enough that the glasshouse's walls and ribs arch up at the sides of the picture; round 13)
  { b: 46, turn: -6, tilt: 2, far: 1, ease: 4 },
  // bars 12.4-16 (Jerry 2026-12-19: the earth blocks just popped up; the film moves the camera there): a slow crane move
  // while the land is built, round to one side and down so the masses rise against the sky, then on round the other way
  { b: 51, turn: 16, tilt: -4, far: 1.04, ease: 4.5 },
  { b: 57, turn: -12, tilt: -3, far: 1.02, ease: 5.5 },
  { b: 62.5, turn: -6, tilt: 0, far: 1, ease: 4.5 },    // the slabs of earth fly in: a little higher, a little round
  { b: 75, turn: -14, tilt: -5, far: 1, ease: 5 }, // the canyon in colour: lower, round along the long runs toward +X (bars 19-20, 23)
  { b: 91.3, turn: 8, tilt: -9, far: 1.3, ease: 4 },  // bar 23.4: up and back, round to the right, so the whole of the big tree's move is seen
  { b: 97.6, turn: -14, tilt: -5, far: 1, ease: 4 }, // (and back down once it has its roots in, for the taps of bar 24.4)
  { b: 103, turn: 14, tilt: -5, far: 1, ease: 4.5 }, // late afternoon gold, the snow trees: round the other way, toward the low sun
  { b: 108, turn: -10, tilt: 4, far: 0.98, ease: 4.5 },   // (round 11, Jerry 2026-12-20: from the trees into the cave and out onto the snow the view turns, slowly, one way then the other, never back and forth in a hurry) // the icicle cave: higher, down between the icicles
  { b: 117, turn: 12, tilt: -6, far: 1, ease: 5 }, // the aurora: lower
  { b: 121, turn: 0, tilt: -15, far: 0.96, ease: 4.5 }, // and lower still while you play, the sky coming into the top of the picture (then main.js's skyPose looks up)
  { b: 131, turn: 6, tilt: 5, far: 1.08, ease: 5 }, // the meadow: higher and wider (Jerry 2026-12-19: like the film, she runs free over it)
  { b: 151, turn: -10, tilt: 3, far: 1.08, ease: 6 }, // up on the high ground: round the other way, out over the hills
  { b: 194, turn: 0, tilt: 4, far: 0.98, ease: 5 }, // the bamboo shallows: higher, down into the water
  { b: 202, turn: -14, tilt: -8, far: 1.06, ease: 6 }, // (round 11) the shallows: slowly lower and round, so the jumps from crystal to crystal are seen from the side
  { b: 211, turn: 10, tilt: -3, far: 1.02, ease: 7 }, // the ice cliff under the purple night: a long, slow turn the other way, begun before the line is up
  { b: 218.5, turn: 22, tilt: -6, far: 1.04, ease: 6 }, // and on round, a little back, toward the frozen falls and the valley
  { b: 226, turn: 16, tilt: 2, far: 1, ease: 5 },   // the bathroom: a doll's house from above, round toward the window
  { b: 229.4, turn: 4, tilt: -1, far: 1, ease: 4 }, // (round 11, Jerry 2026-12-20) bar 58: slowly a little lower and round back, so the window wall comes up the picture and the planet is seen through it, with no cut
  { b: 234.5, turn: 0, tilt: -5, far: 1, ease: 4 }, // the black and white wood: low, down the road toward the far light
  { b: 248.5, turn: 10, tilt: 2, far: 1, ease: 4 }, // her room at dusk
  { b: 257.6, turn: 4, tilt: -9, far: 1.08, ease: 4 },  // (round 12) bar 65.1: her room a glass box in the sky: lower and back, to see the box afloat over the clouds ahead
  { b: 261.8, turn: 6, tilt: -10, far: 1.0, ease: 4.5 }, // the street on her tablet: lower, round to look down the street between the houses
  { b: 267, turn: 0, tilt: -13, far: 0.98, ease: 4.5 },  // rebuilt, real: lower still, the wires across the sky and the light pillar far down it
  { b: 273.6, turn: -6, tilt: -6, far: 0.96, ease: 4 },  // (round 13) bar 69: the golden room: a little closer, round toward the sunny screens
  { b: 279.6, turn: 8, tilt: -12, far: 1.0, ease: 4.5 },  // the cherry path: low, looking down it toward the bright door
  { b: 283.8, turn: 0, tilt: -2, far: 1.06, ease: 4 },    // the white: back up and wider, the rows of pixels
  { b: 287.8, turn: -4, tilt: 9, far: 1.14, ease: 4 },    // falling: higher and further back, looking down past the island into the purple whirl
];
const sm = k => k * k * k * (k * (k * 6 - 15) + 10);
// the view at beat b (portrait: a tall picture): { turn (radians), tilt (degrees, add to the usual), far }
export function viewAt(b, portrait) {
  const q = portrait ? 0.5 : 1;     // a tall picture is narrow: turn half as far, or the way ahead runs off its side
  let A = VIEWS[0];
  for (let i = 1; i < VIEWS.length; i++) {
    const B = VIEWS[i];
    if (b >= B.b) { A = B; continue; }
    const e = B.ease || 4, k = (b - (B.b - e)) / e;
    if (k <= 0) break;
    const t = sm(Math.min(1, k));
    return { turn: q * (A.turn + (B.turn - A.turn) * t) * Math.PI / 180, tilt: A.tilt + (B.tilt - A.tilt) * t, far: A.far + (B.far - A.far) * t };
  }
  return { turn: q * A.turn * Math.PI / 180, tilt: A.tilt, far: A.far };
}
