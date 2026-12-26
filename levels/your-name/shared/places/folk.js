// The others: people in the street, at the festival, on the platform and in the train, drawn the same way as everybody in this
// level (ink.js) but quieter, so that they never draw the eye. They are ordinary people of our own: nobody in particular.
//
//   import { crowd } from 'places/folk.js';
//   crowd(W, [[x, z, turn, walks 0..1, -, own, y], ...], { seed, y, wear, do: [...], hurry })
//   wear    town     what one wears in spring (as it is without `wear`)      summer   light things, bare arms
//           festival yukata, women, men, children, and some in summer things      class   pupils in their summer uniform
//           office   suits, shirts, blouses with skirts      winter   long coats and scarves      school   uniforms
//   do      what those who don't walk do, any of: stand, talk (two together), phone, photo (hold one up), sky (look up), point,
//           turn, wave;  in a train: sit (most with a phone), rest (hands in the lap), doze or read (the feet are where he is put, the seat is 0.42 high and its back
//           0.45 behind them, in real metres), strap (he stands, and holds a ring that hangs 1.80 high);  at a school desk (0.70 high,
//           its middle 0.28 before his feet): write, chin (in his left hand, he looks out to the left; chinR to the right), attend;
//           at a table (as high, its edge at most 0.10 before his feet, the chair as in the train): chat (he talks, one hand helps), hear
//           (listens, both hands round a cup), sip, wine (raises a glass), dine (with a fork), glee (laughs). Cup, glass and fork they bring
//           themselves, plates and dishes are the room's: the middle of a plate lies 0.235 before the feet
//   hurry   true: whoever walks runs
//   scramble  true: a crossing where one goes any way: who has no way across, because the line comes there, goes along beside it
//   when      [[from, to], ...] in beats: this crowd is only there then, as where the hours of a day fly past and nobody stands for long. They come and go one by one, each fading in or out,
//             the last of them `over` (1) beats after the first. What comes in place of them begins when they end
//   shift     crowds that take turns at one place (one for each hour) get a number each: they need not make room for each other
//   street    (x, z) => metres: a street without pavements (centergai.js), where those on foot go from wall to wall, and how high it lies there, because it climbs (one such street in a place); each in the list is
//             told his height there as well. Without it they are taken for people on the road as soon as others stand on a pavement near by, and what lies higher than those below is a wall to them
//   pairs   0..1: how many of those who walk have somebody with them (without it as many as is usual with these clothes): pupils and friends who talk,
//           couples hand in hand, a grown-up with a child, two old people. They are taken from the list, whoever is near and goes the same way;
//           in one's own words: { who: 'casualF', with: { who: 'casualM' }, how: 'hand' }      (how: hand, talk, lead; back: he carries the other on his back,
//           a child or somebody old, walking or standing, with pose 'sky' both look up; without it as it suits the two.  side: 1 the other one is on his left, -1 on
//           his right; on his back: at which shoulder the face lies)
//   umbrellas  0..1: how many of them have one up, in rain or snow (folkrain.js): black, navy, grey, many of clear plastic, now and then one with a colour; with `wear: 'winter'` a little snow lies on it.
//           Couples share one, friends who talk have one each and go further apart; who carries somebody, has a child by the hand, runs or sits has none. A single one: `umbrella: false`, or one of HUES
//   tired   0..1: how many of the grown-ups have a child on their back (without it as many as is usual there: at a festival one in twelve)
//   own     { who, pose, hair, a, b, print, trim, tone, ph, with, how, side, kits, lacks }: a single one told exactly; what isn't told is chosen. kits: ['scarf', 'glasses']: these things and no others (KIT in folkbody.js); lacks: ['ears']: whatever he gets, but not these
//   up      { at: [176, 178], way: 0.97 }: between these two beats of the song they stop, one after the other, turn toward `way` (radians from +x to +z) and look
//           up at the sky; who has a telephone holds it up, a child or two point; from then on they stay like that (folkup.js). Without `at` they have
//           been looking for long: nobody walks, and `turn` in the list doesn't count
//   cuts    at most so many kinds of clothes and hair in this crowd (each is a few draws)
//   aboard  true: they ride in a train, which moves them along and shows them or not. (Everybody else who would hide the next corner from the player just before its tap, or stand where a lead runs
//           (userData.where), is not there: that is seen to when the whole level stands)
//   fine: 0 all of them plain, without a shadow (for their picture in a pane of glass)
//   What comes back is what a wet road shows of them (reflects(W, [...]), or `seen` in tokyo.js); all their meshes are in its `all`: to take them out
//   of the picture for a while, `visible = false` on each (of all of them: a crowd is there or not)
//   person({ who: 'yukataF', pose: 'sky', a, b, print, hair })      one of them by himself, life-size
//   acts(W, her, [[12, 'toClass']])     and what she does at which beat: a teacher made with pose 'board' (she writes on a blackboard whose face is 0.50 before
//           her feet, a book in her left hand) turns round to the class at beat 12, steps and all, and goes on with 'lecture'; 'toBoard' brings her back
//   who     officeM officeF shirtM blouseF · summerF summerM casualF casualM · coatF coatM · schoolF schoolM · yukataF yukataM
//           summerSchoolF summerSchoolM teacher · kidYukata kidF kidM · oldF oldM · cook waiterM waiterF     (what a and b are on each: folkwear.js)
//           a cook works, pose 'cook', at a counter 0.90 high whose edge is 0.17 before his feet: he sets out plates ('plate') or stirs in the
//           pan he holds ('stir'). Who waits at table carries a tray with him as he walks, and with pose 'tray' as he stands
//   print   0 plain  1 thin stripes  2 small flowers  3 diamonds  4 big flowers  5 checks  6 broad stripes  7 dots; 10 more: on b
//   trim    the colour of a tie, a ribbon, a scarf (without it: b)
//
// Whoever walks finds his own way round what stands there and round the others (folklanes.js; tools/ways.cjs counts and draws the ways).
// Those who walk along a street are put on its pavement, with the pavement's height as y; they stay on it, round its bends too. Those who cross are put on the road, with the road's height, turned across
// it: who finds no way over is not there. (So nobody walks or stands on the road beside a rail)
// A child is only there with a grown-up who has it by the hand, walks beside it or talks to it; `kidF` in one's own words is put as told.
// How big they are is not for the list to say: everybody is LIFE (size.js) times his own height, give or take five in a hundred.
// How finely one is drawn is settled anew as the camera goes: over the whole level, the few who are biggest in the picture are
// drawn in full, those behind them with half as much, then a few hundred triangles, and whoever is a finger's nail high a hundred
// and fifty. So a crowd of hundreds costs little more than the ones in front, and nobody has to say from where on (fine, tiny).
// Everybody has a movement of his own: he walks, waits, looks about, carries something. (Skeleton and movements: folkrig.js,
// bodies and clothes: folkbody.js, folkhair.js, folkwear.js, paint: folkpaint.js.)
import * as THREE from 'three';
import { glow, once, rng, held } from 'models/core.js';
import { MIRROR } from '../engine/mirror.js';
import { LIFE } from './size.js';
import { KIT } from './folkbody.js';
import { WEAR, SPECK, figure, speck } from './folkwear.js';
import { MOVES, laden, onBack, under } from './folkrig.js';
import { CLEAR, shelter } from './folkrain.js';
export { SEAT, SEATBACK, DESK, COUNTER } from './folkrig.js';
import { FADE, LAG, LANE, NOW, ROUND, SCREEN, TALL, TICK, behind, changing, clockAt, paint } from './folkpaint.js';
import { secAt, START, END } from '../engine/path.js';
import { lanes, where, phase, shortest, STROLL } from './folklanes.js';
import { SHARE, TIRED, BESIDE, kindOf, social, bears, child, odd, pairing, carry, alone } from './folkpairs.js';
import { lookUp, films } from './folkup.js';
import { close, leafed } from './folkclose.js';
import { sight } from './folkroad.js';

const { PI, sin, cos, abs, max, min, floor, ceil, hypot, sqrt } = Math, TAU = PI * 2;
const C3 = new THREE.Color(), rgb = (c) => { C3.set(c); return [C3.r, C3.g, C3.b]; };
const pick = (r, L) => L[floor(r() * L.length) % L.length];

// ---------------------------------------------------------------- who is about, and what colours they wear: [a, b, print, trim]
const CAST = {
  town: ['summerF', 'shirtM', 'officeF', 'casualM', 'blouseF', 'officeM', 'schoolF', 'summerM', 'casualF', 'oldF', 'kidM', 'schoolM', 'oldM', 'kidF'],
  summer: ['summerF', 'summerM', 'blouseF', 'kidF', 'shirtM', 'summerF', 'kidM', 'summerM', 'oldF', 'oldM'],
  festival: ['yukataF', 'yukataM', 'yukataF', 'kidYukata', 'summerM', 'yukataF', 'yukataM', 'summerF', 'kidM', 'oldM', 'oldF'],
  office: ['officeM', 'officeF', 'shirtM', 'blouseF', 'officeM', 'officeF', 'officeM', 'blouseF', 'shirtM'],
  winter: ['coatF', 'coatM', 'coatF', 'coatM', 'coatM', 'coatF'], school: ['schoolF', 'schoolM', 'schoolF', 'schoolM', 'schoolF', 'schoolM'], class: ['summerSchoolF', 'summerSchoolM', 'summerSchoolF', 'summerSchoolM', 'summerSchoolF', 'summerSchoolM'],
};
// (nobody is pale from head to foot: against a pale street or under cherry trees he looks like a ghost)
const SCHEMES = {
  officeM: [[0x2c3854, 0x7d3640], [0x3a3d47, 0x3a5488], [0x67707f, 0x2c4268], [0x2b2d36, 0xb08a48], [0x4a5872, 0x9c5a3c], [0x6b6158, 0x3c5a56], [0x24262d, 0x5a6a86]],
  shirtM: [[0xf2f5f8, 0x3c4254], [0xcfe0f0, 0x4a4e58], [0xf4f2ee, 0x5c5448], [0xe6ecf4, 0x2e3a56], [0xf2f5f8, 0x44597e, 1]],
  officeF: [[0x343b50, 0xf4f2ee], [0x5f636e, 0xe8eef4], [0x2c2e37, 0xf6ede6], [0xb9a78e, 0xffffff], [0x6a5a62, 0xf3ece6]],
  blouseF: [[0xf7f3ec, 0x8a7862], [0xdfe8f0, 0x3f4a62], [0xf0d9d2, 0x5c5a62], [0x5b8791, 0xf0ebe0], [0xf8f8f6, 0x2f3238], [0xe7dcc8, 0x6e5a4e], [0xb9c9de, 0x46526e]],
  summerF: [[0x7fa0bf, 0xfafafa], [0xd9c08a, 0x44506a], [0xb9675a, 0xf4efe6], [0x5d7f74, 0xfbf7ee], [0xf0ebe0, 0x5a6f92], [0x3f4a66, 0xf2e9dc, 7], [0xe3b9b3, 0xfdfbf7, 2], [0x6f7db5, 0xf7f4f6]],
  summerM: [[0x7f9a8c, 0x5c6b86], [0xf0ede4, 0x3f4f70], [0x5d7ea6, 0xcabd9f], [0xb5604f, 0x4c5468, 5], [0x4c5c74, 0xb8a888], [0xd9c9a0, 0x4a4f5c, 5], [0xdfe6ea, 0x6f7f9a, 1]],
  casualF: [[0xd9b98c, 0x5a6f92], [0xe9e2d6, 0x3e4a66], [0x8fa9b8, 0xe6dfd0], [0xc46e5c, 0x44506a], [0x6d7f6a, 0xd8cdb8], [0xf3efe9, 0x7d8fb0, 6], [0xb79cbb, 0x4a4a58], [0xe6c25e, 0x51618a]],
  casualM: [[0x5f6a78, 0x33384a], [0x8a8f96, 0x4b5a78], [0x2f3a52, 0xb9a98a], [0xb9553f, 0x3b4152], [0x6f7f5a, 0x4a443e], [0xe4dfd4, 0x51607e], [0x3b3c44, 0x6b7688]],
  coatF: [[0xcdb592, 0x5a6f92], [0x56617a, 0xe9dccb], [0x8c4a50, 0x3a3f52], [0xe6dfd3, 0x8a9cc0], [0x3a3d49, 0xb84a4a], [0x7d7a86, 0xe0b8b8]],
  coatM: [[0x4a4d57, 0x4f525c, 0, 0xa84a40], [0x8a7a62, 0x3c4660, 0, 0x4a5a78], [0x2f3648, 0x44464e, 0, 0x9cacbc], [0x5c6456, 0x4a443c, 0, 0xc8a870], [0x6c6c78, 0x3a3f4e, 0, 0xd8d0c0], [0x33323a, 0x5a5c66, 0, 0x7a8ca8]],
  gymF: [[0xfafaf7, 0x2c4076]], gymM: [[0xfafaf7, 0x2c4076]],
  schoolF: [[0x2c3650, 0x5a6684, 15, 0x9c3a44], [0x4a4e5a, 0x6c5a66, 15, 0x3f62a8], [0x2b2f3c, 0x3f4a66, 0, 0xc04a50], [0x6a5a4c, 0x3c4a44, 15, 0xc9a24c]],
  schoolM: [[0x2c3650, 0x5e636e, 0, 0x8a3440], [0x4a4e5a, 0x3b3f4a, 0, 0x3f62a8], [0x2b2f3c, 0x4a5060, 0, 0xb04a50]],
  summerSchoolF: [[0xf5f6f7, 0x3a4159, 0, 0xb5303a]], summerSchoolM: [[0xf5f6f7, 0x363b4b]], teacher: [[0x3b435c, 0x8b8378, 0, 0x6f8f86]], cook: [[0xf6f6f3, 0x3b414f, 0, 0x8a2c33]], waiterM: [[0x4b352a, 0x2b2b33, 0, 0x76813f]], waiterF: [[0x4b352a, 0x2b2b33, 0, 0x76813f]],
  yukataF: [[0x2c3a66, 0xd8574f, 2], [0xf4e8e4, 0xb0486e, 4], [0xe9a9bc, 0x6c4a90, 2], [0xbfdfe8, 0x3f6fae, 3], [0x41407c, 0xf0c060, 4], [0xf3e2b4, 0xc44a4a, 7], [0xb83a48, 0xf2e2c0, 2], [0x6aa39a, 0xf6ead0, 4], [0xf8f6f2, 0x3a5aa0, 2], [0x2a2c3c, 0xd89ab0, 4]],
  yukataM: [[0x3c4a6a, 0xcfc4ac, 1], [0x6d7f8c, 0x2c3040], [0x33353f, 0x8c3a3a, 3], [0xb9ae98, 0x3f3a48, 1], [0x2f4a4a, 0xc9b98a]],
  kidYukata: [[0xf7b0c0, 0xf5d25c, 4], [0xfaf0e6, 0xe2574c, 7], [0x6a9fe0, 0xf5c84c, 2], [0xf6d060, 0xd84a6a, 2]],
  kidF: [[0xf4c94e, 0x5a7fb0], [0xf0e8e0, 0xd8607a, 7], [0x9ad0e8, 0xf4efe6, 2], [0xe88a8a, 0x5c6a8c]], kidM: [[0xd9574c, 0x3f5a8c, 6], [0x5fb0d8, 0xc8b490], [0xf4f2ea, 0x4a7a5c, 6], [0xe9b94e, 0x4c5468]],
  oldF: [[0x9c6f7c, 0x5f5a66], [0xc8bca4, 0x7c6c64], [0x94a89c, 0x5c5a6a], [0x8c94ac, 0x5a5660]], oldM: [[0xb8ac94, 0x5c6474, 5], [0x8c9c8c, 0x6c6860], [0xa49088, 0x54586a], [0xdcd8cc, 0x5c5a58]],
};
const HAIRS = [0x241c1f, 0x2b2326, 0x1f1c22, 0x33262a, 0x241c1f, 0x4a332b, 0x2b2326, 0x5f4334, 0x33262a], DYED = [0x6e4e3a, 0x5f4334, 0x7a5844], GREY = [0x8f93a2, 0x747682, 0xa7adbd, 0x80838f];
const FACES = { F: [0, 1, 2, 3, 11], M: [4, 5, 6, 7], K: [8, 9] };
// the names other files use for hair: the first of these that goes with the clothes
const LIKE = { short: ['neat', 'crop', 'fringe', 'boy'], crop: ['crop', 'boy', 'neat'], grey: ['comb', 'bald', 'crop'], bob: ['bob', 'mid', 'girl', 'pixie'], long: ['long', 'longf', 'mid', 'girl'], tail: ['tail', 'bun'], cord: ['tail'], bun: ['bun', 'perm', 'bob'] };
const cutOf = (who, name) => max(0, WEAR[who].hair.findIndex(h => h === (LIKE[name] || [name]).find(n => WEAR[who].hair.includes(n))));

// ---------------------------------------------------------------- what they do, and what they have with them
const kind = (who) => /^waiter/.test(who) ? 'waiter' : who === 'cook' ? 'cook' : kindOf(who);
const GO = { F: ['walk', 'walk', 'brisk', 'shoulder', 'walk', 'texting', 'walk', 'call', 'brisk', 'front'], M: ['walk', 'brisk', 'carry', 'walk', 'pockets', 'walk', 'texting', 'carry', 'call', 'pockets'], K: ['walk', 'skip', 'walk'], old: ['old', 'behind', 'old'], robeF: ['yukata', 'yukata', 'fan'], robeM: ['yukataM'], waiter: ['tray'], cook: ['walk'] };
const STAY = {
  stand: { waiter: ['back', 'trayStill', 'hands'], cook: ['back', 'folded'], F: ['stand', 'hands', 'easy', 'stand', 'hands'], M: ['stand', 'inPockets', 'easy', 'bag', 'folded', 'back', 'inPockets'], K: ['stand', 'easy'], old: ['bent', 'back', 'bent'], robeF: ['stand', 'hands'], robeM: ['stand', 'folded', 'back'] },
  phone: { F: ['phone', 'phone', 'calling'], M: ['phone', 'phone2', 'calling'] }, sky: { F: ['sky', 'skyHand', 'sky'], robeF: ['sky', 'skyHand', 'sky'], '': ['sky'] }, talk: { '': ['talk', 'laugh', 'talk'] }, answer: { M: ['heed', 'laugh', 'heed'], '': ['listen', 'laugh', 'listen'] }, strap: { M: ['strap', 'strapPhone'], F: ['strapPhone', 'strap'], '': ['strap'] },
  sit: { F: ['sit', 'rest', 'sit'], M: ['sit', 'sit', 'rest'], '': ['rest'] }, photo: { F: ['photo', 'photoUp', 'photo'], M: ['photoUp', 'photo', 'photo'], robeF: ['photo', 'photoUp', 'photo'], robeM: ['photoUp', 'photo'], K: ['point', 'sky'], old: ['sky', 'point'] },
  film: { F: ['photoUp', 'photo', 'photoUp'], M: ['photoUp', 'photo'], robeF: ['photoUp', 'photo', 'photoUp'], robeM: ['photoUp', 'photoUp', 'photo'], K: ['point', 'sky'], old: ['sky', 'point'] },          // (something high up: mostly over their heads)
  glee: { M: ['gleeM'], '': ['glee'] }, cook: { '': ['plate', 'stir'] }, tray: { '': ['trayStill'] },
};
const FITS = { photo: 1, photoUp: 1, sit: 1, strapPhone: 1, texting: 1, call: 1, phone: 1, phone2: 1, calling: 1 };        // (a phone in the right hand; who has none, a child or somebody old, does something else)
function moveOf(p, r, seen) {
  const k = kind(p.who); let L; if (p.go) L = p.hurry ? (k === 'old' ? ['brisk'] : ['jog', 'run', 'jog']) : GO[k]; else if (STAY[p.pose]) L = STAY[p.pose][k] || STAY[p.pose][''] || [p.pose]; else L = [p.pose];
  { const has = figure(p.who).kits, M = L.filter(m => !(FITS[m] && !has.has(KIT.phone)) && !(m === 'read' && !has.has(KIT.book))); L = M.length ? M : MOVES[L[0]]?.sit !== undefined ? ['rest'] : STAY.stand[k]; }
  const key = 'move ' + k + p.pose + !!p.go, i = seen[key] = (seen[key] ?? floor(r() * 7)) + 1; const m = L[i % L.length]; if (!MOVES[m]) throw new Error('folk: nobody can ' + m); return m;
}
function kitsOf(p, r, has) {
  const K = new Set(), k = WEAR[p.who].size, old = /^old/.test(p.who), m = p.move, seated = MOVES[m].sit !== undefined, young = !old && k !== 'K', add = (n) => { n = (NOT[busy(p)] || {})[n] ?? n; if (n && has.has(KIT[n])) K.add(KIT[n]); return !!n && K.has(KIT[n]); };
  if (FITS[m]) add('phone'); if (m === 'fan') add('fan'); if (m === 'read') add('book'); if (m === 'hear' || m === 'sip') add('cup'); if (m === 'wine') add('glass'); if (m === 'dine') add('fork'); if (/^tray/.test(m)) add('tray'); if (m === 'stir') add('pan'); if (/^(write|chin|attend)$/.test(m)) add('pencil'); if (/^(board|lecture)$/.test(m)) { add('chalk'); add('text'); } if (m === 'carry' || m === 'bag' || m === 'strap') add('brief'); if (m === 'shoulder') add('shoulder'); const free = !K.has(KIT.brief) && !K.has(KIT.shoulder) && !K.has(KIT.text) && !seated && !p.hurry;
  if (free) { const w = r(); if (p.who === 'officeM' || p.who === 'coatM') { if (w < 0.25) add('pack'); } else if (/^(officeF|blouseF|coatF|summerF|casualF)$/.test(p.who)) { if (w < 0.42) add('tote'); else if (w < 0.80) add('shoulder'); else if (w < 0.92) add('pack'); } else if (UNIFORM.test(p.who)) add(w < 0.62 ? 'shoulder' : 'pack'); else if (/^(shirtM|summerM|casualM)$/.test(p.who)) { if (w < 0.38) add('pack'); else if (w < 0.62) add('shoulder'); } else if (k === 'K') { if (w < 0.45) add('pack'); } else if (old && w < 0.55) add('shoulder'); }
  const g = r(), h = r(), t = r(); if (g < (old ? 0.5 : k === 'M' ? 0.22 : 0.14)) add('glasses'); if (h < 0.11 && !/^(yukata|kid|teacher)/.test(p.who) && !AT_TABLE.test(m)) add('mask'); if (/^coat/.test(p.who) && t < 0.75) add('scarf');
  if (young && m !== 'call' && m !== 'calling') { if (t < 0.09 && !p.by && !p.hand) add('ears'); else if (t < 0.17) add('cap'); } else if (!young && t < 0.30) add('cap'); if (/^(yukataF|kidYukata)$/.test(p.who) && t < 0.72) add('flower'); return [...K].sort((a, b) => a - b);
}
// (a bag hangs from the right hip, a tote from the left shoulder: not where somebody holds that hand, or it is in his pocket)
const NOT = { L: { tote: 'shoulder' }, R: { shoulder: 'tote', brief: '' }, both: { tote: '', shoulder: '', pack: '', brief: '' }, hip: { shoulder: 'pack' } }, busy = (p) => p.hand || (/ tell/.test(p.move) ? 'R' : /ockets$|^behind$|^back$/.test(p.move) ? 'hip' : '');
export const moved = (p, m = p.roof ? under(p.move, p.roof.hold) : p.move) => p.kits.includes(KIT.shoulder) ? laden(m, 'bag') : p.kits.includes(KIT.tote) ? laden(m, 'tote') : p.kits.includes(KIT.brief) && /^coat/.test(p.who) ? laden(m, 'coat') : m;          // (and his arm goes with it)
// (an umbrella is in the left hand: what hung from that shoulder hangs at his side)
const roofed = (p) => { const K = new Set(p.kits); if (K.delete(KIT.tote) && !K.has(KIT.brief) && figure(p.who).kits.has(KIT.shoulder)) K.add(KIT.shoulder); K.add(KIT.umbrella); K.add((p.film = p.roof.hue === CLEAR) ? KIT.film : KIT.canopy); p.kits = [...K].sort((a, b) => a - b); };
// (there is no room for it where he stands: he has none. Who held one over two goes on without the other)
function fold(p) { if (p.roof.hold === 'share') part(p); p.roof = null; p.film = false; p.kits = p.kits.filter(k => k !== KIT.umbrella && k !== KIT.canopy && k !== KIT.film); }
const SLUNG = [KIT.shoulder, KIT.tote, KIT.pack], WORK = { cook: 'cook', waiterM: 'tray', waiterF: 'tray' }, UNIFORM = /^(s|summerS)chool/, AT_TABLE = /^(chat|hear|sip|wine|dine|glee)/;
const LOOKS = { write: 0.05, chin: 0.12, chinR: 0.12, attend: 0.22, board: 0.06, lecture: 0.45, phone: 0.10, phone2: 0.10, sit: 0.08, read: 0.05, doze: 0, texting: 0.08, talk: 0.25, listen: 0.2, laugh: 0.2, photo: 0.06, photoUp: 0.06, rest: 0.5, sky: 0.35, skyHand: 0.3, point: 0.1, call: 0.3, calling: 0.5, strap: 0.5, strapPhone: 0.06, lantern: 0.2, chat: 0.30, hear: 0.25, sip: 0.15, wine: 0.2, dine: 0.08, glee: 0.15, gleeM: 0.15, bask: 0.05, tells: 0.10, tellsR: 0.10, harks: 0.10, harksR: 0.10, plate: 0.03, stir: 0.03, tray: 0.25, trayStill: 0.5 };
const GAZE = { write: 1, phone: 1, phone2: 1, texting: 1, sit: 1, read: 1, strapPhone: 1, doze: 3, laugh: 2, glee: 2, gleeM: 2, plate: 1, stir: 1, dine: 1 };

// p gets all he needs. In turn, not by chance: two in the same colours never stand side by side
function dress(p, r, seen = {}) {
  const S = SCHEMES[p.who], k = seen[p.who] = (seen[p.who] ?? floor(r() * 8)) + 1, s = S[k % S.length], size = WEAR[p.who].size, old = /^old/.test(p.who), F = figure(p.who), o = p.own || {}, given = o.a !== undefined;
  p.move ??= moveOf(p, r, seen); p.kits = kitsOf(p, r, F.kits); if (o.kits) p.kits = o.kits.map(k => KIT[k]).filter(k => F.kits.has(k)).sort((a, b) => a - b); if (o.lacks) p.kits = p.kits.filter(k => !o.lacks.some(n => KIT[n] === k)); p.a = o.a ?? s[0]; p.b = o.b || (given && UNIFORM.test(p.who) ? o.a : s[1]); p.print = o.print ?? s[2] ?? 0; p.trim = o.trim ?? (o.hair === 'cord' ? 0xd23a26 : given ? 0 : s[3] ?? 0);
  if (given && UNIFORM.test(p.who)) { if (/^summer/.test(p.who)) p.a = s[0]; if (o.b && o.trim === undefined) { p.trim = o.b; p.b = o.a; } }                   // (of a uniform one tells the cloth and the ribbon)
  const f = seen['face' + size] = (seen['face' + size] ?? floor(r() * 5)) + 1; p.face = old ? 10 : FACES[size][f % FACES[size].length]; p.skin = [0, 1, 0, 1, 1, 0, 2, 1, 0, 1, 2, 3][floor(r() * 12)]; if (size === 'K') p.skin = min(p.skin, 1);
  p.tone = o.tone ?? pick(r, old ? GREY : /^(casual|summer[FM]|blouse)/.test(p.who) && r() < 0.3 ? DYED : HAIRS); p.leather = /^gym/.test(p.who) ? pick(r, [3]) : /^(office|shirt)M|coatM|[sS]chool|teacher/.test(p.who) ? pick(r, [1, 1, 0, 4]) : pick(r, [0, 2, 3, 5, 1, 6, 7, 4]); p.ph = o.ph ?? r(); p.wide = o.wide ? 1 : 0.97 + 0.06 * r(); p.gaze ??= GAZE[p.move] || 0; p.look ??= LOOKS[p.move] ?? (p.by ? 0.14 : p.go ? 0.32 : 0.75); p.tall = TALL[size] * p.s; p.size = size; return p;
}
const NAMES = ['iA', 'iB', 'iH', 'iK', 'iM'], SIZES = [16, 4, 4, 4, 4, 4], M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const place = (p, D, i) => { M4.compose(V1.set(p.x, p.y, p.z), Q4.setFromAxisAngle(UP, p.ry), V2.set(p.s * p.wide, p.s, p.s * p.wide)).toArray(D[0], i * 16); };
function row(p, R, D, i, m = null) {
  const hair = 1 << p.cut, per = !m && p.per, way = (p.slot === undefined ? p.way ?? -1 : p.slot + (m ? 1 : 0)) + 1; m ||= R.move(moved(p)); place(p, D, i); D[1].set([...rgb(p.a), p.print], i * 4); D[2].set([...rgb(p.b), p.go], i * 4); D[3].set([...rgb(p.tone), p.ph], i * 4);
  D[4].set([p.face + 16 * p.skin + 128 * p.gaze + (p.roof ? 512 * p.roof.hue + 8192 * p.roof.snow : 0), p.leather, p.kits.reduce((s, k) => s + (1 << (k - 1)), hair), p.look + (p.by ? 3 - p.by : 0)], i * 4); D[5].set([m.row + 4096 * way, (m.n + (p.with ? 256 * (64 + Math.round(p.side * 50)) : 0)) * (m.back ? -1 : 1), m.far && p.go ? -1 / (per || m.far) : 1 / m.secs, p.trim], i * 4);
}
// far off, and in the shadow he throws: one plain shape on a man's bones for everybody. a, b and what hangs from the waist
const HANGS = { officeF: 'a', summerF: 'a', schoolF: 'b', summerSchoolF: 'b', teacher: 'b', kidF: 'b', coatF: 'a', coatM: 'a', yukataF: 'a', yukataM: 'a', kidYukata: 'a', waiterM: 'b', waiterF: 'b', cook: 'a' }, ABOVE = { summerF: 'b' }, BELOW = { officeM: 'a' };
const less = (who) => Math.round((1 - TALL[WEAR[who].size] / TALL.M) * 100), astride = (a, b, go, sky = false) => onBack('M', 'M', { still: sky ? 'sky' : !go, u: (1 - less(a.who) / 100) / (1 - less(b.who) / 100) });
const PLAIN = (p) => p.roof ? (p.roof.hold === 'share' ? p.move : under(plainly(p), p.roof.hold)) : plainly(p), plainly = (p) => p.bears ? astride(p, p.bears, p.go)[0] : p.rides ? astride(p.rides, p, p.go)[1] : p.go ? (/yukata/i.test(p.who) ? 'yukataM' : /^old/.test(p.who) ? 'old' : p.hurry ? 'jog' : p.ph < 0.5 ? 'walk' : 'brisk') : MOVES[p.move].sit !== undefined ? 'sit' : /^strap/.test(p.move) ? 'strap' : /^photo/.test(p.move) ? p.move : /^(phone|calling|read)/.test(p.move) ? 'phone' : p.ph < 0.6 ? 'stand' : 'easy';
function speckRow(p, R, D, i) {
  const robe = /yukata/i.test(p.who), coat = /^(coat|waiter|cook)/.test(p.who), hang = HANGS[p.who], on = (...L) => L.reduce((s, k) => s + (1 << (SPECK[k] - 1)), 0), k = less(p.who), m = R.move(PLAIN(p));
  row(p, R, D, i, m); D[4][i * 4 + 1] = 8 * k; if (p.go) D[5][i * 4 + 2] /= 1 - k / 100; D[1].set([...rgb(p[ABOVE[p.who] || 'a']), 0], i * 4); D[2].set([...rgb(p.who === 'coatF' ? 0x34333c : p[BELOW[p.who] || 'b']), p.go], i * 4); D[5][i * 4 + 3] = hang ? max(1, p[hang]) : 1;
  D[4][i * 4 + 2] = (robe ? on('robe') : !hang ? on('trousers') : coat ? on('trousers', 'skirt') : on('bare', 'skirt')) + (/^(long|longf|mid|tail|girl)$/.test(WEAR[p.who].hair[p.cut]) ? on('long') : 0) + (p.kits.includes(KIT.phone) ? on('phone') : 0) + (p.roof ? on(p.film ? 'film' : 'umbrella') : 0);
}

// ---------------------------------------------------------------- their meshes
// How finely somebody is drawn goes by how many dots high he is in the picture (its height is DOTS.n): from NEAR on in full, with a line round him
// (on a screen with finer dots than SHARP the same person is not that much bigger to the eye: there the dots count for less, or a telephone would draw more than a big screen),
// from LINED on, then with half as much, then a few hundred triangles, below FAR the plain shape. Nobody is seen to change: for a moment both shapes are there, dot by dot
// (folkpaint.js: FADE), and he does not go to and fro (rank). A mesh can throw the shadow of
// a plainer shape than it has, and of others than it shows. What it needs to know lies in userData as plain numbers, so that a clone() has it too:
//   shade: [from, count] of the index, throws: of how many of the instances       one: { tall, line, lods: [[from, count], ...] }: somebody by himself, settled as he is drawn
const NEAR = 215, LINED = 120, MIDDLE = 62, FAR = 28, KEEP = 1.5, SWEEP = 4, SHAPE = [0, 1, 1, 2, 3], DOTS = { n: 1080, low: false }, SHARP = 1080, NONE = { start: 0, count: 0 }, range = ([start, count]) => ({ start, count }); let was = null, many = 0;
const high = (cam, o, tall) => { const e = o.matrixWorld.elements, c = cam.matrixWorld.elements, d = max(1, hypot(e[12] - c[12], e[13] + 1.5 - c[13], e[14] - c[14])); return DOTS.n * tall * hypot(e[4], e[5], e[6]) / (2 * d * Math.tan((cam.fov || 50) * PI / 360)); };
class Folk extends THREE.InstancedMesh {
  onBeforeRender(r, s, cam, g) { const u = this.userData.one; if (!u) return; const q = high(cam, this, u.tall), over = (least, l) => q * (u.now <= l ? KEEP : 1) >= least; was = g.drawRange; u.now = over(NEAR, 0) && !DOTS.low ? 0 : over(LINED, 1) ? 1 : over(MIDDLE, 2) ? 2 : 3; g.drawRange = u.line && u.now > 1 ? NONE : range(u.lods[[0, 1, 1, 2][u.now]]); }
  onAfterRender(r, s, cam, g) { if (this.userData.one) g.drawRange = was; }
  onBeforeShadow(r, o, cam, sh, g) { const u = this.userData; was = g.drawRange; many = this.count; if (u.one) g.drawRange = range(u.one.lods[2]); else { if (u.shade) g.drawRange = range(u.shade); if (u.throws !== undefined) this.count = u.throws; } }
  onAfterShadow(r, o, cam, sh, g) { g.drawRange = was; this.count = many; }
}
const DYN = THREE.DynamicDrawUsage, fields = (n) => SIZES.map(k => new Float32Array(n * k)), attrs = (n, D) => SIZES.map((k, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(DYN); a.array.set(D[i].subarray(0, n * k)); return a; });
const shape = (F, index, line, [from, count], A) => { const g = new THREE.BufferGeometry(); for (const k in F.at) g.setAttribute(k, F.at[k]); if (line) g.setAttribute('normal', F.line); g.setIndex(index); g.setDrawRange(from, count); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.15); NAMES.forEach((k, i) => g.setAttribute(k, A[i + 1])); return g; };
const mesh = (g, mat, A, n, name, { depth = null, shadow = false, ball = null } = {}) => { const o = new Folk(g, mat, 0); o.instanceMatrix = A[0]; o.count = n; o.name = name; o.castShadow = shadow; if (depth) o.customDepthMaterial = depth; if (ball) o.boundingSphere = ball; return o; };
// the ball round some of them, wherever they walk
const ballOf = (P) => { const b = new THREE.Box3(); for (const p of P) { const w = p.go ? ((p.long ?? LANE.L) / 2 + LANE.R * 2) * p.s + 2 : (p.roof ? 1 : 0.6) * p.s; b.expandByPoint(V1.set(p.x - w, p.y, p.z - w)); b.expandByPoint(V1.set(p.x + w, p.y + (p.rides ? p.rides.tall * 1.2 : p.tall * 1.15), p.z + w)); } return b.getBoundingSphere(new THREE.Sphere()); };

// ---------------------------------------------------------------- who is drawn how finely: settled for the whole level at once
export const STAGES = new WeakMap(); const REACH = 34;                 // (shadows are drawn so far round the line)
function stage(W) {
  let S = STAGES.get(W.root); if (S) return S; DOTS.low = W.low; S = { W, crowds: [], turn: 0, clock: 0, busy: 0, st: held({ x: 1e9, y: 0, z: 0, fx: 0, fy: 0, fz: 0, fov: 0, t: 0, wet: 0, dots: 0, there: 0, fog: 0 }), most: W.low ? [3, 10, 18, 60] : [8, 20, 40, 150], f: new THREE.Vector3(), r: new THREE.Vector3(), u: new THREE.Vector3(), size: new THREE.Vector2() }; STAGES.set(W.root, S); W.before((r, cam) => settle(S, r, cam)); return S;
}
// the first time, when the whole level stands: each is given a way that is free (folklanes.js)
function start(S) {
  for (const C of S.crowds) { readBack(C); for (const q of C.P) if (q.rides) q.gone = q.rides.gone ||= q.gone; }
  const ways = lanes(S, { stay, part, fold, more: S.crowds.reduce((n, C) => n + (C.up?.at ? 2 * C.P.length : 0), 0) }); for (const C of S.crowds) for (const q of C.P) if (q.rides) for (const k of ['x', 'y', 'z', 'ry', 'go', 'ph', 'way', 'long']) q[k] = q.rides[k];
  const still = S.crowds.flatMap(C => C.P.filter(p => !p.gone && !p.go).map(p => [p.x + C.all[0].position.x, p.z + C.all[0].position.z, 0]));
  for (const C of S.crowds) if (C.up?.at) lookUp(C, ways, S.W, { still, STAY, STEP: { F: 'walk', M: 'walk', K: 'walk', old: 'old', robeF: 'yukata', robeM: 'yukataM' }, kind, rig: (who) => figure(who).R, plain: speck('M').R, move: (p, move) => moved({ ...p, move }), astride: (p) => astride(p, p.bears, 0, true) });
  // Where a place keeps the view of its camera free (W.lens: [{ from, to, out(x, z, beat) }], chapter 4's last street), nobody comes before it: neither he nor those with him are there
  for (const { from, to, out } of S.W.lens || []) for (const C of S.crowds) { const o = C.all[0].position, sees = (p) => { if (!p.go) return out(p.x + o.x, p.z + o.z); for (let b = from; b <= to; b += 0.5) { where(p, clockAt(S.W, b), at); if (out(at.x + o.x, at.z + o.z, b)) return true; } return false; };
    for (const p of C.P) if (!p.gone && !p.rides && sees(p)) leave(C, p); }
  // Where somebody runs (userData.where(beat) -> { x, z }, or null while he is not there: chapter 3's runs(), the two in chapter 4 who run along the front of a station), whoever he would run through is not there either
  const ran = []; S.W.root.traverse((o) => { if (!o.userData.where || o.userData.does) return; const L = []; for (let b = START; b <= END; b += 0.25) { const q = o.userData.where(b); if (q) L.push([b, q.x, q.z]); } if (L.length) ran.push([o.userData.place, L]); });
  for (const [place, L] of ran) for (const C of S.crowds) if (C.all[0].userData.place === place) { const o = C.all[0].position, meets = (p) => { let b0 = -1e9, x0 = 0, z0 = 0; for (const [b, x, z] of L) { if (p.go) where(p, clockAt(S.W, b), at); else { at.x = p.x; at.z = p.z; } const x1 = at.x + o.x - x, z1 = at.z + o.z - z, dx = x1 - x0, dz = z1 - z0, t = b - b0 > 0.3 ? 1 : max(0, min(1, -(x0 * dx + z0 * dz) / (dx * dx + dz * dz || 1))); if (hypot(b - b0 > 0.3 ? x1 : x0 + dx * t, b - b0 > 0.3 ? z1 : z0 + dz * t) < 0.58 * p.s) return true; b0 = b; x0 = x1; z0 = z1; } return false; };
    for (const p of C.P) if (!p.gone && !p.rides && meets(p)) leave(C, p); }
  // Nor does anybody stand between the player and the corner he comes to next: whoever would hide one for 0.3 of the last 1.3 seconds before its tap is not there
  const { blinds } = sight(S.W), L = S.W.places; for (const C of S.crowds) { if (C.aboard) continue; const o = C.all[0].position, i = C.all[0].userData.place, from = (L[i]?.from ?? START) - 0.5, to = L[i + 1]?.from ?? END, spot = (p) => (b) => { if (C.when && !C.when.some(([a, z]) => b > a && b < z)) return null; if (p.go) where(p, clockAt(S.W, b), at); else { at.x = p.x; at.y = 0; at.z = p.z; } return { x: at.x + o.x, y: p.y + at.y + o.y, z: at.z + o.z, tall: p.tall }; };
    for (const p of C.P) if (!p.gone && !p.rides && blinds(spot(p), from, to, 18) > 0.3) leave(C, p); }
  // Nor anybody whose head is in the leaves of a tree, or comes through them on his way
  for (const p of leafed(S)) leave(p.crowd, p);
  // And of two who would reach into one another, if only with a hand or a bag, one is not there: first whoever does it with most of the others, and rather one who is out by himself
  for (let L = close(S, moved); (L = L.filter(([p, q]) => !p.gone && !q.gone)).length;) { const n = new Map(); for (const [a, b] of L) for (const p of [a, b]) n.set(p, (n.get(p) ?? 0.3 - 0.3 * circle(p.crowd, p).length) + 1); const [p] = [...n].reduce((a, b) => (b[1] > a[1] ? b : a)); leave(p.crowd, p); }
  for (const C of S.crowds) { C.ball = ballOf(C.P); for (const G of C.groups) { G.P.forEach((p, i) => row(p, figure(p.who).R, G.D, i)); const b = ballOf(G.P); for (const q of [G.mid, G.near, G.few, G.wet, G.film]) if (q) for (const m of [q.m, q.o]) if (m) (m.boundingSphere ||= b.clone()).copy(b); } C.P.forEach((p, i) => speckRow(p, speck('M').R, C.D, i)); for (const q of [C.dots, C.cast]) if (q) (q.m.boundingSphere ||= C.ball.clone()).copy(C.ball); }
}
// he is not there after all, nor are those who are with him
const circle = (C, p) => C.P.filter(q => q === p || [q.rides, q.holds, q.with, q.talks, q.beside].includes(p) || [p.holds, p.with, p.talks, p.beside].includes(q) || (p.with && p.with === q.with));
function leave(C, p) { for (const q of circle(C, p)) q.gone = true; }
// one who has no way to go stands about, with what he has in his hands
function stay(p) { if (p.bears) { [p.move, p.bears.move] = carry(p.who, p.bears.who, { ...p.carries, still: true }); p.go = 0; p.way = undefined; return; } p.by = p.per = 0; const k = kind(p.who), has = (n) => p.kits.includes(KIT[n]), L = STAY.stand[k].filter(m => m !== 'bag' && !(has('shoulder') && /ockets$|^back$/.test(m))); p.go = 0; p.way = undefined; p.move = k === 'waiter' ? 'trayStill' : has('brief') ? 'bag' : has('phone') && !p.late ? 'phone' : L[floor(p.ph * 97) % L.length]; p.gaze = GAZE[p.move] || 0; p.look = LOOKS[p.move] ?? 0.75; }
// two who can't stay together after all: each goes, or stands, by himself. (Who was not on the list, but only there for the other, is gone; so is a child)
function part(p) {
  for (const q of [p, ...(p.mates || (p.holds ? [p.holds] : []))]) { if (child(q.who)) q.gone = true; if (q.with) { if (q.home) [q.x, q.z, q.ry] = q.home; else q.gone = true; } if (q.roof?.hold === 'share') q.roof.hold = 'A'; q.move = alone(q.who, q.go ? '' : q.pose); q.look = LOOKS[q.move] ?? (q.go ? 0.32 : 0.75); if (q.go) { const m = figure(q.who).R.move(q.move), u = q.ph * 31; q.go = m.far / m.secs * (0.92 + 0.16 * (u - floor(u))); q.off = (u - floor(u) - 0.5) * 2; q.lap = floor(u) % 4; } q.with = q.mates = q.holds = null; q.by = q.per = 0; }
}
const at = { x: 0, y: 0, z: 0 }, LIST = [], RANK = [];
// the level of each on the LIST: the biggest get the finest, as many of each as there is room for (S.most: in full, with a line, in the middle altogether, plain). Whoever is drawn so finely
// already counts for more than he is, and who was, and lost it, for less: else those at a limit go to and fro between two shapes as the camera sways, or as others come and take their places.
// Who is just changing (p.from: out of which level, p.since: when he began) is left alone until he is through with it, and so is one who comes or goes (p.how)
function rank(S) {
  const t = S.turn += 1, now = S.clock, [N0, N1, N2, N3] = S.most; let mid = 0; RANK.length = 0;
  for (const p of LIST) { if (p.turn !== t - 1) { p.lv = p.best = 9; p.from = -1; } else if (p.from >= 0 && now - p.since >= FADE) p.from = -1; p.turn = t; p.was = p.lv; p.lv = p.crowd.plain || p.off ? 3 : 4; if (!p.crowd.plain && !p.off) RANK.push(p); }
  [[NEAR, N0], [LINED, N1], [MIDDLE, N2], [FAR, N3]].forEach(([least, room], l) => {
    if (l === 2) room -= mid; for (const p of RANK) p.k = p.was < 9 && (p.from >= 0 || p.how) ? (p.was === l ? 1e9 : 0) : p.was <= l ? p.q * KEEP : p.best <= l ? p.q / KEEP : p.q; RANK.sort((a, b) => b.k - a.k); let n = 0; while (n < room && n < RANK.length && RANK[n].k >= least) RANK[n++].lv = l; RANK.splice(0, n); if (l === 1) mid = n;
  });
  for (const p of LIST) { if (p.lv !== p.was && p.was < 9) { p.from = p.was; p.since = now; } p.best = p.off ? 9 : min(p.best, p.lv); if (p.from >= 0) S.busy = max(S.busy, p.since + FADE); }
}
// of a crowd that takes turns with others (C.when): is he there at beat b, and is he just coming or going (p.how, p.since)? Whoever belongs together (p.kin) comes and goes together
function isThere(C, p, b, a, now) {
  const at = (k) => C.over * (p.kin * k - floor(p.kin * k)), on = at(0.618034), off = at(0.754878); p.how = 0;
  for (const [from, to] of C.when) { const c = (b - from - on) * a, g = (b - to - off) * a; if (c < 0 || g >= FADE) continue; if (g >= 0 || c < FADE) { const s = now - (g >= 0 ? g : c); p.how = g >= 0 ? 5 : 4; if (!(abs(p.since - s) < 0.05)) p.since = s; } return true; }
  return false;
}
function settle(S, renderer, cam) {
  if (!S.set) { S.set = true; start(S); } const { W, st, f, r, u } = S, b = W.st.beat, now = W.st.t; LAG.value = behind(W, b); TICK.value = now % ROUND;
  // (after a fall, or a leap in the song, everybody is at once what he is)
  if (now < S.clock || now > S.clock + 0.6) { S.turn++; S.busy = 0; st.x = 1e9; } S.clock = now; const t = NOW.value, c = cam.position, rows = renderer.getDrawingBufferSize(S.size).y, dots = rows > SHARP ? sqrt(rows * SHARP) : rows, wet = MIRROR.mrK.value > 0.5 ? 1 : 0, haze = W.scene.fog ? W.scene.fog.far : 1e9; f.set(0, 0, -1).applyQuaternion(cam.quaternion);
  // (while one place gives way to the next: how far its front has come. It takes people away, or brings them, by itself, in the shader; but whoever is behind it by more than a few steps need not be drawn)
  let there = 7, swept = false; for (const C of S.crowds) { there = (Math.imul(there, 31) + ((C.away = hidden(C.all[0])) ? 1 : 2)) | 0; if (!C.away) (C.all[0].material.clippingPlanes || []).forEach((q, i) => { if (abs(q.constant - (C.front[i] ?? 1e12)) > SWEEP) swept = true; }); }
  if (hypot(c.x - st.x, c.y - st.y, c.z - st.z) < 0.7 && f.x * st.fx + f.y * st.fy + f.z * st.fz > 0.99978 && abs(cam.fov - st.fov) < 3 && t >= st.t && t < st.t + 0.4 && wet === st.wet && dots === st.dots && there === st.there && !swept && haze <= st.fog * 1.03 && !(S.busy && now > S.busy) && !(S.turns && now > S.last + 0.08)) return;
  Object.assign(st, { x: c.x, y: c.y, z: c.z, fx: f.x, fy: f.y, fz: f.z, fov: cam.fov, t, wet, dots, there, fog: haze }); S.last = now; S.busy = 0; DOTS.n = SCREEN.value = dots; r.set(1, 0, 0).applyQuaternion(cam.quaternion); u.set(0, 1, 0).applyQuaternion(cam.quaternion);
  const th = Math.tan(cam.fov * PI / 360), tw = th * cam.aspect, sh = hypot(1, th), sw = hypot(1, tw), fog = haze * 1.03 + 4, head = W.seat || c, beat = secAt(b + 0.5) - secAt(b - 0.5);
  // how many metres beside the picture: below 0 it is in it
  let beside = 0, above = 0; const out = (x, y, z) => { const d = x * f.x + y * f.y + z * f.z; beside = (abs(x * r.x + y * r.y + z * r.z) - d * tw) / sw; above = (abs(x * u.x + y * u.y + z * u.z) - d * th) / sh; return max(-d, beside, above); };
  LIST.length = 0;
  for (const C of S.crowds) {
    for (const L of C.now) L.length = 0; for (const G of C.groups) for (const L of G.now) L.length = 0; if (C.away) continue; const cuts = C.all[0].material.clippingPlanes || []; C.front = cuts.map(q => q.constant);
    const o = C.all[0].position, B = C.ball, bx = B.center.x + o.x - c.x, by = B.center.y + o.y - c.y, bz = B.center.z + o.z - c.z; if (out(bx, by, bz) > B.radius + 13 || hypot(bx, by, bz) > fog + B.radius) continue;
    for (const p of C.P) { if (p.gone || (C.when && (p.away = !isThere(C, p, b, beat, now)))) continue; if (p.go) where(p, t, at); else { at.x = p.x; at.y = 0; at.z = p.z; } const x = at.x + o.x, z = at.z + o.z, y = p.y + at.y + o.y + p.tall / 2; p.past = cuts.some(q => q.normal.x * x + q.normal.y * y + q.normal.z * z + q.constant < -SWEEP - 2.5);
      const dx = x - c.x, dy = y - c.y, dz = z - c.z, far = hypot(dx, dy, dz); if (far > fog) continue; const e = out(dx, dy, dz), shade = hypot(x - head.x, z - head.z) < REACH; if (e > 13) continue; if (e > 3.6) { if (shade && !p.past) C.now[1].push(told(p, p.n)); continue; }
      p.q = dots * p.tall / (2 * th * max(1.2, dx * f.x + dy * f.y + dz * f.z)); p.shade = shade; p.far = far;
      // (who has left the picture and goes on leaving it is plain at once: his place is for somebody one can see)
      p.off = (beside > (p.roof ? 0.62 : 0.30) * p.tall || above > 0.56 * p.tall) && p.turn === S.turn && (e > p.e + 0.01 || (p.off && e > p.e - 0.05)); p.e = e; LIST.push(p); } }
  rank(S);
  for (const p of LIST) {
    if (p.past) continue; const C = p.crowd, G = p.group.now, l = p.lv; let a = p.from; if (a === 0 && G[0].length >= p.group.near.cap) a = p.from = -1; const put = (q, how) => (q < 4 ? G[q] : C.now[0]).push(marked(q < 4 ? p.i : p.n, how, p.since));
    if (p.how) put(l, p.how); else if (a < 0) put(l, -1); else if (SHAPE[a] === SHAPE[l]) put(1, l === 1 ? 2 : 3); else { put(l, 0); put(a, 1); }
    if (wet && l < 4 && p.far < 48) G[4].push(told(p, p.i));
    // (the plastic of a clear umbrella is the same at every level but the last)
    if (p.film) { const c = p.how ? (l < 4 ? p.how : -2) : a < 0 || (a < 4 && l < 4) ? (l < 4 ? -1 : -2) : l < 4 ? 0 : 1; if (c > -2) G[6].push(marked(p.i, c, p.since)); }
    // his shadow is that of the middle shape: thrown by the middle ones where he is one of them (or just comes or goes there), else he is added to them; from far off it is the plain shape's
    const is = (q) => l === q || a === q; if (is(1) || is(2)) continue; if (is(0) || p.off) G[5].push(told(p, p.i)); else if (p.shade) C.now[1].push(told(p, p.n));
  }
  for (const C of S.crowds) { for (const { D, now: [a, b, m, d, w, s, c], near: N, mid: M, few: F, wet: X, film: V } of C.groups) { if (V) fill(V, D, c.length, c); fill(N, D, a.length, a); fill(M, D, b.length + m.length, b, m, s); lines(N, a.length); lines(M, b.length); fill(F, D, d.length, d); if (wet) { fill(X, D, w.length, w); X.m.position.copy(C.all[0].position); } } const [a, b] = C.now; fill(C.dots, C.D, a.length, a); if (C.cast) fill(C.cast, C.D, 0, b); }
}
// what other files took out of the crowd while the level was built (who would stand before the camera: sunk into the ground, or made nothing of) is gone for good
function readBack(C) { for (const G of C.groups) { const a = G.mid.m.instanceMatrix.array; G.P.forEach((p, i) => { p.gone = a[i * 16 + 5] === 0 || a[i * 16 + 13] < p.y - 20; }); } }
// where people are already, so that nobody is put inside another: [x, z] of each of all the crowds so far
// Where one sits on a park bench (makeBench of models/play.js, once it stands in its place): e from -1, its end on the left of whoever looks at it, to 1; two sit at -0.75 and 0.75.  own: who, and pose: 'bask' | 'read' | 'rest' | 'sit' | 'doze', or for two 'tells' and 'harksR'
export const onBench = ({ position: q, rotation: { y } }, e, own) => { const c = cos(y), s = sin(y), x = 0.44 * LIFE * e, z = 0.31 * LIFE; return [q.x + c * x + s * z, q.z - s * x + c * z, y, 0, 0, own]; };
export const whoIsThere = (W) => (STAGES.get(W.root)?.crowds || []).flatMap(C => { readBack(C); const o = C.all[0].position; return C.P.filter(p => !p.gone).map(p => [p.x + o.x, p.z + o.z]); });
// a row on a list: which one, and 65536 x how he is changing just now (folkpaint.js; how below 0: not at all). told: whether he himself comes or goes
const marked = (i, how, since) => how < 0 ? i : i + 65536 * changing(how, since), told = (p, i) => marked(i, p.how || -1, p.since);
// the rows of these lists one after the other, if they are others than before; the first n are to be seen, all of them throw a shadow
function fill(T, D, n, ...lists) {
  const u = T.m.userData; let all = 0, h = 7; for (const L of lists) { all += L.length; for (const i of L) h = (Math.imul(h, 31) + i + 1) | 0; }
  if (u.is !== h || u.all !== all) { u.is = h; u.all = all; let j = 0; for (const L of lists) for (const v of L) { const i = v & 65535; SIZES.forEach((k, e) => { const a = T.A[e].array, d = D[e]; for (let q = 0, s = i * k, z = j * k; q < k; q++) a[z + q] = d[s + q]; }); if (v > 65535) T.A[1].array[j * 4 + 3] += 32 * (v >>> 16); j++; } for (const a of T.A) a.needsUpdate = true; }
  T.m.count = n; if (T.m.castShadow) u.throws = all; if (!u.double) some(T.m, all);
}
const lines = (T, n) => { T.o.count = n; some(T.o, n); };
// that nobody is drawn at this level just now is said by a mesh's layer. Its `visible` belongs to whoever placed the crowd: written here as well, a crowd that a
// place had hidden was back for one picture with every new settling (the riders of the two trains, seen flickering by Jerry, 2026-12-25)
const some = (m, n) => { const k = n > 0 ? 1 : 0; if (m.layers.mask !== k) m.layers.mask = k; };
const hidden = (o) => { for (; o; o = o.parent) if (!o.visible) return true; return false; };

// ---------------------------------------------------------------- a crowd's meshes: one set for each kind of clothes and hair, and one for whoever is far off
function build(W, P, plain, up, shift, when, over, aboard, street) {
  const M = new Map(), all = [], wet = [], groups = [], C = { P, all, groups, plain, up, shift, when, over, aboard, street, now: [[], []], front: [], ball: ballOf(P) }; P.forEach((p, n) => { p.n = n; p.crowd = C; const k = p.who + p.cut; if (!M.has(k)) M.set(k, []); M.get(k).push(p); });
  const make = (F, cut, k, D, cap, mat, name, { lined = false, count = 1, ball, shade = null } = {}) => { const A = attrs(cap, D), lod = cut.lods[k], q = { A, cap, m: mesh(shape(F, cut.skin, false, lod.skin, A), mat.skin, A, count, name, { depth: mat.depth, ball, shadow: !!shade }), o: lined ? mesh(shape(F, cut.line, true, lod.line, A), mat.edge, A, count, 'people outline', { ball }) : null }; if (shade) q.m.userData.shade = shade; all.push(q.m); if (q.o) all.push(q.o); return q; };
  // (at first the middle ones are all of them, each in his place in the list: so other files find them. The others hold one, to be sent and tried out before the start)
  for (const L of M.values()) {
    const { who, cut } = L[0], F = figure(who), n = L.length, D = fields(n), mat = paint(F.R), kits = [1 + cut, ...L.flatMap(p => p.kits)], clear = L.some(p => p.film), K = F.cut(clear ? kits.filter(k => k !== KIT.film) : kits), ball = ballOf(L), sizes = [min(...L.map(p => p.s)), max(...L.map(p => p.s))]; L.forEach((p, i) => { p.i = i; row(p, F.R, D, i); });
    const G = { P: L, D, now: [[], [], [], [], [], [], []], mid: make(F, K, 1, D, n, mat, 'people', { lined: true, count: n, ball, shade: plain ? null : K.lods[2].skin }), near: make(F, K, 0, D, min(n, 16), mat, 'people', { lined: true, ball }), few: make(F, K, 2, D, n, mat, 'people far', { ball }), wet: make(F, clear ? F.cut(kits) : K, 2, D, n, mat, 'people in the water', { ball }), film: clear ? make(F, F.cut([KIT.film], false), 1, D, n, { skin: mat.film }, 'people: clear umbrellas', { ball }) : null };
    for (const q of [G.mid, G.near]) q.m.userData.sizes = sizes; G.wet.m.visible = false; G.wet.m.userData.double = true; wet.push(G.wet.m); for (const p of L) p.group = G; groups.push(G);
  }
  { const F = speck('M'), K = F.cut(Object.values(SPECK)), n = P.length, mat = paint(F.R); C.D = fields(n); P.forEach((p, i) => speckRow(p, F.R, C.D, i)); C.dots = make(F, K, 0, C.D, n, mat, 'people far off', { ball: C.ball }); if (!plain) C.cast = make(F, K, 0, C.D, n, mat, 'people: their shadows', { ball: C.ball, shade: K.lods[0].skin }); }
  const S = stage(W); S.crowds.push(C); if (when) { S.turns = true; const kin = (p) => [p.rides, p.holds, p.with, p.talks, p.beside].filter(Boolean); for (const p of P) p.kin = p.n + 1; for (let k = 0; k < 2; k++) for (const p of P) for (const q of kin(p)) p.kin = q.kin = min(p.kin, q.kin); }
  for (const m of all) W.add(m); wet.all = all.filter(m => !m.userData.double); return wet;
}

// ---------------------------------------------------------------- one of them by himself
export function person({ who = 'summerF', pose = 'stand', seed = 1, go = 0, hair, ...own } = {}) {
  const r = rng(seed * 37 + 5), p = { x: 0, y: 0, z: 0, ry: 0, s: 1, who, pose, go, own: { ...own, hair }, cut: hair ? cutOf(who, hair) : floor(r() * 3) }, G = new THREE.Group(); G.name = 'person'; if (pose === 'run') p.move = 'lantern'; else if (pose === 'walk') { p.go = 1; p.move = moveOf(p, r, {}); p.go = go; } dress(p, r); p.wide = 1;
  const F = figure(who), C = F.cut([1 + p.cut, ...p.kits]), D = fields(1), mat = paint(F.R), { g, box, ball } = posed(F, C, p); row(p, F.R, D, 0); if (go) ball.radius += LANE.L / 2 + 1;
  // (never drawn: his shape as he stands there, for whoever measures him or wants his outline)
  const still = new THREE.Mesh(g, once('folk shape', () => new THREE.MeshBasicMaterial({ color: 0x808080 }))); still.name = 'people'; still.visible = false; G.add(still);
  for (const line of [false, true]) { const A = attrs(1, D), o = mesh(shape(F, line ? C.line : C.skin, line, C.lods[1][line ? 'line' : 'skin'], A), line ? mat.edge : mat.skin, A, 1, line ? 'people outline' : 'people', { depth: line ? null : mat.depth, shadow: !line, ball: ball.clone() }); o.boundingBox = box.clone(); o.userData.one = { tall: TALL[WEAR[who].size], line, lods: C.lods.map(l => l[line ? 'line' : 'skin']) }; G.add(o); }
  // (whoever is moved along by somebody else: ran(metres he has come), as the leads have it, and his feet stay on the ground)
  const legs = F.R.move(p.move); if (legs.far > 0) { let step = null; G.userData.ran = (m) => { step ||= tread(G); step(legs, G.userData.rounds = p.ph + m / legs.far / G.scale.x); }; }
  G.userData.does = { who, move: p.move }; return G;
}
// A paper lantern by itself: ribs, two black rings, a loop of wire. It hangs from (0, 0, 0), in the body's own metres (0.37 long, its middle at -0.21)
export const handLantern = () => new THREE.Mesh(once('hand lantern', () => {
  const n = 15, R = (t) => 0.052 + 0.062 * sin(PI * (0.10 + 0.80 * t)) ** 0.6, P = [], C = [], I = [], ring = (r, h, c) => { for (let j = 0; j <= n; j++) { const a = j / n * TAU; P.push(r * cos(a), h, r * sin(a)); C.push(...c); } }, top = -0.055, tall = 0.27, black = [0.016, 0.014, 0.018];
  ring(0.001, top, black); ring(0.066, top, black); ring(0.066, top - 0.022, black); for (let i = 0; i <= 22; i++) { const t = i / 22, h = 1 - (2 * t - 1) ** 2, rib = i % 2 ? 1 : 0.86; ring(R(t) * (i % 2 ? 1 : 0.955), top - 0.022 - tall * t, [rib * (1.15 + 1.25 * h), rib * (0.50 + 0.92 * h), rib * (0.14 + 0.42 * h)]); } ring(0.066, top - 0.022 - tall, black); ring(0.066, top - 0.044 - tall, black); ring(0.001, top - 0.044 - tall, black);
  const rows = P.length / 3 / (n + 1); for (let i = 0; i + 1 < rows; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const w = P.length / 3; for (let j = 0; j <= 6; j++) { const a = PI * j / 6; for (const e of [-1, 1]) { P.push(0.062 * cos(a), top + 0.055 * sin(a), 0.004 * e); C.push(...black); } } for (let j = 0; j < 6; j++) { const a = w + 2 * j; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; }), once('hand lantern paper', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
// A paper lantern in the hand of one who runs (person({ pose: 'run' }), his left hand is held out for it). It swings with his steps, and its light goes along with
// him: on himself, on the ground, on whoever runs beside him.  from: the beat it is lit at
export function lantern(W, o, { from = -1e9, colour = 0xffa04c, reach = 4.6, k = 0.9 } = {}) {
  const [x, y, z] = [0.30, 0.90, 0.15], hangs = new THREE.Group(), body = handLantern();
  body.name = 'people: a paper lantern'; const g = glow(colour, 1.0, 0.9); g.position.y = -0.21; hangs.position.set(x, y, z); hangs.add(body, g); o.add(hangs); const l = W.lamp(0, 0, { colour, reach, k });
  W.each((b) => { const on = o.visible ? min(1, max(0, (b - from) / 0.6)) : 0, S = o.scale.x, c = cos(o.rotation.y), s = sin(o.rotation.y), a = TAU * (o.userData.rounds || 0); l.st.k = on; if (!on) return; g.scale.setScalar(0.3 + 0.7 * on); hangs.rotation.set(0.17 * sin(2 * a + 1.1), 0, 0.10 * sin(a)); l.x = o.position.x + (x * c + z * s) * S; l.z = o.position.z + (z * c - x * s) * S; });
}
// what somebody by himself does in the course of a scene: [[beat, way of moving], ...]. Before the first he goes on with what he was made with. One that is done once (`way` in
// folkrig.js) leads over into the next by itself, and leaves him turned as he has turned; any other is just taken up. It follows from the beat alone, so it is right after a fall too
export function acts(W, o, list) {
  const { who, move } = o.userData.does, R = figure(who).R, first = R.move(move), M = [], L = list.map(([b, name]) => { const m = R.move(name); return { at: null, b, m, lasts: m.then ? m.secs : 0, then: m.then ? R.move(m.then) : m, round: m.round || 0 }; }); o.traverse(m => { if (m.userData.one) M.push(m); });
  const h = max(0.05, M[0].geometry.attributes.iH.array[3]), still = new THREE.Matrix4().fromArray(M[0].instanceMatrix.array), T = new THREE.Matrix4(); for (const m of M) m.geometry.attributes.iH.array[3] = h;
  W.before(() => {
    for (const l of L) l.at ??= clockAt(W, l.b); LAG.value = behind(W, W.st.beat); const t = NOW.value; let i = 0, ry = 0, m = first, q; while (i < L.length && t >= L[i].at) ry += L[i++].round; const c = L[i - 1], z = L[i];
    if (c && t < c.at + c.lasts) { ry -= c.round; m = c.m; q = (t - c.at) / c.lasts * (m.n - 1) / m.n; }
    // (in step: he is at the beginning of it when he comes into it, and again when he leaves it)
    else { if (c) m = c.then; const a = c ? c.at + c.lasts : 0; q = !z ? (t - a) / m.secs : !c ? (t - z.at) / m.secs : (t - a) / (z.at - a) * Math.round((z.at - a) / m.secs); }
    // (the card reckons q = 3.1 h - 97 h z of a person who stays where he is)
    q += 4 - floor(q); for (const o of M) { const a = o.geometry.attributes.iM, e = a.array; e[0] = m.row; e[1] = m.n; e[2] = (3.1 * h - q) / (97 * h); a.needsUpdate = true; if (o.userData.round !== ry) { o.userData.round = ry; T.makeRotationY(ry).premultiply(still).toArray(o.instanceMatrix.array); o.instanceMatrix.needsUpdate = true; } }
  });
  return o;
}
// his feet by the ground he covers: tread(o)  ->  (way of moving, rounds of it so far)
const tread = (o) => {
  const M = []; o.traverse(m => { if (m.userData.one) M.push(m.geometry.attributes); }); const h = max(0.05, M[0].iH.array[3]); for (const a of M) a.iH.array[3] = h;
  return (m, q) => { const p = 4 + q - floor(q); for (const { iM } of M) { const e = iM.array; e[0] = m.row; e[1] = m.n; e[2] = (3.1 * h - p) / (97 * h); iM.needsUpdate = true; } };
};
// somebody by himself who goes a way of his own: way(beat) -> [x, z, turn, how far he has come (as far as the line would say: in its own metres), way of moving (one of `names`)]. His feet keep to the ground he covers.
// What comes back says where the ball is that he has in his hands or waits for (passing in folkrig.js): at(beat) -> [x, y, z]
export function goes(W, o, way, names) {
  const R = figure(o.userData.does.who).R, step = tread(o), rounds = (far, m) => far / (m.far * o.scale.x); for (const n of names) R.move(n); o.traverse(m => { if (m.userData.one) m.geometry.attributes.iK.array[3] = 0; });
  W.before(() => { const [x, z, ry, far, name] = way(W.st.beat), m = R.move(name); o.position.x = x; o.position.z = z; o.rotation.y = ry; step(m, rounds(far, m)); });
  return (b) => { const [x, z, ry, far, name] = way(b), [u, v, w] = R.ball(name, rounds(far, R.move(name))).map(k => k * o.scale.x); return [x + u * cos(ry) + w * sin(ry), o.position.y + v, z + w * cos(ry) - u * sin(ry)]; };
}
// the shape he has at one moment, as plain corners
function posed(F, C, p) {
  const M = F.R.at(moved(p), 0), [from, count] = C.lods[1].skin, I = C.skin.array.subarray(from, from + count), to = new Map(), { position: P, normal: N, aBone: B, aWgt: w } = F.at, pos = [], nor = [], idx = []; for (const i of I) { let j = to.get(i); if (j === undefined) { to.set(i, j = to.size); const q = [0, 0, 0], n = [0, 0, 0], a = [P.getX(i), P.getY(i), P.getZ(i)], b = [N.getX(i), N.getY(i), N.getZ(i)]; for (let e = 0; e < 4; e++) { const k = w.getComponent(i, e); if (!k) continue; const o = B.getComponent(i, e) * 12; for (let c = 0; c < 3; c++) { const s = o + c * 4; q[c] += k * (M[s] * a[0] + M[s + 1] * a[1] + M[s + 2] * a[2] + M[s + 3]); n[c] += k * (M[s] * b[0] + M[s + 1] * b[1] + M[s + 2] * b[2]); } } const l = hypot(...n) || 1; pos.push(...q); nor.push(...n.map(v => v / l)); } idx.push(j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingBox(); g.computeBoundingSphere(); const ball = g.boundingSphere.clone(); ball.radius += 0.15; return { g, box: g.boundingBox.clone(), ball };
}

// ---------------------------------------------------------------- a crowd
export function crowd(W, list, { seed = 1, y = 0, wear = 'town', do: does = null, hurry = false, fine = 1, cuts = 9, pairs = SHARE[wear] ?? 0.4, tired = TIRED[wear] ?? 0, up = null, scramble = false, shift = 0, street = null, when = null, over = 1, umbrellas = 0, aboard = false } = {}) {
  const r = rng(seed * 71 + 9), r2 = rng(seed * 53 + 11), seen = {}, all = CAST[wear] || CAST.town, P = [], gap = (x, z) => W.gap ? W.gap(x, z) : 99;
  // so much of his way must be clear of the line's, with him in it
  const clear = (x, z, t, long) => { const on = (d) => gap(x + sin(t) * d, z + cos(t) * d) >= 2.6; let a = 0, b = 0; if (!on(0)) return false; while (a > -10 && on(a - 0.5)) a -= 0.5; while (b < 10 && on(b + 0.5)) b += 0.5; return b - a > long; };
  // so many kinds of clothes and hair, in turn; whoever stands next to another is of another kind
  const n = max(2, min(cuts, ceil(list.length / 2.2))), off = floor(r() * all.length), worn = {}, kinds = Array.from({ length: n }, (_, i) => { const who = all[(i + off) % all.length], c = worn[who] = (worn[who] ?? floor(r() * 3)) + 1; return { who, cut: c % 3, used: 0 }; });
  if (up && !up.at) list = list.map(([x, z, t, w, ...q], i) => [x, z, PI / 2 - up.way + 0.6 * (rng(seed * 91 + i)() - 0.5), 0, ...q]);
  if (scramble) list = list.map((q) => { const [x, z, t, w = 1, , own] = q, a = w > 0 && !own?.pose && [0, PI / 2, -PI / 2].find(a => clear(x, z, t + a, shortest({}) * LIFE + 1.7)); return a ? [x, z, t + a, ...q.slice(3)] : q; });
  const idle = does || (up?.at ? ['talk', 'stand', 'photo', 'talk', 'stand', 'sky', 'turn'] : up ? ['sky', 'photo', 'sky', 'point', 'sky', 'photo', 'sky'] : wear === 'festival' ? ['sky', 'talk', 'photo', 'point', 'sky', 'stand', 'turn'] : ['talk', 'stand', 'phone', 'stand', 'talk', 'phone', 'turn']); let turn = floor(r() * idle.length);
  const choose = (x, z, not = null, ill = () => 0) => { const by = P.filter(p => hypot(p.x - x, p.z - z) < 4.5); let best = null, b = 1e9; for (const k of kinds) { const s = k.used + 1.6 * r() + 4 * by.filter(p => p.who === k.who).length + 5 * by.filter(p => p.who === k.who && p.cut === k.cut).length + (k.who === not ? 6 : 0) + ill(k.who); if (s < b) { b = s; best = k; } } if (best) best.used++; return best; };
  const one = (own, ...near) => own?.who ? { who: own.who, cut: own.hair ? cutOf(own.who, own.hair) : floor(r() * 3) } : choose(...near);
  const pace = (p) => { const m = figure(p.who).R.move(p.move); return m.far / m.secs; };
  const ready = (p) => { dress(p, r, seen); if (p.go) { p.go = pace(p) * (0.92 + 0.16 * r()); p.off = (p.ph - 0.5) * 2; p.lap = floor(p.ph * 4); phase(p, p.x, p.z); } else p.free = !MOVES[p.move].exact && MOVES[p.move].sit === undefined && p.pose !== 'strap'; return p; };
  const put = (x, z, t, { own = {}, y7, walks = false, told = false, pose, k, ...more }) => { const p = { x, y: y7 ?? y, z, ry: t, who: k.who, cut: k.cut, pose, own, told, hurry, go: walks ? 1 : 0, s: LIFE * (pose === 'strap' || MOVES[pose]?.sit !== undefined || MOVES[pose]?.exact ? (r(), 1) : 0.95 + 0.10 * r()), ...more }; P.push(ready(p)); return p; };

  // Two together (folkpairs.js): somebody else from the list who is near and goes the same way comes to his side; or, where there is nobody, one more than were asked for
  const taken = new Set(), many = list.length > 60, fellow = (i) => { const [x, z, t, , , , y7] = list[i]; let best = -1, b = many ? 24 : 7; for (let j = i + 1; j < list.length; j++) { const q = list[j], d = hypot(q[0] - x, q[1] - z); if (d < b && !taken.has(j) && !q[5] && (q[3] ?? 1) > 0 && (q[6] ?? y) === (y7 ?? y) && cos(q[2] - t) > 0.85) { b = d; best = j; } } return best; };
  const crowded = (x, z, i) => gap(x, z) < 2.4 || list.some((q, j) => j !== i && !taken.has(j) && hypot(q[0] - x, q[1] - z) < 1.2) || P.some(q => hypot(q.x - x, q.z - z) < 1.1);
  // he is so far to the left of p (below 0: to the right) and goes p's way. (Who holds a hand is as tall as he should be beside the other; home: where he goes if there is no room for two)
  const join = (p, side, o, j = -1) => { taken.add(j); const q = put(p.x, p.z, p.ry, { ...o, s: o.hand ? p.s : p.s * (0.96 + 0.08 * r()) }), d = side * p.s * p.wide; q.wide = p.s * p.wide / q.s; q.x += d * cos(p.ry); q.z -= d * sin(p.ry); q.side = side; if (o.rides) { q.rides = p; p.bears = q; } else if (o.walks) { q.with = p; q.home = list[j]; q.later = o.hand ? 0 : 1 + floor(r() * 3); (p.mates ||= []).push(q); } else { q.beside = p; if (o.hand) { p.holds = q; q.holds = p; } } };
  const pair = (i, o, how = o.own.how) => {
    const [x, z, t] = list[i], back = how === 'back', w = o.own.with, e0 = r() < 0.5 ? 1 : -1, e = o.own.side || e0, k = one(w, x, z, null, (b) => back ? (child(b) ? 0 : Infinity) : odd(o.k.who, b)); if (!k) return false; const J = pairing(o.k.who, k.who, e, r, how, o.walks ? '' : o.pose, umbrellas), j = o.walks && !w && !back ? fellow(i) : -1, d = J.side * LIFE;
    if (!back && (o.walks ? j < 0 && !w && many : crowded(x + d * cos(t), z - d * sin(t), i))) return false;
    const p = put(x, z, t, { ...o, by: e, ...J.parts[0] }); join(p, J.side, { ...o, own: w || {}, k, by: -e, ...J.parts[1] }, j); if (!o.walks) return true;
    // now and then three from the same school, one between the others
    if (!w && /chool/.test(k.who) && r() < 0.3) { const c = fellow(i), k3 = c < 0 ? null : choose(x, z, null, (b) => odd(k.who, b)); if (k3) join(p, -J.side, { ...o, own: {}, k: k3, move: BESIDE[kindOf(k3.who)][0], by: e }, c); }
    p.go = (J.go || min(...[p, ...p.mates].map(pace))) * (0.92 + 0.12 * r()); phase(p, x, z); for (const q of p.mates || []) { q.go = p.go; q.ph = p.ph; } return true; };

  let load = rng(seed * 29 + 3)();
  list.forEach(([x, z, t, w = 1, , own, y7], i) => {
    if (taken.has(i)) return; if (street && w > 0 && gap(x, z) < STROLL && !clear(x, z, t, shortest({}) * LIFE + 1.7)) return;      // (nobody stands about in the middle of a street, between us and the line)
    const told = /^(walk|run|stroll|tray)$/.test(own?.pose || '') || /^waiter/.test(own?.who || ''), walks = w > 0 && !(own?.pose && !told) && clear(x, z, t, shortest({ told }) * LIFE + 1.7), pose = walks ? 'walk' : own?.pose && own.pose !== 'walk' ? own.pose : WORK[own?.who] || idle[turn++ % idle.length], o = { own: own || {}, y7, walks, told, pose, k: one(own, x, z) };
    // now and then one has a child on his back (they need no more room than he does)
    if (!own && !hurry && tired && bears(o.k.who) && /^(walk|sky|stand|turn)$/.test(pose) && (load += tired) >= 1 && pair(i, o, 'back')) { load -= 1; return; }
    if ((own ? own.with : !hurry && social(o.k.who) && r2() < (walks ? pairs : /^(sky|stand)$/.test(pose) ? pairs * 0.6 : 0)) && pair(i, o)) return; const p = put(x, z, t, o);
    // whoever talks has someone to talk to, if there is room
    if (pose === 'talk' && !own) { const d = (umbrellas ? 1.05 : 0.86) * LIFE, X = x + sin(t) * d, Z = z + cos(t) * d; if (gap(X, Z) > 2.4 && !list.some(q => hypot(q[0] - X, q[1] - Z) < 1.3) && !P.some(q => q !== p && hypot(q.x - X, q.z - Z) < 1.3)) put(X, Z, t + PI + (r() - 0.5) * 0.3, { y7, pose: 'answer', k: choose(X, Z, p.who) }).talks = p; }
  });
  // Nobody's child is out by itself: beside no grown-up it looks like a grown-up made too small. It stays where somebody has it by the hand, walks beside it or talks to it (in a village and at its
  // festival that may be another child); in place of any other there is a grown-up. They are changed last, so that everybody else stays who he is
  const home = wear === 'festival' || wear === 'summer', minds = (p) => [p.rides, p.holds, p.with, p.talks, p.beside, ...(p.mates || []), ...P.filter(q => q.talks === p || q.beside === p)].some(q => q && (home || !child(q.who)));
  const instead = (p, ill) => { const { go, wide, ph, off, lap } = p, two = p.with || p.mates, k = choose(p.x, p.z, null, ill); ready(Object.assign(p, { who: k.who, cut: k.cut, move: two ? BESIDE[kindOf(k.who)][0] : undefined, look: undefined, gaze: undefined })); if (two) Object.assign(p, { go, wide, ph, off, lap }); };
  for (const p of P) if (child(p.who) && !p.own.who && !minds(p)) instead(p, (who) => child(who) ? Infinity : 0);
  // In a city one in ten is old, no more. (A crowd has few kinds of clothes: where both of theirs were among them, every fourth one in Shibuya was a pensioner.) Those who have a child with them stay
  if (wear === 'town') { const old = (p) => /^old/.test(p.who), all = P.filter(old).length, share = P.length / 10 / all, done = new Set(); let due = 0.5;
    if (share < 1) for (const p of P) { if (!old(p) || done.has(p)) continue; const L = circle({ P }, p), O = L.filter(old); for (const q of L) done.add(q); due += share * O.length; if (due >= O.length || L.some(q => child(q.who) || q.own.who)) { due -= O.length; continue; }
      for (const q of O) instead(q, (who) => child(who) || /^old/.test(who) ? Infinity : 0); const a = p.with || p; if (a.mates) { a.go = min(...[a, ...a.mates].map(pace)) * (0.92 + 0.12 * r()); phase(a, a.x, a.z); for (const q of a.mates) { q.go = a.go; q.ph = a.ph; } } } }
  // Nobody goes or stands beside his own double: of two in the same kind of clothes the second has other hair, and no bag like that of the first
  P.forEach((q, i) => { if (q.own.hair || q.own.kits) return; for (let j = 0; j < i; j++) { const p = P[j]; if (p.who !== q.who || !(p === q.with || (p.with && p.with === q.with) || p === q.beside || p === q.talks || (!p.go === !q.go && hypot(p.x - q.x, p.z - q.z) < 2.2))) continue; if (p.cut === q.cut) q.cut = (q.cut + 1) % 3; q.kits = q.kits.filter(k => !(SLUNG.includes(k) && p.kits.includes(k))); } });
  // (some have a telephone with them that nobody sees before they get it out)
  if (up?.at) P.forEach((p, n) => { p.n = n; if (films(p, figure(p.who).kits.has(KIT.phone))) { p.late = true; p.kits = [...p.kits, KIT.phone].sort((a, b) => a - b); } });
  if (umbrellas || P.some(p => p.own.umbrella)) { shelter(P, umbrellas, { seed, snow: wear === 'winter' }); for (const p of P) if (p.roof) roofed(p); }
  return build(W, P, fine === 0, up, shift, when, over, aboard, street);
}
