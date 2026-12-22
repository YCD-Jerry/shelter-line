// The ground of a meadow, painted blade by blade. Where the way runs the camera always looks the same way across the land,
// so the strokes lie away from it: laid flat on the ground they still read as standing grass. One picture, baked once,
// laid twice at two sizes so that it never repeats; from far off it runs together into one even green by itself.
import * as THREE from 'three';
import { groundMat } from '../engine/ground.js';
import { once, rng } from 'models/core.js';

const TILE = 6;
export const swardTex = () => once('swardtex', () => {
  const N = 1024, cv = document.createElement('canvas'), g = cv.getContext('2d'), r = rng(71), k = N / TILE; cv.width = cv.height = N; g.fillStyle = 'rgb(70,90,0)'; g.fillRect(0, 0, N, N);
  const L = Array.from({ length: 15000 }, () => [r() * N, r() * N]).flatMap(([x, y], i) => y < 0.9 * k ? [[x, y, i], [x, y + N, i]] : [[x, y, i]]).sort((a, b) => a[1] - b[1]);        // (from the far ones to the near: each stands in front of the last)
  for (const [x, y, i] of L) { const r = rng(i * 17 + 5); const h = (0.34 + r() * 0.5) * k, w = (0.016 + r() * 0.016) * k, lean = (r() - 0.5) * h * 0.7, v = r(), top = 120 + 120 * v, hue = Math.floor(r() * 255), low = 40 + 40 * v;
    const G = g.createLinearGradient(0, 0, 0, -h); G.addColorStop(0, `rgba(${low},${hue},0,0.0)`); G.addColorStop(0.25, `rgba(${low},${hue},0,0.9)`); G.addColorStop(1, `rgb(${top},${hue},0)`); g.fillStyle = G;
    for (const dx of x < h ? [0, N] : x > N - h ? [0, -N] : [0]) { g.setTransform(1, 0, 0, 1, x + dx, y); g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(lean * 0.2 - w, -h * 0.55, lean, -h); g.quadraticCurveTo(lean * 0.2 + w, -h * 0.55, w, 0); g.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.name = 'sward'; return t;
});
const SWARD = `{ vec2 q = vec2(dot(p, vec2(-0.7071, 0.7071)), dot(p, vec2(0.7071))) / ${TILE.toFixed(1)}; vec3 a = texture2D(swT, q).rgb, b = texture2D(swT, q * 0.43 + 0.37).rgb; float far = length(vViewPosition), k = smoothstep(34.0, 90.0, far), v = mix(a.r, b.r, 0.22 + 0.5 * k), h = mix(a.g, b.g, 0.3);
    float big = gN(p * 0.13 + 7.0) * 0.6 + gN(p * 0.47) * 0.4; v = (v - 0.46) * (1.0 - 0.35 * smoothstep(60.0, 160.0, far)); c *= clamp(1.0 + 3.6 * v, 0.16, 2.3) * (0.80 + 0.42 * big); c *= mix(vec3(0.86, 1.02, 0.92), vec3(1.16, 1.04, 0.74), smoothstep(0.3, 0.7, h) * smoothstep(0.3, 0.6, v + 0.46)); c = mix(c, c * vec3(0.70, 0.92, 0.88), smoothstep(0.52, 0.72, gN(p * 0.31 + 40.0)) * 0.7); }`;
// lane: where the vertex colour is grey it is a lane, not a meadow
const LANE = ['float road = 1.0 - smoothstep(0.03, 0.09, abs(c.r - c.g) + abs(c.g - c.b) * 0.5); vec3 cR = c * (0.88 + 0.22 * (gN(p * 2.7) * 0.4 + gN(p * 9.0) * 0.6 * fine + 0.3 * (1.0 - fine)));', 'c = mix(c, cR, road); rough = 0.95;'];
export function swardMat(more = '', lane = false) {
  const m = groundMat(lane ? LANE[0] + SWARD + more + LANE[1] : SWARD + more, { uniforms: { swT: { value: swardTex() } }, name: 'sward' + more.length + lane }), was = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('varying vec3 vGp;', 'varying vec3 vGp; uniform sampler2D swT;'); }; return m;
}
