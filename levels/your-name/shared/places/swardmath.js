// The blades of sward.js on a canvas N dots wide: no three.js, so that a helper beside the page can draw them (engine/beside.js)
import { rnd } from './relief.js';

export const TILE = 6;          // metres one picture is wide
export function blades(g, N) {
  const r = rnd(71), k = N / TILE; g.fillStyle = 'rgb(70,90,0)'; g.fillRect(0, 0, N, N);
  const L = Array.from({ length: 15000 }, () => [r() * N, r() * N]).flatMap(([x, y], i) => y < 0.9 * k ? [[x, y, i], [x, y + N, i]] : [[x, y, i]]).sort((a, b) => a[1] - b[1]);        // (from the far ones to the near: each stands in front of the last)
  for (const [x, y, i] of L) { const r = rnd(i * 17 + 5); const h = (0.34 + r() * 0.5) * k, w = (0.016 + r() * 0.016) * k, lean = (r() - 0.5) * h * 0.7, v = r(), top = 120 + 120 * v, hue = Math.floor(r() * 255), low = 40 + 40 * v;
    const G = g.createLinearGradient(0, 0, 0, -h); G.addColorStop(0, `rgba(${low},${hue},0,0.0)`); G.addColorStop(0.25, `rgba(${low},${hue},0,0.9)`); G.addColorStop(1, `rgb(${top},${hue},0)`); g.fillStyle = G;
    for (const dx of x < h ? [0, N] : x > N - h ? [0, -N] : [0]) { g.setTransform(1, 0, 0, 1, x + dx, y); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(lean * 0.2 - w, -h * 0.55, lean, -h); g.quadraticCurveTo(lean * 0.2 + w, -h * 0.55, w, 0); g.fill(); } }
}
