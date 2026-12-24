// The show room: every shared place, one after the other, on a run that belongs to no song.
export const LEVEL = { id: 'your-name-bench', title: { zh: '样板间', en: 'Show room' }, sub: { zh: '五章共用的地方', en: 'What the five chapters share' }, line: 0xe62a2a, who: { a: 0xe62a2a, b: 0x2f8fff, swaps: [32] },
  hero: { wide: { p: [-9, 5, -6.5], t: [6, 2.4, 11], fov: 42 }, tall: { p: [-9, 5, -6.5], t: [6, 3.2, 3.6], fov: 62 } } };
// (two ways of looking, by turns: high, to read the plan, and low, to see what stands there)
export const VIEWS = Array.from({ length: 14 }, (_, i) => i % 2 ? { b: i * 8, turn: 4, tilt: -16, far: 1.2, look: 4.2, fov: 9, ease: 4 } : { b: i * 8, turn: -4, tilt: -6, far: 1.1, look: 1.4, fov: 4, ease: 4 });
