// Which skin the line wears, and which may be worn: the choice alone, for the settings (ui.js). What a skin looks like: skins.js
import { load, save } from './store.js';

export const SKINS = ['plain', 'shine', 'flow', 'phones'];
// (every song keeps its own record)
export const earned = () => { try { return [1, 2, 3, 4].some(i => localStorage.getItem(`your-name-${i}.perfect`) === 'true'); } catch { return false; } };
export const locked = (k) => SKINS.indexOf(k) > 1 && !earned();
const read = () => { const k = load('skin', 'plain'); return SKINS.includes(k) && !locked(k) ? k : 'plain'; };
export let skin = read();
const wear = []; export const skinned = (f) => wear.push(f);      // (f is called whenever another one is put on)
export const pick = (k) => { skin = k; save('skin', k); for (const f of wear) f(); };
addEventListener('storage', () => { skin = read(); for (const f of wear) f(); });      // (chosen in another chapter of the film)
