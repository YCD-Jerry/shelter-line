// It comes apart: with the red piece go the bits that came off with it, none of them another way than it goes. They belong to the
// comet, so they are drawn where it is drawn, in the sky itself (engine/skies.js, skBits): clouds, hills, trees and houses stand before them.
//   shards(W, split)      the beat it comes apart
import { SKY } from 'engine/skies.js';

export function shards(W, split, till = split + 64) { W.each((b) => { const T = b - split; SKY.train.value.set(Math.max(0, T), T > 0 && b < till ? 1 : 0); }); }
