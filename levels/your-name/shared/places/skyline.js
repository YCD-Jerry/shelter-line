// Houses of a big city seen from thirty metres to ten kilometres: every one is a few boxes, all of them one draw, and the wall is
// worked out by the shader in real metres from what sort of wall it is.
//
//   const k = new Blocks({ seed });                 k.at(x, z, ry, { y, s, seed, lit })       a house stands here: y its foot, s how large a metre is (0.5: half size)
//     k.box(x, y, z, w, h, d, colour, sort)         a box of it, in metres in the house's own frame, y from its foot
//     k.tower(w, d, h, o)  k.mid(w, d, h, o)        a whole one: high-rise (40 m and more), a street front of 5 to 14 floors
//   k.mesh('name', { lit, air, ground, shade })     lit how many windows burn, air how much of the sky's haze lies over it (0..1), ground where the city's ground is
//
// Why they do not look like boxes with a grid painted on: front and side are walls of different sorts, each opening has depth and the
// sun's shadow in it, no two panes stand quite alike so the sky breaks up in them, low down they hold the houses over the way; every few
// floors one is for machines; roofs have a rim, sheds, tanks, plant. And nothing flickers far off: every pattern is averaged over the
// dot of the screen it falls on, so it melts into its own mean.
import * as THREE from 'three';
import { once, rng } from 'models/core.js';
import { SKY_GLSL, skyUniforms } from '../engine/skies.js';

export const AUTO = 0, RIBBON = 1, GLASS = 2, PUNCH = 3, FINS = 4, FLATS = 5, GRID = 6, DARK = 7, CORE = 8, LOUVRE = 9, GALLERY = 10, PLAIN = 11, BOARD = 12, SHOPS = 13, LAMP = 14, HOUSE = 15;
export const two = (front, side) => front + 16 * (side + 1);          // one sort for the fronts, another for the sides

// ---------------------------------------------------------------- the shader
export const CITY_GLSL = /* glsl */`
  float fH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  // how much of a dot of width w round x lies between lo and hi of every whole step
  float fP(float x, float lo, float hi, float w) { w = max(w, 1e-4); float a = x - 0.5 * w, b = x + 0.5 * w, k = max(hi - lo, 0.0); return clamp((floor(b) * k + clamp(fract(b) - lo, 0.0, k) - floor(a) * k - clamp(fract(a) - lo, 0.0, k)) / w, 0.0, 1.0); }
  // the clear sky in a direction, without its clouds: what lies in front of everything far away
  vec3 fSky(vec3 d) { float up = max(d.y, 0.0), uq = up * skSq, s = max(dot(d, skSunV), 0.0), s2 = s * s, s8 = s2 * s2; vec3 c = mix(skHor, skMid, smoothstep(0.0, 0.26, uq)); c = mix(c, skZen, smoothstep(0.16, 0.8, uq)); c += skSunC * (0.09 * s8) * skAmt.w; s8 *= s8; return c + skSunC * 0.16 * s8 * s8 * skAmt.w; }
  // the air between here and there: at first the blue of the shade, further off the sky that stands behind it. Thin over the roofs, thicker near the ground, and at the end of the land nothing else is left
  // (k: how much of it, 0..1; above 1 it begins to tell that many times nearer)
  vec3 fAir(vec3 c, vec3 w, float y, float k) { vec3 v = w - cameraPosition; float d = length(v); v /= d; float h = smoothstep(0.0, 110.0, y), a = min(k, 1.0) * (1.0 - exp(-pow(max(d - 90.0, 0.0) * max(k, 1.0) / 880.0, 1.3))) * (1.0 - 0.30 * h); a = mix(a, 1.0, 0.85 * smoothstep(850.0, 950.0, d) * (1.0 - h) * min(1.0, k * 1.2)); vec3 far = fSky(normalize(vec3(v.x, max(v.y, 0.012), v.z))), blue = mix(skMid, skZen, 0.4) * 0.62; return mix(c, mix(blue, far, smoothstep(160.0, 760.0, d)), clamp(a, 0.0, 1.0)); }
  // what a pane shows high up in a city: the sky, and low down the houses over the way
  vec3 fMirror(vec3 r, float s) { float az = atan(r.z, r.x) * 8.0 + s, i = floor(az), f = az - i, h = 0.05 + 0.30 * mix(fH(vec2(i, 3.0)), fH(vec2(i + 1.0, 3.0)), step(0.5 + 0.4 * (fH(vec2(i, 5.0)) - 0.5), f)); r.y = abs(r.y); vec3 d = normalize(r), k = mix(skSh, skMid, 0.45) * (0.30 + 0.26 * fH(vec2(i, 9.0))); float free_ = smoothstep(h - 0.03, h + 0.03, d.y); if (free_ <= 0.0) return k; return mix(k, mix(fSky(d), skyCol(vec3(d.x, max(d.y, 0.03), d.z), 0.0), 0.45), free_); }`;
// what else stands between a place and the sun, for a whole city: r how high it is, g how far off (metropolis.js makes the picture).
// cmO: how the picture lies on the ground: its corner, one step of it along the sun; cmD: the way to the sun, and how steep; cmV: round which point the far city is drawn in, from where on, how much
export const SHADE_GLSL = /* glsl */`
  uniform sampler2D cmT; uniform vec4 cmO, cmV, cmC; uniform vec3 cmD;
  // where something stands on the map: xz, and y over the ground, true size again (g: where the ground is)
  vec3 cmAt(vec3 w, float g) { vec2 q = w.xz - cmV.xy; float d = length(q); if (d <= cmV.z || cmV.w <= 0.0) return vec3(w.x, w.y - g, w.z); float D = cmV.z - cmV.w * log(max(1e-3, 1.0 - (d - cmV.z) / cmV.w)), s = d / D; return vec3(cmV.x + q.x / s, w.y / s - g, cmV.y + q.y / s); }
  // (cmC: the shade of the clouds on it: how dark, one over how far apart, where they have drifted to; nothing of it at 0. A spot high on a tower lies in the shade that falls on the ground further on)
  float cmGap(vec2 q, float y) { vec2 g = (q - cmD.xy * (max(y, 0.0) / cmD.z)) * cmC.y + cmC.zw; return 1.0 - smoothstep(0.47, 0.56, texture2D(skN, g).r * 0.68 + texture2D(skN, g * 3.1 + 0.37).r * 0.32); }
  float cmSun(vec3 p) { if (cmD.z <= 0.0) return 1.0; vec2 q = p.xz - cmO.xy; float c = cmC.x > 0.0 ? mix(1.0, cmGap(q, p.y), cmC.x) : 1.0;
    vec2 u = vec2(dot(q, cmD.xy), dot(q, vec2(-cmD.y, cmD.x))) / cmO.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return c; vec2 b = texture2D(cmT, u).rg; return c * smoothstep(-1.5, -0.3, p.y + b.g * cmD.z - b.r); }
  // the air before it. Where the sun comes through between the clouds its light hangs in the haze all the way down: slanting shafts (g: where the ground is)
  vec3 cmAir(vec3 c, vec3 w, float y, float k, float g) { vec3 o = fAir(c, w, y, k); if (cmC.x <= 0.0 || cmD.z <= 0.0) return o; float s = 0.0; for (int i = 0; i < 4; i++) { vec3 p = cmAt(mix(cameraPosition, w, 0.30 + 0.21 * float(i)), g); s += 0.25 * cmGap(p.xz - cmO.xy, p.y); } return o * (1.0 + cmC.x * (1.0 - exp(-max(length(w - cameraPosition) - 60.0, 0.0) / 420.0)) * (s - 0.40) * vec3(1.0, 0.80, 0.74)); }
  vec3 cmSV() { return cmD.z > 0.0 ? normalize(vec3(cmD.x, cmD.z, cmD.y)) : skSunV; }`;        // (the light's own sun: the one painted in the sky may stand lower)
const NOSHADE = () => once('citynoshade', () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return { cmT: { value: t }, cmO: { value: new THREE.Vector4(0, 0, 1, 1) }, cmV: { value: new THREE.Vector4(0, 0, 1e9, 0) }, cmD: { value: new THREE.Vector3(1, 0, 0) }, cmC: { value: new THREE.Vector4(0, 1, 0, 0) } }; });

const HEAD = `varying vec3 vTw, vTl; flat varying vec3 vTs, vTm, vTn; flat varying vec4 vT; flat varying vec2 vTa; uniform float uFar, uLow, uSun, uSnow, uOn; ${CITY_GLSL} ${SHADE_GLSL}
  float fPane = 0.0, fSun = 1.0, fRough = 0.85, fDim = 1.0; vec3 fGlass = vec3(0.0), fGlow = vec3(0.0), fMapP = vec3(0.0);`;
const WALL = /* glsl */`{
  float kd = floor(vT.z + 0.5), k2 = floor(kd / 16.0), sort = mod(kd, 16.0), sc = vT.w, sd = vT.x, dist = length(vTw - cameraPosition); bool top = vTm.y > 0.3, side = abs(vTm.x) > 0.5; if (side && k2 > 0.5) sort = k2 - 1.0;
  if (sort < 0.5) { float q = fH(vec2(sd, 7.0)); sort = q < 0.24 ? 2.0 : q < 0.44 ? 1.0 : q < 0.62 ? 3.0 : q < 0.76 ? 4.0 : q < 0.90 ? 6.0 : 7.0; }
  vec3 v = (vTw - cameraPosition) / dist, col = diffuseColor.rgb, up = vec3(0.0, 1.0, 0.0), nw = normalize(vTn); fMapP = cmAt(vTw + nw * vec3(0.9, 0.0, 0.9), uLow); float yy = fMapP.y; fSun = cmSun(fMapP);
  if (sort > 13.5 && sort < 14.5) { fGlow = col * 2.2; col *= 0.2; }
  else if (top) {
    vec2 H = vTs.xz * sc * 0.5, q = vTl.xz * sc, dE = H - abs(q); float ed = min(dE.x, dE.y), e = max(fwidth(q.x), fwidth(q.y)), hr = fH(vec2(sd, 3.0)), big = min(H.x, H.y), rough = texture2D(skN, q * 0.021 + sd * 0.13).r;
    if (vTm.y < 0.97) {                        // a tiled roof: rows of tiles, a ridge, thirty years of weather
      vec3 tile = hr < 0.34 ? vec3(0.085, 0.095, 0.115) : hr < 0.55 ? vec3(0.13, 0.085, 0.065) : hr < 0.72 ? vec3(0.055, 0.085, 0.13) : hr < 0.86 ? vec3(0.16, 0.16, 0.16) : vec3(0.07, 0.105, 0.09); float ry = vTl.y * sc / 0.26, w = fwidth(ry); col = tile * (0.85 + 0.5 * rough) * (0.80 + 0.32 * mix(fract(ry), 0.5, smoothstep(0.3, 0.8, w))); fRough = 0.55; }
    else if (sort > 10.5 && sort < 11.5) { col *= 0.86 + 0.24 * rough; }
    else {
      float many = sort > 14.5 && big > 9.0 ? 1.0 : 0.0; vec2 qh = (q + H) / vec2(11.0, 10.0), ih = floor(qh), fh = fract(qh); if (many > 0.5) { hr = fH(ih + sd); fh = min(fh, 1.0 - fh) * 10.0; }        // (far off one box is a whole block of houses: each has a roof of its own)
      vec3 mem = hr < 0.34 ? vec3(0.33, 0.34, 0.345) : hr < 0.50 ? vec3(0.19, 0.27, 0.245) : hr < 0.72 ? vec3(0.56, 0.56, 0.545) : hr < 0.84 ? vec3(0.26, 0.21, 0.18) : hr < 0.93 ? vec3(0.13, 0.155, 0.19) : vec3(0.15, 0.22, 0.34); 
#ifdef TOPS
      mem = many > 0.5 ? mem : col;
#endif
      mem *= 0.72 + 0.62 * rough; if (many > 0.5) { float em = smoothstep(2.0, 9.0, e); mem = mix(mem * mix(1.0, 0.34, (1.0 - smoothstep(0.7, 0.7 + max(e, 0.1), min(fh.x, fh.y)))), vec3(0.30, 0.305, 0.31), em); }
      vec3 sv = cmSV(); vec2 s2 = vec2(dot(sv.xz, vTa), dot(sv.xz, vec2(-vTa.y, vTa.x))) / max(sv.y, 0.18);          // which way the sun lies in the roof's own frame, and how long a shadow is
      float rim = 1.1, shX = rim * abs(s2.x), shZ = rim * abs(s2.y), in1 = max(smoothstep(0.0, 1.0, (shX - (H.x - sign(s2.x) * q.x) + 0.4) / max(e, 0.05) + 0.5), smoothstep(0.0, 1.0, (shZ - (H.y - sign(s2.y) * q.y) + 0.4) / max(e, 0.05) + 0.5)), par = 1.0 - clamp((ed - 0.42) / max(e, 0.02) + 0.5, 0.0, 1.0);
      // plant: boxes of machines in loose rows, each with its shadow
      float cs = 2.7, sm = 1.0 - smoothstep(0.35, 1.3, e), dens = big > 4.0 ? 0.30 : 0.16; vec2 g = q / cs + sd, i = floor(g), f = g - i, g2 = (q + s2 * 1.1) / cs + sd, i2 = floor(g2), f2 = g2 - i2; float room = step(1.6, ed);
      float b1 = step(1.0 - dens, fH(i + 0.5)) * step(0.18, f.x) * step(f.x, 0.60 + 0.3 * fH(i + 4.0)) * step(0.2, f.y) * step(f.y, 0.74) * room, b2 = step(1.0 - dens, fH(i2 + 0.5)) * step(0.18, f2.x) * step(f2.x, 0.60 + 0.3 * fH(i2 + 4.0)) * step(0.2, f2.y) * step(f2.y, 0.74) * room;
      vec3 flat_ = mem; fSun *= 1.0 - (1.0 - par) * max(in1 * 0.9, sm * b2 * (1.0 - b1) * 0.8); flat_ = mix(flat_, vec3(0.46, 0.48, 0.48) * (0.7 + 0.45 * fH(i + 8.0)) * (0.72 + 0.28 * step(0.5, fract(f.y * 5.0))), b1 * sm); flat_ *= 1.0 - 0.10 * (1.0 - sm);
      if (vTs.y * sc > 70.0 && big > 13.0) { float R = min(big * 0.52, 9.0), l = length(q), a = max(e, 0.05); float ringed = 1.0 - smoothstep(0.24, 0.24 + a, abs(l - R)), h_ = (1.0 - smoothstep(0.35, 0.35 + a, abs(abs(q.x) - R * 0.27))) * step(abs(q.y), R * 0.42) + (1.0 - smoothstep(0.35, 0.35 + a, abs(q.y))) * step(abs(q.x), R * 0.27); flat_ = mix(flat_, vec3(0.30, 0.33, 0.33), step(l, R + 0.5) * 0.7); flat_ = mix(flat_, vec3(0.75, 0.62, 0.22), clamp(ringed + h_, 0.0, 1.0) * step(l, R + 0.4) * (1.0 - smoothstep(0.8, 2.0, e))); }
      col = mix(flat_, col * 0.92, par); fRough = 0.72; }
    if (uSnow > 0.0) { float lies = uSnow * smoothstep(0.24, 0.42, texture2D(skN, q * 0.043 + sd * 0.21).r * 0.55 + rough * 0.45 + 0.10 * fH(vec2(sd, 31.0))); col = mix(col, vec3(0.80, 0.84, 0.92) * (0.93 + 0.12 * rough), lies); fRough = 0.95; }
    { vec3 r = reflect(v, nw); float g = max(dot(r, skSunV), 0.0); g *= g; g *= g; fGlow += skSunC * skAmt.w * fSun * (0.10 + 0.22 * hr) * g * g * (0.5 + col) * (1.0 - uSnow); }
  }
  else {
    vec3 ac = side ? cross(nw, up) * sign(vTm.x) : cross(up, nw) * sign(vTm.z), sv = cmSV(), sl = vec3(dot(sv, ac), sv.y, dot(sv, nw)); vec2 S = vec2(side ? vTs.z : vTs.x, vTs.y) * sc, q = vec2((side ? vTl.z : vTl.x) * sc + S.x * 0.5, vTl.y * sc);
    // a bay and a floor; the opening in it (x from..to, y from..to); how deep it lies; panes to a bay; what is left at the ends and at the top
    vec2 cell = vec2(6.4, 3.9), pc = vec2(0.5, 1.2); vec4 o = vec4(0.02, 0.98, 0.34, 0.80); float deep = 0.12, mu = 4.0, tint = 0.0, glassy = 1.0;
    if (sort < 1.5) { } else if (sort < 2.5) { cell = vec2(1.5, 4.0); o = vec4(0.045, 0.955, 0.02, 0.98); deep = 0.05; mu = 1.0; pc = vec2(0.2, 1.0); }
    else if (sort < 3.5) { cell = vec2(3.1, 3.7); o = vec4(0.23, 0.77, 0.27, 0.78); deep = 0.32; mu = 2.0; pc = vec2(1.0, 1.5); }
    else if (sort < 4.5) { cell = vec2(1.5, 3.8); o = vec4(0.27, 0.86, 0.10, 0.96); deep = 0.55; mu = 1.0; pc = vec2(0.7, 1.6); }
    else if (sort < 5.5) { cell = vec2(6.2, 3.0); o = vec4(0.035, 0.965, 0.37, 0.90); deep = 1.3; mu = 3.0; pc = vec2(0.3, 1.3); }
    else if (sort < 6.5) { cell = vec2(3.5, 3.9); o = vec4(0.15, 0.85, 0.20, 0.90); deep = 0.9; mu = 2.0; pc = vec2(0.6, 1.3); }
    else if (sort < 7.5) { cell = vec2(1.7, 4.0); o = vec4(0.05, 0.95, 0.03, 0.97); deep = 0.08; mu = 1.0; pc = vec2(0.6, 2.0); tint = 1.0; col *= vec3(0.42, 0.38, 0.36); }
    else if (sort < 8.5) { cell = vec2(S.x, 3.8); o = vec4(0.5 - 0.6 / max(S.x, 3.0), 0.5 + 0.6 / max(S.x, 3.0), 0.30, 0.74); deep = 0.2; mu = 1.0; pc = vec2(0.0, 2.4); }
    else if (sort < 9.5) { cell = vec2(4.0, 0.62); o = vec4(0.03, 0.97, 0.0, 0.52); deep = 0.2; mu = 1.0; pc = vec2(0.3, 0.4); glassy = 0.0; }
    else if (sort < 10.5) { cell = vec2(6.2, 3.0); o = vec4(0.02, 0.98, 0.37, 0.88); deep = 1.5; mu = 1.0; pc = vec2(0.3, 1.3); glassy = 0.25; }
    else if (sort < 11.5) { o = vec4(0.0); pc = vec2(0.0); glassy = 0.0; }
    else if (sort < 12.5) { o = vec4(0.0); pc = vec2(0.0); glassy = 0.0; }
    else if (sort < 13.5) { cell = vec2(5.2, 4.6); o = vec4(0.06, 0.94, 0.04, 0.66); deep = 0.7; mu = 3.0; pc = vec2(0.4, 0.3); }
    else { cell = vec2(3.7, 2.9); o = vec4(0.24, 0.76, 0.33, 0.78); deep = 0.12; mu = 2.0; pc = vec2(0.3, 0.5); }
    vec2 n = max(vec2(1.0), floor((S - vec2(2.0 * pc.x, pc.y)) / cell + 0.5)), L = max((S - vec2(2.0 * pc.x, pc.y)) / n, vec2(0.05)), c = vec2(q.x - pc.x, q.y) / L, w = fwidth(c), id = floor(c), f = c - id, eq = max(fwidth(q), vec2(1e-3)); float wm = max(w.x, w.y), mean = smoothstep(0.35, 0.95, wm);
    float in_ = clamp((q.x - pc.x) / eq.x + 0.5, 0.0, 1.0) * clamp((S.x - pc.x - q.x) / eq.x + 0.5, 0.0, 1.0) * clamp((S.y - pc.y - q.y) / eq.y + 0.5, 0.0, 1.0);
    // a floor for machines now and then: no glass there, only slats
    float fl = id.y, plant = n.y > 17.0 && sort < 7.5 && sort > 0.5 && sort != 5.0 ? step(abs(fl - floor(n.y * (0.42 + 0.2 * fH(vec2(sd, 13.0))))), 0.5) + step(n.y - 1.5, fl) : 0.0; if (plant > 0.5) { float s = q.y / 0.62; float b = fP(s, 0.0, 0.5, fwidth(s)); col *= 0.50 + 0.42 * b; in_ = 0.0; }
    float hId = fH(id + sd), h2 = fH(id * 1.7 + sd + 3.0), h3 = fH(id * 2.9 + sd + 11.0); if (sort > 14.5) { in_ *= mix(step(0.36, hId), 0.64, mean); }
    float gx = fP(c.x, o.x, o.y, w.x), gy = fP(c.y, o.z, o.w, w.y), pane = gx * gy * in_, bars = mu > 1.5 ? 1.0 - fP((c.x - o.x) / max(o.y - o.x, 0.01) * mu, 0.035, 0.965, w.x * mu / max(o.y - o.x, 0.01)) : 0.0;
    // the sun in the opening: the head and one cheek of it throw their shadow on what lies behind
    float lit = 0.0; if (sl.z > 0.02) { vec2 off = clamp(sl.xy / max(sl.z, 0.12) * deep / L, vec2(-1.0), vec2(1.0)); float a = fP(c.x, o.x + max(-off.x, 0.0), o.y - max(off.x, 0.0), w.x), b = fP(c.y, o.z, o.w - max(off.y, 0.0), w.y); lit = clamp(a * b / max(gx * gy, 0.02), 0.0, 1.0) * fSun; }
    // ---- the glass
    float r1 = mix(hId, 0.5, mean), r2 = mix(h2, 0.5, mean), bk = floor(c.y / 5.0) * 7.0 + floor(c.x / 6.0), r3 = mix(fH(vec2(bk, sd)), 0.5, smoothstep(0.3, 1.0, wm / 5.0)); float tilt = sort > 1.5 && sort < 2.5 ? 0.022 : 0.05; vec3 nn = normalize(nw + (ac * (r1 - 0.5) + up * (r2 - 0.5) * 0.7) * tilt + (ac * (r3 - 0.5)) * tilt), r = reflect(v, nn); vec3 sk = fMirror(r, sd);
    float fr = 0.30 + 0.70 * pow(clamp(1.0 + dot(v, nw), 0.0, 1.0), 3.0); if (sort > 1.5 && sort < 2.5) fr = 0.48 + 0.52 * fr; fr *= mix(1.0, 0.72, tint); vec3 amb = mix(skMid, skHor, 0.5), room = vec3(0.045, 0.060, 0.075) * (0.35 + dot(amb, vec3(0.5))) * (0.7 + 0.6 * r2);
    vec3 blind = mix(vec3(0.42, 0.42, 0.40), vec3(0.36, 0.32, 0.26), step(0.6, h3)) * (amb * 0.55 + skSunC * 0.0 + vec3(0.30) * lit); float down = step(1.0 - 0.42 * step(0.2, glassy), h3) * step(f.y, 2.0) * step(o.w - (o.w - o.z) * (0.25 + 0.75 * h2), f.y); room = mix(room, blind, mix(down, 0.24, mean) * (sort > 2.5 || sort < 1.5 ? 0.85 : 0.14));
    vec3 glass = mix(room, sk * mix(vec3(0.80, 0.90, 1.0), vec3(0.86, 0.74, 0.62), tint), clamp(fr, 0.0, 0.95)); glass *= 1.0 - 0.45 * bars; glass += skSunC * skAmt.w * fSun * (1.6 * pow(max(dot(normalize(r), skSunV), 0.0), 220.0) + 0.35 * pow(max(dot(normalize(r), skSunV), 0.0), 24.0));
    if (sort > 1.5 && sort < 2.5 || tint > 0.5) { float sp = fP(c.y, 0.0, 0.25, w.y); glass = mix(glass, glass * 0.72 + col * amb * 0.12, sp); }          // (the panel before the floor's edge)
    // ---- deep places: a balcony, a gallery, an open frame: a wall in shade with glass in it
    if (deep > 0.8 && sort < 12.0) { vec3 back = col * amb * (0.20 + 0.10 * r1) + col * lit * 0.75; float door = fP(c.x * mu, 0.18, 0.82, w.x * mu) * (sort > 9.5 ? 0.4 : 0.85); glass = mix(back, glass * 0.8, door * (sort > 5.5 && sort < 6.5 ? 1.0 : 0.8)); if (sort < 5.5) { float wash = step(0.80, h2) * step(f.y, 0.56) * step(0.40, f.y) * step(0.3, f.x) * step(f.x, 0.62) * (1.0 - mean); glass = mix(glass, mix(vec3(0.7), vec3(0.45, 0.55, 0.68), h3) * (amb * 0.7 + lit * 0.6), wash); } }
    if (glassy < 0.1) glass = col * amb * 0.22;
    // ---- who is in: whole runs of a floor, now and then a window alone
    float zone = fH(vec2(floor(id.x / (2.0 + floor(5.0 * fH(vec2(id.y, sd))))), id.y) + sd * 1.9), desk = sort < 2.5 || sort > 6.5 && sort < 7.5 ? 1.0 : 0.0, burn = vT.y * uOn, on = min(1.0, step(1.0 - burn * 0.85, zone) * step(0.2 * (1.0 - desk), h3) + step(1.0 - burn * mix(0.30, 0.07, desk), h2)); if (sort > 4.5 && sort < 5.5 || sort > 13.5) on = step(1.0 - burn * 0.8, hId); on = mix(on, burn * 0.62, mean); vec3 lamp = mix(vec3(1.20, 0.74, 0.36), vec3(1.05, 0.98, 0.82), step(0.55, fH(vec2(floor(id.y / 3.0), sd + 5.0))));
    // (near enough one sees into the room: the tubes under the ceiling, the wall behind, what stands before it)
    float hy = clamp((f.y - o.z) / max(o.w - o.z, 0.01), 0.0, 1.0), wy = w.y / max(o.w - o.z, 0.01), lvl = 0.42 + 0.55 * mix(r2, fract(zone * 37.0), desk * 0.85), seen = 1.0 - smoothstep(0.10, 0.34, wm), within = mix(1.0, (0.50 + 0.50 * hy + 0.9 * fP(hy, 0.84, 0.91, wy)) * (1.0 - 0.50 * fP(hy, 0.0, 0.16 + 0.22 * fH(floor(vec2(c.x * 2.0, id.y)) + sd), wy)), seen);
    on *= mix(1.0, fP(c.y, 0.30, 0.93, w.y), desk * step(1.5, sort));          // (behind a wall of glass every floor is a band of light, dark between two of them)
    glass = mix(glass, lamp * lvl * mix(0.70 + 0.45 * f.y, 1.0, seen) * within * (1.0 - 0.3 * bars), clamp(on * glassy * 0.92 * (1.0 - 0.75 * smoothstep(0.16, 0.38, dot(skMid, vec3(0.3333)))), 0.0, 0.95));          // (by day a lamp behind a window is hardly seen)
   
    fPane = pane; fGlass = glass; fRough = 0.86;
    // ---- the wall itself: joints, courses, rails, rain
    float n1 = texture2D(skN, vec2(q.x * 0.055 + sd * 0.17, q.y * 0.0045 + sd * 0.31)).b, n2 = texture2D(skN, q * 0.012 + sd * 0.07).r; col *= 0.88 + 0.22 * n2; col *= 1.0 - 0.16 * smoothstep(0.52, 0.78, n1);
    if (sort < 1.5) { col *= 1.0 - 0.16 * fP(c.y, 0.0, 0.035, w.y) - 0.10 * fP(c.x, 0.0, 0.012, w.x); col *= 0.97 + 0.06 * mix(hId, 0.5, mean); }
    else if (sort > 2.5 && sort < 3.5) { col *= 1.0 - 0.18 * fP(c.y, 0.0, 0.03, w.y) - 0.10 * fP(c.x, 0.0, 0.02, w.x) + 0.10 * fP(c.y, 0.21, 0.27, w.y) * gx; col *= 1.0 - 0.10 * fP(c.y, 0.13, 0.27, w.y) * gx; }
    else if (sort > 3.5 && sort < 4.5) { col *= 1.02 - 0.20 * fP(c.x, 0.0, 0.10, w.x); }
    else if (sort > 4.5 && sort < 5.5) { float rail = fP(c.y, 0.05, 0.37, w.y), slab = fP(c.y, 0.90, 1.0, w.y) + fP(c.y, 0.0, 0.05, w.y); col *= 1.0 + 0.05 * rail - 0.14 * slab - 0.10 * fP(c.x, 0.0, 0.035, w.x); col = mix(col, col * vec3(0.60, 0.72, 0.76), rail * step(0.66, fH(vec2(sd, 17.0))) * 0.8 * in_); }
    else if (sort > 5.5 && sort < 6.5) { col *= 1.0 - 0.10 * fP(c.y, 0.0, 0.02, w.y); }
    else if (sort > 7.5 && sort < 8.5) { float g1 = q.y / 3.8, g2 = q.x / 2.9; col *= 1.0 - 0.20 * fP(g1, 0.0, 0.03, fwidth(g1)) - 0.14 * fP(g2, 0.0, 0.03, fwidth(g2)); col *= 0.95 + 0.08 * mix(fH(floor(vec2(g2, g1)) + sd), 0.5, smoothstep(0.3, 0.9, max(fwidth(g1), fwidth(g2)))); }
    else if (sort > 9.5 && sort < 10.5) { float rail = fP(c.y, 0.0, 0.37, w.y); col *= 1.0 - 0.06 * (1.0 - rail); }
    else if (sort > 11.5 && sort < 12.5) {              // a hoarding: a field of colour, one large shape, some lines of writing
      vec2 u = q / S; float s1 = fH(vec2(sd, 21.0)), s2 = fH(vec2(sd, 23.0)); vec3 A = s1 < 0.22 ? vec3(0.62, 0.045, 0.04) : s1 < 0.42 ? vec3(0.03, 0.13, 0.42) : s1 < 0.56 ? vec3(0.02, 0.27, 0.16) : s1 < 0.70 ? vec3(0.72, 0.44, 0.03) : s1 < 0.80 ? vec3(0.05, 0.05, 0.06) : vec3(0.80, 0.80, 0.78), B = s1 > 0.8 ? (s2 < 0.5 ? vec3(0.62, 0.05, 0.05) : vec3(0.04, 0.16, 0.46)) : s2 < 0.75 ? vec3(0.84, 0.84, 0.82) : vec3(0.74, 0.55, 0.10); float l = u.y * 7.0, wr = step(0.5, fract(l)) * step(l, 4.0) * step(0.52, u.x) * step(u.x, 0.62 + 0.32 * fH(vec2(floor(l), sd))) * step(0.3, fract(u.x * 23.0 + sd)), disc = 1.0 - smoothstep(0.30, 0.30 + 2.0 * eq.y / S.y, length((u - vec2(0.27, 0.5)) * vec2(S.x / S.y, 1.0))), sm = smoothstep(0.03, 0.12, eq.y / S.y);
      col = mix(mix(A, B, disc), B, mix(wr, 0.16, sm)); col = mix(vec3(0.25), col, step(0.03 * S.y / S.x, min(u.x, 1.0 - u.x)) * step(0.03, min(u.y, 1.0 - u.y))); fGlow = col * vT.y * uOn * 0.7; }
    else if (sort > 12.5 && sort < 13.5) { float band = fP(c.y, 0.72, 0.95, w.y) * gx; float s3 = mix(fH(vec2(id.x, sd)), 0.9, mean); vec3 sg = s3 < 0.2 ? vec3(0.55, 0.05, 0.04) : s3 < 0.36 ? vec3(0.04, 0.14, 0.40) : s3 < 0.48 ? vec3(0.03, 0.25, 0.14) : s3 < 0.58 ? vec3(0.66, 0.40, 0.04) : vec3(0.72);
      { vec2 g = vec2(f.x * 34.0, (c.y - 0.72) * 32.0); float ch = floor(g.x / 5.0), n_ = 2.0 + floor(3.9 * fH(vec2(id.x, sd + 5.0))), in3 = step(abs(ch - 3.0), n_ * 0.5) * step(fract(g.x / 5.0), 0.8) * step(1.6, g.y) * step(g.y, 5.8), wr = in3 * step(0.42, fH(floor(g) + vec2(id.x * 7.0, sd))); sg = mix(sg, s3 < 0.58 ? vec3(0.86) : fH(vec2(id.x, sd + 9.0)) < 0.5 ? vec3(0.50, 0.05, 0.04) : vec3(0.05, 0.12, 0.22), mix(wr, in3 * 0.55, smoothstep(0.35, 0.9, w.x * 34.0)) * (1.0 - mean)); }      /* (what is written on it) */
      col = mix(col, sg, band * 0.85); fGlow = sg * band * (0.12 + 0.7 * vT.y * uOn); fGlass = mix(fGlass, vec3(1.05, 0.82, 0.55) * (0.35 + 0.5 * r2), 0.35 + 0.4 * min(1.0, vT.y * uOn * 2.0)); }
    else if (sort > 14.5) { float fr2 = (fP(c.x, o.x - 0.04, o.y + 0.04, w.x) * fP(c.y, o.z - 0.05, o.w + 0.05, w.y)) * in_; col = mix(col, vec3(0.62), clamp(fr2 - pane, 0.0, 1.0) * 0.6); col *= 1.0 - 0.10 * fP(c.y, 0.0, 0.04, w.y); }
    if (sl.z > 0.02 && deep > 0.8) { col *= 1.0; } }
  // the street is a canyon: less sky the further down
  fDim = mix(0.56, 1.06, smoothstep(-1.0, 22.0, yy)); if (top) fDim = mix(1.0, fDim, 0.5); fGlass *= mix(0.60, 1.0, smoothstep(0.0, 26.0, yy));
  diffuseColor.rgb = col; }`;
const box = () => once('cityunit', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), half = () => once('cityhalf', () => { const g = box().clone(), I = [...g.index.array]; g.setIndex([...I.slice(0, 6), ...I.slice(12, 18), ...I.slice(24, 30)]); return g; }), gable = () => once('citygable', () => { const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], e = [-0.5, 1, 0], f = [0.5, 1, 0], P = [a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e].flat(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; });

// on: 1 all the windows that `lit` lights, 0 none; { value } where the hours pass: they go out one after the other. ride: it travels with the line (cityskin.js)
export const cityMat = ({ air = 0.8, ground = 0, shade = null, gain = 1.15, snow = 0, on = 1, tops = false, ride = false, name = '' } = {}) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, fog: false }), U = { uFar: { value: air }, uLow: { value: ground }, uSun: { value: gain }, uSnow: { value: snow }, uOn: typeof on === 'object' ? on : { value: on } }; m.userData.city = U; m.defines = { LOOK_GROUND: '', ...(tops ? { TOPS: '' } : {}), ...(ride ? { RIDE: '' } : {}) }; m.vertexColors = tops; m.customProgramCacheKey = () => 'citywall' + tops + ride;          // (no light round the edges: a wall seen aslant would go milky, and here most are)
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, skyUniforms(), shade || NOSHADE(), m.userData.city);
    // (tops: a mesh of real roofs, each with the rectangle round it: aS how large, aO its middle and which way it lies; realcity.js)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT;\n#ifdef TOPS\nattribute vec3 aS; attribute vec4 aO;\n#endif\nvarying vec3 vTw, vTl; flat varying vec3 vTs, vTm, vTn; flat varying vec4 vT; flat varying vec2 vTa;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef TOPS
      { vTw = (modelMatrix * vec4(position, 1.0)).xyz; vec2 d = position.xz - aO.xy; vTs = aS; vTl = vec3(dot(d, aO.zw), aS.y, dot(d, vec2(-aO.w, aO.z))); vTm = vTn = vec3(0.0, 1.0, 0.0); vT = aT; vTa = aO.zw; }
      #else
      { mat4 cm = modelMatrix * instanceMatrix; vTw = (cm * vec4(position, 1.0)).xyz; vTs = vec3(length(cm[0].xyz), length(cm[1].xyz), length(cm[2].xyz)); vTl = position * vTs; vTm = normal; vTn = normalize(mat3(cm) * (normal / (vTs * vTs))); vT = aT; vTa = normalize(cm[0].xz); }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKY_GLSL + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef RIDE\n diffuseColor.rgb = diffuse * vColor.rgb;\n#endif\n' + WALL).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= fSun * uSun; reflectedLight.directSpecular *= fSun; { vec3 i = reflectedLight.indirectDiffuse; reflectedLight.indirectDiffuse = mix(vec3(dot(i, vec3(0.299, 0.587, 0.114))), i, 0.68) * fDim; }')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, fGlass, fPane) + fGlow;\n outgoingLight = cmAir(outgoingLight, vTw, fMapP.y, uFar, uLow);\n#include <opaque_fragment>'); };
  m.name = 'city wall ' + name; return m; };

// ---------------------------------------------------------------- the houses
export const WALLS = [0xe6e5e2, 0xd6d6d3, 0xcbd0d4, 0xc2bab0, 0xa89a8e, 0x9c9894, 0xdfe5ea, 0xb5bfc7, 0xa4b0ba, 0x8d9aa6, 0xeeeeea, 0x857a72, 0xc6c2ba, 0xd0c9be];
const pick = (r, l) => l[Math.floor(r() * l.length) % l.length];
export class Blocks {
  constructor({ seed = 1 } = {}) { this.r = rng(seed * 57 + 3); this.B = []; this.G = []; this.at(0, 0); }
  at(x, z, ry = 0, { y = 0, s = 1, seed = this.r() * 90, lit = 1 } = {}) { this.x = x; this.z = z; this.ry = ry; this.c = Math.cos(ry); this.s = Math.sin(ry); this.y = y; this.k = s; this.sd = seed; this.on = lit; return this; }
  row(L, x, y, z, w, h, d, col, sort, turn, sd) { const { k, c, s } = this; L.push([this.x + (c * x + s * z) * k, this.y + y * k, this.z + (c * z - s * x) * k, w * k, h * k, d * k, this.ry + turn, col, sd, sort, 1 / k, this.on]); return this; }
  box(x, y, z, w, h, d, col, sort = AUTO, { turn = 0, seed = this.sd } = {}) { return this.row(this.B, x, y, z, w, h, d, col, sort, turn, seed); }
  gable(x, y, z, w, h, d, col, { turn = 0 } = {}) { return this.row(this.G, x, y, z, w, h, d, col, PLAIN, turn, this.sd); }
  // what stands on a flat roof: a shed over the stairs, a tank on legs, plant behind slats, a mast
  roof(x, y, z, w, d, { big = Math.min(w, d) > 18, col = 0xb8bcc0, mast = 0 } = {}) {
    const { r } = this; if (big) { const a = w * (0.42 + r() * 0.22), b = d * (0.42 + r() * 0.2), X = x + (r() - 0.5) * (w - a) * 0.5, Z = z + (r() - 0.5) * (d - b) * 0.5; this.box(X, y, Z, a, 5.2 + r() * 2.4, b, col, LOUVRE); if (r() < 0.7) this.box(X + a * 0.12, y + 5, Z, a * 0.42, 4 + r() * 3, b * 0.6, col, CORE); for (let i = 0; i < 3; i++) if (r() < 0.6) this.box(x + (i - 1) * w * 0.27, y, z + d * 0.38 * (r() < 0.5 ? 1 : -1), 4.2, 3.4, 4.2, 0xcdd1d3, LOUVRE); }
    else { const s = r() < 0.5 ? 1 : -1, t = r() < 0.5 ? 1 : -1; this.box(x + s * (w / 2 - 2.2), y, z + t * (d / 2 - 2.6), 3.4, 2.9, 4.2, col, PLAIN); if (r() < 0.55) { this.box(x + s * (w / 2 - 2.2), y + 2.9, z + t * (d / 2 - 2.6), 2.2, 2.0, 2.2, 0xd6dad8, PLAIN); } if (r() < 0.5 && w > 9) this.box(x - s * w * 0.2, y, z - t * d * 0.1, 3.6, 1.5, 1.6, 0xc6cacc, LOUVRE); }
    if (mast) { this.box(x + w * 0.1, y + 5, z, 0.7, mast, 0.7, 0xd8d4d0, PLAIN); this.box(x + w * 0.1, y + 5 + mast * 0.55, z, 1.5, 0.5, 1.5, 0xe0dcd8, PLAIN); } return this; }
  lamps(w, d, y) { for (const [a, b] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) this.box(a * (w / 2 - 0.6), y, b * (d / 2 - 0.6), 0.9, 0.9, 0.9, 0xff3a26, LAMP); return this; }
  // a high-rise w wide, d deep, h high (metres). form: slab notch steps twin crown cross eight, or whatever comes
  tower(w, d, h, { form = null, col = null, wall = null, foot = 1 } = {}) {
    const { r } = this, F = form || pick(r, h > 150 ? ['slab', 'notch', 'steps', 'crown', 'eight', 'twin', 'notch'] : ['slab', 'notch', 'steps', 'twin', 'crown', 'slab', 'cross']), C = col ?? pick(r, WALLS), f = wall ?? pick(r, F === 'cross' ? [FLATS] : [GLASS, GLASS, RIBBON, PUNCH, FINS, GRID, DARK, RIBBON]), K2 = f === GLASS || f === DARK ? f : pick(r, [CORE, f, FINS]), K = two(f, K2), dim = new THREE.Color(C).multiplyScalar(0.80).getHex(); let lw = w, ld = F === 'eight' ? w : d;
    if (foot && r() < 0.75) { const a = w * (1.12 + r() * 0.5), b = d * (1.12 + r() * 0.5), H = 9 + r() * 14; this.box((r() - 0.5) * (a - w) * 0.8, 0, (r() - 0.5) * (b - d) * 0.8, a, H, b, pick(r, WALLS), pick(r, [RIBBON, PUNCH, GLASS]), { seed: this.sd + 5 }); }
    if (F === 'slab') { this.box(0, 0, 0, w, h, d, C, K); const s = r() < 0.5 ? 1 : -1; this.box(s * w * 0.5, 0, 0, w * 0.12, h + 5, d * 0.62, dim, CORE); if (r() < 0.6) this.box(-s * w * 0.5, 0, 0, w * 0.08, h - 6, d * 0.4, dim, CORE); this.roof(-s * w * 0.06, h, 0, w * 0.86, d); }
    else if (F === 'notch') { const q = 0.78 + r() * 0.08; this.box(0, 0, 0, w, h, d * q, C, K); this.box(0, 0, 0, w * q, h - 0.02, d, C, two(K2 === CORE ? CORE : f, f)); this.box(0, h, 0, w * 0.74, 4.6, d * 0.74, dim, LOUVRE); this.roof(0, h + 4.6, 0, w * 0.5, d * 0.5, { big: false }); }
    else if (F === 'steps') { const a = 0.55 + r() * 0.15, b = 0.80 + r() * 0.08; this.box(0, 0, 0, w, h * a, d, C, K); this.box(0, h * a, 0, w * 0.86, h * (b - a), d * 0.88, C, K); this.box(0, h * b, 0, w * 0.70, h * (1 - b), d * 0.74, C, K); this.roof(0, h, 0, w * 0.66, d * 0.7, { mast: r() < 0.5 ? 16 + r() * 18 : 0 }); this.roof(w * 0.46, h * a, 0, w * 0.1, d * 0.8, { big: false }); lw = w * 0.68; ld = d * 0.72; }
    else if (F === 'twin') { const s = r() < 0.5 ? 1 : -1, h2 = h * (0.86 + r() * 0.08); this.box(-s * w * 0.255, 0, 0, w * 0.49, h, d, C, K); this.box(s * w * 0.255, 0, d * 0.05, w * 0.49, h2, d * 0.94, C, K); this.box(0, 0, 0, w * 0.05, h2 - 3, d * 0.86, dim, CORE); this.roof(-s * w * 0.255, h, 0, w * 0.44, d * 0.9); this.roof(s * w * 0.255, h2, 0, w * 0.44, d * 0.9, { big: false }); }
    else if (F === 'crown') { this.box(0, 0, 0, w, h, d, C, K); const t = 7 + r() * 7, e = 0.7; for (const s of [-1, 1]) { this.box(s * (w / 2 - e), h, 0, e, t, d - 2 * e, C, GRID); this.box(0, h, s * (d / 2 - e), w, t, e, C, GRID); } this.box(0, h, 0, w * 0.62, t * 0.7, d * 0.62, dim, LOUVRE); if (r() < 0.5) this.box(w * 0.5 + 0.8, 0, 0, 1.8, h + t, d * 0.3, dim, CORE); }
    else if (F === 'cross') { const q = 0.74; this.box(0, 0, 0, w, h, d * q, C, FLATS); this.box(0, 0, 0, w * q, h - 0.02, d, C, FLATS); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(a * w * 0.43, 0, b * d * 0.43, w * 0.09, h + 4, d * 0.09, dim, PLAIN); this.box(0, h, 0, w * 0.72, 5.5, d * 0.72, dim, LOUVRE); this.box(w * 0.1, h + 5.5, 0, w * 0.3, 4, d * 0.34, C, CORE); }
    else { this.box(0, 0, 0, w, h, w, C, f); this.box(0, 0, 0, w, h - 0.02, w, C, f, { turn: Math.PI / 4 }); this.box(0, h, 0, w * 0.8, 5, w * 0.8, dim, LOUVRE); this.box(0, h, 0, w * 0.8, 4.98, w * 0.8, dim, LOUVRE, { turn: Math.PI / 4 }); this.box(0, h + 5, 0, w * 0.4, 5, w * 0.4, C, CORE); }
    if (h > 90) this.lamps(lw * 0.96, ld * 0.96, h + 0.4); return this; }
  // a house in a street of offices, shops and flats: w its front (toward +z), d deep
  mid(w, d, h, { sort = null, col = null, sign = 0, step = this.r() < 0.4 } = {}) {
    const { r } = this, C = col ?? pick(r, WALLS), f = sort ?? pick(r, [FLATS, FLATS, PUNCH, PUNCH, RIBBON, RIBBON, GLASS, GRID, FINS]), K = two(f, f === FLATS ? pick(r, [GALLERY, CORE, CORE]) : f === GLASS ? GLASS : CORE); let y = h, W = w, D = d;
    if (step && h > 16) { const n = 1 + Math.floor(r() * 2); y = h - n * 3.2 * 1.5; this.box(0, 0, 0, w, y, d, C, K); for (let i = 1, foot = y; i <= n; i++) { const top = h - (n - i) * 4.6; D = d - i * 2.4; this.box(0, foot, -i * 1.2, w * (1 - i * 0.03), top - foot, D, C, K); foot = top; } } else this.box(0, 0, 0, w, h, d, C, K);          // (one on the other, not one inside the other: their backs lie in one plane)
    this.roof(0, h, -(d - D) / 2, W, D, { big: false }); if (sign > r()) { if (r() < 0.5) this.box(w / 2 - 0.4, h * 0.25, d / 2 + 0.7, 0.5, h * 0.55, 1.3, pick(r, [0xd8402e, 0x2f62b8, 0xf0f0ee, 0xe8b02c, 0x2c8a58, 0xf0f0ee]), BOARD); else this.box(0, h + 0.4, d / 2 - (d - D) - 1.6, w * 0.82, 4 + r() * 3, 0.5, 0xffffff, BOARD); } return this; }      // (the board stands on the topmost roof, also where the upper floors step back)
  // eye: { x, z, r } looked at only from there, or no more than r metres off: of most houses two walls and the roof are enough
  mesh(name, { lit = 0.04, tone = 1, shadow = false, mat = null, eye = null, ...o } = {}) {
    const g = new THREE.Group(); g.name = name; const m = mat || cityMat({ ...o, name }), all = eye ? [] : this.B, two_ = [];
    if (eye) for (const b of this.B) { const c = Math.cos(b[6]), s = Math.sin(b[6]), ex = eye.x - b[0], ez = eye.z - b[2], X = ex * c - ez * s, Z = ex * s + ez * c; if (Math.abs(X) < eye.r - b[3] / 2 || Math.abs(Z) < eye.r - b[5] / 2) { all.push(b); continue; } const q = b.slice(); if (X < 0 && Z < 0) q[6] += Math.PI; else if (X < 0 || Z < 0) { q[6] += X < 0 ? -Math.PI / 2 : Math.PI / 2; q[3] = b[5]; q[5] = b[3]; } two_.push(q); }
    for (const [L, geo] of [[all, box()], [two_, half()], [this.G, gable()]]) if (L.length) g.add(instanced(L, geo, m, { lit, tone, shadow, name })); return g; }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S3 = new THREE.Vector3(), _c = new THREE.Color();
export function instanced(L, geo, mat, { lit = 0.04, tone = 1, shadow = false, name = 'houses', seed = 1 } = {}) {
  const g = geo.clone(), im = new THREE.InstancedMesh(g, mat, L.length), A = new Float32Array(L.length * 4), r = rng(seed * 91);
  L.forEach(([x, y, z, w, h, d, t, col, sd, sort, k = 1, on = 1], i) => { im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, t), S3.set(w, h, d))); im.setColorAt(i, _c.set(col).multiplyScalar(tone)); A.set([sd, lit * on * (0.4 + r() * 1.2), sort, k], i * 4); });
  g.setAttribute('aT', new THREE.InstancedBufferAttribute(A, 4)); im.name = name; im.castShadow = shadow; im.receiveShadow = false; im.computeBoundingSphere(); return im; }

// ---------------------------------------------------------------- towers in a row: the older call, for every place that has a few of them behind it.
// list: [x, z, w, d, h, turn, y0]: whole houses are made of them. own: [x, y0, z, w, h, d, turn, colour, seed, sort]: single boxes, put down as they are.
// s: how large a metre is there (these places are built twice as large as life near the line, and towards the horizon less)
export function towers(W, list, { lit = 0.04, seed = 1, name = 'towers', shadow = true, tone = 1, list: own = [], s = 0.92, air = 0.62, ground = 0, snow = 0, on = 1 } = {}) {
  const k = new Blocks({ seed }); for (const [x, z, w, d, h, t = 0, y0 = 0] of list) { k.at(x, z, t, { y: y0, s }); if (h / s > 42) k.tower(w / s, d / s, h / s); else k.mid(w / s, d / s, h / s, { sign: 0.25 }); }
  for (const [x, y, z, w, h, d, t, col, sd, sort] of own) k.B.push([x, y, z, w, h, d, t, col, sd, sort, 1 / s, 1]);
  const im = instanced(k.B, box(), cityMat({ air, ground, snow, on, name }), { lit, tone, shadow, name, seed }); im.receiveShadow = true; W.add(im); return im; }
