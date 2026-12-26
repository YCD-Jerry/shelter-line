// She runs beside the line, her foot catches on the edge of the broken road, and down she goes: forward through the air, onto the
// ground, once over, and there she lies with one arm stretched out, the hand closed. The next picture is that hand.
//   trips(W, L, b0, at, { r, H })     b0: from when on she is seen; at: the tap on which her foot catches; r metres beside the way
import * as THREE from 'three';
import { mitsuha } from 'places/duo.js';
import { acts } from 'places/acts.js';
import { LIFE } from 'places/size.js';
import { clearPath } from './vista.js';
import { covered } from './runner.js';

const { min, max, sin, cos, PI, atan2 } = Math, clamp = (t) => min(1, max(0, t)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const arm = (s, x, y, z, k = 'soft') => ({ u: [s * x, y, z], f: [s * x * 0.6, y + 0.15, z], h: [0, y + 0.2, z], n: [0, -0.4, 1], k }), leg = (t, s, toe = 0.4, lift = 0) => ({ t: [0, -cos(t), sin(t)], s: [0, -cos(t - s), sin(t - s)], toe, lift });
const FLY = { lean: 0.22, side: 0.05, twist: 0.20, head: [-0.34, 0.1, 0.05], armL: arm(1, 0.55, -0.10, 0.9), armR: arm(-1, 0.30, 0.30, 0.9, 'fist'), legL: leg(-0.45, 0.5), legR: leg(0.35, 1.3), wind: [0, 0.06, -0.10], blow: 0.8 },
  CURL = { lean: 0.30, side: 0.08, twist: -0.14, head: [0.42, 0.2, 0], armL: { u: [0.2, -0.7, 0.7], f: [-0.7, 0.4, 0.5], h: [-0.6, 0.6, 0.2], n: [0, 0, -1], k: 'soft' }, armR: { u: [-0.2, -0.8, 0.6], f: [0.5, 0.5, 0.6], h: [0.4, 0.7, 0.2], n: [0, 0, -1], k: 'fist' }, legL: leg(0.75, 1.15), legR: leg(0.35, 0.9), wind: [0.05, 0.03, 0], blow: 0.5 },
  LIES = { lean: 0.0, side: 0.10, twist: 0.10, head: [0.02, 0.75, 0.12], armL: { u: [0.5, -0.8, 0.1], f: [-0.2, 0.55, 0.3], h: [-0.2, 0.9, 0.1], n: [0, 0, 1], k: 'soft' }, armR: { u: [-0.35, 1, 0.12], f: [-0.10, 1, 0.05], h: [0, 1, 0.05], n: [0, 0, 1], k: 'fist' }, legL: leg(0.55, 1.0), legR: leg(0.02, 0.12, 0.8), wind: [0, 0, 0] };

export function trips(W, L, b0, at, { r = 3, H = () => 0 } = {}) {
  const G = new THREE.Group(), tilt = new THREE.Group(), run = mitsuha({ look: 'night', pose: 'run' }), fall = acts('her', { look: 'night', id: 'she falls', beat: 0.48, keys: [[at, 'run0', 'call'], [at + 0.02, FLY, 'shout', 0.5], [at + 0.85, CURL, 'closed', 0.45], [at + 1.5, LIES, 'closed', 0.6]] });
  tilt.rotation.order = 'XYZ'; tilt.add(run, fall); G.add(tilt); G.scale.setScalar(LIFE); G.name = 'she falls'; G.userData.hangs = 'over the road'; const p = L.bank(at, r), off = clearPath(W, L, b0 - 1, at + 5, { want: () => r, room: 2.3, wide: 0.75 }); W.add(G, p.x, p.z);
  // where she is, in beats of the way: beside the line, a little ahead; thrown forward, then the road brakes her
  const where = (b) => { const lead = 1.1; if (b < at) return b + lead; const u = b - at; return at + lead + (u < 0.8 ? 0.86 * u : 0.69 + 0.50 * (1 - (1 - clamp((u - 0.8) / 1.3)) ** 2)); };
  const land = at + 0.85, still = at + 2.05;
  // (her feet go by the ground; the round is laid so that at the tap she is in the step out of which she falls: 0.42 of a round is what 'run0' shows)
  const far = covered((b) => L.bank(b + 1.1, off(b + 1.1)), b0, at), round = (b) => 0.42 + (far(b) - far(at)) / run.userData.pace / LIFE;
  W.each((b) => {
    G.visible = b >= b0 && b < at + 4; if (!G.visible) return; const v = where(b), q = L.bank(v, off(v)), n = L.bank(v + 0.6, off(v + 0.6)), falls = b >= at; run.visible = !falls; fall.visible = falls;
    const u = clamp((b - at) / (land - at)), pitch = PI / 2 * (0.25 * u + 0.75 * u * u), roll = -2 * PI * smooth((b - land + 0.12) / (still - land + 0.12)), lies = smooth((u - 0.45) / 0.55), side = Math.abs(sin(roll));
    G.position.set(q.x, H(q.x, q.z) + LIFE * (0.34 * sin(PI * u) * (falls ? 1 : 0) + lies * lerp(0.15, 0.22, side) + 0.10 * sin(PI * clamp((b - land) / 0.5))), q.z); G.rotation.y = atan2(n.x - q.x, n.z - q.z);
    tilt.rotation.set(pitch, b > land - 0.12 ? roll : 0, 0); if (falls) fall.userData.play(b); else run.userData.play(round(b));
  });
  return G;
}
