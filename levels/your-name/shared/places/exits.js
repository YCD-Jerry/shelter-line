// In front of which station? Two of them, after the real ones: 'south', the south exit of Shinjuku (southexit.js), and 'sendagaya', the small old
// station under the motorway (sendagaya.js). What their halls and gates share is in gates.js, what stands at their kerbs in kerbside.js.
//
//   const S = yield* exit(W, b0, b1, { place: 'south', ... })      with light.exit; everything else goes on to the place itself (hall, wet, seed; spring; the south exit has a night too: time: 'night' with SOUTHLIGHT)
//   Gives back { at(u, s), len, RY, X, face }: X metres along from b0 to the middle of the gates; face: how far to the right one may run beside the line
import { southExit } from './southexit.js';
import { sendagaya } from './sendagaya.js';

export { PLACES, flash, backWall, wayBoard, gateBody } from './gates.js';
export function* exit(W, B0, B1, { place = 'south', ...o } = {}) { return yield* (place === 'south' ? southExit : sendagaya)(W, B0, B1, o); }
