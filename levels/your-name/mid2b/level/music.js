// Nothing sounds here: a quiet passage has only the sounds of the place, and they are real recordings, laid in with the songs
// (tools/ambience.py). Without them the clock runs over silence.
import { SPB, END } from 'engine/path.js';
export async function render(offset) { const C = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil((offset + (END + 12) * SPB) * 8000), 8000); return C.startRendering(); }
