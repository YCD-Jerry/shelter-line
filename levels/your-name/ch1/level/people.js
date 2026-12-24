// The two of them, where the story needs them. She is always on the left and he on the right; they never stand in one place
// together, whatever it looks like: he sees her village, she sees his roof.
import { mitsuha, taki } from 'places/duo.js';
import { stand } from 'places/stand.js';

const her = (look, pose) => mitsuha({ look, pose }), him = (look, pose) => taki({ look, pose });
// the spot stays free of whatever the place sets out after this (people, stalls)
const put = (W, o, q) => { stand(W, o, q); (W.taken || (W.taken = [])).push({ x: o.position.x, z: o.position.z, c: 1, s: 0, hw: 2.6, hd: 2.6, H: 9, low: 0, place: W.cur }); return o; };
const only = (W, o, from, to = 1e9) => { W.each((b) => { o.visible = b > from && b < to; }); return o; };
// awake, at the open side of the house: is this my room?
export const awake = (W) => put(W, her('uniform', 'back'), { b: 2.2, x: 0.76, head: 0.26, foot: 0.80, face: 20 });
// red turns to blue between them
export function swap(W) { put(W, her('uniform', 'turn'), { b: 24.9, x: 0.14, head: 0.30, foot: 0.90 }); put(W, him('uniform', 'back'), { b: 24.9, x: 0.85, head: 0.27, foot: 0.90 }); }
// in his town, in the rain: two umbrellas, one coming, one going
export function passing(W) { put(W, her('uniform', 'umbrella'), { b: 48.6, x: 0.16, head: 0.34, foot: 0.92, face: 'here' }); put(W, him('uniform', 'umbrella'), { b: 54.2, x: 0.84, head: 0.30, foot: 0.92 }); }
// he has found the tree that he had drawn
export const found = (W, H) => put(W, him('uniform', 'back'), { b: 83.2, x: 0.83, head: 0.26, foot: 0.90, ground: H });
// up on the rim: two small figures far ahead, the whole way; the two hands, and the light between them. The sun is gone, and
// what is left of the other line goes up round one of them
export function dusk(W, H) {
  put(W, her('night', 'reach'), { b: 125.4, x: 0.24, head: 0.24, foot: 0.90, face: 'right', ground: H }); put(W, him('dusk', 'reach'), { b: 125.4, x: 0.78, head: 0.20, foot: 0.90, face: 'left', ground: H });
  only(W, put(W, him('dusk', 'stand'), { b: 137.2, x: 0.22, head: 0.32, foot: 0.84, ground: H }), 133.4);
}
// the night the comet came: both look up
export function festival(W) { put(W, her('yukata', 'up'), { b: 152.2, x: 0.17, head: 0.30, foot: 0.93 }); put(W, him('boy', 'up'), { b: 157.8, x: 0.80, head: 0.34, foot: 0.90 }); }
// years later, on the stairs of the title
export function later(W) { put(W, him('suit', 'turn'), { b: 172.4, x: 0.82, head: 0.36, foot: 0.90 }); put(W, her('adult', 'turn'), { b: 172.4, x: 0.18, head: 0.38, foot: 0.90 }); }
// before the door
export const door = (W) => put(W, her('winter', 'back'), { b: 203, x: 0.76, head: 0.28, foot: 0.90 });
