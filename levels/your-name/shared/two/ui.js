// The screens, for the game beside the page: the real ones are the page's (engine/ui.js, shell.js). What the game wants shown is told
// to them, and what is chosen there comes back here.
import { far, G } from './inwork.js';

export const SET = { ...G.set }, SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 4];
const say = (f, ...a) => far.say('ui', { f, a }), once = (f) => { let was; return (v) => { if (v !== was) say(f, was = v); }; }; let on = {}, now = 'title', scrub = () => {};
// (do: a button of the page; set: something in the settings)
export function init(calls) { on = calls; far.on('do', ({ f, a = [] }) => { if (on[f]) on[f](...a); }); far.on('scrub', ({ b, done }) => scrub(b, done)); say('sides', !!calls.sides); }
far.on('set', ({ n, v }) => { SET[n] = v; });
far.on('at', ({ at }) => { now = at; });
export const at = () => now, look = () => false, settings = () => {}, setAuto = (v) => say('setAuto', v), verdict = () => '', closed = () => far.ask('closed');
export const show = (name) => { now = name; say('show', name); }, card = (r) => { now = 'card'; say('card', r); };
export const loading = (k, secs, guess) => say('loading', k, secs, guess), stopped = (pct) => say('stopped', pct), pauseAt = (pct) => say('pauseAt', pct);
export const passing = once('passing'), ask = once('ask'), line = once('say'); export { line as say };
export const bar = (a, z, sec, go) => { scrub = go; return { at() {}, edge: () => false }; };
