// Who goes together in a crowd (folk.js), and how: pupils and friends who talk, couples hand in hand, a grown-up with a child, two
// old people. Half of a street is made of people who are out with somebody.
//   SHARE[wear]                    how many of those who walk have somebody beside them, 0..1
//   TIRED[wear]                    how many of the grown-ups have a child on their back (bears(who): whom that suits)
//   odd(a, b)                      how ill b goes with a (both as `who`; Infinity: not at all), for whoever chooses b
//   pairing(a, b, e, r, how, pose) how they go: { side, go, parts: [a's, b's] }.  e: 1 if b is on a's left, -1 on his right;  pose: what they do if they
//                                  stand;  side: how far b is to a's left, in metres of their own;  go: their pace, metres a second (0: that of the slower one)
//                                  parts: { move, hand (the one that is held, or both), per (how many metres a round of steps carries him) }
//                                  how: talk, hand, lead (a child by the hand), back (a carries b on his back, a child or somebody old; e: at which shoulder b's face is),
//                                  share (one umbrella for both: a man holds it, a woman has his arm).  roofs: how many of this crowd have an umbrella, 0..1: then couples share one, and
//                                  friends who talk go further apart, each with his own (part.roof: he has one in any case; 'share': he holds it for both)
//   carry(a, b, { left, asleep, still })  the last of these: [what a does, what b does]
//   BESIDE[kind]                   the ways of walking that suit one who listens
import { WEAR } from './folkwear.js';
import { MOVES, SIDE, joined, onBack } from './folkrig.js';

export const SHARE = { school: 0.65, class: 0.65, festival: 0.6, summer: 0.5, town: 0.42, winter: 0.42, office: 0.2 };
export const TIRED = { festival: 0.08, summer: 0.03, town: 0.015 };
export const BESIDE = { F: ['walk', 'front', 'shoulder'], M: ['walk', 'pockets', 'walk'], K: ['walk', 'skip'], old: ['old', 'behind'], robeF: ['yukata'], robeM: ['yukataM'] };
const SORT = (who) => /chool/.test(who) ? 'pupil' : /^(office|shirtM|blouseF)/.test(who) ? 'work' : /^kid/.test(who) ? 'child' : /^old/.test(who) ? 'old' : /^yukata/.test(who) ? 'robe' : /^(casual|summer|coat)/.test(who) ? 'town' : '';
const WITH = { pupil: ['pupil'], work: ['work', 'child'], town: ['town', 'robe', 'child'], robe: ['robe', 'town', 'child'], old: ['old', 'child'], child: ['town', 'robe', 'old', 'work', 'child'] };
const size = (who) => WEAR[who].size, grown = (who) => size(who) !== 'K', robe = (who) => /yukata/i.test(who), pick = (r, L) => L[Math.floor(r() * L.length)];
export const kindOf = (who) => /^old/.test(who) ? 'old' : /^(yukataF|kidYukata)$/.test(who) ? 'robeF' : who === 'yukataM' ? 'robeM' : size(who);
export const social = (who) => !!SORT(who), child = (who) => !grown(who), bears = (who) => grown(who) && /^(town|robe|work)$/.test(SORT(who)) && who !== 'yukataF';

export function odd(a, b) {
  const A = SORT(a), B = SORT(b); if (!A || !WITH[A].includes(B)) return Infinity; if (A === 'pupil') return 0;
  return grown(a) && grown(b) ? (size(a) !== size(b) ? -2.5 : 0) : 1.5;             // (most who are out together are a man and a woman; a child now and then)
}

export const carry = (a, b, o) => onBack(size(a), size(b), { ...o, robe: robe(a) });

export function pairing(a, b, e, r, how = null, pose = '', roofs = 0) {
  const A = SORT(a), slow = [a, b].some(w => robe(w) || SORT(w) === 'old'), on = e > 0 ? ['L', 'R'] : ['R', 'L'], couple = size(a) !== size(b) && grown(a) && grown(b) && A !== 'pupil' && A !== 'old';
  how ||= grown(a) !== grown(b) ? 'lead' : couple && r() < (A === 'work' ? 0.15 : 0.6) ? 'hand' : 'talk';
  if (how === 'back') { const o = { left: e, asleep: !grown(b) && !/^(sky|point|photo)$/.test(pose) && r() < 0.6, still: /^(sky|point|photo)$/.test(pose) ? 'sky' : !!pose }, [m, n] = carry(a, b, o); return { side: 0, go: grown(b) ? 0.50 : robe(a) ? 0.52 : 0.72, parts: [{ move: m, hand: 'both', by: 0, carries: o }, { move: n, hand: 'both', by: 0, rides: true, look: o.asleep ? 0 : 0.10, gaze: o.asleep ? 3 : 0 }] }; }
  if (roofs && how === 'hand' && couple && r() < roofs) how = 'share';
  // in a yukata, or with old people, one takes short steps
  const base = (w) => pose || (robe(w) ? (size(w) === 'M' ? 'yukataM' : 'yukata') : /^old/.test(w) ? 'old' : slow && grown(w) ? 'yukataM' : 'walk');
  if (how === 'lead' || how === 'hand') {
    const walk = how === 'hand' ? 1.16 : 1.0, held = how === 'lead' ? (w) => grown(w) ? 'lead' : 'led' : size(a) === size(b) ? (w, i) => i ? 'held' : 'hand' : (w) => size(w) === 'M' ? 'hand' : 'held';
    const part = (w, i) => { const b = base(w), move = joined(b, held(w, i), on[i], b !== 'walk' ? 0 : grown(w) ? walk : slow ? 0.56 : 0.70); return { move, hand: on[i], per: b === 'walk' && how === 'hand' ? walk : 0 }; };
    return { side: e * SIDE[how], go: how === 'lead' ? (slow ? 0.50 : 0.80) : slow ? 0.56 : 0.93, parts: [part(a, 0), part(b, 1)] };
  }
  if (how === 'share') { const part = (w, i) => { const b = base(w), m = size(w) === 'M', per = b === 'walk' ? 1.10 : 0; return { move: joined(b, m ? 'share' : 'link', on[i], per), hand: 'both', per, ...(m && { roof: 'share' }) }; }; return { side: e * SIDE.share, go: slow ? 0.54 : 0.88, parts: [part(a, 0), part(b, 1)] }; }
  const first = r() < 0.5 ? 0 : 1, talks = r() < 0.7, own = roofs && grown(a) && grown(b) && r() < roofs, say = (w, i) => ({ move: pose || (talks && i === first && grown(w) ? joined(base(w), 'tell') : pick(r, BESIDE[kindOf(w)])), ...(own && { roof: true }) });
  const side = e * (own ? 1.10 : 0.66 + 0.10 * r()), parts = [say(a, 0), say(b, 1)], [m, n] = parts.map(q => q.move);
  if (m === n && !pose) parts[1].move = BESIDE[kindOf(b)].find(q => q !== m) ?? n;             // (or they march)
  return { side, go: 0, parts };
}
export const alone = (who, pose) => pose && MOVES[pose] ? pose : BESIDE[kindOf(who)][0];
