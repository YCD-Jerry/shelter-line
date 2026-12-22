// What the page remembers between visits, under the level's own name (a private window may refuse: then it just forgets)
import { LEVEL } from '../level/level.js';
const key = (k) => LEVEL.id + '.' + k;
export const load = (k, d) => { try { const v = localStorage.getItem(key(k)); return v === null ? d : JSON.parse(v); } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch { /* not kept */ } };
