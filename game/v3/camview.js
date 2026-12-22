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
  // her room in the morning: it opens low and close among her things, the tall windows and shelves standing up round them,
  // comes round past the bear, and rises to the high everyday view before the walls go
  { b: 0, turn: 9, tilt: -13, far: 0.9, fov: 5 },
  { b: 8.4, turn: -8, tilt: -11, far: 0.94, ease: 6, fov: 6 },
  { b: 14.6, turn: 5, tilt: 3, far: 1.02, ease: 5 },
  { b: 22.6, turn: -6, tilt: -9, far: 1.1, ease: 4 }, // bar 6.4: her room's walls go and the glass grows up round it: a little lower and back, to see it rise
  { b: 28, turn: 0, tilt: -6, far: 1.04, ease: 4 },  // (and on under the glass, low enough that the glasshouse's walls and ribs arch up at the sides of the picture; round 13)
  { b: 46, turn: -6, tilt: 2, far: 1, ease: 4 },
  // bars 12.4-16 (Jerry 2026-12-19: the earth blocks just popped up; the film moves the camera there): a slow crane move
  // while the land is built, round to one side and down so the masses rise against the sky, then on round the other way
  { b: 51, turn: 16, tilt: -4, far: 1.04, ease: 4.5 },
  { b: 57, turn: -12, tilt: -3, far: 1.02, ease: 5.5 },
  { b: 62.5, turn: -6, tilt: 0, far: 1, ease: 4.5 },    // the slabs of earth fly in: a little higher, a little round
  { b: 75, turn: -14, tilt: -5, far: 1, ease: 5 }, // the canyon in colour: lower, round along the long runs toward +X (bars 19-20, 23)
  { b: 79.4, turn: -10, tilt: -16, far: 0.94, ease: 3.4 }, // (round 18, Jerry 2026-12-21 05:08: the film looks up at the mesa the flood bursts from) in bar 20's rest the view sinks and lifts its eyes: the mesa ahead, its foaming top, the torrent
  { b: 84.6, turn: -10, tilt: -15, far: 0.95, ease: 2 },
  { b: 87.6, turn: -12, tilt: -14, far: 0.96, ease: 3 },
  { b: 91.3, turn: 8, tilt: -9, far: 1.3, ease: 4 },  // bar 23.4: up and back, round to the right, so the whole of the big tree's move is seen
  { b: 97.6, turn: -14, tilt: -5, far: 1, ease: 4 }, // (and back down once it has its roots in, for the taps of bar 24.4)
  { b: 103, turn: 14, tilt: -5, far: 1, ease: 4.5 }, // late afternoon gold, the snow trees: round the other way, toward the low sun
  { b: 108, turn: -10, tilt: 4, far: 0.98, ease: 4.5 },   // (round 11, Jerry 2026-12-20: from the trees into the cave and out onto the snow the view turns, slowly, one way then the other, never back and forth in a hurry) // the icicle cave: higher, down between the icicles
  { b: 117.6, turn: 8, tilt: -16, far: 0.98, ease: 4.4 }, // the aurora (round 14, Jerry 2026-12-20: see it very early): from the cave's mouth on, down and level enough that the sky ahead and the aurora in it fill the top of the picture
  { b: 121.4, turn: 0, tilt: -21, far: 0.94, ease: 3.8 }, // and lower still while you play (then main.js's skyPose looks up into it)
  { b: 131, turn: 6, tilt: 5, far: 1.08, ease: 5 }, // the meadow: higher and wider (Jerry 2026-12-19: like the film, she runs free over it)
  { b: 151, turn: -10, tilt: 3, far: 1.08, ease: 6 }, // up on the high ground: round the other way, out over the hills
  { b: 194, turn: 0, tilt: 4, far: 0.98, ease: 5 }, // the bamboo shallows: higher, down into the water
  { b: 202, turn: -14, tilt: -8, far: 1.06, ease: 6 }, // (round 11) the shallows: slowly lower and round, so the jumps from crystal to crystal are seen from the side
  // the crystal ridge (Jerry 2026-12-20 16:09: the camera's distance, angle and height must change as the picture goes on, as in the official levels):
  { b: 209.5, turn: 4, tilt: -10, far: 0.86, ease: 5 },  // landing on the ridge: low and close, along the ice, the crystals standing up into the frame
  { b: 214, turn: -8, tilt: 12, far: 1.06, ease: 6 },     // then up high, looking down: the ridge winding through the crystal forest, the valley deep on both sides
  { b: 219.5, turn: 16, tilt: -4, far: 0.9, ease: 6 },   // and round and down again, closer, toward the crown
  { b: 226, turn: 16, tilt: 2, far: 1, ease: 5 },   // the bathroom: a doll's house from above, round toward the window
  { b: 229.4, turn: -18, tilt: -12, far: 0.95, ease: 4 }, // (round 11, Jerry 2026-12-20) bar 58: slowly a little lower and round back, so the window wall comes up the picture and the planet is seen through it, with no cut
  { b: 234.5, turn: 0, tilt: -10, far: 1, ease: 4 }, // the black and white wood: low, down the road toward the far light
  { b: 248.5, turn: 10, tilt: 2, far: 1, ease: 4 }, // her room at dusk
  { b: 252.6, turn: 20, tilt: -8, far: 0.94, ease: 4 }, // (round 14) and slowly round and down toward her bed, the bear on it, the blue window behind (no cut)
  { b: 257.6, turn: 4, tilt: -9, far: 1.08, ease: 4 },  // (round 12) bar 65.1: her room a glass box in the sky: lower and back, to see the box afloat over the clouds ahead
  { b: 261.8, turn: 6, tilt: -10, far: 1.0, ease: 4.5 }, // the street on her tablet: lower, round to look down the street between the houses
  { b: 267, turn: 0, tilt: -13, far: 0.98, ease: 4.5 },  // rebuilt, real: lower still, the wires across the sky and the light pillar far down it
  { b: 273.6, turn: -6, tilt: -6, far: 0.96, ease: 4 },  // (round 13) bar 69: the golden room: a little closer, round toward the sunny screens
  { b: 279.6, turn: 8, tilt: -12, far: 1.0, ease: 4.5 },  // the cherry path: low, looking down it toward the bright door
  { b: 283.8, turn: 0, tilt: -2, far: 1.06, ease: 4 },    // the white: back up and wider, the rows of pixels
  { b: 287.0, turn: -4, tilt: -9, far: 1.0, ease: 4 },    // (round 16) falling, the ten taps: low, down the tunnel of petals toward the white light (the film)
  // round 14, bars 73-122; round 15 (Jerry 2026-12-20 16:09: the official levels keep changing the camera's distance,
  // height and pitch as the picture goes on, often from fairly high, so their sets read in depth; ours stayed at one
  // height): in every place the view now goes between a high one, looking down onto the set (tilt +9 to +12), and a low,
  // close one where things stand up into the frame (tilt -8 to -12, far 0.86 to 0.92), about one of each every 12-16
  // beats, each move eased over 5 to 6 beats, never in a hurry
  { b: 291.6, turn: 6, tilt: 11, far: 1.0, ease: 4 },      // bar 73.3: the park in summer, first from high: the lawn, the paths, the swings ahead
  { b: 297.0, turn: -10, tilt: -10, far: 0.88, ease: 5.5 }, // down low and close by the second swing set, its frame standing up into the picture
  { b: 303.0, turn: 12, tilt: 9, far: 1.0, ease: 5.5 },     // and up again over the sandbox and the trees
  { b: 308.4, turn: -8, tilt: 12, far: 1.0, ease: 5 },      // her room at night from above: a doll's house
  { b: 313.6, turn: 4, tilt: -9, far: 0.88, ease: 5 },      // down among her things, close
  { b: 318.8, turn: 10, tilt: -6, far: 0.92, ease: 5 },     // his desk of screens: low, the screens standing up
  { b: 322.0, turn: -4, tilt: 10, far: 1.0, ease: 3 },      // up over the desk as the room changes
  { b: 327.6, turn: 6, tilt: -10, far: 0.88, ease: 5.5 },   // the kitchen: down low toward the tree and its lights
  { b: 333.8, turn: 10, tilt: -9, far: 0.92, ease: 5.5 },   // the shrine: low, down the path under the cherries
  { b: 339.2, turn: -6, tilt: 11, far: 1.02, ease: 5 },     // then high over the blossom, the gates ahead
  { b: 344.4, turn: 12, tilt: 5, far: 0.96, ease: 5 },      // round and a little lower: the gates standing over the two lines (seen through, not into their beams)
  { b: 350.4, turn: -10, tilt: 12, far: 1.02, ease: 5.5 },  // the hangar from high: the scaffold, the pod being built
  { b: 356.0, turn: 8, tilt: -10, far: 0.88, ease: 5.5 },   // down beside the scaffold, close
  { b: 361.6, turn: -12, tilt: 9, far: 1.0, ease: 5.5 },    // up again over the floor of the hangar
  // the ridge, the bridge, the pillar (zone_launch.js; fov: a wider picture, so the far shore and the planet's foot come in at the top)
  { b: 368.6, turn: 4, tilt: -23, far: 0.98, ease: 6, fov: 13 },    // low along the ridge, the city below on the left, the planet over the bay
  { b: 374.0, turn: -8, tilt: 9, far: 1.08, ease: 5, fov: 4 },      // up: the streets under the ridge, going dark
  { b: 379.6, turn: 10, tilt: -13, far: 0.97, ease: 5, fov: 8 },    // down again on the cape, as the amber line stops there
  { b: 386.4, turn: -6, tilt: -24, far: 1.25, ease: 6, fov: 16 },   // the long rest: slowly back and low, the bridge running out toward the tower
  { b: 391.8, turn: 0, tilt: -21, far: 1.08, ease: 4.6, fov: 15 },  // the pillar
  { b: 399.0, turn: -6, tilt: 10, far: 1.0, ease: 5.5 },    // the dark of the sim from above: the path of dark glass, her tablet's windows round it
  { b: 405.6, turn: 10, tilt: -10, far: 0.88, ease: 5.5 },  // down among the windows, close
  { b: 413.0, turn: -12, tilt: 11, far: 1.02, ease: 6 },    // up high again
  { b: 421.0, turn: 12, tilt: -10, far: 0.95, ease: 6 },    // (and round, slowly, past the memory going by)
  { b: 429.6, turn: -4, tilt: 9, far: 1.0, ease: 6 },       // up, the dark opening out
  { b: 441.2, turn: 0, tilt: -22, far: 0.9, ease: 5 },     // the mirror (zone_isle.js): low over the water as the mist lifts, the horizon and its clouds in view
  { b: 447.4, turn: 10, tilt: 10, far: 1.0, ease: 5.5 },    // then from high: the sky in the water under the line
  { b: 452.6, turn: 2, tilt: -12, far: 0.94, ease: 5 },     // and low once more before the stars
  { b: 458.4, turn: -6, tilt: -20, far: 1.0, ease: 5 },     // the flight (zone_stars.js): low, looking far out, the pyramid small ahead
  { b: 466, turn: 8, tilt: 6, far: 1.04, ease: 6 },         // high: the depth under the line, the nebula sliding by
  { b: 474, turn: -22, tilt: -18, far: 0.94, ease: 6 },      // low again: the pyramid growing
  { b: 481, turn: -26, tilt: -22, far: 1.02, ease: 5 },        // under it as the door opens
];
const sm = k => k * k * k * (k * (k * 6 - 15) + 10);
// the view at beat b (portrait: a tall picture): { turn (radians), tilt (degrees, add to the usual), far }
export function viewAt(b, portrait) {
  const q = portrait ? 0.5 : 1;     // a tall picture is narrow: turn half as far, or the way ahead runs off its side
  let A = VIEWS[0];
  for (let i = 1; i < VIEWS.length; i++) {
    const B = VIEWS[i];
    if (b >= B.b) { A = B; continue; }
    const e = Math.min(B.ease || 4, B.b - A.b), k = (b - (B.b - e)) / e;     // (never longer than the gap: seven moves began before the one before them had ended, and the view jumped, by up to 0.9 m, at beat 209.5)
    if (k <= 0) break;
    const t = sm(Math.min(1, k));
    return { turn: q * (A.turn + (B.turn - A.turn) * t) * Math.PI / 180, tilt: A.tilt + (B.tilt - A.tilt) * t, far: A.far + (B.far - A.far) * t, fov: (portrait ? 0.4 : 1) * ((A.fov || 0) + ((B.fov || 0) - (A.fov || 0)) * t) };
  }
  return { turn: q * A.turn * Math.PI / 180, tilt: A.tilt, far: A.far, fov: (portrait ? 0.4 : 1) * (A.fov || 0) };
}
