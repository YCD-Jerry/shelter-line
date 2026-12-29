// The ground of a meadow, painted blade by blade. Where the way runs the camera always looks the same way across the land,
// so the strokes lie away from it: laid flat on the ground they still read as standing grass. One picture, baked once,
// laid twice at two sizes so that it never repeats; from far off it runs together into one even green by itself.
import * as THREE from 'three';
import { groundMat } from '../engine/ground.js';
import { once } from 'models/core.js';
import { beside } from '../engine/beside.js';
import { TILE, blades } from './swardmath.js';

export const swardTex = () => once('swardtex', () => {
  const N = 1024, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = N;
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.name = 'sward';
  beside('blades', () => ({ data: { n: N } }), () => (blades(g, N), null)).then(b => { if (b) { g.drawImage(b, 0, 0); b.close(); } t.needsUpdate = true; }); return t;
});
const SWARD = `{ vec2 q = vec2(dot(p, vec2(-0.7071, 0.7071)), dot(p, vec2(0.7071))) / ${TILE.toFixed(1)}; vec3 a = texture2D(swT, q).rgb, b = texture2D(swT, q * 0.43 + 0.37).rgb;
    // (on a bank the picture stands up with it: laid from above it would be drawn out into streaks)
    { vec3 n = abs((vec4(normalize(vNormal), 0.0) * viewMatrix).xyz); float st = smoothstep(0.16, 0.36, 1.0 - n.y); if (st > 0.0) { vec2 w = n.xz * n.xz * n.xz; w /= w.x + w.y + 1e-4; vec2 u = vec2(0.0, vGp.y * 1.2); vec3 s = (texture2D(swT, (vec2(p.y, 0.0) + u) / ${TILE.toFixed(1)}).rgb * w.x + texture2D(swT, (vec2(p.x, 0.0) + u) / ${TILE.toFixed(1)}).rgb * w.y); a = mix(a, s, st); b = mix(b, s, st * 0.7); } }
    float far = length(vViewPosition), k = smoothstep(34.0, 90.0, far), v = mix(a.r, b.r, 0.22 + 0.5 * k), h = mix(a.g, b.g, 0.3);
    float big = gN(p * 0.13 + 7.0) * 0.6 + gN(p * 0.47) * 0.4; v = (v - 0.46) * (1.0 - 0.35 * smoothstep(60.0, 160.0, far)); c *= clamp(1.0 + 3.6 * v, 0.16, 2.3) * (0.80 + 0.42 * big); c *= mix(vec3(0.86, 1.02, 0.92), vec3(1.16, 1.04, 0.74), smoothstep(0.3, 0.7, h) * smoothstep(0.3, 0.6, v + 0.46)); c = mix(c, c * vec3(0.70, 0.92, 0.88), smoothstep(0.52, 0.72, gN(p * 0.31 + 40.0)) * 0.7); }`;
// lane: where the vertex colour is grey it is a lane, not a meadow
const LANE = ['float road = 1.0 - smoothstep(0.03, 0.09, abs(c.r - c.g) + abs(c.g - c.b) * 0.5); vec3 cR = c * (0.88 + 0.22 * (gN(p * 2.7) * 0.4 + gN(p * 9.0) * 0.6 * fine + 0.3 * (1.0 - fine)));', 'c = mix(c, cR, road); rough = 0.95;'];
export function swardMat(more = '', lane = false) {
  const m = groundMat(lane ? LANE[0] + SWARD + more + LANE[1] : SWARD + more, { uniforms: { swT: { value: swardTex() } }, name: 'sward' + more.length + lane }), was = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('varying vec3 vGp;', 'varying vec3 vGp; uniform sampler2D swT;'); }; return m;
}
