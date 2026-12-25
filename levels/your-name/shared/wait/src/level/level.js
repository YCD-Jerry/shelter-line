// The studio: no level (index.html). Only data.
import { P } from 'engine/path.js';
const v = { p: [P[1].x, 90, P[1].z - 100], t: [P[1].x, 0, P[1].z + 300], fov: 60 };
export const LEVEL = { id: 'your-name-studio', title: { zh: '', en: '', ja: '' }, sub: { zh: '', en: '', ja: '' }, line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [] }, others: [], unseen: () => true, hero: { wide: v, tall: v } };
export const VIEWS = [{ b: 0, sky: 0.4, turn: 0 }];
