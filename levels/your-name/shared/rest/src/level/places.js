// The classroom after the last lesson: everybody has gone home, the old words for the hour of dusk are still on the board, one notebook was forgotten by the
// window. By day, and when that hour has come.
import * as THREE from 'three';
import { LOOK } from 'engine/look.js';
import { classroom, LESSON } from 'places/classroom.js';
import { printed, CLOCK } from 'models/school.js';
import { K, ROOM, HER, BOOK, at } from './plan.js';
import { notebook } from './notebook.js';

const LIGHT = new URLSearchParams(location.search).get('light') || 'day', RAD = Math.PI / 180;
const sunAt = (az, up, k, colour) => ({ colour, k, x: 30 * Math.cos(az * RAD), z: 30 * Math.sin(az * RAD), y: 30 * Math.tan(up * RAD) });      // (az: 0 straight in by the windows, 90 from behind the board)
const [A, B] = LESSON, DAY = [{ ...A, sun: sunAt(26, 25, 7.0, 0xffe2b4), film: { ...A.film, sunX: Math.cos(26 * RAD), sunZ: Math.sin(26 * RAD), sunE: 0.5, heapAt: 0.9 } }, { ...B }];
const dusk = (AZ, up) => [{ ...A, sun: sunAt(AZ, up, 15, 0xff8a40), sky: 0x7f86d8, ground: 0x7a5468, hemi: 0.60, air: 0xe8b0a0, top: 0x4a5aa8, exposure: 1.0, bloom: 0.6, film: { ...A.film, zen: 0x2c4690, mid: 0xa078b8, hor: 0xffa878, lit: 0xffbe96, sh: 0x8a78ac, sunC: 0xffc078, sunE: up / 90, sunX: Math.cos(AZ * RAD), sunZ: Math.sin(AZ * RAD), disc: 1, flare: 0.4, cum: 0.4, heapAt: 0 } },
  { ...B, shade: [0.92, 0.80, 1.10], leakC: 0xffa070, leak: 0.2 }], SUNS = { dusk: [30.5, 9], desk: [52.5, 8.6] };      // (desk: the sun a little to the left of where one looks from her desk)
const EVENING = { sky: 0xd898c4, haze: 0xffb070, k: 0.95, amb: 0.42, bounce: [0xffa270, 0.30], beams: [0xff9a4c, 0.040], cloth: [0xff9a68, 0.24], wax: 1.6 }, NOON = { beams: [0xffe3b4, 0.020], wax: 1.4 };
// the clock over the board has gone on as well: its hands are painted over on the printed sheet (which lies upside down in its texture) and drawn anew
const setClock = (h, m) => { const t = printed(), I = t.image, [X, Y, w] = CLOCK, R = w / 2, c = document.createElement('canvas'), g = c.getContext('2d'), hand = (turn, long, thick, colour) => { const a = turn * 2 * Math.PI, x = Math.sin(a) * R, y = -Math.cos(a) * R; g.strokeStyle = colour; g.lineWidth = thick; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.12 * x, -0.12 * y); g.lineTo(x * long, y * long); g.stroke(); };
  c.width = I.width; c.height = I.height; g.drawImage(I, 0, 0); g.translate(X + R, I.height - Y - R); g.scale(1, -1); hand(111.8 / 360, 0.45, 9, '#f7f6f0'); hand(252 / 360, 0.70, 7.4, '#f7f6f0'); hand((h + m / 60) / 12, 0.436, 6.4, '#252a30'); hand(m / 60, 0.69, 4.8, '#252a30'); t.image = c; t.needsUpdate = true; };
// a wide lens draws a round sun near the rim as an egg. Nobody would paint it so: here it is round in the picture itself
const roundSun = (W) => { const m = W.sky.material, fw = { value: new THREE.Vector3() }, disc = '(4.5 * smoothstep(0.99945, 0.9997, sun) + 0.9 * pow(sun, 900.0))', at = 'vec3 disc = skSunC * skAmt.w * ' + disc + ';'; if (!m.fragmentShader.includes(at)) throw new Error('skies.js draws its sun in another way now');
  m.uniforms.skFw = fw; m.fragmentShader = 'uniform vec3 skFw;\n' + m.fragmentShader.replace(at, `float round = cos(min(length(d / max(dot(d, skFw), 0.05) - skSunV / max(dot(skSunV, skFw), 0.05)) * 0.68, 1.5)); vec3 disc = skSunC * skAmt.w * ${disc.replaceAll('sun,', 'round,').replace('0.9997, sun', '0.9997, round')};`); W.before((r, cam) => { cam.getWorldDirection(fw.value); }); };
export const PLACES = [{ id: 'lesson', from: 0, keys: [[0, ...(SUNS[LIGHT] ? dusk(...SUNS[LIGHT]) : DAY)]], *build(W) {
  if (SUNS[LIGHT]) { setClock(5, 47); roundSun(W); }
  // (lesson.cjs adds many pictures up, the sun a hair to one side in each, window.__sun: the shadows get as soft as the sun is wide)
  const S = new THREE.Vector3(), side = new THREE.Vector3(); W.before(() => { const j = window.__sun; if (!j) return; S.copy(W.sun.position).sub(W.sun.target.position); const l = S.length(); side.set(-S.z, 0, S.x).setLength(l); S.addScaledVector(side, j[0]); S.y += l * j[1]; W.sun.position.copy(W.sun.target.position).add(S); LOOK.uLkSunD.value.set(S.x / S.y, S.z / S.y); });
  const C = yield* classroom(W, { x: ROOM.x, z: ROOM.z, k: K, empty: [HER], after: true, lake: 0.86, trees: false, mood: SUNS[LIGHT] ? EVENING : NOON }); W.root.getObjectByName('dust in the light').visible = false; yield;      // (specks that stand still look like faults)
  if (LIGHT === 'desk') return;
  const o = notebook(), p = at(...BOOK); W.add(o, p[0], p[2], { y: p[1], ry: 0.05 }); o.userData.first.uT.value = 0.985; o.userData.first.uBow.value = -0.9; o.traverse(q => { if (q.isMesh && !q.material.onBeforeCompile.toString().includes('uT')) C.L.lit(q.material); });
} }];
