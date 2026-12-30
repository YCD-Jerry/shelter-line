// Up to which beat the first stretch of a chapter reaches: that much is built before the start, the whole while it is played (shared/two/shell.js; made.cjs, programs.cjs).
// A chapter that is not named here is built whole before the start. It must be long enough for the whole to be built meanwhile, and end where no place is about to change: four beats before the next one begins.
// start: the stretches before that one, each built by a helper of its own that takes over from the one before (shell.js, plan). The first of them is what the player waits for: one or two places, some five
// seconds after the tap (main.js, enough); it must last until the next is built, and has its own list of programs (programs.cjs). Measure with a phone's settings before changing a number here
module.exports = { ch1: 70.5, ch2: 108, ch3: 146.9, ch4: 67.9, start: { ch1: [38.6], ch2: [-4.1, 28], ch3: [75.9], ch4: [-21.9, -5.1] } };
