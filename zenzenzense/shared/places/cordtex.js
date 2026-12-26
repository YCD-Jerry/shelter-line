import * as THREE from 'three';
import { once, tileTex } from 'models/core.js';
// a braid seen from the side, one repeat: strands slanting across each other, light on their backs, dark where they dive
export const strandTex = () => once('braid', () => tileTex(128, 64, (g) => {
  g.fillStyle = '#7a1410'; g.fillRect(0, 0, 128, 64); const C = ['#e8402c', '#f0603a', '#e8402c', '#f2a24a'];
  for (let k = -1; k < 5; k++) for (const s of [0, 1]) { const x = k * 32 + s * 16, y = s * 32; for (const oy of [-64, 0, 64]) { g.save(); g.translate(x + 16, y + 16 + oy); g.rotate(s ? 0.62 : -0.62); const c = g.createLinearGradient(0, -11, 0, 11); c.addColorStop(0, '#8a1a12'); c.addColorStop(0.35, C[(k + 4 + s) % 4]); c.addColorStop(0.55, C[(k + 4 + s) % 4]); c.addColorStop(1, '#7a1610'); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 23, 10.5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,220,190,.22)'; g.lineWidth = 1; for (const q of [-5, -1, 3]) { g.beginPath(); g.moveTo(-18, q); g.quadraticCurveTo(0, q - 3, 18, q); g.stroke(); } g.restore(); } }
}));
