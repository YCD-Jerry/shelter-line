// The studio: no level (index.html). Only data.
import { VIEW, at } from './plan.js';
const v = (o) => ({ p: at(...o.eye), t: at(...o.look), fov: o.fov });
export const LEVEL = { id: 'your-name-studio', title: { zh: '', en: '', ja: '' }, sub: { zh: '', en: '', ja: '' }, line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [] }, others: [], hero: { wide: v(VIEW.wide), tall: v(VIEW.tall) } };
export const VIEWS = [{ b: 0, sky: 0.4, turn: 0 }];
