// 前奏「醒来」(bars 1-8, beats 0-32). Storyboard: docs/storyboard/intro.html.
// The room is built by world.js; this file is the section interface (docs/handoff.md "引擎接口").
//
// Uses the engine's optional extras:
//   lineY(beat)        the line walks on the bed (y 0), drops to the floor at the bed's edge (bar 5)
//                      and climbs four steps back up to y 0 (bar 8), out of the door
//   lineBreaks         beats where the line's height jumps, so the engine splits the line there
//   camera() -> { pos, aim, fov }   an absolute pose (the storyboard shots need the room's heights)
//   titleCamera(ctx,t) the slowly turning view of the floating dome behind the title
//   look(ctx, beat)    the night -> morning grade and the sunrise flash
import { World, FLOOR, STEP_H, BED_EDGE_BEAT, DOME_C, ease } from './world.js';

let THREE = null, world = null, road = null, roadPieces = [], last = { beat: -9 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- heights
function roadY(b) {
  if (b < BED_EDGE_BEAT) return 0;
  const F = FLOOR + 0.15;                     // on the plank road
  // a beat-fraction of run-off past the edge before falling, so the line clears the mattress
  if (b < 28) { const k = clamp((b - BED_EDGE_BEAT - 0.12) / 0.45, 0, 1); return lerp(0, F, ease.bounce(k)); }
  const n = Math.min(4, Math.floor(b - 27));
  const prev = FLOOR + STEP_H * (n - 1), cur = FLOOR + STEP_H * n;
  return b >= 32 ? 0 : lerp(prev, cur, smooth((b - (27 + n)) / 0.14));
}

// ---------------------------------------------------------------- the road: light on the bed, pale planks on the floor
function buildRoad(scene) {
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const lightMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.6, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  // the morning road: the brightest, clearest thing on the floor (docs/handoff.md "建模范围"), with a dark edge
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.5, emissive: 0xfff1e0, emissiveIntensity: 0.35, transparent: true, opacity: 0.0 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x8a7f92, roughness: 0.8, transparent: true, opacity: 0.0 });
  roadPieces = [];
  road.rects.forEach((r, i) => {
    const b0 = road.pts[i].beat, b1 = road.pts[i + 1].beat;
    const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    if (b1 <= 16.001 || b0 >= 32) {           // light road (and the bridge out of the door)
      const m = new THREE.Mesh(unit, lightMat());
      m.scale.set(w, 0.06, d); m.position.set(cx, -0.05, cz);
      scene.add(m); roadPieces.push({ m, b0, kind: 'light' });
    } else if (b0 < 28) {                      // plank on the floor
      const m = new THREE.Mesh(unit, plankMat.clone());
      m.scale.set(w, 0.12, d); m.position.set(cx, FLOOR + 0.08, cz); m.receiveShadow = true;
      scene.add(m); roadPieces.push({ m, b0, kind: 'plank' });
      const e = new THREE.Mesh(unit, edgeMat.clone());
      e.scale.set(w + 0.8, 0.06, d + 0.8); e.position.set(cx, FLOOR + 0.03, cz); e.receiveShadow = true;
      scene.add(e); roadPieces.push({ m: e, b0, kind: 'edge' });
    }
  });
}
function updateRoad(beat) {
  for (const p of roadPieces) {
    const k = smooth((beat + 3.2 - p.b0) / 1.2);      // spreads forward ahead of the line
    if (p.kind === 'light') p.m.material.opacity = 0.55 * k * (p.b0 >= 32 ? 1 : 1 - 0.7 * world.dawn);
    else p.m.material.opacity = (0.55 + 0.45 * k) * (p.kind === 'edge' ? 0.85 : 1);
  }
}

// ---------------------------------------------------------------- camera (storyboard, section 3)
// Per bar: distance behind the head, height above it, yaw around it (0 = straight behind along the
// stairs, + = swing to the B side), how far above the head to aim, and lens.
const SHOTS = [
  { dist: 15, h: 3.2, yaw: 0, aim: 1.6, fov: 60 },     // bar 1: low, skimming the blanket, looking up
  { dist: 18, h: 4.5, yaw: -8, aim: 2.0, fov: 58 },    // bar 2: easing back, the lamp in frame
  { dist: 21, h: 7.5, yaw: -12, aim: 3, fov: 58 },     // bar 3: rising, the dome fills the top half
  { dist: 28, h: 12, yaw: -16, aim: 6, fov: 64 },      // bar 4: high enough for the whole constellation
  { dist: 24, h: 14, yaw: 110, aim: 1.5, fov: 56 },    // bar 5: orbit with the sunrise, ending beyond the bed edge
  { dist: 26, h: 13, yaw: 72, aim: 1.2, fov: 54 },     // bar 6: eye level, side-on
  { dist: 26, h: 13, yaw: 78, aim: 1.2, fov: 54 },     // bar 7: same; the door shows on the right
  { dist: 15, h: 2.2, yaw: 12, aim: 4.5, fov: 64 },    // bar 8: behind the line, tilting up to the door
];
const SWING_AT = 15.25;   // the sunrise swing starts just after the last tap of bar 4
function shotAt(beat) {
  let bar = clamp(Math.floor(beat / 4), 0, 7), from = bar * 4;
  if (beat >= SWING_AT && beat < 16) { bar = 4; from = SWING_AT; }
  else if (bar === 4) from = SWING_AT;
  const a = SHOTS[Math.max(0, bar - 1)], b = SHOTS[bar];
  const t = bar === 0 ? 1 : smooth((beat - from) / (bar === 4 ? 2.6 : 1.6));
  const o = {}; for (const k in b) o[k] = lerp(a[k], b[k], t);
  return o;
}
function shotPose(head, s) {
  const U = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
  const yaw = THREE.MathUtils.degToRad(s.yaw);
  const back = U.clone().multiplyScalar(-1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const pos = head.clone().addScaledVector(back, s.dist); pos.y += s.h;
  if (pos.x > -27 && pos.x < 77 && pos.z > -15 && pos.z < 51) pos.y = Math.max(pos.y, 3.5);   // never inside the bed
  pos.y = Math.max(pos.y, FLOOR + 2);
  const maxAim = 0.22 * Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * s.dist;
  const aim = head.clone(); aim.y += Math.min(s.aim, maxAim);
  return { pos, aim, fov: s.fov };
}

export default {
  id: 'intro', bars: [1, 8], scene: 'wake',
  assets: {},                 // world.js loads its own wake_*.glb (it needs them in a fixed order)
  road: 'custom',
  palette: { sky: '#15122e', fog: '#15122e', fogDensity: 0.0016, key: '#b4c8ff', keyIntensity: 0, hemiIntensity: 0, shadows: false },
  lineBreaks: [BED_EDGE_BEAT, 28, 29, 30, 31, 32],
  lineY: roadY,

  async build(ctx) {
    THREE = ctx.THREE;
    road = ctx.makeRoad(-2, 33);
    world = new World(ctx.scene, road, ctx.chart);
    await world.build(p => ctx.progress && ctx.progress(p));
    buildRoad(ctx.scene);
    ctx.scene.fog = new THREE.FogExp2(0x1a1638, 0.0022);
  },

  onTap(ctx, tap) {
    const i = tap.index;                                 // chart tap index: the intro's taps are chart taps 0..32
    if (i >= 0 && i < road.taps.length && road.taps[i] <= 32) world.respond(i, road.taps[i]);
  },

  update(ctx, beat, dt) {
    if (beat < last.beat - 1) world.resetResponses();    // started again from earlier
    last.beat = beat;
    world.update(dt, Math.max(beat, -2), ctx.head, ctx.camera);
    updateRoad(beat);
    const d = world.dawn;
    if (ctx.scene.fog && ctx.scene.fog.isFogExp2) {
      ctx.scene.fog.color.lerpColors(new THREE.Color(0x15122e), new THREE.Color(0xdcecf2), d);
      ctx.scene.fog.density = lerp(0.0016, 0.0006, d);
    }
    ctx.headLight.intensity = lerp(40, 12, d);
  },

  camera(ctx, beat) { return shotPose(ctx.head, shotAt(Math.max(beat, 0))); },

  titleCamera(ctx, t) {        // the floating dome from far away, slowly turning
    const a = -2.3 + t * 0.05;
    const c = new THREE.Vector3(DOME_C.x, FLOOR + 25, DOME_C.y);
    return { pos: new THREE.Vector3(c.x + Math.cos(a) * 330, FLOOR + 150, c.z + Math.sin(a) * 330), aim: c, fov: 46 };
  },

  look(ctx, beat) {
    const d = world.dawn;
    const sinceSun = world.sunriseAt != null ? world.time - world.sunriseAt : 9;
    return {
      aces: 0, exposure: lerp(1.25, 0.9, d), bloom: lerp(0.85, 0.5, d), thr: lerp(0.9, 1.4, d), vig: lerp(0.38, 0.14, d),
      sat: lerp(1.1, 1.04, d), lift: lerp(0.0, 0.03, d), tint: [lerp(0.95, 1.0, d), lerp(0.95, 0.99, d), lerp(1.08, 0.98, d)],
      flash: 0.6 * Math.exp(-sinceSun * 2.2) * (sinceSun < 3 ? 1 : 0),
    };
  },

  rewind(ctx, beat) { world.resetResponses(); last.beat = beat; },   // start again in place: undo every response

  dispose(ctx) { /* the room stays in the section's own group; the engine hides it */ },
};
