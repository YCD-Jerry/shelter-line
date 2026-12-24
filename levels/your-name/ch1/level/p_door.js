// Awake. Her own room before sunrise, and the one door in it shut. The line stops a step short of it. On the paper lies the
// shadow of the other line, which has stopped on the other side; it fades, and the paper turns to morning. The next chapter
// begins with this same door sliding open (../STORY.md, the seam). Bright: the paper. Quiet: all the rest.
import * as THREE from 'three';
import { way } from 'places/way.js';
import { mesh, ease, held, canvasTex, Kit, craft, box, WOOD, PAINT as FLAT } from 'models/core.js';
import { makePaperLamp } from 'models/japan.js';
import { groundMat } from 'engine/ground.js';
import { corners, ring, posAt, clamp, smooth, PI } from 'places/land.js';
import { TATAMI, doors, wallLeaves, braidStand, futon, dresser } from 'places/house.js';
import { motes } from 'places/air.js';
import { BLUE } from 'places/who.js';

export const FROM = 176, SHUT = 180, HIGH = 5.6;
export function* door(W) {
  // d: the way the line goes at the end, e: the other one. The door stands square across d, a wall runs along d on the far side of e
  const E = posAt(SHUT), A = E.dir === 'A', at = (d, e) => A ? [E.x + d, E.z + e] : [E.x + e, E.z + d], RY = A ? -PI / 2 : PI, SIDE = A ? PI : -PI / 2, GAP = 2.3, W1 = 7.2, FAR = 6.4;
  const c = at(-14, -14), fl = mesh(new THREE.PlaneGeometry(90, 90).rotateX(-PI / 2), groundMat(TATAMI, { colour: 0xd9cc9c, name: 'mats' }), 0, 0, 0, false); fl.name = 'floor'; fl.receiveShadow = true; W.add(fl, ...c); way(W, FROM - 2, SHUT + 0.2, { kind: 'boards', y: 0.03 }); yield;
  // ---- the door in the middle of its wall, paper on both sides of it, and the wall round the corner
  const D = doors({ width: W1, height: HIGH }); D.name = 'the door'; W.add(D, ...at(GAP, 0), { ry: RY, solid: true });
  const leaves = (n, d, e, ry) => W.add(wallLeaves(n, HIGH), ...at(d, e), { ry }), w = 1.9; for (const [n, e] of [[4, -(W1 / 2 + 0.3 + 2 * w)], [4, -(W1 / 2 + 0.3 + 6 * w)], [4, -(W1 / 2 + 0.3 + 10 * w)]]) leaves(n, GAP, e, RY); { const rest = FAR - W1 / 2 - 0.3; leaves(2, GAP, W1 / 2 + 0.3 + rest / 2, RY).scale.x = rest / (2 * w); }
  for (let i = 0; i < 6; i++) leaves(4, GAP - 2 * w - i * 4 * w, FAR, SIDE); yield;
  // over the doors clay and timber, and dark boards across: one is indoors
  const TOP = 12.4, upper = (len, d, e, ry) => { const k = new Kit(9), y0 = HIGH + 0.5, h = TOP - y0; k.add(box(len, h, 0.2, 0.01), 0xe8d8bc, FLAT, 0, y0 + h / 2, 0); for (const [y, t] of [[y0, 0.4], [y0 + 2.4, 0.24], [TOP - 0.2, 0.44]]) k.add(box(len, t, 0.42, 0.03), 0x7a5438, WOOD, 0, y, 0); for (let i = 0; i <= len / 3.8; i++) k.add(box(0.34, h, 0.44, 0.03), 0x7a5438, WOOD, -len / 2 + i * 3.8, y0 + h / 2, 0); const o = craft(k.geo(0.1, 1)); o.name = 'the wall over the doors'; o.userData.hangs = 'on the posts'; W.add(o, ...at(d, e), { ry }); };
  upper(60, GAP, FAR - 30, RY); upper(56, GAP - 28, FAR, SIDE); { const k = new Kit(8); k.add(box(70, 0.2, 70, 0), 0x4a3428, WOOD, 0, 0.4, 0); for (let i = 0; i < 18; i++) k.add(box(70, 0.5, 0.4, 0.03), 0x3a281e, WOOD, 0, 0, -34 + i * 4); const o = craft(k.geo(0.1)); o.name = 'ceiling'; o.userData.hangs = 'on the walls'; o.castShadow = false; W.add(o, ...at(GAP - 34.6, FAR - 34.6), { y: TOP }); } yield;
  // ---- light through the paper: it is what one sees by. It comes up after the line has stopped
  const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), dawn = held({ k: 0 }), pane = (len, d, e, ry) => { const o = mesh(new THREE.PlaneGeometry(len, HIGH - 0.4), pm, 0, 0, 0, false); o.name = 'morning on the paper'; o.renderOrder = 2; o.userData.hangs = 'on the door'; W.add(o, ...at(d, e), { y: HIGH / 2 + 0.1, ry }); };
  pane(60, GAP - 0.24, FAR - 30, RY); pane(48, GAP - 24, FAR - 0.24, SIDE); W.each((b) => { const k = 0.10 + 0.62 * smooth((b - SHUT - 1.2) / 3.4); pm.opacity = 0.5 * k; pm.color.setRGB(1.0, 0.72 + 0.12 * k, 0.42 + 0.3 * k); dawn.k = k; });
  // ---- the other one's shadow. It comes along the paper from the side it always was on, and stops right across from us
  const soft = canvasTex(256, 64, (g, w, h) => { g.filter = 'blur(2px)'; g.fillStyle = '#fff'; g.fillRect(10, 10, w - 20, h - 20); }), sm = new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(BLUE).multiplyScalar(0.2), transparent: true, opacity: 0, depthWrite: false, fog: false }), LEN = 26, sh = mesh(new THREE.PlaneGeometry(LEN, 1.9), sm, 0, 0, 0, false); sh.name = 'the shadow on the paper'; sh.renderOrder = 3; sh.userData.hangs = 'on the door'; W.add(sh, ...at(GAP - 0.27, 0), { y: 1.3, ry: RY });
  W.each((b) => { const t = ease.out(clamp((b - 177.2) / 2.9)), head = -22 + 22.5 * t, [x, z] = at(GAP - 0.27, head - LEN / 2); sh.position.x = x; sh.position.z = z; sm.opacity = 0.62 * smooth((b - 177) / 0.6) * (1 - smooth((b - 181) / 2.2)); sh.visible = sm.opacity > 0.004; }); yield;
  // ---- what stands in it: the same few things she fell asleep among
  const set = (o, d, e, ry, s = 1) => { o.scale.setScalar(s); W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: { x: at(d, e)[0], z: at(d, e)[1] }, ry, room: 1.0, reach: 2.5, maybe: true }); };
  set(futon({ seed: 1 }), -13, 3.0, RY + 0.3); set(makePaperLamp({ light: true }), -9.6, 4.6, 0); set(braidStand({ seed: 1 }), -3.6, 4.3, RY + PI, 1.35); set(dresser({}), -17, 4.6, SIDE); set(makePaperLamp({ light: true }), 0.2, -11.5, 0); yield;
  const air = motes(W, { colour: 0xffe6b8, seed: 2, size: 0.07, n: 160, op: 0.8, drift: [0.05, 0.04, -0.04], up: 2.2 });
  for (const q of corners(FROM + 0.2, SHUT)) { const o = ring(W, q.x, q.z, { R: 5, colour: 0xffe2ac, power: 0.3 }), p = q.ahead(2); W.onTap(q.beat, () => { o.go(); air.burst(p.x, 0.6, p.z, 14); }); }
}
