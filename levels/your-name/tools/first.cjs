// Up to which beat the first stretch of a chapter reaches: that much is built before the start, the whole while it is played (shared/two/shell.js; made.cjs, programs.cjs).
// A chapter that is not named here is built whole before the start. It must be long enough for the whole to be built meanwhile, and end where no place is about to change: four beats before the next one begins.
// start: the stretches before that one, each built by a helper of its own that takes over from the one before (shell.js, plan). The first of them is what the player waits for, at most twelve seconds after the tap
// (Jerry, 12-30), and nothing shall be felt of the change to the next one: so there is one change in a song and not two, and the beginning is long enough for the whole to be built gently beside it (a phone's settings
// here: the beginnings stand after 5, 11, 8 and 9 s, the wholes after 18, 53, 37 and 35). A slow device stops at an earlier change of place (main.js, enough), and the next one then goes as far as this one should have.
// The beginning has its own list of programs (programs.cjs). Measure with a phone's settings before changing a number here
module.exports = { ch1: 70.5, ch2: 83, ch3: 114, ch4: 44, start: { ch1: [70.5], ch2: [83], ch3: [114], ch4: [44] } };
