// Woods for the hills: each tree is one picture that turns to face us, two triangles, so that a hillside can be closed with them by the thousand. For whatever stands more than about
// forty metres away; nearer, use a real one. The pictures are taken of the near ones (conifers.js, models/broad.js); sun, shade and air come from the light.
import { farConifer } from './conifers.js';
import { farBroad } from 'models/broad.js';

// kind 'broad', 'cedar' or 'maple' (autumn: odd seeds red, even ones yellow); height in metres; hue: of a broad one, 0 dark .. 0.33 summer .. 0.5 fresh .. 0.83 gold. Give it to W.many
export function paintedTree(kind = 'broad', seed = 1, height = 9, { hue } = {}) {
  if (kind === 'cedar') return farConifer('sugi', seed, height); const vase = seed % 3 === 0, red = seed % 2; if (kind === 'maple') return farBroad('keyaki', height, { which: seed >> 1, hue: hue ?? (red ? 0.96 : 0.87), close: 0.3 });
  return farBroad(vase ? 'keyaki' : 'oak', height, { which: seed, hue: hue ?? (vase ? 0.27 : 0.18) });
}
