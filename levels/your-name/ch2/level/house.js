// The room chapter 1 ends in, its one paper door shut; here the door slides open and lets the morning in (../STORY.md, the
// seam). The walls stand square to the way as it goes through the door: one across it, one along it on the right.
import * as THREE from 'three';
import { mesh, Kit, craft, box, WOOD, PAINT as FLAT } from 'models/core.js';
import { makePaperLamp } from 'models/japan.js';
import { groundMat } from 'engine/ground.js';
import { TATAMI, wallLeaves, braidStand, futon, dresser } from 'places/house.js';
import { posAt, PI } from 'places/land.js';
import { door } from 'places/door.js';
import { motes } from 'places/air.js';
import { way } from 'places/way.js';

const HIGH = 5.2, HALF = 7.9, RIGHT = 8.2;                                // the leaves; half of the doorway with its fixed leaves; how far the wall along the way is
export function* house(W, b0, at) {
  const E = posAt(at), put = (d, e) => [E.x + d, E.z + e];                  // (the line runs along +x here: d ahead of the door, e to the right)
  const fl = mesh(new THREE.PlaneGeometry(64, 60).rotateX(-PI / 2), groundMat(TATAMI, { colour: 0xd9cc9c, name: 'mats' }), 0, 0, 0, false); fl.name = 'floor'; fl.receiveShadow = true; W.add(fl, ...put(-31.6, -20)); way(W, b0, at + 0.4, { kind: 'boards', y: 0.03, tint: 0x9c6a44 }); yield;
  door(W, { at, kind: 'paper', open: b0 });
  const leaves = (d, e, ry) => W.add(wallLeaves(4, HIGH), ...put(d, e), { ry }); for (let i = 0; i < 4; i++) leaves(0, -(HALF + 3.8 + 7.6 * i), -PI / 2); for (let i = 0; i < 6; i++) leaves(-3.8 - 7.6 * i, RIGHT, PI); yield;
  // over the doors clay and timber, going up into the dark. (No ceiling: on an upright phone the camera is where it would be)
  const upper = (len, d, e, ry) => { const k = new Kit(9), y0 = HIGH + 0.5; for (const [y, h, c] of [[y0, 2.4, 0xe8d8bc], [y0 + 2.4, 4.1, 0xc9b99e], [y0 + 6.5, 5, 0x7a6c5c]]) k.add(box(len, h, 0.2, 0), c, FLAT, 0, y + h / 2, 0); for (const [y, t] of [[y0, 0.4], [y0 + 2.4, 0.24], [y0 + 6.5, 0.44]]) k.add(box(len, t, 0.42, 0.03), 0x6a4630, WOOD, 0, y, 0); for (let i = 0; i <= len / 3.8; i++) k.add(box(0.34, 11.5, 0.44, 0.03), 0x6a4630, WOOD, -len / 2 + i * 3.8, y0 + 5.75, 0);
    const o = craft(k.geo(0.1, 1)); o.name = 'the wall over the doors'; o.userData.hangs = 'on the posts'; W.add(o, ...put(d, e), { ry }); };
  upper(46, 0, RIGHT - 23, -PI / 2); upper(46, -23, RIGHT, PI); yield;
  const set = (o, d, e, ry, s = 1) => { o.scale.setScalar(s); const [x, z] = put(d, e); W.group([[o, 0, 0, 0]], 0, 0, 0, { spot: { x, z }, ry, room: 1.0, reach: 2.5, maybe: true }); };
  set(futon({ seed: 1 }), -13, 4.6, -PI / 2 + 0.3); set(makePaperLamp({ light: true }), -9.0, 6.2, 0); set(braidStand({ seed: 1 }), -4.4, 5.2, PI / 2, 1.35); set(dresser({}), -7.4, -7.6, 0); set(makePaperLamp({ light: true }), -2.4, -6.4, 0); yield;
  motes(W, { colour: 0xffe6b8, seed: 2, size: 0.07, n: 160, op: 0.8, drift: [0.05, 0.04, -0.04], up: 2.2 });
}
