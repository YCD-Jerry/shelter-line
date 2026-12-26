// Beside the page: a shape comes in, its twins go back (twins.js, twinmath.js)
import { family } from './twinmath.js';
self.onmessage = ({ data: { k, g } }) => { const F = family(g); self.postMessage({ k, F }, F.flatMap(t => [t.P.buffer, t.I.buffer, ...Object.values(t.at).map(a => a.buffer)])); };
self.postMessage({ ready: true });
