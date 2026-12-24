// The one Itomori (places/itomori.js, vale.js) as it is seen from the top of its mountain: small and far below, through a round
// opening in the clouds. The same land, the same place, twice: with one round lake, and three years later with two that run together.
//   const L = yield* below(W, { x, z, look, y, k, from, to })      (x, z): where the middle of the old lake lies    look: radians, the way one looks at it
//                                                                y: how high the water lies    k: how much smaller than life
//   L.show(which)     0 none, 1 before, 2 after
import { MAP, ground, survey } from 'places/itomori.js';
import { vale } from 'places/vale.js';

const { cos, sin, atan2, hypot, min, max } = Math, smooth = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, TOP = MAP.peaks[0], K = MAP.lake;
export function* below(W, { x, z, look, y = -42, k = 0.2, from, to }) {
  yield* survey(); const out = [];
  // on the map one looks from the mountain with the hollow in its head to the lake
  const ms = K.s - TOP[0], mr = K.r - TOP[1], far = hypot(ms, mr), a = look - atan2(mr, ms), fx = cos(a), fz = sin(a), y0 = K.y - y;
  for (const gone of [false, true]) {
    const rigid = (s, r) => ({ x: x + k * ((s - K.s) * fx - (r - K.r) * fz), z: z + k * ((s - K.s) * fz + (r - K.r) * fx), ry: atan2(fx, fz) }), off = () => 200, F = { gone, y0, B0: 0, B1: 0, L: { off }, beat: () => -1e9, rigid, map: (X, Z) => [X, Z, { d: 200, r: 0, b: -1e9 }], at: rigid, on: () => false, yaw: atan2(-fz, fx), origin: rigid(0, 0), h: (s, r) => ground(s, r, gone) - y0 };
    const V = yield* vale(W, F, { warm: true, span: [from, to], clear: 260, thin: 0.35, air: { deep: 30, mist: 0.2, shade: 0 }, open: () => false });
    const G = V.group; G.scale.setScalar(k); G.position.y = y - k * K.y; for (const [i, o] of [V.lake, V.second].entries()) if (o) { o.scale.set(k, 1, k); o.position.y = y - i * 0.02; }
    // the mountain we stand on, and what lies between it and the lake, is not there a second time: the land goes down to the shore
    const near = (s, r) => { const d = ((s - K.s) * ms + (r - K.r) * mr) / far; return smooth((-d - K.R * 0.75) / 260); }, low = (s, r, h) => h - near(s, r) * max(0, h - K.y - 14);
    const seen = new Set(); G.traverse(o => { if (!o.isMesh) return; const g = o.geometry; if (seen.has(g)) return; seen.add(g);
      for (const n of o.isMesh && g.isInstancedBufferGeometry ? ['aP'] : ['position']) { const p = g.attributes[n]; if (!p) continue; for (let i = 0; i < p.count; i++) { const s = p.getX(i), r = p.getZ(i), n0 = near(s, r); if (n0) p.setY(i, n === 'aP' ? p.getY(i) - max(0, ground(s, r, gone) - low(s, r, ground(s, r, gone))) : low(s, r, p.getY(i))); } p.needsUpdate = true; }
      if (o.material.defines?.HIGHEST && !o.material.userData.small) { o.material.userData.small = true; o.material.defines.HIGHEST = (o.material.defines.HIGHEST * k).toFixed(2); } });
    G.name = gone ? 'the town far below, two lakes' : 'the town far below'; out.push([G, V.lake, V.second].filter(Boolean)); yield;
  }
  const show = (n) => out.forEach((l, i) => l.forEach(o => { o.visible = n === i + 1; })); show(0); return { show };
}
