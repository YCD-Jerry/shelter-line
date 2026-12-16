// Settings the delivered sections were tuned with in their own test pages, keyed by chart section id.
// The engine uses them when the section's palette does not say otherwise, so every section looks the way
// it did on its own. New sections should put these in their palette instead (docs/handoff.md):
//   palette.keyIntensity, hemiIntensity, hemiSky, hemiGround, sun [x,y,z], fogDensity | fogNear+fogFar,
//   exposure, aces (0 = AgX, 1 = ACES), bloom, bloomThr; and section.cameraMode.
export const COMPAT = {
  verse1:  { exposure: 1.05, aces: 0, key: 2.7, hemi: 1.25, fog: { density: 0.0013 } },                         // canyon
  drop1:   { exposure: 1.0, aces: 1, key: 2.7, hemi: 0.75, fog: { near: 70, far: 330 }, keyFromCamera: true },   // key from the camera's upper left, 45° up
  chorus1: { exposure: 1.05, aces: 1, key: 0.4, hemi: 0.4, hemiSky: '#223344', hemiGround: '#05070c', fog: { near: 60, far: 220 },
             bloomThr: 0.85, cameraMode: 'abs' },
  drop2:   { exposure: 0.92, aces: 1, key: 2.6, hemi: 1.5, hemiGround: '#6b8a3a', fog: { near: 160, far: 1900 }, cameraMode: 'orbit' },   // meadow
  verse2:  { exposure: 1.15, aces: 0, key: 2.0, hemi: 1.0, keyColor: '#ffffff', hemiSky: '#ffffff', hemiGround: '#223322', fog: { density: 0.02 } },
};
