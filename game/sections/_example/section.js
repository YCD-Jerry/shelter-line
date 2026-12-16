// The smallest complete section: copy this file to game/sections/<段>/section.js and grow it.
// Engine interface: docs/handoff.md "引擎接口". Try it in place of a section with
//   game/index.html?from=<chart section id>  after pointing that id at this file in game/index.html.
//
// Rules the engine relies on:
//   - add everything to ctx.scene (it is this section's own group: the engine shows it from 8 beats before
//     the first bar to 4 after the last, and hides it otherwise)
//   - fog, sky and lights: change ctx.scene.fog / ctx.scene.background / ctx.lights freely; while the section
//     is not the one leading the music they are stand-ins, so warming up never disturbs the section before
//   - everything that moves is a function of the beat (or started by a tap), so a restart is exact; if the
//     section keeps memory of taps, give it rewind(ctx, beat), or the engine rebuilds it on a restart
let S = null;

export default {
  id: 'example', bars: [1, 4], scene: 'example',
  assets: { },                       // { key: 'art/models/<场景>_x.glb' } -> ctx.assets.key (a loaded glTF; use .scene)
  road: 'visible',                   // 'visible' | 'steps' | 'hidden' / 'custom' (draw your own) | function(ctx, beat)
  palette: {
    sky: '#2b3550', fog: '#2b3550', fogDensity: 0.004,     // or fogNear + fogFar for a linear fog
    key: '#ffe7c4', keyIntensity: 2.2, sun: [-0.4, 1.1, -0.6],
    hemiSky: '#9fb3d9', hemiGround: '#3a3026', hemiIntensity: 1.1,
    road: '#e9e3d6',                 // the engine's road colour ('visible' / 'steps')
    exposure: 1.0, aces: 0,          // tone map: 0 = AgX, 1 = ACES
  },

  build(ctx) {
    const T = ctx.THREE;
    S = { pillars: [], mat: new T.MeshStandardMaterial({ color: '#c9b79c', roughness: 0.8, flatShading: true }) };
    const ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshStandardMaterial({ color: '#3d4660', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.36; ground.receiveShadow = true;
    const c = ctx.path.pointAt((this.bars[0] - 1) * 4 + 8); ground.position.x = c.x; ground.position.z = c.z;
    ctx.scene.add(ground);
  },

  onTap(ctx, tap) {                  // tap = { index, beat, chartBeat, sec, bar, beatInBar, x, z, dir }
    const T = ctx.THREE;
    const side = tap.dir === 'A' ? new T.Vector3(0, 0, -3) : new T.Vector3(-3, 0, 0);   // outside the corner
    const p = new T.Mesh(new T.BoxGeometry(1.2, 4, 1.2), S.mat.clone());
    p.position.set(tap.x, 0, tap.z).add(side); p.geometry.translate(0, 2, 0); p.castShadow = true;
    ctx.scene.add(p); S.pillars.push({ p, beat: tap.chartBeat });
    ctx.fx.rise(p, { from: 5 });                                 // the shared vocabulary: pop rise fall grow glow sweep
    if (tap.beatInBar === 1) ctx.fx.glow(p.material, { peak: 2, color: new T.Color('#ffd7a0') });   // bigger on the downbeat
  },

  update(ctx, beat, dt) {            // keep something moving on long straights
    for (const { p, beat: b } of S.pillars) p.rotation.y = Math.sin((beat - b) * 0.8) * 0.15;
  },

  rewind(ctx, beat) {                // a restart from `beat`: forget what came after it
    for (const q of S.pillars.filter(q => q.beat > beat)) ctx.scene.remove(q.p);
    S.pillars = S.pillars.filter(q => q.beat <= beat);
  },

  camera(ctx, beat) {                // hint; the engine smooths it and keeps the head in the centre box
    return { height: 7, distance: 18, yaw: 10, pitch: 3, fov: 56 };
  },

  // optional: look(ctx, beat) -> { exposure, bloom, sat, con, desat, split, tear, flash, ... } on top of the palette
  // optional: lineY(beat) when the line is not at y 0; titleCamera(ctx, t) for the first section

  dispose(ctx) { S = null; },
};
