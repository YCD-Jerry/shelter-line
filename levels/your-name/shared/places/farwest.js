// The towers in the west of Shinjuku on the edge of the sky, as one sees them from a roof or a hill a mile or two to the east of them:
// the one with the clock by itself on the left, the two heads of the city hall, the cocoon, the black one, the one with the skirt; and
// at their feet the houses that really stand there (real/west.js). Closer together than in life they are not, only a little larger:
// a tower that is seen in a picture is always larger than the one in the photograph of it.
//
//   const S = yield* farwest(W, { x, z, a, d: 350, y: -40, k: 0.5, lit: 0.6, air: 0.5 });
//     x, z     from where one looks       a   which way the middle of them lies: x + cos(a), z + sin(a)       d   how far off that is
//     y        the ground they stand on       k   how large a metre is there
//     only     which of them: a list of names (TOWERS)       wide   1 as they are set out, 0.7 closer together       feet: false   without the houses at their feet
//     lit, on, air, snow, tone, gain   as in skyline.js
//   S.tops     [{ x, y, z, w }, ...]    their roofs, for the red lamps       S.at(angle in degrees to the right of the middle, distance)
import * as THREE from 'three';
import { once } from 'models/core.js';
import { real } from './realcity.js';
import { docomo, tocho, mitsui, sompo, cocoon, COCOON } from './landmarks.js';
import { Blocks, cityMat, two, GLASS, RIBBON, FINS, GRID, PUNCH, DARK, CORE, LOUVRE } from './skyline.js';
import west from './real/west.js';

const { cos, sin, atan2, PI } = Math, RAD = PI / 180;
// [name, degrees to the right, how far (1: d), turned by, how high in metres, half its width]
export const TOWERS = { clock: [docomo, -15.5, 0.94, 0.10, 240, 9], hall: [tocho, -7.4, 1.10, 0.16, 243, 40], cocoon: [cocoon, 1.2, 0.98, 0.35, 204, 6], black: [mitsui, 6.4, 1.12, -0.30, 212, 24], skirt: [sompo, 11.4, 1.02, 0.42, 193, 16] };
// those between them that have no model of their own: w, d, h in metres, what they are like, their colour
const OTHERS = [[-11.6, 1.16, 52, 40, 226, 'steps', GRID, 0xc9bfb0], [-3.0, 1.06, 46, 46, 210, 'crown', FINS, 0xc6ccd2], [3.6, 1.14, 62, 42, 223, 'notch', FINS, 0x7d8086], [8.9, 1.10, 53, 34, 204, 'slab', RIBBON, 0x6c7178], [14.6, 1.12, 50, 42, 189, 'notch', PUNCH, 0xb9b3ac], [18.4, 0.96, 44, 34, 150, 'twin', GLASS, 0x9fb0bd], [-19.6, 1.08, 40, 34, 142, 'steps', PUNCH, 0xc8bfb2], [-24.5, 1.0, 38, 30, 116, 'slab', FINS, 0xbcc2c6], [23.5, 1.04, 42, 34, 128, 'notch', RIBBON, 0xd0ccc4]];

// a landmark under another light than the day's: its walls as many times darker (by night only what is lit stands out)
export const dimmed = (o, tone, name) => { if (tone === 1) return o; const m = new Map(); o.traverse((q) => { if (!q.isMesh) return; const was = q.material; if (!m.has(was)) m.set(was, once(`${name} at ${tone} ${was.uuid}`, () => { const c = was.clone(); c.onBeforeCompile = was.onBeforeCompile; c.customProgramCacheKey = was.customProgramCacheKey; c.color.multiplyScalar(tone); return c; })); q.material = m.get(was); }); return o; };

export function* farwest(W, { x = 0, z = 0, a = PI / 4, d = 350, y = 0, k = 0.5, lit = 0.04, on = 1, air = 0.6, snow = 0, tone = 1, gain = 1.15, wide = 1, only = null, feet = true, seed = 7, ride = false } = {}) {
  const at = (deg, far) => { const t = a + deg * RAD; return { x: x + cos(t) * far, z: z + sin(t) * far, ry: atan2(-cos(t), -sin(t)) }; }, tops = [], group = new THREE.Group(); group.name = 'the towers of Shinjuku'; W.add(group);
  for (const [name, [make, deg, far, turn, h, w]] of Object.entries(TOWERS)) { if (only && !only.includes(name) || name === 'cocoon' && !COCOON) continue; const p = at(deg * wide, d * far), o = dimmed(make({ lit, air }), name === 'clock' ? Math.min(1, tone * 1.6) : tone, name); o.position.set(p.x, y, p.z); o.rotation.y = p.ry + turn; o.scale.setScalar(k); group.add(o); tops.push({ x: p.x, y: y + h * k, z: p.z, w: w * k, ry: p.ry + turn }); } yield;
  { const B = new Blocks({ seed }); for (const [deg, far, w, dd, h, form, wall, col] of OTHERS) { if (only) break; const p = at(deg * wide, d * far); B.at(p.x, p.z, p.ry + (B.r() - 0.5) * 0.7, { y, s: k }).tower(w, dd, h, { form, wall, col }); tops.push({ x: p.x, y: y + h * k, z: p.z, w: w * k / 2, ry: p.ry }); }
    if (B.B.length) group.add(B.mesh('skyline', { lit, tone, air, gain, snow, on, ride, ground: y })); } yield;
  if (feet) { const p = at(0, d), C = real(W, west, { x: p.x, z: p.z, ry: p.ry }, { k, y, lit, on, air, snow, tone, gain, ride, but: ['新宿三井ビル', '損保ジャパン本社ビル', '新宿センタービル', 'モード学園コクーンタワー', '新宿アイランドタワー', 93], keep: (b) => b.u < 420 && b.h < (b.u < 60 ? 150 : 58) * k, name: 'west Shinjuku' }); group.add(C.group); } yield;
  return { group, tops, at };
}
