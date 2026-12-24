// The two places of twilight: the wood on the way up, and the rim. (plan.js: what is seen when, and where everybody is)
import * as THREE from 'three';
import { mesh, held } from 'models/core.js';
import { light } from 'places/lights.js';
import { rim as crest } from 'places/rim.js';
import { forest } from 'places/forest.js';
import { acts } from 'places/acts.js';
import { mitsuha, taki } from 'places/duo.js';
import { moon } from 'places/comet.js';
import { night } from '../../ch3/level/sky.js';
import { pen } from 'places/touches.js';
import { way } from 'places/way.js';
import { SKY } from 'engine/skies.js';
import { SIDE } from 'engine/side.js';
import { posAt } from 'engine/path.js';
import { K, T, rim, him, her, herLane, LANE, O } from './plan.js';

const { min, max, PI } = Math, clamp = (t) => min(1, max(0, t)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const AHEAD = PI / 4, BACK = PI / 4 - PI;                                    // along the rim, back along it

// ---- the light: the sun stands low over the clouds, behind them for whoever looks out from the bowl
const low = ([l, k], o = {}, film = {}) => [{ ...l, ...o, sun: { ...l.sun, x: 25, z: -22, ...(o.sun || {}) }, film: { ...l.film, ...film } }, k];
const GOLDEN = low(light.gold, { exposure: 1.12, bloom: 0.6 }, { hor: 0xffd890, lit: 0xffe0a8, sh: 0xa88a98, column: 1, sunE: 0.10, cum: 0.3, deck: 0 }),
  VIOLET = low(light.afterglow, { sun: { colour: 0xf0a0c0, k: 2.4, y: 8 }, sky: 0x9088d0, ground: 0x5c5070, air: 0xb890b8, top: 0x2c3478, exposure: 1.05 }, { zen: 0x1a2c6c, mid: 0x7c78c0, hor: 0xffa8c0, lit: 0xf0a8c8, sh: 0x6a5c98, sunE: 0.0, squeeze: 1.4, cum: 0.1, high: 0.3, star: 0.3 }),
  DUSK = low(light.afterglow, { sun: { colour: 0xb890d8, k: 1.7, y: 8 }, sky: 0x7c80cc, ground: 0x4a4868, air: 0x6c5c90, top: 0x1c2460 }, { zen: 0x101c58, mid: 0x3c4294, hor: 0xe088b0, lit: 0xb080b0, sh: 0x48427c, sunE: -0.03, squeeze: 1.7, cum: 0, high: 0.12, star: 0.8 }),
  // the first light of chapter 3 (its EMBER); right after the tap the eyes see hardly anything
  EMBER = [{ ...light.afterglow[0], sun: { ...light.afterglow[0].sun, colour: 0xf0a0a0, k: 2.0 }, sky: 0x8c86cc, ground: 0x5c5468, air: 0xa8809c, top: 0x2c3468, film: { ...light.afterglow[0].film, zen: 0x1c2a5c, mid: 0x5c5a94, hor: 0xf08c74, lit: 0xd88a8c, sh: 0x5a4a78, squeeze: 1.9, high: 0.22, cum: 0.22, star: 0.45 } }, light.afterglow[1]],
  NIGHT = low(light.festival, { air: 0x1c2850, top: 0x0c1434, sky: 0x707cc0, exposure: 0.62 }, { zen: 0x0a1234, mid: 0x18285c, hor: 0x3c4880, lit: 0x4c5c94, sh: 0x1a2850, cum: 0, high: 0.1, star: 1 });
const WOOD = [{ ...light.gold[0], sun: { ...light.gold[0].sun, colour: 0xffb878, k: 5.2, x: 20, z: -24, y: 13 }, sky: 0xa890b8, ground: 0x6a5048, exposure: 1.1, fog: [40, 190], air: 0xe0a890 }, light.gold[1]];

// water far below, seen where the clouds stand open: it holds the light of the sky
const mere = (W, f, l, R, y = -10) => { const o = mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, clipping: true, uniforms: { t: SKY.t, a: SKY.hor, c: SKY.lit, s: { value: R } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 v; void main() { v = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
  fragmentShader: `varying vec2 v; uniform float t, s; uniform vec3 a, c;\n#include <clipping_planes_pars_fragment>
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {\n#include <clipping_planes_fragment>\n float d = length(v), e = d + 0.16 * (n(v * 5.0 + 9.0) - 0.5) + 0.08 * (n(v * 13.0 + vec2(t * 0.02, 3.0)) - 0.5), k = smoothstep(1.0, 0.86, e); if (k < 0.01) discard; vec3 w = mix(vec3(0.80, 0.86, 1.0) * dot(c, vec3(0.4)) * 1.1, a, 0.45) * (0.94 + 0.12 * n(v * vec2(30.0, 30.0) + t * 0.2)); w = mix(w * 0.72, w, smoothstep(0.95, 0.80, e)); gl_FragColor = vec4(w, k);\n#include <colorspace_fragment>\n}` }), 0, 0, 0, false); o.scale.set(R, 1, R); o.name = 'a lake far below'; o.renderOrder = 2; const [x, , z] = rim(f, 0, l); W.add(o, x, z, { y }); return o; };

// ---- how they hold their hands (duo.js: directions of the body as [left, up, forward])
const down = (s) => ({ u: [s * 0.13, -1, 0], f: [s * 0.03, -1, 0.16], h: [0, -1, 0.1], n: [-s, 0, 0], k: 'soft' }), give = (s) => ({ u: [s * 0.10, -0.92, 0.42], f: [-s * 0.12, -0.02, 1], h: [-s * 0.10, 0.04, 1], n: [0, 1, 0.05], k: 'open' }), write = (s, x = 0, y = 0) => ({ u: [s * 0.20, -0.90, 0.40], f: [-s * (0.22 + x), 0.10 + y, 1], h: [-s * (0.30 + x), -0.45, 0.9], n: [-s * 0.4, -0.9, -0.1], k: 'fist' });
const GIVES = { head: [0.34, 0, 0], armL: give(1), armR: down(-1) }, HOLDS = (x, y) => ({ head: [0.36, 0, 0], armL: { ...give(1), u: [0.2, -0.95, 0.3], f: [-0.3, -0.12, 1] }, armR: write(-1, x, y) });
const SHY = { head: [0.40, 0, 0], armL: down(1), armR: down(-1) }, SMILE = { head: [0.12, 0, 0], armL: down(1), armR: { u: [-0.2, -0.9, 0.35], f: [0.1, 1, 0.35], h: [0.35, 0.6, -0.5], n: [0, 0, -1], k: 'soft' } };      // (a hand up at the back of his head)

const put = (o, f, l, ry, H) => { const [x, , z] = rim(f, 0, l); o.position.set(x, H(x, z), z); o.rotation.y = ry; };
function both(W, H) {
  const mine = () => SIDE.now !== 'hers', A = T.ask;
  const heRuns = taki({ look: 'dusk', pose: 'run' }), sheRuns = mitsuha({ look: 'night', pose: 'run' });
  const he = acts('him', { look: 'dusk', id: 'he at twilight', beat: 1, keys: [[8, 'stand', 'call'], [T.stop, 'stand', 'wide', 0.6], [T.near, SMILE, 'smile', 1.4], [T.hands - 0.6, HOLDS(0, 0), 'smile', 0.5], [A[0], HOLDS(0.10, 0.04), 'smile', 0.35], [A[1], HOLDS(-0.06, -0.03), 'smile', 0.35], [A[2], HOLDS(0.08, -0.05), 'smile', 0.35], [T.hers - 0.7, { ...GIVES, armL: { ...GIVES.armL, u: [0.10, -1, 0.26], f: [-0.12, -0.16, 1] } }, 'smile', 0.9]] });
  const she = acts('her', { look: 'night', id: 'she at twilight', beat: 1, keys: [[8, 'stand', 'call'], [T.stop, 'stand', 'wide', 0.6], [T.near, SHY, 'tears', 1.0], [T.hands - 0.6, GIVES, 'smile', 0.5], [T.hers - 0.7, HOLDS(0, 0.22), 'smile', 0.9]] });
  for (const o of [heRuns, sheRuns, he, she]) { o.scale.setScalar(K); W.add(o, O.x, O.z); }
  W.each((b) => {
    const runs = b > 18.6 && b < T.stop - 0.35, turn = smooth((b - T.turn + 0.7) / 0.9), walk = b > T.come && b < T.near, gone = b >= T.dark + 0.02, on = b > T.rim - 0.2 && b < T.end + 1;
    // the other one is not there until the light has changed: whoever looks round sees nobody
    const alone = b >= T.turn && b < T.swap; heRuns.visible = on && runs; he.visible = on && !runs && (mine() || !alone); sheRuns.visible = on && (runs || walk); she.visible = on && !runs && !walk && !gone && (!mine() || !alone);
    if (!on) return;
    put(heRuns, him(b), LANE.him, AHEAD, H); heRuns.userData.step(b * 6); put(sheRuns, her(b), herLane(b), walk ? AHEAD : BACK, H); sheRuns.userData.step(b * (walk ? 4 : 6));
    put(he, him(min(b, T.stop)), LANE.him, b < 18.6 ? AHEAD : AHEAD - PI * turn, H); he.userData.play(b); put(she, her(b), herLane(b), b < 18.6 ? BACK : BACK + PI * turn, H); she.userData.play(b);
  });
}

// the pen: in his hand first, then in hers
function writing(W, H) {
  const g = new THREE.Group(), m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), rod = (r, l, c, y) => g.add(mesh(new THREE.CylinderGeometry(r, r, l, 12), m(c), 0, y, 0, false)); rod(0.020, 0.20, 0xf7f3ea, 0.16); rod(0.021, 0.03, 0xd8301e, 0.255); rod(0.021, 0.09, 0x20242e, 0.31); rod(0.010, 0.05, 0x20242e, 0.04); g.name = 'the pen'; g.userData.hangs = 'in a hand'; W.add(g, O.x, O.z);
  const stroke = (b, a) => smooth((b - a) / 0.35);
  W.each((b) => { g.visible = b > T.hands - 0.3 && b < T.dark; if (!g.visible) return; const [a, c, d] = T.ask, hers = smooth((b - T.hers + 0.5) / 0.7), move = 0.07 * stroke(b, a) - 0.11 * stroke(b, c) + 0.09 * stroke(b, d), [x, , z] = rim(lerp(-1.47 + move, -0.66, hers), 0, 1.42); g.position.set(x, H(x, z) + lerp(1.86, 1.96, hers), z); g.rotation.set(0, PI / 4, 0); g.rotateX(lerp(0.55, -0.55, hers)); });
}

export const PLACES = [
  { id: 'wood', from: 0, keys: [[0, ...WOOD]], *build(W) {
    const S = yield* forest(W, -1, T.rim + 1, { seed: 4, town: false }); yield;
    const o = mitsuha({ look: 'night', pose: 'run' }); o.scale.setScalar(K); W.add(o, 0, 0); W.each((b) => { o.visible = b < T.rim; const p = posAt(max(0, b)), q = posAt(b + 0.8), r = posAt(max(0, b - 0.8)), x = (p.x + q.x + r.x) / 3 + 1.1, z = (p.z + q.z + r.z) / 3 - 1.1; o.position.set(x, S?.H ? S.H(x, z) : 0, z); o.rotation.y = AHEAD; o.userData.step(b * 6); });
  } },
  { id: 'rim', from: T.rim, keys: [[T.rim, ...GOLDEN], [T.cloud, ...GOLDEN], [T.swap + 1.6, ...VIOLET], [T.up, ...VIOLET], [T.hands, ...DUSK], [T.dark, ...DUSK], [T.dark + 0.35, ...NIGHT], [T.last - 0.1, ...NIGHT], [T.last, ...EMBER]], *build(W) {
    const R = yield* crest(W, T.rim, T.end, { tree: 22 }), H = R.H; yield;
    way(W, T.rim, T.end, { kind: 'rock', tint: 0xe2d6c4 }); yield;
    const near = mere(W, -10, 210, 62), second = mere(W, 78, 250, 40, -9); void near; W.each((b) => { second.visible = b >= T.him && b < T.swap; });
    both(W, H); writing(W, H); yield;
    night(W, { from: 37, split: 1e8, hit: 1e9, gone: T.dark, keys: [[37, -0.84, 0.80, 0.2], [60, -0.84, 0.80, 0.2]] }); moon(W, { come: 38, gone: T.dark, head: [-0.60, 0.62] });
    const [px, , pz] = rim(-1.0, 0, 2.2), p = pen(H(px, pz)); p.scale.setScalar(0.12); W.add(p, px, pz, { y: H(px, pz) }); const st = held({ on: false }); W.each((b) => { const on = b > T.dark + 0.35; if (on !== st.on) { st.on = on; if (on) p.userData.fall(); else p.visible = false; } });
  } },
];
